# Resonance — A Generative Music Playground

## Product intent

Create an instrument for composition, mathematical exploration and deep listening. The defining experience is a stable musical pattern gradually separating into intricate relationships and returning to a shared pulse. A beginner should discover a beautiful sound with one tap. A musician should be able to control each note and reproduce an entire performance. Use original art, sounds and compositions.

This document retains the complete design backlog, including the original Harmonic Orbits brief and subsequent creative proposals. Phase order is a working recommendation. Keep future items visible when a release ships.

**Status key** — [x] means implemented in source, [~] means partial, [ ] means planned. Read HANDOFF.md for actual test evidence. An implementation mark alone does not establish browser verification.

## Release history

- Unreleased (after 0.10.0, last 2026-12-22): Feel; Night mode; Shuffle with Discovery v2 to v7 (v7 the default), Shuffle options, More like this, Add as layer and scene history; Randomize (Shift+D); New scene; whole-scene share links; the Plate, Spokes and Harmonograph views and the Conversation arrangement, with Singing Sand, Many Voices, One Breath, Pendulum Garden and Between the Words; View rhythm figures; Points per turn and per lap; Start Together or Apart; rendered instruments, ▶ Listen before choosing, Every sound in this scene and the Sound designer; MIDI in and out with DAW setup; Write progression, Harmony walk and Bass voices; Resonance and Space & depth; up to 88 voices, Pitch layout and Melody shape; Copies share rings and Chains; Detail; the Parts tab (was Layers), the Layers panel and the Edit shapes rework; hideable side panels and the header ⋯; a seventeen-step Guide; faster first load; an installable mobile web app; the musicality checker; and, earlier in the cycle, the Straight strike line, quantize and swing in every trigger mode, shape layers sharing Music settings and solo across shapes, renaming and deleting presets and favorites, and unreadable saved scenes set aside instead of emptying a list. Each is in docs/FEATURES.md, one line each in [CHANGELOG.md](../CHANGELOG.md).
- 0.10.0 Shape design: independent shape layers, frame transforms, editable polygonal paths, selectable strike vertices, offset and radial repeats, adjustable bass intervals and chromatic chord voicings.
- 0.9.0 Pattern builder: a repeated motif with editable groups, copies, phrase spacing and drift. Path, camera, chord timing and chord sound are independent. Sixfold is an example. Keep new options composable and opt-in. Existing simulations and user discoveries remain available.
- 0.8.0 Independent slow transport, Long Arc, background currents, seeded recall, favorites, local recovery and portable backups. Keep Discovery v1 reproducible. Store full scores for customizations and preserve old backups.
- 0.7.0 Per-view trigger switches, editable shared and individual markers, moving targets, cue forecasts, independent bass timbres and register, and the Cascade view. Low Tide, First Rain and Crossing Light demonstrate them.
- 0.6.0 Thirty voices, slow 24- and 30-voice journeys, Strings and Lissajous geometry, inline control help and a replayable guide. Keep the guide and control help current as features ship.
- 0.5.0 Still Water, editable rhythm counts, two blended strike instruments, sustained root and pad, chord-linked ambient motion, filtered echo and a longer stereo reverb. See README for listening tests.

Guidance: use virtual time for long simulation tests. Verify timing and persistence alongside new features. Retain the original presets and keep old discovery numbers recalling exactly. Phones are supported and tested in emulated Chrome. Still open: checks on real devices (iPhone audio, wake lock, Home Screen app), MIDI with a real Logic Pro and Bitwig, browser suites on a newer test browser, Plate in Shuffle (a future Discovery v8), and further recording and streaming work. The local preview runs on port 5175.

Future possibilities, tracked under M3 and M5: spline handles, snapping, inter-layer collision cues, physical resonators, per-group motion and spatial controls for the original views.

## M0 · Foundation and first playable studio

