# Desktop regression checks

Before delivery, run `npm run check`. Treat a lost capability, a control that silently stops working, or a saved scene that changes as a regression. Reproduce the symptom with a failing test, fix it and rerun the suite. Keep the assertions independent of the implementation. When deliberately retiring a feature, first document the user's explicit decision, affected settings and how saved scenes will be handled. Move a test with a relocated control and keep its behavior covered.

[docs/FEATURES.md](../docs/FEATURES.md) is the feature registry: every user-facing feature, its Find a tool names and the tests that protect it. A new or changed control updates it, the Help tip, the Find a tool entry and aliases, the Guide if relevant, and the tests, in the same change. Retiring a feature means recording the decision here first, then removing it from the registry.

| Area | Automated coverage |
| --- | --- |
| Feature registry | features.test checks docs/FEATURES.md against the source: unique IDs, no fewer features or Find a tool entries than today, every listed test exists and every test file is listed, every Find a tool entry, Help tip and named control (`<Hint name>`, `data-tool`) is documented, and every entry has a Help tip. Each failure names what to add |
| Find a tool | studio.browser and mobile.browser search every entry by name in Still Water, Sixfold and Between the Words, on desktop and on a phone: each ranks first and opens its own visible, enabled control or the documented prerequisite note, and the scene is unchanged. The desktop sweep also requires every header, scene rail and transport button to be in the registry |
| Studio navigation | studio.browser checks both arrangements, the core control inventory, the guide, shortcuts and contextual help |
| Timing | engine, simulation, journey and recall cover speed, alignment, drift, exact crossings, seek, step edits and accelerated runs |
| Visible strike locations | markers and coincidence cover projected return passes, geometry, moving targets, custom points and meetings; spokes pins the Spokes view under every trigger. studio.browser exercises the seven views and five trigger selections |
| Repeating groups | ensemble checks separation, return to spacing, copies, selected strike, group mute and solo. studio.browser exercises camera drag and reset, layer instruments and reversible drift |
| Music and mix | harmony and mix check scheduling, chord changes, levels and ducking. studio.browser checks progression recovery, instrument menus and mix choices |
| Saved work | recall and ensemble cover schema and deterministic recall. studio.browser saves and reloads a preset, exports a backup, clears isolated local storage, imports and opens an edited pattern, favorite and discovery |
| Portable player | player uses a browser double to check startup, drawing, scheduling and transport; player-bundle checks the bundled module list |
| Feel | macros covers every dial, moods, one-way Sleep and exact reunions under Drift. studio.browser and mobile.browser drag the dials (mouse and touch) as one undo step |
| Night mode | night covers the timer and fade, gentle profile, strum and onset cap, Wind down stages and the exact return to the scene. studio.browser runs the presets, a refused wake lock and a timer to its end; mobile.browser opens Night from the tools by touch and checks the iPhone note |
| Shuffle | discovery, discovery-v3, discovery-v4, discovery-v5, discovery-v6, shuffle and recall pin numbers per version, options, history and Add as layer. studio.browser covers Shuffle options, Back and Forward, More like this and Add as layer; mobile.browser uses them by touch |
| Musicality | musicality holds every preset and Shuffle v3/v4/v5 to the calm bar (discovery-v6 holds v6, shape layers heard together), presets with voice groups and Shuffle v5 to the sweep pitch order bar, and records older misses as ceilings |
| Voices and instruments | many-voices, voices and layout cover 88 voices, groups past 30, Pitch layout and Melody shape; instruments and bass cover rendered notes, the polyphony budget and levels |
| Phones | mobile.browser checks the dock, panels, touch dials, 44 px targets, rotation, canvas resets and a stalled audio start in emulated Chrome, and that the production build is installable and precached for offline use |

The browser inventory checks availability. Interaction tests cover selected workflows. These tests cannot judge whether an unfamiliar user understands the interface, whether a mix sounds balanced, or how every combination looks. Test audio and visual quality separately when relevant. Live capture, clean output, real phones (the phone suite emulates them in Chrome) and real-time endurance remain outside this suite. GitHub runs the engine tests before every deploy and both browser suites in a separate job.

## Interface changes in 0.9.2

The former Orbits and Build editing tools now share a consistent navigation bar. Individual voices retains the original trigger editor, layer controls and six views. Repeating groups puts phrase timing in Rhythm, per-group sound in Layers, chord cues in Music and paths and camera in Visuals. Switching arrangements within a scene preserves both sets of edits. Chord timing continues when a group is muted. Editing one arrangement does not convert its geometry or layer definitions into the other.

## Workspace coverage in 0.9.3

The browser tests exercise all eleven shape tiles, switching back to edited arrangements, the same trigger controls in Visuals and Rhythm, and keyboard and pointer access to Find a tool. They check that lookup leaves the score untouched and that the transport and save actions stay visible at 1280 × 720, 1440 × 900 and 1920 × 1080. Keep these checks when revising the workspace.

## Shape and harmony coverage in 0.10.0

art.test.mjs checks independent layer clocks, visual repeat transforms, custom outlines, strike vertices, harmonic pitch choices and invalid nested data. The browser suite checks creation from a blank path, point insertion and dragging, frame transforms, reordering, undo and redo, reload, Zen, bass interval and custom chord editing. Rendering speed under many simultaneous layers and subjective mix quality remain manual checks.

## Progression writer, Resonance and strike line

chords.test.mjs covers chord names, roman numerals in major and modal keys, slash bass, separators, errors, inversions and voice leading. progression.test.mjs checks apply, playback names and bass, validation and text round trip. mix.test.mjs checks that Resonance absent or 0 leaves the limiter, shaper and voice count untouched, that resonance adds body, bounded tuned strings and one bloom per alignment, and that the value round-trips. ensemble.test.mjs checks that a Straight strike line is collinear in 2D and 3D for every path without changing timing. studio.browser writes, applies, inverts and reloads a progression. Offline renders were measured for level and tail, not judged by ear.

## Feel tab

Feel is the first editor tab and opens for someone new; after that the last tab used is kept (`resonance.tab.v1`), and a running guide still opens its own step's tab. Existing browser tests open Rhythm explicitly. studio.browser checks that each dial writes only its own fields in Prism, Long Arc and Sixfold and that Undo restores it, that a drag away and back leaves the scene identical and a drag is one undo step, that moods apply in one step and Sleep only calms, that opening scenes without touching a dial changes nothing, that Warmth reaches shape layers, and that Find a tool answers plain words. mobile.browser drags a dial by touch, checks the dock order and adds Feel to the touch inventory.

## Deliberate preset changes (2026-12-21)

The built-in presets were changed on purpose to meet the calm bar in `docs/musicality.md`. A user's saved copy of a preset keeps its own data and sounds as before. Each preset keeps its name, view, palette, sound and tempo feel. Scores are from `node scripts/musicality.mjs preset "<name>"` (out of 100), before → after.

| Preset | Change | Why | Score |
| --- | --- | --- | --- |
| Celestial Clockwork | Chaos 0, Pentatonic shape, octave 4 | Chaos and Harmony 85 moved voices onto each other's notes; a low D3–F3 third was rough | 82 → 100 |
| Midnight Rain | Wander removed, Pentatonic shape | Every voice roamed the scale and traded notes | 82 → 100 |
| The Great Convergence | 60–71 turns instead of 150–161 (still meets at 5:00), Chord arpeggio shape | 6.2 strikes a second with B–C semitones in the Major arpeggio | 85 → 100 |
| Japanese Garden | Rise removed, Pentatonic shape, octave 4 | Rise walked every voice through four notes | 82 → 100 |
| Northern Lights | Chaos 0, Harmony 0, octave 4, open Lydian voicing F4 A4 B4 D5 E5 G5 A5 B5 | Voices 4–5 started on E4/F4, a semitone; chaos added shared notes. The raised fourth (B) is kept | 68 → 100 |
| Ember Dance | Bounce and chaos 28 removed, Pentatonic shape, octave 4; tempo kept | 17 % semitone and 33 % minor-ninth coincidences. Still deliberately lively: 4.2 strikes a second, listed in the musicality test | 58 → 99 |
| Deep Space | Two bass-role voices on E2 and B2, others D4 G4 B4; chaos 0 | E2–G2 mud in a quarter of coincidences | 69 → 100 |
| Prism | Wander and chaos removed, Chord arpeggio shape (the whole-tone augmented triad), six voices instead of ten, octave 4; tempo kept | Six duplicate notes, order 0.62, 4.7 strikes a second | 60 → 100 |
| Still Water (opening scene) | Chords last the 48 s cycle (were 24 s); voicing D3 A3 D4 F4 | Chords under 40 s; struck notes rubbed the pad; low third | 89 → 100 |
| Five · Seven · Eleven | Voicing D3 A3 F4 | Low D3–F3 third at every reunion | 95 → 100 |
| Three against Two | Chords last the 60 s cycle (were 30 s); voicing D3 A3 | Chords under 40 s; pad rubs; low third | 91 → 100 |
| Tidal Loom | Voice groups on the clean ladder (E2–C7); chords 75 s (were 37.5 s) | Journey degrees repeat every eight voices: 24 voices shared notes, pitch order τ 0.16 | 62 → 100 |
| Quiet Symmetry | Voice groups on the clean ladder (E2–C7) | 30 voices shared notes, order τ 0.09 | 62 → 100 |
| First Rain | Chord arpeggio shape; chords 60 s (were 15 s) | 16 duplicate voices, order τ 0.25, semitone coincidences | 59 → 100 |
| Crossing Light | Voice groups on the clean ladder (E2–C7), one strike line per string (markers 0 only); chords 60 s (were 30 s) | 18 duplicate voices, order τ 0.09, pad rubs, 3.2 strikes a second | 57 → 100 |
| Low Tide | Open voicing D3 A3 D4 F4 A4 D5 F5 A5, step pitches removed, strikes at two points per swing (were four), one chord per 64 s cycle (was 8 s) | Duplicate notes, order τ 0.54, 3.8 strikes a second, chords every 8 s | 61 → 100 |
| Long Arc | Voice groups on the clean ladder (E2–C7) | 30 voices on a 15-note melody shared notes in pairs; order τ 0.01 | 67 → 100 |
| Sixfold | Broken-chord phrases, 48 s lap (a chord per 48 s, was 24 s) | Scale-run phrases rubbed the pad in a quarter of strikes | 94 → 100 |

Register: every preset now keeps its melody within E2–C7 (MIDI 40–96), and only Bass-role voices go lower (from E1). A test checks this for every preset.

- **The large journeys.** Quiet Symmetry, Long Arc (30 voices each), Tidal Loom (24) and Crossing Light (18) had reached C1–C8 with a single Melody shape. They now use voice groups on the clean ladder, and score 100 as before:
  - bass 2 (bass role)
  - low band 2
  - arpeggio wave 9
  - stepwise middle 8 and high 9 (Tidal Loom: high 11; Crossing Light: arpeggio 7, high 7)
- **Crossing Light** is back at octave 3.
- **Instruments.** The presets keep their own instruments: each one's sound is part of its character. The rendered instruments are used by Discovery v4.

The default Custom phrase for new patterns changed from 1 3 5 7 9 7 5 3 (which repeats notes) to 1 3 5 8 10 12 7 4. Discovery v2 and v3 set their own phrase and Sixfold uses another order, so no discovery number or preset changes because of it.

Engine tests that used a preset only as a fixture (timing goldens, the Great Convergence scheduler checks, Sixfold pattern checks, Low Tide targets, the Prism drawing check) now read the 0.10 presets from `tests/fixtures/presets-0.10.json`, through `tests/presets-0.10.mjs`. The pitch goldens in `scripts/pitch-golden.mjs` do the same. These are the exact presets users may have saved, so the goldens are unchanged. Tests about a preset's own design (Still Water's chords, Three against Two's hand count, The Great Convergence's turns) were updated to the new values.

## Discovery v4 (2026-12-21)

Shuffle now builds Discovery v4 numbers. v1, v2 and v3 numbers recall exactly as before: their fixtures are unchanged, and a sound snapshot of 200 seeds per version (onset times, pitches and velocities) was identical before and after. The Version menu defaults to v4. Recall v3, v2 or v1 for older numbers.

v4 adds three optional score fields that older scenes never set: `cleanLadder`, `ladderGroups` and `sweeps`. Without them the ladder, `note()` and velocities behave as before. The ladder's DP was factored into `nearestNotes` without changing its result.

The musicality checker treats `ladderGroups` like pattern groups: notes may repeat across groups, never within one. v4 uses the rendered instruments, one per voice group, chosen per mood. `tests/discovery-v4.test.mjs` pins twelve v4 numbers in `tests/fixtures/discovery-v4.json`. Design and measurements are in `docs/musicality.md` (Discovery v4).

## Shuffle options, scene history and Add as layer

