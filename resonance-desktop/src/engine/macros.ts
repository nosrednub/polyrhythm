// Feel: six plain-language dials over existing Score fields. No new engine
// features and no new saved fields, so preset and favorite matching by
// JSON.stringify keeps working. See docs/feel-controls.md.
//
// Every dial is a pure read/write pair:
//   readFeel(score, base?)            → where the scene sits, 0–100 per dial
//   applyFeel(score, change, base?)   → only the fields that change
// `base` is the scene as opened (App's baseline). Density uses it as its
// ceiling, so thinning a scene can be undone by the same dial.
//
// One write rule for every dial: each field it owns has a curve onto 0–1
// (log for times, speeds and frequencies). The reading is the weighted mean
// of those positions. Moving the dial up moves every position c to
// c+(1−c)·t; moving it down, to c·(1−t), with one t for all fields. Fields
// keep their relative character, stay inside their curve, and reach the
// curve's end together at 0 and 100. A field already outside its curve
// (a hand-set value) is left alone until the dial moves back toward it.
import {maxPlaybackSpeed,playbackBpm,speedLabel,timeLabel,clearMix,type Layer,type Score} from './score.ts'
import {cycleBeats,rate} from './rhythm.ts'
import {driftLimit,type Ensemble} from './ensemble.ts'
import {moodNames as discoveryMoods} from './moods.ts'
import {canonVoices} from './iris.ts'
import {maxPens} from './pendulum.ts'
import {maxPieceVoices} from './piece.ts'

export const feelDials=['pace','density','depth','space','warmth','drift'] as const
export type FeelDial=typeof feelDials[number]
export type Feel=Record<FeelDial,number>
export const feelMoodNames=[...discoveryMoods,'Sleep'] as const
export type FeelMood=typeof feelMoodNames[number]
export type FeelChange=Partial<Feel>&{mood?:FeelMood}

// Plain words for the UI. Captions say what moves, not how.
export const feelInfo:Record<FeelDial,{label:string;low:string;high:string;caption:string}>={
  pace:{label:'Pace',low:'Slower',high:'Faster',caption:'How fast everything moves. Every voice keeps its exact meetings.'},
  density:{label:'Density',low:'Sparse',high:'Full',caption:'How many parts play. The highest, fastest parts rest first; the bass stays. Conversation: canons. Harmonograph: pens.'},
  depth:{label:'Depth',low:'Light',high:'Deep',caption:'Body underneath: Resonance bloom, bass and pad. Deepest settings drop the bass an octave.'},
  space:{label:'Space',low:'Close',high:'Vast',caption:'Room size and echoes.'},
  warmth:{label:'Warmth',low:'Clear',high:'Warm',caption:'Softer note starts, longer tails and darker echoes.'},
  drift:{label:'Drift',low:'Exact',high:'Loose',caption:'Voices: notes loosen slightly in time. Patterns: phrases spread apart. Gentle only; pitches never change. Not in a Conversation or a Harmonograph, where timing is exact.'},
}

// Fallbacks mirror audio.ts, so an unset field reads as what is heard.
const fallback={tone:5500,feedback:34,bass:55,pad:48,resonance:0,effectsLevel:clearMix.effectsLevel}

// ---------------------------------------------------------------- curves
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
const clamp01=(x:number)=>clamp(x,0,1)
// Linear and logarithmic curves from unit position u to a stored value.
function lin(lo:number,hi:number){return {at:(u:number)=>lo+(hi-lo)*u,unit:(v:number)=>(v-lo)/(hi-lo)}}
function log(lo:number,hi:number){
  const k=Math.log(hi/lo)
  return {at:(u:number)=>lo*Math.exp(k*u),unit:(v:number)=>Math.log(Math.max(1e-9,v)/lo)/k}
}
const roundTo=(v:number,step:number)=>Math.round(v/step)*step

// Pace: playback speed 1/8× at 0, 1× at 50, 4× at 100, log within each half.
// Stored as Score.slowdown (a duration factor), the same field as the Speed menu.
const paceFloor=-3,paceCeiling=2
const menuSlowdowns=[256,128,64,32,16,8,4,2,1,.8,1/1.5,.5,1/3,.25,.125,.0625,1/maxPlaybackSpeed]
function paceUnit(slowdown:number){
  const x=Math.log2(1/slowdown)
  return x<=0?.5-.5*x/paceFloor:.5+.5*x/paceCeiling
}
function paceSlowdown(u:number){
  const x=u<=.5?paceFloor*(1-2*u):paceCeiling*(2*u-1)
  const exact=2**-x
  // Detents at the Speed menu's steps; elsewhere two significant digits of speed.
  const menu=menuSlowdowns.find(f=>Math.abs(Math.log2(f/exact))<.05)
  if(menu!==undefined)return menu
  const speed=Number((1/exact).toPrecision(2))
  return clamp(1/speed,1/maxPlaybackSpeed,256)
}

