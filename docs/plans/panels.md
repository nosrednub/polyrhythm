# Panels: fewer duplicates, calmer tabs, easy to hide

Built on 2026-12-23: steps 1 to 4, 6 to 9 and 11 to 13. The user's answer to the duplicates was "Yes, one home each" (see REGRESSION.md). Steps 5, 10 and 14 to 17 and question 9 are not approved or not needed yet. Everything below was measured before that, at commit 649bbbd.
It builds on [interface-review.md](interface-review.md), whose steps 7 to 10 (captions, names, More folds, arrangement switch) are still open, judged from the code. Names proposed there are not repeated here.

Rules it keeps: no feature is lost, every control stays reachable from Find a tool on desktop and phone, and each removal of a second copy needs the user's yes and a REGRESSION.md note first.

File names are in `resonance-desktop/src/components/` unless a path is given. `App` is `src/App.tsx`. Test numbers are lines in `tests/studio.browser.mjs` unless marked mobile.

## 1. True duplicates

**Proof.** In the running studio, each copy was changed by one step from the same starting scene, and the stored scenes were compared. "Same" means the whole stored scene matched. "Same field" means both write the field but by different steps. "Code" means both call the same function; it was not run. Each proof is one step on one scene (Low Tide or Sixfold).

### Clutter: keep one home

| Setting or action | Offered at | Writes | Proof | Keep | Why |
|---|---|---|---|---|---|
| Reverb, Delay, Feedback | Mix `Controls:317`, Music `Controls:422` | `space`, `delay`, `feedback` | Same | Mix | Levels belong together. Find a tool already opens Mix. Echo time and Wet filter (`Controls:423`) move beside them. |
| Bass root, Chord pad | Mix `Controls:312`, Music `Controls:408` | `bass`, `pad` | Same | Mix | Same reason. Mix shows them even with chords off. |
| Bass instrument, Pad instrument | Music `Controls:382-408`, and Sustained bass, Sustained pad `SoundsOverview:87-88` | `bassSound`, `padSound` | Same | Bass and Pad instrument | Both copies are on the same tab. |
| Harmony | Rhythm `Controls:271`, Music `Controls:408` | `harmony` | Same with one shape. **Different with a second shape picked**: Rhythm changes that shape, Music changes the scene and the shapes that follow it. | Music, Melody section | It is about notes. Today Music hides it when chords are off, so it must always show there and act on the picked shape. |
| Points per turn, Rotate points, Note trigger, view triggers | Rhythm `Controls:92-107` drawn at `:211`, Visuals `:577` | `markers`, `trigger`, `targets` | Same | Rhythm | They change when notes sound. |
| Points per lap, Rotate lap points | Rhythm `Controls:203`, Visuals `Controls:575` | `ensemble.gates`, `ensemble.gateRotate` | Same | Rhythm | Same reason. |
| Follow geometry button | Visuals `Controls:578`, an option of Note trigger `:94` | `trigger` | Same | Note trigger | One menu carries the choice. |
| Shape instrument | Shape properties `ArtEditor:87`, Instrument in Music `Controls:329` | `sound`, or the shape's own | Same, main and second shape | Instrument in Music | Music already follows the picked shape. |
| Level % | Shape properties `ArtEditor:88`, Shape level in Mix `Controls:278-284` | `stack.N.level` | Same field | Shape level in Mix | First let Mix show it for the main layer. Today only Level % reaches that. |
| Semitones | Shape properties `ArtEditor:88`, Shape octave in Music `Controls:332` | `stack.N.transpose` | Same for a 12 step | Both for now | Not equal: Semitones moves by one, Shape octave by twelve. Merge only if one control can do both. |
| Hide shape, Mute shape | Shape properties `ArtEditor:64-65`, eye and speaker `LayersPanel:148-150` | `stack.N.hidden`, `stack.N.mute` | Same | Layers | One tap, always in view. First show the row when there is one shape. |
| Open discovery | Library `Library:106`, Shuffle options `ShufflePanel:35` | the scene | Same | Library | One place to type a number. |
| Recall discovery | Library `Library:124` | the scene | Same for 14184 | Open discovery | Fold its version and options into the one form. The old name stays as a search word. |
| Add as layer | Shuffle options `ShufflePanel:67`, Shuffled shape `LayersPanel:119` | a new shape | Code: both call `addLayer` (`App:585`) | Shuffled shape, under Add shape | It adds a shape. "Add as layer" stays as a search word. |
| Scene and shape being edited | Editing line `EditScope`, first words of Jump `Jump:25` | nothing | Read | Editing line | The same words, one line apart. |
| Keyboard shortcut line | End of every tab `App:891` | nothing | Read | Help and the Guide | Printed six times. |

