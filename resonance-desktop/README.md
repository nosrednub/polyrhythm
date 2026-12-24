# Resonance · Harmonic Orbits

The detailed user guide and source map for the studio. The [repository README](../README.md) is the short tour with screenshots; [CHANGELOG.md](../CHANGELOG.md) lists what is new; [docs/FEATURES.md](../docs/FEATURES.md) lists every control and the tests that protect it.

**Live site:** https://nosrednub.com/resonance/ (portable player: https://nosrednub.com/resonance/player.html).

Version 0.10.0 added shape layers, custom paths, editable chord voicings, the pattern builder, interactive 3D, two-way transport speed, bass-linked background motion, reproducible discoveries and backup files. Everything since is unreleased and listed in [CHANGELOG.md](../CHANGELOG.md). [ROADMAP.md](ROADMAP.md) owns the full product scope; [HANDOFF.md](HANDOFF.md) records verification and next actions.

## How it works

Imagine a set of planets orbiting a centre. One makes 5 turns in two minutes, another 7, another 11. Each plays a note when it passes the top. At the start they all sound together. Then they separate, and you hear patterns form as pairs and groups line up and drift apart again. At the end of the cycle every voice has completed a whole number of turns, so they all meet again exactly. The app calculates these reunions precisely and shows countdowns to the next full alignment and the next partial one.

That is the core idea, and the rest of the app builds on it. Voices can be orbits, pendulums, vibrating strings, ripples, falling drops, Lissajous figures, spokes or a singing plate; rings can hold a Conversation, and pens on pendulums a Harmonograph. Notes come from a key and scale, follow a chord progression, and sit in order on the stage: low notes inside, high notes outside, like a pendulum wave. In every built-in scene and every new shuffle, the first time a group lines up its notes sweep upward from inside to outside. They are played by instruments synthesized in the browser over a sustained bass and chord pad. The timing runs on the Web Audio clock, so what you see and what you hear stay together.

## Try these first

These work the same on a phone: the tabs are in the dock at the bottom, the scene list is under **Scene**, and Shuffle, New scene, Night mode and the other header tools are under **⋯**.

1. **Feel.** Choose Still Water and press Play. Turn the six dials in Feel, then tap the **Tide** mood. Each drag or tap is one undo step.
2. **Shuffle.** Press **Shuffle** for a calm new scene (Discovery v8). Press **▾** beside it to choose a mood, then **More like this**. **←** goes back.
3. **New scene.** Press **New scene** and make a scene in six steps, from how it moves to colour and light. **Finish** keeps it; **Cancel** returns.
4. **A singing plate.** Choose **Singing Sand**. Sand runs to the lines of each pattern struck, and the plate blooms when all seventeen voices meet. Then choose **Sunflower** and watch the voices grow a sunflower head, a seed a strike, and **Mandala**, where a chain of arms draws an eight-fold figure that closes as the voices meet.
5. **A conversation.** Choose **Between the Words**. In Rhythm raise **Agreement** for fewer, stronger notes.
6. **A harmonograph.** Choose **Pendulum Garden** and follow one pen's line. In Visuals try **Symmetry**.
7. **Listen before choosing.** In Music press **▶** beside Instrument and move through the list to hear each sound. **Every sound in this scene**, below it, re-voices every part.
8. **Make a sound.** Open **Sound designer** in Music, turn **Brightness** and **Ring time**, play the keyboard and save it. It joins every instrument menu.
9. **Layers.** Recall Discovery 14184 (v6) in Library. Its two shape layers are listed under **Layers** on the left, each with an eye, a speaker, Solo and a lock. Pick Halo, open **Mix** and turn **Effects send** down: only Halo gets drier.
10. **Share.** Edit any scene and press **Share**: the link opens it, edits included, in any browser.

The **Guide** in the header walks through these in seventeen short steps; each step opens the controls it names, with its own words for Repeating groups, a Conversation, a Harmonograph and phones.

## Find a tool and the Guide

