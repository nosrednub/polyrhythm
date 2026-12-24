import type {Score} from '../engine/score.ts'
import type {AlignClock} from '../engine/rhythm.ts'
import {playbackBpm} from '../engine/score.ts'
import {orbitShape} from '../engine/rhythm.ts'
import {trackCorner} from './lanes.ts'
import {holdStill} from './detail.ts'
import {stageViews} from './registry.ts'

// Motion (Visuals, Score.motion): the whole figure sways, turns or tumbles in space, in every view.
// The stage (orbits.ts) hands the views a Lens in place of the canvas context while the pose is not
// flat. The views draw as they always do, on a flat sheet; the lens curves the sheet into a shallow
// bowl (so nested rings, strings and pools sit at their own depths), turns it, and puts every point
// through one perspective. Strikes, targets, trails and bodies all go through the same point(), so a
// strike still lands on its target, and orbits.ts sends the click targets through it too.
// The pose is a function of the scene and the beat alone, and comes round with the reunions.

// spin: round the figure's own axis; yaw and pitch: the lean, radians; bowl: the sheet's depth, a share of R.
// near: how many times larger than the whole stage; x and y: the point then in the middle, shares of R.
export interface Pose {spin:number;yaw:number;pitch:number;bowl:number;near:number;x:number;y:number}
export const flatPose:Pose={spin:0,yaw:0,pitch:0,bowl:0,near:1,x:0,y:0}
export const isFlat=(p:Pose)=>Math.abs(p.yaw)+Math.abs(p.pitch)+Math.abs(p.bowl)+Math.abs(p.near-1)<1e-4&&Math.abs(Math.sin(p.spin/2))<1e-4
const lensTau=2*Math.PI
// The beats one round of the motion takes: a whole share of the time between reunions, or a whole number
// of them when they come quickly, near 80 s at speed 40 and never under about half a minute. 0: stopped.
export function motionRound(s:Score,clock:AlignClock):number{
  const speed=s.motion?.speed??0
  if(!speed)return 0
  const want=240/(1+speed/20)*playbackBpm(s)/60,n=want/clock.period
  return !clock.exact?want:n<1?clock.period/Math.round(1/n):clock.period*Math.round(n)
}
// The share of a round done at a beat, 0 at a reunion.
export function motionShare(s:Score,clock:AlignClock,b:number):number{
  const round=motionRound(s,clock)
  if(!round)return 0
  // Where the reunions fall on the transport; rounding at a reunion must not skip one.
  let from=clock.exact?(b-clock.lap)%clock.period:0
  if(clock.period-Math.abs(from)<1e-6*clock.period)from=0
  const u=(b-from)/round
  return u-Math.floor(u)
}
// Closer look comes nearer, so fine lines part; a line keeps its width as the space between lines grows.
// Sway faces the front at each reunion and swings to both sides in a slow figure of eight; Turn leans back and
// goes once round; Tumble leans every way in turn as it rolls the other way. Never far enough to be seen edge on.
export function motionPose(s:Score,clock:AlignClock,b:number):Pose{
  const m=s.motion
  if(!m)return flatPose
  const a=lensTau*motionShare(s,clock,b),k=m.amount/100,bowl=.42*k
  if(m.kind==='Closer look'){
    // Out at the reunion, close from a third to two thirds of the round, along the notes as it goes. At speed 0 it stays close.
    const u=motionRound(s,clock)?a/lensTau:.5,v=Math.max(0,Math.min(1,(.5-Math.abs(u-.5)-.04)/.3)),e=v*v*(3-2*v),near=1+1.25*k*e
    const [y,side]=lensPlace(s)
    return {...flatPose,near,x:side*Math.sin(a)*(1-1/near),y:y*(1-1/near)}
  }
  return {...flatPose,...m.kind==='Sway'?{spin:0,yaw:.62*k*Math.sin(a),pitch:.36*k*Math.sin(2*a),bowl}:
    m.kind==='Turn'?{spin:a,yaw:0,pitch:1.02*k,bowl}:
    {spin:-a,yaw:.78*k*Math.sin(a),pitch:.78*k*Math.cos(a),bowl}}
}
// Closer look: where the notes strike, by view: the height the camera leans to and how far it goes to each side.
function lensPlace(s:Score):[number,number]{
  const view=s.ensemble||s.conversation||s.harmonograph||s.piece?'':s.view??'Orbits'
  return ['Orbits','Orrery','Moiré'].includes(view)?[-1.02,.6]:['Pendulums','Strings','Cascade','Lissajous','Ripples'].includes(view)?[view==='Cascade'?.8:0,1.35]:[0,1]
}
// From one pose to another (a setting changed, Hold still): u 0 to 1, by the shorter way round.
export function blendPose(a:Pose,b:Pose,u:number):Pose{
  const e=u*u*(3-2*u),mix=(x:number,y:number)=>x+(y-x)*e,d=b.spin-a.spin
  return {spin:a.spin+(d-lensTau*Math.round(d/lensTau))*e,yaw:mix(a.yaw,b.yaw),pitch:mix(a.pitch,b.pitch),bowl:mix(a.bowl,b.bowl),near:mix(a.near,b.near),x:mix(a.x,b.x),y:mix(a.y,b.y)}
}

