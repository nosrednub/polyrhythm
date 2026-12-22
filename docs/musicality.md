# Musicality checker

`resonance-desktop/src/engine/musicality.ts` listens to a score the way the audio engine does: `crossings()` gives every strike, `note()` gives its pitch, and `playbackBpm()` converts beats to real seconds. It then measures what the research notes (see `docs/plans/sleep-and-screensaver.md`) say makes generative music sound calm and intentional rather than random:

- a small pitch vocabulary, with one pitch per voice
- slow harmony
- sparse hits, usually one to three at once between alignments
- soft attacks
- no semitone or minor-ninth rubs in close voicing
- wide spacing in the low register
- pitch ordered with position, as in a pendulum wave
- sub-alignments you can hear

The checker is pure and never changes a score.

## Running it

```
cd resonance-desktop
node scripts/musicality.mjs preset "Long Arc"            # full report for one preset
node scripts/musicality.mjs discovery 24680 --version 4  # one Shuffle number (v1–v4; v4 is the default)
node scripts/musicality.mjs all --seeds 40               # every preset plus 40 seeds per version, worst first
```

Options:

- `--seconds N` or `--cycles N` changes the window.
- `--json` prints raw data.

`discovery` also prints a sweeps line (individual voices): neighbour voices and stepwise in the first minute and in the half-minute either side of the first sweep event. `all` ends with the same averages per version.

The tests are in `tests/musicality.test.mjs` and run with `npm run test:engine`.

## What is measured

**Window.** By default the checker looks at one cycle, capped at 10 minutes of real time.

- 10 minutes is a long listening session. It covers a full progression in most scenes and the full cycle of v3 Orbits scenes; Pendulums and Strings cycles longer than 10 minutes are cut at their first half.
- Chord pacing is read from the chord clock (`chordWindow`/`chordLength`), so it does not depend on the window.
- Drum voices and voices at zero volume are skipped.
- Art-layer stacks are not analysed. Only the main score is.

**Group.** A group is the set of voices that must not share a note:

- one copy of one ensemble group (a phrase), or
- all the voices of an individual-voices scene.

Notes may repeat across copies and groups, but not within one.

**Coincidence (cluster).** A coincidence is a set of strikes within 30 ms of the first strike in the set.

- 30 ms is about where onsets fuse into one event.
- Each set is anchored at its first strike, so a dense run cannot chain into one long cluster.

**Alignment.** An alignment is a coincidence that contains at least a third of the voices (and at least 4). A reunion contains all of them. Alignments are designed: every v3 scene starts with all voices together. The density and cluster-size bars therefore apply *between* alignments, and alignments are reported separately.

## The calm bar

A scene's score starts at 100. Each check that misses its limit costs up to its weight. The full weight is reached at the stated distance past the limit, so the score shows how far a scene misses, not only whether it does.

| Check | Limit | Why |
| --- | --- | --- |
| Duplicate voices | 0 | One pitch per voice. Two voices of a group on one note, moving at different speeds, sound like one note jumping around. This was the complaint about "same tones moving around". Measured at the start and at every chord. |
| Shared-pitch voices | ≤ 2 % | The same check on what is actually struck. Within one chord, a voice should not strike a note another voice of its group also strikes. Mode, chaos and steps move voices onto each other's notes. |
| Notes per voice per chord | ≤ 1.5 | Calm generative pieces give each voice one pitch and let the rhythm make the pattern. More than one and a half notes per voice per chord means the voices wander. |
| Order | \|Kendall τ\| ≥ 0.8 | Pitch follows position: low in the middle of the orbits and the top of the pendulums, high at the outer edge. Pattern phrases may run either way. The Bass role is excluded. 0.8 allows one or two swaps. Shuffle v3 is held to 0.99 in the tests. |
| Semitone coincidences | ≤ 2 % | Coincidences containing any two notes a semitone apart. Close semitone rubs are the clearest "wrong note" in a consonant texture. |
| Minor-ninth coincidences | ≤ 5 % | The same rub an octave wider. It is still harsh, but it occurs in rich chords (for example a ♭9), so the limit is a little looser. |
| Mud | ≤ 5 % | Coincidences with an adjacent pair below its low interval limit, the arranging rule of thumb for the lowest pitch at which an interval stays clear. The lower note must be at least: minor 2nd E3, major 2nd E♭3, minor 3rd C3, major 3rd B♭2, perfect 4th B♭2, tritone B2, perfect 5th B♭1, minor 6th G2, major 6th to major 7th F2. Octaves are always clear. |
| Bed rubs | ≤ 10 % | Coincidences where a struck note is a semitone or minor ninth from a sustained pad or bass tone. The pad rings under everything, so a rub against it is heard just like a rub between voices. |
| Roughness, 95th percentile | ≤ 0.6 | Sensory roughness (Plomp–Levelt, as parameterised by Sethares, with 6 harmonic partials falling by 0.88 per partial). A coincidence is as rough as its roughest pair. The unit is a minor second at middle C (1.0); an octave scores 0. 0.6 is about a minor third at A3 (0.62); a major second at C4 is 0.70 and a minor third at C3 0.85. Most coincidences should be no rougher than an open mid-register third. Because roughness depends on register, this also catches low thirds that the interval counts miss. |
| Off chord and scale | ≤ 5 % | Strikes that belong to neither the sounding chord nor the scale. Chord tones of a chromatic chord count as in. |
| Strikes per second | ≤ 3 | "About one to three strikes a second" is the sparse, lively target Discovery v3 already aims for. |
| Strikes per second between alignments, 95th percentile | ≤ 5 | Busy seconds away from the designed meetings read as clutter. |
| Sparse between alignments | ≥ 80 % | Share of strikes, outside alignments, that fall alone or in twos and threes ("often 1–3 at once between alignments"). |
| Silence | ≥ 25 % | Share of quarter-seconds with no strike. Space between notes is what lets a sweep be heard. |
| Shortest chord | ≥ 40 s | Slow harmony. 40 s is the floor the v3 generator uses for chord spans. Static harmony (no progression, or the Hold clock) passes. |