- [x] React components, strict TypeScript configuration, Vite, separate score, clock, audio, Canvas 2D and IndexedDB modules. Portable HTML built from shared engine code.
- [x] Web Audio master clock with lookahead, independent animation frames, deterministic crossing math and seeded pitches. Play, pause, restart, previous, next, mute, shuffle and audition.
- [x] Two to 88 voices (maxVoices is 88; phones offer 48), master tempo, eight cycle lengths, individual sound, degree, level, stereo pan, mute and initial phase. Automatic speed distribution with exact periodic reunion.
- [x] Circular or elliptical stage, star field, colored planets, ring accents, bloom, trails, central pulse, impacts (a glow and expanding rings; no particle sparks yet) and ripples, optional connection lines. Settings for glow, trail length, orbit shape and connection intensity.
- [x] Eight synthesized timbres, global attack/release, reverb, delay, key and octave, thirteen scale choices, five pitch-motion modes, Chaos and Harmony.
- [x] Responsive dark layout, transport, Zen, six control tabs (Feel, Rhythm, Parts, Music, Mix, Visuals; Parts was Layers until 2026-12-22), shuffle, twenty-two built-in compositions, local save/load in the studio. Phone layout with a dock, one panel at a time, safe-area insets and 44 px touch targets.
- [~] Built and tested in muted Chrome on desktop and in emulated phones and tablets (also on GitHub). Not yet checked on real phones.

**Exit check** — Run the full studio, reload a saved score, hear each layer in sync with its visual hit and observe a complete convergence on desktop and phone.

## M1 · Timing, pattern editing and phase

- [~] Preserve exact convergence as one mode. Allow a target duration in seconds, minutes or hours, node count, starting alignment, base RPM, distribution and countdown. Support linear and custom integer turn counts. Show calculated RPM per layer and the next full or partial coincidence.
- [x] Reference scene with 12 nodes completing 150 through 161 turns in five minutes at a base 30 RPM (The Great Convergence now uses 60–71 turns over the same five minutes, to meet the calm bar). Also support 30 seconds, 10 minutes and one hour.
- [x] Superseded: 24- and 30-voice journeys (Tidal Loom, Long Arc) exist. A dedicated 16-node showcase remains optional after profiling.
- [x] Add free-running drift with individual tempo multipliers/dividers, subdivisions including 2, 3, 4, 5, 7 and 11, independent offsets and subtle long-term deviations. Include freeze, realign and smooth return. Explain when exact reunion cannot be guaranteed. Individual voices only: speed ratio, fine drift, freeze, glide and realign are not available in Repeating groups, which have their own Note drift, Group drift and Lock speeds instead.
- [x] Pattern builder: repeating groups and copies, phrase spacing, group and note drift, and Sixfold as an example. Clock, geometry, note order and chord timing are independent.
- [x] Add/remove/reorder, duplicate, solo and name layers. Include drum, bass and melody roles. Add a step grid with variable length, rests, per-step pitch, probability, velocity, gate and accents. Individual voices only: Repeating groups edit instrument, solo, mute, volume and pan per group, with no step grid, roles or naming.
- [~] Quantization grid, independent microtiming/humanization and global swing/shuffle. Define whether each transformation affects motion, audio or both. Schedule visual hits at actual note times. Current state: the grid and swing move every fixed strike point, so they apply in every trigger mode (Angular coincidence meetings snap after they are found); Shift and Humanize apply per voice. Individual voices only: Repeating groups have no grid, swing or per-layer microtiming.
- [~] Offer trigger modes for play point, angular coincidence and actual path intersections. Use tolerance, debouncing and pair tracking to avoid duplicate notes. Make orbital speed and radius reflect subdivision. Share event timestamps across audio, sparks and MIDI.

**Evidence** — tests/simulation.test.mjs exercises both ratios, one-hour scheduling and drift, seeks, tempo changes, visual phase, repeatable steps, layer edits and one-cycle return. Full and partial top-crossing forecasts, angular overtakes and marked path intersections are implemented. tests/coincidence.test.mjs covers geometry, deduplication and scheduler windows. Subdivision-dependent orbit radii and MIDI routing remain open.

**Exit check** — Test a 3-against-2 pattern, a 5/7/11 combination, a drifting duet and timed reunions. Exercise seeks, tempo changes, browser interruptions and long sessions without duplicate hits.

## M2 · Music, harmony and sound design

0.5.0 introduces Still Water, two slow ratio presets, editable and randomized rhythm counts, two blended strike instruments, sustained root and pad, chord-linked ambient motion, filtered echo with feedback and a longer stereo reverb. See README for listening tests.

