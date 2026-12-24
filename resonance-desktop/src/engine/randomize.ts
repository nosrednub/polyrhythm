// Randomize: a scene drawn from the whole space of settings in every tab,
// with no calm bar. Shuffle builds curated Discovery scenes; Randomize draws
// the arrangement, rhythm, layers, music, mix, visuals and shape layers
// directly, each choice even over what its control offers, so some results
// are rough on purpose. It is seeded and versioned like Discovery: a seed and
// version (and the options stored on the scene) rebuild it exactly, so a
// random scene recalls, saves and shares (?r=123456&rv=1). A new generator is
// a new version; version 1 never changes (tests/fixtures/random-v1.json).
//
// Version 2 (randomV2) is one of four arrangements: one set of voices, a choir whose copies part, two phrases at two
// paces (rounds), or two lines of voices. Every note is its own, strikes leave room, and Echo is seldom behind it.
//
// Never drawn: the Master volume (an argument, copied through), mute, solo
// and hidden. Loudness-like levels stay in bands so a scene is never silent
// or harsh: Struck notes 90–180%, Ambience and Effects 20–80%, voice and
// group volumes 40–100%, shape levels 40–90%. Stored numbers are whole or
// rounded, so a seed builds the same scene on every device and browser.
import {artOrigin,type ArtLayer} from './art.ts'
import {v6Swings,v6Weighted,v8Backdrops,v8Bass,v8Beside,v8Clean,v8Conduct,v8Heard,v8Line,v8Pad,v8Reach,v8Release,v8Rounds,v8Row,v8Run,v8Voice} from './discovery.ts'
import {clocks,ensembleDefaults,motions,orbitTiming,orders,paths,strikeLines,textures,type Ensemble,type GroupLayer} from './ensemble.ts'
import {applyLook,bandSound,geometries,groupBand,soundVoices,type SoundKit} from './kits.ts'
import {rotatePoints,withPoints} from './rhythm.ts'
import {latestRandom,type RandomOptions,type RandomRhythm,type RandomVersion} from './randomOptions.ts'
import {bassDynamicsModes,bassPatches,defaultLayer,instruments,keys,makeScore,maxVoices,melodyShapes,palettes,pitchLayouts,scales,startChoices,type Geometry,type Instrument,type Layer,type Score,type Voicing} from './score.ts'
// Versions, seeds and option checks live in randomOptions.ts (needed at startup without the generator).
export {latestRandom,newRandomSeed,randomOptionKeys,randomSeeds,randomVersions,validRandomOptions,validRandomRhythm,type RandomOptions,type RandomRhythm,type RandomVersion} from './randomOptions.ts'

// The level bands (see the header).
export const randomBands={notesLevel:[90,180],ambienceLevel:[20,80],effectsLevel:[20,80],voice:[40,100],group:[40,100],shape:[40,90]} as const
export const randomTriggers=['Top','Custom','Geometry','Angle','Intersection','View'] as const
// Pairwise triggers (Angular coincidence, Path intersections) compare every
// pair of voices, so they are drawn with at most this many.
export const pairwiseVoices=32
// Shape layers hold at most this many voices or notes each.
export const randomLayerNotes=16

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
// Version 1 draws from the instruments and bass beds that existed when it was made, so a seed keeps
// its sounds when more are appended (tests/fixtures/random-v1.json).
const randomV1Instruments=instruments.slice(0,18)
const randomV1Beds=(Object.keys(bassPatches) as (keyof typeof bassPatches)[]).slice(0,4)
const randomInstrument=(d:Draw):Instrument=>d.pick(randomV1Instruments)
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
  s.bassSound=d.pick(randomV1Beds)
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
    path:d.pick(paths.slice(0,5)),sides:d.int(3,24),motion:d.pick(motions),twist:d.int(-180,180),depth:d.int(0,100),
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
  for(const k of ['overlay','blend','bassSound','padSound','resonance','air','chorus','chorusRate','reflections','roomSize','shimmer'])if(!(k in kit.mix))delete out[k]
  if(s.ensemble){
    const n=s.ensemble.groups,layers={...s.ensemble.groupLayers}
    for(let g=0;g<n;g++){const x=bandSound(kit,groupBand(g,n));if(x)layers[g]={...layers[g],sound:x}}
    s.ensemble={...s.ensemble,groupLayers:layers}
    return
  }
  soundVoices(s,kit)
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
  return finishRandom(s,1,most,options)
}

