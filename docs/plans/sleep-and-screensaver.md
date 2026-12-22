# Plan: Sleep and Screen-saver modes

Status (updated 2026-12-22): Phase 1 is built as Night mode, and Phase 2 items 7 (descent, as Wind down), 9 (burn-in drift and frame cap), 11 (bedside clock) and part of 13 (iOS playback audio session) are built too. Items 8, 10, 12, 14 and Phase 3 are still open; `resonance-desktop/ROADMAP.md` (M8) tracks them. Written 2026-12-21 from three research passes (ambient composition, sleep-sound evidence and apps, screen-saver and night-display design) and a muted visual study of the reference videos. Sources are listed at the end.

## What the research says, briefly

- **Exact reunions are fine.** Classic ambient pieces use loops that realign. What makes them calm is a small pitch vocabulary (one pitch per voice), harmony that barely moves, sparse playing with silences, soft attacks, and space (echo that darkens as it repeats).
- **What wakes people is peaks and sharp onsets**, especially loud, fast-rising, bright sounds that stand out from the background. Alignments that we currently accent are exactly that, so Sleep mode should spread and soften them.
- **Evidence is modest.** Music improves self-rated sleep quality (Cochrane 2022, moderate certainty). Continuous noise is very low certainty, and a 2026 lab study found pink noise at 50 dBA cut REM sleep. Binaural beats are inconclusive. Night palettes help less than simply being dimmer.
- **Web platform limits.** A web page cannot set hardware brightness, read the light sensor, or act as a native screen saver. iPhone has no element fullscreen (installing to the Home Screen is closest). The wake lock drops when the app is hidden. On iPhone, sound usually stops when the screen locks, so Sleep mode on iPhone means a dimmed screen that stays on, ideally while charging.

## One mode, three presets

A single **Night** entry point (top bar, and an installable-app shortcut) with three presets that share the pieces below:

| Preset | Sound | Picture | Ends |
| --- | --- | --- | --- |
| Screen saver | Optional, quiet | Full scene, slow, drifting | Never (stays on) |
| Wind down | Gentle profile, thinning over 20–45 min | Dims with the sound | Fades to silence and black |
| Sleep sounds | Gentle profile, very sparse, optional Air masker | Near-black, one faint drifting point | Timer fade (5–20 min), then stops and releases the screen |

## Build order

Phase 1 (small, high impact):
1. **Sleep timer with long fade**: 15/30/45/60/90 min or "all night (quiet)". Picture and sound fade together over 5–20 min, scheduled on the audio clock. At the end, playback stops and the wake lock is released.
2. **Gentle-sound profile**: soft-attack instruments only (attack ≥ 80 ms), master low-pass around 3–4 kHz, a pitch ceiling, Resonance bloom off, slow speeds.
3. **Peak and coincidence guard**: a final limiter; aligned notes are spread over 20–200 ms and the sum is ducked instead of accented; a cap on note starts per second.
4. **Keep awake + auto-hide**: Screen Wake Lock (re-acquired on return), controls fade after ~5 s, the first tap only shows controls.
5. **Night picture**: master dimmer (5–30%), black background, warm palette option, glow and trails capped, no flashes.
6. **Volume ceiling and guidance**: a quiet starting level, a Sleep-mode maximum, and "set it as quiet as you can still hear it, phone away from the pillow". No decibel promises.

Phase 2 (medium):
7. **Descent**: over 20–45 min, voices drop out one at a time, speed and brightness fall, ending on the pad or Air.
8. **Slow harmony / drone**: one chord all session, or changes only at reunions, with a held bass pedal.
9. **Burn-in guard and power saver**: slow whole-stage drift, slow hue drift, 30/20 fps cap, device-pixel cap, no rendering when hidden.
10. **Scene playlist**: every 10–30 min, cross-fade to another view, palette or discovery over 30–60 s; optional by time of day.
11. **Dim bedside clock**: thin, drifting, updates once a minute.
12. **Air as an optional masker**: brown or pink, off by default, labelled "for noisy rooms".
13. **Background audio hardening**: playback audio session, Media Session controls, resume checks on return, an honest note for iPhone users.
14. **Setup sheet**: per-platform steps (Add to Home Screen, plug in, Auto-Lock Never or Guided Access, Android pinning).

Phase 3 (lower priority): evolve-overnight drift, a darkening echo and tape-drift timbre, a gentle best-effort wake-up, TV via OS screen mirroring.

## What we will not claim

No "improves deep sleep", "clinically proven", insomnia treatment, brainwave entrainment, decibel guarantees or "reliable alarm". Not aimed at infants. Sleep mode never defaults to all-night broadband noise.

## How we will test

Offline renders measure peaks, onset rates and the fade curve; engine tests cover the timer, the guard and the gentle profile; browser tests cover the controls on desktop and phone sizes. Wake lock, background audio and the silent switch need checks on a real iPhone and Android phone for each OS version.

## Sources

Ambient: reverbmachine.com (Discreet Music; Music for Airports), tapsmart.com (Reflection), inmotionmagazine.com/eno1.html, teropa.info/loop, Bernardi et al. 2006 Heart (PMC1860846), Scarratt et al. 2023 PLOS ONE.
Sleep: Riedy et al. 2021 (PubMed 33007706), Capezuti et al. 2022 (PubMed 34964434), Basner et al. 2026 Sleep (doi 10.1093/sleep/zsag001), Basner et al. 2011 (PMC3001788), Harlow et al. 2023 (PMC12713896), Jespersen et al. 2022 Cochrane (PubMed 36000763), WHO night noise guidelines, Hugh et al. 2014 Pediatrics, WHO-ITU H.870, WebKit bugs 261554 and 291892.
Screen saver: MDN Screen Wake Lock, caniuse wake-lock, Safari 18.4 release notes, WebKit bugs 206854, 215745, 254545, 255363, Android always-on display guidance, Brown et al. 2022 PLOS Biology (PMC8929548), MDN prefers-reduced-motion.