- [~] Complete scale catalog with major, natural/harmonic/melodic minor, both pentatonics, blues, Dorian, Phrygian, Lydian, Mixolydian, whole tone, diminished and user-defined intervals. Add pitch spelling and register limits.
- [x] Adjustable bass interval and offset, and chromatic chord voicings that round-trip through backups.
- [~] Chord progression editor: Write progression in Music accepts chord names (Am, B♭maj7, Csus4, C/E, Dm(add9)) and roman numerals in the current key (I, ii7, V7, ♭VII, viiø7), with triads, 6ths, 7ths, 9ths, 11ths, 13ths, suspensions, altered dominants and slash bass. Smooth voice leading picks the inversion that keeps shared notes; Invert up/down edits a single chord. Examples load starting progressions. Cycle-relative timing, sustained bass and pad implemented. Still open: a generator, per-layer harmonisation, octave spread, pedal tones, and tension/resolution controls. Original brief: chord progression editor and generator supporting roman numerals and chord names, including I–IV–V–I and Am–G–C–F. Specify chord duration, harmonize each layer, support inversions, common-tone voice leading, octave spread, 7ths, 9ths, 11ths, 13ths, suspensions, pedal tones, modal interchange, tension and resolution.
- [~] Fixed, up, down, up/down and seeded wandering exist. Melody shape (Scale steps, Chord arpeggio, Pentatonic) gives melody voices one ordered set of distinct pitches, voice 1 lowest; Discovery v4 builds layered voice groups on a pad-clear ladder. Add random arpeggiation, stateful scale walk, fractal and weighted probabilistic melody, repetition rules, independent bass and melody generation. Preserve repeatable output on seek and export.
- [~] Polyphonic sine, triangle, square, saw and layered timbres. Done: click-free hard stops and live edits, and a polyphony budget estimated from the device that adapts to lateness and retires the quietest note first. Add full ADSR, filters, customizable partials, instrument-specific effects, tempo-synced delay, reverb controls, panning, stereo width, voice limits, smooth edits and limiter metering.
- [x] Resonance (Mix): opt-in depth for simultaneous hits. Lower notes get a sub-octave body, four feedback-comb strings tuned to the key's root and fifth ring in sympathy, full alignments trigger a low bloom, ducking and limiting soften, and soft saturation warms the bus. 0% or absent leaves the original signal path. Offline renders at the Deep resonance setting show +4–6 dB below 120 Hz at a full alignment. Most of the longer tail comes from that button raising Ambience from 40% to 80%. Peaks stay under 0.6 at default volume and 0.92 at full Master volume. A 45-second dense render drifts by under 2 dB. Not yet judged by ear.
- [~] Instrument library target includes felt piano, celesta, marimba, vibraphone, glass bells, Tibetan bowls, music box, harp, ambient pads, analog synth, deep resonant bass, crystal plucks, kalimba and soft percussion. Start with synthesis and introduce licensed or original samples as needed. Done: ten rendered instruments synthesized offline from original models (Felt Piano, Glass Bell, Celesta, Wood Marimba, Vibraphone, Harp, Kalimba, Singing Bowl, Soft Pad, Warm Bass), with loudness trims measured offline; legacy sounds unchanged. Open: music box, analog synth, crystal plucks, soft percussion, and per-instrument level trims by ear.
- [x] Musicality checker (src/engine/musicality.ts, scripts/musicality.mjs): pitch layout, coincidence harmony, rubs, density between alignments, melody steps and chord pacing. Engine tests hold every preset and Shuffle v3 to v7 to the calm bar, and nearly every v8 shuffle; v1 and v2 misses are recorded ceilings.
- [ ] Listening study with D minor add9 across four octaves, twelve nodes and smooth transitions into related chords.

**Exit check** — Compare seeded renders, verify pitch membership and voice leading, audition every patch solo and mixed, and test the busiest chord for clipping.

## M3 · Interaction, visual language and alternate engines

