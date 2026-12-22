# Resonance: plan for clearer, more inviting options

Scope: `resonance-desktop` as of 2026-12-21. Status (updated 2026-12-22): partly built. Phase 3 (the Feel tab and `src/engine/macros.ts`) and Phase 4 (Shuffle options in `ShufflePanel.tsx` and `src/engine/shuffle.ts`) shipped, as did scene Back/Forward from Phase 0, Add as layer from Phase 5 and the sleep timer from Phase 6 (Night mode). The rest (the label/id split and renames, Essentials/More tab structure, `requirements.ts`, the Voices/Patterns switch, Compose wizard, A/B compare, playlist and morph) is still proposed. Line references below are to the code as of 2026-12-21. This plan is grounded in the code and in two Playwright walks of `localhost:5175` (the walk scripts and screenshots were kept in a scratch folder and are not in the repo; `d-*` names refer to 1440×900 shots, `m-*` to 390×844). It works with the current structure. Shuffle v3, the mobile layout, the bass visuals and the audio limits belong to other agents and are only referenced here.

## 1. Where a newcomer gets lost (evidence)

1. **Two apps in one, hidden behind shape tiles.** The left rail offers 11 shape tiles in two families, "Individual voices" and "Repeating groups" (`ShapePalette.tsx:43-53`). Clicking a family swaps the contents of *every* tab: compare Rhythm in d-6Rhythm-clean with d-63-grouped-rhythm-clean. Rhythm becomes Groups/Copies/Notes/Lap/drift dials (`Controls.tsx:64-66`, `Builder.tsx:38-64`), and the stats relabel themselves (`App.tsx:284-286`). The scene keeps its old name ("Long Arc" turns into an octagon, d-34). Playback BPM still shows in groups (`App.tsx:284`), but tempo can't be edited there.
2. **Jargon with no plain meaning.** Orbital voices (in the Lissajous view, `Controls.tsx:69`), Turns pattern (`RhythmEditor.tsx:20`), Note trigger → Play point / Follow geometry / Angular coincidence / Path intersections (`Controls.tsx:48-51`), Strike points, Cue lead (`:284`), Bass currents / Pass time (visual, not audio, `:287`), Ducking / Recovery (`:144`), Wet filter (`:209`), Scale degree index (`:240`), Advance by, Strike pitch Outgoing/Incoming (`Builder.tsx:90-93`), Note drift / Group drift as percentages, Lap seconds, Spacing.
3. **One word, several meanings.**
   - "Layer" means a voice (Layers tab), a group (`GroupLayers.tsx:16`) and a shape (Edit shapes, `ArtEditor.tsx:53`).
   - There are three instrument controls: Instrument (Music), Layer instrument (Layers) and Shape instrument (`ArtEditor.tsx:91`). `Controls.tsx:160` also points to "Design", which is not a visible label.
   - The rail has a "Rhythm · 30 voices" disclosure inside the Rhythm tab (`RhythmEditor.tsx:18`).
   - One thing has five nouns: Composition, Preset (`App.tsx:236`), scene, Favorite and Discovery. They map to two save systems: Favorites in localStorage (`Library.tsx:24`) and Save as preset in IndexedDB (`App.tsx:180`).
4. **Duplicated controls with no hint that they are the same.**
   - Reverb, Delay and Feedback (`Controls.tsx:155` and `:208`).
   - Bass root and Chord pad (`:150` and `:197`).
   - Harmony (`:123` fallback 100 vs `:197` fallback 85).
   - Note trigger in both Rhythm and Visuals (`:71`, `:278`). This one is deliberate (README "Finding the tools") and covered by a test.
5. **Settings that do nothing, or say the wrong thing.**
   - Target base speed is dead whenever every voice has fixed turns (`rhythm.ts:13-15`). That covers Long Arc, Still Water and every v2 Shuffle (`discovery.ts:272` sets `turns`).
   - In 2D, "Drag the 3D stage to rotate it" still shows for groups (`Controls.tsx:292`).
   - Freeze/Glide/Realign appear on first load of Long Arc although the user changed nothing (`:88`, phases set at `score.ts:105`).
   - The cycle menu lists beat counts while Custom duration is active (d-6Rhythm-clean; the options are listed in walk-notes.txt).
