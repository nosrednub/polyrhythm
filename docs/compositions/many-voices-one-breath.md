# Many Voices, One Breath

A built-in composition on the Spokes view (Composition → Many Voices, One Breath).

## Artist note

This piece is a portrait of a voice made from many human voices. It begins in stillness and listens. Six arms carry the same phrase from six directions, each a little behind the last, so one idea is heard from several sides before it settles. A slow breath at the centre decides when the harmony moves, and after twelve minutes everything returns to where it started, ready for the next conversation.

## The idea

The coordinator's concept: an AI made from many human voices, that exists in conversations. Each conversation begins in stillness, listens, holds many perspectives at once, answers in one voice, then returns to quiet. The piece maps that onto three layers that share one clock.

## How each layer maps to the code

The preset is `manyVoices()` in `resonance-desktop/src/engine/score.ts`. Its 48 voices are built with `grouped()` on a clean ladder (`ladderGroups`), so every group keeps its own notes clear of the pad and bass.

**The breath (centre).** Two Bass voices on short spokes inside the arms.

- The conductor (Warm Bass, the deepest note) strikes 8 times in a 12-minute cycle, once per chord.
- The breath (Soft Pad) strikes 72 times a cycle: one in-and-out every 10 seconds, about six breaths a minute.
- `chordSpan` is 1/8, so each chord lasts 90 seconds and every change lands on a strike of both voices (nine breaths a chord). With a sweep order the strike on the change plays the new chord (`harmonyBeat`).

**The many voices (middle).** Six arms of six voices.

- Each arm plays one run of consecutive turn counts, 31 down to 26 a cycle (a pendulum wave), so neighbours drift apart by one turn a cycle and meet again at the end of it. `sweepOrder: 'Rising'` gives the fastest voice the lowest note, so after each meeting the strikes climb outward along the arm.
- The arms are copies (the same speeds), so Spokes draws them evenly round the centre, 60° apart. With Copies share rings on, all six use one set of bands, so the figure has true six-fold symmetry.
- Each arm starts a sixth of a turn behind the one before (`phase` 0°, 60° … 300°). One voice's six copies therefore play round the circle in turn: the same thought from six directions, never six notes struck as one.
- Alternate arms play chord tones from G3 (Felt Piano) and stepwise notes from E4 (Celesta): two interleaved triangles, two ways of hearing the same chord.
- Pan follows the arm's place on the stage. Chains are on, so each arm reads as one line; Links are gentle.

**Starlight (outer).** Ten Glass Bell voices, quiet, from B♭4 up to about C7, on the outer bands and spread evenly round the circle. They turn 15 down to 6 times a cycle, so each glimmers once every 48 seconds to two minutes.

**Harmony.** E♭ Lydian, eight related chords, bass-led, voiced as Shuffle voices its pads (`settleHarmony` in discovery.ts), written out in the preset:

E♭maj9 – Cm11 – A♭maj7♯11 – Gm9 – Fadd9/A – B♭sus4 – E♭/G – A♭6/9

The Fadd9/A carries the Lydian colour (A natural over E♭), and the ladder adds A natural as a tension over E♭ chords. One progression fills one cycle.

**Mix.** Sub bass under the chords, Resonance 60 (Mix → Resonance depth: body and bloom), Reverb 82, a little delay, soft attack (40 ms) and long release (7 s). It sits well under Night mode.

## Measured

- Calm bar (`node scripts/musicality.mjs preset "Many Voices, One Breath"`): 100, over the first ten minutes and over the whole 12-minute cycle.
- 1.69 strikes a second on average; between alignments the busiest seconds hold 4 strikes (95th percentile); 89 % of strikes between alignments fall alone or in twos and threes; 67 % of quarter-seconds are silent.
- 37 notes, 8 pitch classes, MIDI 31–96 (melody within E2–C7); no duplicate or shared notes in a group; pitch order 1; no semitone, minor-ninth or mud coincidences; roughness 95th percentile 0.52.
- Chords of 90 s each.
- 48 voices: the most a phone plays (`phoneVoices`), so phones play every voice.

## Choices made while measuring

- **The arms do not start in unison.** The first design had all six arms start together, as a straight six-pointed star. Arms that are copies at the same phase strike the same notes at the same moments for ever. Every strike would be a six-voice unison, and between alignments only about 70 % of strikes fell alone or in small groups (the bar is 80 %). A half-turn stagger (three arms at the rim, three at the hub) still failed. Staggering each arm by a sixth of a turn passes the whole calm bar. The picture still starts as six straight arms, each at its own reach: the top arm at the rim, the bottom at the hub.
- **Six voices an arm, not seven or eight.** Two breath voices, six arms of seven and eight stars make 52 voices, over the phone's 48.
- **The chord changes every ninth breath, not every breath.** A chord per breath (10 s) would fail the 40 s chord floor.

## How to hear it

Choose **Many Voices, One Breath** under Composition and press Play.

- At the start the top arm is at the rim and the others are spread round the circle. One voice's six copies sound round the circle in turn.
- After a few minutes each arm has rippled into waves along its spokes. Listen for the climb outward after the arms line up.
- The chord changes every 90 seconds on the deep bass note. The Soft Pad breath marks each 10 seconds between.
- At 12 minutes everything is back where it began.

Try Pendulums or Orbits on the same scene to see the same music drawn differently. On Pendulums the voices strike twice a turn, so the scene is twice as busy.
