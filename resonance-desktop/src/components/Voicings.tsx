import {useState} from 'react'
import {keys,scales,type Score,type Voicing} from '../engine/score.ts'
import {Hint} from './Hint.tsx'
import {invert} from '../engine/chords.ts'

export function withoutChord(s:Score,i:number){
  if(!s.voicings)return undefined
  const result={...s.voicings}
  delete result[i]
  return Object.keys(result).length?result:undefined
}
export function Voicings({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const [index,set]=useState(0)
  const steps=s.progression!,slot=Math.min(index,steps.length-1)
  if(slot<0)return null
  const v=s.voicings?.[slot],scale=scales[s.scale],degree=steps[slot]
  const pitch=(n:number)=>scale[n%scale.length]+12*Math.floor(n/scale.length)
  const seed=v??{label:'',root:(s.root+pitch(degree))%12,tones:[0,2,4,6].map(n=>pitch(degree+n)-pitch(degree))}
  return <details>
    <summary>Custom chords · {Object.keys(s.voicings??{}).length} edited</summary>
    <label>Chord position<Hint name="Chord position"/><select aria-label="Chord position" value={slot} onChange={e=>set(+e.target.value)}>
      {steps.map((_,i)=><option key={i} value={i}>Chord {i+1}{s.voicings?.[i]?' · custom':''}</option>)}
    </select></label>
    <ChordForm key={slot+JSON.stringify(seed)} seed={seed} apply={voicing=>change({voicings:{...s.voicings,[slot]:voicing}})}/>
    {v&&<button onClick={()=>change({voicings:withoutChord(s,slot)})}>Use scale chord</button>}
  </details>
}

function ChordForm({seed,apply}:{seed:Voicing;apply:(v:Voicing)=>void}){
  const [root,setRoot]=useState(seed.root),[label,setLabel]=useState(seed.label)
  const [degrees,edit]=useState(seed.tones.join(' '))
  const tones=degrees.trim().split(/[ ,]+/).map(Number)
  const valid=/^-?\d+(?:[ ,]+-?\d+)*$/.test(degrees.trim())&&tones.length<=24&&tones.every(n=>Number.isInteger(n)&&n>=-24&&n<=48)
  return <form className="voicing" onSubmit={e=>{e.preventDefault();if(valid)apply({root,label:label.trim(),tones,...(seed.bass!==undefined&&label.includes('/')?{bass:seed.bass}:{})})}}>
    <div className="pair">
      <label>Chord root<Hint name="Chord root"/><select aria-label="Chord root" value={root} onChange={e=>setRoot(+e.target.value)}>
        {keys.map((k,j)=><option key={j} value={j}>{k}</option>)}
      </select></label>
      <label>Suffix<Hint name="Suffix"/><input aria-label="Suffix" type="text" placeholder="maj9" value={label} maxLength={16} onChange={e=>setLabel(e.target.value)}/></label>
    </div>
    <label>Chord intervals<Hint name="Chord intervals"/><input aria-label="Chord intervals" type="text" value={degrees} onChange={e=>edit(e.target.value)}/></label>
    <p>Semitones from the root. Try 0 4 7 11 14 for a major ninth. The pad plays these tones together. Moving notes follow the voicing.</p>
    {valid?<p className="chordPreview">{tones.map(n=>keys[(root+n+24)%12]).join('　')}</p>:<p role="alert">Enter 1–24 whole numbers from −24 to 48.</p>}
    <div className="pair">
      <button type="button" disabled={!valid} onClick={()=>edit(invert(tones,-1).join(' '))}>Invert down</button>
      <button type="button" disabled={!valid} onClick={()=>edit(invert(tones,1).join(' '))}>Invert up</button>
    </div>
    <button disabled={!valid} className="accent">Apply chord</button>
  </form>
}