6. **Help gets in the way.** Clicking a tab or header button focuses it, and `focusin` shows its tip immediately (`Help.tsx:254`). The tip then covers the first control row (d-10, d-12, d-30, d-34, d-50). The `Orbits` tip key is stale (`Help.tsx:196`, the tab is now Rhythm). On touch, tapping "?" works after a short wait (m-20), but the tooltip covers the control above.
7. **Shuffle is a slot machine you can't steer or undo.** Opening any scene clears undo history (`App.tsx:127` via `openScene` `:147`). The only way back is Library → Recent discoveries, which holds unedited copies only. There are no choices (mood, keep key, density). The mood the generator picked (`discovery.ts:178`) is never shown. The hint says "Save your current scene first" (`Help.tsx:190`).
8. **The Guide is a 14-step feature catalogue.** It lives inside the editor column and its steps don't *do* anything (`Guide.tsx:1-16`, captured in walk2). Step 4 tells you to "Enable Chord progression", but it is already on in Long Arc. On mobile the editor tabs start at y≈1,440 px, about 860 px below the stage (measured by `walk3.mjs`).
9. **Limits feel arbitrary.** Voices are capped at 2–30 (`score.ts:34`) and Base octave only offers 2–4 (`Controls.tsx:200`). A pattern can have 2,048 notes (`ensemble.ts:13`), but `effectiveSpeed` silently slows any pattern past about 96 strikes per second. That is a constant in code, not a device measurement (`score.ts:169-172`). The only explanation is the "Dense pattern" alert (`Builder.tsx:63`). Nothing says you can stack 12 shape layers (`art.ts:13`).

## 2. Information architecture

**A. A "Feel" tab first, the full editors kept as they are.** Add `Feel` as the first tab (`App.tsx:300`), opened by default for new users and by Guide step 1. It holds big dials driven by pure read/write pairs in a new `src/engine/macros.ts`. Each pair has the shape `read(score)→0–100` and `write(score,v)→Partial<Score>`. They use **existing fields only**, so there is no schema change and the `JSON.stringify` preset/favorite matching (`App.tsx:85`, `Library.tsx:33`) keeps working. The names follow ROADMAP M4's vocabulary:

| Macro | Writes (existing fields) | Notes |
|---|---|---|
| Mood (chips: Dawn, Night, Tide, Glass, Ember, Cathedral) | sound, overlay, bassSound, palette, resonance, air from `styles` (`discovery.ts:162`) | Exporting `styles` adds no table or draw, so v2 numbers still recall the same |
| Pace | `slowdown` (same path as `setSpeed`, `App.tsx:95`) | Same speed steps as the Speed menu |
| Density | voices: `count`; groups: `groups`, then `notes`, within `pointBudget` | Applies to the selected shape via `change` |
| Depth | `resonance`, `bass`, `pad`, `ambienceLevel`, `bassOctave` (−1 above 60) | Master score |
| Space | `space`, `delay`, `feedback`, `effectsLevel` | Master score |
| Warmth | `tone`, `attack`, `release` | Master; shape layers via `shareMusic` (`art.ts:41`) |
| Drift / Movement | groups: `noteDrift`, `drift`; voices: `humanize`, small `chaos` | Captioned "phrases spread apart / voices loosen" |

Macro rules:
- Each dial reads its primary field. Moving it shifts the secondary fields by the same relative amount, so hand-tuned scenes keep their character.
- Mood steps through `styles[mood]` arrays in order on repeated taps.
- A sixth tab at 390 px is about 62 px wide (five tabs are 74 px today), so check the 1150 px breakpoint (`workspace.css:75`).

The Simple/Advanced preference is stored in localStorage (`resonance.view.v1`), like the guide (`Guide.tsx:17`). The Advanced editors stay exactly as they are.

