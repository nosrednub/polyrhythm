import {ensembleHits,cycleLaps} from './ensemble.ts'
import {talkHits,phraseBeatsOf,talkClockOf} from './voice.ts'
import {penHits,penBeats} from './harmonograph.ts'
import {pieceHits,pieceBeats,pieceChordWindow} from './pieces.ts'
import {playbackBpm,randomAt,audible,playsStep,laneGroup,ladderLane,chordLength,type Score,type startChoices} from './score.ts'
import {artLayers,artClock} from './art.ts'
import {unfoldLevel} from './unfold.ts'

export function cycleBeats(s:Score):number{
  // A Conversation's cycle is its phrase.
  if(s.conversation)return phraseBeatsOf(s)
  // A Harmonograph's cycle is its drawing.
  if(s.harmonograph)return penBeats(s)
  // A piece's cycle is one pass of its score.
  if(s.piece)return pieceBeats(s)
  if(s.ensemble)return lapBeats(s)*cycleLaps(s.ensemble)
  return s.seconds ? s.seconds*s.bpm/60 : s.cycle
}
// Repeating groups: one base lap. Everything else: the cycle.
export function lapBeats(s:Score):number{return s.ensemble?s.ensemble.lap*s.bpm/60:cycleBeats(s)}
export function maxTurns(s:Score){
  // Limit custom voices to three strikes per second.
  return Math.floor(180*cycleBeats(s)/s.bpm + 1e-9)
}
export function turns(s:Score,i:number){
  const base=s.baseRPM===undefined?cycleBeats(s)/4:cycleBeats(s)*s.baseRPM/s.bpm
  const linear=Math.max(1,Math.round(base))+i
  return Math.min(maxTurns(s),s.layers[i].turns??linear)
}
export function freeRunning(l:Score['layers'][number]){
  return (l.multiplier??1)!==1 || !!l.drift
}
export function rate(s:Score,i:number){
  const l=s.layers[i]
  const speed=turns(s,i)/cycleBeats(s)*(l.multiplier??1)*(1+(l.drift??0)/10000)
  return Math.min(speed,180/s.bpm)
}
export function gcd(a:number,b:number):number{return b?gcd(b,a%b):a}
// Freeze, Glide and Realign start a layer's own cycle at epoch, counted in
// cycles of its clock, so the transport and other layers keep their place.
export function since(s:Score,b:number){return s.epoch?b-s.epoch*cycleBeats(s):b}
function until(s:Score,b:number){return s.epoch?b+s.epoch*cycleBeats(s):b}
// The transport restarts at 0, so retimed layers take their fresh cycle there.
export function fresh(s:Score):Score{
  const strip=(v:Score)=>{if(v.epoch===undefined)return v;const copy={...v};delete copy.epoch;return copy}
  const stack=s.stack?.map(l=>l.content?.epoch===undefined?l:{...l,content:strip(l.content)})
  return stack?.some((l,j)=>l!==s.stack![j])?{...strip(s),stack}:strip(s)
}
export function reunionBeats(s:Score,beat=0){return reunion(s,since(s,beat))}
function reunion(s:Score,beat:number){
  // Common factors produce additional meetings at the play point.
  let divisor=0
  for(let i=0;i<s.count;i++){
    if((s.layers[i].phase&&!s.settle)||freeRunning(s.layers[i]))return null
    divisor=gcd(divisor,turns(s,i))
  }
  return s.settle&&beat<cycleBeats(s)?cycleBeats(s):cycleBeats(s)/divisor
}
// Start a fresh cycle at the current angles. Freeze keeps the offsets.
// Glide winds them down linearly to zero over the first cycle. With keep,
// the cycle starts at beat instead of restarting the transport.
export function retime(s:Score,beat:number,action:'freeze'|'glide'|'align',keep=false):Score{
  const layers=s.layers.map((l,i)=>{
    const p=phase(s,i,beat)%1
    return {...l,drift:0,multiplier:1,phase:action==='align'?0:(p<0?(p+1)%1:p)*360}
  })
  return {...s,layers,settle:action==='glide',epoch:keep?beat/cycleBeats(s):undefined}
}

function expressive(s:Score,i:number){
  const l=s.layers[i]
  return !!(s.grid||s.swing||l.shift||l.humanize)
}
// Quantize and swing move each fixed strike point (knot) on a voice's path
// and the motion follows, so a target is reached as its note sounds. Angle
// meetings depend on two voices, so they snap after they are found. Moving
// points keep exact encounters; quantize and swing move turn boundaries.
function shaped(s:Score){return s.trigger!=='Angle'&&!!(s.grid||s.swing)}
function placed(s:Score){return shaped(s)&&!sweepRate(s)}
function warped(s:Score,i:number){return shaped(s)||!!(s.layers[i].shift||s.layers[i].humanize)}
const topKnot=[0]
function knots(s:Score,i:number){
  if(!placed(s))return topKnot
  const ball=ballPlaces(s,i)
  if(ball)return ball
  const fold=foldAt(s)
  const all=targetTurns(s,i).flatMap(m=>folds(s)?[m,fold-m]:[m]).map(m=>m-Math.floor(m)).sort((a,b)=>a-b)
  const unique=all.filter((m,j)=>!j||m-all[j-1]>1e-9)
  return unique.length?unique:topKnot
}
// The turns a list of knots spans: one, or a ball's whole traverse (as many turns as strikes).
function knotSpan(F:number[]){return F[F.length-1]>=1?F.length:1}
function knotAt(F:number[],n:number){const k=Math.floor(n/F.length);return k*knotSpan(F)+F[n-k*F.length]}
function knotIndex(F:number[],p:number){
  const L=knotSpan(F),k=Math.floor(p/L)
  let j=0
  while(j<F.length&&F[j]<=p-k*L)j++
  return k*F.length+j-1
}
// Map each numbered knot to a unique local time. Cap offsets below half the
// gap to a neighbour so even opposing shifts cannot reorder adjacent strikes.
function knot(s:Score,i:number,n:number,F:number[]){
  const l=s.layers[i], speed=rate(s,i), P=knotAt(F,n)
  const offset=l.phase/360, tight=placed(s)
  const initial=s.settle&&P<turns(s,i)
  const nominal=initial?(P-offset)/(speed-offset/cycleBeats(s)):(P-(s.settle?0:offset))/speed
  if(!warped(s,i)||(tight?nominal<=0:P<=0||(P===1&&offset>0)))return nominal
  // Full reunions stay exact, unswung and on the cycle boundary.
  const period=reunion(s,nominal)
  if(period&&Number.isInteger(P)&&P%Math.round(period*speed)===0)return nominal
  const grid=shaped(s)?s.grid??0:0, next=knotAt(F,n+1)-P
  // The grid belongs to the transport, also for a layer with its own epoch.
  const shift=until(s,0),snapped=grid?Math.round((nominal+shift)/grid+1e-9)*grid-shift:nominal
  const swing=shaped(s)&&n%2?(s.swing??0)/100*next/speed:0
  const jitter=l.humanize?(randomAt(s.seed,n*157+i*337)-.5)*2*l.humanize:0
  const delta=snapped-nominal+swing+((l.shift??0)+jitter)*playbackBpm(s)/60000
  const bound=Math.min(.45*Math.min(P-knotAt(F,n-1),next)/speed,nominal*.9)
  return nominal+Math.max(-bound,Math.min(bound,delta))
}
function localBeat(s:Score,i:number,p:number){
  const F=knots(s,i),n=knotIndex(F,p),P=knotAt(F,n),a=knot(s,i,n,F)
  if(P===p)return a
  return a+(p-P)/(knotAt(F,n+1)-P)*(knot(s,i,n+1,F)-a)
}
export function strikeBeat(s:Score,i:number,k:number){return until(s,localBeat(s,i,k))}

