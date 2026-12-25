// New scene: a guided path (Maker.tsx). Six steps of choices build one scene,
// a pure function of (seed, volume, choices): motion, voices and symmetry, how
// they meet, harmony, sounds, colour and light. A choice left out (a skipped
// step) is drawn from the seed, as Shuffle would. The structure comes from
// Discovery v6's builders (steeredV6), so every voice keeps a distinct note in
// its group, rising inside to outside, on whole-number turns; the result is a
// plain scene with no discovery number. Pure: no audio, no DOM.
import {dressV8,steeredV6,steerNotes,progressionBank,moods,settleHarmony,type Mood,type SteerFamily,type V6Steer} from './discovery.ts'
import {paths,homeCamera,type Ensemble} from './ensemble.ts'
import {presets,palettes,laneGroup,randomAt,chordLength,motionKinds,backdropKinds,motionStart,type Geometry,type Instrument,type Score,type Voicing,type bassPatches} from './score.ts'
import {bandOf,everyView,groupBand,type Band} from './kits.ts'
import {swells} from './swell.ts'
import {applyWalk,walkKinds,walkColours,type WalkKind,type WalkColour} from './walk.ts'
import {figureStart,withPoints,turnPoints} from './rhythm.ts'
import {ringFamily,ringFamilies,maxRings,minRings,talkVoice,talkRoot,talkBed,conversationDefaults,type ConversationPart} from './iris.ts'
import {harmonographDefaults,maxPens,penBassPart,penBedPart,type PenPart} from './pendulum.ts'
import {pieceWorks,pieceWork,pieceRegisters,maxPieceVoices,type PiecePart,type PieceScore} from './piece.ts'
import {pieceBaked,pieceSource,pieceVoices} from './pieces.ts'
import {workPatch,scorePatch} from './pieceScene.ts'
import {validateScore} from './library.ts'
import {analyze,secondsPerBeat} from './musicality.ts'

export const makeViews=everyView
// Plate, as Singing Sand sets it: a shorter ring so each figure clears, the
// plate's shimmer in a mid room, and no Links (the sand joins the voices).
// Sounds, Space & depth and the palette chosen later lay over it.
export const plateCalm:Partial<Score>={release:3600,shimmer:30,chorus:10,reflections:24,roomSize:120,links:0,trail:50,glow:44,stars:24}
// The views that come with a drawing or a rhythm of their own, as their built-in scenes set them: no Links over
// the figure, and View rhythm where the view plays one. Strike points chosen later take the rhythm's place.
const played=(figure:Score['figure']):Partial<Score>=>({trigger:'View',figure,links:0})
export const viewCalm:Partial<Record<Geometry,Partial<Score>>>={Plate:plateCalm,Seeds:{seedSpirals:true,links:0},Epicycles:{figureAhead:true,links:0},
  Orrery:{orrery:{weave:'Neighbours',fade:'Rays only'},links:0},Moiré:{links:0},
  Billiards:played({slope:figureStart.slope}),Farey:played({share:figureStart.share}),Ringing:played({method:figureStart.method})}
export const makePaths=paths
export type MakeShape=Geometry|Ensemble['path']|'Iris'|'Rosette'|'Wheel'
export type MakeArrangement='Voices'|'Patterns'|'Conversation'|'Harmonograph'|'Pieces'
export const makeWays=['Variations','As written'] as const
export const makeSymmetries=['Arms','Mirrored','Octaves'] as const
export const makePaces=['Calm','Lively','Long journey'] as const
export const makeSpaces=['Dry','Room','Hall','Shimmer'] as const
export const makeMotions=['Still',...motionKinds] as const
export const makeBackdrops=['Currents',...backdropKinds] as const
export const makeSwells=['Off',...swells] as const
export const makeSteps=['Motion','Voices','Meeting','Harmony','Sounds','Colour'] as const
// The choices each step sets (Skip clears them, so they are drawn). The name is kept.
export const makeStepKeys:(keyof MakeChoices)[][]=[['shape'],['voices','groups','symmetry','rings','piece','way'],['pace','start','points','rhythm'],
  ['key','mood','progression','walk','colour','bassLeads','register'],['melody','bass','pad','space','swell'],['palette','motion','backdrop','chains','shareRings','camera']]
