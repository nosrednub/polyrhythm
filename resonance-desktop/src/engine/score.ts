import {ensembleRate,population,ensembleDefaults,conductor,orbitTiming,motifDegree,homeCamera,gateCount,type Ensemble,type straightPaths} from './ensemble.ts'
import type {ArtLayer} from './art.ts'
import {shapedPitch,shapedVoices} from './shape.ts'
import {turns,rate,phase,turnPoints,turnBeat,returnBeats,cycleBeats,since} from './rhythm.ts'
import {talkChordWindow,talkNote,phraseBeatsOf} from './voice.ts'
import {conversationDefaults,type Conversation} from './iris.ts'
import {penChordWindow,penNote,penBeats} from './harmonograph.ts'
import {harmonographDefaults,type Harmonograph} from './pendulum.ts'
import {pieceChordWindow,pieceNote,pieceChordLength} from './pieces.ts'
import {unfoldLevel,type Unfold} from './unfold.ts'
import {readTune,tunes} from './carols.ts'
import {pieceDefaults,pieceWork,workScore,pieceHarmony,type Piece} from './piece.ts'
export interface Voicing {root:number;tones:number[];label:string;bass?:number /*slash-chord bass pitch class*/}
// Append only: the first eight are the legacy oscillator patches; the rest are rendered
// instruments (instruments.ts). Discovery v1-v3 pick from their own fixed lists, not this one,
// and Randomize v1 from the first eighteen (randomize.ts). Drawbar Organ to Breath Sub are the sustained bass family.
export const instruments = ['Glass', 'Felt', 'Marimba', 'Pad', 'Sine', 'Triangle', 'Square', 'Saw',
  'Felt Piano', 'Glass Bell', 'Celesta', 'Wood Marimba', 'Vibraphone', 'Harp', 'Kalimba', 'Singing Bowl', 'Soft Pad', 'Warm Bass',
  'Drawbar Organ', 'Low Strings', 'Breath Sub', 'Grand Piano'] as const
// A built-in sound, or one of the user's sounds by id (sounds.ts), whose spec the scene keeps in userSounds.
export type BuiltInInstrument = typeof instruments[number]
export type Instrument = BuiltInInstrument | `user:${string}`
export const keys = 'C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
export const scales: Record<string,number[]> = {
  Minor:[0,2,3,5,7,8,10], Major:[0,2,4,5,7,9,11], Pentatonic:[0,2,4,7,9],
  'Melodic minor':[0,2,3,5,7,9,11], Phrygian:[0,1,3,5,7,8,10], Mixolydian:[0,2,4,5,7,9,10],
  Diminished:[0,2,3,5,6,8,9,11],
  'Minor pentatonic':[0,3,5,7,10], Lydian:[0,2,4,6,7,9,11], Dorian:[0,2,3,5,7,9,10],
  'Harmonic minor':[0,2,3,5,7,8,11],
  'Whole tone':[0,2,4,6,8,10], Blues:[0,3,5,6,7,10]
}
export const palettes: Record<string,string[]> = {
  Dusk:['#ead4a9','#a4ceca','#b3b5dd','#ecb898','#8fb5cc','#d6cab6'],
  Nebula:['#f9c6ff','#e794ff','#9978ff','#69a4ff','#62e1ff','#ffe6fd','#ff75a9'],
  Circuits:['#f8ff98','#a4f883','#5affb8','#50ffff','#97ceff','#59e6d1'],
  Liquid:['#ccfff8','#7af5e3','#50d8ff','#5897ff','#907bff','#edc6ff'],
  Aurora:['#92f5d1','#5ae1e5','#82baff','#ab9bf9','#dda5ff','#ffabe1','#ffaf98','#ffd798'],
  Ember:['#fff4b6','#ffd070','#ff9765','#ff6c64','#f998b7','#c992ef'],
  Glacier:['#f7ffff','#a8f5ff','#67d2f9','#819efb','#c3bcff']
}
export interface Step {
  rest?:boolean; pitch?:number; probability?:number; velocity?:number; gate?:number; accent?:boolean
}
export interface Layer {
  markers?:number[]
  bassInterval?:number; role?:'Melody'|'Bass'|'Drum'; humanize?:number; shift?:number
  // Bass voices only (absent: as before). changesChord: each strike moves the
  // progression to its next chord (chordLeader). bassNote 'Chord root': the
  // voice plays the sounding chord's bass note, under the melody, instead of
  // its own pitch. bassDynamics: how loud each strike is (bassLevel); absent
  // is Steady.
  changesChord?:boolean; bassNote?:typeof bassNotes[number]; bassDynamics?:typeof bassDynamicsModes[number]
  name?:string; solo?:boolean; multiplier?:number; drift?:number; steps?:Step[]

  // Written (carols.ts): a tune's voice keeps its scale note whatever the chord or voice ladder says,
  // so a tune holds while the harmony moves under it; choosing a Melody shape replaces it. Absent: as before.
  written?:true
  // The Richer level that added this voice (Level.id).
  level?:number
  turns?:number; degree:number; pan:number; volume:number; phase:number; muted:boolean; sound:Instrument|'Inherit'
}
// The most voices a scene may hold: one per key of a piano. A scene stores
// baseVoices layers (older ones 12, padded on load); raising the voice count
// past the stored layers adds more (withVoices), so every saved scene keeps its
// own data byte for byte until someone raises its count.
export const maxVoices=88
export const baseVoices=30
// The layer a new voice i takes: scale degrees round the octave, pans spread
// by the golden angle. makeScore builds its layers from this.
export function defaultLayer(i:number):Layer{
  return {degree:i%12,pan:Math.round(Math.sin(i*2.4)*55),volume:80,phase:0,muted:false,sound:'Inherit'}
}
export function makeScore(name:string) {
  const layers:Layer[] = Array.from({length:baseVoices},(_,i)=>defaultLayer(i))
  return {name,layers,count:8,bpm:72,cycle:64,root:2,scale:'Minor',sound:'Glass' as Instrument,
    octave:3,mode:'Fixed',chaos:8,harmony:85,space:46,delay:18,volume:55,attack:8,release:2300,
    palette:'Aurora',trail:65,glow:72,links:20,ellipse:0,seed:724}
}
export type Geometry='Orbits'|'Pendulums'|'Ripples'|'Strings'|'Lissajous'|'Cascade'|'Spokes'|'Plate'|'Seeds'|'Epicycles'|'Orrery'|'Moiré'|'Billiards'|'Farey'|'Ringing'
// Orrery (Visuals): which planets the woven lines join, and how long the lines stay. Absent:
// Neighbours and Whole cycle. Drawing only.
export const orreryWeaves=['Neighbours','All pairs','With the outermost','Off'] as const
export const orreryFades=['Whole cycle','Long','Short','Unravel','Rays only'] as const
// Moiré (Visuals): each voice's grating and how fine it is. Absent: Rings and Medium. Drawing only.
export const moireGratings=['Rings','Spokes','Lines'] as const
export const moireDensities=['Medium','Fine','Coarse'] as const
// Where pitch sits on the stage (Visuals). Absent means Low inside. Drawing only.
// Speed order draws the fastest voice inside (individual voices; repeating
// groups, whose notes share one path, draw it as Low inside).
export const pitchLayouts=['Low inside','High inside','Voice order','Speed order'] as const
// How individual melody voices take their pitches (Music). Absent means As composed.
export const melodyShapes=['As composed','Scale steps','Chord arpeggio','Pentatonic'] as const
// Where playback starts (Rhythm, Individual voices): Together or Apart (rhythm.ts
// startBeat). Absent means As composed: the transport starts at 0 as before.
export const startChoices=['Together','Apart'] as const
// Bass voices (Parts): what a Bass voice plays, and how loud each strike is.
// Steady and Own pitch are the absent values.
export const bassNotes=['Chord root'] as const
export const bassDynamicsModes=['Cycle arc','Meetings'] as const
// Bass voice octave (Music): octaves every Bass voice moves, −2 to +1. Set,
// or on a Chord root voice, a note below A0 (MIDI 21, 27.5 Hz) folds up an
// octave instead of stopping at C1, so nothing goes subsonic.
export const bassFloor=21
// The sustained bass (chord bed): harmonic levels from the fundamental up. Append only: Randomize
// v1 draws from the first four. Drawbar organ and Low strings match the struck sustained bass
// sounds of the same names (audio.ts sustain() adds their slow beating).
export const bassPatches={
  'Pure sine':[.24,.08],
  'Sub bass':[.34,.105,.035],
  'Bowed bass':[.25,.136,.072,.041,.023,.012],
  'Pipe organ':[.26,.14,.024,.08,0,.014,0,.022],
  'Drawbar organ':[.24,.1,.045,.04,.012,0,0,.009],
  'Low strings':[.22,.12,.07,.046,.03,.019,.012,.008],
  // Rendered loops (beds.ts), as loud as these harmonics, which stand in until they are ready.
  'String section':[.22,.12,.07,.046,.03,.019,.012,.008],
  'Reed organ':[.24,.1,.045,.04,.012,0,0,.009]
}
export const motionKinds=['Sway','Turn','Tumble','Closer look'] as const
// How far and how fast each starts.
export const motionStart=(kind:typeof motionKinds[number])=>({kind,amount:kind==='Sway'?50:kind==='Closer look'?40:60,speed:40})
export const backdropKinds=['Chord light','Echo','Tide','Moon'] as const
export const clearMix={notesLevel:160,ambienceLevel:40,effectsLevel:55,duckDepth:5,duckRecovery:650}
export const originalMix={notesLevel:100,ambienceLevel:100,effectsLevel:100,duckDepth:0,duckRecovery:650}
// A level added by Richer (richer.ts, Feel), for Simpler to take away: the voices and voice group marked
// with its id, or the settings it changed and what they were (null: absent). Never heard or drawn.
export interface Level {of:'voices'|'ensemble'|'conversation'|'harmonograph'|'piece';what:string;id?:number;was?:Record<string,unknown>}
export type Score = ReturnType<typeof makeScore> & Partial<typeof clearMix> & {
  stack?:ArtLayer[];voicings?:Record<number,Voicing>;bassOffset?:number
  // Transpose: semitones added to everything that sounds (heard, heardBed), after every other pitch setting.
  transpose?:number;octaveRange?:1|2
  // Tuning: the A above middle C in Hz (tunings); absent 440. Note numbers never change.
  tuning?:number
  // Chord swell (swell.ts): absent is off; swellFade in seconds, absent 8.
  chordSwell?:typeof import('./swell.ts').swells[number]; swellFade?:number
  ensemble?:Ensemble; savedEnsemble?:Ensemble; camera?:typeof homeCamera; air?:number
  // Conversation (iris.ts, voice.ts): a third arrangement with its own strikes,
  // notes and chord clock. savedConversation keeps it while another arrangement plays.
  conversation?:Conversation; savedConversation?:Conversation
  // Harmonograph (pendulum.ts, harmonograph.ts): a fourth arrangement, damped
  // pendulums drawing with pens. savedHarmonograph keeps it while another plays.
  harmonograph?:Harmonograph; savedHarmonograph?:Harmonograph
  // Pieces (piece.ts, pieces.ts): a fifth arrangement, a piece of slow piano music
  // with variations, played as written, or played live. savedPiece keeps it while another plays.
  piece?:Piece; savedPiece?:Piece
  discoveryVersion?:1|2|3|4|5|6|7|8; ladder?:number; discoveryOptions?:import('./discovery.ts').DiscoveryOptions; slowdown?:number; currentDepth?:number; currentPeriod?:number
  // Randomize (randomize.ts): the generator version and the options it was
  // drawn with (device voice cap, kept key, sound, look or rhythm). Absent on
  // every other scene.
  randomVersion?:1|2; randomOptions?:import('./randomize.ts').RandomOptions
  savedProgression?:number[];progression?:number[]; chordSpan?:number; bass?:number; pad?:number
  // Change chord, When a run comes home (Music): how many runs a chord lasts, 1 to 64. A run is over as the
  // slowest melody voice strikes, or as the last note of the last group does (Advance by Cycle). Absent: chordSpan or a bass voice.
  chordRuns?:number
  overlay?:Instrument; blend?:number; feedback?:number; tone?:number; echoTime?:number
  targets?:Partial<Record<Geometry,number[]>>
  epoch?:number
  // Sound designer (sounds.ts): copies of the user sounds this scene (or a shape) plays, by id.
  // Absent when it plays none, so older scenes are unchanged.
  userSounds?:Record<string,import('./sounds.ts').SoundSpec>
  // Pad instrument (Music, beds.ts): a rendered loop for the chord pad. Absent: the pure tones.
  padSound?:import('./beds.ts').BedSound
  bassSound?:keyof typeof bassPatches; bassOctave?:number; bassVoiceOctave?:number
  markers?:number[]; sweep?:number; cueSeconds?:number
  resonance?:number
  // Space & depth (Mix): Chorus, Reflections and Shimmer levels (0-100), Chorus rate (Hz,
  // 0.05-1, default 0.25) and Room size (50-150%, default 100). Absent or 0 builds nothing.
  chorus?:number; chorusRate?:number; reflections?:number; roomSize?:number; shimmer?:number
  pitchLayout?:typeof pitchLayouts[number]; melodyShape?:typeof melodyShapes[number]
  // Start (Rhythm): where playback starts and Restart returns to. Only the
  // transport moves: what plays at each beat is unchanged. Absent: beat 0.
  start?:typeof startChoices[number]
  // Motion (Visuals, lens.ts): the whole figure sways, turns or tumbles in space. amount: how far it leans,
  // 0-100; speed: how fast it comes round, 0 (held where it leans) to 100. Absent: flat and still.
  motion?:{kind:typeof motionKinds[number];amount:number;speed:number}
  // Backdrop (Visuals, backdrop.ts): the background drawn from the scene. Absent: the bass currents and chord lights.
  backdrop?:typeof backdropKinds[number]
  // Unfold (Rhythm, unfold.ts): the scene begins with a few parts, the others join, then leave again,
  // over whole cycles. Absent: every part plays throughout.
  unfold?:Unfold
  // How the parts of several shapes join. Absent: Unfold waits in a scene of several shapes, which plays whole.
  unfoldStack?:'In turn'|'Together'
  levels?:Level[]
  // Copies share rings (Visuals): voice groups that are copies draw on one
  // block of lanes (ringSlots in lanes.ts). Drawing only; absent draws as before.
  shareRings?:boolean
  // Orbit path (Visuals): the shape each voice travels on Orbits. A turn's share is a share of the outline,
  // so timing never reads it (orbitShape in rhythm.ts). Drawing only; absent: circles.
  orbitPath?:typeof straightPaths[number]
  // Chains (Visuals): a thin line through each voice group, or a pattern
  // group's strand. Drawing only; absent draws as before.
  chains?:boolean
  // Epicycles (Visuals, epicycles.ts): Arm spin turns every other arm of the chain backwards
  // (Alternate), and Arm lengths shares the reach by the golden ratio (Golden) instead of 1/n.
  // Drawing only; absent: every arm forward, lengths 1/n.
  armSpin?:'Alternate'; armLengths?:'Golden'
  // Whole figure: all of the figure shows faintly from the first beat. Absent: only what is drawn so far.
  figureAhead?:boolean
  // Great table (Visuals, Billiards): the bass voice that leads the chords rolls on one table as wide as the
  // stage, round all the others (billiards.ts). Drawing only; absent: its small table in the middle.
  greatTable?:boolean
  // Seed spirals (Visuals, Seeds): each strike lights the spiral arm through its seed, the
  // bass sends a wave out from the centre and settled seeds dim (seeds.ts seedLight).
  // Drawing only; absent draws as before.
  seedSpirals?:boolean
  // Clean voice ladder (Discovery v4): rungs clear of the pad and bass, with
  // no minor ninths, mud or rough low intervals between them (see ladderTones).
  cleanLadder?:boolean
  // With a clean ladder: voice groups, in lane order (see groupRungs). Each
  // group keeps one note per voice; different groups may share a note, as
  // copies of a pattern do.
  ladderGroups?:LadderGroup[]
  // With voice groups: which melody voice of a group takes which of its
  // notes (ladderRank). Rising gives the fastest voice the lowest note, so
  // after the voices line up, the strikes that follow run up the group, one
  // voice after another (the fastest always strikes first). Falling runs
  // them down. Absent keeps lane order (Discovery v4, saved scenes). Without
  // a voice ladder (built-in presets) the melody voices are one group (see
  // sweepRank).
  sweepOrder?:'Rising'|'Falling'
  // Sweep events per cycle (Discovery v4): strikes near each one swell gently.
  sweeps?:number
  // View rhythm (trigger 'View'): each view's own figure (rhythm.ts viewMarkers).
  // Degrees of a turn from the centre: bell for Pendulums (default 30, a
  // long-short lilt), bow for the slowest voice of each group on Strings
  // (default 60). Absent: the defaults. Once a turn, absent or 0 keeping the
  // plain gate: tilt (Orbits), wave (Ripples), terraces (Cascade) and breath
  // (Spokes) in degrees of a turn for the slowest voice or last group; knot
  // (Lissajous) the figure ratio's a, 2 to 5 (a:a−1); slope (Billiards) the
  // family of slopes p:q, stored as p + q (slopeFamilies); share (Farey) how many of
  // the voices that meet at a fraction of the cycle play it, 1 to 3; method (Ringing) one of
  // ringMethods, 1 Plain hunt or 2 Plain Bob. Other triggers ignore it.
  figure?:{bell?:number;bow?:number;tilt?:number;wave?:number;terraces?:number;breath?:number;knot?:number;slope?:number;share?:number;method?:number}
  // Scale follows chord (Music, individual voices): each custom chord brings its own scale (chordMode), so melody voices and a voice ladder's tensions follow chords that leave the key (Harmony walk). Absent: the scene's scale, as before.
  scaleFollowsChord?:boolean
  // Orrery (Visuals, on the Orrery view): the weave's pairs and fade (orreryWeaves, orreryFades). Absent: the defaults.
  orrery?:{weave?:typeof orreryWeaves[number];fade?:typeof orreryFades[number];marks?:'Off'}
  // Moiré (Visuals, on the Moiré view): the gratings' kind and density (moireGratings, moireDensities). Absent: the defaults.
  moire?:{grating?:typeof moireGratings[number];density?:typeof moireDensities[number]}
  trigger?:'Geometry'|'Custom'|'Top'|'Angle'|'Intersection'|'View';seconds?:number;baseRPM?:number;swing?:number;grid?:number;settle?:boolean;view?:Geometry;stars?:number}
