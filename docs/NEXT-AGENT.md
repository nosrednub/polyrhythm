# Next agent: where things stand (2026-12-24)

Read this first, then the root [CLAUDE.md](../CLAUDE.md), [README.md](../README.md), [resonance-desktop/HANDOFF.md](../resonance-desktop/HANDOFF.md), [resonance-desktop/ROADMAP.md](../resonance-desktop/ROADMAP.md) and [docs/FEATURES.md](FEATURES.md).

## State

- `main` is live at https://nosrednub.com/resonance/. Check the latest run with `gh run list`.
- Forty-seven built-in scenes (the last six are a Christmas group; Silent Night grows and returns over five rounds on the Snowfall view, and Star over Bethlehem uses Rays only, Line-up marks off and Closer look; Daybreak uses Rays only with the Moon) and fifteen Individual-voices views.
- Five arrangements: Individual voices, Repeating groups, Conversation, Harmonograph and Pieces.
- Sixteen classical piano scenes stand beside them (`src/engine/classical.ts`), outside `presets`.
- First download: about 676 KB, close to a 680 KB budget (`tests/bundle.test.mjs`).
  - Every view beyond Orbits' own loads on first use through `src/visualizers/registry.ts` (loaders in `src/parts.tsx`); the portable player bundles them statically.
  - Any new view or panel must load on first use. Don't raise the budget: look for one small import that pulls in a whole module, as the calm limits did.

## What landed on 2026-12-24

- **Classical piano** in Open a scene ([notes](compositions/classical.md)). Handel's own Passacaille stands in for the Halvorsen arrangement the user named, which has no clean source yet. ‹ and › skip this group.
- **Softer high notes** (`src/engine/soft.ts`, Mix): kept on the device; off builds no audio nodes.
- **New scene** offers every view, with Movement, Backdrop and Chord swell; what is left open is drawn with `dressV8`.
- **Play this view's rhythm** (`view-offer.ts`), **click a shape on the stage** (`pick.ts`), 3rds and 5ths in Key and pitch, and **whole sections folded on a phone** (`Fold` with `main`).
- **Instrument menus** load on first use; `soundHub.ts` holds what the first download needs of them.
- **The manual**: README.md is a front page and `docs/guide/` has the pages. A control change updates its page, and each FEATURES block names it (`tests/manual.test.mjs`). Retake pictures with `npm run screenshots -- <name>`.

## What landed on 2026-12-23

From the user's big review (they use the app through the day as a calming measure): louder, more movement, more notes, a purpose for every background, a story for every scene, simpler panels.

- **Discovery v8 and Random v2** (`composeV8` in `discovery.ts`, `randomV2` in `randomize.ts`): every voice has a note of its own (`tests/own-notes.test.mjs`), and scenes hold 12 or more. **Both are frozen**: any change to a generator, a table or a draw is a new version.
  - v8 has fifteen families and falls back through `v8Instead`, then Wave, then Choir. Its Conversations are judged for calm over 600 s.
  - r2 has four arrangements: voices 41 %, two phrases 22 %, two lines 19 %, choirs 17.5 %. Numbers saved before open as `r1`.
  - A scale holds only 16–18 clear notes between E2 and C7, so two parts together stop there. A generator that builds a stack must give its layers the scene's look (`layerLooks`).
- **Fuller scenes, Richer and Simpler** (`src/engine/richer.ts`, optional `levels` and `level`): twenty-seven built-in scenes open with more notes. `waves()` and `laddered()` in `score.ts` build them; the old settings are in REGRESSION.md and `earlierScene(name)` in `tests/presets-0.10.mjs`. Three Choirs (`firstScene`) opens only when the browser has nothing stored. Unfold has Begins with; Epicycles has Whole figure.
  - Limits: Ringing stays one band, and Moiré stops at six gratings.
