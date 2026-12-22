# Resonance: interface review and a clearer path to every option

Scope: `resonance-desktop` at commit `b2b4a73` (2026-12-22). This is a review and a proposal. It changes no app code.

Sources:
- The code is the source of truth. File and line references are to `b2b4a73`.
- `docs/FEATURES.md` was used as a cross-check.
- Screenshots came from the dev server already running on port 5175, in installed Chrome through playwright-core with a fresh profile and muted audio. Desktop shots are 1400×900 and phone shots 390×844 with touch emulation. That server runs from the shared checkout, whose exact commit this review could not read, so it may differ slightly from `b2b4a73`. They live in a scratch folder, not in the repo.
- The phone walk used mouse-style clicks, so it shows layout and scroll depth, not touch behaviour.
- Where a screenshot and the code disagree, the code wins. Only some shots were inspected by eye; the counts come from scripts.

Why now: the user said the interface "is overly complicated and it's not clear the path to take to add / remove the options", and asked for "clear options to add different depth, angles". Every feature must stay, and Find a tool must keep working on desktop and phone.

## 1. What the earlier plan finished

`docs/plans/clearer-controls.md` (2026-12-21) proposed seven phases. Checked against the code today:

| Item | Status | Evidence |
|---|---|---|
| Feel tab and macros (Phase 3) | Done | `Feel.tsx`, `engine/macros.ts` |
| Shuffle options (Phase 4) | Done | `ShufflePanel.tsx`, `engine/shuffle.ts` |
| Scene Back / Forward | Done | `App.tsx:336,344` |
| Add as layer | Done | `ShufflePanel.tsx:66` |
| Sleep timer (Night mode) | Done | `Night.tsx` |
| Tips that cover the control you just clicked | **Not done** | `Help.tsx:311` still shows a tip at once on any `focusin`, so a click shows it. After clicking Edit shapes, its tip covers the shape tiles (`desktop-voices-EditShapes.png`). After clicking 3D, the Reset camera tip (a hover tip: the button moved under the pointer) covers the Depth and Zoom dials (`desktop-groups-Visuals-3D.png`) |
| Stale `Orbits` tip | **Not done** | `Help.tsx:227` still describes the old Orbits tab ("Set duration, rhythm, trigger mode and timing"). A `Rhythm` tip exists (`:54`). The only control called Orbits now is the shape tile, which tips resolve by its text |
| "Drag the 3D stage" shown in 2D | **Not done** | `Controls.tsx:332` shows it for every group scene |
| "Design" named in the UI | **Not done** | `Controls.tsx:190` says "Shape instrument in Design". The button is called Edit shapes |
| Target base speed note when unused | **Not done** | `Controls.tsx:135-136` |
| Playback BPM hidden for patterns | **Not done** | `App.tsx` stats row shows Playback BPM in both arrangements |
| Renames and the label/id split (Phase 1) | Not done | |
| Essentials / More structure, linked duplicates, `requirements.ts`, Voices/Patterns switch (Phase 2) | Not done | |
| Compose wizard, A/B compare, playlist, morph | Not done | |

## 2. How the studio is laid out today

- **Desktop.** A scene rail on the left, the stage in the centre and an editor on the right. The editor has six tabs: Feel, Rhythm, Layers, Music, Mix and Visuals.
- **Phone.** The stage sits on top. One panel at a time opens above a dock with seven buttons: Scene, Feel, Rhythm, Layers, Music, Mix and Visuals. Header tools sit behind ⋯.
- **Two arrangements.** "Individual voices" and "Repeating groups" are chosen in the rail (`ShapePalette.tsx:43,49`). The choice changes the content of Rhythm, Layers, Visuals and part of Music (`Controls.tsx:92-94`, `Builder.tsx`).
- **Two scopes.** Feel, Music and Mix always edit the whole composition. Rhythm, Layers and Visuals edit the selected shape layer (`App.tsx:87-89`). A scope line appears only when a scene has several shape layers (`App.tsx:439-440`).
- **Edit shapes** swaps the whole editor for the shape-layer editor. While it is open, no tab shows as selected (`App.tsx:362,431`).
- **Shape tiles jump.** A tile click switches the editor to Visuals unless Edit shapes is open (`App.tsx:365`, `ShapePalette.tsx:36,40`).

### Measured size of each tab

"Controls" counts the inputs, menus, buttons and dials you can see with every disclosure closed. Repeated chips are counted separately: 30 voice chips, 4 or 8 chord menus. "Screens" is the height of the tab's content divided by the editor's visible height: 719 px on desktop and 285 px on a phone. Scene: Long Arc for voices, Sixfold for groups.

| Tab | Voices: controls (chips) + in closed sections | Voices: screens desktop / phone | Groups: controls (chips) + in closed sections | Groups: screens desktop / phone |
|---|---|---|---|---|
| Feel | 13 | 1.7 / 3.9 | 13 | 1.7 / 4.0 |
| Rhythm | 17 + 36 | 2.1 / 5.5 | 10 | 1.0 / 1.8 |
| Layers | 18 (+30) + 16 | 2.2 / 6.3 | 9 | 1.0 / 2.0 |
| Music | 25 (+8) + 11 | 2.7 / 6.9 | 27 (+8) + 11 | 2.7 / 6.9 |
| Mix | 16 | 1.8 / 4.3 | 16 | 1.8 / 4.3 |
| Visuals | 12 | 1.7 / 4.2 | 16 | 1.9 / 4.9 |
| Scene rail / Scene panel | 8 + 11 shape tiles + 14 in Library | 1.0 / 2.1 | same | same |

