// Musicality checker. Pure functions that listen to a Score the way the audio
// engine would (crossings → note → real seconds) and measure what makes calm,
// intentional generative music: few pitches, one pitch per voice, clean
// coincidences, low-register space, sparse hits between alignments, pitch
// ordered with position, and slow harmony. Thresholds and their reasons are in
// docs/musicality.md. Nothing here changes a score or the sound.
import {calm} from './calm.ts'
import {note,chordAt,chordWindow,chordLength,playbackBpm,scales,expandScore,lowIntervalLimits,laneGroup,ladderLane,harmonyBeat,chordMode,type Score} from './score.ts'
import {shapeGroup} from './shape.ts'
import {crossings,cycleBeats} from './rhythm.ts'
import {unfolds,unfoldRound} from './unfold.ts'
import {population} from './ensemble.ts'
import {artClock,artLayers} from './art.ts'
import {laneOrder,basePitch} from '../visualizers/lanes.ts'
import {talkLayer} from './voice.ts'
import {talkRoot} from './iris.ts'
import {penLayer,penBeats} from './harmonograph.ts'
import {pieceLayer,pieceVoices,pieceRungs} from './pieces.ts'
import {pieceLanes,pieceVoiceLane} from './piece.ts'
import {penBassLane,penBedLane,penStride} from './pendulum.ts'

export interface Window {
  // Real seconds to analyse, or whole cycles; default one cycle.
  seconds?:number; cycles?:number
  // Upper bound in real seconds (default 600: ten minutes of listening).
  maxSeconds?:number
}
export interface Onset {
  i:number; k:number; beat:number; t:number; midi:number
  // A group is the set of voices that must not share a note: one copy of one
  // ensemble group, or every voice of an individual-voices scene.
  group:number; position:number; bass:boolean
  chord:number; inChord:boolean|null; inScale:boolean
  // The note played, for telling copies struck together from different notes (events).
  written:number
}

export const clusterTolerance=.03
export const maxWindowSeconds=600
const pc=(n:number)=>((n%12)+12)%12
const quantile=(values:number[],q:number)=>{
  if(!values.length)return 0
  const v=[...values].sort((a,b)=>a-b)
  return v[Math.min(v.length-1,Math.floor(q*(v.length-1)+.5))]
}
const median=(v:number[])=>quantile(v,.5)
const mean=(v:number[])=>v.length?v.reduce((a,b)=>a+b,0)/v.length:0
const round=(x:number,d=3)=>Number.isFinite(x)?Math.round(x*10**d)/10**d:x

