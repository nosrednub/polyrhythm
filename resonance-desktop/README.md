# Resonance for developers

How to run, check and change the studio. To learn to use it, read [the manual](../README.md#the-manual).

**Live site:** https://nosrednub.com/resonance/ (portable player: https://nosrednub.com/resonance/player.html).

This is version 0.10.0 plus the unreleased changes in [CHANGELOG.md](../CHANGELOG.md).

| Document | What it holds |
| --- | --- |
| [HANDOFF.md](HANDOFF.md) | Development notes, verification records and what is still open |
| [ROADMAP.md](ROADMAP.md) | What is built, partly done and planned |
| [REGRESSION.md](REGRESSION.md) | Test coverage and the change policy |
| [docs/FEATURES.md](../docs/FEATURES.md) | Every feature, its Find a tool names, its guide page and its tests |
| [docs/musicality.md](../docs/musicality.md) | The musicality checker and the calm bar |
| [CLAUDE.md](../CLAUDE.md) | Working agreements for Claude Code sessions |
| [docs/feel-controls.md](docs/feel-controls.md), [docs/instruments.md](docs/instruments.md) | How the Feel dials and the instruments work |

## Run the full studio

Install Node.js 24 with npm. In a terminal inside resonance-desktop run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. `.claude/launch.json` at the repository root starts the same server on port 5175, which keeps the legacy 0.3.0 app on port 5173 undisturbed. Each origin has its own browser preset bank. Use the same origin and browser to reopen saved presets. Each Save this scene creates a new IndexedDB record. Clearing site data removes these records. Save a favorite before switching presets or using Shuffle. The portable player has no preset bank.

## Commands

Run these from `resonance-desktop`.

| Command | What it does |
| --- | --- |
| `npm run check` | Rebuilds the player, builds the site and runs every test; run it before handing off |
| `npm run test:engine` | Timing, audio, Night, Shuffle, musicality, storage and manual tests on virtual clocks |
| `npm run test:studio` | The desktop and phone browser suites in a muted browser |
| `npm run build` | Type-checks and builds the production site into `dist/`, with an offline service worker |
| `npm run player` | Regenerates the portable `Resonance-Player.html` |
| `npm run screenshots` | Re-takes the manual's pictures in `docs/screenshots/` (`-- zen view-` for only some) |
| `node scripts/musicality.mjs all --seeds 40` | Musicality report: every preset and 40 Shuffle numbers per version, worst first |

Every push to `main` runs `.github/workflows/pages.yml`: engine tests, build, the portable player, and a deploy to GitHub Pages. The browser suites run in a separate job that does not hold up the deploy yet.

## Development checks

Run `npm run check` before handing off changes. It regenerates the portable player, builds the studio and runs `npm test`. The default test suite includes:

- `npm run test:engine` runs deterministic timing, rendering, audio, Night, Feel, Shuffle, musicality and storage checks with virtual clocks.
- `npm run test:studio` runs the desktop suite (tests/studio.browser.mjs) and the phone and tablet suite (tests/mobile.browser.mjs, touch emulation) in six parts side by side (tests/shard.mjs), each with its own Vite server and browser, using Playwright Core. Each test has isolated storage and muted output. Every browser starts through scripts/browser.mjs: on macOS Playwright's headless shell, which does not take keyboard focus from other apps, and elsewhere installed Chrome. BROWSER_PATH names another Chromium binary and BROWSER_CHANNEL an installed Chrome channel. GitHub runs the same parts as separate jobs on every push to main.
- `tests/features.test.mjs` checks the feature registry, [docs/FEATURES.md](../docs/FEATURES.md), against the source: every Find a tool entry and named control is documented with a Help tip, and every feature names tests that exist. The Find a tool sweeps in both browser suites open every entry on desktop (Individual voices, Repeating groups, a Conversation and a Harmonograph) and on a phone.
- `tests/manual.test.mjs` checks the manual: every link, anchor and picture in the repository README and [docs/guide](../docs/guide/getting-started.md), and that every feature names its page.

See [REGRESSION.md](REGRESSION.md) for the coverage map and change policy, and [docs/FEATURES.md](../docs/FEATURES.md) for what each feature is and which tests protect it. Use `npm run preview` to inspect the production build locally.

## Change the manual

The manual is [the repository README](../README.md) (its contents table is the reading order), the pages in `docs/guide/` and the pictures in `docs/screenshots/`. When a control changes:

1. Edit its page. The `guide:` line of its block in [docs/FEATURES.md](../docs/FEATURES.md) names it. Each fact has one home; link to it from other pages.
2. Use the control's exact name in the app, in bold, and say where it is on a computer and on a phone.
3. Re-take its picture: `npm run screenshots -- <name>`, and look at it. Pictures are 200 KB or less, and shown small with a link to the full one. A new picture needs a shot in `scripts/screenshots.mjs`. Never picture a connected MIDI panel: it shows the names of your devices.
4. A new page needs a row in the contents table of README.md, and the previous and next lines of its neighbours. `node --test tests/manual.test.mjs` says what is missing.

## Portable player

Open Resonance-Player.html in a current browser and click Play. The file works offline and contains a subset of the studio controls. Use Japanese Garden for a short cycle or The Great Convergence for a five-minute cycle. Click a planet to audition its starting pitch. The top of each orbit is the play point. Use ↺ to restart. It has playback controls only. scripts/player.html and scripts/player.mjs produce it.

## Musicality checker

`node scripts/musicality.mjs all --seeds 40` reports every preset and 40 Shuffle numbers per version, worst first. `node scripts/musicality.mjs preset "Long Arc"` and `node scripts/musicality.mjs discovery 1234` report one scene. The engine tests hold every preset (except the pieces, which keep their own chord rhythm) and Shuffle v3 to v7 to the calm bar, and nearly every v8 shuffle (a scene's shape layers heard together), and presets with voice groups and Shuffle v5 to rising sweeps; v1 and v2 misses are recorded ceilings. See [../docs/musicality.md](../docs/musicality.md).

## Timing and limits

- The scheduler polls every 25 ms and queues 120 ms ahead on the audio clock. A delayed poll skips stale events. The renderer computes positions independently at the current audio beat. Interpolation between strikes keeps visible hits and scheduled notes on the same clock. Changing timing during playback keeps the fraction of the cycle elapsed.
- Quantize moves strikes to a fraction of the beat, then Swing delays alternate turns by a fraction of their duration, then each layer's Shift and seeded Humanize apply. Each shift is limited to 45% of a turn, so strikes stay in order.
- The scheduler uses the projected crossings on paths that retrace themselves: a centre point on a pendulum sounds twice a turn, each edge once. Steps advance once a turn, in every trigger. Angular coincidence triggers a voice once in a group crossing, and voices locked together do not trigger repeatedly. Path intersections uses each voice and the next numbered path, wrapping round.
- Full and partial timers track shared crossings of the top, whatever the Note trigger. Under View rhythm they count to the first note after the voices line up. With starting offsets the full timer reads Arms return, and the partial one counts to the next pair striking together or back on a shared arm. [docs/alignment.md](../docs/alignment.md) has the rest.
- Timed cycles keep their duration when the tempo changes. Automatic voices take the nearest whole turn count to one turn per four beats, and each next voice one more. A voice turns at most 180 times a minute.
- Dense repeating groups run slower to stay within 96 strikes a second. The polyphony budget is estimated from the device and adapts to lateness, retiring the quietest sounding note first. Past 30 voices the voice balance falls, so an 88-voice alignment is no louder than 30, and the stage draws thinner rings and shorter trails.
- A progression holds up to 1,024 entries and a custom chord 24 tones. The melodic engine keeps MIDI notes 24 to 108 before a shape's transposition.
- Rendered instruments are synthesized once per note, offline in the browser, and played as one buffer a strike. The original sounds keep their oscillator patches.
- Reflections adds the first echoes of a room, 7 to 67 ms after each note at Room size 100%. Shimmer adds an octave and a twelfth above, in the reverb only.
- In Wind down and Sleep sounds a low-pass filter darkens the sound, the Resonance bloom is off, and notes that would land together are strummed over up to 0.2 s. Picture and sound fade together on the audio clock.

## Links

src/address.ts rewrites the address in place (`history.replaceState`), so the browser's history gains nothing. A link is read by src/engine/share.ts, checked with the score validator and opened over the last scene; a link to the scene already open changes nothing. A bad, damaged or newer link says why and keeps the last scene. Whole scenes are canonical JSON, deflated (src/engine/deflate.ts) and written as base64url (src/engine/sceneLink.ts), usually 1,000 to 4,000 characters; past 7,000 Share warns. What follows `#` is not sent to the web server. `o` after a number carries the Shuffle options, or what Randomize kept. tests/fixtures/scene-link-v1.json and scene-names.json pin links that must keep opening.

## Source map

- src/main.tsx and src/App.tsx own React initialization, transport and composition selection.
- src/App.tsx arranges the workspace. ShapePalette.tsx selects geometry and Finder.tsx (Find a tool) locates controls from the index in ToolFinder.tsx. Controls.tsx renders the active editor. Builder.tsx edits repeated groups.
- src/lazy.ts and src/parts.tsx split the studio: the stage, transport, Feel, the editor tabs, Layers and Find a tool's field come in the first download; the Guide (its step tabs are in src/guide.ts), Find a tool's index, Help tips (Help.tsx; the ? itself is Hint.tsx), Shuffle and Randomize with Discovery v1–v8, New scene, share links, MIDI, the Library, Recorder, Night mode, Sound designer, Harmony walk, the shape editor and the Conversation and Harmonograph editors load just after or on first use, and every part at idle. Import those through parts.tsx, never statically: tests/bundle.test.mjs holds the first download under its budget and checks the service worker precaches every chunk. Startup checks that need Discovery's moods or Randomize's versions use src/engine/moods.ts and src/engine/randomOptions.ts. Never write `import()` in a module the portable player bundles.
- src/engine/score.ts defines typed scores, instruments, palettes, preset factories and deterministic pitch selection.
- src/engine/rhythm.ts converts absolute beats into phase and half-open windows of play-point crossings.
- src/engine/unfold.ts (Unfold) decides when each voice or group joins and leaves, and how loud and bright it is at a beat; crossings(), note(), the chord bed and the views read it.
- src/engine/audio.ts owns the Web Audio graph, transport, lookahead scheduler and audition.
- src/engine/storage.ts holds the IndexedDB adapter.
- src/visualizers/orbits.ts draws directly on Canvas 2D using the audio clock. Animation does not issue React state updates per frame.
- src/visualizers/body.ts draws a moving note, the same in every view; src/visualizers/lens.ts (Motion) is the pose at a beat and the Lens that stands in for the canvas context to turn any view in space; src/visualizers/backdrop.ts holds Chord light, Echo, Tide and Moon.
- src/visualizers/lanes.ts places each voice's lane per view (spokeLanes, plateLanes, seedLanes); src/visualizers/plate.ts draws the Plate view: its modes, the sand field (a pure function of the scene and the beat) and the nodal lines; src/visualizers/seeds.ts draws the Seeds view: the head, its lattice and the glow, from each voice's phase; src/visualizers/epicycles.ts draws the Epicycles view: the chain of arms at a beat and the pen's figure; src/visualizers/orrery.ts is the Orrery view (its Kepler lanes, the star, the woven lines and the conjunctions, from each voice's phase); src/visualizers/moire.ts is the Moiré view (each voice's grating, and the interference field of each neighbouring pair as a pure function of the scene and the beat); src/visualizers/billiards.ts is the Billiards view (nested tables, paths and struck cushions; the slopes themselves are in rhythm.ts); src/visualizers/farey.ts is the Farey view (its fractions, the circles over them and the voices on the hand); src/visualizers/ringing.ts is the Ringing view (the braid of strands and Ring together; the methods themselves are in rhythm.ts); these views, and the Conversation, Harmonograph and Pieces views, load on first use through src/visualizers/registry.ts (loaders in src/parts.tsx) and are bundled statically in the portable player; src/visualizers/detail.ts holds the Detail caps.
- scripts/player.html and scripts/player.mjs produce the dependency-free player. Keep engine imports on single lines and module-level names unique for this small packaging script.
- src/components/Feel.tsx and src/engine/macros.ts own the Feel dials and moods; src/components/Richer.tsx and src/engine/richer.ts own Richer and Simpler.
- src/panels.ts keeps which desktop side panels are hidden (`resonance.panels.v1`); App.tsx applies it as the rail-hidden and editor-hidden classes.
- src/components/Fold.tsx owns the folds of the long tabs (`resonance.folds.v1`), and src/components/Jump.tsx the Jump to row above them; Controls.tsx marks each section with `section(label)`.
- src/components/Night.tsx, src/engine/night.ts and src/engine/nightScene.ts own Night mode: the sheet, the gentle profile, the timer and the descent.
- src/components/ShufflePanel.tsx, src/engine/shuffle.ts and src/engine/discovery.ts own Shuffle options and Discovery v1–v8.
- src/components/Maker.tsx and src/engine/create.ts own New scene: makeScene builds a scene from the six steps' choices with Discovery v6's builders (steeredV6 in discovery.ts), or a Conversation (Iris), a Harmonograph (Rosette) or a piece (Wheel; engine/pieceScene.ts, shared with the Pieces editor), retrying a few seeds for calm choices.
- src/engine/stories.ts holds each built-in scene's story, one entry each: its header says how to write one, and tests/stories.test.mjs checks its facts against the scene. src/engine/story.ts works out the settings and describes other scenes; src/components/Story.tsx draws both.
- src/engine/share.ts and src/components/OpenDiscovery.tsx own share links, Share and Open discovery #.
- src/engine/randomize.ts owns Randomize (generators v1 and v2, seeded and pinned by tests/fixtures/random-v1.json and random-v2.json); src/engine/shuffle.ts builds its request from the Keep toggles (randomRequest, buildRandom).
- src/engine/instruments.ts renders the instruments and src/engine/beds.ts the looped chord beds; src/engine/musicality.ts is the checker and src/engine/calm.ts its limits.
- src/engine/sounds.ts (user sound specs, their designed renders and scene copies), src/engine/soundLibrary.ts (`resonance.sounds.v1`) and src/components/SoundDesigner.tsx own the Sound designer; InstrumentSelect in src/components/InstrumentOptions.tsx is every instrument menu, with ▶ beside it (Listen to sounds: a listbox that previews each sound; src/engine/audition.ts holds the families, the rolled chord and the one-at-a-time preview). src/components/SoundsOverview.tsx is Every sound in this scene (Music).
- src/engine/walk.ts (pure: transform, walk, applyWalk) and src/components/HarmonyWalk.tsx own Harmony walk; `chordMode` in score.ts is Scale follows chord.
- src/engine/iris.ts, src/visualizers/conversation.ts and src/components/Conversation.tsx own the Conversation arrangement (Between the Words).
- src/engine/pendulum.ts, src/engine/harmonograph.ts, src/visualizers/harmonograph.ts and src/components/Harmonograph.tsx own the Harmonograph arrangement (Pendulum Garden).
- src/components/Guide.tsx holds the Studio guide: each step's tab, its text, and its wording for Repeating groups, a Conversation and a Harmonograph.
- src/engine/midi.ts (pure: note queue, clock, chord capture, knob smoothing, the MidiLink over Web MIDI) and src/components/Midi.tsx own MIDI; audio.ts reports strikes and chord beds to a StrikeTap and plays hand notes (Mixer.hand).
- src/mobile.ts handles the phone audio session, wake lock, fullscreen and lifecycle.
- tests contains the Node timing tests, a browser API simulation and the desktop and phone browser suites.

## Repository

`resonance-desktop/` is the current app (React, TypeScript, Vite). `resonance/` is the legacy 0.3.0 app, kept for reference, and `Resonance-0.2.0.zip` archives 0.2.0.

Resonance uses Web Audio and Canvas and runs in current browsers. Chrome is recommended for recording (WebM). Real-device checks on iPhone are still in progress.
