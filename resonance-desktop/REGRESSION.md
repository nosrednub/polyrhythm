# Desktop regression checks

Before delivery, run `npm run check`. Treat a lost capability, a control that silently stops working, or a saved scene that changes as a regression. Reproduce the symptom with a failing test, fix it and rerun the suite. Keep the assertions independent of the implementation. When deliberately retiring a feature, first document the user's explicit decision, affected settings and how saved scenes will be handled. Move a test with a relocated control and keep its behavior covered.

| Area | Automated coverage |
| --- | --- |
| Studio navigation | studio.browser checks both arrangements, the core control inventory, the guide, shortcuts and contextual help |
| Timing | engine, simulation, journey and recall cover speed, alignment, drift, exact crossings, seek, step edits and accelerated runs |
| Visible strike locations | markers and coincidence cover projected return passes, geometry, moving targets, custom points and meetings. studio.browser exercises the six views and five trigger selections |
| Repeating groups | ensemble checks separation, return to spacing, copies, selected strike, group mute and solo. studio.browser exercises camera drag and reset, layer instruments and reversible drift |
| Music and mix | harmony and mix check scheduling, chord changes, levels and ducking. studio.browser checks progression recovery, instrument menus and mix choices |
| Saved work | recall and ensemble cover schema and deterministic recall. studio.browser saves and reloads a preset, exports a backup, clears isolated local storage, imports and opens an edited pattern, favorite and discovery |
| Portable player | player uses a browser double to check startup, drawing, scheduling and transport |

The browser inventory checks availability. Interaction tests cover selected workflows. These tests cannot judge whether an unfamiliar user understands the interface, whether a mix sounds balanced, or how every combination looks. Test audio and visual quality separately when relevant. Live capture, clean output, mobile devices and real-time endurance remain outside this suite.

## Interface changes in 0.9.2

The former Orbits and Build editing tools now share a consistent navigation bar. Individual voices retains the original trigger editor, layer controls and six views. Repeating groups puts phrase timing in Rhythm, per-group sound in Layers, chord cues in Music and paths and camera in Visuals. Switching arrangements within a scene preserves both sets of edits. Chord timing continues when a group is muted. Editing one arrangement does not convert its geometry or layer definitions into the other.

## Workspace coverage in 0.9.3

The browser tests exercise all eleven shape tiles, switching back to edited arrangements, the same trigger controls in Visuals and Rhythm, and keyboard and pointer access to Find a tool. They check that lookup leaves the score untouched and that the transport and save actions stay visible at 1280 × 720, 1440 × 900 and 1920 × 1080. Keep these checks when revising the workspace.

## Shape and harmony coverage in 0.10.0

art.test.mjs checks independent layer clocks, visual repeat transforms, custom outlines, strike vertices, harmonic pitch choices and invalid nested data. The browser suite checks creation from a blank path, point insertion and dragging, frame transforms, reordering, undo and redo, reload, Zen, bass interval and custom chord editing. Rendering speed under many simultaneous layers and subjective mix quality remain manual checks.

## Progression writer, Resonance and strike line

chords.test.mjs covers chord names, roman numerals in major and modal keys, slash bass, separators, errors, inversions and voice leading. progression.test.mjs checks apply, playback names and bass, validation and text round trip. mix.test.mjs checks that Resonance absent or 0 leaves the limiter, shaper and voice count untouched, that resonance adds body, bounded tuned strings and one bloom per alignment, and that the value round-trips. ensemble.test.mjs checks that a Straight strike line is collinear in 2D and 3D for every path without changing timing. studio.browser writes, applies, inverts and reloads a progression. Offline renders were measured for level and tail, not judged by ear.

## Feel tab

Feel is the first editor tab and opens for someone new; after that the last tab used is kept (`resonance.tab.v1`), and a running guide still opens its own step's tab. Existing browser tests open Rhythm explicitly. studio.browser checks that each dial writes only its own fields in Prism, Long Arc and Sixfold and that Undo restores it, that a drag away and back leaves the scene identical and a drag is one undo step, that moods apply in one step and Sleep only calms, that opening scenes without touching a dial changes nothing, that Warmth reaches shape layers, and that Find a tool answers plain words. mobile.browser drags a dial by touch, checks the dock order and adds Feel to the touch inventory.