### Shortcuts to keep

These are second ways on purpose. They are quick, and none adds a row to a tab.

- Slower, Speed and Faster over the stage (`App:793-801`), and Pace in Feel. Same field, `slowdown`.
- Hold still on the stage (`App:826`) and in Visuals.
- View and Path menus (`Controls:515`, `Builder:89`) and the tiles (`ShapePalette:126,132`). Same field. On a phone the menu is the only one in the Visuals tab.
- Layers S and M (`LayersPanel:102-105`), and Solo and Mute in Parts (`GroupLayers:29-31`). Same fields.
- The Sounds overview rows and S buttons for voices and groups (`SoundsOverview:44-75`). They are the one place to see every sound.
- Layer name, and a double-click on the row.
- Shuffle in the header and Shuffle now in its options.
- Zen by button, key and double-click. Master volume. MIDI knobs. Find a tool.

### Looked like duplicates, but are not

- Add voice, Duplicate and Remove differ from Orbital voices: they choose which voice.
- Orbital voices and Density differ when the last voice is a bass: Density keeps it (`Controls:208`).
- Density mutes a group. Groups removes it.
- Zero phases and Spread phases. A mood and Deep resonance.

## 2. Near-duplicates and unclear names

| Today | Problem | Suggestion |
|---|---|---|
| Harmony in Rhythm and Music | Same name, different reach | One control (above) |
| Orbital voices, Density, Add, Remove, and Simpler or Richer | Four ways to "more" | Call the dial **Voices**. Density stays the scene-wide one. Simpler and Richer must do more than move Density, or they are one more duplicate. |
| Bass octave, Bass voice octave, Bass interval, Bass tuning | Four bass pitches | One "Bass pitch" fold with all four. Say "Bass pens" for the voice one. |
| Feel's Space and Depth; Space & depth (Mix); Space & echo (Music); Camera & depth (Visuals) | "Depth" means bass, reverb and camera | Mix: **Echo & space**. Visuals: **Camera**. Music's section goes away. |
| Resonance and Deep resonance | One is a dial, one sets several | Call the second **Deep bass set**, beside the bass controls |
| Drift (Feel), Note, Group and Fine drift | Drift means different sizes | Show the three under one "Drift" fold in Rhythm |
| Motion, Motion speed, Melodic motion, Point motion, Travel | Motion of picture or of notes | Motion stays for the picture. **Melody steps** and **Moving points** for the others. |
| Transpose, Key, Base octave, Tuning, Semitones, Shape octave | Six ways to move pitch | Key and Transpose first. The rest in "More pitch". |
| Links and Chains | Two kinds of line | One "Lines" group with both |
| Bass currents, Pass time | They act only when Backdrop is Currents | Show them only then. Find a tool says "Choose Currents in Backdrop." |
| Seed spirals | Shown in every view, acts in one | Show it in Seeds. Same kind of note in Find a tool. |
| Zero phases, Realign | Both sound like "start together" | **Same start** for the setting. Realign stays for the moment. |
| Randomize in the header, Randomize in Rhythm | One draws a whole scene, one only suggests turn counts | **Suggest turns** for the one in Rhythm. Shift+D and the header stay. |
| Shuffle, Randomize, New scene in the header | Three ways to a new scene | Keep all three: calm, anything, and from scratch. Their tips say which. |
| Mute below the stage, in Parts and on a shape | One silences all, one a voice, one a shape | Keep. Say **Mute all** below the stage where there is room; Find a tool uses that name already. |
| Mood in Feel, mood in Shuffle options | One sets this scene, one picks the next | **Next mood** in Shuffle options |
| Composition, Favorites, Saved scenes | Three lists of scenes | One list with three headings, later |

Every old name stays as a search word in `ToolFinder.tsx`.

## 3. What each tab shows today

Measured at 1440x900, where a tab has 689 px of view, and at 390x844, where it has 252 px. "Folded" are controls inside closed folds. "Screens" is height divided by view. Voice and group chips are not counted.

