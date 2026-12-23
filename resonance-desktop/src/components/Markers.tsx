import {useMemo,useState} from 'react'
import {markerPositions,figureDefaults,figureStart,knotRatios,slopeFamilies,pointCounts,pointLayout,pointsNow,withPoints,rotatePoints,strikeRate,ringMethods,ringBand} from '../engine/rhythm.ts'
import {calm} from '../engine/calm.ts'
import type {Score} from '../engine/score.ts'
import {gateCount,lapPointCounts} from '../engine/ensemble.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {stageViews} from '../visualizers/registry.ts'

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
  if(s.trigger==='View'){
    const f=s.figure,moves=' Changing a voice’s turns, or the voice count, can move the others in its group.',bass=' Bass voices keep the plain gate.'
    switch(s.view??'Orbits'){
      case 'Pendulums':return 'Each pendulum rings a bell beside the centre on both swings: a long-short lilt, still two notes a turn. Bass voices keep the centre.'
      case 'Strings':return 'A slanted bow plays each string on both passes. The fastest string of each group plays evenly; slower strings lilt more.'+moves+' Bass voices keep the centre.'
      case 'Orbits':return f?.tilt?'Gate tilt: a slanted gate line. The fastest voice of each group plays at the top and slower voices later in their turn, so a line-up becomes an even roll, still one note a turn.'+moves+bass
        :'Gate tilt is 0°, a straight gate: every voice plays at the top, as Play point. Turn the dial to slant it.'
      case 'Ripples':return f?.wave?'Wavefront: a wave from the centre reaches each voice later the slower it is, so a line-up becomes a roll that quickens outward, still one note a turn.'+moves+bass
        :'Wavefront is 0°: every pool plays together at the play point. Turn the dial to send a wave out.'
      case 'Cascade':return f?.terraces?'Terraces: each voice group lands on its own terrace, one after another, so a line-up becomes one chord a group, group by group, still one note a turn. With one voice group every voice shares one terrace.'+bass
        :'Terraces are 0°: every drop plays at the top, as Play point. Turn the dial to step the terraces.'
      case 'Spokes':return f?.breath?'Breath: one ring crosses every band at the same depth, and each voice plays as it passes it on the way in, once a turn. A line-up becomes a roll, fastest first; 180° puts the ring at the hub end.'+bass
        :'Breath is 0°: each voice plays at the rim of its band, as Play point. Turn the dial to move the ring inward.'
      case 'Lissajous':return f?.knot?'Knot: each voice walks a cell of '+f.knot+' turns, one long gap and '+(f.knot-1)+' short ('+knotGaps(f.knot)+' of a turn), still one note a turn. The scene returns once every voice has finished its cells, up to '+f.knot+' cycles.'+bass
        :'Figure ratio is off: every voice plays where its figure starts, as Play point. Choose a ratio to tie a knot.'
      case 'Plate':return 'Plate keeps the plain gate: each wheel plays once a turn as it touches the plate. Its patterns follow pitch, and timing never does.'
      case 'Seeds':return 'Seeds keeps the plain gate: each voice plays once a turn as it drops a seed. Its spiral follows pitch, and timing never does.'
      case 'Orrery':return stageViews.orrery?.notes.view??''
      case 'Moiré':return stageViews.moire?.notes.view??''
      case 'Billiards':return stageViews.billiards?.notes[f?.slope?'view':'off']??''
      case 'Farey':return stageViews.farey?.notes.view??''
      case 'Ringing':return stageViews.ringing?.notes[!f?.method?'off':ringBand(s,f.method).some(Boolean)?'view':'alone']??''
      case 'Epicycles':return 'Epicycles keeps the plain gate: each arm plays once a turn as it points straight up. Its chain follows pitch, and timing never does.'
    }
  }
  if(s.view==='Plate'&&(!s.trigger||s.trigger==='Top'))return 'Each voice is a small wheel at the plate’s edge and plays once a turn as it touches the plate. The plate rings in that voice’s mode and the sand gathers on its lines: low notes draw simple figures, high notes intricate ones.'
  if(s.view==='Seeds'&&(!s.trigger||s.trigger==='Top'))return 'Each voice travels its own run of a sunflower’s spiral, a golden angle round each turn, and drops a seed where it plays, low notes near the centre and high notes near the rim. The head is whole at the reunion, then starts again.'
  if(s.view==='Orrery'&&stageViews.orrery&&(!s.trigger||s.trigger==='Top'))return stageViews.orrery.notes.plain
  if(s.view==='Orrery'&&stageViews.orrery&&s.trigger==='Angle')return stageViews.orrery.notes.angle
  if(s.view==='Billiards'&&stageViews.billiards&&(!s.trigger||s.trigger==='Top'))return stageViews.billiards.notes.plain
  if(s.view==='Moiré'&&stageViews.moire&&(!s.trigger||s.trigger==='Top'))return stageViews.moire.notes.plain
  if(s.view==='Farey'&&stageViews.farey&&(!s.trigger||s.trigger==='Top'))return stageViews.farey.notes.plain
  if(s.view==='Ringing'&&stageViews.ringing&&(!s.trigger||s.trigger==='Top'))return stageViews.ringing.notes.plain
  if(s.view==='Epicycles'&&(!s.trigger||s.trigger==='Top'))return 'Each voice is an arm pinned to the tip of the one inside it, the bass longest at the centre, and plays once a turn as its arm points straight up. The last arm’s tip draws a figure that closes as the voices come home together, then starts again.'
  if(s.view==='Spokes'&&(!s.trigger||s.trigger==='Top'))return 'Each voice moves in and out along its spoke and plays once a turn as it reaches the rim of its band. A faint ring marks each rim.'
  if(s.trigger==='Custom')return 'Diamonds mark the selected positions. A closing ring predicts a sounding hit. Edit individual voices in Parts.'
  if(s.trigger==='Geometry'){
    if(s.targets?.[s.view??'Orbits'])return 'Active targets are marked with diamonds. A shrinking ring signals an approaching note.'
    switch(s.view){
      case 'Strings':return 'Each string sounds at the upper and lower ends of its travel.'
      case 'Pendulums':return 'Each pendulum sounds as it reverses direction at either end.'
      case 'Cascade':return 'Each falling light plays when it touches its landing pool.'
      case 'Spokes':return 'Each voice plays at both ends of its band: at the rim and at the hub end.'
      case 'Plate':return 'Each wheel plays as it touches the plate and again on its far side.'
      case 'Seeds':return 'Each voice plays as it drops its seed and again halfway to the next.'
      case 'Epicycles':return 'Each arm plays as it points straight up and again as it points straight down.'
      case 'Billiards':return 'Each ball plays as it meets a cushion and again as it crosses the middle of its table.'
      case 'Farey':return 'Each voice plays as it touches the rim and again at its deepest, halfway to the next touch.'
      case 'Ringing':return 'Each voice plays as it touches the edge and again at its deepest, halfway to the next touch.'
      case 'Lissajous':return 'Each curve plays at all four crossings of its horizontal axis.'
      case 'Ripples':return 'Each pool releases a wave twice per turn.'
      default:return 'An orbit plays at the top and bottom of its path.'
    }
  }
  if(s.trigger==='Angle')return 'Voices play together when one passes another in angular phase. Matching rings show the approaching meeting.'
  if(s.trigger==='Intersection')return 'Each voice plays where its orbit crosses the next path, even if the other voice is elsewhere.'
  return 'One strike per turn. Watch for a ring closing around a diamond. A pass without a ring is silent.'
}

