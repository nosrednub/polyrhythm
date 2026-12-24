import {note,audible,chordWindow,chordLength,laneGroup,playbackBpm,timeLabel,type Score} from './score.ts'
import {cycleBeats,turns,rate,freeRunning,startBeat,alignClock} from './rhythm.ts'
import {groupAudible} from './ensemble.ts'
import {artLayers,artClock,soloShapes,type ArtLayer} from './art.ts'

// Unfold (Rhythm, Score.unfold): a scene that grows and thins out. It begins with its lowest parts,
// the others join at moments the scene already has, all play, then they leave in reverse and it
// comes round. A journey is a whole number of cycles, so it starts and ends as every voice returns.
// - Everything is a function of the scene and the beat: a seek, the timeline, an offline render and
//   the portable player agree, and every journey is the same.
// - It only ever quietens: crossings() drops the strikes of a part that is not playing, note()
//   scales the others by a level of at most 1, and the sustained bass and pad follow (sustain()).
//   Turns, chords, voice count, notes and alignments are untouched.
// - Individual voices and repeating groups. A Conversation, a Harmonograph and a piece have phrases of
//   their own, and leave it unused.
// - Several shapes share one journey once Score.unfoldStack is set; a scene from before it plays whole.
//   One plan is made on the main clock, and artClock() hands each shape its own part of it, on that
//   shape's clock, so strikes, notes and drawing read it as they do in a scene of one shape.
export const unfoldShapes=['Grow','Grow and settle','One by one'] as const
export const unfoldLengths=[1,2,3,4,6,8,12,16] as const
export const unfoldStarts=['A few','A third','Half'] as const
// In turn: each shape's parts after the shape before it. Together: every shape grows at once.
export const unfoldOrders=['In turn','Together'] as const
// begins: how much plays from the first beat and is left at the end. Absent: A few, the three lowest voices or two groups.
export interface Unfold {shape:typeof unfoldShapes[number];cycles:number;begins?:typeof unfoldStarts[number]}
// Shares of the journey: the last part has joined by `full`, the first leaves from `thin`.
const unfoldArcs:Record<Unfold['shape'],{full:number;thin:number}>={'Grow':{full:.4,thin:.6},'Grow and settle':{full:.25,thin:.45},'One by one':{full:.45,thin:.55}}
// Levels: a part's first and last strikes, the parts that always play and the sustained bass and pad at the ends.
const joinLevel=.5,aloneLevel=.9,aloneBed=.7
const near=1e-6
// units: the parts (voices, or groups) in the order they join, the first always playing. enter and
// leave are beats into the journey, by unit; of gives a part's unit (none: silent); fade is beats, by part; size: notes a group.
export interface UnfoldPlan {origin:number;length:number;units:number[][];enter:number[];leave:number[];of:number[];fade:number[];size:number;ratio:number;shapes?:Map<number,Unfold>}

export function unfolds(s:Score){return !!s.unfold&&!s.conversation&&!s.harmonograph&&!s.piece&&(!several(s)||!!s.unfoldStack)}
export const several=(s:Score)=>(s.stack?.length??0)>1
// A new list of shapes. A scene that unfolds goes on doing so when it gets its second shape.
export function withStack(s:Score,stack:ArtLayer[]):Score{
  return {...s,stack,...stack.length>1&&!several(s)&&!s.unfoldStack&&unfolds(s)?{unfoldStack:'In turn' as const}:{}}
}