| Tab | Voices (Low Tide): shown, folded | Desktop px, screens | Phone px, screens | Groups (Sixfold): shown, screens d / p | Piece (Ground in G Minor): shown, screens d / p |
|---|---|---|---|---|---|
| Feel | 13, 0 | 1298, 1.9 | 1181, 4.7 | 13, 1.9 / 4.8 | 13, 1.9 / 4.8 |
| Rhythm | 30, 14 | 2519, 3.7 | 2552, 10.1 | 18, 2.0 / 5.2 | 11, 2.4 / 6.0 |
| Parts | 22, 16 | 1509, 2.2 | 1616, 6.4 | 10, 1.0 / 2.4 | 9, 1.0 / 2.3 |
| Music | 38, 91 | 3183, 4.6 | 3342, 13.3 | 39, 4.5 / 13.6 | 36, 5.2 / 15.3 |
| Mix | 23, 0 | 2163, 3.1 | 1996, 7.9 | 23, 3.1 / 7.9 | 23, 3.1 / 7.9 |
| Visuals | 29, 0 | 3034, 4.4 | 2998, 11.9 | 29, 4.0 / 10.8 | 19, 3.2 / 8.9 |

- Without scrolling, a phone shows between 1 and 4 controls on most tabs.
- Visuals prints 288 words of explanation, Mix 214, Rhythm 189. Much of it could move into the tips.
- Feel is the calm tab, yet its first view on a desktop holds four controls.
- The scene panel shows 42 controls. Most are view tiles for all families at once.

### First six, and the folds

One fold style, named "More ...", with the names of what is inside at its right. Find a tool opens it.

| Tab | First | Folds |
|---|---|---|
| Feel | Simpler and Richer (space kept), the six dials, Mood | None. The captions go into the tips. |
| Rhythm, voices | Voices (Orbital voices), Points per turn, Note trigger, Cycle length, Start, Unfold | More rhythm (Chaos, swing and the rest), then today's own folds |
| Rhythm, groups | Groups, Copies, Notes, Lap seconds, Points per lap, Note drift | More rhythm |
| Rhythm, piece | Piece, Piece path, Piece tempo, Variation voices, Variation rhythm, Record | More piece |
| Parts | Chips, instrument, Volume, Stereo pan, Solo, Mute | More voice, then today's own folds |
| Music | Instrument, Key, Scale, chord progression, Transpose, Melody shape | More pitch, Bass & pad, All sounds, then today's own folds |
| Mix | The four balance buttons as one row, Struck notes, Ambience, Reverb, Resonance, Bass root | More levels, Echo & space |
| Visuals | View (or Path), Palette, Motion, Backdrop, Trail, Bloom | More view, More movement, More light, Pitch & cues |

Which six come first is a judgement from the product's purpose and the first screens. There is no usage data.

## 4. Organic, playful, easy to hide

### What exists

- **Zen** (`Z`, header button, double-click or double-tap): hides everything. Not remembered. On a desktop its Exit button has opacity 0 until hovered or focused (`src/style.css:69,95`), so nothing on screen shows the way back. On touch it shows at .7.
- **Side panels**: `[` and `]`, and a small tab at each stage edge (`App:830-833`), hide one side. Remembered on the device (`src/panels.ts`).
- **Phone**: the dock opens a sheet, a second tap or the × closes it, and the grip only makes it taller.
- **Clean output**, **Fullscreen**, **Night mode** and **Hold still** are separate. No change.
- **Folds** exist in Rhythm, Parts and Music, but they close again when the tab changes.

### Design

1. **One hide, one way back.** Zen stays the only "hide everything". No third mode. In Zen, a soft gold glow rests at the left and right edge, or at the bottom on a phone. Moving the pointer or tapping brings up a small pill for a few seconds: scene name, Play, Exit Zen. An edge glow leaves Zen and opens that side. The glow stays faint and still, and Clean output hides it.
2. **Soft cards.** Both panels become rounded, slightly see-through cards with a small gap round them. No blur behind them, since blur costs drawing time over a moving canvas.
   - First the card look with the stage beside them, as now.
   - Then a trial from 1280 px wide, with the stage running full width under them. Wide views (Strings, Cascade, Lake) may lose their ends, so the drawing must keep its centre in the free space.