export function secondsPerBeat(s:Score){return 60/playbackBpm(s)}
export function voiceCount(s:Score){return s.piece?pieceLanes:s.conversation?s.conversation.rings.length:s.harmonograph?penLaneList(s).length:s.ensemble?population(s.ensemble):s.count}
// A Harmonograph's voices: each pen's x and y lanes, and the bass pen when it plays.
function penLaneList(s:Score){
  const c=s.harmonograph!,pens=Math.max(1,Math.min(4,c.pens))
  return [...Array.from({length:2*pens},(_,i)=>i),...c.bass?[penBassLane]:[]]
}
export function windowBeats(s:Score,w:Window={}){
  const cycle=cycleBeats(s)*secondsPerBeat(s)
  const wanted=w.seconds??(w.cycles===undefined&&unfolds(s)?s.unfold!.cycles*unfoldRound(s)*secondsPerBeat(s):(w.cycles??1)*cycle)
  return Math.min(wanted,w.maxSeconds??maxWindowSeconds)/secondsPerBeat(s)
}
function hasBed(s:Score){return !!s.progression?.length&&s.ensemble?.texture!=='Notes only'}
// Voices the audio engine would drop entirely, or treats as unpitched.
function silent(s:Score,i:number){
  // Conversation ticks without an instrument are a Drum strike, unpitched.
  if(s.conversation){const l=talkLayer(s,i);return !l.volume||l.role==='Drum'}
  if(s.harmonograph)return !penLayer(s,i).volume
  if(s.piece)return !pieceLayer(s,i).volume
  if(s.ensemble)return false
  const l=s.layers[i]
  return !l||!l.volume||l.role==='Drum'
}
// Voice groups of a clean ladder (ladderGroups) may share notes between
// them, as pattern copies do; so may the groups a Melody shape or a plain
// ladder forms past baseVoices voices (shapeGroup, ladderLane).
function groupOf(s:Score,i:number){
  if(s.conversation)return i
  // A Harmonograph's pens are one group of rising lanes; the bass pen and the bed their own.
  if(s.harmonograph)return i<penBassLane?0:i
  // A piece: its variation voices are one group of rising lanes; the bass, inner voices and melody each their own.
  if(s.piece)return i>=pieceVoiceLane?pieceVoiceLane:i
  if(s.ensemble)return Math.floor(i/s.ensemble.notes)
  const shaped=s.layers[i]?.level?undefined:shapeGroup(s,i)
  if(shaped!==undefined)return shaped
  if(s.ladderGroups?.length&&s.cleanLadder)return laneGroup(s.ladderGroups,i).group
  // A layer Richer added is a group of its own.
  if(s.layers[i]?.level)return -s.layers[i].level!
  return s.ladder?ladderLane(s,i).group:0
}
// Copies that part from one note share it (Parting); any other voice is its own.
function writtenOf(s:Score,i:number){const p=s.ensemble;return p?.parting?Math.floor(i/(p.notes*p.copies))*p.notes+i%p.notes:i}
function positionOf(s:Score,i:number){return s.piece?i:s.ensemble?i%s.ensemble.notes:i}
function isBass(s:Score,i:number){return s.piece?i===0:s.conversation?i===talkRoot:s.harmonograph?i===penBassLane:!s.ensemble&&s.layers[i]?.role==='Bass'}
// A Conversation is one melodic line with its canons, not voices on fixed
// notes: each pitch a part plays is its own lane, as each note of a phrase is
// in Repeating groups, and each part is its own group. So the per-voice checks
// (one pitch per voice, shared notes, order) have nothing to hold, and every
// harmony, bed, rhythm and pacing check reads the voice, canons, bed, root and
// bowl together. docs/musicality.md explains why.
// A Harmonograph's bed sounds the chord: each of its notes is a lane of its own.
// A piece's bass, inner voices and melody play its written notes, many a chord: each pitch is a lane of its own, as in a Conversation.
function laneOf(s:Score,i:number,midi:number){return s.conversation||s.harmonograph&&i===penBedLane||s.piece&&i<pieceVoiceLane?i*128+midi:i}
function chordTones(s:Score,beat:number){
  if(!s.progression?.length)return null
  const c=chordAt(s,beat)
  return {index:c.index,pcs:new Set([...c.pad.map(pc),pc(c.bass)]),bed:hasBed(s)?[c.bass,...c.pad]:[]}
}
function scaleSet(s:Score){return new Set((scales[s.scale]??scales.Major).map(x=>pc(s.root+x)))}
// Scale follows chord: a custom chord's own scale (chordMode) is the scale a strike is heard in.
function scaleAt(s:Score,beat:number,fixed:Set<number>){
  if(!s.scaleFollowsChord||!s.progression?.length)return fixed
  const c=chordAt(s,beat).custom
  return c?new Set(chordMode(c).map(x=>pc(c.root+x))):fixed
}

// Every pitched strike in the window, in real time order.
export function onsets(score:Score,w:Window={}):Onset[]{
  const s=expandScore(score),spb=secondsPerBeat(s),inScale=scaleSet(s)
  const out:Onset[]=[]
  for(const h of crossings(s,0,windowBeats(s,w))){
    if(silent(s,h.i))continue
    const midi=note(s,h.i,h.k,h.beat).midi,tones=chordTones(s,harmonyBeat(s,h.beat))
    out.push({i:laneOf(s,h.i,midi),written:laneOf(s,writtenOf(s,h.i),midi),k:h.k,beat:h.beat,t:h.beat*spb,midi,group:groupOf(s,h.i),position:positionOf(s,h.i),
      bass:isBass(s,h.i),chord:tones?.index??0,inChord:tones?tones.pcs.has(pc(midi)):null,inScale:scaleAt(s,harmonyBeat(s,h.beat),inScale).has(pc(midi))})
  }
  return out.sort((a,b)=>a.t-b.t||a.midi-b.midi)
}

// Shape layers (score.stack) sound with the main scene. A stacked scene is
// heard as the scheduler plays it (audio.ts tick): each sounding layer's
// strikes through artClock, its beats scaled by its ratio onto the main
// clock, each note in the main scene's harmony and transposed by the layer.
// Voices and groups are numbered apart per layer (layerStride × the layer's
// place + its own number), so a note shared between layers is not a shared
// pitch within a group. Pitch layout checks (duplicates, order) read the
// main scene; rhythm and harmony read every layer together.
export const layerStride=1000
function stacked(s:Score){return !!s.stack?.some(a=>a.id&&a.content)}
function sounding(s:Score){return artLayers(s).filter(a=>!a.mute&&a.level)}
function stackVoices(s:Score){return sounding(s).reduce((n,a)=>n+voiceCount(expandScore(artClock(s,a).score)),0)}
export function stackOnsets(score:Score,w:Window={}):Onset[]{
  const master=expandScore(score),spb=secondsPerBeat(master),inScale=scaleSet(master),end=windowBeats(master,w)
  const out:Onset[]=[]
  artLayers(master).forEach((art,n)=>{
    if(art.mute||!art.level)return
    const clock=artClock(master,art),s=expandScore(clock.score),ratio=clock.ratio
    for(const h of crossings(s,0,end*ratio)){
      if(silent(s,h.i))continue
      const beat=h.beat/ratio,midi=Math.min(120,Math.max(12,note(s,h.i,h.k,beat,master).midi+art.transpose))
      const tones=chordTones(master,harmonyBeat(master,beat))
      // A Conversation's or a Harmonograph's lanes keep apart from every layer's voices.
      const lane=(i:number)=>{const own=laneOf(s,i,midi);return own===i?n*layerStride+i:-1-own}
      out.push({i:lane(h.i),written:lane(writtenOf(s,h.i)),k:h.k,beat,t:beat*spb,midi,group:n*layerStride+groupOf(s,h.i),position:positionOf(s,h.i),
        bass:isBass(s,h.i),chord:tones?.index??0,inChord:tones?tones.pcs.has(pc(midi)):null,inScale:scaleAt(master,harmonyBeat(master,beat),inScale).has(pc(midi))})
    }
  })
  return out.sort((a,b)=>a.t-b.t||a.midi-b.midi)
}

