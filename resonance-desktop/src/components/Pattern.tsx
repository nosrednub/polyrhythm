import {Hint} from './Help.tsx'
import {useState} from 'react'
import type {Step} from '../engine/score.ts'

export function Pattern({steps=[],set}:{steps?:Step[];set:(steps?:Step[])=>void}){
  const [selected,select]=useState(0)
  const index=Math.min(selected,steps.length-1)
  const step=steps[index]
  function update(patch:Step){
    set(steps.map((v,j)=>j===index?{...v,...patch}:v))
  }
  function range(key:'pitch'|'probability'|'velocity'|'gate',label:string,min:number,max:number){
    const value=step[key]??(key==='pitch'?0:100)
    return <label>{label}<Hint name={label}/><span className="accentText">{value}{key==='pitch'?'':'%'}</span>
      <input type="range" min={min} max={max} value={value} onChange={e=>update({[key]:+e.target.value})}/>
    </label>
  }
  return <details>
    <summary>Step pattern · {steps.length||'Off'}</summary>
    <p>Each turn advances one step. Pitch shifts by scale degrees on melodic voices. Gate scales the note release. Shortening the pattern removes later steps.</p>
    <label>Pattern length<Hint name="Pattern length"/><select value={steps.length} onChange={e=>{
      const n=+e.target.value
      set(n?Array.from({length:n},(_,j)=>steps[j]??{}):undefined)
      select(0)
    }}>
      <option value={0}>Off</option>
      {Array.from({length:16},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
    </select></label>
    {step&&<>
      <div className="steps">{steps.map((v,j)=><button key={j} aria-label={'Step '+(j+1)}
        aria-pressed={index===j} onClick={()=>select(j)}>{v.rest?'–':(j+1)+(v.accent?'•':'')}</button>)}</div>
      <div className="row"><strong>Step {index+1}</strong>
        <button aria-pressed={!!step.rest} onClick={()=>update({rest:!step.rest})}>Rest</button>
        <button aria-pressed={!!step.accent} onClick={()=>update({accent:!step.accent})}>Accent</button>
      </div>
      {range('pitch','Pitch shift',-12,12)}
      {range('probability','Probability',0,100)}
      {range('velocity','Velocity',1,125)}
      {range('gate','Gate',5,150)}
    </>}
  </details>
}
