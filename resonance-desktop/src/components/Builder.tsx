import {clocks,driftLimit,ensembleDefaults,motions,orders,partingLeads,paths,pointBudget,population,strikeLines,textures,type Ensemble} from '../engine/ensemble.ts'
import {effectiveSpeed,timeLabel,type Score} from '../engine/score.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {RunOptions,chordClock,spanChoice} from './Progression.tsx'
import {Fold} from './Fold.tsx'

export function Builder({score:s,change,tab}:{score:Score;tab:string;change:(patch:Partial<Score>)=>void}){
  const p=s.ensemble
  if(!p)return null
  function patch(values:Partial<Ensemble>){
    const next={...p!,...values}
    if(values.path){next.anchors=undefined;next.anchorGate=undefined}
    if(next.soloGroup!==undefined&&next.soloGroup>=next.groups)next.soloGroup=undefined
    next.slot=Math.min(next.slot,next.notes)
    next.group=Math.min(next.group,next.groups)
    next.copy=Math.min(next.copy,next.copies)
    change({ensemble:next})
  }
  // Copies part: fast drifts and phrases struck as one belong to it, so turning it off brings both back in range.
  function part(lead:string){
    if(lead!=='Off')return patch({parting:{by:1,laps:12,...p!.parting,lead:lead as typeof partingLeads[number]},copies:p!.copies<2?Math.min(3,max(1)):p!.copies})
    const {parting:_,unlocked,...rest}=p!,most=driftLimit({}),within=(d:Pick<Ensemble,'drift'|'noteDrift'>)=>({drift:Math.min(most,d.drift),noteDrift:Math.min(most,d.noteDrift??0)})
    change({ensemble:{...rest,...within(rest),...unlocked?{unlocked:within(unlocked)}:{},...rest.spacing===undefined?{}:{spacing:Math.max(10,rest.spacing)}}})
  }
  function count(key:keyof Ensemble,label:string,max:number,min=1,value=Number(p![key]),set=(n:number)=>patch({[key]:n})){
    return <label>{label}<Hint name={label}/>
      <input aria-label={label} type="number" key={value} min={min} max={max} defaultValue={value}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
        onBlur={e=>{
          const next=Math.round(Math.min(max,Math.max(min,e.target.valueAsNumber||value)))
          e.target.value=String(next)
          if(next!==value)set(next)
        }}/>
    </label>
  }
  function choice(key:keyof Ensemble,label:string,options:readonly string[]){
    return <label>{label}<Hint name={label}/><select aria-label={label} value={String(p![key]??options[0])}
      onChange={e=>patch({[key]:e.target.value})}>{options.map(v=><option key={v}>{v}</option>)}</select></label>
  }
  const parting=p.parting
  // Drift as a percentage of the speed, or under Parting as the whole laps gained by the reunion.
  function drifting(key:'drift'|'noteDrift',label:string){
    const value=p![key]??0
    return parting?<Dial label={label} min={0} max={parting.laps*2} unit={' laps'} value={Math.round(value*parting.laps/10000)} set={n=>patch({[key]:Math.round(n*10000/parting.laps)})}/>
      :<Dial label={label} min={0} max={2500} format={bp=>String(Math.round(bp)/100)} unit="%" value={value} set={n=>patch({[key]:n})}/>
  }
  const own=(key:'by'|'laps',label:string,most:number,min:number)=>count('parting',label,most,min,parting![key],n=>patch({parting:{...parting!,[key]:n}}))
  const total=population(p)
  const laps=spanChoice(s.chordSpan??.5,[1,2,4,8,16,32,64].map(n=>1/n),'lap')
  const max=(n:number)=>Math.floor(pointBudget*n/total)
  return <div className="builder">
    {tab==='Rhythm'&&<>
    <div className="row"><strong>{total} moving notes</strong><small>{timeLabel(p.lap/effectiveSpeed(s))} per lap</small></div>
    <div className="pair">{count('groups','Groups',max(p.groups))}{count('copies','Copies',max(p.copies))}{count('notes','Notes',max(p.notes))}</div>
    <div className="pair">{count('lap','Lap seconds',3600,8)}{choice('order','Note order',orders)}</div>
    {p.order==='Custom'&&<label>Scale degrees<Hint name="Scale degrees"/>
      <input type="text" aria-label="Scale degrees" key={p.motif.join()} defaultValue={p.motif.join(' ')}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
        onBlur={e=>{
          const motif=e.target.value.trim().split(/[ ,]+/).map(Number)
          if(motif.length<=pointBudget&&motif.every(n=>Number.isInteger(n)&&n>=1&&n<=28))patch({motif})
          else e.target.value=p.motif.join(' ')
        }}/>
      <p>Enter degrees 1–28, separated by spaces. The phrase repeats to fill Notes.</p>
    </label>}
    <div className="dials">
      <Dial label="Spacing" min={parting?0:10} max={100} unit="%" value={p.spacing??100} set={spacing=>patch({spacing})}/>
      {drifting('noteDrift','Note drift')}
      {drifting('drift','Group drift')}
    </div>
    <Fold name="More rhythm" holds="Copies part, Restore drift, Lock speeds">
    <label>Copies part<Hint name="Copies part"/><select aria-label="Copies part" value={parting?.lead??'Off'} onChange={e=>part(e.target.value)}>
      <option value="Off">Off · one after another round the lap</option>
      {partingLeads.map(v=><option key={v} value={v}>{v==='Evenly'?'Evenly · every note alike':v}</option>)}</select></label>
    {parting&&<><div className="pair">{own('by','Laps apart',12,1)}{own('laps','Laps to reunion',120,2)}</div>
      <p>{p.copies>1?'Copies start as one, part, and are one again every '+timeLabel(p.lap*parting.laps/effectiveSpeed(s))+'.':'Raise Copies to 2 or more to hear them part.'}</p></>}
    <div className="pair">
      <button onClick={()=>patch({...(p.unlocked??{noteDrift:ensembleDefaults.noteDrift,drift:ensembleDefaults.drift}),unlocked:undefined})}>Restore drift</button>
      <button disabled={!p.noteDrift&&!p.drift} onClick={()=>patch({unlocked:{noteDrift:p.noteDrift??0,drift:p.drift},noteDrift:0,drift:0})}>Lock speeds</button>
    </div>
    <p>{p.notes>1?'Note drift fans out each phrase. ':'Add notes for note drift. '}{p.groups>1?'Group drift shifts whole groups.':'Add groups for group drift.'}</p>
    <p>About {(p.lap/effectiveSpeed(s)/total*(parting?p.copies:1)*(p.spacing??100)/100).toFixed(2)} s between notes within a copy before drift.</p>
    </Fold>
    {effectiveSpeed(s)<1/(s.slowdown??1)&&<p role="alert">Dense pattern · running at {effectiveSpeed(s).toFixed(2)}× to keep audio and motion together. Increase Lap seconds or reduce the note count to reach the selected speed.</p>}
    </>}
    {tab==='Visuals'&&<>
    <strong data-section="Path & motion">Path & motion</strong>
    {p.anchors&&<p>Custom outline · {p.anchors.length} points. Edit shapes opens the handles. Choosing a new path replaces this outline.</p>}
    {p.anchors&&<label>Strike vertex<Hint name="Strike vertex"/><select aria-label="Strike vertex" value={p.anchorGate??0}
      onChange={e=>patch({anchorGate:+e.target.value})}>{p.anchors.map((_,i)=><option key={i} value={i}>Point {i+1}</option>)}</select></label>}
    <div className="pair">{choice('path','Path',paths)}{choice('motion','Travel',motions)}</div>
    <div className="dials">
      {!p.anchors&&!['Circle','Pendulum'].includes(p.path)&&<Dial label="Sides" min={3} max={24} value={p.sides} set={sides=>patch({sides})}/>}
      <Dial label="Twist" min={-180} max={180} unit="°" value={p.twist} set={twist=>patch({twist})}/>
    </div>
    {choice('strikeLine','Strike line',strikeLines)}
    </>}
    {tab==='Music'&&!!s.progression?.length&&<>
      <div className="pair">{choice('clock','Advance by',clocks)}{choice('texture','Chord sound',textures)}</div>
      {p.clock==='Strike'&&<>
        <div className="pair">{count('group','Group',p.groups)}{count('copy','Copy',p.copies)}{count('slot','Note',p.notes)}</div>
        {choice('strikePitch','Strike pitch',['Outgoing','Incoming'])}
        <p>Follow the gold ring to its diamond. {p.strikePitch==='Incoming'?'That note opens the new chord.':'That note finishes the old chord. The next notes use the new chord.'}</p>
      </>}
      {p.clock==='Timer'&&count('interval','Timer seconds',3600)}
      {p.clock==='Cycle'&&<label>Change chord<Hint name="Change chord"/><select value={s.chordRuns?'run'+s.chordRuns:laps.value}
        onChange={e=>change(chordClock(e.target.value))}>
        {laps.extra&&<option value={laps.value}>{laps.name?laps.name+' · ':''}{timeLabel(p.lap/effectiveSpeed(s)*laps.value)}</option>}
        {[1,2,4,8,16,32,64].map(n=><option key={n} value={1/n}>{n===1?'Full lap':'1/'+n+' lap'} · {timeLabel(p.lap/effectiveSpeed(s)/n)}</option>)}
        <RunOptions score={s}/>
      </select></label>}
      {p.clock==='Cycle'&&s.chordRuns&&<p>A run is one lap: the chord changes as the last note of the last group lands.</p>}
      {p.clock==='Hold'&&<p>The first chord stays in place. Your progression is preserved.</p>}
    </>}
  </div>
}
