import {cycleBeats} from '../engine/rhythm.ts'
import {playbackBpm,timeLabel,type Score} from '../engine/score.ts'
import {partsNamed,unfoldLengths,unfoldMarks,unfoldPlan,unfoldShapes,unfoldStarts,type Unfold} from '../engine/unfold.ts'
import {Hint} from './Hint.tsx'

// Rhythm → Over time: Unfold and its length (engine/unfold.ts). Loaded on first use (parts.tsx).
const clock=(s:Score,beats:number)=>timeLabel(beats*60/playbackBpm(s))
// A first length: four minutes or more.
export function unfoldCycles(s:Score){return unfoldLengths.find(n=>n*cycleBeats(s)*60/playbackBpm(s)>=240-1e-6)??16}
// The whole journey in words.
export function unfoldText(s:Score){
  const p=unfoldPlan(s)
  if(!p)return s.ensemble?'Only one group plays here, so none is left to join.':'Too few voices play here to unfold.'
  const joins=unfoldMarks(s,p.origin,p.origin+p.length*(1-1e-9)).filter(m=>m.joins),K=p.units.length-1,first=p.units[0].length
  const list=joins.map(m=>m.parts+' at '+clock(s,m.beat-p.origin))
  return partsNamed(s,first)+(first===1?' begins':' begin')+' softly. '+
    (joins.length>4?partsNamed(s,joins.reduce((n,m)=>n+m.parts,0))+' join between '+clock(s,joins[0].beat-p.origin)+' and '+clock(s,p.enter[K])
      :'Then '+(list.length>1?list.slice(0,-1).join(', ')+' and '+list.at(-1)+' join':list[0]+(joins[0].parts===1?' joins':' join')))+
    '. All play until '+clock(s,p.leave[K])+', then they leave in reverse, and it comes round every '+clock(s,p.length)+'.'
}
export function UnfoldOptions({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const u=s.unfold,unit=s.ensemble&&!s.ensemble.parting?'lap':'cycle'
  return <>
    <label>Unfold<Hint name="Unfold"/><select value={u?.shape??'Off'} onChange={e=>{
      const shape=e.target.value as Unfold['shape']|'Off'
      change({unfold:shape==='Off'?undefined:{...u,shape,cycles:u?.cycles??unfoldCycles(s)}})
    }}>
      <option value="Off">Off · everything plays throughout</option>
      {unfoldShapes.map(v=><option key={v} value={v}>{v+' · '+{'Grow':'join, stay, leave','Grow and settle':'join soon, leave slowly','One by one':'a '+(s.ensemble?'group':'voice')+' at a time'}[v]}</option>)}
    </select></label>
    {u&&<label>Unfold length<Hint name="Unfold length"/><select value={u.cycles} onChange={e=>change({unfold:{...u,cycles:+e.target.value}})}>
      {unfoldLengths.map(n=><option key={n} value={n}>{n+' '+unit+(n>1?'s':'')+' · '+clock(s,n*cycleBeats(s))}</option>)}
    </select></label>}
    {u&&<label>Begins with<Hint name="Begins with"/><select value={u.begins??'A few'} onChange={e=>{
      const {begins:_,...rest}=u,begins=e.target.value as typeof unfoldStarts[number]
      change({unfold:begins==='A few'?rest:{...rest,begins}})
    }}>
      {unfoldStarts.map(v=><option key={v} value={v}>{v+{'A few':s.ensemble?' groups':' low voices','A third':s.ensemble?' of the groups':' of the voices',Half:s.ensemble?' of the groups':' of the voices'}[v]}</option>)}
    </select></label>}
    <p>{u?unfoldText(s):'Begin with '+(s.ensemble?'a group or two':'a few low voices')+', let the others join as chords change and voices meet, then thin out again.'}</p>
  </>
}
