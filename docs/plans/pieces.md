# Pieces: slow piano music in Resonance

Status: first version built (2026-12-23), with twelve public-domain scores from the Mutopia Project ([sources](../pieces/SOURCES.md)). Code: `resonance-desktop/src/engine/piece.ts` (format, works, settings), `pieces.ts` (playback), `smf.ts` (MIDI files), `perform.ts` (live keys), `src/visualizers/pieces.ts` (views), `src/components/Pieces.tsx` (editor). Tests: `tests/pieces.test.mjs` and the Pieces tests in both browser suites. Registry: `PIECES*` blocks in [docs/FEATURES.md](../FEATURES.md).

## Vision

The user asked what it would mean to animate slow, intentional piano music in Resonance: Handel's Passacaglia (in Halvorsen's arrangement), Bach's Prelude in C, Satie's Gnossienne No. 1 and Gymnopédie No. 1, Chopin's Prelude in E minor and Waltz in A minor, and the first movement of the Moonlight Sonata. Three things could happen:

- play the piece and animate it;
- expand on it and take its ground somewhere new;
- play it live on a keyboard, with Pianoteq as the sound, while Resonance draws.

These pieces suit the studio because they are built like it. A passacaglia is a repeating ground with variations layered on top, and Bach's prelude is one figure repeated over a chord a bar. Satie rocks between two chords. In each, a fixed cycle sits under freer layers, which is what a Resonance polyrhythm is.

So Pieces is a fifth arrangement next to Conversation and Harmonograph. It uses the same rules:

- whole-number cycles that meet again;
- rising pitch from inside to outside;
- bass-led chords;
- everything computed from the beat alone, so a seek hears what playback does.

## The three paths

**Variations (generative).** One pass of the piece's score is the ground and the scene's cycle. Up to four variation voices sing over it:

- **Pitch.** Each voice takes one chord tone per chord, from the clean pool `chordPool` gives (clear of the pad and bass). Voice 1 is lowest, rising outward, spread over Variation register.
- **Rhythm.** Each voice strikes a whole number of times a pass, evenly spaced. *Variation rhythm* sets how many every two bars, lowest voice fastest: Gentle is 4, 3, 2, 1. So every voice strikes on the ground's downbeat, and they all meet there again: the ground's downbeat is the full alignment.
- **The variation arc.** The first statement is the ground alone. Then voices enter one by one and thin out again (1, 2, 3, 2, 1, 2, 3…), a slow breath like a passacaglia's build.
- **Per variation (seeded).**
  - *lift* (0–2) moves the voices up the chord ladder;
  - a third of later variations run twice as fast, the way baroque variations move from eighths to sixteenths;
  - *New variations* changes the seed. The ground never changes.

**Play (as written).** The score's notes alone, then again. Variation voices rest. This is the path for Prelude in C and for MIDI files.

**Perform (live).**
- **Input.** Keys from a MIDI keyboard (Mix → MIDI) are drawn on the stage in white. The MIDI link's existing sustain handling (CC 64) holds notes until the pedal lifts.
- **Accompaniment.** It decides whether the ground and its voices play under you while the transport plays.
- **Your playing.** "Sounds here" plays your keys with the Keyboard sound. "Silent" leaves the sound to another app, such as Pianoteq.
- **Recording.** *Record what I play* (Rhythm) keeps a take apart from the notes drawn on the stage, so their cap of 400 never cuts it. How it behaves is in [FEATURES.md](../FEATURES.md), PIECES-RECORD.
  - Playing is not moved to a grid. Seconds become beats at the steady tempo heard, so a take plays back as it was played. Its bars follow your playing only if you kept to that tempo, and chords are read a bar at a time, so Variations suit takes played with the ground.
  - A take becomes a MIDI file, and Keep opens that file, so a kept take and its export are the same notes. Transpose moves the scene and not your keys, so takes and chord names use the keys as played, and Keep turns Transpose off: otherwise the take would come back in another key. Notes struck within 50 ms count as one onset when a file's parts are told apart.
