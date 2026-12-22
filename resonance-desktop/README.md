# Resonance · Harmonic Orbits

**Live site:** https://nosrednub.github.io/polyrhythm/ (portable player: https://nosrednub.github.io/polyrhythm/player.html). See the [repository README](../README.md) for an overview with screenshots.

Version 0.10.0 includes shape layers, custom paths, editable chord voicings, the pattern builder, interactive 3D, two-way transport speed, bass-linked background motion, reproducible discoveries and backup files. [ROADMAP.md](ROADMAP.md) owns the full product scope. [HANDOFF.md](HANDOFF.md) records verification and next actions.

## Play immediately

Open Resonance-Player.html in a modern desktop browser and click Play. The file works offline and contains a subset of the studio controls. Use Japanese Garden for a short cycle or The Great Convergence for a five-minute cycle. Click a planet to audition its starting pitch. The top of each orbit is the play point. Use ↺ to restart.

## Run the full studio

Install Node.js 24 with npm. In a terminal inside the extracted resonance folder run

```sh
npm install
npm run dev -- --port 5175 --strictPort
```

Open the local address Vite prints. The desktop preview uses port 5175 (5174 is taken by another project on this machine) and keeps v0.3.0 on port 5173 undisturbed. From the repository root, `.claude/launch.json` starts the same server. Their browser preset banks are separate. Use the same origin and browser to reopen saved presets. Each Save as preset creates a new IndexedDB record. Clearing site data removes these records. Save a favorite before switching presets or using Shuffle. The portable player has no preset bank.

## Design a composition

1. Open Sixfold and click **Edit shapes**. **Duplicate shape** creates a new musical layer. Drag inside its dashed frame, stretch a corner or hold Shift as you resize to keep proportions. The round handle rotates the frame. Send back and Bring forward change the drawing order. The main layer supplies timing and harmony. Hide and mute act independently.
2. With the copy selected, choose Star on the left. Set **Rate ×** to 0.75 and **Semitones** to −7 in Layer sound. Press Enter after a numeric edit. Try **Edit path points** in 2D. Drag vertices, insert points using small midpoint handles and Alt-click to delete. Shift-click a vertex to move the strike gate. Use Visuals → Strike vertex for the same choice. Changing a template replaces the outline.
3. For a new outline choose **Draw path**. Click three or more positions and close the path with the first point or Close path. The first point becomes the strike gate. Escape cancels. Drawn shapes are repeating groups. Rhythm adjusts their notes and drift. Layers edits the selected shape’s groups or individual voices. Return to Edit shapes to select another shape.
4. For several drawings sharing one rhythm, set **Shapes** to 6, **Width %** and **Height %** to 24, **Scale %** to 100 and layout to Ring. Try Offset with Step X and Step Y for rows, or reduce Scale and increase Turn for nested figures.
5. In **Music → Custom chords**, choose a position, any chromatic root and the semitone intervals you want. Set the suffix to maj9 and enter **0 4 7 11 14**. Apply chord updates the voicing. The suffix is only a label. The shared bass follows the chosen root with separate octave and tuning controls. Choosing a scale degree for that position clears its override.
6. For individual voices choose **Layers → Role → Bass**. Bass interval starts at −12 semitones. Try −7 or 0. The melodic engine retains its MIDI range of 24 through 108 before shape transposition.
7. Use the undo and redo arrows or Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z. History keeps 50 edits in the current session. Loading a scene or resetting clears history. Use Save as preset for a named copy and Library → Export backup to keep it outside the browser.

Current bounds are 12 musical layers, 16 visual instances per layer and 128 vertices per closed path. Dense combinations can be expensive. Shape order controls front-to-back compositing. 3D projection applies inside repeating groups. Edit their vertices in 2D. Individual voice templates keep their original motion equations and accept frame transforms. The portable player has playback controls only.

## Finding the tools

Choose a composition on the left. Click a shape to open its Visuals controls. For individual voices, the same trigger editor is available in Visuals and Rhythm. For repeating groups, use Visuals to set travel and camera, Rhythm to shape the phrase and Music to choose the chord cue. Click an arrangement heading to return to its last shape without leaving the current editor.

