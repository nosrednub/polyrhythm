import {useEffect,useState,type ReactNode} from 'react'
import type {GroupLayer} from '../engine/ensemble.ts'
import type {Instrument} from '../engine/score.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {InstrumentSelect} from './InstrumentOptions.tsx'
import {section} from './Jump.tsx'

// The parts of a Conversation, a Harmonograph or a piece: pick one, then solo, mute, its instrument,
// volume and pan. Settings are kept only where they differ from the part's defaults.
export type PartFocus={group:number;n:number}
type Parts=Record<number,GroupLayer>
export function PartMixer({title,label,names,parts,solo,defaults,fresh,off,inherit,reset,note,edit,focus,named}:{
  title:string;label:string;names:readonly string[];parts?:Parts;solo?:number;defaults:readonly Required<GroupLayer>[]
  // What Reset leaves in the scene for a part whose new scene differs from the defaults (a Conversation's Ticks).
  fresh?:Parts
  // A part that does not play now, and how the note under the dials says so.
  off:(i:number)=>boolean;note:(i:number)=>ReactNode
  inherit?:Instrument;reset:string;edit:(patch:{parts?:Parts;soloPart?:number})=>void
  // A part picked in Layers (scene rail) opens here; named tells the Editing line which is open.
  focus?:PartFocus;named?:(part:string)=>void}){
  const [selected,select]=useState(focus?.group??0)
  useEffect(()=>{if(focus)select(focus.group)},[focus?.n])
  const i=Math.min(selected,names.length-1)
  useEffect(()=>named?.(names[i]),[i])
  const own=parts?.[i]??{},part={...defaults[i],...own},soloed=solo===i
  const set=(values:GroupLayer,soloPart=solo)=>edit({soloPart,parts:{...parts,[i]:{...own,...values}}})
  return <div className="groupLayers">
    <strong {...section(title)}>{title}</strong>
    <label>{label}<Hint name={label}/>
      <select aria-label={label} value={i} onChange={e=>select(+e.target.value)}>
        {names.map((p,j)=><option key={p} value={j}>{p}{solo===j?' · solo':parts?.[j]?.muted?' · muted':off(j)?' · off':''}</option>)}
      </select>
    </label>
    <div className="pair">
      <button aria-pressed={soloed} onClick={()=>soloed?edit({soloPart:undefined}):set({muted:false},i)}>Solo</button>
      <button aria-pressed={part.muted} onClick={()=>edit({soloPart:soloed?undefined:solo,parts:{...parts,[i]:{...own,muted:!part.muted}}})}>{part.muted?'Unmute':'Mute'}</button>
      <button disabled={solo===undefined} onClick={()=>edit({soloPart:undefined})}>Clear solos</button>
    </div>
    <label>Part instrument<Hint name="Part instrument"/>
      <InstrumentSelect label="Part instrument" value={part.sound} first="Inherit" inherit={inherit} set={v=>set({sound:v as GroupLayer['sound']})}/>
    </label>
    <div className="dials">
      <Dial label="Volume" min={0} max={100} unit="%" value={part.volume} set={volume=>set({volume})}/>
      <Dial label="Stereo pan" min={-100} max={100} value={part.pan} set={pan=>set({pan})}/>
    </div>
    <button onClick={()=>{
      const kept:Parts={...parts}
      if(fresh?.[i])kept[i]={...fresh[i]};else delete kept[i]
      edit({parts:Object.keys(kept).length?kept:undefined,soloPart:soloed?undefined:solo})
    }}>{reset}</button>
    <p>{note(i)}</p>
  </div>
}