// Instruments by register band (kits.ts), low to high. The bass band takes the bass choice.
export const melodyFamilies:Record<string,Record<Exclude<Band,'bass'>,Instrument>>={
  'Felt keys':{low:'Felt Piano',arp:'Felt Piano',mid:'Celesta',high:'Celesta'},
  Mallets:{low:'Wood Marimba',arp:'Vibraphone',mid:'Wood Marimba',high:'Kalimba'},
  Bells:{low:'Singing Bowl',arp:'Celesta',mid:'Glass Bell',high:'Glass Bell'},
  Harp:{low:'Harp',arp:'Harp',mid:'Harp',high:'Celesta'}
}
// A bass voice's instrument and the sustained bass under it. Append only: the last three are the
// sustained bass family, each over its own bed patch (Breath sub over Sub bass).
export const bassFamilies:Record<string,{voice:Instrument;bed:keyof typeof bassPatches}>={
  'Warm bass':{voice:'Warm Bass',bed:'Sub bass'},'Bowed':{voice:'Warm Bass',bed:'Bowed bass'},
  Organ:{voice:'Soft Pad',bed:'Pipe organ'},'Pure sine':{voice:'Warm Bass',bed:'Pure sine'},
  'Drawbar organ':{voice:'Drawbar Organ',bed:'Drawbar organ'},'Low strings':{voice:'Low Strings',bed:'Low strings'},'Breath sub':{voice:'Breath Sub',bed:'Sub bass'}
}
// The pad: the chord bed's level and the low band's instrument (drones and slow low voices). Off leaves the low band to the melody.
export const padChoices:Record<string,{low?:Instrument;pad:number}>={
  'Soft pad':{low:'Soft Pad',pad:44},'Singing bowl':{low:'Singing Bowl',pad:36},'Felt':{low:'Felt Piano',pad:32},Off:{pad:0}
}
// Space & depth presets (Mix): reverb, delay and the Space & depth dials.
export const spacePresets:Record<typeof makeSpaces[number],Partial<Score>>={
  Dry:{space:22,delay:6,chorus:0,reflections:0,shimmer:0,roomSize:100},
  Room:{space:44,delay:12,chorus:8,reflections:42,roomSize:80,shimmer:0},
  Hall:{space:76,delay:20,chorus:14,reflections:24,roomSize:140,shimmer:0},
  Shimmer:{space:80,delay:18,chorus:18,reflections:16,roomSize:120,shimmer:42}
}
export interface MakeChoices {
  // 1 Motion
  shape?:MakeShape
  // 2 Voices and symmetry: voices (pattern notes, rings, or pens), groups (canons+1 in a Conversation), how copies sit (or the ring family)
  voices?:number;groups?:number;symmetry?:typeof makeSymmetries[number];rings?:typeof ringFamilies[number]
  // 3 How they meet
  pace?:typeof makePaces[number];start?:'Together'|'Apart';points?:number
  // 4 Harmony: key, mood, a progression from the bank or a Harmony walk, a bass that changes the chords
  key?:number;mood?:Mood;progression?:string;walk?:WalkKind;colour?:WalkColour;bassLeads?:boolean
  // Pieces: the piece (2: a built-in work by its id, or a public-domain score with its notes, loaded before it is
  // chosen), whether voices vary it (open: the piece's own way), their rhythm (3) and register (4)
  piece?:{id:string;title?:string;score?:PieceScore};way?:typeof makeWays[number];rhythm?:string;register?:string
  // 5 Sounds
  melody?:string;bass?:string;pad?:string;space?:typeof makeSpaces[number];swell?:typeof makeSwells[number]
  // 6 Colour and light
  palette?:string;motion?:typeof makeMotions[number];backdrop?:typeof makeBackdrops[number];chains?:boolean;shareRings?:boolean;camera?:'2D'|'3D'
  name?:string
}
export function arrangementOf(shape?:MakeShape):MakeArrangement|undefined{
  if(!shape)return
  return shape==='Iris'?'Conversation':shape==='Rosette'?'Harmonograph':shape==='Wheel'?'Pieces':(paths as readonly string[]).includes(shape)?'Patterns':'Voices'
}
// Voices asked of each arrangement: v6's sizes, pattern notes, rings, pens, or variation voices.
export function voiceRange(a:MakeArrangement|undefined):[number,number]{
  return a==='Pieces'?[0,maxPieceVoices]:a==='Harmonograph'?[1,maxPens]:a==='Conversation'?[minRings,maxRings]:a==='Patterns'?[8,36]:steerNotes
}
export const swinging=(v?:string)=>v==='Pendulums'||v==='Strings'
// Why a choice does not apply here, or undefined when it does. The UI shows the reason on the disabled control.
export function unavailableChoice(c:MakeChoices,what:'symmetry'|'Mirrored'|'Octaves'|'start'|'points'|'bassLeads'|'shareRings'|'camera'|'rings'|'pace'|'chains'|'voices'):string|undefined{
  const a=arrangementOf(c.shape)
  if(a==='Pieces')return pieceWhy(c,what)
  if(what==='pace'||what==='chains'||what==='voices')return
  if(what==='rings')return a==='Conversation'?undefined:'Ring family is for Conversation.'
  if(what==='camera')return a==='Patterns'?undefined:'The 3D camera is for Repeating groups.'
  if(a==='Harmonograph')return what==='points'?'A Harmonograph sets its own strikes: each pen strikes where it crosses the centre lines.':'Not used by a Harmonograph.'
  if(a==='Conversation'&&what!=='points'&&what!=='symmetry')return 'Not used by a Conversation.'
  if(a==='Conversation')return 'A Conversation sets its own strikes: rings that agree make the voice.'
  if(a==='Patterns'&&['symmetry','Mirrored','Octaves','start','bassLeads','shareRings'].includes(what))return 'Belongs to Individual voices.'
  if(what==='Mirrored'&&c.shape&&!swinging(c.shape))return 'Mirrored needs Pendulums or Strings; round views already space arms evenly.'
  if((what==='Mirrored'||what==='Octaves'||what==='symmetry')&&(c.groups??2)<2)return 'One group is one wave: choose two or more groups.'
  if(what==='Octaves'&&(c.groups??2)>4)return 'Octave copies fit two to four groups.'
}
// A piece brings its own notes, key, chords and pace.
function pieceWhy(c:MakeChoices,what:string):string|undefined{
  if(what==='voices')return c.way==='As written'?'Variation voices rest while the piece plays as written.':undefined
  if(what==='pace')return 'A piece keeps its own pace. Piece tempo, in Rhythm, changes it.'
  if(what==='points')return 'A piece plays its written notes.'
  return 'Not used by a piece.'
}
// Instrument families that are mostly the bed under them have nothing to play in a piece.
export function unavailableFamily(c:MakeChoices,name:string):string|undefined{
  if(arrangementOf(c.shape)!=='Pieces')return
  if(name==='Bowed'||name==='Organ'||name==='Pure sine')return 'A piece plays its own bass, without the sustained bass that Bowed, Organ and Pure sine need.'
  if(name==='Singing bowl'||name==='Felt')return 'The pad under a piece is the soft pad.'
}

