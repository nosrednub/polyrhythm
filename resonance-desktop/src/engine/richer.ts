// Richer and Simpler (Feel): levels of complexity. Each Richer step adds one related layer to the open
// scene, in an order that depends on its arrangement and view; Simpler takes the last one away again,
// keeping every other edit, so Richer then Simpler is the same scene. Loaded on first use (parts.tsx).
//
// Individual voices gain a group of their own after the shown voices: whole-number turns that carry on
// the scene's own run, the fastest lowest, on notes no other voice of the group plays. A step is only
// offered where it holds what the scene already is: every voice there keeps its notes and strikes, the
// scene comes round as before, and it stays under the calm bar's strikes a second. Each view adds a rule:
// - Billiards: whole circuits. Ringing: a second band, whose rows end inside the cycle.
// - Farey: only faster voices, as a slower one would take strikes from the others.
// - Epicycles: arms at the tip that keep the figure's symmetry. Orrery: the outermost planet stays.
// The other arrangements raise their own counts: notes and copies, canons and rings, pens, voices.
import {chordLength,chordAt,defaultLayer,maxVoices,note,playbackBpm,type Instrument,type Layer,type LadderGroup,type Level,type Score} from './score.ts'
import {bellOf,cycleBeats,figureReturn,freeRunning,maxTurns,ringBell,strikeAfter,strikeRate,turns} from './rhythm.ts'
import {motifDegree,population,type Ensemble} from './ensemble.ts'
import {maxRings,maxRingTurns} from './iris.ts'
import {maxPens} from './pendulum.ts'
import {maxPieceVoices} from './piece.ts'
import {analyze,calm} from './musicality.ts'
import {validateScore} from './library.ts'
import {laneChain} from '../visualizers/lanes.ts'

export interface Step {patch:Partial<Score>;what:string}
const words='no one two three four five six seven eight nine ten eleven twelve'.split(' ')
const kindOf=(s:Score):Level['of']=>s.piece?'piece':s.conversation?'conversation':s.harmonograph?'harmonograph':s.ensemble?'ensemble':'voices'
const melodic=(l:Layer)=>l.role!=='Bass'&&l.role!=='Drum'
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a
// Strikes a second a step may reach: under the calm bar's mean, so the busiest moments keep to it
// too. A scene already past that has room only for a very slow layer.
const busiest=(now:number)=>Math.min(calm.perSecondMean-.01,Math.max(2.7,now+.12))
// The calm bar itself (musicality.ts), read as the scene would play: no check may start to miss.
const missed=new WeakMap<Score,string[]>()
function misses(s:Score){
  let m=missed.get(s)
  if(!m)missed.set(s,m=analyze(s).checks.filter(c=>!c.pass).map(c=>c.id))
  return m
}
const staysCalm=(s:Score,next:Score)=>{const known=misses(s);return misses(next).every(id=>known.includes(id))}
const total=(groups:LadderGroup[])=>groups.reduce((n,g)=>n+g.size,0)
const seconds=(s:Score)=>cycleBeats(s)*60/playbackBpm(s)

// The home notes of voice i in every chord, without Chaos, Melodic motion or Unfold.
function chordBeats(s:Score){
  const len=chordLength(s)
  return Array.from({length:s.progression?.length||1},(_,k)=>Number.isFinite(len)?(k+.5)*len:0)
}
function notesOf(s:Score,i:number,beats:number[]){
  const still:Score={...s,mode:'Fixed',chaos:0,unfold:undefined}
  return beats.map(b=>note(still,i,0,b).midi)
}

// ---------------------------------------------------------------- individual voices
type Part='high'|'middle'|'low'
const sounds:Record<Part,Instrument[]>={high:['Celesta','Glass Bell','Kalimba','Vibraphone'],middle:['Harp','Vibraphone','Felt Piano','Kalimba'],low:['Warm Bass','Low Strings']}
const floors:Record<Part,number[]>={high:[76,72,69,67,64,79],middle:[52,55,59,62],low:[28]}
const share:Record<Part,number>={high:.5,middle:.4,low:0}


