import {playbackBpm,type Score} from '../engine/score.ts'
import {seen,between} from '../engine/unfold.ts'
import {phase,turns,cycleBeats,since,freeRunning,startTurn,strikesAt} from '../engine/rhythm.ts'
import {bassWeights,laneChain,crowd,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'
import {plateRecent,type PlateCache,type PlateHit} from './plate.ts'
import {stageViews} from './registry.ts'

// Farey (an Individual-voices view): the arithmetic of the scene as a lace of Ford circles
// (docs/compositions/farey.md). The rim is one cycle, 0 to 1 clockwise from the top. A voice that turns
// t times a cycle strikes at k/t, so each strike is a fraction p/q in lowest terms, and the voices that
// meet there are those whose turns q divides. Over each fraction stands its Ford circle, of radius
// 1/(2q²): no two overlap, and two touch exactly when |ps − qr| = 1.
// - The plane above the line wraps onto the stage by fareyPoint: across is the angle, up is inward. Near
//   the rim that is a uniform scaling, so small circles stay round, and it is smooth and one to one, so
//   circles that touch still touch and none overlap.
// - Voices ride the hand, swinging in from the rim and back once a turn, low notes deepest. All that
//   meet at a fraction touch the rim there together, and its circle lights.
// - Where the turns are many, a lens opens the rim round the hand (fareyLens).
// Everything is a pure function of the scene and the beat. Drawing only: timing never reads it.

const fareyTau=2*Math.PI
export const fareyRim=.95
// The largest denominator looked for: past it a circle is under a pixel wide on any stage.
const fareyMost=240
export const fareyNotes={view:'Voices share out the fractions of the cycle: where several meet, only the slowest play, as many as Voices per fraction says. Each voice keeps the fractions no slower voice has, so the rhythm is uneven and still returns exactly. Bass voices keep every turn.',
  plain:'The rim is one cycle and the hand goes round it once. Each voice swings in from the rim and plays as it touches it again, at a fraction of the cycle. Every fraction has a circle, larger the more voices can meet there, and it lights as they play.'}

// The fractions the scene's voices strike at, simplest first, each with the voices that meet there,
// slowest first. Free-running voices never keep to one, and a Glide's voices do from its second cycle.
export interface FareyBead {p:number;q:number;x:number;voices:number[]}
const fareyMemo=new WeakMap<Score,FareyBead[]>()
export function fareyBeads(s:Score):FareyBead[]{
  const kept=fareyMemo.get(s)
  if(kept)return kept
  const voices=Array.from({length:s.count},(_,i)=>i).filter(i=>!freeRunning(s.layers[i])).map(i=>({i,t:turns(s,i),o:startTurn(s,i)})).sort((a,b)=>a.t-b.t||a.i-b.i)
  const out:FareyBead[]=[],top=detailCaps.fareyBeads[0]
  for(let q=1;q<=fareyMost&&out.length<top;q++)for(let p=0;p<q&&out.length<top;p++){
    if(!fareyCoprime(p,q))continue
    const meet=voices.filter(v=>strikesAt(v.t,v.o,p/q)).map(v=>v.i)
    if(meet.length)out.push({p,q,x:p/q,voices:meet})
  }
  fareyMemo.set(s,out)
  return out
}
function fareyCoprime(a:number,b:number):boolean{return b?fareyCoprime(b,a%b):a===1}
// Whether two circles touch: |ps − qr| = 1, on the rim, where 0 and 1 are one place.
export function fareyTouch(a:FareyBead,b:FareyBead){
  const d=a.p*b.q-a.q*b.p,n=a.q*b.q
  return Math.abs(d)===1||Math.abs(d)===n-1
}

// The lens: how many times the rim is opened at the hand, 1 (none) while the melody's middle voice
// turns up to 16 times a cycle, and easing back to 1 as the hand's lap drops from 60 s to 30, so fast
// playback never sweeps circles past in a flicker. Returns the constant of its curve, asinh(kd) / (2 asinh(k/2)).
export function fareyLens(s:Score){
  const t=Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum').map(i=>turns(s,i)).sort((a,b)=>a-b)
  const rest=Math.min(1,Math.max(0,cycleBeats(s)*2/playbackBpm(s)-1)),zoom=1+rest*(Math.min(24,Math.max(1,(t[t.length>>1]??1)/16))-1)
  let lo=0,hi=1e4
  for(let j=0;j<60&&zoom>1;j++){const k=(lo+hi)/2;if(k/(2*Math.asinh(k/2))<zoom)lo=k;else hi=k}
  return zoom>1?lo:0
}
// A point of the plane on the stage: x along the cycle, y above it, with the hand at u.
export function fareyPoint(x:number,y:number,u:number,k:number,R:number):[number,number]{
  let d=x-u-Math.round(x-u),slope=1
  if(k){const m=2*Math.asinh(k/2);slope=k/(m*Math.sqrt(1+k*k*d*d));d=Math.asinh(k*d)/m}
  const a=fareyTau*(u+d),r=R*fareyRim*Math.exp(-fareyTau*y*slope)
  return [r*Math.sin(a),-r*Math.cos(a)]
}
// The hand's place in the cycle.
export function fareyHand(s:Score,b:number){const u=since(s,b)/cycleBeats(s);return u-Math.floor(u+1e-12)}
// Lanes at a beat: each voice at its own place on the cycle, which is the hand's (a Glide's voices
// come to it over the first cycle, free-running ones drift from it), and as far in as its turn has
// carried it, to a depth of its own: the bass deepest, then the melody in lane order.
export function fareyLanes(s:Score,_w:number,_h:number,R:number,b:number):Lane[]{
  const chain=laneChain(s),weights=bassWeights(s),u=fareyHand(s,b),k=fareyLens(s),lanes:Lane[]=[]
  chain.forEach((i,j)=>{
    const t=turns(s,i),o=startTurn(s,i),deep=1-.16-.68*(j+.5)/chain.length,bass=weights?.[i]??0
    lanes[i]={bass,cx:0,cy:0,r:R,ry:R,length:0,swing:0,x:0,floor:0,scale:0,shift:0,pool:[0,0],
      poolRadius:R*.064*(bass?1:crowd(s.count)),slot:bass?-1:j,
      at:turn=>{
        const f=turn-Math.floor(turn),[x,y]=fareyPoint((turn-o)/t,0,u,k,R),r=1-deep*4*f*(1-f)
        return [x*r,y*r]
      }}
  })
  return lanes
}

// What the view drew in its last frame (the ?debug readout and the tests).
export const fareyDrawn={beads:0,lit:0,frames:0,ms:0}
// The circle over a bead from n points, `size` of its full radius and still touching the rim at its fraction.
function fareyRing(c:CanvasRenderingContext2D,bead:FareyBead,size:number,n:number,u:number,k:number,R:number){
  const r=size/(2*bead.q*bead.q)
  c.beginPath()
  for(let j=0;j<n;j++){
    // Closer together by the rim, where the wrap spreads them most.
    const a=fareyTau*j/n-.8*Math.sin(fareyTau*j/n)
    c.lineTo(...fareyPoint(bead.x+r*Math.sin(a),r*(1-Math.cos(a)),u,k,R))
  }
  c.closePath()
}
// Draw the rim, the lace and the hand on a stage centred at the origin with radius R, under the voices.
export function drawFarey(c:CanvasRenderingContext2D,s:Score,b:number,R:number,pal:string[],flash:number,hits:PlateHit[],detail=0){
  const t0=typeof performance!=='undefined'?performance.now():0,spb=playbackBpm(s)/60,C=cycleBeats(s)
  const u=fareyHand(s,b),k=fareyLens(s),cycle=Math.floor(since(s,b)/C+1e-12)
  const beads=fareyBeads(s).slice(0,detailCaps.fareyBeads[detail]),tint=(i:number)=>s.layers[i].role==='Bass'?pale(pal[i%pal.length],.3):pal[i%pal.length]
  // Each strike lights its circle, and the light passes to the circles that touch it.
  const at=new Map(beads.map(x=>[Math.round(x.x*1e6),x])),glow=new Map<FareyBead,number>(),struck=new Map<FareyBead,Map<number,number>>()
  const lift=(x:FareyBead,v:number)=>{glow.set(x,Math.max(glow.get(x)??0,v))}
  for(const h of hits){
    const age=(b-h.beat)/spb
    if(age<0||age>8||h.i>=s.count||s.layers[h.i].role==='Drum')continue
    const x=(Math.round(phase(s,h.i,h.beat))-startTurn(s,h.i))/turns(s,h.i),bead=at.get(Math.round((x-Math.floor(x+1e-9))*1e6))
    if(!bead)continue
    const v=(.5+.5*h.force)*flash,own=struck.get(bead)??new Map<number,number>()
    struck.set(bead,own.set(h.i,Math.max(own.get(h.i)??0,v*Math.exp(-age/2.4))))
    lift(bead,v*Math.exp(-age/1.8))
    const passed=.45*v*(1-Math.exp(-age/.5))*Math.exp(-age/1.6)
    if(passed>.01)for(const y of beads)if(fareyTouch(bead,y))lift(y,passed)
  }
  c.save();c.lineJoin='round'
  // Circles the hand has passed this cycle keep some of their light; last cycle's fades from the reunion.
  const fade=cycle>0?Math.exp(-u*C/spb/6):0
  let drawn=0
  for(let j=beads.length-1;j>=0;j--){
    const x=beads[j],lit=glow.get(x)??0,settled=x.x<=u+1e-9?1:fade
    // Width on the stage, by the lens where the circle stands.
    const [ex,ey]=fareyPoint(x.x,0,u,k,R),[ix,iy]=fareyPoint(x.x,1/(x.q*x.q),u,k,R),wide=Math.hypot(ix-ex,iy-ey)
    if(wide<1)continue
    drawn++
    const col=tint(x.voices[0]),on=between(Math.max(...x.voices.map(i=>seen(s,i,b))),.3,1)
    const n=Math.round(9+6*Math.sqrt(wide)*(k&&wide>60?2:1))
    fareyRing(c,x,1,n,u,k,R)
    // Brightest at its fraction, where the voices touch it.
    if(wide<10)c.fillStyle=col
    else{const g=c.createRadialGradient(ex,ey,0,ex,ey,wide);g.addColorStop(0,col);g.addColorStop(1,col+'40');c.fillStyle=g}
    c.globalAlpha=on*Math.min(.75,.04+.2*settled+.5*lit);c.fill()
    c.strokeStyle=col;c.lineWidth=Math.min(1.4,.5+wide*.02)+lit;c.globalAlpha=on*Math.min(1,.22+.4*settled+.5*lit);c.stroke()
    // Inside it, one ring for each voice that meets there.
    const m=x.voices.length
    if(m<2||wide<14)continue
    const step=Math.max(1,Math.ceil(m*5/wide))
    for(let v=step;v<m;v+=step){
      const i=x.voices[v]
      fareyRing(c,x,1-.8*v/m,n,u,k,R)
      c.strokeStyle=tint(i);c.lineWidth=.8;c.globalAlpha=on*Math.min(1,.07+.13*settled+.25*lit+.5*(struck.get(x)?.get(i)??0));c.stroke()
    }
  }
  // The rim and the hand.
  c.strokeStyle='#d7b675';c.lineWidth=1;c.globalAlpha=.35
  c.beginPath();c.arc(0,0,R*fareyRim,0,fareyTau);c.stroke()
  const [hx,hy]=fareyPoint(u,0,u,k,R),line=c.createLinearGradient(0,0,hx,hy)
  line.addColorStop(0,'#f3d9a000');line.addColorStop(1,'#f3d9a0')
  c.strokeStyle=line;c.globalAlpha=.45;c.beginPath();c.moveTo(0,0);c.lineTo(hx,hy);c.stroke()
  const halo=c.createRadialGradient(hx,hy,0,hx,hy,R*.06)
  halo.addColorStop(0,'#fff1cf');halo.addColorStop(1,'#fff1cf00')
  c.fillStyle=halo;c.globalAlpha=.5;c.beginPath();c.arc(hx,hy,R*.06,0,fareyTau);c.fill()
  c.restore()
  Object.assign(fareyDrawn,{beads:drawn,lit:struck.size,frames:fareyDrawn.frames+1,ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Registered for the stage (registry.ts), which keeps each shape's window of strikes between frames.
stageViews.farey={lanes:fareyLanes,drawn:fareyDrawn,notes:fareyNotes,draw:(c,s,b,R,_lanes,pal,flash,detail,kept,source)=>{
  const cache=plateRecent(s,b,kept as PlateCache|undefined,source)
  drawFarey(c,s,b,R,pal,flash,cache.hits,detail)
  return cache
}}
