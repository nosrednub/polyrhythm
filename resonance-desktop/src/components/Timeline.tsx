import {useEffect,useRef,useState,type RefObject} from 'react'
import type {Player} from '../engine/audio.ts'
import {alignClock,alignMarks,stepAlignment,type AlignMark} from '../engine/rhythm.ts'
import {unfoldMarks,unfoldMarkText,unfoldNext} from '../engine/unfold.ts'
import {playbackBpm,timeLabel,type Score} from '../engine/score.ts'
import {alignGlow,writeAlignGlow} from '../visualizers/detail.ts'

// The timeline under the stage (docs/alignment.md): this lap, from the last full alignment to
// the next, with a tick at each moment some voices meet. Drag or tap it to move through the
// lap: the stage follows at once and notes stay silent until it is let go (Player.scrub).
// Previous and Next alignment step between the ticks, Replay goes back ten seconds, and the
// glow marks each full alignment on the stage. ← and → step too, and Shift+← replays.
// `bar` is the lap's fill, which the stage (orbits.ts) also moves every frame.
export const replaySeconds=10
// Its controls, which a phone in portrait hides while a panel is open (Find a tool closes the panel for them).
export const timelineTools=['Key and pitch','Previous alignment','Replay','Timeline','Next alignment','Alignment glow']
// After a press this soon after a moment, Previous alignment goes to the one before it.
const graceSeconds=1.5
type Tick={x:number;kind?:'full'|'joins'|'leaves';title:string}
export function Timeline({player,score,bar,say,blocked}:{player:Player;score:Score;bar:RefObject<HTMLDivElement|null>;say:(text:string)=>void;blocked:()=>boolean}){
  const next=useRef<HTMLParagraphElement>(null),rail=useRef<HTMLDivElement>(null),thumb=useRef<HTMLSpanElement>(null)
  const [ticks,setTicks]=useState<Tick[]>([]),[glow,setGlow]=useState(alignGlow.on)
  // The lap being dragged through: it stays put while the pointer moves.
  const drag=useRef<{start:number;period:number;id:number}|null>(null)
  const latest=useRef({score,say,blocked});latest.current={score,say,blocked}
  const bpm=()=>playbackBpm(player.played)
  const at=(b:number)=>timeLabel(b*60/bpm())+' into the scene'
  // What a mark is called: who meets, or the return of a Conversation, a Harmonograph, repeating groups or free voices.
  function named(m:AlignMark|{beat:number;full:boolean;voices?:number[]}){
    const s=player.played,exact=alignClock(s,m.beat).exact
    const v=m.voices??[]
    if(!m.full)return v.length>3?v.length+' voices meet':v.length>1?'Voices '+v.slice(0,-1).join(', ')+' & '+v.at(-1)+' meet':v.length?'Voice '+v[0]:'Start'
    return s.conversation?'Conversation starts':s.harmonograph?'Drawing starts':s.ensemble?s.ensemble.parting?'Copies reunite':'Lap starts':exact?'Full alignment':'Cycle starts'
  }
  function step(dir:-1|1){
    const b=player.beat(),m=stepAlignment(player.played,b,dir,player.playing&&dir<0?graceSeconds*bpm()/60:0)
    if(!m){say('At the start');return}
    player.travel(m.beat)
    latest.current.say(named(m)+' · '+at(m.beat))
  }
  function replay(){
    const b=Math.max(0,player.beat()-replaySeconds*bpm()/60)
    player.travel(b)
    latest.current.say('Back '+replaySeconds+' s · '+at(b))
  }
  const actions=useRef({step,replay});actions.current={step,replay}
  // Every frame: the thumb and the slider's value; the ticks once a lap (or when the scene changes).
  useEffect(()=>{
    let id=0,key='',label='',shown:Score|undefined,built=0
    const frame=()=>{
      id=requestAnimationFrame(frame)
      const s=player.played,b=player.beat(),d=drag.current
      const c=alignClock(s,b),start=d?d.start:b-c.lap,period=d?d.period:c.period,v=Math.min(1,Math.max(0,(b-start)/period))
      if(thumb.current)thumb.current.style.left=v*100+'%'
      if(d&&bar.current)bar.current.style.transform='scaleX('+v+')'
      // Unfold: who joins or leaves next, in words.
      const words=unfoldNext(s,b)
      if(next.current&&next.current.textContent!==words)next.current.textContent=words
      const lap=start.toFixed(6)+'|'+period
      // A new lap at once; an edit (a dial drag sends many) at most three times a second.
      if((lap!==key||s!==shown&&performance.now()-built>300)&&!d){
        key=lap;shown=s;built=performance.now()
        const tick=(beat:number,title:string,kind?:Tick['kind'])=>({x:(beat-start)/period,kind,title:title+' · '+timeLabel((beat-start)*60/playbackBpm(s))})
        setTicks([...alignMarks(s,start,start+period).map(m=>tick(m.beat,named(m),m.full?'full':undefined)),
          // Unfold's joins and leaves; one on the lap's end shows as the next lap starts.
          ...unfoldMarks(s,start,start+period-1e-3).map(m=>tick(m.beat,unfoldMarkText(s,m),m.joins?'joins':'leaves'))])
      }
      const text=timeLabel((b-start)*60/playbackBpm(s))+' of '+timeLabel(period*60/playbackBpm(s))
      if(text!==label&&rail.current){label=text;rail.current.setAttribute('aria-valuetext',text);rail.current.setAttribute('aria-valuenow',String(Math.round(v*1000)/10))}
    }
    id=requestAnimationFrame(frame)
    // ← and → step between alignments, Shift+← replays: not while typing, in a dial or slider
    // with arrows of its own, with a modifier, or under Night.
    const onKey=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.repeat||latest.current.blocked())return
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
      const t=e.target
      if(t instanceof HTMLElement&&t.closest('input,select,textarea,[contenteditable],[role=slider],[role=tablist],[role=radiogroup],[role=listbox],[role=menu]'))return
      if(e.shiftKey){if(e.key==='ArrowLeft'){e.preventDefault();actions.current.replay()}return}
      e.preventDefault()
      actions.current.step(e.key==='ArrowLeft'?-1:1)
    }
    window.addEventListener('keydown',onKey)
    return ()=>{cancelAnimationFrame(id);window.removeEventListener('keydown',onKey)}
  },[player,bar])
  // Dragging or tapping the rail: hold the transport at the place under the pointer.
  function place(e:React.PointerEvent<HTMLDivElement>){
    const d=drag.current,r=rail.current?.getBoundingClientRect()
    if(!d||!r?.width)return
    const v=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))
    player.scrub(Math.max(0,d.start+v*d.period))
  }
  function letGo(e:React.PointerEvent<HTMLDivElement>){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    drag.current=null
    player.release()
    say('Timeline · '+at(player.beat()))
  }
  // The slider's own keys: arrows move five seconds, Page Up and Down step between alignments,
  // Home and End go to the lap's start and end.
  function keys(e:React.KeyboardEvent<HTMLDivElement>){
    const b=player.beat(),c=alignClock(player.played,b),start=b-c.lap,five=5*bpm()/60
    const to=e.key==='ArrowLeft'||e.key==='ArrowDown'?b-five:e.key==='ArrowRight'||e.key==='ArrowUp'?b+five:
      e.key==='Home'?start:e.key==='End'?start+c.period:undefined
    if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();step(e.key==='PageUp'?-1:1);return}
    if(to===undefined)return
    e.preventDefault()
    player.travel(Math.max(0,to))
    say('Timeline · '+at(Math.max(0,to)))
  }
  return <><div className="timeline" role="group" aria-label="Time travel">
    <button data-tool="Previous alignment" aria-label="Previous alignment" onClick={()=>step(-1)}><span aria-hidden="true">⏮</span></button>
    <button data-tool="Replay" aria-label="Replay" onClick={replay}><span aria-hidden="true">↶{replaySeconds}</span></button>
    <div className="scrub" ref={rail} role="slider" tabIndex={0} data-tool="Timeline" aria-label="Timeline" aria-valuemin={0} aria-valuemax={100}
      onKeyDown={keys}
      onPointerDown={e=>{
        if(e.button>0)return
        const b=player.beat(),c=alignClock(player.played,b)
        drag.current={start:b-c.lap,period:c.period,id:e.pointerId}
        e.currentTarget.setPointerCapture(e.pointerId)
        e.stopPropagation()
        place(e)
      }}
      // A selection made elsewhere (Select all) may cover the rail: never let the browser drag it instead.
      onDragStart={e=>e.preventDefault()}
      onPointerMove={e=>{if(drag.current?.id===e.pointerId)place(e)}}
      onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo}>
      <div className="rail"><div ref={bar}/></div>
      {ticks.map((t,j)=><i key={j} className={t.kind} style={{left:t.x*100+'%'}} title={t.title}/>)}
      <span className="thumb" ref={thumb} aria-hidden="true"/>
    </div>
    <button data-tool="Next alignment" aria-label="Next alignment" onClick={()=>step(1)}><span aria-hidden="true">⏭</span></button>
    <button data-tool="Alignment glow" aria-label="Alignment glow" aria-pressed={glow} onClick={()=>{
      writeAlignGlow(!glow);setGlow(!glow);say(glow?'Alignment glow off':'Alignment glow on: a soft ring as every voice meets')
    }}><span aria-hidden="true">◎</span></button>
  </div>
  <p className="unfoldNext" ref={next}/></>
}
