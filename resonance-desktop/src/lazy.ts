// Code split: rarely opened panels and the engines behind Shuffle, Randomize, New scene, share links
// and MIDI load on first use, so a phone draws the stage and can Play before they arrive. Each part
// is fetched once, then kept; preload() fetches them all at idle, so a click rarely waits. The service
// worker precaches every chunk, so the app still works offline.
import {Component,Suspense,createElement,lazy,useEffect,useRef,useState,type ComponentType,type ReactNode} from 'react'

const pending=new Set<Promise<unknown>>()
const loaders:(()=>Promise<unknown>)[]=[]
export type Once<T>=(()=>Promise<T>)&{now:()=>T|undefined}
// A module fetched on first call; now() is the module once it has arrived.
export function once<T>(load:()=>Promise<T>):Once<T>{
  let value:T|undefined,promise:Promise<T>|undefined
  const get=()=>{
    if(!promise){
      // A load that fails is forgotten, so the next call tries again.
      const p=load().then(v=>value=v)
      promise=p
      pending.add(p)
      p.then(()=>{pending.delete(p)},()=>{pending.delete(p);if(promise===p)promise=undefined})
    }
    return promise
  }
  loaders.push(get)
  return Object.assign(get,{now:()=>value})
}
// Fetch every part, a few at a time, without blocking the page.
export function preload(){
  const queue=[...loaders]
  const next=():Promise<void>=>{const load=queue.shift();return load?load().then(next,next):Promise.resolve()}
  return Promise.all([next(),next(),next()]).then(()=>{})
}
const frame=()=>new Promise<void>(done=>requestAnimationFrame(()=>done()))
// Resolves once nothing in scope is a placeholder (data-loading) or found() is true: Find a tool waits on it
// before it focuses. It keeps waiting while any part is on its way, however slow, and up to 5 s more for the
// panel to draw once none is: it never stops on another part's load, so a slow chunk is waited for, not missed.
export async function settled(scope:()=>Element|Document|null|undefined=()=>document,found:()=>boolean=()=>false){
  let quiet=performance.now()
  for(;;){
    await frame()
    const box=scope()
    if(found()||!box||!(box instanceof Element&&box.matches('[data-loading]'))&&!box.querySelector('[data-loading]'))return
    if(pending.size)quiet=performance.now()
    else if(performance.now()-quiet>5000)return
  }
}
export function Loading({label='Loading',inline=false}:{label?:string;inline?:boolean}){
  return createElement(inline?'span':'div',{className:'lazyLoading'+(inline?' inline':''),'data-loading':'','aria-busy':true},label+'…')
}
// A placeholder for a panel that is still loading. It closes as the panel will: on Escape, and on a press
// outside its box (the panel's parent) when outside is set. data-dismiss tells the studio's Escape that it was on top.
export function Pending({className,label,close,outside=false,dialog}:{className:string;label:string;close:()=>void;outside?:boolean;dialog?:string}){
  const box=useRef<HTMLDivElement>(null),latest=useRef(close)
  latest.current=close
  useEffect(()=>{
    function away(e:PointerEvent|KeyboardEvent){
      const parent=box.current?.parentElement
      if(e instanceof KeyboardEvent?e.key==='Escape':outside&&parent&&!parent.contains(e.target as Node)&&!(e.target as Element).closest?.('.finder,.results'))latest.current()
    }
    document.addEventListener('pointerdown',away)
    document.addEventListener('keydown',away)
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',away)}
  },[outside])
  return createElement('div',{ref:box,className,'data-dismiss':'',...dialog?{role:'dialog','aria-label':dialog}:{}},createElement(Loading,{label}))
}
// A part that failed to arrive (offline before it was cached, or a deploy replaced it) says so, with a retry.
class Failed extends Component<{retry:()=>void;children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return createElement('div',{className:'lazyFailed',role:'alert'},'This panel did not load. ',
      createElement('button',{onClick:()=>{this.setState({failed:false});this.props.retry()}},'Try again'))
  }
}
// A component from a module loaded on first render. Once the module is here it renders at once, with
// no placeholder; until then, fallback (a placeholder by default) holds its place.
export function part<M,P extends object>(load:Once<M>,pick:(m:M)=>ComponentType<P>,fallback:(props:P)=>ReactNode=()=>createElement(Loading)){
  const make=()=>lazy(()=>load().then(m=>({default:pick(m)})))
  let shared=make()
  function Part(props:P){
    // Fixed for the life of this instance, so the panel never remounts when its module arrives.
    const [inner,set]=useState<{c:ComponentType<P>}>(()=>{const m=load.now();return {c:m?pick(m):shared}})
    return createElement(Failed,{retry:()=>{shared=make();set({c:shared})},
      children:createElement(Suspense,{fallback:fallback(props)},createElement(inner.c,props))})
  }
  return Part
}
// A module for this render, or undefined until it arrives; want starts loading it. A failed load
// (offline before it was cached) is tried again every few seconds while it is still wanted.
export function useModule<T>(load:Once<T>,want:boolean){
  const [tries,arrived]=useState(0),m=load.now()
  useEffect(()=>{
    if(!want||m)return
    let timer=0,live=true
    load().then(()=>{if(live)arrived(n=>n+1)},()=>{if(live)timer=window.setTimeout(()=>arrived(n=>n+1),3000)})
    return ()=>{live=false;clearTimeout(timer)}
  },[want,m,tries])
  return m
}
