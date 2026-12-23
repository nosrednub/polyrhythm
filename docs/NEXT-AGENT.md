# Next agent: where things stand (2026-12-23)

Read this first, then the root [CLAUDE.md](../CLAUDE.md), [README.md](../README.md), [resonance-desktop/HANDOFF.md](../resonance-desktop/HANDOFF.md), [resonance-desktop/ROADMAP.md](../resonance-desktop/ROADMAP.md) and [docs/FEATURES.md](FEATURES.md).

## State

- `main` is live at https://nosrednub.com/resonance/.
  - GitHub CI (build, browser-tests, deploy) was fully green on e15b61e. Check the latest run with `gh run list`.
- Thirty-two built-in scenes and twelve Individual-voices views.
- Five arrangements: Individual voices, Repeating groups, Conversation, Harmonograph and Pieces.
- First download: about 665 KB against a 680 KB budget (`tests/bundle.test.mjs`).
  - Every view beyond Orbits' own loads on first use through `src/visualizers/registry.ts` (loaders in `src/parts.tsx`); the portable player bundles them statically.
  - Any new view or panel must load on first use.

## First jobs for the next session

1. **Fix the timeline drag on GitHub CI.** Since the timeline landed, the browser-tests job fails one test on CI only. The deploy job is unaffected.
   - The test is "the timeline scrubs, steps between alignments and replays… the scene is unchanged" (`resonance-desktop/tests/studio.browser.mjs`, near "the transport holds where the pointer is").
   - On run 51319869423 it read `beat 15.9, wanted 6.4 ± 0.045, playing true`. That run already waited 5 s for the transport to arrive.
   - The press at 60% of the rail landed (15.9 ≈ 0.6 × 25.6), but the drag moves to 25% never applied while the pointer was held.
   - Suspect pointer capture or pointermove handling in `src/components/Timeline.tsx` / `Player.scrub` under CI's Linux Chrome. That runner uses Chrome, not the headless shell, and passes locally even with `CPU_THROTTLE=6 WIDE_FONT=1`.
   - Fix the app, not just the test: a real user dragging on Linux Chrome may hit it too.
   - Confirm with `gh run list` / `gh run view <id> --log-failed`.
2. **Verify and merge the view-loading branch** `worktree-agent-a2ab410cbe058e45d` (worktree `.claude/worktrees/agent-a2ab410cbe058e45d`, 4 commits, Moiré already merged in).
   - It loads every stage view beyond Orbits on first use and lowers the first-download budget to 680 KB.
   - Its agent ended before reporting, so run the full check on it first:
     1. `npm ci`;
     2. `npm run check` with `BROWSER_PATH` set;
     3. the cold-open browser tests with `CPU_THROTTLE=4 LAZY_DELAY=700`.
   - Then merge into main, rebuild the player, push, and remove the worktree and branch.
3. Wait for a CI run to finish before the next push. Each push cancels the run in progress.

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
  - twelve public-domain or CC-BY scores from Mutopia. Sources and licences are in [docs/pieces/SOURCES.md](pieces/SOURCES.md), and the plan in [docs/plans/pieces.md](plans/pieces.md).

## Open asks for the user (don't decide alone)

- **Headless shell:** download a newer Playwright headless shell, which would end the "Target crashed" flake on Pause and MIDI-in.
- **DAW and Pianoteq:** check MIDI out to Pianoteq, Logic or Bitwig through the macOS IAC Driver (Mix → MIDI).
- **Real iPhone checks:** touch dials, the phone Guide, Night mode, New scene and the timeline.
- **Director decisions to confirm, each recorded in REGRESSION.md:**
  - Layers renamed Parts;
  - the eye/mute split;
  - Shift+D;
  - the ⋯ header below 1360 px;
  - Density in Conversation and Harmonograph.
- **Interface structure:** "Essentials / More" for each tab ([docs/plans/interface-review.md](plans/interface-review.md) step 9) is still undecided.
- **Shuffle and New scene:** Discovery v8 would bring Plate, Seeds, Epicycles, Orrery, Moiré and Pieces into Shuffle and New scene. Older numbers must stay recallable.
- **Pieces:**
  - the first switch to Pieces overwrites the scene's key, tempo and chords (Undo restores them);
  - the scores are reachable only through Rhythm → Piece;
  - CC BY-SA scores (Gnossiennes, Field) were skipped on purpose.
- **Wider sweep for Add voice:** older sweep-order scenes run out of new notes after a few Adds. Lifting that needs a new optional score field allowing a wider degree range.

## Backlog, in the order I'd take it

1. **Easier control:**
   - per-layer Visuals with inheritance (Music and Mix are done);
   - Sound designer "Use as instrument" while a shape is picked;
   - Essentials/More, once agreed.
2. **Sound:**
   - chord beds that play the rendered sounds (needs seamless loops);
   - real-ear listening.
3. **Pieces:**
   - a Pieces tile in New scene;
   - pieces driving the other views (Plate, Seeds, Orrery);
   - chords read per half bar for chromatic pieces;
   - recording a performance to MIDI;
   - naming the held chord.
4. **DAW/VST:**
   - per-part MIDI channels;
   - a setup sheet for Logic, Bitwig, Ableton and Pianoteq;
   - CC learn for speed, drift and macros;
   - later, hosting Web Audio Modules (WAM 2.0) or WebCLAP plugins in the browser (see the Pieces plan).
5. **Creative:**
   - more views whose math makes their own rhythm;
   - more composed pieces ([docs/compositions/](compositions/));
   - an arrangement timeline (ROADMAP M5).
6. **Accessibility and contrast pass,** plus phone polish. The countdown tips are hover-only, so phones don't get them.

## How the work runs

- **Subagents work in git worktrees and are merged one at a time:** merge, `npm run check` (with `BROWSER_PATH` set to the headless shell), `npm run player`, push.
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
- **Push only tested work.** The user approved pushes to GitHub Pages under that condition.
- **Known local flake:** "Target crashed" on Pause or MIDI-in (Chromium audio CHECK in headless shell 153). Rerun the test alone.