**B. The same three-part layout in every tab.**
- **Essentials:** 3 to 5 controls, always visible.
- **More:** each further section in a `<details>`. The inventory test opens every `details` (`studio.browser.mjs:256`), so moving controls there is test-safe.
- **Linked:** a "Same control as Mix ↗" chip replaces each duplicate. It replaces Music's Reverb/Delay/Feedback/Bass root/Chord pad (`Controls.tsx:197,208`). None of these are in the Music inventory, but record the decision in REGRESSION.md as that file requires. Two duplicates stay:
  - Note trigger: tested and deliberate.
  - Harmony: the Music dial is shared to every shape, while Rhythm's is per shape (`art.ts:39-40`). Caption both with their scope instead.

**C. One rule for inactive controls.** Move ToolFinder's `prerequisites` (`ToolFinder.tsx:48-67`) into `src/engine/requirements.ts` and render one `<Needs>` chip from it, for example "Needs chords on · [Turn on]". Use it for Ducking (`Controls.tsx:144`), bass/pad (`:152`), Master tempo (`:74`), Target base speed ("Not used: every voice has a fixed speed · Use automatic speeds") and Orbit flattening. Hide only controls that are irrelevant to the arrangement.

**D. Show the arrangement explicitly.** Put a segmented "Voices | Patterns" switch at the top of Rhythm and Parts, with a one-line explanation. It drives the same `individual()`/`repeated()` logic (`ShapePalette.tsx:34-41`). The tiles stay as they are.

**E. Renames.** For controls with a `Hint`, the `data-help` id stays as the identity: add a `label` prop to `Hint` and the helpers (`Controls.tsx:22-32`, `Builder.tsx:18-33`).

Buttons, tabs and family headings have no id; they resolve by visible text in `Help.tsx:219` and `ToolFinder.tsx:104-111`, and tab names are also state (`tab==='Layers'`, `guideTab`). So first add a `data-help` or id to: Save/Reset preset, both family headings, Lock speeds, the Follow geometry button and the tabs. Keep tab state ids internal ("Layers") and show "Parts".

`aria-label` follows the new visible label (WCAG label-in-name), so the `menu()`/`getByLabel()` selectors change too. Old names become finder `aliases` (`ToolFinder.tsx:28`).

| Old → New | Where |
|---|---|
| Composition → Scene; Reset preset → Revert scene; Save as preset → Save scene | `App.tsx:235,249-250` |
| Individual voices → Voices · each its own speed; Repeating groups → Patterns · a phrase repeated | `ShapePalette.tsx:43,49` |
| Layers (tab) → Parts | `App.tsx:300` |
| Edit shapes → Shape layers | `App.tsx:243` |
| Orbital voices → Voices | `Controls.tsx:69` |
| Rhythm · N voices / Turns pattern → Speed ratios / Laps per cycle | `RhythmEditor.tsx:18,20` |
| Strike points / Note trigger → When notes play; options → Once per lap · At the shape's edges · At points I place · When two voices pass · Where paths cross | `Controls.tsx:48-51,70,275,281` |
| Cue lead → Warning ring (seconds before a note) | `Controls.tsx:284` |
| Bass currents → Background waves; Pass time → Wave interval | `Controls.tsx:287` |
| Struck notes → Notes; Ambience → Background; Ducking → Dip background; Recovery → Dip release | `Controls.tsx:134-145` |
| Wet filter → Echo brightness; Scale degree index → Starting note; Quantize to beat → Snap to beat | `Controls.tsx:209,240,115` |
| Instrument → Main instrument; Second voice → Layered instrument; Layer instrument → Voice/Group instrument | `Controls.tsx:161-162,237`, `GroupLayers.tsx:29` |
| Advance by → Chords change: per lap · on a timer · when the gold note lands · hold | `Builder.tsx:90` (needs a value→label map) |
| Strike pitch Outgoing/Incoming → Gold note plays: old chord / new chord | `Builder.tsx:93` |
| Note drift → Phrase spread; Group drift → Group spread; Spacing → Phrase tightness; Lock speeds → Keep in step | `Builder.tsx:53-59` |
| Full / Partial alignment → All meet in / Next partial meeting; hide Playback BPM for Patterns | `App.tsx:284-286` |