export function phase(s:Score,i:number,b:number){
  b=since(s,b)
  const weight=s.settle?Math.max(0,1-b/cycleBeats(s)):1
  const raw=b*rate(s,i)+s.layers[i].phase/360*weight
  if(!warped(s,i))return raw
  const F=knots(s,i)
  let n=knotIndex(F,raw)
  if(knot(s,i,n,F)>b)n--
  else if(knot(s,i,n+1,F)<=b)n++
  let start=knot(s,i,n,F),from=knotAt(F,n)
  // A snapped first strike must not move the starting angle.
  if(start<0&&b>=0&&placed(s)){start=0;from=s.layers[i].phase/360}
  return from+(b-start)/(knot(s,i,n+1,F)-start)*(knotAt(F,n+1)-from)
}
export interface Crossing {i:number;k:number;beat:number;at?:number}
// Unfold: a part that is away does not strike.
export function crossings(s:Score,from:number,to:number):Crossing[]{
  const hits=everyCrossing(s,from,to)
  return s.unfold?hits.filter(h=>unfoldLevel(s,h.i,h.beat)>0):hits
}
function everyCrossing(s:Score,from:number,to:number):Crossing[]{
  if(s.conversation)return talkHits(s,from,to)
  if(s.harmonograph)return penHits(s,from,to)
  if(s.piece)return pieceHits(s,from,to)
  if(s.ensemble)return ensembleHits(s.ensemble,lapBeats(s),from,to)
  if(s.grid&&s.trigger==='Angle')return snapHits(s,from,to)
  if(placed(s))return knotHits(s,from,to)
  return exactHits(s,from,to)
}
function exactHits(s:Score,from:number,to:number){
  if(s.trigger==="Angle")return angularHits(s,from,to)
  if(retraces(s)||s.trigger==='Geometry'||s.trigger==='Custom'||figured(s))return markerHits(s,from,to)
  if(s.trigger==="Intersection")return pathHits(s,from,to)
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    // Half-open windows ensure a boundary hit belongs to just one window.
    const end=phase(s,i,to)-1e-9
    for(let k=Math.ceil(phase(s,i,from)-1e-9)||0;k<end;k++){
      if(playsStep(s,i,k)&&sharesTurn(s,i,k))hits.push({i,k,beat:strikeBeat(s,i,k)})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat)
}
// Fixed targets are the knots themselves, so list them in phase order.
function knotHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(!audible(s,i)||!targetTurns(s,i).length)continue
    const F=knots(s,i),lo=phase(s,i,from)-1e-9,hi=phase(s,i,to)-1e-9,a=oneOf(s,i)
    for(let n=knotIndex(F,lo);knotAt(F,n)<hi;n++){
      const k=knotSpan(F)>1?Math.floor(knotAt(F,n)+1e-9):Math.floor(n/F.length)
      // Knot and Method: of its places a turn, turn k plays one.
      if(a&&Math.abs(F[n-k*F.length]-turnPlaces(s,i,k)[0])>1e-9)continue
      if(knotAt(F,n)>=lo&&playsStep(s,i,k)&&sharesTurn(s,i,k))hits.push({i,k,beat:until(s,knot(s,i,n,F))})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
// Snap meetings to the grid. Both voices of a meeting share a step and swing
// delays odd steps. at keeps the geometric time for the visuals.
function snapHits(s:Score,from:number,to:number){
  const grid=s.grid!,swing=(s.swing??0)/100*grid,hits:Crossing[]=[]
  for(const h of exactHits(s,Math.max(Math.min(from,0),from-grid),to+grid/2)){
    const step=Math.round(h.beat/grid+1e-9),beat=step*grid+(step%2?swing:0)
    if(beat>=from&&beat<to)hits.push({...h,beat,at:h.beat})
  }
  const last:number[]=[]
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i).filter(h=>{
    if(last[h.i]===h.beat)return false
    last[h.i]=h.beat
    return true
  })
}

// The next exact shared top crossing of a proper subset of the voices.
// For a pair completing m and n turns the meeting interval is B/gcd(m,n).
export function nextPartial(s:Score,b:number){
  const line=reunionBeats(s,b),full=line&&ringing(s)?figureReturn(s,b):line
  b=since(s,b)
  if(!full||s.settle&&b<cycleBeats(s)||s.layers.some((_,i)=>i<s.count&&expressive(s,i)))return undefined
  const end=(Math.floor(b/full+1e-9)+1)*full
  let beat=end
  for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
    // The bells of a band start every row together: they count each lead instead.
    const period=cycleBeats(s)*ringLead(s,i,j)/gcd(turns(s,i),turns(s,j))
    beat=Math.min(beat,(Math.floor(b/period+1e-9)+1)*period)
  }
  if(end-beat<1e-8)return null
  const voices=[]
  for(let i=0;i<s.count;i++){
    const p=phase(s,i,until(s,beat))
    if(Math.abs(p-Math.round(p))<1e-8)voices.push(i+1)
  }
  return {beat:until(s,beat),voices}
}

// Stage readouts for scenes whose voices start at offsets (v5 bands are
// rotated or mirrored copies). reunionBeats and nextPartial treat a starting
// offset as free; these read the same whole-number turns instead. With
// phases φ in turns, t whole turns a cycle and B beats a cycle:
// - The figure returns: every voice is back at its starting angle, so the
//   arms are back in their symmetric arrangement, every B/gcd(all t).
// - A pair meets: both cross the strike line together, at u cycles with
//   u·t_i+φ_i and u·t_j+φ_j whole. That needs n_i·t_j−n_j·t_i = φ_i·t_j−φ_j·t_i
//   for whole n, which is solvable when the right side is a whole multiple
//   of g = gcd(t_i,t_j), and then repeats every B/g. Or two voices sharing a
//   starting offset are both back on their own arm, every B/g.
// At zero phase both collapse to the formulas above, which still answer
// for every scene without offsets (and for Glide), so those stay unchanged.
export function armsReturn(s:Score){
  if(s.ensemble||s.settle)return false
  let offset=false
  for(let i=0;i<s.count;i++){
    // Expressive timing moves strikes off the whole-number grid, so it stays free.
    if(freeRunning(s.layers[i])||expressive(s,i))return false
    if(s.layers[i].phase%360)offset=true
  }
  return offset
}
export function returnBeats(s:Score,beat=0){
  const full=reunionBeats(s,beat)
  if(full||!armsReturn(s))return full
  let divisor=0
  for(let i=0;i<s.count;i++)divisor=gcd(divisor,turns(s,i))
  return cycleBeats(s)/divisor
}
// The Full alignment readout: the return, or under Knot and Slope the figure's return,
// a whole number of returns (Start and bass dynamics keep returnBeats). Method's is the bells coming round.
export function figureReturn(s:Score,beat=0){
  const full=returnBeats(s,beat)
  return full&&full*knotReturn(s)
}
// Knot: the voices line up at the gate every B/g (g the gcd of all turns),
// and the whole figure returns when each melody voice has also played whole
// cells of a turns: after n line-ups, n the lcm of a/gcd(a, t/g). 1 when
// every melody voice's turns are a multiple of a, and without Knot. Slope
// the same, a the turns of a ball's circuit: out to the far corner and home; and
// Method, a the rows its band rings before it comes round.
function knotReturn(s:Score){
  const all=knotOf(s)||2*(slopeSum(s)-1)
  if(!all&&!ringing(s))return 1
  let g=0,n=1
  for(let i=0;i<s.count;i++)g=gcd(g,turns(s,i))
  for(let i=0;i<s.count;i++)if(melodic(s,i)){const a=all||(bellOf(s,i)?.rows??1),m=a/gcd(a,turns(s,i)/g);n=n*m/gcd(n,m)}
  return n
}
// A starting offset as an exact fraction of a turn (stored degrees are rounded).
function turnFraction(degrees:number):[number,number]{
  const x=(degrees/360%1+1)%1
  for(let q=1;q<=720;q++){const p=Math.round(x*q);if(Math.abs(x*q-p)<1e-6)return [p%q,q]}
  return [x,1]
}
function egcd(a:number,b:number):[number,number]{
  if(!b)return [1,0]
  const [x,y]=egcd(b,a%b)
  return [y,x-Math.floor(a/b)*y]
}
export function nextMeeting(s:Score,b:number){
  if(!armsReturn(s))return nextPartial(s,b)
  const full=returnBeats(s,b)!,B=cycleBeats(s),local=since(s,b)
  const end=(Math.floor(local/full+1e-9)+1)*full,u=local/B
  const t=Array.from({length:s.count},(_,i)=>turns(s,i)),f=s.layers.slice(0,s.count).map(l=>turnFraction(l.phase))
  let best=end/B
  const take=(u0:number,g:number)=>{const k=Math.floor((u-u0)*g+1e-9)+1;best=Math.min(best,u0+k/g)}
  for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
    const g=gcd(t[i],t[j]),[pi,qi]=f[i],[pj,qj]=f[j],lead=ringLead(s,i,j)
    if(lead>1){take(-pi/qi/g,g/lead);continue}
    if(pi*qj===pj*qi)take(0,g)
    // Strike-line meeting: R = φ_i·t_j − φ_j·t_i must be a whole multiple of g.
    const R=(pi*qj*t[j]-pj*qi*t[i])/(qi*qj)
    if(Math.abs(R-Math.round(R))>1e-9||Math.round(R)%g)continue
    const [x]=egcd(t[j]/g,t[i]/g),ni=x*Math.round(R)/g
    const u0=(ni*qi-pi)/(qi*t[i])
    take(u0-Math.floor(u0*g)/g,g)
  }
  if(end-best*B<1e-8)return null
  const beat=best*B,voices:number[]=[]
  const ph=t.map((_,i)=>phase(s,i,until(s,beat))),on=(x:number)=>Math.abs(x-Math.round(x))<1e-6
  for(let i=0;i<s.count;i++){
    const line=on(ph[i]),arm=f[i][0]>0&&on(ph[i]-f[i][0]/f[i][1])
    const mates=ph.filter((p,j)=>j!==i&&(line&&on(p)||arm&&f[j][0]*f[i][1]===f[i][0]*f[j][1]&&on(p-f[j][0]/f[j][1]))).length
    if(mates)voices.push(i+1)
  }
  return {beat:until(s,beat),voices}
}

