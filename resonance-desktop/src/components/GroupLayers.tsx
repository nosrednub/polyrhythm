import {useEffect,useState} from 'react'
import {type Score} from '../engine/score.ts'
import {InstrumentOptions} from './InstrumentOptions.tsx'
import {type GroupLayer,type Ensemble} from '../engine/ensemble.ts'
import {Hint} from './Help.tsx'
import {Dial} from './Dial.tsx'

export function GroupLayers({pattern:p,change,focus}:{pattern:Ensemble;change:(patch:Partial<Score>)=>void;focus?:{group:number;n:number}}){
  // A group picked in Layers (scene rail) opens here.
  const [selected,select]=useState(focus?.group??0)
  useEffect(()=>{if(focus)select(focus.group)},[focus?.n])
  const group=Math.min(selected,p.groups-1)
  const layer=p.groupLayers?.[group]??{}
  const solo=p.soloGroup===group
  function edit(values:GroupLayer,soloGroup:number|undefined=p.soloGroup){
    change({ensemble:{...p,soloGroup,groupLayers:{...p.groupLayers,[group]:{...layer,...values}}}})
  }
  return <div className="groupLayers">
    <label>Group layer<Hint name="Group layer"/>
      <select aria-label="Group layer" value={group} onChange={e=>select(+e.target.value)}>
        {Array.from({length:p.groups},(_,i)=><option key={i} value={i}>
          Group {i+1}{p.soloGroup===i?' · solo':p.groupLayers?.[i]?.muted?' · muted':''}
        </option>)}
      </select>
    </label>
    <div className="pair">
      <button aria-pressed={solo} onClick={()=>solo?change({ensemble:{...p,soloGroup:undefined}}):edit({muted:false},group)}>Solo</button>
      <button aria-pressed={!!layer.muted} onClick={()=>change({ensemble:{...p,soloGroup:solo?undefined:p.soloGroup,
        groupLayers:{...p.groupLayers,[group]:{...layer,muted:!layer.muted}}}})}>{layer.muted?'Unmute':'Mute'}</button>
      <button disabled={p.soloGroup===undefined} onClick={()=>change({ensemble:{...p,soloGroup:undefined}})}>Clear solos</button>
    </div>
    <label>Layer instrument<Hint name="Layer instrument"/>
      <select aria-label="Layer instrument" value={layer.sound??'Inherit'} onChange={e=>edit({sound:e.target.value as GroupLayer['sound']})}>
        <InstrumentOptions first="Inherit"/>
      </select>
    </label>
    <div className="dials">
      <Dial label="Volume" min={0} max={100} unit="%" value={layer.volume??64} set={volume=>edit({volume})}/>
      <Dial label="Stereo pan" min={-100} max={100} value={layer.pan??0} format={v=>layer.pan===undefined?'Auto':String(v)} set={pan=>edit({pan})}/>
    </div>
    <button aria-pressed={layer.pan===undefined} onClick={()=>{const {pan:_,...rest}=layer;change({ensemble:{...p,groupLayers:{...p.groupLayers,[group]:rest}}})}}>Auto spread</button>
    <button onClick={()=>change({ensemble:{...p,groupLayers:{...p.groupLayers,[group]:{}},soloGroup:solo?undefined:p.soloGroup}})}>Reset group</button>
    <p>Changes apply to every copy in group {group+1}. Muted groups keep moving. Chord timing stays in place.</p>
    <p>Switch to Individual voices for per-note steps, triggers and timing. Both arrangements keep their edits.</p>
  </div>
}
