# Resonance

Resonance is a generative music playground that runs in your browser. Each voice moves along its own path at its own speed and plays a note when it reaches a strike point. The speeds are whole numbers of turns over a shared cycle, so the voices drift apart into intricate rhythms and then meet again exactly. Watch it, listen to it, or open the editors and shape the rhythm, the sounds, the chords, the mix and the picture.

**Play it in your browser: https://nosrednub.com/resonance/**

A smaller portable player with the built-in scenes works as a single offline HTML file: https://nosrednub.com/resonance/player.html.

Sound starts after your first click or tap. Start with your device volume low. The studio works on phones, tablets and computers; to install it, choose Share → Add to Home Screen in Safari, or Install in Chrome or Edge. Installed, it opens full screen and works offline.

![Long Arc: thirty voices on Lissajous curves, a few seconds into a one-hour cycle](docs/screenshots/long-arc.jpg)
*Long Arc: thirty voices on Lissajous curves, here at 4×. Each voice sounds when its ring closes around a diamond on the strike line, and all thirty meet again at the end of the hour. Feel, on the right, is the first tab.*

What's new is in [CHANGELOG.md](CHANGELOG.md). Every feature, with the tests that protect it, is in [docs/FEATURES.md](docs/FEATURES.md). The detailed user guide is [resonance-desktop/README.md](resonance-desktop/README.md).

## Try these first

1. **Hear the meetings.** Press Play on Three Choirs, the scene that opens first. Three copies of one phrase begin as a single chorus, slowly part and come back together. Then choose Long Arc, and watch its rings close on the diamonds.
2. **Change the feel.** On the Feel tab, tap a Mood such as Glass, then turn Density down and back up. Undo goes back one step.
3. **Shuffle.** Press Shuffle for a calm new scene. Press ▾ beside it, pick a mood such as Tide and press Shuffle now. Like it? Press More like this. ← goes back.
4. **Make a scene.** Press New scene and choose how it moves, its voices, how they meet, its harmony, its sounds and its colours, one step at a time.
5. **Watch sand sing.** Choose Singing Sand under Composition: sand gathers on the lines of a ringing plate.
6. **Hear a conversation.** Choose Between the Words. In Rhythm, raise Agreement for fewer, stronger notes.
7. **Follow a pen.** Choose Pendulum Garden: four pens on swinging pendulums ring where they cross the centre lines.
8. **Pick a sound by ear.** In Music, press ▶ beside Instrument and move through the list to hear each sound. Sound designer, further down, makes one of your own.
9. **Share it.** Edit a scene and press Share. The link opens it, edits included, in any browser.
10. **Try Night mode.** Press Night mode (⋯ on phones), choose Wind down and press Start. Exit Night returns your scene unchanged.

