# Many Voices, One Breath

A built-in composition on the Spokes view (Composition → Many Voices, One Breath).

## Artist note

This piece is a portrait of a voice made from many human voices. It begins as one thought: a six-pointed star, struck as one chord rolled round the circle. Then each arm unfolds into its own wave, and every note travels round the six arms in turn, so one idea is heard from six sides. A slow breath at the centre decides when the harmony moves, and after twelve minutes the arms fold back into the star, ready for the next conversation.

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
- **The star.** Each arm strikes 1/48 of a turn after the arm before it (`phase` 0°, 352.5°, 345° … 322.5°, arms in order round the circle). At the start and at the end of each cycle all six arms are the same straight line, each voice within 2 % of the radius of its copies: one six-armed star. The opening strike is that star as one chord, rolled round the circle over about 3 seconds.
- **The roll.** After that, one voice's six copies always sound round the circle in turn, 0.48–0.58 s apart, alternating Felt Piano and Celesta: the same thought from six directions, never six notes struck as one. The light of each strike travels round the star.
- Start → Together lands on the star (the start of each cycle); Apart jumps to where the arms are most spread.
- Alternate arms play chord tones from G3 (Felt Piano) and stepwise notes from E4 (Celesta): two interleaved triangles, two ways of hearing the same chord.
- Pan follows the arm's place on the stage. Chains are on, so each arm reads as one line, and the starlight is one thin constellation. Links are off, so no lines cross between the arms.

**Starlight (outer).** Ten Glass Bell voices, quiet, from B♭4 up to about C7, on the outer bands and spread evenly round the circle. They turn 15 down to 6 times a cycle, so each glimmers once every 48 seconds to two minutes.

**Harmony.** E♭ Lydian, eight related chords, bass-led, voiced as Shuffle voices its pads (`settleHarmony` in discovery.ts), written out in the preset:

E♭maj9 – Cm11 – A♭maj7♯11 – Gm9 – Fadd9/A – B♭sus4 – E♭/G – A♭6/9

The Fadd9/A carries the Lydian colour (A natural over E♭), and the ladder adds A natural as a tension over E♭ chords. One progression fills one cycle.

**Mix.** Sub bass under the chords, Resonance 60 (Mix → Resonance depth: body and bloom), Reverb 82, a little delay, soft attack (40 ms) and long release (7 s). It sits well under Night mode.

## Measured

- Calm bar (`node scripts/musicality.mjs preset "Many Voices, One Breath"`): 100, over the first ten minutes and over the whole 12-minute cycle.
- 1.68 strikes a second on average; between alignments the busiest seconds hold 4 strikes (95th percentile); 96 % of strikes between alignments fall alone or in twos and threes (89 % with the earlier sixth-of-a-turn offsets); 67 % of quarter-seconds are silent.
- 37 notes, 8 pitch classes, MIDI 31–96 (melody within E2–C7); no duplicate or shared notes in a group; pitch order 1; no semitone, minor-ninth or mud coincidences; roughness 95th percentile 0.45.
- The busiest second (26 strikes) is the opening star, as every arm voice rolls in over the first 3 seconds. Only its first strike (arm 0 with the starlight and the bass, 18 voices) counts as an alignment; the rest of the roll is counted between alignments, and the busiest seconds there still hold 4 strikes (95th percentile).
- Chords of 90 s each.
- 48 voices: the most a phone plays (`phoneVoices`), so phones play every voice.

## Choices made while measuring

- **The star is rolled, not struck in unison.** The first design had all six arms start together. Arms that are copies at the same phase strike together for ever: every strike is a six-voice unison, whatever notes or instruments the arms play, because the calm bar counts strikes, not pitches. Measured: score 92, only 7 % of strikes between alignments alone or in small groups (the bar is 80 %), 7 strikes a second (the bar is 5).
- **Other ways to a star, measured.** Alternate arms set the same distance either side of the rim (three arms in unison, then the other three) draw a perfect star but score 99: three-voice unisons push the busiest seconds to 6. Arms with different runs of turns would drift apart and meet only at the end of the cycle, but Spokes draws arms only for copies (the same speeds); different runs would spread each group round the whole circle.
- **The first build** staggered each arm by a sixth of a turn. It passed the calm bar, but the picture started as six arms at six different reaches, which read as a spiral, and neighbouring arms drew Links lines across each other a few minutes in.
- **1/48 of a turn per arm** keeps the arms copies (so they draw as one six-fold figure), never in unison, and close enough to read as one star at both ends of the cycle. 5°–20° per arm all score 100; 7.5° keeps the busiest seconds at 4 strikes and gives a roll of about 3 seconds, slow enough to hear each arm, short enough to hear one chord. The roll runs forward round the circle (arm 0, then 1 … 5), so the opening is heard at once rather than 23 seconds later.
- **Six voices an arm, not seven or eight.** Two breath voices, six arms of seven and eight stars make 52 voices, over the phone's 48.
- **The chord changes every ninth breath, not every breath.** A chord per breath (10 s) would fail the 40 s chord floor.

## How to hear it

Choose **Many Voices, One Breath** under Composition and press Play.

- At the start the six arms are one star, and its chord rolls round the circle. After that, each note travels round the six arms in turn.
- After a few minutes each arm has rippled into a wave along its spokes, the same wave in every arm. Listen for the climb outward after the voices line up.
- Near the end of the cycle the waves straighten, and at 12 minutes the arms fold back into the star.
- The chord changes every 90 seconds on the deep bass note. The Soft Pad breath marks each 10 seconds between.
- At 12 minutes everything is back where it began.

Try Pendulums or Orbits on the same scene to see the same music drawn differently. On Pendulums the voices strike twice a turn, so the scene is twice as busy.