// The stage's alignment clock (docs/alignment.md): the Full alignment countdown, the
// timeline under the stage and Previous and Next alignment all read it. period: beats from
// one return to the next; lap: beats since the last one; exact: false when there is no
// exact return (Free: the lap is then the cycle); all: every shape of the scene returns
// together at the lap's start (false when the shapes never meet, so only the main one does).
// - Voices: every voice back at its starting angle (figureReturn), counted to the first
//   strike after it under View rhythm (returnLead), on the layer's own clock (since).
// - Several shapes: every shape's voices at once (alignStack), on the transport.
// - A Conversation counts its conversations, a Harmonograph its drawings and repeating
//   groups their base lap (under Parting, the reunion), as their readouts always have.
export interface AlignClock {period:number;lap:number;exact:boolean;all:boolean}
function alignLap(local:number,period:number,exact:boolean,all:boolean):AlignClock{
  return {period,lap:local%period+(local<0?period:0),exact,all}
}
export function alignClock(s:Score,b:number):AlignClock{
  if(s.conversation)return alignLap(b,talkClockOf(s).T,true,true)
  if(s.harmonograph)return alignLap(b,penBeats(s),true,true)
  // A piece: its next ground (or its start again, played as written).
  if(s.piece)return alignLap(b,pieceBeats(s),true,true)
  const stack=(s.stack?.length??0)>1?alignStack(s):undefined
  if(stack)return alignLap(b-stack.offset,stack.period,true,true)
  if(s.ensemble)return alignLap(since(s,b),cycleBeats(s),true,stack===undefined)
  const sync=figureReturn(s,b)
  return sync?alignLap(since(s,b)-returnLead(s),sync,true,stack===undefined):alignLap(since(s,b),cycleBeats(s),false,stack===undefined)
}
// Several shapes: where every shape is back at its start at once, on the transport. Each
// shape returns on its own lattice o + n·p (its epoch and lead, its return, over its rate),
// so try the main shape's next 64 returns for the first that suits every shape, then the next
// one after it. null when they never meet in 64 returns (or a shape has no exact return:
// free timing, a Glide's first cycle, a Conversation or a Harmonograph): the main shape
// alone then counts. Hidden and muted shapes are left out.
const alignStackMemo=new WeakMap<Score,{offset:number;period:number}|null>()
function alignStack(s:Score){
  const memo=alignStackMemo.get(s)
  if(memo!==undefined)return memo
  const grid:{o:number;p:number}[]=[]
  let found:{offset:number;period:number}|null=null
  for(const art of artLayers(s)){
    if(art.hidden&&art.mute)continue
    const {score,ratio}=artClock(s,art)
    if(score.conversation||score.harmonograph||score.piece||score.settle){grid.length=0;break}
    const C=cycleBeats(score),p=score.ensemble?C:figureReturn(score,0)
    if(!p){grid.length=0;break}
    grid.push({o:((score.epoch??0)*C+(score.ensemble?0:returnLead(score)))/ratio,p:p/ratio})
  }
  if(grid.length){
    const [main]=grid,fits=(t:number)=>grid.every(({o,p})=>{const r=(t-o)/p;return Math.abs(r-Math.round(r))<1e-7*Math.max(1,Math.abs(r))})
    let first=-1
    for(let n=0;n<=128&&(first<0||n<=first+64);n++){
      const t=main.o+n*main.p
      if(!fits(t))continue
      if(first<0){first=n;continue}
      found={offset:main.o+first*main.p,period:(n-first)*main.p}
      break
    }
  }
  alignStackMemo.set(s,found)
  return found
}
// The chord progression's own loop, in beats: chords × chord length (0 without one, or
// when the chords hold or follow other clocks). The whole piece, rhythm and chords, comes
// round at the first whole number of returns that is also whole loops of the chords.
export function chordLoop(s:Score){
  const n=s.progression?.length??0
  if(n<2||s.conversation||s.harmonograph||s.ensemble||s.piece)return 0
  const L=n*chordLength(s)
  return Number.isFinite(L)&&L>0?L:0
}
export function pieceReturn(s:Score,period:number){
  const L=chordLoop(s)
  if(!L)return period
  for(let m=1;m<=64;m++){const r=m*period/L;if(Math.abs(r-Math.round(r))<1e-7*Math.max(1,r))return m*period}
  return null
}
// The moments the timeline marks in [from, to] on the transport: full alignments (the lap's
// start, every period) and, for individual voices, the partial alignments the readout counts
// (heardMeeting), at most `cap` of them, in order. Each scene and range is worked out once.
export interface AlignMark {beat:number;full:boolean;voices?:number[]}
const alignMarkMemo=new WeakMap<Score,{key:string;marks:AlignMark[]}>()
export function alignMarks(s:Score,from:number,to:number,cap=48):AlignMark[]{
  const key=from+'|'+to+'|'+cap,memo=alignMarkMemo.get(s)
  if(memo?.key===key)return memo.marks
  const clock=alignClock(s,from),start=from-clock.lap,marks:AlignMark[]=[]
  // Each return's own period: a Glide's first cycle is longer than the ones after it.
  for(let k=start,n=0;k<=to+1e-9&&n<4096;k+=alignClock(s,k+1e-9).period,n++)if(k>=from-1e-9)marks.push({beat:k,full:true})
  // A piece: each chord (a bar of its ground, or of a piece played as written) is a step.
  if(s.piece)for(let w=pieceChordWindow(s,Math.max(0,from)),n=0;w.start<=to+1e-9&&n<cap&&w.end>w.start;w=pieceChordWindow(s,w.end)){
    if(w.start>=from-1e-9&&!marks.some(x=>Math.abs(x.beat-w.start)<1e-6)){marks.push({beat:w.start,full:false});n++}
  }
  else if(clock.exact&&!s.conversation&&!s.harmonograph&&!s.ensemble){
    let b=from-1e-9,partials=0
    for(let guard=0;guard<4*cap&&partials<cap;guard++){
      const m=heardMeeting(s,b)
      if(m===undefined)break
      // None before the main shape's next line-up (its return, or under Knot a line-up at the
      // gate): look on from it. With several shapes or a Knot that comes before the full
      // alignment, and is no tick: the Partial countdown reads None up to it as well.
      if(m===null){const line=returnBeats(s,b)??alignClock(s,b).period,next=until(s,(Math.floor(since(s,b)/line+1e-9)+1)*line);if(next>to+1e-9)break;b=next;continue}
      if(m.beat>to+1e-9)break
      if(!marks.some(x=>x.full&&Math.abs(x.beat-m.beat)<1e-6)){marks.push({beat:m.beat,full:false,voices:m.voices});partials++}
      b=Math.max(m.beat,b+1e-9)
    }
  }
  marks.sort((x,y)=>x.beat-y.beat)
  alignMarkMemo.set(s,{key,marks})
  return marks
}
// Previous and Next alignment: the next mark after b, or the last one more than `grace`
// beats before it (a press just after a moment goes to the one before). Marks of the lap
// around b and the laps either side, so a step always lands; null only before the start.
export function stepAlignment(s:Score,b:number,dir:-1|1,grace=0){
  const c=alignClock(s,b),start=b-c.lap
  const marks=alignMarks(s,Math.max(0,start-c.period),start+2*c.period)
  if(dir>0)return marks.find(m=>m.beat>b+1e-6)??null
  for(let j=marks.length-1;j>=0;j--)if(marks[j].beat<b-grace-1e-6&&marks[j].beat>=0)return marks[j]
  return b>1e-6?{beat:0,full:false}:null
}

