// Randomize: a scene drawn from the whole space of settings in every tab,
// with no calm bar. Shuffle builds curated Discovery scenes; Randomize draws
// the arrangement, rhythm, layers, music, mix, visuals and shape layers
// directly, each choice even over what its control offers, so some results
// are rough on purpose. It is seeded and versioned like Discovery: a seed and
// version (and the options stored on the scene) rebuild it exactly, so a
// random scene recalls, saves and shares (?r=123456&rv=1). A new generator is
// a new version; version 1 never changes (tests/fixtures/random-v1.json).
//
// Never drawn: the Master volume (an argument, copied through), mute, solo
// and hidden. Loudness-like levels stay in bands so a scene is never silent
// or harsh: Struck notes 90–180%, Ambience and Effects 20–80%, voice and
// group volumes 40–100%, shape levels 40–90%. Stored numbers are whole or
// rounded, so a seed builds the same scene on every device and browser.
import {artOrigin,type ArtLayer} from './art.ts'
import {clocks,motions,orbitTiming,orders,paths,strikeLines,textures,type Ensemble,type GroupLayer} from './ensemble.ts'
import {applyLook,bandSound,everyView,geometries,groupBand,validLook,validSound,type Band,type LookKit,type SoundKit} from './kits.ts'
import {rotatePoints,withPoints} from './rhythm.ts'
import {bassDynamicsModes,bassPatches,defaultLayer,instruments,makeScore,maxVoices,melodyShapes,palettes,pitchLayouts,scales,startChoices,type Geometry,type Instrument,type Layer,type Score} from './score.ts'

export const randomVersions=[1] as const
export type RandomVersion=typeof randomVersions[number]
export const latestRandom:RandomVersion=1
// Seeds 0–999999: six digits, so a random scene's name and link stay short.
export const randomSeeds=1000000
export const newRandomSeed=()=>Math.floor(Math.random()*randomSeeds)
// The rhythm a scene lends to Randomize (Keep rhythm): its view, tempo, cycle
// (seconds or beats), every shown voice's turns and starting angle.
export interface RandomRhythm {view:Geometry;bpm:number;seconds?:number;cycle?:number;turns:number[];phases:number[]}
// Stored on the scene (randomOptions) and carried in its link. most: the voice
// cap of the device it was drawn on, when below 88 (48 on a phone).
export interface RandomOptions {most?:number;key?:number;sound?:SoundKit;look?:LookKit;rhythm?:RandomRhythm}
export const randomOptionKeys=['most','key','sound','look','rhythm'] as const
// The level bands (see the header).
export const randomBands={notesLevel:[90,180],ambienceLevel:[20,80],effectsLevel:[20,80],voice:[40,100],group:[40,100],shape:[40,90]} as const
export const randomTriggers=['Top','Custom','Geometry','Angle','Intersection','View'] as const
// Pairwise triggers (Angular coincidence, Path intersections) compare every
// pair of voices, so they are drawn with at most this many.
export const pairwiseVoices=32
// Shape layers hold at most this many voices or notes each.
export const randomLayerNotes=16

const randomWithin=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const randomWhole=(v:unknown,min:number,max:number)=>Number.isInteger(v)&&randomWithin(v,min,max)
export function validRandomRhythm(r:unknown){
  if(!r||typeof r!=='object'||Array.isArray(r))return false
  const v=r as Record<string,unknown>
  if(!Object.keys(v).every(k=>['view','bpm','seconds','cycle','turns','phases'].includes(k)))return false
  if(!everyView.includes(v.view as Geometry)||!randomWithin(v.bpm,12,160))return false
  if((v.seconds===undefined)===(v.cycle===undefined))return false
  if(v.seconds!==undefined&&!randomWithin(v.seconds,8,3600)||v.cycle!==undefined&&!randomWithin(v.cycle,8,4096))return false
  const turns=v.turns,phases=v.phases
  return Array.isArray(turns)&&turns.length>=2&&turns.length<=maxVoices&&turns.every(n=>randomWhole(n,1,20000))&&
    Array.isArray(phases)&&phases.length===turns.length&&phases.every(p=>randomWithin(p,0,359.99999999999994))
}
// Options arrive from links and backups: check every value before use.
export function validRandomOptions(o:unknown){
  if(!o||typeof o!=='object'||Array.isArray(o))return false
  const v=o as Record<string,unknown>
  if(!Object.keys(v).every(k=>(randomOptionKeys as readonly string[]).includes(k)))return false
  return (v.most===undefined||randomWhole(v.most,8,maxVoices))&&(v.key===undefined||randomWhole(v.key,0,11))&&
    (v.sound===undefined||validSound(v.sound))&&(v.look===undefined||validLook(v.look))&&(v.rhythm===undefined||validRandomRhythm(v.rhythm))
}

