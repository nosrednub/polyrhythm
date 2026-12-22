# Resonance

Resonance is a generative music playground that runs in your browser. Each voice moves around its own path at its own speed and plays a note when it reaches a strike point. Because the speeds are chosen as whole numbers of turns over a shared cycle, the voices drift apart into intricate rhythms and then come back together exactly on a single shared pulse. You can watch it, listen to it, or open the editors and shape every part of the pattern: the rhythm, the instruments, the chords, the mix and the picture.

**Play it in your browser: https://nosrednub.com/polyrhythm/**

There is also a smaller, self-contained portable player at https://nosrednub.com/polyrhythm/player.html. It has the built-in scenes with a reduced set of controls, and it works as a single offline HTML file.

Sound starts after your first click, because browsers don't allow pages to play audio on their own. Start with your device volume low.

![Long Arc: thirty voices on Lissajous curves, a few seconds into a one-hour cycle](docs/screenshots/long-arc.jpg)
*Long Arc, the scene that opens first: thirty voices on Lissajous curves. Each voice sounds when its ring closes around a diamond on the strike line, and all thirty realign at the end of the hour.*

## Screenshots

![Tidal Loom: 24 vibrating strings](docs/screenshots/tidal-loom.jpg)
*Tidal Loom in the Strings view. Twenty-four strings sound as they cross the centre line and realign after five minutes.*

![Low Tide: eight pendulums with edge and centre targets](docs/screenshots/low-tide.jpg)
*Low Tide in the Pendulums view, using Follow geometry. Each pendulum can strike at the left edge, the centre and the right edge. The shrinking rings show which notes are about to play.*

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

That is the core idea, and the rest of the app builds on it. Voices can be orbits, pendulums, vibrating strings, ripples, falling drops or Lissajous figures. Notes come from a key and scale, can follow a chord progression, and are played by synthesized instruments over a sustained bass and chord pad. The timing runs on the Web Audio clock, so what you see and what you hear stay together.

The studio ships with eighteen built-in scenes (Composition, top left). A few good ones to start with:

- **Long Arc**: thirty voices on Lissajous curves that slowly separate and realign over one hour.
- **Still Water**: four orbits making 2, 3, 4 and 5 turns in 48 seconds, over a low root and a sustained pad.
- **Tidal Loom**: twenty-four strings over five minutes.
- **Low Tide**, **First Rain** and **Crossing Light**: pendulums, falling drops and moving targets.
- **Sixfold**: an example of repeating groups, a phrase copied around a path with gentle drift.
- **Five · Seven · Eleven** and **Three against Two**: classic polyrhythms you can hear clearly.

## Feature tour

### Views and arrangements

The left rail offers two ways of arranging a scene, and you can switch between them at any time. Each arrangement keeps its own edits.

- **Individual voices** gives every voice its own speed and trigger. It has six views: Orbits, Pendulums, Strings, Ripples, Lissajous and Cascade. Changing the view during playback keeps the music running.
- **Repeating groups** takes a short phrase of notes and copies it around a path: Circle, Polygon, Star, Petals or Pendulum. You choose how many groups, copies and notes there are, the note order, the spacing and how much the notes and groups drift apart. These paths can be shown in 2D or as an interactive 3D scene you can drag to orbit. **Strike line** (in Visuals) can be Curved or Straight. Straight lines every note up on one line at the moment it strikes, so you can see a sound coming. New patterns start Straight.

### Triggers

In Rhythm, **Note trigger** decides where notes sound for individual voices:

- **Play point**: once per turn at the top of the path, or on each centre crossing for pendulums and strings.
- **Follow geometry**: each view's own targets. For pendulums you can switch the left edge, centre and right edge on and off.
- **Custom points**: click the track to add strike points, drag them, and let them move slowly if you like.
- **Angular coincidence**: notes play when two voices pass the same angle.
- **Path intersections**: notes play where neighbouring paths cross.

A shrinking ring around a diamond shows a note that is about to play. Visuals → Cue lead sets how early it appears.

### Chords and progressions

Music sets the key, scale (thirteen choices), the main instrument, a second blended instrument and the bass. With **Chord progression** on, the harmony moves through a sequence of chords on its own clock, and the struck notes, bass and pad all follow it.

**Write progression** lets you type a progression instead of picking scale degrees. It accepts chord names such as Am, B♭maj7, Csus4, Dm(add9) and slash chords such as C/E, and roman numerals in the current key such as I, ii7, V7, ♭VII and viiø7. Sevenths, ninths, elevenths, thirteenths, suspensions and altered dominants are supported. **Voice leading** set to Smooth picks inversions that keep shared notes in place from chord to chord. As written keeps each chord exactly as you typed it. The Examples menu has starting points such as "Home and away" (I–IV–V–I), "Jazz turnaround" (ii7–V7–Imaj7) and "Open air". In Custom chords, Invert up and Invert down change a single chord, and you can enter any root and set of semitone intervals.

A progression written in numerals is saved as fixed chords, so changing Key afterwards doesn't transpose it. Write it again in the new key.

### Resonance and the mix

The Mix tab balances three groups: struck notes, ambience (bass, chord pad and Air, a soft filtered noise) and effects (reverb and echo). Presets for the balance are **Clear notes** (the default), **Original** and **Dry notes**. **Ducking** briefly lowers the ambience as each note lands so the notes stay clear.

**Resonance** adds depth when many notes hit together. It puts a low body under each note, adds strings tuned to the key that ring in sympathy, and plays a deep bloom at full alignments. It also softens the ducking and limiting. **Deep resonance** is a one-click setting (Resonance 75%, Ambience 80%). At 0% the sound is exactly the original. Try it on Long Arc and listen at the next full alignment.

