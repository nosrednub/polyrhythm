import {useEffect,useRef,useState,type PointerEvent} from 'react'
import type {Panel} from '../panels.ts'

// Zen's way back: a faint gold glow at the stage's edges, and a small pill (the scene's name, Play, Exit
// Zen) that a mouse move or a still tap brings up for a few seconds. Resting, it takes no press at all.
// On desktop each glow is a button that opens its side. It is page, not canvas: Clean output, recordings
// and Night never show it.
export function ZenBar({name,playing,toggle,exit,open}:{name:string;playing:boolean;toggle:()=>void;exit:()=>void;open:(side:Panel)=>void}){
  const [awake,setAwake]=useState(false),from=useRef<PointerEvent>(undefined)
  useEffect(()=>{
    let timer=0,x=-1,y=-1,down={x:0,y:0}
    const rest=()=>{clearTimeout(timer);setAwake(false)}
    // A tap waits out a double tap first, so the pill is never under its second tap.
    const wake=(wait=0)=>{clearTimeout(timer);timer=window.setTimeout(()=>{setAwake(true);timer=window.setTimeout(rest,3500)},wait)}
    const move=(e:MouseEvent&{pointerType?:string})=>{
      if(e.pointerType!=='mouse'||e.buttons)return
      if(x>=0&&Math.hypot(e.clientX-x,e.clientY-y)>3)wake()
      x=e.clientX;y=e.clientY
    }
    // Pressing the stage puts the pill away, so a drag has the whole stage.
    const press=(e:globalThis.PointerEvent)=>{down={x:e.clientX,y:e.clientY};if(e.target instanceof HTMLCanvasElement)rest()}
    const lift=(e:globalThis.PointerEvent)=>{if(e.pointerType!=='mouse'&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<12)wake(400)}
    wake(400)
    addEventListener('pointermove',move);addEventListener('pointerdown',press);addEventListener('pointerup',lift)
    return ()=>{clearTimeout(timer);removeEventListener('pointermove',move);removeEventListener('pointerdown',press);removeEventListener('pointerup',lift)}
  },[])
  // A drag that starts on a glow or the pill goes to the stage, as if they were not there.
  const drag=(e:PointerEvent)=>{
    const p=from.current
    if(!p||Math.hypot(e.clientX-p.clientX,e.clientY-p.clientY)<6)return
    from.current=undefined;setAwake(false)
    const held=p.target as Element
    if(held.hasPointerCapture(e.pointerId))held.releasePointerCapture(e.pointerId) // so the release is no click
    document.querySelector('.artboard canvas')?.dispatchEvent(new globalThis.PointerEvent('pointerdown',{...pick(p),bubbles:true}))
  }
  return <div className={'zenBar'+(awake?' awake':'')} role="group" aria-label="Zen" onPointerMove={drag} onPointerUp={()=>{from.current=undefined}}
    onPointerDown={e=>{from.current=e;if(e.pointerType==='mouse')(e.target as Element).setPointerCapture(e.pointerId)}}>
    <i/>
    <button className="zenEdge" aria-label="Open Scene panel" onClick={()=>open('scene')}/>
    <button className="zenEdge right" aria-label="Open Editor panel" onClick={()=>open('editor')}/>
    <div className="zenPill"><span>{name}</span>
      <button className="play" onClick={toggle}>{playing?'Pause':'Play'}</button>
      <button className="exit" onClick={exit}>Exit Zen</button></div>
  </div>
}
const pick=({clientX,clientY,pointerId,pointerType}:PointerEvent)=>({clientX,clientY,pointerId,pointerType})
