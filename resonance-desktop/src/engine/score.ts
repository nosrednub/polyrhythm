import {ensembleRate,population,ensembleDefaults,conductor,orbitTiming,motifDegree,homeCamera,type Ensemble} from './ensemble.ts'
import type {ArtLayer} from './art.ts'
import {shapedPitch} from './shape.ts'
export interface Voicing {root:number;tones:number[];label:string;bass?:number /*slash-chord bass pitch class*/}
// Append only: the first eight are the legacy oscillator patches; the rest are rendered
// instruments (instruments.ts). Discovery v1-v3 pick from their own fixed lists, not this one.
export const instruments = ['Glass', 'Felt', 'Marimba', 'Pad', 'Sine', 'Triangle', 'Square', 'Saw',
  'Felt Piano', 'Glass Bell', 'Celesta', 'Wood Marimba', 'Vibraphone', 'Harp', 'Kalimba', 'Singing Bowl', 'Soft Pad', 'Warm Bass'] as const
export type Instrument = typeof instruments[number]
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
  name?:string; solo?:boolean; multiplier?:number; drift?:number; steps?:Step[]

  turns?:number; degree:number; pan:number; volume:number; phase:number; muted:boolean; sound:Instrument|'Inherit'
}
export const maxVoices=30
export function makeScore(name:string) {
  const layers:Layer[] = Array.from({length:maxVoices},(_,i)=>({
    degree:i%12,pan:Math.round(Math.sin(i*2.4)*55),volume:80,phase:0,muted:false,sound:'Inherit'
  }))
  return {name,layers,count:8,bpm:72,cycle:64,root:2,scale:'Minor',sound:'Glass' as Instrument,
    octave:3,mode:'Fixed',chaos:8,harmony:85,space:46,delay:18,volume:55,attack:8,release:2300,
    palette:'Aurora',trail:65,glow:72,links:20,ellipse:0,seed:724}
}
export type Geometry='Orbits'|'Pendulums'|'Ripples'|'Strings'|'Lissajous'|'Cascade'
// Where pitch sits on the stage (Visuals). Absent means Low inside. Drawing only.
export const pitchLayouts=['Low inside','High inside','Voice order'] as const
// How individual melody voices take their pitches (Music). Absent means As composed.
export const melodyShapes=['As composed','Scale steps','Chord arpeggio','Pentatonic'] as const
export const bassPatches={
  'Pure sine':[.24,.08],
  'Sub bass':[.34,.105,.035],
  'Bowed bass':[.25,.136,.072,.041,.023,.012],
  'Pipe organ':[.26,.14,.024,.08,0,.014,0,.022]
}
export const clearMix={notesLevel:160,ambienceLevel:40,effectsLevel:55,duckDepth:5,duckRecovery:650}
export const originalMix={notesLevel:100,ambienceLevel:100,effectsLevel:100,duckDepth:0,duckRecovery:650}
export type Score = ReturnType<typeof makeScore> & Partial<typeof clearMix> & {
  stack?:ArtLayer[];voicings?:Record<number,Voicing>;bassOffset?:number
  ensemble?:Ensemble; savedEnsemble?:Ensemble; camera?:typeof homeCamera; air?:number
  discoveryVersion?:1|2|3|4; ladder?:number; discoveryOptions?:import('./discovery.ts').DiscoveryOptions; slowdown?:number; currentDepth?:number; currentPeriod?:number
  savedProgression?:number[];progression?:number[]; chordSpan?:number; bass?:number; pad?:number
  overlay?:Instrument; blend?:number; feedback?:number; tone?:number; echoTime?:number
  targets?:Partial<Record<Geometry,number[]>>
  epoch?:number
  bassSound?:keyof typeof bassPatches; bassOctave?:number
  markers?:number[]; sweep?:number; cueSeconds?:number
  resonance?:number
  pitchLayout?:typeof pitchLayouts[number]; melodyShape?:typeof melodyShapes[number]
  // Clean voice ladder (Discovery v4): rungs clear of the pad and bass, with
  // no minor ninths, mud or rough low intervals between them (see ladderTones).
  cleanLadder?:boolean
  // With a clean ladder: how many voices form the wave, from which lane, on
  // consecutive ladder notes from E4 (see ladderRungs).
  wave?:number; waveLane?:number
  // Sweep events per cycle (Discovery v4): strikes near each one swell gently.
  sweeps?:number
  trigger?:'Geometry'|'Custom'|'Top'|'Angle'|'Intersection';seconds?:number;baseRPM?:number;swing?:number;grid?:number;settle?:boolean;view?:Geometry;stars?:number}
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
// Chords last one cycle (48 s) instead of half.
export const openingScene=voiced({...slowScene('Still Water',48,[2,3,4,5]),chordSpan:1},[0,2,4,5])
export function expandScore(s:Score):Score{
  if(s.layers.length>=maxVoices)return s
  return {...s,layers:[...s.layers,...makeScore('').layers.slice(s.layers.length)]}
}

