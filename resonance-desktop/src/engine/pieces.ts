import {type Score,type Layer} from './score.ts'
import {chordPool} from './voice.ts'
import {talkHash} from './iris.ts'
import {pieceWork,workScore,pieceRhythms,piecePartDefaults,pieceVoiceLane,pieceLanes,maxPieceVoices,type Piece,type PiecePart,type PieceScore} from './piece.ts'
import {passHits} from './strikes.ts'

// What a Pieces scene plays (piece.ts): one pass of its score again and again, the
// variation voices over it, and the chord clock, all from the beat alone, so a seek
// hears exactly what playback does. One pass is the scene's cycle.
// The score's tempo map is baked into steady beats at its first tempo (pieceBaked):
// the scheduler runs at one BPM, and the scene's tempo then scales the whole piece.
// Strike k: pass n·pieceStride, plus the score note's index, or 65536 + 4096·voice
// + the voice's strike in the pass.
export const pieceStride=1<<20,pieceVoiceBase=65536,pieceVoiceStride=4096
export interface PieceBaked {L:number;at:(b:number)=>number;notes:{b:number;d:number;m:number;v:number;part:number}[];chords:{b:number;j:number}[];bars:number[];score:PieceScore}
export interface PieceStrike {i:number;k:number;beat:number;midi:number;velocity:number;d:number;ring:number;align?:boolean}
// d: the written length; ring: how long it sounds, the pedal's hold included.
export interface PieceScene {n:number;start:number;L:number;strikes:PieceStrike[];voice:PieceStrike[][];active:number;lift:number;double:number}

