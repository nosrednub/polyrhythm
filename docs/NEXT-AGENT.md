# Next agent: where things stand (2026-12-22)

Read this first, then the root [CLAUDE.md](../CLAUDE.md), [README.md](../README.md), [resonance-desktop/HANDOFF.md](../resonance-desktop/HANDOFF.md), [resonance-desktop/ROADMAP.md](../resonance-desktop/ROADMAP.md) and [docs/FEATURES.md](FEATURES.md).

## State

- `main` is live at https://nosrednub.com/resonance/ (the deploy job succeeds on every push).
- GitHub's **browser-tests** job (it reports on its own and does not gate deploy) is **red** on main. It fails on 5 tests, most of them timing races that came with code splitting (lazy panels, `src/lazy.ts`, `src/parts.tsx`):
  - a dial drags by touch without scrolling its panel;
  - phone: the guide is one line at the top of the panel;
  - Night: three presets and a timer;
  - Find a tool shows a hidden side panel to open its control (Fit to stage: "opened no control and no note");
  - a first click waits for its part (strict mode: `aside [data-loading]` resolved to 2 elements).
- Unmerged branch `worktree-agent-a6e8c788f7160b008` (worktree `.claude/worktrees/agent-a6e8c788f7160b008`) holds five commits that fix most of this:
  - Find a tool and Jump to wait for lazy panels;
  - Escape closes loading placeholders;
  - a double press opens Shuffle options and Night once;
  - the tests wait for lazy parts.
  - It is **not yet verified with the full check**. See "Race-fix branch status" below.

## First job: get CI green

1. Review the branch: `git log main..worktree-agent-a6e8c788f7160b008`.
2. Merge it into main, then fix whatever the five failures above still need. Reproduce slow-machine timing with `CPU_THROTTLE=4` or held-back module requests, never with sleeps.
3. In `resonance-desktop`, run `npm run check` with `BROWSER_PATH` set to the headless shell (see CLAUDE.md).
4. Run `npm run player`, commit `Resonance-Player.html` if it changed, and push.
5. Confirm both jobs with `gh run list` and `gh run view <id> --json jobs`.
6. Remove the worktree (`git worktree remove --force …`) and the branch (`git branch -D …`).

Known local flake: "Target crashed" on Pause. It is a Chromium AudioOutputDevice CHECK in the old headless shell 153. Rerun the affected test alone. A newer shell (Playwright revision 1259) would fix it, but downloading one needs the user's OK.

## Open asks for the user (don't decide alone)

- Download a newer Playwright headless shell to end the crash flake.
- DAW check: route MIDI out to Logic or Bitwig through the macOS IAC Driver (Mix → MIDI), and confirm notes and timing.
- Real iPhone checks: touch dials, the phone Guide, Night mode and New scene.
- Director decisions to confirm, each recorded in REGRESSION.md:
  - Layers renamed Parts;
  - the eye/mute split;
  - Shift+D;
  - the ⋯ header below 1360 px;
  - Density in Conversation and Harmonograph.
- "Essentials / More" structure for each tab ([docs/plans/interface-review.md](plans/interface-review.md) step 9): still undecided.
- Plate, Seeds, Orrery and Moiré in Shuffle need Discovery v8. Seeds, Orrery and Moiré are not New scene tiles yet either (`makeViews` steers Discovery v6); adding it is the user's call. Discovery numbers must stay recallable, so v8 is a new version and v1–v7 fixtures stay identical.

## Backlog, in the order I'd take it

1. **Easier control of layers and sounds** (the user's top theme):
   - per-layer Music, Mix and Visuals that inherit from the scene unless overridden (ROADMAP M9, "Rethink Edit shapes");
   - make it obvious in the right panel which layer, group or voice is being edited.
2. **Sound engine** (higher priority than DAWs):
   - done 2026-12-23: Sound designer sounds start from the legacy oscillator patches; the sustained bass family (Drawbar Organ, Low Strings, Breath Sub) for Bass voices, with Drawbar organ and Low strings beds in Bass instrument; listening checks (`node scripts/mixer.mjs --quality`, tests/sound-quality.test.mjs);
   - open: the chord bed playing the rendered sounds themselves (its beds are oscillators) needs a seamless loop; check with a real MIDI keyboard; listen to the new bass sounds on real speakers and phones.
3. **Interface simplification**: Essentials/More in each tab, once the user agrees ([docs/plans/clearer-controls.md](plans/clearer-controls.md) Phase 2).
4. **DAW/VST**:
   - MIDI out already exists;
   - next: per-part MIDI channels, clock out, and a short setup sheet for Logic, Bitwig and Ableton;
   - MIDI CC learn for speed, drift and macros (ROADMAP M6).
5. **Creative**:
   - new views whose math makes their own rhythm (see [docs/plans/views-and-rhythms.md](plans/views-and-rhythms.md));
   - Plate in Shuffle (v8);
   - an arrangement timeline (ROADMAP M5);
   - more composed pieces like Between the Words ([docs/compositions/](compositions/)).
6. **Accessibility and contrast pass**, plus phone polish.

## How the last session worked

- **Subagents in git worktrees, merged one at a time:** merge → `npm run check` → `npm run player` → push. Never two writers on the same files.
- **Every user-facing control updates, in the same change:**
  - FEATURES.md;
  - a Help tip;
  - a Find a tool entry and aliases;
  - the Guide, if a step covers that area;
  - tests.
- **Musical rules:** follow [docs/musicality.md](musicality.md). Pitch rises from inside to outside, groups are related and symmetric, chords are bass-led, and notes start together and drift apart on whole-number ratios.
- **New behaviour ships as an option**, never as a replacement.
- **Push only tested work.** The user approved pushes to GitHub Pages under that condition.
- **Status updates:** give the user a plain one every ~10 minutes during long work.

## Race-fix branch status

From the agent's final report. Its last full `npm run check`, after 9b42f31, passed: engine 563/563, browser 152/152.

- **Fixed on the branch, each with a deterministic test** (held module requests, no sleeps):
  - Find a tool waits for its panel, and a newer search cancels an older one;
  - Escape closes the Shuffle options, Night and New scene placeholders;
  - Jump to waits for a section still loading;
  - Enter and the ? tips work before their parts arrive;
  - a double press opens a panel once.
- **The 5 CI failures:**
  - Find a tool hidden side panel and Night presets: fixed.
  - "a first click waits for its part" (strict mode): fixed by e422013. That edit is **untested**, so run the cold-path test once.
  - Dial touch drag and phone guide one line: not addressed. They passed locally, even throttled. Recheck them on CI after the merge.
- **Stress knobs:** `tests/stress.mjs` adds `CPU_THROTTLE` and `LAZY_DELAY` to both browser suites. `CPU_THROTTLE=4 LAZY_DELAY=700` comes close to CI. Running `LAZY_DELAY=300` in CI is worth considering.
- **Older flake, not from this branch:** "MIDI in: a learned knob…" sometimes hits "Target crashed" (the same Chromium audio crash). Track it separately.