function preset(name:string, changes:Partial<Score>):Score {return {...makeScore(name),...changes}}
function slowScene(name:string,seconds:number,pattern:number[]):Score{
  const s=preset(name,{seconds,count:pattern.length,bpm:60,progression:[0,5,2,6],chordSpan:.5,
    bass:64,pad:55,overlay:'Glass',blend:24,sound:'Felt',chaos:0,harmony:100,
    palette:'Dusk',stars:20,links:0,glow:46,trail:35,attack:24,release:5900,space:68,delay:33,
    echoTime:750,feedback:48,tone:2800,volume:46})
  pattern.forEach((turns,i)=>Object.assign(s.layers[i],{turns,volume:62,degree:[0,1,2,4,5,3][i%6]}))
  return s
}
// Built-in presets below are edited on their own objects, never inside
// slowScene or journey: Discovery v1 is built from journey, and users' saved
// copies keep their own data. Deliberate changes are listed in REGRESSION.md.
// Open voicings: degrees index the Harmony chord-tone table, so [0,2,4,5]
// gives root, fifth, octave and tenth (D3 A3 D4 F4) with no low third.
const voiced=(s:Score,degrees:number[])=>{degrees.forEach((d,i)=>{s.layers[i].degree=d});return s}
// One pitch per voice: keep a step's accent and probability, drop its pitch.
const steady=(s:Score)=>{for(const l of s.layers)l.steps=l.steps?.map(({pitch:_,...step})=>step);return s}
// Rising first sweep (see sweepRank): the fastest voice, which strikes first
// after the voices line up, takes the lowest of the scene's notes, so the
// strikes that follow climb. Timing is unchanged.
const rising=<T extends Score>(s:T):T=>Object.assign(s,{sweepOrder:'Rising' as const})
// More voices than one clean ladder holds between E2 and C7: voice groups
// (see groupRungs), each with its own notes. The lowest group plays the bass.
const bass=(size:number):LadderGroup=>({size,floor:28,top:47,kind:'spread'})
const low=(size:number):LadderGroup=>({size,floor:40,top:63,kind:'spread',above:true})
const arpeggio=(size:number):LadderGroup=>({size,floor:48,top:96,kind:'chord'})
const middle=(size:number):LadderGroup=>({size,floor:55,top:84,kind:'steps'})
const high=(size:number):LadderGroup=>({size,floor:64,top:91,kind:'steps'})
function grouped(s:Score,groups:LadderGroup[]){
  steady(s)
  s.layers.forEach((l,i)=>{l.degree=0;if(i<groups[0].size)Object.assign(l,{role:'Bass',bassInterval:0})})
  delete s.melodyShape
  return Object.assign(s,{ladder:s.count,cleanLadder:true,ladderGroups:groups,sweepOrder:'Rising' as const})
}
// Waves of voices added to a grouped scene, each a voice group of its own: whole turns, one sound or several shared
// out in order, and a level that falls outward. The usual wave is one run up the whole register, a note a voice.
type Wave=[turns:number[],sound:Instrument|Instrument[],volume:number,floor?:number,top?:number,kind?:LadderGroup['kind']]
function waves(s:Score,...list:Wave[]):Score{
  for(const [turns,sound,volume,floor=48,top=96,kind='steps'] of list){
    s.ladderGroups!.push({size:turns.length,floor,top,kind})
    turns.forEach((n,j)=>{
      const i=s.count++,sounds=[sound].flat()
      Object.assign(s.layers[i]??={...defaultLayer(i),degree:0},{turns:n,sound:sounds[Math.floor(j*sounds.length/turns.length)],volume:volume-j,pan:Math.round(50*Math.sin(j*2.39996))})
    })
  }
  return Object.assign(s,{ladder:s.count})
}
// Chords last one cycle (48 s) instead of half. Eight voices on 2 to 9 turns, about a strike a second, over an open voicing, D3 to A5.
export const openingScene=rising(voiced({...slowScene('Still Water',48,[2,3,4,5,6,7,8,9]),chordSpan:1},[0,2,4,5,6,8,9,10]))
// Set the voice count. Lowering it hides the higher voices and keeps their
// layers; raising it within the stored layers shows them again, unchanged.
// Only raising it past the stored layers adds new ones: each starts from
// defaultLayer and continues the scene's top melody voice (its sound, level,
// pattern and strike points), and when every stored voice has fixed turns the
// new voices continue that run (faster than the fastest when it falls). A
// clean ladder's voice groups gain copies of its melodic waves (growGroups),
// so each new voice gets its own note in its group.
export function withVoices(s:Score,count:number):Partial<Score>&{count:number}{
  const n=Math.max(2,Math.min(maxVoices,Math.round(count)))
  const patch:Partial<Score>&{count:number}={count:n}
  const stored=s.layers
  if(n>stored.length){
    const top=[...stored].reverse().find(l=>l.role!=='Bass'&&l.role!=='Drum')
    // Above the fastest voice, by the gap between the two fastest: the same
    // turns whether the count rises in one step or one voice at a time.
    const runs=stored.every(l=>l.turns!==undefined)?stored.map(l=>l.turns!).sort((a,b)=>b-a):undefined
    const from=runs?runs[0]:0,gap=runs&&runs.length>1?runs[0]-runs[1]||1:1
    const layers=stored.slice()
    for(let i=stored.length;i<n;i++){
      const l=defaultLayer(i)
      if(top){
        l.volume=top.volume;l.sound=top.sound
        // On a voice ladder the degree moves a voice along it: keep the top voice's.
        if(s.ladder)l.degree=top.written?0:top.degree
        if(top.steps&&!top.written)l.steps=structuredClone(top.steps)
        if(top.markers)l.markers=[...top.markers]
        if(top.humanize!==undefined)l.humanize=top.humanize
        if(top.shift!==undefined)l.shift=top.shift
      }
      if(runs)l.turns=Math.min(20000,from+gap*(i-stored.length+1))
      layers.push(l)
    }
    patch.layers=layers
  }
  const groups=s.cleanLadder?s.ladderGroups:undefined
  if(groups?.length&&n>groups.reduce((a,g)=>a+g.size,0))patch.ladderGroups=growGroups(groups,n)
  return patch
}
// Voice groups for n lanes: the scene's own groups, then copies of its melodic
// waves (chord and steps groups; the last group if there are none) in turn,
// the last copy cut to fit. A copy keeps its wave's register and kind, so it
// holds as many notes as the wave did under every chord, and is marked copy.
// Copies are always rebuilt from the scene's own groups, so the result is the
// same whether the count rises in one step or one voice at a time.
export function growGroups(groups:LadderGroup[],n:number):LadderGroup[]{
  const own=groups.filter(g=>!g.copy)
  const waves=own.filter(g=>g.kind!=='spread')
  const source=waves.length?waves:own.slice(-1)
  const out=own.slice()
  let total=own.reduce((a,g)=>a+g.size,0)
  for(let k=0;total<n;k++){
    const {above:_,...wave}=source[k%source.length],size=Math.min(wave.size,n-total)
    out.push({...wave,size,copy:true})
    total+=size
  }
  return out
}
// Older scenes with fewer than baseVoices layers (12 before 0.3) gain the
// default ones; scenes of baseVoices or more keep exactly what they store.
export function expandScore(s:Score):Score{
  if(s.layers.length>=baseVoices)return s
  return {...s,layers:[...s.layers,...makeScore('').layers.slice(s.layers.length)]}
}

function journey(name:string,count:number,seconds:number,view:Score['view']):Score{
  const s=slowScene(name,seconds,Array.from({length:baseVoices},(_,i)=>4+i))
  Object.assign(s,{view,count,bpm:24,chordSpan:.125,progression:[0,5,2,6,0,3,5,4],
    attack:175,release:8500,space:74,delay:23,feedback:35,blend:16,stars:12,trail:64,glow:38,pad:48,bass:56})
  s.layers.forEach((l,i)=>{
    l.degree=[0,2,1,4,3,5,6,2][i%8]
    l.volume=50-(i%4)*4
    l.sound=i%5===0?'Pad':i%5===2?'Marimba':'Inherit'
    l.pan=Math.round(65*Math.sin(i*2.39996))
    // Vary the register and leave breathing room on successive passes.
    l.steps=[{}, {pitch:i%2?2:-2,velocity:76}, {probability:72}, {pitch:i%3?0:2,velocity:85}]
  })
  return s
}
// Journeys: a Melody shape gives every voice its own chord tone in lane
// order (the journey degrees repeat every eight voices), chords of 40 s or more.
export const tidalLoom:Score=grouped({...journey('Tidal Loom',24,300,'Strings'),chordSpan:.25,chordRuns:3},[bass(2),low(2),arpeggio(9),high(11)])
// One clean ladder for every melody voice, a note each, with no bass voices.
const laddered=<T extends Score>(s:T,floor:number):T=>{
  for(const l of s.layers)l.degree=0
  return rising(Object.assign(s,{ladder:s.count,cleanLadder:true,ladderGroups:[{size:s.count,floor,top:96,kind:'steps' as const}]}))
}
// Low Tide: strikes at the top and middle of each swing (not four points),
// one chord per 64 s cycle. Ten pendulums on 2 to 11 turns, the two slowest the highest.
const lowTide:Score={...journey('Low Tide',10,64,'Pendulums'),trigger:'Geometry',cueSeconds:2.5,
  bassSound:'Bowed bass',bassOctave:-1,bass:76,targets:{Pendulums:[0,50]},chordSpan:1}
for(const layer of lowTide.layers)layer.steps=layer.steps?.map(step=>({...step,probability:100}))
lowTide.layers.forEach((l,i)=>{l.turns=2+i})
laddered(steady(lowTide),50)
// Slow Parting: a pendulum wave slow enough to follow. Thirteen bobs on 60 down to 48 turns of twelve minutes, the
// lowest, shortest and fastest at the top, so each minute adds one whole wave to the line: two lines crossing at
// six minutes, three and four groups on the way, one line again at twelve.
// - Every bob sounds as it passes the middle. The slowest makes eight passes a minute, and each eighth one brings a
//   chord, just as the first and the last bob swing together: A major, I vi IV ii IV V, twice.
const slowParting=laddered({...lowTide,name:'Slow Parting',count:13,seconds:720,volume:55,root:9,scale:'Major',sound:'Harp',palette:'Glacier',
  progression:[0,5,3,1,3,4],chordSpan:1/12,chordRuns:8,chordSwell:'Deep',swellFade:14,attack:22,release:5200,chains:true,
  layers:lowTide.layers.map((l,i)=>({...l,turns:60-i,volume:62-i,sound:i<5?'Harp':i<9?'Vibraphone':'Glass Bell'}))},52)
// Voices enter a second or so apart, each gap longer than the last, all in by 107 s.
// Start the faster voices on smaller curves. Solve for the initial phase
// that reaches turn one at t, then shed the offset over the first cycle.
export const longArc:Score={...journey('Long Arc',30,3600,'Lissajous'),
  settle:true,chordSpan:1/64,bassSound:'Bowed bass',bassOctave:-1,
  cueSeconds:5,currentDepth:70,currentPeriod:42,trail:32,attack:70,release:10500}