function split<T>(list:T[],parts:number){return Array.from({length:parts},(_,k)=>list.slice(Math.round(k*list.length/parts),Math.round((k+1)*list.length/parts))).filter(x=>x.length)}
// How many of n parts begin: `few`, or a share of them rounded up. At least one is left to join.
function begin(s:Score,n:number,few:number){
  const j=unfoldStarts.indexOf(s.unfold!.begins??'A few')
  return j?Math.min(Math.max(1,n-1),Math.max(few,Math.ceil(n/(4-j)))):few
}
// Bass and low first, high last, drums at the end; voice groups join together (large ones in parts).
function voiceUnits(s:Score,single:boolean){
  const still={...s,unfold:undefined,mode:'Fixed',chaos:0},order=new Map<number,number>()
  for(let i=0;i<s.count;i++)if(audible(s,i)&&s.layers[i].volume>0){
    const role=s.layers[i].role
    order.set(i,role==='Drum'?1000:note(still,i,0).midi-(role==='Bass'?1000:0))
  }
  const mean=(v:number[])=>v.reduce((a,i)=>a+order.get(i)!,0)/v.length
  const groups=s.cleanLadder&&s.ladderGroups?.length?s.ladderGroups:undefined,band=(i:number)=>groups?laneGroup(groups,i).group:0
  const byBand=(list:number[])=>{const m=new Map<number,number[]>();for(const i of list)m.set(band(i),[...m.get(band(i))??[],i]);return [...m.values()].sort((a,b)=>mean(a)-mean(b))}
  let all=[...order.keys()].sort((a,b)=>order.get(a)!-order.get(b)!||a-b)
  const few=Math.min(3,Math.max(1,all.length-2)),alone=begin(s,all.length,few)
  // A third or half: whole voice groups first, the lowest group before the next.
  if(alone>few)all=byBand(all).flat()
  const rest=all.slice(alone)
  if(single)return [all.slice(0,alone),...rest.map(i=>[i])]
  const part=Math.max(groups?5:3,rest.length/8)
  return [all.slice(0,alone),...byBand(rest).flatMap(v=>split(v,Math.max(1,Math.round(v.length/part))))]
}
// Every group plays the same phrase, in turn round the lap, so place orders them: each next group is
// the furthest round from those before it (six groups: 1 4, 2 5, 3 6) and the phrases stay evenly spread.
function groupUnits(s:Score,single:boolean){
  const p=s.ensemble!,left=Array.from({length:p.groups},(_,g)=>g).filter(g=>groupAudible(p,g)),all=left.splice(0,1)
  const apart=(a:number,b:number)=>Math.min(Math.abs(a-b),p.groups-Math.abs(a-b)),gap=(g:number)=>Math.min(...all.map(x=>apart(g,x)))*p.groups+apart(g,all.at(-1)!)
  while(left.length)all.push(...left.splice(left.reduce((best,g,j)=>gap(g)>gap(left[best])?j:best,0),1))
  const alone=begin(s,all.length,all.length>3?2:1),rest=all.slice(alone)
  return [all.slice(0,alone),...split(rest,single?rest.length:Math.ceil(rest.length/2))]
}
// The moments a part may join or leave at, in beats into the journey: each cycle's return, chord
// changes (when the journey holds a whole number of them, so they come round with it), every
// fraction p/q of a cycle at which two or more voices meet (q divides their turns), the slowest
// voice's turns or the groups' places round the lap, and sixteenths of the cycle where nothing else is near.
function moments(s:Score,origin:number,B:number,cycles:number){
  const out:{x:number;cost:number}[]=[],J=B*cycles
  const each=(n:number,cost:number,prime=false)=>{for(let k=1;k<n*cycles;k++)if(!prime||common(k,n)===1)out.push({x:k*B/n,cost})}
  each(1,0)
  const chords=s.progression?.length?J/chordLength(s):0
  if(chords>=1&&chords<=2048&&Math.abs(chords-Math.round(chords))<1e-6){
    // From the second cycle, past a Glide's first.
    const from=origin+(s.settle?J:0)
    for(let w=chordWindow(s,from+near),n=0;w.end<from+J-near&&n<2048;w=chordWindow(s,w.end+near),n++)out.push({x:w.end-from,cost:.05})
  }
  if(s.ensemble)each(s.ensemble.groups,.1)
  else{
    const t=Array.from({length:s.count},(_,i)=>turns(s,i))
    if(!s.layers.some((l,i)=>i<s.count&&freeRunning(l)))for(let q=2;q<=32;q++)if(t.filter(n=>n%q===0).length>1)each(q,.1,true)
    const slow=Math.min(...t)
    if(slow<=64)each(slow,.25)
  }
  each(16,.5)
  return out
}
function common(a:number,b:number):number{return b?common(b,a%b):a}
// One round of the journey, in beats. Several shapes: from one full alignment to the next, in whole
// cycles of the main shape, or that cycle alone when they meet more than eight minutes apart, or never.
export function unfoldRound(s:Score){
  const C=cycleBeats(s),clock=several(s)?alignClock(s,0):undefined
  if(clock?.exact&&clock.all)for(let k=1;k<=8;k++){
    const m=k*clock.period/C
    if(m*C*60/playbackBpm(s)>480+1e-6)break
    if(Math.abs(m-Math.round(m))<1e-6)return Math.round(m)*C
  }
  return C
}
// The parts of several shapes in one order. A part's number holds its shape's place in the list.
const shapeStride=1000
function mergeUnits(lists:number[][][],order:Score['unfoldStack']){
  const all=lists.map((units,n)=>units.map(list=>list.map(i=>n*shapeStride+i)))
  if(order==='In turn')return all.flat()
  const K=Math.max(...all.map(u=>u.length-1)),out:number[][]=Array.from({length:K+1},()=>[])
  for(const units of all)units.forEach((list,u)=>out[u&&Math.round(u*K/(units.length-1))].push(...list))
  return out
}
function planOf(s:Score):UnfoldPlan|null{
  const {shape,cycles}=s.unfold!,C=cycleBeats(s),B=unfoldRound(s),J=B*cycles,single=shape==='One by one'
  const solos=several(s)?soloShapes(s):undefined
  const shapes=several(s)?artLayers(s).filter(a=>!a.mute&&a.level&&(!solos||solos.has(a.id))).map(a=>({id:a.id,...artClock(s,a)})):[{id:0,score:s,ratio:1}]
  const lists=shapes.map(({score})=>{const v={...score,unfold:s.unfold};return (v.ensemble?groupUnits(v,single):voiceUnits(v,single)).filter(u=>u.length)})
  const units=several(s)?mergeUnits(lists,s.unfoldStack).filter(u=>u.length):lists[0],K=units.length-1
  if(K<1)return null
  // Start (Together, Apart) begins mid-cycle: the first parts play alone up to the next return, where the journey begins.
  const epoch=B===C?(s.epoch??0)*C:-alignClock(s,0).lap,begins=s.start?startBeat(s):0
  const origin=epoch+(s.start||B!==C?Math.max(0,Math.ceil((begins-epoch)/B-1e-9)):0)*B
  const {full,thin}=unfoldArcs[shape],middle=(full+thin)/2*J,all=moments(s,origin,C,Math.round(J/C))
  // The moment nearest a target, a stronger one a little further off first, always after the last taken.
  const pick=(target:number,gap:number,after:number,until:number)=>{
    let best:typeof all[number]|undefined,least=Infinity
    for(const m of all){
      if(m.x<=after+near||m.x>until+near)continue
      const cost=Math.abs(m.x-target)/gap+m.cost
      if(cost<least-1e-9){least=cost;best=m}
    }
    return best
  }
  const enter=[0],leave=[J]
  for(let u=1,last=0;u<=K;u++)last=enter[u]=pick(full*J*u/K,full*J/K,last,middle)?.x??last
  for(let u=K,last=middle;u;u--)last=leave[u]=pick(J-(1-thin)*J*u/K,(1-thin)*J/K,last,J-2*near)?.x??last
  // Each shape's part of the plan, on its own clock. A silent main shape has no parts, only the bed.
  const plan=(n:number):UnfoldPlan=>{
    const {score,ratio:r}=shapes[n]??{score:s,ratio:1},p=score.ensemble,of:number[]=[]
    units.forEach((list,u)=>{for(const i of list)if(Math.floor(i/shapeStride)===n)of[i%shapeStride]=u})
    // A part rises over its first three turns, or a twelfth of the journey if that is sooner.
    const fade=of.map((u,i)=>Math.min(p?3*cycleBeats(score):3/rate(score,i),J*r/12,(leave[u]-enter[u])*r/2))
    return {origin:origin*r,length:J*r,units,enter:enter.map(x=>x*r),leave:leave.map(x=>x*r),of,fade,size:p?p.notes*p.copies:1,ratio:r}
  }
  const main=plan(shapes.findIndex(a=>!a.id))
  if(several(s))main.shapes=new Map(shapes.flatMap(({id},n)=>{
    if(!id)return []
    const own={...s.unfold!}
    unfoldGiven.set(own,plan(n))
    return [[id,own] as const]
  }))
  return main
}
// What a shape's score carries in place of the scene's Unfold (artClock): its own part of the plan. Never saved.
const unfoldGiven=new WeakMap<Unfold,UnfoldPlan>()
export function shapeUnfold(s:Score,id:number){return s.unfold&&s.unfoldStack?unfoldPlan(s)?.shapes?.get(id):undefined}
// Read for every strike and every frame: kept by score, and by what it reads where copies of a
// scene that differ elsewhere (a view asking for a voice's plain pitch) share one Unfold.
const unfoldMemo=new WeakMap<Score,UnfoldPlan|null>()
const unfoldShared=new WeakMap<Unfold,{key:string;parts:unknown[];plan:UnfoldPlan|null}>()
export function unfoldPlan(s:Score):UnfoldPlan|null{
  if(!s.unfold)return null
  const given=unfoldGiven.get(s.unfold)
  if(given)return given
  const memo=unfoldMemo.get(s)
  if(memo!==undefined)return memo
  let plan:UnfoldPlan|null=null
  if(unfolds(s)){
    // Planning reads the shapes' clocks (artClock), which ask for this plan: none yet.
    unfoldMemo.set(s,null)
    const parts=[s.layers,s.ensemble,s.progression,s.voicings,s.ladderGroups,s.targets,s.markers,s.figure,s.stack]
    const key=[s.count,s.seconds,s.cycle,s.bpm,s.baseRPM,s.epoch,s.settle,s.start,s.chordSpan,s.chordRuns,s.trigger,s.view,s.grid,s.swing,s.ladder,s.cleanLadder,s.sweepOrder,s.melodyShape,s.harmony,s.scale,s.root,s.octave,s.seed,s.slowdown,s.unfoldStack].join()
    const held=unfoldShared.get(s.unfold)
    if(held?.key===key&&held.parts.every((v,j)=>v===parts[j]))plan=held.plan
    else unfoldShared.set(s.unfold,{key,parts,plan:plan=planOf(s)})
  }
  unfoldMemo.set(s,plan)
  return plan
}
function into(p:UnfoldPlan,b:number){const x=(b-p.origin)/p.length;return (x-Math.floor(x+near/p.length))*p.length}
const ramp=(u:number)=>u<=0?0:u>=1?1:u
// How much of the scene has joined: 0 at the ends of the journey, 1 while every part plays.
function grown(p:UnfoldPlan,x:number){const K=p.units.length-1;return Math.min(ramp(x/p.enter[K]),ramp((p.length-x)/(p.length-p.leave[K])))}
// The level of strike i (a voice, or a note of a group) at a beat: 0 while its part is away.
// main: the beat is the scene's, not the shape's own.
export function unfoldLevel(s:Score,i:number,b:number,main=false){
  const p=unfoldPlan(s)
  if(!p)return 1
  const part=Math.floor(i/p.size),u=p.of[part],x=into(p,main?b*p.ratio:b)
  if(!u)return u===0?aloneLevel+(1-aloneLevel)*grown(p,x):1
  if(x<p.enter[u]-near||x>p.leave[u]+near)return 0
  return joinLevel+(1-joinLevel)*Math.min(ramp((x-p.enter[u])/p.fade[part]),ramp((p.leave[u]-x)/p.fade[part]))
}
// The level of the sustained bass and pad.
export function unfoldBed(s:Score,b:number){
  const p=unfoldPlan(s)
  return p?aloneBed+(1-aloneBed)*grown(p,into(p,b)):1
}
// The beats in (from, to) where that level turns, fifty journeys at most (a chord held for ever).
export function unfoldBends(s:Score,from:number,to:number){
  const p=unfoldPlan(s),out:number[]=[],K=p?p.units.length-1:0
  if(p)for(let n=Math.floor((from-p.origin)/p.length),end=n+50;n<end&&p.origin+n*p.length<to;n++)
    for(const x of [0,p.enter[K],p.leave[K]]){const b=p.origin+n*p.length+x;if(b>from&&b<to)out.push(b)}
  return out
}
// How brightly the stage draws a part, 0 (faint, as a muted one) to 1: it lights up on its way to
// the first strike and dims after the last. seen: a voice; seenGroup: a pattern group.
function light(p:UnfoldPlan|null,part:number,b:number){
  const u=p?.of[part]
  if(!p||!u)return 1
  const x=into(p,b),f=p.fade[part]
  return Math.min(ramp(1+(x-p.enter[u])/Math.min(f,p.enter[u])),ramp(1+(p.leave[u]-x)/Math.min(f,p.length-p.leave[u])))
}
export function seen(s:Score,i:number,b:number){return audible(s,i)?light(unfoldPlan(s),i,b):0}
export function seenGroup(s:Score,g:number,b:number){return groupAudible(s.ensemble!,g)?light(unfoldPlan(s),g,b):0}