// Views as wide as the stage draw smaller as they turn on their side, so nothing leaves it.
export function lensFit(s:Score,pose:Pose,w:number,h:number):number{
  const R=Math.min(w,h)*.436,own=!s.ensemble&&!s.conversation&&!s.harmonograph
  const wide=own&&(s.piece?['Timeline','Snowfall'].includes(s.piece.view??''):['Strings','Cascade','Lissajous','Ripples'].includes(s.view??''))?Math.max(R,w*.45):own&&s.view==='Pendulums'?Math.max(R,Math.min(w*.45,1.4*R)):R
  const co=Math.abs(Math.cos(pose.spin)),si=Math.abs(Math.sin(pose.spin)),x=wide*co+R*si*.6,y=wide*si*.85+R*co*.6
  // The sheet's lift at that side, and how much larger the side turned toward the eye is drawn.
  const sy=Math.abs(Math.sin(pose.yaw)),z=pose.bowl*R*(Math.sqrt((wide/R)**2+.12)-.8)
  const near=1/(1-Math.min(.5,(x*sy+y*Math.abs(Math.sin(pose.pitch))*.5+z)/(3.4*R)))
  const fit=Math.min(1,w*.485/((x*Math.cos(pose.yaw)+z*sy)*near),h*.49/(y*Math.cos(pose.pitch)*near)),path=orbitShape(s)
  if(!path)return fit
  // A straight-sided path (Orbit path) makes room for its corners while it is turned from square on,
  // at one size for most of a round, so it does not pulse as each corner passes.
  const u=Math.min(1,Math.abs(pose.spin-lensTau*Math.round(pose.spin/lensTau))/.4)
  return fit/(1+(trackCorner(path,w,R)-1)*u*u*(3-2*u))
}
type Matrix=[number,number,number,number,number,number]
// A path is runs of projected points (x, y, depth, scale), whole circles and small squares, which stay flat to the eye.
type Run={kind:'line';points:number[];closed:boolean}|{kind:'disc';x:number;y:number;r:number;lift?:number}|{kind:'dot';at:number[];w:number;h:number}
const lensMembers=['lineCap','lineJoin','font','textAlign','textBaseline','shadowColor','shadowBlur','globalCompositeOperation','imageSmoothingEnabled','imageSmoothingQuality'] as const