// ---------------------------------------------------------------- solver
// A field a dial owns: its current value, its curve and its weight.
interface Part {now:number;unit:(v:number)=>number;at:(u:number)=>number;w:number}
function reading(parts:Part[],values:number[]){
  let sum=0,weight=0
  parts.forEach((p,i)=>{sum+=p.w*clamp01(p.unit(values[i]));weight+=p.w})
  return weight?100*sum/weight:0
}
function moved(p:Part,t:number,up:boolean){
  const c=p.unit(p.now)
  // Out beyond the curve in the direction of travel: keep the hand-set value.
  if(up?c>=1:c<=0)return p.now
  const target=up?c+(1-c)*t:c*(1-t)
  return t===0?p.now:p.at(target)
}
// Find one t that brings the weighted reading to the target. Rounding and
// whole-number fields make the reading a step function; take the closest.
function solve(parts:Part[],target:number):number[]{
  const now=parts.map(p=>p.now),start=reading(parts,now)
  const up=target>start
  const at=(t:number)=>parts.map(p=>moved(p,t,up))
  let lo=0,hi=1,best=now,gap=Math.abs(start-target)
  for(let i=0;i<48;i++){
    const t=(lo+hi)/2,values=at(t),r=reading(parts,values)
    const d=Math.abs(r-target)
    if(d<gap-1e-9){gap=d;best=values}
    if(up?r<target:r>target)lo=t;else hi=t
  }
  const end=at(hi),d=Math.abs(reading(parts,end)-target)
  return d<gap-1e-9?end:best
}

// ---------------------------------------------------------------- dials
// Each dial lists its parts for a score and turns solved values into a patch.
interface Dial {
  parts(s:Score,base?:Score):Part[]
  commit(s:Score,values:number[],base?:Score):Partial<Score>
  available(s:Score,base?:Score):boolean
  readout(s:Score,base?:Score):string
}
function plain(keys:{key:keyof Score;curve:{at:(u:number)=>number;unit:(v:number)=>number};w:number;
  fallback?:number;round:(v:number)=>number;min:number;max:number}[]){
  return {
    parts:(s:Score):Part[]=>keys.map(({key,curve,w,fallback:f,round,min,max})=>({
      now:(s[key] as number|undefined)??f??0,unit:curve.unit,w,
      at:(u:number)=>clamp(round(curve.at(u)),min,max)})),
    commit:(s:Score,values:number[])=>{
      const patch:Partial<Score>={}
      // Write a field only when its rounded value really changed.
      keys.forEach(({key,fallback:f},i)=>{if(values[i]!==((s[key] as number|undefined)??f??0))(patch as Record<string,unknown>)[key]=values[i]})
      return patch
    }
  }
}

const pace:Dial={
  parts:s=>[{now:s.slowdown??1,unit:paceUnit,at:paceSlowdown,w:1}],
  commit:(s,[slowdown])=>slowdown===(s.slowdown??1)?{}:{slowdown},
  available:()=>true,
  readout:s=>{
    const capped=playbackBpm(s)<s.bpm/(s.slowdown??1)-1e-9
    return speedLabel(s.slowdown??1)+' speed · cycle '+timeLabel(cycleBeats(s)*60/playbackBpm(s))+(capped?' · held back: dense pattern':'')
  }
}

