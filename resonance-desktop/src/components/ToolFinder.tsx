import {useEffect,useRef,useState} from 'react'
import type {Score} from '../engine/score.ts'
import {artLayers} from '../engine/art.ts'

type Family='Individual voices'|'Repeating groups'|'Conversation'|'Harmonograph'
type Entry={tab:string;name:string;family?:Family}
function tools(tab:string,names:string,family?:Family):Entry[]{
  return names.split('|').map(name=>({tab,name,family}))
}
// Names correspond to the help anchors on controls. Inactive options lead
// to their prerequisite without committing a change to the score.
const entries=[
  ...tools('Feel','Pace|Density|Feel depth|Space|Warmth|Drift|Mood'),
  // Shape properties (Edit shapes on, in the editor): the layer picked in Layers.
  ...tools('Design','Fit to stage|Layer name|Width %|Height %|Angle °|Shapes|Scale %|Turn °|Repeat layout|Shape instrument|Semitones|Level %'),
  ...tools('Library','Saved scenes|Rename|Delete'),
  ...tools('Rhythm','Orbital voices|Turns pattern|Note trigger|Points per turn|Rotate points|Trigger points|Point motion|View triggers|Bell angle|Bow angle|Gate tilt|Wavefront|Terraces|Breath|Figure ratio|Master tempo|Cycle length|Duration in seconds|Start|Jump to together|Jump to apart|Starting positions|Spread evenly|Zero phases|Freeze|Glide|Realign|Randomize|Target base speed|Quantize to beat|Swing|Chaos|Harmony','Individual voices'),
  ...tools('Rhythm','Groups|Notes|Copies|Lap seconds|Note order|Scale degrees|Spacing|Note drift|Group drift|Lock speeds|Restore drift|Points per lap|Rotate lap points','Repeating groups'),
  ...tools('Parts','Part instrument|Solo|Clear solos|Mute|Volume|Stereo pan'),
  ...tools('Parts','Role|Bass interval|Voice name|Scale degree index|Turns per cycle|Start phase|Speed ratio|Fine drift|Shift|Humanize|Pattern length|Pitch shift|Probability|Velocity|Gate|Rest|Accent|Add|Duplicate|Remove|Inward|Outward','Individual voices'),
  ...tools('Parts','Add bass voice|Bass note|Changes chord|Bass dynamics','Individual voices'),
  ...tools('Parts','Group part|Auto spread','Repeating groups'),
  ...tools('Music','Jump to|Instrument|Listen to sounds|Sounds overview|Second voice|Chord progression|Write progression|Progression text|Examples|Voice leading|Apply progression|Chord position|Chord root|Chord intervals|Invert down|Invert up|Suffix|Add chord|Remove last|Bass instrument|Bass octave|Bass tuning|Key|Base octave|Scale|Blend|Attack|Release|Echo time|Wet filter'),
  ...tools('Music','Harmony walk|Walk|Add colour|Walk length|New walk|Apply walk'),
  ...tools('Music','Same sound for the whole group|Melodic motion|Melody shape|Change chord|Bass voice octave|Walk timing|Scale follows chord','Individual voices'),
  ...tools('Music','Advance by|Chord sound|Strike pitch|Timer seconds','Repeating groups'),
  ...tools('Mix','Clear notes|Dry notes|Original|Deep resonance|Resonance|Struck notes|Ambience|Effects|Ducking|Recovery|Air|Bass root|Chord pad|Reverb|Delay|Feedback|Chorus|Chorus rate|Reflections|Room size|Shimmer|Master volume'),
  // MIDI (Mix → MIDI): a keyboard or controller in, notes out to a DAW. All but Connect MIDI and DAW setup show once connected.
  ...tools('Mix','Connect MIDI|MIDI input|Keyboard sound|Record chords|Play chords into scene|Add to progression|Replace progression|Undo chord|Knobs and faders|MIDI output|Note routing|Keep chord bed|MIDI clock|MIDI channels|First channel|Chord bed channel|Panic|DAW setup'),
  ...tools('Visuals','Cue lead|Pitch layout|Palette|Bass currents|Pass time|Star field|Trail|Bloom|Links|Chains|Detail'),
  ...tools('Visuals','View|Orbit flattening|Copies share rings','Individual voices'),
  ...tools('Visuals','Path|Travel|Sides|Twist|Strike line|2D|3D|Camera tilt|Camera turn|Zoom|3D depth|Reset camera','Repeating groups'),
  // Conversation (Conversation.tsx): the iris, the voice, its parts and its view.
  ...tools('Rhythm','Rings|Ring turns|Agreement|Ticks|Tick level|Context length|Phrase length','Conversation'),
  ...tools('Music','Temperature|Canons|Voice register','Conversation'),
  ...tools('Parts','Conversation part|Reset part','Conversation'),
  ...tools('Visuals','Spiral angle|Attention threads|Lattice','Conversation'),
  // Harmonograph (Harmonograph.tsx): the pendulums, their sound, the pens and the drawing.
  ...tools('Rhythm','Pens|Ratios|Figure turn|Strike at|Drawing period','Harmonograph'),
  ...tools('Music','Bass pen|Pen register','Harmonograph'),
  ...tools('Parts','Harmonograph part|Reset pen','Harmonograph'),
  ...tools('Visuals','Show rig|Line fade|Line width|Symmetry','Harmonograph'),
  ...tools('Library','Open discovery|Share|Discovery number|Discovery version|Recall discovery|Recall options'),
  // Saving and backups: anywhere in the scene rail (the Scene panel on phones).
  ...tools('Scene','Save as preset|Reset preset|Favorite|Export backup|Import backup'),
  // The header: Shuffle, its options panel and scene history.
  // Hide or show the side panels: tabs at the stage corners on desktop, the dock on phones.
  ...tools('Panels','Scene panel|Editor panel'),
  ...tools('Shuffle','Back|Forward|Shuffle options|Shuffle mood|Arrangement|Notes range|Keep key|Keep sound|Keep look|Keep rhythm|More like this|Add as layer'),
  // Randomize, beside Shuffle: a scene drawn from every setting.
  ...tools('Shuffle','Randomize scene'),
  // The rest of the header: Undo and Redo, then the tools behind ⋯ on phones (New scene to
  // Fullscreen are also behind ⋯ from 981 to 1359 px wide).
  ...tools('Shuffle','Undo|Redo|Guide|Night mode|Zen|Fullscreen|Record|Clean output'),
  // Above and below the stage: the transport and the playback speed.
  ...tools('Stage','Play|Restart|Previous composition|Next composition|Mute all|Speed'),
  // The Composition menu, at the top of the scene rail (the Scene panel on phones).
  ...tools('Scene','Composition'),
  // New scene, beside Shuffle: a guided path of six steps (Maker.tsx).
  ...tools('Shuffle','New scene'),
  // Layers, in the scene rail (the Scene panel on phones): pick, show, mute, solo, lock and order shape layers and their groups.
  ...tools('Scene','Layers panel|Layer visibility|Mute layer|Solo layer|Lock layer|Layer order|Layer groups'),
  // Its header and tools: Edit shapes, Add shape (Draw path inside), and the selected layer's Duplicate, Delete and order.
  ...tools('Scene','Edit shapes|Add shape|Draw path|Duplicate shape|Delete shape|Send back|Bring forward'),
  // Sound designer (Music, under the instruments): user sounds, their dials, keyboard and files.
  // Last, so Save as preset and Export backup rank first for 'save as' and 'export'.
  ...tools('Music','Sound designer|Your sounds|Base sound|Brightness|Overtones|Stretch|Ring time|High fade|Swell|Hardness|Body|Detune|Tail|Touch|Sound level|Exciter|Keyboard|Play chord|Reset dials|Save as new sound|Update sound|Duplicate sound|Rename sound|Delete sound|Use as instrument|Export sound|Import sound')
]
// Plain words for a whole tab, searched with each of its entries. Parts was the Layers tab.
const tabWords:Record<string,string>={Parts:'layers layer tab'}
// Header tools and their panel (Shuffle options) sit outside the editor tabs.
const header=new Set(['Back','Forward','Shuffle options','Randomize scene','New scene','Undo','Redo','Guide','Night mode','Zen','Fullscreen','Record','Clean output'])
const aliases:Record<string,string>={
  // The header and the transport.
  Undo:'step back revert last edit mistake take back ctrl z cmd z',Redo:'again step forward reapply ctrl shift z',
  Guide:'tour tutorial help walkthrough intro introduction learn how to start steps studio guide',
  'Night mode':'night sleep timer screen saver wind down bedtime dim dark sleep sounds rest',
  Zen:'focus distraction free hide panels stage only minimal clean view',Fullscreen:'full screen whole screen maximize maximise bigger projector',
  Record:'record video export video capture webm movie film audio recording screen recording save video',
  'Clean output':'obs stream streaming projector second window clean window output capture broadcast',
  Play:'pause start stop playback begin resume listen transport space',Restart:'start over beginning rewind playhead top again from the start',
  'Previous composition':'previous preset prior scene composition built in transport',
  'Next composition':'next preset following scene composition built in transport',
  'Mute all':'mute unmute silence quiet sound off output everything transport',
  Speed:'playback speed faster slower double half tempo time stretch slow motion menu',
  Composition:'preset presets built in scenes scene list menu choose scene open scene compositions examples',
  // Renamed 2026-12-22 (Layers tab → Parts): the old names still find them.
  'Part instrument':'layer instrument sound for this voice group part pen alone inherit','Group part':'group layer pick group which group edit group',
  'Sound designer':'sound design synth synthesizer patch timbre make a sound instrument editor design my own custom new instrument tone bells pads',
  'Your sounds':'my sounds saved sounds user sounds patches custom instruments',
  'Listen to sounds':'listen preview audition hear try sample play sound before choosing instruments compare',
  'Sounds overview':'sounds list instruments every part all sounds re-voice revoice orchestrate orchestration which instrument voices groups parts shapes pens bass pen bed',
  'Same sound for the whole group':'all voices one instrument group sound re-voice revoice set every voice same instrument','Base sound':'start from model instrument family',
  'Brightness':'dark darker mellow tilt spectrum glassy','Overtones':'partials harmonics pure simpler count',
  'Stretch':'inharmonic inharmonicity metallic stiffness bell partials spread','Ring time':'decay sustain ring out long short length',
  'High fade':'decay tilt damping highs die away','Swell':'attack fade in slow onset soft start',
  'Hardness':'mallet hammer harder softer strike','Body':'sympathetic strings resonant box wood warmth',
  'Detune':'chorus unison spread thick wide','Tail':'release damper fade after','Touch':'velocity dynamics sensitivity strength',
  'Sound level':'volume gain loudness trim decibels','Exciter':'strike pluck bow hammer finger excitation',
  'Keyboard':'piano keys audition play hear try listen test computer keys','Play chord':'audition hear chord test listen',
  'Save as new sound':'save patch keep my sound','Update sound':'save changes overwrite patch','Export sound':'download file share patch json',
  'Import sound':'upload load open file patch json','Delete sound':'remove trash patch','Rename sound':'name title patch',
  'Duplicate sound':'copy clone variation patch','Use as instrument':'apply choose set main instrument all parts every part whole scene inherit',
  'Layers panel':'layer list photoshop stack shapes pick choose select which layer edit layer foreground background front back',
  'Layer visibility':'eye hide layer show layer hidden visible invisible drawing shape layer off',
  'Mute layer':'speaker mute shape silence layer quiet shape layer sound off unmute hear',
  'Solo layer':'solo shape hear only this layer listen alone isolate','Lock layer':'lock protect freeze edits read only padlock keep safe',
  'Layer order':'reorder drag move front back foreground background stack order z order bring forward send back up down',
  'Layer groups':'groups voice groups pattern groups expand collapse children bands bass arpeggio solo group mute group',
  'New scene':'create wizard guided guide me step by step start fresh make build compose blank begin new simulation design my own choose everything walk through rosette harmonograph iris conversation plate cymatics sand',
  'Randomize scene':'random randomise randomize everything surprise dice roll wild chaos any settings all tabs new scene unchecked',
  'Pace':'slower faster slow down speed up tempo calmer quicker',
  'Density':'fewer notes more notes less busy sparse sparser thinner thin out full fuller simpler calmer voices parts canons pens',
  'Feel depth':'deep deeper body bass low lower heavier weight resonance pad',
  'Space':'reverb echo room hall vast spacious wet bigger',
  'Warmth':'warm warmer brighter brightness darker clear soft softer mellow gentle tone',
  'Drift':'loose looser tight tighter exact humanize spread apart phrases timing',
  'Mood':'dawn night tide glass ember cathedral sleep calm calmer relax relaxing ambient preset character feel',
  'Draw path':'pen freehand create custom shape points new layer','Shapes':'visual repeats copies','Angle °':'rotation rotate','Duplicate shape':'copy layer duplicate layer clone',
  'Edit shapes':'edit layer shape properties frame handles move resize rotate transform size position pencil stage done editing stop editing',
  'Add shape':'add layer new layer new shape create insert plus another shape stack','Delete shape':'delete layer remove layer remove shape trash',
  'Send back':'layer order behind backward lower','Bring forward':'layer order front upward raise',
  'Sides':'triangle square pentagon hexagon heptagon octagon vertices corners',
  'Chord intervals':'custom chord voicing semitones','Resonance':'deep full fuller sound body sympathetic strings bloom convergence alignment bass',
  'Deep resonance':'deep full fuller sound preset','Strike line':'straight curved diamonds gate anticipate strike points line up',
  'Write progression':'chord names roman numerals type text',
  'Harmony walk':'neo-riemannian tonnetz plr parallel relative leading tone hexatonic octatonic cycle chords move travel lattice transform','Walk':'hexatonic octatonic every chord once free walk cycle path',
  'Add colour':'sevenths ninths maj7 m7 maj9 m9 triads richer chords colour color extensions','Walk length':'free walk chords number how many','New walk':'another free walk reroll different path seed',
  'Walk timing':'fit one cycle 24 chords spread chord clock faster','Apply walk':'write walk chords progression',
  'Scale follows chord':'melody chord scale key outside chromatic follow chords modes harmony walk','Progression text':'chord names roman numerals I IV V','Voice leading':'inversions smooth common tones',
  'Invert down':'inversion','Invert up':'inversion','Bass interval':'octave transpose',
  'Master volume':'louder quieter loud quiet softer overall level gain whole scene',Volume:'louder quieter loud quiet softer level gain loudness this part',
  'Add bass voice':'new bass line low voice deep root under melody','Bass note':'root chord root bass line own pitch follow chords',
  'Changes chord':'conductor conducts leads chord changes harmony on each strike bass strike progression advance','Bass dynamics':'velocity loudness accent swell cycle arc meetings steady louder softer',
  'Bass voice octave':'lower deeper bass voices notes sub low octave down',
  'Starting positions':'alignment offsets phases',
  'Start':'together apart begin beginning playhead line up lined up converge converging separate separating come together spread out watch meet first',
  'Jump to together':'skip seek playhead line up lined up meet reunion convergence now','Jump to apart':'skip seek playhead spread out scattered separated now','Fine drift':'free timing offset','Shift':'microtiming',
  'Add':'voice layer','Remove':'voice layer','Role':'bass drum drums percussion melody','Travel':'reverse alternate ease',
  'Turns pattern':'custom rhythm ratios randomize','Pattern length':'step pattern rests accent',
  'Note trigger':'strike points geometry angular coincidence intersections play point view rhythm',
  'Bell angle':'view rhythm pendulum bell lilt long short swing figure','Bow angle':'view rhythm strings bow slant lilt figure',
  'Gate tilt':'view rhythm orbits tilt tilted slanted gate line roll even roll figure','Wavefront':'view rhythm ripples wave front roll quickens outward square root figure',
  'Terraces':'view rhythm cascade terrace terraces floor steps chord per group landing figure','Breath':'view rhythm spokes breath ring depth roll inward hub figure',
  'Figure ratio':'view rhythm lissajous knot cell ratio long short gaps 3:2 figure',
  'View triggers':'pendulum center edge targets','Trigger points':'custom moving markers diamonds',
  'Points per turn':'left right both sides other side opposite two points three four more strikes more often where notes play trigger positions strike places sooner long paths slow voices',
  'Points per lap':'left right both sides other side opposite ends pendulum swing two points three four every corner corners more strikes more often strike points gates diamonds trigger positions patterns groups',
  'Rotate lap points':'rotate turn move points gates diamonds strike position shift pendulum path corner angle degrees patterns groups',
  'Rotate points':'rotate turn move points left right side top bottom angle degrees where strike position shift trigger place',
  'Advance by':'chord timing change chord hold strike cycle timer','Chord sound':'sustain resonate notes only',
  'Note order':'arpeggio melody ascending descending','3D':'camera rotate orbit tilt perspective angle view from above turn spin depth',
  'Chains':'chain strand necklace thread string together join connect line through group spiral',
  'Copies share rings':'symmetry symmetric even arms equal radius same lanes rods strings copied groups lopsided staircase rotations line up',
  'Pitch layout':'low notes inside high notes outside order lanes pitch position inner outer pendulum length left right speed order fastest slowest rod order rods wave',
  'Melody shape':'scale steps chord arpeggio pentatonic ordered notes logical order distinct pitches jumping random',
  'Bass currents':'background animation','Air':'noise texture',
  'Scene panel':'hide show collapse expand left sidebar side panel rail composition library shapes palette wider stage more room bigger',
  'Editor panel':'hide show collapse expand right sidebar side panel inspector tabs settings wider stage more room bigger',
  'Chorus':'width wide wider stereo doubling double detune detuned thicker ensemble','Chorus rate':'chorus speed modulation wobble drift',
  'Reflections':'early reflections room walls real room first echoes','Room size':'reflections small large hall walls distance',
  'Shimmer':'halo octave fifth twelfth sparkle ambient heavenly angelic overtones','Auto spread':'stereo pan automatic width','Palette':'colour color colours colors theme scheme hue background',
  'Path':'polygon circle star petal pendulum','View':'orbits strings cascade pendulums ripples lissajous spokes starburst radial rays arms plate chladni cymatics sand vibrating square figures nodal lines',
  'Connect MIDI':'midi keyboard controller piano keys plug in device usb web midi connect daw logic bitwig ableton vst au iac',
  'MIDI input':'midi keyboard controller device port in input piano keys','Keyboard sound':'midi keyboard play by hand instrument sound piano keys try sounds',
  'Record chords':'midi chords in record chords capture play chords keyboard progression write','Play chords into scene':'midi chords in live chord change current chord keyboard hold',
  'Add to progression':'midi recorded chords in append write progression','Replace progression':'midi recorded chords in replace write progression','Undo chord':'midi recorded chords remove last chord',
  'Knobs and faders':'midi cc learn knob fader controller map mapping control change','MIDI output':'midi out daw logic bitwig ableton vst au iac loopmidi port send notes external synth',
  'Note routing':'midi only both internal sounds mute daw route','Keep chord bed':'midi only bass pad bed keep sound',
  'MIDI clock':'midi clock sync tempo daw start stop 24 ppqn','MIDI channels':'midi channel per voice per group per role bass channel',
  'First channel':'midi channel number','Chord bed channel':'midi pad chords bass bed channel sustain',
  'Panic':'midi panic all notes off stuck notes stop hanging','DAW setup':'midi daw logic bitwig ableton vst au iac driver loopmidi windows mac how to setup help',
  'Saved scenes':'presets favorites manage save export keep store','Rename':'preset favorite name title','Delete':'preset favorite remove',
  'Lap seconds':'speed duration tempo','Jump to':'sections contents overview map navigate scroll where find top whole scene this shape',
  'Save as preset':'save keep store name my scene preset copy','Reset preset':'revert discard undo changes original reload',
  'Favorite':'star save keep bookmark like snapshot','Export backup':'export download file save backup json move device',
  'Import backup':'import upload restore file backup load',
  'Groups':'add group more groups fewer groups remove group','Zoom':'camera 3D closer farther magnify','3D depth':'depth camera perspective folds distance','Camera tilt':'tilt angle perspective pitch up down above overhead view from above camera 3D',
  'Camera turn':'turn rotate spin yaw angle around orbit camera 3D',
  'Orbit flattening':'tilt ellipse ellipses oval angle perspective squash','Twist':'rotate angle spiral','Key':'tonic home note root transpose minor major',
  'Scale':'mode major minor dorian key','Instrument':'sound timbre piano tone voice inherit change switch pick choose instruments','Star field':'stars sky','Detail':'quality performance slow lag laggy stutter smooth battery fast lighter simpler less busy cluttered too much clutter seeds threads frame rate fps','Bloom':'glow light','Trail':'tails streaks fade',
  'Discovery number':'shuffle seed recall',
  'Rings':'iris circles how many rings beads attention heads',
  'Ring turns':'iris turns speeds ratios counting primes fibonacci rich polyrhythm',
  'Agreement':'coincide coincidence together how many rings agree threshold sparse sparser denser voice notes k',
  'Ticks':'tick ticks tock click clicks clicking tap metronome pulse woody ring crossing alone off on',
  'Tick level':'tick ticks tock click clicking tap metronome level volume loudness quieter softer',
  'Context length':'conversation length notes fibonacci 55 89 144 233 how long sunflower size',
  'Phrase length':'phrase seconds slower chord length duration iris turn',
  'Temperature':'adventurous random surprising predictable likely probability choice creativity',
  'Canons':'reflections echo voices chorus that never meets other conversations imitation round delay',
  'Voice register':'range high low octave melody pitch',
  'Conversation part':'voice canon ticks root bed bowl layer part instrument',
  'Reset part':'default part sound level pan',
  'Spiral angle':'golden angle sunflower seeds spiral spokes phyllotaxis',
  'Attention threads':'lines threads connections memory attention heads links',
  'Lattice':'tonnetz harmony map grid triangles chord field background',
  'Pens':'harmonograph pendulum pendulums how many pens lines drawing fewer more busy',
  'Ratios':'harmonograph pendulum intervals fifth fourth octave third ratio 2:3 3:4 figure shape lissajous',
  'Figure turn':'detune turn rotate rotation spin figure precession drift harmonograph mistune slowly turning',
  'Strike at':'crossings turns centre line center line extremes when notes trigger harmonograph',
  'Drawing period':'drawing length seconds slower chord length how long swing again reswing harmonograph',
  'Bass pen':'bass pendulum low root harmonograph slow bass note on off',
  'Pen register':'range high low octave pitch harmonograph notes',
  'Harmonograph part':'pen pens bass pen bed layer part instrument harmonograph',
  'Reset pen':'default pen part sound level pan harmonograph',
  'Show rig':'rig pendulums rods physics machine show hide harmonograph',
  'Line fade':'trail fade lines how long paper whole drawing short long harmonograph',
  'Line width':'thickness thin thick lines stroke pen width harmonograph',
  'Symmetry':'kaleidoscope copies rotate mirror mandala rotated harmonograph',
  'Open discovery':'open discovery number enter type paste link shared url address id code seed recall go to another browser friend',
  'Share':'share link url address send copy friend another browser device phone discovery number version edited scene whole scene send my edits send my sounds',
  'Back':'previous scene go back history lost scene return undo shuffle before last scene','Forward':'next scene history redo shuffle',
  'Shuffle options':'steer shuffle settings choose mood keep random new scene','Shuffle mood':'shuffle dawn night tide glass ember cathedral character',
  'Arrangement':'shuffle voices patterns groups repeating individual','Notes range':'shuffle how many notes voices fewer more size density count',
  'Keep key':'shuffle same key tonic home note root','Keep sound':'shuffle same instruments mix sound resonance',
  'Keep look':'shuffle same view palette colours colors visuals light','Keep rhythm':'shuffle same speeds turns cycle timing tempo',
  'More like this':'similar shuffle variation same mood another one same kind conversation harmonograph rings pens','Add as layer':'add layer stack shuffle combine layered sounds shape layer second scene','Discovery version':'v1 v2 v3 v4 v5 v6 v7 generator older shuffle number recall structure family conversation harmonograph walk','Recall discovery':'shuffle seed number','Recall options':'shuffle options steered rebuild recall mood kept','Cycle length':'speed duration','Group drift':'separation','Note drift':'separation'
}
const prerequisites:Record<string,[string,string]>={
  'Walk length':['Walk','Choose Free walk.'],'New walk':['Walk','Choose Free walk.'],
  'Bass interval':['Role','Select Bass as the voice role.'],
  'Bass note':['Role','Select Bass as the voice role.'],'Changes chord':['Role','Select Bass as the voice role.'],'Bass dynamics':['Role','Select Bass as the voice role.'],
  'Recall options':['Discovery number','Open a scene shuffled with Shuffle options first.'],
  Rename:['Saved scenes','Choose a saved preset or favorite first.'],Delete:['Saved scenes','Choose a saved preset or favorite first.'],
  'Repeat layout':['Shapes','Set Shapes to two or more.'],
  Freeze:['Starting positions','Freeze becomes available after changing drift, speed ratio or starting positions.'],
  Glide:['Starting positions','Glide becomes available after changing drift, speed ratio or starting positions.'],
  Realign:['Starting positions','The voices already have aligned starting positions.'],
  Rest:['Pattern length','Set a pattern length.'],Accent:['Pattern length','Set a pattern length.'],
  'Trigger points':['Note trigger','Choose Custom points.'],'Point motion':['Note trigger','Choose Custom points.'],
  'View triggers':['Note trigger','Choose Follow geometry.'],'Duration in seconds':['Cycle length','Choose Custom duration.'],
  'Jump to together':['Start','Available when the voices return exactly, in a scene of one shape.'],'Jump to apart':['Start','Available when the voices return exactly, in a scene of one shape.'],
  'Bell angle':['Note trigger','Choose View rhythm on the Pendulums view.'],'Bow angle':['Note trigger','Choose View rhythm on the Strings view.'],
  'Gate tilt':['Note trigger','Choose View rhythm on the Orbits view.'],'Wavefront':['Note trigger','Choose View rhythm on the Ripples view.'],
  'Terraces':['Note trigger','Choose View rhythm on the Cascade view.'],'Breath':['Note trigger','Choose View rhythm on the Spokes view.'],
  'Figure ratio':['Note trigger','Choose View rhythm on the Lissajous view.'],
  'Master tempo':['Cycle length','For fixed turns use Speed above the stage, or choose a beat count.'],
  'Scale degrees':['Note order','Choose Custom.'],Blend:['Second voice','Select a second instrument.'],
  'Pitch shift':['Pattern length','Set a pattern length.'],Probability:['Pattern length','Set a pattern length.'],
  Velocity:['Pattern length','Set a pattern length.'],Gate:['Pattern length','Set a pattern length.'],
  'Strike pitch':['Advance by','Choose Strike.'],'Timer seconds':['Advance by','Choose Timer.'],
  'Bass instrument':['Chord sound','Choose Sustain or Resonate.'],'Bass octave':['Chord sound','Choose Sustain or Resonate.'],
  'Reset camera':['3D','Switch to 3D.'],Zoom:['3D','Switch to 3D.'],'3D depth':['3D','Switch to 3D.'],
  'Camera tilt':['3D','Switch to 3D.'],'Camera turn':['3D','Switch to 3D.'],
  Sides:['Path','Choose Polygon, Star or Petals.'],'Orbit flattening':['View','Choose Orbits and a trigger other than Path intersections.'],
  Mute:['Unmute','This part is already muted.'],
  // Layers shows rows from two shape layers; with one it is a single line with Add layer.
  'Layer visibility':['Layers panel','Add another layer first.'],'Solo layer':['Layers panel','Add another layer first.'],'Mute layer':['Layers panel','Add another layer first.'],
  'Lock layer':['Layers panel','Add another layer first.'],'Layer order':['Layers panel','Add another layer first.'],
  'Layer groups':['Layers panel','Shown when a layer has voice groups, pattern groups, Conversation parts or Harmonograph pens.'],
  // MIDI controls show once the browser allows MIDI.
  'MIDI input':['Connect MIDI','Press Connect MIDI first.'],
  'Keyboard sound':['Connect MIDI','Press Connect MIDI first.'],
  'Record chords':['Connect MIDI','Press Connect MIDI first.'],
  'Play chords into scene':['Connect MIDI','Press Connect MIDI first.'],
  'Add to progression':['Connect MIDI','Press Connect MIDI first.'],
  'Replace progression':['Connect MIDI','Press Connect MIDI first.'],
  'Undo chord':['Connect MIDI','Press Connect MIDI first.'],
  'Knobs and faders':['Connect MIDI','Press Connect MIDI first.'],
  'MIDI output':['Connect MIDI','Press Connect MIDI first.'],
  'Note routing':['Connect MIDI','Press Connect MIDI first.'],
  'Keep chord bed':['Connect MIDI','Press Connect MIDI first.'],
  'MIDI clock':['Connect MIDI','Press Connect MIDI first.'],
  'MIDI channels':['Connect MIDI','Press Connect MIDI first.'],
  'First channel':['Connect MIDI','Press Connect MIDI first.'],
  'Chord bed channel':['Connect MIDI','Press Connect MIDI first.'],
  'Panic':['Connect MIDI','Press Connect MIDI first.']
}
// What to do first when an editor control is shown disabled: [with one shape layer or voice, or in Individual voices; otherwise].
const unavailable:Record<string,string[]>={
  // Sound designer: these act on a saved sound picked in Your sounds.
  'Update sound':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Duplicate sound':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Rename sound':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Delete sound':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Use as instrument':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Export sound':['Choose one of your sounds first.','Choose one of your sounds first.'],
  'Reset dials':['Turn a dial first.','Turn a dial first.'],
  'Send back':['Add another shape layer first.','Select a shape in front of the back one.'],
  'Bring forward':['Add another shape layer first.','Select a shape behind the front one.'],
  'Delete shape':['Add another shape layer first.','The main shape stays. Select another shape.'],
  'Clear solos':['Solo a voice first.','Solo a group first.'],
  // The header: Undo and Redo before anything has been edited or undone.
  Undo:['Make an edit first.','Make an edit first.'],Redo:['Available after Undo.','Available after Undo.'],
  // Feel's Drift dial, disabled where timing must stay exact: [Conversation; Harmonograph].
  Drift:['It has no meaning for rings that must agree.','It has no meaning for pendulums.'],
  Inward:['Add another voice first.','Select a voice after the first.'],Outward:['Add another voice first.','Select a voice before the last.']
}
export function ToolFinder({score,master,editTab,inform,showScene,showTools,showStage}:{score:Score;master:Score;editTab:(tab:string)=>void
  inform:(message:string,place?:'scene'|'tools'|'header')=>void;showScene?:()=>void
  showTools?:(panel:boolean,tucked:boolean)=>void;showStage?:()=>void}){
  const [query,set]=useState('')
  const [index,select]=useState(0)
  const input=useRef<HTMLInputElement>(null),closing=useRef(0)
  function currentFamily(entry:Entry){
    const source=entry.tab==='Music'?master:score
    return source.conversation?'Conversation':source.harmonograph?'Harmonograph':source.ensemble?'Repeating groups':'Individual voices'
  }
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!(e.target as HTMLElement).closest('input,select,textarea,[contenteditable]')){
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const q=query.trim().toLowerCase()
  function rank(e:Entry){
    const name=e.name.toLowerCase()
    // Every word in the name ("add layer" → Add as layer) ranks above a match in the aliases.
    return (e.family&&e.family!==currentFamily(e)?1:0)+(name===q?0:name.startsWith(q)?2:name.includes(q)?4:q.split(/\s+/).every(w=>name.includes(w))?5:6)
  }
  const matches=q?entries.filter(e=>q.split(/\s+/).every(word=>
    [e.name,aliases[e.name],e.tab,tabWords[e.tab]].join(' ').toLowerCase().includes(word))).sort((a,b)=>rank(a)-rank(b)):[]
  function open(entry:Entry){
    set('')
    // On phones the Scene panel and the ⋯ tools hide the editor, so their notes show under the header.
    const phone=matchMedia('(max-width:980px)').matches
    // On desktop the ⋯ popover (981 to 1359 px) closes unless the entry is inside it, so it never covers a note.
    if(!phone&&entry.tab!=='Shuffle')showTools?.(false,false)
    if(entry.tab==='Panels'){
      // The tab at the stage corner on desktop; on phones the dock opens the panels instead.
      input.current?.blur()
      requestAnimationFrame(()=>{
        inform('')
        const target=Array.from(document.querySelectorAll<HTMLElement>('[data-tool="'+entry.name+'"]')).find(el=>el.getClientRects().length>0)
        const control=target?.matches('button')?target:target?.querySelector<HTMLElement>('button[aria-pressed=true]:not([data-tool])')??target?.querySelector<HTMLElement>('button:not([data-tool])')
        if(!control)return
        control.focus({preventScroll:true})
        control.scrollIntoView({block:'nearest'})
        control.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    // The transport and Speed, around the stage: a phone's enlarged panel shrinks so they show.
    if(entry.tab==='Stage'){
      showStage?.()
      input.current?.blur()
      requestAnimationFrame(()=>{
        inform('')
        const target=document.querySelector<HTMLElement>('[data-tool="'+entry.name+'"]')
        if(!target)return
        target.focus({preventScroll:true})
        target.scrollIntoView({block:'nearest'})
        target.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    if(entry.tab==='Shuffle'){
      // Header tools out of sight (behind ⋯ on phones, and the extra ones between 981 and 1359 px)
      // open the ⋯ tools; the panel opens for its own controls.
      const panel=!header.has(entry.name),more=!!document.querySelector('.moreTools')?.getClientRects().length
      const tucked=more&&!!document.querySelector(panel?'.shuffleCaret':'[data-tool="'+entry.name+'"]')?.closest(phone?'.headerTools':'.headerExtra')
      showTools?.(panel,tucked)
      input.current?.blur()
      requestAnimationFrame(()=>{
        const target=document.querySelector<HTMLElement>('[data-tool="'+entry.name+'"]')
        inform(target?.matches(':disabled')?entry.name+' · '+(unavailable[entry.name]?.[0]??(entry.name==='Forward'?'Available after going Back.':entry.name==='Back'?'Available after opening another scene.':'Not available in this scene.')):'',
          phone?tucked?'tools':'header':undefined)
        if(!target)return
        const control=target.matches('button')?target:target.querySelector<HTMLElement>('button,input')??target
        control.focus({preventScroll:true})
        target.scrollIntoView({block:'nearest'})
        target.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    const other=entry.family&&entry.family!==currentFamily(entry)
    // In a scene of several shapes another layer may already be of that family: Layers (scene rail) picks it.
    const owner=other&&entry.tab!=='Music'&&(master.stack?.length??0)>1?artLayers(master).find(a=>{const c=a.content??master;return (c.conversation?'Conversation':c.harmonograph?'Harmonograph':c.ensemble?'Repeating groups':'Individual voices')===entry.family}):undefined
    let tab=entry.tab
    if(['Bass root','Chord pad'].includes(entry.name)&&(!master.progression||master.ensemble?.texture==='Notes only'))tab='Music'
    if(['Ducking','Recovery'].includes(entry.name)&&!master.progression?.length)tab='Music'
    // Library and Scene tools sit in the scene rail, outside the editor tabs.
    const library=tab==='Library'||tab==='Scene'
    if(!library)editTab(tab)
    // On phones the scene rail is a panel of its own; open it for library and arrangement choices.
    if(library||other)showScene?.()
    input.current?.blur()
    requestAnimationFrame(()=>{
      const panel=document.querySelector(tab==='Scene'?'.sceneRail':library?'.library':'aside')!
      const find=(key:string)=>panel.querySelector<HTMLElement>('[data-help="'+key+'"],[data-tool="'+key+'"]')??
        Array.from(panel.querySelectorAll<HTMLElement>('button,summary')).find(v=>v.textContent?.trim()===key)
      let target=find(entry.name)
      // A disabled control in the rail is skipped, unless it says what to do first (Delete shape, Send back…).
      if(library&&target?.matches(':disabled')&&!unavailable[entry.name])target=undefined
      let message=''
      if(owner){
        target=document.querySelector<HTMLElement>('.layersPanel [data-layer="'+owner.id+'"] .layerName')??undefined
        message='Choose '+owner.title+' in Layers, then open '+entry.tab+'.'
      }else if(other){
        // The arrangement button of the entry's own family (there are four).
        target=[...document.querySelectorAll<HTMLElement>('.family')].find(b=>b.textContent?.trim()===entry.family)??document.querySelector<HTMLElement>('.family[aria-pressed=false]')!
        message=(entry.tab==='Music'&&master!==score?'Select the main layer in Layers. ':'')+'Choose '+entry.family+(phone?' in the Scene panel':' on the left')+', then open '+entry.tab+'.'
      }else if(target&&(target.matches(':disabled')||!!target.closest('.dial')?.querySelector('[role=slider][aria-disabled=true]'))&&unavailable[entry.name]){
        const [first,later]=unavailable[entry.name],n=entry.name
        message=(n==='Drift'?!!master.conversation:n==='Clear solos'?!score.ensemble:n==='Inward'||n==='Outward'?score.layers.length<2:artLayers(master).length<2)?first:later
      }else if(!target){
        const [key,tip]=prerequisites[entry.name]??['Chord sound','Choose Sustain or Resonate.']
        target=find(key)
        message=tip
        if(!target&&tab==='Music'){
          target=find('Chord progression')
          message='Turn on Chord progression in Music.'
        }
      }
      inform(message?entry.name+' · '+message:'',phone&&(library||other)?'scene':undefined)
      if(!target)return
      const details=target.closest('details')
      if(details)details.open=true
      const block=target.matches('button,summary')?target:target.closest<HTMLElement>('label,.dial,.row')??target
      const control=block.querySelector<HTMLElement>('select,input,button,[role=slider]')??target
      control.focus({preventScroll:true})
      block.scrollIntoView({block:'center'})
      block.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
    })
  }
  return <div className="finder">
    <input type="search" ref={input} aria-label="Find a tool" placeholder="Find a tool" value={query}
      // A tap on a result can blur the field before its click lands, so the list closes a moment later.
      onBlur={()=>{closing.current=window.setTimeout(()=>set(''),150)}} onFocus={()=>clearTimeout(closing.current)}
      onChange={e=>{clearTimeout(closing.current);set(e.target.value);select(0);e.currentTarget.parentElement?.querySelector('.results')?.scrollTo({top:0})}}
      onKeyDown={e=>{
        if(e.key==='Escape'){e.currentTarget.blur();return}
        if(!q||!matches.length)return
        if(e.key==='Enter'&&q)open(matches[index]??matches[0])
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault()
          const i=(index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
          select(i)
          document.getElementById('result-'+i)?.scrollIntoView({block:'nearest'})
        }
      }}/>
    {!query&&<kbd>/</kbd>}
    {q&&<div className="results">
      {!matches.length&&<p>No matching control. Try “drift”, “bass” or “camera”.</p>}
      {matches.map((e,i)=><button id={'result-'+i} key={e.name} className={index===i?'highlight':''}
        onMouseDown={ev=>ev.preventDefault()} onClick={()=>open(e)}>
        {e.name}<span>{e.family&&e.family!==currentFamily(e)?e.family+' · ':''}{e.tab==='Design'?'Shape properties':e.tab==='Shuffle'?(header.has(e.name)?'Header':'Shuffle options'):e.tab==='Stage'?'Transport':e.tab}</span>
      </button>)}
    </div>}
  </div>
}
