import {pathGate,travelSign,conductor,orbitTiming,population,gateTurns,type Ensemble} from '../engine/ensemble.ts'
import {seenGroup,unfoldLevel} from '../engine/unfold.ts'
import {palettes,playbackBpm,note,type Score} from '../engine/score.ts'
import {lapBeats} from '../engine/rhythm.ts'
import {drawBody} from './body.ts'
import type {Lens} from './lens.ts'

const turnAngle=Math.PI*2
// Paths with straight sides and softly rounded corners, walked at constant speed clockwise from
// the middle of the top side. Every corner is square, turning in or out.
type XY=[number,number]
function rounded(corners:XY[],radius:number){
  const parts:{length:number;at:(t:number)=>XY}[]=[]
  let from:XY=[0,corners[0][1]]
  const line=(a:XY,b:XY)=>parts.push({length:Math.hypot(b[0]-a[0],b[1]-a[1]),at:t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]})
  corners.forEach(([x,y],j)=>{
    const [nx,ny]=corners[(j+1)%corners.length],px=Math.sign(x-from[0]),py=Math.sign(y-from[1]),qx=Math.sign(nx-x),qy=Math.sign(ny-y)
    line(from,[x-px*radius,y-py*radius])
    parts.push({length:radius*Math.PI/2,at:t=>{
      const c=1-Math.cos(t*Math.PI/2),d=1-Math.sin(t*Math.PI/2)
      return [x+radius*(qx*c-px*d),y+radius*(qy*c-py*d)]
    }})
    from=[x+qx*radius,y+qy*radius]
  })
  line(from,[0,corners[0][1]])
  const whole=parts.reduce((a,v)=>a+v.length,0)
  return (u:number)=>{
    let d=(u-Math.floor(u))*whole,k=0
    while(k<parts.length-1&&d>parts[k].length)d-=parts[k++].length
    return parts[k].at(Math.min(1,d/parts[k].length))
  }
}
const arm=.42
const sided:Partial<Record<Ensemble['path'],(u:number)=>XY>>={
  Square:rounded([[.88,-.88],[.88,.88],[-.88,.88],[-.88,-.88]],.2),
  Rectangle:rounded([[1.16,-.72],[1.16,.72],[-1.16,.72],[-1.16,-.72]],.2),
  Cross:rounded([[arm,-1],[arm,-arm],[1,-arm],[1,arm],[arm,arm],[arm,1],[-arm,1],[-arm,arm],[-1,arm],[-1,-arm],[-arm,-arm],[-arm,-1]],.14)
}
export function outline(p:Pick<Ensemble,'path'|'sides'|'anchors'>,u:number){
  if(p.anchors){
    const vertices=p.anchors,step=(u-Math.floor(u))*vertices.length
    const j=Math.floor(step),f=step-j
    const a=vertices[j%vertices.length],b=vertices[(j+1)%vertices.length]
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  }
  const own=sided[p.path]
  if(own)return own(u)
  const a=u*turnAngle
  if(p.path==='Pendulum'){
    // The gate is at one turning point. The return trip ends there too.
    const swing=-1.16*Math.cos(a)
    return [Math.sin(swing),1.7*Math.cos(swing)-1.18]
  }
  if(p.path==='Circle')return [Math.sin(a),-Math.cos(a)]
  if(p.path==='Petals'){
    const r=.78+.22*Math.cos(a*p.sides)
    return [r*Math.sin(a),-r*Math.cos(a)]
  }
  const star=p.path==='Star',m=p.sides*(star?2:1)
  const j=Math.floor(u*m),t=u*m-j
  const left=star&&j%2?.56:1,right=star&&(j+1)%2?.56:1
  const x=turnAngle*j/m,y=turnAngle*(j+1)/m
  return [(1-t)*left*Math.sin(x)+t*right*Math.sin(y),-(1-t)*left*Math.cos(x)-t*right*Math.cos(y)]
}