How far down the key controls sit, in screens (desktop / phone):

| Control | Voices | Groups |
|---|---|---|
| Music → Key | 1.3 / 3.7 | 1.7 / 4.6 |
| Music → Scale | 1.4 / 4.0 | 1.8 / 5.0 |
| Music → Bass instrument | 0.8 / 2.4 | 1.2 / 3.3 |
| Layers → Layer instrument | 1.1 / 3.1 | 0.3 / 0.7 |
| Visuals → Palette | 0.9 / 2.2 | 1.1 / 3.0 |
| Visuals → Trail | 1.3 / 3.5 | 1.6 / 4.2 |
| Mix → Reverb | 1.4 / 3.6 | 1.4 / 3.6 |
| Rhythm → Swing | 1.7 / 4.7 | — |

Choosing a key and scale, the most basic musical choice, takes four to five screens of scrolling on a phone.

## 3. Inventory

"Shown when" lists the context rule. "Folded" means the control sits inside a closed `<details>` section. Names are as shown on screen. Where the Find a tool name differs, it is given in brackets.

### 3.1 Header and stage (`App.tsx:332-421`)

| Control | Shown when | What it does |
|---|---|---|
| Undo, Redo | Always (disabled with no history) | Step back or forward through 50 edits |
| Find a tool | Always; `/` focuses it | Searches controls by name or plain words and opens them |
| Guide | Desktop header; phone ⋯ | 14-step tour inside the editor |
| Back, Forward | Always (disabled until there is history) | Step through the last 30 scenes opened |
| Shuffle | Always | New Discovery scene |
| Shuffle options (▾) | Always | Panel: Mood (Shuffle mood), Arrangement, Notes range, Keep key, Keep sound, Keep look, Keep rhythm, Shuffle now, More like this, Add as layer, Reset options, Open discovery # |
| Clean output | Desktop header; phone ⋯ | Opens a clean stage window for OBS |
| Record | Desktop header; phone ⋯ | Panel: Output, Frame rate, Stop recording, Save WebM, Start recording |
| Night mode | Always | Night sheet (Screen saver, Wind down, Sleep sounds) |
| Zen, Fullscreen | Always | Hide the studio / full screen |
| Speed: Slower, Speed menu, Faster | Always, above the stage | Halve or double the speed, or pick a factor |
| Stats | Always | Playback BPM, Full alignment or Arms return or Base lap, Partial alignment or Moving notes, Tonality |
| Restart, Previous, Play, Next, Mute | Always, below the stage | Transport; Previous and Next step through compositions |
| Stage drag | Groups in 3D only | Turns and tilts the camera. **The only way to tilt** (`App.tsx:394-402`) |
| Double-click / two taps on stage | Always | Zen |
| Master volume | Always, below the editor | Output level |

### 3.2 Scene rail (desktop left; phone Scene panel)

| Control | Shown when | Folded | What it does |
|---|---|---|---|
| Composition (menu, label "Preset") | Always | | Loads a built-in or saved scene (★ = saved) |
| Share | Always | | Link for a discovery or built-in scene; edited scenes need Export backup |
| Favorite | Always | | Star toggle: keeps an exact copy in this browser |
| Library (N) | Always | It is the disclosure | Holds the next seven rows |
| Open discovery # (number or link, version, Open) | | Library | Opens a shared number or link |
| Favorites | | Library | Opens a favorite |
| Recent discoveries | | Library | Opens one of the last 20 shuffles |
| Discovery number, Version (Discovery version), Recall discovery | | Library | Recalls any number from v1 to v5 |
| Options (Recall options) | Scene was shuffled with options | Library | Recall with this scene's shuffle options |
| Export backup, Import backup | | Library | One file with every saved scene |
| Saved scenes, Rename, Delete | Rename/Delete disabled until a scene is picked | Library | Manage presets and favorites |
| Edit shapes (N layers) | Always | | Swaps the editor for the shape-layer editor (3.10) |
| Individual voices + Orbits, Pendulums, Strings, Ripples, Lissajous, Cascade | Always | | Arrangement and view; a tile jumps to Visuals |
| Repeating groups + Circle, Polygon, Star, Petals, Pendulum | Always | | Arrangement and path; a tile jumps to Visuals |
| Reset preset, Save as preset | Always, bottom of rail | | Revert to the loaded scene / save a named copy (IndexedDB) |

### 3.3 Feel (both arrangements, whole composition; `Feel.tsx`)

| Control | Shown when | What it does |
|---|---|---|
| Pace | Always | Speed of the whole scene (same field as the Speed menu) |
| Density | Always; disabled with a note and "Clear solos" when a solo or a single group blocks it | How many voices or groups play |
| Depth (Feel depth) | Always | Resonance, Bass root, Chord pad; 70 or more drops the bass an octave |
| Space | Always | Reverb, Delay, Feedback, Effects |
| Warmth | Always | Attack, Release, Wet filter (reaches every shape layer) |
| Drift | Always | Humanize on every voice (voices) or Note drift and Group drift (groups) |
| Mood chips: Dawn, Night, Tide, Glass, Ember, Cathedral, Sleep (Mood) | Always | Set Depth, Space and Warmth together; Sleep also slows and thins |

### 3.4 Rhythm

