# Sunflower

A built-in scene for the **Seeds** view: a sunflower head that grows over the cycle.

## Concept

A sunflower packs its seeds by one rule. Each new seed grows a golden angle (about 137.5°, a turn divided in the golden ratio) round from the last, a little further out. No two seeds ever line up, the head fills evenly, and the eye finds spirals that count Fibonacci numbers, such as 13 one way and 21 the other.

In Sunflower each voice is a run of that one spiral. Every time a voice plays, it steps a golden angle round and drops its next seed. Low notes fill the centre and high notes the rim. Between meetings one seed falls at a time, glows and settles. When all twelve voices meet, the head is whole and it blooms, and the gold lattice between neighbours shows its spirals. Then the old head breathes out and fades while the new one starts from the centre.

Sunflower turns on **Seed spirals**, so the head stays alive once it looks full. Every melody note sends light along the spiral through its new seed, out to the rim and in to the centre. Neighbouring voices' spirals lean opposite ways, as a sunflower's 13 and 21 do, so over a minute you see both families pulse. When two voices play on the same beat, the light runs between them to the seed where their spirals cross, which flares. Each bass note sends a slow ring out from the centre. Settled seeds dim once the next seed in their band falls, so in every band the newest seeds read clearest, a front that travels from the band's inner edge to its outer edge over the four minutes. At the reunion the whole head lights at once.

## The math

- **Seeds.** Vogel's model: seed n sits at angle n × 137.508° from the top and √(n + ½) spacings from the centre, so every seed takes an equal share of the head.
- **Runs.** The head is shared out in lane order, the bass first, then the melody, low to high. Each voice takes as many seeds as it has turns a cycle, so its run is an annulus whose area matches how often it plays. The strike that ends turn k of a cycle lands on the voice's seed k. A voice's path between strikes is the spiral itself: a golden angle round each turn.
- **Lattice.** Each seed is joined to its two nearest neighbours among the seeds a Fibonacci number before it. These are the spirals (parastichies) a sunflower is read by.
- **The breath.** The head is a function of the beat. Seeds shown are the strikes so far this cycle. Just after the reunion the last cycle's head fades over a thirtieth of the cycle and drifts outward as it goes.
- **Timing.** Seeds keeps Orbits' timing exactly: each voice plays once a turn at its play point.
- **Spiral arms.** The Fibonacci steps split into two families by which way a golden-angle step of that size leans: 1, 3, 8, 21, 55 one way, 2, 5, 13, 34, 89 the other. An arm steps from seed to seed by the nearest of its family, so it follows the spiral the eye reads at each radius, 3, 5 and 8 near the centre, 13 and 21 at the rim. Voices take the two families in turn from the centre out. The light leaves the struck seed at about half the head's radius a second and fades over up to a second, sooner on fast voices.
- **Meetings.** Two voices meet between reunions only where their counts share a factor: 8, 18 and 34 halfway, 18 and 21 at the thirds, 11 and 55 at each strike of the 11. Two spirals that lean opposite ways cross at a seed: the light runs from each struck seed to that crossing. Near misses, such as the voices that almost meet at the golden sections of the cycle (0.382 and 0.618 of the way), only glow.
- **The growth front.** Each run fills from its inner edge to its outer edge, a seed a turn. A seed stays brightest until the next seed of its run falls, then settles over a fourteenth of the cycle to 40%, so the bright seeds mark how far each run has grown, even on the bass's slow runs.

## The score

- **Fibonacci turns.** Every Fibonacci number from 3 to 89, once: 3, 5, 8, 13, 21, 34, 55 and 89 turns in a 4-minute cycle. Neighbours turn at nearly the golden ratio, yet every count is whole, so all meet exactly once a cycle and never before.
- **Lucas turns.** Four more voices turn 11, 18, 29 and 47 times. The Lucas numbers follow the Fibonacci rule, each the sum of the last two, from another start, and a few real sunflowers show them. They bring the head to 333 strikes and 333 seeds.
- **The bass.** The conductor (Warm Bass, 3 turns) changes the chord on each strike, every 80 s. The breath (Soft Pad, 5 turns) sits with it at the centre of the head.
- **The melody.** Harp on 21, 13 and 8 turns, Glass Bell on 47, 29, 18 and 11 above it, Celesta chord tones on 89, 55 and 34 above those. In each group the fastest voice plays lowest, so every sweep after a reunion climbs, and the bands rise from the centre to the rim.
- **Harmony.** F major, I vi IV, bass-led, 80 s a chord. The IV falls home to I at every reunion. Voiced from the centre out under I: F1 F2, F3 C4 E4, G4 A4 C5 D5, A5 C6 F6.
- **Pace.** About 1.4 strikes a second.

## Calm bar

100 (`node scripts/musicality.mjs preset "Sunflower"`): distinct notes rising inside to outside under every chord, no semitone, minor-ninth or muddy coincidences, sparse between alignments, chords of 80 s.

## Where it lives

| Element | Code |
| --- | --- |
| The view: runs of the spiral | `seedLanes()`, `seedPoint()` and `seedRun()` in `resonance-desktop/src/visualizers/lanes.ts` |
| The head, the lattice, the glow, the breath | `resonance-desktop/src/visualizers/seeds.ts` |
| Seed spirals: arms, meetings, the bass's ring, the growth front | `seedArms()`, `seedArm()` and `seedLight()` in `resonance-desktop/src/visualizers/seeds.ts` |
| The piece | `sunflower()` in `resonance-desktop/src/engine/score.ts` |
| Tests | `resonance-desktop/tests/seeds.test.mjs` |