// Group onsets that sound together. Each cluster spans at most `tolerance`
// seconds from its first onset, so a dense run never chains into one cluster.
export function clusters(list:Onset[],tolerance=clusterTolerance):Onset[][]{
  const out:Onset[][]=[]
  let current:Onset[]=[]
  for(const o of list){
    if(current.length&&o.t-current[0].t>tolerance){out.push(current);current=[]}
    current.push(o)
  }
  if(current.length)out.push(current)
  return out
}

// The strikes of a coincidence as the ear counts them: copies that strike with their note
// (Parting) fuse into one richer note.
export function events(c:Onset[]){return c.filter((o,j)=>!c.slice(0,j).some(v=>v.i!==o.i&&v.written===o.written&&v.midi===o.midi))}

// Sensory roughness (Plomp–Levelt as parameterised by Sethares), six
// harmonic partials falling 0.88 per partial. Normalised so a minor second
// at middle C is 1; an octave is near 0.
const partials=Array.from({length:6},(_,n)=>[n+1,.88**n])
const hz=(m:number)=>440*2**((m-69)/12)
function rawDyad(a:number,b:number){
  let d=0
  for(const [na,aa] of partials)for(const [nb,ab] of partials){
    const f1=hz(a)*na,f2=hz(b)*nb,lo=Math.min(f1,f2),diff=Math.abs(f2-f1)
    const s=.24/(.0207*lo+18.96)
    d+=Math.min(aa,ab)*(Math.exp(-3.51*s*diff)-Math.exp(-5.75*s*diff))
  }
  return d
}
const dyadMemo=new Map<number,number>()
const unison=rawDyad(60,60)
const reference=rawDyad(60,61)-unison
export function dyadRoughness(a:number,b:number){
  if(a>b)[a,b]=[b,a]
  if(a===b)return 0
  const key=a*256+b
  let v=dyadMemo.get(key)
  if(v===undefined){
    // Remove the self-interaction of shared partials so a unison is 0.
    v=Math.max(0,(rawDyad(a,b)-(rawDyad(a,a)+rawDyad(b,b))/2)/reference)
    dyadMemo.set(key,v)
  }
  return v
}
// A coincidence is as rough as its roughest pair: the worst rub is what the
// ear catches, and a large chord of wide intervals is not diluted into calm,
// nor a big consonant reunion penalised for its size.
export function roughness(midis:number[]){
  const n=[...new Set(midis)].sort((a,b)=>a-b)
  let worst=0
  for(let x=0;x<n.length;x++)for(let y=x+1;y<n.length;y++)worst=Math.max(worst,dyadRoughness(n[x],n[y]))
  return worst
}

// Low interval limits (the lowest a lower note may sit before an interval
// turns to mud), as taught in arranging texts, in MIDI of the lower note.
// Index = interval in semitones; octaves and wider have no limit. Defined in
// score.ts so the clean voice ladder (Discovery v4) uses the same table.
export {calm,lowIntervalLimits}
export function muddy(lo:number,hi:number){
  const gap=hi-lo
  return gap>0&&gap<12&&lo<lowIntervalLimits[gap]
}
export function intervalContent(midis:number[]){
  const n=[...new Set(midis)].sort((a,b)=>a-b)
  let semitones=0,minorNinths=0,tritones=0,mud=0
  for(let x=0;x<n.length;x++)for(let y=x+1;y<n.length;y++){
    const gap=n[y]-n[x]
    if(gap===1)semitones++
    if(gap===13)minorNinths++
    if(gap%12===6)tritones++
  }
  for(let x=1;x<n.length;x++)if(muddy(n[x-1],n[x]))mud++
  return {semitones,minorNinths,tritones,mud}
}

