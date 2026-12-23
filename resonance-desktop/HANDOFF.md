# Handoff · desktop 0.10.0

The project is a git repository. resonance-desktop sits in the repository root alongside the legacy resonance/ 0.3.0 folder and the 0.2.0 zip. The GitHub repository is nosrednub/resonance (https://github.com/nosrednub/resonance).

## Public site and deployment

The studio is published at https://nosrednub.com/resonance/ and the portable player at https://nosrednub.com/resonance/player.html. .github/workflows/pages.yml in the repository root runs on every push to main and on manual dispatch. It uses Node 24 to run `npm ci`, `npm run test:engine`, `npm run build` and `npm run player` in resonance-desktop, copies Resonance-Player.html into dist as player.html, and deploys dist with actions/upload-pages-artifact and actions/deploy-pages. A separate `browser-tests` job runs `npm run test:studio` (desktop and phone suites) with the runner's Chrome; it is reported on its own and does not gate the deploy yet. vite.config.ts uses `base: './'`, so the build works under the /resonance/ sub-path, and it emits sw.js, which precaches the build for offline use. The repository's Pages source must be set to GitHub Actions (a one-time setting). Regenerate the tracked Resonance-Player.html with `npm run player` when engine code changes. `npm run screenshots` refreshes docs/screenshots for the root README.

The working preview is in resonance-desktop on localhost:5175 (`.claude/launch.json` at the repo root). The original resonance folder and its server on localhost:5173 remain at 0.3.0. Browser storage is separate by origin. Continue in the desktop folder unless directed otherwise.

## Shape layers and harmony

Edit shapes is a document tool distinct from the voice and group editors. Keep older scores stack-free until a transform or layer edit. The original score drives the master timeline. Each additional layer has a nonrecursive content snapshot, local tempo ratio, transform and level. Rhythm, Parts, Music, Mix and Visuals follow the layer picked in Layers. In Music and Mix a shape shows its own sound and mix (art.ts: `own` lists the Music settings it keeps, `editShape` marks them, `shareMusic` skips them, `resetShape` follows the scene again; absent `own`, a different instrument counts as kept, as it always did), plus `pan` (added to each voice's pan in Mixer.trigger) and `send` (Mixer.shapeRoute splits its notes between the notes bus, a dry bus to master and a wet bus into the echo and reverb filter, built only once a shape sends other than 100 %, gated like the transport). Key, scale, chords and octave stay the master's through artClock; Shape octave writes `transpose`. The Editing line (EditScope.tsx) names the scene, shape and part above every tab; Controls reports the part through `named`. Only independent layers schedule additional strikes. Renderer and scheduler use artClock. Custom paths share pathGate and orbitTiming with the chord clock. Preserve optional bassInterval, bassOffset and voicings on backup round trips. Run the studio tests with installed Chrome after changes. No subjective audio review or worst-case density benchmark has been performed.

## Desktop workspace

0.9.3 keeps the scene palette and save actions on the left and the five editors on the right, with the stage in the center. Shape tiles open Visuals. Family headings restore arrangements in the current tab. Keep the finder entries, help anchors and prerequisites in sync with controls. The shared strike editor uses the same score in Visuals and Rhythm. The portable player retains its compact layout. No new sound engine or simulation behavior was introduced in this pass.

## First load and code splitting

The first download (about 621 KB minified, 213 KB gzip, down from 892 KB and 305 KB) holds React, the stage, transport, Feel, the editor tabs, Layers, the Guide and Find a tool's field. Everything else loads on first use through `src/parts.tsx` (`once` for engines, `part` for components, from `src/lazy.ts`), and all of it at idle once the page is up (after the service worker is ready in production, so a first visit fetches each chunk once). A part renders at once when its module is already here; otherwise a quiet placeholder marked `data-loading` holds its place, and a part that fails to load offers Try again. Find a tool waits (`settled()`) until its control has drawn, or its panel holds no placeholder, before it focuses: as long as a part is on its way, then up to 5 s for the panel to draw. A newer search, or focus moved meanwhile, cancels an older one; `.finder` is `aria-busy` while it waits, and `sweepFinder` waits on that. Placeholders of panels that open on top (`Pending`: Shuffle options, Night) close on Escape as their panels do, and Escape cancels New scene while its engine loads (`later()` runs an action only if it is still waiting). A double click (`detail>1`) never closes Shuffle options or Night mode, loaded or not. Enter in Find a tool before its index arrives opens the first result once it does; a ? hovered or pressed before Help.tsx arrives shows its tip then. To stress the browser suites as a slow CI machine would, set `CPU_THROTTLE=4` and/or `LAZY_DELAY=700` (each first-use part held that many ms; `tests/stress.mjs`). Shuffle, Randomize, Add as layer and New scene wait for their engine on a first click and say Loading…; a share link in the address loads the share engine only when the address carries one. `tests/bundle.test.mjs` builds the studio, holds the entry and its static imports under the budget, lists the modules that must stay out of it and checks that `sw.js` precaches every chunk (vite.config.ts writes the list from the build output). Measured on a Fast 3G, 4× CPU phone profile in the headless shell (median of 9): the Play button shows at 2.47 s instead of 2.97 s, and a click on it is handled at 3.59 s instead of 4.10 s. Never write `import()` in a module the portable player bundles (it strips only import lines), which is why the Conversation, Harmonograph and Plate visualizers stay in the first download.

## Protecting existing tools

Run `npm run check` and review [REGRESSION.md](REGRESSION.md). Record the user decision before removing an existing capability. The builder previously replaced the tab list, so the guide could open a missing editor. Both arrangements now use Rhythm, Parts (called Layers until 2026-12-22), Music, Mix and Visuals. Chord progression Off saves the sequence, and Lock speeds saves the custom drift. Group part settings remain separate from individual voices. The 0.9.2 browser tests cover both arrangements, backups, library recovery and the guide.

## New scene (guided creation)

`Maker.tsx` shows six steps in the editor panel (a bottom sheet on phones). Each choice calls `makeScene` (`engine/create.ts`), a pure function of seed, volume and choices, built with Discovery v6's builders through `steeredV6` in `discovery.ts`; Iris builds a Conversation from Between the Words and Rosette a Harmonograph from Pendulum Garden (`harmonograph` in create.ts). Its `force` option and `steeredV6` never run for a discovery number, so v1–v6 fixtures stay identical. Calm choices try up to four seeds for one that meets the calm bar over its first cycle, and that verdict is the badge. App opens the first build as a new scene (one Back entry) and each later choice as one undo step (`makerSteps` maps each built scene to its choices, so Undo moves the choices too). Finish, any editor tab, Edit shapes, or a scene opened from outside ends it. A New scene has no discovery number, so Share sends it whole (`#sv=1&s=`, SHARE-LINK). A shorter link of its own (seed, version and choices, like Randomize's `?r=`) is a possible next step.

## Pattern builder

Sixfold demonstrates one configuration. Geometry, note order, chord timing and chord sound are independent choices. New patterns start with cycle timing. The optional strike clock uses the chosen group's actual period and first crossing. Keep phase, scheduled events, the renderer and the selected chord boundary tied to orbitTiming in src/engine/ensemble.ts. Preserve the six legacy views and Discovery v1.

The 0.9.0 builder used one rate per group with only 0.4% spread. Independent note and group rates now drive motion, crossings and the strike clock. Preserve old saved timings by treating an absent noteDrift as zero.

The earlier 64 engine tests passed, including a virtual hour with an off-center strike in a drifting group. The production build and portable player were regenerated. Isolated muted Chrome checked editing, 3D orbit and reset, all four clocks, switching between engines and restoring the pattern on reload. Subjective listening remains open.

## Listening and test guidance

Use the README listening test for exact menu paths, parameters, expected changes and timing. Include a short, specific test guide in each user-facing handoff. Keep examples in Composition. Prioritize slow intentional movement, chord development, layered sounds and rotary controls. Long Arc is the initial scene unless a local session is restored. Still Water is preserved. Maintain the Guide and contextual tips when adding controls. In Chrome, the accelerated 15-second offline render had continuous signal across one-second windows and a peak below clipping. This does not assess musical quality by ear.

## Reproducibility and speed

Keep the v1 discovery generator and existing number mappings stable. Avoid unseeded choices in generated compositions. Version changes that affect mappings and retain old recall logic. Every new setting should round-trip through favorites, last-scene recovery and exported files. Update validation and tests. The transport uses playbackBpm for actual seconds, and the original bpm for nominal cycle geometry. Use elapsed() for bass currents and other independent background animation.

## Verification

0.8.0 checks include a clean-profile Chrome backup restore, speed and favorite persistence, 15316 recall, and accelerated virtual clock checks through 1/256 speed. No wall-clock endurance run.

0.7.1 adds a Mix tab and a Clear notes default. Tests cover group levels, no transport interruption and simultaneous-note ducking. Chrome confirmed Mix settings survive save and reload. Accelerated stereo renders compared Original and Clear notes over the first 15 seconds of Low Tide, Tidal Loom and Still Water. No clipping in these samples. Listening feedback remains necessary.

0.7.0 adds timing tests in tests/markers.test.mjs for custom and moving points, per-voice overrides, paired center crossings, single reversals and projected geometry. Chrome verified Low Tide’s center and edge toggles, bass selection and saved preset reload. Its 15-second accelerated render included the first bass change and peaked at 0.138 on the measured channel. Visual cues predict the next playable strike per voice. Review README for the current listening guide.

Desktop 0.6.0 checks include accelerated hours for both new presets, exact phase return, gradual separation, safe expansion of old scores, guide reset, resume and dismissal in Chrome, and offline rendering of the 30-voice opening. The 15-second offline sample peaked at 0.138 on the measured left channel. This is not a long-session hardware or listening test.

Node 26.14.0 generated the player, ran 48 passing tests and built production assets. tests/simulation.test.mjs advances a fake AudioContext in 25 ms increments without sleeping. It compares individual timestamps and counts against analytical expectations. Prefer this approach for future simulations. Real-time listening is outside the coverage of these tests.

Short muted Chrome checks covered layer duplication, rename, solo, drum role, reordering, rests and accents, speed ratio, glide, grid, live view changes, Zen and IndexedDB reload. The user has tested the five-minute scene. Do not spend time on real-time endurance runs. Phone layouts are now covered by the emulated phone suite; real-device checks are listed under Next checkpoint. Additional capture work is deferred. Initial capture and clean output are retained as experimental features.

## Next checkpoint

Shipped after 0.10.0, not yet versioned (the README and ROADMAP describe each; details in git log):

- **Feel** (first tab): Pace, Density, Depth, Space, Warmth and Drift dials and seven mood chips over existing score fields. src/components/Feel.tsx, src/engine/macros.ts, [docs/feel-controls.md](docs/feel-controls.md).
- **Night mode** (top bar, ⋯ on phones): Screen saver, Wind down and Sleep sounds; timer and long fade on the audio clock, gentle profile, coincidence strum and onset cap, wake lock, dimmer, burn-in drift, clock. The Player plays Night's version of the scene and returns to it exactly. src/components/Night.tsx, src/engine/night.ts, src/engine/nightScene.ts, `scripts/mixer.mjs --night`.
- **Shuffle**: Discovery v3 to v5, then v6 and v7 (below), each a new version that leaves older numbers recalling exactly; Shuffle options (mood, arrangement, notes range, Keep key/sound/look/rhythm, More like this, Add as layer); Back/Forward scene history (30); Library Version select (v7 default; v1–v6 recall exactly). src/components/ShufflePanel.tsx, src/engine/shuffle.ts, src/engine/discovery.ts.
- **Rendered instruments** and an adaptive polyphony budget per device. src/engine/instruments.ts, [docs/instruments.md](docs/instruments.md).
- **Sound designer** (Music, and Design a sound… in every instrument menu): a user sound is `{version:1,name,base,params}` over one of the ten rendered models. The designed model wraps the base's `voice()` and reshapes its partials (Brightness, Overtones, Stretch, Ring time, High fade, Swell, Hardness, Body, Detune, Touch, Exciter); Tail and Sound level act at playback. Neutral params render the base bit for bit (same seed). Bank name `Base~hash` of the canonical params. Scenes refer to `user:<id>` and keep copies in `userSounds` (embedded in App.setScore); Keep sound and links carry the base. Library in localStorage `resonance.sounds.v1`, in backups as `sounds`. Preview renders per key, drops the superseded draft. src/engine/sounds.ts, src/engine/soundLibrary.ts, src/components/SoundDesigner.tsx.
- **Listen to sounds** (▶ beside every InstrumentSelect): a portal listbox (aria-activedescendant, type-ahead, families from `soundFamilies` in src/engine/audition.ts) that previews the option you move to through `SoundHub.listen`. App resolves the value (`auditionSound`: Inherit → the inherited sound, user refs → library then scene copy) and plays `auditionNotes` (the chord at the playhead, rolled up from its bass, E2–C7) with `Player.sample` → `Mixer.sample` (rendered on demand like the designer's preview; original sounds as oscillators; a hand note, so a hard stop ends it). `Audition` keeps one preview at a time with a turn counter, so a late one is stopped as it arrives. The native select stays the value-bearing control, so `selectOption` keeps working. **Every sound in this scene** (src/components/SoundsOverview.tsx) writes the same patches as Part instrument, Group part, Conversation part and Shape instrument.
- **88 voices** on computers (48 on phones), groups past 30, 1/n voice balance, crowded-stage drawing. **Pitch layout** and **Melody shape**; bass voices on their own larger lane.
- **Mobile web app**: dock, touch dials, long-press help, safe areas, installable and offline, iOS audio start hardening.
- **Musicality checker** and calm bar ([../docs/musicality.md](../docs/musicality.md)); every preset re-voiced to meet it (Ember Dance stays lively).
- Earlier in this cycle: Write progression, Resonance and Deep resonance, Straight strike line.
- **Randomize** (random v1, 2026-12-22): header button beside Shuffle, Shift+D (D alone until 2026-12-22), ⋯ on phones and from 981 to 1359 px. Draws every setting in every tab with no calm bar; keeps Master volume and level bands; follows Shuffle options' Keep toggles; seeded, recallable and shareable as `?r=<seed>&rv=1` (+`o` for the phone cap and kept parts). src/engine/randomize.ts, `randomRequest`/`buildRandom` in src/engine/shuffle.ts, `kind:'random'` links in src/engine/share.ts, `randomVersion`/`randomOptions` checked in validateScore.
  - Tests: `tests/randomize.test.mjs` (1000 seeds valid and in bands, even views and paths, density ceiling, Keep, links, fixture `tests/fixtures/random-v1.json`) and three studio tests plus one phone test.
  - Not yet: the Conversation scene kind, custom chord voicings, per-voice strike-point overrides and custom pattern outlines.
- **Discovery v7** (Shuffle default, 2026-12-22):
  - v6's eight families and builders (`voicesV6` now takes a views table; v6 passes its own), plus Conversation and Harmonograph scenes (`conversationV7`, `harmonographV7`), Spokes in every voices family (`v7Views`), Hexatonic or Octatonic harmony walks built into the structure (the walk's chords go to the clean ladder and the conductor, with Scale follows chord), a bass that changes the chord (Cycle arc or Meetings), Space & depth by mood (`v7Space`), Start Together on rotations and Two points · both sides on Pendulums and Strings (`dressV7`).
  - Two structural guards for the new kinds, no calm-retry loop: a Conversation's Context length is chosen so the chords its bowl rings on have a clean root, and the bowl rests where none does (voice.ts falls back to C4; about a third of Conversations), and its bed (or a Harmonograph's) rests when it would be muddy or rough over the bass (`v7Chords`). Primes rings almost never agree, so they are not drawn.
  - Steering: mood and key may draw the new kinds; an arrangement, a notes range, a kit or Keep rhythm asks for voices or patterns. `structureOf` and `v7Family` read v7 scenes.
  - Tests: `tests/discovery-v7.test.mjs` (shares, design, legible start with Spokes, the bass conducting at the ends of the swing, the calm bar on 500 seeds, options, links) and `tests/fixtures/discovery-v7.json` (20 pins, every family and option). Spec: docs/musicality.md, "Structure (Discovery v7)".
  - Over 3,000 other seeds the calm bar misses 7 (0.2 %): four Canons on Strings and two patterns, as in v6 (v6 misses 0.8 % of the same seeds), and one Conversation whose pedal chord rubs its root just over the 2 % pad ceiling. The 500 test seeds all pass.
  - A walk's title keeps the bank progression's name (Shuffle's mood reads it) though the walk replaces its chords. Start Together is set only where it is the return (rotations), so it is stored intent with no audible change.
  - v7 keeps its own copies of the editors' option lists (`v7Contexts`, `v7Detunes`, `v7Periods`, `v7Fades`), so adding an option to the Conversation or Harmonograph editors never moves a v7 number.
  - Not yet in v7: Apart starts, Points per lap on patterns (two points on the Pendulum path made some phrases rough: 5 of 91 missed the bar against 2 without). More like this now keeps a Conversation or Harmonograph (SHUFFLE-MORE).
- **Discovery v6** (Shuffle before v7, 2026-12-22):
  - Eight structure families over all six views and five paths, with stacked shape layers on about a fifth of scenes. View rhythm, Copies share rings, Chains and a pattern camera are drawn as options.
  - Every family is a whole-number design: it starts as a line or evenly spaced arms and returns exactly.
  - Tests: `tests/discovery-v6.test.mjs` (distribution, design, legible start, the calm bar on 500 seeds with layers heard together) and `tests/fixtures/discovery-v6.json`. Spec: docs/musicality.md, "Structure (Discovery v6)".
  - Measure: `node scripts/musicality.mjs discovery <n> --version 6`.
  - Not yet in v6: Spokes, the Orbits/Ripples/Cascade/Lissajous figures, and the `start` field.
- **Drawn layout check** (tests/visual-layout.test.mjs): reads v5 scenes from the positions the renderer draws (lanePoint; patternBody and trailPoints in visualizers/ensemble.ts) on desktop and phone stages. Each band starts as one straight arm, same-speed bands evenly round the centre on Orbits and mirrored in angle on Pendulums and Strings, pitch rising outward; patterns start evenly spaced. Pattern trails now run through the corners of polygons and stars instead of cutting across them. Mirrored Pendulums arms (69739) are mirrored in angle but sit on different rod lengths, because each band keeps its own lanes in register order (low inside); drawing copies on shared lanes would need a user decision (it changes the one-band-per-group layout).
- **Speed order** (Pitch layout, Visuals): lanes in strict speed order, fastest inside (the shortest rod), one pendulum wave whatever the bands; equal speeds side by side, or one ring per speed with Copies share rings. A note says when it mixes the pitches (v5 upper bands turn faster than the lower band). Drawing only (lanes.ts laneOrder, ringSlots, speedKeepsPitch).
- **Start** (Rhythm → Cycle & tempo): As composed, Together (the moment of each return period when the melody's widest empty arc is widest: one line where they meet, each rotated copy on its own arm for v5, Long Arc after Glide's hour) or Apart (the latest moment before the next Together when that arc is narrowest: 1/n of the period before a pendulum wave meets). Jump to together / Jump to apart seek the playhead. Transport only: rhythm.ts startPlan, nextStart, startBeat; Player constructor, seek() default and a Start change seek there. ?debug shows the transport beat. Note: Low Tide's voices turn 4 to 11 times a cycle (fastest 2.75× the slowest), so they separate within seconds even from Together; a slowly separating wave needs close turn counts (e.g. 51 to 65).

- Also on 2026-12-22, each with its block in [docs/FEATURES.md](../docs/FEATURES.md) ("What's new") and one line in [CHANGELOG.md](../CHANGELOG.md): Points per turn and Points per lap, View rhythm (with the Gate tilt, Wavefront, Terraces, Breath and Knot figures), Spokes and Many Voices, One Breath, Plate and Singing Sand, the Harmonograph and Pendulum Garden, Copies share rings and Chains, Bass voices, Space & depth, Harmony walk and Scale follows chord, hideable side panels, the Conversation arrangement and Between the Words, the Layers panel and the Edit shapes rework, New scene, MIDI, whole-scene share links, Detail, the Parts tab, the header ⋯ under 1360 px, Shift+D, and faster first load.
- **Docs and Guide catch-up** (2026-12-22): the Studio guide is seventeen steps in a newcomer's order (Play and Feel, pace, Shuffle and Randomize, solo a part, views, strike points, Start, patterns, chords, bass voices, Harmony walk, the mix, Space & depth, Conversation, Edit shapes and Layers, Favorite and Share, Find a tool), with wording for Repeating groups and a Conversation. `every guide step opens the tab and panel of the controls it names…` in tests/studio.browser.mjs walks it in Low Tide, Sixfold and Between the Words. `npm run screenshots` picks the discovery version and adds between-the-words, spokes, layers-panel and randomize. A later pass (same day) re-shot every image after the Parts rename and header changes, added singing-sand, shuffle-v7, new-scene, sound-designer, sounds-overview and listen, tightened the Guide's steps, restructured both READMEs by area and added CHANGELOG.md.

Try it on localhost:5175:
1. Still Water → Feel → Tide, then drag Density down and back. Each tap or drag is one undo step.
2. Shuffle ▾ → Mood Tide → Shuffle now → More like this → ←.
3. Low Tide → Night mode → Wind down, 15 min → Start. Tap to show the controls; Exit Night.
4. Long Arc → Orbits → Rhythm → Orbital voices 88 → Play at 4×.

Open, needs human listening:
- Night: the strum spread and the note-start cap level, Wind down's pad re-entry after the last voice step, Screen saver brightness defaults.
- Rendered instruments: per-instrument level trims by ear.
- 88 voices: the level of a single strike in an 88-voice scene against a 30-voice one.
- Still open from before: Resonance by ear and the D minor add9 study (M2 exit check).

Open, needs real devices:
- iPhone: the ring/silent switch with the playback audio session, interruptions (calls, other apps), the Home Screen app, and the wake lock in Night mode. Android: the same checks.
- MIDI with a real Logic Pro and Bitwig session (notes, channels, clock, Panic) and a real keyboard (latency, sustain pedal, stuck notes).

Open, tooling and design:
- A newer local test browser. The Playwright headless shell in use (chromium_headless_shell-1243) has a Chromium AudioOutputDevice bug that can crash a renderer on Pause ("Target crashed"); rerun those tests alone.
- Plate in Shuffle. Discovery v7 never draws Plate; adding it changes what numbers build, so it must be a new version (Discovery v8) with v7 kept for recall.

Shuffles above 30 notes are built (SHUFFLE-LARGE in docs/FEATURES.md); Notes range reaches 88 on a computer, 48 on a phone.

Remaining M1 work is subdivision-sensitive radii. Keep real-time endurance runs and further capture work deferred.

## Working agreement

Send progress at least every ten minutes during active work. Keep each increment bounded. Isolate a failure, make a focused correction and rerun the relevant check. If a second attempt hits the same blocker, document the evidence, move to independent work, and surface the decision before a costly investigation. Avoid rewriting tested modules to work around environment restrictions.

## Known boundaries

- The player is a convenience build with reduced controls. Edit the TypeScript sources and regenerate it.
- Built-in presets start aligned. While paused, nodes stay still. The initial rhythmic pattern develops after pressing Play.
- The default play point triggers once per turn. Alternate modes can trigger more often or remain silent for long stretches. Changing tempo or layer data reschedules the transport and can shorten sounding notes. Edits to pitch or instrument can take up to the lookahead window to take effect. Audio already sent to effects may ring out.
- Preset loading restores the saved volume. Start with low device volume. No audio samples, native plug-ins or cloud sync are included; MIDI goes through the browser's Web MIDI (Mix → MIDI).
- Automatic tests do not measure real-time CPU load, device sleep, browser autoplay handling or sustained audio quality.