const melody=[0,2,1,4,3,1,2,0,4,5,2,3,1,0,2]
longArc.layers.forEach((l,i)=>{
  const turns=33-i,t=1+1.2*i+.0029*i**3
  Object.assign(l,{turns,phase:360*(3600-turns*t)/(3600-t),
    degree:melody[i%melody.length],sound:i%6===4?'Marimba':'Inherit',
    volume:65+(i%3)*4,steps:[{},{pitch:2},{pitch:-2},{pitch:0,velocity:80}]})
})
// Thirty voices on a fifteen-note melody shared notes in pairs; voice groups
// give each voice its own note in its group, low to high by lane, E2–C7.
grouped(longArc,[bass(2),low(2),arpeggio(9),middle(8),high(9)])
export const presets:Score[] = [
  // Twelve voices, 16 to 27 turns, at a pace that keeps them under three strikes a second.
  // Chaos and Harmony 85 moved voices onto each other's notes; a pentatonic
  // shape an octave up keeps the clockwork bright without low thirds.
  preset('Celestial Clockwork',{count:12,bpm:42,chaos:0,octave:4,melodyShape:'Pentatonic',sweepOrder:'Rising'}),
  preset('Midnight Rain',{count:9,bpm:64,cycle:128,root:9,scale:'Minor pentatonic',sound:'Felt',space:65,palette:'Glacier',melodyShape:'Pentatonic',sweepOrder:'Rising'}),
  // Twelve voices meet after five minutes as before, at 60 to 71 turns
  // instead of 150 to 161 (about 2.6 strikes a second, not 6), on the tonic triad.
  voicesTurned(preset('The Great Convergence',{count:12,bpm:120,cycle:600,root:0,scale:'Major',harmony:100,chaos:0,links:50,melodyShape:'Chord arpeggio',sweepOrder:'Rising'}),60),
  voicesTurned(preset('Japanese Garden',{count:10,bpm:56,cycle:40,root:7,scale:'Pentatonic',sound:'Marimba',octave:4,melodyShape:'Pentatonic',release:1300,sweepOrder:'Rising'}),4),
  // Ten neighbouring notes of F Lydian from E4, its raised fourth among them, with no semitone
  // between voices. A slower pace than the old eight voices keeps it to two swells a second.
  laddered(preset('Northern Lights',{count:10,bpm:44,cycle:128,root:5,scale:'Lydian',sound:'Pad',attack:340,release:4200,ellipse:24,trail:90,chaos:0,harmony:0,octave:4}),62),
  // The liveliest scene: ten voices, 5 to 14 turns in 32 s, just under three strikes a second. The
  // pentatonic shape has no semitone or minor-ninth rubs.
  voicesTurned(preset('Ember Dance',{bpm:104,cycle:56,count:10,scale:'Dorian',palette:'Ember',sound:'Marimba',chaos:0,octave:4,melodyShape:'Pentatonic',sweepOrder:'Rising'}),5),
  // Two deep voices on E2 and B2 (bass role, an octave under their degree),
  // the rest spread from E4 up to B5: no thirds low in the register.
  deepSpace(),
  // The whole-tone scale's augmented triad, one note per voice: ten voices, 16 to 25 turns in 87 s,
  // three octaves of it from D3 (2.4 strikes a second).
  preset('Prism',{count:10,bpm:44,scale:'Whole tone',ellipse:38,links:80,harmony:40,chaos:0,octave:3,melodyShape:'Chord arpeggio',sweepOrder:'Rising'}),
  openingScene,
  // Rising: the eleven-turn voice strikes most and plays lowest. On the root
  // it rubbed the B flat chord's major seventh in the pad (24 % of strikes),
  // so the voices take fifth, tenth and up from there (A3 F4 A4 …); the bass keeps the root. The next five
  // primes follow the three of the name: no two voices strike together before the return.
  rising(voiced(slowScene('Five · Seven · Eleven',120,[5,7,11,13,17,19,23,29]),[2,5,6,7,8,9,10,11])),
  voiced({...slowScene('Three against Two',60,[3,2]),chordSpan:1},[0,2]),
  tidalLoom,
  grouped(journey('Quiet Symmetry',30,600,'Lissajous'),[bass(2),low(2),arpeggio(9),middle(8),high(9)]),
  {...journey('First Rain',16,120,'Cascade'),trigger:'Geometry' as const,cueSeconds:3,bassSound:'Bowed bass' as const,bassOctave:-1,chordSpan:.5,melodyShape:'Chord arpeggio' as const,sweepOrder:'Rising' as const},
  // One strike line per string (not two); voice groups clear of the pad.
  grouped({...journey('Crossing Light',18,240,'Strings'),trigger:'Custom' as const,markers:[0],sweep:2,cueSeconds:3,bassSound:'Pipe organ' as const,bassOctave:-1,
    chordSpan:.25},[bass(2),low(2),arpeggio(7),high(7)]),
  lowTide,slowParting,longArc,
  // Broken-chord phrases over a 48 s lap: a chord per lap of 48 s, not 24, and
  // chord tones in place of scale runs that rubbed the pad.
  preset('Sixfold',{...slowScene('Sixfold',24,[2,3,4,5]),ensemble:{...ensembleDefaults,clock:'Strike',lap:48,order:'Broken chord'},
    progression:[0,5,2,6,3,1,4,2],chordSpan:1,bassSound:'Bowed bass',bassOctave:-1,
    bass:85,pad:68,links:70,trail:56,glow:62,currentDepth:42,air:16}),
  manyVoices(),
  betweenTheWords(),
  pendulumGarden(),
  singingSand(),
  sunflower(),
  roseWindow(),
  mandala(),
  venusRose(),
  resonantChain(),
  silk(),
  rosette(),
  cornerToCorner(),
  carom(),
  mediant(),
  evensong(),daybreak(),threeChoirs(),cloister(),fountain(),
  groundInGMinorScene(),
  brokenChordsScene(),
  preludeInCScene(),
  // Christmas (docs/compositions/christmas.md), last in the list and a group of its own in the menu (christmasFrom).
  silentNight(),shchedryk(),veniEmmanuel(),greensleeves(),bleakMidwinter(),starOverBethlehem()
]
export const christmasFrom=presets.length-6
// What someone new meets: sixty notes from the first seconds, light to draw (README.md).
export const firstScene=presets.find(p=>p.name==='Three Choirs')!
// Scenes whose chord changes are marked by a swell, and how long it fades (s): chosen by measured level (REGRESSION.md, Chord swell in built-in scenes).
for(const [name,chordSwell,swellFade] of [['Corner to Corner','Deep',8],['Carom','Deep',14],['Evensong','Deep',14],['Singing Sand','Deep',8],['Long Arc','Deep',14],['Sixfold','Soft',8],
  ['Quiet Symmetry','Soft',14],['Silk','Soft',14],['Three Choirs','Soft',14],['Cloister','Soft',14],['Fountain','Soft',14],['Shchedryk','Soft',8],['Veni Emmanuel','Soft',14],['In the Bleak Midwinter','Soft',14],['Star over Bethlehem','Deep',14]] as const)Object.assign(presets.find(p=>p.name===name)!,{chordSwell,swellFade})
