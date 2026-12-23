# Ringing: Evensong

A built-in scene for the **Ringing** view: change ringing, the English art of ringing bells through every order a rule allows.

## The math

- **A row.** The bells ring once each, one after another. The next row is a new order.
- **A change.** Between rows, neighbours may swap. A bell is heavy, so it moves at most one place a row.
- **Plain hunt.** All the pairs swap, counted from the first place and from the second by turns. Each bell walks out to the last place and back. On n bells the first order returns after 2n rows, called a lead.
- **Plain Bob.** The same, but each time the first bell leads again, the bell next to it stays and the pairs behind swap. That sends the others on from new places. The bells come round after n − 1 leads: 2n(n − 1) rows, no two alike.
- Six bells start 123456, 214365, 241635, 426153, and are home after 60 rows.

## Method

Choose **View rhythm** in Note trigger, then **Method**: Off, Plain hunt or Plain Bob.

- Voices with the same turns and start angle are a band. Each turn is one row: every bell once, evenly, then a rest as long as one bell.
- A voice with no other at its speed keeps the play point. So do Bass and Drum voices, and voices with a speed ratio or drift. Two bells just change places, and three have no Plain Bob, so they plain hunt.
- **Ring together** gives every melody voice the same turns and start, so any scene becomes one band.
- Full alignment is the bells coming round, exactly. Partial alignment counts each lead, not each row, since a band starts every row together.
- Quantize and swing move the places, never the order.

## On the stage

- The hand goes round once from one full alignment to the next. Round the ring is time, and across it is place, the first innermost.
- Each bell's strand runs through a bead for each strike. Swapping strands cross, the one going out on top. The first bell's is heavier, so its plain path stands out. The brightest stretch is where each bell goes next.
- What has rung stays lit. The braid closes on itself at the top.
- A voice with no band weaves alone: it swings in from the edge and touches it as it plays. Bass voices do the same inside the ring.
- A course too long to draw at once shows the part round the hand and rolls on, fading opposite.
- A scroll of rows, as ringers write them, was tried too. It reads well but never closes.

## Evensong

- **Six bells**, Plain Bob, 60 rows in six minutes: a bell every 6/7 of a second, a row every 6 seconds.
- **Two more bands**, so the scene is full from the first row: five Harp notes ring Plain Bob on five, 40 rows, and four of Celesta on four, 24 rows, all 24 orders there are. All three bands come round together.
- **Rounds climb.** Ringers ring down from the lightest bell. Here the lowest rings first, as every scene here rises after it meets.
- **Sound.** The first bell is a Singing Bowl, so you can follow it hunting out and back through five Glass Bells. They sit on six neighbouring chord and scale notes, C4 to D5 under the first chord.
- **Harmony.** F major, I vi ii IV V, a chord a lead: a Warm Bass strikes each time the first bell leads again, every 72 seconds. The V falls home as the bells come round, with a Soft Pad.
- **Calm bar** 100.

## Where it lives

- The view: `resonance-desktop/src/visualizers/ringing.ts`.
- The method: `bellPlace()` and `ringBand()` in `resonance-desktop/src/engine/rhythm.ts`.
- The scene: `evensong()` in `resonance-desktop/src/engine/score.ts`.
- Tests: `resonance-desktop/tests/ringing.test.mjs`.