// Density, individual voices. Step probability is never used: it drops
// strikes at seeded random, and reunions would lose voices. Every Bass-role
// voice stays, and the fastest voices rest first.
// When the list runs slow to fast (Discovery, the journeys, automatic
// speeds), Density is Score.count, the same field as Orbital voices: the top
// of the list goes first, which in Discovery is also the highest pitch, and
// the voice ladder is kept so no remaining voice moves. (A preset with a sweep
// order and no voice ladder plays its fastest voices lowest: the voices left
// take the scene's lowest notes again, so every sweep still climbs from the
// same note; see sweepRank.) Otherwise (Long Arc
// runs fast to slow) it mutes the fastest voices instead.
function voiceRange(s:Score,base?:Score){
  const ceiling=Math.min(s.layers.length,Math.max(s.count,base&&!base.ensemble?base.count:0,s.ladder??0))
  let lastBass=-1
  s.layers.forEach((l,i)=>{if(i<ceiling&&l.role==='Bass')lastBass=i})
  return {floor:Math.min(ceiling,Math.max(2,lastBass+2)),ceiling}
}
function slowToFast(s:Score,base?:Score){
  const {ceiling}=voiceRange(s,base),rates:number[]=[]
  for(let i=0;i<ceiling;i++){
    if(s.layers[i].role!=='Bass')rates.push(rate(s,i))
    // A Bass voice above the melody (Add bass voice) would be hidden first, so mute instead.
    else if(rates.length)return false
  }
  return rates.every((r,j)=>!j||r>=rates[j-1]-1e-12)
}
const playing=(l:Layer)=>!l.muted&&l.volume>0
// Non-bass voices of the active list, fastest first (later voices first on ties).
function restOrder(s:Score){
  return Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass')
    .sort((a,b)=>rate(s,b)-rate(s,a)||b-a)
}
function voiceMutes(s:Score){
  const active=s.layers.slice(0,s.count),bass=active.filter(l=>l.role==='Bass'&&playing(l)).length
  return {now:active.filter(playing).length,floor:Math.min(s.count,Math.max(2,bass+1)),ceiling:s.count}
}
function setVoices(s:Score,target:number):Layer[]{
  const layers=s.layers.slice(),order=restOrder(s)
  let now=voiceMutes(s).now
  for(const i of target<now?order:order.reverse()){
    if(now===target)break
    const l=layers[i]
    if(target<now&&playing(l)){layers[i]={...l,muted:true};now--}
    else if(target>now&&l.muted&&l.volume>0){layers[i]={...l,muted:false};now++}
  }
  return layers
}
// Density, patterns: mute whole groups, fastest first (group 0, the high
// band in Discovery). Changing Groups would retime every group.
function audibleGroups(p:Ensemble){
  return Array.from({length:p.groups},(_,g)=>g).filter(g=>!p.groupLayers?.[g]?.muted&&p.groupLayers?.[g]?.volume!==0)
}
function setGroups(p:Ensemble,target:number):Ensemble{
  const layers:Record<number,NonNullable<Ensemble['groupLayers']>[number]>={...p.groupLayers}
  let audible=audibleGroups(p).length
  if(target<audible){
    for(let g=0;g<p.groups&&audible>target;g++){
      const l=layers[g]
      if(l?.muted||l?.volume===0)continue
      layers[g]={...l,muted:true};audible--
    }
  }else{
    for(let g=p.groups-1;g>=0&&audible<target;g--){
      const l=layers[g]
      if(!l?.muted||l.volume===0)continue
      const {muted:_,...rest}=l
      if(Object.keys(rest).length)layers[g]=rest;else delete layers[g]
      audible++
    }
  }
  const {groupLayers:_,...rest}=p
  return Object.keys(layers).length?{...rest,groupLayers:layers}:rest
}
// Density, Conversation: Canons, down to none (the voice always sings). Harmonograph: Pens,
// down to one. As with voices, the ceiling is the scene as opened (base), so thinning can be
// undone by the same dial. A scene opened in another arrangement takes the one it kept aside
// (savedConversation, savedHarmonograph), else the whole range. Neither reads count or layers,
// so those hidden Individual-voices settings stay as they are.
function partRange(s:Score,base?:Score){
  // A piece: Variation voices, down to none (the ground alone).
  if(s.piece){
    const c=s.piece,opened=base&&(base.piece??base.savedPiece)
    return {now:c.voices,floor:0,ceiling:Math.min(maxPieceVoices,Math.max(c.voices,base?opened?.voices??maxPieceVoices:0))}
  }
  if(s.conversation){
    const c=s.conversation,opened=base&&(base.conversation??base.savedConversation)
    return {now:c.canons,floor:0,ceiling:Math.min(canonVoices.length,Math.max(c.canons,base?opened?.canons??canonVoices.length:0))}
  }
  const c=s.harmonograph!,opened=base&&(base.harmonograph??base.savedHarmonograph)
  return {now:c.pens,floor:1,ceiling:Math.min(maxPens,Math.max(c.pens,base?opened?.pens??maxPens:0))}
}
const density:Dial={
  parts:(s,base)=>{
    if(s.conversation||s.harmonograph||s.piece){
      const {now,floor,ceiling}=partRange(s,base),span=Math.max(1,ceiling-floor)
      return [{now,w:1,unit:n=>(n-floor)/span,at:u=>clamp(Math.round(floor+u*span),floor,ceiling)}]
    }
    if(s.ensemble){
      const p=s.ensemble,span=Math.max(1,p.groups-1)
      return [{now:audibleGroups(p).length,w:1,unit:n=>(n-1)/span,at:u=>clamp(Math.round(1+u*span),1,p.groups)}]
    }
    const {now,floor,ceiling}=slowToFast(s,base)?{now:s.count,...voiceRange(s,base)}:voiceMutes(s),span=Math.max(1,ceiling-floor)
    return [{now,w:1,unit:n=>(n-floor)/span,at:u=>clamp(Math.round(floor+u*span),2,s.layers.length)}]
  },
  commit:(s,[n],base)=>{
    if(s.conversation)return n===s.conversation.canons?{}:{conversation:{...s.conversation,canons:n}}
    if(s.harmonograph)return n===s.harmonograph.pens?{}:{harmonograph:{...s.harmonograph,pens:n}}
    if(s.piece)return n===s.piece.voices?{}:{piece:{...s.piece,voices:n}}
    if(s.ensemble){
      if(n===audibleGroups(s.ensemble).length)return {}
      return {ensemble:setGroups(s.ensemble,n)}
    }
    if(slowToFast(s,base))return n===s.count?{}:{count:n}
    return n===voiceMutes(s).now?{}:{layers:setVoices(s,n)}
  },
  available:(s,base)=>{
    // A soloed part would hide the change.
    if(s.conversation||s.harmonograph||s.piece){
      const {floor,ceiling}=partRange(s,base)
      return (s.conversation??s.harmonograph??s.piece)!.soloPart===undefined&&ceiling>floor
    }
    if(s.ensemble)return s.ensemble.groups>1&&s.ensemble.soloGroup===undefined
    if(s.layers.some((l,i)=>i<s.count&&l.solo))return false
    const {floor,ceiling}=slowToFast(s,base)?voiceRange(s,base):voiceMutes(s)
    return ceiling>floor
  },
  readout:(s,base)=>{
    if(s.conversation||s.harmonograph||s.piece){
      const {now,ceiling}=partRange(s,base)
      if(s.piece)return now+' of '+ceiling+(ceiling===1?' variation voice':' variation voices')
      return s.conversation?'The voice and '+now+' of '+ceiling+(ceiling===1?' canon':' canons'):now+' of '+ceiling+(ceiling===1?' pen':' pens')
    }
    if(s.ensemble){
      const p=s.ensemble
      return audibleGroups(p).length+' of '+p.groups+' groups playing'
    }
    if(!slowToFast(s,base))return voiceMutes(s).now+' of '+s.count+' voices playing'
    return s.count+' of '+voiceRange(s,base).ceiling+' voices'
  }
}

