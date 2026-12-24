# Epicycles: Rose Window and Mandala

Two built-in scenes for the **Epicycles** view, where the voices are a chain of turning arms and the tip of the last arm draws a figure. The figure closes exactly when the voices come home together.

## Concept

Ptolemy drew the planets on circles riding on circles. Fourier showed that any closed curve can be drawn that way, as a sum of circles turning at whole-number speeds.

In Epicycles each voice is one arm:

- The bass is the first and longest arm, pinned at the centre.
- Each later arm is pinned to the tip of the arm inside it, shorter and higher in pitch than the one before.
- Each arm turns at its voice's own speed and plays as it points straight up from its joint. That is the same moment Orbits plays, so the strikes are unchanged.
- A struck arm flashes along its length. The circle each arm sweeps round its joint shows faintly.

The tip of the last arm is a pen. Between meetings it wanders through loops and petals. As the cycle ends it reaches the last stroke, and every arm points up at once. The figure lights up whole, then breathes out and fades while the next one starts.

## The math

**The pen is a Fourier series.** Take arm j with length Lⱼ, direction σⱼ (+1 forward, −1 back) and nⱼ turns in a period T. Every arm starts pointing up, and the plane is read as complex numbers with y up. The pen is then

  z(t) = i · Σⱼ Lⱼ · e^(−2πi · σⱼ nⱼ · t / T)

This is a finite trigonometric polynomial, a Fourier series with a handful of terms.

**It closes.** Every nⱼ is a whole number, so z(t + T) = z(t). The pen's path is a closed curve, and it is first complete after T / g, where g is the gcd of the nⱼ. That is the lcm of the arms' own periods, the moment every arm is back where it began. The view draws over the return the Full alignment readout counts to (`figureReturn`), which is that same moment.

- The preset turn counts have gcd 1, so each figure takes one whole cycle.
- At the reunion every arm points up, so the pen is at the top, the whole reach from the centre.

**Symmetry.** Suppose every signed rate fⱼ = σⱼnⱼ is one more than a multiple of m. Then z(t + T/m) = e^(−2πi/m) · z(t). The figure maps onto itself when turned by 1/m of a turn, so it has m-fold symmetry.

- Arm spin Alternate makes every other fⱼ negative. That is what folds the curve into stars and petals instead of outward loops.

**Lengths.** The lengths share the stage's reach and always sum to the same total:

- Harmonic: 1, 1/2, 1/3…
- Golden: each 1/φ (about 0.62) of the arm inside it, so the inner arms lead.

**Caveats.** The figure closes only when every arm makes whole turns:

- Drift or a speed ratio never closes. The view keeps a rolling cycle instead.
- Start phases that never return also keep a rolling cycle.
- Glide's first cycle sheds its starting angles, so that first figure differs from the ones after it.

**A function of the beat.** Every point is read from each voice's phase. Seeking, recording and captures draw the same frame, and timing never reads the drawing.

## Rose Window

Nine arms, a six-fold rose, once a minute.

- **Rates.** With Arm spin Alternate the chain turns at 1, −11, 7, −17, 13, −29, 25, −23 and 19 turns a cycle. Each is one more than a multiple of 6, so six petals with a hexagon of tracery inside them.
- **The bass.** The conductor (Warm Bass, 1 turn, the longest arm) sounds once a cycle as the figure completes and changes the chord each time: A major, I vi IV V, a chord a minute.
- **The melody.**
  - Harp chord tones on 11 and 7 turns.
  - Glass Bell steps above them on 17 and 13, and Celesta above those on 29, 25, 23 and 19.
  - In each group the fastest plays lowest, so every sweep after a reunion climbs.
  - Voiced from the centre out: A1, C♯4 E4, F♯4 B4, E5 F♯5 A5 B5 (under I).
- **Pace.** 145 strikes a minute, about 2.4 a second. Pipe-organ bass bed, Aurora palette, Trail 55.

## Mandala

Twelve golden arms, an eight-fold mandala over five minutes.

- **Rates.** With Arm spin Alternate and Arm lengths Golden the chain turns at 1, −7, 25, −23, 17, −39, 33, −31, 57, −55, 49 and −47 turns a cycle. Each is one more than a multiple of 8.
  - The −7 arm, the second longest, draws an eight-pointed star.
  - The outer arms hang rings of loops round it.
  - The 1-turn arm walks the figure once round the centre over the cycle.
- **The bass.**
  - The breath (Soft Pad, 1 turn) is the longest arm and sounds only at the reunion.
  - The conductor (Warm Bass, 7 turns) changes the chord every 43 s: G major, I vi iii IV I ii V.
  - The V falls home to I as the figure completes.
- **The melody.**
  - Vibraphone chord tones on 25, 23 and 17 turns.
  - Singing Bowl steps above them on 39, 33 and 31, and Celesta above those on 57, 55, 49 and 47.
  - In each group the fastest plays lowest.
- **Pace.** 384 strikes in five minutes, about 1.3 a second.

## Calm bar

Both score 100. Check with `node scripts/musicality.mjs preset "Rose Window"` and `preset "Mandala"`:

- distinct notes rising along the chain under every chord;
- no semitone, minor-ninth or muddy coincidences;
- sparse between alignments;
- chords of 43 s or longer.

## Where it lives

| Element | Code |
| --- | --- |
| The chain at a beat (joints, lengths, spins) | `epicycleLanes()`, `epicycleChain()`, `epicycleLengths()`, `epicycleSpin()` in `resonance-desktop/src/visualizers/epicycles.ts`; `laneLocal('Epicycles', …)` in `lanes.ts` |
| The pen's figure, the fade at the return, the flashing arms | `epicycleBlock()`, `epicyclePen()`, `drawEpicycles()` in `epicycles.ts` |
| Arm spin and Arm lengths | `armSpin`, `armLengths` on the score; Visuals → View |
| Whole figure: the coming figure shown faintly from the first beat, on in both pieces | `figureAhead` on the score; Visuals → View |
| The pieces | `roseWindow()` and `mandala()` in `resonance-desktop/src/engine/score.ts` |
| Tests | `resonance-desktop/tests/epicycles.test.mjs` |