// Random v2: as wide a draw of views, scales, instruments, levels, paths and rhythm, but every voice has a note
// of its own under every chord, and there are more of them: 12 to 30 voices, or a phrase whose copies part and meet
// again. Notes pass the same whole-number check as Discovery v8 (v8Clean), strikes stay near the calm bar, and chords
// last 42 seconds or more. A scene is voices, a choir (it may have a line inside it), rounds or two lines.
// Never reorder or edit the lists and draws below: they are part of what an r2 number means.
export const randomV2Voices:[number,number]=[12,30]
const randomV2Instruments=instruments.slice(0,22)
const randomV2Beds=(Object.keys(bassPatches) as (keyof typeof bassPatches)[]).slice(0,7)
const randomV2Views:Geometry[]=['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade','Spokes','Plate','Seeds','Orrery','Moiré','Farey']
const randomV2Paths:Ensemble['path'][]=['Circle','Polygon','Star','Petals','Pendulum','Square','Rectangle','Cross']
const randomV2Scales=['Minor','Major','Pentatonic','Melodic minor','Phrygian','Mixolydian','Minor pentatonic','Lydian','Dorian','Harmonic minor','Whole tone','Diminished','Blues']
const randomV2Shapes=['Chord arpeggio','Chord arpeggio','Pentatonic'] as const
const randomV2Triggers=['Top','Top','Top','Custom','Geometry','View'] as const
// Points round a turn need a view that goes round: elsewhere one point is met twice a swing.
const roundViews:Geometry[]=['Orbits','Seeds','Orrery','Plate']
const heavyViews:Geometry[]=['Farey','Moiré','Plate']
// Notes and instruments: the key, the scale, two to six chords of it, a bed.
function musicV2(s:Score,d:Draw){
  s.root=d.int(0,11);s.scale=d.pick(randomV2Scales)
  const steps=scales[s.scale].length,count=d.int(2,6)
  s.progression=[0]
  while(s.progression.length<count)s.progression.push((s.progression[s.progression.length-1]+d.int(1,steps-1))%steps)
  if(s.progression[count-1]===0&&count>2)s.progression.pop()
  s.sound=d.pick(randomV2Instruments)
  const over=d.pick(randomV2Instruments),blend=d.int(10,50)
  if(d.chance(.35)){s.overlay=over;s.blend=blend}
  s.bassSound=d.pick(randomV2Beds);s.bassOctave=-1
  s.attack=d.log(3,200);s.release=d.log(1200,5500)
  s.echoTime=roundTo(d.int(100,1200),5);s.tone=roundTo(d.log(900,7000),50)
  s.mode='Fixed';s.chaos=d.int(0,60);s.harmony=100;s.octave=3;s.ellipse=0
}
// The chords of a pattern or of two lines, as voicings: thirds stacked on each step of the scale.
const chordsV2=(s:Score):Voicing[]=>s.progression!.map(step=>{
  const scale=scales[s.scale],at=(n:number)=>scale[n%scale.length]+12*Math.floor(n/scale.length),root=(s.root+at(step))%12
  return {root,tones:[0,2,4].map(n=>at(step+n)-at(step)),label:keys[root]}
})
function mixV2(s:Score,d:Draw){
  drawMix(s,d)
  s.notesLevel=d.int(130,162);s.bass=d.int(45,78);s.pad=d.int(20,55)
  s.resonance=d.int(15,75);s.feedback=d.int(0,50);s.delay=d.int(0,45)
}
// Beside each palette, those that open on another hue: a phrase draws in its palette's first colour.
export const palettePairs:Record<string,string[]>={Dusk:['Nebula','Aurora','Liquid'],Nebula:['Circuits','Liquid','Ember'],Circuits:['Nebula','Liquid','Dusk'],Liquid:['Ember','Nebula','Circuits'],
  Aurora:['Ember','Nebula','Dusk'],Ember:['Liquid','Nebula','Aurora'],Glacier:['Ember','Circuits','Nebula']}
