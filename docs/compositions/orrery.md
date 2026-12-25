# Orrery: Venus Rose and Resonant Chain

Two built-in scenes for the **Orrery** view, where each voice is a planet on its own orbit and faint lines between the planets weave a figure that closes at the full alignment.

## Concept

An orrery is a clockwork model of a planetary system. In this view each voice is a planet on a circular orbit round a soft gold star, and it plays as it passes the top, as on Orbits. At fixed moments of the cycle a line is drawn between two planets, and the lines add up. Two planets that turn a and b times a cycle weave a figure with |a − b| petals, divided by any factor a and b share. The turn counts are whole numbers, so every figure closes exactly at the full alignment, then fades while the next one starts.

Two woven planets in **conjunction**, lined up on the same side of the star, make a glow along that line. The points where a pair lined up during the cycle are joined in the order they happened. That star polygon is how the pentagram of Venus appears. Choose **Angular coincidence** in Note trigger and each conjunction strikes as well.

## The math

- **Orbit sizes.** Kepler's third law: the square of a period is proportional to the cube of the orbit's size, so size grows as period^⅔. A voice that turns n times a cycle has period 1/n and size (1/n)^⅔.
  - The sizes are worked out from the melody's speeds and handed out smallest first in lane order, so low notes always sit inside.
  - Where the fastest voices play lowest, as in both pieces, the orbits keep Kepler's order: Venus sits at 0.72 of Earth's orbit, as in the sky.
  - Speeds very far apart are evened out, so the innermost orbit is at least 0.15 of the outermost and none crowd together.
  - Bass voices circle close to the star, the way a star wobbles round its system's centre of mass.
- **The weave.** Each pair is sampled on a fixed grid of the cycle: 72 lines a turn of its faster planet, between 360 and 1440 a cycle, always a multiple of 60, so figures of 2, 3, 4, 5, 6, 10, 12, 15 or 20 petals come out exactly symmetric.
  - The newest lines are brightest, and the rest settle to a faint gold.
  - **Weave** chooses the pairs: Neighbours, All pairs, each planet With the outermost, or Off.
  - **Weave fade** keeps the Whole cycle, or only the newest half (Long) or eighth (Short).
  - Everything is a function of the beat, so seeking and recording draw the same frame.
- **Conjunctions.** Two planets line up whenever their phases differ by a whole number of turns. That happens |a − b| times a cycle, at the same beats Angular coincidence strikes. Pairs that line up 3 to 12 times a cycle draw their polygon; the others only light their points.
- **Timing.** Orrery keeps Orbits' timing exactly: each voice plays once a turn at the top of its orbit.

## Venus Rose

### The astronomy

- Venus orbits the Sun in 224.70 days and Earth in 365.26 days.
- 13 orbits of Venus take 2921.1 days and 8 Earth years take 2922.1 days. The ratio is within 0.032% of exactly 13:8.
- It is a near-commensurability, not a true resonance: nothing in the dynamics holds it there, and over thousands of years the match drifts.
- Venus passes between Earth and the Sun (an inferior conjunction) every 583.9 days, 13 − 8 = 5 times in eight years. Each one falls about 3/5 of a turn (216°) round from the last, so joining them in order draws a pentagram.
- Drawing the line between the two planets at regular intervals over the eight years gives the well-known five-petal "rose of Venus".

### The score

- **Eight years in four minutes.** A year lasts 30 s: Earth turns 8 times a cycle, Venus 13 and Mercury 33.
  - Mercury really completes about 33.2 orbits in eight years, so 33 is close (0.7%) but not as exact as Venus.
  - The Moon is left out: it circles Earth, not the Sun, and has no place on this kind of orbit.
- **The bass marks the conjunctions.**
  - The conductor (Warm Bass, 5 turns) strikes at every inferior conjunction, every 48 s, the same moments the pentagram gains a point. It changes the chord there.
  - The breath (Soft Pad, 10 turns) adds the superior conjunctions between them, when Venus passes behind the Sun.
