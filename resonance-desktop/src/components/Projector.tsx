import {useEffect,useRef,useState} from 'react'
import {mountOrbits} from '../visualizers/orbits.ts'
import type {Player} from '../engine/audio.ts'

export function Projector({player,say}:{player:Player;say:(message:string)=>void}){
  const output=useRef<Window|null>(null)
  const [active,setActive]=useState(false)
  useEffect(()=>{
    const close=()=>output.current?.close()
    window.addEventListener('pagehide',close)
    return ()=>{window.removeEventListener('pagehide',close);close()}
  },[])
  function toggle(){
    if(output.current&&!output.current.closed){output.current.close();return}
    const win=window.open('','_blank','popup,width=1280,height=720')
    if(!win){say('Allow pop-ups for the clean output window');return}
    output.current=win
    const doc=win.document
    doc.title='Resonance · Clean output'
    doc.body.style.cssText='margin:0;background:#070d18;overflow:hidden;cursor:none'
    const canvas=doc.createElement('canvas')
    canvas.style.cssText='display:block;width:100vw;height:100vh;pointer-events:none'
    doc.body.append(canvas)
    const dispose=mountOrbits(canvas,player,doc.createElement('span'),doc.createElement('div'))
    doc.ondblclick=()=>{
      if(doc.fullscreenElement)void doc.exitFullscreen()
      else void doc.documentElement.requestFullscreen().catch(()=>say('Fullscreen unavailable'))
    }
    win.addEventListener('pagehide',()=>{
      dispose()
      if(output.current===win){output.current=null;setActive(false)}
    },{once:true})
    setActive(true)
    say('Capture the clean window in OBS. Double-click it for fullscreen. Audio stays in the studio.')
  }
  return <button data-tool="Clean output" title="Open a clean window for OBS" aria-pressed={active} onClick={toggle}>{active?'Close output':'Clean output'}</button>
}