3. **Round and simple controls.** Pill buttons and menus. Three dials to a row, each with one line under it that says what it does now. The "?" shows on hover, focus or a long press, and always when Help tips are on. Today a page shows about 34 of them.
4. **Folds that stay as you left them**, kept on this device (`resonance.folds.v1`). Only a person's click is remembered. A fold opened by Find a tool is not.
5. **A shorter scene panel.** Only the current family's tiles show. The other families are one line each. Delete shape, Send back and Bring forward show from two shapes on.
6. **Phone sheet.** The scene name moves into the sheet's top bar, which gives back about 33 px. Swipe the grip down to close and up to make it taller. The dock and × stay.
7. **No fading by itself at first.** Panels that leave on their own can feel restless and hide a control while it is being used.

Any movement here is off when the device asks for reduced motion.

### Mock-ups

Two pictures were made, desktop and phone, before and after. They are not in the repository, since screenshots need their own yes. In them, Visuals and Feel fit one desktop screen (664 px). On the phone Feel goes from 4.7 to 1.7 screens and Visuals from 11.9 to 1.8, with folds closed. Dial positions in the "after" pictures are only examples.

## 5. Steps

Each step ships alone. All of them keep `tests/features.test.mjs`, `tests/bundle.test.mjs`, the tab inventory (:490, mobile :156) and the Find a tool sweeps (:860, mobile :482, :489) green. Steps that move a control (2, 3, 4, 8, 9 and 10) edit the inventory and the Find a tool target in the same change.

**Download.** The budget is 680,000 bytes. A build of this commit measured 676,202, so 3,798 are free. Only scripts count, so style-only steps cost nothing. Amounts below are estimates, not builds.

| # | Step | Files | Tests | Registry | Risk | Download |
|---|---|---|---|---|---|---|
| 1 | A visible way back from Zen: faint edge glow and a readable Exit | `style.css`, `mobile.css` | mobile :345, new desktop check that Exit can be seen | ZEN | Low | None |
| 2 | Remove second copies in Music and the shared readouts. Move Echo time and Wet filter to Mix. | `Controls`, `SoundsOverview`, `Jump`, `App`, `ToolFinder`, `Help`, `Guide` | :490, :2283, :4857, :4974, :5016, :5044 | MIX-LEVELS, ECHO, BASS, PAD, SOUNDS-OVERVIEW, EDIT-SCOPE, SHORTCUTS | Low | Smaller |
| 3 | One Harmony, in Melody, acting on the picked shape | `Controls`, `ToolFinder`, `Help` | :3953 rewritten; add chords-off and two-shape cases | CHAOS-HARMONY | Medium: its reach changes | About level |
| 4 | Strike points only in Rhythm, with one line in Visuals: "Strike points are in Rhythm ›" | `Controls`, `ToolFinder`, `Guide` | :1340, :2411 and the 14184 test after it start in Rhythm | NOTE-TRIGGER, CUSTOM-POINTS, POINT-PRESETS, LAP-POINTS, VIEW-TRIGGERS | Medium: the Visuals copy was put there on purpose | Smaller |
| 5 | Load the detailed tabs when first opened. Feel stays in the first download. | `App`, `parts.tsx`, `Controls` | :458, :860, every test that opens a tab; add a slow-load case | None | **High**: Find a tool, focus and offline use must wait for it | Frees roughly 45 to 65 KB |
| 6 | A small Fold with memory, used first in Visuals. Then Music, Mix, Rhythm and Parts, one commit each. | new `Fold.tsx`, `Controls`, `Finder`, `ToolFinder` | :490, :860, mobile :482, :489; new: a fold is remembered, and one opened by Find a tool is not | HELP-TIPS, TAB-MAP, each moved control | Medium | Larger by 1 to 2 KB |
| 7 | Feel fits one screen: three dials a row, captions into tips, space for Simpler and Richer | `Feel`, `style.css` | mobile :722, Feel tests | FEEL-DIALS, FEEL-MOODS | Low | Smaller |
| 8 | Tidy shapes: Layers row with one shape, Shape level for the main layer, then remove Shape instrument, Level %, Hide and Mute from shape properties | `LayersPanel`, `Controls`, `ArtEditor`, `ToolFinder`, `Help` | :1303, :4082, art tests | SHAPE-SOUND, SHAPE-HIDE-MUTE, MIX-LEVELS | Medium | Smaller |
| 9 | One discovery form, one Add as layer | `Library`, `ShufflePanel`, `LayersPanel`, `ToolFinder` | :1569, :1665, :2724, :2751, :3005, mobile :818 | OPEN-DISCOVERY, DISCOVERY-RECALL, SHUFFLE-LAYER | Medium | Smaller |
| 10 | Shorter scene panel | `ShapePalette`, `LayersPanel` | :490, :860, mobile :156 | WORKSPACE-LAYOUT | **High**: over 20 test lines press a view tile by name, some from another family | About level |
| 11 | Soft cards, stage beside them | `workspace.css`, `style.css` | :3345, :3395 | SIDE-PANELS | Low | None |
| 12 | The Zen pill, edges that open one side | `App`, styles | mobile :345, :395, :3345 | ZEN, SIDE-PANELS | Medium: must not catch a camera drag | Larger by under 1 KB |
| 13 | Phone sheet: joined top bar, swipe the grip | `App`, `EditScope`, `mobile.css` | mobile :230, :395 | PHONE-DOCK, EDIT-SCOPE | Medium: swipe against scroll | Larger by under 1 KB |
| 14 | Trial: stage full width under the cards | `workspace.css`, stage size and centring | :3345, camera tests; `scripts/frames.mjs` before and after | WORKSPACE-LAYOUT | **High**: more pixels to draw all day | Unknown |
| 15 | Names from part 2, with the Bass pitch, Drift, More pitch and Lines groups | `Controls`, `ToolFinder`, `Help`, `Guide` | names in tests | each renamed control | Low, but touches many tests | About level |
| 16 | Show Bass currents and Pass time only with Currents, and Seed spirals only in Seeds, each with a Find a tool note | `Controls`, `ToolFinder`, `Help` | :490, :860, Seeds tests | BACKGROUND, and the block for Seed spirals | Medium: hides controls | About level |
| 17 | "?" on hover, focus or long press only | `Help`, styles | :458, :2367 | HELP-TIPS | Medium: a phone has no hover, so test the long press | About level |

