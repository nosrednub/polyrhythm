# Resonance: working agreements

Resonance is a generative polyrhythm studio (React + TypeScript + Vite PWA) in `resonance-desktop/`. `resonance/` is the legacy 0.3.0 app, kept for reference only. Start with [docs/NEXT-AGENT.md](docs/NEXT-AGENT.md) (current state, open asks, backlog). Read [README.md](README.md) and [docs/guide/](docs/guide/getting-started.md) for the product and its manual, [resonance-desktop/README.md](resonance-desktop/README.md) for running it and the source map, and [resonance-desktop/HANDOFF.md](resonance-desktop/HANDOFF.md) for development notes.

## Never lose a feature

- [docs/FEATURES.md](docs/FEATURES.md) is the registry of every user-facing feature, with its Find a tool names and the tests that protect it. Keep it current.
- Never remove, hide or quietly break a feature without an explicit decision from the user. Record that decision in [resonance-desktop/REGRESSION.md](resonance-desktop/REGRESSION.md) (what goes, affected settings, how saved scenes are handled) before changing the code.
- A new or changed user-facing control must update all of these in the same change:
  - its block in `docs/FEATURES.md`;
  - a Help tip in `src/components/Help.tsx`;
  - a Find a tool entry and plain-word aliases in `src/components/ToolFinder.tsx`, plus a prerequisite if the control can be hidden;
  - the Guide (`src/components/Guide.tsx`) if a step covers that area;
  - its page in the manual (`docs/guide/`, named on the block's `guide:` line), and the picture if it shows the control;
  - its tests.
- The guards enforce this, and each failure says what to add:
  - `tests/features.test.mjs` and `tests/manual.test.mjs` (engine);
  - the Find a tool sweeps in `tests/studio.browser.mjs` and `tests/mobile.browser.mjs`.
- **Find a tool** (header search, `/`) is a core feature the user asked to keep. Every control should be reachable from it on desktop and phone, in both arrangements (Individual voices / Repeating groups).
- Move a test with a relocated control. Keep its behaviour covered.

## Before delivery

- Work in `resonance-desktop/`. Run `npm ci` once, then `npm run check` before handing off. That runs the player bundle, the build, the engine suite and both browser suites.
- On the user's Mac, run every browser test or script with Playwright's headless shell, never Google Chrome.app: even headless, Chrome.app takes keyboard focus when it starts. `scripts/browser.mjs` finds the shell on its own, so start every browser through its `launchBrowser`; `BROWSER_PATH` overrides it. CI uses Chrome.
- Never stop processes broadly (`pkill -f chrome-headless-shell`, `pkill node`): other sessions and test runs share the machine. Stop only the processes you started, by PID.
- For a quicker loop:
  - `npx tsc --noEmit -p .`
  - `npm run test:engine`
  - `npm run test:studio` (desktop and phone, in six parts side by side; `SHARD=2/4 node --test tests/studio.browser.mjs` runs one part).
- GitHub CI (`.github/workflows/pages.yml`) runs on every push to `main`:
  - It runs the engine tests, builds, rebuilds the portable player and deploys to https://nosrednub.com/resonance/.
  - The browser suites run in a separate job that is reported on its own; the deploy does not wait for it yet.
  - CI machines are slower: tests must pass there too.
  - Wait for the stored scene rather than reading it once, and pause ~500 ms before tapping a button right after a touch drag: Chrome takes a tap that lands while a swipe is settling as a fling stop and sends no click.

## Tests

- Tests must not depend on machine speed:
  - use virtual clocks, `waitFor` conditions and the audio clock, never fixed sleeps or wall-clock budgets (the one exception is the human-length pause before a tap that follows a touch drag, noted above);
  - round floats before comparing goldens or fixtures.
- Browser tests use isolated storage and muted output. Keep each test independent of the others.
- The portable player bundles a guarded module list (`tests/player-bundle.test.mjs`). In engine files keep imports on single lines and module-level names unique; see `scripts/player.mjs`.

## Musical intent

Follow [docs/musicality.md](docs/musicality.md) and its calm bar, held by `tests/musicality.test.mjs`:
- distinct pitches within each group;
- rising order from inside to outside (low notes inside, high outside);
- related structures across groups;
- bass-led chords;
- melody within E2–C7;
- sparse hits between alignments.

Polyrhythms come from whole-number turn ratios, so scenes drift apart and meet again exactly. Keep that intentional rather than random.

## Compatibility

- A discovery number must recall the identical scene in every later version. A new generator is a new Discovery version, and older versions stay recallable (fixtures in `tests/fixtures/`).
- Saved scenes, presets, favorites and backups must keep loading. New score fields are optional, and leaving them out sounds exactly as before.
- Built-in preset changes are deliberate and recorded in REGRESSION.md.

## Style and hygiene

- Keep the existing visual style (dark stage, gold accents, compact editors) and the terse code style of the surrounding files.
- Never commit local absolute paths, usernames, private hostnames or secrets in tracked files.
- Write plain, short user-facing text. Night mode makes no health or sleep claims.