- [~] The default scene is now Long Arc in the Lissajous view (Harmonic Orbits geometry remains available as the Orbits view). Extend circular and elliptical paths to a spherical cosmic scene. Give each node distinct texture, user color, pitch-responsive hue/size, velocity-driven sparks, adjustable beat rings and distinct in-scale and rogue-note glows.
- [~] Aurora, Ember, Glacier, Nebula, Circuits and Liquid palettes exist in source, alongside Dusk. Palette, trail, glow and camera are saved inside the score with the sound. Independent visual presets are not implemented.
- [ ] Define a replaceable renderer interface with initialize, resize, draw, hit-test and dispose. Keep Canvas 2D fallback. Add WebGL for high particle counts and 3D after profiling. Switching views must preserve the transport and notes.
- [~] Independent shape layers (up to 12) with frame transforms, editable polygonal paths, selectable strike vertices, and offset and radial repeats. Music edits to the second instrument, blend, attack, release, pitch motion, Harmony and Melody shape now reach every shape layer, and solo works across shapes. Other settings are still a per-layer copy taken when the layer was made.
- [x] Pitch layout (Visuals): Low inside → high outside (default), High inside → low outside, or Voice order, for every view and group lanes. Drawing only; crossing times are unchanged. Bass voices are drawn larger on their own lane.
- [x] Straight strike line for repeating groups: the twist eases to zero at the strike point so every diamond sits on one ray; timing unchanged. New patterns, new shape layers and the Sixfold example start Straight. Saved patterns without the setting stay Curved.
- [ ] Future shape work: spline handles, snapping, inter-layer collision cues, physical resonators beyond the Resonance strings, per-group motion and spatial controls for the original views.
- [~] Views in source: Orbits, Pendulums, Strings, Lissajous, Cascade, Ripples, Spokes, Plate (a ringing plate with sand on its nodal lines), Seeds (a sunflower head on a golden-angle spiral), Epicycles (a Fourier chain of arms whose tip draws a closed figure) Orrery (planets on Kepler orbits weaving a rose), Moiré (turning gratings whose interference draws slow fans and swirls), Billiards (balls on nested tables playing their cushions), Farey (a circle over every fraction of the cycle) and Ringing (bells ringing changes, a braid that closes at the full alignment), plus the Conversation view (an iris and a spiral of notes) and the Harmonograph view (pens on damped pendulums). Wish list status: Pendulum Waves [x] as Pendulums, Strings [x], Ripple [x] as Ripples, Constellations [~] as orbital lines, Gravity [ ], Spirograph [~] as Epicycles, Vortex [ ], Mandala [~] as the Mandala scene on Epicycles, Rainfall [ ] (Cascade is a related droplet-style view). Original wish list: Pendulum Waves with phase-separated swings, Gravity with physically timed bounces, Spirograph with evolving curves, Strings with decaying vibration, Ripple with interference, Constellations with dynamic connections, Vortex with depth, Mandala with radial symmetry and Rainfall with droplet impacts. Give each view its own saved controls. Current orbital lines are an early Constellations effect.
- [~] Refine translucent panels, responsive typography, transitions, collapsible advanced controls, touch sliders and rotary controls. Done: touch dials and sliders, phone dock and sheets, long-press help, double-tap Zen, landscape spacing, safe-area insets. Add landscape and portrait refinements, accessible keyboard shortcuts, reduced motion, double-tap Zen, dedicated fullscreen where supported and clear exit gestures. Organize mature studio into Orbits, Music, Effects, Visuals and Studio, retaining per-layer editing.

**Exit check** — Switch visualizers during a held chord with no playback restart. Verify impacts, aspect ratio, focus navigation and Zen recovery on touch and desktop.

## M4 · Creative controls and composition bank

