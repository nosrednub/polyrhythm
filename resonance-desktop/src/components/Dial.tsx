import {Hint} from './Help.tsx'
import {useRef} from 'react'

// help is the tip and Find a tool id when it differs from the visible label.
export function Dial({label,value,min,max,set,unit='',step=1,format=String,disabled=false,help=label}:{
  format?:(v:number)=>string;label:string;value:number;min:number;max:number;set:(v:number)=>void;unit?:string;step?:number;disabled?:boolean;help?:string
}){
  const drag=useRef({y:0,value:0})
  const angle=-135+270*(value-min)/(max-min)
  function apply(n:number){if(!disabled)set(Math.min(max,Math.max(min,Math.round(n/step)*step)))}
  return <div className="dial" style={disabled?{opacity:.4}:undefined}>
    <span>{label}<Hint name={help}/></span>
    <div role="slider" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
      aria-valuetext={format(value)+unit} aria-disabled={disabled||undefined} tabIndex={disabled?-1:0} title="Drag up or down, or use arrow keys"
      style={{background:'conic-gradient(from 225deg, var(--mint) '+(135+angle)+'deg,#38404a 0 270deg,transparent 0)'}}
      onPointerDown={e=>{
        drag.current={value,y:e.clientY}
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.focus()
      }}
      onPointerMove={e=>{
        if(e.currentTarget.hasPointerCapture(e.pointerId))
          apply(drag.current.value+(drag.current.y-e.clientY)*(max-min)/155)
      }}
      onKeyDown={e=>{
        const jump=Math.max(step,Math.round((max-min)/100))
        const keys:Record<string,number>={Home:min,End:max,ArrowUp:value+jump,ArrowRight:value+jump,ArrowDown:value-jump,ArrowLeft:value-jump}
        if(e.key in keys){e.preventDefault();apply(keys[e.key])}
      }}>
      <i style={{transform:'rotate('+angle+'deg)'}}/>
    </div>
    <span>{format(value)}{unit}</span>
  </div>
}