**F. Help that stays out of the way.**
- Show `focusin` tips for elements without `[data-help]` only on `:focus-visible` (`Help.tsx:254`). Keyboard users keep the Shuffle, Zen and Clean output explanations; mouse clicks no longer cover content. Fix the `Orbits` key.
- On touch, tapping "?" expands the tip inline below the label instead of floating over the control above.
- Add a one-line caption under every section heading.

**G. Preview and compare.**
- A/B: a "Compare" toggle keeps snapshot A in a ref and swaps with `player.update` without a restart (the `setScore(s,false)` path, `App.tsx:123`).
- "Hear alone": press and hold a voice chip or group to solo it, and release to restore (`Controls.tsx:214`, `GroupLayers.tsx:24`).

## 3. Creative expansion (each item maps to the existing engine)

1. **Shuffle panel.** A popover on Shuffle (`App.tsx:228`) with:
   - Mood chips: Any plus the 6 moods.
   - Arrangement: Any / Voices / Patterns.
   - Notes range: default 20–30, passed to v3.
   - Keep: Key & chords (`root`, `scale`, `progression`, `voicings`, `chordSpan`), Sound (instrument, bass, envelope, effects, mix fields), Look (`view`/path, `palette`, `trail`/`glow`/`links`/`stars`/`currents`, `camera`), Rhythm (`count`, layer `turns`, `seconds`, ensemble counts).

   **How it works.** A new `src/engine/shuffle.ts` wraps the generator (v2 or v3). Sound and Look locks are a safe merge after generation. Key & chords and Rhythm locks are not: v2 fits each voice's degree, octave and bass role to its own chords and count (`discovery.ts:244-300`), so pasting them would break chord tones and register. Those two must be **generator inputs in the v3 contract**. For v2, the fallback is a deterministic, unbounded seed walk (seed+1, …) to the next scene with the same root and mode. Mood and arrangement filters use the same walk; the mood comes from the progression name via the exported `progressionBank`, so no frozen table is touched. A locked result is named "Discovery N · X · variation", drops `discoveryVersion` (its number no longer recreates it), and is still added to Recent as a full score (`openScene` needs a `track` override).
2. **More like this:** same mood, arrangement and look, new seed. **Back / Forward between scenes:** a 20-entry scene history stored next to undo, so Shuffle never loses work (`App.tsx:127,147`).
3. **Add as layer.** Drop the shuffled scene onto the stage as a new shape layer (`duplicateArt` + `content`, `art.ts:15`). `artClock` forces the master's root, scale, octave and progression (`art.ts:34`). The scheduler passes the master as `harmony` to `note()` (`audio.ts:484`, `:272`), so custom voicings follow the master too and stacked layers stay in harmony. Ready-made roles: Bass bed (`transpose` −12, `rate` 0.5, Pad), Melody (0, 1), Sparkle (+12, `rate` 2, Glass). Up to 12 layers × 30 voices or 2,048 notes each. This is the answer to "layered sounds, not random noise".
4. **Sound by register.** Music → "Low / Mid / High instrument" sets `layers[i].sound` by voice third (slow voices sit low, per `discovery.ts:244`), or `groupLayers[g].sound` for groups.
5. **Compose wizard.** Pick a mood, then a shape tile, then a sound family, then Density, then Start. Built from macros, Shuffle options and the tiles; nothing new in the engine.
6. **Evolve, playlist and sleep.**
   - Advance through Favorites or "More like this" every N cycles, with a volume crossfade.
   - A sleep timer fades the master `volume` over 10–60 minutes, then pauses.
   - Screensaver = Zen + playlist. Coordinate with the ambient-research agent.
7. **Scene morph (A→B).** Interpolate continuous mix, effect and visual fields. Switch discrete and timing fields at the next chord boundary (`chordWindow`, `score.ts:184`).
8. **Honest capacity.** A Feel readout: "30 voices · 1 of 12 layers · dense pattern: slowed to 0.6× to stay under 96 strikes per second". Offer Base octave 1–5, guarded by the 24–108 MIDI clamp (`score.ts:246`). Whether the 96 becomes device-based is the audio agent's call.

