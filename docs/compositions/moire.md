# Moiré: Silk and Rosette

Two built-in scenes for the **Moiré** view. Each voice turns a fine grating as it circles, and where two gratings overlap their interference draws large, slow shapes. The voices close in speed make the slowest shapes, and everything clears when the voices meet.

## Concept

Lay one fine pattern of lines over another and a third, much larger pattern appears that is in neither: a moiré. It is what you see through two layers of net curtain, or in watered silk, the fabric that gave it its name. Turn one layer a little and the large pattern swings round a long way: a small change in the fine lines makes a big, slow change in the moiré.

In this view each melody voice rides Orbits' rings and plays at the top with Orbits' own timing. It also carries a grating that turns with it:

- **Rings** (the default): circles, centred a little way from the stage centre toward the voice.
- **Spokes**: rays from a point toward the voice, turning with it.
- **Lines**: straight lines along the voice's radius.

Each grating's angle is its voice's phase. The voices turn a whole number of times a cycle, so every grating, and every moiré between them, is back where it began at the full alignment.

## The math

### Why the shape beats at the difference of the turns

Take two voices that turn a and b times a cycle. At time t (in cycles) their gratings sit at angles 2πat and 2πbt.

- Turn the whole stage by −2πat and the first grating is back where it started. The second now sits at 2π(b − a)t.
- So the moiré of the pair, seen from the first grating, depends only on the angle between them, (a − b) turns a cycle.
- The same shape therefore comes round |a − b| times a cycle, each time turned as a whole.
- Two fast voices close in speed (say 31 and 30 turns) make a moiré that changes once a cycle, as slowly as two slow voices one turn apart. The slow beat between fast voices is visible.

What the moiré does as a whole depends on the grating. It is not, in general, a figure turning at |a − b|:

- **Rings.** The two centres are d = 2e |sin(π(a − b)t)| apart, where e is how far each centre leans out. The fan opens and closes |a − b| times a cycle. Its axis lies at the mean of the two voices' angles, so the fan is carried round at (a + b)/2 turns a cycle.
- **Spokes** behave the same way: the arcs open and close as the centres part and meet.
- **Lines.** A grating of straight lines looks the same after half a turn, so the moiré of two line gratings returns 2 |a − b| times a cycle.
- **Several voices.** The whole figure of three or more voices returns as often as the greatest common divisor of their turn differences. For Silk and Rosette, whose neighbours are one or two turns apart, that is once a cycle.

`moireBeats()` in `moire.ts` gives the count for a pair, and `moire.test.mjs` checks the rotation. It turns the stage so that one moment's gratings match the gratings C/|a − b| later, and the glow at every point matches the glow at the turned point.

### What each grating draws

A grating of spacing p lets light through as ½ (1 + cos φ), where φ = 2π × (distance across the lines) / p. Two gratings over each other multiply. The product of the two cosines is the sum of two terms:

- ½ cos(φa + φb), as fine as the gratings themselves;
- ½ cos(φa − φb), which changes slowly where the two gratings are nearly alike.

The second term is the moiré. Its fringes lie where φa − φb is a whole number of turns.

- **Rings**, centred at Oa and Ob: φ = 2πρ/p, with ρ the distance from each centre.
  - Fringes lie where ρa − ρb = mp: hyperbolas with foci Oa and Ob.
  - There are at most about 2d/p of them, since |ρa − ρb| can never exceed d.
  - Away from the centres each hyperbola runs out along two straight rays, so the moiré is a fan of about 4d/p soft rays through the point midway between the two centres, near the middle of the stage.
  - At the full alignment d = 0 and the fan closes.
- **Spokes**, n rays a grating: φ = n(α − θ), with α the direction from the grating's centre.
  - Fringes lie where αa − αb is constant: by the inscribed angle theorem, arcs of circles through both centres.
  - They are drawn here as arcs and swirls round the middle of the stage.
- **Lines** at angles θa and θb: straight fringes.
  - The difference term has spacing p / (2 |sin((θa − θb)/2)|), wide only when the two gratings are nearly parallel.
  - The sum term has spacing p / (2 |cos((θa − θb)/2)|), wide when they are nearly opposite.
  - So Lines draws broad waves while two voices are near the same angle or opposite angles, and fine crosshatch between.

### Why the glow is computed, not left to the lines

Thin bright lines on a dark stage barely interfere: added light has no product term. Fine lines drawn at screen resolution would also alias, and an aliasing moiré would depend on the screen rather than the music.

So the view works out the moiré term itself (`moireSampler`, `moireField`) for each pair of neighbouring gratings, inside to outside:

