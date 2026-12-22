// Night: Screen saver, Wind down and Sleep sounds. A small sheet picks the preset, timer and
// picture; Start covers the studio with the night picture. The scene is never edited: the
// Player plays Night's version of it and goes back to the scene exactly on exit.
import {useEffect,useRef,useState} from 'react'
import type {Player} from '../engine/audio.ts'
import type {Score} from '../engine/score.ts'
import {nightPresets,nightTimerChoices,type NightPreset} from '../engine/night.ts'
import {nightDefaults,nightLight,nightSession,nightVolumeCeiling,type NightOptions} from '../engine/nightScene.ts'
import {audioSession,isIOS,keepAwake,type AwakeStatus} from '../mobile.ts'
import '../night.css'

const about:Record<NightPreset,string>={
  'Screen saver':'The scene keeps playing, slower and dimmer, and drifts slowly so nothing stays put on the screen. Sound is optional.',
  'Wind down':'Parts drop out one at a time, the pace and the light fall, and it ends on a soft bed of sound before the fade.',
  'Sleep sounds':'Very sparse and quiet, with a near-black screen and a long fade at the end.',
}
const timerName=(m:number)=>m?m+' min':'All night (quiet)'
const awakeText:Record<AwakeStatus|'',string>={'':'',on:'Screen stays on',off:'Screen may turn off',
  refused:'Screen may turn off: the browser declined',unsupported:'This browser cannot keep the screen on'}
const hideAfter=5000

