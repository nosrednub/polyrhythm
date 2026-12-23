# Rendered instruments

`src/engine/instruments.ts` synthesises each instrument note **once**, offline, into a mono buffer using our own models (no samples). Each strike then plays it as one `AudioBufferSourceNode` and one `GainNode`. The legacy sounds build every strike from 1–6 live oscillators, each with its own gain envelope. The rendered notes have richer timbres (up to 60 partials, inharmonic modes, strike noise, beating, per-partial decay) and need fewer audio nodes, which leaves room for 88 voices and more.

The Mixer plays them; see [Integration](#integration-into-the-mixer) for how, and what was measured.

## API

```ts
renderNote(model, midi, layer, sampleRate, {reduceRate?, floorDb?}) → RenderedNote
  // pure JS, deterministic; RenderedNote = {channels:[Float32Array], sampleRate, scale, envelope, envelopeRate, rms}
new InstrumentBank(ctx, {budgetBytes?, stride?, syncRender?, syncBudgetMs?, reduceRate?})
  bank.resolve(model, midi, velocity) → {entry, rate} | undefined   // lookup order is described under Bank
  bank.render(model, midi, layer)  // synchronous
  bank.request(...) / bank.prewarm(notes, layers) / bank.drain()   // rendering in idle slices
  bank.bytes, bank.budgetBytes, bank.renders, bank.renderMs
playNote(ctx, bank, {instrument, midi, velocity, gain, absolute?, pan?, when,
                     attackSeconds?, gateSeconds?, releaseSeconds?, onended?}, destination) → VoiceHandle | undefined
  // VoiceHandle = {source, gain, start, end, entry, level(t), release(t, tc=.025), stop(t)}
  // BankEntry = {key, model, midi, layer, buffer, note: metadata only (samples live in the buffer), bytes}
layerFor(velocity)  // <.6 → 0, <.82 → 1, else 2; brightness per layer [.38, .68, 1]
renderedInstruments, models, defaultBudgetBytes(device), normalPeak (=0.9)
```

### Rendering

- **Synthesis.** Each partial is a two-pole decaying resonator (two multiplies per sample) and stops once it is 100 dB down. Partials above 0.45 × the buffer rate are dropped. A slow onset (`rise`) is the difference of two decays, so the partial starts at exactly zero.
- **Noise.** Strike noise is seeded LCG noise through a one-pole band-pass with an exponential decay. The seed is a hash of (model, midi), so renders are deterministic and the three layers share phases and noise (they differ only in brightness, so a layer standing in for another sounds consistent).
- **Post chain.** The order is: sum, 8 Hz DC blocker, 1–3 ms raised-cosine fade-in, an exponential tail window to exactly 0 (the last 30 %, at most 0.6 s), then peak normalisation to 0.9.
- **Length.** A note ends where the slowest partial falls 70 dB below the sum of the partial amplitudes. Each model caps it (`maxSeconds`, 4.5–12 s).
- **Reduced rate.** When every partial above −60 dB lies below a quarter of a lower rate, the note is stored at ½ or ¼ of the context rate (never below 8 kHz), and the AudioBuffer is created at that rate. Web Audio resamples it on playback. This halves the total memory: 1,268 MB instead of 2,778 MB for everything. Measured through `playNote` in Chrome (`resampleCheck`), pitch and length match the 48 kHz render (Body reads +6 cents in both: its strongest partial near f0 is the legacy ×1.0035 unison) and the resampling images above the reduced Nyquist sit 47–85 dB below the note's total energy (Singing Bowl −47, Harp −52, Glass Bell −54, Body −67, Felt Piano −73, Warm Bass −85; the same notes at 48 kHz: below −115). The cost is about 20–50 % more playback CPU per voice (see the benchmark), so `reduceRate: false` trades memory for CPU.
- **Level metadata.** `scale` is the peak before normalisation. `envelope` is the 50 Hz block peak; `VoiceHandle.level` uses it so the Mixer can retire the quietest strike. `rms` covers the first 300 ms and is for loudness trims.

### Bank

- **Cache.** The cache key is `(model, midi, layer, sampleRate)`, with an LRU byte budget. The default budget is 256 MB, or 96 MB on mobile or devices with less than 4 GB of memory.
- **Stride.** `stride` 2 or 3 renders every 2nd or 3rd key and repitches the keys between with `playbackRate`. Pitches outside 21–108 (the Mixer clamps to 12–120) and fractional pitches are repitched from the nearest anchor.
- **Cache miss.** `resolve` tries these in order:
  1. The anchor key at the wanted layer.
  2. With `syncRender` (the default), a synchronous render of that note, as long as no more than `syncBudgetMs` (default 16 ms) has been spent on synchronous renders in the last 100 ms. A cold dense chord therefore cannot stall the scheduler (`Mixer.pulse` treats a 90 ms gap as strain).
  3. Otherwise the note is queued and something already cached stands in: another layer of the anchor key, or a cached neighbour up to two semitones away, repitched.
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
| Grand Piano | Stiff-string partials (up to 56, below 5.5 kHz under C6) with B by register, one to three strings a note, a fast prompt sound over a slow aftersound, a felt hammer that opens with velocity, a soundboard response and its low modes, key and felt knock. See "Grand Piano, measured". |
| Open Strings (internal) | The undamped strings that share partials with a Grand Piano note, swelling in over about 0.3 s. Played under it while a piece's pedal is down. |
| Glass Bell | Free modes at 1, 2, 2.76, 4.07, 5.4, 6.9 and 8.93. The 2.76 mode is a doublet split by 0.45 Hz. Mode decay goes as T/r^0.75, with T up to 12 s. Brightness raises the upper modes, and a 3 ms glass tick marks the strike. |
| Celesta | Fundamental, an octave reinforced by the resonator, faint 3rd and 4th harmonics, and short inharmonic plate modes at 5.8 and 9.6. Hammer click. |
| Wood Marimba | Tuned bar modes at 1 : 3.93 : 9.2, decaying at T, T/3.2 and T/7, with T from 0.45 to 3.6 s by register. Mallet click whose band opens with velocity, plus a low tube thump. |
| Vibraphone | Bar modes at 1 : 3.99 : 9.94 with a long fundamental (2–9 s). A 5.2 Hz motor tremolo at depth 0.28 fades in from 60 ms. Soft yarn mallet. |
| Harp | Additive plucked string with pluck point 0.18, B = 4e-5, and decay that shortens with partial number and frequency. Fingertip noise. |
| Kalimba | Cantilever tine: a warm fundamental, a strong inharmonic overtone at 6.12× and a faint one at 17.4×, the overtones dying 5–12× faster. Thumb click. |
| Singing Bowl | Shell modes at 1 : 2.71 : 5.15 : 8.43, each a doublet split by 0.6–2.4 Hz at 0.32 amplitude, which gives slow beating. Very long decay (4–11.5 s). Padded striker. |
| Soft Pad | Swells over 0.35 s. Harmonics 1–10, each a −5/0/+7 cent cluster; the side voices thin out below 220 Hz to avoid slow swells. The tilt and the low-pass cutoff (500–2200 Hz) open with velocity. Slow fade. |
| Warm Bass | Exact harmonics: a sine fundamental with a 6 ms soft onset, and soft 2nd–5th harmonics that grow with velocity and fade faster. Finger thump. For bass-role voices. |
| Drawbar Organ | Sustained bass family. Flute drawbars 8′, 4′, 2⅔′ (a tempered fifth, 2^(19/12), as tonewheels play it), 2′ and faint 1⅗′ and 1′, the upper ones rising with velocity, rolled off above 1.1 kHz. A 30 ms soft key, a faint 0.31 Hz chorus on the 4′ and 2′, decays of 16–80 s (nearly level while held). |
| Low Strings | Sustained bass family. Harmonics 1–20 (below 5 kHz) as a bowed string, 1/k^(1.25−0.35·velocity), through a wooden body (a broad lift near 230 Hz) and a roll-off at 0.8–1.6 kHz that opens with velocity. A 120 ms bow onset, a second player 3 cents sharp on the upper harmonics (slow section beating), rosin noise. Decays of 10–40 s. |
| Breath Sub | Sustained bass family. A sine fundamental, a soft 2nd and 3rd harmonic (so small speakers carry it) and a band of breath noise, the whole note swelling in over 0.45 s. Decays of 15–60 s. |
| Body (internal) | The legacy Resonance body partials as one buffer: the sub-octave at 0.75 × the register weight (84−midi)/36 and the ×1.0035 unison at 0.3, with long decays in the legacy 2.6 : 1.4 ratio. Play it with `absolute: true`. |

## Measured cost (Node 26, Apple laptop, 48 kHz)

Per-note render time, and the total to render all 88 keys × 3 layers:

| Instrument | Average ms | Max ms | 88×3 total ms | 88×3 MB | C4 MB |
| --- | --- | --- | --- | --- | --- |
| Felt Piano | 2.2 | 10.1 | 575 | 78 | 0.52 |
| Grand Piano | 10.2 | 22.6 | 2683 | 232 | 0.96 |
| Open Strings | 1.6 | 6.9 | 428 | 77 | 0.34 |
| Glass Bell | 1.8 | 11.4 | 484 | 175 | 0.47 |
| Celesta | 0.9 | 2.9 | 225 | 108 | 0.28 |
| Wood Marimba | 0.3 | 0.6 | 70 | 38 | 0.09 |
| Vibraphone | 1.7 | 3.7 | 440 | 136 | 0.33 |
| Harp | 1.8 | 4.2 | 483 | 105 | 0.81 |
| Kalimba | 0.6 | 1.5 | 163 | 95 | 0.39 |
| Singing Bowl | 2.1 | 3.8 | 550 | 174 | 0.42 |
| Soft Pad | 7.2 | 17.6 | 1892 | 191 | 0.39 |
| Warm Bass | 0.6 | 2.7 | 170 | 71 | 0.15 |
| Drawbar Organ | 3.3 | 9.3 | 864 | 206 | 0.41 |
| Low Strings | 6.8 | 16.4 | 1805 | 177 | 0.82 |
| Breath Sub | 2.0 | 5.4 | 528 | 172 | 0.41 |
| Body | 0.6 | 2.9 | 165 | 97 | 0.35 |

Everything together is 5.2–6.5 s (times vary by about 25 % between runs) and 1.27 GB, so the full keyboard must not be pre-rendered.

A scene typically uses 10–40 pitches. Forty pitches at one layer is about 15–30 MB and 0.1–0.3 s of rendering. Pre-warming 60 pitches of Felt Piano plus Body at one layer in Chrome took 0.67 s and 41 MB (1.29 s and 113 MB with `reduceRate: false`).

### Lazy strategy

1. When a scene loads or its sound or pitch set changes, `prewarm` its pitch set (each voice's notes over one cycle, plus transposes) at layer 1, then at layers 0 and 2, all in idle slices.
2. A strike that misses the cache renders synchronously (`syncRender`), within the 16 ms per 100 ms sync budget. A render costs 0.3–7 ms on average and at most about 18 ms on a laptop. Past the budget, or with `syncRender: false` (recommended on phones), the miss falls back to a cached neighbour or a legacy oscillator strike, and the note is queued. Pre-warming should finish before the first strike where possible: start it when the scene loads, before Play.
3. On mobile, `stride: 2` halves memory further.
4. Rendering could later move into a Worker, since `renderNote` is pure. Its `Float32Array`s are transferable.

## Benchmark: oscillators vs buffers (installed Chrome via Playwright, `node scripts/instruments.mjs`)

The oscillator side replicates audio.ts: the legacy Felt (4 partials), or Felt + Resonance body (6), with the same envelopes and one panner per strike. The buffer side is Felt Piano, or Felt Piano + Body: one or two sources, a gain and a panner per strike. Each buffer is damped where the matching legacy partial ends, so both sides keep the same voices sounding.

`buffer` uses reduced-rate notes (the default); `buffer48k` uses `reduceRate: false`.

**Offline**: 4 s at 48 kHz with N simultaneous strikes. Median wall time of 5 renders, and how many times faster than realtime:

| N | Osc nodes | Osc ms (× rt) | Sources | Buffer ms (× rt) | Buffer48k ms (× rt) | Speed-up (buffer / 48k) |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | 120 | 39 (102×) | 30 | 16 (250×) | 12 (336×) | 2.5× / 3.3× |
| 88 | 352 | 110 (36×) | 88 | 35 (116×) | 30 (134×) | 3.2× / 3.7× |
| 200 | 800 | 259 (16×) | 200 | 75 (53×) | 63 (64×) | 3.4× / 4.1× |
| 400 | 1600 | 535 (7.5×) | 400 | 159 (25×) | 131 (31×) | 3.4× / 4.1× |
| 30 + body | 180 | 82 (49×) | 60 | 35 (113×) | 24 (167×) | 2.3× / 3.4× |
| 88 + body | 528 | 249 (16×) | 176 | 103 (39×) | 68 (59×) | 2.4× / 3.7× |
| 200 + body | 1200 | 587 (6.8×) | 400 | 238 (17×) | 160 (25×) | 2.5× / 3.7× |
| 400 + body | 2400 | 1251 (3.2×) | 800 | 510 (7.8×) | 349 (11.5×) | 2.5× / 3.6× |

**Realtime**: an AudioContext striking N notes every 2 s, each about 2 s long. The figure is renderer CPU from the DevTools protocol, as a percentage of one core over 6 s; idle is 0.1 %. These single 6 s samples are noisy (±2 points).

| N | Osc | Buffer | Buffer48k |
| --- | --- | --- | --- |
| 30 | 2.1 % | 0.9 % | 0.9 % |
| 88 | 5.8 % | 2.8 % | 4.4 % |
| 200 | 19.5 % | 9.4 % | 6.4 % |
| 400 | 28.5 % | 10.0 % | 9.4 % |
| 30 + body | 4.9 % | 2.7 % | 2.3 % |
| 88 + body | 15.0 % | 7.7 % | 6.5 % |
| 200 + body | 36.6 % | 18.5 % | 15.5 % |
| 400 + body | 86.8 %, and the audio clock advanced only 5.3 s in 7.5 s (overloaded) | 41.6 % | 43.7 % |

Per audio node, a buffer source (with its gain and the strike's panner) costs about 1.2–1.4 times one legacy oscillator with its gain: offline 0.33–0.40 ms per node per 4 s, realtime about 0.025 % of a core per source at 400 voices against 0.018 % per oscillator. The saving comes from one or two sources per strike instead of 4–6 oscillators: overall 2.3–4.1× less CPU, and the 400-voice Resonance case stays realtime where the oscillators overload. `renderCapacity` and `playoutStats` were not exposed in this Chrome, so they are not reported.

## Audition (`node scripts/instruments.mjs --no-bench --out DIR`)

This writes one WAV per instrument: a phrase at each velocity layer, mixed with linear resampling as Chrome does. It defaults to the OS temp folder, never the repo. It also prints peak, RMS (first 300 ms), spectral centroid, T60, length, buffer rate and size per note.

Selected C4 figures at layer 0/1/2:

| Instrument | Centroid Hz (layers 0/1/2) | T60 s | RMS (layer 1) |
| --- | --- | --- | --- |
| Felt Piano | 401 / 836 / 1066 | 2.3 | 0.23 |
| Glass Bell | 285 / 323 / 391 | 9.4 | 0.40 |
| Celesta | 284 / 299 / 316 | 5.5 | 0.42 |
| Wood Marimba | 274 / 281 / 289 | 1.8 | 0.30 |
| Vibraphone | 345 / 373 / 404 | 6.0 | 0.40 |
| Harp | 1078 / 1251 / 1466 | 4.3 | 0.27 |
| Kalimba | 484 / 539 / 592 | 3.8 | 0.34 |
| Singing Bowl | 369 / 436 / 504 | 8.4 | 0.43 |
| Soft Pad | 428 / 563 / 755 | 7.4 | 0.34 |
| Warm Bass | 277 / 289 / 308 | 3.1 | 0.46 |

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
- The rate reduction, and that the bank's AudioBuffer keeps the note's own rate and stores the samples only once.
- Bank LRU eviction, stride anchors, the miss fallback, the sync-render budget and pre-warm.
- `playNote` automation (gate damper, release before and after the start, level estimate) and absolute Body gain.

## Integration into the Mixer

Done as planned below, with these decisions and measurements.

- **Names.** The ten names are appended to `instruments` in score.ts, so every instrument menu (Instrument, Second voice, Layer instrument, group Layer instrument, Shape instrument) offers them, grouped as *Rendered instruments* and *Original sounds*, and saved scenes validate. Discovery v1–v3 keep their own fixed lists. Warm Bass is not a bass patch: `sustain()` holds the chord bass as a continuous oscillator bed for the whole chord, and a decaying note does not fit that.
- **Legacy sounds are untouched.** A legacy voice builds exactly the oscillator graph it did before, including the two Resonance body oscillators (`tests/voices.test.mjs` compares every strike of every legacy preset and variation with a copy of the old code). Only a rendered main voice uses the Body buffer.
- **Strikes.** `strikePlan()` decides each strike: a rendered main voice is one `playNote` (drums always use oscillators, with the fallback patch), a rendered second voice another, and Resonance with a rendered main voice adds Body at `level × resonance × bodyTrim`, always from velocity layer 1, because Body ignores brightness and one render per key is enough. Gate and release follow step 4: natural ring until `attack + R/2`, then `R/11.5`.
- **One voice interface.** `Mixer.strikes` maps each panner to its source nodes (oscillators or buffer sources); `Mixer.sources` holds a `Voice` adapter per source: `{start, cost, level(t), release(t, tc)}`. `retire()` sums `level` and frees `cost`; `stop()` and `retime()` act on the source nodes, so both kinds follow the same rules.
- **Budget.** A buffer voice costs `bufferCost` = 1.5 oscillator units.
- **Pre-warm.** `Player.warm(from, to, head)` asks the bank for exactly the (model, key, velocity layer) of every strike in the next 30 s, at most 4,000 strikes, earliest first. It runs on Play and seek (the strikes in the first 0.3 s are rendered at once, at most 25 ms), on live retimes, every 20 s of playback, and 120 ms after an edit that changes sounds, voices or pitch. Those are the `warmKeys`, for example octave, mode or scale, which do not always reschedule. Seek, retime and edit warms first drop notes still queued for the previous state. A window costs 2–5 ms on the main thread at the densest (30 voices at 3 strikes a second, 4,000-strike cap) and under 0.5 ms for typical scenes. Scenes without rendered instruments skip it. A note still missing at strike time is rendered within the bank's sync budget (desktop only), or a cached neighbour within two semitones is repitched, or the strike plays its legacy patch (`fallbackPatch`) and the note is queued. `Mixer.renderedStats` counts strikes and fallbacks. There is no AudioContext before the first Play, so pre-warming starts there.
- **Player.** `scripts/player.mjs` bundles instruments.ts before audio.ts.

### Measurements (`node scripts/mixer.mjs`, the real Mixer in an OfflineAudioContext, installed Chrome, 48 kHz)

**Loudness.** A dry strike (before the limiter) at equal velocity, MIDI 48–84, three velocity layers, against the mean of legacy Felt and Glass. The `trims` in audio.ts set the mean of the 0–400 ms and 0–1.5 s levels to 0 dB.

| Instrument | Trim | dB 0–400 ms (range) | dB 0–1.5 s |
| --- | --- | --- | --- |
| Felt Piano | 2.51 | 0.0 (−3.5 to 1.9) | 0.0 |
| Glass Bell | 0.93 | −1.1 (−3.1 to 0.1) | 1.1 |
| Celesta | 0.93 | −0.6 (−2.1 to 1.1) | 0.6 |
| Wood Marimba | 1.68 | 0.0 (−2.8 to 2.6) | 0.0 |
| Vibraphone | 1.02 | −0.7 (−1.5 to 0.3) | 0.7 |
| Harp | 1.51 | −0.4 (−3.9 to 3.1) | 0.4 |
| Kalimba | 1.25 | −0.4 (−1.4 to 0.9) | 0.3 |
| Singing Bowl | 0.90 | −1.4 (−2.9 to −0.4) | 1.5 |
| Soft Pad | 1.02 | −2.0 (−4.1 to 0.1) | 2.1 |
| Warm Bass | 0.98 | −0.2 (−1.2 to 1.1) | 0.2 |

These trims hold at the default envelope (Attack 8 ms, Release 2.3 s). At Long Arc's envelope (`--envelope 70,10500`), every rendered instrument measures 5–6 dB below legacy Felt and Glass over 0–400 ms, with peaks equal or higher. A long Release holds the legacy oscillators near full level, while the rendered notes keep their natural decay, and the 70 ms attack ramp softens the hammer. For comparison, the legacy sounds: Marimba −2.9, Pad +0.9, Sine −0.2, Triangle −8.5, Square −5.3, Saw −10.1 dB. The Body buffer (`bodyTrim` 0.84) is within −1.1 to +1.7 dB of the legacy body oscillators at MIDI 36–84.

**Long Arc, all 30 voices at once** (full chain, 6 s; its Glass second voice and Marimba voices stay oscillators):

| Sound | Resonance | Load (units) | Peak | RMS 0–2 s | Strike render ms |
| --- | --- | --- | --- | --- | --- |
| Felt | 0 | 205 | 0.342 | 0.072 | 202 |
| Felt Piano | 0 | 142.5 | 0.326 | 0.042 | 141 |
| Felt | 60 | 265 | 0.526 | 0.095 | 313–321 |
| Felt Piano | 60 | 190 | 0.385 | 0.058 | 192–209 |

Long Arc's 10.5 s Release holds the legacy Felt for about 10 s, while Felt Piano decays naturally (a long Release never stretches it), so its RMS over 2 s is 4–5 dB lower.

**88 keys at once** (MIDI 21–108, 30-voice balance, full chain, 6 s): no clipping (peaks 0.20–0.52). Felt 0.357 against Felt Piano 0.436, and Glass 0.294 against Glass Bell 0.197. The strike render cost is 113 ms for Felt against 47 ms for Felt Piano, and 112 against 62 ms for Glass against Glass Bell. With Resonance 60 it is 362 against 218 ms, and 437 against 264 ms. Pre-rendering the 88 keys (and Body) takes 170–260 ms in idle slices. Scheduling the 88 strikes takes 1–3 ms when they are warm, and about 20 ms when all 88 Body notes render at strike time.

**Budget.** 720 oscillator units hold 180 Felt strikes or 480 Felt Piano strikes (120 or 240 with Resonance). 480 simultaneous Felt Piano strikes reach the output ceiling's shoulder (peak 0.972, where 0.9 is its knee); 180 Felt strikes peak at 0.763. At the same budget the render cost is the same: 249 against 243 ms, and 399 against 386 ms. So 1.5 units per buffer voice is calibrated, and the same budget holds 2–2.7 times more strikes.

### Original plan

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
8. **Budget.** Keep the budget in oscillator units and count each buffer source as 1.5 (it measured 1.2–1.4 oscillators), so `devicePolyphony`, `polyphonyFloor` and `polyphonyCeiling` keep their values and meaning. A rendered strike counts 1.5 (3 with Resonance body, 4.5 with a rendered overlay) instead of 3–6, so the same budget holds 2–3× more strikes. Expect 88 simultaneous voices to cost about 3–8 % of a core on a laptop.
9. **Pre-warm.** As early as possible (scene load, before Play), and in `Player.update` and `Player.restart` when the sound, overlay, resonance or pitch set changes, collect `{model, midi}` for every voice over one cycle (including art transposes) and call `bank.prewarm(set, [1])`, then `bank.prewarm(set, [0, 2])`. Add `Body` when resonance is above 0.
10. **Loudness.** Buffers are peak-normalised to 0.9, so set `trim[instrument]` per instrument. Start from `trim ≈ 0.5 / rms`, using the C4 layer 1 RMS in the table above (Felt Piano 0.19, Glass Bell 0.43, and so on), then tune by ear against the legacy sounds at equal volume.

## The sustained bass family (2026-12-23)

Drawbar Organ, Low Strings and Breath Sub are for Bass voices: they hold the chord's bass note under the scene, where Warm Bass strikes and fades.

- **Hold.** Their decays are long (16–80 s, 10–40 s and 15–60 s by register), so a held note falls only 1–3.5 dB from 0.6 to 2.5 s at MIDI 33–45 (Warm Bass: 18–25 dB). Each render is 9 s and ends in the usual fade to zero, so a note held past it still ends softly. The model's `tail` of 2 starts the Mixer's damper at `attack + Release` instead of `attack + Release/2`, with a time constant twice as long; at the default Release a note holds about 2.3 s, then fades.
- **Clear of the melody.** Energy above 1 kHz is at least 17 dB below the total in the bass (Low Strings −17 to −30 dB, Breath Sub about −60, Drawbar Organ below −35).
- **Level.** The trims put each about 3 dB under Warm Bass over a strike's first 1.5 s (`node scripts/mixer.mjs --bass`, MIDI 33/45/57 at velocities 85/100/125), so a held note is no louder over time than the struck bass it joins:

| Instrument | Trim | dB 0–1.5 s against Warm Bass (range) | dB 0–3 s |
| --- | --- | --- | --- |
| Drawbar Organ | 0.40 | −2.9 (−4.2 to −1.8) | −1.2 |
| Low Strings | 0.50 | −3.0 (−5.3 to −0.5) | −1.6 |
| Breath Sub | 0.44 | −3.0 (−4.1 to −1.7) | −1.0 |

- **Where.** Every instrument menu (Pads & bass), the Sound designer's bases (its keyboard plays them from C1, as for Warm Bass), and three New scene bass families over their chord beds: Drawbar organ and Low strings over the matching new Bass instrument beds (oscillator tables in `bassPatches` with the same slow beating, fundamentals 0.24 and 0.22), Breath sub over Sub bass. Their fallback patch is Pad (organ, strings) or Sine (sub).

## Grand Piano, measured

`node scripts/piano.mjs` measures the renders (medium touch unless said). Felt Piano is unchanged.

| What | Published | Grand Piano |
| --- | --- | --- |
| Prompt decay near E♭4 | about 8 dB a second [1] | 9.3 (C4 7.7) |
| Aftersound | under a quarter of that rate [1] | C4 1.5 dB a second (a fifth); E♭4 3.4 (over a third, so quicker than published) |
| Time to fall 20 dB, small upright | C3 3.8 s, C4 1.7, D4 3.3, A4 2.3, uneven from note to note [2] | C3 3.3, C4 1.95, E♭4 2.0, C5 1.5 |
| Stiffness B | 1e-5 to 1e-2 across the keyboard, least in the tenor | C2 1.7e-4, C3 1.5e-4, C4 3.3e-4, C5 9.4e-4, C7 8.6e-3 |
| Strings a note | one in the lowest octave, then two, then three | one below G1, two below C♯3, three above |
| Velocity | a harder felt opens the high partials | C4's 10th partial 12 dB nearer the first from soft to loud |
| Dampers | none on about the top 18 to 20 keys | none from F♯6; a time constant of 0.12 s in the bass to 0.045 s |

[1] G. Weinreich, [The coupled motion of piano strings](https://www.speech.kth.se/music/5_lectures/weinreic/motion.html). [2] K. Wogram, [The strings and the soundboard](https://www.speech.kth.se/music/5_lectures/wogram/decay.html). The two lectures were read; the formula for B follows Rigaud, David and Daudet (2013) from memory, so check its coefficients before quoting them.

- **Level.** Trim 1.65: a single note is close to Felt Piano's over its first half second. The pedal's Open Strings add under it (`openTrim`).
- **Stereo.** Each note leans to its side of the keyboard, low left and high right.
- **Phones.** A note takes about 10 ms on a laptop. Play waits up to 0.7 s for the first dozen (`startNotes`, `startHold`); on an emulated phone slowed four times the three built-in pieces then played without one stand-in.

## The original patches as Sound designer bases

`legacyModels` renders Glass, Felt, Marimba, Pad, Sine, Triangle, Square and Saw from their oscillator tables (`legacyPartials`, `legacyWaves`, which audio.ts now imports from instruments.ts): each oscillator a partial at its ratio and amplitude from zero phase, ringing for 1.8 s × its patch length, and a wave as its band-limited harmonics (up to 128, below 18 kHz) normalised to a peak of 1, as the browser normalises its waves. No velocity layers, as the oscillators have none. They are only Sound designer bases: the legacy names themselves still play their oscillators everywhere.

- **Level.** Each trim is the render's peak over 0.9, checked against the real oscillator strike (`node scripts/mixer.mjs --legacy`, MIDI 48/60/72, default envelope): within 0.5 dB over 0–400 ms and 0–1.5 s for every patch after the final trims (Glass 1.22, Felt 1.23, Marimba 1.30, Pad 1.56, Sine 1.14, Triangle 0.52, Square 0.57, Saw 0.54).
- **Timbre.** Spectral centroids match within a few percent below 1 kHz. Above that, the reduced-rate buffer's resampling images (about −54 dB near 12 kHz) lift a magnitude-weighted centroid slightly (Sine at C5: 604 Hz against 524 Hz), and Square and Saw stop at 18 kHz where the oscillators go to Nyquist (centroid about 6–10 % lower).
- **Limit.** The oscillators fall to silence over Release × length, so they ring longer at a long Release; a rendered base rings for 1.8 s × length whatever the Release. They match at the default Release (2.3 s). Ring time lengthens a user sound made from one.

## Rendered chord beds (`src/engine/beds.ts`)

Loops for the sustained pad (`padSound`) and bass (String section and Reed organ in `bassPatches`, whose harmonics set the level and stand in until the loops are ready). A scene without them plays the oscillators as before.

- **Seamless.** A loop is written as a spectrum and turned into sound by one inverse FFT of 2^17 or 2^18 samples (10.9 s at 48 kHz, 11.9 s at 44.1 kHz), so every partial, drift and breath of noise completes whole periods. The fundamental sits on a whole bin; the playback rate corrects its rounding (2.6 cents at G0, under 1 from G1), so the note is in tune.
- **Movement.** Each harmonic is played by two to five players a few cents apart, on whole bins too, so their beating closes over the loop. The lowest partials stay mostly with one centred player. A slow swell runs across the harmonics once or twice a loop.
- **Level.** The loop's A-weighted power is known from its spectrum, so the Mixer sets each note as loud as the oscillators it replaces.
- **Common tones.** A loop's place follows the audio clock, so a note held into the next chord crossfades with itself in phase.
- **Cost.** 5 to 16 ms a loop on a laptop, in steps of under 3 ms spread over idle slices. 1 to 2 MB each, inside the bank's budget. The next 30 s of chords are prepared ahead; a chord that starts too soon plays its oscillators and changes over in about a second once its loops are ready (a chord with Resonate keeps them).

`node scripts/mixer.mjs --beds`, 48 kHz, a four-note chord held for 23 s against today's oscillators (Low strings and Drawbar organ for the two basses). Clicks are measured as under Listening checks.

| Bed | A-weighted dB | RMS dB | Loop point | Chord change | Stop | Takeover | Centroid Hz (was) | ms a loop |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| String section | −0.2 | −4 | −2.3 | 2.5 | −4.7 | −21.6 | 652 to 793 (205) | 13.8 |
| Soft choir | −0.2 | −5.1 | 1.8 | −2.1 | −3.5 | −25.1 | 816 to 1067 (205) | 12.9 |
| Reed organ | −0.2 | −4.2 | −0.8 | 2.6 | −4.2 | −23.5 | 690 to 793 (205) | 9.6 |
| Glass harmonica | −0.2 | −1.3 | −2.8 | 2 | −4.7 | −14.8 | 334 to 399 (205) | 11.8 |
| String section (bass) | −0.3 | 0.7 | −3.9 | −1 | −4.5 | −22 | 166 to 210 (89) | 11.2 |
| Reed organ (bass) | −0.2 | 0 | −6.8 | −2 | −2.4 | −19 | 96 to 109 (71) | 4.7 |

A chord held into the same chord differs from one held through by about −134 dB. RMS is lower for the pads because their upper harmonics carry more of the loudness. Twelve Felt Piano notes at full velocity over a pad and bass loop at 100 peak at 0.35 to 0.37 through the full chain (0.39 over the oscillators). The changeover from the oscillators dips by up to 3.4 dB for a moment. One note alone swells by 4 to 7 dB over the loop (at most 10), a chord by less. With Resonate the pads sound 1 to 2.5 dB softer than the oscillators over the first two seconds. These are measurements: nobody has listened to the beds yet.

## Listening checks (`node scripts/mixer.mjs --quality`)

Through the real Mixer in an OfflineAudioContext at 48 kHz. A click is measured as the largest second difference (a high-pass that rises 12 dB an octave) in a short window at the event, in dB over the largest in the sound around it: the onset's first 3 ms against the next 17 ms, and the damper, a hard stop (`Mixer.stop`) and a retire (the polyphony budget's release), each against the 250 ms before it. A step or a broken ramp reads +20 dB or more. Dense peak is twelve voices at full velocity, bass-led and rising, over the chord bed, through the limiter and ceiling (the ceiling's knee is 0.9). Spread is the level of one strike over 0–1.5 s, every 6 semitones from C2 to C7 (E1 to E4 for bass sounds).

| Sound | Onset | Damper | Stop | Retire | Dense peak | Spread dB |
| --- | --- | --- | --- | --- | --- | --- |
| Felt Piano | −4.6 | −7.3 | −9.5 | −9.5 | 0.38 | 10.2 |
| Glass Bell | −12.8 | −2.7 | −6.2 | −6.3 | 0.19 | 4.0 |
| Celesta | −7.0 | −4.1 | −4.3 | −4.3 | 0.15 | 5.9 |
| Wood Marimba | −0.6 | −10.1 | −10.4 | −9.6 | 0.30 | 7.4 |
| Vibraphone | −5.8 | −5.6 | −3.5 | −3.6 | 0.19 | 4.1 |
| Harp | −12.2 | −8.3 | −8.0 | −8.0 | 0.25 | 8.3 |
| Kalimba | −9.5 | −5.0 | −5.8 | −3.6 | 0.24 | 3.4 |
| Singing Bowl | −11.4 | −1.2 | −4.1 | −4.5 | 0.15 | 6.3 |
| Soft Pad | −32.2 | −4.3 | −4.0 | −4.2 | 0.16 | 3.4 |
| Warm Bass | −4.1 | −4.6 | −5.4 | −8.1 | 0.27 | 3.6 |
| Drawbar Organ | −21.0 | −2.6 | +0.1 | +0.1 | 0.08 | 1.2 |
| Low Strings | −14.8 | −2.1 | −1.4 | −3.0 | 0.09 | 2.3 |
| Breath Sub | −44.4 | −0.4 | −5.4 | −6.7 | 0.09 | 0.9 |
| Sine (base) | −8.5 | −9.8 | −10.0 | −9.1 | 0.26 | 0.7 |
| Saw (base) | −12.4 | −9.9 | −9.8 | −9.8 | 0.07 | 1.5 |

The other original patches as bases read like Sine and Saw (Marimba ends before its damper). No sound clicks at any event (the organ's +0.1 dB at a stop is the fade simply continuing the held tone), and every stop and retire did take effect: 100–300 ms later the sound is 123–153 dB (stop) and 46–57 dB (retire) below what it was. No dense chord comes near the knee; the bass sounds play theirs over their own beds (Drawbar organ, Low strings, Sub bass). The struck instruments get quieter toward the top of the range, smoothly (no step between neighbouring registers over 3.7 dB, Harp's), as their decays shorten; that is their character and is left alone. `tests/sound-quality.test.mjs` holds the render-level checks (onset, spread and steps, the bass family's hold and spectrum, the legacy bases) and the browser test "Sound quality: …" the Mixer-level ones.