Press **/** or click **Find a tool**. Try **fine drift**, **octagon**, **camera** or **bass**. Use the arrow keys and Enter to jump to a result. If the option requires another arrangement or setting, or its button is unavailable, a note says what to do first: in the editor, or under the header on a phone. Search leaves the music unchanged. It also finds **Save as preset**, **Favorite** and **Export backup**.

The long tabs (Rhythm, Parts, Music, Mix, Visuals) open with a **Jump to** row: what the tab edits (Whole scene, or the voices or groups of this shape) and a link to each section. On a phone it is one line that scrolls sideways. The settings used most stand first; the rest are folded under lines such as **More rhythm** or **Echo & space**, which name what is inside and stay as you leave them. How entries map to controls, and how to add one, is in [docs/FEATURES.md](../docs/FEATURES.md#find-a-tool).

## Scenes and arrangements

The studio has forty-six built-in scenes under **Composition** (top left; the Scene panel on phones). Every scene is one of five arrangements, chosen on the left: **Individual voices** (fifteen views), **Repeating groups** (eight paths), **Conversation** (the Iris tile), **Harmonograph** (the Rosette tile) and **Pieces** (the Wheel tile).

Choose a composition on the left. Click a shape to open its Visuals controls. For individual voices, the trigger editor is in Rhythm, under Strike points, and a button in Visuals goes there. For repeating groups, use Visuals to set travel and camera, Rhythm to shape the phrase and Music to choose the chord cue. Click an arrangement heading to return to its last shape without leaving the current editor.

Choose **Individual voices** for independent rhythms and triggers or **Repeating groups** for copies of a phrase. Switch back at any time within the same scene: each arrangement keeps its own edits, and they share instruments, progression, mix, speed and palette. A Conversation, a Harmonograph and a piece have their own controls in the same tabs.

| Tab | Individual voices | Repeating groups |
| --- | --- | --- |
| Feel | Six dials and moods over the whole scene | Same dials; Density rests whole groups |
| Rhythm | Turns, triggers, duration, swing | Groups, copies, notes, spacing, drift |
| Parts | Instruments, solo, steps, timing | Instruments, solo, mute, volume and pan per group |
| Music | Key, melody, chords and bass | Key, chords, change cues and bass |
| Mix | Levels, air, ducking, effects, and Space & depth (Chorus, Reflections, Shimmer) | Same controls |
| Visuals | Fifteen views and how they look | Five paths, travel and 3D camera |

- **A conversation.** Choose **Between the Words** and press Play. The header counts the notes said. In Rhythm raise **Agreement** for fewer, stronger notes; in Music raise **Temperature** for a more adventurous voice, or **Canons** for echoes. Its rings turn at whole-number speeds round a vertical line. The voice sings only where enough rings cross the line together (**Agreement**), chosen by a seeded voice-leading draw (**Temperature**), with up to four **Canons**. A conversation lasts a set number of notes (**Context length**), then a singing bowl, a silence and the next one. Visuals draws each note as a seed on a spiral (**Spiral angle**), with **Attention threads** and the **Lattice** of chords behind.
- **A harmonograph.** Choose **Pendulum Garden** and press Play. Follow one pen's line: it rings its low note where it crosses the vertical line and its high note at the horizontal one. In Visuals try Line fade **Whole drawing** or **Symmetry**.
- **A singing plate.** Choose **Singing Sand** and press Play. Each wheel plays as it touches the plate, and the sand runs to the lines of the pattern it rings: low notes draw simple figures, high notes intricate ones. Every four minutes all seventeen meet and the plate blooms. Try **Plate** in View with any scene.
- **A sunflower.** Choose **Sunflower** and press Play. Its twelve voices turn on every Fibonacci number from 3 to 89 and four Lucas numbers between them. Each strike drops a seed a golden angle (137.5°) round from the last, low notes near the centre, high notes near the rim, so a sunflower head fills in over four minutes. When all twelve meet the head is whole and blooms, then breathes out and starts again. Try **Seeds** in View with any scene.
- **A piece.** Choose **Ground in G Minor** and press Play. The first statement is the ground alone, after Handel's Passacaglia; then voices enter one by one, a chord tone each, and all meet again at each ground's downbeat. On the **Lake** each note is a light coming down to its place on the water, and the hills behind are the bars played so far; **Piece view** has five more looks, the Score wheel among them. In Music, **Pedal** lets each chord ring until the next and **Phrasing** shapes the lines. In Rhythm, **Piece path** chooses Variations, **Play as written** or **Perform** from a MIDI keyboard, and **Open MIDI file** plays a file from your device. **Record what I play** records your keyboard; keep the take as the piece or export it as a MIDI file. In Music, **Your playing: Silent** leaves your keyboard's sound to Pianoteq. Design notes and the Pianoteq setup: [docs/plans/pieces.md](../docs/plans/pieces.md).
- **Epicycles.** Choose **Rose Window** or **Mandala** and press Play. Each voice is an arm pinned to the tip of the one inside it, the bass longest at the centre, and plays as its arm points straight up. The last arm's tip draws a figure, and because every voice turns a whole number of times a cycle the figure closes exactly as the voices come home together. Arm spin and Arm lengths (Visuals, under View) fold it into stars and petals or make it bolder. **Whole figure** shows the coming figure faintly from the start, for the pen to trace.
- **An orrery.** Choose **Venus Rose** and press Play. Each voice is a planet on its own orbit, sized by Kepler's law. Faint lines join Earth to the voices inside it, Venus and Mercury among them, as they move, and over four minutes they weave a five-petal rose; each time Venus and Earth line up with the Sun the bass strikes, the chord changes and a point of the pentagram lights. In Visuals try **Weave** All pairs, or choose **Resonant Chain** for the seven planets of TRAPPIST-1. Try **Orrery** in View with any scene.
- **Farey.** Choose **Mediant** and press Play. The hand goes round once in 160 seconds, and each strike lights the circle of its fraction. In Rhythm, **Voices per fraction** All lets every voice that meets play. Try **Farey** in View with any scene; **Long Arc** makes a fine lace.
- **Ringing.** Choose **Evensong** and press Play. Eight bells ring a new order every four seconds or so, and the braid shows each bell's path until it closes at the top. In Rhythm, try **Method** Plain hunt. For any other scene choose **Ringing** in View, View rhythm in Note trigger, then **Ring together**.
- **Moiré.** Choose **Silk** and press Play. Each voice turns a fine ring grating as it circles. Where two overlap, their interference draws a fan of soft rays that opens as the voices drift apart and closes as they meet; Silk's gratings are two or three turns apart, so the fans swell and clear slowly over its four minutes. Choose **Rosette** for spoke gratings that swirl into arcs, and in Visuals try **Grating** Rings. Try **Moiré** in View with any scene.
- **Billiards.** Choose **Corner to Corner** and press Play. Ten balls leave the top corner together, each on its own table, and play each cushion they meet: two against three, at ten speeds. In Visuals or Rhythm, **Slope** changes the cross-rhythm. **Carom** is slower, at 3:4 and 2:5.
- **A breath.** Choose Many Voices, One Breath: 48 voices on Spokes, six arms of one pendulum wave round the centre. In Visuals turn on **Chains** to thread each group on one line, or set Pitch layout to **Speed order**.

## Shuffle, Randomize and New scene

### Shuffle options

Press the **▾** next to Shuffle. Choose a **Mood** (Any, Dawn, Night, Tide, Glass, Ember or Cathedral), an **Arrangement** (Voices · own speeds or Patterns · repeated phrase) and a **Notes** range, and press **Shuffle now**. **Keep key**, **Keep sound**, **Keep look** and **Keep rhythm** carry parts of the open scene into the next one. **More like this** keeps the mood, arrangement, key and size with a new number. To stack a lighter shuffle on this scene as a shape layer, in the same key and chords, use **Shuffled shape** in Layers → Add shape; Undo removes it. **←** and **→** step through the last 30 scenes you opened, edits included. The options are kept in this browser and stored on each new scene, so Library recalls its number with them.

### Shuffle · Discovery v8

Every voice has a note of its own, under every chord, so nothing repeats inside an arpeggio. A shuffle is one of fifteen kinds:
- **Wave:** one line of voices that climbs the whole register after each reunion.
- **Arms:** the same line cut into two to five arms.
- **Two paces:** the low voices run half as fast again as the high ones.
- **Octaves:** two or three bands at whole multiples of one speed, each in its own register.
- **Nested:** a wide low wave that lines up two or three times a cycle, under a close one.
- **Drone:** two or three slow low voices under a wave.
- **Duet:** a low wave, and a high one above it on another view.
- **Canon:** three parts run one figure, each higher and slower than the last.
- **Response:** a second part starts on the other side and lines up half a cycle later.
- **Halo:** a slow phrase of upper notes round a small wave.
- **Rounds:** two phrases, one inside the other, at two paces.
- **Choir:** a phrase of 8 to 20 notes, each sung by two to four copies that slowly part and meet again.
- **Choir and wave:** a choir round a small wave.
- **Conversation** and **Harmonograph,** as in v7, with a low wave of voices under them and often a high one over them.

Scenes hold 12 to 48 notes (Shuffle options go up to 88). Most scenes move (**Motion**), have a **Backdrop** and mark their chord changes with **Chord swell**, and about one in five plays **Grand Piano**. The bass still conducts, and the figure returns exactly. The name tells you the progression, for example *Discovery 1234 · Clear Water Lens*. Library → Recent discoveries keeps your last twenty.

Low keys and some progressions hold fewer clear notes, so a large range may give fewer voices than you asked for. A Voices range starting above 27 is built the v5 way, and its waves share notes.

### Discovery v7 (shuffles before v8)

v7 keeps all of v6 (below) and adds:
- **Conversation** scenes (about a tenth): 6–14 rings of one family turning whole times a phrase, the voice singing where enough rings agree (the agreement chosen for 10–22 notes a phrase), Temperature 20–70, up to three canons, Ticks off, a golden, 120° or 144° spiral.
- **Harmonograph** scenes (about a tenth): one to four pens on a ratio set, a figure turn, crossings or turns, the bass pen, symmetry and a line fade; each drawing is one chord.
- **Spokes** in every voices family.
- **Harmony walks**, Hexatonic or Octatonic, on about a sixth of scenes: the clean ladder and the conducting bass are built on the walk's chords, and melody voices follow each chord's own scale.
- **Bass voices that change the chord**, swelling over the cycle (Cycle arc) or at the meetings.
- **Space & depth** drawn for the mood: a wide, shimmering room for Cathedral, close reflections for Ember.
- **Start Together** on rotations, and **Two points · both sides** on Pendulums and Strings, where the chord follows the bass to the ends of the swing.

No view, path or kind passes 15 % of shuffles. Mood and key may still give a Conversation or Harmonograph; an arrangement, a notes range, Keep sound, look or rhythm ask for voices or patterns.

Each scene has 20 to 30 notes by default (Shuffle options go up to 88). It starts as one line or as evenly spaced arms and returns there exactly. Bands run from low register inside to high outside, each in one instrument chosen for the mood. The slowest, deepest bass conducts: the chord changes on its strikes. Every scene is built on an original chord progression in one of six moods (Dawn, Night, Tide, Glass, Ember, Cathedral), transposed to a random key. The notes form a clean ladder that never rubs against the pad and keep the melody between E2 and C7. The name tells you the progression, for example *Discovery 1234 · Lamplighter*. Library → Recent discoveries keeps your last twenty.

### Discovery v6 (shuffles before v7)

Each v6 shuffle drew one of eight structures, then a view or path for it (every view but Spokes, every path). No single one passed a fifth of shuffles.
- **Rotations:** copies of one wave set out as evenly spaced arms, or as a mirrored fan on Pendulums and Strings.
- **Octaves:** waves at 2, 3 or 4 times the speed, which line up that many times a cycle.
- **Drone:** two or three low voices on the chord clock's own polyrhythm, under waves.
- **Nested:** an inner wave spaced wider, lining up two or three times a cycle, inside an outer one.
- **Canon:** a second shape layer plays the scene's waves at half speed on another view.
- **Response:** a second layer starts opposite the scene's line and lines up half a cycle later.
- **Patterns:** Repeating groups whose corners fit the phrases, some in 3D.
- **Halo:** a scene drawn small inside a slow pattern.

Every scene starts as one line or as evenly spaced arms and returns there exactly. Low notes sit inside and high notes outside, and the deep bass changes the chord on its strikes. Some scenes use View rhythm, Copies share rings or Chains. A Notes range outside 12–40, and Keep rhythm, build the v5 way. Library → Version keeps v5 and older numbers recalling exactly.

### Discovery v5 and v4 (recall only)

Each shuffle has 20 to 30 voices by default (the Notes range in Shuffle options goes up to 88) and is built from one pendulum wave: a run of consecutive speeds, played by two or more bands of voices that are copies of it, rotated to start as evenly spaced, symmetric arms (Night, Tide, Cathedral; mirrored about the strike line on swinging views) or twice as fast, a rhythmic octave (Dawn, Glass, Ember). Bands run from low register inside to high outside, and after the voices line up each band sweeps upward from inside to outside. The slowest, deepest bass conducts: the chord changes on each of its strikes, and the bass sounds the new chord. Every built-in preset's first sweep rises the same way. The cycle is long, so the figure drifts in and out of sync slowly; larger scenes get slower voices rather than busier ones. Notes stay on v4's clean ladder. Library → Version keeps v4, v3, v2 and v1 numbers recalling exactly as before.

Discovery v4 (recall only): each shuffle has 20–30 voices in layered groups over one clean note ladder: a bass, a slow low band, an arpeggio wave on chord tones and stepwise waves in the middle and high registers, each group in one rendered instrument chosen for the mood. The ladder keeps every note clear of the pad and bass (no semitone or minor-ninth rubs), the melody stays between E2 and C7 (bass from E1), and turn counts are spaced so pendulum-wave sweeps run audibly voice by voice. Notes can repeat across groups but never within one. Library → Version keeps v3, v2 and v1 numbers recalling exactly as before.

### Randomize · random v2

Press **Randomize** beside Shuffle (or **Shift+D**). A scene is drawn by chance, and the status says *Random: drawn by chance*. Master volume stays where it was. Press it again, Shuffle, or adjust what you hear; **←** returns to the scene before. The Keep toggles in Shuffle options apply. Share sends `?r=<number>&rv=2`, which rebuilds the same scene anywhere.

Randomize draws from a wider range than Shuffle: any scale, any view or path, most instruments and any palette. A scene is one set of voices, a phrase whose copies part, two phrases at two paces, or two lines of voices. Every voice has a note of its own, and there are 12 to 72 voices or notes (up to 48 on a phone). Strikes stay near the calm bar and chords last 42 seconds or more in nearly every scene.

#### Random v1 (before 2026-12-23)

Its links (`rv=1`) and numbers open exactly as before; type *Random 123456 r1* into Open discovery. It drew every setting with no calm bar, and voices could share notes. Each tab's choices are drawn evenly over what its controls offer: the arrangement half and half, then each view (Individual voices) or path (Repeating groups) evenly. Sizes and times are drawn evenly by ratio (as many from 8 to 80 as from 80 to 800): voice count 2 up to the device cap, cycle 8 s to an hour, lap 8–600 s, attack and release. Turns are whole numbers in one of four shapes (a run, any numbers, harmonics, one speed) sized by a density of 0.3–24 strikes a second; a draw busier than about 40 strikes a second stretches its cycle, then thins its turns. Angular coincidence and Path intersections are drawn with at most 32 voices. A long cycle keeps at most about 8,000 turns, so the Rhythm tab stays quick; a draw under 0.3 strikes a second plays on a shorter cycle, and a pattern's first note comes within 12 s, so every scene sounds in its first minute. Added shapes are held to 10 strikes a second each as they play. Levels stay in bands: Struck notes 90–180%, Ambience and Effects 20–80%, voices and groups 40–100%, shapes 40–90%. Mute, solo, hidden and Master volume are never drawn. A quarter of scenes add one or two shapes, which share the voice cap. Each part of a scene draws from its own seeded stream, so keeping one part (Keep rhythm, say) leaves the others as the plain number draws them. The version (`rv`) and the stored options (`randomOptions`: the phone's voice cap and any kept key, sound, look or rhythm) rebuild the scene; a change to the generator must be a new version.

### New scene

Press **New scene** beside Shuffle. Six steps take the editor panel while the stage keeps playing: how it moves (a view, Plate included, a path, Iris, Rosette, or Wheel for a piece; from a Plate scene it starts on Plate), voices and symmetry (groups as arms, a mirrored pair or octave copies), how they meet (Calm, Lively or Long journey, Start, strike points), harmony (key, mood, a progression or a Harmony walk, a bass that changes the chords), sounds (▶ plays each family) and colour and light. Each choice changes the scene at once and is one Undo step; **Skip** leaves a step to chance; the badge says Calm or Lively. **Finish** keeps it as a normal scene with every tab editable; **Cancel** returns to the scene you had.

## Sound

### Feel

**Richer**, at the top, adds one level of notes a press and says what comes next; **Simpler** takes the last one away.

Feel is the first tab. Choose Still Water and press Play. Turn **Pace**, **Density**, **Depth**, **Space**, **Warmth** and **Drift**; the line under each dial says what it set (for example "2× speed · cycle 00:24" or "3 of 8 voices"). Tap the **Tide** mood: Depth, Space and Warmth move together and the panel says "Feels like Tide". **Sleep** only moves toward calm. Each drag or tap is one undo step. A dial that can do nothing says what it needs (Density with a soloed voice offers Clear solos).

Six dials, each 0–100, over the main layer and the whole mix. **Pace** sets the speed (every voice keeps its exact meetings). **Density** sets how many parts play: the highest, fastest voices or groups rest first and the bass stays; with voices it is the same setting as Orbital voices. **Depth** sets the body underneath (Resonance bloom, bass and pad; near the top the bass drops an octave). **Space** sets reverb and echoes. **Warmth** gives softer note starts, longer tails and darker echoes, and reaches every shape layer. **Drift** loosens notes slightly in time (voices) or spreads phrases apart (patterns); pitches never change. Mood chips set Depth, Space and Warmth in one tap. The Shuffle moods choose a progression for the next shuffle instead. Details: [docs/feel-controls.md](docs/feel-controls.md).

### Instruments

- **Rendered instruments**: Felt Piano, Glass Bell, Celesta, Wood Marimba, Vibraphone, Harp, Kalimba, Singing Bowl, Soft Pad and Warm Bass, and the sustained bass family Drawbar Organ, Low Strings and Breath Sub (they hold a Bass voice's note level, below about 1 kHz), are synthesized once per note offline in the browser and played as one buffer per strike. The Sound designer can also start from the original oscillator patches, rendered from the same oscillators. The legacy sounds keep their exact oscillator patches. The polyphony budget is estimated from the device and adapts to lateness, retiring the quietest sounding note first. Details: [docs/instruments.md](docs/instruments.md).
- **Listen before choosing**: ▶ beside every instrument menu opens its sounds as a list grouped by family; moving to a sound plays the chord playing now. Enter chooses, Escape keeps the sound you had.
- **Instrument** (Music) is what every part set to Inherit plays; the line under it says how many parts play it. **Every sound in this scene**, below it, lists every part with its sound, ▶ and S (hear it alone), shape by shape, so you can re-voice the whole scene in one place.
- **Sound designer** (Music, or Design a sound… in any instrument menu): start from a rendered instrument or an original sound (Base sound lists both; an original sound is rendered from the same oscillators), shape it with the dials, play it on the keyboard and save it. Saved sounds join every instrument menu, travel in backups and share links, and export as files.
- **Melody shape** (Music, individual voices): **Scale steps**, **Chord arpeggio** or **Pentatonic** give the melody voices one ordered set of notes from voice 1 upward. **As composed** keeps each voice's own pitch.

### Chords and progressions

Open Still Water. In Music open Write progression, choose Examples → Open air and press Apply progression. Then try I–IV–V–I with Voice leading on Smooth and on As written. In Custom chords, Invert up and Invert down move one chord. Then open Harmony walk, choose Hexatonic and press Apply walk: the chords travel one edge at a time (P, L or R) and return home.

Music sets the key, scale (thirteen choices), the main instrument, a second blended instrument and the bass. With **Chord progression** on, the harmony moves through a sequence of chords on its own clock, and the struck notes, bass and pad all follow it.

**Write progression** lets you type a progression: chord names such as Am, B♭maj7, Csus4, Dm(add9) and slash chords such as C/E, or roman numerals in the current key such as I, ii7, V7, ♭VII and viiø7. **Voice leading** set to Smooth keeps shared notes in place from chord to chord. The Examples menu has starting points such as "Home and away" (I–IV–V–I) and "Open air". In Custom chords, Invert up and Invert down change a single chord, and you can enter any root and set of semitone intervals. A progression written in numerals is saved as fixed chords, so changing Key afterwards doesn't transpose it.

**Harmony walk** (under Write progression) writes a progression that travels from chord to chord by one smooth step at a time, keeping two notes and moving one: **Hexatonic** (6 chords), **Octatonic** (8), **Every chord once** (all 24 major and minor chords) or a seeded **Free walk**, with optional sevenths or ninths. **Scale follows chord** lets the melody take each chord's own scale, so it follows chords outside the key.

A progression written in numerals is stored as fixed chords. Changing Key afterwards does not transpose it. Write it again in the new key.

### Mix, Resonance and Space & depth

The Mix tab balances struck notes, ambience (bass, chord pad and Air, a soft filtered noise) and effects (reverb and echo). Presets are **Clear notes** (the default), **Original** and **Dry notes**. **Ducking** briefly lowers the ambience as each note lands so the notes stay clear.

Open Long Arc. In Mix press Deep resonance, then Play. When the notes align, listen for the low bloom and the strings ringing underneath. Move Resonance between 0% and 75% to compare. 0% is the original sound.

**Space & depth** (Mix): Chorus widens the notes with slow detuned copies (Chorus rate sets how fast they drift). Reflections adds the first echoes of a room, 7 to 67 ms after each note at Room size 100%; Room size (50–150%) spaces them. Shimmer adds a soft halo an octave and a twelfth above each note, in the reverb only, so it needs Reverb above 0 (Night halves it). All three are off by default and return through Effects.

## Rhythm

**Square orbits.** On Orbits, Orbit path in Visuals sends every voice round a Square, Rectangle or Cross. The sound and timing stay the same.

**88 voices.** Choose Long Arc, then Orbits on the left. In Rhythm set **Orbital voices** to 88 and press Play. Low notes are on the inner orbits and the bass on its own outer lane. Phones offer up to 48.

- **Orbital voices** (Rhythm) goes from 2 to 88 on computers and to 48 on phones. Raising it past the voices a scene stores adds new ones that continue its top voice; lowering it hides voices without erasing them. Past 30 voices a Melody shape or voice ladder plays in groups: every voice has its own note within its group, and groups may share notes. Past 30 voices the stage draws thinner rings and shorter trails, and the voice balance falls so an 88-voice alignment is no louder than 30.

### Note triggers and alignment

In Rhythm, choose Note trigger. Play point sounds at the top of an orbit or on each center pass of a pendulum or string. View rhythm gives Pendulums and Strings a rhythm of their own: a bell beside the centre makes a long-short lilt (Bell angle), and a slanted bow makes a lilt that grows from the fastest to the slowest string of each group (Bow angle). Both still play two notes a turn, and bass voices keep the centre. The other views play once a turn, as Play point does: Gate tilt slants the gate on Orbits, so a line-up becomes an even roll, fastest first; Wavefront on Ripples makes a roll that quickens outward; Terraces on Cascade land each voice group as one chord, group by group; Breath on Spokes plays every voice at one ring on its way in; and Figure ratio on Lissajous ties a knot, a cell of one long gap and short ones (3:2 gives 2/3, 2/3 and 5/3 of a turn). Plate keeps the play point. Under View rhythm, Partial and Full alignment count to the first note after the voices line up. Spokes moves each voice in and out along its own spoke and plays once a turn at the rim of its band (Follow geometry adds the hub end). Angular coincidence plays the voices that pass one another at the same angle. A group crossing triggers each voice once. Voices locked together do not repeatedly trigger. In Five · Seven · Eleven, select Angular coincidence and restart. After the opening, voices one and three meet at 20 seconds, then two and three at 30 seconds.

Path intersections switches the orbital display to overlapping circles. Each voice plays as it crosses either marked intersection with the next numbered path, wrapping from the last to the first. This is a geometric crossing, so the other planet can be elsewhere. Pendulums and Ripples keep the same underlying event times. In both alternate modes, one step still spans an entire turn. Muting silences a voice and preserves its path.

Points per turn, at the top of Strike points in Rhythm, sets every voice to One point, Two points · both sides, Three points or Four points evenly round each turn, and Rotate points turns them along every path (0° is the play point). In Long Arc, Two points · both sides adds a point on the left of each figure, so the slow voices play twice as often; One point turned to 180° moves the point to the left. The readout gives the strikes a second, and Edit points… opens the Custom points editor on the same points. These are Custom points, so bass voices follow them too; One point at 0° is Play point.

Repeating groups have Points per lap under Strike points in Rhythm: One point, Two points · both sides, Three points or Four points evenly spaced in each note's lap, and Every corner on a polygon, star or drawn path of 5 to 24 corners. Every note strikes at each point it passes, so on the Pendulum path Two points · both sides strikes at both ends of the swing. Rotate points moves the points along the path. Each point is drawn as its own gold line of diamonds, and the readout gives the strikes a second. In a scene of several shapes, pick the layer to edit in Layers on the left, for example the pendulum pattern in front of the orbits in discovery 14184.

Full alignment counts down to the next moment every voice is back at its starting point together; the line under it says how often that comes round, and on desktop when rhythm and chords come round together ("every 00:48 · with chords 03:12": the chords keep their own loop). In a scene of several shapes it waits until every shape is back at its start. [docs/alignment.md](../docs/alignment.md) explains what the moment looks and sounds like in each view. Full and partial timers track shared top crossings independently of note triggers. The line under the partial time names the voices that meet next; hover over it to see them all. None means no partial meeting remains before the next full alignment. With starting offsets (a v5 discovery's rotated or mirrored bands, or after Freeze) the full timer reads Arms return: it counts down to when every voice is back at its starting angle, and the partial timer counts to the next pair striking together or back on a shared arm. A dash means the forecast is unavailable during drift, the first glide cycle or expressive timing.

### Time travel

The timeline under the countdowns is the current lap, from the last full alignment to the next, with a gold tick at each full alignment and a light tick at each partial one. Drag or tap it to move through the lap: the stage follows at once and the notes wait until you let go, then play on from there. ⏮ Previous alignment and ⏭ Next alignment (or ← and →) jump between the ticks, ↶10 Replay (or Shift+←) goes back ten seconds, and ◎ Alignment glow draws a soft gold ring on the stage as every voice meets. Jumps never change the scene, and every view, trails and Plate's sand included, shows exactly what playing to that moment shows. On a phone in portrait the timeline sits under the countdowns while no panel is open; in landscape it stays under the stage beside an open panel.

### Strike points and Start

In Long Arc, open Rhythm → Strike points and choose **Two points · both sides**: each figure now strikes on the left too. Under Cycle & tempo set **Start** to Apart and press Restart to watch the voices come together.

**Start** (Rhythm → Cycle & tempo, Individual voices) sets where playback starts and Restart returns. **Together** starts where the voices gather closest, to watch them separate: all in one line where they meet (offsets of your own, such as Spread evenly, can meet later in the cycle), or for rotated copies that never all meet, each copy in its own line (as Arms return counts). **Apart** starts where they are spread most evenly, the last such moment before they meet (a pendulum wave of n voices: 1/n of the return before it, 8 s in Low Tide), to watch them come together. **Jump to together** and **Jump to apart** move the playhead to the next such moment. Only the starting point moves, never the music.

### A bass that conducts

In Low Tide, open Parts and press **Add bass voice**, then turn on **Changes chord**: the chord moves on each of its strikes. Try **Bass dynamics** → Cycle arc, and **Bass voice octave** → Deeper (−2) in Music.

### Cycle timing

Choose Five · Seven · Eleven or Three against Two from Composition. In Rhythm, open the rhythm editor and enter your own counts or select Randomize, then Apply rhythm. This sets the voice count, clears solo and resets drift and offsets. Cycle length sets the pace for custom counts.

In Orbit speeds, set the target base RPM and inspect the actual RPM of each voice. Select a voice to edit it. Starting positions can also spread the voices evenly.

In Rhythm, pick a beat count or choose Custom duration, enter 8–3600 whole seconds and press Apply. Timed cycles keep the selected duration when tempo changes. Automatic voices start at the nearest whole turn count to one turn per four beats. Each successive voice adds a turn. The Great Convergence uses 600 beats at 120 BPM for 60–71 turns over five minutes (150–161 before the presets were re-voiced).

In Parts, edit Turns per cycle and press Enter or leave the field. Each voice is capped at 180 RPM. A shorter cycle can temporarily limit a saved override. Use automatic speed resets one voice. Restore automatic speeds resets all voices.

The countdown tracks the next shared crossing at the top. For example, 10 and 15 turns in 30 seconds meet every six seconds. Offsets and free-running speeds show Free. In Parts → Free timing, use a ratio or fine drift to change the nominal speed. Fine drift ranges from −2% to +2%. In Rhythm, Freeze removes the free speed changes and restarts the cycle at the current angles. Glide does the same and reduces those offsets to zero over the first cycle. Realign immediately restarts at zero. These actions restart step sequences too.

Quantization moves strikes to a fraction of the beat. Swing then delays alternate turns by a fraction of their duration. Per-layer Shift and seeded Humanize apply last. Each shift is limited to 45% of a turn to keep strikes in order. Shared downbeats stay fixed in exact timing. Interpolation between strikes keeps visible hits and scheduled notes on the same clock. Changing timing during playback preserves the fraction of the cycle elapsed and can reposition individual planets.

The scheduler polls every 25 ms and queues 120 ms ahead on the audio clock. A delayed poll skips stale events. The renderer computes positions independently at the current audio beat. Harmony selects stacked thirds for more layers. Chaos varies velocity and pitch with occasional chromatic notes. The saved seed makes pitch choices repeatable. Wander currently selects a bounded nearby degree on each step.

### Build a pattern (Repeating groups)

1. Choose **Sixfold** under Composition, press Restart, then Play. One lap takes 48 seconds at 1× (set Speed to **4×** for 12 seconds), and the chord changes once a lap, from D minor to B flat. The gold ring marks the note that moves the chord.
2. Under **Music**, set **Advance by** to **Hold**. The ring disappears and the chord stays fixed. Try **Timer** with 7 seconds at 1×, or **Cycle** with half a lap. For a musical cue choose **Strike**. Group 2, Copy 1, Note 4 moves the ring to a different note. Press Enter after editing a number. Strike pitch chooses which chord supplies that note.
3. Compare **Resonate**, **Sustain** and **Notes only** under Chord sound. For just the moving notes and a soft background, choose Notes only and turn **Mix → Air** up to 30%. Air is filtered stereo noise. Ambience controls its level along with bass and pad.
4. In **Rhythm**, set **Copies** to 2 and **Spacing** to 50%. Each group now plays two phrases with a pause between them. Note drift fans out each phrase. Group drift shifts whole groups. Lock speeds sets both to zero. Restore drift sets them to 7% and 5% respectively, including on older saved patterns. These are percentages of the base lap speed. Sixfold returns to its starting spacing after 100 laps at these settings. Set **Note order** to Custom and enter **1 3 5 8 7 5 3 2**. Edit the progression in Music with Add chord and Remove last. To hear the copies as one chorus that separates and returns, set **Copies part** to Evenly: **Laps apart** and **Laps to reunion** set how far and how slowly.
5. In **Visuals**, try **Petals**, **Sides** 5, **Travel** Alternate and **3D**. Drag the stage to orbit, or use **Camera tilt** and **Camera turn** under More view. Reset camera restores angle and zoom. Switch to 2D to see the paths head on.
6. Use **Save this scene** for a reusable copy and **Library → Export backup** to keep it outside the browser. Switch between **Individual voices** and **Repeating groups** to compare arrangements. Save before switching compositions or shuffling.

Each repeating layer has a path and motif. Groups × copies × notes supports up to 2,048 points. Dense combinations reduce effective playback speed to keep nominal throughput within 96 strikes per second and show a notice in Rhythm. The mixer's polyphony budget adapts to the device and retires the quietest sounding note first. Progressions hold up to 1,024 entries. A custom chord holds up to 24 tones. Camera movement uses perspective projection and depth sorting on the canvas. It is available in Visuals for repeating groups.

## Visuals

Visuals switches between the fifteen views during playback. Ringing braids the voices round a ring that closes at the full alignment. Farey draws the cycle as a rim with a circle over every fraction a voice strikes at. Billiards rolls each voice's ball round its own table, playing the cushions. Moiré turns a fine grating with each voice and draws the slow interference between them. Epicycles chains the voices into turning arms whose tip draws a closed figure. Orrery makes each voice a planet whose lines weave a rose that closes at the full alignment. Seeds grows a sunflower head, each strike a seed on one golden-angle spiral. Plate rings a square plate in each struck voice's pattern and draws its sand on the pattern's still lines. A pendulum sounds on its rightward center crossing. The ripple view places voices at fixed locations and draws waves on strikes. Nebula, Circuits and Liquid expand the palettes.

- **Motion** (Visuals → Movement & background, every view): Sway, Turn or Tumble moves the whole figure in space, in step with the scene, and Closer look comes slowly nearer and draws back as the voices meet. **Lean** sets how far, **Motion speed** how fast. **Hold still**, here and on the stage, stops the figure while the music plays; it is kept on this device and starts on if your system asks for reduced motion.
- **Backdrop** (same place): Currents (the default) drift with the bass. Chord light hangs a curtain for each note of the chord, Echo sends soft copies of the figure out and home again, Tide draws a line of water for each voice that closes into one as they meet.
- **Pitch layout** (Visuals, both arrangements): **Low inside → high outside** (default) puts low notes on inner orbits, short pendulums, left strings, small figures, centre pools and inner group lanes; **High inside → low outside** flips it; **Voice order** keeps the voice numbers; **Speed order · fastest inside** (Individual voices) draws the fastest voice on the inner lane and each lane out a little slower, one wave like a row of pendulums, and says when that mixes the pitches. Only the drawing changes, never the timing.
- **Copies share rings** (Visuals, Individual voices; off by default): voice groups that are copies of each other (the same speeds, such as the rotated arms of a Shuffle v5 scene) draw on one set of rings, rods or strings, so their arms sit at equal distances and turn as true rotations. Ripples keeps a pool for each voice. Drawing only.
- **Chains** (Visuals → Color & light, both arrangements; off by default): threads each voice group on one thin line in its colour, low notes to high, so a pendulum wave reads as spirals and necklaces. Bass voices stay out. In Repeating groups it shows each group's strand, the line Links draws, even with Links at zero. Drawing only.
- **Detail** (Visuals → Color & light): Auto (the default) draws less when the picture falls behind and more again when it can; Full draws everything; Light draws fewer currents, stars and grains of sand and uses fewer pixels on phones. It is kept on this device, not in the scene.

**See strikes coming.** Choose Polygon under Repeating groups. New patterns start with Strike line set to Straight in Visuals, so the diamonds line up on one vertical line and each note's arrival is easy to predict. Patterns saved earlier keep the curve until you switch them.

- **Hide one side panel** on a computer with the small tabs at the top corners of the stage, or press [ for the scene rail and ] for the editor. The stage widens; a Scene or Editor tab at the edge brings the panel back. The browser remembers your choice.
- **● Record** captures the studio as a WebM video (1080p or 720p, 24, 30 or 60 fps) or as audio only, with an optional automatic stop time.
- **Clean output** opens a separate window with just the stage, for screen capture tools such as OBS.
- **Speed** above the stage slows the whole scene down to 1/256× or speeds it up to 32×.
- **Zen** (or press Z, double-click the stage, or double-tap it on a phone) hides the panels. Move the mouse or tap once for a small pill with Play and Exit Zen; a gold edge opens its side, and Escape brings everything back. F toggles fullscreen.

## Layers and Parts

**Parts** (called Layers before 2026-12-22) edits one part of the selected layer: a voice, a group, a Conversation part or a pen. **Layers**, in the left rail, lists the shape layers themselves.

The **Editing** line at the top of the editor always says what the tab edits: the scene, the shape picked in Layers (in a scene of several shapes) and the voice, group or part open in Parts. Click the shape's name for its properties; **Whole scene** picks the main layer again.

With a shape picked, **Music** and **Mix** edit that shape. Its Instrument, Second voice, **Shape octave**, Melodic motion, Melody shape, Harmony, Attack, Release and Blend each follow the scene until you change them there; a gold dot marks a setting the shape keeps, and **Reset sound to scene** or **Reset melody to scene** follows the scene again. Key, scale, chords, bass and echo stay the whole scene's, so every shape stays in tune. Mix opens with the shape's own **Shape level**, **Shape pan** and **Effects send** (100% as the rest of the scene, 0% dry, 200% twice as wet) and **Reset mix to scene**. **Visuals** works the same way for Palette, Trail, Bloom, Links, Chains, Pitch layout, Copies share rings and Cue lead, with **Reset look to scene**; the view, path, camera and strike points are always the shape's own. With the main layer picked, these edits reach every shape except what a shape keeps. In the Sound designer, **Use as instrument** names the layer it will change.

In Parts, select a numbered voice and edit its name, role, instrument and timing. Add, Duplicate, Remove and Add bass voice sit in one row above the voice grid, so they stay put as voices are added. Add puts a new voice after the others on a note no voice plays yet (the next one up where the chords allow, within E2–C7), at the next speed of the scene's run. Inward and Outward reorder slots, which also changes automatic speeds. Duplicate copies the selected voice and its pattern into the next slot. Use Solo on several voices to hear them together. Bass plays an octave lower. Drum uses a short pitch sweep with tuning controlled by the degree slider.

Open Step pattern to choose 1–16 steps. One revolution advances one step. A dash marks a rest and a dot marks an accent. Probability is repeatable for the same seed, voice index and turn. Pitch uses scale degrees for melodic voices and gate scales release duration. Reducing length discards later steps.

### Design a composition

1. Open Sixfold. In **Layers** (left rail), **Duplicate shape** creates a new musical layer and picks it; **Add shape** adds one drawn as a shape you pick. Click **Edit shapes** in the Layers header: the picked layer's properties open on the right. Drag inside its dashed frame, stretch a corner or hold Shift as you resize to keep proportions. The round handle rotates the frame. Send back and Bring forward, under the list, change the drawing order. The main layer supplies timing and harmony. The eye hides the shape's drawing and the speaker mutes its sound, each on its own; a scene of one shape has them too.
2. With the copy selected, choose Star on the left. Set **Rate ×** to 0.75 and **Semitones** to −7 in Layer sound. Press Enter after a numeric edit. Try **Edit path points** in 2D. Drag vertices, insert points using small midpoint handles and Alt-click to delete. Shift-click a vertex to move the strike gate. Use Visuals → Strike vertex for the same choice. Changing a template replaces the outline.
3. For a new outline choose **Add shape → Draw path** in Layers. Click three or more positions and close the path with the first point or Close path. The first point becomes the strike gate. Escape cancels. Drawn shapes are repeating groups. Rhythm adjusts their notes and drift. Parts edits the selected shape’s groups or individual voices. Pick another shape in Layers; the editor follows it.
4. For several drawings sharing one rhythm, set **Shapes** to 6, **Width %** and **Height %** to 24, **Scale %** to 100 and layout to Ring. Try Offset with Step X and Step Y for rows, or reduce Scale and increase Turn for nested figures.
5. In **Music → Custom chords**, choose a position, any chromatic root and the semitone intervals you want. Set the suffix to maj9 and enter **0 4 7 11 14**. Apply chord updates the voicing. The suffix is only a label. The shared bass follows the chosen root with separate octave and tuning controls. Choosing a scale degree for that position clears its override.
6. For individual voices choose **Parts → Role → Bass**. Bass interval starts at −12 semitones. Try −7 or 0. For a held bass, set its Part instrument to Drawbar Organ, Low Strings or Breath Sub. The melodic engine retains its MIDI range of 24 through 108 before shape transposition.
7. Use the undo and redo arrows or Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z. History keeps 50 edits in the current session. Loading a scene or resetting clears history. Use Save this scene for a named copy and Library → Export backup to keep it outside the browser.

Current bounds are 88 voices per layer (48 on phones), 12 musical layers, 16 visual instances per layer and 128 vertices per closed path. Dense combinations can be expensive. Shape order controls front-to-back compositing. 3D projection applies inside repeating groups. Edit their vertices in 2D. Individual voice templates keep their original motion equations and accept frame transforms. The portable player has playback controls only.

## Sharing and saving

### About this scene

The book beside a scene's name opens its story: why it exists, what to listen and watch for, changes to try, and the settings that make it work. Press a change to hear it and again to put it back; press a setting to open its control. Scenes from Shuffle, Randomize and New scene are described from their settings.

### Share links

The address bar always holds the open scene. Copy it at any time to share what you see, and reload or bookmark it to come back.

**Share**, in the header on every screen, opens the share sheet on a phone; on a computer it copies the link and says *Link copied*. Opening a link in any browser, or offline in the installed app, plays the same scene at the listener's own volume. The scene they had open stays one step back (**←**).

- A built-in composition: its name, `?p=low-tide`.
- A discovery: its number and version, `?d=1234&v=7`, plus `o` for the Shuffle options of a steered one. The version is the tag beside the title. A link without `v` opens the v5 scene, as it did before v6.
- A random scene: `?r=123456&rv=1`, plus `o` for what it kept.
- Any other scene goes whole, after `#sv=1&s=` (compressed, usually 1,000 to 4,000 characters): its settings, name, shape, voice and sound names, your sounds, and any notes played or opened in it. It never holds your volume, a file's name or anything about you, and what follows `#` is not sent to the web server.
- Past 7,000 characters Share says the link is very long, because some chat apps cut such links. If one does not open, use Library → Export backup and send the file.

**Open discovery #**, at the top of Library, takes a number with its version, *Random 123456* or a pasted link. That is how to open a link inside the installed app, which has no address bar.

How it works: src/address.ts rewrites the address in place (`history.replaceState`), so the browser's history gains nothing. A link is read by src/engine/share.ts, checked with the score validator and opened over the last scene; a link to the scene already open changes nothing. A bad, damaged or newer link says why and keeps the last scene. Whole scenes are canonical JSON, deflated (src/engine/deflate.ts) and written as base64url (src/engine/sceneLink.ts). tests/fixtures/scene-link-v1.json and scene-names.json pin links that must keep opening.

### Recall a number

In Library, type 1234 into Open discovery # and press Open: *Discovery 1234 · Clear Water Lens*, a Conversation. Version is v8; choose v7, v6, v5, v4, v3, v2 or v1 to recall a number from an older version exactly (v7 1234 is *Moth Orbit*, v5 1234 is *Lamplighter*, v4 1234 is *Undertow*). The same number and version open the same scene in any browser. To send one, press **Share** in the header, or copy the address (`?d=1234&v=8`; a link without `v` opens v5, as it did before v6), or give the number and version to type into **Open discovery #** at the top of Library.

### Presets, favorites and backups

**Open a scene**, at the top left, lists your saved scenes first, then the built-in ones; **Save this scene** and Reset preset are under it. Reset discards unsaved changes. The master volume control stays below the right editor. Library contains favorites, discovery recall and backup controls.

Your last scene is remembered in this browser and reopens, paused, on your next visit. **Save this scene** stores a named copy at the top of Open a scene; saved scenes and favorites can be renamed and deleted. **Favorite** (the star) keeps a full snapshot, edits included. Library → **Export backup** downloads a file with the current scene, saved presets, favorites, recent discoveries and your sounds; **Import backup** merges it back. Everything lives in this browser for this site, so export a backup before clearing browser data.

## MIDI and DAWs

Mix → MIDI (Jump to MIDI). **Connect MIDI** asks the browser for MIDI (Chrome, Edge or Firefox on a computer; Safari has no Web MIDI). Then:

- **Play by hand**: keys play the scene's instrument, or any other in **Keyboard sound**, over the scene, with velocity and the sustain pedal.
- **Record chords**: hold a chord and let go; it joins the list. **Add to progression** or **Replace progression** writes the list into Music as custom chords, voiced as played. **Play chords into scene** makes each held chord the chord playing now.
- **Knobs and faders**: Learn maps a knob to a Feel dial, Reverb, Shimmer, Chorus or Master volume, per keyboard, in this browser.
- **Notes out**: choose a **MIDI output** (on a Mac, the IAC Driver: Audio MIDI Setup → Window → Show MIDI Studio → IAC Driver → Device is online; on Windows, loopMIDI) and a **Note routing** (MIDI only or Both). Logic Pro hears it on any software instrument track that is record-enabled or monitoring; in Bitwig add a Generic MIDI Keyboard on that port, or set a track's input to it. **MIDI channels** can split by role (bass on its own channel, drums on 10), group or voice. **MIDI clock** sends the playback tempo; **Panic** stops any hanging note. DAW setup in the panel has the steps.

## Night mode

Press **Night mode** in the top bar. Choose **Screen saver**, **Wind down** or **Sleep sounds**, a timer and the picture (Warm colours, Black background, Clock; Sound for Screen saver), then Start. Tap the screen to show Brightness, Volume and Exit Night; the controls fade after five seconds.

Screen saver plays the open scene exactly as it is, without the panels. Wind down and Sleep sounds play a gentler version. None of them edits the scene or lowers your volume; Exit Night brings it back exactly.

| Preset | What happens | Timer | Fade |
| --- | --- | --- | --- |
| Screen saver | The scene plays on as it is; the picture drifts a few pixels against burn-in. Sound is optional. | All night by default, or 15–90 min | 5 min |
| Wind down | Parts drop out one at a time, the pace falls in two steps, the light and the tone darken, and it ends on a soft bed of sound. | 30 min by default, 15–90 min | 10 min |
| Sleep sounds | Very sparse and soft, with a near-black screen. | 45 min by default, 15–90 min or All night | 20 min |

In Wind down and Sleep sounds, every note starts softly, very high notes drop an octave, a low-pass filter darkens the sound, Resonance's bloom is off, notes that would land together are strummed over up to 0.2 s and softened instead of accented, and only a few note starts are allowed each second. Picture and sound fade together on the audio clock; at the end playback stops, the screen goes dark and the screen is free to sleep (All night just keeps playing). Brightness runs from 5% to 100%. The screen stays on while Night plays (where the browser allows it; the sheet says if it can't). Set the volume as quiet as you can still hear it and keep the phone away from the pillow. On iPhone and iPad, sound stops when the screen locks: keep the screen on and plug in. Night makes no health or sleep claims.

## Phones and the installed app

On a phone the stage sits above one panel at a time and a dock (Scene, Feel, Rhythm, Parts, Music, Mix, Visuals). Every control is at least 44 px, help opens with a long press, and two taps on the stage toggle Zen, and a swipe down on a panel's top bar closes it. Add to Home Screen (Safari) or Install (Chrome, Edge) for a full-screen app that works offline. If audio does not start, the status line says so; tap Play again. Hover over or focus any ? for tips; on a touch screen, press and hold. On iPhone, sound stops when the screen locks, so a phone or tablet keeps its screen on while Resonance plays, where the browser allows it. In a car or on a Bluetooth speaker the sound can arrive after the picture: raise **Sound delay** at the bottom of Mix until they meet. The app asks iOS to play through the ring/silent switch; that still needs confirming on real devices.

## Keyboard shortcuts

Space plays or pauses when the canvas or page has focus. R restarts, ← and → jump to the previous and next alignment on the timeline, Shift+← replays the last ten seconds, M mutes, Z toggles Zen, F toggles fullscreen, Shift+D randomizes, [ and ] hide or show the scene rail and the editor, / focuses Find a tool, and Escape exits. When a button has focus, Space activates it.

Undo and Redo are Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z (the last 50 edits).

## For developers

Development notes and verification records are in [HANDOFF.md](HANDOFF.md); the change policy is in [REGRESSION.md](REGRESSION.md).

### Run the full studio

Install Node.js 24 with npm. In a terminal inside resonance-desktop run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. `.claude/launch.json` at the repository root starts the same server on port 5175, which keeps the legacy 0.3.0 app on port 5173 undisturbed. Each origin has its own browser preset bank. Use the same origin and browser to reopen saved presets. Each Save as preset creates a new IndexedDB record. Clearing site data removes these records. Save a favorite before switching presets or using Shuffle. The portable player has no preset bank.

### Portable player

Open Resonance-Player.html in a current browser and click Play. The file works offline and contains a subset of the studio controls. Use Japanese Garden for a short cycle or The Great Convergence for a five-minute cycle. Click a planet to audition its starting pitch. The top of each orbit is the play point. Use ↺ to restart.

### Development checks

Run `npm run check` before handing off changes. It regenerates the portable player, builds the studio and runs `npm test`. The default test suite includes:

- `npm run test:engine` runs deterministic timing, rendering, audio, Night, Feel, Shuffle, musicality and storage checks with virtual clocks.
- `npm run test:studio` runs the desktop suite (tests/studio.browser.mjs) and the phone and tablet suite (tests/mobile.browser.mjs, touch emulation) in six parts side by side (tests/shard.mjs), each with its own Vite server and browser, using Playwright Core. Each test has isolated storage and muted output. Every browser starts through scripts/browser.mjs: on macOS Playwright's headless shell, which does not take keyboard focus from other apps, and elsewhere installed Chrome. BROWSER_PATH names another Chromium binary and BROWSER_CHANNEL an installed Chrome channel. GitHub runs the same parts as separate jobs on every push to main.
- `npm run screenshots` re-captures the images in ../docs/screenshots.

- `tests/features.test.mjs` checks the feature registry, [docs/FEATURES.md](../docs/FEATURES.md), against the source: every Find a tool entry and named control is documented with a Help tip, and every feature names tests that exist. The Find a tool sweeps in both browser suites open every entry on desktop (Individual voices, Repeating groups, a Conversation and a Harmonograph) and on a phone.

See [REGRESSION.md](REGRESSION.md) for the coverage map and change policy, and [docs/FEATURES.md](../docs/FEATURES.md) for what each feature is and which tests protect it. Use `npm run preview` to inspect the production build locally.

### Musicality checker

`node scripts/musicality.mjs all --seeds 40` reports every preset and 40 Shuffle numbers per version, worst first. `node scripts/musicality.mjs preset "Long Arc"` and `node scripts/musicality.mjs discovery 1234` report one scene. The engine tests hold every preset (except the pieces, which keep their own chord rhythm) and Shuffle v3 to v7 to the calm bar, and nearly every v8 shuffle (a scene's shape layers heard together), and presets with voice groups and Shuffle v5 to rising sweeps; v1 and v2 misses are recorded ceilings. See [../docs/musicality.md](../docs/musicality.md).

### Source map

- src/main.tsx and src/App.tsx own React initialization, transport and composition selection.
- src/App.tsx arranges the workspace. ShapePalette.tsx selects geometry and Finder.tsx (Find a tool) locates controls from the index in ToolFinder.tsx. Controls.tsx renders the active editor. Builder.tsx edits repeated groups.
- src/lazy.ts and src/parts.tsx split the studio: the stage, transport, Feel, the editor tabs, Layers and Find a tool's field come in the first download; the Guide (its step tabs are in src/guide.ts), Find a tool's index, Help tips (Help.tsx; the ? itself is Hint.tsx), Shuffle and Randomize with Discovery v1–v8, New scene, share links, MIDI, the Library, Recorder, Night mode, Sound designer, Harmony walk, the shape editor and the Conversation and Harmonograph editors load just after or on first use, and every part at idle. Import those through parts.tsx, never statically: tests/bundle.test.mjs holds the first download under its budget and checks the service worker precaches every chunk. Startup checks that need Discovery's moods or Randomize's versions use src/engine/moods.ts and src/engine/randomOptions.ts. Never write `import()` in a module the portable player bundles.
- src/engine/score.ts defines typed scores, instruments, palettes, preset factories and deterministic pitch selection.
- src/engine/rhythm.ts converts absolute beats into phase and half-open windows of play-point crossings.
- src/engine/unfold.ts (Unfold) decides when each voice or group joins and leaves, and how loud and bright it is at a beat; crossings(), note(), the chord bed and the views read it.
- src/engine/audio.ts owns the Web Audio graph, transport, lookahead scheduler and audition.
- src/engine/storage.ts holds the IndexedDB adapter.
- src/visualizers/orbits.ts draws directly on Canvas 2D using the audio clock. Animation does not issue React state updates per frame.
- src/visualizers/body.ts draws a moving note, the same in every view; src/visualizers/lens.ts (Motion) is the pose at a beat and the Lens that stands in for the canvas context to turn any view in space; src/visualizers/backdrop.ts holds Chord light, Echo, Tide and Moon.
- src/visualizers/lanes.ts places each voice's lane per view (spokeLanes, plateLanes, seedLanes); src/visualizers/plate.ts draws the Plate view: its modes, the sand field (a pure function of the scene and the beat) and the nodal lines; src/visualizers/seeds.ts draws the Seeds view: the head, its lattice and the glow, from each voice's phase; src/visualizers/epicycles.ts draws the Epicycles view: the chain of arms at a beat and the pen's figure; src/visualizers/orrery.ts is the Orrery view (its Kepler lanes, the star, the woven lines and the conjunctions, from each voice's phase); src/visualizers/moire.ts is the Moiré view (each voice's grating, and the interference field of each neighbouring pair as a pure function of the scene and the beat); src/visualizers/billiards.ts is the Billiards view (nested tables, paths and struck cushions; the slopes themselves are in rhythm.ts); src/visualizers/farey.ts is the Farey view (its fractions, the circles over them and the voices on the hand); src/visualizers/ringing.ts is the Ringing view (the braid of strands and Ring together; the methods themselves are in rhythm.ts); these views, and the Conversation, Harmonograph and Pieces views, load on first use through src/visualizers/registry.ts (loaders in src/parts.tsx) and are bundled statically in the portable player; src/visualizers/detail.ts holds the Detail caps.
- scripts/player.html and scripts/player.mjs produce the dependency-free player. Keep engine imports on single lines and module-level names unique for this small packaging script.
- src/components/Feel.tsx and src/engine/macros.ts own the Feel dials and moods; src/components/Richer.tsx and src/engine/richer.ts own Richer and Simpler.
- src/panels.ts keeps which desktop side panels are hidden (`resonance.panels.v1`); App.tsx applies it as the rail-hidden and editor-hidden classes.
- src/components/Fold.tsx owns the folds of the long tabs (`resonance.folds.v1`), and src/components/Jump.tsx the Jump to row above them; Controls.tsx marks each section with `section(label)`.
- src/components/Night.tsx, src/engine/night.ts and src/engine/nightScene.ts own Night mode: the sheet, the gentle profile, the timer and the descent.
- src/components/ShufflePanel.tsx, src/engine/shuffle.ts and src/engine/discovery.ts own Shuffle options and Discovery v1–v8.
- src/components/Maker.tsx and src/engine/create.ts own New scene: makeScene builds a scene from the six steps' choices with Discovery v6's builders (steeredV6 in discovery.ts), or a Conversation (Iris), a Harmonograph (Rosette) or a piece (Wheel; engine/pieceScene.ts, shared with the Pieces editor), retrying a few seeds for calm choices.
- src/engine/stories.ts holds each built-in scene's story, one entry each: its header says how to write one, and tests/stories.test.mjs checks its facts against the scene. src/engine/story.ts works out the settings and describes other scenes; src/components/Story.tsx draws both.
- src/engine/share.ts and src/components/OpenDiscovery.tsx own share links, Share and Open discovery #.
- src/engine/randomize.ts owns Randomize (generators v1 and v2, seeded and pinned by tests/fixtures/random-v1.json and random-v2.json); src/engine/shuffle.ts builds its request from the Keep toggles (randomRequest, buildRandom).
- src/engine/instruments.ts renders the instruments and src/engine/beds.ts the looped chord beds; src/engine/musicality.ts is the checker and src/engine/calm.ts its limits.
- src/engine/sounds.ts (user sound specs, their designed renders and scene copies), src/engine/soundLibrary.ts (`resonance.sounds.v1`) and src/components/SoundDesigner.tsx own the Sound designer; InstrumentSelect in src/components/InstrumentOptions.tsx is every instrument menu, with ▶ beside it (Listen to sounds: a listbox that previews each sound; src/engine/audition.ts holds the families, the rolled chord and the one-at-a-time preview). src/components/SoundsOverview.tsx is Every sound in this scene (Music).
- src/engine/walk.ts (pure: transform, walk, applyWalk) and src/components/HarmonyWalk.tsx own Harmony walk; `chordMode` in score.ts is Scale follows chord.
- src/engine/iris.ts, src/visualizers/conversation.ts and src/components/Conversation.tsx own the Conversation arrangement (Between the Words).
- src/engine/pendulum.ts, src/engine/harmonograph.ts, src/visualizers/harmonograph.ts and src/components/Harmonograph.tsx own the Harmonograph arrangement (Pendulum Garden).
- src/components/Guide.tsx holds the Studio guide: each step's tab, its text, and its wording for Repeating groups, a Conversation and a Harmonograph.
- src/engine/midi.ts (pure: note queue, clock, chord capture, knob smoothing, the MidiLink over Web MIDI) and src/components/Midi.tsx own MIDI; audio.ts reports strikes and chord beds to a StrikeTap and plays hand notes (Mixer.hand).
- src/mobile.ts handles the phone audio session, wake lock, fullscreen and lifecycle.
- tests contains the Node timing tests, a browser API simulation and the desktop and phone browser suites.

## Earlier versions

The sections below were written for each release and are kept for reference. The built-in presets have since been re-voiced (Melody shapes, chords of 40 seconds or more, fewer notes per voice), the guide has grown to 17 steps with Feel first, and the voice limit is now 88, so exact timings, chord changes and counts may differ from what is described.

## Start here · 0.8.0

1. Choose Long Arc and Play. The 30 lights start at different positions and approach a shared alignment over one hour. The first notes come about a second apart, then further and further apart, until all 30 are in after 1 minute 47 seconds. The first bass change comes after about 56 seconds.
2. Above the stage, click Slower to halve motion, trigger frequency and chord progression speed. The first spacing of about a second becomes two seconds at 1/2×. Faster doubles the pace up to 32×. The menu covers 1/256× through 32×, including 1.25× and 1.5×. Long Arc takes 15 minutes at 4×. Changes preserve position but reschedule audio and can interrupt held notes. Sound pitch, envelope and cue lengths stay in real time. Master tempo is hidden when fixed turn counts and a timed cycle make it ineffective.
3. Under Visuals, try Bass currents at 80 and Pass time at 20 seconds. The large shapes move in playback seconds, pause with transport and change color and shape with the bass root. Zero intensity hides them.
4. Shuffle now opens at 1/4×. Click Favorite to store a full copy with edits. Shuffle again, open Library and choose the favorite. A filled star removes that specific snapshot. Recent discoveries keeps up to 20 entries.
5. Enter a number such as 15316 in Library → Open discovery #, choose its version and click Open. Numbers generated starting in v0.8 reproduce the original arrangement at your current master volume. Previously the seed controlled only some choices, so an older number alone cannot recreate a pre-v0.8 shuffle.
6. Reloading the same address restores the last edited scene paused at the beginning. This is browser-local storage. Export backup downloads the current score, saved presets, favorites and recent discoveries. Import backup merges the saved copies and restores the backed-up current scene. Keep the exported file outside browser storage.

## Compare mixes · 0.7.1

Select Low Tide, click Play and open Mix. Compare Original with Clear notes while the pendulums continue swinging. Dry notes sets the ambience and effects to zero. Clear notes restores the new default balance. These buttons replace group settings without changing the individual instrument levels.

Clear notes uses 160% struck notes, 40% sustained ambience and 55% effects. The bass and pad dip together by up to 5 dB as each strike arrives and recover over about 650 ms after a short hold. Set Ducking to 0 for constant ambience. Adjust Bass root separately if the low end needs more weight. Save as preset retains the mix. Older scores without mix settings use Clear notes by default.

## Start here · 0.7.0

1. Choose Low Tide under Composition. Press Play. Ten pendulums begin together. Each sounds at the right edge, center on the way back, left edge and center on the way out. Watch the rings shrink to the diamonds before the impact. The first edge arrives after about 1.45 seconds.
2. In Rhythm, switch Left edge and Right edge off. With Center alone, each pendulum plays twice per swing. Turn Center off and Right edge on for one note per swing. Turning off all targets leaves the accompaniment. The choices are stored per view.
3. In Music, the first Instrument menu sets the melodic sound. Try Bass instrument → Pipe organ, then Bowed bass. Compare Deep (−1) and Original under Bass octave. Low Tide changes chord every 64 seconds. Individual overrides live in Parts → Part instrument, and Every sound in this scene (under Instrument) lists them all. ▶ beside any instrument menu plays each sound as you move through the list.
4. Choose First Rain for a landing at the bottom of each drop. Choose Crossing Light for moving diamonds. In Rhythm → Custom points click the track to add a point, drag it or use arrow keys to move it, and click − Point to remove it. Point motion at zero holds targets still. Scatter randomizes just the point locations. Layers can override the shared track per voice.
5. In Visuals change Cue lead from 0 to 3 seconds. Zero hides the countdown ring. Guide restarts the walkthrough.

The scheduler uses actual projected crossings on paths that retrace themselves. A center point on a pendulum sounds twice per turn, but each edge sounds once. Mirrored positions at the same location do not double-trigger. Muting, solo, rests and probability still apply. Steps advance per turn. Alignment timers refer to phase, independent of note targets.

## Earlier scenes · 0.6.0

1. Open Tidal Loom in Composition and press Play. The 24 strings start together. The first individual return is about 5.6 seconds in. Around 24 seconds, two voices meet again. At 37.5 seconds the bass changes from D to B♭. The 24 voices realign after five minutes. Steps can intentionally rest at a visual crossing.
2. In Rhythm, compare 12 and 24 Orbital voices. Scroll to Duration and choose 10m to stretch the same turns over twice the time. Use 5m to return. Master tempo goes down to 12 BPM for beat-based timing. Custom whole turns over fixed seconds are independent of BPM.
3. In Visuals, change View from Strings to Lissajous during playback. Each point follows a pair of perpendicular oscillations in a 3:2 ratio. The clock keeps running. Quiet Symmetry uses this geometry with 30 voices and a ten-minute cycle.
4. Click Guide in the header to restart the twelve-step walkthrough. Continue opens the relevant tabs. Skip and Finish hide it. Guide progress is local to the browser. Hover or focus a question mark for tips. Buttons also have hover help.

Earlier scenes including Still Water remain under Composition. At 0.6.0 the limit was 30 voices and 96 simultaneous individual strikes; it is now 88 voices with a device-adaptive polyphony budget. Very dense triggers can shorten older tails. Existing 12-slot presets gain extra available slots at load time without changing their saved voices.

## Listening test for 0.5.0

1. In Open a scene select Still Water. Click Reset preset, then Play. Eight orbits make 2 to 9 turns in 48 seconds. Listen for the low root and sustained pad beneath the separate felt and glass notes.
2. Open Music. Switch Change chord to Every eighth cycle. Click ↺ to restart. Watch the chord label above the title and listen for Dm at the start, B♭ at 6 seconds, F at 12, C at 18 and Dm again at 24. The changing wash of light follows the bass. Every half cycle gives the original 24 seconds per chord.
3. Drag Bass root down to zero and back to 64%. Repeat with Chord pad at 55%. Blend moves individual strikes from the primary instrument at 0% to the second at 100%. Changes to Blend apply on the next strike. Home and End on a focused dial set its extremes.
4. For a longer echo, turn Delay to 50% and Feedback to 65%. Reduce Wet filter to 1000 Hz for darker reflections. Reset preset restores the mix. Effects can ring after pausing.
5. In Composition choose Five · Seven · Eleven and restart. Its voices turn on the first primes from 5 to 29 in 120 seconds. Use Play point for individual notes or Angular coincidence for passing pairs.

The four chord menus select scale degrees. The label names the underlying triad and the pad adds a diatonic seventh. Bass, pad, orbit pitches and the background share one clock. Solo silences the background accompaniment. Saving a preset retains the sound and chord settings.
