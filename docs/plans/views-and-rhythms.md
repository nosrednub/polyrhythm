# Views and rhythms: plan

Status: proposed (2026-12-22). Increment 3 is built: View rhythm (`trigger:'View'`) with Bell on Pendulums and Bow on Strings, stored as `figure?:{bell?,bow?}` in degrees of a turn (defaults 30° and 60°; the dials are Bell angle and Bow angle). Bell at 30° is the "half the swing" bell below (strikes at 1/12 and 5/12 of a turn, gaps 1/3 and 2/3). Bow places voice markers at speed rank × bow angle. Pins: `tests/view-figures.test.mjs`. Increments 4 and 5 are built too: Gate tilt (Orbits), Wavefront (Ripples), Terraces (Cascade), Breath (Spokes, one ring across the bands, once a turn) and Knot (Lissajous, Figure ratio 2:1 to 5:4), stored as `figure.tilt`, `wave`, `terraces`, `breath` (degrees) and `knot` (a). Unlike Bell and Bow, these keep the plain gate when absent, so scenes saved with View rhythm on those views and Random v1 numbers sound as before; choosing View rhythm writes their starting values (45°, 45°, 45°, 90°, 3:2). Cascade and Spokes sound only the first pass under View rhythm, so they stay once a turn. Billiards adds Slope (`figure.slope`, the p + q of a family of slopes; [notes](../compositions/billiards.md)). Plate keeps the plain gate (its modes follow pitch). Readouts count to the first strike after a line-up. Pins: `tests/view-turn-figures.test.mjs`; see REGRESSION.md.

The user asked two things:

- Does each view make its own rhythm? Switching from Orbits to Pendulums to other views often kept the same rhythm.
- How complex can a scene be today, and which new scenes or overlapping paths could we offer?

The inspiration stills show principles we can use. We take the principles only, never another creator's designs, names or art:

- a group drawn as one connected chain;
- nested paths, one per voice;
- radial spokes and tick rings as a stage guide;
- tilted, slowly turning 3D frames;
- wireframe meshes between paths;
- bars that step like a wave.

## 1. Short answer

- Today four of the six views share one rhythm, and the other two share another.
- Under the default trigger (Play point), Orbits, Lissajous, Ripples and Cascade strike once a turn at the same moment.
- Pendulums and Strings strike twice a turn, evenly. That is the same pattern at twice the speed.
- Follow geometry's default points are evenly spaced, and evenly spaced points act like a faster tempo, so the pattern still sounds the same. (Its View triggers toggles can already make uneven sets, such as the centre plus one edge, but few scenes use them.)
- A view only makes its own rhythm when its strike points are uneven within a turn, differ from voice to voice, or change from turn to turn.
- Section 3 gives each view a figure of that kind, taken from its own geometry.

## 2. What each view strikes on today (measured)

The measurement used Long Arc (30 voices, turns 4–33, 555 turns a cycle) over its second cycle, with `crossings()` from `src/engine/rhythm.ts`. Long Arc glides its starting offsets to zero during the first cycle, so the first cycle is a little shorter (525 strikes under Play point).

| View | Play point (default) | Follow geometry | Strikes a cycle (Play point / Geometry) |
| --- | --- | --- | --- |
| Orbits | top, 1 a turn | top and bottom, even | 555 / 1110 |
| Lissajous | top, 1 a turn | 4 a turn, even | 555 / 2220 |
| Ripples | top, 1 a turn | 2 a turn, even | 555 / 1110 |
| Cascade | top of the arc, 1 a turn | landing, 1 a turn (half a turn later) | 555 / 555 |
| Pendulums | centre, both ways, 2 a turn | both edges, 2 a turn | 1110 / 1110 |
| Strings | centre, both ways, 2 a turn | both ends, 2 a turn | 1110 / 1110 |

Notes on the table:

