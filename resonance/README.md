# Resonance · Harmonic Orbits

Version 0.3.0 adds timed cycles and individual turn counts. [ROADMAP.md](ROADMAP.md) owns the full product scope. [HANDOFF.md](HANDOFF.md) records verification and next actions.

## Play immediately

Open Resonance-Player.html in a modern desktop browser and click Play. The file works offline and contains a subset of the studio controls. Use Japanese Garden for a short cycle or The Great Convergence for a five-minute cycle. Click a planet to audition its starting pitch. The top of each orbit is the play point. Use ↺ to restart.

## Run the full studio

Install Node.js 24 with npm. In a terminal inside the extracted resonance folder run

```sh
npm install
npm run dev
```

Open the local address Vite prints. Use the same origin and browser to reopen saved presets. Each Save as preset creates a new IndexedDB record. Clearing site data removes these records. Save a favorite before switching presets or using Shuffle. The portable player has no preset bank.

## Development checks

```sh
npm run player
npm test
npm run build
npm run preview
```

The first command regenerates the offline player from the shared TypeScript sources using Node's built-in type stripper. The first two commands work without package installation. Run them whenever engine code changes. The production build type-checks the studio before bundling it into dist. The preview command serves dist locally. No hosting or remote accounts are configured.

## Source map

- src/main.tsx and src/App.tsx own React initialization, transport and composition selection.
- src/components/Controls.tsx owns the four parameter tabs.
- src/engine/score.ts defines typed scores, instruments, palettes, preset factories and deterministic pitch selection.
- src/engine/rhythm.ts converts absolute beats into phase and half-open windows of play-point crossings.
- src/engine/audio.ts owns the Web Audio graph, transport, lookahead scheduler and audition.
- src/engine/storage.ts holds the IndexedDB adapter.
- src/visualizers/orbits.ts draws directly on Canvas 2D using the audio clock. Animation does not issue React state updates per frame.
- scripts/player.html and scripts/player.mjs produce the dependency-free player. Keep engine imports on single lines and module-level names unique for this small packaging script.
- tests contains the Node timing tests and a browser API simulation.

## Cycle timing

In Orbits, pick a beat count or choose Custom duration, enter 8–3600 whole seconds and press Apply. Timed cycles keep the selected duration when tempo changes. Automatic voices start at the nearest whole turn count to one turn per four beats. Each successive voice adds a turn. The Great Convergence uses 600 beats at 120 BPM for 150–161 turns over five minutes.

In Layers, edit Turns per cycle and press Enter or leave the field. Each voice is capped at 180 RPM. A shorter cycle can temporarily limit a saved override. Use automatic speed resets one voice. Restore automatic speeds resets all voices.

The countdown tracks the next shared crossing at the top. For example, 10 and 15 turns in 30 seconds meet every six seconds. Any nonzero start phase displays Free. Changing timing during playback preserves the fraction of the cycle elapsed and can reposition individual planets.

The scheduler polls every 25 ms and queues 120 ms ahead on the audio clock. A delayed poll skips stale events. The renderer computes positions independently at the current audio beat. Harmony selects stacked thirds for more layers. Chaos varies velocity and pitch with occasional chromatic notes. The saved seed makes pitch choices repeatable. Wander currently selects a bounded nearby degree on each step.
