import {useRef} from 'react'
import {Dial} from './Dial.tsx'
import {Hint} from './Hint.tsx'
import {Richer} from '../parts.tsx'
import {applyFeel,feelDials,feelInfo,feelMoodNames,feelStatus,readFeel,type FeelDial,type FeelMood} from '../engine/macros.ts'
import type {Score} from '../engine/score.ts'

// Editor tabs, Feel first. The last one the user opened is kept in this browser.
// Parts was called Layers until 2026-12-22; a stored Layers opens Parts.
export const editorTabs=['Feel','Rhythm','Parts','Music','Mix','Visuals']
const tabKey='resonance.tab.v1'
export function savedTab(){
  try{
    const stored=localStorage.getItem(tabKey),tab=stored==='Layers'?'Parts':stored
    return tab&&editorTabs.includes(tab)?tab:'Feel'
  }catch{return 'Feel'}
}
export function rememberTab(tab:string){
  try{if(editorTabs.includes(tab))localStorage.setItem(tabKey,tab)}catch{/* storage is optional */}
}
// Tip and Find a tool ids. Depth is already the 3D camera's Depth.
export const feelHelp:Record<FeelDial,string>={pace:'Pace',density:'Density',depth:'Feel depth',space:'Space',warmth:'Warmth',drift:'Drift'}
// readFeel always names the nearest mood; most scenes are far from all of them.
const moodClose=5
const has=(patch:Partial<Score>)=>Object.keys(patch).length>0

// Six dials over the master score (the main layer and the whole mix), from
// src/engine/macros.ts. A drag is computed from the score at gesture start,
// so dragging away and back leaves the scene exactly as it was. App's history
// takes one undo step per dial gesture.
export function Feel({score,base,apply,say}:{score:Score;base:Score;say:(message:string)=>void
  apply:(from:Score,patch:Partial<Score>)=>void}){
  const gesture=useRef<Score|null>(null)
  const feel=readFeel(score,base),status=feelStatus(score,base)
  const close=feel.moodDistance<=moodClose
  function move(dial:FeelDial,value:number){
    const from=gesture.current??score
    let patch=applyFeel(from,{[dial]:value},base)
    // A key press that lands on the same detent or whole voice steps on to the next real change.
    if(!gesture.current&&!has(patch)){
      const way=Math.sign(value-feel[dial])
      for(let v=value+way;way&&v>=0&&v<=100&&!has(patch);v+=way)patch=applyFeel(from,{[dial]:v},base)
    }
    if(gesture.current||has(patch))apply(from,patch)
  }
  function mood(name:FeelMood){
    const patch=applyFeel(score,{mood:name},base)
    if(!has(patch)){say(name+' · already there');return}
    apply(score,patch)
    say('Mood · '+name)
  }
  // A dial that would do nothing says what it needs, with the fix when there is one.
  function needs(dial:FeelDial){
    if(status[dial].available)return null
    // Plain text, not a note: Find a tool keeps role=note for its own.
    if(dial==='drift')return score.conversation||score.harmonograph||score.piece?<p className="needs">Drift has no meaning for {score.conversation?'rings that must agree':score.piece?'a written piece':'pendulums'}.</p>:null
    if(dial!=='density')return null
    const talk=score.conversation,pen=score.harmonograph
    if(talk?.soloPart!==undefined)return <Needs text="Needs every part playing" fix="Clear solos" act={()=>apply(score,{conversation:{...talk!,soloPart:undefined}})}/>
    if(pen?.soloPart!==undefined)return <Needs text="Needs every part playing" fix="Clear solos" act={()=>apply(score,{harmonograph:{...pen!,soloPart:undefined}})}/>
    const piece=score.piece
    if(piece?.soloPart!==undefined)return <Needs text="Needs every part playing" fix="Clear solos" act={()=>apply(score,{piece:{...piece!,soloPart:undefined}})}/>
    if(piece?.path==='Play')return <Needs text="Needs Variations. Choose it in Piece path, in Rhythm."/>
    if(piece)return <Needs text="Needs variation voices. Raise Variation voices in Rhythm."/>
    if(talk)return <Needs text="Needs canons. Raise Canons in Music."/>
    if(pen)return <Needs text="Needs two or more pens. Raise Pens in Rhythm."/>
    const p=score.ensemble
    if(p?.soloGroup!==undefined)return <Needs text="Needs every group playing" fix="Clear solos" act={()=>apply(score,{ensemble:{...p,soloGroup:undefined}})}/>
    if(!p&&score.layers.some((l,i)=>i<score.count&&l.solo))
      return <Needs text="Needs every voice playing" fix="Clear solos" act={()=>apply(score,{layers:score.layers.map(l=>l.solo?{...l,solo:false}:l)})}/>
    return <Needs text={p?'Needs two or more groups. Set Groups in Rhythm.':'Needs more voices. Raise Orbital voices in Rhythm.'}/>
  }
  const end=()=>{gesture.current=null}
  return <div className="feel">
    <Richer score={score} apply={apply} say={say}/>
    <p>Six dials change the whole scene at once. The other tabs keep every detailed control.</p>
    {score.stack?.some(v=>v.id)&&<p>Feel shapes the main layer and the shared mix. Pace moves every shape, and Warmth’s attack and tail reach every shape too.</p>}
    <div className="feelDials">{feelDials.map(dial=>{
      const info=feelInfo[dial]
      return <div key={dial} className="feelDial" onPointerDownCapture={e=>{if((e.target as Element).closest('[role=slider]'))gesture.current=score}}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDownCapture={end}>
        <Dial label={info.label} help={feelHelp[dial]} value={feel[dial]} min={0} max={100} disabled={!status[dial].available}
          format={v=>String(Math.round(v))} set={v=>move(dial,v)}/>
        <div className="feelEnds" aria-hidden="true"><span>{info.low}</span><span>{info.high}</span></div>
        <output>{status[dial].readout}</output>
        {needs(dial)}
        <p>{info.caption}</p>
      </div>})}</div>
    <hr/>
    <div className="row"><strong>Mood<Hint name="Mood"/></strong>
      <span className="accentText">{close?'Feels like '+feel.mood:''}</span></div>
    <div className="moods">{feelMoodNames.map(name=>
      <button key={name} aria-pressed={close&&feel.mood===name} onClick={()=>mood(name)}>{name}</button>)}</div>
    <p>A mood sets Depth, Space and Warmth together. Sleep only moves toward calm: slower, sparser, lighter, more spacious and warmer.</p>
  </div>
}
function Needs({text,fix,act}:{text:string;fix?:string;act?:()=>void}){
  return <div className="needs" role="note">{text}{fix&&<button onClick={act}>{fix}</button>}</div>
}