function chain(s:Score){return s.view==='Epicycles'||s.orrery?.weave==='With the outermost'?laneChain(s):undefined}
// Signed turns of an Epicycles chain are all alike to one modulus: the figure's symmetry.
function symmetry(s:Score){
  const sign=(j:number)=>s.armSpin&&j%2?-1:1,rates=laneChain(s).map((i,j)=>sign(j)*turns(s,i))
  return {sign,first:rates[0],fold:Math.abs(rates.reduce((m,r)=>gcd(m,r-rates[0]),0))}
}
// Runs of n whole-number turns for a new group, fastest first, the most fitting ones first.
function runs(s:Score,part:Part,n:number,room:number):number[][]{
  const voices=s.layers.slice(0,s.count),mine=voices.flatMap((l,i)=>melodic(l)?[turns(s,i)]:[]),all=voices.map((_,i)=>turns(s,i))
  const top=Math.max(...mine),unit=new Set(mine).size>1?mine.reduce(gcd):1,most=maxTurns(s),out:{run:number[];score:number}[]=[]
  const now=mine.reduce((a,b)=>a+b,0),target=Math.min(room*seconds(s),Math.max(n,now*share[part]))
  // A run near the wanted pace, on turns no voice has yet, and soon heard. Under a sweep order without
  // voice groups only a slower voice takes a higher note and leaves the others theirs.
  const climbs=s.sweepOrder&&!(s.cleanLadder&&s.ladderGroups?.length),low=Math.min(...mine)
  const rank=(run:number[])=>climbs&&run[0]>=low||out.push({run,score:3*run.filter(t=>all.includes(t)).length/n+
    Math.abs(Math.log2(run.reduce((a,b)=>a+b,0)/target))+.7*Math.max(0,Math.log2(seconds(s)/run[n-1]/30))})
  const bell=voices.findIndex((_,i)=>bellOf(s,i)?.method)
  if(bell>=0){
    const {method}=bellOf(s,bell)!,{rows}=ringBell(0,n,method)
    for(let t=rows;t<top*2;t+=rows)if(!mine.includes(t))rank(Array(n).fill(t))
  }else if(s.view==='Epicycles'){
    const {sign,first,fold}=symmetry(s),from=s.count
    for(let hi=n;hi<=2*top+2*n;hi++){
      const run:number[]=[]
      for(let t=hi;t>0&&run.length<n;t--)if(!fold||(sign(from+run.length)*t-first)%fold===0)run.push(t)
      if(run.length===n&&run[0]===hi)rank(run)
    }
  }else{
    const farey=s.trigger==='View'&&s.view==='Farey'&&s.figure?.share,lowest=farey?top/unit+1:1
    for(let lo=lowest;lo<=2*top/unit+1;lo++)rank(Array.from({length:n},(_,j)=>(lo+n-1-j)*unit))
  }
  const fits=(run:number[])=>run[0]<=most&&(s.figure?.share||run.reduce((a,b)=>a+b,0)<=room*seconds(s)+1e-6)
  return out.filter(o=>fits(o.run)).sort((a,b)=>a.score-b.score).slice(0,8).map(o=>o.run)
}
// The scene with a group of voices added after the shown ones; hidden voices move up to make room.
function withGroup(s:Score,layers:Layer[],group:LadderGroup|undefined,level:Level):Score{
  return {...s,count:s.count+layers.length,layers:[...s.layers.slice(0,s.count),...layers,...s.layers.slice(s.count)],
    ...group?{ladderGroups:[...s.ladderGroups!,group]}:{},levels:[...s.levels??[],level]}
}
// Whether the scene comes round as before, and calmly: the same whatever notes the new voices take.
const paced=(s:Score,next:Score)=>(figureReturn(s,0)??0).toFixed(6)===(figureReturn(next,0)??0).toFixed(6)&&strikeRate(next)<=busiest(strikeRate(s))
// Whether the scene there is untouched and the new voices are its equals: distinct notes, in range, rising.
function holds(s:Score,next:Score,beats:number[],grouped:boolean){
  const same=(a:number[],b:number[])=>a.every((x,j)=>x===b[j]),old=chain(s),now=old&&chain(next)
  if(old&&(s.view==='Epicycles'?!same(old,now!):old.at(-1)!==now!.at(-1)))return false
  const before=Array.from({length:s.count},(_,i)=>notesOf(s,i,beats))
  if(before.some((v,i)=>!same(v,notesOf(next,i,beats))))return false
  const added=Array.from({length:next.count-s.count},(_,j)=>notesOf(next,s.count+j,beats))
  if(!melodic(next.layers[s.count]))return true
  // Never a double: the same note on the same turns as a voice there.
  if(added.some((v,j)=>before.some((w,i)=>w[0]===v[0]&&turns(s,i)===turns(next,s.count+j))))return false
  // A figure can give a slower voice an earlier first strike: the run would not climb.
  if(s.trigger==='View'&&s.view!=='Ringing'&&added.some((_,j)=>j>0&&strikeAfter(next,s.count+j,1e-6)<strikeAfter(next,s.count+j-1,1e-6)))return false
  return beats.every((_,b)=>{
    const line=added.map(v=>v[b]),others=grouped?[]:before.filter((_,i)=>melodic(s.layers[i])).map(v=>v[b])
    return line.every((m,j)=>m>=40&&m<=96&&!others.includes(m)&&(!j||m>line[j-1]+1))
  })
}
type Search=Generator<undefined,Step|undefined>
function* addVoices(s:Score,part:Part,most:number):Search{
  const grouped=!!s.cleanLadder&&!!s.ladderGroups?.length,shaped=!!s.melodyShape&&s.melodyShape!=='As composed'
  const shown=s.layers.slice(0,s.count),beats=chordBeats(s),room=busiest(strikeRate(s))-strikeRate(s),id=1+Math.max(0,...(s.levels??[]).map(l=>l.id??0))
  const used=shown.filter(melodic).map(l=>l.sound==='Inherit'?s.sound:l.sound),pick=sounds[part].find(v=>!used.includes(v))??sounds[part][0]
  const fits=(n:number)=>s.count+n<=most&&s.layers.length+n<=maxVoices
  const layer=(j:number,own:Partial<Layer>):Layer=>({...defaultLayer(s.count+j),degree:0,sound:pick,level:id,...own})
  if(part==='low'){
    // The chord's bass once a chord, and its octave twice: outside every ladder, so nothing moves.
    if(!fits(2)||shown.some(l=>l.role==='Bass'))return
    const whole=shown.reduce((g,_,i)=>gcd(g,turns(s,i)),0),chords=Math.max(1,Math.floor(seconds(s)/Math.max(calm.chordMin,chordLength(s)*60/playbackBpm(s))+1e-6))
    const slow=Math.max(1,chords>=whole?chords-chords%whole:1),base=chordAt(s,0).bass
    const what='a slow bass and its octave',lift=base<33?12:0
    const layers=[slow,2*slow].map((t,j)=>layer(j,{turns:t,role:'Bass',bassNote:'Chord root',bassInterval:lift+12*j,volume:j?44:58,pan:0,sound:j?'Low Strings':'Warm Bass'}))
    const next=withGroup(s,layers,grouped?{size:2,floor:28,top:59,kind:'spread',level:id}:undefined,{of:'voices',id,what})
    yield
    return paced(s,next)&&holds(s,next,beats,grouped)&&staysCalm(s,next)?stepTo(next,what):undefined
  }
  const loud=shown.filter(melodic).map(l=>l.volume),volume=Math.round(Math.max(24,Math.min(60,.8*loud.reduce((a,b)=>a+b,0)/loud.length)))
  const heard=new Set(shown.flatMap((l,i)=>melodic(l)?notesOf(s,i,beats.slice(0,1)):[]))
  let tries=9
  for(const n of [5,4,3,2]){
    if(!fits(n)||tries<=0)continue
    const what=words[n]+' '+(part==='high'||!grouped?'high':'middle')+' notes on '+pick
    for(const run of runs(s,part,n,room)){
      const layers=run.map((t,j)=>layer(j,{turns:t,volume:volume-j,pan:Math.round(50*Math.sin((s.count+j)*2.39996))})),options:Score[]=[]
      yield
      if(!paced(s,withGroup(s,layers,grouped?{size:n,floor:48,top:96,kind:'steps'}:undefined,{of:'voices',id,what})))continue
      if(grouped)for(const floor of floors[part]){
        const next=withGroup(s,layers,{size:n,floor,top:96,kind:part==='high'?'steps':'chord',level:id},{of:'voices',id,what})
        if(holds(s,next,beats,true))options.push(next)
      }else{
        const next=withGroup(s,shaped?layers:climbing(s,layers,beats),undefined,{of:'voices',id,what})
        if(holds(s,next,beats,false))options.push(next)
      }
      // The register that brings the most notes the scene does not play yet.
      const fresh=(v:Score)=>Array.from({length:n},(_,j)=>note({...v,chaos:0,unfold:undefined},s.count+j,0,beats[0]).midi).filter(m=>!heard.has(m)).length
      options.sort((a,b)=>fresh(b)-fresh(a))
      for(const next of options.slice(0,2))if(tries-->0){
        yield
        if(staysCalm(s,next))return stepTo(next,what)
      }
    }
  }
}
// Without voice groups or a Melody shape: each new voice takes the next scale degree up that is clear
// of the voices below it in every chord, by its degree and a Pitch shift.
function climbing(s:Score,layers:Layer[],beats:number[]){
  const there=beats.map(b=>s.layers.slice(0,s.count).flatMap((l,i)=>melodic(l)?notesOf(s,i,[b]):[])),beds=beats.map(b=>{const c=chordAt(s,b);return s.progression?.length?[c.bass,...c.pad]:[]})
  let top=there.map(v=>Math.max(62,...v))
  const out:Layer[]=[]
  for(const l of layers){
    let best:{notes:number[];layer:Layer}|undefined
    for(let degree=0;degree<12;degree++)for(let pitch=0;pitch<=12;pitch++){
      const layer={...l,degree,...pitch?{steps:[{pitch}]}:{}},next={...s,count:s.count+out.length+1,layers:[...s.layers.slice(0,s.count),...out,layer]}
      const notes=notesOf(next,next.count-1,beats)
      if(notes.every((m,b)=>m>top[b]+1&&![...there[b],...beds[b]].some(x=>m-x===1||m-x===13))&&(!best||notes[0]<best.notes[0]))best={notes,layer}
    }
    if(!best)return layers
    out.push(best.layer);best.notes.forEach((m,b)=>there[b].push(m));top=best.notes
  }
  return out
}
const stepTo=(next:Score,what:string):Step=>({what,patch:{count:next.count,layers:next.layers,levels:next.levels,...next.ladderGroups?{ladderGroups:next.ladderGroups}:{}}})
// Voices whose timing is not whole turns of one cycle, or that a solo would silence.
const fixed=(s:Score)=>s.trigger==='Angle'||s.trigger==='Intersection'||s.layers.slice(0,s.count).some(l=>freeRunning(l)||l.solo)
function* moreVoices(s:Score,most:number):Search{
  // Voices hidden by Density or Orbital voices come back first.
  const lanes=s.cleanLadder&&s.ladderGroups?.length?Math.min(total(s.ladderGroups),s.layers.length):0
  if(lanes>s.count)return {what:(words[lanes-s.count]??lanes-s.count)+' voices that were resting',patch:{count:lanes,levels:[...s.levels??[],{of:'voices',what:'resting voices',was:{count:s.count}}]}}
  if(s.count<2||fixed(s))return
  const done=(s.levels??[]).filter(l=>l.of==='voices'&&l.id).length,order:Part[]=s.view==='Epicycles'?['high']:['high','low','middle']
  for(let j=0;j<order.length&&done<maxLevels;j++){
    const step=yield* addVoices(s,order[(done+j)%order.length],most)
    if(step)return step
  }
}
export const maxLevels=5