### Shuffle and discoveries

**Shuffle** (top bar) composes a new scene from a random discovery number. Since Discovery v2, every shuffle is built on one of 36 original chord progressions in six moods (Dawn, Night, Tide, Glass, Ember, Cathedral), such as *Lantern Tide* (Cmaj9 – Em7 – Fmaj7♯11 – Fm6 – Cmaj7/G – Am9 – Dm11 – G9sus4) or *Slow Descent* (a minor line cliché into a suspended dominant), transposed to a random key. The moving voices play only chord tones, with smooth voice leading. Slow voices sit low and fast voices high, the way large pendulums ring deeper. Rhythms come from families chosen to drift apart and meet again (consecutive counts, harmonic series, golden and silver ratios), and the scale always agrees with the harmony. The name tells you the progression, for example *Discovery 1234 · Ember Road*.

Library → Recent discoveries keeps your last twenty. To get a scene back, type its number into Library → Discovery number and press Recall discovery. Numbers from before v2 still recall exactly as they did: set Version to v1.

### Shapes and layers

For individual voices, the **Layers** tab edits one voice at a time: its name, role (melody, bass or drum), instrument, volume, pan, solo, speed and timing, plus a **Step pattern** of up to 16 steps with rests, accents, pitch, probability, velocity and gate. For repeating groups, Layers sets the instrument, volume, pan, solo and mute of each group.

**Edit shapes** turns the stage into a layered drawing. **Duplicate shape** adds a new musical layer you can move, resize and rotate on the stage. **Draw path** lets you click out your own outline, with the first point as the strike point. **Edit path points** lets you drag, insert and delete vertices. Each shape can be repeated as offset copies or in a ring, and Send back and Bring forward change the drawing order. Up to twelve layers are supported.

### Library, favorites and backups

Your last scene is remembered in the browser and reopens, paused, the next time you visit. **Save as preset** stores a named copy in the Composition list. **Favorite** (the star) keeps a full snapshot including your edits. Library → **Export backup** downloads a JSON file containing the current scene, saved presets, favorites and recent discoveries. **Import backup** merges it back in. Everything is stored in the browser for that site only, so export a backup before clearing browser data or moving to another browser.

### Zen, recording and other tools

- **Zen** (or press Z, or double-click the stage) hides the panels. Escape brings them back. F toggles fullscreen.
- **● Record** captures the studio as a WebM video (1080p or 720p, 24, 30 or 60 fps) or as audio only, with an optional automatic stop time.
- **Clean output** opens a separate window with just the stage, for screen capture tools such as OBS.
- **Find a tool** (or press /) searches every control by name and jumps to it.
- **Guide** walks through the studio step by step. Hover over or focus any ? for tips.
- Undo and redo (Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z) keep the last 50 edits.
- **Speed** above the stage slows the whole scene down to 1/256× or speeds it up to 32×.

## Quick start: try these three things

1. **Hear the reunions.** Open the site and press Play on Long Arc. Watch for rings closing on the diamonds, and listen as the voices begin to answer one another. Set Speed to 4× to hear it develop faster.
2. **Hear a deeper sound.** Open the Mix tab and press **Deep resonance**. Move the Resonance dial between 0% and 75% while it plays to compare.
3. **Write your own progression.** Choose Still Water from Composition. In Music, open **Write progression**, pick an example such as Open air, or type something like `Am F C G`, then press **Apply progression**.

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
| `npm run test:engine` | Deterministic timing, rendering, audio and storage tests on virtual clocks |
| `npm run test:studio` | Browser tests of the real studio in muted, installed Google Chrome (Playwright Core) |
| `npm run build` | Type-checks and builds the production site into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run player` | Regenerates the portable `Resonance-Player.html` |
| `npm run screenshots` | Re-captures the images in `docs/screenshots/` using installed Chrome |

`npm run screenshots -- zen mix-resonance` re-shoots only the named images.

## Deployment

Every push to `main` runs `.github/workflows/pages.yml`. It installs dependencies, runs the engine tests, builds the studio, copies the portable player in as `player.html` and publishes the result to GitHub Pages. You can also start it by hand from the Actions tab.

## Project layout

- `resonance-desktop/` is the current app (version 0.10.0 plus unreleased additions): React, TypeScript and Vite. Read its [README](resonance-desktop/README.md) for the detailed user guide.
- `resonance/` is the legacy 0.3.0 version, kept for reference.
- `Resonance-0.2.0.zip` is an archive of version 0.2.0.
- `docs/screenshots/` holds the images in this README.
- `.github/workflows/pages.yml` builds and deploys the site.

## Browser notes

Resonance uses the Web Audio API and Canvas, and runs best in a current desktop browser. Google Chrome is recommended, especially for recording, which uses WebM capture and may be unavailable in other browsers. Audio starts only after you click or press a key. Phones and tablets haven't been tested yet. Saved presets, favorites and your last scene live in that browser's storage for this site.

## More documentation

- [resonance-desktop/README.md](resonance-desktop/README.md) is the detailed user guide, with step-by-step listening tests.
- [resonance-desktop/ROADMAP.md](resonance-desktop/ROADMAP.md) lists what is built, what is partly done and what is planned.
- [resonance-desktop/HANDOFF.md](resonance-desktop/HANDOFF.md) contains development notes and verification records.
- [resonance-desktop/REGRESSION.md](resonance-desktop/REGRESSION.md) describes the test coverage and the change policy.

## License

All rights reserved. No license has been granted yet. The source is public to read, but choosing an open-source license is left to the owner.
