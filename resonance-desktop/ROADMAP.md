# Resonance — A Generative Music Playground

## Product intent

Create an instrument for composition, mathematical exploration and deep listening. The defining experience is a stable musical pattern gradually separating into intricate relationships and returning to a shared pulse. A beginner should discover a beautiful sound with one tap. A musician should be able to control each note and reproduce an entire performance. Use original art, sounds and compositions.

This document retains the complete design backlog, including the original Harmonic Orbits brief and subsequent creative proposals. Phase order is a working recommendation. Keep future items visible when a release ships.

**Status key** — [x] means implemented in source, [~] means partial, [ ] means planned. Read HANDOFF.md for actual test evidence. An implementation mark alone does not establish browser verification.

## Release history

- Unreleased (after 0.10.0): Write progression in Music takes chord names and roman numerals with smooth voice leading, inversions and slash bass. Resonance in Mix adds low body, key-tuned sympathetic strings and a bloom on full alignments (opt-in, 0% is the original sound). Repeating groups gain a Straight strike line (default for new patterns). Shuffle uses Discovery v2. Quantize and swing apply to every trigger mode. Shape layers share Music settings, solo works across shapes, presets and favorites can be renamed and deleted, and one bad saved scene no longer empties a list.
- 0.10.0 Shape design: independent shape layers, frame transforms, editable polygonal paths, selectable strike vertices, offset and radial repeats, adjustable bass intervals and chromatic chord voicings.
- 0.9.0 Pattern builder: a repeated motif with editable groups, copies, phrase spacing and drift. Path, camera, chord timing and chord sound are independent. Sixfold is an example. Keep new options composable and opt-in. Existing simulations and user discoveries remain available.
- 0.8.0 Independent slow transport, Long Arc, background currents, seeded recall, favorites, local recovery and portable backups. Keep Discovery v1 reproducible. Store full scores for customizations and preserve old backups.
- 0.7.0 Per-view trigger switches, editable shared and individual markers, moving targets, cue forecasts, independent bass timbres and register, and the Cascade view. Low Tide, First Rain and Crossing Light demonstrate them.
- 0.6.0 Thirty voices, slow 24- and 30-voice journeys, Strings and Lissajous geometry, inline control help and a replayable guide. Keep the guide and control help current as features ship.
- 0.5.0 Still Water, editable rhythm counts, two blended strike instruments, sustained root and pad, chord-linked ambient motion, filtered echo and a longer stereo reverb. See README for listening tests.

Guidance: use virtual time for long simulation tests. Verify timing and persistence alongside new features. Retain the original presets. Phone validation and further recording and streaming work are deferred. The desktop preview runs on port 5175.

Future possibilities, tracked under M3 and M5: spline handles, snapping, inter-layer collision cues, physical resonators, per-group motion and spatial controls for the original views.

## M0 · Foundation and first playable studio

- [x] React components, strict TypeScript configuration, Vite, separate score, clock, audio, Canvas 2D and IndexedDB modules. Portable HTML built from shared engine code.
- [x] Web Audio master clock with lookahead, independent animation frames, deterministic crossing math and seeded pitches. Play, pause, restart, previous, next, mute, shuffle and audition.
- [x] Two to thirty voices (maxVoices is 30), master tempo, eight cycle lengths, individual sound, degree, level, stereo pan, mute and initial phase. Automatic speed distribution with exact periodic reunion.
- [x] Circular or elliptical stage, star field, colored planets, ring accents, bloom, trails, central pulse, impacts (a glow and expanding rings; no particle sparks yet) and ripples, optional connection lines. Settings for glow, trail length, orbit shape and connection intensity.
- [x] Eight synthesized timbres, global attack/release, reverb, delay, key and octave, thirteen scale choices, five pitch-motion modes, Chaos and Harmony.
- [x] Responsive dark layout, transport, Zen, five control tabs (Rhythm, Layers, Music, Mix, Visuals), shuffle, eight built-in compositions, local save/load in the studio.
- [~] 0.3.0 installed with lockfile, built and tested in muted Chrome. Phone checks deferred by user preference.

**Exit check** — Run the full studio, reload a saved score, hear each layer in sync with its visual hit and observe a complete convergence on desktop and phone.

## M1 · Timing, pattern editing and phase

