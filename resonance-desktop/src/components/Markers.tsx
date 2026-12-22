import {useState} from 'react'
import {markerPositions} from '../engine/rhythm.ts'
import type {Score} from '../engine/score.ts'
import {Hint} from './Help.tsx'

export function Markers({score:s,voice,update}:{score:Score;voice?:number;update:(markers?:number[])=>void}){
  const [chosen,choose]=useState(0)
  const local=voice!==undefined
  const markers=local?markerPositions(s,voice):s.markers??[0]
  const index=Math.min(chosen,markers.length-1)
  const selected=markers[index]
  function move(value:number){
    if(!markers.includes(value))update(markers.map((v,j)=>index===j?value:v))
  }
  function add(value:number){
    if(markers.length>=8||markers.includes(value))return
    update([...markers,value]);choose(markers.length)
  }
  function remove(){
    update(markers.filter((_,j)=>j!==index));choose(0)
  }
  function randomize(){
    const pool=Array.from({length:16},(_,j)=>j*100/16)
    const count=2+Math.floor(Math.random()*3)
    update(Array.from({length:count},()=>Math.round(pool.splice(Math.floor(Math.random()*pool.length),1)[0])).sort((a,b)=>a-b))
    choose(0)
  }
  return <div className="markers">
    <div className="row"><strong>{local?'Voice '+(voice+1):'Shared'} points <Hint name="Trigger points"/></strong>
      <button onClick={randomize}>Scatter</button></div>
    <div className="rail" onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect()
      add(Math.min(99,Math.max(0,Math.round(100*(e.clientX-r.left)/r.width))))
    }}>
      {markers.map((v,j)=><button key={j} style={{left:v+'%'}} aria-label={'Trigger point '+(j+1)+' at '+v+'%'}
        aria-pressed={index===j} onClick={e=>{e.stopPropagation();choose(j)}}
        onPointerDown={e=>{choose(j);e.currentTarget.setPointerCapture(e.pointerId)}}
        onPointerMove={e=>{
          if(!e.currentTarget.hasPointerCapture(e.pointerId))return
          const r=e.currentTarget.parentElement!.getBoundingClientRect()
          move(Math.min(99,Math.max(0,Math.round(100*(e.clientX-r.left)/r.width))))
        }}
        onKeyDown={e=>{
          if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
            e.preventDefault();move((v+(e.key==='ArrowLeft'?99:1))%100)
          }
        }}/>)}
    </div>
    <div className="row">
      <button disabled={markers.length>=8} onClick={()=>{
        const ordered=markers.slice().sort((a,b)=>a-b)
        const gaps=ordered.map((v,j)=>(ordered[j+1]??ordered[0]+100)-v)
        const j=gaps.indexOf(Math.max(...gaps))
        add(ordered.length?(ordered[j]+Math.round(gaps[j]/2))%100:0)
      }}>+ Point</button>
      <span>{selected===undefined?'Silent':selected+'% of turn'}</span>
      <button disabled={!markers.length} onClick={remove}>− Point</button>
    </div>
    <p>Click the track to add a point. Drag a diamond or use the arrow keys to move it. Select one to remove it.</p>
    {local&&<button disabled={!s.layers[voice].markers} onClick={()=>{update(undefined);choose(0)}}>Use shared points</button>}
  </div>
}

export function triggerText(s:Score){
  if((s.view==='Pendulums'||s.view==='Strings')&&(!s.trigger||s.trigger==='Top'))return 'Both trips across the center play a note. Choose Follow geometry to add or remove edges.'
  if(s.trigger==='Custom')return 'Diamonds mark the selected positions. A closing ring predicts a sounding hit. Edit individual voices in Layers.'
  if(s.trigger==='Geometry'){
    if(s.targets?.[s.view??'Orbits'])return 'Active targets are marked with diamonds. A shrinking ring signals an approaching note.'
    switch(s.view){
      case 'Strings':return 'Each string sounds at the upper and lower ends of its travel.'
      case 'Pendulums':return 'Each pendulum sounds as it reverses direction at either end.'
      case 'Cascade':return 'Each falling light plays when it touches its landing pool.'
      case 'Lissajous':return 'Each curve plays at all four crossings of its horizontal axis.'
      case 'Ripples':return 'Each pool releases a wave twice per turn.'
      default:return 'An orbit plays at the top and bottom of its path.'
    }
  }
  if(s.trigger==='Angle')return 'Voices play together when one passes another in angular phase. Matching rings show the approaching meeting.'
  if(s.trigger==='Intersection')return 'Each voice plays where its orbit crosses the next path, even if the other voice is elsewhere.'
  return 'One strike per turn. Watch for a ring closing around a diamond. A pass without a ring is silent.'
}

const locations={
  Pendulums:[['Left edge',75],['Center',0,50],['Right edge',25]],
  Strings:[['Top',75],['Middle',0,50],['Bottom',25]],
  Orbits:[['Top',0],['Right',25],['Bottom',50],['Left',75]],
  Cascade:[['Release',0],['Midair',25,75],['Landing',50]],
  Lissajous:[['Crossing 1',0],['Crossing 2',25],['Crossing 3',50],['Crossing 4',75]],
  Ripples:[['Pulse 1',0],['Pulse 2',25],['Pulse 3',50],['Pulse 4',75]]
} as const

export function GeometryTargets({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const view=s.view??'Orbits'
  const points=markerPositions({...s,trigger:'Geometry'},0)
  function set(values:number[]){
    change({trigger:'Geometry',targets:{...s.targets,[view]:values.sort((a,b)=>a-b)}})
  }
  return <div className="targets">
    <strong>{view==='Pendulums'?'Pendulum':view} triggers <Hint name="View triggers"/></strong>
    <div>{locations[view].map(([label,...values])=>{
      const active=values.every(value=>points.includes(value))
      return <button key={label} aria-pressed={active} data-help="View triggers"
        onClick={()=>set(active?points.filter(n=>!(values as number[]).includes(n)):[...new Set([...points,...values])])}>{label}</button>
    })}</div>
    <p>{s.trigger!=='Geometry'?'Choose a target to switch to Follow geometry.':
      !points.length?'No targets selected. Only the accompaniment will play.':
      points.length+' possible '+(points.length===1?'strike':'strikes')+' per turn. '+(view==='Pendulums'||view==='Strings'?'The center is crossed twice.':'Watch the rings close at each target.')}</p>
  </div>
}