// Kendall's tau between position and pitch (ties count as neither), from -1
// (falling) to 1 (rising). Fewer than two voices gives 1.
export function kendall(xs:number[],ys:number[]){
  let c=0,d=0,n=0
  for(let a=0;a<xs.length;a++)for(let b=a+1;b<xs.length;b++){
    const s=Math.sign(xs[b]-xs[a])*Math.sign(ys[b]-ys[a])
    n++
    if(s>0)c++;else if(s<0)d++
  }
  return n?(c-d)/n:1
}

// One sample per chord of the progression (its first pass), plus the start.
export function chordSlots(s:Score){
  const slots=[0]
  if(!s.progression?.length)return slots
  let w=chordWindow(s,0)
  for(let c=0;c<s.progression.length&&Number.isFinite(w.end);c++){
    slots.push((w.start+w.end)/2)
    w=chordWindow(s,w.end)
  }
  return slots
}

// The pitch each voice is assigned at a moment (its first step), by group.
export function layout(score:Score,beat=0){
  const s=expandScore(score),voices=voiceCount(s),out:{i:number;midi:number;group:number;position:number;bass:boolean}[]=[]
  if(s.conversation)return out
  // A piece: its variation voices, all singing, one chord tone each at this beat (the written notes have no fixed lanes).
  if(s.piece){
    const V=pieceVoices(s),rungs=V?pieceRungs(s,beat,V,0):[]
    rungs.forEach((midi,v)=>{const i=pieceVoiceLane+v;if(!silent(s,i))out.push({i,midi,group:groupOf(s,i),position:positionOf(s,i),bass:false})})
    return out
  }
  if(s.harmonograph){
    // One note a lane a drawing: the lane's note in the drawing at this beat (a k that names no strike).
    const k=(Math.floor(beat/penBeats(s)+1e-12)+1)*penStride-1
    for(const i of penLaneList(s))if(!silent(s,i))out.push({i,midi:note(s,i,k,beat).midi,group:groupOf(s,i),position:positionOf(s,i),bass:isBass(s,i)})
    return out
  }
  for(let i=0;i<voices;i++){
    if(silent(s,i)||(!s.ensemble&&s.layers[i].muted))continue
    out.push({i,midi:note(s,i,0,beat).midi,group:groupOf(s,i),position:positionOf(s,i),bass:isBass(s,i)})
  }
  return out
}
function byGroup<T extends {group:number}>(list:T[]){
  const m=new Map<number,T[]>()
  for(const x of list){if(!m.has(x.group))m.set(x.group,[]);m.get(x.group)!.push(x)}
  return [...m.values()]
}

export interface Report {
  name:string; voices:number; seconds:number; onsets:number
  pitch:{
    distinctPitches:number; pitchClasses:number; low:number; high:number; range:number
    // Voices whose assigned note equals another voice's in their group, worst chord.
    duplicateVoices:number
    // Share of voices that, within one chord, strike a note another voice of their group also strikes.
    sharedPitchVoices:number
    // Distinct notes per voice per chord (1 = one pitch per voice).
    pitchesPerVoice:number
    // Position vs pitch for melody voices: worst |tau| over chords and groups, and at scene start.
    order:number; orderAtStart:number
    lowShare:number
  }
  harmony:{
    multiClusters:number
    semitoneClusters:number; minorNinthClusters:number; tritoneClusters:number; mudClusters:number
    bedRubClusters:number
    roughnessMean:number; roughnessP95:number
    // Strikes off the sounding chord, and off both the chord and the scale.
    outsideChord:number|null; outsideHarmony:number
  }
  rhythm:{
    perSecondMean:number; perSecondP95:number; perSecondMax:number; betweenP95:number
    clusterShares:{one:number;few:number;several:number;many:number}
    // Between alignments: the largest coincidence, and the share of strikes in coincidences of one to three.
    betweenLargest:number; betweenSparse:number
    silence:number
    subAlignments:number; subAlignmentsPerMinute:number; reunions:number
  }
  melody:{steps:number; stepwise:number; leaps:number; meanLeap:number; neighbourVoice:number; reversals:number}
  pacing:{chords:number; chordMin:number; chordMedian:number; changesPerMinute:number; chromaticChords:number}
  checks:Check[]; score:number; flags:string[]
}
export interface Check {id:string;label:string;value:number;limit:number;kind:'max'|'min';weight:number;span:number;pass:boolean;penalty:number}

