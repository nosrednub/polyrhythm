import {clocks,ensembleDefaults,homeCamera,motions,orders,paths,pointBudget,population,strikeLines,textures,type Ensemble} from '../engine/ensemble.ts'
import {effectiveSpeed,timeLabel,type Score} from '../engine/score.ts'
import {Hint} from './Help.tsx'
import {Dial} from './Dial.tsx'

// A chord span outside a menu's fractions (a discovery's bass clock, an older
// scene) gets its own selected entry, so the menu never names a wrong span.
export function spanChoice(span:number,listed:number[],unit:string){
  const near=listed.find(v=>Math.abs(v-span)<1e-9)
  if(near!==undefined)return {value:near,extra:false}
  const n=Math.round(1/span),m=Math.round(span)
  const name=Math.abs(1/span-n)<1e-9?'1/'+n+' '+unit:Math.abs(span-m)<1e-9?m+' '+unit+'s':undefined
  return {value:span,extra:true,name}
}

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
  function count(key:keyof Ensemble,label:string,max:number,min=1){
    const value=Number(p![key])
    return <label>{label}<Hint name={label}/>
      <input aria-label={label} type="number" key={value} min={min} max={max} defaultValue={value}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
        onBlur={e=>{
          const next=Math.round(Math.min(max,Math.max(min,e.target.valueAsNumber||value)))
          e.target.value=String(next)
          if(next!==value)patch({[key]:next})
        }}/>
    </label>
  }
  function choice(key:keyof Ensemble,label:string,options:readonly string[]){
    return <label>{label}<Hint name={label}/><select aria-label={label} value={String(p![key]??options[0])}
      onChange={e=>patch({[key]:e.target.value})}>{options.map(v=><option key={v}>{v}</option>)}</select></label>
  }
  const percent=(bp:number)=>String(bp/100)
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
      <Dial label="Spacing" min={10} max={100} unit="%" value={p.spacing??100} set={spacing=>patch({spacing})}/>
      <Dial label="Note drift" min={0} max={2500} format={percent} unit="%" value={p.noteDrift??0} set={noteDrift=>patch({noteDrift})}/>
      <Dial label="Group drift" min={0} max={2500} format={percent} unit="%" value={p.drift} set={drift=>patch({drift})}/>
    </div>
    <div className="pair">
      <button onClick={()=>patch({...(p.unlocked??{noteDrift:ensembleDefaults.noteDrift,drift:ensembleDefaults.drift}),unlocked:undefined})}>Restore drift</button>
      <button disabled={!p.noteDrift&&!p.drift} onClick={()=>patch({unlocked:{noteDrift:p.noteDrift??0,drift:p.drift},noteDrift:0,drift:0})}>Lock speeds</button>
    </div>
    <p>{p.notes>1?'Note drift fans out each phrase. ':'Add notes for note drift. '}{p.groups>1?'Group drift shifts whole groups.':'Add groups for group drift.'}</p>
    <p>About {(p.lap/effectiveSpeed(s)/total*(p.spacing??100)/100).toFixed(2)} s between notes within a copy before drift.</p>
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
    <div className="pair">
      <button aria-pressed={!s.camera} onClick={()=>change({camera:undefined})}>2D</button>
      <button aria-pressed={!!s.camera} onClick={()=>change({camera:s.camera??homeCamera})}>3D</button>
      {s.camera&&<button onClick={()=>change({camera:homeCamera})}>Reset camera</button>}
    </div>
    {s.camera&&<>
      <p>Drag the stage to orbit the pattern.</p>
      <div className="dials">
        <Dial label="Depth" min={0} max={100} value={p.depth} set={depth=>patch({depth})}/>
        <Dial label="Zoom" min={40} max={200} unit="%" value={s.camera.zoom} set={zoom=>change({camera:{...s.camera!,zoom}})}/>
      </div>
    </>}
    <hr/></>}
    {tab==='Music'&&!!s.progression?.length&&<>
      <div className="pair">{choice('clock','Advance by',clocks)}{choice('texture','Chord sound',textures)}</div>
      {p.clock==='Strike'&&<>
        <div className="pair">{count('group','Group',p.groups)}{count('copy','Copy',p.copies)}{count('slot','Note',p.notes)}</div>
        {choice('strikePitch','Strike pitch',['Outgoing','Incoming'])}
        <p>Follow the gold ring to its diamond. {p.strikePitch==='Incoming'?'That note opens the new chord.':'That note finishes the old chord. The next notes use the new chord.'}</p>
      </>}
      {p.clock==='Timer'&&count('interval','Timer seconds',3600)}
      {p.clock==='Cycle'&&<label>Change chord<Hint name="Change chord"/><select value={laps.value}
        onChange={e=>change({chordSpan:+e.target.value})}>
        {laps.extra&&<option value={laps.value}>{laps.name?laps.name+' · ':''}{timeLabel(p.lap/effectiveSpeed(s)*laps.value)}</option>}
        {[1,2,4,8,16,32,64].map(n=><option key={n} value={1/n}>{n===1?'Full lap':'1/'+n+' lap'} · {timeLabel(p.lap/effectiveSpeed(s)/n)}</option>)}
      </select></label>}
      {p.clock==='Hold'&&<p>The first chord stays in place. Your progression is preserved.</p>}
    </>}
  </div>
}
