import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'

const tips:Record<string,string>={
  'Strike vertex':'Select which point on the custom path plays a note. The selected strike also moves the chord cue in Strike mode.',
  'Draw path':'Click three or more points on the stage to create a new repeating shape. The first point is the strike gate. Escape cancels.',
  'Repeat layout':'Offset places copies in a line. Ring spaces them around the frame center.',
  'Radius %':'Distance from the frame center to each copy, as a percentage of the stage radius.',
  'Edit shapes':'Show the selected layer’s frame on the stage and its properties in the editor: name, size, angle, points, repeats and sound. Drag the frame to move it, a corner to resize and the round handle to rotate. Pick another layer in Layers and the properties follow.',
  Undo:'Undo the last edit in this composition.',Redo:'Reapply the last undone edit.',
  'Duplicate shape':'Copy the selected layer, with its own rhythm and sound, just in front of it. The main layer sets the chord clock. Undo removes the copy.',
  'Send back':'Draw the selected layer behind the one below it in Layers.',
  'Bring forward':'Draw the selected layer in front of the one above it in Layers.',
  'Delete shape':'Remove the selected layer and its sound. The main layer sets the clock and stays; a locked layer must be unlocked first. Undo brings it back.',
  'Fit to stage':'Center this shape and restore its size and angle.',
  'Layer name':'Name this shape in the stack.',
  'Width %':'Horizontal size relative to the original shape.',
  'Height %':'Vertical size relative to the original shape.',
  'Angle °':'Rotate the drawing around its center in degrees.',
  'Edit path points':'Convert a 2D grouped path into an editable closed outline. Undo or Restore template returns to the original.',
  'Restore template':'Remove custom points and use the original shape.',
  Shapes:'Number of visual repetitions including the original. They share one rhythm.',
  'Scale %':'Each repeat uses this percentage of the previous size.',
  'Turn °':'Rotate each repeat by this many degrees.',
  'Step X %':'Horizontal distance per repeat as a percentage of the base radius.',
  'Step Y %':'Vertical distance per repeat as a percentage of the base radius.',
  // A shape picked in Layers: its own sound and mix (Music, Mix) and what the editor edits.
  Editing:'What this tab edits: the scene, the shape picked in Layers or by clicking it on the stage, whether it holds voices or groups, and the voice, group or part open in Parts. Click the shape’s name for its properties; Whole scene goes back to the scene. With a shape picked, Music, Mix and Visuals show its own settings: a gold dot marks one it keeps, the rest follow the scene.',
  'Whole scene':'Stop editing the shape picked in Layers and edit the scene again. Music, Mix and the look in Visuals then set what every shape follows, unless it keeps its own.',
  'Shape octave':'Move this shape up or down by octaves against the scene. Key, scale and chords stay the scene’s, so it stays in tune. Semitones in its properties sets other steps.',
  'Reset sound to scene':'Give this shape the scene’s Instrument and Second voice again, at the scene’s octave. It then follows them when they change.',
  'Reset melody to scene':'Give this shape the scene’s Melodic motion, Melody shape, Attack, Release, Blend and Harmony again. It then follows them when they change.',
  'Reset look to scene':'Give this shape the scene’s Palette, Trail, Bloom, Links, Chains, Pitch layout, Copies share rings and Cue lead again. It then follows them when they change.',
  'Shape level':'This shape’s fader: how loud its strikes are against the other shapes.',
  'Shape pan':'Move every voice of this shape left or right, keeping their spread. Centre keeps each voice’s own pan.',
  'Effects send':'How much of this shape reaches the scene’s reverb and echo: 100% as every other shape, 0% dry and close (no chorus or reflections either), 200% twice the reverb and echo, so it sounds further away. Shimmer stays the scene’s.',
  'Reset mix to scene':'Centre this shape’s pan and send it to the effects as the rest of the scene. Shape level stays as it is.',
  Semitones:'Transpose every pitched strike on this shape. Twelve semitones make an octave.',
  'Rate ×':'Multiply this layer’s movement and strike rate relative to the transport.',
  'Bass interval':'Pitch offset from the voice’s melody in semitones. Zero gives unison.',
  'Add bass voice':'Add a slow Bass voice after the others, on the bass note of each chord, with the Warm Bass sound. Every other voice keeps its timing, lane and note.',
  'Bass note':'Own pitch follows the voice’s melody pitch plus Bass interval. Chord root strikes the bass note of each chord, where the sustained bass sounds it, under the melody.',
  'Changes chord':'Each strike of this Bass voice moves the progression to its next chord, so a chord lasts from one strike to the next. With several on, the slowest leads. Chords shorter than 40 s are faster than the calm bar likes.',
  'Bass dynamics':'How loud each strike is. Steady keeps every strike at the voice’s level. Cycle arc swells from soft after the voices meet to full at their return. Meetings is full when the melody voices line up as it strikes. Never louder than Steady.',
  'Bass voice octave':'Move every Bass voice by octaves, up to two down. Set, no note goes below A0 (27.5 Hz): a lower one folds up an octave. Chord root voices already sit with the sustained bass, so they go lower only when Bass octave is Original or Upper. Small speakers may not play the lowest notes.',
  'Bass tuning':'Shift the shared chord bass by semitones after the octave setting.',
  'Chord position':'Select a step in the progression to customize.',
  'Chord root':'Choose any chromatic root, including notes outside the scale.',
  Suffix:'Optional text shown after the root. Intervals determine the sound.',
  'Chord intervals':'Enter semitone offsets from the selected root in the order you want to hear them.',
  'Write progression':'Type a whole progression as chord names or roman numerals and apply it in one step.',
  'Progression text':'Chord names such as Dm7 B♭maj7 C/E, or numerals in the current key such as I–IV–V–I. Separate chords with spaces, commas or dashes.',
  Examples:'Load a starting progression into the text box. Nothing changes until you apply it.',
  'Voice leading':'Smooth picks the inversion of each chord that moves the fewest semitones, so shared notes stay in place. As written keeps root position.',
  'Harmony walk':'Write a progression that walks the chords one edge at a time: P (C ↔ Cm), L (C ↔ Em) or R (C ↔ Am). Two notes stay and one moves by a step, so the harmony travels far but always smoothly, then returns home.',
  Walk:'Hexatonic (P L, 6 chords), Octatonic (R P, 8 chords), Every chord once (L R, all 24 major and minor chords) or Free walk (a new closed path of P, L and R that never undoes a step).',
  'Add colour':'Triads, or add each chord’s seventh (maj7 or m7) or seventh and ninth (maj9 or m9) above it. The triad keeps its smooth moves.',
  'Walk length':'How many chords a Free walk visits before it returns home. Walks always have an even length, six or more.',
  'New walk':'Choose another Free walk of the same length. Nothing changes until you apply it.',
  'Walk timing':'Keep Change chord leaves the chord clock as it is. Fit to one cycle spreads the whole walk over one cycle, so 24 chords in a short cycle change quickly. Individual voices only: a Conversation moves the chord once a phrase and a Harmonograph once a drawing, and Repeating groups follow Advance by.',
  'Apply walk':'Replace the chord sequence with the walk. Each chord becomes a custom chord you can still edit, and the bass plays its root.',
  'Scale follows chord':'Melody voices take each custom chord’s own major or minor scale on its root, so they follow chords outside the key, as a Harmony walk has. Off: they keep the key’s scale.',
  'Apply progression':'Replace the chord sequence with the written chords. Each step becomes a custom chord you can still edit below.',
  'Invert down':'Move the highest tone down an octave.',
  'Invert up':'Move the lowest tone up an octave.',
  'Strike line':'Straight lines every note up on one ray from the centre at the moment it strikes, so you can see the sound coming. Curved keeps the twist all the way to the diamonds. Timing is the same either way.',
  'Apply chord':'Replace this step with the chosen root and voicing.',
  'Use scale chord':'Remove this custom voicing and restore the scale degree underneath.',
  'Individual voices':'Set independent turn counts, triggers and steps. Your group pattern stays saved in this scene.',
  'Repeating groups':'Build copies of a phrase with drifting notes. Your individual voices stay saved in this scene.',
  'Conversation':'Rings that agree make a voice: a note only where several rings cross the line together, drawn as a sunflower of what has been said. Your voices and groups stay saved in this scene.',
  'Rings':'How many rings turn in the iris, each with one bead. More rings make more agreements.',
  'Ring turns':'Whole turns a phrase for each ring, inside out. Counting (3, 4, 5…) gives a palindrome of agreements each phrase; Rich agrees often; Primes rarely.',
  'Agreement':'How many rings must cross the line together for the voice to sing. Raise it for fewer, stronger notes.',
  'Ticks':'A soft tap each time a ring crosses the line on its own, between the notes. Off by default.',
  'Tick level':'How loud the ticks are when Ticks is on.',
  'Context length':'Notes in a conversation, a Fibonacci number. It ends at the first full agreement after that many, then a bowl and a held silence.',
  'Phrase length':'Seconds for one phrase, from one full agreement of the rings to the next. One chord a phrase.',
  'Temperature':'How adventurous the voice is. Low takes the likeliest note; high lets unlikely ones through. The choice is seeded, so it repeats exactly.',
  'Canons':'0 to 4 quieter echoes of the voice, transposed and delayed by whole beats. A note that would double or rub stays silent.',
  'Voice register':'The range the voice sings in.',
  'Conversation part':'Choose a part of the conversation to change its instrument, level and pan, or to solo or mute it.',
  'Reset part':'Return this part to its own instrument, level and pan.',
  'Spiral angle':'How far round each new seed sits from the last. Golden packs them like a sunflower; others draw spokes and spirals.',
  'Attention threads':'Lines from each new note back to earlier ones: the bass, the notes just before, the last time this pitch was heard.',
  'Lattice':'Show the harmony map behind the iris: every chord a triangle, the path walked in gold.',
  'Harmonograph':'Damped pendulums draw with pens, and each pen strikes where it crosses a centre line. One continuous line to follow, turning and shrinking each drawing. Your voices and groups stay saved in this scene.',
  'Pens':'How many pens draw at once, 1 to 4. Each rings two notes: its x crossings below its y crossings.',
  'Ratios':'Which musical ratios the pendulums swing: octave 1:2, fifth 2:3, fourth 3:4, thirds 4:5 and 5:6. Each drawing takes the next from a fixed seeded order.',
  'Figure turn':'How far one pendulum is off its ratio: the figure turns this much each drawing, and the rhythm drifts with it. None holds it still.',
  'Strike at':'Crossings strikes where a pen crosses a centre line; Turns where it turns back at the edge of its swing.',
  'Drawing period':'Seconds for one drawing, from one swing to the next. One chord a drawing.',
  'Bass pen':'A slow pendulum that strikes the chord’s bass at each of its six turns a drawing.',
  'Pen register':'The range the pens ring in, lowest x note to highest y note.',
  'Harmonograph part':'Choose a pen, the bass pen or the bed to change its instrument, level and pan, or to solo or mute it.',
  'Reset pen':'Return this part to its own instrument, level and pan.',
  'Show rig':'Show each pen’s two pendulums, faint at the foot of the stage, swinging as they draw.',
  'Pieces':'Slow piano music after public-domain works: voices improvise variations over a repeating ground, a piece plays as written, or your MIDI keyboard drives the stage. The first time, it brings the piece’s key, tempo and chords; Undo restores yours.',
  'Piece':'Which piece: a ground after Handel, broken chords after Bach, a slow waltz after Satie, Silent Night or Greensleeves (each brings its key, tempo and chords), or a public-domain score played as written: Handel, Satie, Bach, Chopin, Schumann, Liszt, Beethoven or Tchaikovsky.',
  'Piece path':'Variations: voices sing over the repeating ground. Play as written: the piece alone. Perform: your MIDI keyboard drives the stage, with the ground under it or not.',
  'Open MIDI file':'Open a standard MIDI file (.mid) from this device and play it as written. Nothing is uploaded. Use a piece you own or a public-domain one.',
  'Record what I play':'Record your MIDI keyboard, with its timing, touch and pedal, for up to 20 minutes. Press again to stop. It goes on while you use other editors.',
  'Take':'The recordings made since you opened the page. Keep as piece and Export MIDI file use the one chosen here.',
  'Keep as piece':'Make this take the scene’s piece, played as written: it drives every piece view, and Variations can sing over it. One Undo brings the old piece back.',
  'Export MIDI file':'Save this take as a standard MIDI file (.mid) for a DAW, Pianoteq or a notation app.',
  'Name held chords':'Show the name of the chord you hold on your MIDI keyboard, such as Dm7/F. Notes that make no known chord show nothing. On in Perform unless switched off.',
  'Piece tempo':'The piece’s tempo in beats a minute. Speed, above the stage, scales it too.',
  'Variation voices':'How many voices improvise over the ground, 0 to 4. Each takes one chord tone per chord, the lowest voice fastest.',
  Rounds:'How the variations grow. Voices take turns: one more or fewer each round. Grow and return: over five rounds the tune begins alone, every part joins, and then they leave until it is alone again.',
  'Variation rhythm':'How many notes each voice sings every two bars. Always a whole number a ground, so the voices meet again at its downbeat.',
  'New variations':'Draw other variations: which chord tones the voices take and which variations run twice as fast. The ground never changes.',
  'Variation register':'The range the variation voices sing in, voice 1 lowest.',
  'Pedal':'The sustain pedal. Follow the harmony holds every chord and lifts just after the next one comes, so notes ring together and chords never blur. As played uses the pedal in a MIDI file or a recording. Ped. on the stage shows when it is down.',
  'Phrasing':'Plays the notes in phrases: each swells a little past its middle, falls away and eases at its end. Off keeps strict time. The notes themselves stay the same.',
  'Accompaniment':'In Perform: whether the ground and its voices play under your keys while the transport plays.',
  'Your playing':'Whether keys played on a MIDI keyboard sound here, or stay silent so another app (Pianoteq, a DAW) plays them while the stage still draws them.',
  'Piece part':'Choose the bass, the inner voices, the melody or a variation voice to change its instrument, level and pan, or to solo or mute it.',
  'Reset piece part':'Return this part to its own instrument, level and pan.',
  'Piece view':'Lake: lights fall to their places on the water, and the hills are the bars played so far (Bass currents at 0 holds the view still). Snowfall: each note is a snowflake that settles on its beat, under a star that grows with the music, over five rounds laid side by side. Score wheel: a spiral piano roll, a turn a ground. Ground clock: the bass as a hand on the circle of fifths. Timeline: a scrolling piano roll. Plate: each note rings a figure of sand. Seeds: each note drops a seed on a sunflower.',
  'Rings shown':'How many past turns stay on the Score wheel, each sinking inside the last like a tree ring.',
  'Line fade':'How long a pen’s line stays: Short, Long, or the Whole drawing, as on paper.',
  'Line width':'The thickness of the pens’ lines.',
  'Symmetry':'Draw rotated copies of the lines round the centre, a kaleidoscope. Only the drawing changes.',
  'Group part':'Select a group to edit its instrument, volume and stereo position.',
  'Reset group':'Use the shared instrument, default volume and automatic stereo spread for this group.',
  'Auto spread':'Spread this group’s notes across the stereo field automatically. Moving Stereo pan places the whole group at one position.',
  Rhythm:'Set the pace, note count and timing for this arrangement.',
  Groups:'Each group plays the motif at its own speed. Groups × copies × notes can reach 2,048.',
  Copies:'Number of repetitions inside each group. Copies follow each other round the lap, or start as one with Copies part.',
  'Copies part':'Every copy starts on top of its note, so the phrase sounds as one large chorus. The copies slowly part and come back together exactly. Evenly parts every note alike. Low notes first or High notes first lets one end of the phrase part sooner, so the opening travels.',
  'Laps apart':'How many laps the second and third copies gain and lose before the reunion. Copies four and five go twice as far. More laps part them faster.',
  'Laps to reunion':'How many laps until the copies are one again. More laps part them more slowly.',
  Notes:'Number of notes in one copy of the phrase. Each has its own path.',
  'Lap seconds':'Time for the last note of the last group to complete one lap at 1×. Other groups can drift ahead.',
  'Note order':'Choose the pitch sequence within each copy: Ascending climbs, Descending falls, Up and down climbs then falls, Broken chord leaps through the chord and Custom uses your own scale degrees. With Pitch layout on Low inside, the lowest note rides the inner lane, so you can watch the phrase move outward as it climbs.',
  'Scale degrees':'Enter a phrase such as 1 3 5 8. One is the current chord root. Press Enter to apply.',
  Path:'The shape each note follows. The diamond marks its strike point. Square, Rectangle and Cross have straight sides and soft corners, walked at one steady pace.',
  Travel:'Reverse the path, alternate direction between groups or slow down near the gate.',
  Sides:'The number of polygon edges, star points or petals.',
  Twist:'Rotate inner paths relative to the outside edge. The diamonds move with them.',
  Spacing:'Lower this to pull the notes of each copy closer together and leave more silence between phrases.',
  'Strike pitch':'Use the outgoing chord for the ringed note or play it in the incoming chord. The change happens at the same instant.',
  'Note drift':'How much faster the first note moves than the last in each copy, as a percentage of base speed. Zero keeps each phrase together.',
  'Group drift':'How much faster the first group moves than the last, as a percentage of base speed. Zero keeps groups evenly spaced.',
  'Restore drift':'Recover your locked drift settings or use 7% note drift and 5% group drift.',
  'Lock speeds':'Set both drift amounts to zero and restore the original spacing.',

  '2D':'View the paths straight on.','3D':'Add depth. Tilt and turn the camera with the dials below or by dragging the stage.',
  'Reset camera':'Restore the original angle and zoom without changing the pattern.',
  '3D depth':'Distance between paths and the height of folds in space.',
  'Camera tilt':'Tilt the 3D camera, from straight on to looking down from above. Dragging the stage up or down does the same.',
  'Camera turn':'Turn the 3D camera around the pattern. Dragging the stage left or right does the same.',
  Zoom:'Move the view closer or farther away.',
  'Advance by':'Choose a lap fraction, independent interval, specific strike or hold the first chord.',
  'Timer seconds':'Time between chord changes at 1×. Independent of lap duration.',
  'Chord sound':'Sustain crossfades bass and pad. Resonate rings out and fades. Notes only changes pitch without a backing chord.',
  Group:'Which group carries the gold ring that cues a chord change.',
  Copy:'Which repetition inside that group carries the ring.',
  Note:'Which note in that repetition ends the current chord.',
  Air:'Filtered stereo noise under the melody. Works with the chord pad turned down or the progression off.',
  'Add chord':'Append a chord to the sequence. Choose its root in the new menu.',
  'Remove last':'Shorten the progression by one chord.',
  Favorite:'Save this exact scene in Favorites. A filled star removes that saved copy when clicked.',
  Favorites:'Open a full snapshot, including your edits, mix and speed.',
  'Recent discoveries':'Return to a recent shuffle even if you forgot its number.',
  'Open discovery':'Type the number from a Discovery title and choose its version (the tag beside the title, such as v8) to open that exact scene, unedited, in any browser at your current master volume. You can also paste a link someone shared.',
  Share:'Copy or send a link that opens this scene in any browser. The address bar holds the same link. It carries the scene: its settings, its name, the names of its shapes, voices and sounds, and any notes you recorded or opened in it. It holds nothing else about you, your volume or your files.',
  'Copy link':'Copy the link to the clipboard. You can also select the link above and copy it.',
  'Discovery version':'v8, the newest, builds every new Shuffle: each voice has a note of its own, so nothing repeats inside a line, and scenes hold 12 or more. Choose v7, v6, v5, v4, v3, v2 or v1 for a number saved before; a link without a version opens v5.',
  'Export backup':'Download the current scene, favorites, recent discoveries and saved presets in one local file.',
  'Saved scenes':'Choose one of your saved presets or favorites to rename or delete. Built-in compositions cannot be changed.',
  Rename:'Give the chosen preset or favorite a new name of up to 80 characters. Its music and visuals stay the same.',
  Delete:'Remove the chosen preset or favorite from this browser after you confirm. This cannot be undone.',
  'Import backup':'Merge a Resonance backup and open its current scene.',
  Speed:'Choose 1/256× through 32× for motion, notes and chords. Pitch, note decay and bass currents keep their natural timing. Save this scene to keep this speed.',
  Slower:'Halve motion and note frequency without moving your place in the cycle.',
  Faster:'Double the current speed up to 32×. For smaller changes use the speed menu.',
  'Bass currents':'Intensity of large drifting forms. Their shape and light follow the bass root. Set to zero to hide them.',
  'Pass time':'Seconds between background passes. Independent of the scene speed.',
  Mix:'Balance struck notes against the sustained background and effects without restarting playback.',
  'Clear notes':'Bring the notes forward, lower the background and effects, and use 5 dB of ducking.',
  Original:'Restore the earlier group levels and disable ducking. Individual instrument and effect settings stay as edited.',
  'Deep resonance':'Set Resonance to 75% and raise the ambience so bass and pad carry under the notes. Strongest when many notes align.',
  Resonance:'Depth and sustain under the struck notes. Lower notes gain more body, key-tuned strings ring in sympathy and full alignments bloom. 0% is the original sound.',
  'Dry notes':'Set ambience and effects to zero. Choose Clear notes or turn the levels up again to restore them.',
  'Struck notes':'Level of all triggered voices, including their second instrument. 100% is the original level.',
  Ambience:'Level of the chord pad, bass and Air together. Set to zero to hear only the rhythmic voices and their effects.',
  Effects:'Level of the combined reverb and echo tails, and of Chorus, Reflections and Shimmer. Zero gives a dry mix.',
  Ducking:'Amount the sustained background drops on each note. Higher values make more room for attacks. Needs Chord progression on.',
  Recovery:'Time for the ambience to return after a strike. Longer settings smooth the change between notes. Needs Chord progression on.',
  'Bass instrument':'Choose the tone beneath each chord. Bowed bass adds slowly beating harmonics. Pipe organ adds upper octaves. Sub bass emphasizes low frequencies. Drawbar organ is a soft flute organ with a faint chorus, and Low strings a bowed section; they match the Drawbar Organ and Low Strings sounds for Bass voices. String section and Reed organ are richer rendered sounds that match the Pad instrument choices.',
  'Pad instrument':'Choose the sound of the held chord. Pure tones is the plain original. String section is bowed and warm, Soft choir breathes on a slowly changing vowel, Reed organ is a soft harmonium, and Glass harmonica is clear rubbed glass. Each moves slowly for as long as a chord lasts and is as loud as Pure tones. A new choice may start on Pure tones for a moment while it is prepared.',
  'Chord swell':'When the chord changes, a deep bass note lands with it, the new chord swells up around it and a little shimmer opens above. Then it all fades, and the steady bass and pad sink to leave room until the next change. Soft is gentle, Deep is fuller. Its bass follows Bass root and its chord follows Chord pad, so 0% silences either one. Quick chords swell less.',
  'Swell fade':'How long a swell takes to fade after the chord changes. Where chords pass quickly it fades sooner.',
  'Bass octave':'Deep lowers the sustained bass one octave. Use Original if your speakers do not reproduce the lowest notes. Bass voice octave moves the struck Bass voices.',
  'View triggers':'Toggle locations independently. Center sounds in both directions. Each view remembers its own selection.',
  'Follow geometry':'Use the selected view’s strike locations. Switching views will change the rhythm.',
  'Points per turn':'Strike every voice at one to four evenly spaced points a turn. Two points · both sides adds the opposite side, so slow voices play twice as often. Bass voices follow the points too. One point at 0° is Play point.',
  'Points per lap':'Repeating groups: every note strikes at one to four evenly spaced points a lap. On the Pendulum path Two points · both sides strikes at both ends of the swing. Every corner strikes at each corner of a polygon, star or drawn path of up to 24 points. One point is the single strike point as before.',
  'Rotate lap points':'Move the strike points along the path, in degrees of a lap. The points stay evenly spaced, and every note still returns once a lap.',
  'Layers panel':'The shape layers of this scene, front first, like layers in an image editor. Select a row, or click the shape on the stage, and Rhythm, Parts and Visuals edit that layer. Each row has an eye (shown or hidden), a speaker (heard or muted), Solo and a lock; the arrow opens its voice or pattern groups.',
  'Layer visibility':'The eye shows or hides a layer’s drawing. A hidden layer still plays; its motion keeps time, so it comes back in step. The speaker beside it mutes the sound.',
  'Mute layer':'The speaker mutes or unmutes a layer’s strikes. It stays drawn and keeps time. The chords, bass and pad carry on. Solo on a muted layer unmutes it.',
  'Solo layer':'Hear only the layers with a solo. Solos of voices or groups inside a layer count too. The chords, bass and pad carry on.',
  'Lock layer':'Keep this layer as it is: Rhythm, Parts, Visuals, Edit shapes and the stage leave it alone and say so. The eye, the speaker, Solo, a group’s S and M, the order and the name still work, and Music, Mix and Feel still reach every layer.',
  'Layer order':'Drag a thumbnail up or down to draw that layer in front of or behind the others, or focus it and press the up and down arrow keys. Each move is one Undo step.',
  'Layer groups':'Show the voice groups, pattern groups, Conversation parts or Harmonograph pens inside a layer. Select one to open it in Parts, or solo or mute it here.',
  'Add shape':'Add a shape layer: Draw path, a Shuffled shape in this scene’s key, or a shape to start from. A picked shape copies the selected layer’s rhythm and sound, sits just in front of it and opens for editing. Undo removes it.',
  'Back to Layers':'Go to Layers, where you pick, add, order and delete shape layers. Editing stays on.',
  'Shuffled shape':'Add a shuffled shape in this scene’s key and chords: lighter, smaller, off-centre, slower and quieter. A scene holds up to 12 shapes. Undo removes it.',
  'Rotate points':'Turn where every point sits on its path, in degrees of a turn. 0° is the play point. Whole turns stay whole, so the scene still returns exactly.',
  'Trigger points':'One trip across the track is one turn. Add up to eight points. Removing every point silences strikes without muting the pad.',
  'Point motion':'Move all trigger points against the voices. Each sweep adds one encounter per point per cycle. Zero holds them still.',
  'Cue lead':'Seconds of warning before a note. The ring shrinks to the impact; in a Conversation the cloud of possible notes appears. Zero hides the forecast.',
  Scatter:'Replace these points with two to four randomly spaced positions.',
  '+ Point':'Place a trigger in the widest empty interval.',
  '− Point':'Remove the selected diamond. Removing every point silences these hits.',
  'Clear voice overrides':'Use the shared track for all voices.',
  'Use shared points':'Discard this voice’s custom track and follow the shared points.',
  Preset:'Choose a complete scene. Changing scenes restarts the cycle. Save edits first to keep them.',
  'Chord progression':'Toggle the moving harmony, sustained bass and pad. Edit the chord menus below to change the sequence.',
  Back:'Return to the previous guide step.',Continue:'Show the next guide step and open its controls.',
  Skip:'Close the tour. Guide can restart it at any time.',Finish:'Close the guide and remember completion in this browser.',
  'About this scene':'Why this scene exists, what to listen and watch for, a few changes to try, and the settings that make it what it is. Press a setting to open its control. Press a change again to put it back.',
  'Composition':'Open a complete sound and visual scene. Yours come first in the list. Sixteen pieces of classical piano, from Bach to Satie, have a group of their own, and six Christmas scenes come last. Save this scene first if you want to keep your edits.',
  'Note trigger':'Play point sounds once per turn. Follow geometry changes timing with the view. Custom points lets you place and move triggers; Points per turn and Rotate points set them for you. View rhythm gives each view a rhythm of its own, from its shape, at the same number of notes as Play point (Plate keeps the play point).',
  "Play this view's rhythm":'Lets the shape on the stage set the rhythm, so another view plays another pattern. It turns Note trigger, in Rhythm, to View rhythm; press again to go back. It shows only where it changes what plays: Plate, Seeds, Epicycles, Orrery and Moiré have no rhythm of their own.',
  'Bell angle':'View rhythm on Pendulums: where the bell sits, in degrees of a turn from the centre. 0° is even; wider angles give a stronger long-short lilt. The bass keeps the centre.',
  'Bow angle':'View rhythm on Strings: where the bow meets the slowest string of each group, in degrees of a turn from the centre. Faster strings sit closer to the centre, so the lilt grows from string to string.',
  'Gate tilt':'View rhythm on Orbits: how far past the top the slowest voice of each group plays, in degrees of a turn. Faster voices play nearer the top, so a line-up becomes an even roll. 0° is Play point.',
  'Wavefront':'View rhythm on Ripples: how late the wave reaches the slowest voice of each group, in degrees of a turn. It reaches voices by the square root of their speed rank, so a line-up becomes a roll that quickens outward. 0° is Play point.',
  'Terraces':'View rhythm on Cascade: how much later the last voice group lands than the first, in degrees of a turn. Each group lands together, so a line-up becomes one chord a group, group by group. 0° is Play point.',
  'Breath':'View rhythm on Spokes: how far in the ring sits on every band, in degrees of a turn: 0° is the rim (Play point), 180° the hub end. Each voice plays once a turn as it passes the ring on the way in.',
  Slope:'View rhythm on Billiards: how steeply each ball rolls. At 2:3 it meets one pair of cushions twice while it meets the other three times, two against three, and a corner counts once. 3:4 also uses 2:5, and 4:5 also uses 2:7, for every other pair of voices. Off is Play point. Each voice still plays as many notes as it has turns, and the scene returns when every ball is back in its corner.',
  Method:'View rhythm on Ringing: the order the bells ring in. Voices that turn at the same speed are a band, and each turn rings them all once. Plain hunt walks each bell out to the last place and back. Plain Bob shifts them each time the first bell leads, so the orders run far longer before they come round. Off is Play point.',
  'Ring together':'Gives every melody voice the same turns and start, so all of them ring as one band under Method. This changes their speeds; Undo brings them back.',
  'Voices per fraction':'View rhythm on Farey: how many of the voices that meet at a fraction of the cycle play it, the slowest first. 1 gives each fraction to one voice, so the voices take turns; All is Play point.',
  'Figure ratio':'View rhythm on Lissajous (Knot): each voice walks a cell of that many turns, one long gap and the rest short; 3:2 gives 2/3, 2/3 and 5/3 of a turn. Off is Play point. The scene returns after up to that many cycles. The figure keeps its shape; diamonds mark where each voice plays this turn.',
  'Master tempo':'Beats per minute. Slower tempo stretches beat-based cycles. For fixed seconds and custom counts, change duration instead.',
  'Orbital voices':'Choose 2–88 melodic voices, one per key of a piano (up to 48 on phones). Lowering hides voices without erasing them; raising adds voices that continue the top one. Past 30 voices they play in groups, each voice with its own note in its group.',
  'Cycle length':'Choose a beat count or set a duration in seconds. With whole turns and zero offsets, all voices meet again at the end.',
  Unfold:'Begins with a few low voices, or with two groups at opposite sides of the lap (Begins with starts fuller). The others join, low to high, as the chord changes or voices meet. All play, then they leave in reverse and it comes round. Voices away are drawn faint. It only ever plays softer than the whole scene, and turns, chords and Full alignment stay as they are.',
  'Shapes join':'For a scene of several shapes. In turn: the main shape grows first, then the next one in Layers, and they leave the other way round. Together: every shape begins with a few parts and they all grow at once.',
  'Unfold length':'How long one round takes, in whole cycles or laps, so it begins and ends as every voice returns. Full alignment still comes round every cycle. With several shapes a round runs from one full alignment to the next, or one cycle of the main shape when they meet more than eight minutes apart.',
  'Begins with':'How much plays from the first note, and is left at the end. A few: the three lowest voices, or two groups. A third or Half of them opens fuller, with fewer left to join.',
  Start:'Where playback starts and Restart returns. As composed is the beginning of the cycle. Together starts where the voices line up, to watch them separate; Apart starts where they are spread most evenly, a little before they meet, to watch them come together. Only the starting point moves, never the music.',
  'Part slowly':'Sets every voice one turn from the next, close to the pace they have now. They leave together as one line, open into a slow wave, pass through halves, thirds and quarters, and meet again at the time shown. Bass and chords keep about the same pace. Undo goes back.',
  'Jump to together':'Move the playhead to the next moment the voices gather closest: one line where they meet, or for rotated copies each copy in its own line. The scene keeps playing from there.',
  'Jump to apart':'Move the playhead to the next moment the voices are spread most evenly, just before they come together.',
  'Duration in seconds':'Use 8–3600 seconds. More time spreads the same custom turns farther apart. Press Apply.',
  'Target base speed':'Revolutions per minute for the first automatic voice. Later voices add one turn each cycle.',
  'Quantize to beat':'Nudge strikes toward a subdivision of the beat. Choose Off for unmodified timing.',
  Swing:'Delay every other turn for an uneven pulse. Shared downbeats stay fixed in exact mode.',
  Chaos:'Raise for unexpected scale steps and velocity changes. At lower Harmony, some notes can leave the scale.',
  Harmony:'Raise to favor stacked thirds and reduce out-of-scale notes. With a shape picked in Layers it is that shape’s own; otherwise it is the scene’s, and shapes without their own follow it.',
  'Change chord':'Choose the fraction of a cycle each chord lasts. Shorter fractions move the bass and pad more often. Or let it wait until a run comes home: as the slowest voice strikes, or the last note of a phrase, so every note has played before the harmony moves.',
  'Bass root':'Level of the low sustained pitch beneath the melody. Zero removes it.',
  'Chord pad':'Level of the sustained, slowly crossfading chord behind individual strikes.',
  Key:'The home note you hear. Choose another and the whole scene moves to it, tune, chords and bass. Where the notes are written out, as in a carol or a piece, Transpose shows how far it moved.',
  'Tuning':'Slightly lower or higher tuning for everything you hear. Some people like it. No tuning has been shown to heal. A = 444 puts the C above middle C at 528 Hz. MIDI out sends the same notes, so set the same tuning in the other instrument.',
  'Transpose':'Move everything you hear up or down together: every shape, part and piece. Too high or piercing? Try Down a 5th or Down an octave. The sustained bass and pad take the new key but stay in their own range, so the low end stays clear. Key and chord names keep the written key.',
  'Octave range':'Spread the same notes over one or two more octaves: low notes go lower, and at Two high notes go higher. Chords and the order of the notes stay the same. If the top is too bright, use Transpose to bring everything down.',
  'Base octave':'Move the melodic voices together to a higher or lower register.',
  Scale:'Choose the pitch set used by the voices and the chord menus.',
  Instrument:'What every part set to Inherit plays. The line under it says how many parts play it; a part with its own sound keeps it, so change those in Every sound in this scene. The menu groups sounds by family: Felt Piano, Glass Bell, Harp and the other modelled acoustic sounds first (Pads & bass holds the sustained bass sounds: Drawbar Organ, Low Strings and Breath Sub hold a note level under the scene, for Bass voices), then the Original sounds, the simple synth tones of earlier scenes. ▶ beside it plays each sound as you move through the list. With several shapes it sets the whole scene, and every shape that plays the scene’s instrument follows; pick a shape in Layers to give it its own.',
  'Listen to sounds':'Opens the sounds as a list and plays each one as you move to it: the chord playing now, rolled, quietly. Use the arrow keys or type a name, or tap ▶ on a row. Enter or a tap on the name chooses it; Escape keeps the sound you had.',
  'Sounds overview':'Every part of this scene and its sound in one list, so you can re-voice the whole scene here: voice groups, groups, Conversation parts, or a Harmonograph’s pens, bass pen and bed. Each menu has ▶ to listen first, and S plays that part alone in the running scene. With several shapes each has a heading, the one picked in Layers open; a menu changes only its own shape.',
  'Same sound for the whole group':'Sets one sound for every voice in this voice group. Open the voices under it to change one voice; Mixed means they differ, and All inherit sets them back to Inherit.',
  'Second voice':'Layer another instrument over each melodic hit. Use Blend to balance them.',
  // Sound designer (Music).
  'Sound designer':'Make your own sound from a rendered instrument or an original sound: shape it with the dials, play it on the keyboard and save it. Saved sounds join every instrument menu. Design a sound… in any instrument menu opens it.',
  'Your sounds':'Your saved sounds. Pick one to edit it; New sound starts from the base sound. They stay in this browser and in exported backups.',
  'Base sound':'The sound yours starts from: a rendered instrument, or an original sound (Glass, Sine, Saw and the rest), rendered from the same oscillators. The dials reshape it; at their middle settings it sounds exactly like the base. An original sound matches at the default Release; with a long Release it rings shorter than the original, so raise Ring time.',
  Brightness:'Tilts the overtones: up for a brighter, glassier sound, down for a darker, rounder one.',
  Overtones:'How many overtones ring, from the fundamental alone to all of them.',
  Stretch:'Spreads the overtones apart (up) or squeezes them (down), like a stiffer string or a bell. The note stays in tune.',
  'Ring time':'How long the note rings: below 100% shorter, above 100% longer.',
  'High fade':'Makes the high overtones die faster (up) or ring on longer (down), leaving the low ones as they are.',
  Swell:'Fades the note in over this many milliseconds instead of striking at once.',
  Hardness:'A harder mallet or hammer: a brighter, sharper start. Down is softer.',
  Body:'Adds a resonant body and strings that ring in sympathy an octave and a twelfth above.',
  Detune:'Adds slightly flat and sharp copies of the strongest overtones, for a wider, chorused sound.',
  Tail:'How long a note takes to fade after the scene’s Release, as a share of it.',
  Touch:'How much the strength of a strike changes the brightness. 0% sounds the same at every strength.',
  'Sound level':'Makes this sound louder or softer than its base, in decibels.',
  Exciter:'What sets the sound going: as built, a struck hammer, a plucking finger, or a bow with no click and a slow start.',
  'Keys shown':'Show two octaves, four, or all 88 keys of a piano. The strip scrolls sideways. The computer keys stay on the two octaves named above it.',
  Keyboard:'Play the sound: click or tap a key (lower on the key is louder), or type Z to M and Q to U while the keyboard has focus.',
  'Play chord':'Plays a rising chord in this scene’s key and scale with the current dials.',
  'Reset dials':'Puts every dial back to the base sound.',
  'Save as new sound':'Keeps the current dials as a new sound with a name. It appears in every instrument menu.',
  'Update sound':'Saves the dials into the sound picked in Your sounds. The open scene follows; other saved scenes keep their copy.',
  'Duplicate sound':'Copies the picked sound under a new name, to try a variation.',
  'Rename sound':'Gives the picked sound a new name. It still sounds the same.',
  'Delete sound':'Removes the picked sound from this browser. Scenes that use it keep their own copy.',
  'Use as instrument':'Makes the picked sound the Instrument of the layer the button names (the shape picked in Layers, otherwise the scene), then asks where it plays: All parts sets every part of that layer to Inherit, so all of it plays the sound; Only parts set to Inherit changes Instrument alone. Drum voices and Ticks keep their own.',
  'Export sound':'Downloads the picked sound as a .resonance-sound.json file to keep or send.',
  'Import sound':'Adds a sound from a .resonance-sound.json file. Files are checked first.',
  Blend:'At zero you hear only the primary instrument. At 100% you hear only the second.',
  Attack:'Time in milliseconds for each note to reach its peak. Higher values soften the onset.',
  Release:'Time in milliseconds for a note to fade. Long values let notes overlap.',
  'Melodic motion':'Choose how pitch changes with each turn. Fixed follows the chord without adding a melodic pattern. With a Melody shape, the whole set of voices rises, falls or wanders together and keeps its order.',
  'Melody shape':'Give the melody voices one ordered set of notes: voice 1 lowest, each voice its own note. Scale steps climbs the scale, Chord arpeggio climbs the current chord and follows it smoothly, Pentatonic climbs a five-note scale with no semitone rubs. As composed keeps each voice’s own pitch.',
  'Chains':'Thread each voice group on one thin line in its colour, from its low notes to its high notes, so a pendulum wave reads as spirals and necklaces. Bass voices stay out. In Repeating groups it shows each group’s strand, the line Links draws, even with Links at zero. Only the drawing changes. In a Conversation it joins the last dozen notes in order.',
  'Great table':'In the Billiards view, the bass that brings the chords leaves the small tables and rolls round one as large as the stage. It lands at the edge as it strikes, and light runs along the rail. Only the drawing changes.',
  'Seed spirals':'In the Seeds view, each strike sends light along the spiral through its new seed, out to the rim and in to the centre; neighbouring voices’ spirals lean opposite ways, as a sunflower’s do. When two voices strike on the same beat the light runs between them to where their spirals cross. Each bass note sends a ring out from the centre, and settled seeds dim once the next seed falls, so the newest seeds read clearest, until the whole head lights again when every voice meets. Only the drawing changes.',
  'Copies share rings':'Draw voice groups that are copies of each other (the same speeds) on one set of rings, rods or strings, so their arms sit at equal distances and turn as true rotations. Pitch still rises from inside out. Copies that start at the same angle, and Ripples, keep their own places; on Spokes each copy has its own spoke, so those share too. On Plate, copies ring the same pattern. Only the drawing changes.',
  'Pitch layout':'Low notes inside, high outside: inner orbits, short pendulums and left strings play low. High inside puts the high notes in the middle; with Note order on Descending a phrase falls outward. Voice order keeps the voice numbers; Speed order puts the fastest voice inside, one pendulum wave, even where that mixes the pitches. Only the drawing changes. In a Conversation it orders the cloud of possible notes.',
  Reverb:'Level of the long stereo room reflections. More creates a deeper space.',
  Delay:'Level of the repeating echoes. Set to zero to remove repeats.',
  Feedback:'How much echo feeds back into the delay. Higher settings give more repeats.',
  'Echo time':'Milliseconds between echoes. Try 750 for a slow pulse.',
  'Wet filter':'Cutoff frequency for reverb and echoes. Lower values darken the reflections.',
  Chorus:'Slow, slightly detuned copies of the notes, panned left and right, for a wider sound. 0% is off and sounds as before.',
  'Chorus rate':'How fast the chorus copies drift in pitch. Slower is calmer; faster shimmers more.',
  Reflections:'The first echoes of a room, 7 to 67 ms after each note at Room size 100%, before the long reverb. They make the space feel real. 0% is off.',
  'Room size':'Spaces the reflections closer together (a small room) or further apart (a large hall). Works with Reflections above 0.',
  Shimmer:'A soft halo an octave and a twelfth above each note, heard only in the reverb. Needs Reverb above 0; Wet filter does not darken it. Night halves it. 0% is off.',
  Role:'Melody follows the scale. Bass sits lower and can strike each chord’s root, move the chords and follow the cycle’s dynamics. Drum makes a short pitch sweep.',
  'Part instrument':'Choose the sound for this part alone. Inherit follows the primary instrument. For a Bass voice, Drawbar Organ, Low Strings and Breath Sub hold each note level under the scene; Warm Bass is struck and fades.',
  Volume:'Level of this voice before the master mix.',
  'Scale degree index':'Choose a starting scale step, counted from zero. Harmony and the current chord may shift it.',
  'Stereo pan':'Move this voice left or right. Zero places it in the center.',
  'Turns per cycle':'Whole revolutions made by this voice during a cycle. Press Enter to set an independent speed.',
  'Speed ratio':'Multiply or divide this voice’s speed. Non-unit ratios disable exact forecasts.',
  'Fine drift':'A tiny speed change that accumulates over time. Zero removes the extra drift.',
  'Start phase':'Initial position in degrees. Zero starts at the play point.',
  Shift:'Move strikes earlier or later by a fixed number of milliseconds.',
  Humanize:'Add repeatable timing variation in milliseconds. Higher values loosen the pulse.',
  'Pattern length':'Choose how many turns repeat before the pattern starts again. Shortening removes later steps.',
  'Pitch shift':'Offset this step by scale degrees, up or down.',
  Probability:'Chance this step plays on each pass. The same seed reproduces the choices.',
  Velocity:'Strength of this step relative to the normal note.',
  Gate:'Scale the release for this step. Below 100% shortens it.',
  View:'Choose a path for the voices. Follow geometry uses each view’s own targets. Strings and pendulums play on the return pass too. Spokes moves each voice in and out along its own spoke and plays it at the rim; copies of a voice group become arms evenly round the centre. Plate makes each voice a small wheel at the edge of a ringing plate: as it touches, the plate rings in that voice’s pattern and sand gathers on the pattern’s still lines, simple for low notes and intricate for high ones; when the voices meet, their patterns add up. Seeds grows a sunflower head: each voice travels its own run of a golden-angle spiral, low notes near the centre, and drops a seed each turn where it plays; the head is whole at the reunion, then breathes out and starts again. Epicycles links the voices into a chain of turning arms, the bass longest at the centre, each arm pinned to the tip of the one inside it; each plays as its arm points straight up, and the last arm’s tip draws a figure that closes as the voices come home together. Orrery makes each voice a planet on its own orbit, sized by Kepler’s law, low notes inside; faint lines join the planets as they move and weave a rose that closes at the full alignment, and planets that line up with the centre glow. Moiré gives each voice a fine grating that turns with it; where gratings overlap, their interference draws large, slow shapes that change as often as the voices’ turns differ, and clear as the voices meet. Billiards gives each voice a ball on its own table, low notes on the small tables inside; all leave the top corner together, play as they meet a cushion, and choosing View rhythm lets each ball play one pair of cushions against the other. Farey makes the rim one cycle: a hand goes round it once, and each voice swings in and plays as it touches the rim, always at a fraction of the cycle; each fraction has its own circle, larger the more voices can meet there, and it lights as they play. Ringing braids the voices round a ring that closes at the full alignment; View rhythm there rings them like church bells, in a new order each row.',
  Weave:'Which planets the Orrery’s lines join: each with its Neighbours, All pairs (the closest first), each planet With the outermost, or Off. Two planets weave as many petals as the difference in their turns, divided by any factor the turns share: Venus and Earth at 13 and 8 give five.',
  Grating:'What each voice’s grating is on the Moiré view: Rings (circles centred a little toward the voice, whose moiré is a fan of rays), Spokes (rays from a point toward the voice, whose moiré is arcs and swirls) or Lines (straight lines along the voice’s radius, whose moiré is broad waves while two voices are close). Drawing only.',
  'Line density':'How fine the Moiré gratings are: Medium, Fine (more lines, more fringes) or Coarse (fewer). Never closer than about 4.5 pixels, so a phone screen does not shimmer.',
  'Weave fade':'How long the Orrery’s lines stay: the Whole cycle, so the figure is complete at the full alignment and fades as the next begins, or only the newest half (Long) or eighth (Short) of a cycle, fading with age. Unravel is the clearest on a busy scene: the pairs take turns, and each winds its figure once, then takes the lines up again from the first. Rays only keeps no lines: each ray lights as its planet plays.',
  'Line-up marks':'A dot where two joined planets lined up with the centre, and straight lines from one to the next. In a scene with many planets they crowd the edge; switch them off to leave only the orbits.',
  Palette:'Choose a color family for all voices. Sound stays the same.',
  Motion:'Moves the whole figure in space, in every view. Sway swings gently to each side and faces you as the voices meet. Turn leans back and goes round. Tumble leans every way in turn as it rolls. Closer look comes slowly nearer, so you can see between fine lines, passes along the notes and draws back as the voices meet. Nearer notes are larger and brighter, and each note still strikes at its own target. The music does not change. While Edit shapes is open the figure faces you.',
  Lean:'How far the figure leans as it moves. With Closer look, how near it comes.','Motion speed':'How fast the motion comes round, always in step with the scene, so it looks the same at every return. A short cycle takes several returns to come round once. At 0 it rests where it leans, and Closer look stays near.',
  'Hold still':'Less movement, same music: the figure stops turning and faces you while its notes play on. Also on the stage. Kept on this device, and on from the start if your system asks for reduced motion.',
  Backdrop:'What the background draws. Currents drift with the bass. Chord light hangs a curtain for each note of the chord, and changes over as the chord does. Echo sends faint copies of the figure out behind it and brings them home as the voices meet. Tide draws a line of water for each voice; the lines close into one at full alignment. Moon sends a moon round the figure that fills the ring behind it exactly as the chord changes; Hold still keeps it in place, and it waxes and wanes instead.',
  'Star field':'Adjust the density of background stars.',
  'Detail':'How much the stage draws on this device. Auto draws less when the picture falls behind and more again when it can. Full draws everything; Light draws fewer currents, stars, reflections, threads, grains of sand on Plate, the lattice and empty sockets on Seeds and the arms’ circles on Epicycles, dims older seeds sooner and uses fewer pixels on phones. Kept on this device, not in the scene.',
  'Orbit path':'The shape each voice travels on Orbits: Circle, or Square, Rectangle and Cross with straight sides and soft corners. Voices keep one steady pace and still play at the diamonds, so the sound and timing stay the same.',
  'Orbit flattening':'Press the orbits flatter, so circles become ellipses.',
  Trail:'Length of the fading path behind a voice or the lifetime of a ripple. On Epicycles it sets how long the figure stays bright as it is drawn.',
  'Arm spin':'Epicycles: Forward turns every arm the same way; Alternate turns every other arm backwards, which folds the figure into stars and petals. Only the drawing changes.',
  'Whole figure':'Epicycles: shows the whole figure faintly from the first beat, so it fills the stage while the pen traces it brightly. A scene whose voices never all come home has no whole figure to show. Only the drawing changes.',
  'Arm lengths':'Epicycles: how the chain shares its reach. Harmonic makes the arms 1, 1/2, 1/3 and so on of the first; Golden makes each 1/φ (about 0.62) of the one inside it, so the inner arms lead and the figure is bolder. Only the drawing changes.',
  Bloom:'Intensity of the soft light around each voice.',
  Links:'Brightness of lines between nearby voices. On Plate the sand joins the voices, so Links draws nothing.',
  Headphones:'Binaural sound for headphones and earbuds: each note comes from its own place on an arc in front of you, from one ear round to the other, and bass stays in the middle. It follows each voice\'s Pan. This device remembers it, and no scene is changed. Turn it off for speakers and the car. If your earbuds have a spatial setting of their own, use one or the other.',
  'Softer high notes':'Takes the bite out of high notes: they start more gently and lose some of their edge, more so the higher they are. Low notes, the timing and the scene stay the same. Try Soft first. This device remembers it.',
  'Sound delay':'Makes the picture wait for a slow speaker, so each note sounds as it strikes. Resonance already allows for the delay the browser reports; a car or Bluetooth speaker often adds more. This device remembers it. Set it back to 0 for the phone\'s own speaker.',
  'Master volume':'Overall output level including bass, pad and effects. 100% is as loud as Resonance gets, and peaks are held below it. It stays where you set it when you open another scene.',
  'Connect MIDI':'Ask the browser for MIDI, then play a keyboard or controller here and send notes to a DAW. Works in Chrome, Edge and Firefox on a computer. Press again to look for new devices.',
  'MIDI input':'The keyboard or controller to listen to. All inputs listens to every one.',
  'Keyboard sound':'The instrument your keys play, your own sounds included; ▶ beside it plays each one first. Scene instrument follows Instrument in Music.',
  'Record chords':'Hold a chord on the keyboard, then let go: it joins the list below. Notes played one at a time are left out. Add to progression or Replace progression writes the list into Music.',
  'Play chords into scene':'Each chord you hold replaces the chord playing now, as an edit you can undo. It turns Chord progression on if it is off.',
  'Add to progression':'Add the recorded chords after the chords in Music, voiced as you held them.',
  'Replace progression':'Make the recorded chords the whole progression in Music.',
  'Undo chord':'Remove the last recorded chord from the list.',
  'Knobs and faders':'Map knobs and faders to Pace, Density, Depth, Space, Warmth, Drift, Reverb, Shimmer, Chorus and Master volume. Press Learn, then move one. Each keyboard keeps its own map in this browser.',
  'MIDI output':'Send every note to this port: Pianoteq or a DAW through the IAC Driver on a Mac or loopMIDI on Windows, or a hardware synth.',
  'Note routing':'Internal sounds plays notes here only. MIDI only sends them and silences them here. Both does both.',
  'Keep chord bed':'With MIDI only, keep the sustained bass and pad sounding here.',
  'MIDI clock':'Send MIDI clock, 24 pulses a beat at the playback BPM, with Start and Stop, so a DAW can follow the tempo.',
  'MIDI channels':'One channel sends every note on the first channel. By role: melody first, bass on the next channel, drums on 10. By group: a channel for each voice group or shape. By voice: one for each voice, up to 16.',
  'First channel':'The channel notes start from.',
  'Chord bed channel':'Send the sustained bass and pad on their own channel, held for each chord. Off sends none.',
  'Panic':'Stop every note sent: note-offs, then sustain off, All sound off and All notes off on all 16 channels.',
  'DAW setup':'How to route notes into Pianoteq, Logic Pro, Bitwig, Ableton Live or another DAW.',
  'Voice name':'Give this voice a name so you can identify it in the voice grid.',
  'Turns pattern':'Enter a whole number per voice, separated by spaces or colons. Each number sets the turns in one cycle.',
  'Output':'Choose the recorded frame size or capture stereo audio only.',
  'Frame rate':'Target video frames per second. Higher rates need more processing power.',
  'Stop recording':'Stop automatically after this duration or stop by hand.',
  'Save WebM':'Choose direct disk writing or a size-limited download.',
  Play:'Start or resume the scene. Space works when the page has focus.',Pause:'Hold the current position. Reverb may continue briefly.',
  Restart:'Return to the start with your current settings: the beginning of the cycle, or Together or Apart when Start in Rhythm is set.',Previous:'Load the previous composition.',Next:'Load the next composition.',
  Mute:'Silence the mix while motion continues.',
  Timeline:'This lap, from the last full alignment to the next. Gold ticks are full alignments, light ticks the moments some voices meet, and dots where Unfold brings voices in (above) or lets them go (below). Drag or tap to move: the stage follows and notes wait until you let go. Arrow keys move 5 s.',
  'Previous alignment':'Jump back to the last meeting, a tick on the timeline, to see it again. Pressed just after one, it goes to the one before. ← does the same.',
  'Next alignment':'Jump ahead to the next meeting on the timeline. → does the same.',
  Replay:'Go back 10 seconds and play on from there. Shift+← does the same.',
  'Alignment glow':'A soft gold ring widens from the centre of the stage each time every voice meets. Off unless chosen; this device remembers it.',
  'Full alignment':'Counts down to the next moment every voice is back at its starting point together, and says how often that comes round. The chords keep their own loop: with chords says when rhythm and chords come round together.',
  'Arms return':'Counts down to when every voice is back at its own starting angle. These voices start at different angles, so they return as a figure rather than one line.',
  'Partial alignment':'Counts down to the next moment two or more voices strike together, and names them. None: no meeting before the next full alignment. A dash: not available with free or expressive timing.',Unmute:'Restore the mix at the current position.',
  Shuffle:'Build a new scene from a curated chord progression, steered by Shuffle options. The scene you leave, edits and all, is kept: Back returns to it.',
  'Recall options':'Plain number rebuilds the number as Shuffle first made it. With this scene’s shuffle options rebuilds it with the mood, notes and kept key, sound, look or rhythm stored on the open scene: its own number gives back this scene as shuffled.',
  'New scene':'Make a scene in six steps: how it moves (any view or path), voices and symmetry, how they meet, harmony, sounds (a bass family such as Drawbar organ holds its notes over the sustained bass), and colour, movement, background and light. Each choice changes the stage at once. Skip leaves a step to chance, Undo steps back one choice and Cancel returns to the scene you had. Finish keeps it as a normal scene: every setting stays editable in the tabs, and Favorite keeps it.',
  'Calm badge':'Calm when the scene meets the calm bar over its first cycle: one note per voice, no rubs, sparse strikes between meetings and chords of 40 s or more. Lively when it is busier; the tip names what it misses. Calm choices are drawn calm.',
  'Randomize scene':'Draw a scene by chance: arrangement, rhythm, parts, music, mix, visuals and sometimes a second line. Every voice gets a note of its own, with 12 or more voices or notes. It ranges wider than Shuffle, so some are odd: try again, or adjust. Master volume stays. Follows the Keep choices in Shuffle options. Its link opens the same scene. Shortcut: Shift+D.',
  'Shuffle options':'Choose the mood, arrangement and number of notes for every Shuffle, and what to keep from this scene. Also More like this.',
  'Back to previous scene':'Return to the scene you had open before, as you left it, edits and undo steps included. Remembers the last 30 scenes.',
  'Forward to next scene':'Return to the scene you went Back from, as you left it.',
  'Close shuffle options':'Close the panel. Your choices stay set for every Shuffle.',
  'Shuffle mood':'Shuffle only progressions of this mood. Any lets Shuffle choose. The Feel moods change the open scene instead.',
  Arrangement:'Voices: every note is its own voice at its own speed. Patterns: a phrase repeated by groups along a shape. Any lets Shuffle choose.',
  'Notes range':'About how many voices, or notes in all for patterns, a shuffle aims for: up to 88 on a computer, 48 on a phone. Patterns start at about 20. Past 30, voices add slower echoes of the scene’s waves and patterns add groups or copies of the phrase, each with distinct notes. Fewer is calmer.',
  'Fewest notes':'The fewest voices or pattern notes a shuffle aims for.','Most notes':'The most voices or pattern notes a shuffle aims for.',
  'Keep from this scene':'Carry parts of the open scene into the next shuffle. The new scene stores them, so its number still rebuilds it.',
  'Keep key':'Shuffle in the same home note as this scene. The chords and mode are new.',
  'Keep sound':'Use this scene’s instruments by register (bass, low, middle, high), its mix and Resonance. Octaves and envelopes stay the new scene’s own.',
  'Keep look':'Use this scene’s view, palette, light and background waves. A pendulum or string view also sets when notes play.',
  'Keep rhythm':'Use this scene’s view, tempo, cycle and voice speeds under new harmony. Works from a voices scene timed in seconds, and always makes voices.',
  'Shuffle now':'Build a new scene with these options. Same as Shuffle.',
  'More like this':'A new number with this scene’s mood, arrangement, key and about as many notes. A Conversation gives another Conversation with a similar ring family, Agreement and canons; a Harmonograph another with about as many pens and the same ratios. Keep sound and Keep look apply too.',
  'Reset options':'Return to plain Shuffle: any mood and arrangement, 20 to 30 notes, nothing kept.',
  'Scene panel':'Hide or show the left panel (Composition, Library and shapes) for a wider stage. Shortcut [. Hidden, it leaves a Scene tab at the stage edge. On a phone, Scene in the dock opens it, and a swipe down on its top bar closes it; pull it up for a taller panel.',
  'Editor panel':'Hide or show the right panel (the editor tabs and Master volume) for a wider stage. Shortcut ]. Hidden, it leaves an Editor tab at the stage edge. On a phone, the tabs in the dock open it, and a swipe down on its top bar closes it.',
  Zen:'Hide everything but the stage. Move the mouse or tap once for the scene name, Play and Exit Zen. Z or Escape also brings the panels back, and on a computer each gold edge opens its side.',Fullscreen:'Fill the display with the visualization. Escape exits.',
  'Exit Zen':'Return to the studio controls.', 'Open Scene panel':'Leave Zen with only the left panel open.', 'Open Editor panel':'Leave Zen with only the right panel open.', 'Clean output':'Open a separate window containing only the visualization.',
  'Close output':'Close the separate visualization window.', '● Record':'Open the experimental recording controls.',
  'Done editing':'Turn Edit shapes off: the frame and its handles leave the stage, so a drag on the stage no longer moves the shape. Closing the panel does the same.',
  'Night mode':'Screen saver, Wind down or Sleep sounds over this scene, with a timer. Exit Night returns the scene as it was.',
  'Jump to':'Scroll this tab to a section. On a phone, that section opens and the others fold. The Editing line above says what the tab edits.',
  'Reset preset':'Reload the selected composition and discard unsaved edits.',
  'Save as preset':'Save this scene: keep a named copy in this browser. It joins your own at the top of Open a scene.',
  Feel:'Change the whole scene with six plain dials and a row of moods. Every other tab keeps the detailed controls.',
  Richer:'Add one level: a group of high, middle or low voices on related whole turns. In Repeating groups it adds copies, notes or groups, in a Conversation canons and rings, in a Harmonograph a pen. The line below says what comes next. What already plays keeps its notes and timing; a full pattern makes room with a longer lap, and says so.',
  Simpler:'Take away the last level Richer added. Your other edits stay. Pressed as often as Richer, it returns the same scene.',
  Pace:'How fast everything moves, from 1/8× to 4×. The same setting as Speed above the stage; every voice keeps its exact meetings.',
  Density:'How many parts play. The highest, fastest voices or groups rest first and the bass stays. With voices this is the same setting as Orbital voices. In a Conversation it sets Canons, in a Harmonograph Pens.',
  'Feel depth':'Body underneath the notes: Resonance bloom, bass and pad together. Near the top the bass drops an octave; lowering it again restores the scene’s own octave.',
  Space:'Room size and echoes together: reverb, echo level, echo repeats and the effects level. Echo time stays as it is.',
  Warmth:'Softer note starts, longer tails and darker echoes. Instruments stay the same. With several shapes, attack and tail reach every shape.',
  Drift:'Voices: notes loosen slightly in time. Patterns: phrases spread apart. Pitches never change, and full alignments stay exact. Off in a Conversation or a Harmonograph, where rings must agree and pendulums swing exactly.',
  Mood:'Set Depth, Space and Warmth to a mood in one tap. A mood is highlighted when the scene is close to it. Sleep only moves toward calm. Undo restores the scene.',
  Orbits:'Show each voice as a ring around the centre. A note plays as each planet passes its strike point.',Music:'Shape chords, instruments, bass, pad and effects.',
  Parts:'Edit one part: a voice, a group, a Conversation part or a pen. Its sound, level and solo, and for a voice its pitch, steps and timing. Shape layers are in Layers, in the scene rail.',Visuals:'Change the geometry, color and light.',
  'Voice note':'The note this voice plays as the scene starts, chords and Transpose included. Choose another here: it changes this voice alone. While a scene’s chords move, the note moves with them. For a Bass voice this sets Bass interval, for the others Scale degree index, or Pitch shift in Steps for a note the degree cannot reach.',
  'Add group':'Add another group to the pattern, as Groups in Rhythm does, and open it here.',
  'Key and pitch':'Change the key, or move the whole scene down or up by a half tone, a whole tone, a 3rd, a 5th or an octave. The scale stays the same. The same settings as Key and Transpose in Music.',
  'Add voice':'Add a voice after the others, on a note no voice plays yet: the next one up where the chords allow.',Duplicate:'Copy this voice and its pattern into the next slot.',
  Remove:'Remove the selected voice and move later voices inward.',Inward:'Move this voice one place earlier in the voice list. Its lane moves too when Pitch layout is Voice order.',Outward:'Move this voice one place later in the voice list. Its lane moves too when Pitch layout is Voice order.',
  'Clear solos':'Restore all voices in this layer except muted ones. Solos in other shapes still apply.', Solo:'Listen to this voice and any other solos without the pad, bass or shapes that have no solo.',
  Rest:'Skip this step without changing the rhythm.',Accent:'Increase the strength of this step.',
  On:'Turn off the chord progression and its sustained parts.',Off:'Enable a repeating chord progression with bass and pad.',
  Randomize:'Suggest new turn counts. Review them before applying.', 'Apply rhythm':'Use these counts and restart the pattern of relative speeds. This clears offsets and solo.',
  Apply:'Use the typed duration for this cycle.',Freeze:'Remove drift and keep the current offsets.',Glide:'Return to zero offsets over one cycle.',Realign:'Start all voices together immediately.',
  'Spread evenly':'Space all starting positions evenly around the cycle.', 'Zero phases':'Move all starting positions to the play point.',
  'Restore automatic speeds':'Remove custom turn counts for all voices.', 'Follow tempo':'Use the tempo to calculate automatic orbital speeds.',
  'Use automatic speed':'Clear this voice’s turn override.', 'Reset timing':'Remove this voice’s drift, speed ratio and offset.',
  'Guide':'Restart the walkthrough without changing the music or saved presets.',
  'Start recording':'Begin capturing the studio mix. Playback starts if paused.', 'Stop and save':'Finish and save the capture.',
  'Close recorder':'Hide this panel without stopping a recording.'
}

