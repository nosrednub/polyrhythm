import {instruments} from '../engine/score.ts'
import {renderedInstruments} from '../engine/instruments.ts'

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