- **The planets.** Venus and Earth on Singing Bowl, the two top notes. Mercury on Celesta, inside a run of ten.
- **The run.** Nine more voices that are not planets join Mercury on 63 down to 18 turns, five apart: Harp, Celesta, Glass Bell, one note each up the register. Every count is a multiple of five from Earth's 8, so each line to Earth has the same five-fold symmetry as the rose. The fastest is lowest and innermost.
- **Harmony.** D major, I IV vi ii V, 48 s a chord. The V falls home to I at every reunion, as the pentagram closes.
- **Weave.** With the outermost: Earth to Venus weaves the rose, and Earth to the others finer roses inside it. **Unravel** winds each rose once and takes it up from its first line, so the figure stays clear.
- **The view.** Closer look comes nearer and draws back once a chord (48 s), so the whole figure shows as the Moon fills its ring and Venus passes.
- **Pace.** 441 strikes in four minutes, about 1.8 a second.

## Resonant Chain

### The astronomy

- TRAPPIST-1 is a small, cool red dwarf about 40 light-years away, with seven roughly Earth-sized planets, b to h, on orbits of 1.51 to 18.77 days.
- Neighbours' periods lie close to the ratios 8:5, 5:3, 3:2, 3:2, 4:3 and 3:2 (measured 1.603, 1.672, 1.506, 1.509, 1.342 and 1.519). It is the longest chain of near resonances known.
- Each set of three neighbours is also in a three-body (Laplace-type) resonance. Like the near-ratios, this is thought to keep the crowded system stable.

### The score

- **The chain made exact.** b to h turn 24, 15, 9, 6, 4, 3 and 2 times a cycle. Each neighbour pair is exactly 8:5, 5:3, 3:2, 3:2, 4:3 or 3:2, so the whole chain meets once a cycle. The real system only nearly repeats.
- **The chain again.** Three voices further in, on 96, 60 and 36 turns, repeat its first ratios: 8:5, 5:3, then 3:2 into b. They are not planets.
- **Kepler holds too.** For the seven planets alone the sizes, relative to h, are 0.19, 0.26, 0.37, 0.48, 0.63 and 0.76 for b to g, and the measured semi-major axes give 0.19, 0.26, 0.36, 0.47, 0.62 and 0.76. With the three inner voices the view evens the orbits out a little to make room.
- **The star.** Warm Bass on 5 turns changes the chord every 48 s, and a Soft Pad rings once a cycle, at the reunion.
- **The planets.** One run up the register, b lowest and h highest: Vibraphone for the three inner voices and b, Harp for c, d and e, Glass Bell for f, g and h.
- **Harmony.** E♭ major, I vi ii IV V, 48 s a chord.
- **Weave.** Neighbours: nested loops, cardioid-like curves that glow as they cross, each unravelled from its first line.
- **The view.** Closer look, before Tide's rising water.

## Not built: the Galilean moons

Io, Europa and Ganymede orbit Jupiter in a 1:2:4 period ratio, the Laplace resonance. Their mean longitudes satisfy λ_Io − 3λ_Europa + 2λ_Ganymede = 180° (librating by a fraction of a degree), so all three can never be in conjunction together.

A faithful piece would start Io half a turn apart from the others, and then the voices would never fully align. The studio would report no full alignment, against the calm bar's design of starting together. It is left for a later piece that wants that tension.

## Calm bar

100 for both: `node scripts/musicality.mjs preset "Venus Rose"` and `node scripts/musicality.mjs preset "Resonant Chain"`. Each has distinct notes rising inside to outside under every chord, no rubs, a first sweep that climbs, and chords of 48 s.

## Where it lives

| Element | Code |
| --- | --- |
| The view: Kepler orbits, the star, the weave, the conjunctions | `resonance-desktop/src/visualizers/orrery.ts` (`orreryLanes()`, `keplerSizes()`, `drawOrrery()`), loaded on first use through `src/visualizers/registry.ts` |
| Weave and Weave fade | `resonance-desktop/src/components/Orrery.tsx`, loaded on first use through `src/parts.tsx` |
| The pieces | `venusRose()` and `resonantChain()` in `resonance-desktop/src/engine/score.ts` |
| Tests | `resonance-desktop/tests/orrery.test.mjs` |