Joining the three scene lists has no step yet (question 9).

Notes for the builder:

- Steps 1 to 4 need no other step. Step 5 can wait if steps 2 and 4 free enough room for 6.
- A fold must be a real `<details>` with its content always in the page. Find a tool opens only the nearest one, so a "More" never holds another fold. Today's folds stay beside it.
- In step 10 the other families are also real `<details>` with their tiles in the page.
- Do not control `open` from React state: it would close what Find a tool has just opened. Read the saved value once, then store on a click of the summary.
- A setting that acts only sometimes (Bass currents, Seed spirals) needs a Find a tool note that says how to show it.
- After a removal, Find a tool must point to the home that stays, under both names.
- Saved scenes do not change in any step. Only where a control sits changes, except that Harmony in step 3 reaches only the picked shape.

## 6. Questions for the user

1. **Remove the second copies (steps 2 to 4)?** Remove them and leave one line that leads to the home (Recommended). Or keep both with a note.
2. **One Harmony, for the picked shape (step 3)?** Yes (Recommended). With one shape nothing changes. Or keep a whole-scene one under another name.
3. **Folds closed at first?** Closed, then as you left them (Recommended). Or open at first.
4. **Panels over the stage or beside it?** Soft cards beside it now, and a trial of floating over it after the drawing cost is measured (Recommended). Or float at once.
5. **Hide everything: Zen, or something new?** Zen with a visible way back (Recommended). It keeps one key and one idea.
6. **Show only the current family's views (step 10)?** Yes, others one tap away (Recommended). Or keep all tiles.
7. **Remove the second copies in shape properties, Library and Shuffle options (steps 8 and 9)?** Yes, after Layers and Mix can do the same for a single shape (Recommended). Or keep them.
8. **Hide controls that do nothing in this scene, and the "?" marks until needed (steps 16 and 17)?** Yes, with a note in Find a tool (Recommended). Or leave them in view.
9. **Join Composition, Favorites and Saved scenes?** Later, after the panels settle (Recommended). Or start with it.

## 7. Not checked

- Only `tests/features.test.mjs` was run (9 of 9). No browser suite. No app code changed.
- No real phone, tablet or landscape view. No usage data.
- Conversation and Harmonograph panels were not measured.
- Header menus were looked at for a voices scene only. On a phone the Night, Record, Share and Library menus were not opened.
- The drawing cost of a full-width stage, and the true size freed by step 5.
- Slow loading of the tabs offline.