**Individual voices** (`Controls.tsx:94-154`, `RhythmEditor.tsx`):

| Section | Control | Shown when | Folded | What it does |
|---|---|---|---|---|
| Voices & timing | Turns pattern, Randomize, Apply rhythm | Always | "Rhythm · N voices" | Type the turn counts, e.g. 3 : 4 : 5 |
| | Orbital voices | Always | | Number of voices, 2–88 (48 on phones) |
| Strike points | Note trigger (Play point, Follow geometry, Custom points, Angular coincidence, Path intersections) | Always | | When notes play |
| | View triggers (Left edge, Center, …) | Trigger = Follow geometry | | Which edges of the view play |
| | Trigger points (Scatter, + Point, − Point), Point motion, Clear voice overrides | Trigger = Custom points | | Place and move strike points |
| Cycle & tempo | Master tempo | Not every voice has fixed turns (otherwise a note says use Speed) | | Tempo in BPM |
| | Cycle length | Always | | Beats per cycle, or Custom duration |
| | Base duration in seconds (Duration in seconds), 30s/5m/10m/60m, Apply | Cycle length = Custom duration | | Cycle in seconds |
| | Restore automatic speeds | Any voice has fixed turns | | Clears fixed turns |
| | Freeze, Glide, Realign | Any voice drifts or has an offset | | Reset drift three ways |
| | Spread evenly, Zero phases (Starting positions) | Always | "Starting positions" | Start positions |
| | Target base speed, Follow tempo, voice speed chips | Always (Follow tempo only when set) | "Orbit speeds" | Base orbit speed; **does nothing while every voice has fixed turns** |
| Timing & variation | Quantize to beat, Swing | Always | | Snap strikes to a grid and swing them |
| | Chaos, Harmony | Always | | Random variation; how often notes land on chord tones |

**Repeating groups** (`Builder.tsx:49-75`):

| Control | Shown when | What it does |
|---|---|---|
| Groups, Copies, Notes | Always | Size of the pattern, up to 2,048 points |
| Lap seconds, Note order | Always | Lap time; Ascending, Descending, … or Custom |
| Scale degrees | Note order = Custom | Type the phrase, e.g. 1 3 5 8 |
| Spacing, Note drift, Group drift | Always | Phrase tightness and how phrases and groups spread apart |
| Restore drift, Lock speeds | Always (Lock disabled with no drift) | Back to 7 % / 5 % drift, or drift off |
| Dense pattern alert | Pattern too dense for the chosen speed | Says the pattern runs slower than asked |

### 3.5 Layers

**Individual voices** (`Controls.tsx:250-312`, `Pattern.tsx`):

| Control | Shown when | Folded | What it does |
|---|---|---|---|
| Voice chips 1…N | Always | | Select a voice |
| Add, Duplicate, Remove, Inward, Outward, Clear solos | Always (each disabled at its limit) | | Voice list edits |
| Voice name | Always | | Name |
| Solo, Mute | Always | | Per voice |
| Role (Melody, Bass, Drum) | Always | | Voice role |
| Bass interval | Role = Bass | | Bass offset in semitones |
| Per-voice trigger points, Use shared points | Trigger = Custom points | | This voice's own points |
| Pattern length; Step chips, Rest, Accent, Pitch shift, Probability, Velocity, Gate | Steps shown when length > 0 | "Step pattern" | Per-turn step sequencer |
| Layer instrument | Always | | This voice's instrument (or Inherit) |
| Volume, Stereo pan | Always | | Level and pan |
| Scale degree index | Always | | Starting note in the scale |
| Turns per cycle, Use automatic speed | Use automatic speed when turns are fixed | | Speed of this voice |
| Speed ratio, Fine drift, Reset timing | Always | "Free timing" | Speed multiplier and slow drift |
| Shift, Humanize | Always | "Microtiming" | Timing offsets |
| Start phase | Always | | Starting angle |

**Repeating groups** (`GroupLayers.tsx`): Group layer (choose a group), Solo, Mute, Clear solos, Layer instrument, Volume, Stereo pan, Auto spread, Reset group. All always shown.

### 3.6 Music (whole composition; `Controls.tsx:188-249`, `Builder.tsx:100-114`, `Progression.tsx`, `Voicings.tsx`)

| Section | Control | Shown when | Folded | What it does |
|---|---|---|---|---|
| Note instruments | Instrument, Second voice | Always | | Main instrument and a layered one |
| Chord progression | On/Off (Chord progression) | Always | | Chords on or off |
| | Chord 1…N menus, Add chord, Remove last | Progression on | | Pick each chord |
| | Progression text, Examples, Voice leading, Apply progression (Write progression) | Progression on | "Write progression" | Type chords like Am G C F |
| | Chord position, Chord root, Suffix, Chord intervals, Invert down, Invert up, Apply chord, Use scale chord | Progression on | "Custom chords" | Edit one chord's notes |
| | Change chord | Progression on, voices | | How often the chord changes |
| | Advance by, Chord sound | Progression on, groups | | What moves the chord; Resonate, Sustain or Notes only |
| | Group, Copy, Note, Strike pitch | Advance by = Strike | | Which note moves the chord |
| | Timer seconds | Advance by = Timer | | Chord timer |
| | Change chord (in laps) | Advance by = Cycle | | Chord span |
| | Bass instrument, Bass octave, Bass tuning, Bass root, Chord pad | Progression on and Chord sound is not Notes only | | Bass and pad |
| | Harmony | Progression on, voices, not Notes only | | **Same dial as in Rhythm** |
| Pitch & envelope | Key, Base octave, Scale | Always | | Key and scale |
| | Blend | Second voice chosen | | Mix of the two instruments |
| | Attack, Release | Always | | Note start and tail |
| | Melodic motion | Voices, or a stacked voices shape | | Fixed, Rise, Fall, Bounce, Wander |
| | Melody shape | Voices | | Scale steps, Chord arpeggio, Pentatonic |
| Space & echo | Reverb, Delay, Feedback | Always | | **Same dials as in Mix** |
| | Echo time, Wet filter | Always | | Echo length and brightness |