## 4. Phased implementation (each phase ships alone; run `npm run check` every time)

| Phase | Scope (files) | Effort | Risks / tests |
|---|---|---|---|
| **0 Quick fixes** | `Help.tsx` (`:focus-visible` gate, `Orbits` key); `Controls.tsx:292` (3D text only with camera); Target base speed gets a plain note, "not used while every voice has a fixed speed" (it stays visible: Still Water is in the inventory); hide BPM stat for Patterns (`App.tsx:284`); mood + progression in the Shuffle status; scene Back/Forward history (`App.tsx:127,147`) | S | Help test `studio.browser:224` still focuses Note drift. New browser test: Shuffle → Back restores the previous score, including edits |
| **1 Language** | `label` vs id split in `Help.tsx`, `Controls.tsx`, `Builder.tsx`, `GroupLayers.tsx`, `ArtEditor.tsx`, `ShapePalette.tsx`, `App.tsx`; renames from table E; finder aliases for old names; `Guide.tsx` and README copy | M | Visible-name selectors to update in `studio.browser.mjs`: Repeating groups ×5, Individual voices, Edit shapes ×5, Save as preset ×3, Follow geometry, Lock speeds, Restore drift, `menu('Layer instrument')` ×2, `menu('Advance by'/'Strike pitch')`, `getByLabel('Turns pattern')`. The Layers tab keeps its id. `data-help` ids are unchanged, so the inventory, tips and finder stay green. No saved-scene impact |
| **2 Tab structure** | Essentials + `<details>` More in `Controls.tsx`/`Builder.tsx`; Linked chips replace the Music duplicates; `engine/requirements.ts` shared with `ToolFinder.tsx`; Voices/Patterns switch; inline touch help | M | Record the de-duplication in REGRESSION.md. Inventory opens details, so it passes. Ducking-prerequisite test `:91` |
| **3 Feel + macros** | `engine/macros.ts`, `components/Feel.tsx`, `App.tsx` nav and routing (master via `setScore`/`shareMusic`, shape via `change`), Guide step 1 → Feel | M–L | New `tests/macros.test.mjs`: writes only whitelisted keys, read(write(v))≈v, idempotent, presets untouched until moved. Update the nav assertion at `studio.browser:50` |
| **4 Shuffle panel** | `engine/shuffle.ts`, `components/ShufflePanel.tsx`, `App.tsx:228`, `Library.tsx` recent; v3 options contract with the Shuffle agent | M | `discovery.test`/`recall.test` and `fixtures/discovery-v2.json` must stay byte-identical. New tests: locks preserved; locked scenes lose `discoveryVersion`; the seed walk is deterministic; every melodic note under Keep key is a tone of the current chord (do not assert MIDI ≤108, `score.ts:246` already clamps) |
| **5 Create** | Add as layer + roles (`art.ts`, `ArtEditor.tsx`), sound by register, Compose wizard, A/B compare, hold-to-hear | L | `art.test` for harmony following master; the 12-layer cap; render performance by hand with 6+ layers |
| **6 Long-form** | Playlist/evolve, sleep timer, morph (`App.tsx`, new `engine/morph.ts`) | L | Virtual-time tests for fade and chord-boundary switching; one-hour manual endurance |

**What to measure.**
- *Moderated first-run test (5 people, no Guide).* Five tasks:
  1. make it calmer
  2. fewer notes
  3. hear only the low part
  4. new scene, same key
  5. save it and find it again

  Record time and success per task, before Phase 1 and after Phase 3.
- *Find-a-tool misses.* Log queries with no results in dev builds (`ToolFinder.tsx:148`) and add the common ones as aliases.
- *Shuffle steering.* Shuffles per favorite before and after Phase 4, from the size of Recent and Favorites in local sessions.
- *Regression.* After every phase: `npm run check`, `npm run screenshots` compared against `docs/screenshots`, and a 390×844 pass with `walk.mjs`.