- Under Play point, the four rotary views produce identical onset lists.
- Pendulums and Strings are identical to each other under both triggers.
- Under Geometry, Orbits and Ripples are identical.
- So the six views give only four distinct rhythms, and every one of the four is the same polyrhythm at ×1, ×2 or ×4.
- Cascade under Play point strikes at the top of its arc, not on landing. That looks odd on stage. Landing is under Follow geometry.

Repeating groups:

- Circle, Polygon, Star, Petals, Pendulum and drawn paths all strike once a lap, at the gold gate (`ensembleHits` in `src/engine/ensemble.ts`).
- The path never changes the rhythm. Only lap, drift and spacing do.
- Rates are 1 + drift/10000, so patterns phase slowly rather than meet on whole-number turns. That is by design.

Shape layers: each layer plays its own score with its own view and trigger, so the same rules apply per layer.

### What each view's own math would naturally strike on

| View | Natural strike | Rhythm it would give |
| --- | --- | --- |
| Orbits | a gate on the circle; a tilted (spiral) gate line | one a turn; a tilted line turns each line-up into an even roll |
| Pendulums | a bell beside the centre, hit on both swings | long-short lilt, 2 a turn |
| Strings | a bow line drawn at a slant across the strings | lilt that grows from string to string |
| Lissajous | crossings of its own centre line; a 3:2 figure crosses it 3 times a turn | a 3-turn cell: two short gaps, one long |
| Ripples | a wave from the centre reaching each pool (distance grows as a square root) | a roll that quickens outward |
| Cascade | drops landing on a floor of terraces | one chord per group, rising terrace by terrace |
| Polygon, Star, Petals | each corner or tip | one strike per corner, or one corner per group |
| Pendulum path | both turning points | 2 a lap |
| Drawn path | each corner, with time spent in proportion to edge length | the drawing becomes the rhythm |

All of these keep exact return. A figure is a fixed list of points within a turn, and every voice completes whole turns per cycle. So every voice is back at the same point of its figure at the end of each cycle, whatever the points are. The Lissajous cell spans 3 turns, so it returns exactly every 3 cycles. If every melody voice's turn count is a multiple of 3, it returns every cycle.

## 3. Proposal: "View rhythm"

### The setting

- Add a new trigger value, `trigger:'View'`, labelled **View rhythm** under Rhythm → Note trigger.
- Do not change `'Geometry'` (Follow geometry) or its `markerPositions` defaults. Low Tide, First Rain and Discovery v1 use them.
- Each view adds one optional control, stored in one optional field, `figure?:{tilt?,bell?,bow?,ratio?,floor?}`. When the field is absent, the defaults below apply.
- Saved scenes, presets, favorites and discovery numbers never contain `'View'`, so they sound exactly as before.
- New scenes get View rhythm only by setting it explicitly: a future Discovery v6, and a new-scene path if one is added. Never change `makeScore()` or `journey()`. Discovery v1 is built from them.

### Rules every figure keeps

- **Timing never depends on lane or slot.** Pitch layout is drawing-only and must stay so. Per-voice figures are keyed to the voice's speed rank within its voice group, or to the group itself, never to its lane. Speed rank is (fastest turns − own turns) ÷ (fastest − slowest) within the group, so equal turn counts share a rank and v5's rotated bands stay exact rotations. Editing one voice's turns can move the other strike points of its group. The figure dial's sentence should say so. With Low inside and Rising sweeps, the fastest voice is also the innermost and lowest, so in the common case the drawn figure lines up with the lanes. Otherwise the drawing puts each gate where that voice's figure falls.
- **Bass and Drum voices keep the plain gate.** In v5 the bass conducts the chord changes on its own strikes (`chordSpan` = 1/E). Moving its strikes would move the harmony.
- **The figure is expressed as per-voice marker fractions through `targetTurns()`.** Cue rings, diamonds, quantize knots, swing and the forecast then work unchanged. The Lissajous cell needs one more rule: turn k plays point (−k mod a)/a.
- **Density per view stays as it is today.** Rotary views average 1 strike a turn and swinging views 2. Switching between two rotary views, or between the two swinging views, changes the pattern and not the density. Switching between a rotary and a swinging view doubles or halves the strikes, exactly as Play point does today (measured below: a scene composed for Orbits plays 3.0 strikes a second on Pendulums and scores 96–98). Recommended: the View card shows the strikes a second for the chosen view, and a Keep pace switch (off by default) halves or doubles the scene's speed (`slowdown`) when the strikes a turn change.