- **Motion, Hold still and Backdrop** (`src/visualizers/lens.ts`, `backdrop.ts`, `body.ts`): `Lens` stands in for the canvas context, so a view needs nothing special to move, but every canvas member it uses must exist on `Lens` (`tests/motion.test.mjs`). New moving notes use `drawBody`. The Lake moves its own eye (`lakeEye`) and paints its own sky. Echo costs the most to draw (8–16 ms in software on a desktop): keep it to a few scenes. Which scene has what is one table by list order under `presets` in `score.ts`: a new scene in the middle of the list needs its entry there.
- **Stories and Share** (`src/engine/stories.ts`, `story.ts`, `src/components/Story.tsx`, `src/address.ts`): every built-in scene needs a story, and `tests/stories.test.mjs` checks its numbers. The address bar holds the open scene. Its mark in `history.state` names the address it was made for, since a reload can cross a rewrite.
- **Chorus groups** (`ensemble.parting`, [docs/compositions/chorus.md](compositions/chorus.md)): copies that part and reunite; Square, Rectangle and Cross paths; Three Choirs, Cloister and Fountain. `cycleBeats()` is the reunion, `lapBeats()` one lap.
- **Chord swell and Tuning** (`src/engine/swell.ts`): `swellGlow` also lights the stage. Tuning is a taste, not a remedy: [docs/sound-and-wellbeing.md](sound-and-wellbeing.md) has the evidence, and nothing in the app claims a benefit.
- **Pieces:** Grand Piano (synthesised), Pedal, Phrasing and the Lake view.
- **Timeline drag:** fixed. A first drag left a text selection, and Linux Chrome turned the next press into a native drag.
- **In the car:** Screen saver changes nothing in the scene or its volume, no Night mode lowers the volume, a phone stays awake while playing, and the stage follows `player.heardBeat()` (reported output delay plus Sound delay). Not tried on a real phone.
- **Headphones** (`src/engine/headphones.ts`, Mix): `Mixer.space` routes each strike in `trigger()` to a shared HRTF panner, one of 13 directions. Panners sound 6 ms late, so `stop()` calls `cut()`. `flat` evens out the browser's colouring; check level with `window.scene(name,{headphones:true})` in `scripts/mixer.html`. Not heard on real earbuds or an iPhone yet.
- **Octave range** (`octaveRange`, `widened` in `score.ts`), half and whole tones in Transpose, and Keys shown in the Sound designer.
- **Orbit path** (`orbitPath`; `orbitShape()` in `rhythm.ts` decides when it applies, geometry in `lanes.ts`). Harmonograph sheets are drawn ahead, so #133 v8 no longer stutters. Use `scripts/frames.mjs --speed=1` to see once-a-second stutters: the default 8x hides them.
- **Moon, When a run comes home (`chordRuns`), Closer look and Unravel:** options in existing menus. Never append to `clocks`: Randomize draws from it. An hour of simulated play a scene shows no growing memory; 276 scene changes while playing, on a phone-sized page, left the JS heap at 24–26 MB and the page process at about 540 MB, level after the second round. Graphics memory on a real phone is unmeasured.
- **Panels:** new browser tests start with folds open (`tests/folds.mjs`); pass `folded` to start as a newcomer. Adding height above the Library means changing `max-height` of `.libraryBody` in `workspace.css`, or the first click on Favorite can miss.
- **Six Christmas scenes** ([docs/compositions/christmas.md](compositions/christmas.md)): tunes in `carols.ts`; `Layer.written` keeps a tune's note while the chords move. Nobody has listened to them yet.
- **Transpose** (`transpose`, `heard` in `src/engine/score.ts`): lowers or raises every pitch as it sounds, so chords, saved notes and the calm bar are untouched. Asked for because high notes could be piercing.
- **Slow Parting, Part slowly and Great table** (`src/engine/partSlowly.ts`, `greatTable`, [REGRESSION.md](../resonance-desktop/REGRESSION.md)): Low Tide stays as it was. First Rain keeps its clocked chords: waiting for its runs rubs the pad past the calm bar. Rosette, Silk and Ember Dance have no backdrop on purpose. Nobody has listened to these yet.
- **Volume:** opening a scene keeps the Master volume, and the output chain was rebuilt: `outLevel` in `src/engine/audio.ts`, about 14 dB louder at volume 55, never above −9 LUFS (loudest 3 s) or .85 peak at 100. Measure any scene with `node scripts/mixer.mjs --scenes "Name,#123"`.
- **▶ on a pad** renders its notes ahead of the queue (`InstrumentBank.soon`): idle slices alone took seconds a note on a busy, slow page.
- **Per-layer Visuals:** a shape can keep its own palette, trail, bloom and other look settings (`shareScene`, `shapeKeys` in `src/engine/art.ts`), and Sound designer offers "Use as instrument" for the picked shape.
- **Billiards** (`src/visualizers/billiards.ts`, [docs/compositions/billiards.md](compositions/billiards.md)): View rhythm Slope (`figure.slope`); scenes Corner to Corner and Carom.
- **Farey** (`src/visualizers/farey.ts`, [docs/compositions/farey.md](compositions/farey.md)): a circle for each strike fraction of the cycle; View rhythm Voices per fraction (`figure.share`); scene Mediant.
- **Unfold** (`src/engine/unfold.ts`, `src/components/Unfold.tsx`, Rhythm → Over time): the first slice of ROADMAP M5. Parts join on the scene's own moments, then leave in reverse, over whole cycles; scene Daybreak. Several shapes share one plan on the main clock (`unfoldStack`); `artClock()` gives each shape its part of it, so nothing else needs to know. Strike levels go through `note()` and `crossings()`, drawing through `seen()` and `between()`: a new view should use those two for brightness, not `audible()`.
- **Ringing** (`src/visualizers/ringing.ts`, [docs/compositions/ringing.md](compositions/ringing.md)): change ringing as a closed braid; View rhythm Method (`figure.method`: Plain hunt, Plain Bob) and Ring together; scene Evensong. Rounds climb from low to high (ringers descend), and Partial alignment counts leads rather than rows.
- **Every sound in this scene** has a section per shape, the picked one open, and S on each row (the solo of Parts and Layers). The countdowns have a ? that works by tap and keyboard.
- **Pieces:** a Wheel tile in New scene (`src/engine/pieceScene.ts`), and the Plate and Seeds piece views. Orrery was left out on purpose.
- **Record what I play** (takes in `src/engine/perform.ts`, `takeFile` in `smf.ts`, `takePatch` in `pieceScene.ts`) and **Name held chords** (`heldName` in `chords.ts`, `piece.chordNames`). Tested with simulated MIDI only.
- **Pad instrument** (`padSound`, `src/engine/beds.ts`): four rendered chord pads and two basses. No built-in scene uses them: the user listens first, then decides which scenes adopt one.
- **Tests:** the browser suites run in six parts side by side; `scripts/browser.mjs` always starts the headless shell on a Mac; the phone suite switches touch emulation back on when the machine drops it.