// Readouts under View rhythm: voices that line up at the gate sound as a roll
// (a chord a terrace, a bell's lilt, a knot's cell), so Partial alignment
// counts to the first strike after the line-up of any voice in it, and Full
// alignment to the first strike after the return (returnLead). Rests are not
// read: the count is to where a strike falls. gate keeps the line-up.
// The stage reads it every frame: the last answer holds until its strike passes.
const heardMemo=new WeakMap<Score,{b:number;until:number;m:ReturnType<typeof findHeard>}>()
export function heardMeeting(s:Score,b:number){
  if(!figured(s))return nextMeeting(s,b)
  const memo=heardMemo.get(s)
  if(memo&&memo.b<=b&&b<memo.until-1e-9)return memo.m
  const m=findHeard(s,b)
  // No meeting: the answer holds until the next full line-up.
  const line=returnBeats(s,b)
  const end=m?m.beat:line?until(s,(Math.floor(since(s,b)/line+1e-9)+1)*line):b
  heardMemo.set(s,{b,until:end,m})
  return m
}
// The latest a voice can strike after passing the gate, in beats: its last
// place in a turn over its speed (Knot: (a−1)/a of a turn).
function rollLag(s:Score){
  // A ball crosses the table for up to two turns between strikes.
  let lag=slopeSum(s)>1?2/Math.min(...Array.from({length:s.count},(_,i)=>rate(s,i))):0
  for(let i=0;i<s.count;i++){
    const r=rate(s,i),a=melodic(s,i)?knotOf(s):0
    const last=a?(a-1)/a:Math.max(0,...targetTurns(s,i).flatMap(m=>folds(s)?[m,foldAt(s)-m]:[m]).map(m=>m-Math.floor(m)))
    if(r>0)lag=Math.max(lag,last/r)
  }
  return lag
}
// The soonest strike after b among the line-ups whose roll may still sound:
// gates from the largest roll lag ago up to the soonest strike found.
function findHeard(s:Score,b:number){
  let from=Math.max(until(s,0),b-rollLag(s)-1e-9),best:{beat:number;voices:number[];gate:number}|null=null
  for(let n=0;n<512;n++){
    const m=nextMeeting(s,from)
    if(m===undefined)return best??m
    if(m===null){
      // None before the next full line-up: look on past it if that has gone by.
      const line=returnBeats(s,from)??0,local=since(s,from)
      const end=line?until(s,(Math.floor(local/line+1e-9)+1)*line):Infinity
      if(end<=b&&(!best||end<best.beat)){from=end;continue}
      return best
    }
    if(best&&m.beat>=best.beat)return best
    const heard=Math.min(...m.voices.map(v=>strikeAfter(s,v-1,m.beat)))
    if(heard>b+1e-9&&(!best||heard<best.beat))best={...m,beat:heard,gate:m.beat}
    from=m.beat
  }
  return best??undefined
}
// The first place voice i strikes at or after beat b, by its trigger's points
// (Knot: its turn's one place; retraced paths: both passes).
export function strikeAfter(s:Score,i:number,b:number){
  const p=phase(s,i,b),k=Math.floor(p+1e-9)
  for(let turn=k;turn<=k+2;turn++){
    const F=turnPlaces(s,i,turn).flatMap(m=>folds(s)?[m,foldAt(s)-m]:[m]).map(m=>m-Math.floor(m)).sort((x,y)=>x-y)
    for(const f of F)if(turn+f>=p-1e-9)return turnBeat(s,i,turn+f)
  }
  return b
}
// How long after a full return (every voice on the gate) the first strike
// sounds under View rhythm: 0 when a Bass voice or a group's fastest voice
// strikes on the gate. 0 for every other trigger and for an arms return.
const leadMemo=new WeakMap<Score,number>()
export function returnLead(s:Score){
  if(!figured(s)||armsReturn(s))return 0
  const memo=leadMemo.get(s)
  if(memo!==undefined)return memo
  const at=until(s,s.settle?cycleBeats(s):0)
  let lead=Infinity
  for(let i=0;i<s.count;i++)if(audible(s,i))lead=Math.min(lead,strikeAfter(s,i,at)-at)
  lead=Number.isFinite(lead)?Math.max(0,lead):0
  leadMemo.set(s,lead)
  return lead
}