// Knot gaps in turns: one long, the rest short (3: 5/3, 2/3, 2/3).
function knotGaps(a:number){return [a+a-1+'/'+a,...Array(a-1).fill(a-1+'/'+a)].join(', ')}
// Choosing View rhythm seeds the once-a-turn figures (absent, they keep the
// plain gate, so scenes saved before them sound as before).
export function triggerPatch(s:Score,trigger:Score['trigger']):Partial<Score>{
  return trigger==='View'?{trigger,figure:{...figureStart,...s.figure}}:{trigger}
}
// View rhythm: each view's one figure dial, in degrees of a turn, or its choices (0 is the plain gate).
const figureDials={Pendulums:['bell','Bell angle',80],Strings:['bow','Bow angle',80],Orbits:['tilt','Gate tilt',90],
  Ripples:['wave','Wavefront',90],Cascade:['terraces','Terraces',90],Spokes:['breath','Breath',180]} as const
const figureChoices:{[V in NonNullable<Score['view']>]?:['knot'|'slope'|'share'|'method',string,string,[number,string][]]}={
  Lissajous:['knot','Figure ratio','Off',knotRatios.map(n=>[n,n+':'+(n-1)])],
  Billiards:['slope','Slope','Off',Object.entries(slopeFamilies).map(([n,[lead]])=>[+n,lead.join(':')])],
  Farey:['share','Voices per fraction','All',[[1,'1'],[2,'2'],[3,'3']]],
  Ringing:['method','Method','Off',ringMethods]}