// Pitch layout for a phrase: each note's lane, 0 innermost. Low inside puts
// the phrase's lowest note on the inner lane and its highest outside, so
// Ascending sweeps outward, Descending inward and Up and down out and back.
// Voice order keeps note 1 inside. The notes of a phrase share one path speed,
// so Speed order draws as Low inside. Only drawing moves, never timing or pitch.
export function noteSlots(s:Score){
  const p=s.ensemble!,notes=Array.from({length:p.notes},(_,n)=>n)
  const layout=s.pitchLayout??'Low inside'
  if(layout==='Voice order')return notes
  const pitch=notes.map(n=>note(s,n,0,0).midi)
  const order=notes.slice().sort((a,b)=>pitch[a]-pitch[b]||a-b)
  if(layout==='High inside')order.reverse()
  const slots:number[]=[]
  order.forEach((n,slot)=>{slots[n]=slot})
  return slots
}
// One function per note lane, from path phase u to a projected point.
// slots places note n on lane slots[n]; without it note n takes lane n. lens: leave the perspective to the lens (Motion).
export function ensembleLanes(p:Ensemble,camera:Score['camera'],size:number,slots?:number[],lens=false){
  const yaw=(camera?.yaw??0)*Math.PI/180,pitch=(camera?.pitch??0)*Math.PI/180
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch)
  const strike=pathGate(p),straight=p.strikeLine==='Straight'
  return Array.from({length:p.notes},(_,n)=>{
    const f=p.notes===1?1:(slots?.[n]??n)/(p.notes-1),r=.29+.71*f
    const twist=(f-1)*p.twist*Math.PI/180
    return (u:number)=>{
      // Straight eases the twist to zero at the strike point and back to full
      // twist opposite it, so every lane meets the gate on one ray from the centre.
      const theta=straight?twist*(1-Math.cos(turnAngle*(u-strike)))/2:twist
      const co=r*Math.cos(theta),si=r*Math.sin(theta)
      const [a,d]=outline(p,u)
      const x=a*co-d*si,y=a*si+d*co
      const z=camera?p.depth*.01*((f-.5)*.91+.24*Math.sin(turnAngle*u*3+theta)):0
      const h=z*cy-x*sy,depth=h*cx+y*sx,scale=lens?1:3.8/(3.8-depth)
      return {x:(x*cy+z*sy)*size*scale,y:(y*cx-h*sx)*size*scale,depth,scale}
    }
  })
}

// Body i of a pattern at beat b: its note lane n, its path phase u, and at(t),
// the point at path phase t on its lane, through along(t), the outline
// position with travel and easing applied. The body, its trail and the layout
// tests (visual-layout.test.mjs) all read it.
export function patternBody(p:Ensemble,lanes:ReturnType<typeof ensembleLanes>,i:number,b:number,lap:number){
  const {group,first,period}=orbitTiming(p,i,lap)
  const n=i%p.notes,phase=(b-first)/period,u=phase-Math.floor(phase)
  const strike=pathGate(p),sign=travelSign(p,group)
  const along=(t:number)=>strike+sign*(p.motion==='Ease'?t-.71*Math.sin(t*turnAngle)/turnAngle:t)
  return {group,n,phase,u,period,along,at:(t:number)=>lanes[n](along(t))}
}
// Where each strike point sits on the path: the place a note reaches at that
// fraction of its lap (patternBody's along). Points are whole divisions of the
// lap, so either direction of travel passes the same places.
export function gatePhases(p:Ensemble){
  const strike=pathGate(p)
  return gateTurns(p).map(t=>strike+(p.motion==='Ease'?t-.71*Math.sin(t*turnAngle)/turnAngle:t))
}
// A trail runs back along its lane in sixteen steps and through every corner
// it passes (the vertices of a polygon, star or drawn path), so it bends with
// the path; a chord of three points cut across corners and stuck out of it.
export function trailPoints<T>(p:Ensemble,lane:(u:number)=>T,along:(t:number)=>number,u:number,length:number){
  const m=p.anchors?.length??(p.path==='Polygon'?p.sides:p.path==='Star'?p.sides*2:0),points:T[]=[]
  let last=along(u-length)
  points.push(lane(last))
  for(let j=1;j<=16;j++){
    const next=along(u-length*(16-j)/16)
    if(m){
      const lo=Math.min(last,next)*m,hi=Math.max(last,next)*m,corners:number[]=[]
      for(let k=Math.floor(lo)+1;k<hi;k++)corners.push(k/m)
      if(next<last)corners.reverse()
      for(const v of corners)points.push(lane(v))
    }
    points.push(lane(next))
    last=next
  }
  return points
}