// Depth: Resonance bloom (weighted double), bass and pad levels. Bass and pad
// sound only with chords on. Bass octave is a threshold, not a weight: it
// drops to −1 when Depth is raised to 70 or more and returns to the scene's
// own octave (base) when Depth is lowered to 30 or less, so small moves never
// jump an octave. Without a base it is never raised.
const depthPlain=plain([
  {key:'resonance',curve:lin(0,100),w:2,fallback:fallback.resonance,round:Math.round,min:0,max:100},
  {key:'bass',curve:lin(20,95),w:1,fallback:fallback.bass,round:Math.round,min:0,max:100},
  {key:'pad',curve:lin(15,85),w:1,fallback:fallback.pad,round:Math.round,min:0,max:100},
])
const depth:Dial={
  parts:s=>depthPlain.parts(s),
  commit:(s,values)=>depthPlain.commit(s,values),
  available:()=>true,
  readout:s=>{
    const chords=!!s.progression?.length
    return 'Resonance '+(s.resonance??0)+(chords?' · bass '+(s.bass??fallback.bass)+' · pad '+(s.pad??fallback.pad):' · bass and pad need chords')+
      ((s.bassOctave??0)<0?' · low bass':'')
  }
}
function bassOctave(s:Score,from:number,to:number,base?:Score):Partial<Score>{
  const now=s.bassOctave??0,home=base?base.bassOctave??0:now
  if(to>from&&to>=70&&now>-1)return {bassOctave:-1}
  if(to<from&&to<=30&&now<home)return {bassOctave:home}
  return {}
}