// A glow faces the eye, as the disc it fills does.
class LensGradient {
  private stops:[number,string][]=[]
  private at:number[]
  constructor(at:number[]){this.at=at}
  addColorStop(u:number,col:string){this.stops.push([u,col])}
  on(c:CanvasRenderingContext2D,spot:(x:number,y:number)=>number[],zoom:number){
    const v=this.at,round=v.length===6,a=spot(round?v[3]:v[0],round?v[4]:v[1]),z=zoom*a[3],b=round?a:spot(v[2],v[3])
    const g=round?c.createRadialGradient(a[0]+(v[0]-v[3])*z,a[1]+(v[1]-v[4])*z,v[2]*z,a[0],a[1],v[5]*z):c.createLinearGradient(a[0],a[1],b[0],b[1])
    for(const s of this.stops)g.addColorStop(...s)
    return g
  }
}
type LensInk=string|CanvasGradient|CanvasPattern|LensGradient
export class Lens {
  globalAlpha=1
  lineWidth=1
  // A point's own depth toward the eye, for a view that has one (Repeating groups in 3D); else the bowl's.
  lift?:number
  private m:Matrix=[1,0,0,1,0,0]
  private kept:{m:Matrix;alpha:number;width:number;ink:Lens['ink']}[]=[]
  private runs:Run[]=[]
  private pen?:number[]
  private last?:[number,number]
  private r:number[]
  private far:number
  private c:CanvasRenderingContext2D
  private R:number
  private pose:Pose
  // fine: whether a long line dims along its length as it recedes, or all at once (Light).
  private fine:boolean
  private fit:number
  private flat:boolean
  constructor(c:CanvasRenderingContext2D,R:number,pose:Pose,fine=true,fit=1){
    this.c=c;this.R=R;this.pose=pose;this.fine=fine;this.fit=fit;this.flat=Math.abs(pose.bowl)+Math.abs(pose.yaw)+Math.abs(pose.pitch)<1e-4
    const {spin,yaw,pitch}=pose,cs=Math.cos(spin),ss=Math.sin(spin),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    // Spin, then yaw about the upright, then pitch: the top leans away as pitch grows.
    this.r=[cy*cs,-cy*ss,sy, cp*ss+sp*sy*cs,cp*cs-sp*sy*ss,-sp*cy, sp*ss-cp*sy*cs,sp*cs+cp*sy*ss,cp*cy]
    this.far=3.4*R
  }
  // The one projection: a point of the flat stage (R across, centred) to the screen, its depth toward the eye and its scale.
  point(x:number,y:number,lift?:number):[number,number,number,number]{
    const [a,b,c,d,e,f,g,h,i]=this.r,t=Math.hypot(x,y)/this.R
    const z=lift??this.pose.bowl*this.R*(Math.sqrt(t*t+.12)-.8)
    const depth=g*x+h*y+i*z,k=this.fit*this.far/(this.far-Math.min(depth,this.far*.6))*this.pose.near
    return [(a*x+b*y+c*z)*k-this.pose.x*this.pose.near*this.R,(d*x+e*y+f*z)*k-this.pose.y*this.pose.near*this.R,depth,k]
  }
  // Nearer a little brighter, farther dimmer.
  private light(depth:number){const u=depth/this.R;return Math.max(.42,Math.min(1.25,1+u*(u<0?.62:.35)))}
  private spot(x:number,y:number){
    const [a,b,c,d,e,f]=this.m
    return this.point(a*x+c*y+e,b*x+d*y+f,this.lift)
  }
  private get zoom(){const [a,b,c,d]=this.m;return Math.sqrt(Math.abs(a*d-b*c))}
  save(){this.c.save();this.kept.push({m:this.m,alpha:this.globalAlpha,width:this.lineWidth,ink:this.ink})}
  restore(){
    const k=this.kept.pop()
    if(!k)return
    this.c.restore();this.m=k.m;this.globalAlpha=k.alpha;this.lineWidth=k.width;this.ink=k.ink
  }
  transform(a:number,b:number,c:number,d:number,e:number,f:number){
    const [A,B,C,D,E,F]=this.m
    this.m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]
  }
  translate(x:number,y:number){this.transform(1,0,0,1,x,y)}
  rotate(a:number){const co=Math.cos(a),si=Math.sin(a);this.transform(co,si,-si,co,0,0)}
  scale(x:number,y:number){this.transform(x,0,0,y,0,0)}
  // Only its size matters to a view (how fine to draw a sheet of its own).
  getTransform(){const t=this.c.getTransform(),z=this.zoom;return {a:t.a*z,b:t.b*z,c:t.c*z,d:t.d*z,e:t.e,f:t.f}}

  beginPath(){this.runs=[];this.pen=undefined;this.last=undefined}
  private push(p:number[]){
    if(!this.pen)this.runs.push({kind:'line',points:this.pen=[],closed:false})
    this.pen.push(p[0],p[1],p[2],p[3])
  }
  moveTo(x:number,y:number){this.pen=undefined;this.push(this.spot(x,y));this.last=[x,y]}
  lineTo(x:number,y:number){
    const from=this.last
    // A long line bends with the sheet.
    if(from&&this.pen&&!this.flat){
      const n=Math.min(24,Math.floor(Math.hypot(x-from[0],y-from[1])*this.zoom/(.11*this.R)))
      for(let j=1;j<n;j++)this.push(this.spot(from[0]+(x-from[0])*j/n,from[1]+(y-from[1])*j/n))
    }
    this.push(this.spot(x,y));this.last=[x,y]
  }
  closePath(){
    const run=this.runs.at(-1)
    if(run?.kind==='line')run.closed=true
    this.pen=undefined
  }
  quadraticCurveTo(cx:number,cy:number,x:number,y:number){
    const [x0,y0]=this.last??[cx,cy]
    for(let j=1;j<=10;j++){const u=j/10,v=1-u;this.push(this.spot(v*v*x0+2*u*v*cx+u*u*x,v*v*y0+2*u*v*cy+u*u*y))}
    this.last=[x,y]
  }
  arc(x:number,y:number,r:number,from:number,to:number,back=false){
    if(Math.abs(to-from)>=lensTau-1e-9){this.runs.push({kind:'disc',x,y,r,lift:this.lift});this.pen=undefined;this.last=undefined;return}
    this.ellipse(x,y,r,r,0,from,to,back)
  }
  ellipse(x:number,y:number,rx:number,ry:number,turn:number,from:number,to:number,back=false){
    let sweep=to-from
    if(Math.abs(sweep)>=lensTau)sweep=Math.sign(sweep)*lensTau
    else if(back&&sweep>0)sweep-=lensTau
    else if(!back&&sweep<0)sweep+=lensTau
    const n=Math.max(1,Math.ceil(Math.abs(sweep)/lensTau*Math.max(10,Math.min(96,20+90*Math.max(rx,ry)*this.zoom/this.R))))
    const co=Math.cos(turn),si=Math.sin(turn)
    for(let j=0;j<=n;j++){
      const a=from+sweep*j/n,u=rx*Math.cos(a),v=ry*Math.sin(a)
      this.last=[x+u*co-v*si,y+u*si+v*co]
      this.push(this.spot(...this.last))
    }
  }
  rect(x:number,y:number,w:number,h:number){
    // A grain of sand faces the eye.
    if(Math.max(w,h)*this.zoom<.03*this.R){this.runs.push({kind:'dot',at:this.spot(x+w/2,y+h/2),w:w*this.zoom,h:h*this.zoom});this.pen=undefined;return}
    this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.lineTo(x,y);this.closePath()
  }
  roundRect(x:number,y:number,w:number,h:number){
    this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.lineTo(x,y);this.closePath()
  }
  // A whole circle as drawn: small ones face the eye, large ones lie in the sheet, and between the two they blend.
  private circle(d:{x:number;y:number;r:number;lift?:number}){
    const size=d.r*this.zoom/this.R,lie=Math.max(0,Math.min(1,(size-.02)/.05))
    const [a,b,c,e,f,g]=this.m,X=a*d.x+c*d.y+f,Y=b*d.x+e*d.y+g,[x,y,z,k]=this.point(X,Y,d.lift)
    if(!lie)return {x,y,z,k,r:d.r*this.zoom*k}
    const n=Math.round(Math.min(96,24+80*size)),points:number[]=[],r=d.r*this.zoom*k
    for(let j=0;j<=n;j++){
      const t=lensTau*j/n,co=d.r*Math.cos(t),si=d.r*Math.sin(t)
      const p=this.point(X+a*co+c*si,Y+b*co+e*si,d.lift)
      points.push(p[0]*lie+(x+r*Math.cos(t))*(1-lie),p[1]*lie+(y+r*Math.sin(t))*(1-lie),p[2]*lie+z*(1-lie),p[3])
    }
    return {x,y,z,k,r,points}
  }
  private trace(p:number[],from=0,to=p.length/4-1){
    this.c.moveTo(p[4*from],p[4*from+1])
    for(let j=from+1;j<=to;j++)this.c.lineTo(p[4*j],p[4*j+1])
  }
  private paint(depth:number){this.c.globalAlpha=Math.max(0,Math.min(1,this.globalAlpha*this.light(depth)))}
  stroke(){
    const c=this.c,wide=this.lineWidth*this.zoom,step=.22*this.R,long:number[][]=[]
    // Short lines share one stroke at their mean depth.
    let sum=0,scale=0,n=0
    this.dry('strokeStyle')
    c.beginPath()
    for(const run of this.runs){
      if(run.kind==='dot')continue
      const d=run.kind==='disc'?this.circle(run):undefined,closed=run.kind==='line'&&run.closed
      if(d&&!d.points){c.moveTo(d.x+d.r,d.y);c.arc(d.x,d.y,d.r,0,lensTau);sum+=d.z;scale+=d.k/this.pose.near;n++;continue}
      const p=d?.points??(run as {points:number[]}).points
      let low=Infinity,high=-Infinity
      for(let j=2;j<p.length;j+=4){if(p[j]<low)low=p[j];if(p[j]>high)high=p[j]}
      if(this.fine&&high-low>=step&&this.runs.length<5){long.push(closed?[...p,...p.slice(0,4)]:p);continue}
      this.trace(p);if(closed)c.closePath()
      sum+=(low+high)/2;scale+=this.fit*this.far/(this.far-(low+high)/2);n++
    }
    if(n){this.paint(sum/n);c.lineWidth=wide*scale/n;c.stroke()}
    if(!long.length)return
    // Long lines, in stretches of like depth.
    const cap=c.lineCap
    c.lineCap='butt'
    for(const p of long){
      const end=p.length/4-1,level=(j:number)=>Math.round((p[4*j+2]+p[4*j+6])/2/step)
      for(let j=0,to=0;j<end;j=to){
        const at=level(j)
        for(to=j+1;to<end&&level(to)===at;)to++
        c.beginPath();this.trace(p,j,to)
        this.paint(at*step);c.lineWidth=wide*this.fit*this.far/(this.far-at*step);c.stroke()
      }
    }
    c.lineCap=cap
  }
  fill(){
    const c=this.c
    let sum=0,n=0
    c.beginPath()
    for(const run of this.runs){
      if(run.kind==='disc'){
        const a=this.m,[x,y,z,k]=this.point(a[0]*run.x+a[2]*run.y+a[4],a[1]*run.x+a[3]*run.y+a[5],run.lift),r=run.r*this.zoom*k
        c.moveTo(x+r,y);c.arc(x,y,r,0,lensTau);sum+=z;n++
      }else if(run.kind==='dot'){
        const [x,y,z,k]=run.at
        c.rect(x-run.w*k/2,y-run.h*k/2,run.w*k,run.h*k);sum+=z;n++
      }else{
        this.trace(run.points);c.closePath()
        for(let j=2;j<run.points.length;j+=4){sum+=run.points[j];n++}
      }
    }
    if(!n)return
    this.dry('fillStyle');this.paint(sum/n);c.fill()
  }
  clip(){
    this.c.beginPath()
    for(const run of this.runs)if(run.kind!=='dot'){
      const p=run.kind==='disc'?this.circle(run).points:run.points
      if(p)this.trace(p)
    }
    this.c.clip()
  }
  fillRect(x:number,y:number,w:number,h:number){this.beginPath();this.rect(x,y,w,h);this.fill()}
  strokeRect(x:number,y:number,w:number,h:number){this.beginPath();this.rect(x,y,w,h);this.stroke()}
  // As on a canvas, a gradient sits where the drawing is when it is used (a view may keep one).
  createRadialGradient(x0:number,y0:number,r0:number,x1:number,y1:number,r1:number){return new LensGradient([x0,y0,r0,x1,y1,r1])}
  createLinearGradient(x0:number,y0:number,x1:number,y1:number){return new LensGradient([x0,y0,x1,y1])}
  private ink:{fillStyle?:LensGradient;strokeStyle?:LensGradient}={}
  get fillStyle(){return this.ink.fillStyle??this.c.fillStyle}
  set fillStyle(v:LensInk){this.wet('fillStyle',v)}
  get strokeStyle(){return this.ink.strokeStyle??this.c.strokeStyle}
  set strokeStyle(v:LensInk){this.wet('strokeStyle',v)}
  private wet(k:'fillStyle'|'strokeStyle',v:LensInk){
    if(v instanceof LensGradient)this.ink={...this.ink,[k]:v}
    else{if(this.ink[k])this.ink={...this.ink,[k]:undefined};this.c[k]=v}
  }
  private dry(k:'fillStyle'|'strokeStyle'){const g=this.ink[k];if(g)this.c[k]=g.on(this.c,(x,y)=>this.spot(x,y),this.zoom)}
  fillText(text:string,x:number,y:number){
    const [X,Y,z,k]=this.spot(x,y),c=this.c
    c.save();c.translate(X,Y);c.scale(k*this.zoom,k*this.zoom);this.paint(z);c.fillText(text,0,0);c.restore()
  }
  // A drawn sheet (Moiré's light, the Harmonograph's settled lines), laid down in tiles, each flat.
  drawImage(image:CanvasImageSource&{width:number;height:number},x:number,y:number,w:number,h:number){
    const c=this.c,n=14,W=image.width,H=image.height
    const at=Array.from({length:(n+1)**2},(_,q)=>this.spot(x+w*(q%(n+1))/n,y+h*Math.floor(q/(n+1))/n))
    c.globalAlpha=Math.min(1,this.globalAlpha)
    for(let r=0;r<n;r++)for(let q=0;q<n;q++){
      const a=at[r*(n+1)+q],b=at[r*(n+1)+q+1],d=at[(r+1)*(n+1)+q],e=at[(r+1)*(n+1)+q+1]
      const ux=(b[0]-a[0]+e[0]-d[0])/2,uy=(b[1]-a[1]+e[1]-d[1])/2,vx=(d[0]-a[0]+e[0]-b[0])/2,vy=(d[1]-a[1]+e[1]-b[1])/2
      const mx=(a[0]+b[0]+d[0]+e[0])/4,my=(a[1]+b[1]+d[1]+e[1])/4
      c.save();c.transform(ux,uy,vx,vy,mx,my)
      c.drawImage(image,W*q/n,H*r/n,W/n,H/n,-.5,-.5,1,1)
      c.restore()
    }
  }
}
// Everything else is the canvas's own.
for(const k of lensMembers)Object.defineProperty(Lens.prototype,k,{
  get(this:{c:CanvasRenderingContext2D}){return this.c[k]},set(this:{c:CanvasRenderingContext2D},v:never){(this.c as unknown as Record<string,unknown>)[k]=v}})

