# Singing Sand

A built-in scene for the **Plate** view: cymatics on a square Chladni plate.

## Concept

Bow the edge of a metal plate dusted with sand and it rings in one of its standing-wave patterns. The sand is shaken off the parts that move and settles on the still lines between them, the nodal lines, so each pattern draws its own figure. Ernst Chladni showed these figures in 1787.

In Singing Sand each voice is a small wheel at the plate's edge. When it touches the plate it plays, and the plate rings in that voice's pattern. Low notes ring simple patterns and high notes intricate ones. Between alignments one voice at a time leads the figure and the sand flows from one pattern to the next. When the voices meet, their patterns add up into one rich figure, still mirrored on both diagonals, and the plate blooms.

## The math

- **Patterns.** A free square plate's modes are approximately u(x,y) = cos(nπx)·cos(mπy) + cos(mπx)·cos(nπy) on the unit square, with m < n and m + n even. Every one of these figures, and every sum of them, is mirrored across both diagonals. The plate's frequency rises with m² + n², so the voices take them in that order: the bass (0,2) and (1,3), then the melody from (0,4) up.
- **The figure.** The plate holds the sum of the patterns struck lately, each with a quick rise and a tail set by the note's release. Each grain of sand moves from its home toward the nearest still line of that sum (one Newton step, no longer than half the line spacing), as far as the plate's energy carries it. Nothing is remembered between frames: the picture is a function of the beat, so seeking and recording draw the same sand.
- **Timing.** Plate keeps Orbits' timing exactly: each wheel plays once a turn as it touches the plate.

## The score

- **Seventeen voices.** Two bass voices and fifteen melody voices on consecutive turns, 27 down to 13 a four-minute cycle. The fastest plays lowest, so every sweep after a reunion climbs.
  - The conductor (Warm Bass, 6 turns) changes the chord on each strike, once every 40 s; the breath (Soft Pad, 12 turns) strikes twice a chord.
  - They take one run up the register, a note a voice: five on Vibraphone, five on Harp, five on Glass Bell.
- **Harmony.** D major, six chords, bass-led: I vi IV V I vi, 40 s each.
- **Space.** A long, bright room, and Shimmer for the plate's ring.
- **Pace.** About 1.3 strikes a second, so between alignments the figure follows one voice at a time.

## Calm bar

100 (`node scripts/musicality.mjs preset "Singing Sand"`): no shared notes within a group, no semitone, minor-ninth or muddy coincidences, sparse between alignments, chords of 40 s.

## Where it lives

| Element | Code |
| --- | --- |
| The view: wheels and modes | `plateLanes()` in `resonance-desktop/src/visualizers/lanes.ts` |
| The sand, the lines, the bloom | `resonance-desktop/src/visualizers/plate.ts` |
| The piece | `singingSand()` in `resonance-desktop/src/engine/score.ts` |
| Tests | `resonance-desktop/tests/plate.test.mjs` |