### 3.7 Mix (whole composition; `Controls.tsx:155-187`)

| Section | Control | Shown when | What it does |
|---|---|---|---|
| Mix balance | Clear notes, Original, Dry notes, Deep resonance | Always | One-tap mixes |
| | Struck notes, Ambience, Effects | Always | Three level dials |
| Resonance | Resonance | Always | Low body and bloom |
| Make room for each note | Ducking, Recovery | Always; **disabled** without a progression | Background dips at each strike |
| Background levels | Air | Always | Soft noise bed |
| | Bass root, Chord pad | Progression on and not Notes only; **hidden otherwise** | **Same dials as in Music** |
| Effects levels | Reverb, Delay, Feedback | Always | **Same dials as in Music** |
| (below editor) | Master volume | Always | Output |

### 3.8 Visuals

**Individual voices** (`Controls.tsx:313-333`):

| Section | Control | Shown when | What it does |
|---|---|---|---|
| View & strike points | View | Always | Same six views as the rail tiles |
| | Note trigger, View triggers, Trigger points, Point motion | As in Rhythm | **Same controls as Rhythm** (deliberate, tested) |
| | Follow geometry | Trigger is not Follow geometry | Shortcut to that trigger |
| | Pitch layout | Always | Low inside → high outside, and two others |
| | Cue lead | Always | Seconds of warning ring before a note |
| Color & background | Palette | Always | Colours |
| | Bass currents, Pass time | Always | Background waves |
| | Star field | Always | Stars |
| | Orbit flattening | View = Orbits and trigger is not Path intersections; **hidden otherwise, no hint** | Squashes orbits into ellipses: the only "tilt" voices have |
| Light & trails | Trail, Bloom, Links | Always | Light |

**Repeating groups** (`Builder.tsx:76-99` then `Controls.tsx:319-333`):

| Section | Control | Shown when | What it does |
|---|---|---|---|
| Path & motion | Strike vertex | Custom drawn outline | Which point strikes |
| | Path, Travel | Always | Same five paths as the rail tiles; Forward, Reverse, Alternate, Ease |
| | Sides | Polygon, Star or Petals | Corners |
| | Twist | Always | Rotates each lane |
| | Strike line | Always | Straight or Curved |
| | 2D, 3D, Reset camera | Reset camera in 3D only | Camera on or off |
| | Depth, Zoom | 3D only | Depth of the 3D figure; zoom. **No dial for tilt or turn** |
| Strike points | (text only) | Always | Points to Rhythm and Music |
| | Pitch layout, Cue lead, Palette, Bass currents, Pass time, Star field, Trail, Bloom, Links | Always | As for voices |

### 3.9 Shape layers (Edit shapes; `ArtEditor.tsx`)

| Section | Control | Shown when | What it does |
|---|---|---|---|
| Shape layers | Draw path, Duplicate shape | Fewer than 12 layers | New shape layer |
| | Layer list, Send back, Bring forward, Delete shape, Hide shape, Mute shape, Fit to stage | Always (disabled at limits) | Order and visibility |
| | Layer name | Always | Name |
| Transform | Width %, Height %, Angle ° | Always | Frame size and rotation (flat, in the screen plane) |
| | Edit path points, Restore template, Switch to 2D to edit points, point tools (touch) | Groups shape only; changes with 2D/3D and custom outline | Reshape the path |
| Visual repeats | Shapes, Scale %, Turn ° | Always | Drawn copies sharing one sound |
| | Repeat layout; Radius % or Step X %, Step Y % | Shapes ≥ 2 | Ring or offset copies |
| Layer sound | Shape instrument | Always | **Writes the same field as Music → Instrument for the main layer** |
| | Level %, Semitones, Rate × | Rate × not on the main layer | Shape level, transpose and clock |

## 4. Common tasks: steps today

Counted on desktop from a fresh start (Feel open). A click, a drag or a field entry is one step; "scroll" is one panel of scrolling. Phone counts add a dock tap and use the phone scroll depths in section 2.