export function ViewFigure({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const view=s.view??'Orbits'
  const choice=figureChoices[view]
  if(choice){
    const [key,label,none,choices]=choice,a=s.figure?.[key]??0
    const set=(n:number)=>{const {[key]:_,...rest}=s.figure??{};change({figure:n?{...rest,[key]:n}:rest})}
    return <div className="pointPresets"><strong>{label} <Hint name={label}/></strong>
      <div className="choices">{[[0,none] as const,...choices].map(([n,name])=><button key={n} aria-pressed={a===n} data-help={label}
        onClick={()=>set(n)}>{name}</button>)}</div>
      {view==='Ringing'&&<button data-tool="Ring together" onClick={()=>{const patch=stageViews.ringing?.together(s);if(patch)change(patch)}}>Ring together</button>}</div>
  }
  if(!(view in figureDials))return null
  const [key,label,max]=figureDials[view as keyof typeof figureDials]
  return <div className="dials">
    <Dial label={label} min={0} max={max} unit="°" value={s.figure?.[key]??figureDefaults[key]} set={v=>change({figure:{...s.figure,[key]:v}})}/>
  </div>
}

const locations={
  Pendulums:[['Left edge',75],['Center',0,50],['Right edge',25]],
  Strings:[['Top',75],['Middle',0,50],['Bottom',25]],
  Orbits:[['Top',0],['Right',25],['Bottom',50],['Left',75]],
  Cascade:[['Release',0],['Midair',25,75],['Landing',50]],
  Spokes:[['Rim',0],['Midway',25,75],['Hub',50]],
  Plate:[['Touch',0],['Sides',25,75],['Far side',50]],
  Seeds:[['Seed',0],['Between',25,75],['Halfway',50]],
  Billiards:[['Cushion',0],['Between',25,75],['Middle',50]],
  Epicycles:[['Up',0],['Sides',25,75],['Down',50]],
  Farey:[['Rim',0],['Midway',25,75],['Deepest',50]],
  Ringing:[['Edge',0],['Midway',25,75],['Deepest',50]],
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
    <div>{(locations[view as keyof typeof locations]??locations.Orbits).map(([label,...values])=>{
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
  Billiards:'0° is where each ball meets a cushion and 180° the middle of its table.',
  Ringing:'0° is where each voice touches the edge and 180° its deepest.',
  Epicycles:'0° is where each arm points straight up from its joint and 180° straight down; an arm that spins back passes 270° before 90°.',
  Seeds:'0° is where each voice drops its seed; a turn carries it a golden angle round the head to the next, and 180° is halfway.',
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
    <p>{pointPlaces[s.view??'Orbits']??pointPlaces.Orbits} {count===null&&s.trigger==='Custom'?'These are your own points; Rotate points turns them all. ':''}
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
  Petals:'0° is the top petal, 90° a quarter of the way round, 180° halfway.',
  Square:'0° is the middle of the top side, 90° the middle of the right side, and 45° a corner.',
  Rectangle:'0° is the middle of the top side, 90° the middle of the right side.',
  Cross:'0° is the middle of the top side, 90° the middle of the right side.'}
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