// The pose on screen, and the last one before a setting changed, so the figure eases from it, over a second
// and a half or longer the farther it has to turn. Captures and seeks take the pose of their beat at once.
function follow(){
  let posed=flatPose,from:Pose|undefined,eased=0,ease=0,poseKey=''
  return (c:CanvasRenderingContext2D,s:Score,w:number,h:number,clock:AlignClock,b:number,fine:boolean,stamp:number)=>{
    const m=holdStill.on||holdStill.editing?undefined:s.motion,want=m?motionPose(s,clock,b):flatPose
    const key=m?[m.kind,m.amount,m.speed,clock.period,s.bpm,s.slowdown].join():''
    if(key!==poseKey){from=stamp?posed:undefined;eased=stamp;poseKey=key;ease=1500+1500*Math.abs(Math.sin((want.spin-posed.spin)/2))}
    if(stamp-eased>=ease)from=undefined
    posed=from?blendPose(from,want,(stamp-eased)/ease):want
    // Closer look keeps its lens while it is drawn back, so nothing jumps as it starts to come near.
    return isFlat(posed)&&m?.kind!=='Closer look'?undefined:new Lens(c,Math.min(w,h)*.436,posed,fine,lensFit(s,posed,w,h))
  }
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first moves.
stageViews.lens={follow}