| Task | Where today | Steps (desktop / phone) | Problem |
|---|---|---|---|
| Add or remove voices | Rhythm → Orbital voices; or Layers → Add / Remove; or Feel → Density | 2 / 2 | Three places, three names (Orbital voices, Add, Density). In groups it is Rhythm → Groups / Copies / Notes, typed and Enter (3 / 3) |
| Add a layer | Edit shapes → Duplicate shape or Draw path; or Shuffle ▾ → Add as layer | 2–3 / 3–4 | "Layer" means a voice (Layers tab), a group (Group layer), a shape (Edit shapes) and a stacked shuffle. Find a tool "add group" finds nothing |
| Add a group | Choose Repeating groups → Rhythm → Groups field | 3–4 / 4–5 | Hidden in the voices arrangement; no hint |
| Change one group's instrument | Layers → Group layer → Layer instrument | 3 / 3 | Fine for groups. For a voice: Layers → voice chip → scroll 1 → Layer instrument (4 / 5, the menu is 3 screens down on a phone). Four instrument menus exist: Instrument, Layer instrument, Shape instrument, Bass instrument |
| Change key and scale | Music → scroll 1–2 → Key, Scale | 4 / 6–7 | Below chords and bass |
| Change the chord progression | Music → chord menus; or open Write progression → type → Apply | 2 / 3 or 4 / 5 | Fine once found |
| Make it deeper and fuller | Feel → Depth | 2 / 2 | Good. But the same fields are also in Mix (Deep resonance, Resonance, Bass root, Chord pad) and Music (Bass root, Chord pad, Bass octave). Bass root and Chord pad vanish from Mix with chords off |
| Change the path shape | Rail tile | 1 / 2 | Good. Custom path: Edit shapes → Draw path (2 + points) |
| Add depth, angle or camera tilt | Choose Repeating groups → 3D → drag the stage → Depth and Zoom dials | 4 / 5 | **Not possible for Individual voices** except Orbit flattening (Orbits only). Tilt and turn have no dial, only a drag. Find a tool: "tilt" and "perspective" find nothing; "angle" finds the shape frame's Angle °; "depth" offers both the camera's Depth and Feel depth |
| Slow it down | Slower (above the stage) | 1 / 1 | Good. Seven other speed controls exist: Speed menu, Pace, Master tempo, Cycle length, Base duration, Target base speed, Lap seconds, plus per-voice Turns per cycle and Speed ratio |
| Make it sparser | Feel → Density | 2 / 2 | Good, but Find a tool "sparser" finds nothing |
| Change colours | Visuals → scroll 1 → Palette | 3 / 4–5 | Below strike points and pitch layout |
| Save and share | Favorite (1) or Save as preset (2 with name); Share → Copy link (2) | 1–2 / 2–3 | Two save systems (Favorites, Saved presets), plus Recent and Back. Share only links numbers and built-ins. Find a tool "save" finds only Saved scenes; "export" finds nothing |

## 5. Findings

### Top five

1. **No clear home for depth, angle and camera.** Camera and 3D exist only for Repeating groups (`Builder.tsx:87-98`). Tilt and turn can only be dragged on the stage (`App.tsx:394-402`), with no dial or readout. Individual voices have only Orbit flattening, which disappears silently on other views (`Controls.tsx:329`). "Angle" means four things: Angle ° and Turn ° in Edit shapes, Twist in groups, and the camera. "Depth" means two: Feel depth (`Feel.tsx:20`) and the camera's Depth (`Builder.tsx:95`). Find a tool has no answer for "tilt" or "perspective".
2. **The most-used choices are buried.** Key and Scale are 1.3–1.8 screens down Music on desktop and 3.7–5.0 on a phone, below chord editing and bass (`Controls.tsx:231-236`). Palette is about a screen down Visuals. Music runs to 6.9 phone screens and Layers (voices) to 6.3.
3. **The same control appears in two or three tabs, with no sign that it is the same.**
   - Reverb, Delay and Feedback: Mix `:185` and Music `:246`.
   - Bass root and Chord pad: Mix `:180` and Music `:229`.
   - Harmony: Rhythm `:152` and Music `:229`. In a one-shape scene they are the same field. With shape layers, Music's sets every shape (`sharedMusic`, `art.ts:40`) and Rhythm's sets only the selected one, and neither says so. The fallbacks also differ (100 and 85); harmless while every score stores harmony (`score.ts:53`).
   - Note trigger: Rhythm and Visuals. This one is deliberate.
   - Speed: nine controls in four places.
   - Instrument: four menus. Shape instrument (`ArtEditor.tsx:100`) writes the same field as Music → Instrument for the main layer.
   - Feel's six dials drive Mix and Music fields, and no tab says which.
4. **Context changes the panels silently.** The arrangement swaps three tabs. Chords off hides a dozen Music controls and the Mix bass/pad dials, and disables Ducking (`Controls.tsx:174-183,201-230`). Notes only hides bass. Fixed turns hides Master tempo. Edit shapes replaces the editor and deselects every tab. The scope (whole scene or this shape) is shown only for stacked scenes (`App.tsx:439`). Find a tool explains most of these rules, but the panels themselves rarely do.
5. **Names that don't say what they do, and help that covers the controls.**
   - Jargon: Orbital voices, Turns pattern, Angular coincidence, Cue lead, Bass currents and Pass time (they are visual), Wet filter, Scale degree index, Advance by, Strike pitch Outgoing/Incoming, Struck notes, Second voice.
   - "Layer" names four things: the Layers tab, Group layer, shape layers and Add as layer.
   - Two names for one menu: "Composition" on screen, "Preset" as its label.
   - Clicking a control still pops its tip over the controls below it (`Help.tsx:311`, focus shows a tip at once). Hover tips do the same after 400 ms. Disclosures get generated tips such as "Expand or collapse library (0) settings" (`phone-library-open.png`).

### Other findings

- Tabs mix unrelated things:
  - Music holds instruments, chords, bass, key, envelope and echo effects.
  - Visuals holds strike timing (Note trigger), which is rhythm, next to colour.
  - Rhythm (voices) holds Chaos and Harmony, which change pitch.