const between=()=>presets.find(p=>p.name==='Between the Words')!
const garden=()=>presets.find(p=>p.name==='Pendulum Garden')!
// The progression entries a mood offers (all, when no mood is chosen).
export const progressionsFor=(mood?:Mood)=>progressionBank.filter(p=>!mood||p.mood===mood).map(p=>p.name)
export {moods,walkKinds,walkColours,ringFamilies}

function structure(seed:number,volume:number,c:MakeChoices):Score|undefined{
  const a=arrangementOf(c.shape)??(randomAt(seed,7)<.25?'Patterns':'Voices')
  const walked=(s:Score)=>{
    const w=applyWalk(s,c.walk!,c.colour??'Triads',undefined,seed)
    return {progression:w.progression!,voicings:Object.values(w.voicings!) as Voicing[]}
  }
  // A chain of arms draws clearest with few of them: nine in one group, unless asked for more.
  const arms=c.shape==='Epicycles',symmetry=a==='Voices'?c.symmetry:undefined,G=c.groups??(arms&&!c.symmetry?1:undefined),wanted=c.voices??(arms?9:undefined)
  const family:SteerFamily|undefined=a==='Patterns'?'Patterns':G===1?'Rotations':symmetry==='Octaves'&&!unavailableChoice(c,'Octaves')?'Octaves':
    symmetry==='Arms'||symmetry==='Mirrored'||G!==undefined&&a==='Voices'?'Rotations':undefined
  const steer:V6Steer={family,arrangement:a==='Patterns'?'Patterns':'Voices',view:a==='Voices'?c.shape as Geometry:undefined,
    path:a==='Patterns'?c.shape as Ensemble['path']:undefined,wanted,groups:symmetry==='Mirrored'?2:G,
    mirror:symmetry==='Mirrored'&&!unavailableChoice(c,'Mirrored')?true:symmetry==='Arms'?false:undefined,
    slowness:a==='Patterns'?undefined:c.pace==='Calm'?3:c.pace==='Lively'?2:c.pace==='Long journey'?4:undefined,
    mood:c.mood,entry:c.progression,key:c.key,harmony:c.walk?walked:undefined}
  // What the chords cannot hold gives way: the group count, then the family, then the size.
  for(const o of [steer,{...steer,groups:undefined},{...steer,groups:undefined,family:a==='Patterns'?'Patterns' as const:undefined},{...steer,groups:undefined,family:undefined,wanted:undefined}]){
    const s=steeredV6(seed,volume,o)
    if(s)return s
  }
}
// A Conversation: Between the Words' sound and pacing, in the chosen key and harmony.
function conversation(seed:number,volume:number,c:MakeChoices):Score{
  const piece=between()
  const pool=progressionBank.filter(p=>c.progression?p.name===c.progression:!c.mood||p.mood===c.mood)
  const entry=pool[Math.floor(randomAt(seed,1)*pool.length)]??progressionBank[0]
  const root=c.key??Math.floor(randomAt(seed,2)*12)
  const s:Score={...structuredClone(piece),name:entry.name,seed,volume,root,scale:entry.mode}
  if(c.walk)Object.assign(s,applyWalk(s,c.walk,c.colour??'Triads',undefined,seed))
  else settleHarmony(s,entry,root)
  const family=c.rings??ringFamilies[Math.floor(randomAt(seed,3)*3)]
  const n=Math.max(minRings,Math.min(maxRings,c.voices??12))
  const rings=ringFamily(family,n)
  // Many rings under several canons say a lot: unless Lively, three rings must agree.
  const canons=Math.max(0,Math.min(4,(c.groups??3)-1)),agree=c.pace!=='Lively'&&rings.length>=13&&canons>=3?3:2
  s.conversation={...conversationDefaults,rings,agree,canons,seed:seed%1e9,
    phrase:c.pace==='Lively'?30:c.pace==='Long journey'?60:40,parts:{...conversationDefaults.parts}}
  return s
}
// A Harmonograph (Rosette): Pendulum Garden's sound and drawing, in the chosen
// key and harmony, with as many pens as asked (three by default); the pace
// sets the drawing's length, one chord each.
function harmonograph(seed:number,volume:number,c:MakeChoices):Score{
  // The template without the built-in's Backdrop: a new scene starts plain.
  const {backdrop:_,...piece}=garden()
  const pool=progressionBank.filter(p=>c.progression?p.name===c.progression:!c.mood||p.mood===c.mood)
  const entry=pool[Math.floor(randomAt(seed,1)*pool.length)]??progressionBank[0]
  const root=c.key??Math.floor(randomAt(seed,2)*12)
  const s:Score={...structuredClone(piece),name:entry.name,seed,volume,root,scale:entry.mode}
  if(c.walk)Object.assign(s,applyWalk(s,c.walk,c.colour??'Triads',undefined,seed))
  else settleHarmony(s,entry,root)
  const period=c.pace==='Lively'?72:c.pace==='Long journey'?150:96
  s.harmonograph={...harmonographDefaults,pens:Math.max(1,Math.min(maxPens,c.voices??3)),period,seed:seed%1e9}
  s.seconds=period
  return s
}
// A piece (Wheel): Ground in G Minor's sound and drawing, playing the piece chosen (a built-in work when it
// is left open), its own way unless asked. Voices left open are drawn calm: two or three over a slow ground,
// one or two in Long notes over one that already plays more than two notes a second.
function pieceScene(seed:number,volume:number,c:MakeChoices):Score{
  const s:Score={...structuredClone(presets.find(p=>p.name==='Ground in G Minor')!),seed,volume}
  const draw=<T,>(list:T[],at:number)=>list[Math.floor(randomAt(seed,at)*list.length)]
  const id=c.piece?.id??draw(pieceWorks.filter(w=>!w.season),1).id,work=pieceWork(id)
  const register=pieceRegisters.find(([name])=>name===c.register)??draw(pieceRegisters.filter(([name])=>!name.startsWith('Low')),4)
  const p={...s.piece!,low:register[1],high:register[2],seed:seed%1e9}
  if(!work&&!c.piece?.score)throw new Error('This score is not loaded')
  Object.assign(s,work?workPatch(p,id):scorePatch(p,c.piece!.score!,c.piece!.title??''))
  const {notes,L}=pieceBaked(pieceSource(s.piece!)),busy=notes.length/L*s.bpm/60>2
  s.piece={...s.piece!,voices:c.voices??(busy?1:2)+Math.floor(randomAt(seed,2)*2),rhythm:c.rhythm??(busy?'Long notes':draw(['Gentle','Long notes'],3))}
  if(c.way)s.piece={...s.piece!,path:c.way==='As written'?'Play':undefined}
  s.name=work?.title??c.piece!.title??'Piece'
  return s
}
export const autoName=(s:Score,c:MakeChoices)=>{
  const shape=s.conversation?'Iris':s.harmonograph?'Rosette':s.piece?'Wheel':s.ensemble?s.ensemble.path:s.view??'Orbits'
  return (c.walk&&!s.piece?c.walk+' walk':s.name)+' · '+shape
}
// The scene for these choices, from the first of a few seeds (seed, seed+1, …)
// whose scene meets the calm bar over its first cycle (up to ten minutes), so
// what was left to chance is drawn calm; Lively takes the first. A piece settles for a
// scene that misses only on its written chords' pace. calm is that
// verdict (the badge), fails the checks it misses. Choices that cannot be kept
// are dropped and named.
export const calmTries=4
export function makeScene(seed:number,volume:number,c:MakeChoices):{scene:Score;seed:number;dropped:string[];calm:boolean;fails:string[]}{
  let first:ReturnType<typeof attempt>|undefined
  for(let k=0;k<(c.pace==='Lively'&&c.shape!=='Wheel'?1:calmTries);k++){
    const a=attempt(seed+k,volume,c)
    if(a.calm||a.settled)return a
    first??=a
  }
  return first!
}
// A Conversation over ten minutes, a Harmonograph over six drawings, a piece over seven minutes (its first pass
// is the ground alone), others over their cycle. settled: a piece that misses only its written chords' pace, or
// plays as written, so no other seed would be calmer.
export function calmVerdict(s:Score){
  const drawings=s.harmonograph?6*chordLength(s)*secondsPerBeat(s):0
  const missed=analyze(s,s.conversation?{seconds:600}:s.harmonograph?{seconds:drawings,maxSeconds:drawings}:s.piece?{seconds:420,maxSeconds:420}:{}).checks.filter(x=>!x.pass)
  return {calm:!missed.length,fails:missed.map(x=>x.label),settled:!!s.piece&&(!pieceVoices(s)||missed.every(x=>x.id==='chordMin'))}
}
function attempt(seed:number,volume:number,c:MakeChoices){
  const dropped:string[]=[]
  const build=(c:MakeChoices)=>{
    try{
      const s=finish(seed,volume,c)
      if(!s)return
      validateScore(JSON.parse(JSON.stringify(s)))
      return s
    }catch{return undefined}
  }
  let scene=build(c)
  if(!scene){dropped.push('harmony walk');scene=build({...c,walk:undefined})}
  if(!scene){dropped.push('size');scene=build({...c,walk:undefined,voices:undefined,groups:undefined})}
  if(!scene){dropped.push('choices');scene=build({shape:c.shape})??build({})!}
  return {scene,seed,dropped,...calmVerdict(scene)}
}
function finish(seed:number,volume:number,c:MakeChoices):Score|undefined{
  const a=arrangementOf(c.shape)
  const s=a==='Conversation'?conversation(seed,volume,c):a==='Harmonograph'?harmonograph(seed,volume,c):a==='Pieces'?pieceScene(seed,volume,c):structure(seed,volume,c)
  if(!s)return
  const name=c.name?.trim()?c.name.trim().slice(0,60):autoName(s,c)
  s.name=name
  if(a==='Voices'){
    const {trigger,figure,...look}=viewCalm[s.view!]??{}
    Object.assign(s,look,trigger&&!c.points?{trigger,figure}:{})
  }
  // How they meet: Lively plays half as fast again; a long journey for groups plays at half speed.
  if(c.pace==='Lively'&&!s.piece)s.slowdown=1/1.5
  else if(c.pace==='Long journey'&&a==='Patterns')s.slowdown=2
  if(a==='Voices'||!a&&!s.ensemble){
    if(c.start)s.start=c.start
    // More points a turn strike more often: the cycle stretches to keep the pace.
    if(c.points&&c.points>1){
      const before=turnPoints(s,0).length
      Object.assign(s,withPoints(s,c.points))
      // Past an hour's cycle the rest is taken by playing slower.
      const factor=turnPoints(s,0).length/before,seconds=Math.min(3600,Math.round(s.seconds!*factor))
      if(factor>1){s.slowdown=(s.slowdown??1)*factor*s.seconds!/seconds;s.seconds=seconds}
    }
    if(c.bassLeads){const i=s.layers.findIndex((l,j)=>j<s.count&&l.role==='Bass');if(i>=0)s.layers[i]={...s.layers[i],changesChord:true}}
    if(c.walk)s.scaleFollowsChord=true
    if(c.shareRings!==undefined)s.shareRings=c.shareRings
  }else if(s.ensemble&&c.points&&c.points>1)s.ensemble={...s.ensemble,gates:c.points}
  sounds(s,c)
  if(c.space)Object.assign(s,spacePresets[c.space])
  if(c.palette&&Object.hasOwn(palettes,c.palette))s.palette=c.palette
  if(c.chains!==undefined)s.chains=c.chains
  if(s.ensemble&&c.camera)s.camera=c.camera==='3D'?{...homeCamera}:undefined
  if(!s.camera)delete s.camera
  // Movement, background and swell left open are drawn as Shuffle draws them; the other arrangements keep their model scene's.
  if(!a||a==='Voices'||a==='Patterns'){
    const at=(n:number)=>randomAt(seed,n)
    dressV8(s,{motion:at(60),amount:at(61),speed:at(62),backdrop:at(63),swell:at(64),fade:at(65)})
  }
  if(c.motion)s.motion=c.motion==='Still'?undefined:motionStart(c.motion)
  if(c.backdrop)s.backdrop=c.backdrop==='Currents'?undefined:c.backdrop
  if(c.swell)Object.assign(s,c.swell==='Off'?{chordSwell:undefined,swellFade:undefined}:{chordSwell:c.swell,swellFade:14})
  return s
}
function sounds(s:Score,c:MakeChoices){
  const melody=c.melody?melodyFamilies[c.melody]:undefined,bass=c.bass?bassFamilies[c.bass]:undefined,pad=c.pad?padChoices[c.pad]:undefined
  if(bass)s.bassSound=bass.bed
  // A piece's pad sits as far under its notes as the works' own (14).
  if(pad)s.pad=s.piece?Math.round(pad.pad/3):pad.pad
  if(!melody&&!bass&&!pad?.low)return
  const pick=(band:Band,own:Instrument|'Inherit')=>band==='bass'?bass?.voice??own:band==='low'&&pad?.low?pad.low:melody?.[band]??own
  if(melody)s.sound=melody.arp
  if(s.conversation){
    const parts:Record<number,ConversationPart>={...s.conversation.parts}
    const set=(k:number,x?:Instrument)=>{if(x)parts[k]={...parts[k],sound:x}}
    set(talkVoice,melody?.arp);set(1,melody?.high);set(2,melody?.mid);set(3,melody?.low);set(4,melody?.high)
    set(talkRoot,bass?.voice);set(talkBed,pad?.low)
    s.conversation={...s.conversation,parts}
  }else if(s.harmonograph){
    // Pens low to high take the melody family's bands; the bass pen the bass, the bed the pad.
    const parts:Record<number,PenPart>={...s.harmonograph.parts}
    const set=(k:number,x?:Instrument)=>{if(x)parts[k]={...parts[k],sound:x}}
    set(0,melody?.arp);set(1,melody?.high);set(2,melody?.mid);set(3,melody?.low)
    set(penBassPart,bass?.voice);set(penBedPart,pad?.low)
    s.harmonograph={...s.harmonograph,parts}
  }else if(s.piece){
    // The written inner voices and melody share an instrument, as two hands on one; the variation voices sing above it.
    const parts:Record<number,PiecePart>={...s.piece.parts}
    ;[bass?.voice,melody?.arp,melody?.arp,melody?.mid,melody?.high,melody?.mid,melody?.high].forEach((sound,k)=>{if(sound)parts[k]={...parts[k],sound}})
    s.piece={...s.piece,parts}
  }else if(s.ensemble){
    const n=s.ensemble.groups,layers={...s.ensemble.groupLayers}
    for(let g=0;g<n;g++){const own=layers[g]?.sound??'Inherit';layers[g]={...layers[g],sound:pick(groupBand(g,n),own)}}
    s.ensemble={...s.ensemble,groupLayers:layers}
  }else if(s.ladderGroups?.length){
    const groups=s.ladderGroups
    s.layers=s.layers.map((l,i)=>i<s.count?{...l,sound:pick(bandOf(groups[laneGroup(groups,i).group]),l.sound)}:l)
  }
}