// Space: reverb (weighted double), echo level, echo repeats and the effects
// bus. Echo time stays: changing it retimes the delay line, which would
// stutter under a drag. Repeats stop at 65 of the allowed 82.
const spacePlain=plain([
  {key:'space',curve:lin(10,95),w:2,round:Math.round,min:0,max:100},
  {key:'delay',curve:lin(0,50),w:1,round:Math.round,min:0,max:100},
  {key:'feedback',curve:lin(15,65),w:1,fallback:fallback.feedback,round:Math.round,min:0,max:82},
  {key:'effectsLevel',curve:lin(25,100),w:1,fallback:fallback.effectsLevel,round:Math.round,min:0,max:100},
])
const space:Dial={
  parts:s=>spacePlain.parts(s),
  commit:(s,values)=>spacePlain.commit(s,values),
  available:()=>true,
  readout:s=>'Reverb '+s.space+' · echo '+s.delay+' · repeats '+(s.feedback??fallback.feedback)
}

// Warmth: the echo filter falls (it filters only the reverb and echo send;
// dry notes keep their instrument's brightness), attacks soften and tails
// lengthen. Instruments are never swapped.
const warmthPlain=plain([
  {key:'tone',curve:log(9000,1200),w:2,fallback:fallback.tone,round:v=>roundTo(v,10),min:300,max:10000},
  {key:'attack',curve:log(3,300),w:1,round:Math.round,min:1,max:5000},
  {key:'release',curve:log(1500,9000),w:1,round:v=>roundTo(v,50),min:1,max:20000},
])
const warmth:Dial={
  parts:s=>warmthPlain.parts(s),
  commit:(s,values)=>warmthPlain.commit(s,values),
  available:()=>true,
  readout:s=>'Echo filter '+((s.tone??fallback.tone)/1000).toFixed(1)+' kHz · attack '+s.attack+' ms · tail '+(s.release/1000).toFixed(1)+' s'
}

// Drift. Voices: every voice's humanize (timing looseness, up to ±40 ms).
// Full reunions stay exact (rhythm.ts) and no pitch moves. Chaos is never
// written: it moves notes along the scale or voice ladder, which can put
// two voices on one pitch. Patterns: group drift and note drift, the
// deterministic speed spreads that fan phrases apart, up to 1000 and 1200.
// Conversation and Harmonograph: none. Rings must agree and pendulums swing
// exactly, so Drift is unavailable there and reads Exact.
const humanizeCurve=lin(0,40)
// A piece keeps its written timing.
const exactOnly=(s:Score)=>!!(s.conversation||s.harmonograph||s.piece)
const drift:Dial={
  parts:s=>{
    if(exactOnly(s))return []
    if(s.ensemble){
      const p=s.ensemble,most=driftLimit(p),g=lin(0,most*.4),n=lin(0,most*.48)
      return [
        {now:p.drift,w:1,unit:g.unit,at:u=>clamp(roundTo(g.at(u),10),0,most)},
        {now:p.noteDrift??0,w:1,unit:n.unit,at:u=>clamp(roundTo(n.at(u),10),0,most)}]
    }
    return s.layers.map(l=>({now:l.humanize??0,w:1,unit:humanizeCurve.unit,at:u=>clamp(Math.round(humanizeCurve.at(u)),0,100)}))
  },
  commit:(s,values)=>{
    if(exactOnly(s))return {}
    if(s.ensemble){
      const p=s.ensemble,[g,n]=values
      if(g===p.drift&&n===(p.noteDrift??0))return {}
      const next:Ensemble={...p,drift:g}
      if(n!==(p.noteDrift??0))next.noteDrift=n
      return {ensemble:next}
    }
    let changed=false
    const layers=s.layers.map((l,i):Layer=>{
      if(values[i]===(l.humanize??0))return l
      changed=true
      const {humanize:_,...rest}=l
      return values[i]?{...rest,humanize:values[i]}:rest
    })
    return changed?{layers}:{}
  },
  available:s=>!exactOnly(s),
  readout:s=>{
    if(exactOnly(s))return 'Exact timing'
    if(s.ensemble){
      const p=s.ensemble
      return p.drift||p.noteDrift?'Phrase spread '+(p.noteDrift??0)/100+'% · group spread '+p.drift/100+'%':'Phrases locked together'
    }
    const ms=Math.max(0,...s.layers.slice(0,s.count).map(l=>l.humanize??0))
    return ms?'Timing loosens up to ±'+ms+' ms':'Exact timing'
  }
}

const dials:Record<FeelDial,Dial>={pace,density,depth,space,warmth,drift}