- Find a tool cannot reach Save as preset, Reset preset, Favorite, Export backup or Import backup. They are `controls:` in FEATURES.md, not entries. Library entries look only inside `.library` (`ToolFinder.tsx:146`), and Save as preset sits outside it.
- The stats row shows Playback BPM for group scenes, where tempo cannot be edited.
- Target base speed is shown even when every voice has fixed turns and it does nothing (Long Arc, Still Water, every Shuffle).
- The voices Layers tab starts with 30 chips and six action buttons before any setting, so the voice's own settings start about a screen down.
- Edit shapes opens with "The front layer is first", while the list shows the front layer at the top, reversed from the stack (`ArtEditor.tsx:63-64`). It is correct, but it reads as a rule to learn.

## 6. Proposal

### Principles

- **Keep every control, and keep Find a tool working.** The lookup rule in `ToolFinder.tsx:118-171` drives what is cheap and what is not:
  - It looks for `[data-help]` inside `aside`, then a button or summary whose text is exactly the entry name.
  - It opens only the nearest `<details>`.
  - Regrouping controls within a tab, or folding them one level deep, is cheap.
  - Nested disclosures, moving a control to another tab or onto the stage, and new buttons whose text equals an entry name are not cheap.
- **No new tabs.** The phone dock already has seven buttons. Tab names are state and storage (`editorTabs`, `resonance.tab.v1`, `guideTab`) and are pinned by the navigation test.
- **One answer per question.** Each tab opens with the controls most people want, then the rest.
- **Removing a duplicate needs the user's decision** and a REGRESSION.md record. Every step below offers a keep-both variant.

### Steps, in order of value against risk

Each step ships alone. Run `npm run check` each time. Per CLAUDE.md, a changed user-facing control updates its `docs/FEATURES.md` block, its Help tip, its Find a tool entry and aliases (with a prerequisite if it can be hidden), the Guide if a step covers it, and its tests.

**Step 1. Teach Find a tool the missing words.** Risk: very low.
- **What changes.** Aliases only:
  - `3D`: tilt, perspective, angle, camera, view from above.
  - `Zoom` and `Depth`: camera, 3D.
  - `Density`: sparser, sparse.
  - `Groups`: add group, more groups.
  - `Palette`: theme.
  - `Saved scenes`: save, export.
  - `Orbit flattening`: tilt, ellipse.
- **Files.** `ToolFinder.tsx` (`aliases`).
- **Updates.** None required. Aliases are not controls. `features.test` only checks that alias keys are entries.
- **Tests.** Add the new words to "Find a tool reaches Feel by plain words", or a sibling test, in `studio.browser.mjs`.

**Step 2. Stop tips covering what you clicked, and fix stale text.** Risk: low.
- **What changes.**
  - Show a `focusin` tip only on `:focus-visible` (`Help.tsx:311`). Keyboard users keep their tips; clicks no longer cover controls.
  - Rewrite the `Orbits` tip (`Help.tsx:227`) for the Orbits shape tile; the Rhythm tab already has its own tip.
  - Show "Drag the stage to turn it" only in 3D (`Controls.tsx:332`).
  - Change "Design" to "Edit shapes" (`Controls.tsx:190`).
  - When every voice has fixed turns, Target base speed says "Not used: every voice has a fixed speed".
  - Consider placing tips beside the control, or only on the `?`, so hover tips also stop covering the next row.
- **Files.** `Help.tsx`, `Controls.tsx`.
- **Needs a decision, not in this step.** Hiding Playback BPM for group scenes hides a readout, so per CLAUDE.md it needs the user's yes and a REGRESSION.md note. Relabelling it is the safe alternative.
- **Updates.** The Help tests in `studio.browser.mjs` (contextual help) and `mobile.browser.mjs` (long press). The FEATURES HELP-TIPS block.

**Step 3. Put the save and share tools in Find a tool.** Risk: low to medium.
- **What changes.** Add Save as preset, Reset preset, Favorite, Export backup and Import backup as entries. They need a "Scene" route that searches the whole scene rail (`.sceneRail`), not only `.library`. On phones it opens the Scene panel, as Library entries already do.
- **Files.** `ToolFinder.tsx` (entries and routing).
- **Updates.**
  - FEATURES: move these names from `controls:` to `find:` on SAVE-PRESET, FAVORITES and BACKUP.
  - Help tips exist for all five (`Help.tsx:86,95,99,217,218`).
  - The finder and its sweep (`tests/feature-registry.mjs:166`) match an exact button text or a `data-help` / `data-tool`. The Favorite button reads "☆ Favorite", so give it `data-help="Favorite"`.
  - The sweeps then cover the new entries without new test code. Raise the 177 floor in `features.test.mjs`.

**Step 4. A "Jump to" row at the top of each long tab.** Risk: low.
- **What changes.** A row of small section links at the top of Music, Mix, Visuals, Rhythm (voices) and Layers (voices). Each link scrolls to its section. For Music: Instruments · Key & scale · Chords · Bass · Melody · Echo. Under the row, one line gives the tab's scope: "Whole scene" (Feel, Music, Mix) or "This shape · Individual voices" (Rhythm, Layers, Visuals).
- **Why first among the layout steps.** It answers "where is it" without moving anything. It saves the most scrolling on phones, where Music is 6.9 screens.
- **Files.** A small `Sections` component used by `Controls.tsx`; `workspace.css`, `mobile.css`.
- **Updates.**
  - A new FEATURES block (TAB-MAP) and a Help tip.
  - Link text must not equal any Find a tool entry name: the finder matches exact button text. Write "Key & scale", not "Key"; "Chords", not "Chord progression".
  - Browser test: each link scrolls its section into view, on desktop and phone.
  - The `pageButtons` registry sweep may need the row's buttons registered or excluded.