export function Night({player,base,running,setRunning,close,start,stopped,say}:{player:Player;base:()=>Score;running:boolean
  setRunning:(on:boolean)=>void;close:()=>void;start:()=>Promise<void>;stopped:()=>void;say:(s:string)=>void}){
  const [options,setOptions]=useState<NightOptions>(()=>nightDefaults('Sleep sounds',player.score))
  const [shown,show]=useState(true),[ended,end]=useState(false),[awake,setAwake]=useState<AwakeStatus|''>('')
  const [paused,setPaused]=useState(false),[clock,setClock]=useState('')
  const live=useRef<{session?:ReturnType<typeof nightSession>;muted:boolean;light:number;release:()=>void}>({muted:false,light:options.light,release:()=>{}})
  const dim=useRef<HTMLDivElement>(null),face=useRef<HTMLDivElement>(null),left=useRef<HTMLSpanElement>(null)
  const timer=useRef(0)
  const preset=options.preset
  function choose(p:NightPreset){setOptions(nightDefaults(p,player.score))}
  function set(patch:Partial<NightOptions>){setOptions({...options,...patch})}
  // Controls fade after a few seconds; any use of them starts the count again.
  function touched(){
    show(true)
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>show(false),hideAfter)
  }
  function awaken(){
    live.current.release()
    live.current.release=keepAwake(setAwake)
  }
  async function begin(fresh=options){
    // The playback category is set inside the tap, before the audio context exists.
    audioSession(true)
    try{await player.unlock()}catch{say('Audio did not start. Tap Start again.');return}
    const mixer=player.mixer
    if(!mixer)return
    const l=live.current
    if(!l.session)l.muted=player.muted
    player.muted=fresh.preset==='Screen saver'&&!fresh.sound?true:l.muted
    l.session=nightSession({...fresh},mixer.ctx.currentTime,base())
    l.light=fresh.light
    // The end stays dark: controls hidden (a tap shows Play again), the screen free to sleep.
    player.onNightEnd=()=>{
      end(true);show(false);clearTimeout(timer.current)
      live.current.release();live.current.release=()=>{};setAwake('')
      audioSession(false)
      stopped()
    }
    player.startNight(l.session)
    end(false)
    setRunning(true)
    awaken()
    touched()
    await start()
    setPaused(!player.playing)
  }
  function exit(){
    const l=live.current
    clearTimeout(timer.current)
    l.release();l.release=()=>{}
    player.onNightEnd=undefined
    player.stopNight()
    if(player.muted!==l.muted){player.muted=l.muted;player.update(player.score)}
    l.session=undefined
    setAwake('');end(false)
    setRunning(false)
    close()
  }
  function volume(v:number){
    const s=live.current.session
    if(!s)return
    s.options.volume=v
    setOptions({...options,volume:v})
    player.update(player.score)
  }
  // The picture follows the sound's level on the audio clock: brightness x the timer's fade.
  useEffect(()=>{
    if(!running)return
    let id=0,shownLeft=''
    const frame=()=>{
      id=requestAnimationFrame(frame)
      const s=live.current.session,now=player.mixer?.ctx.currentTime??0
      if(!s)return
      const level=s.ended?0:s.light(now)
      if(dim.current)dim.current.style.opacity=String(1-live.current.light/100*level)
      if(face.current)face.current.style.opacity=String(.28*level)
      const t=s.timer,text=s.ended?'Ended':t.floor?(now<t.end?'All night · settling':'All night'):now>=t.fadeStart?'Fading out':
        'Ends in '+Math.max(1,Math.ceil((t.end-now)/60))+' min'
      if(text!==shownLeft&&left.current)left.current.textContent=shownLeft=text
      setPaused(p=>p===(!player.playing&&!s.ended)?p:!p)
    }
    frame()
    return ()=>cancelAnimationFrame(id)
  },[running,player])
  // A bedside clock that changes once a minute.
  useEffect(()=>{
    if(!running||!options.clock)return
    let id=0
    const tick=()=>{
      const d=new Date()
      setClock(d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))
      id=window.setTimeout(tick,60000-d.getSeconds()*1000-d.getMilliseconds()+50)
    }
    tick()
    return ()=>clearTimeout(id)
  },[running,options.clock])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key!=='Escape')return
      e.stopPropagation()
      if(running)exit();else close()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  })
  useEffect(()=>()=>{clearTimeout(timer.current);live.current.release()},[])

  if(running)return <div className={'night'+(shown?' shown':'')} data-preset={preset}>
    <div className="nightDim" ref={dim}/>
    {options.clock&&<div className="nightClock" ref={face} aria-hidden="true">{clock}</div>}
    <div className="nightCatch" aria-label={shown?'Hide Night controls':'Show Night controls'} role="button" tabIndex={-1}
      onPointerDown={e=>{e.preventDefault();if(shown){clearTimeout(timer.current);show(false)}else touched()}}/>
    <div className="nightControls" role="group" aria-label="Night controls" aria-hidden={!shown} onPointerDown={touched} onKeyDown={touched} onInput={touched}>
      <div className="nightRow"><strong>{preset}</strong><span ref={left}/></div>
      <div className="nightRow" role="status">{awake?awakeText[awake]:ended?'Timer ended. Sound stopped.':''}</div>
      <label>Brightness<output>{options.light}%</output>
        <input type="range" aria-label="Brightness" min={nightLight.min} max={nightLight.max} value={options.light}
          onChange={e=>{live.current.light=+e.target.value;set({light:+e.target.value})}}/></label>
      {(preset!=='Screen saver'||options.sound)&&<label>Volume<output>{options.volume}</output>
        <input type="range" aria-label="Night volume" min={0} max={nightVolumeCeiling[preset]} value={options.volume} onChange={e=>volume(+e.target.value)}/></label>}
      <div className="nightRow">
        {ended?<button className="accent" onClick={()=>void begin(options)}>Play again</button>:
          paused&&<button className="accent" onClick={()=>void start()}>Resume</button>}
        <button onClick={exit}>Exit Night</button>
      </div>
    </div>
  </div>

  const choices=nightTimerChoices(preset)
  return <div className="nightSheet" role="dialog" aria-label="Night mode">
    <div className="nightRow"><strong>Night mode</strong><button aria-label="Close Night mode" onClick={close}>×</button></div>
    <div className="nightPresets" role="group" aria-label="Night preset">
      {nightPresets.map(p=><button key={p} aria-pressed={p===preset} onClick={()=>choose(p)}>{p}</button>)}
    </div>
    <p>{about[preset]}</p>
    <small>Timer</small>
    <div className="nightTimers" role="group" aria-label="Timer">
      {choices.map(m=><button key={m} aria-pressed={m===options.minutes} onClick={()=>set({minutes:m})}>{timerName(m)}</button>)}
    </div>
    <small>Picture</small>
    <div className="nightToggles">
      <button aria-pressed={options.warm} onClick={()=>set({warm:!options.warm})}>Warm colours</button>
      <button aria-pressed={options.black} onClick={()=>set({black:!options.black})}>Black background</button>
      <button aria-pressed={options.clock} onClick={()=>set({clock:!options.clock})}>Clock</button>
      {preset==='Screen saver'&&<button aria-pressed={options.sound} onClick={()=>set({sound:!options.sound})}>Sound</button>}
    </div>
    {preset==='Sleep sounds'&&<p className="nightNote">Set it as quiet as you can still hear it; keep the phone away from the pillow.</p>}
    {isIOS()&&<p className="nightNote">On iPhone and iPad, sound stops when the screen locks. Keep the screen on (Night dims it) and plug in.</p>}
    <p className="nightNote">Night keeps the screen on while it plays. Your scene is not changed; Exit Night brings it back as it was.</p>
    <button className="accent nightStart" onClick={()=>void begin()}>Start {preset}</button>
  </div>
}