Shuffle is still one tap and, with the default options, builds the same plain v4 number as before (no stored options). The ▾ beside Shuffle (⋯ then Options on phones) opens Shuffle options, kept in this browser (`resonance.shuffle.v1`): mood, arrangement, a notes range up to the engine's voice ceiling, and Keep key, Keep sound, Keep look and Keep rhythm. Every choice is a v4 option stored on the new scene (`discoveryOptions`; Keep sound and Keep look as validated kits, `src/engine/kits.ts`), so the number and its options rebuild the scene exactly (Library's Recall has an Options menu for this when the open scene stores them). Keep look's view is a generator input (a swinging view strikes twice a lap); octaves, envelopes and other pitch fields never travel. Steering a scene could not store is dropped and named in the status, never opened broken. More like this keeps the open scene's mood, arrangement, key and about its size. Back and Forward move between opened scenes (shuffles, presets, recalls, favorites, Reset preset), each as it was left with its edits, Revert target and undo steps; about 30 in memory, the last five behind the open one kept through a reload (`resonance.library.v1.trail`, read through the same set-aside safety as every scene list). Add as layer stacks a lighter shuffle on the open scene as a shape layer (smaller, off-centre, half speed, quieter; two added layers keep a v4 scene under the calm bar's three strikes a second); it plays in the main scene's key and chords. Over a clean (v4) voices ladder it may be voices, seated on the main scene's upper lanes with each voice in that register's instrument and none sounding in the main bass; over any other scene it is a pattern whose phrase is re-fitted to the main chords, kept in E2–C7 and clear of the pad and bass. shuffle.test.mjs checks exact recall with every option and Keep toggle, kit validation, the calm bar for every mood × arrangement and with kept sound and look from every view, More like this, history semantics and the layer's notes against the main chords. studio.browser and mobile.browser drive the panel, persistence, Back/Forward with edits, More like this, Add as layer and Find a tool on desktop and by touch.

## Up to 88 voices (2026-12-22)

`maxVoices` is now 88, one per key of a piano; a scene still stores 30 layers (`baseVoices`, 12-layer scenes still pad to 30) and validation accepts 12 to 88. Every preset and discovery number has 30 layers and round-trips byte for byte; the fixtures are unchanged. Only raising the voice count (Orbital voices, Add, Duplicate, a longer turns pattern) adds layers (`withVoices`): they continue the top melody voice and any fixed-turns run, and a clean ladder gains copies of its waves. Lowering the count keeps the added layers.

Past 30 voices only: Melody shapes and ladders play in groups (`docs/musicality.md`, Past 30 voices), the voice balance falls as 1/n instead of √(7/n) so an 88-voice alignment is within about 1 dB of a 30-voice one (`node scripts/mixer.mjs --voices`), and the stage draws thinner rings, smaller bodies, shorter trails and batched links (`crowd` in lanes.ts; `node scripts/frames.mjs` measures the frame cost). The editor offers 88 voices on computers and 48 on phones (`voiceCap`), where a full alignment of 48 legacy voices with Resonance about fills a phone's starting polyphony budget; a scene with more keeps them.

Steered Discovery v3 and v4 requests for more than 30 voices now give a layer per voice instead of an invalid scene; unsteered numbers are unchanged, and the generators still give only as many voices as their ladders hold (v3 up to 30, v4 up to about 42). `tests/many-voices.test.mjs` covers validation, round trips, growth, groups, drawing and balance at 88.

## Shuffle notes past 30 (2026-12-22)

The Notes range in Shuffle options now reaches this device's voice cap (88 on a computer, 48 on a phone) and says so; requests are clamped to it, and a scene shuffled with more on another device keeps its voices and recalls exactly. A v4 request whose range reaches past 30 now lands in the range: voices grow as raising the voice count does, the added groups slower canons of the waves they copy (thinned by fixed rests where needed), and patterns gain groups or copies (`docs/musicality.md`, Steered past 30 notes). Deliberate change: a v4 number recalled with a notes range above 30 builds this larger scene, not the 30–42 voices it gave before. Plain numbers, v1–v3 and every request up to 30 are unchanged: the v4 fixtures pass, and the old and new generators gave identical JSON for 14,250 numbers with ranges up to 30 (Any, Voices and Patterns, three moods) and plain numbers. `tests/steered-voices.test.mjs` covers recall, counts, the calm bar for every mood × arrangement at [40, 60] and [60, 88], the phone cap and the requests left alone; studio.browser and mobile.browser drive the range to 50–60 on a computer and 40–48 on a phone.

## Rising sweeps, group bands and Discovery v5 (2026-12-22)

Reported: in scenes with voice groups the notes of a sweep jumped low, high, low, high instead of rising from inside to outside, and Shuffle scenes (for example 69739) started with groups turning at unrelated rates while the deep bass struck between chord changes. Measured with the new sweep pitch order metric (`sweepOrder` in musicality.ts; `docs/musicality.md`, Sweep pitch order).

- **Presets with voice groups (deliberate sound change).** Tidal Loom, Quiet Symmetry and Crossing Light gave the fastest voice of each group its top note, so after the opening every group fell (first sweep rising 0 → 1). They now store `sweepOrder: 'Rising'`: within each group the fastest melody voice takes the lowest note (`ladderRank`). Rhythm, reunions and crossings are identical (tested); only which voice plays which of its group's notes changed. Long Arc already ran fastest-lowest: it gains the field but every note is unchanged (tested). Saved copies of these presets keep their own data and sound as before.
- **Lanes (drawing only, every version).** Groups on a clean ladder are drawn as one band of neighbouring lanes each, bands in register order, pitch rising within a band (`laneBand`/`laneOrder` in lanes.ts); the global pitch sort interleaved the groups' lanes (lanes metric 0 → 1 for the four presets, 0.185 → 1 over 200 v4 seeds). On Lissajous the strike points now run outward with the lanes (half a turn of shift across them, not a whole one, which folded the outer lanes back beside the inner one). High inside and Voice order work as before within this. The layout tests now read pitch order within each band.
- **Discovery v5 (Shuffle default).** v4 numbers fell in every sweep (first sweep rising 0.000 over 200 seeds) and their patterns' phrases fell too, so the fix is a new version, not a change to v4: v1–v4 fixtures and recall are unchanged. v5 builds every scene from one run of consecutive turn counts, bands as rotations or rhythmic octaves of it, and a conducting bass whose strikes are the chord changes (`docs/musicality.md`, Structure). Library's Version menu defaults to v5. The Notes range past 30 grows v5 scenes by adding bands and slowing every voice (mean under 2 strikes a second at 88). On Pendulums and Strings, rotated bands start mirrored about the strike line. With a sweep order, a strike within a millionth of a beat of a chord change plays the new chord (`harmonyBeat`; presets with voice groups and v5 only). `tests/discovery-v5.test.mjs`, `tests/fixtures/discovery-v5.json`; the Shuffle tests in shuffle, steered-voices and studio.browser now expect v5.
- **Validation.** `sweepOrder` ('Rising' or 'Falling'), `discoveryVersion` 5, and a v5 kept rhythm's `phases` and `groups` are accepted; kits (Keep sound, Keep look) apply to v4 and v5.

## Deliberate preset changes (2026-12-22): rising first sweeps in every preset

Reported: when the voices first strike as a line, the notes should rise, not jump around. The four presets with voice groups already rose; the twelve others were composed low to high by voice with the fastest voice last, so the fastest (first to strike) held the top note and every first sweep fell. Measured with `sweepOrder` (`node scripts/musicality.mjs preset "<name>"`, order line: first sweep, worst group) and the score out of 100, before → after.

| Preset | Change | First sweep | Score |
| --- | --- | --- | --- |
| Celestial Clockwork | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Midnight Rain | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| The Great Convergence | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Japanese Garden | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Northern Lights | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Ember Dance | `sweepOrder: 'Rising'` | 0 → 1 | 99 → 99 (known issue unchanged: lively) |
| Deep Space | `sweepOrder: 'Rising'` (the two bass voices keep E2 and B2) | 0 → 1 | 100 → 100 |
| Prism | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Still Water (opening scene) | `sweepOrder: 'Rising'`: the five-turn voice plays D3, the two-turn voice F4 | 0 → 1 | 100 → 100 |
| Five · Seven · Eleven | `sweepOrder: 'Rising'` and voicing A3 F4 A4 (was D3 A3 F4) | 0 → 1 | 100 → 100 |
| First Rain | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |
| Low Tide | `sweepOrder: 'Rising'` | 0 → 1 | 100 → 100 |

Unchanged: Three against Two (its faster voice was already the lower: 1), Sixfold (patterns, 1), Tidal Loom, Quiet Symmetry, Crossing Light and Long Arc (voice groups, 1).

- **What moves.** Only which voice plays which note. Without a voice ladder `sweepOrder` now makes the melody voices one group (`sweepRank` in score.ts): the k-th fastest voice plays the note the k-th voice was composed with. Each preset keeps the same notes, reordered, and identical crossings, reunions and onset times (tested for every preset; per-voice onset times compared over 600 s before and after). Low inside draws by pitch, so the fastest voice is now the innermost lane: lanes still rise inside to outside. The field also turns on the chord-on-the-strike rule (`harmonyBeat`); measured over an hour of each preset it moves no strike to a different chord (strikes on a change, such as Still Water's reunions, already read the new chord).
- **Five · Seven · Eleven** is the one pitch change beyond the order. With the root on the eleven-turn voice (the busiest), 24 % of strikes rubbed the B flat chord's major seventh in the pad (score 98, bed rubs over the 10 % limit). Fifth, tenth and twelfth (A3 F4 A4) keep the open voicing and score 100; the bass and pad keep the root.
- **Voice count and Density.** In these presets, lowering the voice count or Density (both drop the fastest voices first) now lets the remaining voices take the lowest notes again, so each sweep still starts on the same low note; before, the remaining voices kept their notes. Raising the count adds faster voices, which take the lowest notes.
- **Compatibility.** The field is optional and only these presets gain it. Saved copies of presets keep their own data and sound as before. Scenes with a voice ladder (Discovery v3–v5, the presets with voice groups) are unchanged, under every Melody shape (tested on v5). The phone and desktop Melody shape, Pitch layout and Density controls are unchanged.
- **Tests.** `musicality.test.mjs`: every preset's first sweep rises (≥ 0.9 in each group, lanes 1, at least one line; no exceptions), and presets without a voice ladder keep their notes, reordered by speed. Tests that read pitch in voice order now read it by speed for these presets: Still Water's roots (the fourth voice, the fastest, plays the root), the Melody shape order tests in `layout.test.mjs` (one renamed: "… in voice order (by speed with a sweep order)", updated in `docs/FEATURES.md`) and the group order check in `many-voices.test.mjs`.

## View rhythm for Pendulums and Strings (2026-12-22)

Reported: switching views often kept the same rhythm. A new, opt-in Note trigger, **View rhythm** (`trigger: 'View'`), gives the swinging views a figure of their own (docs/plans/views-and-rhythms.md, increment 3). Nothing else changes.

- **Pendulums: Bell.** One marker at the bell angle, met on both swings: strikes at 1/12 and 5/12 of a turn by default (30°), so the gaps are 1/3 and 2/3 of a turn. Still two strikes a turn.
- **Strings: Bow.** The marker grows with each voice's speed rank in its voice group, from the centre (fastest, even) to the bow angle (slowest, 60° by default: strikes at 1/6 and 1/3 of a turn). Still two strikes a turn. Rank reads turns a cycle only (never lane, pitch layout or sweep order); hidden lanes of a ladder group count, as in `ladderRank`.
- **Other views** have no figure yet: View rhythm plays exactly as Play point there. (Since given once-a-turn figures; see below.)
- **Bass and Drum voices** keep the plain centre gate, so the bass still conducts the chords on its own strikes.
- **Optional field** `figure?: {bell?, bow?}` (degrees, 0–80). Absent means the defaults. Scenes, presets, favorites and discovery numbers without `trigger: 'View'` sound exactly as before (`view-rhythms.test.mjs` and its fixture are unchanged).
- **Older app versions refuse such scenes.** A scene saved with View rhythm fails `validateScore` in versions before this one ("Invalid Resonance backup"), so a backup that contains one cannot be imported there. Scenes without it import as before.
- **Tests.** `view-figures.test.mjs` pins the new strike times (`tests/fixtures/view-figures.json`, `node scripts/view-figures-golden.mjs pin`), and checks density, exact return each cycle, the bass gate, speed rank and the calm bar on Long Arc, Low Tide and Discovery v5 scenes.

## View rhythm for Orbits, Ripples, Cascade, Spokes and Lissajous (2026-12-22)

View rhythm (`trigger: 'View'`) gains a figure on five more views (docs/plans/views-and-rhythms.md, increments 4 and 5). Each is once a turn, the density of Play point; Bass and Drum voices keep the plain gate. Pendulums (Bell) and Strings (Bow) are unchanged.

- **Orbits: Gate tilt** (`figure.tilt`, 0–90°). Each melody voice strikes at its speed rank in its voice group × tilt: the fastest on the top, the slowest the tilt later. A line-up becomes an even roll.
- **Ripples: Wavefront** (`figure.wave`, 0–90°). √(speed rank) × wave: a roll that quickens outward.
- **Cascade: Terraces** (`figure.terraces`, 0–90°). Each melody voice group (ladder groups, hidden lanes counted; else the copies of the voice ladder) strikes at its group index ÷ (groups − 1) × terraces: one chord a group, group by group. One group is one terrace, the plain gate (Low Tide, Still Water).
- **Spokes: Breath** (`figure.breath`, 0–180°). One ring at the same depth across every band: each melody voice strikes once a turn at the breath angle, on the way in. 180° is the hub end.
- **Cascade and Spokes under View rhythm are met once a turn.** Both retrace (a point m is met at m and 1 − m), which would double the strikes; under View rhythm only the first pass sounds (`folds` in rhythm.ts). Play point, Follow geometry and Custom points on those views are unchanged.
- **Lissajous: Knot** (`figure.knot`, Figure ratio a:a−1, a = 2 to 5). Turn k strikes at (−k mod a)/a of the turn, so each voice walks a cell of a turns: one long gap and a − 1 short (3:2: 5/3, 2/3, 2/3 of a turn). It returns exactly once every melody voice has finished whole cells: every cycle when each voice's turns are a multiple of a, else after up to a cycles. Full alignment counts to that return (`figureReturn`); Start (Together, Apart) and Bass dynamics keep the line-ups (`returnBeats`), so Knot moves neither. The Lissajous figure keeps its shape: the 3:2 and 5:4 places off its centre line are drawn where the voice is as it strikes.
- **Plate keeps the plain gate**: its modes follow pitch and lane, and timing never reads those.
- **Absent means the plain gate**, unlike Bell and Bow (absent: their defaults). A scene saved with View rhythm on these views before this change, and Random v1 numbers (which draw View rhythm on any view), sound exactly as before: `view-figures.json`, `view-spokes.json`, `view-plate.json` and every other fixture are byte-identical. This departs from the plan, which had the defaults apply when absent. Choosing View rhythm in Note trigger writes `figureStart` for any key not yet set (Gate tilt, Wavefront and Terraces 45°, Breath 90°, Figure ratio 3:2), so a new choice hears the figure, and switching views keeps it. Figure ratio Off removes `knot`.
- **Readouts.** Partial alignment counts to the first strike after a line-up of the voices in it (the line-up itself shows in the tooltip), and Full alignment to the first strike after the return (`heardMeeting`, `returnLead`; the soonest such strike, looking back as far as the longest roll), for every View rhythm figure, Bell and Bow included. Other triggers are unchanged.
- **Older app versions refuse such scenes**, as with any new field: a `figure` with `tilt`, `wave`, `terraces`, `breath` or `knot` fails `validateScore` in builds before this one.
- **Tests.** `view-turn-figures.test.mjs` pins the strikes (`tests/fixtures/view-turn-figures.json`, `node scripts/view-turn-figures-golden.mjs pin`) and checks each figure's places, density, exact return (Knot over a cycles), absent and zero fields, Custom points at the figure, quantize and Glide with Knot, the calm bar, readouts and drawn places.

## Copies share rings and Chains

Two drawing-only switches in Visuals, both off by default: Copies share rings (`shareRings`) and Chains (`chains`). Saved scenes, presets and discovery numbers without them draw exactly as before (visual-layout.test.mjs). Keep look carries both, so a Shuffle kit or backup that holds them is refused by builds older than this change, as any new field is.

## Spokes view (2026-12-22)

A seventh Individual-voices view, **Spokes** (`view: 'Spokes'`). Each voice moves in and out along its own spoke, within its own band, and plays at the rim of the band. Nothing else changes.

- **Timing.** Spokes retraces like Cascade (position cos 2πp, so a marker m is met at m and 1 − m). Play point: once a turn at the rim, the same moments as Orbits and Cascade. Follow geometry: rim and hub (0 and 50 %). View rhythm has no figure on Spokes: the plain gate, as on Orbits. Bass and Drum voices are unchanged.
- **Older scenes.** No saved scene, preset or discovery number uses Spokes, so none moves: `view-rhythms.json`, `view-figures.json`, `layout-crossings.json` and `bass-crossings.json` are byte-identical. The new pins are in `tests/fixtures/view-spokes.json` (`node scripts/view-spokes-golden.mjs pin`).
- **Copies share rings** on Spokes also shares copies that start at the same angle: each copy has a spoke of its own, so no body hides another. Other views keep their rule.
- **Keep look.** `geometries` in kits.ts now includes Spokes, so Keep look from a Spokes scene builds a Discovery v5 scene on Spokes (one strike a turn, as on Orbits) that validates and recalls. Shuffle never draws Spokes by itself; Discovery v6 will.
- **Older app versions refuse such scenes**, as with any new value: a scene or Keep look kit with `view: 'Spokes'` fails `validateScore` in builds before this one.

## Points per turn and Rotate points (2026-12-22)

Reported: Long Arc's strike points sit on the right of each figure, so its slow, long paths wait a long time between notes, and there was no plain option to move them. New controls at the top of Strike points (Rhythm and Visuals, every trigger): **Points per turn** (One point, Two points · both sides, Three points, Four points) and a **Rotate points** dial (0–359°), with the strikes a second they give and Edit points… to open the Custom points editor. Nothing else changes.

- **Stored as Custom points.** A choice writes `trigger: 'Custom'` and evenly spaced shared `markers` (percent of a turn, first marker = the rotation), so timing, drawing and audio read the list they always read and every voice still completes whole turns: the scene returns exactly. No new score field. One point at 0° without Point motion writes Play point (`trigger: 'Top'`), which strikes exactly as Custom `[0]` (tested). A count clears voice overrides; Rotate points turns them with the shared points. Bass voices follow the points too (unlike View rhythm).
- **Swings.** On Pendulums and Strings a point is met on both passes unless it is an end, so One point (the centre) is two strikes a turn, and Two points · both sides at 0° or 180° becomes the two ends (90°). The readout counts real strikes.
- **Long Arc.** Two points · both sides doubles its strikes (0.15 to 0.31 a second over a cycle) and halves the gaps on its slowest voice (15 to 7.5 minutes), keeping the first strikes at 3 s to 3 min. One point at 180° (left only) delays the slowest first strike to about 12.5 minutes, because Glide starts every voice just short of the play point. Every preset count meets the calm bar.
- **Backups.** Rotated points can sit between 99 % and 100 % of a turn, and thirds are fractional, so marker validation now allows any value below 100 (was 0–99). A backup holding such a point is refused by older builds. Scenes, presets and discovery numbers that do not use the controls are unchanged: `view-rhythms.json`, `view-figures.json`, `view-spokes.json` and `layout-crossings.json` are byte-identical.

## New built-in preset: Many Voices, One Breath (2026-12-22)

A deliberate addition, appended after Sixfold, so every existing preset keeps its place and data. It is a Spokes scene of 48 voices (the phone cap) in E♭ Lydian with a 12-minute cycle: a breath and a conductor at the centre, six arms that are copies of one run of turns (31–26), each a sixth of a turn behind the last, and ten slow starlight voices. Notes: [docs/compositions/many-voices-one-breath.md](../docs/compositions/many-voices-one-breath.md).

- **Calm bar** 100 over the whole cycle (`many-voices-one-breath.test.mjs`, and the preset loop in `musicality.test.mjs`).
- **Tests adjusted for the first preset with more than 30 voices and with starting offsets**, each keeping its purpose:
  - `many-voices.test.mjs` round-trip: presets store baseVoices layers, or as many as they show.
  - `engine.test.mjs` "every preset converges": each voice returns to its starting angle (turns plus its offset).
  - `coincidence.test.mjs` "scenes without starting offsets keep their alignment readouts" now selects those scenes; the new preset's readouts are checked in its own test.
  - `layout.test.mjs`: the drawing reader turns Copies share rings off to read each voice's own lane and has a colour for each of 88 voices; the Melody shape order test covers presets up to 30 voices (larger ones play shapes in groups, covered in `many-voices.test.mjs`).
  - `musicality.test.mjs`: five presets now have voice groups.
- **No fixture changed.** `presets-0.10.json` is untouched: it records the presets as shipped in 0.10.

### Refined: the star and fewer lines (2026-12-22)

A deliberate change to this preset after the user's feedback: the arms should begin and end as one six-pointed star, and the cross-arm lines got busy a few minutes in.

- **Arm offsets** go from a sixth of a turn per arm (`phase` 0°, 60° … 300°) to 1/48 of a turn per arm, struck in order round the circle (`phase` 0°, 352.5°, 345° … 322.5°). At the start and at the end of each cycle every arm is the same straight line (each voice within 2 % of the radius of its copies), so the picture is a six-armed star, not a spiral of arms at different reaches. Each strike then rolls round the six arms, 0.48–0.58 s apart. Turns, notes, instruments and the chord clock are unchanged.
- **Links** 16 → 0. Chains still draws each arm and the starlight.
- **Calm bar** still 100 over the whole cycle; sparse between alignments 89 % → 96 %, roughness p95 0.49 → 0.45.
- **Saved copies** of the old version keep their own offsets and links: a saved scene stores its layers, so only the built-in preset changes. No fixture records this preset.

## Discovery v6 (2026-12-22)

- **Shuffle default changes from v5 to v6.** This is a new generator, not a change to v5. v1–v5 numbers, fixtures and recall are unchanged. Saved scenes, favorites and backups keep their own data.
- **What v6 draws.** v6 draws one of eight structure families and a view or path for it from its own tables (docs/musicality.md, "Structure (Discovery v6)"). About a fifth of v6 scenes carry a second shape layer at the main clock.
- **Library.** Version now defaults to v6 and lists v5 as "shuffles before v6". Open discovery's picker lists v6 first. The Help tip for Discovery version describes v6.
- **Links.** A link without v (`?d=12345`) keeps opening the v5 scene, as it did before (`unversionedLink` in share.ts). Links made by the app always carry v.
- **Options.** A Notes range wholly outside 12–40, and Keep rhythm, are built as v5 builds them and stored as v6. Recall is exact either way. Keep rhythm from a v6 scene with equal bands keeps its structure as from v5 (`structureOf`).
- **Validation.** The validator now accepts `discoveryVersion` 6. It also accepts options, a kept structure and kits on v6 scenes. Older builds refuse a v6 scene in a backup, as they refuse any newer version.
- **The calm bar hears shape layers.** `analyze` now reads every layer of a stacked scene together (`stackOnsets`). No existing test analysed a stacked scene, so earlier results are unchanged.
- **Tests that moved.**
  - The Shuffle tests in shuffle.test, steered-voices, share.test and studio.browser now expect v6, and some were renamed in docs/FEATURES.md.
  - discovery-v5 no longer claims the default.
  - discovery and discovery-v4 test an invalid version with 7 instead of 6.
  - visual-layout's helpers moved to tests/layout-helpers.mjs, shared with discovery-v6.

## Discovery v7: Shuffle default changes to v7 (2026-12-22)

- **Shuffle default changes from v6 to v7.** A new generator, not a change to v6. v1–v6 numbers, fixtures and recall are unchanged (`tests/fixtures/discovery-v1.json` to `-v6.json` byte-identical). Saved scenes, favorites and backups keep their own data.
- **What v7 draws.** Everything v6 does, plus Conversation and Harmonograph scenes (about a tenth of shuffles each), Spokes in every voices family, Hexatonic or Octatonic harmony walks (about a sixth, never on patterns), a bass that changes the chord with Cycle arc or Meetings dynamics, Space & depth by mood on every scene, Start Together on rotations and Two points · both sides on Pendulums and Strings (docs/musicality.md, "Structure (Discovery v7)"). No view, path or kind passes 15 %.
- **Steering.** Mood and key may still draw the new kinds. An arrangement, a notes range, a kit (Keep sound or look) or Keep rhythm asks for voices or patterns, so those never draw them. Keep sound reads a Conversation's parts and a Harmonograph's pens as bands (kits.ts `soundOf`); before, it read the hidden voice layers.
- **Library and links.** Version defaults to v7 and is built from the shared version list (labels as Open discovery's, "v6 · shuffles before v7"). Favorites and Recent discoveries name a Conversation or Harmonograph. A link without v (`?d=12345`) keeps opening the v5 scene.
- **Share exactness.** A stacked shape layer keeps a copy of the volume it was shuffled at; Share now ignores it when it checks that a link rebuilds the scene exactly, so a v6 or v7 stacked scene at another volume still links as exact. Nothing that plays changes.
- **Validation** accepts `discoveryVersion` 7, with options, a kept structure and kits. Older builds refuse a v7 scene in a backup, as they refuse any newer version.
- **Portable player** bundles `engine/walk` (v7 draws harmony walks).
- **More like this** reads a Conversation's size as its rings and a Harmonograph's as two notes a pen (shuffle.ts `sizeOf`).
- **New scene** gains a Rosette tile (a Harmonograph with Pendulum Garden's calm figure). Every other step and choice is as before.
- **Tests that moved.**
  - The Shuffle tests in shuffle.test, share.test, depth.test and studio.browser now expect v7 and some were renamed in docs/FEATURES.md; `plain Shuffle passes no options` and the steered calm-bar test build v7.
  - discovery, v4, v5 and v6 tests expect `surprise` to give v7; v6 no longer claims the default; discovery and discovery-v4 test an invalid version with 8.
  - lap-points and memory recalled 14184 with the default version; they now ask for v6 explicitly (the Halo scene they test).
  - depth.test: a plain v7 shuffle draws its own Space & depth by mood, so the check is now that it is not the kept one.
  - layout-helpers' `reach` reads a Spokes lane's rim.

## New scene kind and built-in preset: Conversation, Between the Words (2026-12-22)

A deliberate addition. Conversation is a third arrangement beside Individual voices and Repeating groups (`score.conversation`, optional: a scene without it sounds and looks exactly as before). Between the Words is appended after Many Voices, One Breath, so every existing preset keeps its place and data. Notes: [docs/compositions/between-the-words.md](../docs/compositions/between-the-words.md).

- **Saved scenes.** Switching to Conversation keeps the scene's voices and pattern (`savedEnsemble`); switching away keeps the conversation (`savedConversation`). Backups validate both. A shape layer never holds a conversation: Duplicate shape from one copies its voices, with the conversation kept as `savedConversation`.
- **Calm bar** 100 over a whole conversation (`conversation.test.mjs`, and the preset loop in `musicality.test.mjs`). The checker reads conversation scenes as described in [musicality.md](../docs/musicality.md#conversation-scenes).
- **Tests adjusted, each keeping its purpose:** the lane and sweep tests (`layout.test.mjs`, the first-sweep test in `musicality.test.mjs`) and "every preset converges" (`engine.test.mjs`) skip conversation scenes, whose rings meet at every phrase end instead (checked in `conversation.test.mjs`); the register test knows a conversation's parts and its root; `many-voices-one-breath.test.mjs` checks Many Voices sits just before Between the Words.
- **Find a tool** has a third family, Conversation; the sweeps run in Between the Words too.
- **No existing fixture changed.** A new fixture, `between-the-words.json`, pins the first conversation.

## Layers panel replaces the Edit layer menu (2026-12-22)

The user asked for a Photoshop-style list of layers in the left rail, where each shape or group can be picked individually. It replaces the small Edit layer menu at the top of Rhythm, Layers and Visuals.

- **What goes.** The Edit layer menu (`.layerPick`, Help key "Edit layer"). Picking a layer now happens in Layers, in the scene rail on desktop and in the Scene panel on phones. Edit shapes still picks layers too. The line at the top of the editor ("Editing · Halo") still names the layer, and adds "· locked" for a locked one.
- **Find a tool.** In a scene of several shapes, an entry for the other arrangement used to focus Edit layer and say "Choose ‹layer› in Edit layer, then open ‹tab›." It now opens the scene rail, focuses that layer's row in Layers, and says "Choose ‹layer› in Layers, then open ‹tab›." On a phone the note shows under the header with the Scene panel open.
- **Settings and saved scenes.** Edit layer stored nothing, so no setting is affected. Two optional layer fields are new: `solo` and `lock`. Each is written only while it is on. Scenes, presets, favorites, backups and discovery numbers without them load and play exactly as before. Older builds load a scene that has them and ignore them.
- **Solo across shapes.** Solo across shapes now also counts a layer's own Solo. Before, only voice and group solos counted. Scenes without the field are unchanged.
- **Tests that moved.**
  - `14184: Edit layer picks the Halo pendulum…` is now `14184: Layers picks the Halo pendulum…`. It picks the layer from its row and checks the new Find a tool note.

## Built-in preset change: Ticks off in Between the Words (2026-12-22)

The user heard "a clicking noise that may be intentional, but is a little confusing" in Between the Words. Measured offline through the real Player and Mixer (60 s from the start, and 310–340 s across the release and rebirth): it was the Ticks part, not a fault. In 60 s it played 69 ticks (1.15 a second) beside 27 voice notes and 68 canon notes. Each tick is a sine swept from about 1 kHz to F4 in 60 ms, with a 3 ms attack. They fall between the notes at irregular times. Each tick also set off the notes' duck on the ambience bus (pad, bass and air), measured down to -3.2 dB: 149 dips a minute with ticks, 87 without. No discontinuity was found. The largest sample step was 0.0109 with ticks and 0.0109 without, at the top of Felt Piano attacks. Ticks alone peaked at a step of 0.0012. Across the release and the held silence the largest step was 0.0016 and 0.0005.

- **What changes.** Between the Words, and every new conversation (`conversationDefaults`), now has `conversation.parts[5] = {muted:true}`. Ticks are off by default. Rhythm has a plain on/off (**Ticks**) and **Tick level**, which are the Ticks part's mute and volume. Reset part on Ticks in Layers returns to off. The tick sound itself, the Drum strike shared with other scenes, is unchanged.
- **Saved scenes.** A saved conversation keeps what it has. One without a Ticks entry in `parts` still ticks, as before, because the part default (`talkPartDefaults`) is unchanged. Saved copies of the preset keep their own data. Discovery numbers are unaffected.
- **Calm bar** 100 either way, because ticks are uncounted Drum strikes.
- **Fixture.** `between-the-words.json` is unchanged. It still pins every tick. The test now pins the piece with Ticks on against the whole fixture, and the shipped piece against the fixture without part 5.
- **Tests adjusted, each keeping its purpose.** The mute test in `conversation.test.mjs` keeps the preset's other parts when it mutes a canon. The layers-panel engine test mutes and solos Root instead of Ticks, and checks that Ticks starts muted and that M turns it on. The Layers browser test presses M on Ticks twice: once to turn them on, then again to mute them.

## Edit shapes: one list on the left, properties on the right (2026-12-22)

The user found Edit shapes disjointed: they clicked Edit shapes on the left, then had to look across to a second "Shape layers" list on the right, and expected it to be worse on a phone. Layers (left rail, the Scene panel on phones) is now the only list of shape layers, and the editor shows the properties of the layer picked there.

- **What moved.**
  - Draw path: from the editor to Layers → Add shape.
  - Duplicate shape, Delete shape, Send back and Bring forward: from the editor to the tools under the Layers rows. They act on the selected row and are shown with one layer too (only Duplicate shape is on then).
  - Hide shape, Mute shape, Fit to stage, Layer name, Transform, path points, Visual repeats and Layer sound stay in the editor, under a title naming the layer ("Shape · Halo") and a Back to Layers button ("← Layers").
- **What goes.** The editor's own list of layers (the "Shape layers" buttons) and its copies of the actions above. Nothing it did is lost: every action is in Layers.
- **Renamed.**
  - The Edit shapes button below Layers becomes the Edit toggle in the Layers header. Its accessible name, Help tip and new Find a tool entry are still "Edit shapes".
  - Layers' Duplicate layer and Delete layer become Duplicate shape and Delete shape. Each pair did the same thing, so one button of each is kept, with Layers' behaviour: the copy goes just in front of the selected layer, and Delete refuses the main and a locked layer.
  - Add layer becomes Add shape. It opens in place with Draw path, Shuffled shape (what Add as layer in Shuffle options does) and a tile per view and path. A tile is new: it adds a copy of the selected layer drawn as that shape, just in front of it.
- **Find a tool.**
  - Draw path, Duplicate shape, Delete shape, Send back and Bring forward move from Edit shapes to Scene. Their notes for a disabled button are unchanged.
  - New entries: Edit shapes and Add shape.
  - Opening a shape property (Width %, Fit to stage…) also shows the scene rail when it was hidden.
  - Results for the properties are labelled "Shape properties".
  - The note "Select the main layer in Edit shapes." now says "in Layers.".
- **Settings and saved scenes.** Nothing is stored: no score field, setting or saved scene changes.
- **Tests that moved.**
  - The browser tests now click these controls in Layers.
  - "…a one-layer scene shows Add layer" is renamed to "…shows Add shape".
  - The phone notes test finds Send back's note under the header with the Scene panel open, not in the editor.
  - New tests: "Edit shapes: 14184 picks Halo in Layers…" (desktop) and "phone: Layers, then Edit shapes…".

## Long sessions and Detail (2026-12-22)

The user asked for memory management in long sessions and to "remove older pieces" that build up in Between the Words. Decisions, and what they change:

- **Conversation caches.** Conversations are cached four per scene and twelve in all, least recently used first out. Before, a scene kept every conversation it had played (about 210 KB each, so about 18 MB over an 8-hour Night). Rebuilding one takes a few milliseconds and gives identical notes, so nothing audible changes. `memory.test.mjs` checks the bound and that playback never has to rebuild.
- **The Conversation view, older pieces.** Every seed is still drawn. Past the newest 89 (at Full; 34 at Light) older seeds dim and shrink to a floor, so the flower keeps its shape and the newest notes stand out. Dropping the oldest seeds altogether was tried and read as a ring rather than a sunflower, so they stay. Canon reflections are drawn for the newest 89 notes only (they were drawn for every note, as faint traces), and attention threads look back at most 89 notes (they could reach the first note). The caps follow note order, so a seek still draws what playback does.
- **Detail (Visuals), new.** Auto, Full or Light, a device setting kept in this browser (`resonance.detail.v1`), never in a scene, so scenes, presets, favorites, backups and discovery numbers are unchanged. Auto lowers the background, then the pixel ratio on touch screens, then the Conversation flower while frames run long. Recordings always draw in full. Full looks as before apart from the seed dimming and caps above.
- **No preset or fixture changed.**

## New scene kind and built-in preset: Harmonograph, Pendulum Garden (2026-12-22)

A deliberate addition. Harmonograph is a fourth arrangement beside Individual voices, Repeating groups and Conversation (`score.harmonograph`, optional: a scene without it sounds and looks exactly as before). Pendulum Garden is appended after Between the Words, so every existing preset keeps its place and data. Notes: [docs/compositions/pendulum-garden.md](../docs/compositions/pendulum-garden.md).

- **Saved scenes.** Switching to Harmonograph keeps the scene's voices, pattern and conversation (`savedEnsemble`, `savedConversation`); switching away keeps the harmonograph (`savedHarmonograph`). Backups validate both, and reject a scene that is a Conversation and a Harmonograph at once. A shape layer never holds a harmonograph: Duplicate shape from one copies its voices, with the harmonograph kept as `savedHarmonograph`.
- **Calm bar** 100 over six drawings (`harmonograph.test.mjs`, and the preset loop in `musicality.test.mjs`, which reads one drawing). The checker reads harmonograph scenes as described in [musicality.md](../docs/musicality.md#harmonograph-scenes).
- **Tests adjusted, each keeping its purpose:** the lane and sweep tests (`layout.test.mjs`, the first-sweep test in `musicality.test.mjs`) and "every preset converges" (`engine.test.mjs`) skip harmonograph scenes, whose pendulums are swung again each drawing (checked in `harmonograph.test.mjs`); the register test knows a harmonograph's lanes and its bass pen; `many-voices-one-breath.test.mjs` checks the last two presets are Between the Words and Pendulum Garden.
- **No existing fixture changed.** A new fixture, `pendulum-garden.json`, pins the first drawing.
- **Find a tool** has a fourth family, Harmonograph. New entries: Pens, Ratios, Figure turn (a detune; the Sound designer already has a Detune), Strike at, Drawing period, Bass pen, Pen register, Harmonograph part, Reset pen, Show rig, Line fade, Line width, Symmetry. Separate sweeps run in Pendulum Garden on desktop and on a phone; the existing sweeps and their scenes are unchanged.
- **Guide** has Harmonograph wording (`pens`) for the steps that name voice-only controls; a new test tours it in Pendulum Garden.
- **Layers** shows a Harmonograph as one row ("Harmonograph · 3 pens"), its pens, bass pen and bed as child rows with S and M.
- **README** has a new screenshot, `docs/screenshots/pendulum-garden.jpg` (`npm run screenshots -- pendulum-garden`).
- **Portable player.** `scripts/player.mjs` bundles the new modules; the committed `Resonance-Player.html` is rebuilt by CI.

## Chord swell in built-in scenes (2026-12-23)

At the user's request, eleven scenes mark their chord changes with Chord swell: Deep in Corner to Corner, Carom, Evensong, Singing Sand and Long Arc; Soft in Sixfold, Quiet Symmetry, Silk, Three Choirs, Cloister and Fountain. The list is under `presets` in `score.ts`. Between changes their steady bass and pad sink, so the ambience no longer hangs at one level. Daybreak goes without: its sunk bed would make the quiet opening fainter. Saved copies of these scenes are unchanged.

## Loudness (2026-12-23)

The user reported three times that Resonance was far too quiet. Measured with `node scripts/mixer.mjs --scenes all` (BS.1770, gated), scenes averaged about -34 LUFS at their stored volume and Daybreak -46; other music is around -14. No earlier change had lowered it. Every scene now sounds different in level on purpose:

- **Master volume is last.** The mix meets the limiter at one level (`drive`), then a peak guard and the ceiling, then the volume (`outLevel`). It was before the limiter, so turning it up changed the sound and never got loud. The stored numbers are unchanged and mean more: 55 is about 14 dB louder, 100 about 11 dB. At 100 scenes average -16, the loudest 3 s of any is -11 and peaks stay under .8.
- **Slow scenes.** `slowBalance` raises the strikes of individual-voice scenes under two strikes a second, by up to 6 dB. Scenes of a few voices keep their level.
- **Unfold** starts from fuller levels (first parts .9, bed .7, a joining part .5; were .5, .25 and .3), so the opening is heard. It still only quietens.
- **Night** follows the same chain on a lower, straight slider, so it rises with the rest and stays gentler than day at every setting.
- Scores, notes, strike velocities, MIDI out, fixtures and goldens are unchanged.

## Copies part, three paths and three built-in presets (2026-12-23)

A deliberate addition for Repeating groups. What it does is in [docs/FEATURES.md](../docs/FEATURES.md) (COPIES-PART, PATHS); the math is in [docs/compositions/chorus.md](../docs/compositions/chorus.md).

- **New optional field** `ensemble.parting` ({lead, by, laps}). Absent is Off: strikes, notes, levels, pan and drawing take the same path as before, and no fixture or golden changed. Note drift and Group drift may be larger while it is on; turning it off brings them back within 25 %.
- **`cycleBeats()`** is the reunion while copies part. The chord clock and drawing read `lapBeats()`, one lap.
- **Paths** Square, Rectangle and Cross are appended. Randomize v1 still draws from the first five, so its numbers recall the same scenes.
- **Calm bar.** Copies struck with their note count as one event, only under this field ([docs/musicality.md](../docs/musicality.md)). Every recorded score is unchanged.
- **Preset order.** Three Choirs, Cloister and Fountain sit between Daybreak and Ground in G Minor (`pieces.test.mjs`). Fountain falls on purpose, so it is the one entry in `sweepExceptions`.
- **Older versions** refuse a scene that uses a new path, or a drift over 25 %. They open any other scene with `parting` and play it as an ordinary pattern.

## Unfold and built-in preset: Daybreak (2026-12-23)

A deliberate addition: a whole-scene setting (`src/engine/unfold.ts`) and one scene that uses it. What it does is in [docs/FEATURES.md](../docs/FEATURES.md) (UNFOLD).

- **New optional field** `unfold` ({shape, cycles}). Absent is Off: strikes, notes, bed envelopes and drawing take the same path as before, and no fixture or golden changed. Older versions open a scene that has it and play it whole.
- **One place each.** `crossings()` drops the strikes of a part that is away, `note()` scales the rest, `sustain()` shapes the bass and pad, and `seen()` replaces `audible()` where views choose a brightness. Voice count, turns, the chord clock and alignments never read it.
- **Kept but unused** in a Conversation, a Harmonograph, a piece and a scene of several shapes. A shape layer never holds one.
- **Full alignment** still counts to every voice's return, playing or not ([docs/alignment.md](../docs/alignment.md)).
- **Discovery, Randomize, New scene and existing presets unchanged.**
- **Custom chords** (`Voicings.tsx`) now loads on first use, to keep the first download in its budget.
- **Preset order.** Daybreak sits between Evensong and Ground in G Minor (`pieces.test.mjs`). It has voice groups, so that count in `musicality.test.mjs` is 18.

## New view and built-in preset: Ringing, Evensong (2026-12-23)

A deliberate addition: a fifteenth Individual-voices view, its own View rhythm figure and one scene. Notes: [docs/compositions/ringing.md](../docs/compositions/ringing.md).

- **Timing.** Without the figure, Ringing strikes exactly as Orbits under every Note trigger (`ringing.test.mjs` checks the Plate pins). No fixture changed.
- **New optional value** `figure.method` (Method: 1 Plain hunt, 2 Plain Bob). Absent is Off, so scenes saved before it are unchanged. Choosing View rhythm writes 1 on any view, only Ringing reads it, and older versions refuse a scene that has it.
- **Discovery, Randomize and New scene unchanged.** Ringing is in `everyView` only.
- **Preset order.** Evensong sits between Mediant and Ground in G Minor (`pieces.test.mjs`). It has voice groups, so that count in `musicality.test.mjs` is 17.

## New view and built-in preset: Farey, Mediant (2026-12-23)

A deliberate addition: a fourteenth Individual-voices view, its own View rhythm figure and one scene. Notes: [docs/compositions/farey.md](../docs/compositions/farey.md).

- **Timing.** Without the figure, Farey strikes exactly as Orbits under every Note trigger (`farey.test.mjs` checks the Plate pins). No fixture changed.
- **New optional value** `figure.share` (Voices per fraction, 1 to 3). Absent means every voice plays, so scenes saved before it are unchanged. Like the other figures, choosing View rhythm writes its start value (1) on any view, and older versions refuse a scene that has it.
- **Discovery, Randomize and New scene unchanged.** Farey is in `everyView` only.
- **Preset order.** Mediant sits between Carom and Ground in G Minor (`pieces.test.mjs`). It has voice groups, so that count in `musicality.test.mjs` is 16.

## New view, figure and built-in presets: Billiards, Slope, Corner to Corner, Carom (2026-12-23)

A deliberate addition; nothing existing changes. Notes: [docs/compositions/billiards.md](../docs/compositions/billiards.md).

- **Timing.** On Billiards every trigger strikes as on Orbits (the Plate pins hold), except View rhythm with the new optional `figure.slope`. Absent, View rhythm keeps the plain gate. Choosing View rhythm now also writes `slope: 5` (2:3), which only Billiards reads. No fixture changed.
- **Saved scenes.** `figure.slope` is 5, 7, 8 or 9: the p + q of a family (`slopeFamilies` in rhythm.ts). Older versions reject the view and the field.
- **Discovery, Randomize and New scene** never draw Billiards (`everyView` only).
- **Presets.** The two scenes sit after Rosette and before the Pieces presets, which move two places down the menu. `pieces.test.mjs` and `moire.test.mjs` pin the new order, and `musicality.test.mjs` counts 15 presets with voice groups.

## New view and built-in presets: Moiré, Silk, Rosette (2026-12-23)

A deliberate addition. Moiré is a twelfth Individual-voices view (`view: 'Moiré'`): each melody voice turns a fine grating as it circles on Orbits' rings, and the interference of neighbouring gratings glows as large, slow shapes that clear as the voices meet. Silk and Rosette are inserted after Resonant Chain and before Ground in G Minor, so every existing preset keeps its data; the three Pieces presets move two places down the menu. Notes: [docs/compositions/moire.md](../docs/compositions/moire.md).

- **Timing unchanged.** Moiré strikes exactly as Orbits, Plate, Seeds and Orrery under every Note trigger: no engine change, and it falls through to Orbits' targets and the plain gate under View rhythm. `moire.test.mjs` checks every Plate pin in `view-plate.json` with the view set to Moiré. No fixture changed.
- **The stage.** On Moiré, `orbits.ts` draws Orbits' rings, markers and strikes (it treats the view as Orbits for everything but the gratings), so cues, Links and Chains behave as on Orbits. Orbit flattening is hidden on Moiré, as on other views, but a scene that stored a flattening from Orbits keeps its rings flattened over the round gratings. The gratings and their glow draw underneath.
- **Discovery, Randomize and New scene unchanged.** Moiré is added to `everyView` only (validation, Keep look, Keep rhythm), not to `geometries` or `makeViews`, so every number and random scene recalls the same.
- **New optional score field** `moire: {grating?, density?}` (Visuals → Grating and Line density, shown on Moiré). Absent means Rings and Medium; the controls store nothing for the defaults. Validated in `library.ts`, which now checks Orrery's options with the same small helper (`choices`); Orrery's accepted and refused values are unchanged (tested). Not in `lookFields`, so Keep look carries the view but not these two options. Drawing only.
- **Saved scenes.** A scene saved on Moiré loads in this version and later; older versions reject the unknown view and the unknown field, as with Plate, Seeds and Orrery.
- **Tests adjusted, each keeping its purpose:**
  - "every individual view…" and the shape-palette loop (studio.browser.mjs) also pick Moiré.
  - `pieces.test.mjs` checks the order from Mandala on: Venus Rose, Resonant Chain, Silk, Rosette, then the three Pieces presets (the Pieces presets stay together and last).
  - The count of presets with voice groups in `musicality.test.mjs` is 13 (Silk and Rosette both use voice groups). Each still must climb on its first sweep.
- **Drawing limits.** At most six gratings at Full and Detail 1, five and four below (`moireCaps`), an even spread of the lanes with the inner and outer kept; the interference field is 176, 144, 112 or 80 cells a side (`moireCells`) and never has cells under 2.5 px, so a phone computes fewer. The glow rests (and is not worked out) where every pair's fringes would sweep past faster than 3.5 times a second: scenes with fast voices, or playback at 4× and up. Measured with `node scripts/frames.mjs --view=Moiré` in the headless shell (Long Arc and Celestial Clockwork at 8×, 30 to 88 voices): desktop median 1.2–2.9 ms a frame; phone (CPU 4×) median 3.1–8.1 ms, p95 4.9–16.1 ms, against Orbits' median 2.4–5.8 ms and p95 4.0–7.1 ms. Auto Detail steps down from there on a slow phone.
- **First download.** Moiré's view (`visualizers/moire.ts`) registers in `visualizers/registry.ts` and loads the first time a scene or shape shows Moiré; until it arrives the voices ride plain Orbits rings. Grating and Line density (`components/Moire.tsx`) load through `parts.tsx`. The portable player bundles the view statically. Both are listed in `bundle.test.mjs` as loading later. The two presets live in `score.ts` (the preset menu needs them at once) and the view needs small hooks in the first download (the stage, the View menu, the shape palette, Rhythm notes, validation): together 1.7 KB, so the budget was raised from 700 KB to 702 KB, then lowered to 680 KB once the older views moved into the registry (below).
- **Calm bar** 100 for both pieces (`moire.test.mjs` and the preset loop in `musicality.test.mjs`).

## New view and built-in presets: Orrery, Venus Rose, Resonant Chain (2026-12-23)

A deliberate addition. Orrery is an eleventh Individual-voices view (`view: 'Orrery'`): each voice a planet on a circular orbit sized by Kepler's third law, playing at the top as on Orbits, with lines between pairs of planets that weave a figure closing at the full alignment. Venus Rose and Resonant Chain are appended after Mandala, so every existing preset keeps its place and data. Notes: [docs/compositions/orrery.md](../docs/compositions/orrery.md).

- **Timing unchanged.** Orrery strikes exactly as Orbits, Plate and Seeds under every Note trigger: no engine change, and it falls through to Orbits' targets and the plain gate under View rhythm. `orrery.test.mjs` checks every Plate pin in `view-plate.json` with the view set to Orrery. No fixture changed. Conjunctions strike only under the existing Angular coincidence trigger.
- **Discovery, Randomize and New scene unchanged.** Orrery is added to `everyView` only (validation, Keep look, Keep rhythm), not to `geometries` or `makeViews`, so every number and random scene recalls the same.
- **New optional score field** `orrery: {weave?, fade?}` (Visuals → Weave and Weave fade, shown on Orrery). Absent means Neighbours and Whole cycle; the controls store nothing for the defaults. Validated in `library.ts`; not in `lookFields`, so Keep look carries the view but not these two options. Drawing only.
- **Saved scenes.** A scene saved on Orrery loads in this version and later; older versions reject the unknown view and the unknown field, as with Plate and Seeds.
- **Tests adjusted, each keeping its purpose:**
  - "every individual view…" (studio.browser.mjs) also picks Orrery, and so does the shape-palette loop.
  - `many-voices-one-breath.test.mjs` also checks that Rose Window, Mandala, Venus Rose and Resonant Chain follow Sunflower in that order.
  - The count of presets with voice groups in `musicality.test.mjs` is 11 (Venus Rose and Resonant Chain both use voice groups, after the Epicycles pieces). Each still must climb on its first sweep.
- **Drawing limits.** Detail caps the woven lines over every pair at 6000, 4000, 2500 and 1200 (`orreryLineCaps` in orrery.ts, at the Detail levels of detail.ts); past the cap at 90 lines a pair only the closest pairs weave. Orbit sizes depend on the scene only, never on Detail.
- **Planets** on Orrery are drawn 1.35 times the Orbits size (orbits.ts `planet`); no other view changes.
- **First download.** Orrery's view (`visualizers/orrery.ts`: lanes, drawing, its Rhythm notes and its Detail caps) registers in `visualizers/registry.ts` and loads the first time a scene or shape shows Orrery; until it arrives the planets ride plain orbits. Weave and Weave fade (`components/Orrery.tsx`) load through `parts.tsx`. The portable player bundles the view statically. Both are listed in `bundle.test.mjs` as loading later. The budget stays 700 KB; the first download is 699.9 KB with Orrery.
- **Preset order.** Venus Rose and Resonant Chain sit between Mandala and Ground in G Minor; `pieces.test.mjs` checks that order.
- **Calm bar** 100 for both pieces (`orrery.test.mjs` and the preset loop in `musicality.test.mjs`).

## New scene kind and built-in presets: Pieces; Ground in G Minor, Broken Chords in C, Prelude in C (2026-12-23)

A deliberate addition. Pieces is a fifth arrangement (`score.piece`, optional: a scene without it sounds and looks exactly as before). The three presets are appended after Mandala, so every existing preset keeps its place and data. Design notes: [docs/plans/pieces.md](../docs/plans/pieces.md).

- **Saved scenes.**
  - Switching to Pieces keeps the scene's voices, pattern, conversation and harmonograph; switching away keeps the piece (`savedPiece`).
  - The first time a scene becomes a piece it takes the default work's key, tempo and chords. One Undo restores them.
  - Backups validate a piece with key whitelists, and an embedded score (a MIDI file or a public-domain score) within caps: 20000 notes and beats, 512 tempo changes.
  - A shape layer never holds a piece: Duplicate shape from one copies its voices, with the piece kept as `savedPiece`.
- **Built-in works** are stored by id. Their notes are pinned by `tests/fixtures/ground-in-g-minor.json` and by `pieces.test.mjs`. A change to a work's notes needs a new id or a record here.
- **Public-domain scores** (twelve, from the Mutopia Project, Public Domain or CC BY 3.0; [docs/pieces/SOURCES.md](../docs/pieces/SOURCES.md)) are converted JSON files in `src/pieces/`. Each loads only when chosen in Piece, then is kept in the scene like an opened MIDI file. The raw downloads are not in the repository.
- **Calm bar.** Each preset passes every check over seven minutes except chordMin: 5.2, 6 and 5.5 s, the works' own chord a bar. These are recorded in `presetKnown` in `musicality.test.mjs`. The checker reads a piece as described in [musicality.md](../docs/musicality.md#pieces).
- **Tests adjusted, each keeping its purpose:**
  - "every preset converges", and the lane, Melody shape and sweep tests (`engine`, `layout`, `add-voice`, `musicality`), skip piece scenes. Their own checks are in `pieces.test.mjs`.
  - The register test knows a piece's lanes and its bass.
  - The preset-order checks in `many-voices-one-breath`, `plate` and `seeds` name their neighbours (as main's do); Pieces' own test checks they follow Mandala.
  - `macros.test.mjs` lets Density write a piece's Variation voices.
- **First download budget:** main raised it to 700 KB (`bundle.test.mjs`) for the views that ship in the first download; Pieces fits within it. A piece plays and draws from the main bundle, as a Harmonograph does, because the portable player cannot load modules later. Its editor, the MIDI file reader and the public-domain scores load on first use.
- **Discovery, Shuffle, Randomize and New scene unchanged.** Pieces is in none of them, so every number recalls the same.
- **Find a tool** has a fifth family, Pieces. Its entries:
  - Piece, Piece path, Open MIDI file, Piece tempo, Variation voices, Variation rhythm and New variations;
  - Variation register, Accompaniment (shown disabled unless Perform) and Your playing;
  - Piece part, Reset piece part, Piece view and Rings shown.

  Drift's disabled note has a third wording for a piece. Separate sweeps run in Ground in G Minor on desktop and on a phone.
- **Guide** has Pieces wording (`piece`) for the steps that name voice-only controls; a new test tours it in Ground in G Minor.
- **MIDI.** A piece loads the MIDI engine as soon as it opens, so a keyboard can drive it without opening Mix first. The keys played are drawn (perform.ts), and with Your playing: Silent they make no sound here.

## New view and built-in presets: Epicycles, Rose Window, Mandala (2026-12-23)

A deliberate addition. Epicycles is an Individual-voices view (`view: 'Epicycles'`): each voice is an arm pinned to the tip of the arm inside it, the bass first and longest, and the last arm's tip draws a figure that closes at the Full alignment return. Rose Window and Mandala are appended after Sunflower, so every existing preset keeps its place and data. Notes: [docs/compositions/epicycles.md](../docs/compositions/epicycles.md).

- **Timing unchanged.** Epicycles strikes exactly as Orbits, Plate and Seeds under every Note trigger and with every Arm spin and Arm lengths: no engine change. `epicycles.test.mjs` checks every Plate pin in `view-plate.json` with the view set to Epicycles. No fixture changed.
- **New score fields, optional.** `armSpin: 'Alternate'` and `armLengths: 'Golden'` (Visuals, shown under View on Epicycles). Absent draws every arm forward with lengths 1/n, and no older scene has them, so every saved scene draws as before. They are validated, saved, and carried by Keep look (`lookFields`). A kit without them leaves them absent, so Discovery and recall fixtures are unchanged.
- **Discovery, Randomize and New scene unchanged.** Epicycles is in `everyView` only (validation, Keep look, Keep rhythm), not in `geometries` or `makeViews`, so every number and random scene recalls the same. Epicycles in Shuffle or New scene would need a new Discovery version and is the user's call.
- **Saved scenes.** A scene saved on Epicycles loads in this version and later. Older versions reject the unknown view, as with Seeds.
- **Tests adjusted, each keeping its purpose:**
  - "all nine individual views…" (studio.browser.mjs) is now "every individual view…", so the count no longer needs editing. It also picks Epicycles, and so does the shape-palette loop.
  - The preset-order checks now name their neighbours instead of counting from the end, so later pieces no longer break them:
    - `many-voices-one-breath.test.mjs` checks the five pieces from Many Voices, One Breath to Sunflower in order;
    - `plate.test.mjs` checks that Singing Sand follows Pendulum Garden;
    - `seeds.test.mjs` checks that Sunflower follows Singing Sand.
  - The count of presets with voice groups in `musicality.test.mjs` is 9. Each still must climb on its first sweep.
- **Trail** on Epicycles also sets how long the figure stays bright as it is drawn. Its meaning elsewhere is unchanged.
- **Detail** gains Epicycles caps: the figure's points a period (2400, 2000, 1400, 900), and the arms' faint circles go at Light.
- **Calm bar** 100 for Rose Window and Mandala (`epicycles.test.mjs` and the preset loop in `musicality.test.mjs`).

## New view and built-in preset: Seeds, Sunflower (2026-12-23)

A deliberate addition. Seeds is a ninth Individual-voices view (`view: 'Seeds'`): a sunflower head (phyllotaxis) on one golden-angle spiral, each voice a run of as many seeds as it has turns a cycle, and each strike drops a seed. Sunflower is appended after Singing Sand, so every existing preset keeps its place and data. Notes: [docs/compositions/sunflower.md](../docs/compositions/sunflower.md).

- **Timing unchanged.** Seeds strikes exactly as Orbits and Plate under every Note trigger: no engine change, and Seeds falls through to Orbits' targets and the plain gate under View rhythm. `seeds.test.mjs` checks every Plate pin in `view-plate.json` with the view set to Seeds. No fixture changed.
- **Discovery, Randomize and New scene unchanged.** Seeds is added to `everyView` only (validation, Keep look, Keep rhythm), not to `geometries` or `makeViews`, so every number and random scene recalls the same. Seeds in Shuffle or New scene would need a new Discovery version and is the user's call.
- **Saved scenes.** A scene saved on Seeds loads in this version and later; older versions reject the unknown view, as with Plate.
- **Tests adjusted, each keeping its purpose:**
  - "all eight individual views…" (studio.browser.mjs) is now "all nine…" and also picks Seeds; the shape-palette loop chooses Seeds too.
  - `many-voices-one-breath.test.mjs` checks that the last four presets are Between the Words, Pendulum Garden, Singing Sand and Sunflower, and `plate.test.mjs` that Singing Sand is second to last.
  - The count of presets with voice groups in `musicality.test.mjs` is 7 (Sunflower has two bass voices, a chord group and a steps group). Each still must climb on its first sweep.
- **A seed a turn.** Under Play point each strike drops a seed. Under other Note triggers (Custom points, Angle meetings, moving gates) a seed still marks each turn begun, and the glow and the bloom follow the strikes the audio plays (`plateRecent`'s window, as on Plate). Strike-driven seeding under those triggers is left for later.
- **Drawing limits.** A head holds at most 3000 seeds (`seedCap` in lanes.ts). Past that each voice's run shrinks in proportion and a seed takes more than a turn. The layout depends on the scene only, never on Detail.
- **Calm bar** 100 for Sunflower (`seeds.test.mjs` and the preset loop in `musicality.test.mjs`).

## Seed spirals, and Sunflower turns it on (2026-12-23)

A deliberate addition, from the user's note that once the head is full there is little clear to watch. Seed spirals is a new Visuals switch (`seedSpirals`, optional) for the Seeds view: each melody strike lights the spiral arm through its seed, two voices that strike on the same beat light the way between them to where their spirals cross, each bass strike sends a ring out from the centre, and settled seeds dim to a floor once their run's next seed falls, so each run's newest seeds read clearest, until the reunion lights the whole head.

- **Built-in preset change.** Sunflower now saves `seedSpirals: true`. Its music, timing and seeds are unchanged; only its drawing changes. A Sunflower saved before this keeps the old look until Seed spirals is turned on.
- **Saved scenes.** Absent or off draws exactly as before (`seeds.test.mjs` compares every drawing call). Backups validate the field; Keep look carries it. Older versions ignore it.
- **Discovery, Randomize and New scene unchanged.** None of them set it, so every number recalls the same.
- **Tests adjusted, each keeping its purpose:** the Seeds arc-count test draws Sunflower with Seed spirals off, as the plain look it pins; the Seeds browser test (studio.browser.mjs) is renamed "Seeds: choose it, play, the strikes drop seeds on the head, Seed spirals lights them, and it survives a reload" and also switches Seed spirals on and checks it lights an arm and survives a reload.
- **Detail** caps the arms lit at once (10, 10, 5, 2) and the meetings drawn (3, 3, 2, 1), fewer in proportion past 30 voices. `scripts/frames.mjs` measures Seeds with Seed spirals on too.

## New view and built-in preset: Plate, Singing Sand (2026-12-22)

A deliberate addition. Plate is an eighth Individual-voices view (`view: 'Plate'`): each voice is a small wheel at the edge of a square plate and rings one of its standing-wave patterns, and sand gathers on the patterns' nodal lines. Singing Sand is appended after Pendulum Garden, so every existing preset keeps its place and data. Notes: [docs/compositions/singing-sand.md](../docs/compositions/singing-sand.md).

- **Timing unchanged.** Plate strikes exactly as Orbits under every Note trigger (no engine change; pinned in the new `view-plate.json` and checked against Orbits in `plate.test.mjs`). No existing fixture changed.
- **Discovery and Randomize unchanged.** `geometries` (the list Randomize and Discovery draw from) is as it was, so every number and random scene recalls the same; validation, Keep look and Keep rhythm read a new `everyView` list that adds Plate. New scene's view tiles (`makeViews`, which steer Discovery v6) leave Plate out for now.
- **Saved scenes.** A scene saved on Plate loads in this version and later; older versions reject the unknown view, as with Spokes.
- **Spokes unchanged.** Its arm placement moved into `armAngles` (lanes.ts), shared with Plate; Spokes' tests pass unchanged.
- **Tests adjusted, each keeping its purpose:** "all seven individual views…" (studio.browser.mjs) is now "all eight…" and also picks Plate; `many-voices-one-breath.test.mjs` checks the last three presets are Between the Words, Pendulum Garden and Singing Sand. The count of presets with voice groups in `musicality.test.mjs` is 6 (Singing Sand has two bass voices, a chord group and a steps group); each still must climb on its first sweep.
- **Detail** gains Plate caps: 6000, 4000, 2500 and 1200 grains of sand, and fewer glowing lines at once.
- **Calm bar** 100 for Singing Sand (`plate.test.mjs` and the preset loop in `musicality.test.mjs`).

## Whole-scene share links (2026-12-22)

Requested by the user as part of the backlog: Share sends any scene, not only unedited discoveries, random scenes and built-in compositions.

- **What changes.** An edited discovery, random scene or preset, a New scene, a user preset and a scene playing user sounds used to get either the original's link ("Your edits aren’t in the link") or no link (Export backup). Now Share gives a whole-scene link, `#sv=1&s=…`, and the note says how many characters it is; an edited discovery or random scene's note still gives the number for the scene as first drawn. A scene over 7,000 characters gets no link and the note points to Export backup, as before.
- **Kept.** Unedited discoveries, random scenes and presets keep their short links byte for byte. Every older link format opens as before; `cleanAddress` keeps any fragment that is not a scene link.
- **Settings and saved scenes.** Nothing stored changes. The link leaves out the master volume (the listener keeps their own) and a retimed cycle's start (`epoch`, which opening drops anyway).
- **Compatibility.** sv=1 links are pinned in `tests/fixtures/scene-link-v1.json`; a change to the format is a new `sv`, and a newer one is refused with "reload to update".
- **Tests changed on purpose.** "an edited discovery links to the scene it came from and says so" (share.test), the edited random scene in randomize.test, the Keep sound check in sounds.test and the edited discovery in "Share copies a link…" (studio.browser) now expect the whole-scene link; "built-in compositions share by name; other scenes have no link" now expects a whole-scene link for a renamed scene. New: scene-link.test.mjs and "an edited Low Tide shares whole…" (studio.browser).

## Feel, Instrument, sounds and walk timing in every arrangement (2026-12-22)

Review 2026-12-22, issues 1, 2, 3, 6 and 7, with the decisions the director took for the user. Each fixes a control that showed but did nothing, or said something untrue, in a Conversation or a Harmonograph.

- **Every sound in this scene, Harmonograph.** A row per pen, the bass pen and the bed now shows the part's real sound and writes `harmonograph.parts`, as Harmonograph part's Layer instrument does. Before, the rows showed the hidden voices (all Inherit) and a change was never heard. Nothing stored changes for scenes that were not edited there.
- **Feel Density** sets Canons in a Conversation and Pens in a Harmonograph, up to the scene as opened (one opened in another arrangement uses the one it kept aside, else all four), with a readout that counts them ("The voice and 2 of 3 canons", "2 of 3 pens"). Before, it changed the hidden Individual-voices `count` (or muted hidden voices), which a later switch to Individual voices played with no clue why. A soloed part disables it with Clear solos, as for voices and groups.
- **Feel Drift** is disabled in a Conversation and a Harmonograph, with a note and a Find a tool note. Before, it wrote `humanize` into the hidden voices. Its reading there is Exact (0). MIDI knobs mapped to Drift do nothing there, as for any disabled dial.
- **Night.** Sleep and Night use Feel, so in these arrangements they now rest canons or pens (audible) instead of changing hidden voices (silent). Wind down counts canons (with the voice) or pens as its parts, so it rests one at a time, as it does voices. Leaving Night still returns the scene exactly.
- **Instrument** keeps its meaning, what Inherit plays (decision 2). A line under it says how many parts play it, counted by the Mixer's own rule (an inheriting Drum and Ticks never do).
- **Use as instrument** asks All parts or Only parts set to Inherit. All parts writes Instrument and sets every part to Inherit in one Undo step (Drum voices and Ticks keep theirs; Repeating groups drop the group's own sound field). Only parts set to Inherit is the old behaviour and is disabled when no part inherits. The two Sound designer browser tests that pressed Use as instrument now also press Only parts set to Inherit, keeping their intent.
- **Guide step 9** no longer says Instrument "changes the melody".
- **Harmony walk.** Walk timing shows only in Individual voices; it did nothing in a Conversation or a Harmonograph (`chordLength` ignores `chordSpan` there). The timing line states the real chord length and the whole walk's, measured window by window (a Conversation holds the last chord of each conversation through its release; Repeating groups say what Advance by gives, or that Hold keeps the first chord). The Individual-voices sentences are unchanged.
- **MIDI Keyboard sound** is an instrument menu with your sounds, ▶ and Design a sound…, and names a user sound instead of its `user:` id. A key now plays a user sound's own design (rendered first, at its own level); before, a user sound, or a scene Instrument that was one, played a plain sine. The stored setting (`resonance.midi.v1`) is unchanged. The diagnostics readout's counters gain `hand`, the model of the last key played.
- **Find a tool** has a disabled-control note for Drift; a disabled dial (`aria-disabled`) now counts as disabled in ToolFinder and the sweep. New aliases: "change", "switch", "pick" and "inherit" for Instrument, "canons" and "pens" for Density, "all parts" for Use as instrument, "pens" for Every sound in this scene.
- **No preset, fixture or discovery number changed.**

## Interface hardening: Parts tab, layer eye and mute, header and Find a tool (2026-12-22)

Decided by the coordinator, acting as director with the user's approval, from [the 2026-12-22 review](../docs/plans/review-2026-12-22.md) (issues 4, 5, 8, 9, 10, 12, 17, 19, 20; decisions 1, 4, 6, 7, 8, 9). Nothing is removed: each rename keeps the old name as a Find a tool word.

- **Renames.**

  | Old | New | Where |
  | --- | --- | --- |
  | Layers (editor tab and phone dock) | Parts | `editorTabs` (Feel.tsx), ToolFinder tab, Guide steps 4 and 10, Help tab tip, Jump to, FEATURES, READMEs |
  | Layer instrument | Part instrument | voices, Group part, Conversation part and Harmonograph part editors; Help, Guide, FEATURES |
  | Group layer | Group part | GroupLayers.tsx; Help, FEATURES |
  | Parts (Conversation section heading and Jump to link) | Conversation parts | Conversation.tsx, Controls.tsx; it would otherwise equal the tab name |
  | D (Randomize) | Shift+D | App.tsx shortcut and the shortcut line; FEATURES, READMEs |

  "Layers" now means only the shape-layer list in the scene rail. Text that meant a voice or a part says so ("Give this voice a name", "zero phase on every voice", "This part is already muted.").
- **Settings.** A tab stored as `Layers` in `resonance.tab.v1` opens Parts. No scene field changes.
- **Find a tool.** Old names still find: "layers", "layers tab" (every Parts entry, through `tabWords`), "layer instrument" (Part instrument), "group layer" (Group part). New entries: Undo, Redo, Guide, Night mode, Zen, Fullscreen, Record, Clean output (header); Play, Restart, Previous composition, Next composition, Mute all, Speed (transport, tab `Stage`); Composition (scene rail); Mute layer (Layers). Their names moved from `controls:` to `find:` in FEATURES. New plain words: louder and quieter (Master volume, Volume), drums (Role), change and pick (Instrument), key (Scale) and minor (Key), background (Palette).
- **The layer eye.** It shows or hides the drawing only; a speaker beside it mutes the strikes, as Hide shape and Mute shape already did in the shape properties. A hidden row dims; a muted one does not. Solo on a muted layer unmutes it (it used to show and unmute a layer that was off). An older scene whose eye was turned off is stored hidden and muted, so it plays exactly as before: it opens with the eye closed and the speaker muted, and each turns back on separately. Tests changed on purpose: layers-panel.test's first test (renamed "the eye hides a shape layer and its speaker silences it; the scheduler plays only soloed layers") and the Layers browser test (renamed "… hides, mutes, solos …").
- **The header.** Find a tool never narrows below 175 px. From 981 to 1359 px New scene, Randomize, Clean output, Record, Night mode, Zen and Fullscreen sit in a popover under ⋯ (a press outside or Escape closes it; Shuffle options and the recorder open leftward inside the window there); from 1360 px they are in the row, which no longer wraps. The decision said about 1250 px: the full row measured 1,339 px wide at 1280 with a Mac's fonts, so it moved to 1360, with tighter spacing up to 1499 px. The wide row's order is unchanged; on phones the ⋯ grid keeps its order.
- **Shortcuts.** Randomize is Shift+D; D alone does nothing. Escape, outside a text field, now also cancels New scene as Cancel does (the scene before comes back; Forward returns to the one made), then closes the ⋯ tools. It takes one thing at a time: a tip, Shuffle options, the recorder, the Library or Night close first, and only the next Escape cancels New scene. Escape in Find a tool, the scene name or a layer rename stays with that field.
- **Phones.** While Edit shapes is on, a Done editing chip sits on the stage; closing the panel ends editing too, so a stage drag never moves a shape out of sight. The Scene panel (← Layers) keeps it on, with Edit lit there. The Studio guide is a sticky line at the top of the panel (step, title, Skip, Back, Continue); a tap on the title unfolds the text, which then scrolls with the panel so Continue is always reachable, and the choice holds for the rest of the tour.
- **Disabled buttons.** Send back and Bring forward say why on hover, and a line under the layer tools says so for touch (one shape, or the selected shape already in front or at the back). The Sound designer says why Update, Duplicate, Rename, Delete, Use as instrument and Export are off until a sound is saved or chosen.
- **Tests changed with the renames:** every test that opened the Layers tab now opens Parts; the Shift+D press replaces D in the Randomize, long-session and Sound designer keyboard tests; the phone guide test unfolds the card before reading it. New tests: the header at four widths, the Find a tool header and transport entries and words (with a 1150 px sweep of them), Escape and New scene, the stored-tab migration, phone Done editing and the folded phone guide.

## Add takes a new note; the voice buttons move above the grid (2026-12-23)

The user reported that Add repeated one note click after click and that the buttons moved down as the grid grew. Add, Duplicate, Remove and Add bass voice now sit in one row above the voice grid; Inward, Outward and Clear solos stay below it (they never change the grid), which keeps the first voices in view on a phone (guide step 4). Add (Parts) now builds the new voice as raising Orbital voices does (the top voice's sound, level and pattern, the next turns of the speed run), then chooses its scale degree, on a clean ladder a voice group (one above the others, or one on the nearest unused clean note), and without a ladder or sweep order past the twelve degrees its pattern Pitch shift, judged through the notes it plays at each chord: every old note kept, no shared note within a voice group, within E2–C7, new under the most chords, the next one up where the chords allow. Before, inside the stored layers it took a default layer (degree index mod 12, automatic turns), and past them the jump's copy of a melody wave. Duplicate, Remove, Inward, Outward and Add bass voice are unchanged; raising Orbital voices and Discovery growth still use withVoices unchanged, so every Discovery number and saved scene sounds exactly as before until Add is clicked. Scenes saved after an Add may hold extra `steps` voice groups (with `above`, top 96, or one note from the nearest unused one) or a one-step pattern with a Pitch shift; all were already valid fields. many-voices.test.mjs now checks that Add matches the jump's timing (not its notes) and that its groups pass the calm bar; add-voice.test.mjs and the "Add stays put" browser tests on desktop and phone cover the rest.

Limits, left for a later decision: under a sweep order without a voice ladder (most older built-ins: Northern Lights, Still Water, Low Tide, Deep Space) a voice's pitch comes from the twelve scale degrees (0–11), so Add runs out of new notes once they are used (Northern Lights after 4 Adds, Still Water after 8); it then takes the note the fewest voices share, never the last Add's. A clean voice ladder runs out once its clean pool in E2–C7 is in use (Singing Sand after 7), then continues as Orbital voices does. Under a progression the next note up may leave E2–C7 under another chord, so Add can take a lower unused note first (Long Arc: 86 91 45 93 89 96). A Melody shape places notes itself (one more distinct note each Add, sometimes above C7). A voice ladder without voice groups (Discovery v3) already sits above C7 and climbs to the 108 ceiling. Lifting the twelve-degree limit would need a new optional field (a wider degree range) and is the user's call.

## A shape's own sound and mix; the Editing line (2026-12-23)

Asked as the user's top theme ("make it easier to control the layers, sounds"), ROADMAP M9 "Rethink Edit shapes": per-layer Music and Mix inheriting from the scene unless overridden, and always showing what the editor edits. Decided by the coordinator acting as director with the user's approval. Nothing is removed. Every saved scene, preset, favorite, backup, link and Discovery number plays exactly as before until a setting is edited.

- **Music and Mix follow the picked shape.** Before, Music and Mix always edited the main layer, and a Music edit copied Second voice, Blend, Attack, Release, Melodic motion, Harmony and Melody shape into every shape. Now, with a shape picked in Layers, Music and Mix show that shape: Instrument, Second voice, Shape octave, Melodic motion, Melody shape, Attack, Release and Blend are the shape's (each the scene's until changed there), and Mix opens with Shape level, Shape pan and Effects send. Key, scale, chords, bass and echo stay the whole scene's, so every shape stays in tune; each such heading ends "· whole scene". Picking a layer from Music or Mix stays in that tab (it used to switch to Rhythm); from Feel it still opens Rhythm.
- **What a scene-wide edit reaches.** With the main layer picked (Whole scene), a Music edit reaches every shape except the settings it keeps (`own` on the layer). The scene's Instrument now also reaches shapes that play the scene's instrument; a shape whose instrument differs keeps it, as before. A shape changed in Rhythm (Harmony) or Shape instrument keeps that setting from then on. An older shape that differs from the scene in another Music setting (for example Attack) still takes the next scene-wide edit, as before; until then a hollow dot marks it. The first scene-wide edit writes down what each shape keeps (`own`), so dragging the scene's dial through a shape's value never makes it follow again.
- **New optional fields on a shape layer:** `own` (the Music settings it keeps), `pan` (−100 to 100, added to each voice's pan) and `send` (0 to 200 %: below 100 the rest goes dry, past the reverb, echo, chorus and reflections; above 100 the extra feeds only the reverb and echo; Shimmer's per-strike send is the scene's). Each is stored only while set and refused on the main layer by the validator. Without them a scene's graph and every strike are as before (shape-own.test.mjs). Reset sound to scene, Reset melody to scene and Reset mix to scene remove them again. Shape octave writes the layer's existing `transpose` (Semitones). Reset melody to scene also resets Harmony, the one shape setting set in Rhythm. Shape instrument on the main layer now goes through the same scene-wide path as Music's Instrument.
- **The look follows too (2026-12-23).** Visuals always edited one layer, so a scene-wide look needed the same edit on every shape. Now Palette, Trail, Bloom, Links, Chains, Pitch layout, Copies share rings and Cue lead set on the main layer reach every shape that does not keep its own. A shape whose look differs from the scene's keeps it (as with the instrument), so saved scenes draw as before; a shape that matched the scene now follows its next edit, also while locked, as with Music. `own` lists these keys too, and older versions refuse a scene that has them. View, view options, path, camera and strike points stay each shape's own, because they are its form or its timing.
- **Use as instrument** (Sound designer) with a shape picked sets that shape's instrument; it used to change the scene's.
- **The Editing line** replaces the "Editing · Halo ↗" button (shown only in scenes with shapes; "Composition · shared settings" on Music, Mix and Feel). It shows in every scene and every tab, above the scrolling tab: the scene's name, the shape (its name still opens the properties) or "whole scene", and the voice, group or part open in Parts. Whole scene picks the main layer. The lock note now says Feel and the whole scene's Music and Mix still reach a locked shape.
- **Tests changed on purpose:** "drift, path, camera, mix…" presses Whole scene before its Music edit (the duplicate it makes is picked, so Music would edit the copy); the Layers tests on desktop and phone read `.editScope` instead of `.layerContext`. shared.test's legacy rule (a different Attack takes the next scene edit; a different instrument stays) is unchanged.

## Sound engine: the sustained bass family and the original sounds as designer bases (2026-12-23)

A deliberate addition and one deliberate change. Measurements: `node scripts/mixer.mjs --bass --legacy --quality` (set `BROWSER_PATH` to the headless shell); notes in [docs/instruments.md](docs/instruments.md).

- **New instruments, appended.** Drawbar Organ, Low Strings and Breath Sub are appended to `renderedInstruments` and to `instruments` in score.ts (after Warm Bass), and to the Pads & bass family of every instrument menu. They hold a note nearly level (1–3.5 dB down from 0.6 to 2.5 s at MIDI 33–45, against Warm Bass's 18–25 dB), keep their energy below about 1 kHz (at least 17 dB down above it) and are trimmed about 3 dB under Warm Bass. A model's new optional `tail` (2 for these three) starts the Mixer's damper twice as late as a struck note's; a designed sound's Tail now multiplies its base's tail, so a neutral user sound still plays exactly like its base. No other model has a tail, so every other sound's damper is unchanged.
- **Discovery, Randomize, presets unchanged.** Discovery picks from its own lists. Randomize v1 drew from the whole `instruments` list, so it now draws from its first eighteen (the list when v1 was made); every seed rebuilds the same scene (`tests/fixtures/random-v1.json` unchanged). No preset, mood list or Add bass voice default uses the new sounds. Two chord-bed patches are appended to `bassPatches` (Bass instrument and the Sustained bass row): Drawbar organ and Low strings, oscillator beds shaped like the struck sounds, fundamentals at 0.24 and 0.22 (the existing four are 0.24–0.34); Randomize v1 draws its bed from the first four. Breath Sub has no bed of its own: an oscillator bed cannot breathe, and Sub bass already is its bed. New scene gains three bass families after the four it had (Drawbar organ over the Drawbar organ bed, Low strings over Low strings, Breath sub over Sub bass); the existing families are unchanged, and a skipped Sounds step draws none of them.
- **Changed: Design a sound… from an original sound.** It used to start from the nearest rendered instrument (Pad from Soft Pad, Glass from Glass Bell, Sine from Warm Bass; Triangle, Square and Saw from Felt Piano). It now starts from the original patch itself: Base sound lists the eight original sounds after the rendered instruments, each rendered from the same oscillators (a wave as its band-limited harmonics) and played at the oscillators' own level (within 0.5 dB of the oscillator strike at the default envelope, MIDI 48–72). The original patches ring for 1.8 s × their length, which matches the oscillators at the default Release (2.3 s); with a longer Release the user sound rings shorter than the original, and Ring time lengthens it (Help says so). The legacy names themselves still play their oscillators everywhere; only user sounds made from them render. The browser test that expected Pad to open as Soft Pad now expects Pad.
- **Saved sounds.** A user sound with an original-patch base (`base: 'Glass'`) loads in this version and later. Older versions refuse it (the base was not a valid one), so a scene or backup holding one does not open there; sounds on the rendered bases are unchanged. `sounds.test.mjs` no longer lists `base: 'Glass'` among the refused specs and checks that Glass, Saw and Drawbar Organ are accepted.
- **Existing instruments unchanged.** The listening checks found no click at the onset, the damper, a hard stop or a retire in any of the ten earlier instruments (all at or below 0 dB against the sound around them), and every dense full-velocity chord over the bed peaks under the ceiling's knee (0.15–0.38). Their level falls smoothly toward the top of the range (Felt Piano 9.5 dB from C2 to C7, Harp 8.3 dB with no step over 3.7 dB), as a struck instrument's does; that is their character and is left alone.

## Every stage view beyond Orbits loads on first use (2026-12-23)

Asked by the coordinator: the first download was 699.9 KB against a 700 KB budget (then 702 KB with Moiré). Conversation, Harmonograph, Plate, Seeds and Epicycles now load on first use through `visualizers/registry.ts`, as Pieces, Orrery and Moiré already did; all eight are asked for through `stageView()` with their loaders in `parts.tsx`. Nothing is removed; every scene, preset, link and Discovery number draws and sounds as before once its view has arrived, and audio never waits for a view. The first download is 665.4 KB (225.4 KB gzip) with Moiré merged; `bundle.test.mjs` lowers the budget to 680 KB and lists the five modules as loading later.

- **The first frames of a view not loaded yet.** For the moment its module is on its way (usually well under a second, and never again once cached or preloaded at idle), the stage draws without it: the background alone for a Conversation or a Harmonograph (as a piece already did), Plate's wheels without the plate and sand, Seeds' runs without the head, and an Epicycles scene as plain Orbits. Then it switches over on the next frame. Before, those five drew from the first frame.
- **Recording.** A video recording now waits for the scene's views before its first frame, so it never opens on the stand-in.
- **`?debug` counters.** `drawn`, `plate`, `seeds`, `epicycles` and `orrery` read `{}` until their view arrives; a new `views` lists the views loaded. The readout leaves out a view's line until then. The long-session browser test waits for the Conversation view before it samples.
- **Portable player unchanged in behaviour.** It still bundles every view statically; `scripts/player.mjs` now lists `visualizers/registry` before the views.
- **New tests** (studio.browser.mjs): "a scene saved in each stage view opens cold, plays while its view loads, then switches to it" holds each view's module back, checks the scene plays meanwhile, then that the view registers and draws; "Recording and Night opened before a scene's view arrives" checks that a video does not start until the view is here and that Night draws it once it arrives.
- **`scripts/frames.html`** (the frame-cost page) imports every view itself, since it mounts the stage without `parts.tsx`.

## Louder output, a Master volume that stays, and Transpose (2026-12-23)

The user reported that the live studio had become quieter, and asked for a way to lower the whole simulation.

- **Changed: opening a scene keeps the Master volume.** Built-in and saved scenes carried their own (46 or 55 %), so choosing one lowered a louder setting. Shuffle, Randomize and links already kept it. Back and Forward still return a scene as you left it, its volume included. Reset preset still returns to the volume at which the scene was opened.
- **Changed: +6 dB after the limiter** (`Mixer.makeup`), for every scene. The built-in scenes measured about -39 to -34 dB RMS with peaks near 0.1. Balance, limiter and older scores are otherwise unchanged. Night plays at the old level.
- **New: `transpose`** (whole semitones, -24 to 24), absent unless set; absent sounds exactly as before. Older versions ignore it and play the written pitch.

## Share in the header, and the address holds the scene (2026-12-23)

The user asked for the address to represent the scene and for a Share button. Share existed, as small text beside Favorite, and only inside the Scene panel on a phone.

- **Moved: Share** from beside Favorite to the header, on every screen. Same action and panel. It is no longer in the rail or the Scene panel.
- **Changed: the address is kept, not cleaned.** It always holds the open scene, with `replaceState` only. A link opened again by a reload is recognised as the scene already open, so Undo, Back and Forward are untouched.
- **Changed: built-in links are written `?p=low-tide`.** `?p=Low+Tide` opens as before; `tests/fixtures/scene-names.json` pins the names. If a composition is renamed, map its old name in `readLink`.
- **Changed: a scene over 7,000 characters gets a link** with a warning that some apps cut it, up to the 100,000 a link may carry. It used to get none.
- **Changed: a link leaves out the name of a MIDI file** opened from the device. The scene's own copy keeps it. No other link changes by a byte.
- **Tests changed on purpose:** those that expected a clean address, `?p=Low+Tide`, no link past 7,000 characters, or Share in the rail.

## Recording what you play (2026-12-23)

- **Changed: MIDI files opened from now on** treat notes struck within 50 ms as one chord when bass, inner and melody are told apart, as fingers never land together. Timing is untouched. Saved scenes keep their parts; opening the same file again may split them slightly differently.
- **New: `piece.chordNames`**, absent unless switched; absent shows held-chord names in Perform only.
- **Keep as piece** sets Speed to 1x and Transpose to As written, so a take sounds as it was played: Transpose moves the scene, not your keys. Undo restores the scene.

## Every sound follows the picked shape; countdown tips by tap (2026-12-23)

- **Changed: with several shapes, Every sound in this scene has a heading per shape,** the picked one open, instead of Main's parts and one row per other shape. That row is now Instrument, first in the shape's list. A menu writes to its own shape only. With one shape the list is as before, plus S. No stored field is new.
- **Changed: the line under Instrument** points to Every sound in this scene for a picked shape too, not to Parts.
- **S on a row** is the existing solo of Parts and Layers, stored with the scene as before. It adds to solos in other shapes, as there. The sustained bass and pad have no solo.
- **Fixed: a solo of a Conversation, Harmonograph or piece part rests the other shapes** (`soloShapes`), as the Help tip already said and as voice and group solos did. Heard only in a scene saved with such a solo on and more than one shape.
- **Changed: tips** open above a control when they would run off the bottom, and no longer cover it. Long ones were cut off there.

## Motion, Backdrop and one note body (2026-12-23)

- **Changed: how a note is drawn, in every scene.** Orbits and the views on its markers, Repeating groups, Harmonograph pens and the Ground clock share one body (`visualizers/body.ts`): a halo from Bloom, a dark edge, the colour, a pale heart. A strike swells and lights it for about a second. Melody bodies are 0.76 of their marker (was 0.64); Repeating groups' bodies are up to 7 px (was 6). A pen's tip is .0125 of the figure's radius (.008), at least 2.6 px (1.6), and a Ground clock dot grows with the stage from 3.2 px and lights as its note sounds. A resting bass body is a little brighter: fill .16 (was .10), outline .62 (.50), heart .70 (.45); its strike is as bright as before.
- **Changed: the lines behind are dimmer.** Orbit rings .27 (was .32) and .20 for the bass (.22), strike diamonds .42 (.54), cue rings from .20 (.34) and thinner, Repeating groups' trails .34 (.40) and narrower. Strike times, places, colours and sizes of figures are unchanged.
- **New, optional: `motion` and `backdrop`.** Absent, a scene has no motion and the bass currents, as before; Hold still and Edit shapes draw the flat figure, call for call. Saved looks carry both. No Discovery version or generator sets them.
- **With a Backdrop chosen,** the bass currents and harmony waves rest and the pools of chord colour are softer; Bass currents keeps its value for the way back.
- **On the Lake**, Motion widens the drift of the place you watch from instead of tilting the picture, Hold still rests it, and the Lake keeps its own sky in place of a Backdrop.
- **Changed: a chord swell shows.** Where Chord swell is on, warm light opens from the middle of the stage with each swell and fades with its sound.

## Richer and Simpler (2026-12-23)

- **New optional fields** `levels` (what each press added, so Simpler can take it away) and `level` on a voice and a voice group. Absent, nothing changes; older versions ignore them and play every voice.

## Fuller built-in scenes (2026-12-23)

Asked by the user: scenes started with too few notes, and the same ones. Seventeen scenes now have more voices, pitches and instruments from the start, on whole-number turns that belong to each scene's idea. The rest are unchanged; Three against Two stays at two voices for teaching. Saved copies, backups and whole-scene links keep the notes they were saved with. Only the menu, and a link that names a scene, open the new one.

What each had before, with turns a cycle (bass first) and melody sounds, to bring an old one back by hand:

- **Japanese Garden:** 6 voices on 8 to 13 turns, cycle 32.
- **Deep Space:** 5 voices on 64 to 68 turns, octave 3, basses an octave down, degrees 0 4 6 9 11.
- **Still Water:** 4 voices on 2, 3, 4 and 5. Orbital voices at 4 is exactly the old scene.
- **Five · Seven · Eleven:** 3 voices on 5, 7 and 11. Orbital voices at 3 is exactly the old scene.
- **Singing Sand:** 6, 12; 24 down to 19 Vibraphone chord tones, 18 down to 13 Glass Bell steps (64 to 91).
- **Sunflower:** 3, 5; 21, 13, 8 Harp chord tones; 89, 55, 34 Celesta steps from C5.
- **Rose Window:** 1; 11, 7 Harp chord tones; 17, 13 Glass Bell steps from A4.
- **Mandala:** 1, 7; 25, 23, 17 Vibraphone chord tones; 39, 33, 31 Singing Bowl steps from C5.
- **Venus Rose:** 5, 10; 33 Celesta (50 to 64), 13 Glass Bell and 8 Singing Bowl (64 to 88), chord tones.
- **Resonant Chain:** 5, 1; 24, 15, 9, 6 Harp and 4, 3, 2 Glass Bell, chord tones.
- **Silk:** 4, 12; 11, 10, 9, 8 Glass Bell, chord tones. **Changed:** Grating: Lines glows only near the reunion now, as the gratings part faster, so its story suggests Spokes.
- **Rosette:** 5, 1; 16, 15, 13 Vibraphone and 12, 10, 9 Celesta, chord tones.
- **Corner to Corner:** 6, 12; 64, 56, 48 Vibraphone and 40, 32, 24 Glass Bell, chord tones. It moved with Tumble and no backdrop.
- **Carom:** 4, 12; 72, 60 Harp and 48, 36 Celesta, chord tones. It moved with Turn and no backdrop.
- **Mediant:** 4, 1; 13 down to 8 Harp, 7 down to 2 Glass Bell.
- **Evensong:** 5, 1; six bells on 60 (60 to 84), one Singing Bowl and five Glass Bells; six minutes, I vi ii IV V. Two extra bands beside the six were tried and hid the braid.
- **Daybreak:** 4; 5, 3 Felt Piano; 10, 8, 6 Harp; 15, 12, 9 Glass Bell; 20, 16, 12 Celesta. Unfold over three cycles, eight minutes.

**Corner to Corner and Carom** now Sway, with Chord light and with Tide: turned or tumbled, the diamond of tables lay on its side and left the top and bottom of the stage empty.

## Fuller openings, and a new first scene (2026-12-23)

Asked by the user: scenes should start with more notes, and Daybreak was pretty but they heard nothing. Saved copies, backups and whole-scene links keep the notes they were saved with. Only the menu, and a link that names a scene, open the new one.

- **The first scene is Three Choirs** (it was Long Arc). Only an empty studio opens it: anyone with a stored scene opens that. Long Arc stays in the menu.
- **New optional field `unfold.begins`** (Begins with: A third or Half). Absent is A few, exactly as before.
- **New optional field `figureAhead`** (Whole figure, Epicycles). Absent draws as before. On for Rose Window and Mandala, which looked small and off to one side until late in the cycle.
- **Richer** can now lengthen the lap, by half at most, to make room for one more copy, note or group. It did nothing on Three Choirs before.

What each scene had before, to bring an old one back by hand:

- **Daybreak:** Begins with A few; volumes 50 Felt Piano, 44 Harp, 38 Glass Bell, 32 Celesta (now 74, 66, 58, 52). The turns are the same.
- **Long Arc:** voice i first sounded at 3 + 6i seconds (now 1 + 1.2i + 0.0029i³), set by its Start phase. Only the first hour differs, while Glide sheds the offsets; turns, notes and chords are the same.
- **Celestial Clockwork:** 8 voices, 72 BPM. Orbital voices at 8 and that tempo is exactly the old scene.
- **Northern Lights:** 8 voices, 52 BPM, on scale degrees 0 2 3 5 6 8 9 10 with the Rising sweep, no voice ladder.
- **Ember Dance:** 7 voices on 8 to 14 turns, cycle 32, about four strikes a second.
- **Prism:** 6 voices, 88 BPM, an octave higher.
- **Low Tide:** 8 voices on 4 to 11 turns, D3 A3 D4 F4 A4 D5 F5 A5, no voice ladder. The ladder also passes the calm bar under every Harmony walk and colour, where the old voicing had rubs on sevenths and ninths.
- **Pendulum Garden:** 3 pens, register 55 to 86. The first three pens still swing the same.

**Tests:** the old Long Arc, Low Tide and Pendulum Garden are kept in `tests/fixtures/earlier-scenes.json` for the timing pins written on them. Pendulum Garden's density limit is 2.4 strikes a second (was 2). Ember Dance now meets the calm bar, so its exception is gone.

## Motion and backdrops in built-in scenes (2026-12-23)

Asked by the user: scenes are too static, and backgrounds need a purpose. Notes, rhythm and sound are unchanged; saved copies keep the look they were saved with, and Motion: Still with Backdrop: Currents brings the old picture back.

- **Turn + Tide:** Celestial Clockwork, The Great Convergence, Resonant Chain.
- **Sway + Tide:** Midnight Rain, Still Water, Tidal Loom, Low Tide, Fountain.
- **Sway + Chord light:** Northern Lights, Quiet Symmetry, First Rain, Crossing Light, Long Arc, Between the Words, Cloister.
- **Turn + Chord light:** Sixfold, Singing Sand, Sunflower, Mandala, Evensong, Daybreak, Three Choirs.
- **Tumble + Chord light:** Many Voices One Breath, Mediant.
- **Turn + Echo:** Five · Seven · Eleven, Venus Rose. **Tumble + Echo:** Deep Space, Rose Window. Only these four, as Echo costs the most to draw.
- **Motion only:** Japanese Garden, Silk and the three pieces (Sway); Prism, Pendulum Garden, Rosette and Carom (Turn); Ember Dance and Corner to Corner (Tumble). Corner to Corner and Carom changed later the same day: see Fuller built-in scenes.
- **Neither:** Three against Two, kept plain for teaching.

## Pieces: Grand Piano, a pedal, phrasing and the Lake (2026-12-23)

Asked by the user: the pieces should sound like a piano, with the pedal at the right moments, and be far more worth watching than a turning record.

- **Changed presets, on purpose:** Ground in G Minor, Broken Chords in C and Prelude in C now play Grand Piano in every part (they had Felt Piano, Glass Bell, Celesta and Harp), with **Pedal: Follow the harmony**, **Phrasing** on and the **Lake** view. A scene that becomes a piece for the first time, and New scene's piece, start the same way. The notes, their order, the key, the tempo and the chords are the same; the fixture `ground-in-g-minor.json` still holds the steady playing, and a test holds the phrased notes to it. A bar can now be up to 4 % shorter, so the shortest chord in `musicality.test.mjs` is 5, 5.8 and 5.3 s (5.2, 6 and 5.5).
- **Saved scenes keep their sound and look.** `piece.pedal` and `piece.phrasing` are new and optional; absent means no pedal and strict time. An absent view is still the Score wheel, and absent part sounds are still the old ones.
- **Changed: MIDI files opened and takes kept from now on** store the finger lengths and the pedal's spans (`file.pedal`) instead of lengthened notes. They ring as long as before with Pedal: As played, and Off lets you hear the fingers alone. An exported take now carries the pedal as controller 64. Files with no pedal get Follow the harmony. Files already in a scene play as they did.
- **Kept:** the Score wheel, Ground clock, Timeline, Plate and Seeds, all still in Piece view, and Felt Piano.
- **Changed: Play on a phone** waits up to 0.7 s for the first notes to render, so a scene of rendered sounds no longer opens on stand-ins.

## Chord swell and Tuning (2026-12-23)

- **New optional fields** `chordSwell`, `swellFade` and `tuning`. Absent, every node, envelope, pitch and level is as before; no fixture or golden changed. Older versions ignore them and play the scene without.
- **With Chord swell on, the steady bass and pad sink between changes** (to 60 % at Soft, 40 % at Deep). They held one level for the whole chord, which is what lingered: with the strikes stopped, scenes with chords stayed within 1 dB of their playing level.
- **Custom points and Follow geometry's targets load on first use** (`Points.tsx`), to keep the first download in its budget.

## Zen's way back, soft cards and the phone sheet (2026-12-23)

The parts of [the panels plan](../docs/plans/panels.md) that remove nothing (steps 1, 11, 12 and 13). No control, setting or saved scene changes.

- **Changed: Exit Zen** moves from the top right corner, where a mouse had to find it, to a pill at the bottom with the scene's name and Play. The pill rests after a few seconds. On a phone it no longer stays in view: one still tap brings it back. Z, Escape and a double tap work as before.
- **New: a gold edge opens its side**, even one hidden before Zen, and leaves the other as it was.
- **Changed: on a phone the Editing line** is in the panel's top bar, which gives the tab one more line. The scene's name is left out while a shape is picked.
- **Fixed:** the open Library lies over the stage's own buttons.

## Discovery v8 and Random v2: a note of its own for every voice (2026-12-23)

Asked by the user: the randomizer repeated notes in an arpeggio, and five or six notes are far too few.

- **Shuffle default changes from v7 to v8, and Randomize from random v1 to v2.** Both are new generators. Every older number, link, saved scene and fixture is unchanged.
- **Every v7 family stays in new shuffles.** Octaves, Nested, Canon, Response, Drone and Halo are rebuilt so each voice has a note of its own: a canon's followers and an answer sit in higher registers, and octave bands hold the next notes of the chord. Two points · both sides and single-pen Harmonographs are now rare (about 2 and 1 in a hundred shuffles).
- **Conversations and Harmonographs** come with waves of voices, and their chord bed rests.
- **What goes from Randomize:** scenes of 2 to 11 voices, up to 24 strikes a second, three shapes, drums and Angular coincidence or Path intersections. Every setting is still in its tab, and random v1 numbers and links (`rv=1`) still open. The user was told and chose to leave it so (2026-12-23).
- **Random numbers have a version.** A number typed without one opens v2; add `r1` for an older one ("Random 123456 r1").
- **Status text** after Randomize now ends "Random: drawn by chance". It said "not checked for calm", which is no longer true.
- **Steering.** A large Voices range in a low key may give fewer voices than asked, never doubles. A range starting above 27 still copies a wave, as v5 did.
- **Validation** accepts `discoveryVersion` 8 and `randomVersion` 2. Older builds refuse such scenes in a backup, as they refuse any newer version.
- **Tests that moved.** Tests of `surprise`, Shuffle, More like this and the version list now expect v8; an invalid version is 9. The random v1 tests ask for version 1. discovery-v7 no longer claims the default. The browser tests expect v8, `rv=2` and the new status.

## The Orrery's weave on fine screens, and a smaller first download (2026-12-23)

- **Changed: the Orrery's woven lines on phones and fine screens** are hairlines, each as bright as its old, wider line. Curves where many lines cross now show, as they already did on plain screens, in Clean output and in video, which draw exactly as before. Every line is still drawn. Lines that lie on top of each other add up, so a figure traced several times is brighter there. No setting or scene changes. A wider stroke outlines every crossing of thousands of lines, which cost Venus Rose most of its slowest frames.
- **Strike-point controls and group parts load on first use** (`Markers.tsx`: Points per turn, Points per lap, View rhythm's dial and the Note trigger notes; `GroupLayers.tsx`), as Custom points did. They arrive at idle with the other panels, and offline.

## Screen saver, volume and the screen (2026-12-23)

Asked by the user, who listens on a phone in the car.

- **Changed: Screen saver** plays the very same scene: no slower pace, warmer tone, softer picture, night sound or lower volume. Brightness starts at 100 % (it was 30 %) and Warm colours still works. The softer version it had is gone; Wind down and Sleep sounds keep theirs.
- **Changed: volume in Night.** Every preset starts at the listener's Master volume and its slider reaches 100. The ceilings (70 and 35), the quieter Night output curve and "All night (quiet)", which settled at 40 %, are gone. A timer still ends in its fade.
- **Changed: a phone or tablet stays awake while it plays.** Before, only Night asked for that.
- **Changed: the stage runs behind the audio clock** by the output delay the browser reports, plus Sound delay. Recordings do not. On phones strikes are scheduled 0.3 s ahead (it was 0.12).
- The stage's slow hue shift in Night is gone (it cost a filter over the canvas every frame); the slow drift stays.
- Saved scenes are unaffected.

## One home for each control (2026-12-23)

Asked "Remove the second copies, and keep one home for each?", the user answered on 2026-12-23: "Yes, one home each". Steps 2, 3, 4, 8 and 9 of [the panels plan](../docs/plans/panels.md). Every setting stays, no score field changes, and saved scenes, presets, links, numbers and backups open and sound exactly as before. The old names stay as Find a tool words that open the home.

| Goes | Setting | Home |
| --- | --- | --- |
| Reverb, Delay and Feedback in Music | `space`, `delay`, `feedback` | Mix: Reverb in Mix balance, Delay and Feedback in Echo & space |
| Echo time and Wet filter move out of Music | `echoTime`, `tone` | Mix, Echo & space |
| Bass root and Chord pad in Music | `bass`, `pad` | Mix, Mix balance |
| Sustained bass and Sustained pad under Every sound in this scene | `bassSound`, `padSound` | Music, Bass instrument and Pad instrument |
| What the tab edits, before the Jump to links | none | The Editing line, which now names the arrangement too |
| The line of keys under every tab | none | Help on Find a tool, and the Guide's last step |
| Harmony in Rhythm, and Harmony under Bass & pad in Music | `harmony` | Music, Melody |
| Strike points in Visuals: Points per turn, Rotate points, Note trigger and what each choice shows, Points per lap, Rotate lap points, and the Follow geometry button | `trigger`, `markers`, `targets`, `sweep`, `figure`, `ensemble.points` | Rhythm, Strike points. Visuals keeps one button that goes there |
| Shape instrument in shape properties | a shape's `sound` | Music, Instrument, with the shape picked |
| Level % in shape properties | a shape's `level` | Mix, Shape level, now shown for the main layer too |
| Hide shape and Mute shape in shape properties | `hidden`, `mute` | The eye and speaker in Layers, now shown for a scene of one shape too |
| Open discovery # in Shuffle options, and Recall discovery in Library | none | Library, Open discovery #, which now has Recall options |
| Add as layer in Shuffle options | none | Layers, Add shape, Shuffled shape |

- **What Harmony reaches.** With a shape picked it is that shape's own, as Rhythm's was. With the main layer picked, or in a scene of one shape, it is the scene's, as Music's was: shapes that keep no Harmony of their own follow it. Rhythm's copy, with the main layer picked, used to leave them behind. Music's copy always wrote to the scene, even with a shape picked. The home shows with chords off too.

## Shorter tabs (2026-12-23)

Asked for "easier ways to help the user manage the settings in this application without so much scrolling or sprawl... I don't want to lose features". Steps 6 and 7 of the panels plan. Nothing is removed: controls keep their names, settings and tabs.

- The less used settings of Rhythm, Parts, Music, Mix and Visuals are inside folds (FOLDS in FEATURES.md), closed until opened. Find a tool and Jump to open them.
- Order within a tab: Resonance, Reverb, Bass root and Chord pad stand with the Mix balance dials; Key is beside Transpose; Start phase is with Turns per cycle.
- Feel shows three dials a row. The sentence under each dial and under Mood was the same as its "?" tip, which keeps it.
- Browser tests start with the folds open (`tests/folds.mjs`), except the Find a tool sweeps, Jump to and the test of the folds.

## Key, notes, and opening and saving scenes (2026-12-23)

The user could not find where to change keys or drop the notes by a half tone, whole tone or octave, change one voice's note, add voices, or load and save a preset.

- **New ways in, same settings.** Key and pitch (under the stage) writes `root` and `transpose`; Plays (Parts) writes `degree`, `bassInterval` or, for a note the degree cannot reach, `steps`; Add group writes `ensemble.groups`. No new score field.
- **Changed wording.** Composition's heading reads Open a scene, Save as preset reads Save this scene, and Add in Parts reads Add voice. Find a tool keeps the old names.
- **Moved.** Save this scene and Reset preset are under Open a scene (they were at the foot of the rail). Your saved scenes come first in the list, under a heading of their own.
- A shift outside Transpose's list, such as three half tones, reads "Down 3 half tones" (it was "3 semitones"), and one past an octave "Down an octave and a half tone".

## Six Christmas scenes (2026-12-23)

Asked for by the user. [Notes](../docs/compositions/christmas.md).

- **Added at the end of the built-in list**, so no scene changes place, and shown as a Christmas group in Composition. The forty before them are unchanged.
- **New optional layer field `written`:** the voice keeps its scale note whatever the chord or voice ladder says. Absent, every scene plays as before. Choosing a Melody shape replaces it, and Add gives the new voice a note of its own, not a tune's. Older builds ignore the field and play the scale note as part of the harmony.
- **Two new works in Pieces**, Silent Night and Greensleeves. They carry `season`, and New scene leaves them out of what it draws, so its seeds give the same pieces as before. Shuffle and Randomize are unchanged.
- **Motion and backdrops:** Silent Night Sway; Shchedryk Sway + Chord light; Veni Emmanuel Turn + Chord light; Greensleeves and Star over Bethlehem Turn + Tide. In the Bleak Midwinter has neither: a turning plate costs a phone too much, and its frost already moves.
- **Chord swell:** Soft in Shchedryk, Veni Emmanuel and In the Bleak Midwinter; Deep in Star over Bethlehem. The pieces go without, as their chords change every few seconds.

## Key moves every scene, and still Layers pictures (2026-12-23)

- **Key.** The user found that changing the key did nothing. `root` moves only notes taken from the scale: pieces, written tunes and custom chords (`voicings`) stayed put, in part or whole. The two Key menus now go through `toKey`: scenes with a piece or custom chords change `transpose`, by the nearest way, and all others change `root` as before. No new field and no change to what `root` means, so saved scenes, links and Discovery numbers play as they did.
- **What the key names.** The key under the stage and both menus show the key heard, `root` plus `transpose`. They used to show `root` alone.
- **Layers pictures no longer move.** Asked for by the user: the movement added nothing and cost four redraws a second. Each is drawn once, a little way into the cycle. Nothing saved is affected.

## Silent Night and Star over Bethlehem, after the user listened (2026-12-23)

- **Silent Night.** The user found the Lake's bright falling lines out of keeping ("falling piano rolls", "falling stars") and asked for muted colours, snow, a way to see what differs between rounds, and simple to complex to simple. It now has the new Piece view Snowfall, the Dusk palette in place of Glacier, no Motion, and `rounds: 'Grow and return'`. Tune, bass, harmony, tempo and instruments are unchanged. The Lake stays for every other piece.
- **Star over Bethlehem.** The user found the trailing lines like spider webs and the dots and straight lines on the rim without meaning. Weave fade goes from Short to the new Rays only, `orrery.marks` is Off, and Motion from Turn to Closer look (40). Its sound is unchanged.
- **New optional fields** `piece.rounds` and `orrery.marks`, and new choices Snowfall and Rays only. Absent, everything plays and draws as before; Shuffle, Randomize and New scene never choose them. A saved copy of either scene keeps the look it was saved with.

## Daybreak: clear rays and the Moon (2026-12-24)

The user asked about Daybreak's many lines, saw a comparison and chose the clear version. Weave fade goes from Whole cycle to Rays only, and Backdrop from Chord light to Moon. Weave (Neighbours), Motion (Turn), notes, rhythm and sound are unchanged. A saved copy keeps the look it was saved with; Weave fade: Whole cycle with Backdrop: Chord light brings the old picture back.

## Unfold for several shapes (2026-12-24)

Asked for by the user.

- **New optional field** `unfoldStack` (Shapes join: In turn or Together). Without it a scene of several shapes plays whole, as before, even with `unfold` stored, and the control reads Off. Older versions ignore the field and play the scene whole.
- **Changed:** adding or duplicating a shape in a scene that unfolds sets In turn, so it goes on unfolding. It used to stop.
- Scenes of one shape, their plans and every fixture are unchanged. Shuffle, Randomize and New scene never set it. A shape's stored content never holds `unfold` or `unfoldStack`.

## Headphones (2026-12-23)

- **Asked for by the user:** a binaural option for headphones. It is a device setting like Sound delay, so scenes, links and backups do not carry it, and Off (the default) builds no audio nodes and sounds as before.
- **Limits.** This places notes in space; it is not binaural beats, and nothing claims a benefit. Web pages get no head tracking. In the four scenes measured at the final settings, loudness is within about 1 dB of stereo. Not yet heard on real earbuds or tried on an iPhone.

## Softer high notes (2026-12-24)

- **Asked for by the user:** high notes could be too high and a little piercing. A device setting like Headphones, so scenes, links and backups do not carry it. Off (the default) builds no audio nodes and sounds as before.
- **Limits.** Only strikes from A5 up change. Over the first 20 s of all 46 built-in scenes, and later in six of the highest, loudness stays within 1 dB of Off (the most is 0.6 dB, Three Choirs on Softest), but a single C7 is about 2 to 4 dB softer on Soft and 4 to 7 on Softest, because near C7 the note itself is what bites. Harsh overtones of lower notes stay. Not yet heard on real earbuds or a phone.

## Classical piano in the scene menu (2026-12-24)

Asked for by the user, who could not find the twelve scores in Rhythm → Piece.

- **Added, nothing moved.** Sixteen scenes in a group between Built-in scenes and Christmas. They are not in `presets`: every built-in keeps its place, and New scene, Shuffle, Randomize, Previous and Next draw what they drew. The Piece menu keeps its scores and gains four.
- **A saved or shared copy** is an ordinary Pieces scene that holds its notes, so it opens in older versions too. The short address (`?p=moonlight-sonata-first-movement`) needs this version; an older one says there is no composition by that name.
- **Limits.** Loudness was measured, not heard. SOURCES.md says which bars were read against which print.

## Slow Parting, chords that wait for a run, the Great table and backdrops (2026-12-24)

Asked for by the user: pendulums that part slowly, chord changes brought by something other than time, views that come nearer, lines that unravel, a use for Corner to Corner's empty space, and backgrounds with a purpose. A saved copy of any of these scenes keeps the sound and look it was saved with.

- **New scene, after Low Tide:** Slow Parting. Low Tide is unchanged. New optional field `greatTable`; absent, Billiards draws as before. Shuffle, Randomize and New scene never set it, and Pendulum Garden's Moon does not reach New scene's Harmonographs.
- **Part slowly** changes only the open scene, in one step of Undo.

| Scene | Before | Now | Why | To get the old one back |
| --- | --- | --- | --- | --- |
| Tidal Loom | Chord every quarter cycle (75 s); Tide | When a run comes home, every third run (still 75 s, first change on the slowest low string's strike); Moon | The run brings the chord, and the Moon shows it coming | Change chord: Every 1/4 cycle; Backdrop: Tide |
| Cloister | Chord every lap by the clock; Chord light | When a run comes home (still 48 s, on the climb's top note); Moon | One climb, one moon, one chord | Change chord: Every lap; Backdrop: Chord light |
| Fountain | Advance by Timer | Advance by Cycle, every second run (60 s) | The chord changes as the fall reaches the edge | Advance by: Timer, 60 s |
| Rosette | Bass on 5 turns, chord every 48 s, I vi ii IV V | Bass on 3 turns, every third run (80 s), I vi IV I ii V | The swirls clear at thirds of the cycle, and the chord now changes there | Bass voice 1: Changes chord on and 5 turns; the old progression in Write progression |
| Corner to Corner | Conductor Warm Bass, volume 60, on the innermost table | Felt Piano, volume 74, on the Great table | Most of the stage was empty, and the deep note at each chord was hard to hear on small speakers | Great table off; Voice 1: Warm Bass, volume 60 |
| Venus Rose | Weave fade Whole cycle; Turn 60, Echo | Unravel; Closer look 40 at speed 80; Moon | Lines stay clear, and the view is fully back as each chord changes | Weave fade, Motion and Backdrop |
| Resonant Chain | Whole cycle; Turn 60 | Unravel; Closer look 40 | The same; Tide stays | Weave fade and Motion |
| Silk | Sway | Closer look 40 | To see between its fine rings | Motion: Sway |
| Japanese Garden | No backdrop | Moon | A quiet garden by moonlight; the scene had nothing behind it | Backdrop: Currents |
| Pendulum Garden | No backdrop | Moon | The ring fills as the pens lift and a new drawing begins | Backdrop: Currents |
| Prism | No backdrop | Chord light | One beam split into the notes of its chord | Backdrop: Currents |

- **Left plain on purpose:** Rosette and Silk (their patterns live on the contrast of fine lines, which light behind them hides), Ember Dance (its sparks need the dark, and Echo's copies confuse the liveliest scene) and Three against Two (for teaching).
- **Tried and not kept:** First Rain with chords that wait for its runs. Notes rubbed against the pad a little past the calm bar, so it keeps its clock.

## Click a shape on the stage (2026-12-24)

Asked for by the user, who clicked a pendulum on the stage and found Rhythm still on Main.

- **New:** in a scene of several shapes, a click the voices do not take picks the shape under it. It used to do nothing. A single shape, a voice (it plays its note), a camera drag, a double click (Zen) and Edit shapes work as before.
- **Locked shapes** are not picked from the stage; the status names them. Layers still picks them.
- With a shape picked, the Editing line leaves out the scene's name on desktop too, and the arrangement on a phone, so the shape's name is whole.

## Shorter phone panels (2026-12-24)

Asked for by the user: "Easier ways to manage the settings without so much scrolling or sprawl."

- **Changed on phones:** Strike points, Cycle & tempo, Over time, Chords, Melody, Movement, Color & light, MIDI and a piece's Piece sound, Your recording and Variations start as one line each. Find a tool, Jump to and "Strike points are in Rhythm" open them. Desktop shows them open, as before.
- **Changed:** a short swipe up on a panel's top bar makes the panel taller by as much, and it stays there. It used to fill the screen at once; now a longer pull does, and so does a tap on the handle.
- Nothing is removed. `resonance.folds.v1` keeps its form; a section closed on desktop is kept as "-name".