// Start (Rhythm): Together and Apart, as beats on the transport. Only where
// playback starts moves; every strike is still the score's own. Both repeat
// every return period (returnBeats: Full alignment or Arms return), read
// from the melody voices (the bass keeps its own lane) by the widest empty
// arc between neighbouring voices round the turn.
// - Together is the moment of each period when that arc is widest: the
//   voices gather closest. A full turn means every voice in one line; a
//   return keeps it when it ties, so zero offsets start at 0 and v5 rotated
//   or mirrored copies (equal speeds at different angles, which never all
//   meet) at the return, each copy in its own line. Offsets of the user's
//   own (Spread evenly, Freeze) can meet later in the period. Glide's first
//   cycle sheds its offsets, so Long Arc waits for its end.
// - Apart is the moment between one Together and the next when that arc is
//   narrowest: the voices spread most evenly. Of equal moments the latest,
//   so they gather soonest after it. n voices one turn apart (a pendulum
//   wave) spread evenly at k/n of the period, so Apart is 1/n of the period
//   before they meet: Low Tide's 10 voices 6.4 s before the 64 s return, Long
//   Arc's 28 about 2 minutes before the hour.
// Unavailable (null) without an exact return (free timing, expressive timing
// with offsets), for repeating groups and for scenes of several shapes, whose
// shapes keep their own clocks: those start as composed. Remembered per
// layers and timing, as speedRank is, so edits elsewhere cost nothing.
export interface StartPlan {period:number;first:number;together:number;apart:number;lead:number;line:boolean}
const startMemo=new WeakMap<Score['layers'],{key:string;plan:StartPlan|null}>()
export function startPlan(s:Score):StartPlan|null{
  const key=[s.count,cycleBeats(s),s.bpm,s.baseRPM,s.settle,s.epoch,!!s.ensemble,s.stack?.length??0,s.grid,s.swing].join()
  const memo=startMemo.get(s.layers)
  if(memo?.key===key)return memo.plan
  let plan:StartPlan|null=null
  const first=s.settle?cycleBeats(s):0,period=!s.ensemble&&(s.stack?.length??0)<2?returnBeats(s,until(s,first)):null
  if(period)plan=gatherings(s,first,period)
  startMemo.set(s.layers,{key,plan})
  return plan
}
// The largest empty arc between phases v (sorted in place), in turns.
function widestGap(v:Float64Array){
  v.sort()
  let gap=v[0]+1-v[v.length-1]
  for(let j=1;j<v.length;j++)gap=Math.max(gap,v[j]-v[j-1])
  return gap
}
// Where f is lowest in [0,span): a grid that holds every k-th of the span (a
// pendulum wave's even spreads), refined three times round the best. Equal
// lows: the latest, or the earliest.
function lowest(f:(x:number)=>number,span:number,k:number,spread:number,latest:boolean){
  // At most about 600 000 phase reads a search, so 88 voices stay quick on a phone.
  const n=k*Math.max(2,Math.ceil(Math.min(24000,6e5/k,Math.max(4096,8*k*spread*span))/k))
  let best:{x:number;v:number}[]=[]
  for(let m=0;m<n;m++){const x=m*span/n;best.push({x,v:f(x)})}
  best=best.sort((a,b)=>a.v-b.v||(latest?b.x-a.x:a.x-b.x)).slice(0,24)
  for(const c of best)for(const step of [span/n/16,span/n/256,span/n/4096]){
    for(let d=-16;d<=16;d++){const x=c.x+d*step;if(x>=0&&x<span){const v=f(x);if(v<c.v-1e-12){c.v=v;c.x=x}}}
  }
  const low=Math.min(...best.map(c=>c.v)),ties=best.filter(c=>c.v<=low+1e-9).map(c=>c.x)
  return {x:latest?Math.max(...ties):Math.min(...ties),v:low}
}
function gatherings(s:Score,first:number,period:number):StartPlan{
  const B=cycleBeats(s),all=Array.from({length:s.count},(_,i)=>i),melody=all.filter(i=>s.layers[i].role!=='Bass')
  const voices=melody.length>1?melody:all,t=voices.map(i=>turns(s,i)),span=period/B
  // Phases at the first return, in turns; after it each voice gains t turns a cycle.
  const q=voices.map((i,j)=>first/B*t[j]+(s.settle?0:s.layers[i].phase/360))
  const k=voices.length,spread=Math.max(1,Math.max(...t)-Math.min(...t)),v=new Float64Array(k)
  const at=(x:number)=>{for(let j=0;j<k;j++){const p=q[j]+x*t[j];v[j]=p-Math.floor(p)}return widestGap(v)}
  // Every voice in one line at the return (no offsets, or after Glide): Together is the return.
  const close=at(0)>1-1e-9?{x:0,v:-1}:lowest(x=>-at(x),span,k,spread,false),wide=lowest(x=>at(close.x+x),span,k,spread,true)
  const together=close.x*B,lead=(span-wide.x)*B
  return {period,first,together,apart:(together+wide.x*B)%period,lead,line:-close.v>1-1e-6}
}
// The first Together or Apart at or after beat b on the transport, or null.
export function nextStart(s:Score,b:number,to:typeof startChoices[number]){
  const plan=startPlan(s)
  if(!plan)return null
  const from=plan.first+(to==='Apart'?plan.apart:plan.together),local=since(s,b)
  return until(s,from+Math.max(0,Math.ceil((local-from)/plan.period-1e-9))*plan.period)
}
// Where playback starts and Restart returns to: 0 unless Start is set and available.
export function startBeat(s:Score){
  return s.start&&!s.conversation&&!s.harmonograph&&!s.piece?nextStart(s,0,s.start)??0:0
}

// Interpolate within one turn using precisely the same endpoints as phase().
function beatAt(s:Score,i:number,p:number){return until(s,localBeat(s,i,p))}

// The straight-sided path a scene's orbits follow, if any. Path intersections keep their circles, which set their timing.
export function orbitShape(s:Score){return (s.view??'Orbits')==='Orbits'&&s.trigger!=='Intersection'&&!s.ensemble?s.orbitPath:undefined}
export function pathCircle(s:Score,i:number){
  const a=2*Math.PI*i/s.count
  return {x:.34*Math.cos(a),y:.34*Math.sin(a),radius:.62}
}
// Each orbit listens at its two intersections with the next orbit.
export function pathMarkers(s:Score,i:number){
  const a=pathCircle(s,i),b=pathCircle(s,(i+1)%s.count)
  const dx=b.x-a.x,dy=b.y-a.y
  const direction=Math.atan2(dy,dx)+Math.PI/2
  const spread=Math.acos(Math.hypot(dx,dy)/(2*a.radius))
  return [direction-spread,direction+spread].map(t=>(1+t/(2*Math.PI))%1).sort((x,y)=>x-y)
}
function pathHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    const start=phase(s,i,from),end=phase(s,i,to)
    for(const offset of pathMarkers(s,i)){
      for(let k=Math.ceil(start-offset-1e-9);k+offset<end-1e-9;k++){
        if(playsStep(s,i,k))hits.push({i,k,beat:beatAt(s,i,k+offset)})
      }
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}

// Relative phase is linear between successive turn boundaries of either
// voice. Solve for each integer difference, including overtakes mid-turn.
function angularHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  function add(i:number,b:number){
    const k=Math.floor(phase(s,i,b)+1e-9)
    if(audible(s,i)&&playsStep(s,i,k))hits.push({i,k,beat:b})
  }
  for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
    let a=from
    while(a<to){
      const x=phase(s,i,a),y=phase(s,j,a)
      const right=Math.min(to,strikeBeat(s,i,Math.floor(x+1e-9)+1),strikeBeat(s,j,Math.floor(y+1e-9)+1))
      if(right<=a)break
      const d=x-y,delta=phase(s,i,right)-phase(s,j,right)-d
      if(Math.abs(delta)>1e-12){
        const n=delta>0?Math.ceil(d-1e-10):Math.floor(d+1e-10)
        const fraction=(n-d)/delta
        const b=a+fraction*(right-a)
        if(b>=a-1e-9&&b<right-1e-9){
          add(i,Math.max(a,b));add(j,Math.max(a,b))
        }
      }
      a=right
    }
  }
  hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
  const last:number[]=[]
  return hits.filter(h=>{
    if(h.beat-last[h.i]<1e-8)return false
    last[h.i]=h.beat
    return true
  })
}

// Marker positions are percentages of a complete turn. Geometry presets
// use extrema or symmetry axes, independent of the renderer's frame rate.
export function markerPositions(s:Score,i:number):number[]{
  if(s.trigger==='Custom')return s.layers[i].markers??s.markers??[0]
  if(s.trigger==='View')return viewMarkers(s,i)
  if(s.trigger==='Geometry'){
    const custom=s.targets?.[s.view??'Orbits']
    if(custom)return custom
    switch(s.view){
      case 'Strings':case 'Pendulums':return [25,75]
      case 'Lissajous':return [0,25,50,75]
      case 'Cascade':return [50]
      // Spokes: the rim and the hub, the two ends of each voice's band.
      case 'Spokes':return [0,50]
      case 'Ripples':return [0,50]
      default:return [0,50]
    }
  }
  return [0]
}

