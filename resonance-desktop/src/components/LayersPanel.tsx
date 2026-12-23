import {useEffect,useRef,useState,type PointerEvent as ReactPointer} from 'react'
import {artClock,artLayers,duplicateArt,maxArtLayers,type ArtLayer} from '../engine/art.ts'
import {palettes,type Score} from '../engine/score.ts'
import {cycleBeats,lapBeats,phase} from '../engine/rhythm.ts'
import {ensembleRate} from '../engine/ensemble.ts'
import {outline} from '../visualizers/ensemble.ts'
import {penNow,penPoint} from '../engine/harmonograph.ts'
import {describeLayer,layerGroups,layerVisible,moveLayer,muteGroup,setLayer,soloGroup,toggleEye,toggleMute} from '../engine/stack.ts'
import {Hint} from './Hint.tsx'
import {AddShapes,shapedAs,type NewShape} from './ShapePalette.tsx'

// Layers (scene rail; the Scene panel on phones): the one list of the scene's shape layers,
// front first, with an eye (shown or hidden), a speaker (heard or muted), solo and lock each, and their voice or pattern groups as indented
// rows. Selecting a row makes the editor edit that layer. Add shape, Duplicate, Delete and the
// order live here; Edit shows the selected layer's frame on the stage and its properties in
// the editor. Expanded rows are kept here only, never in the scene.
type Props={score:Score;selected:number;playing:boolean;beat:()=>number;editing:boolean
  pick:(id:number,group?:number,quiet?:boolean)=>void;commit:(next:Score,message:string)=>void
  edit:(on:boolean)=>void;draw:()=>void;shuffled:()=>void}
