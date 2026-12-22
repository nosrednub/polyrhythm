import {type Score,type Layer} from './score.ts'
import {chordPool} from './voice.ts'
import {penDrawing,penRoots,swingSlope,swingAt,penStride,penBassLane,penBedLane,penLanes,penPartOf,penPartDefaults,penFloor,maxPens,type PenDrawing,type PenPart,type PenSwing} from './pendulum.ts'

// What a Harmonograph scene plays (pendulum.ts): each drawing's strikes, their
// notes and the chord clock, all computed per drawing from the beat alone, so
// a seek hears exactly what playback does. One chord a drawing.
// Pitch: one note a lane a drawing, from the chord's clean pool (score.ts
// ladderTones with the bed), spread over the register in rising order: pen 1's
// x, pen 1's y, pen 2's x… So a pen's x crossings sound below its y crossings,
// and the inner pens below the outer ones. The bass pen strikes the chord's
// bass at each of its turns; the bed sounds the chord at each swing.
export interface PenStrike {i:number;k:number;beat:number;t:number;midi:number;velocity:number;gate:number;align?:boolean}
export interface PenScene {n:number;drawing:PenDrawing;start:number;D:number;lanes:number[];strikes:PenStrike[]}

export function penBeats(s:Score){return s.harmonograph!.period*s.bpm/60}
// Where a beat falls: drawing n and its start (beats).
export function penAt(s:Score,b:number){
  const D=penBeats(s),n=Math.max(0,Math.floor(b/D+1e-12))
  return {n,start:n*D,D}
}
export function penChordWindow(s:Score,b:number){
  const {n,start,D}=penAt(s,Math.max(0,b))
  return {index:n,start,end:start+D,position:n+Math.max(0,b-start)/D}
}
export function penPart(s:Score,part:number):Required<PenPart>{
  return {...penPartDefaults[part]??penPartDefaults[0],...s.harmonograph!.parts?.[part]}
}
// Whether a lane sounds: its pen drawn (Pens), the bass pen on, its part unmuted and not soloed away.
export function penAudible(s:Score,i:number){
  const c=s.harmonograph!,part=penPartOf(i),p=penPart(s,part)
  if(i<penBassLane&&(i>>1)>=Math.min(maxPens,c.pens))return false
  if(i===penBassLane&&!c.bass)return false
  return !p.muted&&p.volume>0&&(c.soloPart===undefined||c.soloPart===part)
}
// The lane as a voice layer for the Mixer (audio.ts strikePlan).
export function penLayer(s:Score,i:number):Layer{
  const c=s.harmonograph!,part=penPartOf(i),p=penPart(s,part)
  return {degree:0,volume:p.volume,pan:p.pan,phase:0,sound:p.sound,muted:p.muted||c.soloPart!==undefined&&c.soloPart!==part}
}
// A pen's position at t seconds into its drawing, x and y about −1.2 to 1.2.
export function penPoint(pen:PenSwing,t:number):[number,number]{
  let x=0,y=0
  for(const w of pen.x)x+=swingAt(w,t)
  for(const w of pen.y)y+=swingAt(w,t)
  return [x,y]
}
// Strikes closer than this (seconds) between two pens are an alignment.
export const penAlignSeconds=.06
const penMemo=new Map<string,PenScene>(),penMemoCap=16
const penScoreMemo=new WeakMap<Score,Map<number,PenScene>>()
export function penCacheSize(){return penMemo.size}
export function penKey(s:Score){
  const c=s.harmonograph!
  return JSON.stringify([c.pens,c.ratios,c.detune,c.period,c.strike,c.bass,c.low,c.high,c.seed,
    s.root,s.scale,s.bpm,s.progression,s.voicings,s.bassOctave,s.bassOffset,!!s.scaleFollowsChord])
}
// Everything drawing n plays, in time order. A small LRU cache keeps the drawings
// playback and the stage are on; a seek far away rebuilds one in about a millisecond.
export function penScene(s:Score,n:number):PenScene{
  let own=penScoreMemo.get(s)
  const mine=own?.get(n)
  if(mine)return mine
  const key=penKey(s)+'|'+n
  let hit=penMemo.get(key)
  if(hit)penMemo.delete(key)
  else hit=buildPenScene(s,n)
  penMemo.set(key,hit)
  while(penMemo.size>penMemoCap)penMemo.delete(penMemo.keys().next().value!)
  if(!own)penScoreMemo.set(s,own=new Map())
  if(own.size>=8)own.clear()
  own.set(n,hit)
  return hit
}
// The lane pitches of drawing n: 2·pens rising notes from the chord's clean pool
// within the register (chord tones when there are enough), then the bass and the bed.
function penPitches(s:Score,n:number,pens:number,start:number){
  const c=s.harmonograph!,{chord,pool,tones}=chordPool(s,start+1e-6)
  const want=2*pens
  let range=pool.filter(p=>p>=c.low&&p<=c.high)
  const toned=range.filter(p=>tones.has(p%12))
  if(toned.length>=want)range=toned
  // Too narrow a register: widen it upward, then downward, within E2–C7.
  for(let hi=c.high,lo=c.low;range.length<want&&(hi<96||lo>40);){
    hi=Math.min(96,hi+3);lo=Math.max(40,lo-(hi>=96?3:0))
    range=pool.filter(p=>p>=lo&&p<=hi)
  }
  const lanes=new Array(penLanes).fill(0)
  for(let j=0;j<want;j++)lanes[j]=range.length?range[Math.round(j*(range.length-1)/Math.max(1,want-1))]:c.low+j
  let low=chord.bass
  while(low<36)low+=12
  while(low>=48)low-=12
  lanes[penBassLane]=low
  const bed=pool.filter(p=>p>low&&p>=48&&p<72&&tones.has(p%12)).slice(0,3)
  return {lanes,bed}
}
function buildPenScene(s:Score,n:number):PenScene{
  const c=s.harmonograph!,drawing=penDrawing(c,n),{D:seconds,quiet,pens}=drawing
  const D=penBeats(s),start=n*D,bps=s.bpm/60,base=n*penStride
  const {lanes,bed}=penPitches(s,n,pens.length,start)
  const strikes:PenStrike[]=[]
  // Velocity follows the swing left: strong at the swing, soft at the strike floor.
  const level=(env:number)=>.28+.6*Math.max(0,(env-penFloor)/(1-penFloor))
  const turns=c.strike==='Turns'
  pens.forEach((pen,p)=>{
    for(const [axis,lane] of [[pen.x,2*p],[pen.y,2*p+1]] as const){
      const times=penRoots(turns?axis.map(swingSlope):axis,0,quiet)
      times.forEach((t,j)=>strikes.push({i:lane,k:base+j,beat:start+t*bps,t,midi:lanes[lane],velocity:level(Math.exp(-pen.env*t)),gate:1}))
    }
  })
  // Alignments: strikes of two pens within penAlignSeconds bloom and sound a little fuller.
  strikes.sort((a,b)=>a.t-b.t||a.i-b.i)
  for(let x=0;x<strikes.length;x++)for(let y=x+1;y<strikes.length&&strikes[y].t-strikes[x].t<=penAlignSeconds;y++)
    if(strikes[x].i>>1!==strikes[y].i>>1){
      for(const e of [strikes[x],strikes[y]])if(!e.align){e.align=true;e.velocity=Math.min(1,e.velocity+.08)}
    }
  // The bass pen: three swings a drawing from a turn, so it turns at every sixth of it.
  const env=pens[0]?.env??0
  for(let m=0;m*seconds/6<quiet;m++){
    const t=m*seconds/6
    strikes.push({i:penBassLane,k:base+m,beat:start+t*bps,t,midi:lanes[penBassLane],velocity:.3+.5*Math.exp(-env*t),gate:1.6})
  }
  // The bed: the chord at each swing.
  bed.forEach((m,j)=>strikes.push({i:penBedLane,k:base+j,beat:start,t:0,midi:m,velocity:.55,gate:2.4}))
  strikes.sort((a,b)=>a.beat-b.beat||a.i-b.i||a.k-b.k)
  return {n,drawing,start,D,lanes,strikes}
}
// Strikes in [from, to): every audible lane, from the drawings the window touches.
export function penHits(s:Score,from:number,to:number){
  const D=penBeats(s),hits:{i:number;k:number;beat:number}[]=[]
  if(!(to>from))return hits
  const audible=Array.from({length:penLanes},(_,i)=>penAudible(s,i))
  for(let n=Math.max(0,Math.floor(from/D)-1);n*D<to;n++){
    const list=penScene(s,n).strikes
    let lo=0,hi=list.length
    while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].beat<from-1e-9)lo=mid+1;else hi=mid}
    for(let x=lo;x<list.length&&list[x].beat<to-1e-9;x++){
      const e=list[x]
      if(audible[e.i])hits.push({i:e.i,k:e.k,beat:e.beat})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
// The note of strike (i, k), decoded from its drawing. A probe that names no
// strike (a layout check) gets the lane's note in that drawing.
export function penNote(s:Score,i:number,k:number){
  const n=Math.max(0,Math.floor(k/penStride)),scene=penScene(s,n)
  const found=scene.strikes.find(e=>e.i===i&&e.k===k)
  if(found)return {midi:found.midi,velocity:found.velocity,gate:found.gate,rogue:false}
  const c=s.harmonograph!
  return {midi:scene.lanes[i]||Math.round((c.low+c.high)/2),velocity:.6,gate:1,rogue:false}
}
// What the stage and header need at beat b: the drawing, where it is, and the strikes so far.
export function penNow(s:Score,b:number){
  const {n,start,D}=penAt(s,b),scene=penScene(s,n)
  let struck=0
  while(struck<scene.strikes.length&&scene.strikes[struck].beat<=b+1e-9)struck++
  return {n,start,D,scene,struck,t:(b-start)*60/s.bpm}
}