// View rhythm (docs/plans/views-and-rhythms.md): each view's own figure,
// drawn from its geometry, at the density of Play point. Pendulums ring a
// bell beside the centre on both swings: at 30° of a turn the gaps are 1/3
// and 2/3 of a turn. Strings are bowed on a slant: the fastest voice of each
// group is struck at the centre, its slowest at the bow angle, so the lilt
// grows from string to string. Once a turn:
// - Orbits (Gate tilt): a slanted gate line, the fastest voice of each group
//   on the top and its slowest the tilt later, so a line-up becomes an even
//   roll, fastest first.
// - Ripples (Wavefront): a wave from the centre reaching each voice at the
//   square root of its speed rank, a roll that quickens outward.
// - Cascade (Terraces): each voice group lands on its own terrace, the first
//   group at the top and the last the terrace step later: one chord a group,
//   group by group. One group is one terrace (the plain gate).
// - Spokes (Breath): one ring at the same depth across every band; each voice
//   plays once a turn as it passes the ring on its way in, so a line-up
//   becomes a roll, the fastest first, that broadens toward the slowest. 180°
//   puts the ring at the hub end.
// - Lissajous (Knot, Figure ratio a:a−1): turn k plays the figure's crossing
//   at (−k mod a)/a, so each voice walks a cell of a turns: one long gap and
//   a−1 short ones (3:2 gives 5/3, 2/3, 2/3 of a turn).
// - Billiards (Slope p:q): the voice's ball rolls corner to corner of its table in
//   p + q − 1 turns and strikes each cushion it meets, p against q, a corner once.
//   So it strikes as often as it turns, unevenly (2:3 gives 4/3, 2/3, 2/3, 4/3 of a turn).
// - Farey (Voices per fraction): voices keep the gate and take turns at it (sharesTurn).
// - Ringing (Method): voices that turn together ring one row a turn, each at the place the
//   method gives it in that row (bellPlace).
// Plate keeps the plain gate: its modes follow pitch, and timing never does.
// Bell and Bow sound at their defaults when absent; the once-a-turn figures
// (tilt, wave, terraces, breath, knot, slope, method) keep the plain gate when absent, so a
// scene saved with View rhythm on those views before they had a figure, and
// Random v1 numbers, sound as before. Choosing View rhythm writes
// figureStart. Bass and Drum voices keep the plain gate (the bass conducts
// the chords). Every voice completes whole turns, so the scene returns
// exactly: every cycle, or for Knot, Slope and Method when each voice has completed a
// whole number of cells, circuits or courses (knotReturn).
export const figureDefaults={bell:30,bow:60,tilt:0,wave:0,terraces:0,breath:0}
export const figureStart={tilt:45,wave:45,terraces:45,breath:90,knot:3,slope:5,share:1,method:1}
export const knotRatios=[2,3,4,5] as const
function melodic(s:Score,i:number){const r=s.layers[i]?.role;return r!=='Bass'&&r!=='Drum'}
function viewMarkers(s:Score,i:number){
  if(!melodic(s,i))return [0]
  const f=s.figure
  switch(s.view??'Orbits'){
    case 'Pendulums':return [(f?.bell??figureDefaults.bell)/3.6]
    case 'Strings':return [speedRank(s,i)*(f?.bow??figureDefaults.bow)/3.6]
    case 'Orbits':return [speedRank(s,i)*(f?.tilt??0)/3.6]
    case 'Ripples':return [Math.sqrt(speedRank(s,i))*(f?.wave??0)/3.6]
    case 'Cascade':return [terraceOf(s,i)*(f?.terraces??0)/3.6]
    case 'Spokes':return [(f?.breath??0)/3.6]
    case 'Lissajous':{const a=knotOf(s);return a?Array.from({length:a},(_,j)=>j*100/a):[0]}
    case 'Ringing':{const n=bellOf(s,i)?.n;return n?Array.from({length:n},(_,j)=>j*100/(n+1)):[0]}
  }
  return [0]
}
// Knot: the figure ratio's a (2 to 5) under View rhythm on Lissajous, else 0.
export function knotOf(s:Score){
  const a=s.trigger==='View'&&(s.view??'Orbits')==='Lissajous'?s.figure?.knot:undefined
  return a&&a>=2?Math.round(a):0
}
// Billiards. A family of slopes shares one sum p + q, stored as figure.slope, so its balls all
// cross their tables in the same number of turns. The first names the family.
export const slopeFamilies:Record<number,[number,number][]>={5:[[2,3]],7:[[3,4],[2,5]],8:[[3,5]],9:[[4,5],[2,7]]}
// The family playing under View rhythm on Billiards, else 1 (the plain gate).
function slopeSum(s:Score){return s.trigger==='View'&&s.view==='Billiards'?s.figure?.slope??1:1}
// Voice i's slope p:q, bounces off the sides against the ends. Neighbours in a group mirror each
// other (p:q, then q:p), then take the family's next slope. On the plain gate a melody ball runs
// at 1:q and a Bass or Drum ball at 1:1 or 1:2: such a ball meets a cushion once every turn.
export function slopeOf(s:Score,i:number):[number,number]{
  if(!melodic(s,i))return [1,1+s.layers.slice(0,i).filter((_,j)=>!melodic(s,j)).length%2]
  const j=groupVoices(s,i).indexOf(i),list=slopeFamilies[slopeSum(s)]??[[1,3],[1,4],[1,5]]
  const [p,q]=list[(j>>1)%list.length]
  return j%2?[q,p]:[p,q]
}
// Where a ball strikes, in turns from its corner over one traverse of p + q − 1 turns: at every
// p-th and every q-th of it, once where they agree. Undefined off View rhythm's Slope.
const ballMemo=new WeakMap<Score,{layers:Score['layers'];count:number;at:(number[]|undefined)[]}>()
function ballPlaces(s:Score,i:number){
  if(slopeSum(s)===1||!melodic(s,i))return undefined
  let memo=ballMemo.get(s)
  if(!memo||memo.layers!==s.layers||memo.count!==s.count)ballMemo.set(s,memo={layers:s.layers,count:s.count,at:[]})
  return memo.at[i]??=traversePlaces(...slopeOf(s,i))
}
export function traversePlaces(p:number,q:number){
  const N=p+q-1,all=[p,q].flatMap(n=>Array.from({length:n},(_,j)=>j*N/n)).sort((a,b)=>a-b)
  return all.filter((v,j)=>!j||v-all[j-1]>1e-9)
}
// The one place in turn k that a Knot voice plays, as a fraction of the turn.
function knotPlace(a:number,k:number){return ((-k%a)+a)%a/a}
// Whether voice i plays one of several places each turn (Knot, Method).
function oneOf(s:Score,i:number){return !!knotOf(s)&&melodic(s,i)||!!bellOf(s,i)}
// Ringing (Method, docs/compositions/ringing.md): change ringing. Melody voices with the same turns
// and starting angle form a band of n bells, numbered from 0 in lane order, and each turn is a
// row: every bell once, evenly, then one rest, so the bell in place j strikes j/(n+1) of the way through.
// - Plain hunt: neighbours swap in pairs, from the first place and from the second by turns. Each bell
//   walks out to the last place and back, and the bells come round after 2n rows (a lead).
// - Plain Bob: the same, but as the first bell leads again the next stays put and the pairs behind it
//   swap, which sends the others on from new places: n − 1 leads, 2n(n − 1) rows.
// Two bells just change places every row, and three have no Plain Bob, so they plain hunt.
// Free-running voices, a voice with no other at its speed, and Bass and Drum voices keep the plain gate.
export const ringMethods=[[1,'Plain hunt'],[2,'Plain Bob']] as [number,string][]
export interface Bell {bell:number;n:number;method:number;rows:number;lead:number}
export function ringBell(bell:number,n:number,method:number):Bell{
  const lead=n>2?2*n:2
  return {bell,n,method,lead,rows:method===2&&n>3?lead*(n-1):lead}
}
// A bell's place, 0 to n − 1, in row k of its method (row 0 is rounds, each bell in its own place).
export function bellPlace({bell,n,method,rows,lead}:Bell,k:number){
  k=(k%rows+rows)%rows
  let from=bell
  // Plain Bob: at each lead's end every bell but the first moves one on round 1, 3, 5 … 4, 2.
  if(method===2&&n>3&&bell){
    const odd=n>>1,m=((bell%2?bell>>1:n-1-bell/2)+Math.floor(k/lead))%(n-1)
    from=m<odd?2*m+1:2*(n-1-m)
  }
  if(n===2)return (from+k)%2
  // A hunting bell goes round 2n stations, out and back.
  const at=((from%2?2*n-1-from:from)+k%lead)%lead
  return at<n?at:2*n-1-at
}
const bandMemo=new WeakMap<Score,{layers:Score['layers'];count:number;method:number;bells:(Bell|undefined)[]}>()
// Voice i's bell under Method, or undefined where it keeps the plain gate.
export function bellOf(s:Score,i:number):Bell|undefined{
  const method=s.trigger==='View'&&s.view==='Ringing'?s.figure?.method:undefined
  return method?ringBand(s,method)[i]:undefined
}
// Every voice's bell if the scene rang a method.
export function ringBand(s:Score,method:number){
  const memo=bandMemo.get(s)
  if(memo&&memo.layers===s.layers&&memo.count===s.count&&memo.method===method)return memo.bells
  const bands=new Map<string,number[]>(),bells:(Bell|undefined)[]=[]
  for(let i=0;i<s.count;i++)if(melodic(s,i)&&!freeRunning(s.layers[i])){
    const key=turns(s,i)+':'+startTurn(s,i);bands.set(key,[...bands.get(key)??[],i])
  }
  for(const band of bands.values())if(band.length>1)band.forEach((i,j)=>{bells[i]=ringBell(j,band.length,method)})
  bandMemo.set(s,{layers:s.layers,count:s.count,method,bells})
  return bells
}
function ringing(s:Score){return s.view==='Ringing'&&Array.from({length:s.count},(_,i)=>i).some(i=>bellOf(s,i))}
// Rows from one lead to the next for two bells of one band, else 1.
function ringLead(s:Score,i:number,j:number){
  const a=bellOf(s,i)
  return a&&bellOf(s,j)&&turns(s,i)===turns(s,j)&&startTurn(s,i)===startTurn(s,j)?a.lead:1
}
// Farey (Voices per fraction): a voice with t turns a cycle strikes at fractions k/t of it. In lowest
// terms p/q, the voices whose turns q divides all meet there, and only the `share` slowest of them play
// it: at 1 each fraction sounds once and, with voices on 1 to N turns, voice n plays φ(n) times a
// cycle, at k/n with k and n coprime. Equal speeds play together. The pattern chooses which strikes
// sound, never when, so quantize, swing and Glide move them as at Play point (a Glide's first cycle
// already takes the turns of the ones after it), and it repeats every cycle. Starting angles count: only
// voices that strike at the same moment share it. A voice that would be left with nothing keeps every
// turn, as do free-running voices, which never meet exactly, and Bass and Drum voices, which conduct.
// Mute, level and steps never change who plays what.
export function startTurn(s:Score,i:number){return s.settle?0:s.layers[i].phase/360}
// Whether a voice with t turns a cycle, starting o of a turn on, strikes x of the way through it.
export function strikesAt(t:number,o:number,x:number){const n=t*x+o;return Math.abs(n-Math.round(n))<1e-6}
export function sharesTurn(s:Score,i:number,k:number){
  const share=s.trigger==='View'&&s.view==='Farey'?s.figure?.share:undefined
  const takes=(j:number)=>melodic(s,j)&&!freeRunning(s.layers[j])
  if(!share||!takes(i))return true
  const t=turns(s,i),o=startTurn(s,i),slower:[number,number][]=[]
  for(let j=0;j<s.count;j++)if(takes(j)&&turns(s,j)<t)slower.push([turns(s,j),startTurn(s,j)])
  const plays=(n:number)=>slower.filter(([v,p])=>strikesAt(v,p,(n-o)/t)).length<share
  if(plays(k%t))return true
  for(let n=1;n<=t;n++)if(plays(n))return false
  return true
}
// Whether View rhythm moves any strike off the plain gate.
function figured(s:Score){
  if(s.trigger!=='View')return false
  const f=s.figure
  switch(s.view??'Orbits'){
    case 'Pendulums':case 'Strings':return true
    case 'Orbits':return !!f?.tilt
    case 'Ripples':return !!f?.wave
    case 'Cascade':return !!f?.terraces
    case 'Spokes':return !!f?.breath
    case 'Lissajous':return !!knotOf(s)
    case 'Billiards':return slopeSum(s)>1
    case 'Ringing':return ringing(s)
  }
  return false
}
// Strike points a turn under each figure: where the voice may strike in turn k.
export function turnPlaces(s:Score,i:number,k:number){
  const a=knotOf(s),ball=ballPlaces(s,i),bell=bellOf(s,i)
  if(bell)return [bellPlace(bell,k)/(bell.n+1)]
  if(ball){const t=(k%ball.length+ball.length)%ball.length;return ball.filter(v=>Math.floor(v+1e-9)===t).map(v=>Math.max(0,v-t))}
  return a&&melodic(s,i)?[knotPlace(a,k)]:targetTurns(s,i)
}
// The melody voices that share voice i's group: its ladder group (hidden
// lanes included, as in ladderRank, so a lower count or Density never moves
// a strike), else the shown voices of its copy of the voice ladder, or all
// shown melody voices, as in sweepRank (a lower count re-ranks them).
function groupVoices(s:Score,i:number){
  const melody=(j:number)=>!!s.layers[j]&&s.layers[j].role!=='Bass'&&s.layers[j].role!=='Drum'
  const groups=s.cleanLadder?s.ladderGroups:undefined,out:number[]=[]
  if(groups?.length){
    const {group,index}=laneGroup(groups,i),from=i-index
    const end=Math.min(s.layers.length,group===groups.length-1?Math.max(s.count,from+groups[group].size):from+groups[group].size)
    for(let j=from;j<end;j++)if(melody(j))out.push(j)
    return out
  }
  const copy=ladderLane(s,i).group
  for(let j=0;j<s.count;j++)if(melody(j)&&ladderLane(s,j).group===copy)out.push(j)
  return out
}
// 0 for the fastest voice of its group (turns a cycle), 1 for the slowest;
// equal turns share a rank. Timing never reads lanes, pitch or layout.
// Remembered per score and layers, since quantize reads it on every phase.
const rankMemo=new WeakMap<Score,{layers:Score['layers'];count:number;ranks:number[]}>()
export function speedRank(s:Score,i:number){
  let memo=rankMemo.get(s)
  if(!memo||memo.layers!==s.layers||memo.count!==s.count)rankMemo.set(s,memo={layers:s.layers,count:s.count,ranks:[]})
  if(memo.ranks[i]!==undefined)return memo.ranks[i]
  let fast=-Infinity,slow=Infinity
  for(const j of groupVoices(s,i)){const t=turns(s,j);fast=Math.max(fast,t);slow=Math.min(slow,t)}
  return memo.ranks[i]=fast>slow?Math.min(1,Math.max(0,(fast-turns(s,i))/(fast-slow))):0
}
// Terraces: voice i's melody group as a fraction, 0 for the first group to 1
// for the last. Ladder groups count hidden lanes (as groupVoices does), so a
// lower count never moves a strike; groups of Bass or Drum lanes only take no
// terrace. Without a ladder the copies of the voice ladder are the groups.
const terraceMemo=new WeakMap<Score,{layers:Score['layers'];count:number;at:number[]}>()
function terraceOf(s:Score,i:number){
  let memo=terraceMemo.get(s)
  if(!memo||memo.layers!==s.layers||memo.count!==s.count)terraceMemo.set(s,memo={layers:s.layers,count:s.count,at:[]})
  if(memo.at[i]!==undefined)return memo.at[i]
  const groups=s.cleanLadder?s.ladderGroups:undefined
  let mine=0,last=0
  if(groups?.length){
    let from=0,n=0
    const lane=laneGroup(groups,i).group
    for(let g=0;g<groups.length;g++){
      const end=Math.min(s.layers.length,g===groups.length-1?Math.max(s.count,from+groups[g].size):from+groups[g].size)
      let tune=false
      for(let j=from;j<end;j++)if(melodic(s,j))tune=true
      if(tune){if(g===lane)mine=n;n++}
      from+=groups[g].size
    }
    last=n-1
  }else{
    mine=ladderLane(s,i).group
    for(let j=0;j<s.count;j++)if(melodic(s,j))last=Math.max(last,ladderLane(s,j).group)
  }
  return memo.at[i]=last>0?Math.min(1,mine/last):0
}