## What landed on 2026-12-22/23

- **Add voice:**
  - each Add takes a note no voice plays yet, climbing where the chords allow;
  - the Add buttons sit above the voice grid, so they stay put.
  - Limits are recorded in REGRESSION.md: older sweep-order scenes run out of new notes after a few Adds.
- **Lazy-loading race fixes,** plus `tests/stress.mjs`:
  - `CPU_THROTTLE`, `LAZY_DELAY` and `WIDE_FONT=1`;
  - WIDE_FONT mimics CI's wider Linux fonts and caught the phone Guide overflow.
- **Per-layer Music and Mix:**
  - a shape's own settings, shown with a gold dot, and Reset to scene;
  - Shape octave, pan and Effects send;
  - the Editing line at the top of the editor.
- **Sound:**
  - Drawbar Organ, Low Strings and Breath Sub (a sustained bass family);
  - original oscillator patches as Sound designer bases;
  - click and peak listening checks.
- **Time travel:**
  - a draggable timeline with alignment ticks;
  - ⏮ ⏭ between alignments, ↶10 Replay, and ← → / Shift+←;
  - clearer countdowns ("every 0:48 · with chords 3:12");
  - an optional Alignment glow;
  - a stacked-scene alignment fix.
  - [docs/alignment.md](alignment.md) explains what Full alignment means.
- **New views and pieces:**
  - Seeds and Sunflower, with Seed spirals;
  - Epicycles: Rose Window and Mandala;
  - Orrery: Venus Rose and Resonant Chain;
  - Moiré: Silk and Rosette ([docs/compositions/moire.md](compositions/moire.md)).
- **Pieces,** the fifth arrangement:
  - Variations on a ground; Play as written, which also opens your own MIDI files; Perform with a MIDI keyboard;
  - Score wheel, Ground clock and Timeline views;
  - sixteen public-domain, CC0 or CC-BY scores: twelve from Mutopia and four from PDMX, read against a print. Sources and licences are in [docs/pieces/SOURCES.md](pieces/SOURCES.md), and the plan in [docs/plans/pieces.md](plans/pieces.md).

## Open asks for the user (don't decide alone)

- **DAW and Pianoteq:** check MIDI out to Pianoteq, Logic or Bitwig through the macOS IAC Driver (Mix → MIDI).
- **A real MIDI keyboard:** does a kept take's timing match what was played, do long pedal passages keep sensible note lengths, and do held-chord names appear at the right moment (0.15 s after the keys settle)?
- **Real iPhone checks:** touch dials, the phone Guide, Night mode, New scene and the timeline.
- **Director decisions to confirm, each recorded in REGRESSION.md:**
  - Layers renamed Parts;
  - the eye/mute split;
  - Shift+D;
  - the ⋯ header below 1360 px;
  - Density in Conversation and Harmonograph;
  - a soloed Conversation, Harmonograph or piece part rests the other shapes, as voice and group solos did (`soloShapes`);
  - Ringing: rounds climb from low to high, Partial alignment counts leads, Ring together changes speeds, and Plain Bob on many voices can take hours to come round;
  - Unfold: its names and three shapes, start levels (half, 30 %, bed 25 %), groups joining farthest round the lap first, hidden for phrased arrangements, In turn as the first choice for several shapes, eight minutes as the longest round, Partial alignment counting voices that are away;
  - on a phone, a short swipe up on a panel's bar makes it taller instead of filling the screen, and whole sections start folded (Piece sound too);
  - a click on the stage picks a shape when no voice takes it;
  - Rosette's chords and bass, and Corner to Corner's bass sound, changed with the scenes of 2026-12-24;
  - takes and held-chord names use the keys as pressed, whatever Transpose says.
