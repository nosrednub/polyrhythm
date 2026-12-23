# Resonance

Resonance is a generative music playground that runs in your browser. Each voice moves around its own path at its own speed and plays a note when it reaches a strike point. Because the speeds are chosen as whole numbers of turns over a shared cycle, the voices drift apart into intricate rhythms and then come back together exactly on a single shared pulse. You can watch it, listen to it, or open the editors and shape every part of the pattern: the rhythm, the instruments, the chords, the mix and the picture.

**Play it in your browser: https://nosrednub.com/resonance/**

There is also a smaller, self-contained portable player at https://nosrednub.com/resonance/player.html. It has the built-in scenes with a reduced set of controls, and it works as a single offline HTML file.

Sound starts after your first click or tap, because browsers don't allow pages to play audio on their own. Start with your device volume low.

**Install it as an app.** The studio works on phones, tablets and computers. In Safari on iPhone or iPad choose Share → Add to Home Screen; in Chrome or Edge choose Install. Once installed it opens full screen and works offline.

![Long Arc: thirty voices on Lissajous curves, a few seconds into a one-hour cycle](docs/screenshots/long-arc.jpg)
*Long Arc, the scene that opens first: thirty voices on Lissajous curves, here at 4×. Each voice sounds when its ring closes around a diamond on the strike line, and all thirty realign at the end of the hour. Feel, on the right, is the first tab.*

## Screenshots

![The Feel tab after the Tide mood](docs/screenshots/feel.jpg)
*Feel in Still Water after tapping the Tide mood: the lower dials (Depth, Space, Warmth, Drift), each with a line that says what it set, and the Mood chips. The panel now reads "Feels like Tide".*

![A Discovery v5 shuffle: three evenly spaced arms of one wave on the Orbits view](docs/screenshots/shuffle-v5.jpg)
*Discovery 76 · Moth Orbit, a v5 shuffle on Orbits, a third of the way through its 24-minute cycle: three copies of one pendulum wave started evenly spaced, so they turn as three matching arms, low notes inside and high outside. The two large voices at the bottom are the deep bass, which conducts: the chord changes on its strikes (Music → Chord progression).*

![The Share panel with a link to Discovery 1234](docs/screenshots/share.jpg)
*Share (beside Favorite) over Discovery 1234 · Lamplighter halfway through its cycle, its four bands of one wave mirrored about the strike line: the link is copied and always shown, and anyone can also type 1234 with v5 into Open discovery #.*

![The Shuffle options panel](docs/screenshots/shuffle-options.jpg)
*Shuffle options (the ▾ next to Shuffle) over Discovery 2026 · Cathedral Floor, a v6 shuffle of two shape layers: Open discovery # for a number or link someone sent, then mood, arrangement, how many notes, what to keep from this scene, and further down More like this and Add as layer. ← and → beside Shuffle step back and forward through the scenes you opened.*

![Between the Words: a Conversation of rings round a vertical line](docs/screenshots/between-the-words.jpg)
*Between the Words, a Conversation: twelve rings turn round the iris, and the voice sings only where enough of them cross the line together. Each note is a seed on the spiral, over the faint lattice of chords. Rhythm shows Rings, Agreement and how long a conversation lasts.*

![Pendulum Garden: a Harmonograph of three pens on damped pendulums](docs/screenshots/pendulum-garden.jpg)
*Pendulum Garden, a Harmonograph: three pens on damped pendulums swing fifths and fourths, each figure turning slowly as it shrinks toward the centre. A pen rings its two notes where it crosses the centre lines; the rig at the foot of the stage shows its pendulums. Visuals shows Line fade, Line width and Symmetry.*

![Many Voices, One Breath on the Spokes view](docs/screenshots/spokes.jpg)
*Many Voices, One Breath on Spokes: forty-eight voices breathe in and out along their spokes, six arms of one pendulum wave round the centre.*

