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
node scripts/musicality.mjs discovery 24680 --version 8  # one Shuffle number (v1–v8; v8 is the default)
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

**Copies that part.** With Copies part (Repeating groups), copies of one note that strike within 30 ms on one pitch count as one event in the three rhythm checks. The ear fuses them into one richer note, so sixty voices in unison threes are twenty events, not clutter. Only those copies fuse, and no limit moved: once parted by more than 30 ms each copy counts, and every score recorded before is unchanged.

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

`sweepWindow(score, from, to)` gives the melody measures (neighbour voices, stepwise) inside a stretch of real time. `sweepEvents(score)` lists the sweep events of a Discovery v4 scene. These measures are not graded in the score.

- **Lines.** Each voice group is read as its own line: a scene with one group is one line, and layered waves in their own instruments and registers are separate lines.
- **mixed.** The same measures over all strikes at once.
- **What they capture.** What the ear hears as a pendulum-wave sweep: successive strikes of a line from neighbouring voices, moving by step.

A pendulum wave is only in order near the moments its voices line up.

- With turn counts spaced d apart, a wave of n voices stays in order for about (gap between line-ups) ÷ (n − 1) on each side, whatever the cycle length.
- Ordered time is therefore roughly 3–4 ÷ (n − 1) of the whole.
- This is why Discovery v4 uses several waves of up to 12 voices rather than one wave of 30.

## Sweep pitch order

`sweepOrder(score)` asks whether a pendulum-wave sweep sounds and looks like one rising line. After the voices of a group line up, its fastest voice always strikes first and the others follow one by one. If the fastest voice holds the group's top note, the line falls; if the group's lanes are scattered among other groups' lanes, the strike jumps in and out across the stage. Both read as random.

