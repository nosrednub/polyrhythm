import {ensembleDefaults} from '../engine/ensemble.ts'
import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {artTransform,artLayers,duplicateArt,maxArtLayers,type ArtLayer} from '../engine/art.ts'
import {type Score} from '../engine/score.ts'
import {InstrumentOptions} from './InstrumentOptions.tsx'
import {outline} from '../visualizers/ensemble.ts'
import {Hint} from './Help.tsx'
import {ShapesPlace} from './Guide.tsx'

export function bounded(n:number,a:number,b:number){return Math.min(b,Math.max(a,n))}
type EditProps={
  score:Score;layer:ArtLayer;select:(id:number)=>void
  update:(stack:ArtLayer[])=>void;change:(patch:Partial<Score>)=>void
  pointTool?:PointTool;setPointTool?:(tool:PointTool)=>void
}
// Touch has no Alt or Shift, so a tap on a point can be set to remove it or move the strike gate.
type PointTool='move'|'remove'|'gate'
const touch=()=>matchMedia('(pointer:coarse)').matches
function useArtEdit({score,layer,update,change}:EditProps){
  const stack=artLayers(score),source=layer.content??score
  function patch(values:Partial<ArtLayer>){
    update(stack.map(v=>v.id===layer.id?{...v,...values}:v))
  }
  function anchors(points?:[number,number][],gate=source.ensemble?.anchorGate??0){
    if(source.ensemble)change({ensemble:{...source.ensemble,anchors:points,anchorGate:points&&gate?gate:undefined}})
  }
  return {source,stack,patch,anchors}
}
export function ArtEditor(props:EditProps&{draw:()=>void}){
  const {layer:l,select,update,change}=props
  const {source,stack,patch,anchors}=useArtEdit(props)
  const p=source.ensemble,index=stack.indexOf(l)
  function duplicate(){
    const copy=duplicateArt(props.score,l)
    update([...stack,copy]);select(copy.id)
  }
  function move(by:number){
    const next=[...stack]
    next.splice(index,1);next.splice(index+by,0,l);update(next)
  }
  function num(key:keyof ArtLayer,label:string,min:number,max:number,units=1){
    const v=Number(l[key]??.4)*units
    return <label>{label}<Hint name={label}/><input type="number" aria-label={label}
      key={l.id+':'+v} min={min} max={max} defaultValue={Number(v.toFixed(2))} step="any"
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
      onBlur={e=>{
        const value=e.target.valueAsNumber
        const next=bounded(Number.isFinite(value)?value:v,min,max)
        e.target.value=String(next)
        if(next!==v)patch({[key]:key==='repeats'?Math.round(next):next/units})
      }}/></label>
  }
  function convert(){
    if(!p)return
    const n=p.path==='Polygon'?p.sides:p.path==='Star'?p.sides*2:p.path==='Petals'?p.sides*4:16
    anchors(Array.from({length:n},(_,i)=>outline(p,i/n) as [number,number]))
  }
  return <div className="artEditor">
    <strong>Shape layers</strong>
    <div className="pair artAdd">
      <button disabled={stack.length>=maxArtLayers} onClick={props.draw}>Draw path</button>
      <button disabled={stack.length>=maxArtLayers} onClick={duplicate}>Duplicate shape</button></div>
    <p>The front layer is first. Select a layer, then choose a shape <ShapesPlace/> or edit its rhythm.</p>
    <div className="artList">{[...stack].reverse().map(v=>{
      const s=v.content??props.score
      return <button aria-pressed={l.id===v.id} key={v.id} onClick={()=>select(v.id)}>
        <span>{v.title}</span><span>{v.hidden?'Hidden · ':''}{v.mute?'Muted · ':''}{s.ensemble?.anchors?'Custom':s.ensemble?.path??s.view??'Orbits'}</span>
      </button>
    })}</div>
    <div className="artActions">
      <button disabled={!index} onClick={()=>move(-1)}>Send back</button>
      <button disabled={index===stack.length-1} onClick={()=>move(1)}>Bring forward</button>
      <button disabled={!l.id} onClick={()=>{update(stack.filter(v=>v!==l));select(0)}}>Delete shape</button>
      <button aria-pressed={l.hidden} onClick={()=>patch({hidden:!l.hidden})}>{l.hidden?'Show shape':'Hide shape'}</button>
      <button aria-pressed={l.mute} onClick={()=>patch({mute:!l.mute})}>{l.mute?'Unmute shape':'Mute shape'}</button>
      <button onClick={()=>patch({sx:1,sy:1,x:0,y:0,angle:0,radial:false})}>Fit to stage</button>
    </div>
    <label>Layer name<Hint name="Layer name"/><input type="text" aria-label="Layer name" maxLength={40} key={l.id+':'+l.title} defaultValue={l.title}
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
      onBlur={e=>{const title=e.target.value.trim()||l.title;e.target.value=title;if(title!==l.title)patch({title})}}/></label>
    <strong>Transform</strong>
    <p>Drag inside the frame to move. Drag a corner to stretch, or hold Shift to scale evenly. The round handle rotates.</p>
    <div className="pair">{num('sx','Width %',8,300,100)}{num('sy','Height %',8,300,100)}{num('angle','Angle °',-360,360)}</div>
    {p&&<div className="pathTools">
      {source.camera?<button onClick={()=>change({camera:undefined})}>Switch to 2D to edit points</button>:
        p.anchors?<><button onClick={()=>anchors()}>Restore template</button><p>Drag points to reshape. Click a midpoint to insert. Alt-click a point to remove it. Shift-click a point to move the gold strike gate.</p>
          {touch()&&props.setPointTool&&<div className="mixChoices pointTools" role="group" aria-label="Tap a point to">
            {([['move','Drag point'],['remove','Remove point'],['gate','Set strike gate']] as const).map(([k,name])=>
              <button key={k} aria-pressed={(props.pointTool??'move')===k} onClick={()=>props.setPointTool!(k)}>{name}</button>)}</div>}</>:
          <button onClick={convert}>Edit path points</button>}
    </div>}
    <hr/><strong>Visual repeats</strong>
    <p>Copies share one sound. Duplicate shape for an independent rhythm.</p>
    <div className="pair">{num('repeats','Shapes',1,16)}{num('shrink','Scale %',30,120)}{num('spin','Turn °',-360,360)}</div>
    {l.repeats>1&&<label>Repeat layout<Hint name="Repeat layout"/><select value={l.radial?'Ring':'Offset'} onChange={e=>patch({radial:e.target.value==='Ring'})}>
      <option>Offset</option><option>Ring</option>
    </select></label>}
    {l.repeats>1&&(l.radial?num('radius','Radius %',0,150,100):<div className="pair">{num('dx','Step X %',-200,200,100)}{num('dy','Step Y %',-200,200,100)}</div>)}
    <hr/><strong>Layer sound</strong>
    <label>Shape instrument<Hint name="Shape instrument"/><select value={source.sound} onChange={e=>change({sound:e.target.value as Score['sound']})}>
      <InstrumentOptions/></select></label>
    <div className="pair">{num('level','Level %',0,150)}{num('transpose','Semitones',-36,36)}{!!l.id&&num('rate','Rate ×',.0625,8)}</div>
    <p>Music and Mix set the shared harmony and background. The main layer sets the clock. Individual instruments override the shape instrument.</p>
  </div>
}