- **Grid.** It is computed on a grid of cells (176 a side at Full) and smoothed as the grid is scaled up.
- **Too fine.** It fades out where its fringes are narrower than two grating spacings or two and a half cells. The fringe spacing comes from the gradient of φa − φb, worked out exactly for each kind of grating. The stage never shimmers in space; the speed limit below keeps it from flickering in time.
- **Too wide.** It fades out too where its fringes are wider than the stage. As two gratings coincide, the moiré clears rather than washing the stage with light.
- **Shape of the light.** Each pair's glow is squared, so the bright fringes stay narrow. It is tinted with the pair's two colours leaned toward gold, under a soft lens that fades to nothing at the edge.

The fine lines are drawn faintly on top, in each voice's colour, so you can see what makes the glow.

### Light and strikes

- A strike brightens its voice's lines and both of its pairs' glow, fading over a couple of seconds.
- A bass strike lifts the whole light. Bass voices carry no grating: they are the lamp.
- The light breathes gently with the chords.
- The glow never flickers. For each pair the view bounds how many times a second its fringes can sweep past a point at the playback speed (Rings: lean × (ωa + ωb) / p, exactly; Spokes and Lines: estimates from the turn between them and their motion, checked frame to frame by the tests). It fades the pair's glow between 1.5 and 3.5 a second. Silk and Rosette glow fully at 1× and a little less at 2×. From 4× up, or on scenes whose voices turn fast (The Great Convergence, Celestial Clockwork), the glow rests and the fine lines carry the picture.
- The fine lines would race past at fast playback too, so they fade instead of strobing. Each kind fades once it moves more than a quarter of its spacing in a frame.

### Limits

- **Gratings.** At most six gratings at Full, then five and four at the lower Detail levels. Past the cap, an even spread of the lanes keeps the inner and outer voices.
- **Who carries one.** Bass, drum and silent voices carry none.
- **Spacing.** Lines are never closer than 4.5 px, so a phone screen never aliases them.
- **Cells.** Never under 2.5 px, so a phone computes fewer.

## Silk

The slow, meditative piece. Its name is the fabric: moiré silk is pressed so that its own threads draw this kind of watered pattern.

- **Four Glass Bell voices** on 11, 10, 9 and 8 turns of a 4-minute cycle, the fastest lowest. Every neighbouring pair differs by one turn.
  - Each pair's fan opens and closes once a cycle.
  - In the first seconds after the reunion a single huge soft petal opens from the centre.
  - It splits into a fan of rays, the rays multiply toward the middle of the cycle, then gather back into one petal and clear as the voices meet.
- **The bass.**
  - A Drawbar Organ on 4 turns conducts: it changes the chord every minute.
  - Low Strings on 12 turns breathe three times a chord, over a Low strings chord bed.
- **Harmony.** B♭ major, I vi IV V, 60 s a chord, bass-led. The V falls home to I at each reunion.
- **Pace.** 54 strikes in four minutes, about one every four and a half seconds; 96 % of quarter-seconds are silent.
- **Sweeps.** The fastest plays lowest, so every sweep after a reunion climbs.

## Rosette

The richer piece, on **Spokes**.

- **One wave of six voices** on 16, 15, 13, 12, 10 and 9 turns, the fastest lowest.
  - They take six chord tones, rising outward: Vibraphone for the inner three, Celesta for the outer three.
  - Neighbouring pairs differ by one and two turns, so some arcs open once a cycle and some twice.
  - Their swirls cross and part, and the whole figure returns once a cycle.
  - After each reunion the strikes climb from the innermost voice to the outermost, across both instruments.
- **The bass.** A Warm Bass on 5 turns changes the chord every 48 s, and a Soft Pad rings once a cycle, at the reunion.
- **Harmony.** A♭ major, I vi ii IV V, bass-led.
- **Pace.** 81 strikes in four minutes, about one every 3 s.

## Calm bar

100 for both: `node scripts/musicality.mjs preset "Silk"` and `node scripts/musicality.mjs preset "Rosette"`.

- Distinct notes rise inside to outside under every chord.
- No semitone, minor-ninth or bed rubs, and no mud.
- The first sweep climbs.
- Chords last 60 s and 48 s.

## Where it lives

| Element | Code |
| --- | --- |
| The view: gratings, the interference field, strikes and limits | `resonance-desktop/src/visualizers/moire.ts` (`moireState()`, `moireSampler()`, `moireField()`, `drawMoire()`), loaded on first use through `src/visualizers/registry.ts` |
| The rings and markers on top | `resonance-desktop/src/visualizers/orbits.ts`, which draws Moiré as Orbits |
| Grating and Line density | `resonance-desktop/src/components/Moire.tsx`, loaded on first use through `src/parts.tsx` |
| The pieces | `silk()` and `rosette()` in `resonance-desktop/src/engine/score.ts` |
| Tests | `resonance-desktop/tests/moire.test.mjs` |