export function analyze(score:Score,w:Window={}):Report{
  const s=expandScore(score),layered=stacked(s),voices=layered?stackVoices(s):voiceCount(s)
  const list=layered?stackOnsets(s,w):onsets(s,w),spb=secondsPerBeat(s)
  const seconds=windowBeats(s,w)*spb
  const groups=clusters(list)

  // Pitch: static layout at every chord, then what is actually struck.
  let duplicateVoices=0,order=1,orderAtStart=1
  for(const [n,beat] of chordSlots(s).entries()){
    const lay=layout(s,beat)
    let dup=0
    for(const g of byGroup(lay)){
      const counts=new Map<number,number>()
      for(const v of g)counts.set(v.midi,(counts.get(v.midi)??0)+1)
      dup+=g.filter(v=>counts.get(v.midi)!>1).length
      const melody=g.filter(v=>!v.bass)
      const tau=Math.abs(kendall(melody.map(v=>v.position),melody.map(v=>v.midi)))
      order=Math.min(order,tau)
      if(!n)orderAtStart=Math.min(orderAtStart,tau)
    }
    duplicateVoices=Math.max(duplicateVoices,dup)
  }
  const perVoiceChord=new Map<string,Set<number>>()
  for(const o of list){
    const key=o.i+'|'+o.chord
    if(!perVoiceChord.has(key))perVoiceChord.set(key,new Set())
    perVoiceChord.get(key)!.add(o.midi)
  }
  const sharing=new Set<string>()
  const byChordGroup=new Map<string,Map<number,Set<number>>>()
  for(const o of list){
    const key=o.chord+'|'+o.group
    if(!byChordGroup.has(key))byChordGroup.set(key,new Map())
    const m=byChordGroup.get(key)!
    if(!m.has(o.midi))m.set(o.midi,new Set())
    m.get(o.midi)!.add(o.i)
  }
  for(const m of byChordGroup.values())for(const who of m.values())if(who.size>1)for(const i of who)sharing.add(String(i))
  const heard=new Set(list.map(o=>o.i))
  const midis=list.map(o=>o.midi)

  // Harmony at coincidences.
  const multi=groups.filter(c=>new Set(c.map(o=>o.midi)).size>1)
  const rough:number[]=[]
  let semi=0,m9=0,tt=0,mud=0,bedRub=0
  for(const c of groups){
    const notes=c.map(o=>o.midi)
    const bed=chordTones(s,harmonyBeat(s,c[0].beat))?.bed??[]
    if(bed.some(b=>notes.some(n=>Math.abs(n-b)===1||Math.abs(n-b)===13)))bedRub++
    if(new Set(notes).size<2)continue
    const iv=intervalContent(notes)
    if(iv.semitones)semi++
    if(iv.minorNinths)m9++
    if(iv.tritones)tt++
    if(iv.mud)mud++
    rough.push(roughness(notes))
  }
  const frac=(x:number,of:number)=>of?x/of:0

  // Rhythm and density.
  const bins=Math.max(1,Math.ceil(seconds-1e-9)),perSecond=new Array(bins).fill(0)
  const heardGroups=groups.map(events),strikes=heardGroups.flat()
  for(const o of strikes)perSecond[Math.min(bins-1,Math.floor(o.t))]++
  const align=Math.max(4,Math.ceil(voices/3))
  const alignments=groups.filter(c=>new Set(c.map(o=>o.i)).size>=align)
  const reunions=groups.filter(c=>new Set(c.map(o=>o.i)).size>=voices).length
  const busy=new Set(alignments.map(c=>Math.floor(c[0].t)))
  const between=perSecond.filter((_,j)=>!busy.has(j))
  const quarter=Math.max(1,Math.ceil(seconds*4-1e-9)),filled=new Set(list.map(o=>Math.floor(o.t*4)))
  const share=(lo:number,hi:number)=>frac(heardGroups.filter(c=>c.length>=lo&&c.length<=hi).reduce((a,c)=>a+c.length,0),strikes.length)
  const quiet=heardGroups.filter((_,j)=>new Set(groups[j].map(o=>o.i)).size<align)

  // Melody: the top note of successive clusters, and single strikes in lane order.
  const tops=groups.map(c=>c[c.length-1])
  const steps=tops.slice(1).map((o,j)=>o.midi-tops[j].midi).filter(d=>d)
  let reversals=0
  for(let j=1;j<steps.length;j++)if(Math.sign(steps[j])!==Math.sign(steps[j-1]))reversals++
  let neighbours=0,pairs=0
  for(let j=1;j<groups.length;j++){
    const a=groups[j-1],b=groups[j]
    if(a.length!==1||b.length!==1)continue
    pairs++
    if(a[0].group===b[0].group&&Math.abs(a[0].position-b[0].position)<=1)neighbours++
  }

  // Harmony pacing, from the chord clock rather than the window.
  const chordSeconds:number[]=[]
  let chromatic=0
  if(s.progression?.length){
    const inScale=scaleSet(s)
    let at=0
    for(let c=0;c<s.progression.length;c++){
      const win=chordWindow(s,at)
      chordSeconds.push((win.end-win.start)*spb)
      const chord=chordAt(s,(win.start+Math.min(win.end,win.start+1e6))/2)
      if(chord.pad.some(p=>!inScale.has(pc(p))))chromatic++
      if(!Number.isFinite(win.end))break
      at=win.end
    }
  }
  // The first window of a Strike clock can be short; the steady length is chordLength.
  const steady=s.progression?.length&&s.ensemble?.clock!=='Hold'?chordLength(s)*spb:Infinity
  const chordMin=chordSeconds.length?Math.min(...chordSeconds.slice(chordSeconds.length>1?1:0),steady):Infinity
  const chordMedian=chordSeconds.length?median(chordSeconds):Infinity

  const report:Omit<Report,'checks'|'score'|'flags'>={
    name:s.name,voices,seconds:round(seconds,1),onsets:list.length,
    pitch:{distinctPitches:new Set(midis).size,pitchClasses:new Set(midis.map(pc)).size,
      low:midis.length?Math.min(...midis):0,high:midis.length?Math.max(...midis):0,
      range:midis.length?Math.max(...midis)-Math.min(...midis):0,
      duplicateVoices,sharedPitchVoices:round(frac(sharing.size,heard.size)),
      pitchesPerVoice:round(mean([...perVoiceChord.values()].map(v=>v.size))),
      order:round(order),orderAtStart:round(orderAtStart),lowShare:round(frac(midis.filter(m=>m<48).length,midis.length))},
    harmony:{multiClusters:multi.length,
      semitoneClusters:round(frac(semi,multi.length)),minorNinthClusters:round(frac(m9,multi.length)),
      tritoneClusters:round(frac(tt,multi.length)),mudClusters:round(frac(mud,multi.length)),
      bedRubClusters:round(frac(bedRub,groups.length)),
      roughnessMean:round(mean(rough)),roughnessP95:round(quantile(rough,.95)),
      outsideChord:s.progression?.length?round(frac(list.filter(o=>o.inChord===false).length,list.length)):null,
      outsideHarmony:round(frac(list.filter(o=>!o.inScale&&o.inChord!==true).length,list.length))},
    rhythm:{perSecondMean:round(frac(strikes.length,seconds),2),perSecondP95:quantile(perSecond,.95),perSecondMax:Math.max(0,...perSecond),
      betweenP95:quantile(between,.95),
      clusterShares:{one:round(share(1,1)),few:round(share(2,3)),several:round(share(4,8)),many:round(share(9,Infinity))},
      betweenLargest:Math.max(0,...quiet.map(c=>c.length)),
      betweenSparse:round(frac(quiet.filter(c=>c.length<=3).reduce((a,c)=>a+c.length,0),quiet.reduce((a,c)=>a+c.length,0))),
      silence:round(1-filled.size/quarter),
      subAlignments:alignments.length,subAlignmentsPerMinute:round(alignments.length/seconds*60,2),reunions},
    melody:{steps:steps.length,stepwise:round(frac(steps.filter(d=>Math.abs(d)<=2).length,steps.length)),
      leaps:round(frac(steps.filter(d=>Math.abs(d)>7).length,steps.length)),
      meanLeap:round(mean(steps.map(Math.abs)),2),neighbourVoice:round(frac(neighbours,pairs)),
      reversals:round(frac(reversals,Math.max(1,steps.length-1)))},
    pacing:{chords:s.progression?.length??0,chordMin:round(chordMin,1),chordMedian:round(chordMedian,1),
      changesPerMinute:Number.isFinite(chordMedian)?round(60/chordMedian,2):0,chromaticChords:chromatic}
  }
  const checks=grade(report)
  const flags=checks.filter(c=>!c.pass).map(c=>describe(c))
  const total=Math.max(0,Math.round(100-checks.reduce((a,c)=>a+c.penalty,0)))
  return {...report,checks,score:total,flags}
}