### The six figures, measured

Measured on 16 Discovery v5 scenes (seeds 197 × 1–16). Each figure was run on scenes composed for its kind of view: the Pendulums look for swinging figures, the Orbits look for the others. Every figure ran on today's engine, with no code change. Bell and Bow used Custom markers (per voice for Bow). Tilt, Wavefront and Terraces used starting offsets. The Knot used markers at 0, 2/9 and 4/9 of a turn on each voice's turns divided by 3, which plays the same strike times. The tests for increments 3–5 can assert against this emulation. Scores are the calm bar (`src/engine/musicality.ts`, 0–100). Gaps are seconds between strikes for the middle voice of seed 197.

| Figure (view) | Default | Score min / mean | Strikes/s mean (max) | Between-alignment p95 max | Gaps (s) |
| --- | --- | --- | --- | --- | --- |
| Play point, rotary (reference) | — | 100 / 100 | 1.57 (1.87) | 4 | 13.3 13.3 13.3 |
| Play point, Pendulums (today) | — | 100 / 100 | 1.56 (1.86) | 4 | 13.5 13.5 13.5 |
| Follow geometry, Lissajous (today) | — | **84 / 91** | **5.99 (7.44)** | **16** | 3.3 3.3 3.3 |
| **Tilt** (Orbits) | gate line spans 1/8 turn, fastest first | 100 / 100 | 1.57 (1.86) | 4 | 13.3 13.3 13.3 |
| **Wavefront** (Ripples) | offset = √rank × 1/8 turn | 100 / 100 | 1.57 (1.86) | 4 | 13.3 13.3 13.3 |
| **Terraces** (Cascade) | group g lands g/G × 1/8 turn later | 100 / 100 | 1.57 (1.86) | 4 | 13.3 13.3 13.3 |
| **Knot** (Lissajous) | ratio 3:2, two short gaps then one long | 100 / 100 | 1.57 (1.87) | 4 | 22.2 8.9 8.9 |
| **Bell** (Pendulums) | bell at half the swing | 100 / 100 | 1.56 (1.84) | 4 | 9.0 18.1 9.0 |
| **Bow** (Strings) | slowest string of each group at 1/6 turn from centre | 100 / 100 | 1.57 (1.86) | 4 | 8.4 18.7 8.4 |
| Play point, Pendulums, on scenes composed for Orbits (today) | — | 96 / 98.0 | 3.04 (3.72) | 8 | 6.7 6.7 6.7 |
| Bell, on scenes composed for Orbits | — | 96 / 98.3 | 3.03 (3.71) | 8 | 4.4 8.9 4.4 |
| Bow, on scenes composed for Orbits | — | 97 / 97.9 | 3.04 (3.72) | 7 | 9.2 4.1 9.2 |

What this shows:

- Switching an existing scene into Follow geometry on Lissajous today quadruples the density and fails the calm bar. That is a real hazard already in the app. View rhythm avoids it.
- Bell and Bow change each voice's own pulse into a lilt (1/3 and 2/3 of a turn, or wider). Density stays the same.
- Tilt, Wavefront and Terraces keep every voice's pulse (13.3 s in all three) and differ only by start offsets of at most 1/8 turn. They change how voices relate: designed line-ups (0.9 per window under Play point) become rolls (no coincidence of a third of the voices). Tilt is an even roll, Wavefront a roll that quickens outward, Terraces a rising run of group chords. Musically these equal starting offsets tied to the geometry. They leave the user's own Starting positions free.
- Knot is the most distinct: a three-turn cell of two short gaps and one long (2/3, 2/3, 5/3 of a turn). It needs no change to the calm bar.
- Bell and Bow give nearly the same lilt to a middle voice (9.0/18.1 s against 8.4/18.7 s). They differ across voices: Bell is the same for all, Bow grows from the fastest to the slowest voice of each group.
- The checker needs no change: every figure scores 100 on the current calm bar.
- Pairwise check over three cycles of seeds 197 and 394: no two of the nine onset lists share more than half of their strikes.

### Controls ("depth and angles" you can see)

One dial per view, shown under the View picker with one sentence:

- Orbits: Gate tilt (0–45° of a turn, 0 = today's straight line).
- Pendulums: Bell angle (centre to the edge).
- Strings: Bow angle.
- Lissajous: Figure ratio (2:1, 3:2, 4:3, 5:4; this also redraws the figure).
- Ripples: Wave speed (roll length).
- Cascade: Floor (Terraces, Slope).

Wave and Bowl floors make a melody contour but break the rising sweep (`sweepRise`). Offer them only with a note.

### Touchpoints

- `rhythm.ts`: a `'View'` branch in `markerPositions`/`targetTurns`; the Knot turn rule in `markerHits`; the existing `retraces()` reflection gives Bell and Bow their second strike.
- `rhythm.ts` readouts: `armsReturn`/`nextMeeting` read gate offsets as phases. The Knot return is lcm(a, cycle).
- `audio.ts` (the retime condition near line 1040): add `s.trigger==='View'` to the view-change test, plus `old.figure!==s.figure`.
- `library.ts` line 27: add `'View'` to the allowed triggers. Older app versions will refuse to import such a scene. That is acceptable, but note it in REGRESSION.md.
- `Markers.tsx` `triggerText`, `Controls.tsx` Note trigger, Help, Find a tool, the Guide step on reading a strike, FEATURES.md.
- The portable player bundles `rhythm.ts`, so keep imports on single lines.

### Repeating groups

- Built (2026-12-22): **Points per lap**, `ensemble.gates?: number` (2–24 points evenly spaced in lap time, so laps stay whole) and `ensemble.gateRotate?: number` (degrees, folded into `pathGate`). Absent means one gate (today). Every corner is `gates` = the corner count; it does not yet change the lap (Keep pace). Corner per group still needs its own optional field, since `gates` is now a count.
- **Corner per group:** group g strikes at corner round(g·sides/G). This adds no strikes. The groups strike round the shape like the arms of a star.
- **Every corner:** each note strikes at every corner, which is sides times the strikes. It always comes with Keep pace: the lap grows by the number of sides, so each edge takes one old lap. The corners become a metre, and drift phases notes through it.
- **Drawn paths:** add an optional `ensemble.anchorTiming?: 'Even' | 'Length'`. Length moves notes at constant speed, so long edges become long notes. Per-corner strike toggles (like View triggers) let the drawing set the rhythm.

## 4. How complex a scene can be today

- **Individual voices:** 2–88 voices (48 on phones, `voiceCap`), 6 views and 5 triggers. Each voice has its own turns (up to 3 strikes a second), starting phase, speed ratio, drift, shift, humanize, step pattern (rests, probability, accents) and custom markers. Voice groups (`ladderGroups`) split the voices into melodic bands.
- **Repeating groups:** notes × groups × copies up to 2,048 moving notes (`pointBudget`, the same on phones). 5 paths with 3–24 sides, twist ±180°, Curved or Straight strike line, depth 0–100, and a 3D camera (yaw, pitch, zoom 40–200 %). Drawn paths have up to 128 corners and a movable gate.
- **Shape layers:** up to 12 (`maxArtLayers`), each with its own score, view or pattern, rate, transpose and level, and placed by position, size and angle. Visual repeats (1–16, Ring or Offset, scale 30–120 %, turn ±360°) are drawing only. They do not sound.
- **Ceiling on paper:** 12 layers × 88 voices, or 12 × 2,048 pattern notes. Sound is limited by the polyphony budget in `audio.ts` (`devicePolyphony`: about 720 oscillator units on an 8-core computer and 480 on a phone, ceilings 1,600 and 900), which retires the quietest strikes first.
- **In practice (an estimate, not measured here):** one 88-voice scene plus a few pattern layers on a computer; one 48-voice scene or one large pattern on a phone.

Already present: a strand through each pattern group (Links), a gold gate line, orbital Links between nearby voices, pendulum axis lines and the star field.

Missing for the inspiration level:

- no 3D, tilt or turning frame for individual-voice views (the camera is Repeating groups only; individual views have only Orbit flattening);
- no chain through a voice group in individual views (Links there joins nearby voices, not the group in order);
- no frame that turns slowly with the cycle;
- no nested polygon lanes for individual voices;
- no radial spokes, tick rings or wireframe meshes;
- no bars view;
- note size does not follow pitch.

## 5. New views and path features, ranked by beauty per effort

Groups always map low inside → high outside, with groups evenly spaced and symmetric. Every renderer is Canvas 2D, with one path per group or lane per frame and no per-point shadowBlur on phones.

1. **Chains** (path feature, every view; drawing only). Draw each voice group as one line through its voices in lane order, low to high. A pendulum wave then shows as moving spirals, S-curves and necklaces. Strikes are unchanged. Option: Links style, Constellation (today) or Chains. Cost: one path per group, at most 88 segments.
2. **Tilt and turn** (individual views Orbits, Lissajous, Ripples, Pendulums; drawing only). Controls: Tilt (0–70°), Turn (0–4 whole rotations a cycle, so the picture returns with the music), Depth (lanes rise in z from inside to outside, making a bowl) and Zoom. It reuses the projection in `ensembleLanes`. Diamonds, rings and impacts are projected the same way. Default: Tilt 0, so scenes look as today.
3. **Lattice and spin** (Repeating groups; drawing only). Rungs join neighbouring lanes at each corner, so a twisted polygon reads as a woven wireframe. Spin turns the frame a whole number of times a cycle. Default: off. Cost: sides × notes short lines.
4. **Globe** (new view). Orbits in 3D: lanes are latitude circles of one sphere, small circles near the pole (low, inside) and wide ones toward the equator (high, outside). A great circle tilted by α only reaches latitudes up to α, so the lanes are kept between the equator and 10° short of α (default α = 60°, lanes 0–50°). Each lane meets the tilted ring twice a turn: evenly at the equator, long-short toward the top lane. That is the Bow figure on a sphere, 2 a turn. Timing uses speed rank, and the ring is drawn through each lane's crossing points. Default: Ring tilt 60°, view Tilt 25°. Cost: about one Orbits view plus the projection.
5. **Spokes** (new view). A radial starburst: each voice moves out and back on its own spoke. Groups sit in G evenly spaced sectors, and low voices have short spokes. Each spoke carries its own strike ring at the same fraction of its length (so short spokes always reach theirs), and the rings join into a tick circle that scales with the spokes. Strikes come where a voice crosses its ring, out and back, 2 a turn. The ring fraction sets the lilt, which is the Bell figure. Default: ring at 70 % of each spoke. Cost: one line and one trail per voice.
   *Built (2026-12-22), differently:* each voice has its own band along its spoke (rims rise with the lane, low inside), and plays once a turn at the rim under Play point, the same moments as Orbits; Follow geometry adds the hub end. View rhythm's Breath (built later) sounds the ring on the way in only, so it stays one strike a turn. Copies are arms evenly round the centre (G arms, 1/G of a turn apart), each a narrow fan; a group with no copies spreads round the whole circle. It is not in any Shuffle generator yet; Keep look carries it into v5.
6. **Bars** (new view). The pendulum wave drawn as bars rising from a floor, low on the left to high on the right, with groups as blocks. The strike line is a sloped waterline across the bars, using the Bow figure. Default: waterline from 50 % to 75 %. Cost: rectangles only, the cheapest new view.

Honest note: new views reuse the six figure families. Most of the new rhythm comes from the figures in Section 3, not from the number of views.

## 6. Increment plan

Each increment ships alone, keeps `npm run check` green and updates FEATURES.md, Help, Find a tool (with aliases and prerequisites), the Guide where a step covers the area, and tests.

1. **Chains** (drawing only). Optional `linkStyle`; absent = today. This is the lowest-risk visible win.
2. **Pin today's rhythm per view** (tests only). An engine test records the onset fingerprint of each view and trigger, so later work cannot move a saved scene.
3. **View rhythm for Pendulums and Strings** (Bell, Bow). Add the trigger value, the `figure` field, bass exemption, `library.ts`, the audio retime and `triggerText`. Tests: absent field unchanged, exact return, density equal to Play point, calm bar on switched v5 scenes.
4. **View rhythm for Orbits** (Tilt), with readouts that treat gate offsets as phases. Then Ripples (Wavefront) and Cascade (Terraces) after a listening check.
5. **View rhythm for Lissajous** (Knot, Figure ratio), with a return readout over 3 cycles.
6. **One View card under Visuals.** The picker, one sentence on the view's rhythm, a "Use this view's rhythm" switch and the view's single dial. Rhythm → Note trigger keeps the same choice. This answers "hard to find".
7. **Tilt and turn** for individual views (drawing only).
8. **Lattice and spin** for Repeating groups (drawing only).
9. **Corner per group** gates for Repeating groups (engine; optional field). Points per lap (one to four points, Every corner, Rotate points) is built; Corner per group is not.
10. **Discovery v6.** Built (2026-12-22), as a first step: v6 draws a structure family and a view or path for it over all six views and five paths, with View rhythm (Bell, Bow) on two fifths of swinging scenes and stacked shape layers; see docs/musicality.md, "Structure (Discovery v6)". Spokes and the figures of increments 4–5 are not in it yet: they belong to a later version or to v6 options. The plan below stays the target. It draws the view and its figure, sizes turns from strikes per turn per view (a generalised `swings`), uses multiples of a for Knot, and keeps the bass on the plain gate. Add a fixture and the full calm bar on 200 seeds per view. v1–v5 and their view lists stay untouched.
11. **Bars, then Spokes (built ahead of v6, see above), then Globe**, one per increment, in v6 only. Each extends the `Geometry` type, `ShapePalette` views, `kits.ts` `geometries`, the `Lane` fields in `lanes.ts`, `retraces()` and the "all six individual views" browser test. Keep look with a new view routes Shuffle to v6. Recalling a v4 or v5 number uses its stored options, so it never sees a new view.
12. **Every corner with Keep pace** (Every corner is built, Keep pace is not), and **Length timing for drawn paths** (Repeating groups).

## 7. Open questions (with recommendations)

- **Should View rhythm become the default for new scenes?** Recommended: yes, through v6 and a new-scene path only. Saved scenes keep their trigger. The app has no New scene action today; a blank start would be part of the interface review.
- **Will the user hear Tilt, Wavefront and Terraces as different from each other?** They share each voice's pulse and differ only in the line-ups. Recommended: build Tilt first (increment 4), listen with the user, and ship Wavefront and Terraces only if they read as distinct.
- **Label.** Recommended: "View rhythm", with Follow geometry unchanged. Renaming Follow geometry would cost aliases and tests for little gain.
- **Knot return over 3 cycles for edited scenes.** Recommended: accept it, and show it in the meeting readout. v6 avoids it by using multiples of 3.