export function drawEnsemble(c:CanvasRenderingContext2D,s:Score,b:number,R:number,conducting=true){
  const p=s.ensemble!,camera=s.camera,pal=palettes[s.palette],total=population(p)
  const size=R*(camera?camera.zoom*.0084:1),lap=lapBeats(s),seconds=60/playbackBpm(s)
  const selected=conducting&&p.clock==='Strike'&&s.progression?.length?conductor(p):-1
  const radius=Math.max(1.9,p.parting?Math.min(7.5,R*.019,56/Math.sqrt(total)):Math.min(7,R*.023,50/Math.sqrt(total)))
  const slots=noteSlots(s),inward=slots.map((_,n)=>n).sort((a,b)=>slots[a]-slots[b])
  // Under Motion a 3D pattern keeps its own depth as the lens turns it (lens.ts).
  const lens=camera&&'point' in c?c as unknown as Lens:undefined
  const lanes=ensembleLanes(p,camera,size,slots,!!lens),deep=(v:{depth:number})=>{if(lens)lens.lift=v.depth*size}
  type Point=ReturnType<typeof lanes[number]>
  function line(points:Point[],color:string,alpha:number,width=1){
    c.beginPath()
    for(const v of points){deep(v);c.lineTo(v.x,v.y)}
    c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()
  }
  function ring(v:Point,r:number,col:string,alpha:number,width=1){
    deep(v);c.beginPath();c.arc(v.x,v.y,r,0,turnAngle)
    c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  // One set of diamonds per strike point (Points per lap); the first is the strike point itself.
  const places=gatePhases(p),many=places.length,gateSets=places.map(u=>lanes.map(l=>l(u)))
  // Straight bends each lane near the strike point, so draw polygon edges with more points.
  const fine=p.strikeLine==='Straight'&&!!p.twist
  const segments=p.anchors?.length&&!fine?p.anchors.length:(p.path==='Star'||p.path==='Polygon')&&!fine&&!p.anchors?p.sides*2:Math.max(sided[p.path]?240:96,p.sides*12,(p.anchors?.length??0)*12)
  const stride=Math.ceil(p.notes/96)
  for(let n=0;n<p.notes;n++){
    if(slots[n]%stride&&slots[n]!==p.notes-1&&n!==selected%p.notes)continue
    const track=Array.from({length:segments+1},(_,j)=>lanes[n](j/segments))
    line(track,'#c4e1ec',Math.min(.23,4/p.notes),.85)
  }
  for(const [m,set] of gateSets.entries()){
    line(inward.map(n=>set[n]),'#ffe5ac',.62,1.3)
    for(const [n,v] of set.entries()){
      const active=!m&&n===selected%p.notes
      if(!active&&slots[n]%stride)continue
      const r=active?7:Math.min(3.8,45/p.notes)
      line([{...v,y:v.y-r},{...v,x:v.x+r},{...v,y:v.y+r},{...v,x:v.x-r},{...v,y:v.y-r}],'#ffdfa1',active?1:.78,active?2:1)
    }
  }
  const points=[]
  let strand:Point[]=[],before=0
  for(let i=0;i<total;i++){
    const {group,n,phase,u,period,along,at}=patternBody(p,lanes,i,b,lap)
    // Parting: a colour a copy, and copy 1 drawn last, so notes stacked together show its colour.
    const copy=p.parting?Math.floor(i/p.notes)%p.copies:0,v=at(u),color=pal[(p.parting?group*p.copies+copy:group)%pal.length]
    const on=seenGroup(s,group,b)
    if(!on){
      if(i===selected)ring(v,radius+5,'#ffe7a9',1,1.8)
      ring(v,radius,color,.28)
      continue
    }
    // Unfold: a strike passed or to come while the group is away does not sound.
    const heard=(beat:number)=>unfoldLevel(s,i,beat)>0?1:0
    // The last strike point passed and the next one: with several a lap, a note
    // strikes those it passes before its first lap too, after the start.
    const m=many>1?Math.floor(u*many):0,last=gateSets[m][n],next=gateSets[(m+1)%many][n]
    const age=(u-m/many)*period*seconds,until=((m+1)/many-u)*period*seconds,lead=s.cueSeconds??2
    const struck=many>1?b-(u-m/many)*period>1e-9:phase>=0
    if(lead&&until<lead)ring(next,6+until/lead*15,color,on*.8*(1-until/lead)*heard(b+until/seconds))
    if(struck&&age<1)ring(last,5+age*32,color,on*(1-age)*heard(b-age/seconds),1.8)
    if(s.trail){
      const length=.055*s.trail/100
      c.lineJoin='round'
      line(trailPoints(p,lanes[n],along,u,length),color,on*.34,radius*.6)
      c.lineJoin='miter'
    }
    // Parting: neighbours on a strand are joined while they stay near, so strands dissolve and
    // form again instead of crossing the stage.
    if(p.parting){
      const gap=Math.abs(phase-before-Math.round(phase-before)),near=1-gap/.22
      if(n&&near>0&&(s.links||s.chains))line([strand[0],v],color,on*Math.max(s.links*.007,s.chains?.4:0)*Math.min(1,near*2),1.35)
      strand=[v];before=phase
    }else strand.push(v)
    if(n===p.notes-1&&!p.parting){
      // Chains show this strand even with Links at zero.
      if(s.links||s.chains)line(strand,color,on*Math.max(s.links*.007,s.chains?.3:0),1.35)
      strand=[]
    }
    points.push({...v,color,on,copy,selected:i===selected,flash:struck?Math.max(0,1-age*2)*heard(b-age/seconds):0})
  }
  for(const v of points.sort((a,b)=>a.depth-b.depth||b.copy-a.copy)){
    const r=radius*v.scale
    if(v.selected)ring(v,r+5,'#ffe7a9',1,1.8)
    if(v.on<1)ring(v,r,v.color,.28*(1-v.on))
    deep(v);drawBody(c,v.x,v.y,r,v.color,s.glow/160,v.flash,v.on)
  }
  if(lens)lens.lift=undefined
}