// Each check costs up to `weight` points; the full cost is reached `span`
// beyond the limit, so the score grades how far a scene misses the bar.
function check(id:string,label:string,value:number,limit:number,kind:'max'|'min',weight:number,span:number):Check{
  const over=kind==='max'?value-limit:limit-value
  const pass=!(over>1e-9)
  return {id,label,value,limit,kind,weight,span,pass,penalty:pass?0:weight*Math.min(1,over/span)}
}
function grade(r:Omit<Report,'checks'|'score'|'flags'>):Check[]{
  const p=r.pitch,h=r.harmony,y=r.rhythm
  const list=[
    check('duplicateVoices','voices share a note with another voice of their group',p.duplicateVoices,calm.duplicateVoices,'max',15,Math.max(2,r.voices/4)),
    check('sharedPitchVoices','of voices strike a note another voice of their group also strikes in the same chord',p.sharedPitchVoices,calm.sharedPitchVoices,'max',10,.3),
    check('pitchesPerVoice','distinct notes per voice per chord',p.pitchesPerVoice,calm.pitchesPerVoice,'max',8,2),
    check('order','position-to-pitch order (|Kendall tau|, worst chord and group)',p.order,calm.order,'min',8,.8),
    check('semitoneClusters','of coincidences contain a semitone rub',h.semitoneClusters,calm.semitoneClusters,'max',12,.2),
    check('minorNinthClusters','of coincidences contain a minor ninth',h.minorNinthClusters,calm.minorNinthClusters,'max',6,.2),
    check('mudClusters','of coincidences break a low interval limit (mud)',h.mudClusters,calm.mudClusters,'max',8,.3),
    check('bedRubClusters','of strikes rub a semitone or minor ninth against the pad or bass',h.bedRubClusters,calm.bedRubClusters,'max',4,.3),
    check('roughnessP95','roughness at coincidences, 95th percentile (minor second at C4 = 1)',h.roughnessP95,calm.roughnessP95,'max',8,.3),
    check('outsideHarmony','of strikes fall outside both the sounding chord and the scale',h.outsideHarmony,calm.outsideHarmony,'max',5,.2),
    check('perSecondMean','strikes per second on average',y.perSecondMean,calm.perSecondMean,'max',6,6),
    check('betweenP95','strikes per second between alignments, 95th percentile',y.betweenP95,calm.betweenP95,'max',6,6),
    check('betweenSparse','of strikes between alignments fall alone or in twos and threes',y.betweenSparse,calm.betweenSparse,'min',6,.4),
    check('silence','of quarter seconds are silent',y.silence,calm.silence,'min',4,.25),
    check('chordMin','seconds, shortest chord',r.pacing.chordMin,calm.chordMin,'min',6,35),
  ]
  return list
}
const percent=(x:number)=>Math.round(x*100)+' %'
function describe(c:Check){
  const shares=['sharedPitchVoices','semitoneClusters','minorNinthClusters','mudClusters','bedRubClusters','outsideHarmony','silence','betweenSparse']
  const v=shares.includes(c.id)?percent(c.value):String(round(c.value,2))
  const l=shares.includes(c.id)?percent(c.limit):String(c.limit)
  return `${v} ${c.label} (${c.kind==='max'?'limit':'at least'} ${l})`
}

