import {useEffect,useLayoutEffect,useMemo,useRef,type ReactNode} from 'react'
import {shareScene} from '../engine/art.ts'
import type {Score} from '../engine/score.ts'
import {before,settings,storyOf,tried} from '../engine/story.ts'

// The one or two sentences beside the scene's name (desktop). The button beside it is the way in by keyboard.
export function StoryLine({score,open}:{score:Score;open:()=>void}){
  const {line}=useMemo(()=>storyOf(score),[score])
  return <p title={line} onClick={open}>{line}</p>
}
// About this scene: why it exists, what to hear and see, its settings and changes to try. base is the
// scene as it was opened: the suggestions belong to it, so they stay put while you try them.
export function StoryPanel({score,base,bar,commit,show,close}:{score:Score;base:Score;bar?:ReactNode;commit:(s:Score,message:string)=>void
  show:(tool:string)=>void;close:(back?:boolean)=>void}){
  const panel=useRef<HTMLDivElement>(null),latest=useRef(close)
  latest.current=close
  const story=useMemo(()=>storyOf(score),[score]),{original}=story
  const [tries,kept]=useMemo(()=>[storyOf(base).tries,new Map<string,Partial<Score>>()] as const,[base])
  useEffect(()=>{panel.current?.scrollTo({top:0})},[base])
  useEffect(()=>{
    panel.current?.focus({preventScroll:true})
    // The transport, the header and the editor stay in use while you read; a press on the stage or the scene rail closes it.
    function away(e:PointerEvent|KeyboardEvent){
      if(e instanceof KeyboardEvent){
        // Escape in a text field, or with a tip or another panel open, is theirs.
        const typing=(e.target as Element).matches?.('input:not([type=range],[type=checkbox]),textarea')
        if(e.key==='Escape'&&!typing&&!document.querySelector('[role=tooltip],.panel'))latest.current(true)
      }
      else if(!(e.target as Element).closest?.('.story,.heading,header,footer,aside,.timeline'))latest.current()
    }
    document.addEventListener('pointerdown',away)
    document.addEventListener('keydown',away)
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',away)}
  },[])
  // Desktop: as tall as the stage beside it, whose place follows the window and the name.
  useLayoutEffect(()=>{
    const stage=document.querySelector('.artboard')!
    const place=()=>{const {top,height}=stage.getBoundingClientRect();panel.current?.style.setProperty('--top',top+'px');panel.current?.style.setProperty('--room',height+'px')}
    const seen=new ResizeObserver(place)
    place();seen.observe(stage)
    return ()=>seen.disconnect()
  },[])
  return <div className="story" data-dismiss="" ref={panel} role="dialog" aria-label="About this scene" tabIndex={-1}>
    {bar}
    <div className="storyHead row"><strong>{score.name}</strong><button aria-label="Close story" onClick={()=>close(true)}>×</button></div>
    <p className="lead">{story.line}</p>
    {story.why.map(t=><p key={t}>{t}</p>)}
    <h2>Listen for</h2><p>{story.listen}</p>
    <h2>Watch for</h2><p>{story.watch}</p>
    <h2>Try this</h2>
    {tries.map(t=>{
      const patch=t.set(score),on=tried(score,patch)
      return <button key={t.label} className="try" aria-pressed={on} onClick={()=>{
        if(!on)kept.set(t.label,before(score,patch))
        commit(shareScene(score,on?kept.get(t.label)??before(base,patch):patch),on?'Put back · '+t.label:t.label)
      }}><b>{t.label}</b><span>{on?'On. Press again to put it back.':t.then}</span></button>
    })}
    {story.kind==='changed'&&<button className="original" onClick={()=>commit({...original!,volume:score.volume},'Back to '+original!.name+' as made')}>Back to the original</button>}
    <h2>What makes it work</h2>
    <p className="hintLine">Press one to open its control.</p>
    {settings(score).map(s=><button key={s.name} className="setting" aria-label={'Open '+s.name+', '+s.value} onClick={()=>show(s.name)}>
      <small>{s.name}</small><b>{s.value}</b><span>{s.why}</span></button>)}
  </div>
}