- **Panels:** the user approved one home for each control (2026-12-23). Built: steps 1–4, 6–9 and 11–13 of [docs/plans/panels.md](plans/panels.md), the key popover, the voice's note, Open a scene and Save this scene. Steps 10 and 14–17 and question 9 still wait for a yes. Phone sections now fold; on a phone Mix is the longest tab left.
- **Listening:** nobody has heard the pad instruments, Corner to Corner, Carom, Mediant, Evensong, Daybreak, the Grand Piano, the chord swells, the chorus scenes, the fuller openings, Slow Parting, the classical scenes, Softer high notes, Headphones, or Shuffle v8 and Random v2. They are only measured.
- **Repository size:** `Resonance-Player.html` is generated and committed on every change; untracking it would stop most of the growth. Whether the legacy `resonance/` folder can go is also the user's call.
- **Pieces:**
  - the first switch to Pieces overwrites the scene's key, tempo and chords (Undo restores them);
  - the scores are in Open a scene under Classical piano ([notes](compositions/classical.md)) as well as in Rhythm → Piece. Nobody has listened to them yet;
  - CC BY-SA scores (Field) were skipped on purpose. [SOURCES.md](pieces/SOURCES.md#left-out) lists CC0 files that still need a print to check against.
- **Wider sweep for Add voice:** older sweep-order scenes run out of new notes after a few Adds. Lifting that needs a new optional score field allowing a wider degree range.

## Backlog, in the order I'd take it

1. **Easier control:**
   - Essentials/More, once agreed.
2. **Sound:**
   - real-ear listening, then pad instruments in the scenes that suit them.
3. **Pieces:**
   - chords read per half bar for chromatic pieces.
4. **DAW/VST:**
   - per-part MIDI channels;
   - a setup sheet for Logic, Bitwig, Ableton and Pianoteq;
   - CC learn for speed, drift and macros;
   - later, hosting Web Audio Modules (WAM 2.0) or WebCLAP plugins in the browser (see the Pieces plan).
5. **Creative:**
   - more views whose math makes their own rhythm;
   - more composed pieces ([docs/compositions/](compositions/));
   - more of the arrangement timeline (ROADMAP M5), and whether Partial alignment should skip voices that are not playing yet.
6. **Phone frame cost** of Venus Rose (10–12 ms median: what remains is the Echo backdrop's copy of the figure; a path with thousands of crossings must stay at one device pixel wide or less, or it is very slow to stroke), of dense Harmonographs with Symmetry, of Farey with many voices, of Ringing with 60 or more, and of Unfold (unmeasured).
7. **From the audit of every past request:**
   - points per lap that can be placed freely for Repeating groups shapes (needs a new optional field);
   - a rhythm of their own for Plate, Seeds, Epicycles, Orrery and Moiré;
   - Shuffle using `chordRuns`, the Moon and more view rhythms (a new Discovery version);
   - more classical pieces: CC0 files that need a print to check against are in SOURCES.md.
8. **Accessibility and contrast pass,** plus phone polish.

## How the work runs

- **Subagents work in git worktrees and are merged one at a time:** merge, `npm run check`, `npm run player`, push.
  - Never put two writers on the same files.
  - When main has moved a lot, have the agent merge main into its own branch.
  - Agents must log to their own folders: the shared scratchpad has mixed up logs before.
- **Every user-facing control updates, in the same change:**
  - FEATURES.md;
  - a Help tip;
  - a Find a tool entry and aliases;
  - the Guide, if a step covers it;
  - tests.
- **Musical rules:** follow [docs/musicality.md](musicality.md).
- **New behaviour ships as an option.**
- **Let a CI run finish before the next push,** and confirm it is green.
- **Push only tested work.** The user approved pushes to GitHub Pages under that condition.
- **The old "Target crashed" flake is fixed.** It was real: Chrome can crash a page when `cancelAndHoldAtTime` cuts a value curve that is already playing, which our gates did when scenes changed quickly. Schedule curves with `playCurve` and cut them with `hold` (`src/engine/instruments.ts`), never directly. If a crash returns, read the newest `chrome-headless-shell` report in `~/Library/Logs/DiagnosticReports`: the old one always stopped in the `AudioOutputDevice` thread.
