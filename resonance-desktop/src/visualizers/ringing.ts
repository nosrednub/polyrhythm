import {playbackBpm,type Score} from '../engine/score.ts'
import {seen,between} from '../engine/unfold.ts'
import {phase,turns,rate,cycleBeats,since,figureReturn,bellOf,bellPlace,ringBell} from '../engine/rhythm.ts'
import {bassWeights,laneChain,crowd,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'
import {plateRecent,type PlateCache,type PlateHit} from './plate.ts'
import {stageViews} from './registry.ts'

// Ringing (an Individual-voices view): change ringing as a braid that closes on itself
// (docs/compositions/ringing.md). The hand goes round once from one full alignment to the next, and
// every voice rides it, so round the ring is time and across it is place.
// - Under View rhythm's Method the voices that turn together are a band of bells, and each turn is a
//   row. A bell's strand runs through its strikes: in row k, at place bellPlace(k), first place
//   innermost. Neighbours that swap cross, the one on its way out passing over.
// - Any other voice (Method off, no partner at its speed, a bass voice) weaves alone: it swings in
//   from the edge of its band and touches it as it plays, low notes deepest.
// - Where the way round is too long to draw at once (ringLap), the ring shows the stretch round the
//   hand and rolls on, fading at the seam opposite.
// Everything is a pure function of the scene and the beat. Drawing only: timing never reads it.

const ringTau=2*Math.PI
// The band's edges, and how far out the bass swings, as shares of the stage.
export const ringEdges={inner:.36,outer:.94,bass:.3}
export const ringNotes={
  view:'Voices that turn at the same speed are a band of bells. Each turn is one row: every bell once, in the order the method gives, then a rest. Between rows neighbours swap, and the bells come round to their first order at the full alignment. The ring is the whole way there, or the part round the hand when it is long. Bass voices keep every turn at the play point.',
  off:'Off: every voice plays once a turn at the play point. Choose a method to ring the voices one after another in a new order each row.',
  alone:'No two voices here turn at the same speed, so each keeps the play point and weaves alone. Ring together makes one band of them.',
  plain:'The hand goes round once from one full alignment to the next. Each voice swings in from the edge and touches it as it plays, so the strands weave and meet again at the top. When the way is long the ring shows the part round the hand. Choose View rhythm to ring changes.'}

// The beats the ring shows: the whole way to the full alignment when no voice turns more than 144
// times in it and all together no more than 1800, so strands stay apart; else as much as that allows.
export function ringLap(s:Score,b:number){
  // Several times round where one takes under 8 s, so the hand never whirls.
  const whole=figureReturn(s,b)??cycleBeats(s),all=whole*Math.ceil(8*playbackBpm(s)/60/whole)
  let most=0,sum=0
  for(let i=0;i<s.count;i++){const n=rate(s,i)*all;most=Math.max(most,n);sum+=n}
  return all*Math.min(1,144/most,1800/sum)
}
// How far out a voice is at a turn, as a share of the stage.
interface Strand {from:number;to:number;deep:number}
function ringStrands(s:Score):Strand[]{
  const chain=laneChain(s),weights=bassWeights(s),out:Strand[]=[]
  const low=chain.filter(i=>weights?.[i]),tune=chain.filter(i=>!weights?.[i])
  low.forEach((i,j)=>{out[i]={from:0,to:ringEdges.bass,deep:.9-.5*j/low.length}})
  // Bands side by side, each as wide as its bells are many, and the voices alone together in one.
  const bands=new Map<string,number[]>()
  for(const i of tune){const key=bellOf(s,i)?turns(s,i)+':'+s.layers[i].phase:'';bands.set(key,[...bands.get(key)??[],i])}
  let at=0
  for(const [key,band] of bands){
    const wide=ringEdges.outer-ringEdges.inner,from=ringEdges.inner+wide*at/tune.length
    at+=band.length
    const to=ringEdges.inner+wide*at/tune.length
    band.forEach((i,j)=>{out[i]={from,to,deep:key?0:1-.75*(j+.5)/band.length}})
  }
  return out
}
// The stretch of a bell's strand a turn falls on: from place a at turn u to place z at turn v, its two
// strikes in rows running, and its place anywhere between. A bell that goes on the same way runs straight through its
// strike; one that turns or stays rounds it.
export function ringStretch(s:Score,i:number,turn:number){
  const bell=bellOf(s,i)!,n=bell.n+1
  let k=Math.floor(turn+1e-9),a=bellPlace(bell,k)
  if(turn<k+a/n-1e-9)a=bellPlace(bell,--k)
  const z=bellPlace(bell,k+1),u=k+a/n,v=k+1+z/n,long=v-u,slope=(d:number)=>d/(1+d/n)
  const go=slope(z-a),before=slope(a-bellPlace(bell,k-1)),after=slope(bellPlace(bell,k+2)-z)
  const m=before*go>0?(before+go)/2*long:0,q=after*go>0?(after+go)/2*long:0,c2=3*(z-a)-2*m-q,c3=m+q-2*(z-a)
  return {a,z,u,v,at:(t:number)=>{const f=(t-u)/long;return a+f*(m+f*(c2+f*c3))}}
}
// How far out it is there.
const ringOut=({from,to}:Strand,place:number,n:number)=>from+(to-from)*(place+.5)/n
function ringRadius(s:Score,i:number,strand:Strand,turn:number){
  const bell=bellOf(s,i)
  return bell?ringOut(strand,ringStretch(s,i,turn).at(turn),bell.n):strand.to-(strand.to-strand.from)*strand.deep*Math.abs(Math.sin(Math.PI*turn))
}
export function ringLanes(s:Score,_w:number,_h:number,R:number,b:number):Lane[]{
  const strands=ringStrands(s),weights=bassWeights(s),lap=ringLap(s,b),local=since(s,b),lanes:Lane[]=[]
  let slot=0
  laneChain(s).forEach(i=>{
    const now=phase(s,i,b),speed=rate(s,i),bass=weights?.[i]??0
    lanes[i]={bass,cx:0,cy:0,r:R,ry:R,length:0,swing:0,x:0,floor:0,scale:0,shift:0,pool:[0,0],
      poolRadius:R*.064*(bass?1:crowd(s.count)),slot:bass?-1:slot++,
      // The hand carries every voice, so a turn's place round the ring is counted from where it is now.
      at:turn=>{
        const a=ringTau*(local+(turn-now)/speed)/lap,r=R*ringRadius(s,i,strands[i],turn)
        return [r*Math.sin(a),-r*Math.cos(a)]
      }}
  })
  return lanes
}

// What the view drew in its last frame (the ?debug readout and the tests).
export const ringDrawn={bells:0,rows:0,closed:false,points:0,frames:0,ms:0}
export function drawRinging(c:CanvasRenderingContext2D,s:Score,b:number,R:number,pal:string[],flash:number,hits:PlateHit[],detail=0){
  const t0=typeof performance!=='undefined'?performance.now():0,spb=playbackBpm(s)/60
  const strands=ringStrands(s),local=since(s,b),lap=ringLap(s,b),whole=figureReturn(s,b)??cycleBeats(s),closed=lap>whole-1e-9
  const hand=local/lap-Math.floor(local/lap+1e-12),weights=bassWeights(s),thin=crowd(s.count),bells=new Set<number>()
  const tint=(i:number)=>weights?.[i]?pale(pal[i%pal.length],.3):pal[i%pal.length]
  let points=0
  // How bright the ring is at a time, in laps from the hand: what has rung stays lit. A closed ring
  // runs from the last coming round to the next and last time's light fades; a rolling one dims to its seam.
  const old=local>=lap?Math.exp(-hand*lap/spb/5):0
  const light=(d:number)=>closed?d<=0?.8:.24+.56*old:d<=0?.8*Math.min(1,(d+.5)*5):.24*Math.min(1,(.5-d)*5)
  const spans:[number,number][]=[]
  if(closed)spans.push([-hand,0],[0,1-hand])
  // Finer by the seam, where the light changes.
  else [-.5,-.46,-.42,-.38,-.34,-.3,0,.3,.34,.38,.42,.46].forEach((x,j,l)=>spans.push([x,l[j+1]??.5]))
  const order=laneChain(s),place=(i:number,turn:number,now:number,speed:number,out=ringRadius(s,i,strands[i],turn)):[number,number]=>{
    const a=ringTau*(local+(turn-now)/speed)/lap
    return [R*out*Math.sin(a),-R*out*Math.cos(a)]
  }
  c.save();c.lineJoin='round';c.lineCap='round'
  // The edges, and the line the bells come round on.
  c.strokeStyle='#d7b675';c.lineWidth=1
  for(const r of [ringEdges.inner,ringEdges.outer]){c.globalAlpha=.16;c.beginPath();c.arc(0,0,R*r,0,ringTau);c.stroke()}
  // A bell's strand in two layers: under where it stays or comes in, over where it goes out.
  const wide=(i:number)=>{const x=bellOf(s,i);return x?Math.min(2.6,R*(strands[i].to-strands[i].from)/x.n*.11)*(x.bell?1:1.5):1.3*thin}
  for(const over of [false,true])for(const i of order){
    const bell=bellOf(s,i)
    if(!bell&&over)continue
    const now=phase(s,i,b),speed=rate(s,i),on=between(seen(s,i,b),.25,1),col=tint(i),w=wide(i)
    if(bell)bells.add(i)
    for(const [from,to] of spans){
      const p0=now+from*lap*speed,p1=now+to*lap*speed
      if(p1<=p0)continue
      c.beginPath()
      if(bell){
        for(let t=p0;t<p1-1e-9;){
          const m=ringStretch(s,i,t),end=Math.min(p1,m.v)
          if(m.z>m.a===over){
            const n=Math.ceil(Math.max(m.z===m.a?2:detailCaps.ringPoints[detail]*thin,120/(lap*speed)))
            for(let j=0;j<=n;j++){const x=t+(end-t)*j/n,q=place(i,x,now,speed,ringOut(strands[i],m.at(x),bell.n));j?c.lineTo(...q):c.moveTo(...q)}
            points+=n+1
          }
          t=Math.max(end,t+1e-6)
        }
      }else{
        // More points a turn where a turn is a long way round, always one on each strike.
        const n=Math.ceil(Math.max(1.6*detailCaps.ringPoints[detail]*thin,Math.min(120,200/(lap*speed))))
        for(let j=Math.floor(p0*n),t=p0;t<p1;t=++j/n){c.lineTo(...place(i,Math.max(p0,t),now,speed));points++}
        c.lineTo(...place(i,p1,now,speed))
      }
      const a=light((from+to)/2)*on
      if(over){c.strokeStyle='#0d1826';c.lineWidth=w*2.6;c.globalAlpha=.35+.5*a;c.stroke()}
      c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=a*(bell?1:weights?.[i]?.5:.62*thin);c.stroke()
    }
  }
  // Each strike to come and gone is a bead on its strand, unless the bells are too many to tell apart.
  for(const i of order){
    const bell=bellOf(s,i)
    if(!bell||wide(i)<.7)continue
    const now=phase(s,i,b),speed=rate(s,i),col=tint(i),r=wide(i)*1.25
    for(const [from,to] of spans){
      c.beginPath()
      for(let k=Math.floor(now+from*lap*speed);k<=now+to*lap*speed;k++){
        const turn=k+bellPlace(bell,k)/(bell.n+1)
        if(turn<now+from*lap*speed||turn>=now+to*lap*speed)continue
        const [x,y]=place(i,turn,now,speed)
        c.moveTo(x+r,y);c.arc(x,y,r,0,ringTau)
      }
      c.fillStyle=col;c.globalAlpha=Math.min(1,light((from+to)/2)*1.25)*between(seen(s,i,b),.25,1);c.fill()
    }
    // The stretch each bell is on: where it goes next, and whom it passes.
    const m=ringStretch(s,i,now)
    c.beginPath()
    for(let j=0;j<=12;j++){const x=m.u+(m.v-m.u)*j/12;c.lineTo(...place(i,x,now,speed,ringOut(strands[i],m.at(x),bell.n)))}
    c.strokeStyle=pale(col,.6);c.lineWidth=wide(i)*1.3;c.globalAlpha=between(seen(s,i,b),.2,.85);c.stroke()
  }
  // Each strike leaves its light on the strand.
  for(const h of hits){
    const age=(b-h.beat)/spb
    if(age<0||age>6||h.i>=s.count||s.layers[h.i].role==='Drum')continue
    const now=phase(s,h.i,b),[x,y]=place(h.i,phase(s,h.i,h.beat),now,rate(s,h.i)),r=R*(weights?.[h.i]?.09:.05*thin)
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#fff4de');g.addColorStop(.25,tint(h.i));g.addColorStop(1,tint(h.i)+'00')
    c.fillStyle=g;c.globalAlpha=(.4+.5*h.force)*flash*Math.exp(-age/1.8);c.beginPath();c.arc(x,y,r,0,ringTau);c.fill()
  }
  // The top, where the bells come round, and the hand.
  if(closed){c.strokeStyle='#f3d9a0';c.globalAlpha=.4;c.lineWidth=1.2;c.beginPath();c.moveTo(0,-R*ringEdges.inner);c.lineTo(0,-R*(ringEdges.outer+.03));c.stroke()}
  const hx=Math.sin(ringTau*hand),hy=-Math.cos(ringTau*hand),line=c.createLinearGradient(0,0,R*hx,R*hy)
  line.addColorStop(0,'#f3d9a000');line.addColorStop(1,'#f3d9a0')
  c.strokeStyle=line;c.lineWidth=1;c.globalAlpha=.45;c.beginPath();c.moveTo(0,0);c.lineTo(R*ringEdges.outer*hx,R*ringEdges.outer*hy);c.stroke()
  c.restore()
  const first=[...bells][0]
  Object.assign(ringDrawn,{bells:bells.size,rows:first===undefined?0:Math.round(rate(s,first)*lap),closed,points,frames:ringDrawn.frames+1,ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Ring together: every melody voice at one speed from one start, so they are one band (by Plain hunt if Method is off). As many rows a
// cycle as the course has (dropped to a divisor of it where strikes would come closer than .8 s).
export function ringTogether(s:Score):Partial<Score>{
  const tune=(i:number)=>i<s.count&&s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
  const n=s.layers.filter((_,i)=>tune(i)).length,{rows}=ringBell(0,n,s.figure?.method??1)
  const most=cycleBeats(s)*60/playbackBpm(s)/(.8*(n+1))
  let t=rows
  while(t>1&&(t>most||rows%t))t--
  return {figure:{...s.figure,method:s.figure?.method??1},layers:s.layers.map((l,i)=>tune(i)?{...l,turns:t,phase:0,multiplier:1,drift:0}:l)}
}
// Registered for the stage (registry.ts), which keeps each shape's window of strikes between frames.
stageViews.ringing={lanes:ringLanes,drawn:ringDrawn,notes:ringNotes,together:ringTogether,draw:(c,s,b,R,_lanes,pal,flash,detail,kept,source)=>{
  const cache=plateRecent(s,b,kept as PlateCache|undefined,source)
  drawRinging(c,s,b,R,pal,flash,cache.hits,detail)
  return cache
}}
