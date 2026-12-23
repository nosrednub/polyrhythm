import {useMemo,useState} from 'react'
import {markerPositions,figureDefaults,pointCounts,pointLayout,pointsNow,withPoints,rotatePoints,strikeRate} from '../engine/rhythm.ts'
import {calm} from '../engine/musicality.ts'
import type {Score} from '../engine/score.ts'
import {gateCount,lapPointCounts} from '../engine/ensemble.ts'
import {Hint} from './Help.tsx'
import {Dial} from './Dial.tsx'

// Rotated points can fall between whole percents: show one decimal.
const percent=(v:number)=>String(Math.round(v*10)/10)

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
      {markers.map((v,j)=><button key={j} style={{left:v+'%'}} aria-label={'Trigger point '+(j+1)+' at '+percent(v)+'%'}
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
      <span>{selected===undefined?'Silent':percent(selected)+'% of turn'}</span>
      <button disabled={!markers.length} onClick={remove}>− Point</button>
    </div>
    <p>Click the track to add a point. Drag a diamond or use the arrow keys to move it. Select one to remove it.</p>
    {local&&<button disabled={!s.layers[voice].markers} onClick={()=>{update(undefined);choose(0)}}>Use shared points</button>}
  </div>
}

export function triggerText(s:Score){
  if((s.view==='Pendulums'||s.view==='Strings')&&(!s.trigger||s.trigger==='Top'))return 'Both trips across the center play a note. Choose Follow geometry to add or remove edges.'
  if(s.trigger==='View')switch(s.view){
    case 'Pendulums':return 'Each pendulum rings a bell beside the centre on both swings: a long-short lilt, still two notes a turn. Bass voices keep the centre.'
    case 'Strings':return 'A slanted bow plays each string on both passes. The fastest string of each group plays evenly; slower strings lilt more. Changing a voice’s turns, or the voice count, can move the others in its group. Bass voices keep the centre.'
    case 'Spokes':return 'Spokes keeps the plain gate: each voice plays once a turn at the rim of its band. Choose Pendulums or Strings to hear a figure of their own.'
    case 'Plate':return 'Plate keeps the plain gate: each wheel plays once a turn as it touches the plate. Choose Pendulums or Strings to hear a figure of their own.'
    default:return 'This view has no rhythm of its own yet, so it plays at the play point. Choose Pendulums or Strings to hear theirs.'
  }
  if(s.view==='Plate'&&(!s.trigger||s.trigger==='Top'))return 'Each voice is a small wheel at the plate’s edge and plays once a turn as it touches the plate. The plate rings in that voice’s mode and the sand gathers on its lines: low notes draw simple figures, high notes intricate ones.'
  if(s.view==='Spokes'&&(!s.trigger||s.trigger==='Top'))return 'Each voice moves in and out along its spoke and plays once a turn as it reaches the rim of its band. A faint ring marks each rim.'
  if(s.trigger==='Custom')return 'Diamonds mark the selected positions. A closing ring predicts a sounding hit. Edit individual voices in Layers.'
  if(s.trigger==='Geometry'){
    if(s.targets?.[s.view??'Orbits'])return 'Active targets are marked with diamonds. A shrinking ring signals an approaching note.'
    switch(s.view){
      case 'Strings':return 'Each string sounds at the upper and lower ends of its travel.'
      case 'Pendulums':return 'Each pendulum sounds as it reverses direction at either end.'
      case 'Cascade':return 'Each falling light plays when it touches its landing pool.'
      case 'Spokes':return 'Each voice plays at both ends of its band: at the rim and at the hub end.'
      case 'Plate':return 'Each wheel plays as it touches the plate and again on its far side.'
      case 'Lissajous':return 'Each curve plays at all four crossings of its horizontal axis.'
      case 'Ripples':return 'Each pool releases a wave twice per turn.'
      default:return 'An orbit plays at the top and bottom of its path.'
    }
  }
  if(s.trigger==='Angle')return 'Voices play together when one passes another in angular phase. Matching rings show the approaching meeting.'
  if(s.trigger==='Intersection')return 'Each voice plays where its orbit crosses the next path, even if the other voice is elsewhere.'
  return 'One strike per turn. Watch for a ring closing around a diamond. A pass without a ring is silent.'
}

// View rhythm: the swinging views' one figure dial, in degrees of a turn.
export function ViewFigure({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const [key,label]=s.view==='Pendulums'?['bell','Bell angle'] as const:s.view==='Strings'?['bow','Bow angle'] as const:[]
  if(!key)return null
  return <div className="dials">
    <Dial label={label} min={0} max={80} unit="°" value={s.figure?.[key]??figureDefaults[key]} set={v=>change({figure:{...s.figure,[key]:v}})}/>
  </div>
}

const locations={
  Pendulums:[['Left edge',75],['Center',0,50],['Right edge',25]],
  Strings:[['Top',75],['Middle',0,50],['Bottom',25]],
  Orbits:[['Top',0],['Right',25],['Bottom',50],['Left',75]],
  Cascade:[['Release',0],['Midair',25,75],['Landing',50]],
  Spokes:[['Rim',0],['Midway',25,75],['Hub',50]],
  Plate:[['Touch',0],['Sides',25,75],['Far side',50]],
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

// Points per turn and Rotate points (rhythm.ts withPoints, rotatePoints): plain
// presets over Custom points, with the strikes a second they give.
const pointNames=['One point','Two points · both sides','Three points','Four points']
const pointPlaces:Record<string,string>={
  Orbits:'0° is the top of each orbit, 90° the right, 180° the bottom and 270° the left.',
  Lissajous:'0° is where each figure starts on the centre line, right of centre on the larger figures; 180° mirrors it on the left.',
  Pendulums:'0° is the centre, passed twice a turn; 90° is the right end and 270° the left end.',
  Strings:'0° is the middle, passed twice a turn; 90° is the bottom and 270° the top.',
  Cascade:'0° is the release at the top and 180° the landing.',
  Spokes:'0° is the rim of each band and 180° its inner end.',
  Plate:'0° is where each wheel touches the plate and 180° its far side.',
  Ripples:'A pool has no path to show: turning moves when in each turn it pulses.'}
const perSecond=(n:number)=>(n<1?n.toFixed(2):n.toFixed(1))+' strikes a second'
export function PointPresets({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const {count,degrees}=pointLayout(s)
  // Only timing moves the rate: colour, mix and sound edits keep the last reading.
  const timing=[s.layers,s.count,s.trigger,s.markers,s.sweep,s.view,s.targets,s.figure,s.seconds,s.cycle,s.bpm,s.slowdown,s.baseRPM,s.settle,s.epoch,s.grid,s.swing,s.ladderGroups,s.cleanLadder]
  const rate=useMemo(()=>strikeRate(s),timing)
  const plain=useMemo(()=>!s.trigger||s.trigger==='Top'?rate:strikeRate({...s,trigger:'Top'}),[...timing,rate])
  const points=s.trigger==='Custom'?s.markers??[]:pointsNow(s)
  const offPlay=(s.trigger==='Custom'||s.trigger==='Geometry')&&points.length>0&&!points.some(v=>v%100<1e-6||v%100>100-1e-6)
  function edit(){
    if(s.trigger!=='Custom')change({trigger:'Custom',markers:pointsNow(s)})
    setTimeout(()=>{
      const point=document.querySelector<HTMLElement>('aside .markers .rail button')
      point?.scrollIntoView({block:'center'});point?.focus()
    },50)
  }
  return <div className="pointPresets">
    <strong>Points per turn <Hint name="Points per turn"/></strong>
    <div className="choices">{pointCounts.map(n=><button key={n} aria-pressed={count===n} data-help="Points per turn"
      onClick={()=>change(withPoints(s,n))}>{pointNames[n-1]}</button>)}</div>
    <div className="dials"><Dial label="Rotate points" min={0} max={359} unit="°" value={Math.round(degrees)%360} set={v=>change(rotatePoints(s,v))}/></div>
    <p>{pointPlaces[s.view??'Orbits']} {count===null&&s.trigger==='Custom'?'These are your own points; Rotate points turns them all. ':''}
      {offPlay?'No point sits on the play point, so voices that line up there strike one after another, fastest first. ':''}
      About {perSecond(rate)}{Math.abs(rate-plain)>1e-6?' (Play point: '+perSecond(plain)+')':''}.
      {rate>calm.perSecondMean?' Livelier than the calm bar of '+calm.perSecondMean+' a second.':''}</p>
    <button data-tool="Edit points" onClick={edit}>Edit points…</button>
  </div>
}

// Points per lap and Rotate points for Repeating groups (ensemble.ts gates and
// gateRotate): every note strikes at each point it passes. One point at 0°
// stores neither field, so the pattern sounds as before.
const lapPlaces:Record<string,string>={
  Pendulum:'0° is the left end of the swing, 90° the middle on the way right, 180° the right end and 270° the middle on the way back.',
  Circle:'0° is the top of the path, 90° the right, 180° the bottom and 270° the left.',
  Polygon:'0° is the top corner, 90° a quarter of the way round, 180° halfway.',
  Star:'0° is the top tip, 90° a quarter of the way round, 180° halfway.',
  Petals:'0° is the top petal, 90° a quarter of the way round, 180° halfway.'}
const lapNames=['One point','Two points · both sides','Three points','Four points']
export function LapPoints({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const p=s.ensemble!,count=gateCount(p),rotate=p.gateRotate??0
  const rate=useMemo(()=>strikeRate(s),[p,s.bpm,s.slowdown])
  const plain=useMemo(()=>count>1||rotate?strikeRate({...s,ensemble:{...p,gates:undefined,gateRotate:undefined}}):rate,[p,s.bpm,s.slowdown,rate])
  // The corners a whole number of points can land on: a polygon's corners, a star's tips, a drawn path's points.
  const corners=p.anchors?p.anchors.length:p.path==='Polygon'||p.path==='Star'?p.sides:0
  function set(n:number,degrees:number){
    const {gates:_g,gateRotate:_r,...rest}=p
    change({ensemble:{...rest,...n>1?{gates:n}:{},...degrees?{gateRotate:degrees}:{}}})
  }
  const step=corners?360/corners:0,turned=step?Math.abs(rotate/step-Math.round(rotate/step))<1e-9:false
  const cornerText=!corners?'':p.motion==='Ease'?'With Ease travel the points are equal times apart, so they gather near the strike point and leave the corners. '
    :corners%count===0&&turned?(count===corners?'Every corner strikes. ':count===1?'The point sits on a corner. ':'The points sit on every '+(corners/count===2?'other':ordinal(corners/count))+' corner. ')
    :'Some points fall between corners: '+(corners%count?'choose a count that divides '+corners+' corners':'rotate in steps of '+(Math.round(step*10)/10)+'°')+' to put them on corners. '
  return <div className="pointPresets lapPoints">
    <strong>Points per lap <Hint name="Points per lap"/></strong>
    <div className="choices">{lapPointCounts.map(n=><button key={n} aria-pressed={count===n} data-help="Points per lap"
      onClick={()=>set(n,rotate)}>{lapNames[n-1]}</button>)}
      {corners>4&&corners<=24&&<button aria-pressed={count===corners} data-help="Points per lap" onClick={()=>set(corners,rotate)}>Every corner</button>}</div>
    <div className="dials"><Dial label="Rotate points" help="Rotate lap points" min={0} max={359} unit="°" value={Math.round(rotate)%360} set={v=>set(count,v)}/></div>
    <p>{p.anchors?'0° is the strike vertex of your drawn path. ':lapPlaces[p.path]+' '}{count>1?'Each note strikes at all '+count+' points, so it plays '+count+' times a lap. ':''}
      {cornerText}About {perSecond(rate)}{Math.abs(rate-plain)>1e-6?' (One point: '+perSecond(plain)+')':''}.
      {rate>calm.perSecondMean?' Livelier than the calm bar of '+calm.perSecondMean+' a second.':''}</p>
  </div>
}
function ordinal(n:number){return n+(n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th')}