// ---------------------------------------------------------------- the other arrangements
// A step that changes settings of the arrangement keeps what they were.
function raise(s:Score,of:Exclude<Level['of'],'voices'>,patch:Record<string,unknown>,what:string):Step{
  const now=s[of] as unknown as Record<string,unknown>
  return {what,patch:{[of]:{...now,...patch},levels:[...s.levels??[],{of,what,was:Object.fromEntries(Object.keys(patch).map(k=>[k,now[k]??null]))}]}}
}
function* morePattern(s:Score,most:number):Search{
  const p=s.ensemble!,done=(s.levels??[]).filter(l=>l.of==='ensemble').length
  if(p.soloGroup!==undefined)return
  const last=(q:Partial<Ensemble>)=>({...p.slot===p.notes&&q.notes?{slot:q.notes}:{},...p.group===p.groups&&q.groups?{group:q.groups}:{}})
  const degrees=(n:number)=>Array.from({length:n},(_,i)=>motifDegree(p,i,7)+1)
  const options:(()=>[Partial<Ensemble>,string])[]=[
    ()=>[p.copies<2?{copies:2,parting:{lead:'Evenly',by:1,laps:12}}:{copies:p.copies+1},p.copies<2?'a copy of every note that parts and returns':'one more copy of every note'],
    ()=>{
      const n=p.notes+4,own=degrees(p.notes),up=Math.max(...own),down=own[0]>own[own.length-1]
      const motif=p.order==='Custom'?p.motif.length>p.notes?p.motif:down?[4,3,2,1].map(k=>up+k).concat(own):[...own,1+up,2+up,3+up,4+up]:p.motif
      return [{notes:n,...motif===p.motif?{}:{motif}},'four more notes to each phrase']
    },
    ()=>[{groups:p.groups+1},'one more group']]
  // As it is first; then, where that is too many notes, on a lap longer by as much, so the pace stays.
  for(const longer of p.clock==='Timer'?[false]:[false,true])for(let j=0;j<options.length&&done<maxLevels;j++){
    const [change,what]=options[(done+j)%options.length](),lap=Math.round(p.lap*population({...p,...change})/population(p))
    if(longer&&(change.parting||lap>Math.min(3600,1.5*p.lap)))continue
    const step=raise(s,'ensemble',{...change,...last(change),...longer?{lap}:{}},what+(longer?', on a longer lap':'')),next={...s,...step.patch},q=next.ensemble!
    if(q.motif.some(d=>d>28)||population(q)>4*most||strikeRate(next)>busiest(strikeRate(s)))continue
    const beats=chordBeats(s),line=Array.from({length:q.notes},(_,i)=>notesOf(next,i,beats))
    yield
    if(beats.every((_,b)=>{const v=line.map(x=>x[b]);return Math.max(...v)<=96&&Math.min(...v)>=40&&new Set(v).size===v.length})&&staysCalm(s,next))return step
  }
}
// The next step. Listening to a full scene takes a moment, so the search pauses between candidates and
// the panel can let the sound and picture run (Richer.tsx).
export function richer(s:Score,most=maxVoices):Step|undefined{
  const search=richerSearch(s,most)
  for(;;){const at=search.next();if(at.done)return at.value}
}
export function* richerSearch(s:Score,most=maxVoices):Search{
  const c=s.conversation,h=s.harmonograph,p=s.piece
  if(p)return p.path||p.voices>=maxPieceVoices||p.soloPart!==undefined?undefined:raise(s,'piece',{voices:p.voices+1},p.voices?'another variation voice':'a variation voice')
  if(h)return h.pens>=maxPens||h.soloPart!==undefined?undefined:raise(s,'harmonograph',{pens:h.pens+1},'another pen, with two bells of its own')
  if(c){
    if(c.soloPart!==undefined)return
    if(c.canons<4)return raise(s,'conversation',{canons:c.canons+1},'another voice in canon')
    const turn=Array.from({length:maxRingTurns},(_,k)=>k+1).find(t=>t>Math.max(...c.rings)&&!c.rings.includes(t))
    return c.rings.length<maxRings&&turn?raiseIfCalm(s,raise(s,'conversation',{rings:[...c.rings,turn]},'a ring on '+turn+' turns')):undefined
  }
  if(s.ensemble)return yield* morePattern(s,most)
  return yield* moreVoices(s,most)
}
// Why there is no next step, in plain words.
export function full(s:Score){
  const of=kindOf(s),part=(s.piece??s.conversation??s.harmonograph) as {soloPart?:number}|undefined
  if(part?.soloPart!==undefined||s.ensemble?.soloGroup!==undefined||of==='voices'&&s.layers.slice(0,s.count).some(l=>l.solo))return 'Clear solos first, so a new part can be heard.'
  if(s.piece?.path)return 'This piece already plays every written note.'
  if(of==='voices'&&fixed(s))return 'Voices that strike at crossings, at fixed angles or in free time are added in Parts.'
  if((s.levels??[]).filter(l=>l.of===of).length>=maxLevels)return 'All five levels are on.'
  if(of==='piece'||of==='harmonograph'||of==='conversation')return 'Every part this arrangement has is playing.'
  return 'The scene is as busy as it can be and stay calm. Slow it with Pace to make room.'
}
function raiseIfCalm(s:Score,step:Step){
  return staysCalm(s,{...s,...step.patch})?step:undefined
}
// The last level added to this arrangement, taken away again. Edits made since stay.
export function simpler(s:Score):Step|undefined{
  const of=kindOf(s),levels=s.levels??[],at=levels.map(l=>l.of).lastIndexOf(of)
  if(at<0)return
  const level=levels[at],left=levels.filter((_,j)=>j!==at),patch:Partial<Score>={levels:left.length?left:undefined}
  if(level.id){
    patch.layers=s.layers.filter(l=>l.level!==level.id)
    patch.count=Math.max(2,s.count-s.layers.slice(0,s.count).filter(l=>l.level===level.id).length)
    if(s.ladderGroups)patch.ladderGroups=s.ladderGroups.filter(g=>g.level!==level.id)
  }else{
    const back=(o:object)=>Object.fromEntries(Object.entries({...o,...level.was}).filter(([,v])=>v!==null))
    if(of==='voices')Object.assign(patch,level.was)
    else Object.assign(patch,{[of]:back(s[of]!)})
  }
  // A shared scene's record is only as good as what it gives back.
  try{validateScore(JSON.parse(JSON.stringify({...s,...patch})))}catch{return}
  return {patch,what:level.what}
}
