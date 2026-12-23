// Code split: rarely opened panels and the engines behind Shuffle, Randomize, New scene, share links
// and MIDI load on first use, so a phone draws the stage and can Play before they arrive. Each part
// is fetched once, then kept; preload() fetches them all at idle, so a click rarely waits. The service
// worker precaches every chunk, so the app still works offline.
import {Component,Suspense,createElement,lazy,useEffect,useState,type ComponentType,type ReactNode} from 'react'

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
// Resolves once the panels this render asked for are drawn (no placeholder marked data-loading is left):
// Find a tool waits on it before it focuses. Loads in flight elsewhere (idle preload) are not waited on.
export async function settled(){
  for(let i=0;i<200;i++){
    await frame()
    if(!document.querySelector('[data-loading]'))return
    if(pending.size)await Promise.race([...pending].map(p=>p.then(()=>{},()=>{})))
  }
}
export function Loading({label='Loading',inline=false}:{label?:string;inline?:boolean}){
  return createElement(inline?'span':'div',{className:'lazyLoading'+(inline?' inline':''),'data-loading':'','aria-busy':true},label+'…')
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