**Step 5. Reorder inside tabs so first things come first.** Risk: low to medium.
- **What changes.** Order changes only; no control changes tab.
  - **Music:** Instrument and Second voice, then Key, Base octave and Scale, then chords, then bass, then melody (Melodic motion, Melody shape, Attack, Release, Blend), then Space & echo.
  - **Visuals:** shape (View or Path), then Camera & depth (step 6), then Color & light (Palette, Trail, Bloom, Links, Star field, background waves), then Strike cues & pitch layout.
  - **Layers (voices):** the selected voice's Instrument, Volume, Pan and Solo/Mute right under the chips. Timing and steps move below.
- **Files.** `Controls.tsx`, `Builder.tsx` (Visuals part).
- **Updates.**
  - Inventory and finder tests do not depend on order.
  - The Guide step that says "Instrument at the top" (`Guide.tsx:5`) stays true.
  - Regenerate `docs/screenshots` (`npm run screenshots`).
  - FEATURES `where:` lines are unchanged (same tabs).

**Step 6. One "Camera & depth" section in Visuals, for both arrangements.** Risk: low to medium.
- **What changes.** UI only, over existing fields; no new score fields.
  - **Repeating groups:** 2D/3D, then new **Camera tilt** and **Camera turn** dials on the existing `camera.pitch` and `camera.yaw`. Today these are only reachable by dragging the stage. The ranges match the drag: tilt −90…90, turn −180…180, wrapping (the drag stores a signed value, `homeCamera.yaw` is −24). Then Zoom, then Depth relabelled **"3D depth"** (help id stays `Depth`), then Reset camera. Twist and Strike line stay under Path. The names avoid a clash with Turn ° and Angle ° in Edit shapes.
  - **Individual voices:** the same heading. Orbit flattening keeps its name, gains the caption "tilts the rings", and shows a note when the view is not Orbits ("Choose Orbits to flatten the rings"). Below it: "Full 3D camera: Repeating groups · Switch". The switch button text must not be exactly "Repeating groups": that is an existing button name and would break exact-name selectors.
- **Files.** `Builder.tsx`, `Controls.tsx`, `Help.tsx`, `ToolFinder.tsx`.
- **Updates.**
  - FEATURES CAMERA: add Camera tilt | Camera turn to `find:`.
  - ToolFinder entries Camera tilt and Camera turn under Repeating groups, with prerequisite `['3D','Switch to 3D.']`, and aliases (tilt, angle, perspective, rotate).
  - Help tips for both.
  - Guide group tip 6 (`Guide.tsx:33`) mentions the dials.
  - Inventory test adds Camera tilt and Camera turn after `click('3D')`.
  - A test that the dials and the stage drag move the same camera.
- **Note.** Older scenes keep their camera exactly. The dials only read and write the existing fields.

**Step 7. Caption the duplicates (keep both).** Risk: low.
- **What changes.** One caption line under each duplicate:
  - Music's Reverb/Delay/Feedback: "Same dials as Mix".
  - Music's Bass root/Chord pad: "Same as Mix → Background levels".
  - Harmony: Music says "Every shape", Rhythm says "This shape" (they are the same field in a one-shape scene). Make both fallbacks 85 to match `score.ts:53`.
  - Each Feel dial's caption names what it moves, e.g. "Moves Resonance, Bass root, Chord pad (Mix)".