- [~] Expand macro mapping. Done: the Feel tab's six dials (Pace, Density, Depth, Space, Warmth, Drift) over existing score fields, with mood chips (Dawn, Night, Tide, Glass, Ember, Cathedral, one-way Sleep) and one undo step per gesture (src/engine/macros.ts). Still open: Gravity, Energy, Evolution, Complexity and Chaos over timing. Earlier state: only Chaos and Harmony existed. Chaos varies scale steps and velocity and, at lower Harmony, adds occasional out-of-scale (rogue) notes; it does not affect timing. Harmony favors stacked thirds and limits rogue notes. Planned: Chaos controls timing, velocity and rogue notes. Harmony controls chord agreement and stability. Gravity controls rhythmic attraction. Drift controls separation. Density changes event rate. Space controls reverb, delay and stereo width. Warmth changes filtering. Energy links velocity, brightness and movement. Evolution changes the rate of development. Complexity changes rhythmic and harmonic structure.
- [~] Surprise Me (Shuffle) creates seeded variations. Discovery v2 built every shuffle on one of 36 original progressions in six moods; v3 removed semitone neighbours and low seconds; v4 layered 20–30 voices in wave groups over a pad-clear ladder in E2–C7; v5 built one structure with a conducting bass; v6 drew one of eight structures over every path and every view but Spokes; v7 adds Conversations, Harmonographs, Spokes, harmony walks and bass leads; v8 (current) gives every voice a note of its own, with more voices, parting copies, Plate and the other new views, Motion and Backdrop. v1–v7 numbers recall identically through the Library Version select. Randomize (v2) draws a wider range by chance, by the same rule. Done from the list below: mood filter, arrangement, notes range, keep key, sound, look and rhythm, seed entry (Discovery number), More like this, Back/Forward (undo and reroll) and Add as layer. Still open: locks for any parameter or layer, tempo limits and randomization by category. Add locks for any parameter or layer, key and instrument preservation, tempo limits, mood filters, randomization by category, seed entry, undo and reroll. Example request preserves key and instrument, randomizes chords and orbits and stays peaceful between 50 and 80 BPM.
- [~] Version the IndexedDB schema. Add rename, overwrite, duplicate, delete, favorites, search, import/export JSON, validation, migrations and portable sharing. Save independent visual presets and complete audiovisual scores. Current state: favorites (un-starring removes one), backup import/export as JSON with a resonance-v1 format tag, and validation on import exist, and saved presets store complete audiovisual scores. Saved presets and favorites can be renamed and deleted. Not yet: schema versioning or migrations (IndexedDB is opened at version 1), search, and independent visual presets.
- [~] Every built-in preset meets the calm bar except Ember Dance, which is deliberately lively. Refine Celestial Clockwork, Midnight Rain, The Great Convergence, Japanese Garden, Northern Lights, Ember Dance, Deep Space and Prism. Add Saturn’s Rings, Fibonacci, Organ Cathedral and Controlled Chaos. Pair Midnight Rain with falling droplets, Japanese Garden with ripples, Northern Lights with green/violet pads and Great Convergence with the 16-node option.

**Exit check** — Lock a key and sound, generate five distinct scenes, save and restore one and reproduce the event stream from the seed.

## M5 · Arrangements, recording and publishing

- [ ] Timeline with tempo, key, chord, layer entrances, instrument, visualization and macro automation. Provide editable curves, transitions, loop regions, snapshots, seek, save and replay.
- [ ] Reference arrangement begins with three soft piano notes. At 0:30 add five orbits. At 1:00 increase drift. At 2:00 introduce ambient strings. At 3:00 move from D minor to F major. At 4:00 increase rhythmic complexity. At 5:00 align all nodes. At 5:01 play a resonant chord. Fade to silence by 5:30.
- [~] Initial WebM capture and clean output exist. Further work is backlogged. Record live audio, render offline WAV with effect tails, export multitrack MIDI files with tempo and CC, then capture synchronized video with aspect ratio, resolution and frame-rate settings suitable for publishing. Handle unsupported encoders gracefully.

**Exit check** — Render the reference arrangement twice, compare event times, inspect the MIDI in a DAW and check video synchronization at beginning, convergence and fade.

## M6 · MIDI and native instrument integration

- [x] **MIDI input (asked 2026-12-22; built: Mix → MIDI, MIDI-IN, MIDI-CHORDS and MIDI-KNOBS in docs/FEATURES.md; the real-keyboard exit check is still open).** Connect a MIDI keyboard or controller via Web MIDI: the browser asks permission when you choose to connect. Uses:
  - play any instrument by hand over the scene;
  - **play chords into a scene**: chords held on the keyboard replace the current chord or are written into Music's progression (record mode: one chord per bar or per bass strike, then edit);
  - map knobs to Feel dials and Mix levels.
  - Exit check on a real keyboard: latency, sustain pedal, stuck-note cleanup.
- [x] Route note-on/off, velocity, channel, clock and panic to internal synth, external MIDI or both (built 2026-12-22: MIDI-OUT; channels by role, group or voice stand in for per-layer routing; MIDI file export is still open). Detect Web MIDI support and request permission on demand. Provide MIDI file export when live output is unavailable.
- [ ] Map speed, collision intensity, phase shift and macros to CC numbers with ranges, smoothing, inversion, rate limits, learn and saved mappings.
- [~] First validate a virtual MIDI route to a desktop DAW hosting VST or AU instruments. Built: notes and clock out (MIDI-OUT) with DAW setup steps for Logic Pro and Bitwig in the panel. Open: a check with a real Logic Pro and Bitwig session. Investigate a separate native companion for discovery, loading, state, editor windows and audio routing. Use explicit user-approved local connections, origin checks, limited permissions and isolated plug-in execution. Assess AUv3 in a native iOS app. Browser-only DSP can use AudioWorklet or WebAssembly. Native plug-in loading requires a host.