// A value between what a view draws for a part that is away (or muted) and for one that plays.
export const between=(on:number,away:number,full:number)=>on===1?full:away+(full-away)*on

// Joins and leaves in [from, to] on the transport, those of one moment together, for the timeline.
export interface UnfoldMark {beat:number;joins:boolean;parts:number}
export function unfoldMarks(s:Score,from:number,to:number):UnfoldMark[]{
  const p=unfoldPlan(s),out:UnfoldMark[]=[]
  if(!p)return out
  for(let n=Math.max(0,Math.floor((from-p.origin)/p.length-near));p.origin+n*p.length<=to+near;n++)for(const joins of [true,false])p.units.forEach((list,u)=>{
    const beat=p.origin+n*p.length+(joins?p.enter:p.leave)[u]
    if(!u||beat<from-near||beat>to+near)return
    const same=out.find(m=>m.joins===joins&&Math.abs(m.beat-beat)<near)
    if(same)same.parts+=list.length;else out.push({beat,joins,parts:list.length})
  })
  return out.sort((a,b)=>a.beat-b.beat)
}
export const partsNamed=(s:Score,n:number)=>n+(several(s)?' part':s.ensemble?' group':' voice')+(n===1?'':'s')
export function unfoldMarkText(s:Score,m:UnfoldMark){return partsNamed(s,m.parts)+(m.joins?m.parts===1?' joins':' join':m.parts===1?' leaves':' leave')}
// What comes next, in words, for the line under the timeline.
export function unfoldNext(s:Score,b:number){
  const p=unfoldPlan(s)
  if(!p)return ''
  const end=b<p.origin-near?p.origin:p.origin+(Math.floor((b-p.origin)/p.length+near/p.length)+1)*p.length
  const next=unfoldMarks(s,b,end).find(m=>m.beat>b+near)
  return (next?unfoldMarkText(s,next):'Begins again')+' in '+timeLabel(((next?.beat??end)-b)*60/playbackBpm(s))
}
