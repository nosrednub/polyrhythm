# Feel controls

Engine: `src/engine/macros.ts`. Tests: `tests/macros.test.mjs`. Not yet wired to the UI. The proposal is in `../docs/plans/clearer-controls.md`, section 2A.

Six dials, each 0–100, over existing Score fields. They add no saved fields, so preset and favorite matching by `JSON.stringify` still works.

## API

- `readFeel(score, base?)` returns `{pace, density, depth, space, warmth, drift, mood}`. Values are 0–100 to one decimal, and `mood` is the nearest mood preset.
- `applyFeel(score, change, base?)` returns a `Partial<Score>` holding only the fields that change. `change` takes any dials plus an optional `mood`; explicit dials override the mood's values.
- `feelStatus(score, base?)` returns `{available, readout}` per dial. The readout is a short plain line, for example "8 of 22 voices" or "1/2× speed · cycle 10:00".
- `feelInfo` gives each dial's label, low and high words, and a one-line caption.
- `feelMoods` holds the presets (Dawn, Night, Tide, Glass, Ember, Cathedral and Sleep), and `nearestMood(feel)` finds the closest one.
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
| Density, voices | `count` (the same field as Orbital voices) | Floor: every Bass-role voice plus one. Ceiling: the larger of `base.count`, `ladder` and the current count. The top of the list goes first, which in Discovery is the highest and fastest voice. The `ladder` is kept, so the remaining voices keep their pitches |
| Density, patterns | `ensemble.groupLayers[g].muted` | Groups rest fastest first (group 0, the high band). `groups` is left alone, because changing it retimes every group. Not available while a group is soloed |
| Depth | `resonance` ×2, `bass` 20–95, `pad` 15–85 | `bassOctave` is a threshold, not part of the mean: it goes to −1 when Depth is raised to 70 or more, and back to 0 when it is lowered to 30 or less |
| Space | `space` ×2 at 10–95, `delay` 0–50, `feedback` 15–65, `effectsLevel` 25–100 | `echoTime` is left alone, because retiming the delay stutters during a drag |
| Warmth | `tone` ×2 at 9000→1200 Hz (log), `attack` 3–300 ms (log), `release` 1.5–9 s (log) | Instruments are never swapped |
| Drift, voices | every layer's `humanize`, 0–40 ms | Timing only. Full reunions stay exact. `chaos`, `mode`, layer `drift` and `multiplier` are never written |
| Drift, patterns | `ensemble.drift` 0–1000, `noteDrift` 0–1200 | Deterministic speed spreads; phrases fan apart |

## Why

- **Density does not use step probability.** It drops strikes at seeded random, so reunions would lose voices. That is the "random" feel users dislike.
- **Drift does not use chaos.** Chaos moves notes along the scale or the voice ladder, which can put two voices on one pitch.
- **Warmth's `tone` filters only the reverb and echo send.** Dry notes keep their instrument's brightness, and the softer attack is the dry-path change. A master low-pass would need an engine change (see the Sleep plan's gentle profile).

## Moods

| Mood | Pace | Density | Depth | Space | Warmth | Drift |
|---|---|---|---|---|---|---|
| Dawn | 50 | – | 49 | 52 | 55 | 20 |
| Night | 44 | – | 57 | 64 | 72 | 15 |
| Tide | 47 | – | 52 | 62 | 62 | 30 |
| Glass | 50 | – | 44 | 52 | 48 | 10 |
| Ember | 50 | – | 53 | 50 | 76 | 20 |
| Cathedral | 42 | – | 60 | 76 | 66 | 12 |
| Sleep | 33 | 25 | 25 | 80 | 88 | 0 |

- Depth follows the Discovery Resonance ranges.
- The other values sit near what Discovery v3 scenes read: Pace 50, Space about 55, Warmth about 64.
- Only Sleep thins a scene. On Discovery scenes it gives ½× speed, attacks of 80 ms or more, an echo filter under 4 kHz and less Resonance.

## For the UI

- Pass only the dials the user moved. Re-read after each change: dials snap to what the fields can hold (Density moves in whole voices).
- Density for voices is the Orbital voices control, so both must show the same value. Without `base`, a scene's own count is its ceiling (Discovery v3 uses `ladder`), so Density could only thin.
- Hold `base` for the scene's lifetime. Clear it on Shuffle or open, not on edits.
- Pattern Density mutes groups, so those mutes appear in the group list. A user mute also counts as thinner.
- Apply the master dials to the master score. Of the fields here, `shareMusic` copies only `attack` and `release` into shapes, so route Warmth through it if shapes should follow.
- Use `feelStatus().available` to disable a dial that would do nothing, for example a two-voice scene or a soloed group.