- [~] Preserve exact convergence as one mode. Allow a target duration in seconds, minutes or hours, node count, starting alignment, base RPM, distribution and countdown. Support linear and custom integer turn counts. Show calculated RPM per layer and the next full or partial coincidence.
- [x] Reference scene with 12 nodes completing 150 through 161 turns in five minutes at a base 30 RPM. Also support 30 seconds, 10 minutes and one hour.
- [x] Superseded: 24- and 30-voice journeys (Tidal Loom, Long Arc) exist. A dedicated 16-node showcase remains optional after profiling.
- [x] Add free-running drift with individual tempo multipliers/dividers, subdivisions including 2, 3, 4, 5, 7 and 11, independent offsets and subtle long-term deviations. Include freeze, realign and smooth return. Explain when exact reunion cannot be guaranteed. Individual voices only: speed ratio, fine drift, freeze, glide and realign are not available in Repeating groups, which have their own Note drift, Group drift and Lock speeds instead.
- [x] Pattern builder: repeating groups and copies, phrase spacing, group and note drift, and Sixfold as an example. Clock, geometry, note order and chord timing are independent.
- [x] Add/remove/reorder, duplicate, solo and name layers. Include drum, bass and melody roles. Add a step grid with variable length, rests, per-step pitch, probability, velocity, gate and accents. Individual voices only: Repeating groups edit instrument, solo, mute, volume and pan per group, with no step grid, roles or naming.
- [~] Quantization grid, independent microtiming/humanization and global swing/shuffle. Define whether each transformation affects motion, audio or both. Schedule visual hits at actual note times. Current state: the grid, swing, Shift and Humanize act on whole-turn strike times; this is being extended to all trigger modes. Individual voices only: Repeating groups have no grid, swing or per-layer microtiming.
- [~] Offer trigger modes for play point, angular coincidence and actual path intersections. Use tolerance, debouncing and pair tracking to avoid duplicate notes. Make orbital speed and radius reflect subdivision. Share event timestamps across audio, sparks and MIDI.

**Evidence** — tests/simulation.test.mjs exercises both ratios, one-hour scheduling and drift, seeks, tempo changes, visual phase, repeatable steps, layer edits and one-cycle return. Full and partial top-crossing forecasts, angular overtakes and marked path intersections are implemented. tests/coincidence.test.mjs covers geometry, deduplication and scheduler windows. Subdivision-dependent orbit radii and MIDI routing remain open.

**Exit check** — Test a 3-against-2 pattern, a 5/7/11 combination, a drifting duet and timed reunions. Exercise seeks, tempo changes, browser interruptions and long sessions without duplicate hits.

## M2 · Music, harmony and sound design

0.5.0 introduces Still Water, two slow ratio presets, editable and randomized rhythm counts, two blended strike instruments, sustained root and pad, chord-linked ambient motion, filtered echo with feedback and a longer stereo reverb. See README for listening tests.

- [~] Complete scale catalog with major, natural/harmonic/melodic minor, both pentatonics, blues, Dorian, Phrygian, Lydian, Mixolydian, whole tone, diminished and user-defined intervals. Add pitch spelling and register limits.
- [x] Adjustable bass interval and offset, and chromatic chord voicings that round-trip through backups.
- [~] Chord progression editor: Write progression in Music accepts chord names (Am, B♭maj7, Csus4, C/E, Dm(add9)) and roman numerals in the current key (I, ii7, V7, ♭VII, viiø7), with triads, 6ths, 7ths, 9ths, 11ths, 13ths, suspensions, altered dominants and slash bass. Smooth voice leading picks the inversion that keeps shared notes; Invert up/down edits a single chord. Examples load starting progressions. Cycle-relative timing, sustained bass and pad implemented. Still open: a generator, per-layer harmonisation, octave spread, pedal tones, and tension/resolution controls. Original brief: chord progression editor and generator supporting roman numerals and chord names, including I–IV–V–I and Am–G–C–F. Specify chord duration, harmonize each layer, support inversions, common-tone voice leading, octave spread, 7ths, 9ths, 11ths, 13ths, suspensions, pedal tones, modal interchange, tension and resolution.
- [~] Fixed, up, down, up/down and seeded wandering exist. Add random arpeggiation, stateful scale walk, fractal and weighted probabilistic melody, repetition rules, independent bass and melody generation. Preserve repeatable output on seek and export.
- [~] Polyphonic sine, triangle, square, saw and layered timbres. Add full ADSR, filters, customizable partials, instrument-specific effects, tempo-synced delay, reverb controls, panning, stereo width, voice limits, smooth edits and limiter metering.
- [x] Resonance (Mix): opt-in depth for simultaneous hits. Lower notes get a sub-octave body, four feedback-comb strings tuned to the key's root and fifth ring in sympathy, full alignments trigger a low bloom, ducking and limiting soften, and soft saturation warms the bus. 0% or absent leaves the original signal path. Offline renders at the Deep resonance setting show +4–6 dB below 120 Hz at a full alignment. Most of the longer tail comes from that button raising Ambience from 40% to 80%. Peaks stay under 0.6 at default volume and 0.92 at full Master volume. A 45-second dense render drifts by under 2 dB. Not yet judged by ear.
- [~] Instrument library target includes felt piano, celesta, marimba, vibraphone, glass bells, Tibetan bowls, music box, harp, ambient pads, analog synth, deep resonant bass, crystal plucks, kalimba and soft percussion. Start with synthesis and introduce licensed or original samples as needed.
- [ ] Listening study with D minor add9 across four octaves, twelve nodes and smooth transitions into related chords.

