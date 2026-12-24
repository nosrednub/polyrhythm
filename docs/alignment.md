# What Full alignment means, and travelling back to it

## In plain words

Every voice makes a whole number of turns in the scene's cycle. Say one voice makes 2 turns while another makes 3. After one cycle both are back where they started, at the same moment. That moment is a **full alignment**.

**Full alignment** under the stage is a countdown to the next full alignment. At 0:00 every voice is back at its starting point together, and the pattern starts again. The line under the number says how often that happens, for example "every 00:48".

So yes: it is the time until every voice is back at its starting point. Some things around that moment can still make it look or sound different from the very start:

- **The chords run on their own loop.** Still Water's voices are back every 48 s, but its four chords last 48 s each. At the first alignment the voices are home, and the chord is the second one. Rhythm and chords come round together only every 3:12. The line under the countdown says so on desktop: "every 00:48 · with chords 03:12".
- **Some voices rest by chance.** A step with a probability under 100% (Tidal Loom, Quiet Symmetry, First Rain, Crossing Light) rests on some laps and plays on others. Those voices are home at 0:00 but may stay silent.
- **The start is not always one line.** Voices that start at different angles (a v5 or v7 Discovery's rotated or mirrored bands, or after Freeze) come back to their own angles. The readout then says **Arms return**. Only the voices on the strike line sound at that moment, about a third of them.
- **Some triggers do not strike at the start.** Follow geometry (First Rain, every v1 Discovery), Custom points and Path intersections play where a voice crosses a marked point. At a full alignment every voice passes through its starting point silently, between two mirrored rolls of notes. It is a moment you see rather than hear.
- **View rhythm rolls the chord.** Under View rhythm, the voices line up at the gate and strike one after another (a bell, a bow, a tilted gate). The countdown then runs to the first of those strikes.
- **The view decides what "the same place" looks like.** (This table is read from each view's drawing code. The timing at 0:00 was measured, as below.)

| View | What a full alignment looks like |
| --- | --- |
| Orbits | Every planet at the top: one vertical line above the centre. |
| Pendulums | Every pendulum hanging straight down, swinging right. |
| Strings | Every bead on the middle line. |
| Cascade | Every drop at the top. |
| Lissajous | Every point on the middle line, spread outward. |
| Ripples | Every pool rings at once. |
| Spokes | Every voice back at its starting point on its own spoke: a star, not a line. |
| Plate | Every bead back at its own wheel's start. The plate blooms as the voices meet. |
| Seeds | Every voice back at the centre of its run. The old head breathes out and a new one begins. |

**Partial alignment** counts down to the next time two or more voices strike together, and the line under it names them: "voices 2 & 5", or "6 voices meet". None means no partial meeting before the next full alignment. A dash means it can't be worked out: some voices run free, or quantize, swing or humanize move the strikes.

**Unfold** (Rhythm) does not change any of this. Its length is a whole number of cycles, so each journey begins and ends on a full alignment, and a journey of four cycles passes three more on the way. With several shapes a round is one full alignment of them all, or one cycle of the main shape when they meet more than eight minutes apart. The countdowns and light ticks count every voice as it turns, playing or not. Dots on the timeline mark where voices join (above the line) and leave (below it).

## Is it correct? What was checked

Each case below was measured in the engine. At the beat where the countdown reads 0:00, every voice's angle and strikes were checked. The cases:

- every built-in preset;
- Japanese Garden on all nine views and every trigger;
- View rhythm and Knot;
- quantize, swing and humanize;
- starting offsets of the user's own;
- Realign, Freeze and Glide mid-play;
- Start Together and Start Apart;
- 420 Discovery numbers across v1 to v7.

Results:

- **For a scene of one shape, the countdown was right everywhere.** Every voice is back at its starting angle at 0:00, and never sooner (except under Knot, see below).
  - Common factors are handled. For example, 16, 18 … 26 turns return twice a cycle, and the countdown shows half the cycle.
  - Glide's first hour ends with every voice in one line.
  - A layer retimed mid-play counts from its own retime.
  - Start Apart begins the right number of seconds before the meeting (Low Tide 6.4 s, Long Arc about 2 minutes).
- **Under Method (View rhythm on Ringing):** 0:00 is the bells coming round. A band starts every row together, so its ticks mark each lead, when the first bell leads again.
- **Under Knot (View rhythm on Lissajous):** the voices line up at the gate more often. The countdown runs on to the figure's return, when every voice has also played whole cells.
- **Bug, fixed: scenes of several shapes.** The countdown read only the main shape. In 68 of 89 stacked v6 Discoveries another shape was still mid-cycle at 0:00. Example: v6 #2's second shape needs two of the main shape's returns, 400 beats rather than 200.
  - The countdown, the timeline and the lap bar now wait until every shape is back at its start at once. Hidden-and-muted shapes are left out.
  - If the shapes never meet within 64 returns (a shape at an odd rate), the main shape counts alone, and the line under the countdown says "main shape".
- **Meaning, now said on screen:** the chord loop, chance rests, Arms return, silent alignments under geometry triggers, and how each view looks are covered by the readout lines, the Help tips (the ? on each countdown) and this page.

## Travelling in time

The bar under the countdowns is now a **timeline** of the current lap, from the last full alignment to the next.

- **Ticks.** Gold ticks are full alignments. Light ticks are the partial alignments the countdown names (up to 48 a lap).
- **Drag or tap.** The stage follows at once and notes are silent while you drag. When you let go, playing carries on from there. You don't hear a burst of the notes you passed over.
- **Keys on the timeline.** The arrow keys move 5 s. Page Up and Page Down step between ticks. Home and End go to the ends of the lap.
- **⏮ Previous alignment** and **⏭ Next alignment** jump to the tick before or after. ← and → do the same anywhere on the page.
  - Pressed within 1.5 s after a moment while playing, ⏮ goes to the one before, as a music player's Previous does.
- **↶10 Replay** goes back 10 seconds. Shift+← does the same.
- **◎ Alignment glow** draws a soft gold ring that widens from the centre of the stage as every voice meets. It is off unless you choose it, and this device remembers the choice. Scenes are unchanged.

In a Conversation, a Harmonograph, repeating groups or free timing, the steps go between conversations, drawings, laps or cycles.

A jump never changes the scene. Chords and the harmony walk are worked out from the beat, so you hear the chord of the moment you land on.

### Which views rebuild exactly

All of them. Every view draws from the scene and the beat alone:

- Orbits, Pendulums, Strings, Ripples, Lissajous, Cascade and Spokes, with their trails;
- Plate's sand;
- Seeds' head;
- the Harmonograph's drawing;
- the Conversation's spiral;
- repeating groups.

So a jump back shows exactly what playing to that moment shows. The flashes and string shakes of recent strikes come from the last six seconds of strikes, and a jump rebuilds those too. `tests/alignment.test.mjs` draws each view at a moment and again after a visit later on, and checks the two frames match.

### Why not play backwards?

Running time backwards is easy for the picture: drag the timeline to the left and the stage runs in reverse, silently. With sound it is a poor trade:

- **The engine plays forward only.** The scheduler, the rendered-note bank, the chord beds, MIDI out, the recorder and Night are built that way: a chord bed starts at its chord's start. Each would need a reverse mode.
- **It doesn't sound like the music played backwards.** A piano note played "backwards" is still struck and then decays, so reversed playback would be the same notes in reverse order with forward-sounding attacks.
- **It sounds wrong in places.** Swing would turn into anticipations, View rhythm's rolls would run high to low, and a Conversation would answer before it is asked.
- **Most alignments sound the same either way.** The strikes around many alignments are mirror images (First Rain's two rolls), so reverse playback would mostly repeat what forward playback already gives.

Jumping back and playing forward shows the same moment, with the sound it was written to have. Replay and Previous alignment do that in one press.
