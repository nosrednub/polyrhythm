# Feel controls

Engine: `src/engine/macros.ts`. Tests: `tests/macros.test.mjs`. UI: the Feel tab, `src/components/Feel.tsx`, first in the desktop tab bar and the phone dock; browser tests in `tests/studio.browser.mjs` and `tests/mobile.browser.mjs`. The proposal is in `../../docs/plans/clearer-controls.md`, section 2A.

Six dials, each 0–100, over existing Score fields. They add no saved fields, so preset and favorite matching by `JSON.stringify` still works.

## API

- `readFeel(score, base?)` returns `{pace, density, depth, space, warmth, drift, mood, moodDistance}`. Values are 0–100 to one decimal. `mood` is the nearest mood preset, and `moodDistance` is its RMS gap.
- `applyFeel(score, change, base?)` returns a `Partial<Score>` holding only the fields that change. `change` takes any dials plus an optional `mood`; explicit dials override the mood's values.
- `feelStatus(score, base?)` returns `{available, readout}` per dial. The readout is a short plain line, for example "8 of 22 voices" or "1/2× speed · cycle 10:00".
- `feelInfo` gives each dial's label, low and high words, and a one-line caption.
- `feelMoods` holds the presets (Dawn, Night, Tide, Glass, Ember, Cathedral and Sleep), and `nearestMood(feel)` finds the closest one.
- `moodDirections` lists one-way moods. Only Sleep is one-way.
- `base` is the scene as opened (App's `baseline.current`). Density uses it as its ceiling, so a thinned scene can be filled back in.

## Rules

- One write rule for every dial. Each field has a curve onto 0–1: linear for levels, logarithmic for speed, frequency and time. The reading is the weighted mean of the field positions.
  - Moving the dial up moves every position `c` to `c+(1−c)·t`; moving it down moves it to `c·(1−t)`, with one `t` shared by all fields. A scene keeps its relative balance.
  - A hand-set value outside a curve stays as it is while the dial moves further out.
- A move of 0.6 or less from the current reading changes nothing. Writing back a reading, even one rounded to a whole number, is therefore a no-op, and a saved scene is untouched until a dial moves.
- Each dial owns its own fields, and no field belongs to two dials. Moving one dial never changes another dial's reading.
- Results always pass `validateScore`. The engine is deterministic and never mutates its input.

## Mapping

| Dial | Fields | Curve |
|---|---|---|
| Pace | `slowdown` only (the Speed menu field) | 1/8× at 0, 1× at 50, 4× at 100, log in each half, with detents at the menu's steps. `bpm`, turn counts and seconds never change, so reunions stay exact |
| Density, voices (list runs slow to fast) | `count` (the same field as Orbital voices) | Applies to Discovery, the journeys and automatic speeds. Floor: every Bass-role voice plus one. Ceiling: the larger of `base.count`, `ladder` and the current count. The top of the list goes first, which in Discovery is the highest and fastest voice. The `ladder` is kept, so the remaining voices keep their pitches |
| Density, voices (other order, e.g. Long Arc) | `layers[i].muted` | The fastest non-bass voices are muted first and unmuted in reverse order. Not available while a voice is soloed |
| Density, patterns | `ensemble.groupLayers[g].muted` | Groups rest fastest first (group 0, the high band). `groups` is left alone, because changing it retimes every group. Not available while a group is soloed |
| Depth | `resonance` ×2, `bass` 20–95, `pad` 15–85 | `bassOctave` is a threshold, not part of the mean. It goes to −1 when Depth is raised to 70 or more. It returns to the base scene's octave when Depth is lowered to 30 or less; without a base it is never raised |
| Space | `space` ×2 at 10–95, `delay` 0–50, `feedback` 15–65, `effectsLevel` 25–100 | `echoTime` is left alone, because retiming the delay stutters during a drag |
| Warmth | `tone` ×2 at 9000→1200 Hz (log), `attack` 3–300 ms (log), `release` 1.5–9 s (log) | Instruments are never swapped |
| Drift, voices | every layer's `humanize`, 0–40 ms | Timing only. Full reunions stay exact. `chaos`, `mode`, layer `drift` and `multiplier` are never written |
| Drift, patterns | `ensemble.drift` 0–1000, `noteDrift` 0–1200 | Deterministic speed spreads; phrases fan apart |

## Why

- **Density does not use step probability.** It drops strikes at seeded random, so reunions would lose voices. That is the "random" feel users dislike.
- **Drift does not use chaos.** Chaos moves notes along the scale or the voice ladder, which can put two voices on one pitch.
- **Warmth's `tone` filters only the reverb and echo send.** Dry notes keep their instrument's brightness, and the softer attack is the dry-path change. A master low-pass would need an engine change (see the Sleep plan's gentle profile).

## Moods

| Mood | Pace | Density | Depth | Space | Warmth |
|---|---|---|---|---|---|
| Dawn | – | – | 49 | 52 | 55 |
| Night | – | – | 57 | 64 | 72 |
| Tide | – | – | 52 | 62 | 62 |
| Glass | – | – | 44 | 52 | 48 |
| Ember | – | – | 53 | 50 | 76 |
| Cathedral | – | – | 60 | 76 | 66 |
| Sleep (one-way) | 33 | 25 | 25 | 80 | 88 |

- The six Discovery moods set character only: Depth, Space and Warmth.
  - Depth follows the Discovery Resonance ranges.
  - Space and Warmth sit near what Discovery v3 scenes read: about 55 and 64.
  - They leave Pace, Density and Drift alone. Drift means timing for voices and phrase spread for patterns, so one number can't serve both.
  - A Discovery scene's own mood changes only sound fields.
- Sleep is one-way. Each dial only moves toward calm: slower, sparser, lighter, more spacious, warmer. Drift is not touched.
  - A v1 discovery already at ¼× keeps its speed.
  - On a v3 scene Sleep gives ½× speed, fewer parts, attacks of 80 ms or more, an echo filter under 4 kHz and less Resonance. The bass octave is kept, so every voice stays above the bass.

## For the UI

- Pass only the dials the user moved. Re-read after each change: dials snap to what the fields can hold (Density moves in whole voices).
- **Compute a drag from the score at gesture start**, not by chaining each pointer event. The write rule squeezes fields together at the ends, so a drag to 100 and back would flatten a scene's balance if chained. Commit one undo step per gesture.
- Depth's bass octave has hysteresis: the same Depth reading can mean either octave, depending on the path.
- Thinning makes each remaining strike louder. `audio.ts` scales strikes by `√(7/count)`, so going from 22 to 8 voices is about +4 dB per voice. This is for the audio agent: Sleep may want a matching trim.
- `readFeel().mood` always names a mood, and most presets read as Glass. Show a mood label only when `moodDistance` is small (for example ≤ 5).
- Drift on voices sets `humanize`. That turns off the exact "Next partial meeting" readout (`nextPartial` in `rhythm.ts`), though full reunions stay exact.
- Density for voices is the Orbital voices control (or voice mutes, in fast-to-slow scenes), so both must show the same value. Without `base`, a scene's own count is its ceiling (Discovery v3 uses `ladder`), so Density could only thin.
- Hold `base` for the scene's lifetime. Clear it on Shuffle or open, not on edits.
- Pattern Density mutes groups, so those mutes appear in the group list. A user mute also counts as thinner.
- Apply the master dials to the master score. Of the fields here, `shareMusic` copies only `attack` and `release` into shapes, so route Warmth through it if shapes should follow.
- Use `feelStatus().available` to disable a dial that would do nothing, for example a two-voice scene or a soloed group.