// A small seeded generator (mulberry32). Each part of a scene draws from its
// own stream, so keeping one part (Keep rhythm, say) leaves the others as the
// plain seed draws them.
type Draw={u:()=>number;int:(lo:number,hi:number)=>number;pick:<T>(list:readonly T[])=>T;chance:(p:number)=>boolean;log:(lo:number,hi:number)=>number}
function randomStream(seed:number,part:number):Draw{
  let a=(Math.imul(seed+1,0x9e3779b1)^Math.imul(part+1,0x85ebca6b))>>>0
  const u=()=>{
    a=(a+0x6d2b79f5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
  const int=(lo:number,hi:number)=>lo+Math.floor(u()*(hi-lo+1))
  // Whole numbers spread evenly by ratio (as many from 8 to 80 as from 80 to 800).
  const log=(lo:number,hi:number)=>Math.max(lo,Math.min(hi,Math.round(lo*(hi/lo)**u())))
  return {u,int,pick:list=>list[Math.floor(u()*list.length)],chance:p=>u()<p,log}
}
const parts={arrangement:1,rhythm:2,layers:3,music:4,mix:5,visuals:6,pattern:7,stack:8} as const
const randomCycles=[16,32,64,128,256,480,512,600,1024]
const randomGrids=[2,3,4,5,7,8,11,16]
const randomRatios=[1/11,1/7,1/5,1/4,1/3,1/2,2/3,1.5,2,3,4,5,7,11]
const randomSpans=[1/64,1/32,1/16,.125,.25,.5,1]
const randomModes=['Fixed','Rise','Fall','Bounce','Wander']
const randomShifts=[-12,-7,-5,0,5,7,12]
const randomRates=[.25,.5,1,2]
const randomInstrument=(d:Draw):Instrument=>d.pick(instruments)
const roundTo=(n:number,step:number)=>Math.round(Math.round(n/step)*step*1e6)/1e6

// Music, Mix and Visuals shared by both arrangements.
function drawMusic(s:Score,d:Draw,grouped:boolean){
  s.root=d.int(0,11)
  s.scale=d.pick(Object.keys(scales))
  s.octave=d.pick([2,3,4])
  s.mode=d.pick(randomModes)
  s.sound=randomInstrument(d)
  if(d.chance(.4)){s.overlay=randomInstrument(d);s.blend=d.int(0,100)}
  const shape=d.pick(melodyShapes)
  if(!grouped&&shape!=='As composed')s.melodyShape=shape
  if(d.chance(.75)){
    const steps=scales[s.scale].length
    s.progression=Array.from({length:d.int(1,8)},()=>d.int(0,steps-1))
  }
  s.chordSpan=grouped?1/d.pick([1,2,4,8,16,32,64]):d.pick(randomSpans)
  s.bassSound=d.pick(Object.keys(bassPatches) as (keyof typeof bassPatches)[])
  s.bassOctave=d.int(-1,1)
  s.bassOffset=d.pick(randomShifts)
  const voiceOctave=d.int(-2,1)
  if(voiceOctave&&!grouped)s.bassVoiceOctave=voiceOctave
  s.attack=d.log(3,900)
  s.release=d.log(150,12000)
  s.echoTime=roundTo(d.int(50,1600),5)
  s.tone=roundTo(d.log(300,10000),50)
}
function drawMix(s:Score,d:Draw){
  s.notesLevel=d.int(...randomBands.notesLevel)
  s.ambienceLevel=d.int(...randomBands.ambienceLevel)
  s.effectsLevel=d.int(...randomBands.effectsLevel)
  s.duckDepth=d.int(0,15)
  s.duckRecovery=roundTo(d.int(100,2500),25)
  s.resonance=d.int(0,100)
  const air=d.chance(.5)?d.int(1,60):0
  if(air)s.air=air
  s.bass=d.int(20,80)
  s.pad=d.int(20,75)
  s.space=d.int(0,100)
  s.delay=d.int(0,80)
  s.feedback=d.int(0,75)
  const chorus=d.chance(.5)?d.int(10,100):0
  if(chorus){s.chorus=chorus;s.chorusRate=roundTo(d.int(1,20)*.05,.05)}
  const reflections=d.chance(.5)?d.int(10,100):0
  if(reflections){s.reflections=reflections;s.roomSize=d.int(50,150)}
  const shimmer=d.chance(.4)?d.int(10,100):0
  if(shimmer)s.shimmer=shimmer
}
function drawVisuals(s:Score,d:Draw,grouped:boolean){
  s.palette=d.pick(Object.keys(palettes))
  s.trail=d.int(0,100)
  s.glow=d.int(0,100)
  s.links=d.int(0,100)
  s.stars=d.int(0,100)
  const layout=d.pick(pitchLayouts)
  if(layout!=='Low inside')s.pitchLayout=layout
  if(d.chance(.4))s.chains=true
  const rings=d.chance(.3)
  if(rings&&!grouped)s.shareRings=true
  s.currentDepth=d.int(0,100)
  s.currentPeriod=d.int(12,180)
  s.cueSeconds=d.int(0,12)/2
  const flat=d.chance(.4)?d.int(1,50):0
  if(!grouped&&(s.view??'Orbits')==='Orbits'&&s.trigger!=='Intersection')s.ellipse=flat
  else s.ellipse=0
}

// Individual voices: count, turns, phases, strike points, cycle, tempo,
// grid, swing, drift and Start (Rhythm), then each voice's role, sound, level,
// pan, pitch, steps and timing (Layers).
function drawVoices(s:Score,seed:number,most:number,rhythm?:RandomRhythm,view?:Geometry,ceiling=randomCeiling){
  const d=randomStream(seed,parts.rhythm)
  const drawnTrigger=d.pick(randomTriggers),drawnView=d.pick(geometries)
  s.view=rhythm?.view??view??drawnView
  const pairwise=drawnTrigger==='Angle'||drawnTrigger==='Intersection'
  const drawn=d.log(2,Math.max(2,pairwise?Math.min(most,pairwiseVoices):most))
  const count=rhythm?rhythm.turns.length:drawn
  // A kept rhythm brings its own voices: a pairwise trigger over more than
  // pairwiseVoices, or Angular coincidence over voices that never meet, plays Play point.
  const meets=!rhythm||drawnTrigger!=='Angle'||new Set(rhythm.turns).size>1
  const trigger=rhythm&&(pairwise&&count>pairwiseVoices||!meets)?'Top':drawnTrigger
  s.count=count
  s.layers=Array.from({length:Math.max(30,count)},(_,i)=>defaultLayer(i))
  // The cycle: a custom duration in seconds, or a beat count at the tempo.
  s.bpm=rhythm?.bpm??d.int(12,160)
  const inSeconds=d.chance(.7),seconds=d.log(8,3600),beats=d.pick(randomCycles)
  if(rhythm){if(rhythm.seconds!==undefined)s.seconds=rhythm.seconds;else s.cycle=rhythm.cycle!}
  else if(inSeconds)s.seconds=seconds
  else s.cycle=beats
  const cycleSeconds=s.seconds??s.cycle*60/s.bpm
  // Strike points: Play point and Custom points come from Points per turn and Rotate points.
  const points=d.int(1,4),turned=d.chance(.5)?d.int(1,359):0,motion=d.chance(.3)?d.int(1,6):0
  const targets=d.chance(.5)?[0,25,50,75].filter(()=>d.chance(.5)):[]
  const figure=d.int(0,80),figured=d.chance(.5)
  s.trigger=trigger
  if(trigger==='Top'||trigger==='Custom'){
    if(trigger==='Custom'&&motion)s.sweep=motion
    Object.assign(s,withPoints(s,points))
    if(turned)Object.assign(s,rotatePoints(s,turned))
  }else if(trigger==='Geometry'&&targets.length)s.targets={[s.view!]:targets}
  else if(trigger==='View'&&figured)s.figure=s.view==='Strings'?{bow:figure}:{bell:figure}
  if(s.trigger==='Top')delete s.trigger
  const swing=s.view==='Pendulums'||s.view==='Strings'?2:1
  const perTurn=swing*(s.trigger==='Custom'?s.markers?.length??1:trigger==='Geometry'?targets.length||2:trigger==='Intersection'?2:1)
  // Turns: whole numbers up to three strikes a second. A density (strikes a
  // second over every voice, 0.3 to 24, evenly by ratio) sets their size;
  // the style sets their shape: a run, any numbers, harmonics or one speed.
  const most3=Math.max(1,Math.floor(3*cycleSeconds+1e-9))
  // Voices at one speed never meet, so Angular coincidence takes a run instead.
  const density=.3*80**d.u(),drawnStyle=d.pick(['Run','Any','Harmonics','Unison'] as const),style=trigger==='Angle'&&drawnStyle==='Unison'?'Run':drawnStyle
  const mean=Math.max(1,density*cycleSeconds/(count*perTurn))
  const clamp=(n:number)=>Math.max(1,Math.min(most3,Math.round(n)))
  let turns:number[]
  if(style==='Run'){const start=clamp(mean-(count-1)/2);turns=Array.from({length:count},(_,i)=>clamp(start+i))}
  else if(style==='Harmonics'){const base=clamp(2*mean/(count+1));turns=Array.from({length:count},(_,i)=>clamp(base*(i+1)))}
  else if(style==='Unison'){const t=clamp(mean);turns=Array(count).fill(t)}
  else{const top=clamp(2*mean);turns=Array.from({length:count},()=>d.int(1,top))}
  if(style==='Any'&&d.chance(.5))turns.sort((a,b)=>a-b)
  if(trigger==='Angle'&&new Set(turns).size<2)turns[count-1]=turns[count-1]>1?turns[count-1]-1:2
  // Starting angles: lined up, evenly spread, or anywhere. One speed is always spread.
  const phasing=style==='Unison'?'Spread':d.pick(['Zero','Spread','Any'] as const)
  const phases=Array.from({length:count},(_,i)=>phasing==='Zero'?0:phasing==='Spread'?Math.round(i*360/count)%360:d.int(0,359))
  s.layers.forEach((l,i)=>{if(i<count){l.turns=rhythm?rhythm.turns[i]:turns[i];l.phase=rhythm?rhythm.phases[i]:phases[i]}})
  const grid=d.chance(.5)?d.pick(randomGrids):0
  const swingAmount=d.int(1,33)
  if(grid){s.grid=1/grid;if(d.chance(.5))s.swing=swingAmount}
  const start=d.pick(['As composed',...startChoices] as const)
  if(start!=='As composed')s.start=start
  s.chaos=d.int(0,100)
  s.harmony=d.int(0,100)
  // Free timing on a few voices, and microtiming.
  const free=d.chance(.2)?d.int(1,Math.min(3,count)):0
  for(let k=0;k<free;k++){
    const l=s.layers[d.int(0,count-1)]
    l.multiplier=d.pick(randomRatios)
    l.drift=d.int(-200,200)
  }
  const humanize=d.chance(.3)?d.int(1,60):0,shifted=d.chance(.2)
  for(let i=0;i<count;i++){
    if(humanize)s.layers[i].humanize=humanize
    if(shifted)s.layers[i].shift=d.int(-100,100)
  }
  if(!rhythm)fitDensity(s,count,perTurn,trigger==='Angle',ceiling)
  else fitKept(s,count,swing,ceiling)
  drawVoiceLayers(s,randomStream(seed,parts.layers),count)
}
// The busiest a random scene's main shape may be: about this many strikes a
// second over every voice (the calm bar's mean is 3), so a large scene never
// floods the audio. A busier draw stretches its cycle, up to an hour, then
// thins its turns. Angular coincidence strikes at every meeting of a pair;
// moving points (Point motion) meet each voice that many more times a cycle.
// Plain arithmetic (no sines or powers), so the result is the same everywhere.
export const randomCeiling=40
// Each added shape is held to a quarter of that, as it plays (its rate included).
export const randomShapeCeiling=10
function fitDensity(s:Score,count:number,perTurn:number,angle:boolean,limit:number){
  const strikes=()=>{
    const t=s.layers.slice(0,count).map(l=>(l.turns??1)*Math.max(1,l.multiplier??1)+(s.sweep??0))
    if(!angle)return t.reduce((a,n)=>a+n,0)*perTurn
    let sum=0
    for(let i=0;i<t.length;i++)for(let j=0;j<i;j++)sum+=Math.abs(t[i]-t[j])
    return 2*sum
  }
  const thin=(factor:number)=>s.layers.forEach((l,i)=>{if(i<count&&l.turns!==undefined)l.turns=Math.max(1,Math.floor(l.turns*factor))})
  let total=strikes()
  if(total>limit*(s.seconds??s.cycle*60/s.bpm)){
    s.seconds=Math.min(3600,Math.ceil(total/limit))
    for(let k=0;k<30&&total>limit*s.seconds;k++){thin(limit*s.seconds/total);total=strikes()}
  }
  // Rhythm reads every turn of a cycle (Points per turn's rate, Start), so a
  // long cycle keeps fewer turns: at most randomWork, counted per pair for
  // Angular coincidence.
  const work=()=>s.layers.slice(0,count).reduce((a,l)=>a+(l.turns??1),0)*(angle?count:1)
  for(let k=0;k<30&&work()>(angle?randomWork/4:randomWork);k++)thin((angle?randomWork/4:randomWork)/work())
  // Angular coincidence needs two speeds: thinning can make them one.
  const shown=s.layers.slice(0,count)
  if(angle&&new Set(shown.map(l=>l.turns)).size<2)shown[count-1].turns=(shown[count-1].turns??1)+1
  // And never so sparse that the first minute is near silent: a draw under
  // randomFloor strikes a second plays on a shorter cycle.
  total=strikes()
  const cycle=s.seconds??s.cycle*60/s.bpm,fastest=Math.max(...s.layers.slice(0,count).map(l=>l.turns??1))
  if(total<randomFloor*cycle)s.seconds=Math.max(8,Math.ceil(fastest/3),Math.floor(total/randomFloor))
}
export const randomFloor=.3
export const randomWork=8000
export const randomFirst=12
// A kept rhythm keeps its turns and cycle: a busy one loses Point motion,
// then its extra strike points, and plays at the play point.
function fitKept(s:Score,count:number,swing:number,ceiling:number){
  const cycle=s.seconds??s.cycle*60/s.bpm
  const strikes=()=>{
    const t=s.layers.slice(0,count).map(l=>(l.turns??1)*Math.max(1,l.multiplier??1)+(s.sweep??0))
    if(s.trigger==='Angle'){let sum=0;for(let i=0;i<t.length;i++)for(let j=0;j<i;j++)sum+=Math.abs(t[i]-t[j]);return 2*sum}
    const points=s.trigger==='Custom'?s.markers?.length??1:s.trigger==='Geometry'?4:s.trigger==='Intersection'?2:1
    return t.reduce((a,n)=>a+n,0)*points*swing
  }
  if(strikes()<=ceiling*cycle)return
  delete s.sweep
  if(strikes()<=ceiling*cycle)return
  for(const k of ['trigger','markers','targets','figure'] as const)delete s[k]
}
// The first step always sounds, so no voice is silent for good.
const randomSteps=(d:Draw)=>Array.from({length:d.int(1,16)},(_,n)=>{
  const step:NonNullable<Layer['steps']>[number]={}
  if(d.chance(.2)&&n)step.rest=true
  if(d.chance(.3))step.pitch=d.int(-12,12)
  const probability=d.int(20,100)
  if(d.chance(.3)&&n)step.probability=probability
  if(d.chance(.3))step.velocity=d.int(30,125)
  if(d.chance(.2))step.gate=d.int(5,150)
  if(d.chance(.15))step.accent=true
  return step
})
function drawVoiceLayers(s:Score,d:Draw,count:number){
  const basses=d.int(0,Math.min(3,count-1))
  const drums=d.chance(.25)?d.int(1,Math.max(1,Math.min(2,count-basses-1))):0
  const drumAt=new Set(Array.from({length:Math.min(drums,count-basses-1)},()=>d.int(basses,count-1)))
  const sounding=d.pick(['Inherit','Bands','Each'] as const)
  const bands=Array.from({length:d.int(2,4)},()=>randomInstrument(d))
  const panning=d.pick(['Spread','Centre','Any','Alternate'] as const)
  const pitching=d.pick(['Lanes','Any','Root'] as const)
  const stepping=d.pick(['None','None','Shared','Each'] as const),shared=randomSteps(d)
  for(let i=0;i<count;i++){
    const l=s.layers[i]
    l.volume=d.int(...randomBands.voice)
    l.sound=sounding==='Inherit'?'Inherit':sounding==='Bands'?bands[Math.min(bands.length-1,Math.floor(i*bands.length/count))]:d.chance(.25)?'Inherit':randomInstrument(d)
    if(panning==='Centre')l.pan=0
    else if(panning==='Any')l.pan=d.int(-100,100)
    else if(panning==='Alternate')l.pan=(i%2?1:-1)*d.int(20,100)
    if(pitching==='Any')l.degree=d.int(0,11)
    else if(pitching==='Root')l.degree=0
    if(stepping==='Shared')l.steps=structuredClone(shared)
    else if(stepping==='Each')l.steps=randomSteps(d)
    if(i<basses){
      l.role='Bass'
      l.sound=d.chance(.5)?'Warm Bass':randomInstrument(d)
      if(d.chance(.5)){l.bassNote='Chord root';l.bassInterval=d.pick([-24,-12,0,12])}
      else l.bassInterval=d.int(-36,24)
      if(d.chance(.5))l.changesChord=true
      const dynamics=d.pick(['Steady',...bassDynamicsModes] as const)
      if(dynamics!=='Steady')l.bassDynamics=dynamics
    }else if(drumAt.has(i))l.role='Drum'
  }
}

// Repeating groups: groups, copies, notes and lap (Rhythm), path, travel,
// sides, twist, strike line and camera (Visuals), chord clock and sound
// (Music), each group's instrument, level and pan (Layers).
function drawPattern(s:Score,seed:number,most:number){
  const d=randomStream(seed,parts.pattern)
  const notes=d.int(1,Math.min(16,most))
  const copies=d.int(1,Math.max(1,Math.min(3,Math.floor(most/notes))))
  const groups=d.int(1,Math.max(1,Math.min(12,Math.floor(most/(notes*copies)))))
  // At most six seconds between notes, so the first is heard soon.
  const p:Ensemble={notes,groups,copies,lap:Math.max(8,Math.min(6*notes*groups*copies,d.log(8,600))),drift:d.int(0,2500),noteDrift:d.int(0,2500),
    path:d.pick(paths),sides:d.int(3,24),motion:d.pick(motions),twist:d.int(-180,180),depth:d.int(0,100),
    order:d.pick(orders),motif:Array.from({length:notes},()=>d.int(1,28)),
    clock:d.pick(clocks),interval:d.int(4,120),group:d.int(1,groups),copy:d.int(1,copies),slot:d.int(1,notes),
    texture:d.pick(textures),strikeLine:d.pick(strikeLines),spacing:d.int(10,100),strikePitch:d.pick(['Outgoing','Incoming'] as const)}
  const sounding=d.pick(['Inherit','Each'] as const),panning=d.pick(['Auto','Any'] as const)
  const layers:Record<number,GroupLayer>={}
  for(let g=0;g<groups;g++){
    const l:GroupLayer={volume:d.int(...randomBands.group)}
    if(sounding==='Each')l.sound=randomInstrument(d)
    if(panning==='Any')l.pan=d.int(-100,100)
    layers[g]=l
  }
  p.groupLayers=layers
  // The first note within randomFirst seconds: a phrase that starts later runs on a shorter lap.
  const first=Math.min(...Array.from({length:notes*groups*copies},(_,i)=>orbitTiming(p,i,p.lap).first))
  if(first>randomFirst)p.lap=Math.max(8,Math.floor(p.lap*randomFirst/first))
  s.ensemble=p
  if(d.chance(.5))s.camera={yaw:d.int(-180,180),pitch:d.int(-90,90),zoom:d.int(40,200)}
  s.bpm=d.int(12,160)
  s.chaos=d.int(0,100)
  s.harmony=d.int(0,100)
}

function drawContent(seed:number,volume:number,most:number,rhythm?:RandomRhythm,view?:Geometry,ceiling=randomCeiling):Score{
  const s:Score={...makeScore('Random #'+seed),volume,seed}
  const grouped=!rhythm&&randomStream(seed,parts.arrangement).chance(.5)
  if(grouped)drawPattern(s,seed,most)
  else drawVoices(s,seed,most,rhythm,view,ceiling)
  drawMusic(s,randomStream(seed,parts.music),grouped)
  drawMix(s,randomStream(seed,parts.mix))
  drawVisuals(s,randomStream(seed,parts.visuals),grouped)
  return s
}
export const randomSize=(s:Score)=>s.ensemble?s.ensemble.notes*s.ensemble.groups*s.ensemble.copies:s.count

// Keep sound: the kept instruments by register (the bass takes only a bass),
// and the kept mix, Resonance and depth. Absent in the kit is absent here.
function keepSound(s:Score,kit:SoundKit){
  const out=s as unknown as Record<string,unknown>
  for(const [k,v] of Object.entries(kit.mix))out[k]=v
  for(const k of ['overlay','blend','bassSound','resonance','air','chorus','chorusRate','reflections','roomSize','shimmer'])if(!(k in kit.mix))delete out[k]
  if(s.ensemble){
    const n=s.ensemble.groups,layers={...s.ensemble.groupLayers}
    for(let g=0;g<n;g++){const x=bandSound(kit,groupBand(g,n));if(x)layers[g]={...layers[g],sound:x}}
    s.ensemble={...s.ensemble,groupLayers:layers}
    return
  }
  const melody=s.layers.slice(0,s.count).map((l,i)=>({l,i})).filter(v=>v.l.role!=='Bass')
  const order:Band[]=['low','arp','mid','high']
  s.layers=s.layers.map((l,i)=>{
    if(i>=s.count)return l
    const band:Band=l.role==='Bass'?'bass':order[Math.min(3,Math.floor(melody.findIndex(v=>v.i===i)*4/Math.max(1,melody.length)))]
    const x=bandSound(kit,band)
    return x?{...l,sound:x}:l
  })
}

// The scene for a seed. Options: the device's voice cap and what is kept from
// the scene that was open. Shape layers (one scene in four has two or three
// shapes) share the voice cap with the main shape.
export function randomV1(seed:number,volume:number,options:RandomOptions={}):Score{
  const most=Math.max(8,Math.min(maxVoices,options.most??maxVoices))
  // A kept view is an input: it sets where and how often the voices strike.
  const s=drawContent(seed,volume,most,options.rhythm,options.look?.view)
  if(options.key!==undefined)s.root=options.key
  if(options.sound)keepSound(s,options.sound)
  if(options.look){
    Object.assign(s,applyLook(s,options.look))
    if(s.ensemble||(s.view??'Orbits')!=='Orbits'||s.trigger==='Intersection')s.ellipse=0
  }
  const d=randomStream(seed,parts.stack)
  const shapes=d.chance(.25)?d.int(1,2):0
  let room=most-randomSize(s)
  const stack:ArtLayer[]=[artOrigin]
  for(let k=1;k<=shapes&&room>=4;k++){
    const rate=d.pick(randomRates)
    const content=drawContent(seed*3+k,volume,Math.min(randomLayerNotes,room),undefined,undefined,randomShapeCeiling/rate)
    room-=randomSize(content)
    content.name='Random #'+seed+' · shape '+(k+1)
    const radial=d.chance(.5),repeats=d.pick([1,1,2,3,4])
    const layer:ArtLayer={...artOrigin,id:k,title:'Random shape '+(k+1),content,
      x:d.int(-60,60)/100,y:d.int(-60,60)/100,sx:d.int(30,80)/100,sy:d.int(30,80)/100,angle:d.int(-180,180),
      repeats,shrink:d.int(60,100),spin:d.int(-45,45),dx:d.int(-30,30)/100,dy:d.int(-30,30)/100,
      rate,level:d.int(...randomBands.shape),transpose:d.pick(randomShifts)}
    if(radial&&repeats>1){layer.radial=true;layer.radius=d.int(20,60)/100}
    stack.push(layer)
  }
  if(stack.length>1)s.stack=stack
  const stored:RandomOptions={}
  if(most<maxVoices)stored.most=most
  for(const k of ['key','sound','look','rhythm'] as const)if(options[k]!==undefined)(stored as Record<string,unknown>)[k]=options[k]
  return Object.assign(s,{randomVersion:latestRandom},Object.keys(stored).length?{randomOptions:stored}:{})
}
export function recallRandom(seed:number,volume:number,version:RandomVersion=latestRandom,options?:RandomOptions):Score{
  void version
  return randomV1(seed,volume,options)
}