// New scene (Maker.tsx): its steps and buttons, which share names with editor controls.
const makerSteps:Record<string,string>={
  Motion:'Choose how the scene moves: a view for Individual voices, a path for Repeating groups, Iris for a Conversation, Rosette for a Harmonograph or Wheel for a piece of slow piano music. Any lets it be drawn.',
  Voices:'Set how many voices (notes, or rings) and groups, and how copies sit: evenly spaced arms, a mirrored pair on Pendulums or Strings, or octave copies that run faster outside. For a piece: which piece, varied or as written, and its variation voices.',
  Meeting:'Calm keeps the calm bar; Lively plays half as fast again; a long journey takes a longer cycle. Start and strike points shape how the voices meet. A piece keeps its own pace and offers its Variation rhythm.',
  Harmony:'Choose the key, a mood and its progressions, or a Harmony walk that moves the chords one smooth step at a time. The bass can change the chords on its strikes. A piece brings its own key and chords and offers its Variation register.',
  Sounds:'Pick instrument families for the melody, bass and pad. ▶ plays four notes of each in the scene’s key. Space sets the reverb and Space & depth.',
  Colour:'Choose a palette, lines through each group, shared rings for copies and the 3D camera for groups. Name the scene, then Finish.'
}
const makerButtons:Record<string,string>={Cancel:'Leave New scene and return to the scene you had before it.','Previous step':'Go back a step. Choices stay as they are.',
  'Skip step':'Leave this step to chance: its choices are drawn, then the next step opens.','Next step':'Keep these choices and open the next step.',
  Finish:'Keep this scene and open the studio. Every setting stays editable in the tabs.'}