- **Chord names.** *Name held chords* (Visuals) names the notes sounding, the pedal's included, by exact match with the chord table (`heldName` in `chords.ts`). A sixth chord is named as the seventh chord it inverts (Dm7/F, not F6). A name waits until the keys are still for 0.15 s and changes at most every 0.45 s.
- **Loading.** A piece loads the MIDI engine as soon as it opens.

## Built-in works and presets

No note data was downloaded. Everything below was encoded from harmony that is common knowledge (progressions and figures are not copyrightable, and the composers died long ago). Each work is labelled **after**: it is not a faithful edition.

| Work | After | What is encoded | Preset |
| --- | --- | --- | --- |
| Ground in G minor | Handel, Passacaglia in G minor (Suite HWV 432); Halvorsen's duo uses the same ground | A ground of eight bars, a chord a bar: Gm, Cm, F, B♭, E♭, Cm, D, D7. The left hand plays the root on beats 1 and 3, and the third and fifth on 2 and 4. 46 BPM. | Ground in G Minor (3 voices) |
| Broken Chords in C | Bach, Prelude in C major, BWV 846 | Bars 1–8 as recalled, each a five-note chord broken 1-2-3-4-5-3-4-5 twice a bar (lowest note held half a bar, the second under it). 40 BPM. | Broken Chords in C (2 slow descant voices) |
| Prelude in C | Bach, BWV 846 | Bars 1–19 in the same figure, to the first cadence on C. 44 BPM, then again. | Prelude in C (Play) |
| Slow Waltz in D | Satie, Gymnopédie No. 1 | G major 7 and D major 7 in 3/4: bass on beat 1, a soft chord on beat 2 held through beat 3. Each chord holds two bars (Satie changes every bar). 60 BPM. | none: choose it under Piece |

### Public-domain scores, as written