// ---------------------------------------------------------------- API
const one=(n:number)=>Math.round(n*10)/10
function readDial(dial:FeelDial,s:Score,base?:Score){
  const d=dials[dial],parts=d.parts(s,base)
  if(dial==='density'&&!d.available(s,base))return 100
  return reading(parts,parts.map(p=>p.now))
}
// Where the scene sits on each dial, 0–100 to one decimal, and the nearest mood.
// moodDistance is the RMS gap to that mood's dials: gate a mood label on it.
export function readFeel(s:Score,base?:Score):Feel&{mood:FeelMood;moodDistance:number}{
  const feel=Object.fromEntries(feelDials.map(k=>[k,one(readDial(k,s,base))])) as Feel
  const {mood,distance}=nearestMood(feel)
  return {...feel,mood,moodDistance:distance}
}
// Moves within 0.6 of the reading change nothing, so writing back a reading,
// even one rounded to a whole number, is always a no-op and a saved scene stays byte-identical
// until a dial really moves. Pass only the dials the user moved.
export const feelTolerance=.6
export function applyFeel(s:Score,change:FeelChange,base?:Score):Partial<Score>{
  const wanted:Partial<Feel>={...(change.mood?feelMoods[change.mood]:{})}
  const only=change.mood?moodDirections[change.mood]:undefined
  for(const k of feelDials)if(change[k]!==undefined)wanted[k]=change[k]
  let current=s
  const patch:Partial<Score>={}
  for(const k of feelDials){
    const v=wanted[k]
    if(v===undefined||!Number.isFinite(v))continue
    const target=clamp(v,0,100),d=dials[k]
    if(!d.available(current,base))continue
    const parts=d.parts(current,base),from=reading(parts,parts.map(p=>p.now))
    if(Math.abs(target-from)<=feelTolerance)continue
    // A one-way mood dial never moves against its direction.
    const way=change[k]===undefined?only?.[k]:undefined
    if(way&&Math.sign(target-from)!==way)continue
    const step={...d.commit(current,solve(parts,target),base),...(k==='depth'?bassOctave(current,from,target,base):{})}
    Object.assign(patch,step)
    current={...current,...step}
  }
  return patch
}
// Whether a dial can do anything here, and a short plain readout of what it controls now.
export function feelStatus(s:Score,base?:Score):Record<FeelDial,{available:boolean;readout:string}>{
  return Object.fromEntries(feelDials.map(k=>[k,{available:dials[k].available(s,base),readout:dials[k].readout(s,base)}])) as Record<FeelDial,{available:boolean;readout:string}>
}

// Moods as feel vectors. The six Discovery moods set a scene's character:
// Depth, Space and Warmth. They leave Pace, Density and Drift alone, which
// mean different things from scene to scene (Drift is timing for voices and
// phrase spread for patterns). Depth follows the Discovery Resonance ranges
// (Glass lightest, Cathedral deepest); Space and Warmth sit near what
// Discovery v3 scenes read (about 55 and 64). Sleep is one-way: slower,
// sparser, lighter, more spacious and warmer than the scene, never the
// reverse. On a Discovery scene it gives ½× speed, attacks of 80 ms or more,
// an echo filter under 4 kHz and less Resonance bloom.
export const feelMoods:Record<FeelMood,Partial<Feel>>={
  Dawn:{depth:49,space:52,warmth:55},
  Night:{depth:57,space:64,warmth:72},
  Tide:{depth:52,space:62,warmth:62},
  Glass:{depth:44,space:52,warmth:48},
  Ember:{depth:53,space:50,warmth:76},
  Cathedral:{depth:60,space:76,warmth:66},
  Sleep:{pace:33,density:25,depth:25,space:80,warmth:88},
}
export const moodDirections:Partial<Record<FeelMood,Partial<Record<FeelDial,1|-1>>>>={
  Sleep:{pace:-1,density:-1,depth:-1,space:1,warmth:1},
}
// Closest mood by mean squared distance over the dials the mood sets.
export function nearestMood(feel:Partial<Feel>):{mood:FeelMood;distance:number}{
  let mood:FeelMood='Dawn',distance=Infinity
  for(const name of feelMoodNames){
    const preset=feelMoods[name],keys=feelDials.filter(k=>preset[k]!==undefined&&feel[k]!==undefined)
    if(!keys.length)continue
    const d=Math.sqrt(keys.reduce((sum,k)=>sum+(preset[k]!-feel[k]!)**2,0)/keys.length)
    if(d<distance){distance=d;mood=name}
  }
  return {mood,distance:one(distance)}
}