function makerTip(el:HTMLElement,name:string){
  if(makerButtons[name])return makerButtons[name]
  if(name.startsWith('Step '))return 'Open this step. Choices stay as they are.'
  if(name.startsWith('Listen to '))return 'Play four notes of '+name.slice(10)+' in the scene’s key.'
  return makerSteps[el.closest<HTMLElement>('.maker')?.dataset.step??'']
}
function message(el:HTMLElement){
  const name=el.dataset.help||el.getAttribute('aria-label')||el.textContent?.trim()||''
  if(el.closest('.maker')&&!el.matches('.hint,[data-help]'))return makerTip(el,name)
  if(el.closest('.addTiles'))return 'Add a new shape layer drawn as '+name.replace(/^Add /,'')+'. It copies the selected layer’s rhythm and sound, and opens for editing.'
  if(el.matches('.addShape>summary'))return tips['Add shape']
  if(el.closest('.shapes'))return name+' and open Visuals. The other arrangement keeps its settings.'
  if(el.closest('.groupLayers')&&name==='Solo')return 'Hear only this group over the accompaniment. Shapes without a solo rest. Clear solos restores the other unmuted groups in this shape.'
  if(el.closest('.groupLayers')&&name==='Stereo pan')return 'Place every note of this group at one position. Auto shows the automatic spread. Auto spread restores it. Drag vertically or use the arrow keys.'
  if(el.closest('.moods'))return name==='Sleep'?'Move every dial toward calm: slower, sparser, lighter, more spacious and warmer. It never makes a scene faster or busier.':
    'Set Depth, Space and Warmth to the '+name+' mood. Pace, Density and Drift stay as they are.'
  if(el.closest('.shuffleMoods'))return name==='Any'?'Let Shuffle choose any mood.':'Shuffle only '+name+' progressions. The open scene does not change until you shuffle.'
  if(el.closest('.shuffleArrangement'))return tips.Arrangement
  // Layers rows carry the layer's name in their labels.
  const layers=el.closest('.layersPanel')&&['layerName','layerEye','layerMute','layerSolo','layerLock','layerGrip','layerCaret','groupName','groupSolo','groupMute'].find(c=>el.classList.contains(c))
  if(layers)return {layerName:'Edit this layer in Rhythm, Parts and Visuals. Double-click or press F2 to rename it.',layerEye:tips['Layer visibility'],layerMute:tips['Mute layer'],
    layerSolo:tips['Solo layer'],layerLock:tips['Lock layer'],layerGrip:tips['Layer order'],layerCaret:tips['Layer groups'],
    groupName:'Open this group in Parts.',groupSolo:'Hear only this group. Shapes without a solo rest. A voice group’s solo also rests the bass and pad, as a voice solo does.',
    groupMute:'Silence this group. It keeps moving.'}[layers]
  if(el.matches('.soundSolo'))return 'Hear only this part. Shapes without a solo rest, and a voice’s solo also rests the bass and pad. Press again to hear everything.'
  if(el.closest('.voices'))return 'Select '+(el.title||name)+' to edit its sound, timing and pattern.'
  if(el.closest('.speedGrid'))return 'Open this voice in Parts to change its speed.'
  if(el.closest('.layerActions')===null&&el.closest('aside')&&['Mute','Unmute'].includes(name))return 'Toggle this voice without stopping the others.'
  if(/^Chord [0-9]/.test(name))return 'Choose the chord at this position in the repeating sequence.'
  if(name.startsWith('Trigger point '))return name+'. Drag or use arrow keys to reposition.'
  if(name.startsWith('Step '))return 'Edit this turn in the repeating pattern.'
  if(el.closest('.inspector form')&&name!=='Apply')return 'Use this cycle duration immediately.'
  if(el.matches('summary'))return 'Expand or collapse '+name.split(' · ')[0].toLowerCase()+' settings.'
  // A dial's own ? carries its id, which can differ from the visible label (Feel's Depth).
  if(el.closest('.dial'))return tips[el.closest('.dial')!.querySelector<HTMLElement>('[data-help]')?.dataset.help??name]+' Drag vertically or use the arrow keys.'
  if(name.startsWith('● 0'))return 'Open the current recording.'
  // A countdown's tip starts with what it reads now, in full: a phone has no room for it.
  const stat=el.closest('.stats>div'),now=stat&&(stat.querySelector<HTMLElement>('[title]')?.title||stat.querySelector('em')?.textContent)
  if(now)return now[0].toUpperCase()+now.slice(1)+'. '+tips[name]
  return tips[name]
}