**Exit check** — Compare seeded renders, verify pitch membership and voice leading, audition every patch solo and mixed, and test the busiest chord for clipping.

## M3 · Interaction, visual language and alternate engines

- [~] The default scene is now Long Arc in the Lissajous view (Harmonic Orbits geometry remains available as the Orbits view). Extend circular and elliptical paths to a spherical cosmic scene. Give each node distinct texture, user color, pitch-responsive hue/size, velocity-driven sparks, adjustable beat rings and distinct in-scale and rogue-note glows.
- [~] Aurora, Ember, Glacier, Nebula, Circuits and Liquid palettes exist in source, alongside Dusk. Palette, trail, glow and camera are saved inside the score with the sound. Independent visual presets are not implemented.
- [ ] Define a replaceable renderer interface with initialize, resize, draw, hit-test and dispose. Keep Canvas 2D fallback. Add WebGL for high particle counts and 3D after profiling. Switching views must preserve the transport and notes.
- [~] Independent shape layers (up to 12) with frame transforms, editable polygonal paths, selectable strike vertices, and offset and radial repeats. Partial: each added layer stores a frozen copy of the scene's sound, envelope and motion settings at the time it was made, so later changes in Music and Mix act on the main score only. Being fixed.
- [x] Straight strike line for repeating groups: the twist eases to zero at the strike point so every diamond sits on one ray; timing unchanged. New patterns, new shape layers and the Sixfold example start Straight. Saved patterns without the setting stay Curved.
- [ ] Future shape work: spline handles, snapping, inter-layer collision cues, physical resonators beyond the Resonance strings, per-group motion and spatial controls for the original views.
- [~] Views in source: Orbits, Pendulums, Strings, Lissajous, Cascade and Ripples. Wish list status: Pendulum Waves [x] as Pendulums, Strings [x], Ripple [x] as Ripples, Constellations [~] as orbital lines, Gravity [ ], Spirograph [ ], Vortex [ ], Mandala [ ], Rainfall [ ] (Cascade is a related droplet-style view). Original wish list: Pendulum Waves with phase-separated swings, Gravity with physically timed bounces, Spirograph with evolving curves, Strings with decaying vibration, Ripple with interference, Constellations with dynamic connections, Vortex with depth, Mandala with radial symmetry and Rainfall with droplet impacts. Give each view its own saved controls. Current orbital lines are an early Constellations effect.
- [~] Refine translucent panels, responsive typography, transitions, collapsible advanced controls, touch sliders and rotary controls. Add landscape and portrait refinements, accessible keyboard shortcuts, reduced motion, double-tap Zen, dedicated fullscreen where supported and clear exit gestures. Organize mature studio into Orbits, Music, Effects, Visuals and Studio, retaining per-layer editing.

**Exit check** — Switch visualizers during a held chord with no playback restart. Verify impacts, aspect ratio, focus navigation and Zen recovery on touch and desktop.

## M4 · Creative controls and composition bank

