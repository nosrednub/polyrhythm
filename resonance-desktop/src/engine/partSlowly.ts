import {chordLeader,chordLength,playbackBpm,type Score} from './score.ts'
import {cycleBeats,rate,turnPoints} from './rhythm.ts'
import {unfoldLengths} from './unfold.ts'

// Part slowly (Rhythm, beside Start): the melody voices take turns one apart, close around the pace
// they already have, in the order of their speeds. They leave the start as one line, bend into a wave
// that folds once more each minute or so, pass through halves, thirds and quarters, and are one line
// again as the cycle ends. Bass voices and chords keep their pace, to the nearest whole turn.
const anchored=(l:Score['layers'][number])=>l.role==='Bass'||l.role==='Drum'
// The neighbours' turns, the cycle in seconds as played, and the patch (none when the scene parts this way
// already); null with fewer than two melody voices.
export function partSlowly(s:Score):{patch?:Partial<Score>;low:number;high:number;seconds:number;wave:number}|null{
  if(s.ensemble||s.conversation||s.harmonograph||s.piece)return null
  const speed=playbackBpm(s)/60,pace=(i:number)=>rate(s,i)*speed,voices=s.layers.map((_,i)=>i).filter(i=>i<s.count&&!anchored(s.layers[i]))
  if(voices.length<2)return null
  const fine=(i:number)=>Math.round(pace(i)*1e6),place=(i:number)=>s.layers[i].phase
  // Voices moving as one stay one; copies set apart on a shared speed take turns of their own.
  const same=(a:number,b:number)=>fine(a)===fine(b)&&place(a)===place(b)
  const order=[...voices].sort((a,b)=>fine(a)-fine(b)||place(a)-place(b)||a-b)
  const alone=order.every(i=>same(i,order[0])),rank=new Map<number,number>()
  order.forEach((i,j)=>rank.set(i,!j?0:rank.get(order[j-1])!+(alone||!same(i,order[j-1])?1:0)))
  const last=rank.get(order.at(-1)!)!,mean=voices.reduce((n,i)=>n+pace(i),0)/voices.length
  const slow=playbackBpm(s)/s.bpm,first=s.layers[order[0]].turns??0
  if(s.seconds&&!s.settle&&s.seconds/slow>=240&&s.layers.slice(0,s.count).every(l=>!l.phase&&!l.drift&&(l.multiplier??1)===1)&&(first>=3*last||s.seconds===3600)&&order.every(i=>s.layers[i].turns===first+rank.get(i)!))
    return {low:first,high:first+last,seconds:s.seconds/slow,wave:s.seconds/slow/last}
  // A minute for each new wave, and the fastest never far ahead of the slowest. Stored seconds are the
  // cycle at the scene's own tempo; what it lasts follows Speed.
  const length=Math.min(3600/Math.max(1,slow),Math.max(240,60*last,4*last/mean)),seconds=Math.max(8,Math.min(3600,Math.ceil(length/60-1e-9)*60*slow))
  const T=seconds/slow,most=Math.floor(180*seconds/60+1e-9),low=Math.max(1,Math.min(most-last,Math.round(mean*T-last/2)))
  const falling=rank.get(voices[0])!>rank.get(voices.at(-1)!)!
  let spare=0
  const layers=s.layers.map((l,i)=>{
    const turns=rank.has(i)?low+rank.get(i)!:anchored(l)?Math.max(1,Math.min(most,Math.round(pace(i)*T))):(spare++,falling?Math.max(1,low-spare):Math.min(most,low+last+spare))
    return {...l,turns,phase:0,drift:0,multiplier:1}
  })
  const next:Score={...s,seconds,layers,settle:false,epoch:undefined,grid:undefined},whole=(n:number)=>Math.max(1,Math.min(64,Math.round(n)))
  const lead=chordLeader(next),chord=chordLength(s)
  const patch:Partial<Score>={seconds,layers,settle:false,epoch:undefined,grid:undefined,chordSpan:1/whole(cycleBeats(next)/chord)}
  if(s.chordRuns)patch.chordRuns=whole(lead<0?s.chordRuns:chord*rate(next,lead)*turnPoints(next,lead).length)
  if(s.unfold){
    const cycles=s.unfold.cycles*cycleBeats(s)/cycleBeats(next)
    patch.unfold={...s.unfold,cycles:unfoldLengths.reduce((a,b)=>Math.abs(b-cycles)<Math.abs(a-cycles)?b:a)}
  }
  return {patch,low,high:low+last,seconds:T,wave:T/last}
}