// Points per turn and Rotate points (Strike points): n points evenly spaced
// round a turn, turned by a rotation in degrees of a turn (0° is the play
// point). They are written as Custom points (trigger 'Custom' with shared
// markers in percent of a turn), so timing, drawing and audio read the list
// they always read, every voice (bass included) completes whole turns, and
// the scene returns exactly. The first marker is the rotated point, so the
// rotation reads back from it; the list is not sorted. One point at 0°
// without Point motion is Play point itself (the same strikes, tested).
export const pointCounts=[1,2,3,4] as const
function swingView(s:Score){return s.view==='Pendulums'||s.view==='Strings'}
export function evenPoints(n:number,degrees:number){
  return Array.from({length:n},(_,k)=>Math.round(((degrees/360+k/n)%1+1)%1*1e8)/1e6%100)
}
// The points the presets start from: the Custom list, a view's Follow geometry
// targets, or the play point for every other trigger.
export function pointsNow(s:Score){
  if(s.trigger==='Custom')return s.markers??[0]
  return s.trigger==='Geometry'?[...markerPositions(s,0)]:[0]
}
// Which preset the scene shows: count 1 to 4 for evenly spaced Custom points
// (or Play point), else null; degrees from the first point.
export function pointLayout(s:Score):{count:number|null;degrees:number}{
  if(!s.trigger||s.trigger==='Top')return {count:1,degrees:0}
  const m=pointsNow(s),degrees=m.length?Math.round((m[0]*3.6%360+360)%360*1e4)/1e4%360:0
  if(s.trigger!=='Custom')return {count:null,degrees}
  if(!m.length||m.length>4||s.layers.some((l,i)=>i<s.count&&l.markers))return {count:null,degrees}
  const sorted=[...m].sort((a,b)=>a-b),gap=100/m.length
  const even=sorted.every((v,j)=>Math.abs((sorted[j+1]??sorted[0]+100)-v-gap)<1e-4)
  return {count:even?m.length:null,degrees}
}
const plainLayers=(s:Score)=>s.layers.some(l=>l.markers)?s.layers.map(l=>l.markers?{...l,markers:undefined}:l):s.layers
// Choose n points for every voice (voice overrides are cleared), keeping the
// rotation. A swing passes a point and its opposite at the same place when
// they sit on the centre, so two points there become its two ends (90°).
export function withPoints(s:Score,n:number):Partial<Score>{
  let degrees=pointLayout(s).degrees
  if(n===2&&swingView(s)&&Math.abs(Math.sin(degrees*Math.PI/180))<1e-9)degrees=90
  const layers=plainLayers(s)
  if(n===1&&!degrees&&!s.sweep)return {trigger:'Top',layers}
  return {trigger:'Custom',markers:evenPoints(n,degrees),layers}
}
// Turn every point (shared and per voice) so the first sits at degrees.
// Follow geometry's targets start the turn where they sit.
// Back at a single point on 0° without Point motion it is Play point again.
export function rotatePoints(s:Score,degrees:number):Partial<Score>{
  const now=pointsNow(s)
  if(!now.length)return {}
  const delta=degrees/3.6-now[0],turn=(m:number[])=>m.map(v=>Math.round(((v+delta)%100+100)%100*1e6)/1e6%100)
  const markers=turn(now),overrides=s.trigger==='Custom'&&s.layers.some(l=>l.markers)
  // Overrides left from an earlier Custom choice would wake unturned: they go.
  const stale=s.trigger!=='Custom'&&s.layers.some(l=>l.markers)?{layers:plainLayers(s)}:{}
  if(markers.length===1&&!markers[0]&&!s.sweep&&!overrides)return {trigger:'Top',...stale}
  return {trigger:'Custom',markers,...overrides?{layers:s.layers.map(l=>l.markers?{...l,markers:turn(l.markers)}:l)}:stale}
}
// Strikes a second over every voice, read from crossings over one whole cycle
// after Glide's first (exact, reunion included once), or a shorter window when
// a cycle holds more than about 100 000 turns to search. Under Unfold, with every part playing.
export function strikeRate(s:Score){
  if(s.unfold)s={...s,unfold:undefined}
  const spb=60/playbackBpm(s),B=cycleBeats(s),from=s.settle?B:0
  let work=0
  for(let i=0;i<s.count;i++)work+=turns(s,i)
  if(s.trigger==='Angle')work*=s.count
  const span=B*Math.min(1,1e5/Math.max(1,work))
  return crossings(s,from,from+span).length/(span*spb)
}

