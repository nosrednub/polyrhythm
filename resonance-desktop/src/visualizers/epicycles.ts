import {playbackBpm,type Score} from '../engine/score.ts'
import {seen,between} from '../engine/unfold.ts'
import {phase,cycleBeats,figureReturn,since} from '../engine/rhythm.ts'
import {bassWeights,laneChain,crowd,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'
import {plateRecent,type PlateHit,type PlateCache} from './plate.ts'
import {stageViews} from './registry.ts'

// Epicycles (an Individual-voices view): a Fourier chain of turning arms. Each voice is one arm,
// pinned to the tip of the arm inside it: the bass first and longest, then the melody in lane
// order (Pitch layout), so arms grow shorter and higher outward. Arm j turns at its voice's own
// speed and points straight up whenever its voice's phase is a whole turn, which is exactly
// where Orbits plays: timing never reads this file. Arm spin (armSpin) can turn every other arm
// backwards; Arm lengths (armLengths) shares the reach as 1/n or by the golden ratio.
// The tip of the last arm is a pen: z(t) = Σ L_j·e^(±2πi·p_j(t)), a finite Fourier series.
// Every voice turns a whole number of times a cycle, so the pen's path closes exactly at the
// return the Full alignment readout counts to, the drawing completing as the voices come home.
// Then the finished figure lights up, breathes out and fades while the next one starts.
// Whole figure (figureAhead) shows all of the coming figure faintly from the first beat, for the
// pen to trace; a path that never closes has no whole to show.
// Everything here is a pure function of the scene and the beat: seeking, recording and
// captures draw the same frame. Drawing only.

// The arms' lengths sum to this share of the stage's radius.
export const epicycleReach=.92
const epicycleGold='#ebc57e'
// How brightly Whole figure shows the part still to come.
export const epicycleAhead=.32
const epicyclePhi=(1+Math.sqrt(5))/2
// Arm j's length as a share of the reach: Harmonic 1/(j+1) or Golden 1/φ^j, summing to 1.
export function epicycleLengths(s:Score,n:number){
  const raw=Array.from({length:n},(_,j)=>s.armLengths==='Golden'?epicyclePhi**-j:1/(j+1)),sum=raw.reduce((a,x)=>a+x,0)
  return raw.map(x=>x/sum)
}
// Arm j's direction: 1 forward (clockwise, as Orbits turns), −1 back. Alternate turns every other arm back.
export function epicycleSpin(s:Score,j:number){return s.armSpin==='Alternate'&&j%2?-1:1}
// Where an arm of length L and direction spin points at phase p, from its joint: straight up at whole turns.
function epicycleArm(spin:number,L:number,p:number):[number,number]{const t=2*Math.PI*p;return [spin*L*Math.sin(t),-L*Math.cos(t)]}

// The lanes at a beat: each arm's joint (cx, cy, the tip of the arm inside it now), its length r
// and direction spin, so laneLocal draws the arm's own circle round its joint. The voice's body
// rides its arm's tip; its play point is the top of that circle.
export function epicycleLanes(s:Score,w:number,h:number,R:number,b:number):Lane[]{
  const chain=laneChain(s),len=epicycleLengths(s,chain.length),weights=bassWeights(s),reach=R*epicycleReach,lanes:Lane[]=[]
  let x=0,y=0,slot=0
  chain.forEach((i,j)=>{
    const L=reach*len[j],spin=epicycleSpin(s,j),bass=weights?.[i]??0
    lanes[i]={bass,cx:x,cy:y,r:L,ry:L,length:0,swing:.85,x:0,floor:0,scale:0,shift:0,pool:[0,0],
      poolRadius:R*.064*(bass?1:crowd(s.count)),slot:bass?-1:slot++,spin,arm:j}
    const [dx,dy]=epicycleArm(spin,L,phase(s,i,b))
    x+=dx;y+=dy
  })
  return lanes
}

// The drawing's period: the return the Full alignment readout counts to, when every arm comes back
// where it began, so the figure closes; otherwise (drift, a speed ratio, offsets that never
// return) a cycle, drawn as a rolling window that never closes.
export function epicyclePeriod(s:Score,b:number){
  const back=figureReturn(s,b)
  return back?{period:back,closed:true}:{period:cycleBeats(s),closed:false}
}
// How long a finished figure takes to fade after the return, in seconds: a sixteenth of the
// period, 2 s to 8 s.
export function epicycleFade(s:Score,period:number){return Math.min(8,Math.max(2,period*60/playbackBpm(s)/16))}
// The pen's path over n steps from beat start to start + period, n + 1 points in units of the
// reach (the arms' lengths sum to 1), as x, y pairs.
export function epicycleBlock(s:Score,chain:number[],len:number[],start:number,period:number,n:number){
  const out=new Float32Array(2*(n+1)),spins=chain.map((_,j)=>epicycleSpin(s,j)),tau=2*Math.PI
  for(let q=0;q<=n;q++){
    const at=start+period*q/n
    let x=0,y=0
    for(let j=0;j<chain.length;j++){const t=tau*phase(s,chain[j],at);x+=spins[j]*len[j]*Math.sin(t);y-=len[j]*Math.cos(t)}
    out[2*q]=x;out[2*q+1]=y
  }
  return out
}
// The pen at one beat, in units of the reach.
export function epicyclePen(s:Score,b:number):[number,number]{
  const chain=laneChain(s),len=epicycleLengths(s,chain.length)
  let x=0,y=0
  chain.forEach((i,j)=>{const [dx,dy]=epicycleArm(epicycleSpin(s,j),len[j],phase(s,i,b));x+=dx;y+=dy})
  return [x,y]
}
// How brightly the drawing shows a point drawn a share `age` of the period ago (0 now, 1 a whole
// period ago). Trail sets how long it stays bright: at 100 nearly the whole figure, at 0 only
// the last stretch; the oldest part never drops below a faint floor, so the figure reads whole.
export function epicycleShade(s:Score,age:number){
  const keep=1-(s.trail??50)/100,power=.25+4.5*keep*keep
  return .1+.75*Math.max(0,1-age)**power
}

// Paths kept between frames: each period's pen path, sampled once (a few blocks at most).
export interface EpicycleCache {source:unknown;key:string;blocks:Map<number,Float32Array>}
// What the Epicycles view drew in its last frame (the ?debug readout and the browser tests).
export const epicyclesDrawn={arms:0,points:0,period:0,closed:false,ahead:false,flashing:0,frames:0,ms:0}

// Draw the figure and the arms on a stage centred at the origin with radius R: the finished
// figure fading after the return, the figure so far (older parts dimmer), the pen, each arm's
// faint circle round its joint, and the arms, each flashing along its length when it strikes.
// hits: the strikes the audio plays (plate.ts plateRecent). Returns the cache to keep.
export function drawEpicycles(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,
  hits:PlateHit[]=[],detail=0,cache?:EpicycleCache,source?:unknown):EpicycleCache{
  const t0=typeof performance!=='undefined'?performance.now():0,tau=2*Math.PI
  const chain=laneChain(s),len=epicycleLengths(s,chain.length),reach=R*epicycleReach,spb=playbackBpm(s)/60
  const {period,closed}=epicyclePeriod(s,b),local=since(s,b),m=Math.floor(local/period+1e-9),start=b-local+m*period
  // Fast arms need more steps to stay round: 40 for each turn of the fastest, up to three times the usual, and fewer as Detail drops.
  const cap=detailCaps.armPoints[detail],fastest=Math.max(0,...chain.map(i=>s.layers[i].turns??0))*period/cycleBeats(s)
  const n=Math.round(Math.min(3*cap,Math.max(cap,40*fastest*cap/detailCaps.armPoints[0]))),u=Math.min(1,Math.max(0,(b-start)/period))
  const key=chain.join()+'|'+len.join()+'|'+period+'|'+n+'|'+(s.armSpin??'')
  if(!cache||cache.source!==source||source===undefined||cache.key!==key)cache={source,key,blocks:new Map()}
  const kept=cache
  const block=(k:number)=>{
    let path=kept.blocks.get(k)
    if(!path){
      path=epicycleBlock(s,chain,len,b-local+k*period,period,n)
      kept.blocks.set(k,path)
      for(const old of kept.blocks.keys())if(old<k-1||old>k+1)kept.blocks.delete(old)
    }
    return path
  }
  // A soft glow under the lines, on Full and the first step down.
  const k=crowd(s.count),glowing=detail<2
  let points=0
  c.save()
  c.lineJoin='round';c.lineCap='round'
  // The finished figure: it lights up whole as the voices come home, then breathes out and fades.
  const since0=(b-start)/spb
  if(closed&&m>0){
    const fade=epicycleFade(s,period),left=Math.exp(-since0/fade)
    if(left>.004){
      const path=block(m-1),grow=reach*(1+.05*(1-left))
      const glow=c.createRadialGradient(0,0,0,0,0,reach*1.2)
      glow.addColorStop(0,'#f3d9a0');glow.addColorStop(.6,'#f3d9a022');glow.addColorStop(1,'#f3d9a000')
      c.globalAlpha=.22*Math.exp(-since0/1.6)*flash;c.fillStyle=glow;c.beginPath();c.arc(0,0,reach*1.2,0,tau);c.fill()
      c.globalCompositeOperation='lighter'
      c.strokeStyle=epicycleGold
      c.beginPath()
      for(let q=0;q<=n;q++)c.lineTo(path[2*q]*grow,path[2*q+1]*grow)
      if(glowing){c.lineWidth=5*k;c.globalAlpha=.1*left;c.stroke()}
      c.lineWidth=1.25*k;c.globalAlpha=.8*left;c.stroke();points+=n+1
      c.globalCompositeOperation='source-over'
    }
  }
  // Whole figure: all of this period's path, faint, under the part already drawn.
  const ahead=!!s.figureAhead&&closed
  if(ahead){
    const path=block(m)
    c.globalCompositeOperation='lighter';c.strokeStyle=epicycleGold;c.lineWidth=k;c.globalAlpha=epicycleAhead
    c.beginPath()
    for(let q=0;q<=n;q++)c.lineTo(path[2*q]*reach,path[2*q+1]*reach)
    c.stroke()
  }
  // The figure so far, older parts dimmer, in sixteen steps of brightness. A figure that never
  // closes keeps the last period of its path, rolling on.
  const pen=epicyclePen(s,b),now=Math.min(n,Math.floor(u*n+1e-9)),steps=16
  c.globalCompositeOperation='lighter'
  c.strokeStyle=epicycleGold
  const stroke=(path:Float32Array,from:number,to:number,age:(q:number)=>number,tip?:[number,number])=>{
    for(let j=0;j<steps;j++){
      const a=from+Math.floor((to-from)*j/steps),z=from+Math.floor((to-from)*(j+1)/steps)
      if(z<=a&&!(tip&&j===steps-1))continue
      const shade=epicycleShade(s,age((a+z)/2))
      c.beginPath()
      for(let q=a;q<=z;q++)c.lineTo(path[2*q]*reach,path[2*q+1]*reach)
      if(tip&&j===steps-1)c.lineTo(tip[0]*reach,tip[1]*reach)
      if(glowing){c.lineWidth=5*k;c.globalAlpha=.12*shade;c.stroke()}
      c.lineWidth=1.25*k;c.globalAlpha=shade;c.stroke();points+=z-a+1
    }
  }
  if(!closed&&m>0)stroke(block(m-1),now,n,q=>u+1-q/n)
  stroke(block(m),0,now,q=>u-q/n,pen)
  // The pen: a small light at the tip of the last arm.
  const [px,py]=[pen[0]*reach,pen[1]*reach],halo=R*.035
  const g=c.createRadialGradient(px,py,0,px,py,halo)
  g.addColorStop(0,'#fff4de');g.addColorStop(1,'#fff4de00')
  c.globalAlpha=.7*flash;c.fillStyle=g;c.beginPath();c.arc(px,py,halo,0,tau);c.fill()
  c.globalCompositeOperation='source-over'
  // The arms, innermost first: each one's faint circle round its joint, then the arm itself,
  // flashing along its length as it strikes.
  const last=new Map<number,PlateHit>()
  for(const hit of hits)if(hit.beat<=b+1e-9&&(!last.has(hit.i)||last.get(hit.i)!.beat<hit.beat))last.set(hit.i,hit)
  let flashing=0
  for(const i of chain){
    const l=lanes[i]
    if(!l)continue
    const col=pal[i%pal.length],tint=l.bass?pale(col,.3):col,on=seen(s,i,b)
    const [dx,dy]=epicycleArm(l.spin??1,l.r,phase(s,i,b)),x=l.cx+dx,y=l.cy+dy
    const hit=last.get(i),age=hit?(b-hit.beat)/spb:Infinity,lit=on&&hit?hit.force*Math.exp(-age/.55)*flash:0
    if(detailCaps.armCircles[detail]&&l.r>1.5){
      c.strokeStyle=tint;c.lineWidth=(l.bass?1.1:.8)*k;c.globalAlpha=between(on,.03,l.bass?.1:.075)+.12*lit
      c.beginPath();c.arc(l.cx,l.cy,l.r,0,tau);c.stroke()
    }
    c.strokeStyle=tint;c.lineWidth=(l.bass?1.8:1.2)*k;c.globalAlpha=between(on,.12,l.bass?.42:.5)
    c.beginPath();c.moveTo(l.cx,l.cy);c.lineTo(x,y);c.stroke()
    if(lit>.01){
      flashing++
      c.globalCompositeOperation='lighter'
      c.globalAlpha=.45*lit;c.lineWidth=(l.bass?7:5)*k
      c.beginPath();c.moveTo(l.cx,l.cy);c.lineTo(x,y);c.stroke()
      c.strokeStyle='#fff4de';c.globalAlpha=.9*lit;c.lineWidth=1.6*k
      c.beginPath();c.moveTo(l.cx,l.cy);c.lineTo(x,y);c.stroke()
      c.globalCompositeOperation='source-over'
    }
  }
  c.restore()
  Object.assign(epicyclesDrawn,{arms:chain.length,points,period,closed,ahead,flashing,frames:epicyclesDrawn.frames+1,
    ms:typeof performance!=='undefined'?performance.now()-t0:0})
  return kept
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first shows Epicycles.
// kept is this shape's window of strikes and its pen's paths, on this canvas.
stageViews.epicycles={lanes:epicycleLanes,drawn:epicyclesDrawn,draw:(c,s,b,R,lanes,pal,flash,detail,kept,source)=>{
  const k=kept as {hits:PlateCache;paths?:EpicycleCache}|undefined,hits=plateRecent(s,b,k?.hits,source)
  return {hits,paths:drawEpicycles(c,s,b,R,lanes,pal,flash,hits.hits,detail,k?.paths,source)}
}}