// The other layers take the scene's look, as built or kept, with its palette or one beside it.
function layerLooks(s:Score,palette:string){
  for(const {content:c} of s.stack??[])if(c){
    c.palette=palette;c.trail=s.trail;c.glow=s.glow;c.links=s.links;c.cueSeconds=s.cueSeconds
    // Only from Keep look: no number draws it.
    if(s.orbitPath)c.orbitPath=s.orbitPath
    if(s.chains)c.chains=true;else delete c.chains
  }
}
function looksV2(s:Score,d:Draw,notes:number){
  s.palette=d.pick(Object.keys(palettes).slice(0,7))
  s.trail=d.int(10,90);s.glow=d.int(15,85);s.links=d.int(0,80);s.stars=d.int(0,70)
  const layout=d.pick(pitchLayouts.slice(0,2))
  if(layout!=='Low inside')s.pitchLayout=layout
  // Two thin phrases read as shapes once a line joins their notes.
  if(d.chance(s.ensemble&&!s.ensemble.parting?.85:.4))s.chains=true
  s.currentDepth=d.int(0,80);s.currentPeriod=d.int(20,120);s.cueSeconds=d.int(0,8)/2
  const kind=d.pick(['Sway','Turn','Tumble',undefined] as const),amount=d.int(25,75),speed=d.int(20,60)
  if(kind)s.motion={kind,amount,speed}
  const behind=v6Weighted(d.u(),v8Backdrops(!!s.ensemble&&!s.stack&&notes<=32))
  if(behind)s.backdrop=behind
  const swell=d.pick(['Soft','Soft','Deep',undefined,undefined] as const),fade=d.pick([4,8,8,14] as const)
  if(swell){s.chordSwell=swell;s.swellFade=fade}
  const beside=d.pick(palettePairs[s.palette])
  layerLooks(s,d.chance(s.ensemble&&!s.ensemble.parting?.8:.5)?beside:s.palette)
}
// Each voice's level, pan and instrument, lowest voice first.
function paintV2(d:Draw,turns:number[],phases:number[],degrees?:number[]):Layer[]{
  const sounding=d.pick(['Inherit','Bands','Bands','Each'] as const),bands=Array.from({length:d.int(2,4)},()=>d.pick(randomV2Instruments)),panning=d.pick(['Spread','Spread','Alternate','Any'] as const),n=turns.length
  const stepping=d.chance(.25),steps=Array.from({length:d.int(3,8)},(_,k)=>k&&d.chance(.25)?{rest:true}:{velocity:d.int(60,115)})
  return turns.map((t,i)=>({...v8Voice(t,degrees?.[i]),phase:phases[i],volume:Math.max(40,d.int(48,72)-Math.round(12*i/n)),
    pan:panning==='Spread'?Math.round(60*Math.sin((i+1)*2.39996))||0:panning==='Any'?d.int(-70,70):(i%2?1:-1)*d.int(15,70),
    sound:sounding==='Inherit'?'Inherit':sounding==='Bands'?bands[Math.floor(i*bands.length/n)]:d.pick(randomV2Instruments),...stepping?{steps:structuredClone(steps)}:{}}))
}
const bassV2=(d:Draw,turns:number,conducts:boolean):Layer=>{
  const dynamics=d.pick(['Steady',...bassDynamicsModes.slice(0,2)] as const)
  return {...v8Bass,sound:d.pick(['Warm Bass','Warm Bass','Low Strings','Soft Pad','Grand Piano'] as const),turns,...conducts?{changesChord:true}:{},...dynamics!=='Steady'?{bassDynamics:dynamics}:{}}
}
// Shapes, octaves and voices in turn until every note is clear; a scale that cannot give that gives way to the next.
function fitV2(s:Score,d:Draw,wanted:number,least:number){
  const shape=d.pick(randomV2Shapes),from=randomV2Scales.indexOf(s.scale),octaves=d.chance(.5)?[3,2]:[2,3]
  s.sweepOrder='Rising'
  // The drawn chords first, then the home chord alone, which some scale always clears.
  for(let k=0;k<2*randomV2Scales.length;k++){
    if(k===randomV2Scales.length)s.progression=[0]
    s.scale=randomV2Scales[(from+k)%randomV2Scales.length]
    const steps=scales[s.scale].length,progression=s.progression!.map(n=>n%steps),plain=s.scale==='Blues'||s.scale==='Diminished'
    // Seventh chords of these two scales are rough: they keep to five notes.
    for(const melodyShape of plain?['Pentatonic'] as const:[shape,shape==='Pentatonic'?'Chord arpeggio':'Pentatonic'] as const)for(let n=wanted;n>=least;n--)for(const octave of octaves)
      if(v8Clean(v8Heard({...s,progression,melodyShape},n,octave))){Object.assign(s,{progression,melodyShape,octave});return n}
  }
}
function voicesV2(s:Score,seed:number,most:number,rhythm?:RandomRhythm,view?:Geometry):Score{
  const d=randomStream(seed,parts.rhythm),paint=randomStream(seed,parts.layers),kept=rhythm?.turns.map((t,i)=>({t,phase:rhythm.phases[i]})).sort((a,b)=>b.t-a.t)
  const trigger=d.pick(randomV2Triggers),drawnView=d.pick(randomV2Views),wanted=d.log(...randomV2Voices)
  s.view=rhythm?.view??view??drawnView
  const low=kept?.pop(),n=kept?fitV2(s,d,kept.length,kept.length)??kept.length:fitV2(s,d,Math.min(wanted,most-1),Math.min(12,most-1))!
  if(kept&&low){
    s.bpm=rhythm!.bpm
    if(rhythm!.seconds!==undefined)s.seconds=rhythm!.seconds;else s.cycle=rhythm!.cycle!
    const cycle=s.seconds??s.cycle*60/s.bpm
    s.chordSpan=Math.max(1/64,1/Math.max(1,Math.floor(cycle/60)))
    s.count=n+1;s.layers=v8Pad([{...bassV2(paint,low.t,false),phase:low.phase},...paintV2(paint,kept.map(v=>v.t),kept.map(v=>v.phase))])
    s.melodyShape??='Chord arpeggio'
    return s
  }
  const points=d.int(1,3),turned=d.int(0,359),swings=v6Swings(s.view),figure=d.int(5,60),targets=d.pick([[0],[50],[0,50]])
  // Farey's voices meet at its own marks.
  if(s.view!=='Farey'){
    if(trigger==='Custom'&&roundViews.includes(s.view)){Object.assign(s,withPoints(s,points));Object.assign(s,rotatePoints(s,turned))}
    else if(trigger==='Geometry'){s.trigger=trigger;s.targets={[s.view]:targets}}
    else if(trigger==='View'&&(s.view==='Pendulums'||s.view==='Strings')){s.trigger=trigger;s.figure=s.view==='Strings'?{bow:figure}:{bell:figure}}
  }
  const per=swings*(s.trigger==='Custom'?points:s.trigger==='Geometry'?targets.length:1)
  s.bpm=60;s.seconds=d.log(240,1500)
  const conductor=v8Conduct(s,per,d.int(60,120)),cycle=s.seconds
  const style=d.pick(['Run','Run','Skips','Any','Two paces','Round'] as const),rate=.8+1.5*d.u(),mean=rate*cycle/per/n
  // Pendulums a turn apart swing as one bunch for minutes of a long cycle: more turns apart, they fan out soon.
  const gap=s.view==='Pendulums'?Math.max(2,Math.ceil(cycle/400)):1
  let turns=v8Run(n,mean,style==='Skips'?Math.max(2,gap):gap)
  if(style==='Any'){
    const least=Math.max(2,Math.round(mean*.5)),top=Math.max(least+n+2,Math.round(1.5*mean)),set=new Set<number>()
    while(set.size<n)set.add(d.int(least,top))
    turns=[...set].sort((a,b)=>b-a)
  }else if(style==='Round')turns=Array(n).fill(Math.max(2,Math.round(mean)))
  else if(style==='Two paces')turns=[...v8Run(Math.ceil(n/2),mean*1.4,gap),...v8Run(Math.floor(n/2),mean*.6,gap)].sort((a,b)=>b-a)
  // Arms: the run cut into bands set round the figure. A round always is one, a voice to an arm.
  const arms=d.chance(.4)?d.int(2,5):1,spread=turns.map((_,i)=>style==='Round'?Math.round(3600*i/n)/10:Math.round(3600*Math.floor(i*arms/n)/arms)/10)
  s.count=n+1
  s.layers=v8Pad([bassV2(paint,conductor,per===swings),...paintV2(paint,turns,spread)])
  const grid=d.pick([4,8,16]),swing=d.int(5,30)
  if(d.chance(.15)){s.grid=1/grid;if(d.chance(.4))s.swing=swing}
  const loose=d.int(5,30)
  if(d.chance(.25))for(const l of s.layers.slice(1,s.count))l.humanize=loose
  v8Release(s,[conductor,...turns],per)
  return s
}
// Views for a few voices: not the costly ones, nor Ripples, which leaves the stage nearly bare until a drop falls.
const randomV2Lines=randomV2Views.filter(v=>!heavyViews.includes(v)&&v!=='Ripples')
// A line of voices on a view of its own, on the notes of the row above the scene's own.
function lineV2(s:Score,seed:number,row:number[],room:number,title:string,small:boolean){
  const d=randomStream(seed,parts.stack),high=v8Reach(row).slice(0,Math.min(room,d.int(8,12)))
  if(high.length<6)return
  const view=d.pick(randomV2Lines.filter(v=>v!==s.view)),sw=v6Swings(view),size=small?.5:d.int(75,100)/100
  const turns=v8Run(high.length,(.4+.4*d.u())*s.seconds!/sw/high.length),own=d.pick(randomV2Instruments)
  const layer=v8Line(s,title,high,view,turns,{bass:own,low:own,arp:own,mid:own,high:own},{sx:size,sy:size})
  layer.level=d.int(60,85)
  if(!small&&d.chance(.4)){s.stack=[{...artOrigin,...v8Beside[0]},{...layer,...v8Beside[1]}]}
  else s.stack=[{...artOrigin},layer]
}
function linesV2(s:Score,seed:number,most:number):Score|undefined{
  const d=randomStream(seed,parts.rhythm),paint=randomStream(seed,parts.layers)
  s.chaos=0
  const row=v8Row(s,chordsV2(s),true),low=row.filter(k=>k<=11).slice(0,d.int(7,10))
  if(low.length<4||v8Reach(row.slice(low.length)).length<6)return
  // Four to six threads or strings alone draw little: those views go to the longer line.
  s.view=d.pick(randomV2Lines.filter(v=>v!=='Strings'&&v!=='Cascade'))
  const sw=v6Swings(s.view)
  s.bpm=60;s.seconds=d.log(300,1500)
  const conductor=v8Conduct(s,sw,d.int(60,120)),turns=v8Run(low.length,(.6+.6*d.u())*s.seconds/sw/low.length,d.chance(.3)?2:1)
  s.count=low.length+1
  s.layers=v8Pad([bassV2(paint,conductor,true),...paintV2(paint,turns,turns.map(()=>0),low)])
  lineV2(s,seed,row.slice(low.length),most-s.count,'Upper line',false)
  v8Release(s,[conductor,...turns],sw)
  return s
}
function choirV2(s:Score,seed:number,most:number):Score|undefined{
  const d=randomStream(seed,parts.pattern),row=v8Row(Object.assign(s,{chaos:0}),chordsV2(s)),copies=d.int(2,4),inner=d.chance(.35)&&row.length>=14
  const picks=inner?row.slice(0,row.length-6):row,notes=Math.min(picks.length,Math.floor((most-(inner?12:0))/copies),d.int(8,20))
  if(notes<8)return
  const motif=picks.slice(0,notes).map(k=>k+1),down=d.chance(.3),laps=d.int(6,30),walking=d.chance(.35)
  if(down)motif.reverse()
  const lead=walking?0:Math.min(25000,Math.round((notes-1)*d.int(1,2)/laps*10000))
  const lap=Math.max(16,Math.min(90,Math.round(notes*copies*(1+lead/20000)/(.9+1.2*d.u())))),path=d.pick(randomV2Paths)
  const sounding=d.pick(randomV2Instruments)
  s.ensemble={...ensembleDefaults,notes,groups:1,copies,lap,drift:0,noteDrift:lead,path,sides:d.int(3,8),motion:'Forward',twist:d.chance(.3)?d.int(-90,90):0,depth:d.int(20,90),
    order:'Custom',motif,clock:'Timer',interval:lap*Math.ceil(d.int(42,90)/lap),group:1,copy:1,slot:notes,texture:d.pick(textures.slice(0,2)),strikeLine:'Straight',spacing:d.pick([25,50,75,100]),
    parting:{lead:walking?'Evenly':d.pick(['Evenly','Low notes first','High notes first'] as const),by:d.int(1,3),laps},groupLayers:{0:{sound:sounding,volume:d.int(64,80)}}}
  s.bpm=60;s.seconds=lap*laps;s.view='Orbits'
  if(inner)lineV2(s,seed,row.slice(notes),most-notes*copies,'Line inside',true)
  else if(d.chance(.5))s.camera={yaw:d.int(-180,180),pitch:d.int(-55,55),zoom:d.int(80,140)}
  return s
}
// Two phrases, one inside the other, each on its own notes and path.
function roundsV2(s:Score,seed:number):Score|undefined{
  const d=randomStream(seed,parts.pattern),row=v8Row(Object.assign(s,{chaos:0}),chordsV2(s)),path=d.pick(randomV2Paths)
  // The whole row, 16 to 18 clear notes, shared out about evenly.
  const out=v8Rounds(s,row,(row.length>>1)+d.int(-1,1),row.length,{pair:d.u(),lap:d.int(8,13),paths:[path,d.pick(randomV2Paths.filter(p=>p!==path))],sides:d.int(3,8),
    sounds:[d.pick(randomV2Instruments),d.pick(randomV2Instruments)],down:d.chance(.3),chord:d.int(50,90)})
  if(!out)return
  out.ensemble!.groupLayers![0].volume=d.int(64,80)
  const [first,other]=out.stack!,p=other.content!.ensemble!,place=d.pick(['Inside','Beside','Over','Crossed'] as const)
  other.level=d.int(75,100)
  if(place==='Beside'){Object.assign(first,v8Beside[0]);Object.assign(other,v8Beside[1])}
  else if(place==='Over'){Object.assign(first,{y:.22,sx:.84,sy:.84});Object.assign(other,{y:-.22,sx:.84,sy:.84})}
  else if(place==='Crossed'){Object.assign(first,{sx:.9,sy:.9});Object.assign(other,{angle:d.pick([30,45,90])})}
  p.sides=d.int(5,9);p.depth=d.int(25,90);out.ensemble!.depth=d.int(25,90)
  return out
}
export function randomV2(seed:number,volume:number,options:RandomOptions={}):Score{
  const most=Math.max(8,Math.min(maxVoices,options.most??maxVoices)),chosen=randomStream(seed,parts.arrangement).u()
  const plain=()=>{
    const s:Score={...makeScore('Random #'+seed),volume,seed}
    musicV2(s,randomStream(seed,parts.music))
    if(options.key!==undefined)s.root=options.key
    return s
  }
  // Two lines need a figure of their own each, so a kept look draws voices or a pattern.
  const free=!options.rhythm&&!options.look
  const drawn=options.rhythm||chosen<.42?undefined:chosen<.605?choirV2(plain(),seed,most):free&&chosen>=.805?linesV2(plain(),seed,most):roundsV2(plain(),seed)
  const s=drawn??voicesV2(plain(),seed,most,options.rhythm,options.look?.view)
  mixV2(s,randomStream(seed,parts.mix))
  looksV2(s,randomStream(seed,parts.visuals),randomSize(s))
  if(options.sound)keepSound(s,options.sound)
  if(options.look){Object.assign(s,applyLook(s,options.look));s.ellipse=0;layerLooks(s,s.palette)}
  return finishRandom(s,2,most,options)
}
// The version and the options a scene stores.
function finishRandom(s:Score,version:RandomVersion,most:number,options:RandomOptions):Score{
  const stored:RandomOptions={}
  if(most<maxVoices)stored.most=most
  for(const k of ['key','sound','look','rhythm'] as const)if(options[k]!==undefined)(stored as Record<string,unknown>)[k]=options[k]
  return Object.assign(s,{randomVersion:version},Object.keys(stored).length?{randomOptions:stored}:{})
}
export function recallRandom(seed:number,volume:number,version:RandomVersion=latestRandom,options?:RandomOptions):Score{
  return version===1?randomV1(seed,volume,options):randomV2(seed,volume,options)
}