const pieceEmpty:PieceScore={v:1,title:'',after:'',fidelity:'your file',meter:[4,4],tempo:[[0,60]],length:16,notes:[]}
export function pieceOf(s:Score){return s.piece!}
export function pieceSource(p:Piece):PieceScore{
  const score=p.work==='file'?p.file??pieceEmpty:workScore(p.work)
  return p.phrasing?phrased(score,p.work):score
}
// Phrasing: the same notes, played in phrases. Each phrase swells to a little past its middle and falls away,
// dissonant chords lean in, and the last bar eases by up to a quarter (the last of the piece by two fifths) while the
// bars before it move on slightly, so every phrase starts where it would have. The beats are moved by phraseClock.
interface PhrasedScore extends PieceScore {breaths?:number[]}
const phraseMemo=new WeakMap<PieceScore,PieceScore>()
const barOf=(score:PieceScore)=>score.meter[0]*4/score.meter[1]
function phrased(score:PieceScore,work:string):PieceScore{
  let hit=phraseMemo.get(score)
  if(hit)return hit
  const bar=barOf(score),bars=Math.max(1,Math.round(score.length/bar))
  const starts=pieceWork(work)?.phrases??Array.from({length:Math.max(1,Math.round(bars/4))},(_,j)=>4*j)
  const breaths=[...starts.map(n=>n*bar),score.length],chords=score.chords??[]
  let j=0,c=0
  const notes=[...score.notes].sort((x,y)=>x[0]-y[0]).map(([b,d,m,v,part]):PieceScore['notes'][number]=>{
    while(j+2<breaths.length&&b>=breaths[j+1]-1e-9)j++
    while(c+1<chords.length&&chords[c+1].b<=b+1e-9)c++
    const u=(b-breaths[j])/(breaths[j+1]-breaths[j]),arch=.5-.5*Math.cos(Math.PI*(u<.6?u/.6:(1-u)/.4))
    return [b,d,m,Math.max(1,Math.min(127,Math.round(v*(.84+.27*arch+(/dim|7/.test(chords[c]?.label??'')?.05:0))))),part]
  })
  hit={...score,notes,breaths} as PhrasedScore
  phraseMemo.set(score,hit)
  return hit
}
function phraseClock(score:PhrasedScore){
  const at=score.breaths,bar=barOf(score)
  if(!at)return (b:number)=>b
  return (b:number)=>{
    let j=0
    while(j+2<at.length&&b>=at[j+1])j++
    const from=at[j],to=at[j+1],ease=(j+2<at.length?.25:.4)*bar/3,x=Math.max(0,(b-to+bar)/bar)
    return b>=to?b:from+(b-from)*(1-ease/(to-from))+ease*x*x*x
  }
}
// Beats of the score's tempo map as steady beats at its first tempo.
export function pieceClock(score:PieceScore){
  const map=[...score.tempo].sort((a,b)=>a[0]-b[0]),first=map[0]?.[1]??60,phrase=phraseClock(score)
  return (written:number)=>{
    const b=phrase(written)
    let out=0,at=0,bpm=first
    for(const [beat,next] of map){
      if(beat>=b)break
      out+=(beat-at)*first/bpm;at=beat;bpm=next
    }
    return out+(b-at)*first/bpm
  }
}
const bakedMemo=new WeakMap<PieceScore,PieceBaked>()
export function pieceBaked(score:PieceScore):PieceBaked{
  let hit=bakedMemo.get(score)
  if(hit)return hit
  const at=pieceClock(score),L=at(score.length)
  const notes=score.notes.map(([b,d,m,v,part])=>({b:at(b),d:at(b+d)-at(b),m,v,part})).sort((x,y)=>x.b-y.b||x.m-y.m)
  const chords=(score.chords??[]).map((c,j)=>({b:at(c.b),j})).sort((x,y)=>x.b-y.b)
  const bar=barOf(score),bars:number[]=[]
  for(let b=0;b<score.length-1e-9;b+=bar)bars.push(at(b))
  hit={L,at,notes,chords,bars,score}
  bakedMemo.set(score,hit)
  return hit
}
// The sustain pedal over one pass: when it is down, and how long each written note rings with it. Legato pedalling:
// it lifts just after the new harmony is struck and is down again before the next note, so nothing is left dry
// and no harmony runs into the next. Harmony: at every chord and bar; Played: as the file has it.
export interface PiecePedal {down:[number,number][];rings:number[]}
const pedalMemo=new WeakMap<PieceBaked,Map<string,PiecePedal>>()
export function piecePedalKind(p:Piece){
  const own=!!(p.work==='file'&&p.file?.pedal?.length),kind=p.pedal??(own?'Played':'Off')
  return kind==='Played'&&!own?'Harmony':kind
}
const pedalLift=.05,pedalPress=.22
// Where a pianist would change it in a score that says nothing: when a new bass comes, or a note a step from one
// still ringing below E5, where a blur is heard. (A file's own chords are read a bar at a time, too coarse for this.)
function pedalMarks(notes:PieceBaked['notes']){
  const marks:number[]=[]
  let ringing:number[]=[]
  for(let j=0;j<notes.length;){
    const b=notes[j].b,now:number[]=[]
    for(;j<notes.length&&notes[j].b<b+.04;j++)now.push(notes[j].m)
    const low=Math.min(...ringing)
    if(!ringing.length||now.some(m=>m<Math.min(low,60)||ringing.some(o=>o!==m&&Math.abs(o-m)<3&&Math.min(o,m)<76))){marks.push(b);ringing=[]}
    ringing.push(...now)
  }
  return marks
}
export function piecePedal(p:Piece):PiecePedal|undefined{
  const kind=piecePedalKind(p)
  if(kind==='Off')return
  const baked=pieceBaked(pieceSource(p)),{L,at,notes,score}=baked
  let kinds=pedalMemo.get(baked)
  if(!kinds)pedalMemo.set(baked,kinds=new Map())
  let hit=kinds.get(kind)
  if(!hit){
    const marks=p.work==='file'?pedalMarks(notes):[...baked.bars,...baked.chords.map(c=>c.b)].sort((x,y)=>x-y).filter((b,j,all)=>!j||b-all[j-1]>.75)
    // Changes that come quickly leave it up until the last of them.
    const down:[number,number][]=kind==='Played'?score.pedal!.map(([a,b])=>[at(a),at(b)]):marks.map((m,j):[number,number]=>[m+pedalPress,(marks[j+1]??L)+pedalLift]).filter(([a,b])=>b-a>.5)
    // The next strike of the same key takes its string over.
    const next=new Map<number,number>(),rings:number[]=Array(notes.length)
    for(let j=notes.length-1;j>=0;j--){
      const {b,d,m}=notes[j],lift=down.find(([from,to])=>b+d>=from&&b+d<to)?.[1]??b+d
      rings[j]=Math.max(d,Math.min(lift,next.get(m)??Infinity)-b)
      next.set(m,b)
    }
    kinds.set(kind,hit={down,rings})
  }
  return hit
}
// Beats since the pedal last moved at beat b, and which way: for the stage.
export function pedalAt(s:Score,b:number){
  const pedal=piecePedal(pieceOf(s))
  if(!pedal)return
  const {n,L}=pieceAt(s,b),t=b-n*L
  let down=false,at=-Infinity
  for(const shift of n?[-L,0]:[0])for(const [from,to] of pedal.down){
    if(from+shift<=t&&from+shift>at){at=from+shift;down=true}
    if(to+shift<=t&&to+shift>=at){at=to+shift;down=false}
  }
  return {down,since:t-at}
}
export function pieceBeats(s:Score){return pieceBaked(pieceSource(pieceOf(s))).L}
// Where a beat falls: pass n and its start.
export function pieceAt(s:Score,b:number){
  const L=pieceBeats(s),n=Math.max(0,Math.floor(b/L+1e-12))
  return {n,start:n*L,L}
}
// The chord clock: the score's chords (or its bars, for a file with none), pass after pass.
export function pieceChordWindow(s:Score,b:number){
  const {n,start,L}=pieceAt(s,Math.max(0,b)),baked=pieceBaked(pieceSource(pieceOf(s)))
  const marks=baked.chords.length?baked.chords.map(c=>c.b):baked.bars.length?baked.bars:[0]
  const local=Math.max(0,b-start)
  let j=0
  while(j+1<marks.length&&marks[j+1]<=local+1e-9)j++
  const from=start+(j?marks[j]:0),to=start+(j+1<marks.length?marks[j+1]:L)
  const index=n*marks.length+j
  return {index,start:from,end:to,position:index+Math.max(0,b-from)/(to-from)}
}
// The shortest chord, for pacing.
export function pieceChordLength(s:Score){
  const baked=pieceBaked(pieceSource(pieceOf(s))),marks=baked.chords.length?baked.chords.map(c=>c.b):baked.bars
  let min=baked.L
  marks.forEach((m,j)=>{min=Math.min(min,(marks[j+1]??baked.L)-(j?m:0))})
  return min
}
export function piecePart(s:Score,part:number):Required<PiecePart>{
  return {...piecePartDefaults[part]??piecePartDefaults[0],...pieceOf(s).parts?.[part]}
}
// Variations sound in Variations and under Perform (with its ground); Play plays the score alone.
export function pieceVoices(s:Score){
  const p=pieceOf(s)
  if(p.path==='Play'||p.path==='Perform'&&p.accompany===false||!(pieceSource(p).chords?.length))return 0
  return Math.max(0,Math.min(maxPieceVoices,Math.round(p.voices)))
}
// Whether a lane sounds: a variation voice within Variation voices, the score unless
// Perform rests it, the part unmuted and not soloed away.
export function pieceAudible(s:Score,i:number){
  const p=pieceOf(s),part=piecePart(s,i)
  if(i>=pieceVoiceLane&&i-pieceVoiceLane>=pieceVoices(s))return false
  if(i<pieceVoiceLane&&p.path==='Perform'&&p.accompany===false)return false
  return !part.muted&&part.volume>0&&(p.soloPart===undefined||p.soloPart===i)
}
// The lane as a voice layer for the Mixer (audio.ts strikePlan). The bass lane is a Bass part.
export function pieceLayer(s:Score,i:number):Layer{
  const p=pieceOf(s),part=piecePart(s,i)
  return {degree:0,volume:part.volume,pan:part.pan,phase:0,sound:part.sound,muted:part.muted||p.soloPart!==undefined&&p.soloPart!==i}
}
// Grow and return: over five rounds of the ground the tune begins alone, the bass joins it, then the inner notes, then
// the voices one by one; in the middle round they run twice as fast; then all leave in reverse, so the tune ends as it
// began. The level of lane i at beat b, 0 to 1; 1 throughout when the voices go by turns.
export const pieceRounds=5
const arcs=(p:Piece)=>p.rounds==='Grow and return'&&p.path===undefined
export function pieceArc(s:Score,i:number,b:number){
  if(i===2||!arcs(pieceOf(s)))return 1
  const from=Math.abs(b/pieceBeats(s)%pieceRounds-pieceRounds/2),reach=i===0?2.17:i===1?1.83:1.5-.3*(i-pieceVoiceLane),u=Math.max(0,Math.min(1,(reach-from)/.15))
  return u*u*(3-2*u)
}
// The variation voices heard at beat b, and how full the whole piece is there, 0 (the tune alone) to 1.
export const pieceSinging=(s:Score,b:number)=>{const n=pieceNow(s,b).scene.active;return Array.from({length:n},(_,v)=>pieceArc(s,pieceVoiceLane+v,b)).filter(x=>x>0).length}
export function pieceFullness(s:Score,b:number){
  const V=pieceVoices(s),lanes=[0,1,...Array.from({length:V},(_,v)=>pieceVoiceLane+v)],n=pieceNow(s,b).scene.active
  return lanes.reduce((sum,i)=>sum+(i<pieceVoiceLane+n?pieceArc(s,i,b):0),0)/lanes.length
}
// Variation n: how many voices sing (none in the first statement, then up to all and
// back, a breath), how far up the chord their notes sit (0–2 tones) and whether
// they run twice as fast (a third of the later variations, by the seed).
export function pieceVariation(s:Score,n:number){
  const V=pieceVoices(s),p=pieceOf(s)
  if(arcs(p)){const at=n%pieceRounds;return V&&at&&at<4?{active:V,lift:talkHash(p.seed,n,0x9ece)%3,double:at===2?2:1}:{active:0,lift:0,double:1}}
  if(!V||n<=0)return {active:0,lift:0,double:1}
  const span=Math.max(1,2*V-2),x=(n-1)%span,active=V===1?1:1+(x<V?x:span-x)
  const h=talkHash(p.seed,n,0x9ece)
  return {active,lift:h%3,double:n>=2&&(h>>>4)%3===0?2:1}
}
// The notes of the variation voices at beat b: one chord tone each, rising from the
// lowest voice, spread over the register, lifted by `lift` tones. A register too
// narrow for them widens, within E2–C7.
export function pieceRungs(s:Score,b:number,active:number,lift:number){
  const p=pieceOf(s),{pool,tones}=chordPool(s,b+1e-6),want=active+2
  let lo=p.low,hi=p.high,range=pool.filter(m=>m>=lo&&m<=hi&&tones.has(m%12))
  while(range.length<want&&(hi<96||lo>40)){
    hi=Math.min(96,hi+3);lo=Math.max(40,lo-(hi>=96?3:0))
    range=pool.filter(m=>m>=lo&&m<=hi&&tones.has(m%12))
  }
  if(range.length<want)range=pool.filter(m=>m>=lo&&m<=hi)
  const len=range.length,out:number[]=[]
  for(let v=0;v<active;v++){
    const at=active===1?Math.floor((len-3)/2)+lift:Math.round(v*(len-3)/(active-1))+lift
    out.push(range[Math.max(0,Math.min(len-1,at))]??p.low+2*v)
  }
  return out
}
// Strikes a pass of voice v: its share of the rhythm every two bars, doubled in a
// fast variation, a whole number a pass.
export function pieceVoiceCount(s:Score,v:number,double=1){
  const p=pieceOf(s),set=(pieceRhythms.find(r=>r.name===p.rhythm)??pieceRhythms[0]).per
  const bars=Math.max(1,pieceBaked(pieceSource(p)).bars.length)
  return Math.max(1,Math.round(set[v%set.length]*bars/2))*double
}
const pieceMemo=new Map<string,PieceScene>(),pieceMemoCap=16
const pieceScoreMemo=new WeakMap<Score,Map<number,PieceScene>>()
const pieceFileIds=new WeakMap<PieceScore,number>()
let pieceFileCount=0
export function pieceKey(s:Score){
  const p=pieceOf(s),file=p.work==='file'&&p.file?(pieceFileIds.get(p.file)??(pieceFileIds.set(p.file,++pieceFileCount),pieceFileCount)):0
  return JSON.stringify([p.work,file,p.path,p.voices,p.rhythm,p.low,p.high,p.seed,p.accompany,p.pedal,p.phrasing,p.rounds,
    s.root,s.scale,s.progression,s.voicings,s.bassOctave,s.bassOffset,!!s.scaleFollowsChord])
}
export function pieceScene(s:Score,n:number):PieceScene{
  let own=pieceScoreMemo.get(s)
  const mine=own?.get(n)
  if(mine)return mine
  const key=pieceKey(s)+'|'+n
  let hit=pieceMemo.get(key)
  if(hit)pieceMemo.delete(key)
  else hit=buildPieceScene(s,n)
  pieceMemo.set(key,hit)
  while(pieceMemo.size>pieceMemoCap)pieceMemo.delete(pieceMemo.keys().next().value!)
  if(!own)pieceScoreMemo.set(s,own=new Map())
  if(own.size>=8)own.clear()
  own.set(n,hit)
  return hit
}
// A score note's loudness: MIDI velocity 1–127 as the Mixer's 0.3–1.1.
const pieceLevel=(v:number)=>.3+.8*Math.max(1,Math.min(127,v))/127
function buildPieceScene(s:Score,n:number):PieceScene{
  const baked=pieceBaked(pieceSource(pieceOf(s))),L=baked.L,start=n*L,base=n*pieceStride,pedal=piecePedal(pieceOf(s)),{score}=baked,own=(score as PhrasedScore).breaths
  const strikes:PieceStrike[]=baked.notes.map((e,j)=>({i:Math.max(0,Math.min(2,e.part)),k:base+j,beat:start+e.b,midi:e.m,velocity:pieceLevel(e.v)*pieceArc(s,Math.max(0,Math.min(2,e.part)),start+e.b),d:e.d,ring:pedal?.rings[j]??e.d}))
  const {active,lift,double}=pieceVariation(s,n),voice:PieceStrike[][]=[]
  for(let v=0;v<active;v++){
    const r=pieceVoiceCount(s,v,double),list:PieceStrike[]=[]
    for(let q=0;q<r;q++){
      const local=own?baked.at(q*score.length/r):q*L/r,beat=start+local
      const midi=pieceRungs(s,beat,active,lift)[v]
      // Softer as the voice rises; a gentle swell through the pass; fuller where all meet.
      const velocity=(.5-.035*v+.1*Math.sin(Math.PI*q/r)+(q===0?.08:0))*pieceArc(s,pieceVoiceLane+v,beat)
      const d=Math.min(4,L/r),up=pedal?.down.find(([,to])=>to>local+2*pedalLift)?.[1]
      list.push({i:pieceVoiceLane+v,k:base+pieceVoiceBase+v*pieceVoiceStride+q,beat,midi,velocity,d,ring:up===undefined?d:up-local,align:q===0})
    }
    voice.push(list)
    strikes.push(...list)
  }
  strikes.sort((a,b)=>a.beat-b.beat||a.i-b.i||a.k-b.k)
  return {n,start,L,strikes:strikes.filter(e=>e.velocity>.02),voice,active,lift,double}
}
// Strikes in [from, to): every audible lane, from the passes the window touches.
export const pieceHits=(s:Score,from:number,to:number)=>
  passHits(pieceBeats(s),from,to,n=>pieceScene(s,n).strikes,Array.from({length:pieceLanes},(_,i)=>pieceAudible(s,i)))
