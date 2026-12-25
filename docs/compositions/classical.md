# Classical piano

Sixteen pieces under **Classical piano** in Open a scene, between the built-in scenes and Christmas. Each plays its score as written on the Grand Piano. Where the notes come from, and how each was checked, is in [SOURCES.md](../pieces/SOURCES.md).

| Scene | Composer | View | Palette | BPM | Bars, as played | Once through |
| --- | --- | --- | --- | --- | --- | --- |
| Prelude in C, BWV 846 | Bach | Seeds | Ember | 58 | 35 | 2 min 25 s |
| Passacaille in G minor, HWV 432 | Handel | Ground clock | Ember | 76 | 128 | 6 min 44 s |
| Moonlight Sonata: first movement | Beethoven | Seeds, with the Moon behind | Dusk | 52 | 69 | 5 min 18 s |
| Pathétique Sonata: Adagio cantabile | Beethoven | Score wheel | Liquid | 34 | 73 | 4 min 18 s |
| Waltz in A minor, B. 150 | Chopin | Score wheel | Dusk | 108 | 81 | 2 min 15 s |
| Prelude in E minor, Op. 28 No. 4 | Chopin | Ground clock | Dusk | 52 | 26 | 2 min 0 s |
| Prelude in B minor, Op. 28 No. 6 | Chopin | Score wheel | Ember | 44 | 26 | 1 min 46 s |
| Prelude in D♭, Op. 28 No. 15 | Chopin | Snowfall | Glacier | 68 | 89 | 5 min 14 s |
| Prelude in C minor, Op. 28 No. 20 | Chopin | Plate | Ember | 40 | 13 | 1 min 18 s |
| Träumerei, Op. 15 No. 7 | Schumann | Seeds | Dusk | 58 | 25 | 2 min 5 s |
| Consolation No. 3, S. 172 | Liszt | Seeds | Liquid | 58 | 61 | 4 min 12 s |
| The Seasons: January | Tchaikovsky | Snowfall | Dusk | 66 | 103 | 4 min 41 s |
| Gymnopédie No. 1 | Satie | Seeds | Glacier | 60 | 47 | 2 min 21 s |
| Gymnopédie No. 2 | Satie | Score wheel | Glacier | 58 | 65 | 3 min 22 s |
| Gymnopédie No. 3 | Satie | Snowfall | Dusk | 58 | 60 | 3 min 6 s |
| Gnossienne No. 1 | Satie | Plate | Dusk | 62 | 81 | 5 min 14 s |

Bars count pickups and repeats. Gnossienne No. 1 has no bar lines: its 81 groups of four beats are our own way of counting.

## How each scene is made

- **Notes** are the score's. **Tempo** is ours, on the slow side of common practice.
- **Pedal** follows the harmony. **Phrasing** is Breathing where a file has one loudness throughout, and in the waltz.
- **Loudness**: the melody stands a little forward, and each piece has a level of its own so that they match. Measured over 40 s, they sit between -19.7 and -16.7 LUFS at the standard volume, beside -18.6 for the built-in Prelude in C. This was measured, not listened to.
- **Look**: five views and quiet palettes. None is the piano roll (Timeline) or the Lake, whose bright falling lines the user found out of keeping. The Moonlight has the Moon backdrop.

## In the code

- `src/engine/classical.ts` holds the list, the settings of each scene and how one is built. It loads after the first drawing, and a score's notes load when its scene opens. The service worker keeps both, so they open offline.
- The scenes are not in `presets`. Previous and Next, New scene, Shuffle and Randomize never draw them, and no built-in scene changed its place.
- A scene's address is its title (`?p=gnossienne-no-1`). An edited one shares whole, like any other scene.
- To add a piece: put its score in `src/pieces/`, list it in `src/pieces/index.ts`, then add a line to `looks` in `classical.ts`, a story in `stories.ts`, words to the Composition aliases in `ToolFinder.tsx`, and a row here and in SOURCES.md.
- The portable player does not carry these scenes.