// One line per score for tables.
export function summary(r:Report){
  return {name:r.name,score:r.score,voices:r.voices,seconds:r.seconds,
    dup:r.pitch.duplicateVoices,shared:r.pitch.sharedPitchVoices,perVoice:r.pitch.pitchesPerVoice,order:r.pitch.order,
    semi:r.harmony.semitoneClusters,m9:r.harmony.minorNinthClusters,mud:r.harmony.mudClusters,rough:r.harmony.roughnessP95,
    rate:r.rhythm.perSecondMean,p95:r.rhythm.betweenP95,big:r.rhythm.betweenLargest,sparse:r.rhythm.betweenSparse,step:r.melody.stepwise,nb:r.melody.neighbourVoice,silence:r.rhythm.silence,
    chord:r.pacing.chordMin,fails:r.checks.filter(c=>!c.pass).map(c=>c.id)}
}

// Sweeps: the melody statistics of analyze() inside one stretch of real time,
// for example the first minute or the half-minute either side of a sweep
// event, read line by line. Each voice group is its own line (a scene with
// one group is one line): layered waves in their own instruments and
// registers are heard as separate lines, as copies of a pattern are.
// neighbourVoice is the share of successive single strikes of a line from
// neighbouring voices; stepwise the share of moves of at most two semitones
// between the top notes of its successive coincidences. Shares are pooled
// over the lines. mixed gives the same two measures over all strikes at once.
export function sweepWindow(score:Score,from:number,to:number){
  const list=onsets(score,{seconds:to,maxSeconds:to}).filter(o=>o.t>=from&&o.t<to)
  const measure=(strikes:Onset[])=>{
    const groups=clusters(strikes)
    let neighbours=0,pairs=0
    for(let j=1;j<groups.length;j++){
      const a=groups[j-1],b=groups[j]
      if(a.length!==1||b.length!==1)continue
      pairs++
      if(a[0].group===b[0].group&&Math.abs(a[0].position-b[0].position)<=1)neighbours++
    }
    const tops=groups.map(c=>c[c.length-1])
    const steps=tops.slice(1).map((o,j)=>o.midi-tops[j].midi).filter(d=>d)
    return {neighbours,pairs,steps:steps.length,small:steps.filter(d=>Math.abs(d)<=2).length}
  }
  const lines=[...new Set(list.map(o=>o.group))].map(g=>measure(list.filter(o=>o.group===g)))
  const sum=(k:'neighbours'|'pairs'|'steps'|'small')=>lines.reduce((a,l)=>a+l[k],0)
  const all=measure(list)
  return {strikes:list.length,
    neighbourVoice:round(sum('pairs')?sum('neighbours')/sum('pairs'):0),stepwise:round(sum('steps')?sum('small')/sum('steps'):0),
    mixed:{neighbourVoice:round(all.pairs?all.neighbours/all.pairs:0),stepwise:round(all.steps?all.small/all.steps:0)}}
}
// The moments (real seconds) where a Discovery v4 wave lines up and sweeps,
// full reunions excluded, within the first `cycles` cycles.
export function sweepEvents(s:Score,cycles=1){
  const d=s.sweeps
  if(!d||!s.seconds)return []
  const events=d*(s.view==='Pendulums'||s.view==='Strings'?2:1),gap=s.seconds/events
  return Array.from({length:events*cycles},(_,j)=>j).filter(j=>j%d!==0).map(j=>j*gap*secondsPerBeat(s)*s.bpm/60)
}