- [ ] Expand macro mapping. Current state: only Chaos and Harmony exist. Chaos varies scale steps and velocity and, at lower Harmony, adds occasional out-of-scale (rogue) notes; it does not affect timing. Harmony favors stacked thirds and limits rogue notes. Planned: Chaos controls timing, velocity and rogue notes. Harmony controls chord agreement and stability. Gravity controls rhythmic attraction. Drift controls separation. Density changes event rate. Space controls reverb, delay and stereo width. Warmth changes filtering. Energy links velocity, brightness and movement. Evolution changes the rate of development. Complexity changes rhythmic and harmonic structure.
- [~] Surprise Me (Shuffle) creates seeded variations. Discovery v2 builds every shuffle on one of 36 original progressions in six moods with smooth voice leading, chord-tone-only melodies, register by speed and curated rhythm families; v1 numbers still recall identically through a Version select. Add locks for any parameter or layer, key and instrument preservation, tempo limits, mood filters, randomization by category, seed entry, undo and reroll. Example request preserves key and instrument, randomizes chords and orbits and stays peaceful between 50 and 80 BPM.
- [~] Version the IndexedDB schema. Add rename, overwrite, duplicate, delete, favorites, search, import/export JSON, validation, migrations and portable sharing. Save independent visual presets and complete audiovisual scores. Current state: favorites (un-starring removes one), backup import/export as JSON with a resonance-v1 format tag, and validation on import exist, and saved presets store complete audiovisual scores. Not yet: schema versioning or migrations (IndexedDB is opened at version 1), rename, delete or search of saved presets (rename and delete are in progress), and independent visual presets.
- [~] Refine Celestial Clockwork, Midnight Rain, The Great Convergence, Japanese Garden, Northern Lights, Ember Dance, Deep Space and Prism. Add Saturn’s Rings, Fibonacci, Organ Cathedral and Controlled Chaos. Pair Midnight Rain with falling droplets, Japanese Garden with ripples, Northern Lights with green/violet pads and Great Convergence with the 16-node option.

**Exit check** — Lock a key and sound, generate five distinct scenes, save and restore one and reproduce the event stream from the seed.

## M5 · Arrangements, recording and publishing

- [ ] Timeline with tempo, key, chord, layer entrances, instrument, visualization and macro automation. Provide editable curves, transitions, loop regions, snapshots, seek, save and replay.
- [ ] Reference arrangement begins with three soft piano notes. At 0:30 add five orbits. At 1:00 increase drift. At 2:00 introduce ambient strings. At 3:00 move from D minor to F major. At 4:00 increase rhythmic complexity. At 5:00 align all nodes. At 5:01 play a resonant chord. Fade to silence by 5:30.
- [~] Initial WebM capture and clean output exist. Further work is backlogged. Record live audio, render offline WAV with effect tails, export multitrack MIDI files with tempo and CC, then capture synchronized video with aspect ratio, resolution and frame-rate settings suitable for publishing. Handle unsupported encoders gracefully.

**Exit check** — Render the reference arrangement twice, compare event times, inspect the MIDI in a DAW and check video synchronization at beginning, convergence and fade.

## M6 · MIDI and native instrument integration

- [ ] Route note-on/off, velocity, channel, clock and panic to internal synth, external MIDI or both per layer. Detect Web MIDI support and request permission on demand. Provide MIDI file export when live output is unavailable.
- [ ] Map speed, collision intensity, phase shift and macros to CC numbers with ranges, smoothing, inversion, rate limits, learn and saved mappings.
- [ ] First validate a virtual MIDI route to a desktop DAW hosting VST or AU instruments. Investigate a separate native companion for discovery, loading, state, editor windows and audio routing. Use explicit user-approved local connections, origin checks, limited permissions and isolated plug-in execution. Assess AUv3 in a native iOS app. Browser-only DSP can use AudioWorklet or WebAssembly. Native plug-in loading requires a host.

**Exit check** — Validate reconnects, transport stop, stuck-note cleanup, CC rate and latency with a real device and DAW. Preserve a complete standalone synth experience.

## M7 · Performance, delivery and maintenance

- [ ] Add frame time, audio scheduling lateness, active voice count, MIDI activity and available CPU/load indicators. Label estimates accurately. Profile 12 and 16 voices on desktop and iPhone. Tune pixel ratio, particle counts and quality tiers based on measurements.
- [ ] Address autoplay, visibility changes, interruptions, background limits, device audio routing, storage failures and accessibility. Document tested browser combinations.
- [ ] Installable PWA, offline assets, cache upgrades, HTTPS hosting, release notes, versioned checkpoints, CI type checks, unit and browser tests, visual regression and long-running audio checks. Keep hosted deployment a separate decision.

**Exit check** — Complete an hour-long session with recorded timing metrics, reopen offline, upgrade without losing scores and confirm fallback behavior on unsupported devices.