Four more, from CC0 files read against a print, came on 2026-12-24 (Moonlight, Gnossienne No. 1, Waltz in A minor, Handel's Passacaille), and all sixteen are scenes under [Classical piano](../compositions/classical.md).

The Piece menu also listed twelve scores, at first, under **Public-domain scores, as written**. They were downloaded with the user's approval from the Mutopia Project (public domain, and one CC BY 3.0) and converted to note scores in `src/pieces/`; [docs/pieces/SOURCES.md](../pieces/SOURCES.md) lists each source, licence and typesetter:

- Satie: Gymnopédies 1–3;
- Bach: Prelude in C (all 35 bars);
- Chopin: Preludes Op. 28 Nos. 4, 6, 15 and 20;
- Schumann: Träumerei;
- Liszt: Consolation No. 3 (CC BY 3.0, credited);
- Beethoven: Pathétique Adagio cantabile;
- Tchaikovsky: January from The Seasons.

Each loads only when chosen, then lives in the scene like a MIDI file you open: it plays as written, at its own tempo, on the Score wheel a bar a turn. Its chords are read from its notes a bar at a time, so **Piece path: Variations** lets voices sing over it: the first time through as written, then with voices entering one by one. This works best over Satie and Bach, whose chords it reads exactly (Gmaj7/Dmaj7; C, Dm7/C, G7/B…). The Gnossiennes, Arietta, Field and Mendelssohn were not available on Mutopia under a licence we accept (they were missing, or CC BY-SA).

### The chord tables encoded (to check against a source)

**Ground in G minor.** Each bar is listed as bass, then the chord's upper notes (MIDI).

| Bar | Chord | Bass | Upper notes |
| --- | --- | --- | --- |
| 1 | Gm | G2 (43) | 55 58 62 |
| 2 | Cm | C3 (48) | 55 60 63 |
| 3 | F | F2 (41) | 57 60 65 |
| 4 | B♭ | B♭2 (46) | 58 62 65 |
| 5 | E♭ | E♭2 (39) | 55 58 63 |
| 6 | Cm | C3 (48) | 55 60 63 |
| 7 | D | D2 (38) | 57 62 66 |
| 8 | D7 | D2 (38) | 57 60 66 |

The real ground moves two chords a bar, and its sixth chord may be A diminished rather than C minor; check an edition. It was slowed to a chord a bar for two reasons:

- the calm bar's baseline needs chords of at least five seconds;
- the slow pace lets the variations breathe.

**BWV 846, bars 1–19.** These are the five notes of each bar, lowest first (MIDI), as remembered:

- 1 C: 60 64 67 72 76
- 2 Dm7/C: 60 62 69 74 77
- 3 G7/B: 59 62 67 74 77
- 4 C: 60 64 67 72 76
- 5 Am/C: 60 64 69 76 81
- 6 D7/C: 60 62 66 69 74
- 7 G/B: 59 62 67 74 79
- 8 Cmaj7/B: 59 60 64 67 72
- 9 Am7: 57 60 64 67 72
- 10 D7: 50 57 62 66 72
- 11 G: 55 59 62 67 71
- 12 C♯dim7/G: 55 58 64 67 73
- 13 Dm/F: 53 57 62 69 74
- 14 Bdim7/F: 53 56 62 65 71
- 15 C/E: 52 55 60 67 72
- 16 Fmaj7/E: 52 53 57 60 65
- 17 Dm7: 50 53 57 60 65
- 18 G7: 43 50 55 59 65
- 19 C: 48 52 55 60 64

These were recalled before any download. After the user approved downloads, all 19 bars were checked against the Mutopia Project's public-domain edition: they match note for note, and the figure matches too (a test keeps them matching). Editions differ later on: some (after Schwencke) add a bar between 22 and 23. Bars 1–19 come before it, so the count here does not depend on the edition.

**Gymnopédie No. 1 (after).** The encoded chords are G2 with B3 D4 F♯4, and D2 with A3 C♯4 F♯4. They match the Mutopia edition's opening bars.

## The note score, version 1

`PieceScore` in `piece.ts`:

```
{ v: 1,
  title, after, fidelity: 'after' | 'as written' | 'your file',
  meter: [beats, unit],             // e.g. [3, 4]
  tempo: [[beat, bpm], …],          // a tempo map; the first entry is at beat 0
  length,                           // beats in one pass
  notes: [[beat, length, midi, velocity 1–127, part 0 bass | 1 inner | 2 melody], …],
  chords?: [{b, root, tones, label, bass?}, …] }   // a Voicing from beat b on
```

- **Tempo.** The scheduler runs at one BPM, so the tempo map is baked into steady beats at the first tempo (`pieceBaked`). The scene's tempo then scales the whole piece.
- **Note length.** A written length becomes the strike's gate. The Mixer and MIDI out hold a note for about attack + release × gate ÷ 2, so MIDI out sends notes of their written length (`pieceGate`, tested).
- **Chords.** They become the scene's progression and custom chords, one slot a chord. The soft pad and the variation voices follow them, and Music → Chords can edit them; the written notes stay as written.
- **Phrasing.** `phrased` in `pieces.ts`: a work's `phrases` (bar numbers, or every four bars) set where each swell begins. Velocities follow an arch, and `phraseClock` eases the last bar while the others give way, so each phrase and the pass keep their beats.
- **Pedal.** `pedal` in the score is a list of [down, up] beats (a file's or a take's). `piecePedal` gives the spans in use, from the file or the harmony, and how long each note rings.
- **Built-in works.** A scene stores a built-in work by id (`work`). The Ground in G Minor preset is pinned by a fixture (`tests/fixtures/ground-in-g-minor.json`), and the musicality test holds every piece preset to the calm bar. A change to a work's notes is deliberate: a new id, or a recorded change in REGRESSION.md.
- **Imported files.** They are embedded in the scene (`file`, `fileName`) and validated with key whitelists and caps: 20000 notes, 20000 beats, 512 tempo changes. A shared link carries the file when it fits: short scores such as the Gymnopédies do, and longer ones (the Pathétique Adagio, Chopin's No. 15) go by backup file, as any large scene does.

### MIDI files

`smf.ts` reads type 0 and 1 standard MIDI files locally. Nothing is uploaded or fetched.

- **Kept.** Notes, velocities, the tempo map (120 BPM before the first tempo event) and the first time signature.
- **Sustain pedal.** Notes keep the length the fingers held them, and the pedal's spans are kept beside them (**Pedal: As played**). A file opened before this has longer notes and no spans, and plays as it did.
- **Parts.** With two or more note tracks, the lowest-sounding track is the left hand: below F3 it is the bass, the rest inner voices. The other tracks are the melody. A single track splits at C3 and C4.
- **Not read.** SMPTE time and type 2 files. Each gives a plain message.

## The views

All six draw from (score, beat) alone. Keys played live are drawn in white on each.

- **Lake** (the built-in pieces): `visualizers/lake.ts`. [FEATURES.md](../FEATURES.md) says what it draws.
  - What is coming is bright, saturated and above; what sounds is white and on the water; what is past is a dim hill. The three never share a colour, a place or a shape.
  - `lakePoint` is the one projection and `lakeEye` the one camera. The plane the notes land on is the screen, so the places never move.
  - A second look, a loom of threads with the past as cloth, was drawn and compared. Its past looked like leftovers beside the notes, so it was left out.
- **Score wheel** (a piece saved with no view): a spiral piano roll.
  - One turn is one ground, or one bar of a piece played as written.
  - Pitch is the radius, low inside (Pitch layout can flip it).
  - Notes are arcs that brighten as they sound, then sink slowly inward (0.8 a turn). The repetitions stack inside one another like tree rings, and Rings shown sets how many stay.
  - The rest of the current turn waits ahead of the gold hand as a faint ghost of the score.
  - A gold ring opens at each ground's downbeat.
- **Ground clock**: the circle of fifths.
  - The bass is a gold hand stepping chord to chord, and the ground's path is drawn round the circle. The passacaglia's descending fifths walk round it.
  - Each variation voice is a ring with its strikes marked and a dot that goes round once a ground, so all of them meet at the top at each downbeat.
- **Timeline**: a piano roll moving past a gold playhead, with each ground's downbeat as a gold line.
- **Plate** and **Seeds**: the Individual-voices drawers, given the piece's notes as strikes (`piecePlate`, `pieceSeeds`). [FEATURES.md](../FEATURES.md) says how each reads a piece.

**Orrery** is left out on purpose. Its figures need planets that turn steadily, a whole number of times a cycle. A piece played as written has no such turns. In Variations the voices do, but which voices sing changes at each ground, so no figure builds up, and neighbouring counts (4:3, 3:2, 6:4) weave only a single petal. The Ground clock already draws those cycles.

Screenshots from the first build: Ground in G Minor on the Score wheel and on the Ground clock, Broken Chords in C, and Prelude in C. Render your own with `npm run screenshots` once a shot is added, or open the presets.

## Pianoteq, a DAW, or the IAC Driver (macOS)

A web page cannot host VST or AU plugins. Route MIDI to the plugin's host instead.

1. Open **Audio MIDI Setup** → Window → Show MIDI Studio. Double-click **IAC Driver**, tick *Device is online*, and keep *Bus 1*.
2. In **Pianoteq** (standalone), open Preferences → Devices and enable **IAC Driver Bus 1** as a MIDI input. In a DAW, give a Pianoteq track the IAC bus as its input and arm it.
3. In Resonance, open **Mix → MIDI** and press Connect MIDI. Set **MIDI output** to IAC Driver Bus 1 and **Note routing** to MIDI only (or Both).
4. The piece's notes (and variation voices) now play in Pianoteq. **MIDI channels: By group** puts each part (bass, inner, melody, voices) on its own channel, if you want a different instrument for the variation voices.
5. **To perform:** let Pianoteq listen to your keyboard directly, and in the Pieces editor set **Your playing** to *Silent*. Resonance still listens to the keyboard and draws every key; Pianoteq makes the sound. Leave **MIDI input** on your keyboard, not on the IAC bus, so sent notes do not come back as played ones. Resonance already leaves the output port out of All inputs.

## Calm bar

`docs/musicality.md` applies. The three presets pass every check over seven minutes except **chordMin**:

- Ground in G Minor: 5.2 s
- Broken Chords in C: 6 s
- Prelude in C: 5.5 s

These are the works' own chord-a-bar harmony, recorded as known misses in `tests/musicality.test.mjs`. The calm bar is not loosened.

The written notes of a piece have no fixed lanes. Each pitch of the bass, inner voices and melody counts as its own lane, as in a Conversation. The variation voices are checked as a group: one pitch per voice per chord, rising, no duplicates. Slowing the works to 40–46 BPM keeps them under three strikes a second.

## Downloads (done) and what still needs the user

- **Done, with the user's approval (2026-12-23).** Twelve scores were taken from the Mutopia Project (see above and [SOURCES.md](../pieces/SOURCES.md)). Only Public Domain and CC BY files were used; CC BY-SA and non-commercial files were skipped. The raw MIDI files stayed outside the repository; only the converted scores are committed.
- **IMSLP.** Not used. Its scans could check our Handel ground against Suite HWV 432, but its MIDI files are often user-made and copyrighted.
- **Halvorsen.** His Passacaglia (1897) is public domain in the US and in life+70 countries (he died in 1935). Modern editions and recordings may not be. Only the ground is used here.
- **Keyboard check.** Recording and chord names are tested with simulated MIDI only. On the real keyboard, check:
  - the timing of a kept take against what you played, with and without the ground;
  - long pedal passages: note lengths, and whether names under the pedal help;
  - whether 0.15 s feels right for chords you roll;
  - an exported take in Pianoteq or a DAW.
- **Pianoteq check.** Run the IAC route above on the user's Mac. Confirm the notes and their lengths, and that legato with no pedal sounds right.

## Plugins in the browser: Web Audio Modules and WebCLAP

Native VST and AU plugins such as Pianoteq are compiled for the operating system, so a web page cannot load them. MIDI out to a host (above) is today's route, and it stays. Instruments can also be built for the browser itself:

- **[Web Audio Modules 2.0](https://www.webaudiomodules.com/)** (WAM) is an open standard for audio plugins that run in a web page: an `AudioWorklet` processor with a GUI, parameters and MIDI-like events, loaded from a URL as an ES module. Several open-source synths and effects are published as WAMs, and browser DAWs host them.
- **WebCLAP** is a newer effort to run CLAP plugins compiled to WebAssembly in a browser host. Open-source synths that build for CLAP (Surge XT, for example) are the likeliest candidates.

### How Resonance could host them (future)

1. **A plugin slot per part.** A part's instrument could be "Plugin…" as well as a built-in sound or one of your sounds. The Mixer routes that part's strikes to the plugin as note on/off events (with velocity and the written length, which pieces already carry) instead of rendering its own notes. The plugin's output joins the mix before the room.
2. **Loading.** A WAM loads from a URL the user gives (or a short list the user approves), into its own AudioWorklet. This is untrusted code: run it only on the user's request, from origins they choose, and never from a link inside a shared scene without asking.
3. **State.** The plugin's URL and its parameter state are saved in the scene, optional and ignored by older versions, so saved scenes keep loading. A scene whose plugin cannot load falls back to the part's built-in sound.
4. **Timing.** Strikes are scheduled on the audio clock as now. WAM events take sample-accurate times, so the piece's timing carries over.
5. **First step.** One WAM piano or synth in one part of a piece, behind a Mix → Plugins panel. Measure the CPU on a phone before going further.

None of this replaces MIDI out. Pianoteq, Logic or Bitwig stay the way to use the user's own instruments.

## Left for later

- **Pieces in Layers.** The Layers panel names a piece's layer ("Pieces · 3 variation voices") and lists its parts (Bass, Inner, Melody and the voices that sing) as child rows with solo and mute. The Instrument usage line, Every sound in this scene and Use as instrument read and write each part's own sound.
- **More works:**
  - Chopin's E minor prelude: left-hand chords that move one note at a time. A voice-leading lattice view would suit it.
  - Halvorsen's own Passacaglia, if a clean score turns up.
- **Perform extras:** an optional score-follow mode that advances the ground with you.
- **Finer chord reading.** Chords are now read from a score's notes a bar at a time (`inferChords` in smf.ts), so Variations can sing over Satie, Bach or a MIDI file. They match Bach's and Satie's harmony exactly, but a chromatic Chopin prelude changes chords inside a bar, so voices over it rub more. Reading half bars, or following the bass, would help.
- **Discovery.** Pieces is not in Shuffle, Randomize or Discovery v7, so every discovery number still recalls exactly. A future Discovery v8 could add it.
