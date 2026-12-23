import {Hint} from './Hint.tsx'
import {useEffect,useRef,useState} from 'react'
import {capture,codec,directSave,type Session} from '../engine/capture.ts'
import type {Player} from '../engine/audio.ts'

function clock(seconds:number){
  return [seconds/3600,seconds/60%60,seconds%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')
}
export function Recorder({player,started}:{player:Player;started:()=>void}){
  const [open,show]=useState(false)
  const [height,size]=useState(1080),[fps,frames]=useState(30)
  const [seconds,limit]=useState(0),[disk,destination]=useState(directSave)
  const [state,transition]=useState<'idle'|'opening'|'live'|'saving'>('idle')
  const [stats,update]=useState({elapsed:0,bytes:0})
  const [message,say]=useState('')
  const session=useRef<Session|null>(null)
  const panel=useRef<HTMLDivElement>(null)
  const supported=codec(!!height)
  useEffect(()=>{
    function dismiss(e:PointerEvent){
      if(!panel.current?.contains(e.target as Node))show(false)
    }
    function escape(e:KeyboardEvent){if(e.key==='Escape')show(false)}
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('keydown',escape)
      session.current?.stop()
    }
  },[])
  async function start(){
    transition('opening');say('');update({elapsed:0,bytes:0})
    try{
      session.current=await capture(player,{height,fps,seconds,disk},
        (elapsed,bytes)=>update({elapsed,bytes}),
        result=>{session.current=null;transition('idle');say(result);show(true)})
      transition('live')
      if(!player.playing){await player.play();started()}
    }catch(e){
      if(session.current)session.current.stop()
      else transition('idle')
      say(e instanceof DOMException && e.name==='AbortError'?'Cancelled':e instanceof Error?e.message:'Unable to record')
    }
  }
  return <div className="recorder" ref={panel}>
    <button data-tool="Record" className={state==='live'?'live':''} aria-expanded={open} onClick={()=>show(!open)}>
      {state==='live'?'● '+clock(stats.elapsed):state==='saving'?'Saving…':'● Record'}
    </button>
    {open&&<div className="panel">
      <div className="row"><strong>Studio capture</strong><button aria-label="Close recorder" onClick={()=>show(false)}>×</button></div>
      {state==='idle'?<>
        <label>Output<Hint name="Output"/><select value={height} onChange={e=>size(+e.target.value)}>
          <option value={1080}>1920 × 1080 · Full HD</option>
          <option value={720}>1280 × 720 · HD</option>
          <option value={0}>Stereo audio only</option>
        </select></label>
        {height>0&&<label>Frame rate<Hint name="Frame rate"/><select value={fps} onChange={e=>frames(+e.target.value)}>
          {[24,30,60].map(n=><option value={n} key={n}>{n} fps</option>)}
        </select></label>}
        <label>Stop recording<Hint name="Stop recording"/><select value={seconds} onChange={e=>limit(+e.target.value)}>
          <option value={0}>Manually</option>
          {[10,30,300,600,1800,3600,7200,14400,28800].map(n=><option key={n} value={n}>After {clock(n)}</option>)}
        </select></label>
        <label>Save WebM<Hint name="Save WebM"/><select value={disk?'disk':'download'} onChange={e=>destination(e.target.value==='disk')}>
          {directSave&&<option value="disk">Write to disk · long sessions</option>}
          <option value="download">Download · up to 256 MB</option>
        </select></label>
        <p>{supported?(height?'Clean 16:9 video and studio audio. ':'Studio audio only. ')+
          'Playback starts if paused. Keep this tab visible. Mute and volume affect the recording.':'WebM unavailable. Try Chrome on desktop.'}</p>
        <button className="accent" disabled={!supported} onClick={start}>Start recording</button>
      </>:state==='live'?<>
        <p>{height?height+'p · '+fps+' fps':'Audio only'} · {(stats.bytes/1e6).toFixed(1)} MB · {disk?'Disk':'Download'}</p>
        <p>{seconds?'Stops at '+clock(seconds):'Manual stop'} · Keep this tab visible.</p>
        <button className="live" onClick={()=>{transition('saving');session.current?.stop()}}>Stop and save</button>
      </>:<p>{state==='opening'?'Preparing capture…':'Finishing file…'}</p>}
      {message&&<p role="status">{message}</p>}
    </div>}
  </div>
}