function journey(name:string,count:number,seconds:number,view:Score['view']):Score{
  const s=slowScene(name,seconds,Array.from({length:maxVoices},(_,i)=>4+i))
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
export const tidalLoom:Score={...journey('Tidal Loom',24,300,'Strings'),chordSpan:.25,melodyShape:'Chord arpeggio'}
// Low Tide: strikes at the top and middle of each swing (not four points),
// one chord per 64 s cycle, and an open low voicing D3 A3 D4 F4 A4 D5 F5 A5.
const lowTide:Score={...journey('Low Tide',8,64,'Pendulums'),trigger:'Geometry',cueSeconds:2.5,
  bassSound:'Bowed bass',bassOctave:-1,bass:76,targets:{Pendulums:[0,50]},chordSpan:1}
for(const layer of lowTide.layers)layer.steps=layer.steps?.map(step=>({...step,probability:100}))
voiced(steady(lowTide),[0,2,4,5,6,8,9,10])
// Start the faster voices on smaller curves. Solve for the initial phase
// that reaches turn one at t, then shed the offset over the first cycle.
export const longArc:Score={...journey('Long Arc',30,3600,'Lissajous'),
  settle:true,chordSpan:1/64,bassSound:'Bowed bass',bassOctave:-1,
  cueSeconds:5,currentDepth:70,currentPeriod:42,trail:32,attack:70,release:10500}
const melody=[0,2,1,4,3,1,2,0,4,5,2,3,1,0,2]
longArc.layers.forEach((l,i)=>{
  const turns=33-i,t=3+i*6
  Object.assign(l,{turns,phase:360*(3600-turns*t)/(3600-t),
    degree:melody[i%melody.length],sound:i%6===4?'Marimba':'Inherit',
    volume:65+(i%3)*4,steps:[{},{pitch:2},{pitch:-2},{pitch:0,velocity:80}]})
})
// Thirty voices on a fifteen-note melody shared notes in pairs; the
// pentatonic shape gives each voice its own note, low to high by lane.
longArc.melodyShape='Pentatonic'
export const presets:Score[] = [
  // Chaos and Harmony 85 moved voices onto each other's notes; a pentatonic
  // shape an octave up keeps the clockwork bright without low thirds.
  preset('Celestial Clockwork',{chaos:0,octave:4,melodyShape:'Pentatonic'}),
  preset('Midnight Rain',{count:9,bpm:64,cycle:128,root:9,scale:'Minor pentatonic',sound:'Felt',space:65,palette:'Glacier',melodyShape:'Pentatonic'}),
  // Twelve voices meet after five minutes as before, at 60 to 71 turns
  // instead of 150 to 161 (about 2.6 strikes a second, not 6), on the tonic triad.
  voicesTurned(preset('The Great Convergence',{count:12,bpm:120,cycle:600,root:0,scale:'Major',harmony:100,chaos:0,links:50,melodyShape:'Chord arpeggio'}),60),
  preset('Japanese Garden',{count:6,bpm:56,cycle:32,root:7,scale:'Pentatonic',sound:'Marimba',octave:4,melodyShape:'Pentatonic',release:1300}),
  // An open F Lydian voicing with its raised fourth (F4 A4 B4 D5 E5 G5 A5 B5),
  // no chaos: no semitone between voices.
  voiced(preset('Northern Lights',{bpm:52,cycle:128,root:5,scale:'Lydian',sound:'Pad',attack:340,release:4200,ellipse:24,trail:90,chaos:0,harmony:0,octave:4}),[0,2,3,5,6,8,9,10]),
  // Deliberately lively (about four strikes a second); the pentatonic shape
  // replaces Bounce and chaos 28, which caused semitone and minor-ninth rubs.
  preset('Ember Dance',{bpm:104,cycle:32,count:7,scale:'Dorian',palette:'Ember',sound:'Marimba',chaos:0,octave:4,melodyShape:'Pentatonic'}),
  // Two deep voices on E2 and B2 (bass role, an octave under their degree),
  // the rest spread as D4 G4 B4: no thirds low in the register.
  deepSpace(),
  // The whole-tone scale's augmented triad, one note per voice; six voices
  // at its own tempo instead of ten (2.5 strikes a second, not 4.7).
  preset('Prism',{count:6,bpm:88,scale:'Whole tone',ellipse:38,links:80,harmony:40,chaos:0,octave:4,melodyShape:'Chord arpeggio'}),
  openingScene,
  voiced(slowScene('Five · Seven · Eleven',120,[5,7,11]),[0,2,5]),
  voiced({...slowScene('Three against Two',60,[3,2]),chordSpan:1},[0,2]),
  tidalLoom,
  {...journey('Quiet Symmetry',30,600,'Lissajous'),melodyShape:'Chord arpeggio' as const},
  {...journey('First Rain',16,120,'Cascade'),trigger:'Geometry' as const,cueSeconds:3,bassSound:'Bowed bass' as const,bassOctave:-1,chordSpan:.5,melodyShape:'Chord arpeggio' as const},
  // One strike line per string (not two) and an octave higher, clear of the pad.
  {...journey('Crossing Light',18,240,'Strings'),trigger:'Custom' as const,markers:[0],sweep:2,cueSeconds:3,bassSound:'Pipe organ' as const,bassOctave:-1,
    chordSpan:.25,octave:4,melodyShape:'Chord arpeggio' as const},
  lowTide,longArc,
  // Broken-chord phrases over a 48 s lap: a chord per lap of 48 s, not 24, and
  // chord tones in place of scale runs that rubbed the pad.
  preset('Sixfold',{...slowScene('Sixfold',24,[2,3,4,5]),ensemble:{...ensembleDefaults,clock:'Strike',lap:48,order:'Broken chord'},
    progression:[0,5,2,6,3,1,4,2],chordSpan:1,bassSound:'Bowed bass',bassOctave:-1,
    bass:85,pad:68,links:70,trail:56,glow:62,currentDepth:42,air:16})
]
function voicesTurned(s:Score,first:number){
  for(let i=0;i<s.count;i++)s.layers[i].turns=first+i
  return s
}
function deepSpace(){
  const s=preset('Deep Space',{count:5,bpm:42,octave:3,cycle:256,root:4,sound:'Sine',space:80,delay:42,release:5000,palette:'Glacier',chaos:0,harmony:0})
  for(const i of [0,1])Object.assign(s.layers[i],{role:'Bass',bassInterval:-12})
  return voiced(s,[0,4,6,9,11])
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
  return p?Math.min(requested,96*p.lap/population(p)/ensembleRate(p,0)):requested
}
export function playbackBpm(s:Score){return s.bpm*effectiveSpeed(s)}
export function chordLength(s:Score){
  const p=s.ensemble
  if(p){
    if(p.clock==='Timer')return p.interval*s.bpm/60
    if(p.clock==='Strike')return orbitTiming(p,conductor(p),p.lap*s.bpm/60).period
    return p.lap*s.bpm/60*(s.chordSpan??.5)
  }
  return (s.seconds?s.seconds*s.bpm/60:s.cycle)*(s.chordSpan??.5)
}
// Compute boundaries from absolute time so a seek has the same harmony as playback.
export function chordWindow(s:Score,b:number){
  const p=s.ensemble,length=chordLength(s)
  if(p?.clock==='Hold')return {index:0,start:0,end:Infinity,position:0}
  const first=p?.clock==='Strike'?orbitTiming(p,conductor(p),p.lap*s.bpm/60).first:length
  let index=Math.max(0,1+Math.floor((b-first)/length+1e-12))
  if(first+index*length<=b)index++
  const start=index?first+(index-1)*length:0,end=first+index*length
  return {index,start,end,position:index+Math.max(0,b-start)/(end-start)}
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
// A blank suffix marks an edited chord with '*', unless it is simply a major triad.
export function voicingName(v:Voicing){
  const classes=[...new Set(v.tones.map(t=>(t%12+12)%12))].sort((a,b)=>a-b).join()
  return keys[v.root%12]+(v.label||(classes==='0,4,7'?'':' *'))
}
export function voicedPitch(octave:number,v:Voicing,n:number){
  const len=v.tones.length,span=Math.max(1,Math.floor((Math.max(...v.tones)-Math.min(...v.tones))/12)+1)
  return 12*(octave+1)+v.root+v.tones[(n%len+len)%len]+12*span*Math.floor(n/len)
}
export function note(s:Score,i:number,k:number,beat=0,harmony:Score=s) {
  if(s.ensemble){
    const p=s.ensemble,scale=scales[s.scale],len=scale.length
    // Let the selected strike resolve the old chord or introduce the next one.
    const chord=chordAt(harmony,Math.max(0,beat-(harmony===s&&p.clock==='Strike'&&p.strikePitch!=='Incoming'&&i===conductor(p)?1e-6:0)))
    const n=motifDegree(p,i,len),degree=n+chord.degree
    const midi=chord.custom?voicedPitch(s.octave,chord.custom,n):12*(s.octave+1)+s.root+scale[degree%len]+12*Math.floor(degree/len)
    return {midi:Math.max(24,Math.min(108,midi)),velocity:i%p.notes===0?.86:.7,gate:1,rogue:false}
  }
  const d=s.layers[i].degree, scale=scales[s.scale], len=scale.length
  const noise=(j:number)=>randomAt(s.seed,k*139+i*23+j)
  // A Melody shape replaces the pitch of melody voices only; the rest of
  // this function is the original As composed path.
  const shaped=s.melodyShape&&s.melodyShape!=='As composed'?shapedPitch(s,i,beat,harmony):undefined
  if(shaped!==undefined){
    const step=stepAt(s,i,k)
    return {midi:shaped,velocity:(.67+noise(5)*(.1+s.chaos*.002))*(step?.velocity??100)/100*(step?.accent?1.35:1),gate:(step?.gate??100)/100,rogue:false}
  }
  let degree=randomAt(s.seed,i+17)<s.harmony/100? [0,2,4,6,7,9,11,13,14,16,18,20][d]:d
  const base=degree
  if(s.mode==='Rise') degree+=k%4
  if(s.mode==='Fall') degree+=3-k%4
  if(s.mode==='Bounce') degree+=Math.abs(k%6-3)
  if(s.mode==='Wander') degree+=Math.floor(noise(1)*5)-2
  if(noise(2)<s.chaos/100) degree+=Math.floor(noise(3)*5)-2
  const step=stepAt(s,i,k)
  degree+=step?.pitch??0
  const moved=degree-base
  const chord=harmony.progression?.length?chordAt(harmony,beat):undefined
  if(chord&&!chord.custom)degree+=chord.degree
  const rogue=noise(4)<s.chaos*.0014*(1-s.harmony/100)
  const role=s.layers[i].role
  const interval=role==='Bass'?(s.layers[i].bassInterval??(s.octave>1?-12:0)):0
  const pitch=s.ladder?ladderPitch(harmony,chordAt(harmony,beat),s.ladder,s.octave,i+d+moved):
    chord?.custom?voicedPitch(s.octave,chord.custom,degree):12*(s.octave+1)+s.root+scale[(degree%len+len)%len]+12*Math.floor(degree/len)
  const midi=pitch+interval+Number(rogue)
  return {midi:Math.max(24,Math.min(108,midi)),velocity:(.67+noise(5)*(.1+s.chaos*.002))*(step?.velocity??100)/100*(step?.accent?1.35:1)*swell(s,beat),gate:(step?.gate??100)/100,rogue}
}
// Sweep events (Discovery v4, s.sweeps = d): every voice lines up in phase d
// times a cycle, 2d on swinging views, and the strikes that follow run voice
// by voice. Strikes near an event swell gently, up to a quarter louder, over
// about the time the sweep stays in order; full reunions (every d-th event)
// do not, so the meeting of every voice is never the loudest moment.
export function swell(s:Score,beat:number){
  if(!s.sweeps||!s.seconds||(s.wave??s.count)<2)return 1
  const events=s.sweeps*(s.view==='Pendulums'||s.view==='Strings'?2:1)
  const gap=s.seconds*s.bpm/60/events,j=Math.round(beat/gap)
  if(j%s.sweeps===0)return 1
  const near=Math.max(0,1-Math.abs(beat-j*gap)/(gap/((s.wave??s.count)-1)))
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
// A wave (Discovery v4) puts `wave.size` voices, from lane `wave.lane`, on
// consecutive pool notes from E4 up, where the clean ladder allows whole
// steps, so a sweep through them moves by step. The voices below spread down
// to the bass as usual; any above spread up to the ceiling.
export const waveFloor=64
export function ladderRungs(pcs:number[],bass:number,root:number,scalePcs:number[],size:number,octave=3,bed?:number[],wave?:{size:number;lane:number}){
  const key=[pcs.map(p=>p%12).sort((a,b)=>a-b),bass%12,root%12,scalePcs,size,octave,bed?[...bed].sort((a,b)=>a-b).join(' '):'',wave?wave.size+'/'+wave.lane:''].join('|')
  const hit=ladderMemo.get(key)
  if(hit)return hit
  const pool=ladderTones(pcs,bass,root,scalePcs,bed),n=Math.max(1,Math.min(size,pool.length))
  const lift=12*(octave-3)
  let rungs:number[]
  if(wave&&wave.size>1&&wave.lane+wave.size<=n){
    const above=n-wave.lane-wave.size,ceiling=lift+ladderCeiling+3
    let a=pool.findIndex(p=>p>=lift+waveFloor)
    a=Math.max(wave.lane,Math.min(a<0?pool.length:a,pool.length-wave.size-above))
    while(a>wave.lane&&pool[a+wave.size-1+above]>ceiling)a--
    const below=pool.slice(0,a),over=pool.slice(a+wave.size).filter(p=>p<=ceiling)
    const spread=(notes:number[],k:number,lo:number,hi:number)=>k>0&&notes.length?nearestNotes(notes,Math.min(k,notes.length),i=>lo+(hi-lo)*(k>1?(i/(k-1))**.7:0)):[]
    rungs=[...spread(below,wave.lane,lift+ladderFloor,below[below.length-1]??0),...pool.slice(a,a+wave.size),
      ...spread(over,above,over[0]??0,lift+ladderCeiling)]
  }else{
    // Rungs widen toward the bass the way the pool does.
    rungs=nearestNotes(pool,n,i=>lift+ladderFloor+(ladderCeiling-ladderFloor)*(n>1?(i/(n-1))**.7:0))
  }
  const result={rungs,pool}
  if(ladderMemo.size>400)ladderMemo.clear()
  ladderMemo.set(key,result)
  return result
}
export function ladderPitch(s:Score,chord:ReturnType<typeof chordAt>,size:number,octave:number,rank:number){
  const scale=scales[s.scale]
  const root=chord.custom?.root??s.root+scale[chord.degree%scale.length]
  const {rungs,pool}=ladderRungs(chord.pad.map(p=>p%12),chord.bass,root,scale.map(x=>(s.root+x)%12),size,octave,s.cleanLadder?[chord.bass,...chord.pad]:undefined,s.cleanLadder&&s.wave?{size:s.wave,lane:s.waveLane??0}:undefined)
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