**Exit check** — Validate reconnects, transport stop, stuck-note cleanup, CC rate and latency with a real device and DAW. Preserve a complete standalone synth experience.

## M9 · Sound designer, guided creation and power-user editing (asked 2026-12-22)

- [~] **Sound designer panel (done 2026-12-22: SOUND-DESIGNER, USER-SOUNDS and SOUND-FILES in docs/FEATURES.md).** Done 2026-12-23: the legacy oscillator patches as bases (Base sound's Original sounds; Design a sound… starts from the patch itself), the sustained bass family for Bass voices (Drawbar Organ, Low Strings, Breath Sub; also New scene bass families) and two matching Bass instrument beds (Drawbar organ, Low strings) and listening checks for clicks, clipping and loudness (docs/instruments.md, `scripts/mixer.mjs --quality`). Open: a check with a real MIDI keyboard (Keyboard sound in Mix → MIDI lists your sounds), and, if wanted, the chord bed playing the rendered sounds themselves (today its beds are oscillators shaped like them): a bed holds a whole chord, longer than a 9 s render, so it would need a seamless loop. Make the instrument engine (`src/engine/instruments.ts`: rendered Felt Piano, Glass Bell, Celesta, Marimba, Vibraphone, Harp, Kalimba, Singing Bowl, Soft Pad, Warm Bass; legacy oscillator patches; Body) accessible as a panel:
  - start from any built-in sound;
  - shape partials and inharmonicity, exciter (strike/bow/blow), decay per partial, brightness by velocity, body and resonance, attack, release, detune and chorus;
  - hear it on a keyboard strip, or over MIDI once M6 MIDI input exists;
  - save as a user sound with a name and use it in any scene like a built-in;
  - edit, duplicate, delete, export and import as a file (versioned format, validated like backups), and include user sounds in backups.
  - Scenes that use a user sound must keep playing if the sound is deleted (fall back to its base and say so).
- [x] **Guided creation: "Make a new scene" (done: NEW-SCENE in docs/FEATURES.md).** A step-by-step path instead of jumping between tabs and sidebars:
  1. what kind of motion (views and paths shown as moving thumbnails);
  2. how many voices and groups (symmetry choices shown);
  3. how they meet (calm, lively, long journey: cycle length and speed runs);
  4. key, mood and harmony (progression or harmony walk);
  5. sounds (instrument families, bass);
  6. colour and light.
  - Each step previews live, can be skipped or undone, and ends in the normal studio with everything still editable.
- [x] **Layers panel (asked 2026-12-22, done: LAYERS-PANEL in docs/FEATURES.md).** A Photoshop-style list in the left rail for any scene with more than one layer (stacked v6 scenes, shape layers):
  - each row shows a live thumbnail, a name, an eye (show or hide), a speaker (mute), Solo and a lock;
  - selecting a row makes the right panel edit that layer, and the panel header names it;
  - drag a row to reorder front and back; new, duplicate and delete are there too;
  - voice groups, pattern groups and Conversation parts open as indented rows, to pick, solo or mute one group.
  - Also: a lock per layer (the editor and stage refuse edits to it). It replaces the Edit layer menu (REGRESSION.md).
- [~] **Rethink Edit shapes for power users (partly done 2026-12-22 and 2026-12-23: SHAPE-LAYERS, LAYERS-PANEL, SHAPE-OWN and EDIT-SCOPE in docs/FEATURES.md).** Done: one layer list with thumbnails, eye, mute, solo and lock on the left; Edit shapes shows the picked layer's frame on the stage and only its properties on the right; the Editing line names the scene, layer and part being edited in every tab, with Whole scene; per-layer Music (instrument, octave, envelope, motion), Mix (level, pan, effects send) and Visuals (palette, light, lines, layout) inheriting from the scene unless overridden, with gold dots and Reset to scene. Open: direct manipulation beyond the frame handles. It felt limiting before. Review how shape layers, path drawing, frame transforms and per-layer settings are presented. Consider:
  - a layer list with thumbnails, solo and mute;
  - direct manipulation on the stage;
  - clearer stacking (foreground/background) and which layer the right panel is editing.
  - Pair it with the guided path, which hands off into it.
- [x] Keep the Guide (Studio guide) and Help current with every feature added on 2026-12-22 (done: a seventeen-step Guide in a newcomer's order and a test that each step reaches its controls), including:
  - Feel, Start, Speed order, Copies share rings, Chains, View rhythm, Spokes;
  - Points per turn, Bass voices, Space & depth, Discovery v6, Randomize;
  - panel collapse, Harmony walk, Conversation.

## M7 · Performance, delivery and maintenance

- [~] Partial: `?debug` shows an on-device readout (audio state, canvas sizes, errors), and the polyphony budget reads lateness internally; scripts/frames.mjs and scripts/mixer.mjs measure frame cost and alignment load. Add frame time, audio scheduling lateness, active voice count, MIDI activity and available CPU/load indicators. Label estimates accurately. Profile 12 and 16 voices on desktop and iPhone. Tune pixel ratio, particle counts and quality tiers based on measurements.
- [~] Address autoplay, visibility changes, interruptions, background limits, device audio routing, storage failures and accessibility. Document tested browser combinations. Done: Play that reports a stalled or refused audio start, lifecycle handling for hidden pages and interruptions, the iOS playback audio session, screen wake lock in Night mode, and canvas recovery after resets. Open: checks on real iPhones and Android phones.
- [~] Installable PWA, offline assets, cache upgrades, HTTPS hosting, release notes, versioned checkpoints, CI type checks, unit and browser tests, visual regression and long-running audio checks. Keep hosted deployment a separate decision. Done: installable web app with manifest and icons, a service worker that precaches the build and picks up new deploys, HTTPS hosting on GitHub Pages, type checks and engine tests gating each deploy, desktop and phone browser suites on GitHub (not yet gating), and release notes in CHANGELOG.md. Open: versioned checkpoints, visual regression, long-running audio checks, and running the browser suites locally on a newer test browser (the headless shell in use has a known audio crash on Pause, so those tests are rerun alone).

**Exit check** — Complete an hour-long session with recorded timing metrics, reopen offline, upgrade without losing scores and confirm fallback behavior on unsupported devices.

## M8 · Night: screen saver, wind down and sleep sounds

Plan: [../docs/plans/sleep-and-screensaver.md](../docs/plans/sleep-and-screensaver.md). Night is a temporary overlay on playback; the saved scene is never edited.

- [x] One Night mode entry (top bar, ⋯ on phones) with Screen saver, Wind down and Sleep sounds.
- [x] Sleep timer (15–90 min, or All night at a quiet level for Screen saver and Sleep sounds) with a 5, 10 or 20 minute fade of picture and sound on the audio clock; at the end playback stops and the screen is released.
- [x] Gentle sound profile: attack floor, pitch ceiling, master low-pass, Resonance bloom off.
- [x] Peak and coincidence guard: aligned notes strummed over up to 0.2 s and softened, and a cap on note starts per second; one strum across shape layers.
- [x] Keep awake (Screen Wake Lock, re-acquired on return), controls that hide after 5 s, a first tap that only shows them.
- [x] Night picture: dimmer (5–30%), black background and warm colour options, capped flashes and frame rate.
- [x] Volume ceilings per preset and plain guidance, with no health claims; an iPhone note that sound stops when the screen locks.
- [x] Wind down descent: voices drop out one at a time, two pace steps, light and low-pass fall, ending on the chord bed.
- [x] Burn-in guard: slow stage and hue drift. Dim bedside clock that changes once a minute.
- [~] Background audio hardening: playback audio session on iOS and lifecycle handling. Open: Media Session controls, and checks on real devices (silent switch, interruptions, Home Screen app, wake lock).
- [ ] Slow harmony or drone option, scene playlist, Air as an optional masker, a per-platform setup sheet.
- [ ] Phase 3: evolve overnight, darkening echo and tape drift, gentle wake-up, TV via screen mirroring.

**Exit check** — Run each preset through its timer on a real iPhone and Android phone, screen on and plugged in, and judge the levels by ear.
