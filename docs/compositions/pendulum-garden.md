# Pendulum Garden

A composition and a new kind of scene for Resonance: the **Harmonograph**, a fourth arrangement beside Individual voices, Repeating groups and Conversation.

## Concept

A Victorian harmonograph is a table of pendulums with a pen on top. Set swinging, the pendulums pull the pen to and fro and up and down. They lose a little energy on every swing, so the figure slowly shrinks toward the centre, and when the swings are tuned to a simple ratio the line traces a rosette that turns as it decays. One pen draws one continuous line, so the eye can follow it, which a Lissajous view with many voices never allowed.

Pendulum Garden gives each pen two bells. Where the pen crosses the vertical centre line it rings its lower note; where it crosses the horizontal line, its higher one. So the ratio of the pendulums is heard as a polyrhythm: a pen swinging a fifth (2:3) rings its low bell twice for every three high ones. A slight detune makes the figure turn and the two rhythms drift against each other, then meet again where the figure comes round. The pens start loud and settle to quiet with the swing. Then the pendulums are lifted and swung again, a new chord begins, and the next drawing takes the next ratios from a fixed sequence.

## The math

Each pen's position is a sum of two damped sinusoids on each axis (`pendulum.ts`):

- x(t) = e^(−d·t)·sin(wx·t + px) + r·e^(−1.6d·t)·sin(wr·t + pr)
- y(t) = e^(−d·t)·sin(wy·t + py) ± r·e^(−1.6d·t)·cos(wr·t + pr)

The first term of each axis is a lateral pendulum, and the second is a rotary pendulum that moves both axes in a small circle.

- **Ratios.** wx : wy is a ratio from a small table: octave 1:2, fifth 2:3, fourth 3:4, major third 4:5 and minor third 5:6. Each pen swings about 0.3 cycles a second (x and y together), so its cycles a drawing are whole numbers: 12 and 18 for a fifth in a 96 s drawing.
- **Detune.** One axis gains (or loses) a whole or half number of cycles a drawing (Figure turn, ½ to 3). Each pen turns its own way, chosen from the seed.
- **The rotary term.** It runs at the mean of the two lateral frequencies with r = 0.18, decays faster, and gives the curves their slight asymmetry.
- **Damping.** d is set so the swing falls to 20 % at 90 % of the drawing. That is the strike floor: past it the pens settle in silence until the next swing.
- **Strikes are exact.** A pen strikes where x or y crosses zero (Crossings), or where it turns back (Turns, the zeros of the slope, which is itself a damped sinusoid). The lateral term dominates: at each of its extremes the rotary term is smaller. So each stretch between two of its extremes, known in closed form at θ = atan(w/d) + mπ, holds exactly one sign change. A fixed 60 bisections place it to a few ulps. No step size or frame rate is involved, so a seek hears exactly what playback does. The engine test checks every strike against a brute-force scan of 60,000 samples a drawing.
- **The bass pen.** A slower pendulum, three swings a drawing, with its phase set to −atan(d/w), so its turns fall exactly on every sixth of the drawing, the first with the swing.
- **Recall.** Drawing n's seed is the n-th in a fixed hash sequence from the scene's seed. The seed sets the ratios (a seeded order of the allowed set, so pens differ when they can), the phases (each a sixth to a third of a turn past a quarter, so no axis starts on a line or at a turn), the spin of the detune and which axis is faster.

## Pitch and harmony

- **One note per lane per drawing.** Each pen has two lanes, x and y. Each drawing they take 2 × pens rising notes from the chord's clean pool (`ladderTones` with the bed): chord tones when there are enough, spread over the Pen register, in the order pen 1's x, pen 1's y, pen 2's x, and so on.
  - So x crossings sound below y crossings, and the inner pens (drawn smaller) below the outer ones.
  - Notes never rub: there are no semitones, minor ninths or muddy low intervals between them.