The report also records information that is not graded:

- pitch range and the share of notes below C3
- distinct pitch classes
- tritone share
- the share of strikes off the chord (scale tensions are fine)
- cluster-size shares (1, 2–3, 4–8, 9+)
- alignments per minute and reunions
- melody: steps between the top notes of successive coincidences (stepwise ≤ 2 semitones, leaps over a fifth), how often successive single strikes come from neighbouring voices, and contour reversals
- chord changes per minute and chromatic chords

## Sweeps

`sweepWindow(score, from, to)` gives the melody measures of the report (neighbour voices, stepwise) inside a stretch of real time, and `sweepEvents(score)` lists the sweep events of a Discovery v4 scene. These are not graded in the score. They measure what the ear hears as a pendulum-wave sweep: successive strikes from neighbouring voices moving by step.

A pendulum wave is only in order near the moments its voices line up. With turn counts spaced d apart, the voices of a wave of n stay in order for about (gap between line-ups) ÷ (n − 1) on each side, whatever the cycle length. Ordered time is therefore roughly 3–4 ÷ (n − 1) of the whole, which is why Discovery v4 keeps its wave to 8–10 voices and puts the slower voices outside it.

## Discovery v4

Shuffle uses v4. v1–v3 numbers recall unchanged.

- **Wave.** 8–10 voices on consecutive clean ladder notes from E4 up, turn counts a, a + d, a + 2d … (d = 2, 3 or 4, a and d coprime). The wave lines up d times a cycle (2d on Pendulums and Strings) without striking together. Line-ups are 60 s × (wave − 1) apart, so each sweep stays in order for about a minute. Full reunions fall on every d-th line-up.
- **Swell.** Strikes within (gap ÷ (wave − 1)) of a sweep event are up to a quarter louder (`swell()` in score.ts, from `score.sweeps`). Reunions are not boosted.
- **Slow voices.** One to three bass voices and up to seven low voices sit below the wave, and the rest sit above it. They pass alone every 80 s to 4 minutes.
- **Clean ladder** (`score.cleanLadder`).
  - No rung lies a semitone or a minor ninth from any sounding pad or bass pitch. This filters actual pitches, not pitch classes: a maj7 pad holds both the root and the seventh.
  - No two rungs are a minor ninth apart.
  - No pair within an octave is below its low interval limit, or below the lowest note at which it is no rougher than 0.6 (`roughLimits`, derived from `dyadRoughness` and checked by a test).
- **Patterns** (20 % of numbers, or on request). Each phrase takes voicing steps that every chord can sound clear of the pad and bass.
- **Pitch settings.** `melodyShape: 'As composed'` (the ladder) and `pitchLayout: 'Low inside'` are written out.
- **Steering.** Mood, arrangement, notes, key and keepRhythmFrom work as in v3.
  - A kept rhythm keeps as many voices as the clean ladder holds.
  - A v4 source keeps its lane order, and its wave stays on the pitch wave where the new ladder allows (87 % of kept v4 scenes keep their sweeps).
  - Other sources are sorted slow to fast.

Measured on the 200 test seeds (`node scripts/musicality.mjs all --seeds 40` gives the same picture):