- **rising** (`sweepRise(score, at)`): for each voice group, the strikes after a moment `at` until a voice of the group strikes a second time (its first pass), and the share of consecutive strikes that go up. `first` pools the groups at the start, `firstWorst` is the worst group, `later` averages the moments the groups line up again in the first cycle (Discovery v4 sweep events; otherwise the fractions of the cycle where a group's turn counts realign). Bass voices are the floor of the harmony, not a line, and are left out. Settling scenes (Long Arc) are read at the start only.
- **lanes** (`laneBands(score)`): the share of groups drawn as one band of neighbouring lanes whose pitch rises lane by lane under Low inside.
- **Bars.** first and firstWorst ≥ 0.9 and lanes = 1 for every built-in preset (exceptions: Fountain falls, because its high notes are in the middle and each phrase runs outward from them; Shchedryk, Veni Emmanuel and In the Bleak Midwinter play a written tune, whose notes come in the tune's order, not low to high; an exception needs a reason in `sweepExceptions` in the test and here) and for Shuffle (v5, 100 seeds; later ≥ 0.85). A chord change in the middle of a pass can step a line down, which is why the bar is not 1.
- **Unfold.** Sweeps are read with every part playing, because a group may join between line-ups (Daybreak). The calm bar reads the whole journey, and Daybreak meets it with Unfold and without.
- **How the scenes meet it.** `score.sweepOrder: 'Rising'` gives the fastest melody voice of each group its lowest note (`ladderRank` in score.ts; Falling gives it the highest). It moves pitch only: crossings are identical with and without it. The lane layout (`laneOrder` in lanes.ts) draws each clean-ladder group as one band, bands in register order (floor, then group order), pitch rising within a band; High inside reverses it and Voice order keeps the voice numbers. On Lissajous the strike points now run outward with the lanes (half a turn of shift across them instead of a whole one, which folded the outer lanes back to the centre).

Measured (before → after this change):

| Scene | first | lanes |
| --- | --- | --- |
| Tidal Loom, Quiet Symmetry, Crossing Light | 0 → 1 | 0 → 1 |
| Long Arc (already fastest-lowest; notes unchanged) | 1 → 1 | 0 → 1 |
| Discovery v4, 200 seeds (recall only, sound unchanged) | 0.000 → 0.000 | 0.185 → 1 |
| Discovery v5, 200 seeds | – → 1.000 (later 0.971) | – → 1 |

**Presets without a voice ladder (2026-12-22).** Celestial Clockwork, Still Water and the other presets without voice groups were composed low to high by voice with the fastest voice last, so their first pass fell (first = 0). They now store `sweepOrder: 'Rising'` too. Without a voice ladder the melody voices (no Bass or Drum role) are one group, or one per Melody-shape group past 30 voices: the k-th fastest voice plays the note the k-th voice was composed with (`sweepRank` in score.ts; its degree under the degree path, its rank under a Melody shape; its steps stay its own). Each preset keeps the same notes, reordered, and the same crossings (tested); Low inside then draws the fastest voice innermost. A scene with a voice ladder is unchanged: there only voice groups take the order. Lowering the voice count or Density (which drops the fastest voices) lets the voices left take the lowest notes again, so the sweep still starts on the same note.

| Preset | first sweep (worst group) | score |
| --- | --- | --- |
| Celestial Clockwork, Midnight Rain, The Great Convergence, Japanese Garden, Northern Lights, Deep Space, Prism, Still Water, First Rain, Low Tide | 0 → 1 | 100 → 100 |
| Ember Dance | 0 → 1 | 99 → 99 (then lively; 100 since 2026-12-23 with ten slower voices) |
| Five · Seven · Eleven | 0 → 1 | 100 → 100 (voicing A3 F4 A4: with the root on its fastest voice, 24 % of strikes rubbed the B flat chord's major seventh in the pad, score 98) |
| Three against Two, Sixfold and the four presets with voice groups | 1 → 1 (unchanged) | 100 |

## Groups

`score.ladderGroups` (with `score.cleanLadder`) splits the voices of an individual-voices scene into groups in lane order. A group keeps one note per voice. Different groups may share a note, as copies of a pattern do. The checker treats each group like a pattern group: duplicate and shared-note checks apply within a group, and order is read within a group.

One clean ladder holds only 12–18 notes between E2 and C7. Groups are how a scene reaches 20–30 voices without rubs or an extreme register. The large journeys (Quiet Symmetry, Long Arc, Tidal Loom, Crossing Light) use them too.

### Past 30 voices

A scene may hold up to 88 voices (`maxVoices`). Between E2 and C7 there are only 57 semitones, so no ladder or shape can give 60–88 voices a note each in that register; past 30 voices they play in groups, as copies of a pattern do. Up to 30 voices nothing changes.

- **Melody shapes** (`shapeGroup` in shape.ts): the melody voices split into equal groups in voice order, each as large as E2–C7 holds (about 33 notes of a seven-note scale, 23 of a pentatonic one; a chord arpeggio's groups fit the chord of the progression with the fewest chord tones and clear tensions in that register, 15–31 notes). Each group plays the shape on its own ascending run inside E2–C7; motion slides it within that register.
- **Clean ladders** (`ladderGroups`): raising the voice count past the groups adds copies of the melodic waves (`growGroups`: chord and steps groups, never the bass or low band).
- **Plain ladders** (Discovery v3, no groups; `ladderLane`): voices past the ladder repeat its melody rungs, never its bass rungs. A v3 ladder may reach F7 (its ceiling, `ladderCeiling` + 3), and its copies do too.
- **As composed** voices keep their scale degree (0–11), so past twelve voices notes repeat, as they always did; choose a Melody shape for distinct notes.

The checker reads these groups like `ladderGroups`. `tests/many-voices.test.mjs` checks every group at 31, 60 and 88 voices: distinct notes, rising pitch, melody within E2–C7.

## Conversation scenes

A Conversation (`score.conversation`, `iris.ts` and `voice.ts`; [Between the Words](compositions/between-the-words.md)) is not voices on fixed notes. Its rings never sound by themselves: a single melodic line sings where enough of them agree, canons echo it, and a root, a bed and a bowl mark the phrases. The checker reads it as follows (`analyze` in musicality.ts):

- **Every part is its own group, and every pitch a part plays is its own lane**, as each note of a phrase is in Repeating groups. So the per-voice checks (one pitch per voice per chord, shared notes within a group, order inside to outside) have nothing to hold and pass by construction. That is a statement about what they measure, not a claim that the melody is good: the voice is held to voice leading in `conversation.test.mjs` instead (mostly steps and small skips, no leap past a fifth, full agreements on chord tones).
- **Every other check reads all of it together**: rubs, minor ninths, mud and roughness at every coincidence of voice, canons, root, bed and bowl; rubs against the pad and bass; notes outside the chord and scale; density, sparseness between alignments and silence; and one chord a phrase (so a phrase is at least 40 s).
- **Ticks** (a ring crossing alone) are off by default. On, they are a soft unpitched tock, a Drum strike, and like Drum voices they are not counted. Given an instrument they become notes and are counted.
- **Canons** are skipped note by note where they would double, rub (semitone, minor ninth, a rough or muddy low interval) or rub the bed, judged at the beat they sound.

Between the Words over one whole conversation (328 s): calm bar 100, 1.74 counted strikes a second (the voice alone 0.44; ticks, off by default, would add about 1.15 uncounted), 64 % of quarter seconds silent, roughness p95 0.59, no semitone or bed rub, nothing outside the harmony, chords of 40 s. With all four canons and pitched ticks it is 3.2 strikes a second, just over the bar's 3.

## Harmonograph scenes

A Harmonograph (`score.harmonograph`, `pendulum.ts` and `harmonograph.ts`; [Pendulum Garden](compositions/pendulum-garden.md)) is closer to voices on fixed notes than a Conversation is. Each pen has two lanes, its x crossings and its y crossings, and each lane plays one note a drawing, from the chord's clean pool (`ladderTones` with the bed), spread over the register in rising order: pen 1's x, pen 1's y, pen 2's x, and so on. The checker reads it as follows:

- **The pens' lanes are one group, the bass pen and the bed their own.** So the per-voice checks hold as they do for voices: one pitch per lane per chord, no shared notes, and order from the inner pen out. The bed sounds the chord, so each of its notes is a lane of its own.
- **Strikes are counted whatever their velocity.** A pen gets quieter as it settles, and stops striking at 90 % of the drawing, so each drawing ends with a short silence before the next swing.
- **Alignments** are strikes of two pens within 60 ms. They bloom on the stage and sound slightly fuller; the checker reads them as coincidences like any other.

Pendulum Garden over six drawings (576 s): calm bar 100, 2.27 strikes a second with its four pens (1.72 with the three it had), roughness p95 0.53, no semitone or bed rub, nothing outside the harmony, chords of 96 s. Strike at Turns gives the same density. With four pens on every ratio and the widest detune it is 2.27 a second, still 100; one pen is 0.64 and two pens 1.19.

## Pieces

A piece (`score.piece`, `piece.ts` and `pieces.ts`; [docs/plans/pieces.md](plans/pieces.md)) plays written notes over its own chords, a chord a bar, and up to four variation voices over them. The checker reads it as follows:

- **The written notes have no fixed lanes.** Each pitch of the bass, the inner voices and the melody is a lane of its own, as in a Conversation. The bass lane is the bass.
- **The variation voices are one group of rising lanes.** Each takes one chord tone per chord, voice 1 lowest, so the per-voice checks hold as they do for voices: one pitch per voice per chord, no shared notes, order from voice 1 out.
- **Chord pacing is the work's own.** A chord a bar is far quicker than the calm bar's 40 s. The works are slowed only as far as the music allows: chords of 5.2 s (Ground in G Minor), 6 s (Broken Chords in C), 5.5 s (Prelude in C), 5.3 s (Silent Night, its two quickest changes) and 5.1 s (Greensleeves). The baseline's 5 s holds, and the calm bar records chordMin as a known miss. Nothing else is loosened.

Over seven minutes each preset passes every other check: 1.9, 2.99 and 2.93 strikes a second, no semitone clusters, nothing outside the harmony. Public-domain scores played as written are the composers' music and are not held to the calm bar.

## Discovery v4

Shuffle uses v4. v1–v3 numbers recall unchanged.

- **Voice groups**, in lanes from low to high. Each group has one rendered instrument chosen per mood.
  - Bass: 1–3 voices, E1–B2 (MIDI 28–47).
  - A slow low band: up to 3 voices, E2–E♭4, above the bass.
  - An arpeggio wave on chord tones: C3–C7.
  - A stepwise middle wave: G3–C6.
  - A stepwise high wave: 8–12 voices, E4–G6.
- **Voices.** 20–30 voices, roughly evenly spread over that range.
- **Instruments.**
  - Dawn: Harp, Celesta and Felt Piano.
  - Night: Felt Piano, Soft Pad and Glass Bell.
  - Tide: Harp, Vibraphone and Glass Bell.
  - Glass: Vibraphone, Celesta and Glass Bell.
  - Ember: Felt Piano, Wood Marimba and Kalimba.
  - Cathedral: Soft Pad, Singing Bowl and Celesta.
  - Bass voices use Warm Bass or Soft Pad.
- **Waves.** Turn counts are a, a + d, a + 2d … (d = 2, 3 or 4, a and d coprime). No wave continues another wave's run.
  - Every wave lines up d times a cycle (2d on Pendulums and Strings), at the same moments, without striking together.
  - Line-ups are 60 s × (largest wave − 1) apart, so each sweep stays in order for about a minute.
  - Full reunions fall on every d-th line-up.
- **Swell.** Strikes within (gap ÷ (largest wave − 1)) of a sweep event are up to a quarter louder. Reunions are not boosted.
- **Slow groups.** They pass alone every 80 s to 4 minutes.
- **Clean ladder.**
  - No note lies a semitone or a minor ninth from any sounding pad or bass pitch. This filters actual pitches, not pitch classes: a maj7 pad holds both the root and the seventh.
  - No two pool notes are a minor ninth apart.
  - No pair within an octave is below its low interval limit, or below the lowest note at which it is no rougher than 0.6 (`roughLimits`, derived from `dyadRoughness` and checked by a test).
  - Every voice comes from that one pool, so the whole scene is clean even where groups share notes.
- **Patterns** (20 % of numbers, or on request). Each phrase takes voicing steps that every chord can sound clear of the pad and bass, between E2 and C7.
- **Pitch settings.** `melodyShape: 'As composed'` and `pitchLayout: 'Low inside'` are written out.
- **Steering.** Mood, arrangement, notes, key and keepRhythmFrom work as in v3. A kept v4 rhythm brings its groups where the new chords hold them. Other sources are sorted slow to fast.

Measured on the 200 test seeds:

- **Voices.** Every seed has 20–30, individual voices and patterns alike. 20: 23 seeds, 21: 14, 22: 17, 23: 17, 24: 20, 25: 18, 26: 13, 27: 18, 28: 28, 29: 11, 30: 21.
- **Calm bar.** Every seed scores 100 over its whole cycle and progression (up to an hour), with no pad rubs. Strikes per second run 1.2–2.7.
- **Register.** Melody stays within E2–C7 and bass at E1 or above. The high wave stays at or below G6.
- **Sweeps, line by line.**

  | | Neighbour voices | Stepwise |
  | --- | --- | --- |
  | First minute | 0.89 (worst 0.85) | 0.39 |
  | Around the first sweep event | 0.91 (worst 0.88) | 0.39 |
  | Ten minutes | 0.38 (v3 0.23) | 0.15 (v3 0.15) |

  Mixed over all strikes, neighbour voices are 0.47 in the first minute and 0.76 around the event.
- **Stepwise by kind.** The stepwise waves reach 0.48. The arpeggio wave moves by chord tones by design (0.21). Only about 57 % of the clean gaps above E4 are whole steps, and the ladder bars whole steps below E4 and thirds below A3.

### Steered past 30 notes

Shuffle's Notes range reaches the device's voice cap (88 on a computer, 48 on a phone; `voiceCap`). One clean ladder holds about 42 voices at most and the phrase table 30 notes, so a v4 request whose range reaches past 30 grows the scene to a size drawn in the range (voices: the generator's own draw; patterns: a stream of its own), inside `discoveryV4`, so the number and its options recall it exactly. Requests up to 30 build what they always did.

- **Voices.** The scene grows as raising its voice count does (`withVoices`: copies of its melodic waves, distinct notes within each group). Then each added group becomes a slower canon of the wave it copies: the same notes on its own run of turns d apart (so it lines up at the same sweep events), at least twice as slow, in its wave's instrument 6 lower. Simply growing failed the bar on density: 45 voices 3.6–4.6 strikes a second, 60 voices 5.8–7.3, 88 voices 11–14, with betweenP95 and silence failing from 60. So the added groups share what is left of 2.5 strikes a second (`grownStrikes`) after the generated voices; where no run that slow is free, a fixed rest pattern thins a group (each voice strikes once in every m passes, m ≤ 16 and never more than its passes in a cycle, so every voice sounds every cycle); if the generated voices were already busy, the whole cycle slows in proportion (within an hour). The calm bar is unchanged.
- **Patterns.** More groups (up to 12) or copies of the phrase (up to 3; each copy is its own line, so notes stay distinct within it), the size nearest the drawn one. On that many lines any two notes of the phrase meet, so a grown phrase keeps only notes that are clean in every pair, as a clean ladder's are (no minor ninth, no interval under its low limit or rougher than 0.6). Before that rule 0.2–4 % of grown patterns passed the roughness limit at coincidences (0.62–0.83), mostly short low phrases on 20 or more lines; after it, none of 3,600. The rule leaves two to six notes; with arrangement Any a phrase under five notes gives way to voices, as does a size no phrase multiplies to (61). An explicit Patterns request for a size no phrase reaches takes the largest under it (88: 72–88 over 100,000 numbers).

Measured (20 seeds × 6 moods for each, whole cycle):

| Request | Voices: strikes a second (max) | Score | Added voices' share of strikes |
| --- | --- | --- | --- |
| [40, 60] | 2.51 | 100 | median 7 %, at most 40 % |
| [60, 88] | 2.53 | 100 | median 12 %, at most 41 % |
| [88, 88] | 2.59 | 100 | median 17 %, at most 41 % |

Patterns at [40, 60] to [88, 88] run 0.6–2.4 strikes a second and score 100 (100 seeds × 6 moods each). Every case keeps pad rubs at 0, one note per voice within each group and melody within E2–C7. Release is trimmed for the strikes that ring together (rested passes count as none): 3.0–4.2 s at 88 voices. An 88-voice steered shuffle with every voice struck at once peaks at 0.12–0.17 through the full chain (dry 0.29–0.49) and loads 264 oscillator units, inside a phone's starting budget of about 416, with no fallbacks (`node scripts/mixer.mjs --voices`).

`tests/steered-voices.test.mjs` checks all of this: exact recall and the count in range, the whole calm bar for every mood × arrangement at [40, 60] and [60, 88] and for 1,800 grown patterns, every voice sounding each cycle, and the phone cap.

## Structure (Discovery v5)

Shuffle used v5 until v6 (below); v1–v5 numbers recall unchanged (Library → Version). v4 drew each wave's turn counts on their own (for example 74–95, 82–100 and 148–172 in steps of 3, a bass on 6 and 10): the groups turned at unrelated rates, their arms drifted apart unevenly, and the deep bass struck between chord changes. v5 derives every timing from one run and ties the harmony to the bass.

- **One run.** A run of consecutive turn counts per cycle, N, N+1, …, N+k−1 (N ≥ k). Consecutive counts are the classic pendulum wave: all voices leave one line, neighbours drift apart by one turn a cycle, at a cycle's 1/m they form m evenly spaced arms, and at the end of the cycle they are one line again. Nothing else is drawn at random.
- **Bands.** The melody is G bands of k voices (k = 4–12, every chord must give each band k clean notes), registers low inside to high outside: arpeggio on chord tones from C3, steps from G3, steps from E4 (bands share a register when there are more than three). Within a band the fastest voice is innermost and lowest (`sweepOrder` Rising), so every sweep climbs outward.
- **Relations** (by mood, `v5Relations`):
  - *Rotations* (Night, Tide, Cathedral): every band plays the run, band g starting g/G of a strike later (phase g/(G·s), s = 2 on swinging views, which strike twice a turn). The bands sweep in turn as evenly spaced arms and keep that symmetry for ever; at a cycle's 1/G the arms of all bands meet as G whole arms.
  - *Octaves* (Dawn, Glass, Ember): the lower half of the bands plays the run, the upper half twice as fast (2N, 2N+2, …): a rhythmic octave whose voices strike with the run on every strike of it, and which lines up again at each half cycle. Bands of the same speed are rotations of each other.
- **Chord on the strike.** With a sweep order, a strike within a millionth of a beat of a chord change plays the new chord (`harmonyBeat`), so the voices that meet the conductor on a change all sound the new chord; the checker reads chords the same way.
- **The bass conducts.** The slowest bass strikes E = P·q times a cycle (P chords in the progression, E a multiple of the strikes a turn), phase 0, and `chordSpan` = 1/E, so the chord changes exactly on each of its strikes (tested to under 1 ms, and the strike sounds the new chord) and the progression runs whole cycles; q puts chords nearest a drawn 60–120 s, never under 40 s. A second bass (where every chord gives the bass two notes) strikes twice as often: on each change and half way. The conductor is the deepest note.
- **Slow.** The cycle lets each band stay in order 2–4 minutes after it lines up (60 s × (k−1) × speed × 2–4, at most an hour). The strike rate is held near `v5Strikes` = 1.8 a second (each voice at least 8 s between strikes; at 2 a second two seeds in 200 reached 6 strikes a second between alignments), so a larger scene gets slower voices, not a busier one.
- **Notes range.** Counts land in the requested range where equal bands allow (bass 1–2 + G·k; 88 exactly is not reachable, so 80–88 gives 81–87). Past 30 voices v5 adds bands (more rotations or octave copies) and slows every voice to keep the rate: at 60–88 voices the mean stays under 2 strikes a second and every calm check passes (betweenSparse can dip just under 0.8 in a few, costing at most a point). No cap below the device cap was needed.
- **Patterns** keep v4's phrases with one change: each phrase starts on its lowest step and rises.
- **Keep rhythm** from a v5 scene keeps its turns, starting angles and group sizes exactly (`structureOf`; stored as `rhythm.phases` and `rhythm.groups`). From an older scene or a preset, v5 keeps the rhythm in v4's groups and its sweeps rise.

Measured over 200 seeds: the whole calm bar over the whole cycle with no misses and no pad rubs, mean 1.8 strikes a second (between alignments p95 at most 5), first-minute neighbour share 0.89 (worst 0.81), first sweep rising 1.000, later sweeps 0.971. `tests/discovery-v5.test.mjs` checks the relations (every band's turns are the run or twice it, fastest first), even starting phases, the bass–chord alignment, rising sweeps, the notes range and exact recall; `tests/fixtures/discovery-v5.json` pins eleven v5 numbers.

## Structure (Discovery v6)

Shuffle used v6 until v7 (below). Over 400 v5 seeds, 41 % were Pendulums, 20 % Orbits, 17 % Strings and 21 % a pattern; Lissajous, Cascade and Ripples never appeared, and nothing stacked a second shape layer. Many shuffles therefore looked and sounded alike. v6 first draws one of eight families, then a view or path for it from v6's own table (`v6Views`, `v6Paths`), so no view or path passes a fifth of shuffles. Every family keeps v5's rules: low register inside, the fastest voice of a band on its lowest note (`sweepOrder` Rising), a clean ladder, the slowest bass conducting the chords, the strike rate near 1.8 a second, and whole turns a cycle, so the scene returns exactly to its start.

- **Rotations.** G = 2–6 bands play one run N…N+k−1 as copies set out as arms. On Orbits, Ripples and Lissajous they are evenly round the centre (g/G of a turn). On Cascade, whose height reads |2u−1|, they are terraces down from the top (g/2G). On Pendulums and Strings (position sin 2πu) they form a fan: evenly spaced angles about the strike line (`v6Arms`, out to 0.8 of the swing). Each arm on one side starts half a turn from its twin on the other, because sin 2π(u+½) = −sin 2πu. The twins stay mirror images all cycle and strike together. Two bands may instead start half a turn apart from the centre: they start on one line and stay mirror images. v5 spaced its swinging bands evenly in time, which gave uneven angles, and its mirrored arms were mirrored only at the start.
- **Octaves.** Bands play the run at 1, 2, 3 or 4 times its speed (`v6Octaves`: 1:2, 1:3, 1:2:4, 1:2:3, 1:1:2, 1:2:3:4, 1:1:2:2). A band of speed m lines up m times a cycle: a rhythmic harmonic series. Every band is placed evenly round the centre. In v5 two same-speed bands at 0 and ½ left one band alone on the other side.
- **Drone.** Two or three low voices (E2–E♭4, v4's low band) strike 2:3, 3:4, 3:4:5 or 2:3:4 times per conductor strike, so they sound in the chord clock's own polyrhythm. Above them, one to three waves are set out as arms.
- **Nested.** An inner wave on chord tones is spaced d = 2 or 3 turns apart, so it lines up d times a cycle. Outside it, one or two outer waves continue one consecutive run and line up once. Every wave starts on one line.
- **Canon** (a second shape layer). The main scene plays one or two waves at twice the speed. The layer, on another view, plays the same waves at the run's speed on the same notes. It is drawn beside the scene or small inside it.
- **Response** (a second shape layer). The main scene's call starts on the strike line. The answer, on another rotary view, is an odd run (2M+1, 2M+3, …) starting half a turn round. It starts opposite the call and lines up on the strike line half a cycle later, where the call is spread out.
- **Patterns.** v5's rising phrases, with these changes:
  - corners are a multiple of the phrases (`v6Sides`), with no twist on Polygon, Star and Petals;
  - the strike line is straight;
  - half the patterns get a 3D camera;
  - drift and note drift are whole units of 10000/M, so in a super-cycle of M = 40, 50 or 80 laps note j of group g completes M + (G−1−g) + (n−1−j) laps and every note returns.
- **Halo** (a second shape layer). A voices scene in the high register is drawn small inside a pattern. The pattern's phrase uses pad steps that rub no note the voices hold under any chord (no semitone, minor ninth, mud or rough low interval), nor the pad or bass. Its lap divides the cycle 20 times or more, with the same whole-lap drifts.
- **Drawn options.**
  - View rhythm: Bell 20–50° on two fifths of Pendulums scenes; Bow 45–75° on Strings only where every band is one run starting on the line or its mirror, because Bow's per-voice marks would scramble a fan's first sweep.
  - Copies share rings on half the scenes with copies.
  - Chains on about two fifths.
- **Shape layers keep the main clock.** Each layer runs at rate 1 with the main tempo and cycle, or a lap that divides it. It draws its bass lane (silent) and its bands on the main scene's first lanes, so its notes are the main scene's notes.
- **Options.** Mood, key, arrangement, sound and look steer v6. Look's view is an input, and families without that view are skipped. A notes range in 12–40 picks the size and keeps scenes single-layer. A range wholly outside 12–40, and Keep rhythm, are built as v5 builds them and stored as v6. A family that cannot hold the scene gives way to Rotations, Octaves, Drone or Nested, in that order.

**Shape layers in the checker.** `analyze` hears a stacked scene as the scheduler plays it (`stackOnsets`):
- every sounding layer through `artClock`;
- its beats scaled onto the main clock;
- each note in the main scene's harmony, plus the layer's transpose.

Voices and groups are numbered per layer, so a note shared between layers is not counted as a shared pitch within a group. Pitch layout checks (duplicates, order) read the main scene. Rhythm and harmony read every layer together.

Measured over 500 seeds (`tests/discovery-v6.test.mjs`):
- Every scene meets the whole calm bar over the whole cycle and progression, shape layers included, with no pad rubs.
- Patterns are judged over one lap, as v5's are. Over ten minutes, 14 of 60 v6 patterns miss a check by a point or two (shared pitch at a chord boundary, roughness), against 18 of 60 for v5.
- Shares: Orbits 18 %, Strings 15 %, Ripples 14 %, Pendulums 14 %, Cascade 11 %, Lissajous 3 %, Star 8 %, Polygon 5 %, Pendulum path 5 %, Petals 5 %, Circle 2 %.
- Families: Patterns 25 %, Rotations 20 %, Octaves 13 %, Nested 11 %, Drone 10 %, Halo 8 %, Response 7 %, Canon 7 %.
- About 21 % of scenes are stacked, with 424 distinct combinations of family, view or path, groups, size and instruments.
- **Sweeps.** Every band's first sweep climbs (v5's bar: at least 0.9, one band of lanes each), and every note lies within E2–C7, the bass from E1.
  - Later sweeps, read after each line-up of the whole scene, keep v5's bar of 0.85 where every band shares one speed.
  - Where bands line up at different times, a band can be spread when the scene lines up. Measured means and worst cases, now ceilings: Drone 0.75 (0.53), Octaves 0.87 (0.69), Nested 0.88 (0.46).
  - First-minute neighbour voices average 0.87. Nested's wide-spaced inner wave brings its worst case to 0.54; every other family stays at 0.75 or more.

`tests/fixtures/discovery-v6.json` pins nineteen v6 numbers, covering every family.

## Structure (Discovery v8 and Random v2)

Shuffle uses v8 and Randomize uses Random v2. Before them, waves shared one short ladder, so the same notes came round again: about half of all shuffles and random scenes repeated a note inside a line, and a fifth to a third had six voices or fewer. Now:

- **A note of its own.** No two voices have the same note under any chord, across every shape of the scene. Copies of a choir are the one exception: they start as one note, part and meet again.
- **How notes are chosen.** Voices arpeggiate the chord upward. The generator tries the largest set first and keeps it if every chord passes: all notes different, melody within E2–C7, at most one pair in 32 that rubs, and few rubs against the bed. Close low pairs never fall on the home chord. Two parts take their notes from one row of chord steps, the upper part above the lower.
- **Fuller.** 12 voices or more in a line or in parts, or 8 to 20 notes with two to four copies. Random v2 goes to 72.
- **One line:** Wave, Arms, Two paces, Octaves (a band for each speed, each in its own register), Nested (a wide low wave under a close one) and Drone (slow low voices on the bass's own polyrhythm). The line never repeats a note, so an octave band holds the next notes of the chord, not the same ones an octave up.
- **Parts:** Duet, Canon (three parts at 3:2:1 or 4:2:1), Response (the answer lines up half a cycle later), Halo and Rounds share one row of 15 to 17 clear notes, the upper part above the lower. The lower part is never drawn as falling notes, and as Ripples only in a Response: a few drops leave the stage bare.
- **Choirs:** Choir, and Choir and wave. Copies start as one note and part steadily, so they stand 30 to 120 ms apart, where they would sound like a flam, on under 1 % of strikes.
- **Conversation and Harmonograph** speak between a low wave and a high one. The chord bed rests there and the low wave takes its place. A drawing of one pen is rare, and one of six lines or more (pens by symmetry) has no Motion, because turning it is slow on a phone. Heard over one phrase alone, about one Conversation in five misses the roughness check; over ten minutes, waves included, they pass.
- **Where a key holds too few clear notes** for the family drawn, one of the five kinds in parts takes its place, and a Choir only when nothing else fits.
- **Low keys hold fewer.** From C to F about twelve voices stay clear, so a large range there gives fewer voices than asked, not doubles. A mood or voices asked for alone may move to another key, unless the key is kept too. A range of 20 to 26 notes is more than one register can hold, so it is a Choir unless voices are asked for. A Voices range starting above 27 is built from v5's waves and shares notes, and so may a kept rhythm of about 19 voices or more.

Measured over 1,000 seeds each:

| | Shuffle v8 | Random v2 |
| --- | --- | --- |
| Voices or notes: smallest, median, largest | 12, 16, 48 | 13, 17, 72 |
| Choirs whose copies part | 15 % | 17 % |
| Conversations and Harmonographs | 10 % | none |
| Backdrop: Currents, Chord light, Tide, Echo | 39, 33, 27, 2 % | 42, 30, 25, 3 % |
| Notes shared by two voices | none | none |
| Same note twice running, copies counted as one | 0.00 % | 0.01 % |
| Meets every calm check | 99 % | 92 % |
| Lowest score | 95 | 92 |

**Random v2's kinds:** voices 41 %, two phrases 22 %, two lines 19 %, choirs 17 %. Two phrases share out a whole row of clear notes, 16 to 18 of them. That is the most two parts can hold between E2 and C7: a sixth note of the key in each octave usually brings a semitone, low neighbours turn muddy, and notes a semitone from the chord bed are left out. The second part draws in the scene's palette or one that opens on another hue.

Random v2 misses are mostly roughness between voices (up to 0.85 against 0.8) and a few bed rubs.

`tests/own-notes.test.mjs` checks these rules; `tests/fixtures/discovery-v8.json` and `random-v2.json` pin the numbers.

## Structure (Discovery v7)

Shuffle used v7 before v8. v6 drew every scene from eight structures over six views and five paths; the app can now also play a Conversation and a Harmonograph, the Spokes view, harmony walks, a bass that changes the chord, Space & depth, Start and strike points. v7 keeps v6's builders and tables and draws those too, from its own seeded stream (`composeV7`), so no view, path or kind passes 15 % of shuffles.

- **v6's families,** unchanged in design: the same eight structures, legible start and whole-number returns. Spokes joins every voices family's view table (`v7Views`). On Spokes, copies are arms evenly round the centre by their spokes and start at g/G of a turn, as on Orbits; each voice strikes at the rim of its band, low notes near the centre.
- **Conversation** (about 10 %). Rings of one family (Counting, From five, Rich; Fibonacci at seven), 6–14 of them, whole turns a phrase, inside out. Primes are not drawn: coprime rings almost never agree inside the window, so a phrase would hold one or two notes. The Agreement is the one whose phrase holds nearest a drawn 10–22 notes (at least six). The Context length makes a conversation of three to twelve minutes. Temperature 20–70, Canons 0–3 (at most two where the voice says more than 18 notes a phrase), Ticks off, a phrase of 40, 48 or 60 s (one chord, so chords last 40 s or more), the spiral golden, else 120° or 144°. The phrase opens with every ring on the line: a full agreement.
- **Harmonograph** (about 10 %). One to four pens (four rarely: four pens strike about 2.2 times a second, three about 1.7), a ratio set, Figure turn (`detune`), a drawing period of 60–180 s (one chord), crossings or turns, the bass pen on four times in five, Symmetry 1, 2, 3 or 6 and a line fade.
- **Guards for the new kinds.** Both strike the chord's root and bed at each phrase or drawing, so a chord's own spacing is heard as a coincidence. Where some chord would put the bed muddy or rough over the root (`lowIntervalLimits`, `roughLimits`), the bed rests; the pad still holds the chord. A Conversation's bowl rings the root between C3 and B4 on the first and last chord of each conversation. The Context length is chosen, among those giving three to twelve minutes, so that every chord the bowl rings on has a clean root there; where no length does (voice.ts would fall back to C4), the bowl rests. It rests in about a third of Conversations (16 of 49 in the test seeds), the bed in about one scene of the new kinds in forty.
- **Harmony walks** (about 17 %). Hexatonic (PL) or Octatonic (RP) from the key's home chord, as triads, sevenths or ninths. The walk replaces the progression before the structure is built, so the clean ladder, the conductor (a whole number of walks a cycle) and a Halo's phrase are fitted to the walk's chords, and Scale follows chord (on every walk) lets melody voices, canons and pens follow each chord's own scale. The title keeps the bank progression's name for its mood (the walk starts from that progression's key and mode) and adds the walk. Never on patterns: a pattern's phrase is one line of chord steps, and over chords that leave the key it rubbed.
- **A bass that changes the chord** (about 45 % of voices scenes): the conducting bass is marked Changes chord, so the chords follow it if its speed is edited, and every bass voice takes Cycle arc or Meetings dynamics. The chord timing is unchanged.
- **Two points · both sides** (about 30 % of Pendulums and Strings scenes of one layer without View rhythm): strikes move to the two ends of the swing, the same two strikes a turn. The bass changes the chord there, so the chord still changes on its strikes, a quarter turn after the scene lines up.
- **Start Together** (about 40 % of single-layer rotations). Copies at even angles never all meet; they gather closest at the return, so Together starts as composed and Restart comes back to it. On octaves Together fell a moment before the return, arms not yet formed, so they are left as composed.
- **Space & depth** on every scene, drawn by mood (`v7Space`): Cathedral a large room (130–150 %) with shimmer, Ember close reflections in a small room, Tide and Night a slow chorus, Glass a bright shimmer.
- **Steering.** Mood and key steer as in v6 and may still give the new kinds. An arrangement, a notes range, a kit (Keep sound, Keep look) or Keep rhythm asks for voices or patterns. Keep sound reads a Conversation's parts or a Harmonograph's pens as register bands; Keep rhythm from a Conversation lends its rings, from a Harmonograph nothing. Keep rhythm and ranges outside 12–40 are built as v5 builds them, stored as v7.

The calm bar reads each scene over its whole run: a whole conversation, six drawings, the whole cycle and progression (up to an hour, shape layers together), a pattern's lap.

Measured over 500 seeds (`tests/discovery-v7.test.mjs`):
- Every scene meets the whole calm bar. Voices and patterns keep v6's 2 % pad-rub ceiling; a Conversation or Harmonograph, which strikes the chord's own bass under the pad, keeps the calm bar's own limit.
- Kinds: Orbits 12 %, Harmonograph 11 %, Pendulums 11 %, Spokes 11 %, Conversation 10 %, Strings 10 %, Ripples 8 %, Cascade 7 %, Star 5 %, Petals 4 %, Polygon 4 %, Pendulum path 3 %, Lissajous 2 %, Circle 2 %.
- Families: Patterns 18 %, Rotations 15 %, Harmonograph 11 %, Nested 10 %, Octaves 10 %, Conversation 10 %, Canon 7 %, Drone 7 %, Halo 6 %, Response 6 %.
- 477 distinct combinations of family, kind, structure, size, instruments and options; walks on 18 %.
- Strikes a second, mean by family: Patterns 0.53, Conversation 0.63, Halo 1.23, Harmonograph 1.42, Nested 1.54, Canon 1.62, Drone 1.67, Octaves 1.75, Rotations 1.77, Response 2.10.
- Sweeps as v6. A walk revoices the ladder at each chord, and two points strike a quarter turn from the line, so first-minute neighbour voices may fall to 0.7 there (walks worst 0.73; two points mean 0.84, worst 0.71). A Halo whose pattern keeps at least three phrases can sound past 30 notes, as v6's does (one v7 test seed at 31; up to 35 over 3,000 v6 seeds).
- Over 3,000 other seeds 7 scenes (0.2 %) miss a check: four Canons on Strings and two patterns, as in v6 (which misses 0.8 % of the same seeds), and one Conversation whose pedal chord rubs its root on 2.1 % of strikes (over the 2 % ceiling, inside the calm bar). Four pens strike about 2.2 times a second against 1.7 for three, so four are drawn rarely.

`tests/fixtures/discovery-v7.json` pins twenty v7 numbers, covering every family, a walk on voices, on a Conversation and on a Harmonograph, two points, Start Together, Spokes, the bass dynamics, a spiral, a resting bowl and steered requests.

## Bass voices

Options on any Individual-voices scene (Layers and Music; `tests/bass-voices.test.mjs`). Every field is optional and leaving it out sounds as before.

- **Add bass voice** appends a Bass voice on the chord's bass note (`bassNote: 'Chord root'`: the sustained bass's pitch, at Bass octave and Bass tuning), so the chords stay bass-led in any scene. Its turns make one strike last the scene's chord length, at least 40 s where the cycle allows. Every other voice keeps its timing, lane and note, ladder scenes included: a Chord root voice takes no rung.
- **Changes chord** (`changesChord`): each strike of the voice moves the progression on, so chord boundaries are its strike beats (`chordLeader`, `strikeWindow` in score.ts; `turnPoints` in rhythm.ts gives the places in a turn where it strikes, second passes included on retraced views). Audio, the chord readout, Next change and the pad bed all read `chordWindow`, so they agree. The slowest such voice leads. Music warns when its chords are shorter than the calm bar's 40 s.
- **Bass dynamics** (`bassDynamics`): Cycle arc (0.55 just after the voices meet, a raised cosine to 1 at their return) or Meetings (1 on a return, else 0.6–0.9 with the largest set of melody voices at one phase). A gain of at most 1 on Steady's velocity, so peaks never rise.
- **Bass voice octave** (`bassVoiceOctave`, −2 to +1): Bass voices only. Set, a note below A0 (MIDI 21) folds up an octave. The sustained bass keeps −1 to +1: Deep (−1) already reaches G0–F♯1. A Chord root voice sits with the sustained bass, so with Bass octave at Deep it is already in the lowest octave and lower settings play the same notes (Music says so). −3 is not offered: no bass voice in the presets or Shuffle sits high enough for it to differ from −2.
- Measured at −1 and −2 (opt-in): folding can put two bass voices on one note or a fifth under its root (Tidal Loom's D2/A2 pair becomes D1/A0 at −2), so the calm bar drops from 100 to 93–97 on Tidal Loom, Long Arc with a bass added, Many Voices and Deep Space (shared notes, low intervals), and to 89 on a v5 shuffle at −2. Original is unchanged.

Measured: Long Arc with a chord-changing bass added keeps every check (its 64-turn bass changes chord every 56 s, as before). Low Tide's slowest possible bass strikes twice a turn on Pendulums, so its chords last 32 s and the shortest-chord check flags it, as Music says. Over the same two chords its other checks match the scene on its own clock; the second chord, B♭, rubbed Low Tide's older melody against the pad (23 % bed rubs) either way, which the default one-cycle window never reaches.

## Chords by runs

Change chord → When a run comes home (`chordRuns`; `tests/chord-runs.test.mjs`) changes the chord as the slowest melody voice strikes for the nth time, by when every voice has played. It uses the strikes of `strikeWindow`, as Changes chord does, so every change is a whole number of turns and a seek lands on it. Repeating groups on Cycle count the last note of the last group, once a lap. The menu offers only counts that keep a chord between 40 s and 3 minutes, or one run where that is longer. A count that divides the slowest voice's strikes in a cycle also changes on every full alignment; any other comes back to it after a few cycles.

## Harmony walk

Music → Harmony walk (`src/engine/walk.ts`; `tests/walk.test.mjs`) writes a neo-Riemannian walk into the progression and custom chords, the data Write progression writes. P (C ↔ Cm), L (C ↔ Em) and R (C ↔ Am) each keep two notes and move one by a semitone or whole tone, and each undoes itself. Walks: Hexatonic (PLPLPL), Octatonic (RPRPRPRP), Every chord once (LR twelve times, all 24 major and minor triads) and a seeded Free walk (an even length of six or more, closed, never undoing the step before, the last step included).

- **Start:** the key's tonic triad when the scale has a perfect fifth and a major or minor third over the key; otherwise the relative chord (Diminished: the major triad on its minor third; Whole tone: the minor triad a major sixth up).
- **Voicing:** Write progression's `voiceLead`, so each change moves one voice by a step. Octatonic and Every chord once climb or sink a little every step; the first chord takes the inversion that keeps the whole walk nearest the home chord's register, and the return from the last chord to the first is the one larger move (Hexatonic and Free walk: one step; Octatonic: up to 11 semitones of motion in all; Every chord once: up to 34, every voice back by about an octave). In 4 of the 24 keys Every chord once instead re-centres one voice by an octave on the way, at most twice. Colour (Sevenths: maj7/m7; Ninths: maj9/m9) sits over the triad, never a semitone or minor ninth from a triad note, and leaves the triad's motion unchanged.
- **Bass:** the root of every chord (bass-led).
- **Melody: the scale follows the chord.** A walk leaves the key at once (Dm → D brings F♯). On Individual voices Apply walk turns on **Scale follows chord** (`scaleFollowsChord`): each custom chord brings its own scale (`chordMode`: Major on a chord with a major third, Minor on one with only a minor third, any other chord tone taking the place of the scale note in its role). Composed degrees read that scale on the chord's root, placed within a tritone of the key so the register holds, and a voice ladder takes its tensions from it, so every chord has as many clean rungs as the home chord. Melody shapes read it too: Scale steps and Pentatonic step through the chord's scale (or its pentatonic subset), and Chord arpeggio takes its tensions from it. The checker hears each strike in the same scale, so the calm-bar passes below rest on that change. Repeating groups play each custom chord's own tones and are not switched. Absent, nothing changes. Measured with a Hexatonic or Octatonic walk on Low Tide and Long Arc, every shape stays inside each chord's scale (outside harmony 0, against 34–45 % when the scale stays in the key) and rubs the pad no more than the same shape over the scene's own progression.
- **Timing:** the chord clock (Change chord) or a chord-changing bass voice. Walk timing → Fit to one cycle spreads the walk over one cycle (`chordSpan` 1/n) and warns when chords would be shorter than 40 s (24 chords in Low Tide's 64 s cycle last under 3 s).

Measured over one lap of the walk and at least one cycle (triads unless named):

| Walk | Low Tide | Long Arc |
| --- | --- | --- |
| Hexatonic, Octatonic | pass | pass |
| Every chord once | pass | 2 shared voices, order 0 at E and E minor |
| Free walk (scene seed) | pass | pass |
| Sevenths / Ninths | pass (its older open voicing: bed rubs 11–13 % / 23–25 %) | pass (Every chord once as above) |

Before Scale follows chord, Low Tide's composed degrees ran off the top of a three-note voicing (two voices on C8) and Long Arc's upper groups ran short on chords far from D minor (A♭m gave one rung for two voices). Long Arc's E and E minor still leave its two-voice low group one note above its E1 bass, as a written E does. Sevenths and ninths hold a semitone between octaves (a maj7 under the root, a ninth under a minor third), which Low Tide's older open voicing struck against the pad; its voice ladder, since 2026-12-23, passes.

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
- **Presets.** Every preset must pass a looser baseline: it sounds, it stays in key, it is not harsh (semitone share ≤ 20 %, roughness ≤ 1.1) and it is not frantic (≤ 8 strikes per second). Misses against the calm bar are recorded in `presetKnown` with the measured value and a comment naming the musical problem. Every preset's first sweep must also rise (Sweep pitch order); exceptions go in `sweepExceptions` with a reason (none today).
- **Shuffle v4, 200 seeds.** These are analysed over the whole cycle and progression.
  - They must meet the whole calm bar with no known issues and pad rubs of 2 % or less.
  - Individual-voice scenes must meet the sweep floors, line by line: neighbour voices of at least 0.75 on every seed and 0.85 on average in both windows, and stepwise of at least 0.35 on average and 0.2 on every seed.
  - v4 must be more ordered than v3 over ten minutes.
- **Register.** Every preset and every v4 seed keeps its melody within E2–C7, and only Bass-role voices go lower (from E1).
- **v4 scenes** (`tests/discovery-v4.test.mjs`):
  - 20–30 voices with rendered instruments
  - one note per voice within each group
  - at least 20 clean voices for every progression and key
  - patterns that never rub the pad
  - the wave rhythm and the swell
  - steering
  - the pinned numbers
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
