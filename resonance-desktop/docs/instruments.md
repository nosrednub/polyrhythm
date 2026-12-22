# Rendered instruments

`src/engine/instruments.ts` synthesises each instrument note **once**, offline, into a mono buffer using our own models (no samples). Each strike then plays it as one `AudioBufferSourceNode` and one `GainNode`. The legacy sounds build every strike from 1–6 live oscillators, each with its own gain envelope. The rendered notes have richer timbres (up to 60 partials, inharmonic modes, strike noise, beating, per-partial decay) and need fewer audio nodes, which leaves room for 88 voices and more.

The module is not yet connected to the Mixer. See [Integration](#integration-into-the-mixer).

## API

```ts
renderNote(model, midi, layer, sampleRate, {reduceRate?, floorDb?}) → RenderedNote
  // pure JS, deterministic; RenderedNote = {channels:[Float32Array], sampleRate, scale, envelope, envelopeRate, rms}
new InstrumentBank(ctx, {budgetBytes?, stride?, syncRender?})
  bank.resolve(model, midi, velocity) → {entry, rate} | undefined   // lookup order is described under Bank
  bank.render(model, midi, layer)  // synchronous
  bank.request(...) / bank.prewarm(notes, layers) / bank.drain()   // rendering in idle slices
  bank.bytes, bank.budgetBytes, bank.renders, bank.renderMs
playNote(ctx, bank, {instrument, midi, velocity, gain, absolute?, pan?, when,
                     attackSeconds?, gateSeconds?, releaseSeconds?, onended?}, destination) → VoiceHandle | undefined
  // VoiceHandle = {source, gain, start, end, entry, level(t), release(t, tc=.025), stop(t)}
layerFor(velocity)  // <.6 → 0, <.82 → 1, else 2; brightness per layer [.38, .68, 1]
renderedInstruments, models, defaultBudgetBytes(device), normalPeak (=0.9)
```

### Rendering

- **Synthesis.** Each partial is a two-pole decaying resonator (two multiplies per sample) and stops once it is 100 dB down. Partials above 0.45 × the buffer rate are dropped. A slow onset (`rise`) is the difference of two decays, so the partial starts at exactly zero.
- **Noise.** Strike noise is seeded LCG noise through a one-pole band-pass with an exponential decay. The seed is a hash of (model, midi, layer), so renders are deterministic.
- **Post chain.** The order is: sum, 8 Hz DC blocker, 1–3 ms raised-cosine fade-in, an exponential tail window to exactly 0 (the last 30 %, at most 0.6 s), then peak normalisation to 0.9.
- **Length.** A note ends where the slowest partial falls 70 dB below the sum of the partial amplitudes. Each model caps it (`maxSeconds`, 4.5–12 s).
- **Reduced rate.** When every partial above −60 dB lies below a quarter of a lower rate, the note is stored at ½ or ¼ of the context rate. Web Audio resamples it on playback, and its images land above 0.75 × that rate. This halves the total memory: 1,268 MB instead of 2,778 MB for everything.
- **Level metadata.** `scale` is the peak before normalisation. `envelope` is the 50 Hz block peak; `VoiceHandle.level` uses it so the Mixer can retire the quietest strike. `rms` covers the first 300 ms and is for loudness trims.

### Bank

- **Cache.** The cache key is `(model, midi, layer, sampleRate)`, with an LRU byte budget. The default budget is 256 MB, or 96 MB on mobile or devices with less than 4 GB of memory.
- **Stride.** `stride` 2 or 3 renders every 2nd or 3rd key and repitches the keys between with `playbackRate`. Pitches outside 21–108 (the Mixer clamps to 12–120) and fractional pitches are repitched from the nearest anchor.
- **Cache miss.** `resolve` tries these in order:
  1. The anchor key at the wanted layer.
  2. With `syncRender` (the default), a synchronous render of that note.
  3. Without `syncRender`, the note is queued and something already cached stands in: another layer of the anchor key, or a cached neighbour up to two semitones away, repitched.
  4. Otherwise it returns `undefined`, so the caller can fall back to oscillators.
- **Idle rendering.** `prewarm` and `drain` render in idle slices of about 4–12 ms. They use `requestIdleCallback` with a 250 ms timeout, or `setTimeout` where that is missing (Safari).

### Playback

`playNote` creates a buffer source, a gain and an optional panner.

- **Onset.** The gain is either set at `when`, or ramped over `attackSeconds` when that is above 4 ms.
- **Damper.** From `when + gateSeconds`, the gain runs `setTargetAtTime(0, …, releaseSeconds)` and the source stops 7 time constants later. A note whose natural length is shorter is left untouched.
- **`release(t)`** follows audio.ts: a voice that has not started is only stopped, and its envelope is never touched. Otherwise it calls `cancelAndHoldAtTime`, then `setTargetAtTime`, and never a linear ramp.

## Models

Velocity picks a layer, and the layers differ in brightness, not loudness. The Mixer sets loudness through `gain`.

| Instrument | Model |
| --- | --- |
| Felt Piano | Stretched string partials, f_k = k·f0·√((1+Bk²)/(1+B)), with B rising from 1e-4 to 2.6e-3 up the keyboard; the fundamental is exact. The soft-hammer spectral tilt opens with velocity, and the 1/8 strike point combs out the 8th and 16th partials. Two-stage decay: 68 % prompt at 0.22·T and 32 % aftersound at T. Unison detune shimmer on partials 1–3, sympathetic octave and twelfth that swell in over 0.2 s, and a low felt thump. |
| Glass Bell | Free modes at 1, 2, 2.76, 4.07, 5.4, 6.9 and 8.93. The 2.76 mode is a doublet split by 0.45 Hz. Mode decay goes as T/r^0.75, with T up to 12 s. Brightness raises the upper modes, and a 3 ms glass tick marks the strike. |
| Celesta | Fundamental, an octave reinforced by the resonator, faint 3rd and 4th harmonics, and short inharmonic plate modes at 5.8 and 9.6. Hammer click. |
| Wood Marimba | Tuned bar modes at 1 : 3.93 : 9.2, decaying at T, T/3.2 and T/7, with T from 0.45 to 3.6 s by register. Mallet click whose band opens with velocity, plus a low tube thump. |
| Vibraphone | Bar modes at 1 : 3.99 : 9.94 with a long fundamental (2–9 s). A 5.2 Hz motor tremolo at depth 0.28 fades in from 60 ms. Soft yarn mallet. |
| Harp | Additive plucked string with pluck point 0.18, B = 4e-5, and decay that shortens with partial number and frequency. Fingertip noise. |
| Kalimba | Cantilever tine: a warm fundamental, a strong inharmonic overtone at 6.12× and a faint one at 17.4×, the overtones dying 5–12× faster. Thumb click. |
| Singing Bowl | Shell modes at 1 : 2.71 : 5.15 : 8.43, each a doublet split by 0.6–2.4 Hz at 0.32 amplitude, which gives slow beating. Very long decay (4–11.5 s). Padded striker. |
| Soft Pad | Swells over 0.35 s. Harmonics 1–10, each a −5/0/+7 cent cluster; the side voices thin out below 220 Hz to avoid slow swells. The tilt and the low-pass cutoff (500–2200 Hz) open with velocity. Slow fade. |
| Warm Bass | Exact harmonics: a sine fundamental with a 6 ms soft onset, and soft 2nd–5th harmonics that grow with velocity and fade faster. Finger thump. For bass-role voices. |
| Body (internal) | The legacy Resonance body partials as one buffer: the sub-octave at 0.75 × the register weight (84−midi)/36 and the ×1.0035 unison at 0.3, with long decays in the legacy 2.6 : 1.4 ratio. Play it with `absolute: true`. |

## Measured cost (Node 26, Apple laptop, 48 kHz)

Per-note render time, and the total to render all 88 keys × 3 layers:

| Instrument | Average ms | Max ms | 88×3 total ms | 88×3 MB | C4 MB |
| --- | --- | --- | --- | --- | --- |
| Felt Piano | 2.7 | 15.8 | 712 | 78 | 0.52 |
| Glass Bell | 2.3 | 15.2 | 610 | 175 | 0.47 |
| Celesta | 1.1 | 4.0 | 282 | 108 | 0.28 |
| Wood Marimba | 0.3 | 1.0 | 86 | 38 | 0.09 |
| Vibraphone | 2.2 | 5.0 | 582 | 136 | 0.33 |
| Harp | 2.1 | 5.2 | 567 | 105 | 0.81 |
| Kalimba | 0.8 | 2.3 | 215 | 95 | 0.39 |
| Singing Bowl | 2.5 | 5.0 | 672 | 174 | 0.42 |
| Soft Pad | 8.7 | 23.4 | 2303 | 191 | 0.39 |
| Warm Bass | 0.8 | 4.3 | 211 | 71 | 0.15 |
| Body | 0.9 | 2.6 | 247 | 97 | 0.35 |

Everything together is 6.5 s and 1.27 GB, so the full keyboard must not be pre-rendered.

A scene typically uses 10–40 pitches. Forty pitches at one layer is about 15–30 MB and 0.1–0.35 s of rendering. Pre-warming 60 pitches of Felt Piano plus Body in Chrome took 0.8 s and used 31 MB.

### Lazy strategy

1. When a scene loads or its sound or pitch set changes, `prewarm` its pitch set (each voice's notes over one cycle, plus transposes) at layer 1, then at layers 0 and 2, all in idle slices.
2. A strike that misses the cache renders synchronously (`syncRender`). That costs 1–9 ms on average and at most 25 ms on a laptop, which is fine because strikes are scheduled ahead. On phones, use `syncRender: false`; the miss then falls back to a cached neighbour or a legacy oscillator strike, and the note is queued.
3. On mobile, `stride: 2` halves memory further.
4. Rendering could later move into a Worker, since `renderNote` is pure. Its `Float32Array`s are transferable.

## Benchmark: oscillators vs buffers (installed Chrome via Playwright, `node scripts/instruments.mjs`)

The oscillator side replicates audio.ts: the legacy Felt (4 partials), or Felt + Resonance body (6), with the same envelopes and one panner per strike. The buffer side is Felt Piano, or Felt Piano + Body: one or two sources, a gain and a panner per strike. Each buffer is damped where the matching legacy partial ends, so both sides keep the same voices sounding.

**Offline**: 4 s at 48 kHz with N simultaneous strikes. Median wall time of 5 renders, and how many times faster than realtime:

| N | Osc nodes | Osc ms (× realtime) | Buffer sources | Buffer ms (× realtime) | Speed-up |
| --- | --- | --- | --- | --- | --- |
| 30 | 120 | 51 (78×) | 30 | 13 (313×) | 4.0× |
| 88 | 352 | 179 (22×) | 88 | 43 (94×) | 4.2× |
| 200 | 800 | 593 (6.7×) | 200 | 91 (44×) | 6.5× |
| 400 | 1600 | 856 (4.7×) | 400 | 161 (25×) | 5.3× |
| 30 + body | 180 | 127 (32×) | 60 | 18 (229×) | 7.2× |
| 88 + body | 528 | 395 (10×) | 176 | 50 (80×) | 7.8× |
| 200 + body | 1200 | 1048 (3.8×) | 400 | 121 (33×) | 8.7× |
| 400 + body | 2400 | 3089 (1.3×) | 800 | 284 (14×) | 10.9× |

**Realtime**: an AudioContext striking N notes every 2 s, each about 2 s long. The figure is renderer CPU from the DevTools protocol, as a percentage of one core over 6 s; idle is 0.2 %.

| N | Osc | Buffer |
| --- | --- | --- |
| 30 | 3.1 % | 1.1 % |
| 88 | 7.4 % | 1.9 % |
| 200 | 15.5 % | 3.9 % |
| 400 | 40.5 % | 9.8 % |
| 30 + body | 7.1 % | 1.4 % |
| 88 + body | 21.8 % | 3.7 % |
| 200 + body | 58.2 % | 9.0 % |
| 400 + body | 88.2 %, and the audio clock advanced only 3.8 s in 7.5 s (overloaded) | 21.4 % |

A buffer source costs about the same as one oscillator plus its gain: about 0.025 % of a core each at 400 voices. The saving comes from using one node per strike instead of 4–6. `renderCapacity` and `playoutStats` were not exposed in this Chrome, so they are not reported.

## Audition (`node scripts/instruments.mjs --no-bench --out DIR`)

This writes one WAV per instrument: a phrase at each velocity layer, mixed with linear resampling as Chrome does. It defaults to the OS temp folder, never the repo. It also prints peak, RMS (first 300 ms), spectral centroid, T60, length, buffer rate and size per note.

Selected C4 figures at layer 0/1/2:

| Instrument | Centroid Hz (layers 0/1/2) | T60 s | RMS (layer 1) |
| --- | --- | --- | --- |
| Felt Piano | 413 / 872 / 1095 | 2.2 | 0.19 |
| Glass Bell | 286 / 321 / 386 | 9.4 | 0.43 |
| Celesta | 284 / 299 / 316 | 5.5 | 0.43 |
| Wood Marimba | 274 / 281 / 289 | 1.8 | 0.32 |
| Vibraphone | 345 / 373 / 404 | 6.0 | 0.43 |
| Harp | 1078 / 1250 / 1467 | 4.3 | 0.33 |
| Kalimba | 484 / 539 / 592 | 3.8 | 0.36 |
| Singing Bowl | 384 / 379 / 470 | 8.2 | 0.48 |
| Soft Pad | 389 / 499 / 631 | 8.2 | 0.33 |
| Warm Bass | 277 / 289 / 308 | 3.1 | 0.46 |

The Singing Bowl's layer 0 and 1 centroids are nearly equal at this window. The unit test measures 36, 60 and 84 from the attack and passes for every instrument.

## Tests (`tests/instruments.test.mjs`, part of `npm run test:engine`)

The tests check:

- Determinism.
- The first sample is about 0, the first 0.25 ms is quiet, and the last sample is exactly 0.
- The peak is 0.9: at most 1 and above 0.25.
- DC below 2e-3.
- The decay is monotone after the attack, in 0.25 s or 1 s windows, within each model's `ripple` (tremolo and beating).
- The spectral centroid rises with the layer at 36, 60 and 84.
- Fundamentals are within 2 cents, or 3 for the pad and 6 for the bowl doublet.
- Designed inharmonic modes are present (marimba 3.93 and 9.2, glass 2.76, kalimba 6.12, bowl 2.71 and 5.15, celesta 5.8), the felt piano stretch is 2–25 cents at partial 8, and the bass is harmonic.
- Render time stays under 120 ms per note (best of 3).
- The rate reduction.
- Bank LRU eviction, stride anchors, the miss fallback and pre-warm.
- `playNote` automation (gate damper, release before and after the start, level estimate) and absolute Body gain.

## Integration into the Mixer

1. **Names.** Append the new names to `instruments` in score.ts; do not rename the legacy ones. `Glass`, `Felt`, `Marimba`, `Pad`, `Sine`, `Triangle`, `Square` and `Saw` stay oscillator patches with today's exact sound, so saved scenes and the v1–v3 discoveries sound the same. Do not add new names to the existing discovery pick lists or `moodPlans`: per score.ts, adding sounds must not change an existing discovery number. Offer them only in a new discovery version, or as explicit choices.
2. **Bank.** In `Mixer`, create `bank = new InstrumentBank(this.ctx, {budgetBytes: defaultBudgetBytes(this.device), syncRender: !this.device.mobile, stride: this.device.mobile ? 2 : 1})`.
3. **One voice interface.** Make `strikes: Map<StereoPannerNode, Voice[]>`, where `Voice = {start, level(t), release(t, tc), stop(t)}`. Wrap legacy oscillators in a small adapter with `level` from `envelopeLevel`, `release` from the existing `release()`, and `stop` from `osc.stop`. `VoiceHandle` already has this shape.
4. **`trigger()`.** When `voice` is a rendered instrument and `l.role !== 'Drum'`, replace the oscillator loop:

   ```ts
   const level = .0016*l.volume*velocity*balance*trim[voice]
   const R = s.release/1000*gate   // legacy end of a length-1 partial
   playNote(a, bank, {instrument: voice, midi, velocity: hit.velocity, gain: level*(1-blend), when: t,
     attackSeconds: s.attack/1000, gateSeconds: .5*R, releaseSeconds: R/11.5, onended}, pan)
   ```

   `R/11.5` is the legacy decay's time constant, ln(1e5). Notes keep their natural decay until half the legacy length, then fall as the legacy envelope did. A long Release never stretches a marimba.
   - **Overlay.** If `s.overlay` is rendered, add a second `playNote` with `gain: level*blend`; otherwise use the legacy partials for the overlay only.
   - **Resonance body.** When `body > 0` and the voice is not a drum, add `playNote(a, bank, {instrument: 'Body', midi, velocity, gain: level*body, absolute: true, gateSeconds: .5*R*2.6, releaseSeconds: R*2.6/11.5}, pan)`. This replaces the two body oscillators with one source; the register weight is baked into the buffer.
   - **Miss.** If `playNote` returns `undefined`, fall back to the legacy oscillator patch for that strike: Felt Piano→Felt, Glass Bell or Celesta→Glass, Wood Marimba, Vibraphone or Kalimba→Marimba, Soft Pad or Singing Bowl→Pad, Harp→Felt, Warm Bass→Sine.
   - **Drums.** Drums keep the oscillator pitch sweep.
5. **`retire()`.** Sum `voice.level(now)` per group, and skip groups with `start > now`, as today. Release with `voice.release(now, .025)`.
6. **`stop()`.** Call `voice.stop(start > now ? now : end)`, the same rule as for oscillators. The transport gates do the fade.
7. **`retime()`.** If `voice.start > now + 1e-4`, call `voice.stop(now)`.
8. **Budget.** Count voices (sources) rather than oscillators. One buffer source costs about one oscillator (see the benchmark), so `devicePolyphony`, `polyphonyFloor` and `polyphonyCeiling` keep their values. A rendered strike counts as 1–3 instead of 3–6, so the same budget holds 3–6× more strikes. Expect 88 simultaneous voices to cost about 2–4 % of a core on a laptop.
9. **Pre-warm.** In `Player.update` and `Player.restart`, when the sound, overlay, resonance or pitch set changes, collect `{model, midi}` for every voice over one cycle (including art transposes) and call `bank.prewarm(set, [1])`, then `bank.prewarm(set, [0, 2])`. Add `Body` when resonance is above 0.
10. **Loudness.** Buffers are peak-normalised to 0.9, so set `trim[instrument]` per instrument. Start from `trim ≈ 0.5 / rms`, using the C4 layer 1 RMS in the table above (Felt Piano 0.19, Glass Bell 0.43, and so on), then tune by ear against the legacy sounds at equal volume.