// Sweep pitch order. After the voices of a group line up (at the start, and
// at each moment the group lines up again within the first cycle), its
// fastest voice strikes first and the rest follow one by one: a sweep. A
// group sounds like a rising line when each of those strikes is higher than
// the one before. rising is the share of consecutive strikes of a group's
// first pass (until a voice strikes twice) that rise, pooled over groups and
// worst per group; Bass voices are the floor, not a line, and are left out.
// lanes is the share of groups drawn as one band of neighbouring lanes whose
// pitch rises lane by lane (Low inside), so the line also runs outward.
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a
export function sweepMoments(score:Score,most=4){
  const s=expandScore(score),spb=secondsPerBeat(s),cycle=cycleBeats(s)*spb
  if(s.ensemble||s.settle)return [0]
  if(s.sweeps)return [0,...sweepEvents(s).slice(0,most)]
  const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>!silent(s,i)&&!isBass(s,i))
  const turns=(i:number)=>s.layers[i].turns??4+i
  const byGroup=new Map<number,number[]>()
  for(const i of melody){const g=groupOf(s,i);byGroup.set(g,[...byGroup.get(g)??[],i])}
  const at=new Set<number>()
  for(const voices of byGroup.values()){
    if(voices.length<2)continue
    const d=voices.reduce((a,i)=>gcd(a,Math.abs(turns(i)-turns(voices[0]))),0)
    for(let n=1;n<d&&at.size<most;n++)at.add(round(cycle*n/d,6))
  }
  return [0,...[...at].sort((a,b)=>a-b).slice(0,most)]
}
export function sweepRise(score:Score,at:number,list?:Onset[]){
  const s=expandScore(score)
  const cycle=cycleBeats(s)*secondsPerBeat(s),end=at+Math.min(cycle,maxWindowSeconds)
  const strikes=(list??onsets(s,{seconds:end,maxSeconds:end})).filter(o=>o.t>at+clusterTolerance&&o.t<end&&!o.bass)
  let rises=0,steps=0,worst=1,lines=0
  for(const g of new Set(strikes.map(o=>o.group))){
    const seq:Onset[]=[],seen=new Set<number>()
    for(const o of strikes)if(o.group===g){if(seen.has(o.i))break;seen.add(o.i);seq.push(o)}
    if(seq.length<2)continue
    let r=0
    for(let j=1;j<seq.length;j++)if(seq[j].midi>seq[j-1].midi)r++
    rises+=r;steps+=seq.length-1;lines++
    worst=Math.min(worst,r/(seq.length-1))
  }
  return {rising:round(steps?rises/steps:1),worst:round(worst),lines}
}
export function laneBands(score:Score){
  const s=expandScore(score)
  if(s.ensemble)return 1
  const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>!isBass(s,i)&&s.layers[i].role!=='Drum')
  const order=laneOrder(s,melody),slot=new Map(order.map((i,k)=>[i,k]))
  const byGroup=new Map<number,number[]>()
  for(const i of melody){const g=groupOf(s,i);byGroup.set(g,[...byGroup.get(g)??[],i])}
  let good=0,total=0
  for(const voices of byGroup.values()){
    if(voices.length<2)continue
    total++
    const placed=voices.slice().sort((a,b)=>slot.get(a)!-slot.get(b)!)
    const first=slot.get(placed[0])!,last=slot.get(placed[placed.length-1])!
    const pitch=placed.map(i=>basePitch(s,i))
    if(last-first===voices.length-1&&pitch.every((p,k)=>!k||p>pitch[k-1]))good++
  }
  return total?round(good/total):1
}
export function sweepOrder(score:Score){
  const s=expandScore(score),moments=sweepMoments(s)
  const cycle=cycleBeats(s)*secondsPerBeat(s),end=Math.max(...moments)+Math.min(cycle,maxWindowSeconds)
  const list=onsets(s,{seconds:end,maxSeconds:end})
  const sweeps=moments.map(at=>sweepRise(s,at,list))
  const later=sweeps.slice(1)
  return {first:sweeps[0].rising,firstWorst:sweeps[0].worst,
    later:later.length?round(mean(later.map(x=>x.rising))):null,lanes:laneBands(s),moments:moments.map(t=>round(t,1))}
}