- **Calm bar.** Every seed scores 100 over its whole cycle and progression (up to an hour), with no pad rubs. 1,000 other seeds (`50000 + j × 7919 mod 50000`) also meet the bar with no misses.
- **Order within each window.** Neighbour voices average 0.89 in the first minute and 0.90 around the first sweep event (worst 0.85).
- **Order over ten minutes.** Neighbour voices are 0.33 against v3's 0.22, and the mean leap is 9.0 semitones against 11.0.
- **Stepwise.** It averages 0.50 in the first minute and 0.48 around the event (worst about 0.29). Over 0–120 s neighbours fall to 0.56 and stepwise to 0.31; over 0–180 s they are 0.38 and 0.21. The next sweep comes 5–11 minutes in. Stepwise is limited by pitch spacing. The clean ladder bars whole steps below E4 and thirds below A3, so only about 57 % of the wave's own gaps are whole steps, and each sweep wraps from top to bottom.

## Tests and known issues

`tests/musicality.test.mjs` contains four kinds of test.

- **Checker tests.** These cover the measurements themselves:
  - roughness orders intervals correctly
  - the low interval limits work
  - clusters are anchored
  - Three against Two can be counted by hand: 5 strikes, 1 reunion
  - a 13-voice score whose degrees wrap is caught as a duplicate
- **Shuffle v3, 200 seeds.** These must have:
  - no duplicate or shared notes within a group, and one pitch per voice
  - no semitone neighbours at any chord
  - pitch rising with lane at the start (phrases may run either way)
  - no semitone coincidences, and the minor-ninth, mud, roughness and key bars met
  - 3 or fewer strikes per second, and at least 25 % silence
  - chords of 40 s or more

  Misses are listed in `v3Known` with the number of seeds and the worst value.
- **Presets.** Every preset must pass a looser baseline: it sounds, it stays in key, it is not harsh (semitone share ≤ 20 %, roughness ≤ 1.1) and it is not frantic (≤ 8 strikes per second). Misses against the calm bar are recorded in `presetKnown` with the measured value and a comment naming the musical problem.
- **Shuffle v4, 200 seeds.** These are analysed over the whole cycle and progression. They must meet the whole calm bar with no known issues and pad rubs of 2 % or less. Individual-voice scenes must also meet the sweep floors: neighbour voices of at least 0.6 on every seed and 0.85 on average in both windows, and stepwise of at least 0.45 on average and 0.25 on every seed. v4 must also be more ordered than v3 over ten minutes. `tests/discovery-v4.test.mjs` checks the scene itself: the clean ladder for every progression, key and wave; the patterns against the pad; the wave rhythm; the swell; steering; and the pinned numbers.
- **v1 and v2.** These versions are recall-only, so their misses are recorded as ceilings (number of seeds, worst value) in `legacyKnown`.

Known issues are ceilings. Improvements pass, and the test prints a diagnostic asking for the entry to be tightened. A scene that gets worse, or a new kind of miss, fails. Do not raise a recorded value without a comment saying why.

## Changes made after measuring, and how far to trust each flag

The limits above were written from the principles first. Three were changed after the first measurement, and are listed here so the change is visible.

- **Largest coincidence between alignments (≤ 4) was replaced by "sparse between alignments" (≥ 80 %).** v3 scenes reach coincidences of 5 to 7 voices between alignments. These are quarter-cycle meetings of the voices whose turn counts share a factor, just under the third-of-voices alignment size. A limit on the single largest coincidence flags those designed meetings. A share limit still fails a scene where clutter is common.
- **Outside-scale was replaced by outside chord-and-scale.** 23 of the 200 sampled v3 seeds use chromatic bank progressions (such as Glass Meridian), whose chord tones lie outside the scale on purpose. A chord tone is not a wrong note, so only strikes outside both now count.
- **Roughness changed from a mean over pairs (limit 0.25) to the roughest pair (limit 0.6).** The mean is diluted by large chords, so a 30-voice reunion looked smoother than a single low third. The roughest pair is what the ear catches.

How to read the flags:

- **Roughness and the low interval limits disagree in the low middle register.** A minor third at D3 is clear by the low interval limits but scores 0.80. Most presets miss the roughness check because of a single coincidence, usually the opening reunion with D3–F3. Treat a roughness miss with no mud or semitone miss as mild.
- **The percentiles are close to a maximum when there are few coincidences.** For slow scenes with only a handful of coincidences, one event decides the 95th percentile.
- **The tests use the same 200 seeds (`i × 197`) that the limits were checked against.** On 1,200 other v3 seeds (`50000 + j × 7919`):
  - Duplicate notes, shared notes, semitone coincidences and short chords: no misses.
  - Bed rubs: 30 % of seeds miss (worst 0.36), against 32 % in the sample.
  - Sparse between alignments: 1.8 % miss (worst 0.782).
  - Roughness: 6 seeds miss (worst 0.72, a C3–E3 third).
  - Mud: 5 seeds miss (worst 6.9 %).
  - Minor ninths: 2 seeds miss (worst 5.2 %).
  - Busy seconds between alignments: 5 seeds miss (p95 of 6).

  The v3 bar holds on the sample. Elsewhere, about 1 % of seeds sit just past the roughness, mud and minor-ninth limits.
