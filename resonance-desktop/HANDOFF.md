# Handoff · desktop 0.10.0

The project is a git repository. resonance-desktop sits in the repository root alongside the legacy resonance/ 0.3.0 folder and the 0.2.0 zip. The GitHub repository is nosrednub/polyrhythm (https://github.com/nosrednub/polyrhythm).

## Public site and deployment

The studio is published at https://nosrednub.github.io/polyrhythm/ and the portable player at https://nosrednub.github.io/polyrhythm/player.html. .github/workflows/pages.yml in the repository root runs on every push to main and on manual dispatch. It uses Node 24 to run `npm ci`, `npm run test:engine` and `npm run build` in resonance-desktop, copies Resonance-Player.html into dist as player.html, and deploys dist with actions/upload-pages-artifact and actions/deploy-pages. The browser suite is not run in CI. Run `npm run test:studio` locally. vite.config.ts uses `base: './'`, so the build works under the /polyrhythm/ sub-path. The repository's Pages source must be set to GitHub Actions (a one-time setting). Regenerate Resonance-Player.html with `npm run player` before pushing if engine code changed. `npm run screenshots` refreshes docs/screenshots for the root README.

The working preview is in resonance-desktop on localhost:5175 (`.claude/launch.json` at the repo root), because 5174 is now used by another project on this machine. The original resonance folder and its server on localhost:5173 remain at 0.3.0. Browser storage is separate by origin. Continue in the desktop folder unless directed otherwise.

## Shape layers and harmony

Edit shapes is a document tool distinct from the voice and group editors. Keep older scores stack-free until a transform or layer edit. The original score drives the master timeline. Each additional layer has a nonrecursive content snapshot, local tempo ratio, transform and level. Rhythm, Layers and Visuals follow selection. Music and Mix act on the main score. Only independent layers schedule additional strikes. Renderer and scheduler use artClock. Custom paths share pathGate and orbitTiming with the chord clock. Preserve optional bassInterval, bassOffset and voicings on backup round trips. Run the studio tests with installed Chrome after changes. No subjective audio review or worst-case density benchmark has been performed.

## Desktop workspace

0.9.3 keeps the scene palette and save actions on the left and the five editors on the right, with the stage in the center. Shape tiles open Visuals. Family headings restore arrangements in the current tab. Keep the finder entries, help anchors and prerequisites in sync with controls. The shared strike editor uses the same score in Visuals and Rhythm. The portable player retains its compact layout. No new sound engine or simulation behavior was introduced in this pass.

## Protecting existing tools

Run `npm run check` and review [REGRESSION.md](REGRESSION.md). Record the user decision before removing an existing capability. The builder previously replaced the tab list, so the guide could open a missing editor. Both arrangements now use Rhythm, Layers, Music, Mix and Visuals. Chord progression Off saves the sequence, and Lock speeds saves the custom drift. Group layer settings remain separate from individual voices. The 0.9.2 browser tests cover both arrangements, backups, library recovery and the guide.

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

Short muted Chrome checks covered layer duplication, rename, solo, drum role, reordering, rests and accents, speed ratio, glide, grid, live view changes, Zen and IndexedDB reload. The user has tested the five-minute scene. Do not spend time on real-time endurance runs. Mobile checks and additional capture work are deferred. Initial capture and clean output are retained as experimental features.

## Next checkpoint

Shipped after 0.10.0, not yet versioned:

- **Write progression** (Music, with Chord progression on): chord names or roman numerals, Examples, Smooth or As written voice leading, Apply progression. Each step becomes a custom voicing, so playback, seek and saving use the existing voicing path. Slash chords store an optional `bass` pitch class on the voicing. Invert up/down sits in Custom chords. Parser: src/engine/chords.ts; apply and text round trip: src/engine/progression.ts.
- **Resonance** (Mix): a dial plus a Deep resonance button (Resonance 75%, Ambience 80%). Engine in Mixer.resonate, bloom and countOnset in src/engine/audio.ts. Absent or 0 must stay bit-for-bit the original path: null shaper curve, original limiter values, no resonator nodes, full ducking.
- **Strike line** (Visuals, Repeating groups): Straight eases the lane twist to zero at the strike point. Geometry is in ensembleLanes in src/visualizers/ensemble.ts. ensembleDefaults sets Straight, so new patterns, new shape layers and Sixfold start Straight. A saved ensemble with no strikeLine field stays Curved.

Try it on localhost:5175:
1. Long Arc → Mix → Deep resonance → Play. At the next full alignment, listen for the low bloom and the ringing tail. Toggle Resonance between 0% and 75% to compare.
2. Still Water → Music → Write progression → Examples → Open air → Apply progression. Then try I–IV–V–I with Voice leading Smooth and with As written.
3. Polygon (Repeating groups) → Visuals → Strike line → Straight. The diamonds line up vertically under the top vertex.

Open: subjective listening of Resonance and the D minor add9 study (M2 exit check). The user chose Straight for new patterns. Remaining M1 work is subdivision-sensitive radii. Keep real-time endurance runs and further capture work deferred.

## Working agreement

Send progress at least every ten minutes during active work. Keep each increment bounded. Isolate a failure, make a focused correction and rerun the relevant check. If a second attempt hits the same blocker, document the evidence, move to independent work, and surface the decision before a costly investigation. Avoid rewriting tested modules to work around environment restrictions.

## Known boundaries

- The player is a convenience build with reduced controls. Edit the TypeScript sources and regenerate it.
- Built-in presets start aligned. While paused, nodes stay still. The initial rhythmic pattern develops after pressing Play.
- The default play point triggers once per turn. Alternate modes can trigger more often or remain silent for long stretches. Changing tempo or layer data reschedules the transport and can shorten sounding notes. Edits to pitch or instrument can take up to the lookahead window to take effect. Audio already sent to effects may ring out.
- Preset loading restores the saved volume. Start with low device volume. No audio samples, recordings, external MIDI, native plug-ins or cloud sync are included.
- Automatic tests do not measure real-time CPU load, device sleep, browser autoplay handling or sustained audio quality.