export function Handles(props:EditProps){
  const {layer:l,pointTool='move'}=props,{patch,anchors,source}=useArtEdit(props)
  const frame=artTransform(l,0),gate=source.ensemble?.anchorGate??0
  const vertices=!source.camera?source.ensemble?.anchors:undefined
  const ref=useRef<SVGSVGElement>(null)
  const drag=useRef<((x:number,y:number,shift:boolean)=>void)|null>(null)
  // Touch hit areas are 44 px across whatever the stage size; one view unit is this many pixels.
  const [unit,measure]=useState(1)
  useEffect(()=>{
    const svg=ref.current
    if(!svg)return
    const watch=new ResizeObserver(()=>measure(svg.getBoundingClientRect().width/200||1))
    watch.observe(svg)
    return ()=>watch.disconnect()
  },[l.hidden])
  const hit=22/unit
  function coord(e:PointerEvent){
    const r=ref.current!.getBoundingClientRect()
    return [(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1]
  }
  function start(e:PointerEvent,type:string,index=0){
    e.preventDefault();e.stopPropagation()
    const [x0,y0]=coord(e)
    if(type==='node'&&pointTool!=='move'&&e.pointerType!=='mouse')type=pointTool==='gate'?'gate':'remove'
    if((type==='gate'||type==='node'&&e.shiftKey)&&vertices){anchors(vertices,index);return}
    if(type==='remove'&&vertices){
      if(vertices.length>3)anchors(vertices.filter((_,j)=>j!==index),index===gate?0:gate-Number(index<gate))
      return
    }
    if(type==='add'&&vertices){
      const a=vertices[index],b=vertices[(index+1)%vertices.length]
      const copy=vertices.slice()
      if(copy.length<128){copy.splice(index+1,0,[(a[0]+b[0])/2,(a[1]+b[1])/2]);anchors(copy,gate+Number(index<gate))}
      return
    }
    ref.current!.setPointerCapture(e.pointerId)
    const angle=l.angle*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle)
    drag.current=(x,y,shift)=>{
      const dx=x-frame.x,dy=y-frame.y,u=dx*co+dy*si,v=dy*co-dx*si
      if(type==='move')patch({x:bounded(l.x+x-x0,-1.5,1.5),y:bounded(l.y+y-y0,-1.5,1.5)})
      if(type==='resize'){
        const scale=Math.max(Math.abs(u)/l.sx,Math.abs(v)/l.sy)
        patch({sx:bounded(shift?scale*l.sx:Math.abs(u),.08,3),sy:bounded(shift?scale*l.sy:Math.abs(v),.08,3)})
      }
      if(type==='rotate')patch({angle:Math.round(Math.atan2(dx,-dy)*180/Math.PI)})
      if(type==='node'&&vertices){
        const copy=vertices.slice()
        copy[index]=[bounded(u/l.sx,-1.25,1.25),bounded(v/l.sy,-1.25,1.25)]
        anchors(copy)
      }
    }
  }
  if(l.hidden)return null
  const x=l.sx*100,y=l.sy*100
  return <svg ref={ref} viewBox="-100 -100 200 200" className="handles"
    onPointerMove={e=>{if(drag.current){const [x,y]=coord(e);drag.current(x,y,e.shiftKey)}}}
    onLostPointerCapture={()=>{drag.current=null}}>
    <g transform={'translate('+frame.x*100+' '+frame.y*100+') rotate('+l.angle+')'}>
      <rect className="move" aria-label="Move shape" x={-x} y={-y} width={2*x} height={2*y} onPointerDown={e=>start(e,'move')}/>
      <path d={'M0 '+(-y)+' v-6'}/>
      {vertices?.map(([u,v],i)=>{
        const [a,b]=vertices[(i+1)%vertices.length]
        return <g key={i}>
          <circle className="hit" cx={x*(u+a)/2} cy={y*(v+b)/2} r={hit*.7} onPointerDown={e=>start(e,'add',i)}/>
          <circle className="hit" cx={u*x} cy={v*y} r={hit} onPointerDown={e=>start(e,e.altKey?'remove':'node',i)}/>
        </g>
      })}
      <circle className="hit" cy={-y-6} r={hit*.6} onPointerDown={e=>start(e,'rotate')}/>
      {[[x,y],[-x,y],[x,-y],[-x,-y]].map(([a,b],i)=><circle className="hit" key={i} cx={a} cy={b} r={hit*.7} onPointerDown={e=>start(e,'resize')}/>)}
      <circle aria-label="Rotate shape" cy={-y-6} r={2.2} onPointerDown={e=>start(e,'rotate')}/>
      {[[x,y],[-x,y],[x,-y],[-x,-y]].map(([a,b],i)=><rect key={i} aria-label="Resize shape" x={a-2} y={b-2} width={4} height={4}
        style={{cursor:a*b>0?'nwse-resize':'nesw-resize'}} onPointerDown={e=>start(e,'resize')}/>)}
      {vertices?.map(([u,v],i)=>{
        const [a,b]=vertices[(i+1)%vertices.length]
        return <g key={i}>
          <circle className="midpoint" aria-label="Insert point" cx={x*(u+a)/2} cy={y*(v+b)/2} r={1.6} onPointerDown={e=>start(e,'add',i)}/>
          <circle className={i===gate?'node gate':'node'} aria-label={'Path point '+(i+1)} cx={u*x} cy={v*y} r={2.3}
            onPointerDown={e=>start(e,e.altKey?'remove':'node',i)}/>
        </g>
      })}
    </g>
  </svg>
}