export function LayersPanel({score,selected,playing,beat,editing,pick,commit,edit,draw,shuffled}:Props){
  const stack=artLayers(score),rows=[...stack].reverse(),n=stack.length,full=n>=maxArtLayers
  const adder=useRef<HTMLDetailsElement>(null)
  const [open,setOpen]=useState<number[]>([])
  const [renaming,rename]=useState<number|null>(null)
  const [drag,setDrag]=useState<{id:number;y:number;row:number;moved:boolean}|null>(null)
  const list=useRef<HTMLOListElement>(null),dragged=useRef(false)
  // Live thumbnails: a few redraws a second while playing.
  const [,refresh]=useState(0)
  useEffect(()=>{
    if(!playing)return
    const timer=setInterval(()=>{if(!document.hidden)refresh(v=>v+1)},250)
    return ()=>clearInterval(timer)
  },[playing])
  const b=beat()
  const toggle=(id:number)=>setOpen(o=>o.includes(id)?o.filter(v=>v!==id):[...o,id])
  const own=(a:ArtLayer)=>a.content??score
  function content(id:number,patch:Partial<Score>):Score{
    const a=stack.find(v=>v.id===id)!
    return a.content?{...score,stack:stack.map(v=>v.id===id?{...v,content:{...a.content!,...patch}}:v)}:{...score,...patch}
  }
  const restack=(next:ArtLayer[],message:string)=>commit({...score,stack:next},message)
  function move(a:ArtLayer,row:number,grip=true){
    const next=moveLayer(score,a.id,row)
    if(!next)return
    restack(next,a.title+(row===0?' moved to the front':row>=n-1?' moved to the back':' moved to place '+(row+1)))
    // React moves the row, which can drop focus: keep it on the moved layer's thumbnail.
    if(grip)requestAnimationFrame(()=>list.current?.querySelector<HTMLElement>('[data-layer="'+a.id+'"] .layerGrip')?.focus())
  }
  // Add shape: a copy of the selected layer drawn as the chosen shape, just in front of it, open for editing.
  function addShape(shape:NewShape){
    if(full)return
    const a=current,copy=duplicateArt(score,a),at=stack.indexOf(a)+1
    const next={...copy,content:{...copy.content!,...shapedAs(copy.content!,shape)}}
    restack([...stack.slice(0,at),next,...stack.slice(at)],'Added '+copy.title+' · '+shape+' · Undo removes it')
    if(adder.current)adder.current.open=false
    pick(copy.id,undefined,true);edit(true)
  }
  function duplicate(a:ArtLayer){
    if(full)return
    const copy=duplicateArt(score,a),at=stack.indexOf(a)+1
    restack([...stack.slice(0,at),copy,...stack.slice(at)],'Duplicated '+a.title+' as '+copy.title+' · Undo removes it')
    pick(copy.id,undefined,true)
  }
  function remove(a:ArtLayer){
    restack(stack.filter(v=>v!==a),'Deleted '+a.title+' · Undo brings it back')
    pick(0,undefined,true)
  }
  // Reorder by dragging the thumbnail: the row under the pointer, in front-first order. Above
  // the first row is the front, below the last the back; inside its own row nothing moves.
  function rowAt(y:number,own:number){
    const rects=[...list.current?.querySelectorAll<HTMLElement>(':scope>li')??[]].map(li=>li.getBoundingClientRect())
    if(!rects.length)return own
    if(y<rects[0].top)return 0
    const i=rects.findIndex(r=>y>=r.top&&y<r.bottom)
    return i<0?(y>=rects.at(-1)!.bottom?rects.length-1:own):i
  }
  function down(e:ReactPointer,a:ArtLayer,row:number){
    if(e.button)return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragged.current=false
    setDrag({id:a.id,y:e.clientY,row,moved:false})
  }
  function over(e:ReactPointer){
    if(!drag)return
    const moved=drag.moved||Math.abs(e.clientY-drag.y)>5
    if(moved)dragged.current=true
    const own=rows.findIndex(v=>v.id===drag.id)
    setDrag({...drag,moved,row:moved?rowAt(e.clientY,own):drag.row})
  }
  function up(a:ArtLayer,row:number){
    const d=drag
    setDrag(null)
    if(d?.moved&&d.row!==row)move(a,d.row)
  }
  const single=n<2
  const groupsOf=(a:ArtLayer)=>layerGroups(own(a))
  function groupRows(a:ArtLayer){
    const c=own(a)
    return <ul className="groupRows">{groupsOf(a).map(g=><li key={g.index} className={g.muted?'muted':''}>
      <button className="groupName" aria-label={'Select '+g.name.split(' · ')[0]+' in '+a.title} onClick={()=>pick(a.id,g.index)}>
        <i style={{background:palettes[c.palette]?.[g.first%(palettes[c.palette]?.length||1)]}}/>{g.name}</button>
      <button className="groupSolo" aria-pressed={g.solo} aria-label={'Solo '+g.name.split(' · ')[0]+' in '+a.title}
        onClick={()=>commit(content(a.id,soloGroup(c,g.index)),(g.solo?'Solo off · ':'Solo · ')+a.title+' · '+g.name)}>S</button>
      <button className="groupMute" aria-pressed={g.muted} aria-label={'Mute '+g.name.split(' · ')[0]+' in '+a.title}
        onClick={()=>commit(content(a.id,muteGroup(c,g.index)),(g.muted?'Unmuted ':'Muted ')+a.title+' · '+g.name)}>M</button>
    </li>)}</ul>
  }
  const main=stack[0],current=stack.find(v=>v.id===selected)??main,at=rows.indexOf(current)
  const close=()=>{if(adder.current)adder.current.open=false}
  return <div className="layersPanel" data-tool="Layers panel">
    {/* Edit is the first button: Find a tool's Layers panel notes focus it. */}
    <div className="layersTop row"><small>Layers<Hint name="Layers panel"/></small>
      <span>{n} {single?'layer':'layers'}</span>
      <button className="layersEdit" data-tool="Edit shapes" aria-label="Edit shapes" aria-pressed={editing} onClick={()=>edit(!editing)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13l.7-3.1L10.6 3l2.4 2.4-6.9 6.9L3 13zM9.3 4.3l2.4 2.4"/></svg>Edit</button></div>
    <details className="addShape" ref={adder}><summary>Add shape</summary>
      <div className="row addWays">
        <button disabled={full} onClick={()=>{close();draw()}}>Draw path</button>
        <button disabled={full} onClick={()=>{close();shuffled()}}>Shuffled shape</button></div>
      <AddShapes disabled={full} add={addShape}/>
      {full&&<p>This scene already holds 12 shape layers.</p>}
    </details>
    {single?groupsOf(main).length>1&&<>
      <button className="layersGroups" data-tool="Layer groups" aria-label="Layer groups" title={groupsOf(main).length+' groups · '+describeLayer(score)}
        aria-expanded={open.includes(main.id)} onClick={()=>toggle(main.id)}>
        <span aria-hidden="true">{open.includes(main.id)?'▾':'▸'}</span> {groupsOf(main).length} groups · {describeLayer(score)}</button>
      {open.includes(main.id)&&groupRows(main)}</>
    :<ol className="layerRows" ref={list}>{rows.map((a,row)=>{
      const on=a.id===selected,visible=layerVisible(a),groups=groupsOf(a),expanded=open.includes(a.id)
      const target=drag?.moved&&drag.row===row&&drag.id!==a.id
      return <li key={a.id} data-layer={a.id} className={(on?'on ':'')+(visible?'':'off ')+(a.mute?'silent ':'')+(target?'drop '+(stack.findIndex(v=>v.id===drag!.id)>stack.indexOf(a)?'below':'above'):'')+(drag?.moved&&drag.id===a.id?' dragging':'')}>
        <div className="layerHead">
          {groups.length>1?<button className="layerCaret" data-tool={on?'Layer groups':undefined} aria-expanded={expanded} aria-label={(expanded?'Hide groups of ':'Show groups of ')+a.title}
            onClick={()=>toggle(a.id)}><span aria-hidden="true">{expanded?'▾':'▸'}</span></button>:<span className="layerCaret"/>}
          <button className="layerGrip" data-tool={on?'Layer order':undefined} aria-label={'Move '+a.title+' · arrow keys'}
            onPointerDown={e=>down(e,a,row)} onPointerMove={over} onPointerUp={()=>up(a,row)} onPointerCancel={()=>setDrag(null)}
            onClick={()=>{if(!dragged.current)pick(a.id);dragged.current=false}}
            onKeyDown={e=>{
              if(e.key==='ArrowUp'&&row>0){e.preventDefault();move(a,row-1)}
              if(e.key==='ArrowDown'&&row<n-1){e.preventDefault();move(a,row+1)}
            }}><Thumb master={score} art={a} beat={b}/></button>
          {renaming===a.id?<input className="layerRename" type="text" aria-label={'Name of '+a.title} maxLength={40} defaultValue={a.title} autoFocus
            onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){e.currentTarget.value=a.title;e.currentTarget.blur()}}}
            onBlur={e=>{const title=e.target.value.trim()||a.title;rename(null);if(title!==a.title)restack(setLayer(score,a.id,{title}),'Renamed '+a.title+' to '+title)}}/>
          :<button className="layerName" aria-pressed={on} onClick={()=>pick(a.id)} onDoubleClick={()=>rename(a.id)}
            onKeyDown={e=>{if(e.key==='F2'){e.preventDefault();rename(a.id)}}}>
            <span>{a.title}{a.lock?<LockIcon locked/>:null}</span><span>{describeLayer(own(a))}</span></button>}
          <button className="layerEye" data-tool={on?'Layer visibility':undefined} aria-pressed={!visible} aria-label={(visible?'Hide ':'Show ')+a.title}
            onClick={()=>restack(toggleEye(score,a.id),visible?'Hidden · '+a.title+(a.mute?'':' · still playing'):'Shown · '+a.title)}><EyeIcon open={visible}/></button>
          <button className="layerMute" data-tool={on?'Mute layer':undefined} aria-pressed={!!a.mute} aria-label={(a.mute?'Unmute ':'Mute ')+a.title}
            onClick={()=>restack(toggleMute(score,a.id),(a.mute?'Unmuted · ':'Muted · ')+a.title)}><SpeakerIcon on={!a.mute}/></button>
          <button className="layerSolo" data-tool={on?'Solo layer':undefined} aria-pressed={!!a.solo} aria-label={'Solo '+a.title}
            onClick={()=>restack(setLayer(score,a.id,{solo:!a.solo,...!a.solo&&a.mute?{mute:false}:{}}),(a.solo?'Solo off · ':'Solo · ')+a.title)}>S</button>
          <button className="layerLock" data-tool={on?'Lock layer':undefined} aria-pressed={!!a.lock} aria-label={(a.lock?'Unlock ':'Lock ')+a.title}
            onClick={()=>restack(setLayer(score,a.id,{lock:!a.lock}),(a.lock?'Unlocked ':'Locked ')+a.title)}><LockIcon locked={!!a.lock}/></button>
        </div>
        {expanded&&groupRows(a)}
      </li>})}</ol>}
    {/* The selected layer's tools. With one layer only Duplicate shape is on; the others say what they need. */}
    <div className="layerTools">
      <button disabled={full} onClick={()=>duplicate(current)}>Duplicate shape</button>
      <button disabled={!current.id||!!current.lock} title={!current.id?'The main layer sets the clock and stays.':current.lock?'Unlock it first.':undefined} onClick={()=>remove(current)}>Delete shape</button>
      <button disabled={at>=n-1} title={single?'Add another shape layer first.':at>=n-1?'Select a shape in front of the back one.':undefined} onClick={()=>move(current,at+1,false)}>Send back</button>
      <button disabled={at<=0} title={single?'Add another shape layer first.':at<=0?'Select a shape behind the front one.':undefined} onClick={()=>move(current,at-1,false)}>Bring forward</button>
    </div>
    {/* Touch shows no title: the reason for an order button that is off is a line of its own. */}
    {(single||at<=0||at>=n-1)&&<p className="layerWhy">{single?'One shape: Add shape or Duplicate shape to delete or reorder shapes.':
      at<=0?current.title+' is in front: it can only go back.':current.title+' is at the back: it can only come forward.'}</p>}
  </div>
}
function EyeIcon({open}:{open:boolean}){
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.2 8s2.5-4.3 6.8-4.3S14.8 8 14.8 8s-2.5 4.3-6.8 4.3S1.2 8 1.2 8z"/>
    {open?<circle cx="8" cy="8" r="2.1"/>:<path d="M2.5 13.5l11-11"/>}</svg>
}
function SpeakerIcon({on}:{on:boolean}){
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2h2.6L8.6 3.4v9.2L5.1 9.8H2.5z"/>
    {on?<path d="M10.8 5.6a3.4 3.4 0 0 1 0 4.8M12.6 3.9a5.8 5.8 0 0 1 0 8.2"/>:<path d="M10.6 6.1l3.8 3.8M14.4 6.1l-3.8 3.8"/>}</svg>
}
function LockIcon({locked}:{locked:boolean}){
  return <svg className="lockIcon" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6.6" rx="1.2"/>
    <path d={locked?'M5.6 7.2V5.2a2.4 2.4 0 0 1 4.8 0v2':'M5.6 7.2V5.2a2.4 2.4 0 0 1 4.8 0'} transform={locked?undefined:'translate(2.6 -.8)'}/></svg>
}
// A small live picture of one layer, in its own frame: rings and planets for voices
// (rods for Pendulums, lines for Strings and Cascade), the path and a dot per group for patterns.
function Thumb({master,art,beat}:{master:Score;art:ArtLayer;beat:number}){
  const {score:s,ratio}=artClock(master,art),b=beat*ratio
  const colors=palettes[s.palette]??palettes[Object.keys(palettes)[0]]
  const color=(i:number)=>colors[i%colors.length]
  const p=s.ensemble
  // A Harmonograph: each pen's last few seconds of line, and its tip.
  if(s.harmonograph){
    const now=penNow(s,b),pens=now.scene.drawing.pens,P=pens.length
    return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">{pens.map((pen,p)=>{
      const k=.45+.55*(p+1)/P,pts=Array.from({length:25},(_,j)=>penPoint(pen,Math.max(0,now.t-8+j/3)))
      const [x,y]=pts[24]
      return <g key={p}><path className="track" style={{stroke:color(p)}} d={pts.map(([px,py],j)=>(j?'L':'M')+(px*k).toFixed(3)+' '+(-py*k).toFixed(3)).join('')}/>
        <circle cx={x*k} cy={-y*k} r=".12" style={{fill:color(p)}}/></g>})}</svg>
  }
  // A Conversation: its rings, round the centre, with a planet each.
  if(s.conversation){
    const rings=s.conversation.rings.slice(0,10),n=rings.length,phrase=cycleBeats(s)
    return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">{rings.map((turns,i)=>{
      const r=.25+.95*(i+1)/n,t=b/phrase*turns*2*Math.PI
      return <g key={i}><circle r={r} className="track"/><circle cx={Math.sin(t)*r} cy={-Math.cos(t)*r} r=".12" style={{fill:color(i)}}/></g>})}</svg>
  }
  if(p){
    const d=Array.from({length:65},(_,j)=>outline(p,j/64)).map(([x,y],j)=>(j?'L':'M')+x.toFixed(3)+' '+y.toFixed(3)).join('')+'Z'
    const lap=lapBeats(s)
    return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true"><path d={d} className="track" style={{stroke:color(0)}}/>
      {Array.from({length:Math.min(p.groups,12)},(_,g)=>{
        const [x,y]=outline(p,b/lap*ensembleRate(p,g*p.notes*p.copies)+g/p.groups)
        return <circle key={g} cx={x} cy={y} r=".17" style={{fill:color(g)}}/>
      })}</svg>
  }
  const n=Math.min(s.count,16),view=s.view??'Orbits'
  const at=(i:number)=>{const k=Math.round(i*(s.count-1)/Math.max(1,n-1));return {k,t:phase(s,k,b)*2*Math.PI}}
  if(view==='Pendulums')return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">{Array.from({length:n},(_,i)=>{
    const {k,t}=at(i),len=.5+1.5*(i+1)/n,a=Math.sin(t)*.6,x=Math.sin(a)*len,y=-1.1+Math.cos(a)*len
    return <g key={i}><path d={'M0 -1.1L'+x.toFixed(3)+' '+y.toFixed(3)} className="rod"/><circle cx={x} cy={y} r=".13" style={{fill:color(k)}}/></g>})}</svg>
  if(view==='Strings'||view==='Cascade')return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">{Array.from({length:n},(_,i)=>{
    const {k,t}=at(i),x=-1+2*(i+.5)/n,y=-Math.cos(t)
    return <g key={i}><path d={'M'+x.toFixed(3)+' -1.1V1.1'} className="rod"/><circle cx={x} cy={y} r=".13" style={{fill:color(k)}}/></g>})}</svg>
  return <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">{Array.from({length:n},(_,i)=>{
    const {k,t}=at(i),r=.25+.95*(i+1)/n
    return <g key={i}><circle r={r} className="track"/><circle cx={Math.sin(t)*r} cy={-Math.cos(t)*r} r=".12" style={{fill:color(k)}}/></g>})}</svg>
}
