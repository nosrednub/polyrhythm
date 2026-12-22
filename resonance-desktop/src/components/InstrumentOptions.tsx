import {createContext,useContext} from 'react'
import {instruments} from '../engine/score.ts'
import {renderedInstruments} from '../engine/instruments.ts'
import {isSoundRef,missingSoundBase,type SoundSpec} from '../engine/sounds.ts'
import type {StoredSound} from '../engine/soundLibrary.ts'

const rendered:readonly string[]=renderedInstruments
const original=instruments.filter(v=>!rendered.includes(v))
// Options for every instrument menu: the rendered instruments, then the original oscillator
// sounds. `first` adds a leading choice such as Inherit or Off.
export function InstrumentOptions({first}:{first?:string}){
  return <>
    {first&&<option>{first}</option>}
    <optgroup label="Rendered instruments">{renderedInstruments.map(v=><option key={v}>{v}</option>)}</optgroup>
    <optgroup label="Original sounds">{original.map(v=><option key={v}>{v}</option>)}</optgroup>
  </>
}
// The user's sounds (Sound designer) for every instrument menu, and the designer's hooks.
export interface SoundHub {
  library:StoredSound[]
  // The open scene's copies (userSounds), so a sound deleted from the library still shows.
  scene?:Record<string,SoundSpec>
  // Open the Sound designer in Music, starting from this instrument; n counts the requests.
  design:(from?:string)=>void
  request:{n:number;from?:string}
  preview:(spec:SoundSpec,notes:number[],velocity?:number,spread?:number)=>Promise<number>
  // A saved sound changed (or was deleted): the open scene's copy follows an update.
  updated:(id:string,sound:SoundSpec)=>void
}
export const SoundsContext=createContext<SoundHub>({library:[],design(){},request:{n:0},preview:async()=>0,updated(){}})
export const designChoice='Design a sound…'
// An instrument menu with the user's sounds and a last choice, Design a sound…, which opens the
// Sound designer instead of changing the instrument.
export function InstrumentSelect({value,set,first,label}:{value:string;set:(v:string)=>void;first?:string;label?:string}){
  const hub=useContext(SoundsContext)
  const yours=hub.library.map(({id,sound})=>({id,name:sound.name}))
  const kept=Object.entries(hub.scene??{}).filter(([id])=>!hub.library.some(v=>v.id===id)).map(([id,sound])=>({id,name:sound.name+' (this scene only)'}))
  const missing=isSoundRef(value)&&![...yours,...kept].some(v=>'user:'+v.id===value)
  return <select aria-label={label} value={value} onChange={e=>{
    const v=e.target.value
    if(v===designChoice)hub.design(value)
    else set(v)
  }}>
    <InstrumentOptions first={first}/>
    {(yours.length>0||kept.length>0||missing)&&<optgroup label="Your sounds">
      {[...yours,...kept].map(v=><option key={v.id} value={'user:'+v.id}>{v.name}</option>)}
      {missing&&<option value={value}>Missing sound (plays {missingSoundBase})</option>}
    </optgroup>}
    <option value={designChoice}>{designChoice}</option>
  </select>
}