export function Tooltips(){
  const [tip,set]=useState<{text:string;x:number;top?:number;bottom?:number}|null>(null)
  useEffect(()=>{
    let pending=0,current:HTMLElement|null=null,text='',touched=0
    const hide=()=>{clearTimeout(pending);current=null;set(null)}
    // After a tap, browsers emulate mouseover and focus the control. Only the ? hints open a tip then.
    // A long press on a button shows its tip on touch, and the click that follows is dropped.
    let press=0,held=false,start=[0,0]
    // A mouse click shows no tip for the control it focuses, and no hover tip until the pointer
    // moves again, so a tip never covers the controls right under a click (a button that moves
    // under a still pointer included), nor while a button is held (the timeline, a dial). The ? hints, keyboard focus and Find a tool still show tips.
    let quiet=false,pressed:Element|null=null
    const down=(e:PointerEvent)=>{
      hide();clearTimeout(press);held=false
      if(e.pointerType==='mouse'){quiet=true;pressed=e.target as Element;start=[e.clientX,e.clientY];return}
      touched=e.timeStamp;start=[e.clientX,e.clientY]
      const el=(e.target as Element).closest?.<HTMLElement>('button,summary')
      const next=el&&message(el)
      if(next)press=window.setTimeout(()=>{held=true;text=next;current=el;place(el)},550)
    }
    const moved=(e:PointerEvent)=>{
      if(e.pointerType==='mouse'){if(quiet&&!e.buttons&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)quiet=false;return}
      if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clearTimeout(press)
    }
    // Decide from the events' own timestamps, not from when the timer happened to run: on a busy
    // page (slow phone, CI) the 550 ms timer can fire before a quick tap's pointerup is processed,
    // which would swallow an ordinary tap. A press shorter than the threshold always clicks.
    const up=(e:PointerEvent)=>{
      clearTimeout(press)
      if(e.pointerType==='mouse')start=[e.clientX,e.clientY]
      if(held&&e.timeStamp-touched<550){held=false;if(current&&text)hide()}
    }
    const swallow=(e:MouseEvent)=>{if(held){held=false;e.preventDefault();e.stopPropagation()}}
    const place=(el:HTMLElement)=>{
      // A countdown's tip leaves the whole countdown in sight.
      const r=(el.closest('.stats>div')??el).getBoundingClientRect()
      // Below the control when the text fits there (about 36 letters a line), else above it.
      const tall=Math.ceil(text.length/36)*21+33,below=r.bottom+tall<innerHeight||r.top<tall
      set({text,x:Math.max(10,Math.min(innerWidth-274,r.left+r.width/2-132)),...below?{top:r.bottom+9}:{bottom:innerHeight-r.top+9}})
    }
    function show(e:Event){
      const target=e.target as HTMLElement
      if(touched&&performance.now()-touched<1500&&!(target instanceof Element&&target.closest('.hint')))return
      const el=target.closest<HTMLElement>('[data-help],button,summary,input,select,[role=slider]')
      // Boundary events can arrive before the pointermove that ends the quiet spell.
      if(quiet&&e instanceof MouseEvent&&!e.buttons&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)quiet=false
      if(quiet&&!(target instanceof Element&&target.closest('.hint'))&&(e.type==='mouseover'||
        pressed&&(pressed.contains(target)||target.contains(pressed)||!!pressed.closest('label')?.contains(target))))return
      if(!el){hide();return}
      const hint=el.closest('label')?.querySelector<HTMLElement>('[data-help]')
      const next=message(hint??el)
      if(!next){hide();return}
      hide()
      const display=()=>{text=next;current=el;place(el)}
      if(el.matches('[data-help]')||e.type==='focusin')display()
      else pending=window.setTimeout(display,400)
    }
    function key(e:KeyboardEvent){quiet=false;if(e.key==='Escape')hide()}
    // Focusing a control scrolls it into view; keep a focused control's tip and move it.
    function scrolled(){
      const focused=document.activeElement
      if(current&&focused instanceof HTMLElement&&(current===focused||current.contains(focused)))place(current)
      else hide()
    }
    // A countdown's tip keeps up with the countdown.
    const live=setInterval(()=>{
      const next=current?.closest('.stats')&&message(current)
      if(next&&next!==text){text=next;place(current!)}
    },500)
    function leave(e:MouseEvent){
      if(!e.relatedTarget)hide()
    }
    document.addEventListener('mouseout',leave)
    document.addEventListener('mouseover',show)
    document.addEventListener('focusin',show)
    document.addEventListener('focusout',hide)
    // Captured: the timeline and the shape handles keep their press to themselves.
    document.addEventListener('pointerdown',down,true)
    document.addEventListener('pointermove',moved)
    document.addEventListener('pointerup',up)
    document.addEventListener('pointercancel',up)
    document.addEventListener('click',swallow,true)
    document.addEventListener('keydown',key)
    document.addEventListener('scroll',scrolled,true)
    // A ? pressed or under the pointer before the tips arrived (they load just after the studio draws) explains itself now.
    const a=document.activeElement,hint=a instanceof HTMLElement&&a.matches('.hint')?a:[...document.querySelectorAll<HTMLElement>(':hover')].pop()?.closest<HTMLElement>('.hint')
    if(hint)show({target:hint,type:'focusin'} as unknown as Event)
    return ()=>{
      clearTimeout(pending);clearInterval(live)
      document.removeEventListener('mouseout',leave)
      document.removeEventListener('mouseover',show)
      document.removeEventListener('focusin',show)
      document.removeEventListener('focusout',hide)
      clearTimeout(press)
      document.removeEventListener('pointerdown',down,true)
      document.removeEventListener('pointermove',moved)
      document.removeEventListener('pointerup',up)
      document.removeEventListener('pointercancel',up)
      document.removeEventListener('click',swallow,true)
      document.removeEventListener('keydown',key)
      document.removeEventListener('scroll',scrolled,true)
    }
  },[])
  return tip?createPortal(<div role="tooltip" className="tip" style={{left:tip.x,top:tip.top,bottom:tip.bottom}}>{tip.text}</div>,document.body):null
}
