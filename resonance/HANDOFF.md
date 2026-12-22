# Handoff · 0.3.0

Node 26.14.0 installed dependencies and generated package-lock.json. Portable generation, 11 tests and production build passed. The simulated five-minute run covers 1,866 crossings before the boundary and 12 at reunion.

Muted Chrome 159.0.8154.59 passed studio transport, mute, Zen exit, an eight-second countdown wrap, save/reload of a 37-second cycle with 14 turns on voice one, simulated denied storage and portable play/pause. No horizontal overflow at 390 × 844, 844 × 390 or 1280 × 820.

## Next checkpoint

Listen to a full five-minute run, check audition and visual sync, and test on a physical iPhone. Confirm sound quality and responsiveness under load before raising the voice limit. M1 still includes free drift, pattern editing and alternate triggers. See ROADMAP.md.

## Working agreement

Send progress at least every ten minutes during active work. Keep each increment bounded. Isolate a failure, make a focused correction and rerun the relevant check. If a second attempt hits the same blocker, document the evidence, move to independent work, and surface the decision before a costly investigation. Avoid rewriting tested modules to work around environment restrictions.

## Known boundaries

- The player is a convenience build with reduced controls. Edit the TypeScript sources and regenerate it.
- Both versions start aligned. While paused, nodes stay still. The initial rhythmic pattern develops after pressing Play.
- Each layer currently triggers once per turn. Changing tempo or layer data reschedules the transport and can shorten sounding notes. Edits to pitch or instrument can take up to the lookahead window to take effect. Audio already sent to effects may ring out.
- Preset loading restores the saved volume. Start with low device volume. No audio samples, recordings, external MIDI, native plug-ins or cloud sync are included.
- Automatic tests do not measure real-time CPU load, device sleep, browser autoplay handling or sustained audio quality.
