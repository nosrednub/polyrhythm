import {Hint} from './Hint.tsx'

// A labelled slider with its value and tip.
export function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit='',step=1){
  return <label className="slider">{label}<Hint name={label}/><span className="accentText">{value}{unit}</span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>
}