Press **/** or click **Find a tool**. Try **fine drift**, **octagon**, **camera** or **bass**. Use the arrow keys and Enter to jump to a result. If the option requires another arrangement or setting, the editor shows what to select. Search leaves the music unchanged.

Save as preset and Reset preset are at the bottom left. Reset discards unsaved changes. The master volume control stays below the right editor. Library contains favorites, discovery recall and backup controls.

Choose **Individual voices** for independent rhythms and triggers or **Repeating groups** for copies of a phrase. Switch back at any time within the same scene. Both arrangements keep their edits. They share instruments, progression, mix, speed and palette.

| Tab | Individual voices | Repeating groups |
| --- | --- | --- |
| Rhythm | Turns, triggers, duration, swing | Groups, copies, notes, spacing, drift |
| Layers | Instruments, solo, steps, timing | Instruments, solo, mute, volume and pan per group |
| Music | Melody, chords, bass and effects | Chords, change cues, bass and effects |
| Mix | Levels, air, ducking and effects | Same controls |
| Visuals | Six views and their trigger targets | Five paths, travel and 3D camera |

## Build a pattern in the desktop studio

1. Choose **Sixfold** under Composition. Set Speed to **4×**, press Restart, then Play. Watch the gold ring reach the outer diamond at six seconds. The chord moves from D minor to B flat. Return to **1×** for a 24-second lap.
2. Under **Music**, set **Advance by** to **Hold**. The ring disappears and the chord stays fixed. Try **Timer** with 7 seconds at 1×, or **Cycle** with half a lap. For a musical cue choose **Strike**. Group 2, Copy 1, Note 4 moves the ring to a different note. Press Enter after editing a number. Strike pitch chooses which chord supplies that note.
3. Compare **Resonate**, **Sustain** and **Notes only** under Chord sound. For just the moving notes and a soft background, choose Notes only and turn **Mix → Air** up to 30%. Air is filtered stereo noise. Ambience controls its level along with bass and pad.
4. In **Rhythm**, set **Copies** to 2 and **Spacing** to 50%. Each group now plays two phrases with a pause between them. Note drift fans out each phrase. Group drift shifts whole groups. Lock speeds sets both to zero. Restore drift sets them to 7% and 5% respectively, including on older saved patterns. These are percentages of the base lap speed. Sixfold returns to its starting spacing after 100 laps at these settings. Set **Note order** to Custom and enter **1 3 5 8 7 5 3 2**. Edit the progression in Music with Add chord and Remove last.
5. In **Visuals**, try **Petals**, **Sides** 5, **Travel** Alternate and **3D**. Drag the stage to orbit. Reset camera restores angle and zoom. Switch to 2D to see the paths head on.
6. Use **Save as preset** for a reusable copy and **Library → Export backup** to keep it outside the browser. Switch between **Individual voices** and **Repeating groups** to compare arrangements. Save before switching compositions or shuffling.

Each repeating layer has a path and motif. Groups × copies × notes supports up to 2,048 points. Dense combinations reduce effective playback speed to keep nominal throughput within 96 strikes per second and show a notice in Rhythm. The mixer retires the oldest of 96 simultaneous attacks. Progressions hold up to 1,024 entries. A custom chord holds up to 24 tones. Camera movement uses perspective projection and depth sorting on the canvas. It is available in Visuals for repeating groups.

## Development checks

Run `npm run check` before handing off changes. It regenerates the portable player, builds the studio and runs `npm test`. The default test suite includes:

- `npm run test:engine` runs deterministic timing, rendering, audio and storage checks with virtual clocks.
- `npm run test:studio` starts a separate Vite server and uses Playwright Core with installed Chrome. Each test has isolated storage and muted output. Use BROWSER_CHANNEL to choose a different installed Chromium channel.

See [REGRESSION.md](REGRESSION.md) for the coverage map and change policy. Use `npm run preview` to inspect the production build locally.

## Source map

- src/main.tsx and src/App.tsx own React initialization, transport and composition selection.
- src/App.tsx arranges the workspace. ShapePalette.tsx selects geometry and ToolFinder.tsx locates controls. Controls.tsx renders the active editor. Builder.tsx edits repeated groups.
- src/engine/score.ts defines typed scores, instruments, palettes, preset factories and deterministic pitch selection.
- src/engine/rhythm.ts converts absolute beats into phase and half-open windows of play-point crossings.
- src/engine/audio.ts owns the Web Audio graph, transport, lookahead scheduler and audition.
- src/engine/storage.ts holds the IndexedDB adapter.
- src/visualizers/orbits.ts draws directly on Canvas 2D using the audio clock. Animation does not issue React state updates per frame.
- scripts/player.html and scripts/player.mjs produce the dependency-free player. Keep engine imports on single lines and module-level names unique for this small packaging script.
- tests contains the Node timing tests and a browser API simulation.

## Try the newest tools

1. **Deeper sound.** Open Long Arc. In Mix press Deep resonance, then Play. When the notes align, listen for the low bloom and the strings ringing underneath. Move Resonance between 0% and 75% to compare. 0% is the original sound.
2. **Write a progression.** Open Still Water. In Music open Write progression, choose Examples → Open air and press Apply progression. Then try I–IV–V–I with Voice leading on Smooth and on As written. In Custom chords, Invert up and Invert down move one chord.
3. **See strikes coming.** Choose Polygon under Repeating groups. New patterns start with Strike line set to Straight in Visuals, so the diamonds line up on one vertical line and each note's arrival is easy to predict. Patterns saved earlier keep the curve until you switch them.

A progression written in numerals is stored as fixed chords. Changing Key afterwards does not transpose it. Write it again in the new key.

## Start here · 0.8.0

1. Choose Long Arc and Play. The 30 lights start at different positions and approach a shared alignment over one hour. Listen for notes at 3, 9 and 15 seconds. After 19 individual entries, other voices start returning around 1 minute 55 seconds. The first bass change comes after about 56 seconds.
2. Above the stage, click Slower to halve motion, trigger frequency and chord progression speed. The first 6-second spacing becomes 12 seconds at 1/2×. Faster doubles the pace up to 32×. The menu covers 1/256× through 32×, including 1.25× and 1.5×. Long Arc takes 15 minutes at 4×. Changes preserve position but reschedule audio and can interrupt held notes. Sound pitch, envelope and cue lengths stay in real time. Master tempo is hidden when fixed turn counts and a timed cycle make it ineffective.
3. Under Visuals, try Bass currents at 80 and Pass time at 20 seconds. The large shapes move in playback seconds, pause with transport and change color and shape with the bass root. Zero intensity hides them.
4. Shuffle now opens at 1/4×. Click Favorite to store a full copy with edits. Shuffle again, open Library and choose the favorite. A filled star removes that specific snapshot. Recent discoveries keeps up to 20 entries.
5. Enter a number such as 15316 in Library → Discovery number and click Recall discovery. Numbers generated starting in v0.8 reproduce the original arrangement at your current master volume. Previously the seed controlled only some choices, so an older number alone cannot recreate a pre-v0.8 shuffle.
6. Reloading the same address restores the last edited scene paused at the beginning. This is browser-local storage. Export backup downloads the current score, saved presets, favorites and recent discoveries. Import backup merges the saved copies and restores the backed-up current scene. Keep the exported file outside browser storage.

## Compare mixes · 0.7.1

Select Low Tide, click Play and open Mix. Compare Original with Clear notes while the pendulums continue swinging. Dry notes sets the ambience and effects to zero. Clear notes restores the new default balance. These buttons replace group settings without changing the individual instrument levels.

Clear notes uses 160% struck notes, 40% sustained ambience and 55% effects. The bass and pad dip together by up to 5 dB as each strike arrives and recover over about 650 ms after a short hold. Set Ducking to 0 for constant ambience. Adjust Bass root separately if the low end needs more weight. Save as preset retains the mix. Older scores without mix settings use Clear notes by default.

## Start here · 0.7.0

1. Choose Low Tide under Composition. Press Play. Eight pendulums begin together. Each sounds at the right edge, center on the way back, left edge and center on the way out. Watch the rings shrink to the diamonds before the impact. The first edge arrives after about 1.45 seconds.
2. In Rhythm, switch Left edge and Right edge off. With Center alone, each pendulum plays twice per swing. Turn Center off and Right edge on for one note per swing. Turning off all targets leaves the accompaniment. The choices are stored per view.
3. In Music, the first Instrument menu sets the melodic sound. Try Bass instrument → Pipe organ, then Bowed bass. Compare Deep (−1) and Original under Bass octave. Low Tide changes chord every eight seconds. Individual overrides live in Layers → Layer instrument.
4. Choose First Rain for a landing at the bottom of each drop. Choose Crossing Light for moving diamonds. In Rhythm → Custom points click the track to add a point, drag it or use arrow keys to move it, and click − Point to remove it. Point motion at zero holds targets still. Scatter randomizes just the point locations. Layers can override the shared track per voice.
5. In Visuals change Cue lead from 0 to 3 seconds. Zero hides the countdown ring. Guide restarts the walkthrough.

The scheduler uses actual projected crossings on paths that retrace themselves. A center point on a pendulum sounds twice per turn, but each edge sounds once. Mirrored positions at the same location do not double-trigger. Muting, solo, rests and probability still apply. Steps advance per turn. Alignment timers refer to phase, independent of note targets.

## Earlier scenes · 0.6.0

1. Open Tidal Loom in Composition and press Play. The 24 strings start together. The first individual return is about 5.6 seconds in. Around 24 seconds, two voices meet again. At 37.5 seconds the bass changes from D to B♭. The 24 voices realign after five minutes. Steps can intentionally rest at a visual crossing.
2. In Rhythm, compare 12 and 24 Orbital voices. Scroll to Duration and choose 10m to stretch the same turns over twice the time. Use 5m to return. Master tempo goes down to 12 BPM for beat-based timing. Custom whole turns over fixed seconds are independent of BPM.
3. In Visuals, change View from Strings to Lissajous during playback. Each point follows a pair of perpendicular oscillations in a 3:2 ratio. The clock keeps running. Quiet Symmetry uses this geometry with 30 voices and a ten-minute cycle.
4. Click Guide in the header to restart the twelve-step walkthrough. Continue opens the relevant tabs. Skip and Finish hide it. Guide progress is local to the browser. Hover or focus a question mark for tips. Buttons also have hover help.

Earlier scenes including Still Water remain under Composition. The current limit is 30 voices and 96 simultaneous individual strikes, with separate sustained bass and chord parts. Very dense triggers can shorten older tails. Existing 12-slot presets gain extra available slots at load time without changing their saved voices.

## Listening test for 0.5.0

1. In Composition select Still Water. Click Reset preset, then Play. Four orbits make 2, 3, 4 and 5 turns in 48 seconds. Listen for the low root and sustained pad beneath the separate felt and glass notes.
2. Open Music. Switch Change chord to Every eighth cycle. Click ↺ to restart. Watch the chord label above the title and listen for Dm at the start, B♭ at 6 seconds, F at 12, C at 18 and Dm again at 24. The changing wash of light follows the bass. Every half cycle gives the original 24 seconds per chord.
3. Drag Bass root down to zero and back to 64%. Repeat with Chord pad at 55%. Blend moves individual strikes from the primary instrument at 0% to the second at 100%. Changes to Blend apply on the next strike. Home and End on a focused dial set its extremes.
4. For a longer echo, turn Delay to 50% and Feedback to 65%. Reduce Wet filter to 1000 Hz for darker reflections. Reset preset restores the mix. Effects can ring after pausing.
5. In Composition choose Five · Seven · Eleven and restart. Each voice completes its named number of turns in 120 seconds. Use Play point for individual notes or Angular coincidence for passing pairs.

The four chord menus select scale degrees. The label names the underlying triad and the pad adds a diatonic seventh. Bass, pad, orbit pitches and the background share one clock. Solo silences the background accompaniment. Saving a preset retains the sound and chord settings.

## Desktop controls

- Space plays or pauses when the canvas or page has focus. R restarts, M mutes, Z toggles Zen, F toggles fullscreen and Escape exits. When a button has focus, Space activates it.
- Choose Five · Seven · Eleven or Three against Two from Composition. In Rhythm, open the rhythm editor and enter your own counts or select Randomize, then Apply rhythm. This sets the voice count, clears solo and resets drift and offsets. Cycle length sets the pace for custom counts.
- In Orbit speeds, set the target base RPM and inspect the actual RPM of each voice. Select a voice to edit it. Starting positions can also spread the voices evenly.
- In Layers, select a numbered voice and edit its name, role, instrument and timing. Inward and Outward reorder slots, which also changes automatic speeds. Duplicate copies the selected voice and its pattern into the next slot. Use Solo on several voices to hear them together. Bass plays an octave lower. Drum uses a short pitch sweep with tuning controlled by the degree slider.
- Open Step pattern to choose 1–16 steps. One revolution advances one step. A dash marks a rest and a dot marks an accent. Probability is repeatable for the same seed, voice index and turn. Pitch uses scale degrees for melodic voices and gate scales release duration. Reducing length discards later steps.
- Visuals switches between Orbits, Pendulums and Ripples during playback. A pendulum sounds on its rightward center crossing. The ripple view places voices at fixed locations and draws waves on strikes. Nebula, Circuits and Liquid expand the palettes.

## Note triggers and alignment

In Rhythm, choose Note trigger. Play point sounds at the top of an orbit or on each center pass of a pendulum or string. Angular coincidence plays the voices that pass one another at the same angle. A group crossing triggers each voice once. Voices locked together do not repeatedly trigger. In Five · Seven · Eleven, select Angular coincidence and restart. After the opening, voices one and three meet at 20 seconds, then two and three at 30 seconds.

Path intersections switches the orbital display to overlapping circles. Each voice plays as it crosses either marked intersection with the next numbered path, wrapping from the last to the first. This is a geometric crossing, so the other planet can be elsewhere. Pendulums and Ripples keep the same underlying event times. In both alternate modes, one step still spans an entire turn. Muting silences a voice and preserves its path.

Full and partial timers track shared top crossings independently of note triggers. Hover over the partial time to see the voice numbers. None means no partial meeting remains before the next full alignment. A dash means the forecast is unavailable during drift, offset starts, the first glide cycle or expressive timing.

## Cycle timing

In Rhythm, pick a beat count or choose Custom duration, enter 8–3600 whole seconds and press Apply. Timed cycles keep the selected duration when tempo changes. Automatic voices start at the nearest whole turn count to one turn per four beats. Each successive voice adds a turn. The Great Convergence uses 600 beats at 120 BPM for 150–161 turns over five minutes.

In Layers, edit Turns per cycle and press Enter or leave the field. Each voice is capped at 180 RPM. A shorter cycle can temporarily limit a saved override. Use automatic speed resets one voice. Restore automatic speeds resets all voices.

The countdown tracks the next shared crossing at the top. For example, 10 and 15 turns in 30 seconds meet every six seconds. Offsets and free-running speeds show Free. In Layers → Free timing, use a ratio or fine drift to change the nominal speed. Fine drift ranges from −2% to +2%. In Rhythm, Freeze removes the free speed changes and restarts the cycle at the current angles. Glide does the same and reduces those offsets to zero over the first cycle. Realign immediately restarts at zero. These actions restart step sequences too.

Quantization moves strikes to a fraction of the beat. Swing then delays alternate turns by a fraction of their duration. Per-layer Shift and seeded Humanize apply last. Each shift is limited to 45% of a turn to keep strikes in order. Shared downbeats stay fixed in exact timing. Interpolation between strikes keeps visible hits and scheduled notes on the same clock. Changing timing during playback preserves the fraction of the cycle elapsed and can reposition individual planets.

The scheduler polls every 25 ms and queues 120 ms ahead on the audio clock. A delayed poll skips stale events. The renderer computes positions independently at the current audio beat. Harmony selects stacked thirds for more layers. Chaos varies velocity and pitch with occasional chromatic notes. The saved seed makes pitch choices repeatable. Wander currently selects a bounded nearby degree on each step.
