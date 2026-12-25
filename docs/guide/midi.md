[Back to the contents](../../README.md#the-manual)

# MIDI, Pianoteq and music programs

Play Resonance from a MIDI keyboard, and send its notes to Pianoteq, Logic Pro, Bitwig Studio, Ableton Live or another program.

**Where:** **Mix**, then **MIDI** in the Jump to row.

A web page cannot load plug-ins such as VST or AU, so MIDI is how Resonance plays your own instruments.

**What you need:** Chrome, Edge or Firefox on a computer. Safari has no MIDI, and neither do iPhone and iPad.

<a href="../screenshots/midi.jpg"><img src="../screenshots/midi.jpg" width="320" alt="The MIDI section of Mix with DAW setup open"></a><br><sub>MIDI, in Mix, before connecting.</sub>

> The steps inside other programs come from Resonance's own help or from those programs' usual menus. **We have not tested them**, and names may differ in your version. MIDI in Resonance itself has been tested with a simulated keyboard and output.

## Connect a keyboard

1. Plug the keyboard in.
2. In Mix, press **Connect MIDI** and allow it when the browser asks. The line below says what it found.
3. Leave **MIDI input** on **All inputs**, or choose your keyboard.
4. Play. **Keyboard sound** chooses the instrument. How hard you play and the sustain pedal both work.

## Put chords you play into the scene

- **Record chords:** hold each chord and let go. **Add to progression** or **Replace progression** writes them into Music. **Undo chord** removes the last.
- **Play chords into scene:** each chord you hold becomes the one playing now.

## Use knobs and faders

Open **Knobs and faders**, press **Learn** beside a control and move a knob. You can map the six Feel dials, Reverb, Shimmer, Chorus and Master volume.

## Turn on the IAC Driver (Mac)

The IAC Driver carries MIDI from one program to another on the same Mac. You set it up once.

1. Open **Audio MIDI Setup** (in Applications → Utilities).
2. Choose **Window → Show MIDI Studio**.
3. Double-click **IAC Driver**.
4. Turn on **Device is online**.

On Windows, install the free program loopMIDI, add a port, and use its name wherever this page says IAC Driver Bus 1.

## Send notes to another program

1. In Resonance, press **Connect MIDI**.
2. Set **MIDI output** to **IAC Driver Bus 1**.
3. Set **Note routing** to **MIDI only** (the other program makes the sound) or **Both**.
4. Set up the other program, below.
5. Press Play in Resonance.

Keep **MIDI input** on your keyboard and not on the IAC Driver, or notes go round in a loop. Resonance warns you if they are the same.

### Pianoteq

Not tested by us.

1. Open Pianoteq's preferences and go to **Devices**.
2. Turn on **IAC Driver Bus 1** as a MIDI input.
3. Press Play in Resonance with **Note routing** on **MIDI only**.

To play Pianoteq yourself while Resonance draws: let Pianoteq listen to your keyboard, open a [piece](pieces.md#play-live), choose **Perform**, and set **Your playing** to **Silent** in Music.

### Logic Pro

Not tested by us.

1. Make a **Software Instrument** track and choose an instrument.
2. Turn on the track's record button or its input monitoring. Logic listens to every MIDI input, the IAC Driver included.

### Bitwig Studio

Not tested by us.

1. In **Settings → Controllers**, add a **Generic MIDI Keyboard** with **IAC Driver Bus 1** as its input. Or set one track's input to that port.
2. Arm the track.

### Ableton Live

Not tested by us.

1. In **Settings → Link, Tempo & MIDI**, turn on **Track** for the IAC Driver input.
2. On a MIDI track, set the input to the IAC Driver and **Monitor** to **In**.

## Split the parts between tracks

**MIDI channels** has four choices: **One channel**, **By role** (tune first, bass next, drums on 10), **By group** or **By voice**, starting at **First channel**. In the other program, give each track one channel. **Chord bed channel** sends the held chords too, and **Keep chord bed** keeps them playing here while the notes go out.

## Keep the other program in time

Turn on **MIDI clock** and set the other program to follow an external clock.

## If something goes wrong

- **A note will not stop:** press **Panic**.
- **The other program is out of tune with Resonance:** tuning is not sent over MIDI. Set the same one in both, 440 if unsure.
- **Notes sound twice:** set Note routing to MIDI only, or turn off the sound in one of them.
- **Sound delay** does not move notes sent out over MIDI.

*To find any control named here, press `/` or use **Find a tool**, and type its name.*

---

Previous: [Pieces and playing live](pieces.md) · [Contents](../../README.md#the-manual) · Next: [Night mode and screen saver](night-mode.md)