// Gate from a note's length: the Mixer holds a note for about attack + release·gate/2
// (MIDI out sends exactly that length), so a written length becomes its gate.
export function pieceGate(s:Score,beats:number,bpm:number){
  const seconds=beats*60/bpm
  return Math.max(.05,Math.min(8,(seconds-s.attack/1000)/Math.max(.05,.5*s.release/1000)))
}
// The note of strike (i, k): a score note by its index, a variation strike from its pass.
// With the pedal, damp is the fall (s) once the dampers land, for sounds with none of their own, and open that the
// strings around it answer (audio.ts).
// A probe that names no strike (a layout check) gets the lane's note at that beat.
export function pieceNote(s:Score,i:number,k:number,beat=0,bpm=s.bpm){
  const n=Math.max(0,Math.floor(k/pieceStride)),j=k-n*pieceStride,baked=pieceBaked(pieceSource(pieceOf(s))),pedal=piecePedal(pieceOf(s)),held=pedal?{damp:.15,open:true}:{}
  if(j<pieceVoiceBase&&i<pieceVoiceLane){
    const e=baked.notes[j]
    if(e&&Math.max(0,Math.min(2,e.part))===i)return {midi:e.m,velocity:pieceLevel(e.v)*pieceArc(s,i,n*baked.L+e.b),gate:pieceGate(s,pedal?.rings[j]??e.d,bpm),rogue:false,...held}
  }
  if(j>=pieceVoiceBase&&i>=pieceVoiceLane){
    const v=Math.floor((j-pieceVoiceBase)/pieceVoiceStride),q=(j-pieceVoiceBase)%pieceVoiceStride
    const e=pieceScene(s,n).voice[v]?.[q]
    if(e)return {midi:e.midi,velocity:e.velocity,gate:pieceGate(s,e.ring,bpm),rogue:false,...held}
  }
  if(i>=pieceVoiceLane){
    const V=Math.max(1,pieceVoices(s)),v=i-pieceVoiceLane
    return {midi:pieceRungs(s,beat,V,0)[Math.min(v,V-1)],velocity:.5,gate:1,rogue:false}
  }
  const local=((beat%baked.L)+baked.L)%baked.L
  const lane=baked.notes.filter(e=>Math.max(0,Math.min(2,e.part))===i)
  const near=lane.find(e=>e.b>=local-1e-9)??lane[0]
  return {midi:near?.m??60,velocity:.6,gate:1,rogue:false}
}
// What the stage and header need at beat b: the pass, where it is, and the variation.
export function pieceNow(s:Score,b:number){
  const {n,start,L}=pieceAt(s,b),scene=pieceScene(s,n)
  return {n,start,L,scene,t:b-start}
}
