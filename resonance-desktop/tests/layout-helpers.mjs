// Helpers shared by the drawing tests (visual-layout.test.mjs for v5,
// discovery-v6.test.mjs): stage sizes and how a drawn point or lane is read.
import {mountOrbits} from '../src/visualizers/orbits.ts'

// Stage canvases: desktop at 1400×900, phone 390×844 with no sheet and with the Feel sheet.
export const stages=[[812,612],[390,539],[390,197]]
export const round=(x,d=3)=>Math.round(x*10**d)/10**d+0
// Voices of each ladder group: the bass first, then the melodic bands.
export const bandsOf=s=>s.ladderGroups.map((g,k)=>{const from=s.ladderGroups.slice(0,k).reduce((a,x)=>a+x.size,0);return Array.from({length:g.size},(_,x)=>from+x)})
// A drawn point as (where along the swing or round the circle, how far out):
// Orbits by angle round the centre in turns, Pendulums by rod angle in turns
// about the pivot, Strings by height; then radius, rod length or x.
export function measure(view,[x,y],R){
  if(view==='Orbits')return [Math.atan2(x,-y)/(2*Math.PI),Math.hypot(x,y)]
  if(view==='Pendulums')return [Math.atan2(x,y+R*.97)/(2*Math.PI),Math.hypot(x,y+R*.97)]
  return [y/R,x]
}
export const wrap=x=>round(((x%1)+1.5)%1-.5,6)
export const allViews=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples']
// How far out a voice's lane sits, read from the lane the renderer draws.
export function reach(view,lane,R){
  switch(view){
    case 'Orbits':return lane.r
    case 'Pendulums':return lane.length
    case 'Strings':case 'Cascade':return lane.x
    case 'Lissajous':return lane.scale
    // Spokes: the rim of the voice's band, where it strikes.
    case 'Spokes':return lane.rim
    default:return Math.hypot(...lane.pool)
  }
}
// One still frame through a recording canvas, 1200 × 800, as many-voices.test.mjs draws.
export function still(s,beat=0){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,stroke:target.strokeStyle,alpha:target.globalAlpha,join:target.lineJoin});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  const canvas={width:1200,height:800,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>beat,recent:[],playing:false,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}