export function sweepRate(s:Score){
  return s.trigger==='Custom'?(s.sweep??0)/cycleBeats(s):0
}
export function retraces(s:Score){
  return s.view==='Pendulums'||s.view==='Strings'||s.view==='Cascade'||s.view==='Spokes'
}
// Where a retraced path meets a marker m the second time, at fold − m: a swing
// (sin 2πp) passes m and 1/2 − m; a drop and a spoke (in and out along
// cos 2πp) pass m and 1 − m, so the play point (0) is one strike a turn at
// the drop's top and the spoke's rim.
function foldAt(s:Score){return s.view==='Cascade'||s.view==='Spokes'?1:.5}
// Whether a strike point is met on both passes. View rhythm's Terraces and
// Breath are once a turn: a drop strikes its terrace falling, a spoke its
// point on the way in, so they keep Play point's density.
function folds(s:Score){return retraces(s)&&!(s.trigger==='View'&&(s.view==='Cascade'||s.view==='Spokes'))}
export function targetTurns(s:Score,i:number){
  if(s.trigger==='Angle')return []
  if(s.trigger==='Intersection')return pathMarkers(s,i)
  return markerPositions(s,i).map(v=>v/100)
}
function markerHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  const sweep=sweepRate(s)
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    const fold=folds(s)
    let left=from
    while(left<to){
      const p=phase(s,i,left)
      const k=Math.floor(p+1e-9)
      const right=Math.min(to,strikeBeat(s,i,k+1))
      if(right<=left)break
      if(playsStep(s,i,k)){
        const q=phase(s,i,right)
        const times:number[]=[]
        // A pendulum's position is sin(2πp). It reaches a marker at m
        // on both p=m and p=1/2-m. A moving marker can overtake the bob.
        function solve(offset:number,velocity:number){
          const start=p+velocity*left-offset
          const end=q+velocity*right-offset
          if(Math.abs(end-start)<1e-12)return
          const sign=end>start?1:-1
          for(let n=Math.ceil(sign*start-1e-9);n<sign*end-1e-9;n++){
            const t=left+Math.max(0,(sign*n-start)/(end-start))*(right-left)
            // Both solutions describe the same strike at a reversal.
            if(!times.some(other=>Math.abs(other-t)<1e-8))times.push(t)
          }
        }
        for(const mark of turnPlaces(s,i,k)){
          solve(mark,sweep)
          if(fold)solve(foldAt(s)-mark,-sweep)
        }
        for(const beat of times)hits.push({i,k,beat})
      }
      left=right
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}

// Changes chord (Layer.changesChord; chordWindow in score.ts): where in a turn
// voice i strikes, as sorted fractions of a turn, each place once: its
// trigger's points and, on a retraced path, their second passes. Angular
// coincidence has no fixed place, so it uses the play point; moving points
// (Point motion) use where they start, and a bell its row's start. Steps, rests and muting never move
// them, so the harmony keeps its place whatever sounds.
export function turnPoints(s:Score,i:number){
  const marks=bellOf(s,i)?[0]:targetTurns(s,i),fold=foldAt(s)
  const all=(marks.length?marks:[0]).flatMap(m=>folds(s)?[m,fold-m]:[m]).map(m=>{const r=m-Math.floor(m);return r>1-1e-9?0:r}).sort((a,b)=>a-b)
  return all.filter((m,j)=>!j||m-all[j-1]>1e-9)
}
// The transport beat at which voice i reaches phase p (whole turns plus a
// fraction), as its strikes do: Glide, quantize, swing and microtiming included.
export function turnBeat(s:Score,i:number,p:number){return beatAt(s,i,p)}