- **One chord per drawing.** The chord moves at each swing (`penChordWindow`, through `chordAt`), so a Harmony walk plugs straight in.
- **The bass pen** strikes the chord's bass at its turns, and the bed sounds the chord at each swing, so every change is bass-led.
- **Velocity follows the swing left**: strong at the swing, soft by the strike floor.
- **Alignments.** Two pens striking within 60 ms bloom on the stage and sound a little fuller.

## How each element maps to the code

| Element | Code |
| --- | --- |
| Swings, ratios, seeds, the root finder | `resonance-desktop/src/engine/pendulum.ts` |
| Strikes, notes, chord clock, parts, cache (LRU, 16 drawings) | `resonance-desktop/src/engine/harmonograph.ts` |
| Dispatch (`crossings`, `note`, `cycleBeats`, `chordWindow`) | `rhythm.ts`, `score.ts` |
| The calm bar's reading | `musicality.ts` ([musicality.md](../musicality.md#harmonograph-scenes)) |
| The view | `resonance-desktop/src/visualizers/harmonograph.ts` |
| Panels: Rhythm, Music, Layers, Visuals | `resonance-desktop/src/components/Harmonograph.tsx` |
| The Rosette tile | `ShapePalette.tsx` |
| The pens as child rows in Layers | `stack.ts` (`layerGroups`), `LayersPanel.tsx` |
| The piece | `pendulumGarden()` in `score.ts`, pinned by `tests/fixtures/pendulum-garden.json` |

### The view

- **Centre lines.** Faint lines show where the pens strike. Each crossing lights a short stretch of the line it crossed.
- **Lines.** Each pen draws a fine, luminous line in its palette colour.
  - **Line fade:** Short, Long, or the Whole drawing, as on paper.
  - **Line width** sets the thickness.
  - **Symmetry** draws 2, 3 or 6 rotated copies.
  - Lines are sampled on a fixed grid of each drawing into a buffer that grows only to the drawing's end. Finished stretches are cached as `Path2D` chunks in the pen's own units and reused every frame.
- **Strikes.** A ring opens at the pen when it strikes. Two pens striking together bloom in gold, and Links joins them.
- **Cue lead** closes a ring where each pen will next strike.
- **Pen tips.** The tips glow (Bloom), dim as the pens are lifted at the end of a drawing, and land with a closing ring at the swing.
  - The last drawing's lines fade out over three seconds.
- **The rig (Show rig).** At the foot of the stage each pen has two crossed rods, one swinging side to side and one up and down. The bass pen swings in gold beside them.
- **Pitch layout** High inside draws the high pens inside.

## How to hear it

Choose **Pendulum Garden** under Composition, or **Harmonograph** on the left (the Rosette tile) for any scene; your voices, groups and conversation stay saved.

- Press Play.
- Follow one pen's line: each time it crosses the vertical line you hear its low bell, and the horizontal line its high bell.
- After 96 seconds the pens are lifted, the chord moves, and new ratios swing.

To compare, use these controls:

- **Rhythm:**
  - Pens 1 hears a single pendulum's polyrhythm.
  - Ratios **Octaves** gives the classic bowl figure.
  - Figure turn **None** holds the figure still.
  - Strike at **Turns** rings at the edges instead.
- **Visuals:**
  - Line fade **Whole drawing** keeps the whole picture, as a harmonograph leaves it on paper.
  - **Symmetry** 6 makes a kaleidoscope.

## Numbers

Pendulum Garden over six drawings (576 s):

- calm bar 100;
- 2.27 strikes a second (1.72 with the three pens it had before 2026-12-23);
- roughness p95 0.53;
- no semitone or bed rub;
- nothing outside the harmony;
- chords of 96 s.

Strike at Turns gives the same density. Other settings stay on the bar:

| Setting | Strikes a second | Calm bar |
| --- | --- | --- |
| One pen | 0.64 | 100 |
| Two pens | 1.19 | 100 |
| Four pens on every ratio, detune 3 | 2.27 | 100 |
