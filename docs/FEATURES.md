# Resonance feature registry

Every user-facing feature of the studio (`resonance-desktop/`), where it lives, what it does, the **Find a tool** names that reach it and the tests that protect it. The point is retention: a feature that works today must not disappear silently. Remove or hide a feature only after the user has decided so, and record that decision in [REGRESSION.md](../resonance-desktop/REGRESSION.md).

This file is checked by tests. `resonance-desktop/tests/features.test.mjs` (engine suite) and the Find a tool sweeps in `tests/studio.browser.mjs` and `tests/mobile.browser.mjs` read it; see [Guard tests](#guard-tests) at the end.

## What's new (2026-12-23)

- Feel: [Richer and Simpler](#richer--richer-and-simpler) (one more level of notes a press, or one less, and the line that says what comes next).
- Visuals: [Motion](#motion--motion-and-hold-still) (the whole figure sways, turns or tumbles in space, in every view), [Hold still](#motion--motion-and-hold-still) and [Backdrop](#backdrop--backdrop) (Chord light, Echo, Tide).
- Layers and shapes: [a shape's own sound, mix and look](#shape-own--a-shapes-own-sound-mix-and-look) (Music, Mix and Visuals follow the shape picked in Layers, each setting the scene's unless the shape keeps its own) and [the Editing line](#edit-scope--editing-line-and-whole-scene) with Whole scene.

## What's new (2026-12-22)

Everything added or changed on 2026-12-22, by area. [CHANGELOG.md](../CHANGELOG.md) has the same list in one line each.

- Interface: [the Parts tab](#workspace-layout--studio-layout-and-editor-tabs) (was Layers), [Jump to row](#tab-map--jump-to-row-and-tab-scope), [hide the side panels](#side-panels--hide-the-side-panels), [the header ⋯ under 1360 px](#phone-tools---tools), [Shift+D and Escape one layer at a time](#shortcuts--keyboard-shortcuts), [Find a tool for the header, transport and old names](#find-a-tool--find-a-tool-search), [the Studio guide](#guide--studio-guide) (folds to one line on a phone), [faster first load](#fast-start--fast-first-load).
- Shuffle and Randomize: [Discovery v8](#discovery-v8--discovery-v8-and-random-v2-a-note-of-its-own-for-every-voice) (the Shuffle default: every voice on a note of its own, and more of them), [Discovery v7](#discovery-v7--discovery-v7-everything-the-app-plays) (Conversation and Harmonograph scenes, Spokes, harmony walks, bass leads, Space & depth by mood), [Discovery v6](#discovery-v6--discovery-v6-many-structures-over-every-view), [More like this keeps the kind](#shuffle-more--more-like-this), [Randomize](#randomize--randomize), [New scene](#new-scene--new-scene-guided-creation) (six steps, with the Plate, Iris and Rosette tiles).
- Sharing: [whole-scene links](#share-link--share-a-discovery) (`#sv=`, edits and your sounds included).
- Arrangements and scenes: [Conversation scenes](#conversation--conversation-scenes-and-between-the-words), [in the editor](#conversation-arrangement--conversation-in-the-editor), [rings and agreement](#conversation-rhythm--rings-agreement-and-conversation-length), [Ticks](#conversation-ticks--ticks), [voice](#conversation-voice--temperature-canons-and-voice-register), [parts](#conversation-parts--conversation-parts) and [view](#conversation-view--the-conversation-view); [Harmonograph scenes](#harmonograph--harmonograph-scenes-and-pendulum-garden), [in the editor](#harmonograph-arrangement--harmonograph-in-the-editor), [pens and ratios](#harmonograph-rhythm--pens-ratios-figure-turn-strike-at-and-drawing-period), [sound](#harmonograph-sound--bass-pen-and-pen-register), [parts](#harmonograph-parts--harmonograph-pens-and-parts) and [view](#harmonograph-view--the-harmonograph-view); [four arrangements](#arrangement--individual-voices-repeating-groups-conversation-and-harmonograph); [Feel in both](#feel-dials--feel-dials), [Many Voices, One Breath, Between the Words, Pendulum Garden, Singing Sand, Sunflower, Rose Window, Mandala, Venus Rose and Resonant Chain](#preset-menu--composition-menu-and-built-in-scenes).
- Rhythm: [Points per turn](#point-presets--points-per-turn-and-rotate-points), [Points per lap](#lap-points--points-per-lap-and-rotate-points-repeating-groups), [Start Together or Apart](#start--start-together-or-apart), [View rhythm](#view-rhythm--view-rhythm-bell-bow-gate-tilt-wavefront-terraces-breath-knot-slope-voices-per-fraction) (Bell, Bow, Gate tilt, Wavefront, Terraces, Breath, Knot, Slope, Voices per fraction).
- Parts: [Part instrument, solo and mute](#layer-mix--part-instrument-solo-mute-volume-and-pan), [Group part](#group-layers--group-parts-and-auto-spread), [Bass voices](#bass-voices--bass-voices-add-chord-root-changes-chord-dynamics-and-octave).
- Layers and shapes: [the Layers panel](#layers-panel--layers-shape-layers-and-their-groups) (eye, a separate speaker for mute, Solo, lock, order, groups), [Edit shapes](#shape-layers--shape-layers) (one list on the left, the picked shape's properties on the right).
- Visuals: [Ringing](#views--individual-views) and its Method, [Farey](#views--individual-views), [Billiards](#views--individual-views) and its Slope, [Moiré](#views--individual-views) and its [Grating and Line density](#moire-grating--grating-and-line-density-moiré), [Orrery](#views--individual-views) and its [Weave](#orrery-weave--weave-weave-fade-and-line-up-marks-orrery), [Epicycles](#epicycles--epicycles-view-arm-spin-and-arm-lengths) (2026-12-23), [Seeds](#views--individual-views) and [Seed spirals](#seed-spirals--seed-spirals), [Plate](#views--individual-views), [Spokes](#views--individual-views), [Detail](#detail--detail-how-much-the-stage-draws) (Auto, Full, Light), [Speed order](#pitch-layout--pitch-layout), [Copies share rings](#share-rings--copies-share-rings), [Chains](#chains--chains).
- Music: [Harmony walk](#harmony-walk--harmony-walk), [Scale follows chord](#scale-follows-chord--scale-follows-chord), [the Instrument usage line](#instruments--instruments-and-second-voice).
- Sounds: [listen before choosing (▶)](#sound-audition--listen-before-choosing), [Every sound in this scene](#sounds-overview--every-sound-in-this-scene), [the Sound designer](#sound-designer--sound-designer), [your sounds in every instrument menu](#user-sounds--your-sounds-in-every-instrument-menu), [sound files](#sound-files--export-and-import-sounds).
- Mix: [Space & depth](#space-depth--chorus-reflections-and-shimmer) (Chorus, Reflections, Shimmer).
- Sound engine (2026-12-23): [the sustained bass family](#rendered-instruments--rendered-instruments-and-the-sound-budget) (Drawbar Organ, Low Strings, Breath Sub, also as New scene bass families; Drawbar organ and Low strings also as Bass instrument beds), [rendered chord beds](#pad--pad-instrument) (Pad instrument), [the original sounds as Sound designer bases](#sound-designer--sound-designer), and listening checks for clicks, clipping and loudness across the range.
- MIDI (Mix): [Connect MIDI and DAW setup](#midi-connect--connect-midi-and-daw-setup), [play a keyboard](#midi-in--play-a-midi-keyboard-over-the-scene), [record chords](#midi-chords--record-chords-and-play-chords-into-the-scene), [knobs](#midi-knobs--knobs-and-faders), [notes out to a DAW](#midi-out--notes-out-to-a-daw).

## How to keep this file

When you add or change a user-facing control, in the same change:

1. Add or update its feature block below (or add a name to an existing block's `find:` line).
2. Add a Find a tool entry (and aliases) in `src/components/ToolFinder.tsx` (the index; the field itself is `Finder.tsx`).
3. Add a Help tip in `src/components/Help.tsx` (the `tips` table, keyed by the control's help name).
4. Update the Guide (`src/components/Guide.tsx`) if a step describes that area.
5. Update the manual page in `docs/guide/` that covers it, and name that page on the block's `guide:` line.
6. Add or move a test and list it on a `test:` line.

Format (machine-read; keep it exact):

- A feature is a level-3 heading `### ID · Name`. IDs are upper case with dashes and never reused.
- Under it, one item per line:
  - `- where:` desktop and phone placement.
  - `- does:` one line.
  - `- guide:` the page of `docs/guide/` that covers it, exactly one line. More pages are separated by `, `.
  - `- find:` Find a tool entry names, separated by ` | `. Every entry in ToolFinder.tsx must appear on exactly one `find:` line, and every name here must be a live entry.
  - `- controls:` other named controls (literal `<Hint name>` or `data-tool` in `src/`) that have no Find a tool entry.
  - `- tip: Name => Help key` when the tooltip for that entry is keyed differently in Help.tsx, or `- tip: Name => none: reason` when the app builds the tip itself.
  - `- disabled: Name => reason` when Find a tool legitimately lands on a disabled control with no note in the sweep's scenes. Prefer a note in `unavailable` (see Disabled controls); none is listed today.
  - `- test: file :: exact test name`, one per test. The file is in `resonance-desktop/tests/`. A test named per device (`device+': …'`) is listed with one device, e.g. `phone: …`.
- Any other heading ends the block above it.

## Find a tool

**Find a tool** is the search field at the top of the window (header, between Undo/Redo and the header tools; the same place on phones). Press **/** anywhere outside a text field to focus it. Type a control's name or plain words ("slower", "fewer notes", "camera", "bass"); arrow keys move through the results, Enter or a click opens one, Escape closes the list. It never changes the scene: it only opens the right tab or panel, expands the right section, scrolls the control into view, focuses it and flashes it. The user asked for it to be kept and documented; treat it as a core feature.

How an entry reaches its control (the index in `src/components/ToolFinder.tsx`, the field and its routing in `src/components/Finder.tsx`; the index loads just after the studio first draws, and a result waits for a panel that loads on first use to draw before it focuses):

- **Entries** are `tools(tab, 'Name|Name|…', family?)` calls in the `entries` array. `tab` is the editor tab (Feel, Rhythm, Parts, Music, Mix, Visuals), `Design` (the shape properties Edit shapes opens in the editor), `Library` (the Library in the scene rail, the Scene panel on phones), `Scene` (anywhere in the scene rail: the Composition menu, saving, favorites, backups and the Layers list), `Shuffle` (the header tools, Undo and Redo, and the Shuffle options panel), `Stage` (the transport under the stage and the Speed menu above it) or `Panels` (the side panel tabs at the stage corners; the dock on phones). Parts was the Layers tab until 2026-12-22: `tabWords` adds plain words for a whole tab ("layers", "layers tab" find every Parts entry), and the renamed entries keep their old names as aliases.
- **Matching a control.** In an editor tab the finder looks in the editor (`aside`) for `[data-help="Name"]` (the `?` of a `<Hint name="Name"/>` inside the control's label, dial or row), then for a button or `<summary>` whose text is exactly the name. Library entries look inside `.library` and Scene entries in the whole `.sceneRail`, also matching `data-tool`; both skip disabled matches, except an entry with an `unavailable` note (Delete shape, Send back, Bring forward in Layers). Shuffle entries look for `[data-tool="Name"]` anywhere. So an entry's name must equal its Hint name, its button text or its `data-tool`.
- **Families.** An entry with a family (`Individual voices`, `Repeating groups`, `Conversation`, `Harmonograph` or `Pieces`) belongs to one arrangement. In another arrangement the finder focuses that family's arrangement button and shows the note "Choose ‹family› on the left, then open ‹tab›." ("in the Scene panel" on phones; with a stacked scene Music entries also say "Select the main layer in Layers."). In a scene of several shapes where another layer already has that arrangement, it opens the scene rail (the Scene panel on phones), focuses that layer's row in Layers and says "Choose ‹layer› in Layers, then open ‹tab›." Results from the other family rank lower and are labelled with the family.
- **Prerequisites.** When a control is not shown yet (Freeze before anything drifts, Zoom in 2D), `prerequisites` maps the entry to the control that unlocks it and a note, e.g. `Zoom: ['3D','Switch to 3D.']`; the finder focuses that control and shows "Zoom · Switch to 3D." in the editor. When that control is hidden too, its own prerequisite is used (Unfold length in a Conversation gives the note for Unfold). An entry with no prerequisite whose control is missing falls back to Chord sound or Chord progression; the browser sweep treats that as a lost control.
- **Header tools.** Back, Forward, Shuffle options, Randomize scene, New scene, Undo, Redo, Guide, Night mode, Zen, Fullscreen, Record and Clean output are in `header`. When the tool is out of sight (behind ⋯ on phones; New scene to Fullscreen behind ⋯ from 981 to 1359 px) the finder opens the ⋯ tools first, and for the panel's own controls it also opens Shuffle options. A disabled header tool shows its `unavailable` note (Undo: "Make an edit first.", Redo: "Available after Undo."), or "Available after going Back.", "Available after opening another scene." or "Not available in this scene."
- **Transport.** `Stage` entries (Play, Restart, Previous composition, Next composition, Mute all, Speed, and the timeline's Timeline, Previous alignment, Next alignment, Replay and Alignment glow) focus their `data-tool` control around the stage; on a phone an enlarged panel shrinks first, and an open panel closes for the timeline when a phone in portrait hides it so the stage shows.
- **Disabled controls.** A disabled button cannot take focus, so `unavailable` gives it a note saying what to do first: Send back, Bring forward and Delete shape (in Layers, where a disabled rail control with such a note is not skipped) say "Add another shape layer first." with one shape layer, otherwise which shape to select; Clear solos says "Solo a voice first." or "Solo a group first."; Inward and Outward say "Add another voice first." with one voice, otherwise "Select a voice after the first." or "Select a voice before the last."; Feel's Drift dial (shown disabled, `aria-disabled`, in a Conversation, a Harmonograph or a piece) says "It has no meaning for rings that must agree.", "It has no meaning for pendulums." or "It has no meaning for a written piece."
- **Where the note shows.** In the editor, above the open tab. On a phone, notes for Library and Scene entries, header tools and the other arrangement show under the header instead, because the Scene panel or the ⋯ tools hide the editor; closing that panel clears the note. A note for a header tool already in sight (Undo, Redo) stays under the header until the next edit or search.
- **Hidden side panels.** On desktop the scene rail and the editor can be hidden (Scene panel, Editor panel). Opening an editor tab shows the editor, Library, Scene and other-arrangement entries show the scene rail, and any note shown in the editor shows the editor, so an entry always lands on a visible control. The Scene panel and Editor panel entries focus the tab at the stage corner; on phones they focus the dock (Scene, or the open tab).
- **Special routing.** Bass root and Chord pad open Music (Chord progression) when there is no progression or the pattern plays Notes only; Ducking and Recovery open Music without a progression.
- **Aliases** (`aliases`) are extra plain words searched with the name and tab, e.g. `'Pace':'slower faster slow down speed up tempo…'`. Every query word must match, apart from a, an and the. A name match ranks above an alias match, and the entry's own name always ranks first.
- **Labels.** Each result shows its tab ("Shape properties" for Design; "Header" or "Shuffle options" for Shuffle).

To add an entry: add the name to a `tools()` call for its tab and family; make sure the control has `<Hint name="Name"/>` (or that exact button text, or `data-tool="Name"` for header tools); add plain-word aliases; add a prerequisite if the control can be hidden; add the Help tip; add the name to a `find:` line below. The guard tests tell you which of these is missing.

### FIND-A-TOOL · Find a tool search
- where: desktop: header search field · phone: header search field, on-screen keyboard
- does: Searches every control by name or plain words and opens, focuses and flashes it, or says what to choose first; never edits the scene. Reaches the saving tools too: Save as preset, Reset preset, Favorite, Export backup and Import backup. Enter pressed before its index has loaded opens the first result once it arrives.
- guide: getting-started.md
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Still Water
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Sixfold
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Between the Words
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Still Water
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Sixfold
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Between the Words
- test: studio.browser.mjs :: Enter in Find a tool and a hovered ? work before their parts arrive
- test: studio.browser.mjs :: Find a tool says what to do first for disabled shape, solo and voice order buttons
- test: mobile.browser.mjs :: phone: Find a tool notes are on screen from the Scene panel, the ⋯ tools and the editor
- test: studio.browser.mjs :: finder opens advanced controls and explains inactive options without changing a scene
- test: studio.browser.mjs :: Find a tool reaches Feel by plain words
- test: studio.browser.mjs :: Find a tool knows the words asked for: trigger points, loading, keys and pitch, Pianoteq
- test: studio.browser.mjs :: Find a tool knows plain words for camera angles, colours, groups, saving and sparser scenes
- test: mobile.browser.mjs :: find a tool with the on-screen keyboard opens the right panel
- test: features.test.mjs :: every Find a tool entry is in docs/FEATURES.md and every listed name is a live entry
- test: studio.browser.mjs :: Find a tool reaches the header, transport, Speed and Composition, and knows louder, drums, minor key and the old Layers names

## Workspace and navigation

### WORKSPACE-LAYOUT · Studio layout and editor tabs
- where: desktop: scene rail (left), stage (centre), editor (right) with tabs Feel, Rhythm, Parts, Music, Mix, Visuals · phone: stage on top, one panel at a time above the dock
- does: On desktop the scene rail and the editor are soft, rounded cards beside the stage. The same six editor tabs in every scene; transport and save actions stay visible at common window sizes. The header is one line on desktop: Find a tool never narrows below 175 px, and below 1360 px the extra header tools move behind ⋯ (PHONE-TOOLS).
- guide: getting-started.md
- controls: Feel | Rhythm | Parts | Music | Visuals | Orbits
- test: studio.browser.mjs :: navigation remains available when moving between compositions
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable
- test: studio.browser.mjs :: the header stays one line at 1000, 1150, 1280, 1360 and 1440 px; Find a tool keeps its width and the extra tools move behind ⋯

### SIDE-PANELS · Hide the side panels
- where: desktop: a small tab at each top corner of the stage (‹ hides the scene rail, › hides the editor), [ and ]; a hidden panel leaves a taller Scene or Editor tab there · phone: not shown; the dock opens the panels
- does: Hides the scene rail and the editor one at a time for a wider stage; the canvas resizes sharp at the device pixel ratio. Kept per browser (localStorage `resonance.panels.v1`), never in the scene, backups or links. Zen and Fullscreen work the same with either state. Find a tool, the Guide, Edit shapes and notes that show in the editor open a hidden panel first.
- guide: getting-started.md
- find: Scene panel | Editor panel
- test: studio.browser.mjs :: the side panels hide one at a time, widen a crisp stage, are kept through reload and leave Zen alone
- test: studio.browser.mjs :: Find a tool shows a hidden side panel to open its control, in Individual voices and Repeating groups
- test: mobile.browser.mjs :: phone: the side panel tabs are hidden and a stored hidden panel changes nothing

### FOLDS · Less used settings, folded
- where: desktop and phone: Rhythm, Parts, Music, Mix and Visuals
- does: The settings used most stand first in each tab; the rest are under lines named for them. On a phone whole sections are one line too: Strike points, Cycle & tempo and Over time (Rhythm), Chords, Melody and Piece sound (Music), Your recording and Variations (a piece's Rhythm), MIDI (Mix), Movement and Color & light (Visuals). On desktop these are open, and their headings fold them. The other lines, each naming what is inside, are More rhythm (Quantize, Swing, Chaos; in Repeating groups Copies part, Restore drift, Lock speeds), More voice (name, role, scale degree, turns), More pitch, Bass & pad and All sounds (Music), More levels and Echo & space (Mix), More view, More light and Pitch & cues (Visuals). They start closed and stay as you leave them, in this browser (`resonance.folds.v1`, never in the scene). Find a tool and Jump to open the fold a control is in, and that is not remembered.
- guide: getting-started.md
- test: studio.browser.mjs :: On desktop a section is open until you fold it, and stays as you leave it
- test: mobile.browser.mjs :: phone: a tab's sections are one line each, and Jump to opens one and folds the others
- test: studio.browser.mjs :: A fold stays as you leave it, also after a reload; one that Find a tool or Jump to opens is not remembered

### TAB-MAP · Jump to row and tab scope
- where: desktop: top of Rhythm, Parts, Music, Mix and Visuals · phone: the same, one line that scrolls sideways
- does: Scrolls the tab to each of its sections. On a phone it opens that section and folds the others, until the tab is opened again (the Editing line says what the tab edits); the Bass & pad link shows only while that section does (chords on, not Notes only).
- guide: getting-started.md
- find: Jump to
- test: studio.browser.mjs :: Jump to scrolls each section of the long tabs into view and says what each tab edits
- test: studio.browser.mjs :: Jump to a section still loading scrolls to it once it has drawn
- test: mobile.browser.mjs :: phone: Jump to is one line that scrolls sideways, and each link brings its section into view

### ARRANGEMENT · Individual voices, Repeating groups, Conversation, Harmonograph and Pieces
- where: desktop: scene rail shape palette · phone: Scene panel
- does: Switches a scene between independent voices (eight views), repeated phrase groups (eight paths), a Conversation (the Iris tile), a Harmonograph (the Rosette tile) and Pieces (the Wheel tile); each arrangement keeps its own edits, and the line under Individual voices and Repeating groups says what each is for and that switching sets the other aside. Only the main layer can be a Conversation, a Harmonograph or a piece; a shape duplicated from one plays its voices. The first time a scene becomes a piece it takes the piece's key, tempo and chords (Undo restores the scene's own).
- guide: views.md
- controls: Individual voices | Repeating groups | Conversation | Harmonograph | Pieces | Choose Wheel
- test: studio.browser.mjs :: palette opens the requested editor and preserves both arrangements across all shapes
- test: studio.browser.mjs :: view targets, custom markers and individual step edits survive group editing

### CONVERSATION · Conversation scenes and Between the Words
- where: engine: a scene kind of its own (`score.conversation`), drawn by the Conversation view
- does: Rings of whole-number turns round a vertical line; the voice sounds only where enough rings agree, drawn by a seeded voice-leading choice; canons echo it; a conversation lasts whole phrases until its context is full, then a singing bowl, a held silence and the next seed. Between the Words is the built-in piece. Seekable and exact.
- guide: views.md
- test: conversation.test.mjs :: Conversation: agreement notes equal a brute-force count of coinciding rings
- test: conversation.test.mjs :: Conversation: seeking gives the same strikes and notes as playing through
- test: conversation.test.mjs :: Conversation: the voice is deterministic for each seed, and each conversation takes the next seed
- test: conversation.test.mjs :: Conversation: the voice leads mostly by step and lands full agreements on chord tones
- test: conversation.test.mjs :: Conversation: Temperature changes how the voice chooses
- test: conversation.test.mjs :: Conversation: boundaries are exact: whole phrases, a release, the bowl, the next chord
- test: conversation.test.mjs :: Conversation: canons are transposed and delayed exactly, and never double or rub what sounds with them
- test: conversation.test.mjs :: Conversation: parts mute, solo and change sound without moving any note
- test: conversation.test.mjs :: Between the Words scores 100 on the calm bar over a whole conversation
- test: conversation.test.mjs :: Between the Words is pinned: its first conversation never changes
- test: conversation.test.mjs :: Conversation scenes validate, round-trip through a backup and keep their own voices
- test: conversation.test.mjs :: Shuffle options read a Conversation: Keep rhythm lends its rings, Keep sound and Keep look still work
- test: conversation.test.mjs :: Conversation: every harmony walk plays in its own chords and keeps the calm bar
- test: conversation.test.mjs :: Conversation keeps its own phrase: the voices keep their cycle

### CONVERSATION-ARRANGEMENT · Conversation in the editor
- where: desktop: scene rail, Conversation (Iris) · phone: Scene panel · editor tabs Rhythm, Music, Parts and Visuals show the Conversation's own controls
- does: Makes the scene a Conversation, keeping its voices and pattern for later; the header counts down to the release and counts the notes said.
- guide: views.md
- test: studio.browser.mjs :: Conversation: choose it, play, watch the notes said grow, and it survives a reload
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Between the Words

### CONVERSATION-RHYTHM · Rings, agreement and conversation length
- where: desktop: Rhythm (Conversation) · phone: Rhythm panel
- does: Rings sets how many rings turn, Ring turns their whole numbers (Counting, From five, Rich, Primes, Fibonacci), Agreement how many must cross together for a note, Context length the notes in a conversation (55, 89, 144, 233) and Phrase length the seconds from one full agreement to the next (the conversation's own, so the voices keep their cycle).
- guide: views.md
- find: Rings | Ring turns | Agreement | Context length | Phrase length
- test: conversation.test.mjs :: Conversation: agreement notes equal a brute-force count of coinciding rings
- test: conversation.test.mjs :: Conversation: boundaries are exact: whole phrases, a release, the bowl, the next chord
- test: studio.browser.mjs :: Conversation: choose it, play, watch the notes said grow, and it survives a reload

### CONVERSATION-TICKS · Ticks
- where: desktop: Rhythm (Conversation, Iris) · phone: Rhythm panel
- does: Ticks turns on a soft tap each time a ring crosses the line on its own, between the notes; Tick level sets how loud. Off by default in Between the Words and in every new conversation (a saved conversation keeps what it had). They are the Ticks part in Parts, so its instrument, pan, solo and Reset part still apply; Reset part turns them off again.
- guide: views.md
- find: Ticks | Tick level
- test: conversation.test.mjs :: Between the Words: ticks are off by default, and turning them on brings back every lone crossing
- test: studio.browser.mjs :: Conversation: Ticks turns the ticks on and off and sets their level, and Find a tool knows them as clicking
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Between the Words

### CONVERSATION-VOICE · Temperature, Canons and Voice register
- where: desktop: Music (Conversation voice) · phone: Music panel
- does: Temperature sets how adventurous the seeded voice is; Canons adds 0 to 4 quieter echoes, transposed and delayed by whole beats, skipped where they would double or rub; Voice register sets the voice's range.
- guide: views.md
- find: Temperature | Canons | Voice register
- test: conversation.test.mjs :: Conversation: Temperature changes how the voice chooses
- test: conversation.test.mjs :: Conversation: canons are transposed and delayed exactly, and never double or rub what sounds with them

### CONVERSATION-PARTS · Conversation parts
- where: desktop: Parts (Conversation) · phone: Parts panel
- does: Each part (voice, four canons, ticks, root, bed, bowl) has its own instrument, level and pan, and can be soloed, muted or reset; Part instrument, Solo, Mute, Clear solos, Volume and Stereo pan act on the chosen part.
- guide: parts.md
- find: Conversation part | Reset part
- test: conversation.test.mjs :: Conversation: parts mute, solo and change sound without moving any note
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Between the Words

### CONVERSATION-VIEW · The Conversation view
- where: desktop: stage, and Visuals (Conversation view) · phone: stage and Visuals panel
- does: Draws the iris (rings, beads, the line), each note as a seed on a spiral (Spiral angle), canons as rotated reflections, Attention threads (Off, Subtle, Full) and the Lattice harmony map; Cue lead shows the next note's cloud of candidates, Pitch layout orders it, Chains joins the last notes, Links brightens the lattice path. Every seed stays, but past the newest 89 (at Full detail) the older ones dim and shrink a little, so the flower keeps its shape and the newest notes stand out; reflections show for the newest notes only and threads reach back a set number of notes (see DETAIL). All of it follows note order, so a seek draws what playback does.
- guide: views.md
- find: Spiral angle | Attention threads | Lattice
- test: studio.browser.mjs :: Conversation: choose it, play, watch the notes said grow, and it survives a reload
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Between the Words

### HARMONOGRAPH · Harmonograph scenes and Pendulum Garden
- where: engine: a scene kind of its own (`score.harmonograph`), drawn by the Harmonograph view
- does: Damped pendulums draw with one to four pens; each pen's x and y are a lateral swing of a musical ratio (octave, fifth, fourth, thirds) plus a small rotary swing, and the figure turns by the Detune each drawing. A pen strikes where it crosses a centre line (or turns), found exactly per drawing: x crossings ring its lower note, y crossings its higher one, from the chord's clean pool, loud at the swing and soft as it settles. A bass pen strikes the chord's bass at its six turns, a bed sounds at each swing, and each drawing is one chord; the next drawing takes the next ratios and phases of a fixed seeded sequence. Pendulum Garden is the built-in piece. Seekable and exact.
- guide: views.md
- test: harmonograph.test.mjs :: Harmonograph: strike times equal brute-force sampled crossings and turns
- test: harmonograph.test.mjs :: Harmonograph: seeking gives the same strikes and notes as playing through
- test: harmonograph.test.mjs :: Harmonograph: drawing boundaries are exact: one chord a drawing, strikes before the quiet, bass and bed at each swing
- test: harmonograph.test.mjs :: Harmonograph: deterministic for each seed, and each drawing takes the next seed and its ratios
- test: harmonograph.test.mjs :: Harmonograph: velocity follows the swing left: each drawing starts strong and decays to quiet
- test: harmonograph.test.mjs :: Harmonograph: one note a lane a drawing, rising from x to y and from the inner pen out, from the clean pool
- test: harmonograph.test.mjs :: Pendulum Garden scores 100 on the calm bar over six drawings, under two and a half strikes a second
- test: harmonograph.test.mjs :: Pendulum Garden is pinned: its first drawing never changes
- test: harmonograph.test.mjs :: Harmonograph: the drawing cache is bounded
- test: harmonograph.test.mjs :: Harmonograph: parts mute, solo and change sound without moving any note; pens past the count and the bass pen off are silent
- test: harmonograph.test.mjs :: Harmonograph scenes validate, round-trip through a backup and keep their own voices
- test: harmonograph.test.mjs :: Harmonograph in Layers: one row, its pens as child rows with solo and mute
- test: harmonograph.test.mjs :: Shuffle options read a Harmonograph: it lends no rhythm, and Keep sound and Keep look still work
- test: harmonograph.test.mjs :: Harmonograph: every harmony walk plays in its own chords and keeps the calm bar

### HARMONOGRAPH-ARRANGEMENT · Harmonograph in the editor
- where: desktop: scene rail, Harmonograph (Rosette) · phone: Scene panel · editor tabs Rhythm, Music, Parts and Visuals show the Harmonograph's own controls
- does: Makes the scene a Harmonograph, keeping its voices, pattern and conversation for later; the header counts down to the next swing and counts the drawings; the Layers row shows the pens drawing.
- guide: views.md
- test: studio.browser.mjs :: Harmonograph: choose it, play, see lines drawn and strikes, and it survives a reload
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Pendulum Garden
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Pendulum Garden
- test: studio.browser.mjs :: every guide step speaks of a Harmonograph's own controls

### HARMONOGRAPH-RHYTHM · Pens, Ratios, Figure turn, Strike at and Drawing period
- where: desktop: Rhythm (Harmonograph) · phone: Rhythm panel
- does: Pens sets how many pens draw (1 to 4), Ratios which musical ratios their pendulums swing (Fifths and fourths, Perfect, Thirds, Every ratio, Octaves, Fifths), Figure turn how far the figure turns each drawing (a detune of one pendulum), Strike at whether a pen strikes at its crossings of the centre lines or at its turns, and Drawing period the seconds of one drawing (one chord).
- guide: views.md
- find: Pens | Ratios | Figure turn | Strike at | Drawing period
- test: harmonograph.test.mjs :: Harmonograph: strike times equal brute-force sampled crossings and turns
- test: harmonograph.test.mjs :: Harmonograph: drawing boundaries are exact: one chord a drawing, strikes before the quiet, bass and bed at each swing
- test: studio.browser.mjs :: Harmonograph: its controls change the drawing and the strikes, and Find a tool knows them

### HARMONOGRAPH-SOUND · Bass pen and Pen register
- where: desktop: Music (Harmonograph sound) · phone: Music panel
- does: Bass pen turns on a slow pendulum that strikes the chord's bass at each of its six turns a drawing; Pen register sets the range the pens ring in.
- guide: views.md
- find: Bass pen | Pen register
- test: harmonograph.test.mjs :: Harmonograph: parts mute, solo and change sound without moving any note; pens past the count and the bass pen off are silent
- test: harmonograph.test.mjs :: Harmonograph: one note a lane a drawing, rising from x to y and from the inner pen out, from the clean pool
- test: studio.browser.mjs :: Harmonograph: its controls change the drawing and the strikes, and Find a tool knows them

### HARMONOGRAPH-PARTS · Harmonograph pens and parts
- where: desktop: Parts (Harmonograph), and the pens as rows under the layer in Layers · phone: Parts panel and Scene panel
- does: Each part (four pens, the bass pen, the bed) has its own instrument, level and pan, and can be soloed, muted or reset; Part instrument, Solo, Mute, Clear solos, Volume and Stereo pan act on the chosen part. In Layers the layer is one row and its pens are child rows with S and M.
- guide: parts.md
- find: Harmonograph part | Reset pen
- test: harmonograph.test.mjs :: Harmonograph: parts mute, solo and change sound without moving any note; pens past the count and the bass pen off are silent
- test: harmonograph.test.mjs :: Harmonograph in Layers: one row, its pens as child rows with solo and mute
- test: studio.browser.mjs :: Harmonograph: its controls change the drawing and the strikes, and Find a tool knows them

### HARMONOGRAPH-VIEW · The Harmonograph view
- where: desktop: stage, and Visuals (Harmonograph view) · phone: stage and Visuals panel
- does: Draws each pen's line, fine and luminous, fading with age (Line fade: Short, Long, Whole drawing) at its Line width; Symmetry draws 2, 3 or 6 rotated copies; Show rig shows each pen's two pendulums and the bass pen at the foot of the stage. A strike rings at the pen and lights the centre line it crossed; two pens striking together bloom. Cue lead closes a ring where each pen will strike next, Pitch layout puts the low pens inside or outside, Chains joins the pen tips, Links joins pens that strike together, Trail holds the strike rings, Bloom lights the tips.
- guide: views.md
- find: Show rig | Line fade | Line width | Symmetry
- test: harmonograph.test.mjs :: Harmonograph: Symmetry’s sheet is drawn over the frames before it shows, and a seek draws the same one
- test: studio.browser.mjs :: Harmonograph: choose it, play, see lines drawn and strikes, and it survives a reload
- test: studio.browser.mjs :: Harmonograph: its controls change the drawing and the strikes, and Find a tool knows them

### PIECES · Pieces scenes: variations over a ground, a piece as written, or played live
- where: engine: a scene kind of its own (`score.piece`; piece.ts, pieces.ts), drawn by the Pieces views
- does: Slow piano music after public-domain works (docs/plans/pieces.md). A piece is a note score (version 1: notes with beat, length, pitch, velocity and part, a tempo map baked into steady beats, and its chords); one pass is the scene's cycle and repeats. Variations: up to four voices sing over the repeating ground, one chord tone each per chord, rising from voice 1, the lowest fastest, a whole number of notes a pass, so all meet at its downbeat; none in the first statement, then one by one and back. Play: the notes as written. Perform: the keys of a MIDI keyboard drive the stage (the sustain pedal holds them), with the ground under them or not. Built-in works: Ground in G minor (after Handel's Passacaglia), Broken Chords in C and Prelude in C bars 1–19 (after Bach's BWV 846), Slow Waltz in D (after Satie's Gymnopédie No. 1), each labelled "after" until checked against an edition. Presets: Ground in G Minor, Broken Chords in C, Prelude in C. Seekable and exact; a written length sets each note's gate, so MIDI out holds it that long. In Feel, Density sets Variation voices and Drift is off.
- guide: pieces.md
- test: pieces.test.mjs :: Pieces: a ground is one pass, and every variation voice strikes a whole number of times a pass, so all meet at its downbeat
- test: pieces.test.mjs :: Pieces: variation voices take one chord tone each per chord, rising from voice 1, within their register
- test: pieces.test.mjs :: Pieces: bass-led, with the ground's bass on every chord's downbeat, the root or the written bass
- test: pieces.test.mjs :: Pieces: what plays is computed from the beat alone, so any window partition hears the same strikes
- test: pieces.test.mjs :: Pieces: the presets meet the calm bar over seven minutes but for the works' own chord a bar
- test: pieces.test.mjs :: Pieces: Ground in G Minor is the descending-fifths ground, a chord a bar; Prelude in C bars 1–19 in the 1-2-3-4-5-3-4-5 figure
- test: pieces.test.mjs :: Pieces: Ground in G Minor is pinned: its first three passes never change
- test: pieces.test.mjs :: Phrasing: phrases swell and ease at their ends, and every phrase still starts on its beat
- test: pieces.test.mjs :: Pedal: held through each harmony and lifted just after the next, it joins what was struck and blurs nothing
- test: pieces.test.mjs :: Pedal in a score that has none: it changes with the bass and wherever two notes would blur
- test: pieces.test.mjs :: A piece saved before the Grand Piano, the pedal, phrasing and the Lake keeps its own sound and look
- test: pieces.test.mjs :: Pieces: a written length becomes the gate, so MIDI out holds each note for its length
- test: pieces.test.mjs :: Pieces: a tempo map is baked into steady beats at the first tempo
- test: pieces.test.mjs :: Feel in a piece: Density sets Variation voices, Drift is off
- test: pieces.test.mjs :: Pieces: the cache is bounded, and keys stay apart

### PIECES-ARRANGEMENT · Pieces in the editor
- where: desktop: scene rail, Pieces (Wheel) · phone: Scene panel · editor tabs Rhythm, Music, Parts and Visuals show the piece's own controls
- does: Makes the scene a piece, keeping its voices, pattern, conversation or harmonograph for later; the header counts down to the next ground (Starts again when played as written) and counts the variations; on the timeline each ground's downbeat is the full alignment, and Previous and Next alignment step chord by chord (a bar of the ground, or of the piece). A piece listens to a connected MIDI keyboard as soon as it opens.
- guide: pieces.md
- test: studio.browser.mjs :: Pieces: choose it, play, see the Lake draw, and it survives a reload
- test: pieces.test.mjs :: Pieces on the timeline: a ground's downbeat is the full alignment, and Previous and Next step chord by chord
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Ground in G Minor
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Ground in G Minor
- test: studio.browser.mjs :: every guide step speaks of a piece's own controls

### PIECES-RHYTHM · Piece, Piece path, Open MIDI file, Piece tempo and the variations
- where: desktop: Rhythm (Pieces) · phone: Rhythm panel
- does: Piece chooses the work (it brings its key, tempo and chords) or one of sixteen public-domain scores as written (Satie's Gymnopédies 1–3 and Gnossienne No. 1, Beethoven's Moonlight first movement, Handel's Passacaille, Chopin's Waltz in A minor, Bach's Prelude in C, Chopin's Preludes Op. 28 Nos. 4, 6, 15 and 20, Schumann's Träumerei, Liszt's Consolation No. 3, Beethoven's Pathétique Adagio, Tchaikovsky's January; sources in docs/pieces/SOURCES.md), loaded when chosen and kept in the scene; Piece path chooses Variations, Play as written or Perform; Open MIDI file reads a standard MIDI file (type 0 or 1) on this device, nothing uploaded, and plays it as written (the lower track is the left hand; tempo changes and the sustain pedal are kept; up to 20000 notes); a file or score's chords are read from its notes a bar at a time, so Variations can sing over it, and the sustained bass and pad rest under it; Piece tempo sets its BPM; Variation voices (0–4), Variation rhythm (notes every two bars per voice) and New variations (another seed: other chord tones and fast variations, the same ground) shape the variations. Rounds chooses how the variations grow: Voices take turns (default), or Grow and return, an arc of five rounds: the tune begins alone; the bass, the inner notes and the voices join one by one; the middle round is the fullest, its voices twice as fast; then all leave in reverse until the tune is alone (`piece.rounds`).
- guide: pieces.md
- find: Piece | Piece path | Open MIDI file | Piece tempo | Variation voices | Variation rhythm | Rounds | New variations
- disabled: Rounds => Shown disabled unless Piece path is Variations.
- test: pieces.test.mjs :: Grow and return: the tune alone, every part in the middle round, and the tune alone again, the same after a seek
- test: pieces.test.mjs :: MIDI file import: a type 1 file reads as a piece, hands split by track, tempo and meter kept, pedal held
- test: pieces.test.mjs :: MIDI file import: the sustain pedal holds released notes until it lifts
- test: pieces.test.mjs :: Pieces: New variations (seed) changes the variations, never the ground
- test: pieces.test.mjs :: Public-domain scores: every one is listed with its source, validates as a piece, and has a sane range, tempo and length
- test: pieces.test.mjs :: Public-domain scores: bar counts of the editions (Bach 35, Chopin No. 20 13 and No. 15 89, Träumerei 24 and a pickup)
- test: pieces.test.mjs :: Prelude in C's bars 1–19 are note for note the public-domain edition's
- test: pieces.test.mjs :: Chords read from a score, a bar at a time, let variation voices sing over it
- test: studio.browser.mjs :: Pieces: its controls change the music and the drawing, a MIDI file opens, and the keyboard draws live

### PIECES-RECORD · Record what I play, Take, Keep as piece and Export MIDI file
- where: desktop: Rhythm (Your recording) · phone: Rhythm panel
- does: Records the MIDI keyboard on any Piece path, whichever editor is open, until Stop recording, 20 minutes or 20000 notes (it says when it stops there), or the scene is no longer a piece. Timing is kept exactly: beats are counted at the tempo heard, from the first key, or in the piece's bars while it plays; the pedal is kept as played, beside how long each key was held. Every take stays under Take until the page closes, and closing asks first while one is neither kept nor exported. Keep as piece makes the take the scene's piece in one Undo step, at Speed 1× and Transpose As written, just as Open MIDI file would open its export; Export MIDI file saves it. A take with no notes changes nothing.
- guide: pieces.md
- find: Record what I play | Take | Keep as piece | Export MIDI file
- test: pieces.test.mjs :: Recording what is played: a take keeps every note past the stage's cap, and kept or exported it plays as it was played
- test: pieces.test.mjs :: Recording what is played: the pedal is kept as the foot played it, and holds the notes again
- test: pieces.test.mjs :: Recording what is played: a take in time with the piece starts in its bar, an empty one is not kept, and a full one says so
- test: studio.browser.mjs :: Pieces: a recorded performance becomes the piece in one Undo step, exports as a MIDI file, and held chords are named
### PIECES-SOUND · Variation register, Pedal, Phrasing, Accompaniment and Your playing
- where: desktop: Music (Piece sound) · phone: Music panel
- does: Variation register sets the range the variation voices sing in. Pedal is Off, Follow the harmony (down through each chord, up a moment after the next one is struck, down again) or, for a file or take that has one, As played; in a score that says nothing it changes at each new bass and at each note a step from one still ringing below E5; the strings it holds ring to the lift and the open strings around them answer softly (Grand Piano), Ped. on the stage shows it, and MIDI out sends the lengths it gives. Phrasing swells each phrase, leans on its sevenths and eases its last bar by up to a quarter (the piece's last by two fifths), every phrase still starting on its beat; the notes never change. A scene saved before either has neither. In Perform, Accompaniment lets the ground and its voices play under your keys, or rest. Your playing: keys from a MIDI keyboard sound here, or stay silent so Pianoteq or a DAW listening to the same keyboard plays them (the stage still draws them).
- guide: pieces.md
- find: Variation register | Pedal | Phrasing | Accompaniment | Your playing
- disabled: Accompaniment => Shown disabled unless Piece path is Perform; the line under it says so.
- test: pieces.test.mjs :: Pieces: parts mute, solo and change sound without moving any note; voices past Variation voices and Play's voices are silent
- test: studio.browser.mjs :: Pieces: its controls change the music and the drawing, a MIDI file opens, and the keyboard draws live

### PIECES-PARTS · Piece parts
- where: desktop: Parts (Pieces), and the parts as rows under the layer in Layers · phone: Parts panel and Scene panel
- does: Each part (Bass, Inner, Melody, Voice 1–4) has its own instrument, level and pan, and can be soloed, muted or reset; Part instrument, Solo, Mute, Clear solos, Volume and Stereo pan act on the chosen part. In Layers the layer is one row ("Pieces · 3 variation voices") and its parts (the voices that sing) are child rows with S and M; Every sound in this scene lists a row per part, and Use as instrument sets every part to Inherit.
- guide: pieces.md
- find: Piece part | Reset piece part
- test: pieces.test.mjs :: Pieces: parts mute, solo and change sound without moving any note; voices past Variation voices and Play's voices are silent
- test: pieces.test.mjs :: Pieces in Layers and the sound panels: a row per part, each with its own sound
- test: studio.browser.mjs :: Pieces: its controls change the music and the drawing, a MIDI file opens, and the keyboard draws live

### PIECES-VIEW · Lake, Snowfall, Score wheel, Ground clock, Timeline, Plate and Seeds
- where: desktop: stage, and Visuals (Piece drawing) · phone: stage and Visuals panel
- does: Lake (the built-in pieces, and a scene that becomes a piece): a night lake in depth. Each note is a light coming down its own path to its own place on the water, low notes left, brightening all the way, and lands on its beat as the brightest thing on the stage. It leaves a ripple, a pool of light for as long as the pedal holds it, and a rise in the hills across the lake: a bar is a ridge, and each new bar pushes the last ones back into the mist. The sky takes the colour of the harmony (a step round the circle of fifths is a step from blue to violet or green), and a moon crosses once a pass. Bass currents at 0 stops its slow drift. Moved, resized or over other shapes, it is a round window. Snowfall (Silent Night; `snowfall.ts`): each note is a snowflake that drifts to its place on the ground and settles on its beat, the same flake for the same note, the tune in gold. A star stands over them and grows with the number of parts that sing; a thread joins it to each note as it lands, and a line joins the notes of one harmony. Below, five rounds of the piece are five furrows, with a line across them for now: the tune makes the same marks in each, so what changes between rounds can be seen. It shows no Ped. mark. Score wheel: a spiral piano roll, one turn a ground (or a bar of a piece played as written), pitch as the radius (Pitch layout can put high notes inside); notes are arcs that light as they sound and sink inward, so the repetitions stack like tree rings; the rest of the turn waits faintly ahead of a gold hand, and a gold ring opens at each ground's downbeat. Ground clock: the circle of fifths with the bass as a gold hand stepping chord to chord along the ground's path, and each variation voice a ring whose dot goes round once a ground. Timeline: a piano roll past a gold playhead. Plate: each sounding note rings one mode of the Individual-voices plate, low notes the simple ones, for as long as it is held (at least 2.5 s), so a chord makes one figure; it blooms at each ground's downbeat. Seeds: each note drops the next seed of a golden spiral in its part's colour; a head holds whole passes (one breath of the variations, at least 89 notes and at most 3000 seeds), then fades as the next begins. Keys played live are drawn in white on every view, on Seeds as petals round the rim. Name held chords (on in Perform unless switched off) writes the chord sounding under your hands and pedal, such as Dm7/F (Transpose moves the scene, not your keys, so never the name); notes that spell no known chord show nothing. Rings shown sets how many past turns stay.
- guide: pieces.md
- find: Piece view | Name held chords | Rings shown
- test: pieces.test.mjs :: Snowfall: the same picture after a seek, nothing undefined, less to draw in Light, and the tune marks the same places in every round
- test: pieces.test.mjs :: Lake: the same picture after a seek, nothing undefined, less to draw in Light, and every place on the water stays put
- test: pieces.test.mjs :: Held chords are named exactly or not at all, once the keys settle, and never flicker
- test: studio.browser.mjs :: Pieces: a recorded performance becomes the piece in one Undo step, exports as a MIDI file, and held chords are named
- test: pieces.test.mjs :: Pieces on Seeds: a head is whole passes, a seed a note in time order, whole as it comes round, and the same after a seek
- test: pieces.test.mjs :: Pieces on Plate: each sounding note and each key held rings a mode, higher notes more intricate, and drawing changes no sound
- test: studio.browser.mjs :: Pieces: choose it, play, see the Lake draw, and it survives a reload
- test: studio.browser.mjs :: Pieces: its controls change the music and the drawing, a MIDI file opens, and the keyboard draws live

### CLASSICAL-PIANO · Classical piano in the scene menu
- where: desktop: scene rail, Open a scene · phone: Scene panel
- does: Sixteen public-domain piano pieces as finished scenes, in a group of their own between the built-in scenes and Christmas, each named by composer and title ([notes](compositions/classical.md)): Bach's Prelude in C, Handel's Passacaille (a theme and fifteen variations), Beethoven's Moonlight (first movement) and Pathétique Adagio, Chopin's Waltz in A minor and Preludes Op. 28 Nos. 4, 6, 15 and 20, Schumann's Träumerei, Liszt's Consolation No. 3, Tchaikovsky's January, and Satie's Gymnopédies 1 to 3 and Gnossienne No. 1. Each plays as written on the Grand Piano with its own view, colours, tempo and story. The list loads after the first drawing and a score when its scene opens, offline too. A scene's address is its title (`?p=gnossienne-no-1`). Shuffle, New scene, Randomize, Previous and Next leave them out, and the portable player does not carry them. The same scores are in Rhythm → Piece ([sources](pieces/SOURCES.md)).
- guide: scene-library.md
- test: classical.test.mjs :: Classical piano: every public-domain score is a finished scene on the Grand Piano, with views and colours that differ
- test: classical.test.mjs :: Classical piano stays out of the built-ins and of New scene, and no name or address is used twice
- test: classical.test.mjs :: A classical scene has a short address, which opens once its notes are here
- test: classical.test.mjs :: Moonlight: 69 bars, twelve triplets over the bass, the song on G♯ at bar 5, and the last chord
- test: classical.test.mjs :: Gnossienne No. 1: 81 groups of four beats over three bass notes, its grace notes before the beat
- test: classical.test.mjs :: Waltz in A minor: 57 bars, 81 with the repeats, a pickup, and the autograph’s chords where copies disagree
- test: classical.test.mjs :: Passacaille: a theme and fifteen variations of four bars, each played twice, over one bass
- test: classical.test.mjs :: Find a tool knows the classical scenes by composer and title
- test: studio.browser.mjs :: Classical piano: a group of the main menu opens a finished scene that plays, tells its story, keeps a short address and reopens from it
- test: mobile.browser.mjs :: phone: Classical piano is a group of the Scene menu, and a piece opens and plays from it

### PRESET-MENU · Composition menu and built-in scenes
- where: desktop: scene rail, Open a scene · phone: Scene panel
- does: Opens one of the forty-seven built-in scenes (Slow Parting, after Low Tide, is a pendulum wave of thirteen slow enough to follow, twelve minutes from one line to one line) or one of your own (★, listed first under Your saved scenes); Three Choirs opens first when nothing is stored. The newest are six under **Christmas**, last in the list ([notes](compositions/christmas.md)): Silent Night and Greensleeves (Pieces), Shchedryk (Pendulums), Veni Emmanuel (Orbits), In the Bleak Midwinter (Plate) and Star over Bethlehem (Orrery). Before them come three Pieces (Ground in G Minor, Broken Chords in C and Prelude in C), after Three Choirs, Cloister and Fountain (Repeating groups with Copies part: 60, 60 and 64 notes; a circle that opens, a square court, and high notes in the middle falling outward), Daybreak (Orrery with Unfold beginning with half: bass, piano and harp, then glass and celesta with a new chord each, up to seventeen voices, over 5 min 20 s), Evensong (Ringing: Plain Bob on eight bells, 112 rows in eight minutes, a chord a lead), Mediant (Farey: twenty-two voices on 23 to 2 turns, each fraction of the cycle sounded once), Corner to Corner (Billiards: ten balls at 2:3 on 10 down to 1 circuits) and Carom (Billiards: eight balls at 3:4 and 2:5 over a Drawbar Organ), Silk (Moiré: thirteen voices on 20 down to 8 turns over a Drawbar Organ, six of them turning ring gratings) and Rosette (Moiré with Spokes: one wave of twelve notes, Harp, Vibraphone and Celesta, on 26 down to 9 turns), Venus Rose (Orrery: Mercury, Venus and Earth at 33, 13 and 8 turns and nine voices that share their five-fold symmetry, over a bass that strikes at each conjunction, the pentagram of Venus), Resonant Chain (Orrery: the seven planets of TRAPPIST-1 at 24, 15, 9, 6, 4, 3 and 2 turns, and three voices that begin the chain again), Rose Window (Epicycles, 9 arms drawing a six-fold rose once a minute) and Mandala (Epicycles, 12 golden arms drawing an eight-fold mandala over five minutes), Sunflower (Seeds with Seed spirals, 12 voices on every Fibonacci number from 3 to 89 and four Lucas numbers), Singing Sand (Plate, 17 voices), Pendulum Garden (a Harmonograph), Between the Words (a Conversation) and Many Voices, One Breath (Spokes, 48 voices).
- guide: scenes.md
- find: Composition
- controls: Preset
- test: engine.test.mjs :: every preset converges at the specified beat
- test: musicality.test.mjs :: presets: the calm bar, or a known issue that has not got worse
- test: studio.browser.mjs :: navigation remains available when moving between compositions
- test: studio.browser.mjs :: someone new meets Three Choirs, playing from the first press; a stored scene opens itself
- test: many-voices-one-breath.test.mjs :: Many Voices, One Breath: a Spokes preset of 48 voices that fits a phone and saves as it is
- test: many-voices-one-breath.test.mjs :: Many Voices, One Breath: the breath conducts, a chord every ninth breath
- test: plate.test.mjs :: Singing Sand: a Plate preset of seventeen voices on consecutive turns that meets the calm bar and saves as it is
- test: seeds.test.mjs :: Sunflower: a Seeds preset on every Fibonacci number from 3 to 89 and their Lucas cousins that meets the calm bar and saves as it is
- test: billiards.test.mjs :: Corner to Corner and Carom: calm, bass-led, home once a cycle, and saved as they are
- test: orrery.test.mjs :: Venus Rose and Resonant Chain: Orrery pieces on real orbital ratios that meet the calm bar and save as they are
- test: orrery.test.mjs :: the weave closes at the full alignment: Venus and Earth draw a five-fold rose and a pentagram
- test: unfold.test.mjs :: Daybreak: bass, piano and harp first, then a group with each new chord in one proportion, calm with and without Unfold
- test: parting.test.mjs :: Three Choirs, Cloister and Fountain: sixty notes, one pitch each, calm, and back as one
- test: ringing.test.mjs :: Evensong: a hundred and twelve rows, one strike at a time, no row twice, through quantize and swing, round exactly with the cycle
- test: farey.test.mjs :: Mediant sounds each fraction once: voice n plays φ(n) times, in the order of the Farey sequence, and reads the same backwards
- test: moire.test.mjs :: Silk and Rosette: Moiré pieces that meet the calm bar and save as they are
- test: epicycles.test.mjs :: Rose Window and Mandala: Epicycles presets whose figures have six- and eight-fold symmetry, meet the calm bar and save as they are
- test: pieces.test.mjs :: Pieces: three presets after public-domain works, appended after Mandala, that validate and recall
- test: many-voices-one-breath.test.mjs :: Many Voices, One Breath: six arms of one run start and end as one star, each strike rolling round the arms
- test: many-voices-one-breath.test.mjs :: Many Voices, One Breath scores 100 on the calm bar over its whole cycle
- test: christmas.test.mjs :: Christmas scenes: six, last in the list, valid, twelve or more notes each, and only the pieces’ chord pace misses the calm bar
- test: christmas.test.mjs :: the tunes begin as people sing them
- test: christmas.test.mjs :: Veni Emmanuel: two choirs sing the whole tune, 8 times against 7, parting and meeting once a cycle
- test: christmas.test.mjs :: In the Bleak Midwinter: the tune plays alone, then in sixths, and rests between
- test: christmas.test.mjs :: Shchedryk: every set of three rings the four-note figure, two against three
- test: christmas.test.mjs :: Star over Bethlehem: the chord changes as the star reaches each of six stations, and nowhere else
- test: christmas.test.mjs :: the two grounds carry their whole tune in the melody part

### UNDO · Undo and Redo
- where: desktop and phone: header ↶ ↷, Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z
- does: Steps back and forward through the last 50 edits; a drag is one step from press to lift, even if a key is pressed during it.
- guide: getting-started.md
- find: Undo | Redo
- test: studio.browser.mjs :: shape handles, editable points, repetition and layer order survive undo and reload
- test: studio.browser.mjs :: a Feel drag is one undo step, and dragging back to where it started leaves the scene identical
- test: mobile.browser.mjs :: phone: a dial drag stays one undo step when a key is pressed during it

### SHORTCUTS · Keyboard shortcuts
- where: desktop: Space, R, M, Z, F, Shift+D, [, ], Escape, / (listed in the Guide's first and last steps)
- does: Play/pause, restart, mute, Zen, fullscreen, Randomize (Shift+D; D alone until 2026-12-22, so one stray key never replaces the scene), hide or show the scene rail ([) and the editor (]), exit, and focus Find a tool. Escape leaves one thing at a time: drawing or Zen, then whatever is open on top (a tip, Shuffle options, the recorder, the Library), then New scene (as Cancel), then the ⋯ tools; never while typing in a field.
- guide: shortcuts.md
- test: studio.browser.mjs :: guide resets, shortcuts and help remain usable on desktop
- test: studio.browser.mjs :: finder opens advanced controls and explains inactive options without changing a scene
- test: studio.browser.mjs :: New scene: Escape cancels as Cancel does and Forward returns to it, but Escape in Find a tool or a text field does not
- test: studio.browser.mjs :: Randomize draws a scene from every tab, keeps the volume, survives reload, goes Back, and its link reopens it

### HELP-TIPS · Help tips
- where: desktop: hover a control, focus it with the keyboard, or click its ? · phone: tap a ? or long-press a button
- does: Explains each control in a tooltip; Escape hides it. A mouse click shows no tip for the control it focuses, and no hover tip until the pointer moves, so tips never cover the controls under a click. A drag (the timeline, a dial) shows none while the button is held. A ? hovered or pressed before the tips have loaded explains itself once they arrive.
- guide: getting-started.md
- test: studio.browser.mjs :: a click shows no tip over the controls under it; the ?, keyboard focus and hover still explain
- test: studio.browser.mjs :: dragging the timeline keeps its tip away; hovering it again explains it
- test: studio.browser.mjs :: guide resets, shortcuts and help remain usable on desktop
- test: mobile.browser.mjs :: double tap enters Zen, Exit Zen is visible on touch, and tooltips open from the ? or a long press
- test: features.test.mjs :: every Find a tool entry has a Help tip
- test: studio.browser.mjs :: Enter in Find a tool and a hovered ? work before their parts arrive

### GUIDE · Studio guide
- where: desktop: header Guide · phone: ⋯ → Guide; the card is one sticky line at the top of the panel (step, title, Skip, Back, Continue) so the controls it names stay in view, and a tap on the title unfolds the text, which scrolls with the panel
- does: A seventeen-step tour in this order, each step one or two short sentences: play and Feel, pace, Shuffle, Randomize and New scene, solo a part in Parts, views (Plate, Spokes, Chains, Detail), strike points and View rhythm, Start, patterns, chords with ▶, Every sound in this scene and the Sound designer, bass voices, Harmony walk, the mix, Space & depth and MIDI, Conversation and Harmonograph, Layers and Edit shapes, Favorite and Share, Find a tool. Each step opens its tab (and the scene rail when it names it), with its own wording for Repeating groups, a Conversation, a Harmonograph and phones; Skip, Back, Continue, Finish; remembers the step.
- guide: getting-started.md
- find: Guide
- controls: Continue | Skip | Finish
- test: studio.browser.mjs :: guide resets, shortcuts and help remain usable on desktop
- test: studio.browser.mjs :: the guide opens the layer tools it describes in a grouped scene
- test: studio.browser.mjs :: every guide step opens the tab and panel of the controls it names, for voices, groups and a Conversation
- test: studio.browser.mjs :: every guide step speaks of a Harmonograph's own controls
- test: mobile.browser.mjs :: the guide names the Scene panel for shapes on a phone
- test: mobile.browser.mjs :: phone: the guide is one line at the top of the panel, Continue is never covered, and a tap unfolds it

### MANUAL · The manual
- where: on GitHub: README.md at the repository root is the front page, docs/guide its pages, docs/screenshots its pictures
- does: Teaches the app page by page, in reading order, with small pictures that open full size. Every feature here names its page on a guide: line.
- guide: getting-started.md
- test: manual.test.mjs :: manual: every relative link, anchor and picture resolves
- test: manual.test.mjs :: manual: README.md lists every page once, and each page leads back, to the one before and to the next
- test: manual.test.mjs :: manual: every picture is used, small, sized on the page and described
- test: manual.test.mjs :: manual: every feature in docs/FEATURES.md names the guide page that covers it

## Transport and playback

### TRANSPORT · Play, Pause, Restart, Mute
- where: desktop and phone: under the stage
- does: Starts and pauses audio, restarts the cycle (at the scene's Start: the beginning, Together or Apart), mutes output; reports audio that does not start.
- guide: getting-started.md
- find: Play | Restart | Mute all
- tip: Mute all => Mute
- controls: Pause | Unmute
- test: studio.browser.mjs :: guide resets, shortcuts and help remain usable on desktop
- test: mobile.browser.mjs :: Play reports audio that does not start, and the next tap starts it
- test: start.test.mjs :: a Play whose audio never starts is reported, and the next Play uses a fresh context

### PREV-NEXT · Previous and Next composition
- where: desktop and phone: ‹ and › beside Play
- does: Steps through the built-in and saved compositions.
- guide: getting-started.md
- find: Previous composition | Next composition
- tip: Previous composition => Previous
- tip: Next composition => Next
- controls: Previous | Next
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

### SPEED · Playback speed
- where: desktop and phone: Speed above the stage (Slower, menu, Faster)
- does: Plays the whole scene from 1/256× to 32× while keeping every reunion; shows the cycle length.
- guide: getting-started.md
- find: Speed
- controls: Slower | Faster
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload
- test: studio.browser.mjs :: Discovery 76 shows its bass chord clock and counts down to its arms and next meeting
- test: recall.test.mjs :: accelerated playback scales strikes and chords and survives a backup

### TIMING-CORE · Exact alignments and countdowns
- where: desktop and phone: stage and stats (Full alignment or Arms return, Partial alignment, Playback BPM, Tonality)
- does: Voices make whole numbers of turns over a shared cycle and meet exactly; countdowns show the next full and partial alignment. Full alignment counts down to the next moment every voice is back at its starting point together; the line under it says how often that comes round ("every 00:48"), and, on desktop, when the chord progression takes longer, when rhythm and chords come round together ("with chords 03:12"). In a scene of several shapes it counts to when every shape is back at its start at once (hidden and muted shapes left out), or says "main shape" when they never meet within 64 returns. Voices with starting offsets (v5 rotated or mirrored bands) count down to Arms return, when every voice is back at its starting angle, and Partial alignment to the next pair striking together or back on a shared arm; the line under Partial alignment names who meets ("voices 2 & 5", or a count past three). The ? on each countdown opens its Help tip by hover, tap (anywhere on the countdown) or keyboard; the tip starts with the whole line under it, which a phone has no room for, and lists every voice that meets next. What each moment looks and sounds like in each view: [alignment.md](alignment.md).
- guide: getting-started.md
- controls: Full alignment | Arms return | Partial alignment
- test: alignment.test.mjs :: every Full alignment the stage counts to is a true meeting: each voice back at its start angle, across presets, views, triggers and Discovery
- test: alignment.test.mjs :: several shapes count to when every shape is back at its start, not the main shape alone
- test: simulation.test.mjs :: one virtual hour across 12 voices has no skipped or duplicate crossings
- test: engine.test.mjs :: live scheduler matches the analytical score over five minutes
- test: coincidence.test.mjs :: partial forecast lists all participating voices and skips full reunions
- test: journey.test.mjs :: Tidal Loom separates, partially aligns and returns to phase together
- test: coincidence.test.mjs :: rotated copies return as symmetric arms and meet at exact beats
- test: coincidence.test.mjs :: mirrored copies meet the bass and a doubled band realigns at halves
- test: coincidence.test.mjs :: Discovery 76 counts down to its arms and its next meeting
- test: coincidence.test.mjs :: scenes without starting offsets keep their alignment readouts
- test: studio.browser.mjs :: Discovery 76 shows its bass chord clock and counts down to its arms and next meeting
- test: mobile.browser.mjs :: phone: a tap on a countdown opens its tip with the whole line, and the keyboard reaches it

### TIME-TRAVEL · Timeline, Previous and Next alignment, Replay, Alignment glow
- where: desktop and phone: under the countdowns, above the transport (⏮, ↶10, the timeline, ⏭, ◎); a phone in portrait hides it while a panel is open, as it hides the countdowns; in landscape it stays under the stage, beside an open panel too · keys: ← and → step between alignments, Shift+← replays
- does: The timeline is this lap, from the last full alignment to the next, with a gold tick at each full alignment and a light tick at each partial alignment the countdown names (at most 48 a lap). Drag or tap it to move through the lap: the stage follows at once and notes are silent until it is let go, then play on from there with no burst of the notes passed over; arrow keys move 5 s, Page Up and Page Down step between ticks, Home and End go to the lap's ends. Previous alignment and Next alignment jump to the tick before or after the playhead (pressed within 1.5 s after one while playing, Previous goes to the one before), Replay goes back 10 s; all of them keep playing or stay paused, and never change the scene. In a Conversation, a Harmonograph, repeating groups or free timing they step between conversations, drawings, laps or cycles. Chords and the harmony walk follow the beat, so a jump hears the chord of that moment. Every view draws from the beat alone, so after a jump back the stage is exactly what playing to that moment shows, impacts and string shakes of the last six seconds included. Alignment glow (◎, off unless chosen, remembered on this device) draws a soft gold ring widening from the centre of the stage for three seconds after each full alignment. Time does not run backwards: see [alignment.md](alignment.md) for why.
- guide: getting-started.md
- find: Timeline | Previous alignment | Next alignment | Replay | Alignment glow
- test: alignment.test.mjs :: the timeline marks are the readout's own moments, and Previous and Next step through them
- test: alignment.test.mjs :: scrubbing holds the transport silent, then plays on from the place let go with no burst of skipped notes and the chord of that moment
- test: alignment.test.mjs :: a jump back draws the same frame as a fresh visit in every view, impacts included
- test: studio.browser.mjs :: the timeline scrubs, steps between alignments and replays, by pointer and keys, and the scene is unchanged
- test: mobile.browser.mjs :: phone: the timeline scrubs by touch without moving the panel, and its buttons are 44 px

### ZEN · Zen
- where: desktop: header Zen, Z, double-click the stage · phone: ⋯ → Zen, double-tap the stage
- does: Hides the panels and leaves only the stage. A faint gold glow rests at each side (at the bottom on a phone). A mouse move or one still tap brings up a small pill for a few seconds: the scene's name, Play and Exit Zen; the keyboard reaches it too. With a mouse, a glow opens its side: Zen ends with that panel open and the other as it was. A drag that starts on a glow or the pill moves the camera as usual. Exit Zen, Z or Escape returns to the panels as they were. Never in Clean output, a recording or Night.
- guide: look.md
- find: Zen
- controls: Exit Zen | Open Scene panel | Open Editor panel
- test: studio.browser.mjs :: Zen: the pill rests and wakes, a drag from an edge turns the camera, and an edge opens its side
- test: studio.browser.mjs :: guide resets, shortcuts and help remain usable on desktop
- test: mobile.browser.mjs :: double tap enters Zen, Exit Zen is visible on touch, and tooltips open from the ? or a long press

### FULLSCREEN · Fullscreen
- where: desktop: header ⛶, F · phone: ⋯ → ⛶
- does: Toggles browser fullscreen with Zen; falls back to Zen where fullscreen is unavailable.
- guide: look.md
- find: Fullscreen
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

## Feel

### FEEL-TAB · Feel tab first
- where: desktop: first editor tab · phone: first in the dock
- does: Feel opens for someone new; afterwards the last tab used is kept.
- guide: feel.md
- test: studio.browser.mjs :: Feel is the first tab, opens for someone new and keeps the tab chosen later
- test: mobile.browser.mjs :: phone: Feel is first in the dock, its dials drag by touch as one undo step, and moods fit

### RICHER · Richer and Simpler
- where: desktop and phone: the top of Feel
- does: Richer adds one level a press, up to five, and the line below names the next ("Next: five high notes on Celesta."). Individual voices take turns between a high group, a slow bass with its octave (only where there is none) and a middle group, on whole turns related to the scene's own and shaped to its view (whole circuits in Billiards, a second band in Ringing, arms that keep the symmetry in Epicycles); voices that were resting come back first. Repeating groups gain copies that part, notes and groups, and where that would be too many notes, copies or notes on a lap longer by as much, so the pace stays ("one more copy of every note, on a longer lap", as in Three Choirs); a Conversation canons, then rings; a Harmonograph pens; a piece variation voices. What already plays keeps its notes and strikes, the scene stays inside the calm bar and phones keep to 48 voices. Simpler takes the last level away and leaves other edits, so Richer then Simpler is the same scene. Levels travel with saved scenes and links. With nothing to add, the line says why.
- guide: feel.md
- find: Richer | Simpler
- test: richer.test.mjs :: every built-in scene climbs level by level: what plays stays, the calm bar holds, and Simpler walks back down exactly
- test: richer.test.mjs :: discoveries climb too, and phones keep their voice cap
- test: richer.test.mjs :: Simpler keeps edits made since, and resting voices come back before new ones
- test: richer.test.mjs :: with nothing to add, Richer says why
- test: richer.test.mjs :: a full pattern makes room: Three Choirs gains a fourth choir on a lap a third longer, at the same pace
- test: studio.browser.mjs :: Richer adds the level it names in one undo step, and Simpler takes it away
- test: mobile.browser.mjs :: phone: Richer and Simpler sit at the top of Feel and answer a tap

### FEEL-DIALS · Feel dials
- where: desktop and phone: Feel
- does: Pace, Density, Depth, Space, Warmth and Drift change the whole scene at once without touching turn counts or pitches; one drag is one undo step. In a Conversation Density sets Canons ("The voice and 2 of 3 canons") and in a Harmonograph Pens ("2 of 3 pens"), up to the scene as opened; Drift is off there with a note ("Drift has no meaning for rings that must agree." or "…for pendulums."). Feel never edits the hidden Individual-voices count or voices in these arrangements.
- guide: feel.md
- find: Pace | Density | Feel depth | Space | Warmth | Drift
- test: macros.test.mjs :: each dial writes only its own fields and never turn counts, pitches or instruments
- test: macros.test.mjs :: Density in a Conversation or a Harmonograph moves Canons or Pens, and never the hidden voices
- test: macros.test.mjs :: Drift is unavailable in a Conversation or a Harmonograph and writes nothing
- test: studio.browser.mjs :: Feel in a Conversation and a Harmonograph: Density sets Canons or Pens, Drift is off with a note
- test: studio.browser.mjs :: each Feel dial changes only its own settings in voices and patterns, and Undo restores it
- test: studio.browser.mjs :: Feel works on a stacked scene: Warmth reaches every shape and the rest stays on the main layer
- test: studio.browser.mjs :: Feel tips name its own dials, and Density offers to clear a solo it needs gone

### FEEL-MOODS · Mood chips and Sleep
- where: desktop and phone: Feel, below the dials
- does: Dawn, Night, Tide, Glass, Ember and Cathedral set Depth, Space and Warmth in one step; Sleep only calms.
- guide: feel.md
- find: Mood
- test: macros.test.mjs :: Sleep only ever calms a scene
- test: studio.browser.mjs :: mood chips apply in one step, show the mood once close, and Sleep only calms

## Shuffle and discoveries

### SHUFFLE · Shuffle
- where: desktop: header Shuffle · phone: ⋯ → Shuffle
- does: Builds a new scene from a random Discovery v8 number; the scene left is kept on Back.
- guide: shuffle.md
- controls: Shuffle
- test: studio.browser.mjs :: Shuffle builds a v8 discovery that survives reload, and Recall rebuilds v8, v7, v6, v5, v4, v3, v2 and v1 numbers
- test: shuffle.test.mjs :: plain Shuffle passes no options: the defaults build the same plain v8 number

### RANDOMIZE · Randomize
- where: desktop: header Randomize, beside Shuffle (Shift+D) · phone: ⋯ → Randomize
- does: Draws a scene by chance from a wider range than Shuffle (arrangement, rhythm, layers, music, mix, visuals, sometimes a second line). Every voice has a note of its own and a scene holds 12 to 72 voices or notes. Keeps the Master volume, keeps levels in safe bands, follows the Keep toggles of Shuffle options, and recalls and shares as Random #seed (?r=123456&rv=2). Random v1 numbers and links (rv=1) open as before; type "Random 123456 r1" in Open discovery for one without a link.
- guide: shuffle.md
- find: Randomize scene
- test: randomize.test.mjs :: 1000 seeds: every random scene is valid, recalls identically, keeps the volume, stays in the level bands and under the voice cap
- test: randomize.test.mjs :: the volume is never drawn: two volumes give the same scene but for the volume
- test: randomize.test.mjs :: views and paths are drawn evenly (1000 seeds): voices and patterns about half each, every view and path within 5 points of its share
- test: randomize.test.mjs :: random v1 is pinned: fixture seeds rebuild the same scenes forever
- test: randomize.test.mjs :: the phone cap (48) bounds every draw, is stored on the scene and its link, and rebuilds the same on a computer
- test: randomize.test.mjs :: the busiest draws stay near the density ceiling: no flood of strikes at 88 voices, shapes included
- test: randomize.test.mjs :: every random scene sounds in its first minute, nearly all within 20 seconds
- test: randomize.test.mjs :: a kept rhythm of 70 voices or more, on every trigger, stays near the ceiling and drops what it cannot hold
- test: randomize.test.mjs :: Keep key, sound, look and rhythm carry into the random scene, are stored on it, and recall exactly
- test: randomize.test.mjs :: Randomize follows Shuffle options’ Keep toggles, names what it could not keep, and every request builds
- test: randomize.test.mjs :: a random scene shares as ?r=…&rv=1, its link rebuilds it exactly, and bad random links are refused
- test: own-notes.test.mjs :: Randomize keeps the key, sound, look and rhythm, fits a phone, and an r1 or r2 number opens as typed
- test: randomize.test.mjs :: stored random options are checked: damaged ones are refused by Library and never reach the generator
- test: studio.browser.mjs :: Randomize draws a scene from every tab, keeps the volume, survives reload, goes Back, and its link reopens it
- test: studio.browser.mjs :: Randomize keeps what Shuffle options keep, says so, and a kept scene still shares exactly
- test: studio.browser.mjs :: random scenes of every view and path, 3D, three shapes and over 70 voices open from their links, show every tab and play
- test: mobile.browser.mjs :: phone: Randomize in the ⋯ tools draws a random scene by touch, keeps the volume and caps it at 48

### NEW-SCENE · New scene (guided creation)
- where: desktop: header New scene, beside Shuffle (behind ⋯ from 981 to 1359 px); the steps take the editor panel and the stage stays in view · phone: ⋯ → New scene, a bottom sheet above the dock with the stage above it
- does: Builds a scene in six steps, each changing the stage at once: how it moves (any of the views: Plate with Singing Sand's calm sound and look (a shorter ring, shimmer, no Links), Seeds with its spirals, Epicycles with nine arms and the whole figure, Orrery with clear rays, and Billiards, Farey and Ringing playing their View rhythm unless points are chosen; New scene from one of these starts on it; a path, Wheel for a piece, Iris for a Conversation or Rosette for a Harmonograph, Pendulum Garden's figure with the pens asked and a drawing a chord, 96 s, 72 s Lively or 150 s on a Long journey), voices and symmetry (voices or notes or rings or pens 1–4, groups 1–6, arms, a mirrored pair or octave copies, a ring family), how they meet (Calm, Lively or Long journey, Start, points per turn or lap), harmony (key, mood, a progression or a Harmony walk, a bass that changes the chords), sounds (melody, bass and pad families with ▶ quick listen; Drawbar organ, Low strings and Breath sub put a sustained bass voice over its own bed (Drawbar organ, Low strings, Sub bass), Space & depth presets Dry, Room, Hall, Shimmer, and Chord swell) and colour and light (palette, Movement, Backdrop, Chains, Copies share rings, 2D or 3D, a name). Movement, Backdrop and Chord swell left open are drawn as Shuffle draws them for a view or path; Wheel, Iris and Rosette keep their own. Wheel plays a piece in Ground in G Minor's sound: which one (a ground or figure, or a public-domain score, loaded when chosen), Variations or As written (Any keeps the piece's own way), 0–4 variation voices (left open: one to three, slow enough to stay calm), Variation rhythm and register, instrument families, space and palette; its pace, key and chords are the piece's own, and the choices that do not apply say so. A piece left open is drawn from the grounds and figures; Any motion never draws a piece. Built with Discovery v6's builders (engine/create.ts, steeredV6), so voices keep distinct, rising notes on whole-number turns; what is left open (Skip) is drawn, and calm choices are drawn calm. A Calm or Lively badge shows the calm bar. Each choice is one undo step; Cancel goes Back to the scene before; Finish (or any editor tab) keeps it as a normal scene, editable in every tab, with Favorite and Save as preset. It has no discovery number: Share sends the whole scene in its link, and offers Export backup when the link is very long.
- guide: shuffle.md
- find: New scene
- controls: Calm badge
- test: create.test.mjs :: New scene: a sampled grid of choices builds valid, deterministic scenes with no discovery number
- test: create.test.mjs :: New scene: calm choices meet the whole calm bar over the whole cycle, for every motion, walk, Conversation and Harmonograph
- test: create.test.mjs :: New scene: Rosette builds a Harmonograph with calm defaults: the pens asked, a drawing a chord, the pace sets its length
- test: create.test.mjs :: New scene: Wheel plays a piece: the one chosen or one drawn, with its own key, chords and pace, and every choice that applies
- test: studio.browser.mjs :: New scene: Wheel plays a piece, a public-domain score loads when chosen, and choices that do not apply say why
- test: create.test.mjs :: New scene: each choice shapes the scene: groups, symmetry, pace, start, points, harmony, bass, sounds, space and look
- test: create.test.mjs :: New scene: a later choice never moves an earlier one; a skipped step is drawn from the seed
- test: create.test.mjs :: New scene: Plate builds Individual voices on Plate with Singing Sand's calm defaults, and later steps lay over them
- test: create.test.mjs :: New scene: every view is offered, set as its built-in scene sets it, and strike points take the place of View rhythm
- test: studio.browser.mjs :: New scene: Ringing plays its own rhythm, and movement, background and chord swell are chosen there
- test: discovery-v6.test.mjs :: v6 numbers are pinned: a v6 number recalls the same scene forever
- test: studio.browser.mjs :: New scene: six steps change the stage, Finish keeps the scene through reload, Undo steps back a choice and Cancel restores the scene before
- test: studio.browser.mjs :: New scene: Rosette builds a Harmonograph, Pens sets its pens, the pace its drawing, and voice-only choices say why
- test: studio.browser.mjs :: New scene: Plate builds a Plate scene, and New scene from a Plate scene starts with Plate pressed
- test: mobile.browser.mjs :: phone: New scene in the ⋯ tools steps through by touch in a bottom sheet that keeps the stage in view and fits touch targets
- test: studio.browser.mjs :: New scene: Escape cancels as Cancel does and Forward returns to it, but Escape in Find a tool or a text field does not

### SHUFFLE-OPTIONS · Shuffle options
- where: desktop: ▾ beside Shuffle · phone: ⋯ → Options
- does: Steers every shuffle by mood, arrangement, a notes range and Keep key, sound, look or rhythm; kept in this browser and stored on the scene so its number rebuilds it.
- guide: shuffle.md
- find: Shuffle options | Shuffle mood | Arrangement | Notes range | Keep key | Keep sound | Keep look | Keep rhythm
- controls: Keep from this scene | Shuffle now | Close shuffle options | Fewest notes | Most notes | Reset options
- test: shuffle.test.mjs :: every option and Keep toggle is stored on the scene and recalls exactly
- test: studio.browser.mjs :: Shuffle options steer every shuffle, persist through reload, and a steered scene recalls exactly
- test: mobile.browser.mjs :: phone: Shuffle options, Back, Forward and Shuffled shape work by touch from the tools, and fit the screen
- test: studio.browser.mjs :: Find a tool reaches Shuffle options, scene Back and Shuffled shape

### STORY · About this scene
- where: the book button beside the scene's name; on desktop its one or two sentences are shown beside it, when the name leaves room (a discovery's number moves from the title to the tag to make some)
- does: Says why the scene exists, what to listen for and watch for, and two or three changes to try: each is one step of Undo, and a second press puts it back. The settings that make the scene what it is are worked out from its values, each with a button to its control. An edited built-in keeps its story, says it is your version and offers Back to the original. Discoveries, random and your own scenes are described from their settings. On desktop the panel sits left of the stage; on phones it is a panel like Scene. The transport, header and editor stay in use; Escape, × or a press on the stage closes it. The stories are in src/engine/stories.ts.
- guide: scenes.md
- find: About this scene
- controls: Back to the original | Close story
- test: stories.test.mjs :: every built-in scene has a story, and no story is left over
- test: stories.test.mjs :: stories say only what their scene holds: numbers, notes, and no claims
- test: stories.test.mjs :: what the stories claim beyond numbers holds in the score
- test: stories.test.mjs :: every setting and suggestion in a story opens a real control, and each suggestion can be tried and put back
- test: stories.test.mjs :: an edited built-in keeps its story and says it is yours; other scenes are described from their settings
- test: studio.browser.mjs :: About this scene tells its story beside the stage: try a change and put it back, open a setting, and keep playing
- test: mobile.browser.mjs :: phone: About this scene opens as a panel by touch, and a setting opens its control

### SHARE-LINK · Share, and the address bar
- where: header, beside Forward (desktop) or ⋯ (phone); the address bar
- does: Copies (or, on phones, shares) a link that opens the scene in any browser: ?p=low-tide for a built-in, ?d=69739&v=6 for a discovery (with o= for a steered one; without v it opens the v5 scene), ?r=123456&rv=1 for a random scene, and any other scene whole in #sv=1&s=…. The address bar always holds the same link, rewritten in place, so copying it shares the scene and a reload keeps it. A link opens over the last scene, which stays on Back, at the listener's own Master volume. Past 7,000 characters the note says some apps cut long links and points to Export backup. Links leave out the volume and the names of files opened from the device. Damaged, cut-short and newer links are refused with a reason.
- guide: sharing.md
- find: Share
- controls: Copy link
- test: share.test.mjs :: a plain discovery link round-trips and opens the same scene as Library
- test: share.test.mjs :: a steered shuffle carries its options and rebuilds exactly
- test: share.test.mjs :: a shuffle that keeps a v5 structure (starting angles and groups) shares and rebuilds exactly
- test: share.test.mjs :: an edited discovery links to the scene it came from and says so
- test: share.test.mjs :: built-in compositions share by name; other scenes have no link
- test: share.test.mjs :: bad, unknown and oversize links are refused with a reason
- test: share.test.mjs :: options that the score validator refuses never reach a generator
- test: share.test.mjs :: cleaning the address removes only share parameters
- test: share.test.mjs :: the latest version is the newest generator, and every version has a label
- test: scene-link.test.mjs :: the deflate codec reads and writes standard deflate-raw, as zlib does
- test: scene-link.test.mjs :: the deflate codec reads what CompressionStream writes
- test: scene-link.test.mjs :: a whole scene round-trips: presets, edits, Randomize, New scene, Conversation, Harmonograph and user sounds
- test: scene-link.test.mjs :: link lengths stay well under the limit for real scenes; a scene too long for a link goes by backup
- test: scene-link.test.mjs :: unedited discoveries, random scenes and presets keep their short links
- test: scene-link.test.mjs :: a damaged, cut short, oversize or newer whole-scene link is refused with a reason
- test: scene-link.test.mjs :: pasted whole-scene links open from Open discovery, and the address is cleaned of them
- test: scene-link.test.mjs :: a pinned sv=1 link keeps opening the identical scene
- test: share.test.mjs :: a short composition link keeps opening its scene, in the new form and the old
- test: share.test.mjs :: the address holds the open scene, shortest form first, beside the page’s own parameters
- test: share.test.mjs :: a link leaves out the volume and the names of files opened from this device
- test: studio.browser.mjs :: a discovery link opens that exact scene, stays in the address and keeps the last scene on Back
- test: studio.browser.mjs :: the address follows the open scene without adding history, a reload keeps even the newest edit, and a link never loses the last scene
- test: studio.browser.mjs :: Share copies a link that opens the same discovery in another browser; edits and presets are handled
- test: studio.browser.mjs :: an edited Low Tide shares whole: another browser opens the identical scene with its sounds at its own volume; a damaged link says so
- test: mobile.browser.mjs :: phone: a shared link opens its scene over the last one, and Share uses the share sheet

### OPEN-DISCOVERY · Open discovery #
- where: desktop: top of Library · phone: Scene panel → Library
- does: Opens a discovery by number and version (newest by default), a random scene typed as Random 123456, or a pasted share link — the way to open a shared number inside the installed app.
- guide: scenes.md
- find: Open discovery
- controls: Open
- test: share.test.mjs :: typed numbers and pasted links open the same way
- test: studio.browser.mjs :: a bad link says why and keeps the last scene; Open discovery takes a number or a link

### SHUFFLE-LARGE · Shuffles past 30 notes
- where: desktop and phone: Shuffle options → Notes range (up to 88 on a computer, 48 on a phone)
- does: A notes range above 30 grows the shuffle with slower, quieter canons of its waves so large scenes stay calm; the number and options rebuild it exactly.
- guide: shuffle.md
- test: steered-voices.test.mjs :: steered past 30: exact recall, valid, and the count lands in the range (seeds 11, 222, 3333 and more)
- test: steered-voices.test.mjs :: requests up to 30 are untouched: no grown groups, no copies, and plain numbers keep their fixtures
- test: steered-voices.test.mjs :: a grown voices scene is the generated scene raised by withVoices, its added groups re-timed as slower canons
- test: steered-voices.test.mjs :: steered past 30, every mood × arrangement: the calm bar, no pad rubs, distinct notes in each group, register
- test: steered-voices.test.mjs :: grown patterns, 100 seeds × every mood at [50, 60], [60, 88] and [88, 88]: the whole calm bar
- test: steered-voices.test.mjs :: patterns grow by groups and copies within the table; with Any, a short phrase gives way to voices
- test: steered-voices.test.mjs :: Notes range reaches the device cap: 88 on a computer, 48 on a phone; requests are clamped, scenes recall anywhere

### SHUFFLE-MORE · More like this
- where: desktop and phone: Shuffle options
- does: A new number with the open scene's mood, arrangement, key and about its size. From a Conversation it gives another Conversation (the same ring family when Shuffle draws it, about as many rings, a nearby Agreement and canons); from a Harmonograph another Harmonograph (about as many pens, the same ratio set). These are options stored on the scene (conversation, harmonograph), so the number and options recall it exactly and its link carries them; older links and numbers are unchanged.
- guide: shuffle.md
- find: More like this
- test: shuffle.test.mjs :: More like this keeps the mood, arrangement, key and about the size
- test: shuffle.test.mjs :: More like this from a Conversation or a Harmonograph keeps the kind, calm, and recalls exactly from its number, options and link
- test: discovery-v7.test.mjs :: v7 More like this numbers are pinned: a Conversation or Harmonograph asked by kind recalls the same scene forever
- test: studio.browser.mjs :: More like this keeps the mood, arrangement, key and size of the open scene
- test: studio.browser.mjs :: More like this from Between the Words gives another Conversation that recalls from its link

### SHUFFLE-LAYER · Shuffled shape (was Add as layer)
- where: desktop and phone: Layers → Add shape
- does: Shuffles a lighter scene and stacks it as a quieter shape layer in the same key and chords; Undo removes it.
- guide: shuffle.md
- find: Shuffled shape
- test: shuffle.test.mjs :: Add as layer stacks a lighter, quieter shape that plays in the main scene's harmony
- test: studio.browser.mjs :: Shuffled shape stacks a quieter shuffled shape on the scene, plays, and Undo removes it

### SCENE-HISTORY · Back and Forward between scenes
- where: desktop: ← and → beside Shuffle · phone: ⋯ tools
- does: Returns opened scenes exactly as they were left, edits and undo steps included (about 30; the last five survive a reload).
- guide: scenes.md
- find: Back | Forward
- tip: Back => Back to previous scene
- tip: Forward => Forward to next scene
- test: shuffle.test.mjs :: history: Back and Forward return scenes as they were left; opening a scene drops Forward
- test: studio.browser.mjs :: Back and Forward return scenes as they were left, with their undo steps, and survive a reload

### DISCOVERY-RECALL · Discovery number recall
- where: Open discovery # at the top of Library (the one form since 2026-12-23)
- does: Rebuilds any discovery from its number and Version (v8 default, v7, v6, v5, v4, v3, v2, v1), optionally with the open scene's stored shuffle options.
- guide: scenes.md
- find: Discovery version | Recall options
- test: studio.browser.mjs :: Shuffle builds a v8 discovery that survives reload, and Recall rebuilds v8, v7, v6, v5, v4, v3, v2 and v1 numbers
- test: studio.browser.mjs :: finder opens the library at the discovery version
- test: discovery-v4.test.mjs :: v4 numbers are pinned: a v4 number recalls the same scene forever

### DISCOVERY-VERSIONS · Discovery generators v1 to v8
- where: engine (Shuffle and Recall)
- does: Each version's numbers recall identically forever; a new generator is a new version.
- guide: history.md
- test: discovery.test.mjs :: Discovery v1 numbers recall bit-for-bit identical scenes
- test: discovery.test.mjs :: Discovery v2 numbers are pinned, deterministic and independent of earlier calls
- test: discovery-v3.test.mjs :: v3 numbers are pinned: a v3 number recalls the same scene forever
- test: discovery-v4.test.mjs :: v4 numbers are pinned: a v4 number recalls the same scene forever
- test: discovery-v5.test.mjs :: v5 numbers are pinned: a v5 number recalls the same scene forever
- test: discovery-v5.test.mjs :: v5 is deterministic, Recall keeps it (Shuffle moved to v6), v4 still recalls as v4
- test: discovery-v6.test.mjs :: v6 numbers are pinned: a v6 number recalls the same scene forever
- test: discovery-v6.test.mjs :: v6 is deterministic, Recall keeps it, v5 and older still recall as before
- test: discovery-v7.test.mjs :: v7 numbers are pinned: a v7 number recalls the same scene forever
- test: discovery-v7.test.mjs :: v7 is deterministic, Recall keeps it (Shuffle moved to v8), v6 and older still recall as before
- test: own-notes.test.mjs :: v8 and r2 numbers are pinned and are what Shuffle and Randomize draw; older numbers recall as before

### DISCOVERY-V5 · Discovery v5: one structure, conducting bass, rising sweeps
- where: engine (Library and Open discovery recall v5; Shuffle used it before v6, and v6 builds Keep rhythm and notes ranges outside 12–40 the v5 way)
- does: Builds every voices scene from one run of consecutive turn counts, its bands rotations or rhythmic octaves of it that start evenly spaced or mirrored, low register inside to high outside; the slowest bass strikes on every chord change; each band's sweep rises; patterns' phrases rise; large scenes slow their voices instead of striking more.
- guide: history.md
- test: discovery-v5.test.mjs :: one structure: every band plays one run of consecutive turns, or twice it
- test: discovery-v5.test.mjs :: rotations start evenly spaced: strikes 1/c of a strike apart, drawn as a symmetric figure
- test: discovery-v5.test.mjs :: the bass conducts: every chord change is a strike of the slowest bass, and it sounds the new chord
- test: discovery-v5.test.mjs :: every sweep climbs: the first after the start and after each line-up, inside to outside
- test: discovery-v5.test.mjs :: notes range: counts stay in range up to 87, held near two strikes a second, calm and in register
- test: discovery-v5.test.mjs :: Keep rhythm from a v5 scene keeps its structure exactly where the new chords hold it; otherwise v4 groups that still rise
- test: discovery-v5.test.mjs :: patterns rise: each phrase starts on its lowest step
- test: musicality.test.mjs :: Shuffle v5, 200 seeds: the whole calm bar over the whole cycle, no pad rubs, neighbouring voices in the first minute
- test: musicality.test.mjs :: Shuffle v5 sweeps climb (100 seeds); v4 sweeps fell, kept for recall
- test: visual-layout.test.mjs :: every generated view is drawn: Orbits, Pendulums, Strings and every path
- test: visual-layout.test.mjs :: voice bands start as straight arms, evenly round the centre on Orbits and mirrored on Pendulums and Strings
- test: visual-layout.test.mjs :: patterns start evenly spaced along their path, each phrase rising outward on the strike line

### DISCOVERY-V8 · Discovery v8 and Random v2: a note of its own for every voice
- where: engine (Shuffle and Randomize; Library and Open discovery recall both; links ?d=<n>&v=8 and ?r=<n>&rv=2)
- does: No two voices share a note under any chord, across every shape of the scene, so nothing repeats inside an arpeggio. Only copies that part share a note, on purpose. A shuffle is one line of voices (Wave, Arms, Two paces, Octaves, Nested, Drone), parts in their own registers (Duet, Canon, Response, Halo, Rounds), a Choir whose copies part and meet, a Choir round a wave, or a Conversation or Harmonograph with waves of voices under and over it. A scene holds 12 to 48 notes, at least 8 of them different; a small Notes range, or More like this from a Conversation or Harmonograph no wave fits, may give fewer. Motion, Backdrop, Chord swell, Grand Piano and the Square, Rectangle and Cross paths are part of the draw. Two cases may still share notes: a Voices range starting above 27, and a kept rhythm with more voices than the key has clear notes.
- guide: shuffle.md
- test: own-notes.test.mjs :: no note is ever shared: 400 shuffles and 400 random scenes, every part, every chord, and no note strikes twice running
- test: own-notes.test.mjs :: scenes are full: 12 to 48 voices or notes in a shuffle, 12 to 72 in a random scene, single pens included
- test: own-notes.test.mjs :: no kind of scene takes over: every family comes, choirs stay under a fifth, and the newer material is in proportion
- test: own-notes.test.mjs :: a second part takes the scene’s look: its palette or one that goes with it, never the default by accident
- test: own-notes.test.mjs :: the calm bar holds: nearly every shuffle meets all of it and none strays far; random scenes stay close
- test: own-notes.test.mjs :: steered shuffles and kept parts rebuild exactly from their options and link, each voice still on its own note
- test: own-notes.test.mjs :: a generated scene’s story says what is true of it: notes of their own, copies that part, and the second part

### DISCOVERY-V7 · Discovery v7: everything the app plays
- where: engine (Shuffle used it before v8; Library and Open discovery recall v7; links ?d=<n>&v=7)
- does: Keeps all of v6 and adds Conversation scenes (6–14 rings of one family, an Agreement chosen for 10–22 notes a phrase, a 3–12 minute conversation, Temperature 20–70, 0–3 canons, Ticks off, a golden, 120° or 144° spiral) and Harmonograph scenes (1–4 pens, a ratio set, Figure turn, Strike at, the bass pen, Symmetry and Line fade), each about a tenth of shuffles; the Spokes view in every voices family; Hexatonic or Octatonic harmony walks on about a sixth of scenes, built into the structure with Scale follows chord (never on patterns); a bass that changes the chord with Cycle arc or Meetings dynamics; Space & depth (Chorus, Reflections, Room size, Shimmer) drawn by mood; Start Together on rotations; Two points · both sides on Pendulums and Strings, the chord following the bass to the ends of the swing. No view, path or kind passes 15 % of shuffles. A Conversation's Context length is chosen so its bowl rings clean roots, and the bowl rests where none can (about a third of Conversations); its (or a Harmonograph's) bed rests where it would sound rough over the bass. An arrangement, a notes range, a kit or Keep rhythm asks for voices or patterns, so it never draws the new kinds; Keep sound, look and rhythm read a Conversation or Harmonograph as a source.
- guide: history.md
- test: discovery-v7.test.mjs :: Shuffle spreads over every kind, view, path and family; no one dominates (500 seeds)
- test: discovery-v7.test.mjs :: every scene is valid, in range and on whole numbers, so it returns exactly
- test: discovery-v7.test.mjs :: each family keeps its design: v6 structures, a conversation of whole rings, a harmonograph of musical ratios
- test: discovery-v7.test.mjs :: the bass conducts: every chord change is a strike of the slowest bass, at the ends of the swing with two points
- test: discovery-v7.test.mjs :: every scene starts legible: one line, evenly spaced arms or a mirrored fan, each band rising outward; rings agree, pens rise
- test: discovery-v7.test.mjs :: Shuffle v7, 500 seeds: the whole calm bar over each scene's run, no pad rubs
- test: discovery-v7.test.mjs :: every first sweep climbs and neighbours follow; every note within E2–C7 (bass from E1), every kind
- test: discovery-v7.test.mjs :: options steer v7 and rebuild it; a request for an arrangement, a range or a kit never draws a Conversation or a Harmonograph
- test: discovery-v7.test.mjs :: links: ?d=n&v=7 opens the v7 scene, and a link without a version still opens v5
- test: studio.browser.mjs :: v7 links open a Conversation and a Harmonograph that show their kind, play and match their number

### DISCOVERY-V6 · Discovery v6: many structures over every view
- where: engine (Library and Open discovery recall v6; Shuffle used it before v7, and v7 keeps all of it)
- does: Draws one of eight whole-number structures (Rotations, Octaves, Drone, Nested, Canon, Response, Patterns, Halo) and a view or path for it from v6's own tables, so no view or path passes a fifth of shuffles: every view but Spokes, all five paths, stacked shape layers on about a fifth of scenes, View rhythm (Bell, Bow), Copies share rings, Chains and a 3D camera on patterns. Every scene starts as one line, evenly spaced arms or a mirrored fan (its twins mirrored all cycle), low notes inside, its first sweeps climbing, and returns there exactly; the slowest bass changes the chord on its strikes. Notes ranges outside 12–40 and Keep rhythm are built the v5 way and stored as v6.
- guide: history.md
- test: discovery-v6.test.mjs :: Shuffle spreads over every view, path and family (500 seeds)
- test: discovery-v6.test.mjs :: every scene is valid, in range and on whole numbers, so it returns exactly
- test: discovery-v6.test.mjs :: each family keeps its design
- test: discovery-v6.test.mjs :: the bass conducts: every chord change is a strike of the slowest bass
- test: discovery-v6.test.mjs :: every scene starts legible: one line, evenly spaced arms or a mirrored fan, each band rising outward
- test: discovery-v6.test.mjs :: patterns start evenly spaced along their path, each phrase rising outward on the strike line, with or without the camera
- test: discovery-v6.test.mjs :: Shuffle v6, 500 seeds: the whole calm bar over the whole cycle, shape layers included, no pad rubs
- test: discovery-v6.test.mjs :: options steer v6, are stored and rebuild it; Keep rhythm and ranges outside 12–40 are built as v5 builds them
- test: discovery-v6.test.mjs :: every first sweep climbs and neighbours follow in the first minute; E2–C7 everywhere

### SWEEP-ORDER · Rising sweeps in voice groups and every preset
- where: engine (every built-in preset and Discovery v5; score field sweepOrder)
- does: Within each voice group the fastest melody voice takes the lowest note, so after the voices line up each group's strikes climb; a preset without a voice ladder is one group, reordering its own notes by speed. Only pitch moves, never timing.
- guide: getting-started.md
- test: musicality.test.mjs :: checker: sweep order reads a rising, a falling and an interleaved line
- test: musicality.test.mjs :: presets with voice groups: every first sweep climbs, each group one band, timing untouched
- test: musicality.test.mjs :: every preset: the first sweep climbs in each group, drawn as rising bands; timing untouched
- test: musicality.test.mjs :: presets without a voice ladder: Rising reorders the same notes by speed

### RECENT-DISCOVERIES · Recent discoveries
- where: desktop: Library · phone: Scene panel → Library
- does: Keeps the last twenty shuffled and randomized scenes to reopen.
- guide: scenes.md
- controls: Recent discoveries
- test: studio.browser.mjs :: backup restores the opened pattern, favorites and numbered discovery after clearing local data

## Library and saving

### LAST-SCENE · Last scene remembered
- where: desktop and phone: automatic
- does: The open scene, edits included, reopens paused on the next visit; an unreadable one falls back to its preset.
- guide: scenes.md
- test: library.test.mjs :: an unreadable last scene falls back to its preset and stays recoverable
- test: studio.browser.mjs :: shape handles, editable points, repetition and layer order survive undo and reload

### SAVE-PRESET · Save as preset and Reset preset
- where: desktop: scene rail, under Open a scene · phone: Scene panel, same place
- does: Save this scene (called Save as preset until 2026-12-23) keeps a named copy, first in Open a scene; Reset preset discards unsaved changes.
- guide: scenes.md
- find: Reset preset | Save as preset
- controls: Save this scene
- test: studio.browser.mjs :: Find a tool opens the saving tools in the scene rail without changing the scene
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload
- test: library.test.mjs :: custom duration and preset names are clamped to what a saved scene accepts

### FAVORITES · Favorites
- where: desktop: ☆ Favorite and Library → Favorites · phone: Scene panel
- does: Keeps a full snapshot of the open scene, edits included, to reopen.
- guide: scenes.md
- find: Favorite
- controls: Favorites
- test: studio.browser.mjs :: Find a tool opens the saving tools in the scene rail without changing the scene
- test: studio.browser.mjs :: backup restores the opened pattern, favorites and numbered discovery after clearing local data

### PRESET-MANAGE · Rename and delete saved scenes
- where: desktop: Library → Saved scenes · phone: Scene panel → Library
- does: Renames or deletes a saved preset or favorite; the change survives reload.
- guide: scenes.md
- find: Saved scenes | Rename | Delete
- test: studio.browser.mjs :: saved presets and favorites can be renamed and deleted, and the changes survive reload

### BACKUP · Export and Import backup
- where: desktop: Library · phone: Scene panel → Library
- does: Downloads a JSON file with the scene, presets, favorites, recent discoveries and set-aside scenes; Import merges it back.
- guide: scenes.md
- find: Export backup | Import backup
- test: studio.browser.mjs :: Find a tool opens the saving tools in the scene rail without changing the scene
- test: studio.browser.mjs :: backup restores the opened pattern, favorites and numbered discovery after clearing local data
- test: library.test.mjs :: backups import every valid scene and carry unreadable ones
- test: recall.test.mjs :: backups preserve full edited scenes and reject damaged scores

### UNREADABLE-SCENES · Unreadable scenes set aside
- where: desktop and phone: Library note and status line
- does: A saved scene that can no longer be read is kept aside, never deleted, and included in exported backups.
- guide: scenes.md
- test: library.test.mjs :: a list with unreadable scenes keeps the valid ones and sets the rest aside
- test: studio.browser.mjs :: an unreadable saved scene is set aside without emptying favorites or the open scene

## Rhythm (Individual voices)

### VOICE-COUNT · Orbital voices (up to 88)
- where: desktop: Rhythm (up to 88) · phone: Rhythm (up to 48)
- does: Sets how many voices play; raising grows the scene deterministically, lowering keeps added voices; past 30 voices notes play in groups.
- guide: rhythm.md
- find: Orbital voices
- test: studio.browser.mjs :: Orbital voices reaches 88 on a computer: raising it grows the scene, lowering keeps the new voices
- test: mobile.browser.mjs :: phone: Orbital voices offers up to 48 voices and says why
- test: many-voices.test.mjs :: growing one voice at a time or in uneven jumps gives the same scene as one jump; Add the same timing

### RHYTHM-EDITOR · Turns pattern
- where: desktop and phone: Rhythm → Rhythm section
- does: Types turn counts (e.g. 5 7 11) or Randomize, then Apply rhythm.
- guide: rhythm.md
- find: Turns pattern | Randomize
- controls: Rhythm | Apply rhythm
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable
- test: engine.test.mjs :: custom counts reveal earlier reunions and respect phase and speed limits

### NOTE-TRIGGER · Note trigger
- where: desktop and phone: Rhythm → Strike points (its one home since 2026-12-23; Visuals has a button that goes there)
- does: Play point, Follow geometry, Custom points, Angular coincidence, Path intersections or View rhythm decide where notes sound.
- guide: rhythm.md
- find: Note trigger
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable
- test: coincidence.test.mjs :: overtakes play both participants, group meetings fire once per voice
- test: view-rhythms.test.mjs :: each view and trigger strikes exactly as pinned for presets and discovery numbers

### CUSTOM-POINTS · Custom trigger points
- where: desktop and phone: Rhythm, Note trigger = Custom points
- does: Click the track to add strike points, drag them, Scatter them, and move them over the cycle (Point motion); voices can override them.
- guide: rhythm.md
- find: Trigger points | Point motion
- controls: Scatter | + Point | − Point | Clear voice overrides | Use shared points
- test: markers.test.mjs :: shared points, voice overrides, rests and disabled tracks
- test: markers.test.mjs :: the moving gate meets each point at the exact phase in each window
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

### POINT-PRESETS · Points per turn and Rotate points
- where: desktop and phone: Rhythm, top of Strike points (every trigger)
- does: One point, Two points · both sides, Three points or Four points evenly round each turn for every voice (bass included), and a Rotate points dial (0–359°) that turns them along every path, such as Long Arc's point to the left; shows the strikes a second and notes when that is livelier than the calm bar. Written as Custom points; One point at 0° is Play point. Edit points… opens the Custom points editor.
- guide: rhythm.md
- find: Points per turn | Rotate points
- controls: Edit points
- test: strike-points.test.mjs :: points per turn: n points strike n times a turn; a swing passes its centre twice and its ends once
- test: strike-points.test.mjs :: one point at 0° is Play point: the same strikes in every view, and choosing it again restores Play point
- test: strike-points.test.mjs :: rotate points turns every point and voice override, reads back, loads from a backup and the scene still returns exactly
- test: strike-points.test.mjs :: Long Arc: each preset meets the calm bar, and the strike rate is exact
- test: strike-points.test.mjs :: drawn points sit where they sound in every view
- test: strike-points.test.mjs :: Long Arc: rotated to 180° the point sits left of centre on every melody figure, and both sides keep one on each side
- test: studio.browser.mjs :: Long Arc: Two points · both sides and Rotate points put strikes on the left and survive a reload

### LAP-POINTS · Points per lap and Rotate points (Repeating groups)
- where: desktop and phone: Rhythm → Strike points (Repeating groups)
- does: One point, Two points · both sides, Three points or Four points evenly spaced in each note's lap, and Every corner on a polygon, star or drawn path of 5 to 24 corners; every note strikes at each point it passes, so on the Pendulum path Two points strikes at both ends of the swing. A Rotate points dial (0–359°) moves the points along the path. Points are whole divisions of the lap, so every note still returns once a lap; each point is drawn as its own gold line of diamonds where it sounds. Shows the strikes a second and notes when that is livelier than the calm bar, and whether the points sit on corners. Stored as optional `ensemble.gates` and `ensemble.gateRotate`; absent is the single strike point as before.
- guide: rhythm.md
- find: Points per lap | Rotate lap points
- controls: Every corner
- test: lap-points.test.mjs :: absent points per lap: Sixfold and v6 patterns strike exactly as pinned
- test: lap-points.test.mjs :: points per lap: each note strikes n times a lap at whole divisions of its lap, its first point unchanged
- test: lap-points.test.mjs :: the pattern still returns: strikes after 100 laps repeat the second lap exactly
- test: lap-points.test.mjs :: two points sit at both ends of the pendulum, and points are evenly spaced on every path
- test: lap-points.test.mjs :: drawn points sit where the notes strike, on every path, direction and rotation
- test: lap-points.test.mjs :: strike rate grows with the points, and Sixfold with Two points meets the calm bar
- test: lap-points.test.mjs :: 14184: Two points on the Halo pendulum strike at both ends, keep the calm bar and load from a backup
- test: studio.browser.mjs :: 14184: Layers picks the Halo pendulum, Two points · both sides strikes at both ends and survives a reload

### VIEW-TRIGGERS · View triggers (Follow geometry)
- where: desktop and phone: Rhythm, Note trigger = Follow geometry
- does: Toggles each view's own targets, such as a pendulum's edges and centre.
- guide: rhythm.md
- find: View triggers
- controls: Follow geometry
- test: studio.browser.mjs :: view targets, custom markers and individual step edits survive group editing
- test: markers.test.mjs :: pendulum center sounds on both passes and edges only on reversal
- test: view-rhythms.test.mjs :: under Follow geometry Orbits matches Ripples and Pendulums matches Strings unless a scene stores its own targets

### VIEW-OFFER · Play this view's rhythm
- where: desktop and phone: on the stage after picking another view, and Visuals, under View
- does: One press turns Note trigger to View rhythm, so the view on the stage sets the rhythm; the same button then goes back to the trigger it came from (Back to Play point). Each press is one Undo step, and nothing changes until you press. It shows only where it would move a strike in this scene: never on Plate, Seeds, Epicycles, Orrery or Moiré, never on Cascade with a single voice group or Ringing without voices at one speed, and never on patterns, a Conversation, a Harmonograph or a piece. On the stage, × hides it, and it stays away in Zen, Night mode and Edit shapes.
- guide: views.md
- find: Play this view's rhythm
- test: view-offer.test.mjs :: every view with a rhythm of its own offers it, and the others never do
- test: view-offer.test.mjs :: the offer is made only where it would move a strike, and never over a pattern or its own rhythm
- test: view-offer.test.mjs :: a figure turned to nothing starts afresh, and one already chosen is kept
- test: studio.browser.mjs :: picking a view offers its own rhythm on the stage: one press plays it, one Undo step, and back
- test: mobile.browser.mjs :: picking a view on a phone offers its own rhythm on the stage

### VIEW-RHYTHM · View rhythm (Bell, Bow, Gate tilt, Wavefront, Terraces, Breath, Knot, Slope, Voices per fraction, Method)
- where: desktop and phone: Rhythm, Note trigger = View rhythm (one dial per view; Figure ratio buttons on Lissajous, Slope on Billiards, Voices per fraction on Farey, Method and Ring together on Ringing)
- does: Gives each view a rhythm from its own shape at Play point's density. Pendulums: a long-short bell lilt; Strings: a bow lilt that grows from the fastest to the slowest voice of each group (both two strikes a turn). Once a turn: Orbits' Gate tilt rolls a line-up evenly by speed, Ripples' Wavefront rolls it quickening outward, Cascade's Terraces land each voice group as one chord, group by group, Spokes' Breath plays every voice at one ring on the way in, and Lissajous' Knot (Figure ratio 2:1 to 5:4) walks each voice through a cell of long and short gaps. Billiards' Slope (2:3, 3:4, 3:5 or 4:5) strikes every cushion a ball meets, p against q and a corner once, over p + q − 1 turns. Farey's Voices per fraction (All, 1, 2 or 3; saved as `figure.share`) keeps the play point and chooses who plays: where several voices meet at a fraction of the cycle, only the slowest 1, 2 or 3 of them sound, and a voice that would be left with nothing keeps every turn. Ringing's Method (Off, Plain hunt or Plain Bob; saved as `figure.method`) is change ringing: voices with the same turns and start angle are a band, each turn is one row, every bell once and then a rest, and between rows neighbours swap, until the bells come round after 2n rows (Plain hunt) or 2n(n − 1) (Plain Bob, four bells or more); a voice alone at its speed keeps the play point. Ring together gives every melody voice the same turns and start, and Plain hunt if Method is Off. Bass voices keep the plain gate; Plate keeps the play point. Choosing View rhythm sets Gate tilt, Wavefront and Terraces to 45°, Breath to 90°, Figure ratio to 3:2, Slope to 2:3, Voices per fraction to 1 and Method to Plain hunt; scenes saved without those fields keep the play point on those views. Diamonds, cue rings and Spokes' rings sit where the figure strikes; Partial and Full alignment count to the first strike after a line-up, and the Full alignment of Knot, Slope and Method to the figure's return. Under Method, Partial counts the band's leads (the first bell leading again), not its rows.
- guide: rhythm.md
- find: Bell angle | Bow angle | Gate tilt | Wavefront | Terraces | Breath | Figure ratio | Slope | Voices per fraction | Method | Ring together
- test: billiards.test.mjs :: Slope: every cushion once, p against q, as many strikes as turns, also with quantize, swing and Glide
- test: billiards.test.mjs :: Slope returns exactly when every ball is home, and the readouts count to strikes
- test: view-figures.test.mjs :: View rhythm strikes exactly as pinned for presets and discovery numbers
- test: view-turn-figures.test.mjs :: View rhythm figures strike exactly as pinned for presets and discovery numbers
- test: view-turn-figures.test.mjs :: Gate tilt rolls a line-up evenly by speed, fastest on the gate; Wavefront by the square root of speed rank
- test: view-turn-figures.test.mjs :: Terraces land each voice group together, group by group; one group is one terrace
- test: view-turn-figures.test.mjs :: Breath plays every melody voice once a turn at one ring across the spokes
- test: view-turn-figures.test.mjs :: Knot walks each voice through a cell of a turns: turn k plays (−k mod a)/a, one long gap and a−1 short
- test: view-turn-figures.test.mjs :: absent or zero, the once-a-turn figures keep the plain gate
- test: view-turn-figures.test.mjs :: readouts count to the first strike after a line-up under View rhythm
- test: ringing.test.mjs :: every row is a permutation, no row repeats before the bells come round, and no bell moves more than a place a row
- test: ringing.test.mjs :: Ringing strikes exactly as Orbits under every Note trigger, with Method off, and where no two voices turn together
- test: ringing.test.mjs :: Ring together makes any scene one band, coming round when Full alignment says and not before
- test: studio.browser.mjs :: Ringing: Evensong braids its bells, Method reorders the strikes, Ring together makes a band, and it survives a reload
- test: farey.test.mjs :: Voices per fraction only thins Play point: through Glide, quantize, swing and offsets, and no voice falls silent
- test: studio.browser.mjs :: Farey: Mediant draws its circles, Voices per fraction thins the strikes, and it survives a reload
- test: studio.browser.mjs :: View rhythm dials on Orbits, Ripples, Cascade and Lissajous move the strikes and survive a reload
- test: view-figures.test.mjs :: Bell lilts every melody voice 1/3 then 2/3 of a turn, and the bass keeps the centre
- test: view-figures.test.mjs :: Bow grows from the fastest to the slowest voice of each group, by speed and never by lane
- test: studio.browser.mjs :: View rhythm shows the Bell and Bow dials and stores the figure

### CYCLE · Cycle length and tempo
- where: desktop and phone: Rhythm
- does: Sets the shared cycle by beats or a custom duration in seconds, and the master tempo for beat counts.
- guide: rhythm.md
- find: Master tempo | Cycle length | Duration in seconds
- controls: Apply
- test: engine.test.mjs :: timed scores retain duration across tempos and reunite on fractional beats
- test: library.test.mjs :: custom duration and preset names are clamped to what a saved scene accepts

### START · Start: Together or Apart
- where: desktop and phone: Rhythm → Cycle & tempo (Individual voices)
- does: Start chooses where playback starts and Restart returns: As composed (the beginning, the default), Together or Apart, both read from the melody voices once per return period by the widest empty arc between neighbours. Together is where that arc is widest, the voices gathered closest: every voice in one line where they meet (the start for zero offsets, an hour in for Long Arc after Glide, later in the cycle for offsets of the user's own such as Spread evenly), or, for v5 rotated or mirrored copies that never all meet, the return with each copy in its own line (as Arms return counts). Apart is where that arc is narrowest, the latest such moment before the next Together, so a pendulum wave of n voices starts 1/n of the period before it meets (Low Tide 6.4 s, Long Arc about 2 minutes). Jump to together and Jump to apart move the playhead to the next such moment. Choosing a Start moves the playhead there at once, playing or paused; the note under the control says when Together is and how long Apart is before they meet. Only the transport moves, never a strike; scenes without an exact return (free timing), repeating groups and scenes of several shapes start as composed and say so. Saved with the scene; absent starts at 0 as before.
- guide: rhythm.md
- find: Start | Jump to together | Jump to apart
- test: together.test.mjs :: Together is where the voices gather closest: one line, each rotated copy in its own line, or later for offsets of your own
- test: together.test.mjs :: Apart is the most even spread before the voices meet: 1/n of the return before it for a pendulum wave
- test: together.test.mjs :: Start is optional: absent starts at 0, and only the transport moves, never a strike
- test: together.test.mjs :: the Player waits at Start, Restart returns there, a new Start moves the playhead, and no stale note sounds
- test: library.test.mjs :: Start is saved, validated and carried through backups
- test: studio.browser.mjs :: Start Together lines the voices up, Apart spreads them before they meet, and the choice survives reload

### PART-SLOWLY · Part slowly
- where: desktop and phone: Rhythm → Cycle & tempo, beside Start (Individual voices)
- does: One press sets the melody voices one turn apart, in the order of their speeds and around their present mean pace, all from the play point, over a cycle long enough for a new wave each minute (4 minutes to an hour, so the fastest is at most about a third ahead of the slowest; past about forty-five voices, or very slow ones, an hour is the limit and they part sooner). They leave as one line, bend into a wave, pass through halves, thirds and quarters, and meet again exactly after the time the line under the button names. Voices moving as one stay one, copies set apart on one speed take turns of their own, and voices all in unison part by their order. Bass voices, the chord's length and Unfold's length keep about their time; Quantize to beat and free timing go. Notes, sounds and view are unchanged. One step of Undo; with one shape the playhead moves to where the voices are together. The button rests when the scene already parts this way (Slow Parting).
- guide: rhythm.md
- find: Part slowly
- test: slow-parting.test.mjs :: Slow Parting: thirteen bobs leave as one line, gain a wave a minute, pass through clear groups and meet exactly
- test: slow-parting.test.mjs :: Part slowly: every scene of voices keeps its pace, order, notes and chords, parts by one turn, and says when it meets
- test: studio.browser.mjs :: Part slowly respaces the voices, says when they meet and is one Undo; Great table shows on Billiards alone

### UNFOLD · Unfold: voices join, stay and leave
- where: desktop and phone: Rhythm → Over time (Individual voices and Repeating groups) · marks on the timeline, and what comes next in words under it
- does: Off (the default, and any scene saved before it) plays everything throughout. Otherwise a journey of 1 to 16 whole cycles (laps) begins with a few parts, the rest join, all play, then they leave in reverse and it comes round exactly. Grow: joined by 40 %, first leaves at 60 %. Grow and settle: joined by 25 %, leaving slowly from 45 %. One by one: a voice or group at a time, 45 % and 55 %. The first length is the shortest of four minutes or more. Begins with sets how much plays from the first note and is left at the end: A few (the default: three voices or two groups), A third or Half of the parts, the lowest voices first, with at least one left to join. Voices join from low to high, bass first and drums last, a voice group together (large ones in parts); repeating groups join furthest round the lap from those playing. Joins and leaves move to the nearest moment the scene has: a cycle's return, a chord change, or a fraction of the cycle where voices meet. A part's strikes rise from 30 % over its first three turns; the first parts start at half level and the bass and pad at a quarter, so it only ever plays softer than the whole scene. Turns, notes, chords and alignments do not change. Parts that are away are drawn faint, as muted ones are, and brighten just before they play. With Start, the journey begins at the next return. In a scene of several shapes the parts of every sounding shape share one journey, set for the whole scene whichever shape is picked, and Shapes join chooses the order: In turn (the default: the main shape grows, then each next one in Layers, and they leave the other way round) or Together (every shape begins with a few parts and grows at once). A round then runs from one full alignment to the next, or one cycle of the main shape when the shapes meet more than eight minutes apart. A scene that unfolds goes on doing so when it gets a second shape; one saved with several shapes before this shows Off and plays whole. A Conversation, a Harmonograph and a piece ignore Unfold and hide the control (Find a tool says so). Saved with the scene, share links and backups.
- guide: rhythm.md
- find: Unfold | Shapes join | Unfold length | Begins with
- test: unfold.test.mjs :: Begins with: a third or half of the parts play from the first beat to the last, and scenes without it are as they were
- test: unfold.test.mjs :: Unfold only takes strikes away or softens them: the full scene between, the same notes and moments, every journey alike
- test: unfold.test.mjs :: Unfold: parts join low to high at moments the scene has, and leave in reverse
- test: unfold.test.mjs :: Unfold follows mutes and Start, and waits unused where it has no meaning
- test: unfold.test.mjs :: Unfold is saved, shared and checked; a shape layer never holds one
- test: unfold.test.mjs :: Unfold: the bass and pad rise and fall with the voices and never pass their full level
- test: unfold.test.mjs :: Unfold on the timeline: its marks and what comes next, in words
- test: unfold.test.mjs :: Several shapes: parts of every shape share one journey, which only takes strikes away or softens them, every round alike
- test: unfold.test.mjs :: Several shapes: In turn waits for the shape before, Together grows them all, and a silent shape takes no part
- test: unfold.test.mjs :: Several shapes: a shape on a clock of its own fades at its own strikes, and a seek plays what playing through does
- test: unfold.test.mjs :: Several shapes: a round is a full alignment, unless the shapes meet too far apart
- test: unfold.test.mjs :: Several shapes: scenes saved before play whole, a second shape keeps Unfold going, and nothing is stored in a shape
- test: studio.browser.mjs :: Unfold with several shapes: Shapes join, the same journey whichever shape is picked, saved, undone and off again
- test: studio.browser.mjs :: Unfold brings voices or groups in over whole cycles, marks the timeline, undoes, reloads, and hides where it has no meaning
- test: mobile.browser.mjs :: phone: Unfold says what comes next under the timeline, in a line that fits

### START-POSITIONS · Starting positions, Freeze, Glide, Realign
- where: desktop and phone: Rhythm → Starting positions
- does: Spreads or zeroes starting phases; Freeze holds drifted positions, Glide returns over one cycle, Realign restores alignment.
- guide: rhythm.md
- find: Starting positions | Spread evenly | Zero phases | Freeze | Glide | Realign
- tip: Starting positions => none: a section heading; Help builds "Expand or collapse starting positions settings."
- test: simulation.test.mjs :: freeze and glide preserve positions, glide meets on the first boundary and stays aligned
- test: grid.test.mjs :: Freeze, Glide and Realign keep the transport, chords and other shapes in place
- test: studio.browser.mjs :: Freeze on a shape layer keeps the transport running for the whole scene

### ORBIT-SPEEDS · Orbit speeds
- where: desktop and phone: Rhythm → Orbit speeds
- does: Sets the target base RPM and shows each voice's actual speed; says "Not used" when every voice has a fixed speed.
- guide: rhythm.md
- find: Target base speed
- controls: Restore automatic speeds | Follow tempo | Use automatic speed | Reset timing
- test: simulation.test.mjs :: base RPM rounds to integer turns while custom speed wins
- test: studio.browser.mjs :: Target base speed says when every voice has a fixed speed

### GRID · Quantize and swing
- where: desktop and phone: Rhythm
- does: Snaps strikes to a beat grid and swings alternate strikes, leaving full reunions untouched.
- guide: rhythm.md
- find: Quantize to beat | Swing
- test: grid.test.mjs :: a quarter-beat grid places every strike in every fixed trigger mode and view
- test: grid.test.mjs :: swing delays alternate strikes after the grid and keeps first starting angles

### CHAOS-HARMONY · Chaos and Harmony
- where: desktop and phone: Chaos in Rhythm, Harmony in Music → Melody (its one home since 2026-12-23), with chords on or off
- does: Chaos adds unexpected scale steps and velocity changes; Harmony favours stacked thirds and in-scale notes. With a shape picked Harmony is that shape's own (gold dot, Reset melody to scene); otherwise it is the scene's, and shapes without their own follow it.
- guide: rhythm.md
- find: Chaos | Harmony
- test: engine.test.mjs :: fully harmonic notes are repeatable and in scale
- test: studio.browser.mjs :: Harmony has one home in Music: the scene's reaches the shapes that follow, a picked shape keeps its own, and it shows with chords off

## Rhythm (Repeating groups)

### GROUPS-SIZE · Groups, notes, copies and lap
- where: desktop and phone: Rhythm (Repeating groups)
- does: Sets how many groups, phrase notes and copies there are and how long a lap takes.
- guide: rhythm.md
- find: Groups | Notes | Copies | Lap seconds
- test: ensemble.test.mjs :: custom degrees, descending scale, repeated copies and large populations
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable

### NOTE-ORDER · Note order
- where: desktop and phone: Rhythm (Repeating groups)
- does: Orders the phrase (ascending, descending, arpeggio or Custom scale degrees).
- guide: rhythm.md
- find: Note order | Scale degrees
- test: ensemble.test.mjs :: custom degrees, descending scale, repeated copies and large populations
- test: ensemble.test.mjs :: the default Custom phrase for new patterns repeats no note

### GROUP-DRIFT · Spacing and drift
- where: desktop and phone: Rhythm (Repeating groups)
- does: Spacing leaves room between copies; Note drift fans a phrase, Group drift shifts groups (shown to two decimals, stored in full); Lock speeds and Restore drift.
- guide: rhythm.md
- find: Spacing | Note drift | Group drift | Lock speeds | Restore drift
- test: studio.browser.mjs :: Group drift reads at most two decimals and keeps the drift it was given
- test: ensemble.test.mjs :: note drift and group drift can be used separately, copies repeat the same rates
- test: ensemble.test.mjs :: the default pattern returns to its starting spacing after 100 laps
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload

### COPIES-PART · Copies part and reunite
- where: desktop and phone: Rhythm (Repeating groups)
- does: Every copy starts on top of its note, so the phrase sounds as one chorus; the copies slowly part and meet again exactly. Off by default (copies follow each other round the lap). Evenly parts every note alike; Low notes first and High notes first let one end part sooner. Laps apart sets how many laps the second and third copies gain and lose, Laps to reunion how long they take; the countdown and timeline then count to the reunion. Note drift and Group drift count in whole laps meanwhile. How it works: [compositions/chorus.md](compositions/chorus.md).
- guide: rhythm.md
- find: Copies part | Laps apart | Laps to reunion
- test: parting.test.mjs :: Copies part: copies start as one, part by whole laps and are one again exactly
- test: parting.test.mjs :: Copies part: absent, a pattern keeps its strikes; saved, bounded and refused when out of range
- test: parting.test.mjs :: Copies part: copies struck together share the level of one richer note
- test: studio.browser.mjs :: Copies part: turn it on, set the reunion, save it, and turn it off again
- test: mobile.browser.mjs :: phone: every editor and the desktop control inventory are reachable by touch

### STRIKE-VERTEX · Strike vertex on a custom path
- where: desktop and phone: Visuals (Repeating groups, custom outline)
- does: Chooses which point of a drawn outline plays and moves the chord cue.
- guide: layers.md
- controls: Strike vertex
- test: art.test.mjs :: a new strike vertex moves both the audible strike and the conductor across travel directions
- test: studio.browser.mjs :: strike points have one home in Rhythm, and Visuals leads there

## Parts

### LAYER-MIX · Part instrument, solo, mute, volume and pan
- where: desktop and phone: Parts (a voice, a group, a Conversation part or a pen)
- does: Per voice or group: instrument, Solo (Clear solos), Mute, Volume and Stereo pan, without retiming.
- guide: parts.md
- find: Part instrument | Solo | Clear solos | Mute | Volume | Stereo pan
- test: shared.test.mjs :: a solo in any shape silences shapes without one, and voice solos silence the bass and pad
- test: ensemble.test.mjs :: group mute, volume and solo affect all copies without retiming the strike clock
- test: clicks.test.mjs :: volume, pan and sound drags reach the next notes without rescheduling; mutes still reschedule

### VOICE-SETTINGS · Voice name, role and timing
- where: desktop and phone: Parts (Individual voices)
- does: Name, role (melody, bass, drum), bass interval, scale degree, turns per cycle, start phase and speed ratio for one voice.
- guide: parts.md
- find: Role | Bass interval | Voice name | Scale degree index | Turns per cycle | Start phase | Speed ratio
- test: bass.test.mjs :: the Bass role changes pitch and drawing, never timing
- test: simulation.test.mjs :: layer edits retain thirty slots, names and independent patterns
- test: studio.browser.mjs :: custom chord and bass interval can be changed and restored

### BASS-VOICES · Bass voices: add, chord root, changes chord, dynamics and octave
- where: desktop and phone: Parts (Add bass voice in the voice buttons; Bass note, Changes chord and Bass dynamics when the voice's Role is Bass), Music → Bass & pad (Bass voice octave), Individual voices
- does: Add bass voice appends a slow Bass voice on the chord's bass note (Warm Bass), keeping every other voice. Bass note: Own pitch or Chord root (strikes the sustained bass's note). Changes chord: each strike of the voice moves the progression to its next chord (the slowest such voice leads; Music shows it in Change chord and warns under 40 s). Bass dynamics: Steady, Cycle arc (soft after a meeting, full at the return) or Meetings (full when the melody lines up), never louder than Steady. Bass voice octave moves Bass voices −2 to +1 octaves, folding anything below A0 up an octave. Density keeps an added bass (it mutes melody voices); Orbital voices hides it first and says so. Score fields (all optional): layer changesChord, bassNote, bassDynamics; scene bassVoiceOctave.
- guide: parts.md
- find: Add bass voice | Bass note | Changes chord | Bass dynamics | Bass voice octave
- test: bass-voices.test.mjs :: Add bass voice keeps every other voice and plays the chord’s bass note under the melody
- test: bass-voices.test.mjs :: Bass voice octave moves Bass voices by octaves and never below A0
- test: bass-voices.test.mjs :: below E1 the bass sounds can still be heard through their harmonics
- test: bass-voices.test.mjs :: Changes chord: each strike of the bass moves to the next chord, on every view and trigger
- test: bass-voices.test.mjs :: Changes chord: the slowest Bass voice leads; other roles and repeating groups ignore it
- test: bass-voices.test.mjs :: Bass dynamics are deterministic, seekable, never louder than Steady, and Steady is unchanged
- test: bass-voices.test.mjs :: a chord-changing bass keeps Long Arc on the calm bar and flags Low Tide’s short chords
- test: bass-voices.test.mjs :: Density keeps an added bass voice and mutes melody voices instead
- test: library.test.mjs :: bass voice fields are saved, validated and carried through backups
- test: studio.browser.mjs :: a bass voice added to Low Tide changes the chord on its strikes

### VOICE-TIMING · Free timing and microtiming
- where: desktop and phone: Parts → Free timing, Microtiming
- does: Fine drift, Shift and Humanize loosen one voice's timing while keeping reunions.
- guide: parts.md
- find: Fine drift | Shift | Humanize
- test: simulation.test.mjs :: expressive timing agrees with the visual phase and preserves reunions
- test: simulation.test.mjs :: a virtual hour of drift keeps the independent phase of both voices

### STEP-PATTERN · Step pattern
- where: desktop and phone: Parts → Step pattern
- does: Up to 16 steps per voice with rests, accents, pitch shift, probability, velocity and gate.
- guide: parts.md
- find: Pattern length | Pitch shift | Probability | Velocity | Gate | Rest | Accent
- test: simulation.test.mjs :: step accents, pitch, velocity and gate are repeatable
- test: simulation.test.mjs :: rests, probability and solo agree across chunked scheduling and seeking
- test: studio.browser.mjs :: view targets, custom markers and individual step edits survive group editing

### VOICE-EDIT · Add, duplicate, remove and reorder voices
- where: desktop and phone: Parts (Individual voices): Add voice, Duplicate, Remove and Add bass voice in one row above the voice grid, so adding voices never moves them; Inward, Outward and Clear solos below it
- does: Adds, duplicates or removes a voice and moves it inward or outward. Add puts a new melody voice after the others on a note none of them plays, within E2–C7 under every chord: the next one up from the highest where the chords allow, else the nearest unused note. It takes the next speed of the scene's run, so the voices still meet, and every other voice keeps its note. On a clean voice ladder the new notes form voice groups that never share a note; without a voice ladder or sweep order, past the twelve scale degrees, Add sets the new voice's pattern Pitch shift. With no unused note left, Add takes the note the fewest voices share (never the last one's), or on a voice ladder continues as raising Orbital voices does. Under a Melody shape the shape places the new note. Duplicate stays an exact copy of the selected voice.
- guide: parts.md
- find: Add voice | Duplicate | Remove | Inward | Outward
- test: add-voice.test.mjs :: Add gives each new voice a note no melody voice plays, the next one up, and keeps every other note
- test: add-voice.test.mjs :: Add continues the speed run, so the voices still meet on whole turns
- test: add-voice.test.mjs :: Resonant Chain: five Adds climb from its top note in steps, each on its own note
- test: add-voice.test.mjs :: Add after Remove or Add bass voice still finds a new note; Duplicate stays an exact copy
- test: studio.browser.mjs :: Add stays put above the voice grid: repeated clicks at one spot each add a voice on a new note
- test: mobile.browser.mjs :: phone: Add stays put above the voice grid, and each tap at one spot adds a voice
- test: many-voices.test.mjs :: Add and Duplicate reach 88 voices; the turns pattern can set them all
- test: studio.browser.mjs :: view targets, custom markers and individual step edits survive group editing

### GROUP-LAYERS · Group parts, Add group and auto spread
- where: desktop and phone: Parts (Repeating groups)
- does: Add group, first, adds one and opens it (as Groups in Rhythm does), and Notes in the phrase goes to its counts in Rhythm. Chooses the group to edit; Auto spread restores the automatic stereo placement.
- guide: parts.md
- find: Add group | Group part | Auto spread
- controls: Reset group
- test: studio.browser.mjs :: Parts shows what a voice plays, changes it to a chosen note, and adds a group in Repeating groups
- test: shared.test.mjs :: an unset group pan keeps the automatic spread, and a set pan places the group
- test: studio.browser.mjs :: ducking shows its prerequisite, group pan shows its automatic spread and shapes share Music settings

## Music

### INSTRUMENTS · Instruments and second voice
- where: desktop and phone: Music
- does: Instrument is what every part set to Inherit plays (rendered or original synth sounds, grouped by family in every instrument menu); the line under it says how many parts play it ("Plays in 4 of 8 voices", or "No part plays this; each has its own sound. Change them in Every sound in this scene."). Also a blended second voice, Attack and Release.
- guide: sounds.md
- find: Instrument | Second voice | Blend | Attack | Release
- test: inherit.test.mjs :: the line under Instrument counts the parts that really play it
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable
- test: voices.test.mjs :: legacy instruments build exactly the oscillator graph they always did
- test: voices.test.mjs :: second voice and Resonance body mix buffers and oscillators by what each sound is

### RENDERED-INSTRUMENTS · Rendered instruments and the sound budget
- where: desktop and phone: every instrument menu (the Keys & plucked, Mallets & bells and Pads & bass groups)
- does: Grand Piano (a concert grand: stretched strings, two or three to a note, dampers by register, wide by pitch), Felt Piano, Glass Bell and the other rendered sounds are synthesized per note once and played cheaply; the polyphony budget adapts to the device. Pads & bass includes the sustained bass family for Bass voices: Drawbar Organ (soft flute drawbars), Low Strings (bowed, a section's slow beating) and Breath Sub (a sine sub with breath, swelling in). They hold a note nearly level (a damper twice as late as a struck note's), keep their sound below about 1 kHz and sit about 3 dB under Warm Bass, so they carry the harmony without covering the melody. Every sound starts and stops without a click, a dense full-velocity chord over the chord bed stays under the output ceiling's knee, and loudness changes smoothly across the range (`node scripts/mixer.mjs --quality` prints the measurements).
- guide: sounds.md
- test: instruments.test.mjs :: rendering is deterministic
- test: instruments.test.mjs :: Grand Piano: strings stretch, brighten with the touch, fall in two stages, and only the highest have no damper
- test: sound-quality.test.mjs :: no sound clicks at its start: the first millisecond is no sharper than the attack after it
- test: sound-quality.test.mjs :: loudness is steady across the range: no jumps between neighbouring registers
- test: sound-quality.test.mjs :: the sustained bass family holds, stays low and clear of the melody, and sits under Warm Bass
- test: studio.browser.mjs :: Sound quality: the sustained bass family and the original patches as bases play without clicks or clipping, at a steady level
- test: clicks.test.mjs :: the budget starts from the device class, drops on strain, recovers slowly and keeps a floor
- test: studio.browser.mjs :: rendered instruments stay below the output ceiling's knee for 88 keys and a 30-voice alignment, and a full budget sounds every strike
- test: mobile.browser.mjs :: phone: rendered instruments play from a cold bank (no strike-time renders, every other key)

### SOUND-AUDITION · Listen before choosing
- where: desktop and phone: ▶ beside every instrument menu (Instrument, Second voice, Part instrument for voices, groups and Conversation parts, and each row of Every sound in this scene)
- does: Opens the menu's sounds as a list, grouped by family with a few words on each (Felt Piano · warm, soft attack). Moving to a sound plays the chord playing now, rolled up from its bass, quietly and briefly; each preview stops the last. Arrow keys, Home, End, Page keys and typing a name move; Enter or a tap on the name chooses; Escape keeps the sound you had. On phones ▶ on a row plays it without choosing. Inherit plays what it inherits; your sounds play their own design. The menu beside ▶ still works on its own.
- guide: sounds.md
- find: Listen to sounds
- test: audition.test.mjs :: every built-in sound is in exactly one family, with a few words on how it sounds
- test: audition.test.mjs :: the preview plays the chord at the playhead, rolled up from its bass note, within E2–C7
- test: audition.test.mjs :: a menu value resolves to what it plays: Inherit follows, Off and Design a sound… are silent
- test: audition.test.mjs :: each preview stops the last one, and one that arrives late is stopped at once
- test: audition.test.mjs :: the player plays any sound as rolled notes on the notes bus, and a new preview cuts the last one short
- test: studio.browser.mjs :: Listen to sounds: moving through the list plays each sound, Enter chooses it and Escape keeps the old one
- test: studio.browser.mjs :: Listen to sounds: your sounds are listed and play their own design
- test: mobile.browser.mjs :: phone: ▶ on a row plays a sound and a tap on its name chooses it, with 44 px targets

### SOUNDS-OVERVIEW · Every sound in this scene
- where: desktop: Music, under Instrument and Second voice · phone: the Music sheet
- does: Lists every part of the scene with its sound and the same menu and ▶: in Individual voices a row per voice group (Same sound for the whole group sets every voice in it; its voices fold out below, and All inherit clears them), in Repeating groups a row per group, in Conversation a row per part, in Harmonograph a row per pen, the bass pen and the bed (`harmonograph.parts`, each showing its real sound). The held chord's own sounds are Bass instrument and Pad instrument, under Bass & pad. S beside a row plays that part alone in the running scene: the Solo of Parts and Layers, so shapes without a solo rest, and a muted shape sounds again. With several shapes each has a heading with its name, its sounds and any solo, mute or lock, front first as in Layers; the picked shape's is open and any other opens in place. A shape's list starts with its own Instrument (gold dot when it differs from the scene). Each row writes what the menu it mirrors writes, to its own shape only, so saved scenes are unchanged; a locked shape's menus are disabled, its S still works.
- guide: sounds.md
- find: Sounds overview | Same sound for the whole group
- test: studio.browser.mjs :: Every sound in this scene: a row per group, part, pen and shape; one menu re-voices a whole voice group
- test: studio.browser.mjs :: Every sound in this scene follows the picked shape, changes and solos only that shape, and survives Undo, reload, a backup and a link
- test: shape-own.test.mjs :: a solo in any shape rests the shapes without one, a Conversation, Harmonograph or piece part included

### SOUND-DESIGNER · Sound designer
- where: desktop: Music, under Instrument and Second voice (until a sound is saved or chosen, a line under the actions says why Update, Duplicate, Rename, Delete, Use as instrument and Export are off) · phone: the Music sheet · both: Design a sound… at the end of every instrument menu opens it, starting from that menu's sound
- does: Shapes a rendered instrument or an original sound (Base sound lists Rendered instruments, then Original sounds: Glass, Felt, Marimba, Pad, Sine, Triangle, Square, Saw, rendered from the same oscillators at their own level; Design a sound… from an original sound starts from that patch) into a sound of your own with twelve dials and an exciter, heard on a keyboard of two octaves (Keys shown: Two octaves, Four octaves or All 88 keys, A0 to C8, scrolling sideways; click, tap lower for louder, or type Z–M and Q–U) or as a chord in the scene's key; at neutral dials it sounds exactly like its base. Renders one note at a time on demand, within the bank's memory budget.
- guide: sounds.md
- find: Sound designer | Base sound | Brightness | Overtones | Stretch | Ring time | High fade | Swell | Hardness | Body | Detune | Tail | Touch | Sound level | Exciter | Keyboard | Keys shown | Play chord | Reset dials
- test: sounds.test.mjs :: neutral parameters render every base exactly, and a user sound renders the same samples every time
- test: sound-quality.test.mjs :: the original patches as designer bases: the same oscillators, rendered, at the oscillators' own level
- test: sounds.test.mjs :: each sound parameter moves the render the way its name says
- test: sounds.test.mjs :: every user sound stays within the peak and loudness guard
- test: sounds.test.mjs :: the Sound designer previews a draft on the notes bus, rendered first even on a phone, and drops the draft it replaces
- test: studio.browser.mjs :: Sound designer: Design a sound… opens it from an instrument menu; a dial changes the draft and the keyboard plays it
- test: mobile.browser.mjs :: phone: the Sound designer opens in the Music sheet and its keyboard keys are 44 px touch targets

### USER-SOUNDS · Your sounds in every instrument menu
- where: desktop and phone: Music → Sound designer (Your sounds and the buttons under the keyboard); every instrument menu (the Your sounds group)
- does: Saves, updates, duplicates, renames and deletes your sounds in this browser (up to 64). Each one is in every instrument menu: Instrument, Second voice, and Part instrument (voices, groups and Conversation parts). A scene keeps a copy of every sound it plays, so it plays the same after the sound is deleted, after Update (other scenes keep their copy) and in another browser; the menu then marks it "this scene only". Keep sound and share links carry a user sound as its base instrument. The sustained Bass instrument (the chord bed) keeps its own organ-style patches; for a held bass voice, choose Drawbar Organ, Low Strings or Breath Sub. Use as instrument makes the picked sound the Instrument of the layer its button names ("· Halo" with that shape picked, where it becomes the shape's own; "· whole scene" otherwise in a scene of several shapes) and asks where it plays: All parts (every part set to Inherit, one Undo step; Drum voices and Ticks keep their own) or Only parts set to Inherit (disabled, with "No part is set to Inherit.", when none is).
- guide: sounds.md
- find: Your sounds | Save as new sound | Update sound | Duplicate sound | Rename sound | Delete sound | Use as instrument
- test: inherit.test.mjs :: Use as instrument: All parts makes every part play it, in every arrangement, as one patch
- test: inherit.test.mjs :: Use as instrument: Only parts set to Inherit changes Instrument alone
- test: studio.browser.mjs :: Instrument says how many parts play it, and Use as instrument asks All parts or Only parts set to Inherit
- test: sounds.test.mjs :: user sound specs: good ones are read and made canonical, bad ones and junk are refused
- test: sounds.test.mjs :: bank keys carry the sound's hash: renaming keeps it, any parameter change makes a new one, and drop frees a draft
- test: sounds.test.mjs :: a scene keeps copies of the sounds it plays through save, validation, backup and Keep sound
- test: sounds.test.mjs :: scenes without user sounds are unchanged, and a missing copy plays Felt Piano
- test: studio.browser.mjs :: Sound designer: a saved sound joins the instrument menus, plays in Low Tide and stays after a reload

### SOUND-FILES · Export and import sounds
- where: desktop and phone: Music → Sound designer; Library → Export backup and Import backup
- does: Export sound downloads the picked sound as a .resonance-sound.json file (version, name, base, params); Import sound checks a file the way backups are checked and refuses one from a newer version. Backups carry your sounds, and a sound that cannot be read is set aside with the unreadable scenes.
- guide: sounds.md
- find: Export sound | Import sound
- test: sounds.test.mjs :: a newer sound plays as its base in scenes and is refused as a file
- test: studio.browser.mjs :: Sound designer: a sound exports to a file and imports back; a backup carries it and the scene keeps its copy after the sound is deleted

### KEY-SCALE · Key, base octave and scale
- where: desktop and phone: Music
- does: Sets the tonic, register and one of thirteen scales.
- guide: notes-and-chords.md
- find: Key | Base octave | Scale
- test: clicks.test.mjs :: a key change silences the sympathetic strings, retunes them while silent, then restores them
- test: layout.test.mjs :: shaped pitches stay in the scale, the pentatonic subset or the chord

### KEY-PANEL · Key and pitch, under the stage
- where: desktop and phone: the key in the row under the stage ("D Minor ▾", Tonality). A phone held sideways has no such row, so Find a tool opens Transpose in Music there.
- does: Opens a small panel with the Key and Transpose as steps down or up of a half tone, a whole tone, a 3rd (4 half tones), a 5th (7) or an octave, the present shift in words, and Back to as written. The steps add up, within two octaves either way, and never change the scale. It writes the same settings as Key and Transpose in Music, for the whole scene, whatever shape is picked. The key named, here and in Music, is the one heard, Transpose included. Choosing another sets the scene's home note; in a scene with written notes or chords of its own (a piece, a carol, edited chords), which a home note cannot move, it sets Transpose by the nearest way instead (`toKey`).
- guide: notes-and-chords.md
- find: Key and pitch
- test: transpose.test.mjs :: Key moves every built-in scene, tune, chords and bass together, and the old key brings the scene back
- test: transpose.test.mjs :: Key and pitch: every sum of its steps in range is valid, named in words, and survives a backup and a link
- test: studio.browser.mjs :: Key and pitch, under the stage, moves the key and the whole scene in steps, and stops at two octaves
- test: mobile.browser.mjs :: phone: Key and pitch opens from the key under the stage and fits the screen

### VOICE-NOTE · The note a voice plays
- where: desktop and phone: Parts (Individual voices), Plays, beside the voice's Solo and Mute
- does: Names the note the picked voice plays as the scene starts (A4), with chords, Transpose and Octave range in it, and changes that voice alone to another. It writes Scale degree index, a Bass voice's Bass interval, or the Pitch shift of its steps for a note the scale degree cannot reach (one step if it has none); a Drum shows its tuning in Hz. While a Melody shape sets every note it is shown but off, and says so.
- guide: parts.md
- find: Voice note
- test: voice-note.test.mjs :: Plays names what is heard, and each choice changes that voice alone to the note it names
- test: studio.browser.mjs :: Parts shows what a voice plays, changes it to a chosen note, and adds a group in Repeating groups

### TRANSPOSE · Transpose the whole scene
- where: desktop and phone: Music (Key & scale)
- does: Moves everything that sounds up or down together, from an octave up to two octaves down, by half and whole tones, 3rds, 4ths and 5ths: every shape, arrangement and piece, and MIDI out. The sustained bass, pad and Bass voices take the new key at the nearest octave. Key and chord names keep the written key; Tonality shows the shift.
- guide: notes-and-chords.md
- find: Transpose
- test: transpose.test.mjs :: Transpose moves every struck note and keeps the low end clear
- test: studio.browser.mjs :: Transpose lowers the whole scene, and opening a scene keeps the Master volume

### OCTAVE-RANGE · Octave range
- where: desktop and phone: Music (Key & scale) · hidden for a piece, which plays as written
- does: As written (absent), One or Two octaves wider (`octaveRange`): struck notes under middle C sound an octave lower, and at Two those from the C above it an octave higher. Names, order and own notes hold; Bass voices, the sustained bass and the pad stay. Base octave goes from 2 to 5.
- guide: notes-and-chords.md
- find: Octave range
- test: transpose.test.mjs :: Octave range spreads the notes, keeps their names, order and distinctness, and leaves bass and pieces alone
- test: transpose.test.mjs :: Transpose moves every struck note and keeps the low end clear

### TUNING · Tuning
- where: desktop and phone: Music (Key & scale), beside Transpose
- does: The A above middle C (`tuning`): 440 Hz (absent), 432 or 444, which puts the C above middle C at 528 Hz. Everything that sounds moves together, as loud as before; only the playing speed of rendered notes changes. MIDI out keeps its note numbers. No claims: see [sound-and-wellbeing.md](sound-and-wellbeing.md).
- guide: notes-and-chords.md
- find: Tuning
- test: swell.test.mjs :: Chord swell, Swell fade and Tuning are checked when a scene opens
- test: studio.browser.mjs :: Chord swell measured offline: it lands on the change, rises, fades to nothing and stays under the ceiling; Tuning keeps every level

### PROGRESSION · Chord progression
- where: desktop and phone: Music
- does: Turns the chord sequence on or off (the edited sequence is kept), and adds or removes chords.
- guide: notes-and-chords.md
- find: Chord progression | Add chord | Remove last
- controls: On | Off
- test: studio.browser.mjs :: disabling and restoring harmony keeps the edited sequence
- test: harmony.test.mjs :: one simulated hour schedules each chord once, even when no orbit strikes

### PROGRESSION-WRITER · Write progression
- where: desktop and phone: Music → Write progression
- does: Types chord names, slash chords or roman numerals, or picks an Example; Smooth voice leading; Apply progression.
- guide: notes-and-chords.md
- find: Write progression | Progression text | Examples | Voice leading | Apply progression
- test: progression.test.mjs :: written chord names replace the sequence and play with their own roots and slash bass
- test: chords.test.mjs :: roman numerals follow the scale: D minor uses its own degrees
- test: studio.browser.mjs :: write a progression by name, voice-lead it, invert a chord and keep it through reload

### HARMONY-WALK · Harmony walk
- where: desktop and phone: Music → Harmony walk (under Write progression, with Chord progression on)
- does: Writes a neo-Riemannian walk from the key's home chord into the progression and custom chords (the data Write progression writes): Hexatonic (PLPLPL, 6 chords), Octatonic (RPRPRPRP, 8), Every chord once (LR…, all 24 major and minor triads) or a seeded closed Free walk (6–24 chords, never undoing a step); Add colour Triads, Sevenths (maj7/m7) or Ninths (maj9/m9) over smooth triad voice leading; Walk timing keeps Change chord or fits the walk into one cycle (warns under 40 s chords; Individual voices only); the timing line states each chord's length and the whole walk's, measured as playback moves the chords (Conversation: one chord a phrase, the last of each conversation held through its release; Harmonograph: one a drawing; Repeating groups: Advance by); the bass plays each root; on Individual voices it turns on Scale follows chord.
- guide: notes-and-chords.md
- find: Harmony walk | Walk | Add colour | Walk length | New walk | Apply walk | Walk timing
- test: walk.test.mjs :: P, L and R undo themselves, keep two common tones and move one note by a step
- test: walk.test.mjs :: Hexatonic, Octatonic and Every chord once close their cycles; LR visits all 24 triads
- test: walk.test.mjs :: Free walk is deterministic per seed, closed and never undoes a move
- test: walk.test.mjs :: the home chord is the tonic triad, or the relative chord when the scale has none
- test: walk.test.mjs :: walk voicings move by common tones and colour sits over the triad
- test: walk.test.mjs :: a walk writes the progression and voicings, round-trips through save, validate and backup, and the bass plays each root
- test: walk.test.mjs :: Fit to one cycle spreads the walk over the cycle and hands a Changes chord bass back to the clock
- test: walk.test.mjs :: Every chord once, Free walk and colours on Long Arc and Low Tide stay within their recorded calm-bar results
- test: walk.test.mjs :: Hexatonic and Octatonic pass the calm bar on Long Arc and Low Tide
- test: studio.browser.mjs :: Harmony walk: Hexatonic in Low Tide walks the chord readout through six chords
- test: walk.test.mjs :: the whole walk is timed window by window: a phrase, a drawing, the clock or Advance by
- test: studio.browser.mjs :: Harmony walk timing: hidden in a Conversation and a Harmonograph, whose line states one chord a phrase or a drawing

### SCALE-FOLLOWS-CHORD · Scale follows chord
- where: desktop and phone: Music → Chord progression, under Custom chords (Individual voices)
- does: Melody voices (composed degrees, a voice ladder's tensions, and the Scale steps, Pentatonic and Chord arpeggio shapes) take each custom chord's own major or minor scale on its root (chordMode), so they follow chords outside the key; the calm bar hears strikes in that scale. Off or absent: the key's scale, as before.
- guide: notes-and-chords.md
- find: Scale follows chord
- test: walk.test.mjs :: Scale follows chord changes nothing when absent and follows each walk chord when on
- test: walk.test.mjs :: melody shapes read each chord’s own scale when the scale follows the chord

### CUSTOM-CHORDS · Custom chords
- where: desktop and phone: Music → Custom chords
- does: Edits one chord's root and semitone intervals, inverts it and names it (Apply chord).
- guide: notes-and-chords.md
- find: Chord position | Chord root | Chord intervals | Invert down | Invert up | Suffix
- controls: Apply chord | Use scale chord
- test: studio.browser.mjs :: custom chord and bass interval can be changed and restored
- test: chords.test.mjs :: invert rotates close voicings and round-trips

### BASS · Bass instrument, octave and tuning
- where: desktop and phone: Music
- does: The sustained bass under the chords: instrument (Pure sine, Sub bass, Bowed bass, Pipe organ, Drawbar organ and Low strings, which match the sustained bass voices of those names, and String section and Reed organ, rendered loops that match the Pad instrument), octave and a semitone offset. Deep (−1) already reaches G0 to F♯1, so the range stays −1 to +1; Bass voice octave (BASS-VOICES) lowers the struck Bass voices.
- guide: notes-and-chords.md
- find: Bass instrument | Bass octave | Bass tuning
- test: simulation.test.mjs :: bass sounds one octave below the melody
- test: sound-quality.test.mjs :: the sustained bass family holds, stays low and clear of the melody, and sits under Warm Bass
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable

### PAD · Pad instrument
- where: desktop and phone: Music → Bass & pad, under Bass instrument
- does: The sound of the held chord (`padSound`): Pure tones (absent, the original oscillators), String section, Soft choir, Reed organ or Glass harmonica. Each is a seamless rendered loop of about 11 s, as loud as the pure tones (A-weighted), prepared in idle time; a chord whose loops are not ready starts on the pure tones and crossfades within the chord. A note held into the next chord carries on in phase. ▶ plays each choice. Keep sound carries it.
- guide: notes-and-chords.md
- find: Pad instrument
- test: sound-quality.test.mjs :: the chord beds loop without a seam, in tune, and move slowly at the level they report
- test: memory.test.mjs :: a chord bed starts on oscillators, its loops take over during the chord, and later chords start on loops
- test: studio.browser.mjs :: Sound quality: rendered chord beds match the oscillators' level, with no click at the loop point, a chord change, a stop or the takeover
- test: studio.browser.mjs :: Pad instrument: a rendered pad is chosen in Music, heard with ▶, kept through reload and returned to Pure tones

### CHORD-SWELL · Chord swell
- where: desktop and phone: Music → Bass & pad, above Bass root and Chord pad
- does: Off (absent), Soft or Deep (`chordSwell`). At each change to another chord the new chord rises for up to 1.6 s, a deep note on its bass lands on the change, a few chord tones shimmer above, and all of it has faded after Swell fade (`swellFade`: 4, 8 or 14 s; at most 80 % of the chord). Between changes the steady bass and pad sink by about 4 or 8 dB. The deep note follows Bass root and the chord follows Chord pad, both with Ambience; chords under 12 s swell less. Night plays Soft, slower and quieter. A Conversation keeps its silence and swells from the change. MIDI out sends the chord bed's bass note at each change, as it does without a swell. Keep sound carries it. `swellGlow` in `src/engine/swell.ts` gives the picture its strength.
- guide: notes-and-chords.md
- find: Chord swell | Swell fade
- test: swell.test.mjs :: a swell comes with every chord that changes, fades within it, and never where nothing changes
- test: swell.test.mjs :: each change is scheduled once, ahead of its rise; an edit or a seek in the rise starts it again, one that keeps the chord does not
- test: swell.test.mjs :: Chord swell, Swell fade and Tuning are checked when a scene opens
- test: studio.browser.mjs :: Chord swell measured offline: it lands on the change, rises, fades to nothing and stays under the ceiling; Tuning keeps every level
- test: studio.browser.mjs :: Chord swell, Swell fade and Tuning are chosen in Music, undone and kept through reload

### ECHO · Echo time and wet filter
- where: desktop and phone: Mix → Echo & space, beside Delay (in Music until 2026-12-23)
- does: Sets the echo delay and how dark the effects return is.
- guide: mix.md
- find: Echo time | Wet filter
- test: clicks.test.mjs :: an echo time change ducks the delay output and jumps rather than glides

### MELODY-SHAPE · Melody shape and melodic motion
- where: desktop and phone: Music (Individual voices)
- does: Scale steps, Chord arpeggio or Pentatonic give melody voices one ordered set of distinct notes; Melodic motion moves them together.
- guide: notes-and-chords.md
- find: Melodic motion | Melody shape
- test: layout.test.mjs :: each Melody shape gives melody voices ascending, distinct pitches in voice order (by speed with a sweep order)
- test: layout.test.mjs :: melodic motion moves the whole shaped set together
- test: studio.browser.mjs :: Pitch layout and Melody shape are chosen in Visuals and Music, explained, and kept through reload
- test: mobile.browser.mjs :: phone: Pitch layout and Melody shape are reachable and saved

### CHORD-CLOCKS · When the chord changes
- where: desktop and phone: Music
- does: Voices: Change chord sets how much of a cycle each chord lasts; a span outside the list (a discovery's bass clock) shows as its own selected entry, e.g. "Every 1/12 cycle · on each bass strike". With a Bass voice set to Changes chord (BASS-VOICES) it shows "On each strike of ‹voice›" and choosing a span returns to the clock. When a run comes home changes the chord every so many runs: a run is over as the slowest melody voice strikes (every voice has played by then), or, for groups on Cycle, as the last note of the last group lands. The menu offers the counts that make a chord of 40 s to 3 minutes; a first chord under half a run is given one more. Stored as `chordRuns` (1 to 64); absent, as before. A Conversation, a Harmonograph and a piece already change on a moment of their own, so they have no such choice. Groups: Advance by Strike, Hold, Timer or Cycle; Chord sound Resonate, Sustain or Notes only; Strike pitch picks the chord that supplies the cue note.
- guide: notes-and-chords.md
- find: Change chord | Advance by | Chord sound | Strike pitch | Timer seconds
- controls: Group | Copy | Note
- test: ensemble.test.mjs :: hold, interval, lap and silent chord changes are independent
- test: chord-runs.test.mjs :: a chord by runs changes exactly as the slowest voice comes home, on a strike it already has, wherever you seek
- test: chord-runs.test.mjs :: by the first change every voice has played, and a strike on the change sounds the new chord
- test: chord-runs.test.mjs :: repeating groups change as the last note of the phrase lands, and other clocks keep their own time
- test: chord-runs.test.mjs :: runs are saved, shared and refused when they make no sense; a clock or a fitted walk takes them away
- test: chord-runs.test.mjs :: scenes whose chords wait for the runs keep the calm bar
- test: studio.browser.mjs :: Change chord waits for the runs in voices and groups, the Moon is chosen, and both survive a reload
- test: ensemble.test.mjs :: selected group, copy and slot drive harmony for a virtual hour despite drift
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload

### SHARED-MUSIC · Music shared by every shape
- where: desktop and phone: Music with a stacked scene
- does: Music settings reach every shape layer; each shape keeps its own instrument.
- guide: notes-and-chords.md
- test: shared.test.mjs :: Music edits reach every shape, while instrument and untouched saved shapes keep their own values
- test: studio.browser.mjs :: ducking shows its prerequisite, group pan shows its automatic spread and shapes share Music settings

## Mix

### MIX-PRESETS · Mix presets
- where: desktop and phone: Mix
- does: Clear notes (default), Dry notes and Original balance notes against ambience in one press.
- guide: mix.md
- find: Clear notes | Dry notes | Original
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload
- test: mix.test.mjs :: mix changes preserve transport position and existing voices

### RESONANCE · Resonance and Deep resonance
- where: desktop and phone: Mix
- does: Adds low body, key-tuned sympathetic strings and a bloom at full alignments; 0% is the original sound.
- guide: mix.md
- find: Resonance | Deep resonance
- test: mix.test.mjs :: resonance off keeps the original limiter, a transparent shaper and no extra voices
- test: mix.test.mjs :: resonance adds body, tuned sympathetic strings, softer ducking and one bloom per full alignment

### MIX-LEVELS · Levels and effects
- where: desktop and phone: Mix
- does: Struck notes, Ambience, Effects, Air, Bass root, Chord pad, Reverb, Delay and Feedback.
- guide: mix.md
- find: Struck notes | Ambience | Effects | Air | Bass root | Chord pad | Reverb | Delay | Feedback
- controls: Mix
- test: mix.test.mjs :: mix levels are independent and simultaneous strikes duck the pad only once
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable

### SPACE-DEPTH · Chorus, Reflections and Shimmer
- where: desktop and phone: Mix → Echo & space, under Space & depth
- does: Opt-in depth for every scene, each 0–100% and off by default (absent or 0 builds nothing and sounds exactly as before). Chorus: three slow, detuned doublings of the notes (9–25 ms, panned apart) for width, with Chorus rate (0.05–1 Hz). Reflections: eight decaying early reflections 7–67 ms after each note, alternately left and right and slightly darkened, with Room size (50–150%) spacing them. Shimmer: quiet partials an octave and a twelfth above each strike (its own 2nd and 3rd harmonics), with a slow attack, into the reverb alone; Night halves it. All three return through Effects; live edits glide, and a new Room size dips the taps and jumps while silent.
- guide: mix.md
- find: Chorus | Chorus rate | Reflections | Room size | Shimmer
- test: depth.test.mjs :: chorus, reflections and shimmer absent or at 0 build no nodes and leave the original graph
- test: depth.test.mjs :: space and depth build once, move only their sends, and retime the room while silent
- test: depth.test.mjs :: shimmer adds two partials per strike to the reverb alone, inside the budget, and fades on a hard stop
- test: depth.test.mjs :: space and depth round-trip through saved scenes, sound kits and Night
- test: depth.test.mjs :: Keep sound carries space and depth into a shuffle whose link and backup rebuild it exactly
- test: studio.browser.mjs :: chorus, reflections and shimmer measured offline: energy where expected, peaks under the ceiling, no clicks
- test: studio.browser.mjs :: Space & depth dials set Chorus, Chorus rate, Reflections, Room size and Shimmer, and they persist through reload
- test: mobile.browser.mjs :: phone: every editor and the desktop control inventory are reachable by touch

### MIDI-CONNECT · Connect MIDI and DAW setup
- where: desktop and phone: Mix, MIDI (Jump to MIDI), below Space & depth. Browsers without Web MIDI (Safari, iPhone) show a plain note.
- does: Connect MIDI asks the browser for MIDI only when pressed, starts the audio in the same click, and lists inputs and outputs (pressed again, it looks for new devices). The other MIDI controls show once connected. DAW setup explains the IAC Driver (Mac), Pianoteq, Logic Pro, Bitwig, Ableton Live and loopMIDI (Windows). Settings and knob maps stay in this browser, never in scenes or backups; a scene sounds exactly as before while MIDI is off.
- guide: midi.md
- find: Connect MIDI | DAW setup
- test: midi.test.mjs :: audio-clock times become Web MIDI timestamps, and velocity is always a note-on
- test: studio.browser.mjs :: MIDI out: Low Tide sends ordered notes and clock to a fake output, a pause ends every note and Panic sends all notes off
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Still Water
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Sixfold
- test: studio.browser.mjs :: Find a tool opens every entry or explains its prerequisite · Between the Words
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Still Water
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Sixfold
- test: mobile.browser.mjs :: phone: Find a tool opens every entry or explains its prerequisite · Between the Words

### MIDI-IN · Play a MIDI keyboard over the scene
- where: desktop and phone: Mix, MIDI (once connected)
- does: MIDI input picks one keyboard or all inputs. Keys play Keyboard sound (Scene instrument, named, or any other, your sounds included, with ▶ to listen) through the Mixer's notes bus at the key's velocity, with the sustain pedal; a user sound plays its own design, rendered first. A key struck again, All notes off from the keyboard, a disconnected input and a hard stop all end held notes, so nothing hangs.
- guide: midi.md
- find: MIDI input | Keyboard sound
- test: midi.test.mjs :: Learn maps a knob to Pace for this keyboard, kept in this browser; the pedal holds notes and a disconnect lets go
- test: midi.test.mjs :: hand notes play at the key's velocity until released, and a hard stop ends any still held
- test: sounds.test.mjs :: a note played by hand on a MIDI keyboard plays a user sound's design, rendered first
- test: studio.browser.mjs :: MIDI keyboard: Keyboard sound lists your sounds by name, and a key plays a user sound

### MIDI-CHORDS · Record chords and play chords into the scene
- where: desktop and phone: Mix, MIDI (once connected); the chords land in Music, Chord progression
- does: Record chords lists each chord held on the keyboard and let go (notes held together for 80 ms; an arpeggio, even a legato one, is left out), named and voiced as played (slash chords when the root is not lowest). Add to progression appends them to Music's progression (turning it on), Replace progression replaces it, as Write progression does: a scale degree and a custom voicing per chord, so Undo, saving and validation work as usual. Undo chord drops the last one from the list. Play chords into scene makes each held chord the chord sounding now (an ordinary edit, undone by Undo or Reset preset).
- guide: midi.md
- find: Record chords | Play chords into scene | Add to progression | Replace progression | Undo chord
- test: midi.test.mjs :: chord capture: notes held together make one chord, arpeggios and quick overlaps do not
- test: midi.test.mjs :: held chords are named and voiced as played, and written into the progression they round-trip through validation
- test: studio.browser.mjs :: MIDI in: a learned knob moves Pace, a held chord records into Music's progression, and a chord played into the scene replaces the chord now

### MIDI-KNOBS · Knobs and faders
- where: desktop and phone: Mix, MIDI, Knobs and faders (once connected)
- does: Learn maps the next knob or fader (control change and channel) to Pace, Density, Depth, Space, Warmth or Drift (Feel) or Reverb, Shimmer, Chorus or Master volume (Mix); one knob moves one target. Maps are kept per input device in this browser (resonance.midi.knobs.v1), not in scenes. Values glide (40 ms) and apply at most every 50 ms; a sweep is one Undo step, and Feel dials move from the scene as the sweep began, as Feel's own dials do, so turning back to the start restores it. With All inputs every keyboard shares one map; choose an input to give it its own.
- guide: midi.md
- find: Knobs and faders
- test: midi.test.mjs :: knobs glide to their value, apply at most every 50 ms, and always reach the last value
- test: studio.browser.mjs :: MIDI in: a learned knob moves Pace, a held chord records into Music's progression, and a chord played into the scene replaces the chord now
- test: midi.test.mjs :: Learn maps a knob to Pace for this keyboard, kept in this browser; the pedal holds notes and a disconnect lets go

### MIDI-OUT · Notes out to a DAW
- where: desktop and phone: Mix, MIDI (once connected)
- does: MIDI output sends every strike the Mixer schedules as note-on and note-off, timed with Web MIDI timestamps from the audio clock (AudioContext.getOutputTimestamp), velocity 1–127. Note routing: Internal sounds (nothing sent), MIDI only (the strikes are silent here; Keep chord bed keeps the bass and pad), or Both. MIDI channels: One channel, By role (melody, bass on the next channel, drums on 10), By group (voice group, pattern group, Conversation part, or shape layer) or By voice (up to 16), from First channel. Chord bed channel sends the sustained bass and pad, held for each chord. MIDI clock sends Start, 24 pulses a beat at the playback BPM, and Stop. Notes wait in a queue and go out 60 ms before they are due, so pause, seek, a new scene, a new output or leaving the page end every note after its own note-on; a key struck again ends the note before it. Panic ends them all, then sends sustain off, All sound off and All notes off on all 16 channels. A worker clock keeps notes going while the tab is in the background.
- guide: midi.md
- find: MIDI output | Note routing | Keep chord bed | MIDI clock | MIDI channels | First channel | Chord bed channel | Panic
- test: midi.test.mjs :: channels: one for all, by role with bass on its own and drums on 10, by group, and by voice up to 16
- test: midi.test.mjs :: the note queue sends only what is due, and a key struck again ends the note before it
- test: midi.test.mjs :: a stop ends every sent note at or after its own note-on, and drops what was not sent
- test: midi.test.mjs :: MIDI clock: Start, then 24 pulses a beat at the playback BPM, a new tempo from the next pulse, then Stop
- test: midi.test.mjs :: Low Tide sends ordered note messages from the audio clock, MIDI only silences the strikes, and stop, seek and a new scene leave no note hanging
- test: midi.test.mjs :: without a listener every strike sounds as before, and Both keeps the sound while sending
- test: midi.test.mjs :: Panic ends sent notes, then sends sustain off, All sound off and All notes off on every channel
- test: studio.browser.mjs :: MIDI out: Low Tide sends ordered notes and clock to a fake output, a pause ends every note and Panic sends all notes off

### DUCKING · Ducking
- where: desktop and phone: Mix (needs Chord progression)
- does: Briefly lowers the ambience at each strike so notes stay clear; Recovery sets how fast it returns.
- guide: mix.md
- find: Ducking | Recovery
- test: studio.browser.mjs :: ducking shows its prerequisite, group pan shows its automatic spread and shapes share Music settings
- test: mix.test.mjs :: mix levels are independent and simultaneous strikes duck the pad only once

### HEADPHONES · Headphones
- where: desktop and phone: Mix, below the levels
- does: Binaural sound for headphones and earbuds. Each strike comes from a direction on an arc in front of the listener, ear to ear, taken from its pan (a piano's from its key), through the browser's HRTF panner; notes under C3 stay in the middle. The panner's own colour is evened out, so a scene keeps about its stereo balance and level. Kept on this device, never in a scene. Off builds nothing. A browser that cannot do it, or is not ready yet, plays in stereo. Recordings sound as you hear them. The chord bed, echo and hand-played notes stay in stereo. It does not follow head movement.
- guide: mix.md
- find: Headphones
- test: headphones.test.mjs :: Off builds nothing, and strikes stay in stereo until the test tone comes through
- test: headphones.test.mjs :: each strike goes to a shared direction from its pan, bass stays in the middle, and Off returns to stereo
- test: headphones.test.mjs :: a hard stop shuts what is still in the panners, and the next strike gets new ones
- test: studio.browser.mjs :: Headphones gives notes a direction, is remembered on the device, and is found by plain words

### SOFT-HIGHS · Softer high notes
- where: desktop and phone: Mix, below the levels
- does: Off, Soft or Softest. Takes the bite out of high notes: each strike from A5 up passes a low-pass of its own and starts more slowly (an attack of at least 12 ms at C6 and 24 at C7 on Soft, 17 and 34 on Softest), more so the higher it is. Lower notes, the scene and the timing stay as they are, and a whole scene keeps its loudness within 1 dB. It starts with the next note. Kept on this device, never in a scene. Off builds nothing. Works with Headphones and Night mode. Recordings sound as you hear them. The chord bed, Chord swell and hand-played notes are left as they are.
- guide: mix.md
- find: Softer high notes
- test: soft.test.mjs :: Off builds nothing; on, only high strikes get a low-pass and a slower attack, from the next strike
- test: soft.test.mjs :: higher notes are softened more, and Softest more than Soft
- test: soft.test.mjs :: a player keeps the choice when its audio starts again, and Night keeps its longer attack
- test: studio.browser.mjs :: Softer high notes changes the notes while playing, is remembered on the device, and is found by plain words

### SOUND-DELAY · Sound delay
- where: desktop and phone: Mix, below the levels
- does: The stage follows what is heard, not the audio clock: it waits for the output delay the browser reports, plus Sound delay (0–600 ms, kept on this device) for a car or Bluetooth speaker. Recordings and MIDI are not shifted.
- guide: mix.md
- find: Sound delay
- test: sync.test.mjs :: the stage waits for the speaker: the reported delay plus Sound delay, and not before a new scene's start
- test: studio.browser.mjs :: Sound delay holds the picture back, is remembered, and is found by plain words

### MASTER-VOLUME · Master volume
- where: desktop: below the editor · phone: bottom of the editor panel
- does: Overall output level. It stays where you set it when another scene opens.
- guide: mix.md
- find: Master volume
- test: studio.browser.mjs :: Transpose lowers the whole scene, and opening a scene keeps the Master volume
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable
- test: mix.test.mjs :: Master volume comes last: it only scales, 100 is the safe most, and Night leaves it alone
- test: studio.browser.mjs :: Loudness: no scene is faint, and none is too loud at full Master volume
- test: engine.test.mjs :: shuffle preserves volume and isolates layers

## Visuals

### PITCH-LAYOUT · Pitch layout
- where: desktop and phone: Visuals
- does: Low inside → high outside (default), High inside (high notes in the middle; with a Descending phrase it falls outward), Voice order, or Speed order; only the drawing moves. Voice groups on a clean ladder draw as one band of lanes each, bands in register order, pitch rising within a band; Lissajous strike points run outward with the lanes. Speed order (individual voices) ignores bands: the fastest voice takes the inner lane (the shortest rod) and no lane turns faster than the one inside it, so the melody draws one pendulum wave; equal speeds sit side by side (with Copies share rings, one ring per speed, an extra one only where two start at the same angle); a note under the control says when speed order mixes the pitches (Discovery's upper bands turn faster than its lower band); Repeating groups draw it as Low inside.
- guide: look.md
- find: Pitch layout
- test: layout.test.mjs :: crossing times are bit-identical under every Pitch layout and Melody shape
- test: layout.test.mjs :: Low inside: inner orbits and short pendulums play low, in every preset and 100 v3 scenes
- test: layout.test.mjs :: High inside reverses the lanes and Voice order keeps the voice numbers
- test: visual-layout.test.mjs :: each voice band rises along its arm: low notes inside, high outside
- test: studio.browser.mjs :: Pitch layout and Melody shape are chosen in Visuals and Music, explained, and kept through reload
- test: visual-layout.test.mjs :: Speed order draws one wave: fastest inside, no lane faster than the one inside it, strikes unchanged
- test: visual-layout.test.mjs :: Pitch layout absent or Low inside draws exactly as before Speed order existed
- test: studio.browser.mjs :: Speed order draws the fastest voices inside, says when it mixes the pitches and is kept through reload

### SHARE-RINGS · Copies share rings
- where: desktop and phone: Visuals → Strike points & pitch layout (Individual voices)
- does: A switch, off by default: voice groups that are copies of each other (the same speeds, voice for voice) draw on one block of lanes, so their arms sit at equal radii, rod lengths or string places and turn as true rotations; pitch still rises from inside out; copies that start at the same angle keep their own lanes, so no body hides another (on Spokes each copy has its own spoke, so they share too; on Plate copies ring one pattern and keep their own wheels; Seeds keeps a run of its spiral for each voice; Epicycles keeps an arm of its chain for each voice); Ripples and Path intersections keep their own places, with a note; saved with the scene and carried by Keep look; only the drawing moves.
- guide: look.md
- find: Copies share rings
- test: visual-layout.test.mjs :: Copies share rings: copies sit at equal distances on every view but Ripples, still rising inside to outside
- test: visual-layout.test.mjs :: Copies share rings off or absent draws exactly as before and never moves a strike
- test: library.test.mjs :: Copies share rings is saved, validated, kept by Keep look and carried through backups
- test: studio.browser.mjs :: Copies share rings switches on in Visuals, explains itself and is kept through reload

### SEED-SPIRALS · Seed spirals
- where: desktop and phone: Visuals → View (Individual voices)
- does: A switch, off by default, for the Seeds view; Sunflower turns it on. Each melody strike sends light along the spiral arm through its seed, out to the rim and in to the centre: a bright bead runs ahead and the arm glows on behind it, quicker to fade on fast voices. An arm follows one family of Fibonacci spirals (1, 3, 8, 21, 55 lean one way; 2, 5, 13, 34, 89 the other), taking the nearest seed of its family each step, through empty sockets too, so it shows where seeds will fall. Voices' arms lean in turn from the centre out, so neighbouring runs draw spirals crossing each way. When two melody voices strike on the same beat between reunions (never on a near miss), the second leans the other way and the light runs from each struck seed to the seed where the two spirals cross, which flares. Each bass strike sends a ring out from the centre to the rim, lifting the seeds it passes. A seed stays brightest until its run's next seed falls, then dims over a fourteenth of the cycle to a floor, so each run's newest seeds, its growth front, read clearest and travel from the run's inner edge to its outer edge; the bloom at the reunion lights the whole head again. Everything follows the strikes the audio plays, from the beat alone, so seeking and captures draw the same frame. Detail caps the arms lit at once (10, 10, 5, 2) and the meetings drawn (3, 3, 2, 1), fewer in proportion past 30 voices. Saved with the scene and carried by Keep look; off or absent draws exactly as before; never set by Randomize, Discovery or New scene; only the drawing changes.
- guide: views.md
- find: Seed spirals
- test: seeds.test.mjs :: Seed spirals: each arm follows one family of Fibonacci spirals from the centre to the rim
- test: seeds.test.mjs :: Seed spirals: settled seeds dim and the newest are brightest, a growth front in every run, until the reunion lights the whole head
- test: seeds.test.mjs :: Seed spirals: a strike lights its spiral from the struck seed outwards, the bass sends a ring, and two voices that meet light the way between them
- test: seeds.test.mjs :: Seed spirals off or absent draws exactly as before; on, Detail caps the arms and every frame is finite at 88 voices
- test: seeds.test.mjs :: Seed spirals is saved, validated and kept by Keep look
- test: studio.browser.mjs :: Seeds: choose it, play, the strikes drop seeds on the head, Seed spirals lights them, and it survives a reload

### GREAT-TABLE · Great table
- where: desktop and phone: Visuals → View, under View when it is Billiards (Individual voices)
- does: A switch, off by default, for the Billiards view; Corner to Corner turns it on. The bass voice that brings the chords (else the slowest bass) leaves the small tables in the middle and rolls round one upright table nearly as large as the stage, wide on a desktop and tall on a phone. It lands on a rail as it strikes, so exactly as the chord changes, and light runs slowly along the rail from there. It starts in the top left corner and is back there with the others. Without a Bass voice nothing changes, and the text under the button says so. Only the drawing changes. Stored as `greatTable`; Keep look carries it.
- guide: views.md
- find: Great table
- test: billiards.test.mjs :: Great table: the chord leader rolls round the whole stage and lands as each chord changes; the rest is as before
- test: studio.browser.mjs :: Part slowly respaces the voices, says when they meet and is one Undo; Great table shows on Billiards alone

### CUE-LEAD · Strike cues
- where: desktop and phone: Visuals
- does: A shrinking ring around a diamond shows a note about to play; Cue lead sets how early.
- guide: look.md
- find: Cue lead
- test: recall.test.mjs :: virtual slow clocks keep onset, cue and chord timing in real seconds

### LOOK · Palette and light
- where: desktop and phone: Visuals
- does: Palette, Star field, Trail, Bloom and Links. On Plate, Links draws nothing (the sand joins the voices; a note says so). On Epicycles, Trail also sets how long the figure stays bright as it is drawn.
- guide: look.md
- find: Palette | Star field | Trail | Bloom | Links
- test: plate.test.mjs :: Detail caps the sand at 6000, 4000, 2500 and 1200 grains, and every frame is finite at 88 voices
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable
- test: simulation.test.mjs :: names and visuals do not interrupt held notes, tempo edits preserve cycle position

### DETAIL · Detail (how much the stage draws)
- where: desktop and phone: Visuals → Color & light (every arrangement)
- does: Auto (default), Full or Light, kept on this device and never in the scene. Full draws everything at today's look; in the Conversation view the newest 89 seeds are at full strength and older ones dim to a floor, reflections show for the newest 89 notes and threads look back 89 notes. Light draws fewer bass current filaments, harmony waves and stars, and Plate's sand from 6000 grains at Full down to 4000, 2500 and 1200 (and fewer glowing lines at once), and Seeds' gold lattice (gone from the third level), empty sockets (gone at Light) and Seed spirals' arms and meetings, never the seeds, and the Orrery's woven lines from 6000 at Full down to 4000, 2500 and 1200, and Epicycles' figure from 2400 points a period down to 2000, 1400 and 900, with the arms' faint circles gone at Light, never the arms or the figure, and Moiré's gratings from six at Full down to six, five and four, and its field of glow from 176 cells a side down to 144, 112 and 80 (and never cells under 2.5 px), and Farey's circles from 600 at Full down to 420, 260 and 140, the simplest fractions kept, and the points Ringing's strands are drawn from, uses a lower pixel ratio on touch screens (these two cost the most), dims older seeds sooner, keeps reflections and threads to the newest 34 notes and hides the lattice's note names and dots. Auto steps down one level at a time while frames run long (median over 22 ms): the background first, then the pixel ratio, then the flower; it probes back up, waiting longer after each failed probe; steps that gain nothing carry on down, and if even Light gains nothing (a 30 Hz display) it returns to Full. Captures and recordings always draw in full. Long sessions stay bounded: conversations are cached four per scene and twelve in all, and the ?debug readout lists voices, strikes, recent strikes, cached conversations and what the Conversation view drew.
- guide: look.md
- find: Detail
- test: seeds.test.mjs :: Seeds draws every seed and socket, holds at most 3000 seeds, and every frame is finite at 88 voices
- test: epicycles.test.mjs :: the drawing: the figure so far, the finished figure fading after the return, arms that flash as they strike
- test: orrery.test.mjs :: Weave pairs, the line budget at every Detail level, and the fade
- test: moire.test.mjs :: Moiré gratings: melody voices that sound, inside out, capped by Detail with the whole register kept
- test: memory.test.mjs :: Auto detail steps down while frames run long, probes back up with backoff and leaves a 30 Hz display alone
- test: plate.test.mjs :: Detail caps the sand at 6000, 4000, 2500 and 1200 grains, and every frame is finite at 88 voices
- test: memory.test.mjs :: the Conversation view keeps every seed and caps reflections and threads at every detail level
- test: memory.test.mjs :: the conversation caches keep a few conversations however long the session or however many seeks
- test: memory.test.mjs :: playing straight through builds each conversation once: the cap never makes playback rebuild one
- test: memory.test.mjs :: two Conversation shape layers play straight through without rebuilding each other's conversations
- test: memory.test.mjs :: the Mixer's voice maps return to empty once the notes end, through long plays of dense scenes
- test: studio.browser.mjs :: long sessions stay bounded: heap, DOM nodes, listeners, voices and Conversation draw counts
- test: studio.browser.mjs :: Detail: Light draws a lighter Between the Words and stays on this device, not in the scene
- test: studio.browser.mjs :: desktop tool inventory keeps the core editors and advanced settings reachable

### ORBIT-PATH · Orbit path
- where: desktop and phone: Visuals, under View (Individual voices on Orbits)
- does: The shape every voice travels on Orbits: Circle (the default), or Square, Rectangle and Cross, the outlines Repeating groups use. Each turn is walked at one steady pace from the middle of the top side, so half a turn is the opposite side and voices at equal shares of a turn stand on one ray from the centre. Only the drawing changes: strikes, notes and timing are those of circles under every Note trigger. Rings, trails, strike points, cue rings, Links, Chains, Orbit flattening, Copies share rings and Motion follow the path. Hidden under Path intersections, whose circles set the timing, and on other views. Kept by Keep look; a shape layer has its own; Shuffle and Randomize never draw it.
- guide: views.md
- find: Orbit path
- test: orbit-path.test.mjs :: Orbit path: every strike is drawn at its marked place, on the path, under every trigger
- test: orbit-path.test.mjs :: Orbit path: voices that meet at one angle stand on one ray from the centre
- test: orbit-path.test.mjs :: Orbit path changes the drawing alone: strikes are the same, and without it circles are drawn
- test: orbit-path.test.mjs :: Orbit path stays on the stage, also as Motion turns it
- test: orbit-path.test.mjs :: Orbit path is saved, validated, shared, kept in a look and by Richer, and is a shape’s own
- test: orbit-path.test.mjs :: Orbit path is chosen by hand: no built-in scene, Shuffle or Randomize number has one
- test: studio.browser.mjs :: Orbit path squares the orbits, steps aside for Path intersections and is kept through reload

### CHAINS · Chains
- where: desktop and phone: Visuals → Color & light (both arrangements)
- does: A switch, off by default: Individual voices thread each voice group (the melody as one group without voice groups) on one thin, faint line in the group's colour, in lane order, low to high with Low inside, under the bodies (on Plate, through the group's wheels round the plate); Bass voices stay out. Repeating groups show each group's strand, the line Links draws, even with Links at zero. Saved with the scene and carried by Keep look; only the drawing moves.
- guide: look.md
- find: Chains
- test: visual-layout.test.mjs :: Chains thread each voice group once, low to high, and change nothing else
- test: visual-layout.test.mjs :: Chains add one short path per voice group at 88 voices
- test: library.test.mjs :: Chains is saved, validated, kept by Keep look and carried through backups
- test: studio.browser.mjs :: Chains switches on in Visuals in both arrangements and is kept through reload

### MOTION · Motion and Hold still
- where: desktop and phone: Visuals → Movement & background; Hold still also on the stage while the scene has Motion
- does: The whole figure moves in space with perspective, in every view and arrangement: Sway (gently to each side, facing you at each reunion), Turn (leans back and goes round) or Tumble (leans every way as it rolls). Closer look stays flat and comes nearer instead (1.75 times at Lean 60, 2.25 at 100): out at each reunion, near from a third to two thirds of a round, passing slowly to each side; Orbits, Orrery and Moiré keep every strike point in the picture, Cascade its pools, and lines keep their width as the space between them grows. Nearer parts are larger and brighter, farther ones smaller and dimmer. Lean sets how far, Motion speed how fast; a round takes a whole share or a whole number of the scene's reunions, near 80 s at the start and never under about 25 s, and rests at speed 0 (Closer look: stays near). Strikes, targets, links and the places a click plays move together. It belongs to the whole scene, never changes the sound, eases when changed, is kept by Keep look, links and backups, and is never drawn by Randomize, Discovery or New scene. Hold still turns the figure to the front while the music plays, a device setting, on from the start where the system asks for reduced motion. The figure also faces you while Edit shapes is open. Without Motion a scene draws as before.
- guide: look.md
- find: Motion | Lean | Motion speed | Hold still
- test: motion.test.mjs :: every scene’s motion comes round with its reunions, slowly, and never shows the figure edge on
- test: motion.test.mjs :: Closer look comes near and draws back at each reunion, keeps the strike points in the picture and lines thin
- test: motion.test.mjs :: the lens has every canvas member the views use
- test: motion.test.mjs :: a moving figure held still, or with its shapes being edited, draws exactly as without motion
- test: motion.test.mjs :: Motion and Backdrop are saved, shared and kept in a look, and bad values are refused
- test: studio.browser.mjs :: Motion: a click finds each voice where the turned figure draws it, Hold still stops the figure alone, and Backdrop is kept
- test: mobile.browser.mjs :: phone: Hold still sits on the stage while the scene has Motion, and a tap stops and frees the figure

### BACKDROP · Backdrop
- where: desktop and phone: Visuals → Movement & background
- does: What the background draws, for the whole scene: Currents (the bass currents and harmony waves), Chord light (a soft curtain for each note of the chord, in the note's own place and colour, crossing over as the chord pad does, so notes two chords share stay lit), Echo (larger, fainter copies of the figure drift out behind it after each reunion and come home at the next), Tide (a line of water for each voice; the water rises and the lines close into one at full alignment) or Moon (a moon goes round the figure once a chord, waxing as it comes, and fills the ring that waits behind the figure exactly as the chord changes, in every arrangement and on every chord clock; the light opens from there and fades with Swell fade; it carries the coming chord's colour. Chords under 16 s bring it every second, fourth, eighth or sixteenth change; with one chord, or Advance by Hold, it comes at full alignment, and with free timing only the ring shows. Hold still keeps it in the ring, waxing and waning. The Lake paints its own sky). Bass currents rest while another is chosen; the pools of chord colour stay, softer. Fewer folds, copies and steps at Light.
- guide: look.md
- find: Backdrop
- test: motion.test.mjs :: backdrops follow the scene: notes two chords share stay lit, echoes come home and the tide closes at a reunion
- test: chord-runs.test.mjs :: the moon is in its ring exactly at the change in every arrangement, after a seek as after playing
- test: studio.browser.mjs :: Motion: a click finds each voice where the turned figure draws it, Hold still stops the figure alone, and Backdrop is kept

### BACKGROUND · Bass currents and Pass time
- where: desktop and phone: Visuals
- does: Large background shapes that follow the root at their own pace.
- guide: look.md
- find: Bass currents | Pass time
- test: recall.test.mjs :: rate changes preserve motion phase, and background time stops with pause

### VIEWS · Individual views
- where: desktop: Visuals and the shape palette · phone: Visuals and Scene panel
- does: Orbits, Pendulums, Strings, Ripples, Lissajous, Cascade, Spokes (each voice moves in and out along its own spoke and plays at the rim of its band, low notes near the centre; copies of a voice group are arms evenly round the centre; Follow geometry adds the hub end; View rhythm plays Breath, one ring across the bands on the way in; bass voices breathe on short spokes inside) and Plate (cymatics: each voice is a small wheel at the edge of a square plate and plays as it touches it, with exactly Orbits' strike times; each voice rings one standing-wave pattern of the plate, the bass the simplest and the melody more intricate as pitch rises, following Pitch layout; sand gathers on the still lines of the patterns struck lately, each fading with the note's release, so the figure morphs as the voices move and blooms into one rich, mirrored figure when they meet; the struck pattern's lines glow in its voice's colour; Copies share rings lets copies ring one pattern; past 36 voices neighbouring voices share a pattern; Chains threads each group's wheels round the plate and Links draws nothing there; Follow geometry adds the far side of each wheel; never drawn by Randomize or Discovery, kept by Keep look and Keep rhythm; Detail sets the grains of sand) and Seeds (phyllotaxis: a sunflower head on one golden-angle spiral, seed n at n × 137.5° and √n out; each voice is a run of as many seeds as it has turns a cycle, the bass innermost, then the melody in Pitch layout's order, so low notes sit near the centre and high notes near the rim; each turn a voice travels a golden angle round and drops its next seed where it plays, with exactly Orbits' strike times; a rest or a silent voice drops none; under other Note triggers a seed still marks each turn and the glow follows the strikes; seeds glow when struck and settle in the voice's colour, the faint sockets of the whole head show where seeds will fall, and a gold lattice joins each seed to its nearest neighbours, so the Fibonacci spirals appear as the head fills; the head is whole at the reunion, blooms, then breathes out and fades as the new one starts; a voice that starts part of a turn round restarts its run at the reunion too; at most 3000 seeds, past that a seed takes more than a turn; each voice keeps its own run with Copies share rings; Follow geometry adds the point halfway to the next seed; View rhythm keeps the plain gate; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm) and Orrery (each voice a planet on its own circular orbit round a soft gold star, playing at the top with exactly Orbits' strike times; orbit sizes follow Kepler's third law from the voices' speeds (size as the period to the power ⅔), handed out smallest first in lane order, so low notes sit inside under any Pitch layout and, where the fastest voices play lowest as in the built-in pieces, every orbit is where Kepler puts it; speeds far apart are evened out, the innermost at least 0.15 of the outermost; bass voices circle close to the star; faint lines join pairs of planets at fixed moments of the cycle (Weave) and add up to a figure with as many petals as the difference in their turns, divided by any factor they share, that closes exactly at the full alignment, the newest lines brightest, the old figure fading as the next begins (Weave fade); conjunctions (two woven planets lined up with the star, found from each voice's motion, so Glide and quantize are followed; pairs that line up more than 48 times a cycle are not searched) glow, and the points where each pair lined up this cycle are joined in turn, a star polygon (Venus and Earth: a pentagram), for pairs that line up 3 to 12 times a cycle; the star breathes with the chords and flares when the voices meet; Angular coincidence makes the conjunctions strike; View rhythm keeps the plain gate; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm), Billiards (each voice a ball on a square table of its own, the tables nested on one corner, bass and low notes on the small inner ones; every ball leaves the top corner at a whole-number slope and meets a cushion exactly where it plays; under Play point the strike times are exactly Orbits', under View rhythm Slope sets them; each path is drawn faintly and glows as its ball strikes and where it has just rolled, the largest table shows the whole weave of its slope, light runs along a struck cushion and thin lines join balls that strike together; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm) and Moiré (each melody voice turns a fine grating as it circles on Orbits' rings, playing at the top with exactly Orbits' strike times: Rings centred a little way toward the voice, Spokes from a point toward it, or Lines along its radius (Grating); where neighbouring gratings overlap, their interference glows in the pair's colours as large, slow shapes (fans of rays for Rings, arcs and swirls for Spokes, broad waves for Lines) that change as often as the two voices' turns differ, twice as often for Lines, and clear as the voices meet, so the whole figure returns at the full alignment; the glow is the slow part of the gratings' product, worked out on a grid of cells and faded where it is finer than two grating spacings or wider than the stage, so nothing shimmers; a strike brightens its voice's grating and its glow for a moment, a bass strike lifts the whole light, and the light breathes with the chords; the glow fades where its fringes could sweep past faster than 1.5 to 3.5 times a second, so scenes with fast voices, or playback at 4× and up, show the faint lines alone and never flicker; the fine lines fade too while fast playback would make them race; at most six gratings (an even spread of the lanes, inner and outer kept), fewer at lower Detail; bass, drum and silent voices carry none; View rhythm keeps the plain gate; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm) and Farey (the rim is one cycle; every fraction a voice strikes at has a circle, larger the simpler the fraction and touching its Farey neighbours, with a ring inside for each voice that meets there; the voices ride a hand that goes round once a cycle, low notes deepest, and play as they touch the rim, with exactly Orbits' strike times; struck circles light, pass light to those they touch and stay lit until the reunion; a lens opens the rim round the hand where turns are many, and rests at fast playback; View rhythm adds Voices per fraction; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm) and Ringing (a braid round a ring that closes at the full alignment; a hand carries every voice round once from one to the next; under Method each bell's strand runs through a bead for each strike, first place innermost, neighbours crossing as they swap, the first bell's heavier and the stretch each bell is on brightest; any other voice weaves alone, touching its edge as it plays, low notes deepest, bass voices inside the ring; what has sounded stays lit; a way round too long to draw at once shows the part round the hand and rolls on; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm); Orbit flattening (Visuals → Camera & depth) tilts the rings on Orbits, with a note on other views and with Path intersections, and a note that the full 3D camera is in Repeating groups; switching keeps the music running.
- guide: views.md
- find: View | Orbit flattening
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable
- test: markers.test.mjs :: geometry uses reversals on strings, symmetry axes on curves and landings in Cascade
- test: spokes.test.mjs :: Spokes strikes exactly as pinned under every Note trigger
- test: spokes.test.mjs :: Spokes plays once a turn at the rim, rim and hub under Follow geometry, and keeps the plain gate under View rhythm
- test: spokes.test.mjs :: Spokes lanes: rims rise with pitch along each arm, every strike lands on its rim, the bass sits inside
- test: spokes.test.mjs :: Spokes arms: copies sit evenly round the centre and, with Copies share rings, at equal rims
- test: spokes.test.mjs :: Spokes at 88 voices: every voice on its own spoke and band, one finite frame with a ring per band
- test: plate.test.mjs :: Plate strikes exactly as pinned under every Note trigger
- test: plate.test.mjs :: Plate strikes as Orbits does under every Note trigger, for presets and Discovery v6
- test: plate.test.mjs :: Plate modes: the bass the simplest, the melody rising with pitch along each group, copies sharing a mode with Copies share rings
- test: plate.test.mjs :: Plate wheels sit outside the plate, apart, and every strike is drawn where its wheel touches the plate
- test: plate.test.mjs :: the sand is a function of the beat: the same beat gives identical grains, however it is reached
- test: plate.test.mjs :: after a strike the sand gathers on the struck mode’s nodal lines
- test: plate.test.mjs :: the plate blooms when the voices meet, and only then
- test: plate.test.mjs :: Plate is saved and validated, never drawn by Randomize or Discovery, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Plate: choose it, play, the strikes ring the plate and the sand moves, and it survives a reload
- test: seeds.test.mjs :: Seeds strikes exactly as Orbits and Plate do under every Note trigger
- test: seeds.test.mjs :: Seeds lanes: one golden-angle spiral, the bass inside, then the melody rising with pitch, a seed a turn
- test: seeds.test.mjs :: each strike drops one seed: the head shows the strikes so far this cycle, and is whole by the reunion
- test: seeds.test.mjs :: a seed a turn under every Note trigger, and the glow follows the strikes the audio plays
- test: seeds.test.mjs :: the head breathes at the reunion: the old head fades out as the new one starts, and blooms only when the voices meet
- test: seeds.test.mjs :: Seeds draws every seed and socket, holds at most 3000 seeds, and every frame is finite at 88 voices
- test: seeds.test.mjs :: Seeds is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Seeds: choose it, play, the strikes drop seeds on the head, Seed spirals lights them, and it survives a reload
- test: orrery.test.mjs :: Orrery strikes exactly as Orbits and Plate do under every Note trigger
- test: orrery.test.mjs :: Orrery lanes: concentric orbits sized by Kepler’s law, the bass inside, low notes inside, struck at the top
- test: orrery.test.mjs :: the weave closes at the full alignment: Venus and Earth draw a five-fold rose and a pentagram
- test: orrery.test.mjs :: the star flares when the voices meet, and only then
- test: orrery.test.mjs :: Orrery draws every line it plans, and every frame is finite at 88 voices
- test: orrery.test.mjs :: Orrery is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Orrery: choose it, play, the planets weave, Weave and Weave fade are kept, and it survives a reload
- test: billiards.test.mjs :: Billiards strikes exactly as Orbits until a Slope is chosen, and every strike is drawn on a cushion
- test: billiards.test.mjs :: Billiards draws at 88 voices, is validated, and is never drawn by Randomize, Discovery or New scene
- test: studio.browser.mjs :: Billiards: choose it, play, choose a Slope, and it survives a reload
- test: ringing.test.mjs :: each bell is drawn at its place in the row as it strikes, the ring closes at the coming round, and other voices touch their edge
- test: ringing.test.mjs :: Ringing draws a finite frame at 88 voices at every Detail level, and shows the part round the hand of a long course
- test: ringing.test.mjs :: Method is saved, validated and shared, and Ringing is never drawn by Randomize, Discovery or New scene
- test: farey.test.mjs :: Farey strikes exactly as Orbits and Plate do under every Note trigger, and without Voices per fraction
- test: farey.test.mjs :: circles: as many voices as a fraction divides, touching where |ps − qr| = 1, never overlapping, and each voice touches the rim at its fraction
- test: farey.test.mjs :: the lens opens where turns are many and rests when the hand goes round in under 30 s
- test: farey.test.mjs :: Farey draws within its Detail caps, finite at 88 voices, and lights the circle just struck
- test: farey.test.mjs :: Farey and Billiards keep their figures side by side: both validate and travel in a link, and each view reads only its own
- test: farey.test.mjs :: Farey is saved and validated, never drawn by Randomize, Discovery or New scene, and Mediant meets the calm bar
- test: moire.test.mjs :: Moiré strikes exactly as Orbits and Plate do under every Note trigger
- test: moire.test.mjs :: Moiré gratings: melody voices that sound, inside out, capped by Detail with the whole register kept
- test: moire.test.mjs :: the moiré returns as often as two voices’ turns differ, and all of it at the full alignment
- test: moire.test.mjs :: the moiré clears as the voices meet and blooms between: slow shapes, never finer than its cells
- test: moire.test.mjs :: a strike brightens its voice’s grating for a moment; fast voices and fast playback fade the glow and the lines, never flickering
- test: moire.test.mjs :: Moiré draws its gratings, and every frame is finite at 88 voices
- test: moire.test.mjs :: Moiré is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Moiré: choose it, play, the gratings interfere, Grating and Line density are kept, and it survives a reload
- test: spokes.test.mjs :: Spokes is saved and validated, and Keep look from a Spokes scene builds a scene that recalls exactly
- test: view-rhythms.test.mjs :: under Play point the four rotary views strike identically, and Pendulums and Strings match each other at twice the rate
- test: view-rhythms.test.mjs :: Long Arc strikes per cycle match the views plan table
- test: studio.browser.mjs :: Camera tilt and Camera turn move the same camera as a drag on the stage; 2D and older scenes keep theirs

### ORRERY-WEAVE · Weave, Weave fade and Line-up marks (Orrery)
- where: desktop and phone: Visuals → View, under View when it is Orrery (Individual voices)
- does: Weave chooses which planets the Orrery's lines join: each with its Neighbours (default), All pairs (the closest first), each With the outermost, or Off. Weave fade chooses how long the lines stay: the Whole cycle (default; the figure is complete at the full alignment and fades over a twelfth of the cycle, 3 to 12 s, as the next begins), or only the newest half (Long) or eighth (Short) of a cycle, fading with age, across the reunion, or Unravel: the pairs take turns through the cycle, inside first; each winds its own figure once (in a whole share of the cycle, 20 s or more, where its turns share a factor, else in one cycle), then the line joining it goes over the same way and takes up each line from the first. Settled lines are fainter there. Rays only keeps no line at all: just the ones joining the planets now, each faint until its planet plays, then lit while the note fades. Line-up marks (on by default) are the dots and straight lines that show where two woven planets lined up this cycle, and the glow of the newest; off, only the orbits and strike points stay (`orrery.marks`). Lines come from a fixed grid of the cycle (a multiple of 60 a cycle, 72 a turn of the faster planet, 360 to 1440), so the same beat always draws the same figure; Detail caps the lines over every pair at 6000, 4000, 2500 and 1200, and past the cap at 90 lines a pair only the closest pairs weave. Silent and Bass voices never weave. Saved with the scene as optional `orrery` fields (absent: the defaults); drawing only, never the timing. Hidden on other views: Find a tool points to View. The view and these controls load the first time a scene shows Orrery.
- guide: views.md
- find: Weave | Weave fade | Line-up marks
- test: orrery.test.mjs :: Rays only keeps no line and lights each ray as its planet plays; Line-up marks off leaves the rim clear
- test: orrery.test.mjs :: Unravel: each pair winds its own figure once, then takes it up from the first line as it passes
- test: memory.test.mjs :: an hour of the Orrery keeps no more lines or places than its first cycles, on every Weave fade
- test: orrery.test.mjs :: Weave pairs, the line budget at every Detail level, and the fade
- test: orrery.test.mjs :: Orrery is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Orrery: choose it, play, the planets weave, Weave and Weave fade are kept, and it survives a reload

### MOIRE-GRATING · Grating and Line density (Moiré)
- where: desktop and phone: Visuals → View, under View when it is Moiré (Individual voices)
- does: Grating chooses each voice's grating on the Moiré view: Rings (default; circles centred 7.5 % of the stage radius toward the voice, whose moiré is a fan of rays that opens and closes), Spokes (rays from a point 20 % of the radius toward the voice, turning with it, whose moiré is arcs and swirls) or Lines (straight lines along the voice's radius, whose moiré is broad waves while two voices are near each other's angle or opposite). Line density chooses how fine they are: Medium (default), Fine or Coarse; spacing is never under 4.5 px, so a phone never aliases. Saved with the scene as an optional `moire` field (absent: the defaults); drawing only, never the timing. Hidden on other views: Find a tool points to View. The view and these controls load the first time a scene shows Moiré.
- guide: views.md
- find: Grating | Line density
- test: moire.test.mjs :: Moiré gratings: melody voices that sound, inside out, capped by Detail with the whole register kept
- test: moire.test.mjs :: Moiré is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Moiré: choose it, play, the gratings interfere, Grating and Line density are kept, and it survives a reload

### EPICYCLES · Epicycles view, Arm spin, Arm lengths and Whole figure
- where: desktop: Visuals → View (Epicycles) and the shape palette; Arm spin, Arm lengths and Whole figure under View when Epicycles is chosen · phone: the same in Visuals and the Scene panel
- does: Epicycles is a View for Individual voices: a Fourier chain of turning arms. Each voice is one arm pinned to the tip of the arm inside it, the bass first and longest at the centre, then the melody in Pitch layout's order, so arms grow shorter and higher outward; each arm turns at its voice's speed and plays as it points straight up from its joint, with exactly Orbits' strike times (the strike is drawn at the top of the arm's faint circle round its joint); a struck arm flashes along its length; the tip of the last arm is a pen whose path, a finite Fourier series, closes exactly at the Full alignment return because every voice turns a whole number of times: the figure is drawn over the cycle, older parts dimmer (Trail keeps it bright longer), lights up whole as the voices come home, then breathes out and fades while the next one starts; with drift, a speed ratio or offsets that never return it keeps a rolling cycle that never closes. Arm spin: Forward (every arm one way, the default) or Alternate (every other arm backwards, which folds the figure into stars and petals). Arm lengths: Harmonic (1, 1/2, 1/3…, the default) or Golden (each 1/φ of the one inside it). Whole figure (off unless set; on for Rose Window and Mandala) shows all of the coming figure faintly from the first beat, so it fills the stage while the pen traces it; a path that never closes shows nothing extra. All three are saved with the scene, carried by Keep look and only move the drawing. Follow geometry adds the arm pointing straight down; View rhythm keeps the plain gate; each voice keeps its own arm with Copies share rings; Detail sets the figure's points and drops the arms' circles at Light; never drawn by Randomize, Discovery or New scene, kept by Keep look and Keep rhythm.
- guide: views.md
- find: Arm spin | Arm lengths | Whole figure
- test: epicycles.test.mjs :: Epicycles strikes exactly as Orbits and Plate do under every Note trigger, whatever the arms do
- test: epicycles.test.mjs :: Epicycles lanes: one chain, the bass first and longest, arms shorter and higher outward, each pointing straight up as it plays
- test: epicycles.test.mjs :: the pen draws a finite Fourier series that closes exactly at the return
- test: epicycles.test.mjs :: the drawing: the figure so far, the finished figure fading after the return, arms that flash as they strike
- test: epicycles.test.mjs :: Whole figure shows all of the coming figure faintly, only when it closes, and leaves the rest of the drawing alone
- test: epicycles.test.mjs :: Epicycles is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly
- test: studio.browser.mjs :: Epicycles: choose it, play, the pen draws the figure and the arms flash, Arm spin and Arm lengths are kept through reload
- test: studio.browser.mjs :: every individual view, five trigger choices, typed rhythms and instrument menus are reachable

### PATHS · Group paths and travel
- where: desktop and phone: Visuals (Repeating groups)
- does: Circle, Polygon, Star, Petals, Pendulum, Square, Rectangle or Cross paths (the last three with straight sides and soft corners, walked at one pace) with sides, twist and travel (Forward, Reverse, Alternate, Ease).
- guide: views.md
- find: Path | Travel | Sides | Twist
- test: ensemble.test.mjs :: path and camera edits leave music and sound tails intact
- test: parting.test.mjs :: Square, Rectangle and Cross: straight sides, soft corners, one steady pace
- test: view-rhythms.test.mjs :: Repeating groups strike the same under every view, trigger and path
- test: visual-layout.test.mjs :: pattern trails bend with their path, through the corners of polygons and stars
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload

### STRIKE-LINE · Strike line
- where: desktop and phone: Visuals (Repeating groups)
- does: Straight lines every note up on one line as it strikes; Curved keeps the older look.
- guide: views.md
- find: Strike line
- test: ensemble.test.mjs :: a straight strike line puts every lane's strike on one ray without changing timing
- test: ensemble.test.mjs :: new patterns start with a straight strike line, older saved patterns keep the curve

### CAMERA · 2D and 3D camera
- where: desktop: Visuals → More view and a drag on the stage · phone: Visuals → More view and a one-finger drag
- does: Shows group paths head on or as a 3D scene. In 3D, Camera tilt and Camera turn read and write the same camera as a drag on the stage; Zoom, 3D depth and Reset camera. In 2D a note says to switch to 3D. No new score fields: scenes without a camera stay 2D.
- guide: look.md
- find: 2D | 3D | Camera tilt | Camera turn | Zoom | 3D depth | Reset camera
- test: studio.browser.mjs :: Camera tilt and Camera turn move the same camera as a drag on the stage; 2D and older scenes keep theirs
- test: studio.browser.mjs :: drift, path, camera, mix, chord clocks and speed survive a saved preset reload
- test: mobile.browser.mjs :: the 3D camera turns with a one-finger drag on the stage

### MANY-VOICES-DRAWING · Large scenes on the stage
- where: desktop and phone: stage
- does: Up to 88 voices drawn in pitch order with thinner rings and smaller bodies; bass voices on their own lane.
- guide: look.md
- test: many-voices.test.mjs :: the stage at 88 voices: every lane drawn in pitch order, thinner and smaller than at 30
- test: bass.test.mjs :: bass strikes sit on their own lane, apart from the melody strike line

## Edit shapes

### LAYERS-PANEL · Layers (shape layers and their groups)
- where: desktop: scene rail, under Composition, above the shape palette · phone: Scene panel, same place
- does: The one list of the scene's shape layers, front first, like layers in an image editor: a small still picture of the shape, the name ("Halo · Pendulum path · 12 notes"; double-click or F2 renames) and an eye (shows or hides the drawing only; a hidden layer still plays), a speaker (mutes or unmutes its strikes; the row stays bright), Solo (any solo silences the layers without one; bass and pad carry on; a solo unmutes a muted layer) and a lock (Rhythm, Parts, Visuals, the shape properties, the shape palette and the stage refuse edits to it with a note; the eye, the speaker, Solo, group S and M, order and name still work, and Feel and scene-wide edits (Music, Mix, the look in Visuals) still reach what it does not keep as its own). A hidden row is dimmed. Until 2026-12-22 the eye hid and muted at once; an older scene's eye-off layer opens hidden and muted. Selecting a row makes Rhythm, Parts, Music, Mix, Visuals and the shape properties edit that layer (in Music and Mix its own sound and mix, SHAPE-OWN; from Feel the editor opens Rhythm), and the Editing line at the top of the editor names it ("Halo · locked", EDIT-SCOPE). Drag a thumbnail, or focus it and press the up and down arrows, to change the drawing order. The arrow opens the layer's voice groups (Bass, Low, Arpeggio, Middle, High), pattern groups, Conversation parts (Voice, Canons, Ticks, Root, Bed, Bowl) or Harmonograph pens as indented rows: selecting one opens it in Parts, and S and M solo or mute it. The header holds Edit shapes (SHAPE-LAYERS). Add shape, under the header, opens in place: Draw path (SHAPE-DRAW), Shuffled shape (a shuffled layer in this scene's key) and a tile per view and path; a tile adds a copy of the selected layer drawn as that shape, just in front of it, selects it and opens its properties. Under the rows, the selected layer's tools: Duplicate shape copies it just in front of it and selects the copy; Delete shape removes it (not the main layer, not while locked); Send back and Bring forward move it one row. With one layer its row has no Solo and no order, and only Duplicate shape is on; a line under the tools says why (also when the selected shape is already in front or at the back), the off buttons say it on hover, and Find a tool says what each needs. Every change is one Undo step. Solo and lock are stored with the layer only while on (`solo`, `lock`); scenes without them play exactly as before. Expanded rows and the open Add shape are not saved.
- guide: layers.md
- find: Layers panel | Layer visibility | Mute layer | Solo layer | Lock layer | Layer order | Layer groups | Edit shapes | Add shape | Duplicate shape | Delete shape | Send back | Bring forward
- test: studio.browser.mjs :: Layers: 14184 shows two rows, picks the pendulum, hides, mutes, solos, reorders and locks it, and Undo restores each step
- test: studio.browser.mjs :: Layers: voice and pattern groups open as rows that select, solo and mute a group, and a one-layer scene shows Add shape
- test: studio.browser.mjs :: Edit shapes: 14184 picks Halo in Layers and edits only its properties on the right; Add shape, Draw path, order, Hide, Mute and Undo work from the left
- test: mobile.browser.mjs :: phone: the Layers list in the Scene panel picks a layer and fits touch targets
- test: mobile.browser.mjs :: phone: Layers, then Edit shapes, opens the picked shape's properties; Back to Layers, Add shape and the handles work by touch
- test: layers-panel.test.mjs :: the eye hides a shape layer and its speaker silences it; the scheduler plays only soloed layers
- test: layers-panel.test.mjs :: absent solo and lock leave a scene unchanged; on, they are stored, validated and dropped by copies
- test: layers-panel.test.mjs :: voice groups, pattern groups and conversation parts solo and mute as a whole, and rows move front and back

### SHAPE-LAYERS · Shape layers
- where: desktop: Edit shapes in the Layers header (scene rail) turns on the stage handles and shows the selected layer's properties in the editor, titled "Shape · Halo" · phone: Scene panel → Layers → Edit shapes opens the editor sheet with them; "← Layers" (Back to Layers) returns to the list with editing still on; a Done editing chip on the stage ends it, and closing the panel ends it too, so a drag on the stage never moves a shape out of sight
- does: Each shape layer is an independent musical layer (up to twelve) to move, resize, rotate and name; Fit to stage resets it. The properties hold only the selected layer: Layer name, Fit to stage, Transform (Width %, Height %, Angle °, and the frame's handles on the stage), path points, Visual repeats and Layer sound. Picking, adding, ordering and deleting layers happen in Layers (LAYERS-PANEL). Rhythm, Parts, Music, Mix and Visuals edit the same selected layer; the Editing line at the top of the editor names it, and the name there opens the properties. Find a tool opens the scene rail too when it opens a shape property, so the list is beside them.
- guide: layers.md
- find: Fit to stage | Layer name | Width % | Height % | Angle °
- controls: Rate × | Back to Layers | Done editing
- test: studio.browser.mjs :: shape handles, editable points, repetition and layer order survive undo and reload
- test: studio.browser.mjs :: Edit shapes: 14184 picks Halo in Layers and edits only its properties on the right; Add shape, Draw path, order, Hide, Mute and Undo work from the left
- test: art.test.mjs :: layer copies are independent, repeats use the same strike clock
- test: mobile.browser.mjs :: shape handles, point tools, trigger markers and the pen work by touch
- test: mobile.browser.mjs :: phone: Done editing on the stage ends Edit shapes, closing the panel ends it too, and a stage drag then moves no shape

### SHAPE-DRAW · Draw path and edit path points
- where: desktop and phone: Draw path in Layers → Add shape; Edit path points and Restore template in the shape properties
- does: Click out a new outline (first point is the strike gate) or convert a path to editable points to drag, insert and delete.
- guide: layers.md
- find: Draw path
- controls: Edit path points | Restore template
- test: studio.browser.mjs :: draw a new gate and path from a voice scene, then make a ring of visual repeats
- test: art.test.mjs :: a custom outline keeps its gate on the first vertex in both directions

### SHAPE-REPEATS · Visual repeats
- where: desktop and phone: shape properties (Edit shapes)
- does: Repeats a shape as offset copies or a ring, with scale and turn per copy, sharing one rhythm.
- guide: layers.md
- find: Shapes | Scale % | Turn ° | Repeat layout
- controls: Radius % | Step X % | Step Y %
- test: art.test.mjs :: radial repeats are evenly distributed around the layer center
- test: studio.browser.mjs :: draw a new gate and path from a voice scene, then make a ring of visual repeats

### SHAPE-SOUND · Semitones and rate of a shape
- where: desktop and phone: shape properties (Edit shapes)
- does: Moves a shape layer by semitones (Shape octave's offset, one at a time) and, for shapes after the main one, sets its Rate ×. Its instrument is Instrument in Music with the shape picked, and its level is Shape level in Mix (SHAPE-OWN).
- guide: layers.md
- find: Semitones
- test: art.test.mjs :: bass offsets, chromatic chords, pad, arpeggio and shared bass follow the edited pitches

### SHAPE-OWN · A shape's own sound, mix and look
- where: desktop and phone: pick a shape in Layers, then Music, Mix or Visuals (the editor sheet on phones)
- does: With a shape picked, Music and Mix show that shape's settings, each the scene's unless the shape keeps its own. Music: Instrument, Second voice, Shape octave (its transpose in whole octaves), Melodic motion, Melody shape and Harmony (voices), Attack, Release and Blend; a gold dot marks a setting the shape keeps, a hollow one a value an older scene's shape still has that the next scene-wide edit replaces. Changing one makes it the shape's own. Key, scale, chords, bass, echo and the rest stay the whole scene's, headed "· whole scene", so every shape stays in tune. Reset sound to scene (Instrument, Second voice, Shape octave) and Reset melody to scene (Melodic motion, Melody shape, Attack, Release, Blend and Harmony) follow the scene again. Mix opens with the shape's own mix: Shape level (its fader; the main layer's own is among the Balance dials), Shape pan (added to each voice's pan) and Effects send (how much of it reaches the reverb and echo: 100% as the scene, 0% dry with no chorus or reflections either, 200% twice the reverb and echo; Shimmer stays the scene's); Reset mix to scene centres the pan and sends as the scene. With the main layer picked (Whole scene), Music edits reach every shape except what a shape keeps. Stored on the layer only while set (`own`, `pan`, `send`): a scene without them sounds exactly as before. Before 2026-12-23 Music always edited the main layer and every shape copied it except the instrument (REGRESSION.md); an older shape whose instrument differs keeps it as its own. Every change is one Undo step; all of it survives reload, backups, share links and Duplicate shape. A locked shape refuses its own settings with a note. With a pattern shape picked, Find a tool sends Melodic motion, Melody shape and Harmony to Whole scene. Visuals works the same way for the look: Palette, Trail, Bloom, Links, Chains, Pitch layout, Copies share rings and Cue lead follow the scene until the shape has its own, Reset look to scene gives them back, and a shape that already looked different keeps its look. Its view and view options, path, camera and strike points are always the shape's own; Star field, Bass currents and Pass time are the whole scene's ("Background · whole scene"), and Detail is the device's.
- guide: layers.md
- find: Shape octave | Reset sound to scene | Reset melody to scene | Shape level | Shape pan | Effects send | Reset mix to scene | Reset look to scene
- test: shape-own.test.mjs :: a shape follows the scene until it keeps its own setting, and Reset follows the scene again
- test: shape-own.test.mjs :: older scenes: a different instrument stays the shape’s own, other differences follow the next scene edit
- test: shape-own.test.mjs :: the look follows the scene the same way, and an older shape that looks different keeps its look
- test: studio.browser.mjs :: Shape look and Use as instrument: a shape keeps its own Palette and sound, the scene’s Trail reaches it, and Reset look follows the scene again
- test: shape-own.test.mjs :: own, pan and send are checked, survive backups, links and duplicates, and are refused on the main layer
- test: shape-own.test.mjs :: an overridden shape sounds overridden: its own instrument and envelope reach its strikes, the scene’s reach the rest
- test: shape-own.test.mjs :: a shape’s pan moves its voices and its effects send splits its notes between dry and wet
- test: studio.browser.mjs :: Shape sound and mix: Halo keeps its own Music and Mix settings, marked and named, through reload, Undo, a backup and a share link, and Reset follows the scene again
- test: studio.browser.mjs :: Every sound in this scene: a row per group, part, pen and shape; one menu re-voices a whole voice group
- test: studio.browser.mjs :: Harmony has one home in Music: the scene's reaches the shapes that follow, a picked shape keeps its own, and it shows with chords off
- test: mobile.browser.mjs :: phone: a picked shape shows its own Music, Mix and Visuals in the sheet, the Editing line names it above the scroll, and Whole scene goes back

### STAGE-PICK · Click a shape on the stage to edit it
- where: desktop and phone: the stage, in a scene of several shapes
- does: A click or tap on a shape picks it, as its row in Layers does: the Editing line names it in gold, the status says "Editing Halo", and the editor shows its settings (from Feel, Rhythm opens; a phone's panel stays as it was). It works on every view and path, in the camera and under Motion: the shape whose drawing is nearest, up to 12 px from a mouse and 20 px from a finger, and the front one where two are as near. A voice still claims the click first and plays its note. A drag turns the camera and picks nothing, and a double click or tap is Zen. Hidden shapes are passed over; a locked one lets the click through to a shape behind it and, alone, is only named. It rests in Zen, Night mode, New scene and Edit shapes. Panels you have hidden stay hidden.
- guide: layers.md
- test: pick.test.mjs :: a line stands out from the glow around it, and an even glow or an empty stage does not
- test: studio.browser.mjs :: a click on the stage picks the shape it touches; voices, drags, locked and hidden shapes keep their ways
- test: mobile.browser.mjs :: a tap on a shape picks it on a phone, and the sheet's top bar names it whole

### EDIT-SCOPE · Editing line and Whole scene
- where: desktop: the top of the editor panel, above every tab · phone: in the sheet's top bar, after the tab's name; it stays in sight while the tab scrolls. With a shape picked it leaves out the scene's name, which is above the stage. The shape's name is in a gold outline
- does: Says what the open tab edits: the scene's name, then the shape picked in Layers (in a scene of several shapes; "· locked" when locked), or "whole scene" (Feel, and Music and Mix with the main layer), its arrangement, such as Repeating groups, in Rhythm and Visuals, then the voice, voice group, group, Conversation part or pen open in Parts. The shape's name opens its properties (Edit shapes). Whole scene, shown while a shape is picked, picks the main layer again. Long names end in … and show whole on hover; the scene's name gives way first. Replaces the "Editing · Halo ↗" button of 2026-12-22, which showed only in scenes with shapes.
- guide: layers.md
- find: Editing | Whole scene
- test: studio.browser.mjs :: Shape sound and mix: Halo keeps its own Music and Mix settings, marked and named, through reload, Undo, a backup and a share link, and Reset follows the scene again
- test: studio.browser.mjs :: Layers: 14184 shows two rows, picks the pendulum, hides, mutes, solos, reorders and locks it, and Undo restores each step
- test: mobile.browser.mjs :: phone: a picked shape shows its own Music, Mix and Visuals in the sheet, the Editing line names it above the scroll, and Whole scene goes back
- test: mobile.browser.mjs :: phone: the Layers list in the Scene panel picks a layer and fits touch targets

### SHAPE-HIDE-MUTE · Hide and mute a shape
- where: desktop and phone: Layers, the eye and the speaker in each shape's row, also in a scene of one shape (their one home since 2026-12-23)
- does: Hides a drawing while its music plays, or silences new strikes while it moves.
- guide: layers.md
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

## Night mode

### NIGHT · Night mode
- where: desktop: header Night mode · phone: ⋯ → Night mode
- does: Screen saver plays the scene exactly as it is, full screen; Wind down and Sleep sounds play a gentler version. Every preset starts at the volume the listener has, and only a timer's end fades it. With a timer, Warm colours, Black background, Clock and Brightness; Exit Night returns the scene unchanged.
- guide: night-mode.md
- find: Night mode
- test: studio.browser.mjs :: Night: three presets and a timer, a dimmed picture that keeps the screen on, and leaving it changes nothing saved
- test: studio.browser.mjs :: Night: when the timer runs out the picture goes black, sound stops, the screen is released and the scene is untouched
- test: night.test.mjs :: leaving Night restores exactly the scene that was playing, including edits made during Night
- test: night.test.mjs :: Screen saver plays the very same scene at the same volume, with no night sound
- test: mobile.browser.mjs :: phone: Night opens from the tools, reveals its controls on the first tap, and leaves the stored scene identical

### NIGHT-SOUND · Night's gentle sound
- where: engine, while Night plays
- does: Soft attacks, no very high notes, darker tone, strummed coincidences and a cap on starts; Wind down rests voices one at a time (canons in a Conversation, pens in a Harmonograph).
- guide: night-mode.md
- test: night.test.mjs :: the gentle profile softens attacks, lowers very high notes, and turns Resonance bloom off
- test: night.test.mjs :: the guard strums notes that land together over 20-200 ms, ducks their sum and caps starts per second
- test: night.test.mjs :: Wind down drops one voice at a time, slows, then fades the notes to the pad or Air
- test: night.test.mjs :: Wind down in a Conversation or a Harmonograph rests canons or pens one at a time

### NIGHT-WAKE · Screen kept on and iPhone note
- where: desktop and phone: Night sheet
- does: Holds a wake lock while a phone or tablet plays anything, and while Night plays anywhere; asks again on the next tap when it was refused or dropped. The Night sheet says so when it is refused, and tells iPhone users that sound stops when the screen locks.
- guide: night-mode.md
- test: mobile.browser.mjs :: phone: the screen stays on while anything plays, and may sleep once paused
- test: studio.browser.mjs :: Night: a refused wake lock says so, and Screen saver can run silent
- test: mobile.browser.mjs :: iPhone: the Night mode sheet says that sound stops when the screen locks

## Recording and output

### RECORD · Record
- where: desktop: header ● Record · phone: ⋯ → ● Record
- does: Captures the studio as WebM video (1080p or 720p, 24/30/60 fps) or audio only, with an optional stop time.
- guide: sharing.md
- find: Record
- tip: Record => ● Record
- controls: Output | Frame rate | Stop recording | Save WebM | ● Record | Start recording | Stop and save | Close recorder
- test: mobile.browser.mjs :: phone: every editor and the desktop control inventory are reachable by touch

### CLEAN-OUTPUT · Clean output
- where: desktop: header Clean output · phone: ⋯ tools
- does: Opens a separate window with only the stage for capture tools such as OBS.
- guide: sharing.md
- find: Clean output
- controls: Close output
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

## Phones, install and other builds

### PHONE-DOCK · Phone dock and panels
- where: phone and narrow tablet
- does: The stage on top, one panel at a time above a dock (Scene, Feel, Rhythm, Parts, Music, Mix, Visuals) with Enlarge, Shrink and Close; 44 px targets. The panel's top bar moves under a finger, and the panel stays at the height you leave it, up to where a strip of the stage still shows; pull past that and it takes the whole screen. Swipe down to go back, down again to close. The dock, the small handle and × do the same by tap.
- guide: phone.md
- controls: Scene | Enlarge panel | Shrink panel | Close panel
- test: mobile.browser.mjs :: phone: a panel's top bar pulls it taller, to the whole screen, back and closed, and the Editing line sits in the bar
- test: mobile.browser.mjs :: phone: every editor and the desktop control inventory are reachable by touch
- test: mobile.browser.mjs :: a touch tablet in landscape keeps the desktop layout with touch-sized controls

### PHONE-TOOLS · ⋯ tools
- where: phone: ⋯ in the header · desktop from 981 to 1359 px: ⋯ at the end of the header, a popover with New scene, Randomize, Clean output, Record, Night mode, Zen and Fullscreen (a press outside or Escape closes it)
- does: Holds Guide, Back, Shuffle, Options, Randomize, Forward, Clean output, Record, Night mode, Zen and Fullscreen.
- guide: phone.md
- controls: More tools
- test: mobile.browser.mjs :: phone: Shuffle options, Back, Forward and Shuffled shape work by touch from the tools, and fit the screen
- test: mobile.browser.mjs :: phone: every editor and the desktop control inventory are reachable by touch
- test: studio.browser.mjs :: the header stays one line at 1000, 1150, 1280, 1360 and 1440 px; Find a tool keeps its width and the extra tools move behind ⋯

### PHONE-TOUCH · Touch gestures
- where: phone and tablet
- does: Dials drag by touch without scrolling the panel; shapes, points and the pen work by touch; double tap toggles Zen.
- guide: phone.md
- test: mobile.browser.mjs :: a dial drags by touch without scrolling its panel, and the panel still scrolls elsewhere
- test: mobile.browser.mjs :: shape handles, point tools, trigger markers and the pen work by touch

### PHONE-LIFECYCLE · Background pause, audio session and canvas
- where: phone
- does: Pauses cleanly when the page is hidden, plays through the iOS silent switch where allowed, and keeps the stage sharp through rotation and context resets.
- guide: phone.md
- test: mobile.browser.mjs :: play pauses cleanly when the phone hides the page
- test: mobile.browser.mjs :: a phone that hides the page while Play is still starting stays silent, and a mouse connecting does not stop the pause
- test: mobile.browser.mjs :: the stage canvas keeps its size and scale through reflows, rotation and a context reset

### PWA · Install and offline
- where: Chrome/Edge Install, Safari Add to Home Screen
- does: The production build is an installable web app with a precached service worker that works offline.
- guide: phone.md
- test: mobile.browser.mjs :: the production build is an installable web app that works offline
- test: studio.browser.mjs :: the built studio reopens offline, and its first-use panels and Shuffle still load
- test: bundle.test.mjs :: the service worker precaches every chunk, so the app opens offline

### FAST-START · Fast first load
- where: every device; most noticeable on a phone on a slow network
- does: The stage, transport, Feel, the editor tabs, Layers and Find a tool's field come in the first download; the Guide, Find a tool's index, Help tips, Shuffle and Randomize with every Discovery version, New scene, share links, MIDI, the Library, Recorder, Night mode, Sound designer, Harmony walk, the shape editor and the Conversation and Harmonograph editors load just after, or on first use, with a quiet placeholder meanwhile (`src/lazy.ts`, `src/parts.tsx`). The stage views beyond Orbits' own (Conversation, Harmonograph, Pieces, Orrery, Moiré, Plate, Seeds, Epicycles, Farey, Ringing) load the same way (`src/visualizers/registry.ts`): a scene, share link or saved scene that opens in one plays at once, the stage draws its background (or plain orbits, or the wheels and runs) for the moment the view is on its way, then switches to it; a video recording waits for it. A placeholder closes as its panel does (Escape, and a press outside for Shuffle options), Escape cancels New scene while its engine or panel loads, a double press opens Shuffle options or Night mode once and New scene makes one scene, and Find a tool waits for a slow panel, then focuses its control; a newer search wins.
- guide: getting-started.md
- test: bundle.test.mjs :: the first download stays under its budget
- test: bundle.test.mjs :: panels and engines that load on first use stay out of the first download
- test: bundle.test.mjs :: the moods the startup code knows are Discovery’s own
- test: studio.browser.mjs :: panels that load on first use open and render: Sound designer, Harmony walk, MIDI, New scene, Night, Recorder, Library, Shuffle options
- test: studio.browser.mjs :: a first click waits for its part: Shuffle says Loading… once, and Find a tool focuses inside a panel still loading
- test: studio.browser.mjs :: Find a tool waits for a panel still loading, then focuses its control, unless a newer search came first
- test: studio.browser.mjs :: Escape closes Shuffle options, Night mode and New scene while their parts are still loading
- test: studio.browser.mjs :: a double press while a panel loads opens it once, and New scene makes one scene
- test: studio.browser.mjs :: a scene saved in each stage view opens cold, plays while its view loads, then switches to it
- test: studio.browser.mjs :: Recording and Night opened before a scene's view arrives: the video waits for it, Night draws it

### PLAYER · Portable player
- where: https://nosrednub.com/resonance/player.html and `Resonance-Player.html`
- does: A single offline HTML file with the built-in scenes and reduced controls, regenerated from the engine source.
- guide: phone.md
- test: player.test.mjs :: portable build initializes, animates and schedules using browser doubles
- test: player-bundle.test.mjs :: the portable player bundles every module its engine and renderers import

### DEBUG · Diagnostics readout
- where: any device: add `?debug` to the address
- does: Shows audio context state, canvas size and recent lifecycle notes for phones without a remote inspector.
- guide: questions.md
- test: studio.browser.mjs :: Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond

## Musical intent

### MUSICALITY · The calm bar
- where: engine: presets and Shuffle
- does: Distinct pitches within groups, rising inside → outside, no semitone rubs, wide low spacing and sparse hits between alignments (see [musicality.md](musicality.md)). A scene with shape layers is heard as it plays: every layer's strikes in the main scene's harmony, together.
- guide: shuffle.md
- test: musicality.test.mjs :: every preset meets the baseline
- test: musicality.test.mjs :: Shuffle v4, 200 seeds: the whole calm bar over the whole cycle, and no pad rubs
- test: discovery-v4.test.mjs :: every chord: one note per voice in each group, rising, clean, in a pleasant register
- test: musicality.test.mjs :: register: presets and Shuffle v4 keep melody within E2–C7 and bass from E1
- test: musicality.test.mjs :: the checker hears shape layers: each layer's strikes on the main clock, in the main harmony

## Guard tests

- `tests/features.test.mjs` (engine suite, also on GitHub before every deploy) checks this file against the source:
  - unique IDs, and no fewer features or Find a tool entries than the floors set in the test;
  - every feature has where, does and at least one test, every listed test exists in its file, and every test file is listed by some feature;
  - every Find a tool entry appears on one `find:` line, every `find:` name is a live entry, and aliases, prerequisites and `unavailable` notes name live entries;
  - every entry has a Help tip (or a `tip:` line), and every Help tip key, literal `<Hint name>` and `data-tool` in `src/` is documented.
  Each failure says what to add.
- `tests/manual.test.mjs` (engine suite) checks the manual: its links, anchors, pictures and reading order, and that every block here names its page on a `guide:` line.
- `tests/studio.browser.mjs` searches every Find a tool entry by name in Still Water (Individual voices) and Sixfold (Repeating groups); `tests/mobile.browser.mjs` does the same on a phone. Each entry must rank first and open its own visible, enabled control, or show the note ToolFinder documents for that state (a prerequisite, the other arrangement, a disabled header tool, an `unavailable` note for its disabled button), on screen and uncovered, or be a `disabled:` exception whose button is shown disabled. The scene must be unchanged afterwards. The desktop sweep also requires every button in the header, scene rail and transport to be documented here.
