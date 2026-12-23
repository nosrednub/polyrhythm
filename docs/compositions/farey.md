# Farey: Mediant

A built-in scene for the **Farey** view, where the picture is the arithmetic of the polyrhythm.

## The math

- **Every strike is a fraction.** Take one cycle as the line from 0 to 1. A voice that turns n times strikes at k/n. In lowest terms that is p/q, and the voices that meet there are those whose turns q divides.
- **Ford circles.** Over each p/q stands a circle of radius 1/(2q²). Two of them never overlap, and they touch exactly when |ps − qr| = 1. The simpler the fraction, the more voices can meet there and the larger its circle.
- **The wrap.** The line is wrapped round the stage, clockwise from the top, by z → e^(2πiz). Heights above the line point inward. The wrap keeps angles and never folds, so circles that touch still touch. The small ones stay round. The circle over 0, the full alignment, is so large that it wraps the centre and becomes a heart.
- **The lens.** When the melody's middle voice turns more than 16 times a cycle, the rim is opened round the hand, so the circles about to sound are large enough to see. The lens is smooth and closes on itself opposite the hand, so touching circles still touch. It rests when fast playback takes the hand round in under 30 seconds, so nothing flickers.

## On the stage

- The hand goes round once a cycle. Every voice rides it, swinging in from the rim and back once a turn, low notes deepest.
- Voices that meet touch the rim together. The circle there lights, and passes some light to the circles that touch it.
- A ring inside each circle, in a voice's colour, stands for each voice that meets there.
- Circles the hand has passed stay lit, so the lace fills in over the cycle and fades after the reunion.

## Voices per fraction

Choose **View rhythm** in Note trigger, then **Voices per fraction**. Where several voices meet, only the slowest 1, 2 or 3 play. All is Play point.

- At 1, each fraction sounds once. With voices on 1 to N turns, voice n plays where k and n share no factor: φ(n) times a cycle, unevenly, returning exactly. In any other scene the lowest-turning voice that has a fraction owns it.
- The figure never moves a strike. Quantize, swing and Glide work as at Play point, and steps, levels and Mute never change who owns what.
- Only voices that strike at the same moment share, so starting angles count. Voices at the same speed play together. A voice that would be left with nothing keeps every turn, so none falls silent.
- Bass and Drum voices play every turn. So does a voice with a speed ratio or drift, which never meets the others exactly.

## Mediant

The mediant of p/q and r/s is (p + r)/(q + s): the fraction whose circle sits between theirs. It is also the name of the third chord of a key.

- **Twenty-two voices** on 23 to 2 turns of a 160-second cycle, one voice a fraction. The strikes run through the Farey sequence F₂₃, 172 of them, so each strike's circle touches the last one's.
- **The line.** Three groups, each with its fastest voice lowest. Each cycle opens 1/23, 1/22, 1/21: three rising lines in turn, high, middle, then low to high, slowing as they climb. The cycle reads the same backwards, so the line comes back down into the reunion.
- **Sound.** Celesta on 23 to 19 turns, Vibraphone on 18 to 14, Harp on 13 to 8, Glass Bell on 7 to 2.
- **Harmony.** E major, I iii IV V, 40 s a chord. A Warm Bass on 4 turns changes the chord at each quarter, and a Soft Pad rings at the reunion.
- **Calm bar** 100.

## Where it lives

- The view: `resonance-desktop/src/visualizers/farey.ts`.
- The figure: `sharesTurn()` in `resonance-desktop/src/engine/rhythm.ts`.
- The scene: `mediant()` in `resonance-desktop/src/engine/score.ts`.
- Tests: `resonance-desktop/tests/farey.test.mjs`.
