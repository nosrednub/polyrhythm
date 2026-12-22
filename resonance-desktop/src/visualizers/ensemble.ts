import {pathGate,travelSign,groupAudible,conductor,orbitTiming,population,type Ensemble} from '../engine/ensemble.ts'
import {palettes,playbackBpm,note,type Score} from '../engine/score.ts'
import {cycleBeats} from '../engine/rhythm.ts'

const turnAngle=Math.PI*2
export function outline(p:Ensemble,u:number){
  if(p.anchors){
    const vertices=p.anchors,step=(u-Math.floor(u))*vertices.length
    const j=Math.floor(step),f=step-j
    const a=vertices[j%vertices.length],b=vertices[(j+1)%vertices.length]
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  }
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
// Voice order keeps note 1 inside. Only drawing moves, never timing or pitch.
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
// slots places note n on lane slots[n]; without it note n takes lane n.
export function ensembleLanes(p:Ensemble,camera:Score['camera'],size:number,slots?:number[]){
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
      const h=z*cy-x*sy,depth=h*cx+y*sx,scale=3.8/(3.8-depth)
      return {x:(x*cy+z*sy)*size*scale,y:(y*cx-h*sx)*size*scale,depth,scale}
    }
  })
}

export function drawEnsemble(c:CanvasRenderingContext2D,s:Score,b:number,R:number,conducting=true){
  const p=s.ensemble!,camera=s.camera,pal=palettes[s.palette],total=population(p)
  const size=R*(camera?camera.zoom*.0084:1),lap=cycleBeats(s),seconds=60/playbackBpm(s)
  const selected=conducting&&p.clock==='Strike'&&s.progression?.length?conductor(p):-1
  const radius=Math.max(1.7,Math.min(6,R*.021,46/Math.sqrt(total)))
  const slots=noteSlots(s),inward=slots.map((_,n)=>n).sort((a,b)=>slots[a]-slots[b])
  const lanes=ensembleLanes(p,camera,size,slots)
  type Point=ReturnType<typeof lanes[number]>
  function line(points:Point[],color:string,alpha:number,width=1){
    c.beginPath()
    for(const v of points)c.lineTo(v.x,v.y)
    c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()
  }
  function ring(v:Point,r:number,col:string,alpha:number,width=1){
    c.beginPath();c.arc(v.x,v.y,r,0,turnAngle)
    c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  const strike=pathGate(p),gates=lanes.map(l=>l(strike))
  // Straight bends each lane near the strike point, so draw polygon edges with more points.
  const fine=p.strikeLine==='Straight'&&!!p.twist
  const segments=p.anchors?.length&&!fine?p.anchors.length:(p.path==='Star'||p.path==='Polygon')&&!fine&&!p.anchors?p.sides*2:Math.max(96,p.sides*12,(p.anchors?.length??0)*12)
  const stride=Math.ceil(p.notes/96)
  for(let n=0;n<p.notes;n++){
    if(slots[n]%stride&&slots[n]!==p.notes-1&&n!==selected%p.notes)continue
    const track=Array.from({length:segments+1},(_,j)=>lanes[n](j/segments))
    line(track,'#c4e1ec',Math.min(.23,4/p.notes),.85)
  }
  line(inward.map(n=>gates[n]),'#ffe5ac',.62,1.3)
  for(const [n,v] of gates.entries()){
    const active=n===selected%p.notes
    if(!active&&slots[n]%stride)continue
    const r=active?7:Math.min(3.8,45/p.notes)
    line([{...v,y:v.y-r},{...v,x:v.x+r},{...v,y:v.y+r},{...v,x:v.x-r},{...v,y:v.y-r}],'#ffdfa1',active?1:.78,active?2:1)
  }
  const points=[]
  let strand:Point[]=[]
  for(let i=0;i<total;i++){
    const {group,first,period}=orbitTiming(p,i,lap)
    const n=i%p.notes,phase=(b-first)/period,u=phase-Math.floor(phase)
    const sign=travelSign(p,group)
    const at=(t:number)=>lanes[n](strike+sign*(p.motion==='Ease'?t-.71*Math.sin(t*turnAngle)/turnAngle:t))
    const v=at(u),color=pal[group%pal.length],gate=gates[n]
    const audible=groupAudible(p,group)
    if(!audible){
      if(i===selected)ring(v,radius+5,'#ffe7a9',1,1.8)
      ring(v,radius,color,.28)
      continue
    }
    const age=u*period*seconds,until=(1-u)*period*seconds,lead=s.cueSeconds??2
    if(lead&&until<lead)ring(gate,6+until/lead*15,color,.8*(1-until/lead))
    if(phase>=0&&age<1)ring(gate,5+age*32,color,1-age,1.8)
    if(s.trail){
      const length=.055*s.trail/100
      line([at(u-length),at(u-length*.5),v],color,.4,radius*.72)
    }
    strand.push(v)
    if(n===p.notes-1){
      if(s.links)line(strand,color,s.links*.007,1.35)
      strand=[]
    }
    points.push({...v,color,selected:i===selected,flash:phase>=0?Math.max(0,1-age*2):0})
  }
  for(const v of points.sort((a,b)=>a.depth-b.depth)){
    const r=radius*v.scale*(1+v.flash*.69)
    if(v.selected)ring(v,r+5,'#ffe7a9',1,1.8)
    c.globalAlpha=1
    if(s.glow){
      c.shadowColor=v.color;c.shadowBlur=r*s.glow*.052
    }
    c.beginPath();c.arc(v.x,v.y,r,0,turnAngle);c.fillStyle=v.color;c.fill()
    c.shadowBlur=0
    c.beginPath();c.arc(v.x-r*.15,v.y-r*.15,r*.44,0,turnAngle);c.fillStyle='#fff8e5';c.fill()
  }
}