// Drawing commits one new layer, so cancellation never touches the score.
export function Pen({score,layer,select,update,close}:EditProps&{close:()=>void}){
  const [points,setPoints]=useState<[number,number][]>([])
  const [hover,setHover]=useState<[number,number]>()
  const svg=useRef<SVGSVGElement>(null),reach=useRef(.045)
  function local(e:PointerEvent){
    const r=svg.current!.getBoundingClientRect()
    const radius=Math.min(r.width,r.height)*.436
    reach.current=e.pointerType==='mouse'?.045:Math.max(.045,22/radius)
    return [bounded((e.clientX-r.left-r.width/2)/radius,-1.5,1.5),
      bounded((e.clientY-r.top-r.height/2)/radius,-1.5,1.5)] as [number,number]
  }
  function finish(){
    if(points.length<3)return
    if(artLayers(score).length>=maxArtLayers)return
    const copy=duplicateArt(score,layer)
    const content=copy.content!
    const p=content.ensemble??content.savedEnsemble??ensembleDefaults
    const bounds=(axis:number)=>{
      const values=points.map(point=>point[axis])
      const a=Math.min(...values),b=Math.max(...values)
      return [(a+b)/2,Math.max(.08,(b-a)/2)]
    }
    const [x,sx]=bounds(0),[y,sy]=bounds(1)
    const anchors=points.map(([u,v])=>[(u-x)/sx,(v-y)/sy] as [number,number])
    content.ensemble={...p,anchors,anchorGate:undefined,path:'Polygon',sides:bounded(points.length,3,24)}
    content.savedEnsemble=undefined;content.camera=undefined
    update([...artLayers(score),{...copy,x,y,sx,sy,angle:0,repeats:1,radial:false,mute:false}])
    select(copy.id);close()
  }
  return <div className="pen">
    <svg ref={svg} aria-label="Draw a path" onPointerMove={e=>setHover(local(e))}
      onPointerDown={e=>{
        const a=local(e)
        if(points.length>=3&&Math.hypot(a[0]-points[0][0],a[1]-points[0][1])<reach.current)finish()
        else if(points.length<128)setPoints([...points,a])
      }}>
      <svg x="50%" y="50%" overflow="visible">
        <g transform={'scale('+((svg.current?Math.min(svg.current.clientWidth,svg.current.clientHeight):0)*.436)+')'}>
          {points.length>0&&<polyline points={[...points,...(hover?[hover]:[])].map(v=>v.join(',')).join(' ')} fill="none" stroke="#b7f6f4" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>}
          {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={.021} fill={i?'#9fdade':'#ffd598'}/>)}
        </g>
      </svg>
    </svg>
    <div className="penBar">
      <span>{points.length?points.length+' points':'Click to add points'}</span>
      <button disabled={!points.length} onClick={()=>setPoints(points.slice(0,-1))}>Remove point</button>
      <button onClick={close}>Cancel</button>
      <button className="accent" disabled={points.length<3} onClick={finish}>Close path</button>
    </div>
  </div>
}
