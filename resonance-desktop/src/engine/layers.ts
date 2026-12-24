import {heard,defaultLayer,maxVoices,withVoices,playbackBpm,chordLength,note,laneGroup,type Layer,type LadderGroup,type Score,type Step} from './score.ts'
import {cycleBeats,turns,maxTurns,turnPoints} from './rhythm.ts'

// A voice's note (Parts): what it plays as the scene starts, and the notes its own setting can give it, low
// to high, each with the change that does it: the scale degree, or a Bass voice's interval. A Drum's are
// its degrees. No choices while a Melody shape sets the note.
export function voiceNotes(s:Score,i:number):{now:number;choices:{to:number;layers:Layer[]}[]}{
  const {role}=s.layers[i],bass=role==='Bass'
  const plays=(t:Score)=>role==='Drum'?t.layers[i].degree:heard(t,note(t,i,0).midi,bass)
  const values:Partial<Layer>[]=bass?Array.from({length:37},(_,n)=>({bassInterval:n-24})):Array.from({length:12},(_,degree)=>({degree}))
  const now=plays(s),tried=(j:number)=>values.map(v=>{const layers=s.layers.map((l,k)=>k===j?{...l,...v}:l);return {to:plays({...s,layers}),layers}})
  if(!bass&&role!=='Drum'&&s.melodyShape&&s.melodyShape!=='As composed')return {now,choices:[]}
  let all=tried(i)
  // Under a sweep order the voice plays the note composed for another voice, by speed: that one's degree sets it.
  if(!bass&&s.sweepOrder&&!s.ladder)for(let j=0;j<s.count&&all.every(c=>c.to===now);j++)if(j!==i)all=tried(j)
  // Notes the degree cannot reach, such as below a ladder's top voice: its steps move instead, one step if it has none.
  if(!bass)for(let n=-12;n<=12;n++){
    const steps=(s.layers[i].steps??[{}]).map(step=>({...step,pitch:(step.pitch??0)+n}))
    if(n&&steps.length&&steps.every(step=>Math.abs(step.pitch)<=12)){const layers=s.layers.map((l,k)=>k===i?{...l,steps}:l);all.push({to:plays({...s,layers}),layers})}
  }
  return {now,choices:all.filter((c,k)=>c.to!==now&&all.findIndex(v=>v.to===c.to)===k).sort((a,b)=>a.to-b.to)}
}
export type Edit='Add'|'Duplicate'|'Remove'|'Inward'|'Outward'
// Add and Duplicate reach maxVoices. Duplicate copies the voice exactly; past
// the stored layers it grows the scene the way raising Orbital voices does
// (withVoices), so a clean ladder's voice groups grow with it. Add puts a new
// melody voice after the shown ones (addVoice).
export function editLayers(s:Score,i:number,action:Edit){
  let layers=s.layers.slice()
  let count=s.count,index=i,groups:Pick<Score,'ladderGroups'>={}
  if(action==='Add'){
    if(count>=maxVoices)return
    return addVoice(s,true)
  }else if(action==='Duplicate'){
    if(count>=maxVoices)return
    if(count===layers.length){
      const grown=withVoices(s,count+1)
      layers=grown.layers!.slice()
      if(grown.ladderGroups)groups={ladderGroups:grown.ladderGroups}
    }
    index=i+1
    const source=layers[i]
    layers.splice(index,0,{...structuredClone(source),name:(source.name||'Voice '+(i+1))+' copy'})
    layers.pop()
    count++
  }else if(action==='Remove'){
    if(count<=2)return
    layers.splice(i,1)
    layers.push(defaultLayer(layers.length))
    index=Math.min(i,--count-1)
  }else{
    index+=action==='Inward'?-1:1
    if(index<0||index>=count)return
    ;[layers[i],layers[index]]=[layers[index],layers[i]]
  }
  return {index,layers,count,...groups}
}
// Add (Parts): a new voice after the shown ones that continues the scene as
// raising Orbital voices does (withVoices on the shown voices: the top melody
// voice's sound, level and pattern, and the next turns of the speed run, so
// the whole-number reunion holds). It replaces a hidden stored layer, if any.
// With fresh, it also takes a note no melody voice plays: the next one up
// from the highest, within E2–C7. Each choice is heard through note() at the
// scene's chords, so every pitch path (scale degrees, voice ladders, voice
// groups, sweep order) is judged as it plays (judge). The choices: its scale
// degree; on a clean ladder with every lane in use, a voice group above the
// others (steps from the highest note up to C7) that later Adds extend, or a
// group on the nearest unused clean note; without a ladder or sweep order,
// past what the scale degrees reach, its pattern's Pitch shift. Shown voices
// keep their notes (under a sweep order they trade them by speed), and a
// voice group never shares a note. With no new note left: on a voice ladder
// the plain continuation, else the note in range the fewest voices share
// (never the top or last voice's). A Melody shape sets pitch itself: the
// degree is then chosen as As composed would play it.
export const addCeiling=96,addFloor=40
function addVoice(s:Score,fresh:boolean){
  const count=s.count,shown={...s,layers:s.layers.slice(0,count)}
  const grown=withVoices(shown,count+1),voice=grown.layers![count]
  const layers=s.layers.slice()
  layers[count]=voice
  const plain={index:count,layers,count:count+1,...(grown.ladderGroups?{ladderGroups:grown.ladderGroups}:{})}
  if(!fresh)return plain
  const shaped=!!s.melodyShape&&s.melodyShape!=='As composed'
  const probe=shaped?{...s,melodyShape:undefined}:s
  // Voice-group choices: as Orbital voices grows them, and a group above.
  const options:(LadderGroup[]|undefined)[]=[plain.ladderGroups]
  const own=s.cleanLadder?s.ladderGroups:undefined,total=own?.reduce((a,g)=>a+g.size,0)??0
  if(own?.length&&count>=total&&!shaped){
    const last=own[own.length-1],extra=count+1-total
    if(last.kind==='steps'&&last.above&&!last.copy&&last.size+extra<=30)options.push([...own.slice(0,-1),{...last,size:last.size+extra}])
    else if(extra<=30){
      // Its floor is the highest group's, so a later copy of it sits high.
      const floor=Math.max(addFloor,Math.min(addCeiling,Math.max(...own.filter(g=>!g.copy).map(g=>g.floor))))
      options.push([...own,{size:extra,floor,top:addCeiling,kind:'steps',above:true}])
    }
  }
  const len=chordLength(s),beats=Array.from({length:Math.min(8,s.progression?.length||1)},(_,k)=>isFinite(len)?(k+.5)*len:0)
  const before=beats.map(b=>melody(probe,b))
  let best:{rank:number[];degree:number;groups?:LadderGroup[];steps?:Step[]}|undefined
  // alone: only the new voice can move (a group added after every lane).
  const tryOption=(groups:LadderGroup[]|undefined,degree:number,order:number[],alone=false,steps=voice.steps)=>{
    const next:Score={...probe,count:count+1,layers:layers.map((l,j)=>j===count?{...l,degree,steps}:l),...(groups?{ladderGroups:groups}:{})}
    const after=beats.map((b,w)=>alone?[...before[w],note({...next,chaos:0,mode:'Fixed'},count,0,b).midi]:melody(next,b))
    // A voice group never shares a note within itself (the calm bar): count
    // the chords where the new voice's group would.
    let clash=0
    if(groups&&s.cleanLadder){
      const from=count-laneGroup(groups,count).index,calm={...next,chaos:0,mode:'Fixed' as const}
      for(const b of beats){
        const notes:number[]=[]
        for(let j=from;j<=count;j++)if(next.layers[j].role!=='Bass'&&next.layers[j].role!=='Drum')notes.push(note(calm,j,0,b).midi)
        if(new Set(notes).size<notes.length)clash++
      }
    }
    const rank=judge(before,after,clash,order)
    if(!best||less(rank,best.rank))best={rank,degree,groups,steps}
  }
  // On a clean ladder with voice groups the degree only moves a voice to
  // another lane: groups choose the note.
  const all=[0,1,2,3,4,5,6,7,8,9,10,11],degrees=own?.length?[voice.degree]:[...new Set([voice.degree,...all])]
  options.forEach((groups,o)=>degrees.forEach((degree,d)=>tryOption(groups,degree,[o,d])))
  // Short of a new note in range under every chord, look further.
  const short=()=>-best!.rank[0]<beats.length||best!.rank[1]>0||best!.rank[2]>0||-best!.rank[3]<beats.length
  // On a clean ladder: a group on the nearest unused note (under other
  // chords, the first clean note from it up).
  if(short()&&options.length>1){
    const used=new Set(before[0]),top=Math.max(...before[0])
    const near=[]
    for(let x=addFloor;x<=addCeiling;x++)if(!used.has(x))near.push(x)
    near.sort((a,b)=>Math.abs(a-top)-Math.abs(b-top)||b-a).forEach((x,k)=>
      tryOption([...own!,{size:count+1-total,floor:x,top:addCeiling,kind:'steps'}],voice.degree,[options.length,k],true))
  }
  // Without a ladder or sweep order, past what the twelve scale degrees
  // reach: the voice's pattern Pitch shift moves every step by the same scale
  // steps (a one-step pattern, which plays every strike as before, if it has
  // none). Under a sweep order a voice's shift follows it to whichever
  // degree its speed takes, so it would move old notes there.
  if(short()&&!s.ladder&&!s.sweepOrder&&!shaped)for(let n=1;n<=12;n++)for(const shift of [n,-n]){
    const steps=(voice.steps??[{}]).map(step=>({...step,pitch:(step.pitch??0)+shift}))
    if(steps.every(step=>Math.abs(step.pitch)<=12))all.forEach(degree=>tryOption(plain.ladderGroups,degree,[options.length,n,shift,degree],false,steps))
  }
  // Nothing new left: on a voice ladder, the plain continuation (the copy
  // of a melody wave or rung that raising Orbital voices adds); else the
  // note in range that the fewest voices share.
  if(!best!.rank[3]&&(s.ladder||own?.length))return plain
  const {degree,groups,steps}=best!
  layers[count]={...voice,degree,steps}
  if(!steps)delete layers[count].steps
  return {index:count,layers,count:count+1,...(groups?{ladderGroups:groups}:{})}
}
// The home pitches of the shown melody voices at a beat: no Chaos or Melodic motion.
function melody(s:Score,beat:number){
  const calm={...s,chaos:0,mode:'Fixed' as const},out:number[]=[]
  for(let j=0;j<s.count;j++){const r=s.layers[j].role;if(r!=='Bass'&&r!=='Drum')out.push(note(calm,j,0,beat).midi)}
  return out
}
// Lower is better: every old note kept (most chords); the new voice's group
// sharing no note (clash: chords where it does); the fewest chords where the
// new voice leaves E2–C7; the most where its note is one no melody voice
// plays; the fewest where it repeats the last or the top voice's note (where
// the last Add went; under a sweep order, by speed); how many voices already
// share its notes; new at the first chord; above the old top; nearest above
// it (else nearest below); the earliest option.
function judge(before:number[][],after:number[][],clash:number,order:number[]){
  let kept=0,good=0,out=0,shared=0,again=0,first=false,p=NaN
  before.forEach((old,w)=>{
    const left=after[w].slice()
    let all=true
    for(const x of old){const at=left.indexOf(x);if(at<0)all=false;else left.splice(at,1)}
    const q=left.length===1?left[0]:NaN,inside=q>=addFloor&&q<=addCeiling,ok=inside&&!old.includes(q)
    if(all)kept++
    if(ok)good++
    if(!inside)out++
    else shared+=old.filter(x=>x===q).length
    if(q===old[old.length-1]||q===Math.max(...old))again++
    if(w===0){first=ok;p=q}
  })
  const top=Math.max(...before[0])
  return [-kept,clash,out,-good,again,shared,first?0:1,p>top?0:1,isNaN(p)?Infinity:p>top?p-top:top-p,...order]
}
function less(a:number[],b:number[]){
  for(let k=0;k<a.length;k++)if(a[k]!==b[k])return a[k]<b[k]
  return false
}
// Add bass voice (Parts): a slow Bass voice after the others, on the chord's
// bass note (Chord root), so any scene of individual voices can have a bass
// line under its melody. Every other voice keeps its timing, lane order and note.
// Its turns make one chord per strike last the scene's chord length, at
// least 40 s (the calm bar), where the cycle allows: at most one turn a
// cycle. A whole multiple of the voices' common turns keeps their reunion.
export function addBass(s:Score){
  if(s.count>=maxVoices)return
  const result=addVoice(s,false)
  const {index}=result,layers=result.layers.slice()
  layers[index]={...defaultLayer(index),name:'Bass',role:'Bass',bassNote:'Chord root',bassInterval:0,sound:'Warm Bass',volume:72,pan:0,degree:0,turns:1}
  const next={...s,...result,layers}
  const spb=60/playbackBpm(s),cycle=cycleBeats(s)*spb
  const chord=s.progression?.length?chordLength(s)*spb:60
  const fit=Math.floor(cycle/(turnPoints(next,index).length*Math.max(40,chord))+1e-9)
  let common=0
  for(let j=0;j<s.count;j++)common=divisor(common,turns(s,j))
  const T=Math.max(1,Math.min(maxTurns(s),common>1&&fit>=common?fit-fit%common:fit))
  layers[index]={...layers[index],turns:T}
  // It takes no rung, so voice groups stay as they are, even where the
  // scene grew to hold it.
  return {index,count:result.count,layers}
}
function divisor(a:number,b:number):number{return b?divisor(b,a%b):a}
