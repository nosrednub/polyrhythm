# Changelog

What changed in the studio (`resonance-desktop/`). Each line links its block in [docs/FEATURES.md](docs/FEATURES.md), which also lists the tests that protect it. Older releases are in [resonance-desktop/ROADMAP.md](resonance-desktop/ROADMAP.md#release-history).

## Unreleased (2026-12-23)

- [Moiré](docs/FEATURES.md#views--individual-views): a new view where each voice turns a fine grating and their interference draws large, slow fans, swirls and waves that change as often as the voices' turns differ and clear as they meet; [Grating and Line density](docs/FEATURES.md#moire-grating--grating-and-line-density-moiré) choose Rings, Spokes or Lines and how fine.
- [Silk and Rosette](docs/FEATURES.md#preset-menu--composition-menu-and-built-in-scenes): built-in Moiré scenes, four Glass Bell voices one turn apart over a Drawbar Organ, and a wave of six on Spokes.
- [Pieces](docs/FEATURES.md#pieces--pieces-scenes-variations-over-a-ground-a-piece-as-written-or-played-live): a fifth arrangement for slow piano music. Voices improvise variations over a repeating ground, a piece plays as written, or a MIDI keyboard drives the stage. Three built-in scenes: Ground in G Minor (after Handel's Passacaglia), Broken Chords in C and Prelude in C (after Bach's Prelude in C). Design notes: [docs/plans/pieces.md](docs/plans/pieces.md).
- [Score wheel, Ground clock and Timeline](docs/FEATURES.md#pieces-view--score-wheel-ground-clock-and-timeline): a spiral piano roll whose grounds stack like tree rings, the bass as a hand on the circle of fifths, and a scrolling piano roll.
- [Public-domain scores](docs/FEATURES.md#pieces-rhythm--piece-piece-path-open-midi-file-piece-tempo-and-the-variations): twelve serene piano pieces as written (Satie, Bach, Chopin, Schumann, Liszt, Beethoven, Tchaikovsky), from the Mutopia Project ([sources](docs/pieces/SOURCES.md)).
- [Open MIDI file](docs/FEATURES.md#pieces-rhythm--piece-piece-path-open-midi-file-piece-tempo-and-the-variations): play a standard MIDI file from your device, read locally.
- [Your playing](docs/FEATURES.md#pieces-sound--variation-register-accompaniment-and-your-playing): keep your keyboard silent here so Pianoteq or a DAW plays it while the stage draws every key.
- [A shape's own sound and mix](docs/FEATURES.md#shape-own--a-shapes-own-sound-and-mix): pick a shape in Layers and Music and Mix show its settings, each the scene's until you change it (gold dot), with Shape octave, Shape pan, Effects send and Reset to scene.
- [Editing line](docs/FEATURES.md#edit-scope--editing-line-and-whole-scene): the top of the editor names the scene, shape and part being edited, with Whole scene to go back.
- [Sustained bass](docs/FEATURES.md#rendered-instruments--rendered-instruments-and-the-sound-budget): Drawbar Organ, Low Strings and Breath Sub hold a bass voice's note level under the scene, low and clear of the melody; New scene offers them as bass families, and Bass instrument gains Drawbar organ and Low strings beds to match.
- [Original sounds in the Sound designer](docs/FEATURES.md#sound-designer--sound-designer): start a sound from Glass, Sine, Saw or any original patch itself, at its own level.
- [Listening checks](docs/FEATURES.md#rendered-instruments--rendered-instruments-and-the-sound-budget): every sound is measured for clicks, clipping in dense chords and loudness across the range.
- [Time travel](docs/FEATURES.md#time-travel--timeline-previous-and-next-alignment-replay-alignment-glow): drag the timeline under the stage through the lap, jump to the previous or next alignment (← and →), Replay ten seconds (Shift+←), and turn on a soft glow as every voice meets. [What Full alignment means](docs/alignment.md).
- [Countdowns](docs/FEATURES.md#timing-core--exact-alignments-and-countdowns) say what they count: how often the full alignment comes round, when rhythm and chords come round together, and who meets next. In a scene of several shapes, Full alignment now waits for every shape, not the main one alone.
- [Epicycles](docs/FEATURES.md#epicycles--epicycles-view-arm-spin-and-arm-lengths): a new view where the voices are a chain of turning arms and the last arm's tip draws a figure that closes as they come home together; Arm spin and Arm lengths shape it.
- [Rose Window and Mandala](docs/FEATURES.md#preset-menu--composition-menu-and-built-in-scenes): built-in Epicycles scenes, a six-fold rose once a minute and an eight-fold mandala over five minutes.
- [Seed spirals](docs/FEATURES.md#seed-spirals--seed-spirals): in Seeds, each strike lights the spiral through its seed, the bass sends a ring out, and settled seeds dim so the newest read clearest. Sunflower turns it on.
- [Orrery](docs/FEATURES.md#views--individual-views): a new view where each voice is a planet on a Kepler orbit and lines between them weave a rose that closes at the full alignment; [Weave and Weave fade](docs/FEATURES.md#orrery-weave--weave-and-weave-fade-orrery) choose the pairs and how long lines stay.
- [Venus Rose and Resonant Chain](docs/FEATURES.md#preset-menu--composition-menu-and-built-in-scenes): built-in Orrery scenes on the 13:8 Venus–Earth cycle and the TRAPPIST-1 resonant chain.
- [Seeds](docs/FEATURES.md#views--individual-views): a new view where the voices grow a sunflower head, a seed a strike on one golden-angle spiral.
- [Sunflower](docs/FEATURES.md#preset-menu--composition-menu-and-built-in-scenes): a built-in Seeds scene of eight voices on Fibonacci turns.
- [Plate](docs/FEATURES.md#views--individual-views): a new view where sand gathers on the lines of a ringing plate.
- [Singing Sand](docs/FEATURES.md#preset-menu--composition-menu-and-built-in-scenes): a built-in Plate scene of fourteen voices.
- [Spokes](docs/FEATURES.md#views--individual-views): each voice breathes in and out along its own spoke; Many Voices, One Breath is the built-in piece.
- [Speed order](docs/FEATURES.md#pitch-layout--pitch-layout), [Copies share rings](docs/FEATURES.md#share-rings--copies-share-rings) and [Chains](docs/FEATURES.md#chains--chains): new ways to draw the same music.
- [Harmonograph](docs/FEATURES.md#harmonograph--harmonograph-scenes-and-pendulum-garden): pens on damped pendulums ring where they cross; Pendulum Garden is the built-in piece.
- [Conversation](docs/FEATURES.md#conversation--conversation-scenes-and-between-the-words): rings that agree make a voice; Between the Words is the built-in piece.
- [Discovery v7](docs/FEATURES.md#discovery-v7--discovery-v7-everything-the-app-plays-shuffle-default) is the Shuffle default: Conversations, Harmonographs, Spokes, harmony walks and more. Older numbers still recall exactly.
- [More like this](docs/FEATURES.md#shuffle-more--more-like-this) keeps the kind: a Conversation gives another Conversation, a Harmonograph another Harmonograph.
- [New scene](docs/FEATURES.md#new-scene--new-scene-guided-creation): build a scene in six steps, with tiles for every view and path, Plate, Iris and Rosette.
- [Randomize](docs/FEATURES.md#randomize--randomize): a scene drawn from every setting, now on Shift+D.
- [Sound designer](docs/FEATURES.md#sound-designer--sound-designer): make your own sound from a rendered instrument and use it in [every instrument menu](docs/FEATURES.md#user-sounds--your-sounds-in-every-instrument-menu).
- [▶ Listen before choosing](docs/FEATURES.md#sound-audition--listen-before-choosing) beside every instrument menu.
- [Every sound in this scene](docs/FEATURES.md#sounds-overview--every-sound-in-this-scene): re-voice every part from one list in Music.
- [Instrument usage line](docs/FEATURES.md#instruments--instruments-and-second-voice): says how many parts play the scene's Instrument.
- [MIDI](docs/FEATURES.md#midi-connect--connect-midi-and-daw-setup): play a keyboard over the scene, record chords, learn knobs, and send notes and clock to a DAW.
- [Whole-scene share links](docs/FEATURES.md#share-link--share-a-discovery): any scene, edits and your sounds included, in one link (`#sv=`).
- [Detail](docs/FEATURES.md#detail--detail-how-much-the-stage-draws): Auto, Full or Light, so the picture stays smooth on slower devices.
- [Layers panel](docs/FEATURES.md#layers-panel--layers-shape-layers-and-their-groups): every shape layer in one list, with an eye, a separate mute, Solo and a lock.
- [Edit shapes](docs/FEATURES.md#shape-layers--shape-layers): pick a shape in Layers; its properties open on the right.
- [Parts tab](docs/FEATURES.md#workspace-layout--studio-layout-and-editor-tabs): the Layers tab is now Parts, with Part instrument and [Group part](docs/FEATURES.md#group-layers--group-parts-and-auto-spread). Old names still work in Find a tool.
- [View rhythm](docs/FEATURES.md#view-rhythm--view-rhythm-bell-bow-gate-tilt-wavefront-terraces-breath-knot): a rhythm from each view's shape (Bell, Bow, Gate tilt, Wavefront, Terraces, Breath, Knot).
- [Points per turn](docs/FEATURES.md#point-presets--points-per-turn-and-rotate-points) and [Points per lap](docs/FEATURES.md#lap-points--points-per-lap-and-rotate-points-repeating-groups): more strike points in one choice.
- [Start Together or Apart](docs/FEATURES.md#start--start-together-or-apart): watch the voices separate or come together.
- [Bass voices](docs/FEATURES.md#bass-voices--bass-voices-add-chord-root-changes-chord-dynamics-and-octave): a slow bass that can change the chord.
- [Add](docs/FEATURES.md#voice-edit--add-duplicate-remove-and-reorder-voices) gives each new voice a note no other voice plays, climbing where the chords allow, instead of repeating one; Add, Duplicate, Remove and Add bass voice now sit above the voice grid in Parts, so they stay put while you add voices.
- [Harmony walk](docs/FEATURES.md#harmony-walk--harmony-walk) and [Scale follows chord](docs/FEATURES.md#scale-follows-chord--scale-follows-chord).
- [Space & depth](docs/FEATURES.md#space-depth--chorus-reflections-and-shimmer): Chorus, Reflections and Shimmer.
- [Feel in a Conversation and a Harmonograph](docs/FEATURES.md#feel-dials--feel-dials): Density sets canons or pens.
- [Hide the side panels](docs/FEATURES.md#side-panels--hide-the-side-panels) for a wider stage, with [ and ].
- [Jump to](docs/FEATURES.md#tab-map--jump-to-row-and-tab-scope): a row of links at the top of each long tab.
- [Header ⋯ under 1360 px](docs/FEATURES.md#phone-tools---tools): the header stays on one line.
- [Studio guide](docs/FEATURES.md#guide--studio-guide): seventeen steps; on a phone it folds to one line, and a long title shortens with … so Continue stays on screen with larger text.
- [Faster first load](docs/FEATURES.md#fast-start--fast-first-load): rarely used panels load on first use.