// How each built-in scene moves (S Sway, T Turn, U Tumble, C Closer look) and what is behind it (C Chord light, E Echo, T Tide, M Moon), in the
// list's order; reasons in REGRESSION.md, Motion and backdrops in built-in scenes.
'TT ST TT SM SC U- UE TC ST TE -- SM SC SC SC ST SM SC TC UC SC TM TC TC UE TC CM CT C- T- SC ST UC TC TM TC SM ST S- S- S- -- SC TC TT -- CT'.split(' ').forEach((v,i)=>{
  const p=presets[i],kind=motionKinds['STUC'.indexOf(v[0])],backdrop=backdropKinds['CETM'.indexOf(v[1])]
  if(kind)p.motion=motionStart(kind)
  if(backdrop)p.backdrop=backdrop
})
// Venus Rose comes closer and back once a chord (48 s), so the whole rose shows as each one changes.
presets.find(p=>p.name==='Venus Rose')!.motion!.speed=80
// Singing Sand (docs/compositions/singing-sand.md), on Plate: each voice is a wheel at a
// ringing plate's edge, and the sand draws the patterns of the voices just struck.
// - Two bass voices: the conductor (6 turns a 4-minute cycle) changes the chord on each
//   strike, every 40 s; the breath (12 turns) strikes twice a chord.
// - Fifteen voices on consecutive turns, 27 down to 13, the fastest lowest, so every sweep
//   after a reunion climbs, a note a voice: Vibraphone, Harp, then Glass Bell.
// - D major, I vi IV V I vi, bass-led, 40 s a chord; about 1.3 strikes a second, so between
//   alignments one voice at a time leads the figure. Shimmer for the plate's ring.
function singingSand():Score{
  const s=grouped(preset('Singing Sand',{view:'Plate',count:2,seconds:240,bpm:30,root:2,scale:'Major',octave:3,
    sound:'Glass Bell',blend:0,chaos:0,harmony:100,palette:'Dusk',progression:[0,5,3,4,0,5],chordSpan:1/6,
    bassSound:'Bowed bass',bassOctave:-1,bass:56,pad:40,resonance:60,air:8,
    attack:30,release:3600,space:80,delay:14,echoTime:700,feedback:26,tone:3200,ambienceLevel:55,effectsLevel:60,
    chorus:10,reflections:24,roomSize:120,shimmer:30,
    trail:50,glow:44,links:0,stars:24,cueSeconds:2.5,currentDepth:28,currentPeriod:60,pitchLayout:'Low inside',
    layers:Array.from({length:30},(_,i)=>defaultLayer(i))}),
    [bass(2)])
  Object.assign(s.layers[0],{turns:6,sound:'Warm Bass',volume:64,pan:0,changesChord:true})
  Object.assign(s.layers[1],{turns:12,sound:'Soft Pad',volume:50,pan:0})
  return waves(s,[Array.from({length:15},(_,k)=>27-k),['Vibraphone','Harp','Glass Bell'],46])
}
// Sunflower (docs/compositions/sunflower.md), on Seeds: the voices grow a sunflower head,
// each dropping a seed a golden angle round from its last, and the head is whole at the reunion.
// - Every Fibonacci number from 3 to 89, once: neighbours turn near the golden ratio, yet
//   every count is whole. Four Lucas numbers, 11 to 47, fill the gaps: 333 seeds, whole once a cycle.
// - The conductor (Warm Bass, 3 turns a 4-minute cycle) changes the chord on each strike,
//   every 80 s; the breath (Soft Pad, 5 turns) sits inside the head with it.
// - Harp on 21, 13 and 8 turns, Glass Bell on 47, 29, 18 and 11, Celesta on 89, 55 and 34. In
//   each group the fastest plays lowest, so every sweep after a reunion climbs.
// - F major, I vi IV, bass-led: the IV falls home to I at each reunion. About 1.4 strikes a
//   second, so between meetings one seed falls at a time.
function sunflower():Score{
  const s=grouped(preset('Sunflower',{view:'Seeds',count:2,seconds:240,bpm:30,root:5,scale:'Major',octave:3,
    sound:'Harp',blend:0,chaos:0,harmony:100,palette:'Ember',progression:[0,5,3],chordSpan:1/3,
    bassSound:'Bowed bass',bassOctave:-1,bass:52,pad:42,resonance:55,air:10,
    attack:20,release:4200,space:76,delay:16,echoTime:750,feedback:28,tone:3000,ambienceLevel:55,effectsLevel:58,
    chorus:12,reflections:22,roomSize:110,shimmer:18,
    trail:46,glow:46,links:0,stars:18,cueSeconds:2.5,currentDepth:26,currentPeriod:60,pitchLayout:'Low inside',seedSpirals:true,
    layers:Array.from({length:30},(_,i)=>defaultLayer(i))}),
    [bass(2)])
  Object.assign(s.layers[0],{turns:3,sound:'Warm Bass',volume:62,pan:0,changesChord:true})
  Object.assign(s.layers[1],{turns:5,sound:'Soft Pad',volume:46,pan:0})
  return waves(s,[[21,13,8],'Harp',48,52,65],[[47,29,18,11],'Glass Bell',38,66,77],[[89,55,34],'Celesta',32,78,96,'chord'])
}
// What the Orrery, Moiré and Billiards pieces share (each may override any of it): a 4-minute cycle at 30 bpm in a major key, five chords a cycle
// led by a Bowed bass, calm and clear (no chaos), one long, spacious mix and the same light.
function orreryPiece(name:string,own:Partial<Score>,groups:LadderGroup[]):Score{
  const s=grouped(preset(name,{view:'Orrery',seconds:240,bpm:30,scale:'Major',octave:3,blend:0,chaos:0,harmony:100,chordSpan:1/5,
    bassSound:'Bowed bass',bassOctave:-1,bass:50,pad:40,air:10,tone:3000,reflections:22,trail:40,links:0,cueSeconds:2.5,
    attack:22,release:5000,space:80,delay:18,echoTime:750,feedback:30,ambienceLevel:55,effectsLevel:60,chorus:10,roomSize:120,shimmer:24,
    glow:48,currentDepth:22,currentPeriod:60,pitchLayout:'Low inside',layers:Array.from({length:30},(_,i)=>defaultLayer(i)),...own}),groups)
  // The conductor: Warm Bass on 5 turns, a chord every 48 s.
  Object.assign(s.layers[0],{turns:5,sound:'Warm Bass',volume:60,pan:0,changesChord:true})
  return s
}
// Venus Rose (docs/compositions/orrery.md), on Orrery: eight years of the inner solar system
// in four minutes, a year every 30 s. Venus orbits 13 times while Earth orbits 8 (within 0.032 %),
// so the line between them weaves a five-petal rose and the five inferior conjunctions trace a
// pentagram; the figure closes at the reunion.
// - The conductor (Warm Bass, 5 turns) strikes at each inferior conjunction (every 48 s, Venus's
//   584-day synodic period) and changes the chord there; the breath (Soft Pad, 10 turns) adds the
//   superior conjunctions between them, when Venus passes behind the Sun.
// - Venus (13) and Earth (8) are Singing Bowls at the top; Mercury (33 turns, an 88-day year) is a Celesta
//   in a run of ten below them, 63 down to 18 by fives. Each count is a multiple of five from Earth's, so
//   every line to Earth has five-fold petals too. The fastest plays lowest and innermost.
// - D major, I IV vi ii V: the V falls home to I at each reunion, 48 s a chord.
// - Weave With the outermost: lines from Earth to Venus (the rose) and to each of the ten (a lace of roses).
function venusRose():Score{
  const s=orreryPiece('Venus Rose',{count:2,root:2,sound:'Glass Bell',palette:'Dusk',progression:[0,3,5,1,4],resonance:58,
    stars:34,orrery:{weave:'With the outermost',fade:'Unravel'}},[bass(2)])
  Object.assign(s.layers[1],{turns:10,sound:'Soft Pad',volume:44,pan:0})
  return waves(s,[[63,58,53,48,43,38,33,28,23,18],['Harp','Celesta','Glass Bell'],46],[[13,8],'Singing Bowl',42,84])
}
// Resonant Chain (docs/compositions/orrery.md), on Orrery: the seven planets of TRAPPIST-1, whose
// neighbours' periods lie close to 8:5, 5:3, 3:2, 3:2, 4:3 and 3:2. Here those ratios are exact:
// 24, 15, 9, 6, 4, 3 and 2 turns a 4-minute cycle, so the chain meets once a cycle. Three voices
// further in, 96, 60 and 36 turns, begin the same ratios again (8:5, 5:3, 3:2).
// - The star (Warm Bass, 5 turns) changes the chord every 48 s; its breath (Soft Pad) rings once a
//   cycle, at the reunion.
// - One run up the register, a note a voice: Vibraphone, Harp, then Glass Bell for f, g and h.
//   The fastest plays lowest, low notes inside.
// - E flat major, I vi ii IV V, bass-led, 48 s a chord.
function resonantChain():Score{
  const s=orreryPiece('Resonant Chain',{count:2,root:3,sound:'Harp',palette:'Ember',progression:[0,5,1,3,4],resonance:56,stars:26,orrery:{fade:'Unravel'}},[bass(2)])
  Object.assign(s.layers[1],{turns:1,sound:'Soft Pad',volume:46,pan:0})
  return waves(s,[[96,60,36,24,15,9,6,4,3,2],['Vibraphone','Harp','Glass Bell'],46])
}
// Silk (docs/compositions/moire.md), on Moiré: thirteen voices on 20 down to 8 turns of a 4-minute cycle,
// Harp, Vibraphone and Glass Bell. Six of them, spread through the register, turn ring gratings, two or
// three turns apart, so each pair's moiré opens and clears two or three times a cycle: huge, slow petals.
// - A Drawbar Organ conducts on 4 turns, a chord a minute; Low Strings breathe on 12, three times a chord,
//   over a Low strings bed.
// - B flat major, I vi IV V, bass-led; the fastest plays lowest, so every sweep climbs.
function silk():Score{
  const s=orreryPiece('Silk',{view:'Moiré',count:2,root:10,sound:'Glass Bell',palette:'Dusk',progression:[0,5,3,4],chordSpan:1/4,
    bassSound:'Low strings',resonance:60,stars:20},[bass(2)])
  Object.assign(s.layers[0],{turns:4,sound:'Drawbar Organ'})
  Object.assign(s.layers[1],{turns:12,sound:'Low Strings',volume:44,pan:0})
  return waves(s,[Array.from({length:13},(_,k)=>20-k),['Harp','Vibraphone','Glass Bell'],48])
}
// Rosette (docs/compositions/moire.md), on Moiré with Spokes: one wave of twelve from 26 down to 9 turns
// a 4-minute cycle, the fastest lowest: Harp, Vibraphone, Celesta. The six gratings are three or five
// turns apart, so their arcs open three or five times a cycle, and the whole figure once.
// - The chord changes as the slowest wheel comes home for the third time, every 80 s: just as the arcs of the wheels
//   three turns apart clear. A Warm Bass on 3 turns strikes there; a Soft Pad rings once a cycle, at the reunion.
// - A flat major, I vi IV I ii V, bass-led: home at every reunion.
function rosette():Score{
  const s=orreryPiece('Rosette',{view:'Moiré',count:2,root:8,sound:'Vibraphone',palette:'Nebula',progression:[0,5,3,0,1,4],
    chordRuns:3,resonance:56,stars:24,moire:{grating:'Spokes'}},[bass(2)])
  s.layers[0].turns=3
  Object.assign(s.layers[1],{turns:1,sound:'Soft Pad',volume:46,pan:0})
  return waves(s,[[26,25,23,22,20,19,16,15,13,12,10,9],['Harp','Vibraphone','Celesta'],48,52])
}
// Corner to Corner (docs/compositions/billiards.md), on Billiards: ten balls at 2:3, every other one
// mirrored, each a circuit fewer than the one inside it: 10 down to 1 circuits of 8 turns in 4 minutes.
// - The lap has two against three in it ten times over, at ten speeds; all are home once, at the reunion.
// - A deep Felt Piano note conducts on 6 turns, a chord every 40 s, on the Great table: its ball rolls round the
//   whole stage and lands as the chord changes, struck so a small speaker carries it too; a Soft Pad breathes on 12.
// - E major, I vi IV I ii V, bass-led: one run up the register, Vibraphone, Harp, then Glass Bell.
function cornerToCorner():Score{
  return billiardsPiece('Corner to Corner',{root:4,sound:'Vibraphone',palette:'Aurora',progression:[0,5,3,0,1,4],chordSpan:1/6,resonance:58,stars:18,figure:{slope:5},greatTable:true},
    [6,12],['Felt Piano','Soft Pad'],[[80,72,64,56,48,40,32,24,16,8],['Vibraphone','Harp','Glass Bell'],46])
}
// Carom (docs/compositions/billiards.md), on Billiards: eight balls at 3:4 and 2:5, on 9, 8, 6, 5, 4, 3, 2
// and 1 circuits of 12 turns: slower, wider, the two cross-rhythms side by side.
// - A Drawbar Organ conducts on 4 turns, a chord a minute; Low Strings breathe on 12.
// - G major, I iii IV V, bass-led: Harp inside, Vibraphone and Celesta outside.
function carom():Score{
  return billiardsPiece('Carom',{root:7,sound:'Harp',palette:'Ember',progression:[0,2,3,4],chordSpan:1/4,bassSound:'Low strings',resonance:54,stars:26,figure:{slope:7}},
    [4,12],['Drawbar Organ','Low Strings'],[[108,96,72,60],'Harp',44,52,69],[[48,36,24,12],['Vibraphone','Celesta'],40,70,96,'chord'])
}
// Both: two bass voices, then a ball for each of runs, the first `inner` of them on sounds[0].
function billiardsPiece(name:string,own:Partial<Score>,low:[number,number],lows:[Instrument,Instrument],...list:Wave[]):Score{
  const s=orreryPiece(name,{view:'Billiards',trigger:'View',count:2,...own},[bass(2)])
  low.forEach((turns,i)=>Object.assign(s.layers[i],{turns,sound:lows[i],volume:i?42:own.greatTable?74:60,pan:0}))
  return waves(s,...list)
}
// Mediant (docs/compositions/farey.md), on Farey: twenty-two voices on 23 to 2 turns of a 160 s
// cycle share out its fractions, one voice each, so voice n plays φ(n) times a cycle and the strikes
// run through the Farey sequence F23. Each strike's circle touches the last one's, and the cycle
// reads the same backwards from halfway.
// - Three groups, each with the fastest lowest, so each cycle opens with three rising lines that broaden:
//   Celesta on 23 to 19 turns, Vibraphone on 18 to 14, then Harp and Glass Bell on 13 to 2. The last bars
//   bring them back down.
// - The conductor on 4 turns changes the chord on the quarters, 40 s each: E major, I iii IV V, the
//   iii being the mediant. A Soft Pad rings at the reunion.
function mediant():Score{
  const s=orreryPiece('Mediant',{view:'Farey',trigger:'View',figure:{share:1},count:2,seconds:160,root:4,sound:'Harp',palette:'Aurora',
    progression:[0,2,3,4],chordSpan:1/4,resonance:58,stars:14,trail:26,glow:40},[bass(2)])
  s.layers[0].turns=4
  Object.assign(s.layers[1],{turns:1,sound:'Soft Pad',volume:46,pan:0})
  return waves(s,[Array.from({length:12},(_,k)=>13-k),['Harp','Glass Bell'],46],[[18,17,16,15,14],'Vibraphone',38,67],[[23,22,21,20,19],'Celesta',30,76,96,'chord'])
}
// Evensong (docs/compositions/ringing.md), on Ringing: Plain Bob on eight bells, 112 rows in eight minutes,
// and no row comes twice before the bells come round.
// - A row takes 4.3 s, a bell every half second or so and one rest. Eight neighbouring steps from C4, low to high in
//   rounds. The first bell, a Singing Bowl, plain hunts out and back; three Glass Bells and four of Celesta also dodge.
// - Each time the first bell leads again, every 16 rows, a Warm Bass changes the chord: F major, I vi iii IV I ii V,
//   69 s each. A Soft Pad rings as the bells come round.
function evensong():Score{
  const s=orreryPiece('Evensong',{view:'Ringing',trigger:'View',figure:{method:2},count:2,seconds:480,root:5,sound:'Glass Bell',palette:'Ember',
    progression:[0,5,2,3,0,1,4],chordSpan:1/7,resonance:58,stars:18,trail:30,glow:42},[bass(2)])
  s.layers[0].turns=7
  Object.assign(s.layers[1],{turns:1,sound:'Soft Pad',volume:46,pan:0})
  waves(s,[Array<number>(8).fill(112),['Glass Bell','Celesta'],48,57,86])
  s.layers[2].sound='Singing Bowl'
  return s
}
// Daybreak (docs/alignment.md, Unfold), on Orrery: four groups of four voices, all at 5:4:3:2 and
// 8, 4, 3 and 2 times over: Felt Piano, Harp, Glass Bell, Celesta.
// - Unfold, Grow and settle over two cycles, 5 min 20 s: bass, piano and harp begin (Begins with Half),
//   and the other two join at 40 and 80 s, each with a new chord. Then they leave and it ends as it
//   began. The rays (Rays only) grow and thin with them.
// - The conductor turns 4 times, a chord every 40 s: D flat major, I vi IV V, bass-led.
// - In each group the fastest plays lowest, so sweeps climb.
function daybreak():Score{
  const s=orreryPiece('Daybreak',{count:1,seconds:160,root:1,sound:'Harp',palette:'Ember',progression:[0,5,3,4],chordSpan:1/4,
    resonance:58,stars:30,unfold:{shape:'Grow and settle',cycles:2,begins:'Half'},orrery:{weave:'Neighbours',fade:'Rays only'}},[bass(1)])
  s.layers[0].turns=4
  const part=(n:number)=>[5*n,4*n,3*n,2*n]
  return waves(s,[part(8),'Felt Piano',74,48,72],[part(4),'Harp',66,71,95,'chord'],[part(3),'Glass Bell',58,77,96,'chord'],[part(2),'Celesta',52,79,96,'chord'])
}
// Copies that part and meet again (Parting, ensemble.ts; docs/compositions/chorus.md): twenty notes, three
// or four copies of each on one path. Every chord is five notes with no semitone, laid out from E, so a
// change moves each lane by a step or two over a moving bass. The low end is open: degrees 1, 4
// and 6, then every one.
function openClimb(){return [1,4,6,...Array.from({length:17},(_,n)=>n+8)]}
function chorusPiece(name:string,root:number,chords:[degree:number,root:number,label:string,pcs:number[]][],pattern:Partial<Ensemble>,own:Partial<Score>):Score{
  return preset(name,{bpm:60,root,scale:'Major',octave:2,chaos:0,harmony:100,progression:chords.map(c=>c[0]),
    voicings:Object.fromEntries(chords.map(([,r,label,pcs],n)=>[n,{root:r,label,tones:pcs.map(p=>4+(p+8)%12-r).sort((a,b)=>a-b)}])),chordSpan:1,
    bassSound:'Bowed bass',bass:52,pad:34,resonance:0,air:8,attack:14,release:5200,space:80,delay:14,echoTime:750,feedback:26,tone:3200,
    ambienceLevel:55,effectsLevel:58,chorus:16,reflections:24,roomSize:125,shimmer:16,
    trail:46,glow:46,links:0,chains:true,stars:18,cueSeconds:1.5,currentDepth:22,currentPeriod:72,pitchLayout:'Low inside',...own,
    ensemble:{...ensembleDefaults,groups:1,group:1,notes:20,slot:20,copies:3,order:'Custom',motif:openClimb(),clock:'Cycle',texture:'Sustain',drift:0,noteDrift:0,twist:0,...pattern}})
}
// Three Choirs: sixty voices open as one great rolled chord, E2 to B6, and slowly become three choirs.
// - The lowest note turns 31 times in ten minutes, each next one a turn less, so the chord opens into
//   a long climbing wave. Copies gain and lose 3 turns on the lowest notes and 1 on the highest.
// - A chord a lap, 50 s: D6/9, Bm11, Gmaj13, C6/9, B flat maj13, A9sus, twice, home as the choirs reunite.
function threeChoirs():Score{
  const d=[2,4,6,9,11],g=[7,9,11,2,4],c=[0,2,4,7,9],f=[5,7,9,0,2]
  return chorusPiece('Three Choirs',2,[[0,2,'6/9',d],[5,11,'m11',d],[3,7,'maj13',d],[6,0,'6/9',c],[5,10,'maj13',f],[4,9,'9sus',g]],
    {path:'Circle',lap:50,spacing:15,noteDrift:15833,parting:{lead:'Low notes first',by:3,laps:12}},{sound:'Harp',palette:'Ember'})
}
// Cloister: twenty notes walk evenly round a square court, a step every 2.4 s, three abreast on each path.
// - All keep one pace, so the climb never breaks. The second and third copies gain and lose 1 lap in
//   12: each walker becomes a run of three along its own square, a third of it apart, and closes up.
// - A chord as each climb reaches its top note, 48 s: F6/9, Dm11, B flat maj13, Gm11, C9sus, C6/9, twice.
function cloister():Score{
  const f=[5,7,9,0,2],b=[10,0,2,5,7],c=[0,2,4,7,9]
  return chorusPiece('Cloister',5,[[0,5,'6/9',f],[5,2,'m11',f],[3,10,'maj13',f],[1,7,'m11',b],[4,0,'9sus',b],[4,0,'6/9',c]],
    {path:'Square',lap:48,parting:{lead:'Evenly',by:1,laps:12}},{sound:'Felt Piano',palette:'Dusk',chordRuns:1})
}
// Fountain: the highest notes in the middle, falling outward. Every 30 s sixteen notes run down from
// the centre in 15 s, then rest.
// - Four copies fall as one, then gain 0, 1 and 2 laps and lose 1 in 16: one fall becomes four, a
//   quarter of the circle apart after two minutes, and gathers again after eight.
// - A chord as every second fall reaches the edge, 60 s, so it rings through the rest: D flat 6/9, A maj13, G flat 6/9, A flat 9sus, twice.
function fountain():Score{
  const d=[1,3,5,8,10],e=[4,6,8,11,1],g=[6,8,10,1,3]
  return chorusPiece('Fountain',1,[[0,1,'6/9',d],[5,9,'maj13',e],[3,6,'6/9',g],[4,8,'9sus',g]],
    {path:'Circle',depth:40,copies:4,notes:16,slot:16,lap:30,spacing:50,motif:openClimb().slice(0,16).reverse(),parting:{lead:'Evenly',by:1,laps:16}},
    {chordRuns:2,sound:'Celesta',palette:'Glacier',pitchLayout:'High inside',camera:{yaw:0,pitch:36,zoom:118}})
}
// Rose Window (docs/compositions/epicycles.md), on Epicycles: a chain of nine arms whose tip
// draws a six-fold rose, closing once a minute as the voices come home together.
// - Arm spin Alternate gives the arms signed rates 1, −11, 7, −17, 13, −29, 25, −23 and 19 turns a cycle, every
//   one one more than a multiple of 6, so the figure has six-fold symmetry.
// - The conductor (Warm Bass, 1 turn) is the longest arm and changes the chord at each reunion:
//   A major, I vi IV V, one chord a minute.
// - Harp chord tones on 11 and 7 turns, Glass Bell above on 17 and 13, Celesta on 29, 25, 23 and 19;
//   in each group the fastest plays lowest, so every sweep after a reunion climbs. About 2.4 strikes a second.
function roseWindow():Score{
  const s=grouped(preset('Rose Window',{view:'Epicycles',armSpin:'Alternate',figureAhead:true,count:1,seconds:60,bpm:30,root:9,scale:'Major',octave:3,
    sound:'Harp',blend:0,chaos:0,harmony:100,palette:'Aurora',progression:[0,5,3,4],chordSpan:1,
    bassSound:'Pipe organ',bassOctave:-1,bass:50,pad:44,resonance:55,air:10,
    attack:20,release:4200,space:78,delay:16,echoTime:750,feedback:28,tone:3000,ambienceLevel:55,effectsLevel:58,
    chorus:12,reflections:26,roomSize:120,shimmer:24,
    trail:55,glow:40,links:0,stars:16,cueSeconds:1.5,currentDepth:24,currentPeriod:60,pitchLayout:'Low inside',
    layers:Array.from({length:30},(_,i)=>defaultLayer(i))}),
    [bass(1)])
  Object.assign(s.layers[0],{turns:1,sound:'Warm Bass',volume:62,pan:0,changesChord:true})
  return waves(s,[[11,7],'Harp',48,55,64,'chord'],[[17,13],'Glass Bell',40,65,74],[[29,25,23,19],'Celesta',34,74])
}
// Mandala (docs/compositions/epicycles.md), on Epicycles: twelve golden arms draw an eight-fold
// mandala over a five-minute cycle, finished as the voices come home together.
// - Arm spin Alternate and Arm lengths Golden: signed rates 1, −7, 25, −23, 17, −39, 33, −31, 57,
//   −55, 49 and −47, every one one more than a multiple of 8, so the figure has eight-fold symmetry.
// - The breath (Soft Pad, 1 turn) is the longest arm and sounds once a cycle, at the reunion;
//   the conductor (Warm Bass, 7 turns) changes the chord every 43 s: G major, I vi iii IV I ii V,
//   so the V falls home to I at each reunion.
// - Vibraphone chord tones on 25, 23 and 17 turns, Singing Bowl above on 39, 33 and 31, Celesta on 57,
//   55, 49 and 47; in each group the fastest plays lowest. About 1.3 strikes a second.
function mandala():Score{
  const s=grouped(preset('Mandala',{view:'Epicycles',armSpin:'Alternate',armLengths:'Golden',figureAhead:true,count:2,seconds:300,bpm:30,root:7,scale:'Major',octave:3,
    sound:'Vibraphone',blend:0,chaos:0,harmony:100,palette:'Nebula',progression:[0,5,2,3,0,1,4],chordSpan:1/7,
    bassSound:'Bowed bass',bassOctave:-1,bass:52,pad:46,resonance:58,air:10,
    attack:24,release:4600,space:80,delay:15,echoTime:800,feedback:28,tone:2900,ambienceLevel:56,effectsLevel:58,
    chorus:12,reflections:24,roomSize:125,shimmer:26,
    trail:60,glow:40,links:0,stars:14,cueSeconds:1.5,currentDepth:22,currentPeriod:72,pitchLayout:'Low inside',
    layers:Array.from({length:30},(_,i)=>defaultLayer(i))}),
    [bass(2)])
  Object.assign(s.layers[0],{turns:1,sound:'Soft Pad',volume:50,pan:0})
  Object.assign(s.layers[1],{turns:7,sound:'Warm Bass',volume:60,pan:0,changesChord:true})
  return waves(s,[[25,23,17],'Vibraphone',46,54,67,'chord'],[[39,33,31],'Singing Bowl',38,68,81],[[57,55,49,47],'Celesta',32,77])
}
// Many Voices, One Breath (docs/compositions/many-voices-one-breath.md), on
// Spokes: a slow breath at the centre, six arms of six voices, and starlight.
// - The breath: two Bass voices. The conductor strikes 8 times a 12-minute
//   cycle, once per chord (90 s); the breath strikes every 10 s, nine times
//   a chord, so every change lands on both.
// - Six arms, copies of one run of turns (26–31, fastest first, so every
//   sweep climbs outward), each 1/48 of a turn behind the last: they start
//   as one six-pointed star, struck as a chord rolled round the circle, and
//   every strike after travels round the star arm by arm, never in unison
//   (in unison every strike is six at once and fails the calm bar).
//   Alternate arms take chord tones (Felt Piano) and steps (Celesta).
// - Starlight: ten slow, quiet Glass Bell voices (6–15 turns) on the outer bands.
// - E♭ Lydian, eight related chords, bass-led: E♭maj9 Cm11 A♭maj7♯11 Gm9
//   Fadd9/A B♭sus4 E♭/G A♭6/9, voiced as Shuffle voices its pads.
// Forty-eight voices, the most a phone plays.
function manyVoices():Score{
  const arms=6,arm=6,stars=10,count=2+arms*arm+stars
  const chord:LadderGroup={size:arm,floor:55,top:84,kind:'chord'},steps:LadderGroup={size:arm,floor:64,top:91,kind:'steps'}
  const s=grouped(preset('Many Voices, One Breath',{view:'Spokes',count,seconds:720,bpm:30,root:3,scale:'Lydian',octave:3,
    sound:'Felt Piano',chaos:0,harmony:100,palette:'Dusk',progression:[0,5,2,2,1,4,0,2],chordSpan:1/8,
    voicings:{0:{root:3,tones:[12,16,19,23,26],label:'maj9'},1:{root:0,tones:[12,15,19,22,26,29],label:'m11'},
      2:{root:8,tones:[0,7,11,16,18],label:'maj7♯11'},3:{root:7,tones:[0,10,15,19,26],label:'m9'},
      4:{root:5,tones:[0,14,16,19],label:'add9/A',bass:9},5:{root:10,tones:[-5,5,12],label:'sus4'},
      6:{root:3,tones:[12,16,19],label:'/G',bass:7},7:{root:8,tones:[-5,9,12,14,16],label:'6/9'}},
    bassSound:'Sub bass',bassOctave:-1,bass:58,pad:40,resonance:60,air:8,
    attack:40,release:7000,space:82,delay:16,echoTime:700,feedback:30,tone:3000,ambienceLevel:55,effectsLevel:62,
    trail:55,glow:48,links:0,stars:30,cueSeconds:3,currentDepth:30,currentPeriod:60,
    pitchLayout:'Low inside',shareRings:true,chains:true,
    layers:Array.from({length:count},(_,i)=>defaultLayer(i))}),
    [bass(2),chord,steps,chord,steps,chord,steps,{size:stars,floor:70,top:96,kind:'steps'}])
  s.layers.forEach((l,i)=>{
    if(i<2)return Object.assign(l,{turns:i?72:8,sound:i?'Soft Pad':'Warm Bass',volume:i?54:66,pan:0})
    if(i>=2+arms*arm){const k=i-2-arms*arm;return Object.assign(l,{turns:15-k,sound:'Glass Bell',volume:34,pan:Math.round(60*Math.sin(k*2.39996))})}
    // Arm g sits at g sixths of a turn round the stage and pans with it; it
    // strikes 1/48 of a turn after arm g-1 (7.5°), so the star rolls round.
    const g=Math.floor((i-2)/arm),k=(i-2)%arm
    Object.assign(l,{turns:31-k,phase:(360-7.5*g)%360,sound:g%2?'Celesta':'Felt Piano',volume:48-2*k,pan:Math.round(50*Math.sin(Math.PI*g/3))})
  })
  return s
}
// Between the Words (docs/compositions/between-the-words.md): a Conversation.
// Twelve rings turning 3 to 14 times a 40 s phrase; a Felt Piano voice sings
// only where two or more rings agree (18 notes a phrase, each phrase a rhythmic
// palindrome), so 144 notes are eight phrases, one chord each: the whole
// progression once a conversation. Three canons (Celesta an octave up, Glass
// Bell a fifth up, Harp an octave down), a Soft Pad bed, a Warm Bass root and a
// Singing Bowl at each release and rebirth. C♯ (D♭) Lydian on Many Voices'
// chord shapes, a whole step lower. Ticks are off, as in every new
// conversation (conversationDefaults).
function betweenTheWords():Score{
  const s=preset('Between the Words',{bpm:60,seconds:40,root:1,scale:'Lydian',octave:3,sound:'Felt Piano',chaos:0,harmony:100,
    palette:'Dusk',progression:[0,5,2,2,1,4,0,2],chordSpan:1,
    voicings:{0:{root:1,tones:[12,16,19,23,26],label:'maj9'},1:{root:10,tones:[12,15,19,22,26,29],label:'m11'},
      2:{root:6,tones:[0,7,11,16,18],label:'maj7♯11'},3:{root:5,tones:[0,10,15,19,26],label:'m9'},
      4:{root:3,tones:[0,14,16,19],label:'add9/G',bass:7},5:{root:8,tones:[-5,5,12],label:'sus4'},
      6:{root:1,tones:[12,16,19],label:'/F',bass:5},7:{root:6,tones:[-5,9,12,14,16],label:'6/9'}},
    bassSound:'Sub bass',bassOctave:-1,bass:44,pad:30,resonance:35,air:6,
    attack:30,release:6500,space:80,delay:12,echoTime:750,feedback:26,tone:3200,ambienceLevel:55,effectsLevel:62,
    chorus:18,reflections:28,roomSize:120,shimmer:16,
    trail:55,glow:52,links:30,stars:34,cueSeconds:2.5,currentDepth:22,currentPeriod:72,
    conversation:{...conversationDefaults,canons:3,seed:7}})
  return s
}
// Pendulum Garden (docs/compositions/pendulum-garden.md): a Harmonograph.
// Four pens on damped pendulums swinging fifths and fourths, each figure
// turning once a drawing; a pen rings its two bells (x low, y high) where it
// crosses the centre lines, loud at the swing and soft as it settles. A slow
// bass pen strikes each chord's bass at its six turns, a Soft Pad bed sounds at
// each swing, and every 96 s drawing is one chord: E♭ major on six warm shapes,
// the whole walk once in 9.6 minutes.
function pendulumGarden():Score{
  return preset('Pendulum Garden',{bpm:60,seconds:96,root:3,scale:'Major',octave:3,sound:'Vibraphone',chaos:0,harmony:100,
    palette:'Dusk',progression:[0,3,1,4,5,3],chordSpan:1,
    voicings:{0:{root:3,tones:[12,16,19,23,26],label:'maj9'},1:{root:8,tones:[0,7,11,16,18],label:'maj7♯11'},
      2:{root:5,tones:[0,10,15,19,26],label:'m9'},3:{root:10,tones:[-5,5,12],label:'sus4'},
      4:{root:0,tones:[12,15,19,22,26,29],label:'m11'},5:{root:8,tones:[-5,9,12,14,16],label:'6/9'}},
    bassSound:'Bowed bass',bassOctave:-1,bass:40,pad:28,resonance:30,air:6,
    attack:18,release:6000,space:78,delay:10,echoTime:800,feedback:24,tone:3400,ambienceLevel:52,effectsLevel:60,
    chorus:12,reflections:24,roomSize:115,shimmer:14,
    trail:60,glow:56,links:0,stars:24,cueSeconds:2,currentDepth:18,currentPeriod:80,
    harmonograph:{...harmonographDefaults,pens:4,low:52,high:91,seed:1}})
}
function voicesTurned(s:Score,first:number){
  for(let i=0;i<s.count;i++)s.layers[i].turns=first+i
  return s
}
function deepSpace(){
  const s=preset('Deep Space',{count:10,bpm:42,octave:4,cycle:256,root:4,sound:'Sine',space:80,delay:42,release:5000,palette:'Glacier',chaos:0,harmony:0,sweepOrder:'Rising'})
  for(const i of [0,1])Object.assign(s.layers[i],{role:'Bass',bassInterval:-24})
  // Ten neighbouring speeds, 59 to 68 turns, the two basses in the middle of them.
  ;[64,65,59,60,61,62,63,66,67,68].forEach((n,i)=>{s.layers[i].turns=n})
  return voiced(s,[0,4,0,2,4,6,7,8,10,11])
}
// Shuffle uses Discovery v3 (discovery.ts); v1 and v2 stay for recall. Keep v1 choices in fixed order. Adding presets or sounds must not change
// an existing discovery number. Store the complete score for edited copies.
export function discovery(seed:number,volume:number):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  let state=seed
  function pick<T>(choices:readonly T[]):T{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return choices[Math.floor(state/4294967296*choices.length)]
  }
  const view=pick(['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples'] as const)
  const count=8+seed%17
  const base=journey('',count,pick([180,240,300,420]),view)
  return {...base,discoveryVersion:1,slowdown:4,bassSound:pick(['Sub bass','Bowed bass','Pipe organ'] as const),bassOctave:-1,trigger:pick(['Geometry','Custom'] as const),markers:[0,pick([25,37,50,67,75])],
    sweep:pick([0,1,2,3]),name:'Discovery '+seed,seed,volume,
    root:pick(keys.map((_,i)=>i)),scale:pick(['Minor','Major','Pentatonic','Melodic minor','Phrygian','Mixolydian','Diminished','Minor pentatonic','Dorian','Lydian','Harmonic minor','Whole tone','Blues']),
    sound:pick(['Glass','Felt','Marimba','Pad','Sine'] as const),palette:pick(['Dusk','Nebula','Circuits','Liquid','Aurora','Ember','Glacier']),mode:pick(['Fixed','Rise','Bounce','Wander'])}
}
export function randomAt(seed:number,n:number) {
  const x=Math.sin(seed*17.13+n*127.17)*43758.5453
  return x-Math.floor(x)
}
export function audible(s:Score,i:number){
  return !s.layers[i].muted && (s.layers[i].solo || !s.layers.some((v,j)=>j<s.count&&v.solo))
}
export function stepAt(s:Score,i:number,k:number){
  const steps=s.layers[i].steps
  return steps?.[k%steps.length]
}
export function playsStep(s:Score,i:number,k:number){
  const step=stepAt(s,i,k)
  return !step || (!step.rest && randomAt(s.seed,k*139+i*23+11)*100<(step.probability??100))
}
// Scores store the duration multiplier for compatibility with older favorites.
export const maxPlaybackSpeed=32
export function speedLabel(durationFactor=1){
  return durationFactor>1&&Number.isInteger(durationFactor)?'1/'+durationFactor+'×':Number((1/durationFactor).toFixed(6))+'×'
}
// Bound Web Audio work in exceptionally dense scenes. The stage and audio
// share this clock, so the limit never discards individual crossings.
export function effectiveSpeed(s:Score){
  const requested=1/(s.slowdown??1),p=s.ensemble
  return p?Math.min(requested,96*p.lap/population(p)/ensembleRate(p,0)/gateCount(p)):requested
}
export function playbackBpm(s:Score){return s.bpm*effectiveSpeed(s)}
// Changes chord: the Bass voice whose strikes move the chords, or -1. Of the
// shown Bass voices with changesChord, the slowest leads (fewest strikes a
// cycle; the lowest voice of equals); the others add nothing. Read from the
// harmony scene, so shapes follow the main scene's bass. Repeating groups
// have their own clock (Advance by). With chordRuns the slowest melody voice leads instead.
export function chordLeader(s:Score){
  if(s.ensemble||s.conversation||s.harmonograph||s.piece)return -1
  let lead=-1,slowest=Infinity
  for(let i=0;i<s.count;i++){
    const l=s.layers[i]
    if(s.chordRuns?l.role==='Bass'||l.role==='Drum':!l?.changesChord||l.role!=='Bass')continue
    const pace=rate(s,i)*turnPoints(s,i).length
    if(pace<slowest-1e-12){slowest=pace;lead=i}
  }
  return lead
}
// Repeating groups, by runs: the last note of the last group (of the copies that stay together, the first
// under Copies part), whose strike ends the phrase once a lap.
function phraseEnd(s:Score){
  const p=s.ensemble
  return p&&s.chordRuns&&p.clock==='Cycle'?orbitTiming(p,population(p)-1-(p.parting?(p.copies-1)*p.notes:0),p.lap*s.bpm/60):undefined
}
// The strikes before the first change: n runs, the first of them at least half its length.
const runsIn=(n:number,first:number,period:number)=>first<period/2-1e-9?n:n-1
export function chordLength(s:Score){
  if(s.conversation)return phraseBeatsOf(s)
  if(s.harmonograph)return penBeats(s)
  if(s.piece)return pieceChordLength(s)
  const p=s.ensemble,lead=chordLeader(s)
  if(lead>=0)return (s.chordRuns??1)/(rate(s,lead)*turnPoints(s,lead).length)
  if(p){
    if(p.clock==='Timer')return p.interval*s.bpm/60
    if(p.clock==='Strike')return orbitTiming(p,conductor(p),p.lap*s.bpm/60).period
    const run=phraseEnd(s)
    return run?run.period*s.chordRuns!:p.lap*s.bpm/60*(s.chordSpan??.5)
  }
  return (s.seconds?s.seconds*s.bpm/60:s.cycle)*(s.chordSpan??.5)
}
// Compute boundaries from absolute time so a seek has the same harmony as playback.
export function chordWindow(s:Score,b:number){
  if(s.conversation)return talkChordWindow(s,b)
  if(s.harmonograph)return penChordWindow(s,b)
  if(s.piece)return pieceChordWindow(s,b)
  const lead=chordLeader(s)
  if(lead>=0)return strikeWindow(s,lead,b)
  const p=s.ensemble,length=chordLength(s),run=phraseEnd(s)
  if(p?.clock==='Hold')return {index:0,start:0,end:Infinity,position:0}
  const first=p?.clock==='Strike'?orbitTiming(p,conductor(p),p.lap*s.bpm/60).first:run?run.first+runsIn(s.chordRuns!,run.first,run.period)*run.period:length
  let index=Math.max(0,1+Math.floor((b-first)/length+1e-12))
  if(first+index*length<=b)index++
  const start=index?first+(index-1)*length:0,end=first+index*length
  return {index,start,end,position:index+Math.max(0,b-start)/(end-start)}
}
// A chord for each strike of voice i: chord 0 from the start to its first
// strike after it, chord n from its nth strike to the next. Counted from its
// phase, so a seek lands on the same chord as playback. A strike within a
// billionth of a turn of a boundary plays the new chord. With chordRuns, a chord for each so many strikes.
function strikeWindow(s:Score,i:number,b:number){
  const F=turnPoints(s,i),n=F.length
  const count=(x:number)=>{const k=Math.floor(x+1e-9),r=x-k;let c=k*n;for(const f of F)if(f<=r+1e-9)c++;return c}
  const point=(q:number)=>{const k=Math.floor(q/n);return k+F[q-k*n]}
  const zero=count(phase(s,i,0)),strike=(q:number)=>turnBeat(s,i,point(zero+q)),runs=s.chordRuns??1
  const first=s.chordRuns?runsIn(runs,strike(0),1/(rate(s,i)*n)):0
  const index=Math.max(0,Math.floor((count(phase(s,i,Math.max(0,b)))-zero-first-1)/runs)+1)
  const start=index?strike(first+(index-1)*runs):0,end=strike(first+index*runs)
  return {index,start,end,position:index+Math.max(0,b-start)/(end-start)}
}
// Transpose (Music): the whole scene up or down. Editors and chord names keep the written key, as a
// transposing instrument's score does. A struck note moves by all of it, but one
// taken under C2 (A0 in a piece, whose left hand is written) comes back by octaves, never above where it was. The sustained
// bass and pad, and Bass voices, take the new key at the nearest octave, so the low end stays clear.
export const transposes=[12,7,5,4,2,1,0,-1,-2,-4,-5,-7,-12,-16,-19,-24] as const
export const tunings=[440,432,444] as const
export function transposeName(n:number){
  const names:Record<number,string>={0:'As written',1:'a half tone',2:'a whole tone',4:'a 3rd',5:'a 4th',7:'a 5th',12:'an octave',16:'an octave and a 3rd',19:'an octave and a 5th',24:'two octaves'}
  const far=Math.abs(n),words=names[far]??(far>12?'an octave and '+(names[far-12]??far-12+' half tones'):far+' half tones')
  return n?(n>0?'Up ':'Down ')+words:names[0]
}
function lifted(to:number,low:number,most=Infinity){while(to<low&&to+12<=most)to+=12;return to}
const nearShift=(n:number)=>((n+7)%12+12)%12-7
// Octave range (Music): the struck notes over one or two more octaves. Those under middle C sound an octave
// lower, and at Two those from the C above it an octave higher. Every note keeps its name and its place in
// the order from low to high, so chords, phrases and own notes hold. A piece is played as written.
export const octaveRanges=['As written','One octave wider','Two octaves wider'] as const
const widened=(s:Score,midi:number)=>!s.octaveRange||s.piece?midi:midi<60?Math.max(21,midi-12):s.octaveRange>1&&midi>=72?Math.min(108,midi+12):midi
export function heard(s:Score,midi:number,bass=false){
  if(!bass)midi=widened(s,midi)
  const n=s.transpose??0
  return !n?midi:bass?lifted(midi+nearShift(n),Math.min(28,midi)):Math.min(108,lifted(midi+n,s.piece?21:36,midi))
}
// The key a scene sounds in, and the change that takes it to another. Where the scale gives every note that is a new
// home note. Written notes and chords (a piece, a tune, edited chords) stay where they are written, so there the whole
// scene moves instead, by the nearest way, as Transpose does.
export const heardKey=(s:Score)=>(((s.root+(s.transpose??0))%12)+12)%12
export function toKey(s:Score,key:number):Partial<Score>{
  const now=s.transpose??0
  if(!s.piece&&!Object.keys(s.voicings??{}).length)return {root:(((key-now)%12)+12)%12}
  const up=(key-heardKey(s)+12)%12,to=[up,up-12].map(d=>now+d).filter(n=>Math.abs(n)<=24).sort((a,b)=>Math.abs(a-now)-Math.abs(b-now)||Math.abs(a)-Math.abs(b))[0]
  return {transpose:to||undefined}
}
export function heardBed<T extends {bass:number;pad:number[]}>(s:Score,chord:T):T{
  const n=nearShift(s.transpose??0)
  return n?{...chord,bass:lifted(chord.bass+n,Math.min(28,chord.bass)),pad:chord.pad.map(m=>lifted(m+n,Math.min(41,m)))}:chord
}
export function chordAt(s:Score,b:number){
  const seq=s.progression?.length?s.progression:[0]
  const {index,position,start,end}=chordWindow(s,b)
  const slot=index%seq.length
  const custom=s.progression?.length?s.voicings?.[slot]:undefined
  const degree=seq[slot]
  const scale=scales[s.scale]
  const pitch=(n:number)=>scale[n%scale.length]+12*Math.floor(n/scale.length)
  const root=custom?.root??(s.root+pitch(degree) )
  const quality=pitch(degree+2)-pitch(degree)
  const fifth=pitch(degree+4)-pitch(degree)
  const name=custom?voicingName(custom):keys[root%12]+(fifth===6?'dim':quality===3?'m':quality===4?'':'sus')
  const bass=31+((custom?.bass??root)+5)%12+12*(s.bassOctave??0)+(s.bassOffset??0)
  if(custom)return {index,degree,name,bass,pad:custom.tones.map(t=>48+root+t),position,start,end,custom}
  const pad=[0,2,4,6].map(n=>48+((s.root+pitch(degree+n)+12)%12)).sort((a,b)=>a-b)
  pad[1]+=12
  return {index,degree,name,bass,pad,position,start,end,custom}
}
// Scale follows chord: a custom chord's own scale, in semitones over its root.
// Major (Ionian) for a chord with a major third, Minor (Aeolian) for one with
// only a minor third; each chord tone outside it takes the place of the scale
// note in its role (ninth, third, fourth, fifth, sixth, seventh), the third,
// fifth and seventh first. Every Harmony walk chord (triads, maj7, m7, maj9,
// m9) fits Major or Minor as it is.
export function chordMode(v:Voicing){
  const pcs=new Set(v.tones.map(t=>((t%12)+12)%12)),seventh=pcs.has(10)||pcs.has(11)
  const out=[...(pcs.has(3)&&!pcs.has(4)?scales.Minor:scales.Major)],set=new Set<number>()
  const role=(x:number)=>x<=2?1:x<=4?2:x===5?3:x===6?(seventh?3:4):x===7?4:x===8?(seventh?5:4):x===9?5:6
  const first=(x:number)=>[3,4].includes(x)?0:[6,7,8].includes(x)?1:[10,11].includes(x)?2:3
  for(const x of [...pcs].filter(x=>x).sort((a,b)=>first(a)-first(b)||a-b)){
    if(out.includes(x)){set.add(out.indexOf(x));continue}
    if(set.has(role(x)))continue
    out[role(x)]=x;set.add(role(x))
  }
  return out.sort((a,b)=>a-b)
}
// A blank suffix marks an edited chord with '*', unless it is simply a major triad.
export function voicingName(v:Voicing){
  const classes=[...new Set(v.tones.map(t=>(t%12+12)%12))].sort((a,b)=>a-b).join()
  return keys[v.root%12]+(v.label||(classes==='0,4,7'?'':' *'))
}
export function voicedPitch(octave:number,v:Voicing,n:number){
  const len=v.tones.length,span=Math.max(1,Math.floor((Math.max(...v.tones)-Math.min(...v.tones))/12)+1)
  return 12*(octave+1)+v.root+v.tones[(n%len+len)%len]+12*span*Math.floor(n/len)
}
// A scene with a sweep order (v5, presets with voice groups) changes chord
// on strikes: a strike that lands on the change plays the new chord, even
// where rounding (or a starting angle stored to a millionth of a degree)
// puts its beat a hair before it: within a millionth of a beat.
export function harmonyBeat(s:Score,beat:number){return s.sweepOrder||s.chordRuns?beat+1e-6:beat}
// Unfold's level scales the loudness of what plays. At 0 the part is away and never struck, so a
// tap on it (Player.audition) sounds in full. A shape played in another scene's harmony is given that scene's beat.
export function note(s:Score,i:number,k:number,beat=0,harmony:Score=s){
  const hit=noteOf(s,i,k,beat,harmony),level=s.unfold?unfoldLevel(s,i,beat,harmony!==s):1
  return level&&level<1?{...hit,velocity:hit.velocity*level}:hit
}
function noteOf(s:Score,i:number,k:number,beat:number,harmony:Score):{midi:number;velocity:number;gate:number;rogue:boolean;damp?:number;open?:boolean} {
  if(s.conversation)return talkNote(s,i,k)
  if(s.harmonograph)return penNote(s,i,k)
  if(s.piece)return pieceNote(s,i,k,beat,playbackBpm(s))
  if(s.ensemble){
    const p=s.ensemble,scale=scales[s.scale],len=scale.length
    // Let the selected strike resolve the old chord or introduce the next one.
    const chord=chordAt(harmony,Math.max(0,beat-(harmony===s&&p.clock==='Strike'&&p.strikePitch!=='Incoming'&&i===conductor(p)?1e-6:harmony.chordRuns?-1e-6:0)))
    const n=motifDegree(p,i,len),degree=n+chord.degree
    const midi=chord.custom?voicedPitch(s.octave,chord.custom,n):12*(s.octave+1)+s.root+scale[degree%len]+12*Math.floor(degree/len)
    return {midi:Math.max(24,Math.min(108,midi)),velocity:i%p.notes===0?.86:.7,gate:1,rogue:false}
  }
  // A sweep order without a voice ladder: voice i plays the composed pitch of
  // the melody voice at its place by speed (sweepRank); steps stay its own.
  const melody=s.sweepOrder&&!s.ladder?shapedVoices(s):undefined,src=melody?melody[sweepRank(s,melody,i)]??i:i
  const d=s.layers[src].degree, scale=scales[s.scale], len=scale.length
  const noise=(j:number)=>randomAt(s.seed,k*139+i*23+j)
  const shape=s.melodyShape&&s.melodyShape!=='As composed'
  if(s.layers[i].written&&!shape){
    const step=stepAt(s,i,k),n=s.layers[i].degree+(step?.pitch??0),of=((n%len)+len)%len
    return {midi:Math.max(24,Math.min(108,12*(s.octave+1)+s.root+scale[of]+12*Math.floor(n/len))),velocity:.72*(step?.velocity??100)/100,gate:(step?.gate??100)/100,rogue:false}
  }
  // A Melody shape replaces the pitch of melody voices only; the rest of
  // this function is the original As composed path.
  const shaped=shape?shapedPitch(s,i,beat,harmony):undefined
  if(shaped!==undefined){
    const step=stepAt(s,i,k)
    return {midi:shaped,velocity:(.67+noise(5)*(.1+s.chaos*.002))*(step?.velocity??100)/100*(step?.accent?1.35:1),gate:(step?.gate??100)/100,rogue:false}
  }
  let degree=randomAt(s.seed,src+17)<s.harmony/100? [0,2,4,6,7,9,11,13,14,16,18,20][d]:d
  const base=degree
  if(s.mode==='Rise') degree+=k%4
  if(s.mode==='Fall') degree+=3-k%4
  if(s.mode==='Bounce') degree+=Math.abs(k%6-3)
  if(s.mode==='Wander') degree+=Math.floor(noise(1)*5)-2
  if(noise(2)<s.chaos/100) degree+=Math.floor(noise(3)*5)-2
  const step=stepAt(s,i,k)
  degree+=step?.pitch??0
  const moved=degree-base
  const at=harmonyBeat(s,beat)
  const chord=harmony.progression?.length?chordAt(harmony,at):undefined
  if(chord&&!chord.custom)degree+=chord.degree
  const rogue=noise(4)<s.chaos*.0014*(1-s.harmony/100)
  const l=s.layers[i],role=l.role
  const velocity=(.67+noise(5)*(.1+s.chaos*.002))*(step?.velocity??100)/100*(step?.accent?1.35:1)*swell(s,beat)
  // A Chord root voice strikes the sustained bass's note: the chord's root (or
  // slash bass) at Bass octave and Bass tuning.
  if(role==='Bass'&&l.bassNote){
    return {midi:bassPitch(s,chordAt(harmony,at).bass+(l.bassInterval??0)),velocity:velocity*bassLevel(s,i,beat),gate:(step?.gate??100)/100,rogue:false}
  }
  const interval=role==='Bass'?(l.bassInterval??(s.octave>1?-12:0)):0
  // Scale follows chord: the composed degrees read the chord's own scale on
  // its root, placed within a tritone of the key so the register holds.
  const own=harmony.scaleFollowsChord&&chord?.custom?chordMode(chord.custom):undefined
  const pitch=s.ladder?ladderPitch(harmony,chordAt(harmony,at),s.ladder,s.octave,ladderRank(s,i)+d+moved):
    own&&chord?.custom?12*(s.octave+1)+s.root+((chord.custom.root-s.root+18)%12-6)+own[(degree%7+7)%7]+12*Math.floor(degree/7):
    chord?.custom?voicedPitch(s.octave,chord.custom,degree):12*(s.octave+1)+s.root+scale[(degree%len+len)%len]+12*Math.floor(degree/len)
  const midi=pitch+interval+Number(rogue)
  if(role==='Bass'&&(s.bassVoiceOctave||l.bassDynamics))return {midi:s.bassVoiceOctave?bassPitch(s,midi):Math.max(24,Math.min(108,midi)),velocity:velocity*bassLevel(s,i,beat),gate:(step?.gate??100)/100,rogue}
  return {midi:Math.max(24,Math.min(108,midi)),velocity,gate:(step?.gate??100)/100,rogue}
}
// A Bass voice's pitch moved by the Bass voice octave, folded up by octaves
// to stay at or above A0.
export function bassPitch(s:Score,midi:number){
  let m=midi+12*(s.bassVoiceOctave??0)
  while(m<bassFloor)m+=12
  return Math.min(108,m)
}
// Bass dynamics: a gain of at most 1 on Steady's velocity, so a Bass voice is
// never louder than before and the limiter targets hold. Read from the beat
// alone, so a seek hears what playback does.
// - Cycle arc: softest (0.55) just after the voices meet, swelling (raised
//   cosine) to full at their next return (returnBeats: full alignment, or the
//   arms' return); the strike on the return itself is full. Without an exact
//   return (free timing), the cycle.
// - Meetings: full when every melody voice is back (a multiple of the return),
//   else 0.6 rising to 0.9 with the largest set of melody voices at one phase
//   (within a millionth of a turn) as the strike sounds: alone 0.6.
export function bassLevel(s:Score,i:number,beat:number){
  const mode=s.layers[i]?.bassDynamics
  if(!mode)return 1
  const B=cycleBeats(s),period=returnBeats(s,beat)||B,local=since(s,beat)
  let u=(local-Math.floor(local/period+1e-9)*period)/period
  if(mode==='Cycle arc'){
    if(u<1e-6)u=1
    return .55+.45*(1-Math.cos(Math.PI*u))/2
  }
  if(u<1e-6||u>1-1e-6)return 1
  const p:number[]=[]
  for(let j=0;j<s.count;j++){
    const r=s.layers[j].role
    if(r==='Bass'||r==='Drum')continue
    const x=phase(s,j,beat)
    p.push(x-Math.floor(x))
  }
  if(p.length<2)return 1
  p.sort((a,b)=>a-b)
  let most=1
  for(let a=0,b=0;b<p.length;b++){
    while(p[b]-p[a]>1e-6)a++
    most=Math.max(most,b-a+1)
  }
  // Phases either side of a whole turn are one set.
  let wrap=0
  for(const x of p)if(x<1e-6||x>1-1e-6)wrap++
  most=Math.max(most,wrap)
  return .6+.3*Math.sqrt((most-1)/(p.length-1))
}
// Sweep events (Discovery v4, s.sweeps = d): every voice lines up in phase d
// times a cycle, 2d on swinging views, and the strikes that follow run voice
// by voice. Strikes near an event swell gently, up to a quarter louder, over
// about the time the sweep stays in order; full reunions (every d-th event)
// do not, so the meeting of every voice is never the loudest moment.
// A sweep stays in order for about (gap between events) ÷ (voices − 1) of
// its largest wave.
function sweepWidth(s:Score){
  const waves=s.ladderGroups?.filter(g=>g.kind!=='spread').map(g=>g.size)
  return waves?.length?Math.max(...waves):s.count
}
export function swell(s:Score,beat:number){
  const width=sweepWidth(s)
  if(!s.sweeps||!s.seconds||width<2)return 1
  const events=s.sweeps*(s.view==='Pendulums'||s.view==='Strings'?2:1)
  const gap=s.seconds*s.bpm/60/events,j=Math.round(beat/gap)
  if(j%s.sweeps===0)return 1
  const near=Math.max(0,1-Math.abs(beat-j*gap)/(gap/(width-1)))
  return 1+.25*near*near
}
// Voice ladder (Discovery v3). Voice i takes rung i of a ladder of distinct
// pitches built for s.ladder voices: slow voices low, fast voices high, no two
// voices on one note. Each chord fills the same register template with its own
// tones (wide and plain in the bass: its note, fifth and from E2 a third or sixth; chord tones below middle C, then chord
// tones plus the scale's tensions a whole step clear of them; no two
// neighbours a semitone apart, nor closer than a minor third below C4), so a chord change moves
// every voice to a nearby rung. It is rebuilt from the sounding chord, scale
// and octave, so edits never leave a stale ladder. Mode, chaos, steps and the
// voice's scale degree move a voice along the ladder.
export const ladderFloor=33,ladderCeiling=100
const ladderMemo=new Map<string,{rungs:number[];pool:number[]}>()
// With bed (the sounding pad and bass pitches, for a clean ladder:
// Discovery v4), no rung lies a semitone or a minor ninth from any of them:
// the pad rings under every strike, so a rub against it is heard like one
// between voices. Pitch classes alone cannot see that (a maj7 pad holds both
// B and C).
export function ladderTones(pcs:number[],bass:number,root:number,scalePcs:number[],bed?:number[]){
  const m=(n:number)=>((n%12)+12)%12
  const chord=new Set(pcs.map(m)),b=m(bass),r=m(root)
  // Tensions only a whole step or more from every chord tone.
  const near=(pc:number)=>[...chord].some(c=>m(pc-c)===1||m(c-pc)===1)
  const fifth=m(b+7),scaled=scalePcs.map(m)
  // A pedal's own fifth rings true under the chord when the scale has it.
  const low=new Set([b,...(chord.has(fifth)||scaled.includes(fifth)?[fifth]:[]),...(r!==b&&[3,4,7,8,9].includes(m(r-b))?[r]:[])])
  // From E2 a third or sixth over the bass may join, or a chord's own
  // diminished fifth when it has no perfect one.
  const colour=new Set([...chord].filter(pc=>[3,4,8,9,...(low.has(fifth)?[]:[6])].includes(m(pc-b))))
  const middle=new Set([b,...[...chord].filter(pc=>![1,6,11].includes(m(pc-b)))])
  const high=new Set([...chord,...scaled.filter(pc=>!chord.has(pc)&&!near(pc))])
  const pool:number[]=[]
  // Nothing sounds under the bass note itself.
  const rubs=(n:number)=>!!bed?.some(x=>Math.abs(n-x)===1||Math.abs(n-x)===13)
  for(let n=28+m(b-28);n<=108;n++)
    if((n<48?low.has(n%12)||n>=40&&colour.has(n%12):(n<55?middle:high).has(n%12))&&!rubs(n))pool.push(n)
  // Neighbours never rub: no semitones anywhere, nothing closer than a minor
  // third below middle C, and wider still in the bass. Where two notes clash
  // the less essential one goes: tension, then other chord tones, then third
  // and fifth, then the root, keeping the bass note longest; the bass zone
  // under C3 keeps its notes.
  const rank=(n:number)=>{
    const pc=m(n)
    return (n<48?10:0)+(pc===b?5:pc===r?4:!chord.has(pc)?1:[3,4,7].includes(m(pc-r))?3:2)
  }
  const clash=(lo:number,hi:number)=>hi-lo<2||lo<60&&hi-lo<3||lo<43&&hi-lo<5
  for(let x=1;x<pool.length;){
    if(!clash(pool[x-1],pool[x])){x++;continue}
    pool.splice(rank(pool[x])>rank(pool[x-1])?x-1:x,1)
    x=Math.max(1,x-1)
  }
  // A clean ladder (with bed) also holds no minor ninth between any two
  // rungs, and no pair within an octave below its low interval limit or
  // rougher than an open third in the middle register, so the full reunion
  // and every partial meeting stay clear.
  if(bed)for(let changed=true;changed;){
    changed=false
    for(let x=0;x<pool.length&&!changed;x++)for(let y=x+1;y<pool.length&&pool[y]-pool[x]<=13;y++){
      const gap=pool[y]-pool[x]
      if(gap===13||gap<12&&pool[x]<Math.max(lowIntervalLimits[gap],roughLimits[gap])){
        pool.splice(rank(pool[y])>rank(pool[x])?x:y,1)
        changed=true;break
      }
    }
  }
  return pool
}
// The lowest a lower note may sit before an interval turns to mud, as taught
// in arranging texts (MIDI of the lower note; index = semitones). The
// musicality checker grades coincidences against the same table.
export const lowIntervalLimits=[0,52,51,48,46,46,47,34,43,41,41,41]
// The lowest lower note at which each interval is no rougher than 0.6 (about
// a minor third at A3), by the checker's dyadRoughness. Written out as whole
// numbers so the ladder never depends on floating-point detail; a test in
// musicality.test.mjs derives it again from dyadRoughness.
export const roughLimits=[0,95,64,58,56,49,54,20,51,41,46,20]
// Choose k ascending pool notes nearest their targets (dynamic programming).
function nearestNotes(pool:number[],k:number,target:(i:number)=>number){
  const M=pool.length
  let cost=pool.map(p=>Math.abs(p-target(0)))
  const from:number[][]=[]
  for(let i=1;i<k;i++){
    const next=new Array(M).fill(Infinity),back=new Array(M).fill(-1)
    let best=Infinity,at=-1
    for(let j=0;j<M;j++){
      if(j>0&&cost[j-1]<best){best=cost[j-1];at=j-1}
      if(at>=0){next[j]=best+Math.abs(pool[j]-target(i));back[j]=at}
    }
    cost=next;from.push(back)
  }
  let j=0
  for(let x=1;x<M;x++)if(cost[x]<cost[j])j=x
  const rungs=[pool[j]]
  for(let i=k-2;i>=0;i--){j=from[i][j];rungs.unshift(pool[j])}
  return rungs
}
export function ladderRungs(pcs:number[],bass:number,root:number,scalePcs:number[],size:number,octave=3,bed?:number[]){
  const key=[pcs.map(p=>p%12).sort((a,b)=>a-b),bass%12,root%12,scalePcs,size,octave,bed?[...bed].sort((a,b)=>a-b).join(' '):''].join('|')
  const hit=ladderMemo.get(key)
  if(hit)return hit
  const pool=ladderTones(pcs,bass,root,scalePcs,bed),n=Math.max(1,Math.min(size,pool.length))
  const lift=12*(octave-3)
  // Rungs widen toward the bass the way the pool does.
  const rungs=nearestNotes(pool,n,i=>lift+ladderFloor+(ladderCeiling-ladderFloor)*(n>1?(i/(n-1))**.7:0))
  const result={rungs,pool}
  if(ladderMemo.size>400)ladderMemo.clear()
  ladderMemo.set(key,result)
  return result
}
// Voice groups on a clean ladder (Discovery v4, and presets with more voices
// than one clean ladder holds in a pleasant register). Groups take lanes in
// order. Each picks its notes from the clean pool between floor and top:
// spread (widening toward the bass, as the ladder does), steps (consecutive
// pool notes from the floor up: whole steps and minor thirds) or chord
// (consecutive chord tones from the floor up: an arpeggio). With above, a
// group starts over the highest note of the groups before it. A group short
// of notes gets fewer rungs; generators check that every chord fills them.
export interface LadderGroup {size:number;floor:number;top:number;kind:'spread'|'steps'|'chord';above?:boolean;copy?:boolean;level?:number}
export const ladderGroupKinds=['spread','steps','chord'] as const
const groupMemo=new Map<string,number[][]>()
export function groupRungs(pool:number[],chordPcs:number[],groups:LadderGroup[]){
  const key=pool.join(' ')+'|'+chordPcs.join(' ')+'|'+JSON.stringify(groups)
  const hit=groupMemo.get(key)
  if(hit)return hit
  const chord=new Set(chordPcs.map(p=>((p%12)+12)%12))
  let below=-Infinity
  const out=groups.map(g=>{
    const notes=pool.filter(p=>p>=g.floor&&p<=g.top&&(!g.above||p>below)&&(g.kind!=='chord'||chord.has(p%12)))
    const k=Math.min(g.size,notes.length)
    const lo=notes[0]??g.floor
    const rungs=g.kind==='spread'?(k>0?nearestNotes(notes,k,i=>lo+(g.top-lo)*(k>1?(i/(k-1))**.7:0)):[]):notes.slice(0,k)
    if(rungs.length)below=Math.max(below,rungs[rungs.length-1])
    return rungs
  })
  if(groupMemo.size>400)groupMemo.clear()
  groupMemo.set(key,out)
  return out
}
// The group a lane belongs to, and its place in the group.
export function laneGroup(groups:LadderGroup[],lane:number){
  let from=0
  for(let g=0;g<groups.length;g++){
    if(lane<from+groups[g].size)return {group:g,index:lane-from}
    from+=groups[g].size
  }
  return {group:groups.length-1,index:lane-from+groups[groups.length-1].size}
}
// Past baseVoices voices a voice ladder without voice groups repeats: the
// voices beyond the ladder take its melody rungs again (Bass-role lanes at its
// foot are not copied), one copy per group, as copies of a pattern do. Up to
// baseVoices voices every lane keeps its own rung as before.
export function ladderLane(s:Score,i:number){
  const size=s.ladder??0
  if(s.count<=baseVoices||i<size||size<2||s.cleanLadder&&s.ladderGroups?.length)return {lane:i,group:0}
  let b=0
  while(b<size-1&&s.layers[b]?.role==='Bass')b++
  const span=size-b,j=i-size
  return {lane:b+j%span,group:1+Math.floor(j/span)}
}
// The rung a voice takes in its lane's group. With a sweep order the
// group's melody voices (Bass voices keep their lanes: the slowest is the
// floor of the harmony) take its notes by speed (turns a cycle; Multiplier
// and Drift never move a note): Rising gives the fastest the group's lowest
// note, Falling its highest; equal speeds keep lane order. Only pitch moves:
// timing never reads it.
export function ladderRank(s:Score,i:number){
  const lane=ladderLane(s,i).lane,groups=s.ladderGroups
  if(!s.sweepOrder||!s.cleanLadder||!groups?.length||s.layers[i]?.role==='Bass')return lane
  const {group,index}=laneGroup(groups,lane),from=lane-index
  // Every lane of the group, shown or not, so hiding voices (Density, a
  // lower count) never moves a pitch.
  const end=Math.min(s.layers.length,group===groups.length-1?Math.max(s.count,from+groups[group].size):from+groups[group].size)
  const mine=turns(s,i),up=s.sweepOrder==='Rising'
  let k=0
  for(let j=from;j<end;j++){
    if(j===i||s.layers[j]?.role==='Bass')continue
    const r=turns(s,j)
    if(up?r>mine:r<mine)k++
    else if(r===mine&&j<i)k++
  }
  // Bass voices of a mixed group keep the lanes at its foot. A Chord root
  // voice plays outside the ladder, so it takes no rung.
  for(let j=from;j<end;j++)if(s.layers[j]?.role==='Bass'&&!s.layers[j].bassNote)k++
  return from+k
}
// A sweep order on a scene without a voice ladder (built-in presets composed
// low to high by voice): its melody voices (voices, in voice order) are one
// group, or runs of size voices past baseVoices shaped voices, and take the
// group's pitches by speed as ladderRank does: the place in voices whose
// pitch voice i plays. Only pitch moves: timing never reads it.
export function sweepRank(s:Score,voices:number[],i:number,size=voices.length){
  const at=voices.indexOf(i)
  if(!s.sweepOrder||s.ladder||at<0)return at
  const from=at-at%size,end=Math.min(voices.length,from+size),mine=turns(s,i),up=s.sweepOrder==='Rising'
  let k=0
  for(let j=from;j<end;j++){
    const v=voices[j],r=turns(s,v)
    if(v!==i&&(up?r>mine:r<mine)||r===mine&&v<i)k++
  }
  return from+k
}
export function ladderPitch(s:Score,chord:ReturnType<typeof chordAt>,size:number,octave:number,rank:number){
  const scale=scales[s.scale]
  const root=chord.custom?.root??s.root+scale[chord.degree%scale.length]
  const bed=s.cleanLadder?[chord.bass,...chord.pad]:undefined
  // Scale follows chord: tensions come from the chord's own scale.
  const scalePcs=s.scaleFollowsChord&&chord.custom?chordMode(chord.custom).map(x=>(chord.custom!.root+x)%12):scale.map(x=>(s.root+x)%12)
  if(bed&&s.ladderGroups?.length){
    const pool=ladderTones(chord.pad.map(p=>p%12),chord.bass,root,scalePcs,bed)
    const rungs=groupRungs(pool,chord.pad,s.ladderGroups),{group,index}=laneGroup(s.ladderGroups,Math.max(0,rank))
    const own=rungs[group]
    if(own.length)return own[Math.max(0,Math.min(own.length-1,index))]
  }
  const {rungs,pool}=ladderRungs(chord.pad.map(p=>p%12),chord.bass,root,scalePcs,size,octave,bed)
  if(rank>=0&&rank<rungs.length)return rungs[rank]
  const edge=pool.indexOf(rank<0?rungs[0]:rungs[rungs.length-1])
  return pool[Math.max(0,Math.min(pool.length-1,edge+(rank<0?rank:rank-rungs.length+1)))]
}
export function timeLabel(sec:number) {
  const t=Math.max(0,Math.ceil(sec))
  const parts=[Math.floor(t/60)%60,t%60]
  if(t>=3600)parts.unshift(Math.floor(t/3600))
  return parts.map(n=>String(n).padStart(2,'0')).join(':')
}
// Pieces (docs/plans/pieces.md): slow piano music, each after a public-domain work.
// The scene takes the work's key, tempo and chords (one custom chord a slot, so the
// soft pad and the variation voices follow its harmony); its own bass plays the
// bass, so the sustained bass is off.
export function pieceSetting(name:string,work:string,piece:Partial<Piece>,changes:Partial<Score>):Score{
  const w=pieceWork(work)!
  return preset(name,{bpm:w.bpm,root:w.key,scale:w.scale,octave:3,sound:'Felt Piano',chaos:0,harmony:100,palette:'Dusk',
    ...pieceHarmony(workScore(work)),chordSpan:1,bass:0,pad:14,bassSound:'Bowed bass',
    attack:4,release:2600,space:62,delay:8,echoTime:700,feedback:18,tone:3600,ambienceLevel:60,effectsLevel:58,
    reflections:20,roomSize:110,trail:60,glow:58,links:0,stars:26,cueSeconds:1.5,currentDepth:16,currentPeriod:90,
    ...changes,piece:{...pieceDefaults,work,...piece}})
}
// Ground in G Minor: after Handel's Passacaglia, its descending-fifths ground slowed
// to a chord a bar (42 s a statement). The first statement is the ground alone; then
// three voices enter one by one, 4, 3 and 2 notes every
// two bars, a chord tone each per chord, and thin out again: a breath of variations.
function groundInGMinorScene():Score{
  return pieceSetting('Ground in G Minor','ground-g-minor',{voices:3,rhythm:'Gentle',low:62,high:86,seed:1},{palette:'Ember'})
}
// Broken Chords in C: after Bach's Prelude in C, its first eight bars as a ground in
// the prelude's own figure, slowed to 40 BPM, with two slow descant voices above it.
function brokenChordsScene():Score{
  return pieceSetting('Broken Chords in C','broken-chords-c',{voices:2,rhythm:'Long notes',low:74,high:93,seed:3},{palette:'Glacier'})
}
// Prelude in C: bars 1–19 of the same figure as recalled, played as written at 44 BPM
// on the Lake, then again. To be checked against an edition (pieces.md).
function preludeInCScene():Score{
  return pieceSetting('Prelude in C','prelude-c',{voices:0,path:'Play',seed:1},{palette:'Dusk'})
}
// ---------------------------------------------------------------- Christmas (docs/compositions/christmas.md)
// A tune as a music box: a voice for each of its notes, all turning together once through the tune, each
// striking where its note falls, so the strike points round the rings are the tune written out. A voice
// holds eight points; a note heard more often gets another in a second group. bend: each ring, points and
// all, is turned this much further than the one inside it, so the voices stand in an arm, not a bar.
function musicBox(s:Score,text:string,sound:Instrument,volume:number,own:Partial<Layer>&{turns:number},move=0,bend=0):Score{
  const list=readTune(text),length=list.at(-1)![0]+list.at(-1)![1],at=new Map<number,number[]>()
  for(const [b,,midi] of list)at.set(midi,[...at.get(midi)??[],b])
  let ring=0
  for(let from=0;;from+=8){
    const notes=[...at].filter(([,b])=>b.length>from).sort((x,y)=>x[0]-y[0])
    if(!notes.length)return s
    writtenVoices(s,notes.map(([midi,b])=>{
      const turned=((ring++*bend)%360+360)%360
      return {...own,midi,phase:turned,markers:b.slice(from,from+8).map(x=>+((100*x/length+turned/3.6)%100).toFixed(6)),sound,volume}
    }),move)
  }
}
// Voices on written notes, low to high: a voice group of its own. move: scale steps up.
function writtenVoices(s:Score,list:(Partial<Layer>&{midi:number})[],move=0){
  s.ladderGroups!.push({size:list.length,floor:Math.round(list[0].midi+12*move/7),top:96,kind:'steps'})
  const scale=scales[s.scale],base=12*(s.octave+1)+s.root
  list.forEach(({midi,...own},j)=>{
    const i=s.count++,n=midi-base,up=scale.indexOf(((n%12)+12)%12)+scale.length*Math.floor(n/12)+move,degree=Math.max(0,Math.min(11,up))
    Object.assign(s.layers[i]??=defaultLayer(i),{pan:Math.round(44*Math.sin(j*2.39996))},own,{degree,written:true},
      degree===up?{}:{steps:(own.steps??[{}]).map(v=>({...v,pitch:up-degree}))})
  })
  s.ladder=s.count
}
// Chords for a scene with a written tune: the bass, then the pad's own notes (MIDI), left open where the tune would rub them.
function openChords(...list:[root:number,label:string,pad:number[],bass?:number][]):Partial<Score>{
  return {progression:list.map(()=>0),chordSpan:1/list.length,voicings:Object.fromEntries(list.map(([root,label,pad,bass],n)=>[n,{root,label,tones:pad.map(m=>m-48-root),...bass===undefined?{}:{bass}}]))}
}
// Silent Night: the carol as a ground (carols.ts), its snow in eights and fives, growing from the tune alone and back over five rounds, on Snowfall.
function silentNight():Score{
  return pieceSetting('Silent Night','silent-night',{voices:3,rhythm:'Fives',low:74,high:89,seed:4,view:'Snowfall',rounds:'Grow and return',
    parts:{0:{sound:'Low Strings',volume:62},1:{sound:'Celesta',volume:46,pan:0},2:{sound:'Grand Piano',volume:70,pan:0},3:{sound:'Harp'},4:{sound:'Glass Bell'},5:{sound:'Vibraphone'}}},{palette:'Dusk'})
}
// Greensleeves: the tune as a ground (carols.ts), a harp four and then five to its six, on Seeds.
function greensleeves():Score{
  return pieceSetting('Greensleeves','greensleeves',{voices:2,rhythm:'Long notes',low:71,high:88,seed:2,view:'Seeds',
    parts:{0:{sound:'Low Strings'},1:{sound:'Harp',volume:60},2:{sound:'Felt Piano',volume:72,pan:0},3:{sound:'Glass Bell'},4:{sound:'Vibraphone'}}},{palette:'Circuits'})
}
// Shchedryk, on Pendulums: the four-note figure is two against three, the top note at both passes of the middle (point 0),
// the lower two once each at the end of their swing (point 25). Five sets of three, all home every 192 s.
function shchedryk():Score{
  const s=orreryPiece('Shchedryk',{view:'Pendulums',trigger:'Custom',markers:[25],count:1,seconds:192,root:7,scale:'Minor',sound:'Glass Bell',palette:'Aurora',
    resonance:50,stars:30,...openChords([7,'m',[55,62,67]],[5,'6/9',[53,60,67]],[3,'maj7',[51,55,62]],[0,'m9',[55,60,62]])},[bass(1)])
  Object.assign(s.layers[0],{turns:4,phase:90})
  const cell=(top:number,turns:number,sound:Instrument,volume:number)=>writtenVoices(s,[
    {midi:top-3,turns,phase:210,sound,volume},{midi:top-1,turns,phase:330,sound,volume},{midi:top,turns,phase:0,markers:[0],sound,volume}])
  cell(58,12,'Harp',44);cell(63,9,'Vibraphone',42);cell(70,64,'Glass Bell',48);cell(75,15,'Celesta',38);cell(82,28,'Celesta',32)
  return s
}
// Veni Emmanuel, on Orbits: two choirs, each a music box, on 8 and 7 turns: a canon that parts and closes every 8 minutes.
function veniEmmanuel():Score{
  const s=orreryPiece('Veni Emmanuel',{view:'Orbits',trigger:'Custom',markers:[0],count:1,seconds:480,root:2,scale:'Minor',octave:4,sound:'Felt Piano',palette:'Ember',
    bassSound:'Pipe organ',resonance:50,stars:20,...openChords([2,'m',[50,57,62]],[0,'sus2',[50,55,60]],[10,'add9',[50,60,65]],[5,'sus2',[53,55,60]],[7,'7sus',[50,53,60]],[2,'m',[50,53,62]],[10,'6',[50,55,65]],[9,'7sus',[50,55,57]])},[bass(1)])
  Object.assign(s.layers[0],{turns:8,sound:'Drawbar Organ'})
  musicBox(s,tunes.veni,'Low Strings',44,{turns:8},-7,15)
  musicBox(s,tunes.veni,'Vibraphone',42,{turns:7},0,-15)
  return waves(s,[[17,16,15,14,13,12],'Glass Bell',34,76])
}
// In the Bleak Midwinter, on Plate: the tune on 5 turns, heard alone on the first and in sixths on the fourth (steps rest the others), among nine bells.
function bleakMidwinter():Score{
  const rest={rest:true}
  const s=orreryPiece('In the Bleak Midwinter',{view:'Plate',trigger:'Custom',markers:[0],count:1,seconds:240,root:5,sound:'Glass Bell',palette:'Glacier',
    resonance:55,stars:30,...openChords([5,'6/9',[53,55,60,62]],[10,'maj9',[50,53,60]],[7,'m11',[50,53,58,60]],[2,'m7',[53,57,60]],[0,'9sus',[50,53,58]])},[bass(1)])
  musicBox(s,tunes.cranham,'Harp',38,{turns:5,steps:[rest,rest,rest,{},rest]},-5)
  musicBox(s,tunes.cranham,'Felt Piano',50,{turns:5,steps:[{},rest,rest,{},rest]})
  return waves(s,[[32,31,29,28,26,25,23,22,20],['Celesta','Glass Bell'],36,72])
}
// Star over Bethlehem, on Orrery: the star (Singing Bowl) and the conductor turn once a cycle and strike at six stations, a chord each.
function starOverBethlehem():Score{
  const s=orreryPiece('Star over Bethlehem',{trigger:'Custom',markers:[0],count:1,seconds:288,root:4,sound:'Harp',palette:'Dusk',progression:[0,5,3,1,2,4],chordSpan:1/6,
    resonance:58,stars:60,orrery:{weave:'With the outermost',fade:'Rays only',marks:'Off'}},[bass(1)])
  const stations=[0,1,2,3,4,5].map(n=>+(n*100/6).toFixed(6))
  Object.assign(s.layers[0],{turns:1,markers:stations})
  waves(s,[Array.from({length:12},(_,k)=>31-k),['Harp','Vibraphone','Glass Bell'],46],[[16,15,14,13,1],['Celesta','Celesta','Celesta','Celesta','Singing Bowl'],38,76])
  Object.assign(s.layers[17],{markers:stations,volume:42,pan:0})
  return s
}