![The Layers panel with Discovery 14184's two layers](docs/screenshots/layers-panel.jpg)
*Layers, in the left rail, lists Discovery 14184's two shape layers front first, each with an eye, Solo and a lock. The Halo pendulum is selected with its groups open, and the editor says "Editing · Halo".*

![A random scene drawn by Randomize](docs/screenshots/randomize.jpg)
*Randomize draws every setting at random. This is Random #123456, falling drops on Cascade in A♭ blues; its link `?r=123456&rv=1` opens the same scene anywhere.*

![Night mode sheet with Wind down chosen](docs/screenshots/night-mode.jpg)
*Night mode over Low Tide, with Wind down chosen: a timer, picture options and a note that your scene is left unchanged.*

![Long Arc raised to 88 voices on the Orbits view](docs/screenshots/voices-88.jpg)
*Every key of a piano: Long Arc raised to 88 voices (Rhythm → Orbital voices) on the Orbits view. The voices play in groups, each drawn as a band that rises from its inner, low notes to its outer, high ones; the bass has its own outer lane.*

![The studio on a phone, with the Feel panel open above the dock](docs/screenshots/phone.jpg)
*On a phone: the stage on top, one panel at a time, and a dock with Scene, Feel and the other tabs. The ⋯ button holds Shuffle, Night mode and the other tools.*

![Tidal Loom: 24 vibrating strings](docs/screenshots/tidal-loom.jpg)
*Tidal Loom in the Strings view. Twenty-four strings sound as they cross the centre line and realign after five minutes (2.5 minutes at 2×).*

![Low Tide: eight pendulums](docs/screenshots/low-tide.jpg)
*Low Tide in the Pendulums view, using Follow geometry. The shrinking rings show which notes are about to play.*

![Sixfold on the Polygon path with a straight strike line](docs/screenshots/repeating-groups.jpg)
*Repeating groups: Sixfold on the Polygon path with Strike line set to Straight, so every note arrives on the same vertical line under the top vertex.*

![The Music tab with Write progression open](docs/screenshots/progression.jpg)
*Music → Write progression in Still Water, with the "Open air" example applied: Dm(add9) – B♭maj7 – Fadd9 – Csus4, shown with the notes of each voiced chord.*

![First Rain with the Mix tab after Deep resonance](docs/screenshots/mix-resonance.jpg)
*First Rain in the Cascade view, with Mix → Deep resonance applied (Resonance 75%, Ambience 80%).*

![Zen mode: only the stage](docs/screenshots/zen.jpg)
*Zen mode hides the panels and leaves only the stage. This is Quiet Symmetry, thirty voices on a ten-minute cycle.*

## What it is

Imagine a set of planets orbiting a centre. One makes 5 turns in two minutes, another 7, another 11. Each plays a note when it passes the top. At the start they all sound together. Then they separate, and you hear patterns form as pairs and groups line up and drift apart again. At the end of the cycle every voice has completed a whole number of turns, so they all meet again exactly. The app calculates these reunions precisely and shows countdowns to the next full alignment and the next partial one.

That is the core idea, and the rest of the app builds on it. Voices can be orbits, pendulums, vibrating strings, ripples, falling drops or Lissajous figures. Notes come from a key and scale, follow a chord progression, and sit in order on the stage: low notes inside, high notes outside, like a pendulum wave. In every built-in scene and every new shuffle, the first time a group lines up its notes sweep upward from inside to outside. They are played by instruments synthesized in the browser over a sustained bass and chord pad. The timing runs on the Web Audio clock, so what you see and what you hear stay together.

The studio ships with twenty built-in scenes (Composition, top left; Scene on phones). A few good ones to start with:

- **Long Arc**: thirty voices on Lissajous curves that slowly separate and realign over one hour.
- **Still Water**: four orbits making 2, 3, 4 and 5 turns in 48 seconds, over a low root and a sustained pad.
- **Tidal Loom**: twenty-four strings over five minutes.
- **Low Tide**, **First Rain** and **Crossing Light**: pendulums, falling drops and moving targets.
- **Many Voices, One Breath**: forty-eight voices on Spokes. A slow breath at the centre sets the chords; six arms play one pendulum wave round the circle in turn, with starlight on the edge, over a 12-minute cycle ([notes](docs/compositions/many-voices-one-breath.md)).
- **Between the Words**: a Conversation. Rings that agree make a voice, with canons echoing it; each conversation ends with a singing bowl and a held silence, then the next begins.
- **Pendulum Garden**: a Harmonograph. Damped pendulums draw with three pens, each ringing two notes where it crosses the centre lines; every drawing turns, shrinks and settles, then the pendulums are swung again on the next chord.
- **Singing Sand**: fourteen voices on Plate. Each is a small wheel at the edge of a ringing plate; sand gathers on the lines of the patterns just struck, simple for low notes and intricate for high ones, and blooms into one figure when the voices meet ([notes](docs/compositions/singing-sand.md)).
- **Sixfold**: an example of repeating groups, a phrase copied around a path with gentle drift.
- **Five · Seven · Eleven** and **Three against Two**: classic polyrhythms you can hear clearly.

## Feature tour

Every feature is listed, with the tests that protect it, in [docs/FEATURES.md](docs/FEATURES.md).

### Find a tool

**Find a tool** is the search field at the top of the window, on computers and phones. Press **/** (or click or tap the field) and type a control's name or plain words: "slower", "fewer notes", "deep", "camera", "bass", "add layer". Use the arrow keys and Enter, or click a result, to jump straight to that control: the right tab or panel opens, the control is focused and briefly highlighted. If it needs something else first, such as the other arrangement, 3D or a pattern length, a note says what to choose. Searching never changes your scene.

### Feel

Feel is the first tab. Six big dials change the whole scene at once:

- **Pace**: how fast everything moves. Every voice keeps its exact meetings.
- **Density**: how many parts play. The highest, fastest parts rest first; the bass stays.
- **Depth**: body underneath (Resonance bloom, bass and pad).
- **Space**: room size and echoes.
- **Warmth**: softer note starts, longer tails and darker echoes.
- **Drift**: notes loosen slightly in time. Pitches never change.

Below the dials, **Mood** chips (Dawn, Night, Tide, Glass, Ember, Cathedral and Sleep) set Depth, Space and Warmth together in one tap. Sleep only moves toward calm. One drag or one tap is one undo step, and the other tabs still hold every detailed control.

### Night mode

**Night mode** (top bar; under ⋯ on phones) turns the open scene into a screen saver or a sleep-sounds player without editing it. Exit Night brings the scene back exactly as it was.

- **Screen saver**: the scene keeps playing, slower and dimmer, and drifts slowly so nothing stays put on the screen. Sound is optional.
- **Wind down**: parts drop out one at a time, the pace and the light fall, and it ends on a soft bed of sound before the fade.
- **Sleep sounds**: very sparse and quiet, with a near-black screen and a long fade at the end.

A timer (15 to 90 minutes, or All night at a quiet level for Screen saver and Sleep sounds) fades picture and sound together over 5 to 20 minutes, then stops. While Night plays, sound is gentler: soft note starts, no very high notes, a darker tone, and notes that would land together are strummed and softened instead of accented. Picture options are Warm colours, Black background and a dim bedside Clock, with a Brightness slider. The screen stays on while it plays, and the controls fade after a few seconds (tap to show them).

Set the volume as quiet as you can still hear it, and keep the phone away from the pillow. On iPhone and iPad, sound stops when the screen locks, so keep the screen on (Night dims it) and plug in. Resonance makes no health or sleep claims.

### Shuffle and discoveries

**Shuffle** (top bar) composes a new scene from a random discovery number. It uses **Discovery v7**, which picks one of ten kinds of scene and then a view or path for it, so every view (Spokes too) and every path turns up, and no single one passes 15 % of shuffles:
- copies of one pendulum wave set out as evenly spaced arms, or as a mirrored fan on Pendulums and Strings;
- waves at 2, 3 or 4 times the speed;
- a slow drone on the chord clock under waves;
- a wide-spaced wave nested inside another;
- a canon, or a call and answer, on a second shape layer;
- Repeating groups on paths whose corners fit the phrases, some in 3D;
- a scene inside a slow pattern halo;
- a Conversation: rings that sing where they agree, with canons;
- a Harmonograph: pens on damped pendulums, one chord a drawing.

About one scene in six walks Hexatonic or Octatonic chords instead of a progression. Some let the bass change the chord (swelling over the cycle or at the meetings), start Together, or strike at both ends of the swing, and each draws Chorus, Reflections, Room size and Shimmer for its mood.

Each scene has 20 to 30 notes by default (Shuffle options go up to 88). It starts as one line or as evenly spaced arms and returns there exactly. Bands run from low register inside to high outside, each in one instrument chosen for the mood. The slowest, deepest bass conducts: the chord changes on its strikes. Every scene is built on an original chord progression in one of six moods (Dawn, Night, Tide, Glass, Ember, Cathedral), transposed to a random key. The notes form a clean ladder that never rubs against the pad and keep the melody between E2 and C7. The name tells you the progression, for example *Discovery 1234 · Lamplighter*.

The **▾** next to Shuffle opens **Shuffle options**:

- **Mood** (or Any), **Arrangement** (Voices with their own speeds, Patterns of a repeated phrase, or Any) and a **Notes** range.
- **Keep** key, sound, look or rhythm from the open scene.
- **More like this**: same mood, arrangement, key and size with a new number. A Conversation or a Harmonograph gives another of its kind.
- **Add as layer**: shuffles a lighter scene and stacks it on this one as a shape layer, in the same key and chords.

The options are kept in your browser, and each new scene stores them, so its number still rebuilds it. **←** and **→** beside Shuffle go back and forward through the scenes you opened, edits included (the last 30). Library → Recent discoveries keeps your last twenty. To get a scene back, type its number into Library → Discovery number and press Recall discovery. **Version** is v7 by default; choose v6, v5, v4, v3, v2 or v1 to recall a number from an older version exactly as it was. A number and its version open the same scene in any browser, so sharing the number shares the discovery.

### Randomize

**Randomize** (top bar, beside Shuffle; under **⋯** on phones; key **D**) draws a scene from every setting in every tab: Individual voices or Repeating groups, voice count, turn counts of any whole numbers, starting angles, strike points, cycle, tempo, quantize, swing, drift and Start; each voice's role (Bass voices with Changes chord and Bass dynamics, drums), instrument, level, pan and steps; key, scale, chords, Melody shape, octaves, envelope and echo; the mix, Resonance, Chorus, Reflections and Shimmer; the view or path, palette, light, chains, pitch layout and 3D camera; and sometimes two or three shapes. Each view and path is equally likely. Unlike Shuffle it is not checked for calm, so some scenes are rough: press it again, Shuffle, or adjust. It never changes Master volume and keeps the note, ambience and effect levels in a safe range. It follows the **Keep** toggles in Shuffle options (key, sound, look, rhythm). Each scene is named *Random #123456* and shares as `?r=123456&rv=1`, so its link, Back, Undo, Recent discoveries, favorites and backups work as for a shuffle. A scene drawn on a phone stays within 48 voices and its link carries that limit.

### Share a discovery

**Share** (beside Favorite, top left; in the Scene panel on phones) makes a link to the open scene, such as `https://nosrednub.com/resonance/?d=1234&v=5`. On a phone it opens the share sheet; on a computer it copies the link and says *Link copied*. The link is always shown in the Share panel so you can copy it by hand. Opening it in any browser, or offline in the installed app, plays the same scene at the listener's own volume. The scene you had open stays one step back (**←**).

- A discovery's link carries its number (`d`), its version (`v`) and, for a steered shuffle, its Shuffle options (`o`). The version tag beside the title (for example **v7**) is the one to quote with the number. A link without a version opens the v5 scene, as it did before v6.
- A built-in composition shares its name, for example `?p=Low+Tide`.
- A random scene shares its number and generator version, for example `?r=123456&rv=1`, plus `o` for what it kept. Type *Random 123456* into Open discovery # to open the plain draw.
- Any other scene shares whole: an edited discovery or preset, a New scene, your own preset, a scene playing your own sounds. The link carries the scene itself, edits and sounds included, after `#sv=1&s=` (compressed, usually 1,000–4,000 characters), and Share says how long it is. It sits after `#`, so the scene is never sent to the web server. An edited discovery's note also gives its number, for the scene as first shuffled.
- A scene too long for a link (over 7,000 characters, such as one with many shapes) goes by file instead: Share says so; use Library → Export backup and send the file.

To open a number someone told you, type it into **Open discovery #** at the top of Library or in Shuffle options, choose its version (the newest is the default) and press Open. You can paste a whole link there too, which is how to open one inside the installed app, where there is no address bar. Find a tool knows *share*, *link*, *number* and *open discovery*.

### Voices, pitch and instruments

- **Up to 88 voices**, one per key of a piano, on computers (Rhythm → Orbital voices), and up to 48 on phones. Past 30 voices the notes play in groups, like copies of a pattern: every voice has its own note within its group. The sound budget adapts to the device, so a busy moment on a slower phone stays smooth.
- **Start** (Rhythm): As composed, Together (the voices in one line, to watch them separate) or Apart (spread most evenly just before they meet, to watch them come together), with Jump to together and Jump to apart. Only where playback starts moves.
- **Pitch layout** (Visuals): Low inside → high outside (the default), High inside → low outside, Voice order, or Speed order (the fastest voice inside, one pendulum wave). Low notes sit on inner orbits, short pendulums, left strings and inner group lanes. Bass voices are drawn larger on their own lane.
- **Melody shape** (Music): Scale steps, Chord arpeggio or Pentatonic give the melody voices one ordered set of notes, voice 1 lowest. As composed keeps each voice's own pitch.
- **Instruments**: Felt Piano, Glass Bell, Celesta, Wood Marimba, Vibraphone, Harp, Kalimba, Singing Bowl, Soft Pad and Warm Bass are synthesized once per note in the browser (no samples) and played back cheaply. The original synth sounds are still there and sound exactly as before.

### Views and arrangements

The left rail offers three ways of arranging a scene, and you can switch between them at any time. Each arrangement keeps its own edits.

- **Individual voices** gives every voice its own speed and trigger. It has eight views: Orbits, Pendulums, Strings, Ripples, Lissajous, Cascade, Spokes and Plate, where sand gathers on the lines of a ringing plate. Changing the view during playback keeps the music running.
- **Repeating groups** takes a short phrase of notes and copies it around a path: Circle, Polygon, Star, Petals or Pendulum. You choose how many groups, copies and notes there are, the note order, the spacing and how much the notes and groups drift apart. These paths can be shown in 2D or as an interactive 3D scene: drag the stage, or turn **Camera tilt** and **Camera turn** in Visuals. **Strike line** (in Visuals) can be Curved or Straight. Straight lines every note up on one line at the moment it strikes, so you can see a sound coming.
- **Conversation** (the Iris tile) turns rings of whole-number speeds round a vertical line. The voice sings only where enough rings cross the line together (**Agreement**), chosen by a seeded voice-leading draw (**Temperature**), with up to four **Canons**. A conversation lasts a set number of notes (**Context length**), then a singing bowl, a silence and the next one. Visuals draws each note as a seed on a spiral (**Spiral angle**), with **Attention threads** and the **Lattice** of chords behind.

Visuals also has **Spokes** (each voice breathes in and out along its own spoke), **Speed order** in Pitch layout (the fastest voice inside, one pendulum wave), **Copies share rings** (copies of a voice group on one set of rings, turning as true rotations) and **Chains** (each voice group threaded on one line). They change only the drawing.

### Triggers

In Rhythm, **Note trigger** decides where notes sound for individual voices: **Play point** (the top of the path, or each centre crossing for pendulums and strings), **Follow geometry** (each view's own targets, such as a pendulum's edges and centre), **Custom points** (click the track to add strike points), **Angular coincidence** (two voices passing the same angle), **Path intersections** (neighbouring paths crossing) and **View rhythm** (a rhythm of the view's own: a bell's long-short lilt on Pendulums, a bow's growing lilt on Strings, a tilted gate's roll on Orbits, a wavefront on Ripples, terraces on Cascade, a ring on Spokes and a knot of long and short gaps on Lissajous; each has one dial, such as Bell angle, Gate tilt or Figure ratio). A shrinking ring around a diamond shows a note that is about to play. Visuals → Cue lead sets how early it appears.

**Points per turn** (top of Strike points in Rhythm and Visuals) puts one to four evenly spaced strike points on every voice's path, such as both sides of Long Arc's figures, and **Rotate points** turns them. Repeating groups have **Points per lap**, for example both ends of the Pendulum path, or **Every corner** of a polygon or star. Points are whole divisions of a turn, so every scene still returns exactly.

**Start** (Rhythm → Cycle & tempo) can begin **Together**, with the voices in one line, to watch them separate, or **Apart**, spread just before they meet, to watch them come together. **Jump to together** and **Jump to apart** move there now. Only where playback starts changes, never the music.

### Chords and progressions

Music sets the key, scale (thirteen choices), the main instrument, a second blended instrument and the bass. With **Chord progression** on, the harmony moves through a sequence of chords on its own clock, and the struck notes, bass and pad all follow it.

**Write progression** lets you type a progression: chord names such as Am, B♭maj7, Csus4, Dm(add9) and slash chords such as C/E, or roman numerals in the current key such as I, ii7, V7, ♭VII and viiø7. **Voice leading** set to Smooth keeps shared notes in place from chord to chord. The Examples menu has starting points such as "Home and away" (I–IV–V–I) and "Open air". In Custom chords, Invert up and Invert down change a single chord, and you can enter any root and set of semitone intervals. A progression written in numerals is saved as fixed chords, so changing Key afterwards doesn't transpose it.

**Harmony walk** (under Write progression) writes a progression that travels from chord to chord by one smooth step at a time, keeping two notes and moving one: **Hexatonic** (6 chords), **Octatonic** (8), **Every chord once** (all 24 major and minor chords) or a seeded **Free walk**, with optional sevenths or ninths. **Scale follows chord** lets the melody take each chord's own scale, so it follows chords outside the key.

**Bass voices** (Individual voices): **Add bass voice** in Parts adds a slow bass that strikes each chord's bass note. Turn on **Changes chord** and the chords move on its strikes, so the bass conducts. **Bass dynamics** can swell over the cycle (Cycle arc) or peak when the melody lines up (Meetings). **Bass voice octave** in Music takes the struck bass down to Deeper (−2), never below A0.

### Resonance and the mix

The Mix tab balances struck notes, ambience (bass, chord pad and Air, a soft filtered noise) and effects (reverb and echo). Presets are **Clear notes** (the default), **Original** and **Dry notes**. **Ducking** briefly lowers the ambience as each note lands so the notes stay clear.

**Space & depth** (Mix) adds three opt-in effects, all off at 0%: **Chorus** widens the notes with slow detuned copies (**Chorus rate** sets their drift), **Reflections** adds the first echoes of a room (**Room size** spaces them) and **Shimmer** adds a soft halo an octave and a twelfth above each note, in the reverb.

**Resonance** adds depth when many notes hit together: a low body under each note, strings tuned to the key that ring in sympathy, and a deep bloom at full alignments. **Deep resonance** is a one-click setting (Resonance 75%, Ambience 80%). At 0% the sound is exactly the original.

### Shapes and layers

For individual voices, the **Parts** tab (called Layers before 2026-12-22) edits one voice at a time: name, role (melody, bass or drum), instrument, volume, pan, solo, speed and timing, plus a **Step pattern** of up to 16 steps. For repeating groups, Layers sets the instrument, volume, pan, solo and mute of each group.

The stage is a layered drawing. **Layers**, in the left rail (the Scene panel on phones), is the one list of its shape layers. Each row has an eye (show or hide the drawing), a speaker (mute its sound), Solo and a lock. Pick a row, **Add shape** (a shape tile, **Draw path** or a shuffled shape), **Duplicate shape**, **Delete shape**, **Send back** and **Bring forward**. **Edit shapes** in the Layers header shows the picked layer's frame on the stage, to move, resize and rotate, and its properties on the right: name, hide and mute, size, **Edit path points** (drag, insert and delete vertices), repeats as offset copies or a ring, and its own sound. Up to twelve layers are supported.

### Library, favorites and backups

Your last scene is remembered in the browser and reopens, paused, the next time you visit. **Save as preset** stores a named copy in the Composition list; presets and favorites can be renamed and deleted. **Favorite** (the star) keeps a full snapshot including your edits. Library → **Export backup** downloads a JSON file with the current scene, saved presets, favorites and recent discoveries, and **Import backup** merges it back in. Everything is stored in the browser for that site only, so export a backup before clearing browser data or moving to another browser.

### Zen, recording and other tools

- **Zen** (or press Z, double-click the stage, or double-tap it on a phone) hides the panels. Escape brings them back. F toggles fullscreen.
- **Hide one side panel** on a computer with the small tabs at the top corners of the stage, or press [ for the scene rail and ] for the editor. The stage widens; a Scene or Editor tab at the edge brings the panel back. The browser remembers your choice.
- **● Record** captures the studio as a WebM video (1080p or 720p, 24, 30 or 60 fps) or as audio only, with an optional automatic stop time.
- **Clean output** opens a separate window with just the stage, for screen capture tools such as OBS.
- **Find a tool** (or press /) searches every control by name, including plain words, and jumps to it (see [Find a tool](#find-a-tool)).
- **Guide** walks through the studio in seventeen short steps, from Play and Feel to Find a tool; each step opens the controls it talks about. Hover over or focus any ? for tips; on a touch screen, press and hold.
- Undo and redo (Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z) keep the last 50 edits.
- **Speed** above the stage slows the whole scene down to 1/256× or speeds it up to 32×.

## Quick start: try these

1. **Hear the reunions.** Open the site and press Play on Long Arc. Watch for rings closing on the diamonds. Set Speed to 4× to hear it develop faster.
2. **Change the feel.** On the Feel tab, tap a Mood such as Glass or Cathedral, then turn Density down and back up while it plays. Undo goes back one step.
3. **Shuffle with intent.** Press the ▾ next to Shuffle, pick a mood such as Tide, and press Shuffle now. Like it? Press More like this. Press ← to go back to the scene before.
4. **Try Night mode.** Press Night mode (⋯ on phones), choose Wind down with a 15 min timer and press Start. Tap the screen to show the controls; Exit Night returns your scene unchanged.
5. **Hear a deeper sound.** Open the Mix tab and press **Deep resonance**. Move the Resonance dial between 0% and 75% to compare.
6. **Hear a conversation.** Choose Between the Words under Composition and press Play. Watch the notes said count up; in Rhythm, raise Agreement for fewer, stronger notes.
7. **Write your own progression.** Choose Still Water. In Music, open **Write progression**, pick an example such as Open air, or type `Am F C G`, then press **Apply progression**.

## Run it locally

You need [Node.js](https://nodejs.org/) 24 or later and npm.

```sh
cd resonance-desktop
npm ci
npm run dev
```

Open the local address Vite prints.

Other commands, all run from `resonance-desktop`:

| Command | What it does |
| --- | --- |
| `npm run test:engine` | Deterministic timing, rendering, audio, Night, Shuffle, musicality and storage tests on virtual clocks |
| `npm run test:studio` | The desktop and phone browser suites: the real studio in muted, installed Google Chrome (Playwright Core), phones emulated with touch |
| `npm run build` | Type-checks and builds the production site into `dist/`, with an offline service worker |
| `npm run preview` | Serves the production build locally |
| `npm run player` | Regenerates the portable `Resonance-Player.html` |
| `npm run screenshots` | Re-captures the images in `docs/screenshots/` using installed Chrome |
| `node scripts/musicality.mjs all --seeds 40` | Musicality report: every preset and 40 Shuffle numbers per version, worst first |

`npm run screenshots -- zen night-mode` re-shoots only the named images. The musicality checker also reports one scene, for example `node scripts/musicality.mjs preset "Long Arc"` or `node scripts/musicality.mjs discovery 1234`. It measures what makes the music calm rather than random (one note per voice, no semitone rubs, wide low spacing, notes ordered with position, sparse hits between alignments), and the engine tests hold the built-in presets (except the deliberately lively Ember Dance) and Shuffle v3 to v7 to that "calm bar" (a v6 or v7 scene's shape layers are heard together); older Shuffle versions are recorded as ceilings that must not get worse. See [docs/musicality.md](docs/musicality.md).

## Deployment

Every push to `main` runs `.github/workflows/pages.yml`. It installs dependencies, runs the engine tests, builds the studio, rebuilds the portable player and copies it in as `player.html`, and publishes the result to GitHub Pages. A separate job runs the desktop and phone browser suites (`npm run test:studio`) on the same push; it is reported on its own and does not hold up the deploy yet. You can also start the workflow by hand from the Actions tab.

## Project layout

- `resonance-desktop/` is the current app (version 0.10.0 plus unreleased additions): React, TypeScript and Vite. Read its [README](resonance-desktop/README.md) for the detailed user guide.
- `resonance/` is the legacy 0.3.0 version, kept for reference.
- `Resonance-0.2.0.zip` is an archive of version 0.2.0.
- `docs/screenshots/` holds the images in this README. `docs/FEATURES.md` is the feature registry, `docs/musicality.md` explains the musicality checker, and `docs/plans/` holds design plans.
- `CLAUDE.md` holds the working agreements for Claude Code sessions on this project.
- `.github/workflows/pages.yml` builds and deploys the site.

## Browser notes

Resonance uses the Web Audio API and Canvas and runs in current browsers on computers, phones and tablets. Google Chrome is recommended for recording, which uses WebM capture and may be unavailable in other browsers. Audio starts only after you click, tap or press a key. Phones get a touch layout with a dock, larger controls and up to 48 voices; the automated phone suite runs in emulated Chrome, and real-device checks (especially iPhone) are still in progress. On iPhone, sound stops when the screen locks. The app asks iOS to play through the ring/silent switch; that still needs confirming on real devices. Saved presets, favorites and your last scene live in that browser's storage for this site.

## More documentation

- [docs/FEATURES.md](docs/FEATURES.md) lists every feature, where it is, its Find a tool names and the tests that protect it. `tests/features.test.mjs` and the Find a tool sweeps in the browser suites check it.
- [resonance-desktop/README.md](resonance-desktop/README.md) is the detailed user guide, with step-by-step listening tests.
- [resonance-desktop/ROADMAP.md](resonance-desktop/ROADMAP.md) lists what is built, what is partly done and what is planned.
- [resonance-desktop/HANDOFF.md](resonance-desktop/HANDOFF.md) contains development notes and verification records.
- [resonance-desktop/REGRESSION.md](resonance-desktop/REGRESSION.md) describes the test coverage and the change policy.
- [resonance-desktop/docs/feel-controls.md](resonance-desktop/docs/feel-controls.md) and [resonance-desktop/docs/instruments.md](resonance-desktop/docs/instruments.md) describe the Feel dials and the rendered instruments.
- [docs/musicality.md](docs/musicality.md) explains the musicality checker and the calm bar.

## License

All rights reserved. No license has been granted yet. The source is public to read, but choosing an open-source license is left to the owner.