- **Files.** `Controls.tsx`, `Feel.tsx`, `engine/macros.ts` (`feelInfo` captions).
- **Updates.** FEATURES `does:` lines for MIX-LEVELS, BASS and FEEL-DIALS. Text only; no test changes expected.
- **Larger variant (needs the user's decision).** Remove Reverb/Delay/Feedback and Bass root/Chord pad from Music and leave a "Mix ↗" link. Record it in REGRESSION.md. The inventory test does not list them under Music, so it stays green.

**Step 8. Plain names, keeping the ids.** Risk: medium.
- **What changes.** Add a `label` argument to `slider`, `range` and `field` (`Controls.tsx:26-36`) and to Builder's `count` and `choice`. `Dial` already separates label from help id. Give Find a tool entries an optional display label, so the results list shows the new name.
- **Renames.**
  - Orbital voices → Voices
  - Turns pattern → Speed ratios
  - Bass currents → Background waves
  - Pass time → Wave time
  - Cue lead → Warning ring
  - Wet filter → Echo tone
  - Scale degree index → Starting note
  - Second voice → Layered instrument
  - Layer instrument → Voice instrument or Group instrument
  - Struck notes → Notes
  - Quantize to beat → Snap to beat
  - Advance by → Chords change
  - Strike pitch Outgoing/Incoming → Gold note plays: old chord / new chord
  - Composition → Scene (`aria-label` follows)
- **Ids.** Old names stay as help ids and become aliases.
- **Updates.**
  - Help tips are keyed by id, so they are unchanged.
  - FEATURES `find:` names are ids, so they are unchanged; update the block titles and `does:` text.
  - Guide and README copy.
  - Test selectors that use visible labels: `menu('Layer instrument')`, `getByLabel('Turns pattern')`, `menu('Advance by')`, `menu('Preset')` and others in `studio.browser.mjs` and `mobile.browser.mjs`.
  - The finder sweep (`tests/feature-registry.mjs:166-180`) types each entry's name and expects it as the first result's text. With display labels it must type and expect the label.

**Step 9. "Essentials" and "More" in every tab.** Risk: medium.
- **What changes.** Each tab shows 4 to 6 essentials. The rest sit in one `<details>` per section, titled "More · N controls". Suggested essentials:

  | Tab | Essentials |
  |---|---|
  | Rhythm (voices) | Voices, Note trigger, Cycle length |
  | Rhythm (groups) | Groups, Copies, Notes, Lap seconds, Note drift |
  | Layers | Selected voice or group: Instrument, Volume, Solo, Mute |
  | Music | Instrument, Key, Scale, chord menus |
  | Mix | Mix balance buttons, Resonance, Struck notes, Ambience |
  | Visuals | View or Path, Camera & depth, Palette |

  A per-browser "Show all controls" switch (`resonance.view.v1`) opens every More section for people who want the full studio.
- **Rule.** Never nest a More inside an existing disclosure, because the finder opens only the nearest `<details>`. The existing sections (Step pattern, Free timing, Orbit speeds, Write progression, Custom chords) become siblings, not children.
- **Files.** `Controls.tsx`, `Builder.tsx`, `GroupLayers.tsx`, CSS.
- **Updates.**
  - The inventory test already opens every `details`, so it passes.
  - The finder opens the nearest `details`, so it passes if nothing is nested.
  - FEATURES WORKSPACE-LAYOUT and a Help tip for the switch.
  - Guide steps that name a control now folded.
  - Browser tests that click a control directly (for example `click('Add chord')`, `click('Lock speeds')`) must open its More section first.
  - Phone and desktop screenshots.

**Step 10. Make the arrangement visible in the editor.** Risk: medium.
- **What changes.** At the top of Rhythm, Layers and Visuals: "Individual voices · Orbits" with a "Switch to groups" button, or the reverse. Give the scope line from step 4 the same look.
- **Files.** `Controls.tsx`, `App.tsx`.
- **Updates.** A Help tip, FEATURES ARRANGEMENT `controls:`, and a test that the switch keeps both arrangements' edits (reuse the palette test).

**Step 11 (needs a decision). A real 3D camera for Individual voices.** Risk: high.
- **What changes.** The renderer gets perspective tilt and turn, and depth in the voice views (`visualizers/orbits.ts`, `visualizers/lanes.ts`).
- **Why it needs a decision.**
  - `camera` is already stored on scenes that once used groups. Reusing it would change how those saved voice scenes look, so this needs a new optional field (for example `voiceCamera`).
  - Saved scenes, presets and discovery numbers must look the same when it is absent.
  - Drawing cost at 88 voices needs measuring on a phone.
- **Process.** Write its own plan before any code.

**Step 12 (optional, last). Rename the Layers tab to Parts.** Risk: medium to high.
- **What changes.** Keep the internal id `Layers`; change only the shown name. This ends the "layer" clash with shape layers.
- **Updates.** `editorTabs`, the dock, the nav assertion in `studio.browser.mjs`, the Guide, README and FEATURES.

### Where each task would go after steps 1 to 9

| Task | After |
|---|---|
| Add or remove voices | Rhythm → Voices (essential, top) |
| Add a group | Rhythm → Groups (with "Switch to groups" in voices) |
| Add a layer | Edit shapes → Duplicate shape, or Shuffle ▾ → Add as layer |
| Change a group's instrument | Layers → Group → Group instrument (top) |
| Key, scale, progression | Music → top, or Jump to → Key & scale |
| Deeper and fuller | Feel → Depth (caption names the Mix dials it moves) |
| Path shape | Rail tile, or Visuals → Path (top) |
| Depth, angle, tilt | Visuals → Camera & depth (Camera tilt, Camera turn, Zoom, 3D depth); Find a tool "tilt" |
| Slow it down | Slower above the stage, or Feel → Pace |
| Sparser | Feel → Density; Find a tool "sparser" |
| Colours | Visuals → Color & light (one screen up from today) |
| Save and share | Favorite, Save as preset, Share; Find a tool "save" and "export" |

## 7. Screenshots

Taken from `localhost:5175` (see Sources above), kept in a scratch folder that may be cleared (not committed):

- Desktop, both arrangements, every tab, with scroll pages: `desktop-voices-{Feel,Rhythm,Layers,Music,Mix,Visuals}.png` and `-scrollN.png`; the same for `desktop-groups-…`.
- Desktop rail: `desktop-voices-rail.png`, `desktop-groups-rail.png`.
- Edit shapes and Shuffle options: `desktop-voices-EditShapes.png`, `desktop-shuffle-options.png`.
- 3D camera: `desktop-groups-Visuals-3D.png`, `phone-groups-Visuals-3D.png`, `phone-groups-Visuals-3D-dials.png`.
- Orbit flattening on Orbits: `desktop-voices-Visuals-orbits.png`, `phone-voices-Visuals-orbits.png`.
- Library open: `desktop-library-open.png`, `phone-library-open.png`.
- Phone, both arrangements, every tab, with scroll pages: `phone-voices-…`, `phone-groups-…`, and the Scene panel `phone-*-scene-panel*.png`.