Lost? Press **/** and type what you want, such as "slower", "bass" or "camera". The **Guide** in the header walks through the studio in seventeen short steps.

## Scenes and arrangements

The studio has forty-six built-in scenes (Composition, top left; Scene on phones). A few to start with:

- **Long Arc**: thirty voices on Lissajous curves that separate and meet again over one hour.
- **Still Water**: eight orbits making 2 to 9 turns in 48 seconds, over a low root and a soft pad.
- **Tidal Loom**: twenty-four strings over five minutes.
- **Low Tide**, **First Rain** and **Crossing Light**: pendulums, falling drops and moving targets.
- **Many Voices, One Breath**: forty-eight voices on Spokes, six arms of one pendulum wave round a slow breath ([notes](docs/compositions/many-voices-one-breath.md)).
- **Between the Words**: a Conversation. Rings that agree make a voice, with canons echoing it.
- **Pendulum Garden**: a Harmonograph. Damped pendulums draw with four pens; each drawing is one chord.
- **Singing Sand**: seventeen voices on Plate. Sand gathers on the lines of the patterns just struck and blooms into one figure when the voices meet ([notes](docs/compositions/singing-sand.md)).
- **Sunflower**: twelve voices on Seeds, on every Fibonacci number from 3 to 89 and four Lucas numbers between them. Each strike drops a seed a golden angle round from the last, and the sunflower head is whole when the voices meet ([notes](docs/compositions/sunflower.md)).
- **Rose Window** and **Mandala**: chains of turning arms on Epicycles. The last arm's tip draws a six-fold rose once a minute, or an eight-fold mandala over five, and the figure closes exactly as the voices come home together ([notes](docs/compositions/epicycles.md)).
- **Venus Rose** and **Resonant Chain**: planets on Orrery. Venus orbits 13 times while Earth orbits 8, so the line between them weaves a five-petal rose and their conjunctions trace a pentagram; Resonant Chain plays the seven planets of TRAPPIST-1 on their chain of ratios, and three voices that begin it again ([notes](docs/compositions/orrery.md)).
- **Mediant**: arithmetic on Farey. The rim is one cycle, and every strike is a fraction of it with its own circle. Twenty-two voices share the fractions out, one voice each ([notes](docs/compositions/farey.md)).
- **Evensong**: change ringing on Ringing. Eight bells ring 112 orders, neighbours swapping between rows, and no order comes twice before they come round ([notes](docs/compositions/ringing.md)).
- **Daybreak**: a scene that unfolds on Orrery. Bass, piano and harp begin, glass and then celesta join with a new chord each until seventeen voices play, each lighting its lines as it plays, then leave again, under a moon that brings each chord, over 5 minutes 20 seconds.
- **Three Choirs**, **Cloister** and **Fountain**: repeating groups whose copies start as one great chorus, part, and return as one. Sixty notes opening on a circle, sixty walking a square court, and sixty-four falling outward from high notes in the middle ([notes](docs/compositions/chorus.md)).
- **Silk** and **Rosette**: gratings on Moiré. Each voice turns a fine grating, and where two overlap their interference draws huge, slow fans and swirls that open and close as often as the voices' turns differ, and clear when they meet ([notes](docs/compositions/moire.md)).
- **Corner to Corner** and **Carom**: balls on Billiards. Each rolls round its own table and plays the cushions it meets, two against three or three against four, and all come home to the top corner together ([notes](docs/compositions/billiards.md)).
- **Ground in G Minor**, **Broken Chords in C** and **Prelude in C**: Pieces. Slow piano music after Handel's Passacaglia and Bach's Prelude in C, with voices improvising variations over the ground, or the prelude played as written ([notes](docs/plans/pieces.md)).
- **Christmas**, a group of six at the end of the list: Silent Night, Shchedryk, Veni Emmanuel, Greensleeves, In the Bleak Midwinter and Star over Bethlehem. Carols and an original, each with its tune or its star at the heart of a polyrhythm ([notes](docs/compositions/christmas.md)).
- **Sixfold**: repeating groups, a phrase copied around a path with gentle drift.
- **Five · Seven · Eleven** and **Three against Two**: classic polyrhythms you can hear clearly.

Every scene is one of five arrangements, chosen on the left. Each keeps its own edits, so you can switch back at any time.

- **Individual voices**: every voice has its own speed. Fifteen views: Orbits, Pendulums, Strings, Ripples, Lissajous, Cascade, Spokes, Plate, Seeds, Epicycles, Orrery, Moiré, Billiards, Farey and Ringing.
- **Repeating groups**: a short phrase copied around a path (Circle, Polygon, Star, Petals, Pendulum, Square, Rectangle or Cross), in 2D or 3D.
- **Conversation** (the Iris tile): rings turn round a vertical line, and a voice sings only where enough of them cross it together.
- **Harmonograph** (the Rosette tile): pens on damped pendulums draw slowly turning figures and ring where they cross the centre lines.
- **Pieces** (the Wheel tile): slow piano music. Voices improvise variations over a repeating ground, a piece plays as written (twelve public-domain scores by Satie, Bach, Chopin, Schumann, Liszt, Beethoven and Tchaikovsky, or a MIDI file you open), or your MIDI keyboard drives the stage. They play a Grand Piano with its pedal. The Lake draws each note as a light landing on night water, with the bars so far as hills; the Score wheel draws each ground as a ring inside the last.

![Singing Sand on the Plate view](docs/screenshots/singing-sand.jpg)
*Singing Sand on Plate, just after the opening meeting. Each voice is a small wheel at the edge of the plate. As it touches, the plate rings in that voice's pattern, and the sand runs to the pattern's still lines.*

![Sunflower on the Seeds view](docs/screenshots/sunflower.jpg)
*Sunflower on Seeds, 26 seconds before the reunion. Each strike has dropped a seed a golden angle round from the last, low notes near the centre and high notes near the rim. When all the voices meet, the head is whole. The picture shows the scene before it had twelve voices.*

![Mandala on the Epicycles view](docs/screenshots/mandala.jpg)
*Mandala on Epicycles, 4 seconds before the reunion, drawn with eight of its twelve arms. They turn on the joints of the arms inside them, and the last arm's tip has drawn nearly all of an eight-fold figure. As the voices come home together, the figure closes and lights up whole.*

![Venus Rose on the Orrery view](docs/screenshots/venus-rose.jpg)
*Venus Rose on Orrery, half a minute before the reunion. Faint lines join Earth to Venus and Mercury as they move (the scene now weaves nine more voices inside them). The five points where Venus and Earth lined up with the Sun are joined in turn, the pentagram of Venus, and the figure closes when all the planets meet.*

![Mediant on the Farey view](docs/screenshots/mediant.jpg)
*Mediant on Farey, two thirds of the way round. The rim is the whole cycle, and a circle stands over each fraction where a voice strikes: the heart over the full alignment, then 1/2, then 1/3 and 2/3. Circles the hand has passed stay lit. All the voices ride the hand and touch the rim as they play.*

![Evensong on the Ringing view](docs/screenshots/evensong.jpg)
*Evensong on Ringing, two thirds of the way round. Each strand is a bell and each bead a strike, first place innermost. Neighbours cross as they swap, and the heavier strand is the first bell, hunting out and back. The braid closes at the top as the bells come round.*

![Silk on the Moiré view](docs/screenshots/silk.jpg)
*Silk on Moiré, 48 seconds into its four-minute cycle. Four voices each turn a fine ring grating (the scene now has six), centred a little toward it; where neighbouring gratings overlap, their interference glows as fans of soft rays. The fans open as the voices drift apart and close again as they meet.*

![Carom on the Billiards view](docs/screenshots/carom.jpg)
*Carom on Billiards. Each ball rolls round its own table, low notes inside, and plays each cushion as it meets it. The gold lines are the whole weave of the largest table's slope. All the balls come home to the top corner together.*

![Between the Words: a Conversation of rings round a vertical line](docs/screenshots/between-the-words.jpg)
*Between the Words, a Conversation: twelve rings turn round the iris, and the voice sings only where enough of them cross the line together. Each note is a seed on the spiral, over a faint lattice of chords. Rhythm shows Rings, Agreement and how long a conversation lasts.*

![Pendulum Garden: a Harmonograph of three pens on damped pendulums](docs/screenshots/pendulum-garden.jpg)
*Pendulum Garden, a Harmonograph: three pens swing fifths and fourths, each figure turning slowly as it shrinks toward the centre. The rig at the foot of the stage shows the pendulums. Visuals shows Line fade, Line width and Symmetry.*

![Many Voices, One Breath on the Spokes view](docs/screenshots/spokes.jpg)
*Many Voices, One Breath on Spokes: forty-eight voices breathe in and out along their spokes, six arms of one pendulum wave round the centre.*

![Tidal Loom: 24 vibrating strings](docs/screenshots/tidal-loom.jpg)
*Tidal Loom on Strings: twenty-four strings sound as they cross the centre line and meet again after five minutes (2.5 minutes at 2×).*

![Low Tide: eight pendulums](docs/screenshots/low-tide.jpg)
*Low Tide on Pendulums, using Follow geometry. The shrinking rings show which notes are about to play.*

![Sixfold on the Polygon path with a straight strike line](docs/screenshots/repeating-groups.jpg)
*Repeating groups: Sixfold on the Polygon path with Strike line set to Straight, so every note arrives on one vertical line under the top corner.*

## Shuffle, Randomize and New scene

- **Shuffle** builds a calm new scene from a discovery number. It uses **Discovery v8**: every voice has a note of its own, 12 to 48 of them. It draws one of fifteen kinds of scene (waves, arms, octaves, canons, answers, rounds, choirs whose copies part and meet, a Conversation or a Harmonograph among them) and a view or path for it. Each keeps low notes inside and high notes outside, and returns exactly.
- **Shuffle options** (▾ beside Shuffle) choose the mood, arrangement and number of notes, and what to keep from this scene. **More like this** gives a new number of the same kind. **Shuffled shape**, in Layers under Add shape, stacks a lighter shuffle on this scene.
- **← and →** step through the last 30 scenes you opened, edits included.
- **Randomize** (beside Shuffle, or Shift+D) draws a scene by chance, from a wider range than Shuffle. Every voice still has a note of its own.
- **New scene** walks you through six steps while the stage plays: how it moves (a view, a path, Iris, Rosette or a piece), voices and symmetry, how they meet, harmony, sounds and colour and light. Each choice is one Undo step; Finish keeps it as a normal scene.
- A discovery number and its version open the same scene in any browser. Library → Open discovery # opens one; Version is v8 by default, and v1 to v7 still recall exactly.

![A Discovery v7 shuffle on Spokes](docs/screenshots/shuffle-v7.jpg)
*Discovery 1576 · First Light, a v7 shuffle on Spokes, a view v6 never drew: an Octaves scene of twenty-five voices, waves at whole multiples of one speed, low notes near the centre.*

![The Shuffle options panel](docs/screenshots/shuffle-options.jpg)
*Shuffle options over Discovery 2026 · Cathedral Floor, a v6 shuffle of two shape layers: Open discovery # for a number or link someone sent, then mood, arrangement, how many notes, what to keep, and further down More like this and Add as layer.*

![New scene, step 1: how it moves](docs/screenshots/new-scene.jpg)
*New scene, step 1 of 6: the tiles for every view and path, Iris and Rosette. Choosing Pendulums changed the stage at once; the badge at the top says whether the scene is Calm or Lively.*

![A random scene drawn by Randomize](docs/screenshots/randomize.jpg)
*A scene drawn by Randomize before version 2, Random #123456. Its link `?r=123456&rv=1` still opens the same scene anywhere.*

![A Discovery v5 shuffle: three evenly spaced arms of one wave on the Orbits view](docs/screenshots/shuffle-v5.jpg)
*Discovery 76 · Moth Orbit, recalled as v5 on Orbits: three copies of one pendulum wave turn as matching arms, low notes inside and high outside. The two large voices at the bottom are the deep bass, which changes the chord on its strikes.*

## Sound

- **Feel**, the first tab, has six dials that change the whole scene at once: Pace, Density, Depth, Space, Warmth and Drift. Mood chips (Dawn, Night, Tide, Glass, Ember, Cathedral, Sleep) set several together.
- **Instruments** are synthesized in the browser: Felt Piano, Glass Bell, Celesta, Wood Marimba, Vibraphone, Harp, Kalimba, Singing Bowl, Soft Pad and Warm Bass, plus the original synth sounds.
- **Sustained bass**: Drawbar Organ, Low Strings and Breath Sub hold a Bass voice's note nearly level under the scene, low and clear of the melody. New scene offers them as bass families.
- **▶** beside every instrument menu lets you hear each sound before choosing: move through the list and it plays the chord playing now.
- **Every sound in this scene** (Music) lists every part with its sound, shape by shape, so you can re-voice the whole scene in one place; S plays one part alone. The line under Instrument says how many parts play it.
- **Sound designer** (Music) shapes a rendered instrument, or one of the original sounds itself, into a sound of your own. Saved sounds join every instrument menu and travel in backups and share links.
- **Chords**: turn on Chord progression and the notes, bass and pad follow it. **Write progression** takes chord names (Am, B♭maj7, C/E) or numerals (I–IV–V–I). **Harmony walk** travels from chord to chord one smooth step at a time.
- **Mix**: Clear notes, Original or Dry notes; **Resonance** adds body and a bloom when notes align (Deep resonance is one click); **Space & depth** adds Chorus, Reflections and Shimmer.

![The Sound designer in the Music tab](docs/screenshots/sound-designer.jpg)
*The Sound designer, starting from Glass Bell: Brightness and Ring time turned up. Play it on the keyboard below the dials, then save it to use in any scene.*

![Every sound in this scene](docs/screenshots/sounds-overview.jpg)
*Every sound in this scene, in Many Voices, One Breath: one row per voice group, with the Bass group's two voices folded out (Warm Bass and Soft Pad). Each row has the same menu and ▶ as the part's own.*

![The ▶ sound list beside Instrument](docs/screenshots/listen.jpg)
*▶ beside Instrument opens the sounds by family, each with a few words. Moving to one plays it over the chord playing now; Enter chooses it.*

![The Feel tab after the Tide mood](docs/screenshots/feel.jpg)
*Feel in Still Water after tapping the Tide mood: each dial has a line that says what it set, and the panel reads "Feels like Tide".*

![The Music tab with Write progression open](docs/screenshots/progression.jpg)
*Music → Write progression in Still Water, with the "Open air" example applied: Dm(add9) – B♭maj7 – Fadd9 – Csus4.*

![First Rain with the Mix tab after Deep resonance](docs/screenshots/mix-resonance.jpg)
*First Rain on Cascade, with Mix → Deep resonance applied (Resonance 75%, Ambience 80%).*

## Rhythm

- **Note trigger** (Rhythm) sets where notes sound: the play point, each view's own targets, points you place, voices passing each other, paths crossing, or **View rhythm**, a rhythm from the view's own shape (Bell, Bow, Gate tilt, Wavefront, Terraces, Breath or Knot).
- **Points per turn** adds evenly spaced strike points on every path, such as both sides of each figure; repeating groups have **Points per lap**. Every scene still returns exactly.
- **Start** can begin **Together**, to watch the voices separate, or **Apart**, to watch them come together.
- **A voice's note** (Parts): **Plays A4** names what the picked voice plays; choose another note there. **Add voice** is at the top.
- **Key and pitch**: press the key under the stage to change it, or to move the whole scene down or up by a half tone, a whole tone or an octave.
- **Add bass voice** (Parts) adds a slow bass on each chord's root; turn on **Changes chord** and the chords move on its strikes.
- Up to **88 voices** on a computer (48 on a phone), one per key of a piano.

![Long Arc raised to 88 voices on the Orbits view](docs/screenshots/voices-88.jpg)
*Every key of a piano: Long Arc raised to 88 voices (Rhythm → Orbital voices) on Orbits. Each group is a band rising from its low notes inside to its high notes outside; the bass has its own outer lane.*

## Visuals

- Change the **View** (or the **Path** for repeating groups) while it plays; the music keeps going.
- **Pitch layout** puts low notes inside and high outside, or orders voices by speed. **Copies share rings** and **Chains** show how copies of a wave line up.
- Repeating groups can be 3D: drag the stage, or turn **Camera tilt** and **Camera turn**.
- **Detail** (Auto, Full or Light) keeps the picture smooth on slower devices.
- **Zen** (Z, or double-click the stage) hides the panels; **[** and **]** hide one side panel. **● Record** captures video or audio, and **Clean output** opens just the stage for screen capture.

![Zen mode: only the stage](docs/screenshots/zen.jpg)
*Zen hides the panels and leaves the stage. This is Quiet Symmetry, thirty voices on a ten-minute cycle.*

## Layers and Parts

- **Parts** (called Layers until 2026-12-22) edits one part at a time: a voice, a group, a Conversation part or a pen. Each has its own instrument, volume, pan, Solo and Mute; a voice also has a role, timing and a step pattern.
- **Layers**, in the left rail, lists the scene's shape layers, front first. With two or more, each row has an eye (show or hide), a speaker (mute), Solo and a lock; the arrow opens its groups. **Add shape**, **Duplicate shape**, **Send back** and **Bring forward** are there too.
- **Edit shapes** (the pencil in the Layers header) shows the picked layer's frame on the stage, to move, resize and rotate, and its properties on the right. Pick another row and the editor follows it.
- **A shape's own sound and mix.** With a shape picked, **Music** and **Mix** show its settings: its instrument, octave, envelope, level, pan and effects send. Each follows the scene until you change it there; a gold dot marks what the shape keeps, and **Reset to scene** follows the scene again. Key and chords stay shared, so every shape stays in tune.
- **Editing**, at the top of the editor, names the scene, shape and part being edited. **Whole scene** goes back to the scene.

![The Layers panel with Discovery 14184's two layers](docs/screenshots/layers-panel.jpg)
*Layers lists Discovery 14184's two shape layers, front first, each with an eye, a speaker, Solo and a lock. The Halo pattern is selected with its groups open, and the Editing line above Parts names it.*

## Sharing and saving

- **Share**, in the header, makes a link to the open scene: a discovery's number (`?d=1234&v=7`), a built-in's name (`?p=low-tide`), or any other scene whole, edits and your sounds included. The address bar always holds the same link. On a phone Share opens the share sheet.
- **Open discovery #** (at the top of Library) opens a number or a pasted link.
- Your last scene reopens next time. **Save this scene**, under Open a scene, keeps a named copy, **Favorite** keeps a snapshot, and Library → **Export backup** saves everything to a file.

![The Share panel with a link to Discovery 1234](docs/screenshots/share.jpg)
*Share over Discovery 1234 · Lamplighter, recalled as v5: the link is copied and always shown. Anyone can also type 1234 with v5 into Open discovery #.*

## MIDI and DAWs

Mix → MIDI → **Connect MIDI** (Chrome, Edge or Firefox on a computer; Safari has no Web MIDI):

- play a MIDI keyboard over the scene, with velocity and the sustain pedal;
- record chords into the progression, or play chords into the scene live;
- map knobs and faders to the Feel dials and Mix levels;
- send the notes and clock to a DAW such as Logic Pro or Bitwig, to play them on its instruments. **DAW setup** in the panel has the steps (on a Mac, the IAC Driver).
- play a piece on Pianoteq: send the notes over the IAC Driver, and in a piece set **Your playing** to Silent so Pianoteq plays your keyboard while the stage draws it ([steps](docs/plans/pieces.md#pianoteq-a-daw-or-the-iac-driver-macos)).

## Night mode

**Night mode** (top bar; ⋯ on phones) plays the open scene as a screen saver, or as softer sounds, without editing it or lowering your volume:

- **Screen saver**: the scene plays on exactly as it is, without the panels.
- **Wind down**: parts drop out one at a time and the pace and light fall.
- **Sleep sounds**: very sparse and soft, with a near-black screen.

A timer fades picture and sound together, then stops. Set the volume as quiet as you can still hear it. On iPhone and iPad, sound stops when the screen locks, so keep the screen on and plug in. Resonance makes no health or sleep claims.

![Night mode sheet with Wind down chosen](docs/screenshots/night-mode.jpg)
*Night mode over Low Tide, with Wind down chosen: a timer, picture options and a note that your scene is left unchanged.*

## Phone

On a phone the stage sits on top, one panel opens at a time from the dock, and **⋯** holds Shuffle, New scene, Night mode and the other tools. Press and hold a control for its tip; double-tap the stage for Zen. Phones play up to 48 voices.

![The studio on a phone, with the Feel panel open above the dock](docs/screenshots/phone.jpg)
*On a phone: the stage on top, the Feel panel above the dock, and ⋯ for the header tools.*

## Keyboard shortcuts

| Key | Does |
| --- | --- |
| Space | Play or pause |
| R | Restart |
| ← and → | Previous and next alignment (the timeline's ticks) |
| Shift+← | Replay: back 10 seconds |
| M | Mute |
| Z | Zen |
| F | Fullscreen |
| Shift+D | Randomize |
| [ and ] | Hide or show the scene rail and the editor |
| / | Find a tool |
| Escape | Close what is open, one thing at a time |
| Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z | Undo and redo (the last 50 edits) |

## For developers

You need [Node.js](https://nodejs.org/) 24 or later and npm.

```sh
cd resonance-desktop
npm ci
npm run dev
```

Open the local address Vite prints. Other commands, run from `resonance-desktop`:

| Command | What it does |
| --- | --- |
| `npm run check` | Rebuilds the player, builds the site and runs every test; run it before handing off |
| `npm run test:engine` | Timing, audio, Night, Shuffle, musicality and storage tests on virtual clocks |
| `npm run test:studio` | The desktop and phone browser suites in a muted browser (Playwright's headless shell on macOS, Chrome elsewhere) |
| `npm run build` | Type-checks and builds the production site into `dist/`, with an offline service worker |
| `npm run player` | Regenerates the portable `Resonance-Player.html` |
| `npm run screenshots` | Re-captures the images in `docs/screenshots/` (`-- zen night-mode` for only those) |
| `node scripts/musicality.mjs all --seeds 40` | Musicality report: every preset and 40 Shuffle numbers per version, worst first |

Every push to `main` runs `.github/workflows/pages.yml`: engine tests, build, the portable player, and a deploy to GitHub Pages. The browser suites run in a separate job that does not hold up the deploy yet.

- [resonance-desktop/HANDOFF.md](resonance-desktop/HANDOFF.md): development notes, verification records and what is still open.
- [resonance-desktop/ROADMAP.md](resonance-desktop/ROADMAP.md): what is built, partly done and planned.
- [resonance-desktop/REGRESSION.md](resonance-desktop/REGRESSION.md): test coverage and the change policy.
- [docs/FEATURES.md](docs/FEATURES.md): every feature, its Find a tool names and its tests.
- [docs/musicality.md](docs/musicality.md): the musicality checker and the calm bar.
- [CLAUDE.md](CLAUDE.md): working agreements for Claude Code sessions.

Layout: `resonance-desktop/` is the current app (React, TypeScript, Vite; version 0.10.0 plus the unreleased changes in CHANGELOG.md). `resonance/` is the legacy 0.3.0 app, kept for reference, and `Resonance-0.2.0.zip` archives 0.2.0.

Browsers: Resonance uses Web Audio and Canvas and runs in current browsers. Chrome is recommended for recording (WebM). Real-device checks on iPhone are still in progress.

## License

All rights reserved. No license has been granted yet. The source is public to read, but choosing an open-source license is left to the owner.
