import {playbackBpm,chordLeader,chordLength,type Score} from '../engine/score.ts'
import {seen,between} from '../engine/unfold.ts'
import {phase,slopeOf,traversePlaces,turns} from '../engine/rhythm.ts'
import {bassWeights,laneOrder,ringSlots,crowd,laneLocal,type Lane} from './lanes.ts'
import {stageViews} from './registry.ts'
import {plateRecent,type PlateCache} from './plate.ts'

// Billiards (an Individual-voices view): each voice a ball on a square table of its own, the
// tables nested and stood on a corner, low notes on the small inner ones. A ball leaves the top
// corner at a whole-number slope p:q (rhythm.ts slopeOf). Rolling without friction it unfolds to a
// straight line on a torus, so across and along are triangle waves (lanes.ts laneLocal): it meets
// one pair of cushions p-wise and the other q-wise, reaches the far corner after p + q − 1 turns
// and comes home the same way. Every turn lands on a cushion on the plain gate (slopes 1:q); View
// rhythm's Slope makes every cushion a strike, p against q. Each path glows as its ball strikes and
// where it has just rolled; the largest table shows the whole weave of its slope. Light runs along a
// struck cushion, and thin lines join the balls that struck together. All of it is a pure function of
// the scene and the beat. Great table (Score.greatTable) takes the bass voice that leads the chords out to
// one upright table round all the others, nearly as wide and high as the stage, so its slow ball lands on
// the rim just as the chord changes. The stage loads this module when a scene first shows Billiards (orbits.ts,
// registry.ts); the portable player bundles it.

export const billiardsOuter=.95
export const billiardsNotes={
  view:'Slope: each ball strikes every cushion it meets, one pair of sides against the other (2:3 is two against three), and a corner once. It strikes as often as it turns, unevenly, and the scene returns when every ball is back in its corner. Bass voices keep the plain gate.',
  off:'Slope is off: each ball meets a cushion once a turn, as Play point. Choose a slope to hear one pair of cushions against the other.',
  plain:'Each voice is a ball on a table of its own and plays once a turn as it meets a cushion. They all leave the top corner together. Choose View rhythm to play every cushion, one pair of sides against the other.'}
// Tables: concentric squares standing on a corner, half a diagonal r, evenly spaced in lane order
// (copies that share rings share a table). Bass voices take the innermost, the heaviest first, but for the
// one on the Great table: the leader of the chords, else the slowest.
export function greatBall(s:Score):number{
  if(!s.greatTable)return -1
  const lead=chordLeader(s),basses=Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role==='Bass')
  return basses.includes(lead)?lead:basses.sort((a,b)=>turns(s,a)-turns(s,b)||a-b)[0]??-1
}
// Its slope 1:q, a landing each turn: a whole number of round trips a cycle where its turns allow one.
const greatSlope=(n:number)=>[3,2,4,5].find(q=>n%(2*q)===0)??3
export function billiardsLanes(s:Score,w:number,h:number,R:number):Lane[]{
  const n=s.count,weights=bassWeights(s)??Array.from({length:n},()=>0),lanes:Lane[]=[]
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  const great=greatBall(s),basses=weights.map((_,i)=>i).filter(i=>weights[i]&&i!==great).sort((a,b)=>weights[b]-weights[a]||a-b)
  const {at,rings}=ringSlots(s,melody,'Billiards'),inner=basses.length?.34:.2,nb=basses.length
  const table=(i:number,r:number,slot:number)=>{lanes[i]={bass:weights[i],cx:0,cy:0,r,ry:r,length:0,swing:.85,x:0,floor:0,
    scale:0,shift:0,pool:[0,0],poolRadius:R*.064*crowd(n),slot,ball:slopeOf(s,i)}}
  basses.forEach((i,k)=>table(i,R*(melody.length?.24*(k+1)/nb:billiardsOuter*(k+1)/nb),-1))
  melody.forEach((i,j)=>table(i,R*(rings>1?inner+(billiardsOuter-inner)*at[j]/(rings-1):billiardsOuter),at[j]))
  if(great>=0){
    const X=w*.41,Y=h*.395
    table(great,Math.hypot(X,Y),-1);Object.assign(lanes[great],{great:[X,Y],ball:[1,greatSlope(turns(s,great))]})
  }
  return lanes
}
// What the view drew in its last frame (the ?debug readout and the browser tests).
export const billiardsDrawn={tables:0,glows:0,links:0,frames:0,ms:0}

export function drawBilliards(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,hits:{i:number;beat:number;force:number}[],detail=0){
  const t0=typeof performance!=='undefined'?performance.now():0,spb=playbackBpm(s)/60,k=crowd(s.count)
  const at=(i:number,turn:number)=>laneLocal('Billiards',lanes[i],turn,0,0,R)
  const square=(r:number)=>{c.beginPath();c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath()}
  const rails=(l:Lane)=>{if(!l.great)return square(l.r);const [X,Y]=l.great;c.beginPath();c.rect(-X,-Y,2*X,2*Y)}
  const recent=hits.filter(x=>x.i<s.count&&seen(s,x.i,b)&&x.beat<=b+1e-9&&b-x.beat<4*spb)
  const lit=new Float64Array(s.count)
  for(const x of recent)lit[x.i]=Math.max(lit[x.i],Math.exp(-(b-x.beat)/spb/1.1)*(.4+.6*x.force))
  c.save();c.lineJoin='round'
  // The lamp over the tables, breathing with the chords.
  const breath=.5+.5*Math.cos(2*Math.PI*b/chordLength(s)),lamp=c.createRadialGradient(0,0,0,0,0,R)
  lamp.addColorStop(0,'#f3d9a03a');lamp.addColorStop(.45,'#d7b67514');lamp.addColorStop(1,'#d7b67500')
  c.globalAlpha=.6+.3*breath;c.fillStyle=lamp;square(R*billiardsOuter);c.fill()
  const order=lanes.map((_,i)=>i).sort((x,y)=>lanes[y].r-lanes[x].r),woven=order.find(i=>!lanes[i].great),drawn=new Set<number>()
  for(const i of order){
    const l=lanes[i],on=seen(s,i,b),[p,q]=l.ball!,N=p+q-1,turn=phase(s,i,b),col=pal[i%pal.length],glow=lit[i]*flash
    // The cushions, once a table: a gold rail with the ball's colour inside it.
    if(!drawn.has(l.r)){
      drawn.add(l.r)
      rails(l);c.fillStyle='#f3d9a0';c.globalAlpha=Math.min(.014,.12/s.count);c.fill()
      c.strokeStyle='#d7b675';c.lineWidth=l.bass?1.2:Math.max(.6,k);c.globalAlpha=between(on,.06,l.great?.4:.26*k+.05);c.stroke()
    }
    if(!on)continue
    const bends=[...traversePlaces(p,q),N],path=bends.map(v=>at(i,v))
    // The largest table shows the whole weave: the same roll from every corner, both ways.
    if(i===woven){
      c.strokeStyle='#e9d3a2';c.lineWidth=.8;c.globalAlpha=on*(.13+.1*breath+.2*glow);c.beginPath()
      for(const sx of [-1,1])for(const sy of [-1,1])for(const flip of [0,1])
        path.forEach((v,j)=>{const x=sx*v[flip],y=sy*v[1-flip];if(j)c.lineTo(x,y);else c.moveTo(x,y)})
      c.stroke()
    }
    // Each ball's own path, faint, brighter as it strikes.
    c.strokeStyle=col;c.lineWidth=l.bass?1.1:.9*k;c.globalAlpha=on*((l.bass?.1:.15*k)+.35*glow)
    c.beginPath();for(const [x,y] of path)c.lineTo(x,y)
    c.stroke()
    // Where the ball has just been: its last stretch with every bend kept, fading with age.
    const span=N*(.25+.008*s.trail),steps=Math.max(6,Math.round((detail>1?12:22)*k)),stops:number[]=[]
    for(let j=0;j<=steps;j++)stops.push(turn-span*j/steps)
    for(let m=Math.floor((turn-span)/N);m<=Math.floor(turn/N);m++)for(const v of bends){
      // The way home meets the same cushions in reverse.
      const e=m*N+(m%2?N-v:v)
      if(e<turn&&e>turn-span)stops.push(e)
    }
    stops.sort((x,y)=>y-x)
    c.lineCap='round'
    let [x,y]=at(i,stops[0])
    for(let j=1;j<stops.length;j++){
      const u=1-(turn-stops[j])/span,[x1,y1]=at(i,stops[j])
      c.lineWidth=(l.great?1+2.6*u:l.bass?1.6:.8+2.1*u)*Math.max(.6,k);c.globalAlpha=on*(l.bass&&!l.great?.4:.72)*u**1.8
      c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
      x=x1;y=y1
    }
    c.lineCap='butt'
  }
  // Light runs along each cushion from where it was struck, both ways; a corner lights two.
  let glows=0,links=0
  for(const h of recent){
    const l=lanes[h.i],age=(b-h.beat)/spb,a=Math.exp(-age/.9)*(.35+.65*h.force)*flash
    if(a<.02)continue
    const [x,y]=at(h.i,phase(s,h.i,h.beat))
    if(l.great){
      // The great table: light runs along the rail it landed on, slowly, all through the change of chord.
      const [X,Y]=l.great,a=Math.exp(-age/3)*(.35+.65*h.force)*flash,run=(.12+.6*(1-Math.exp(-age/2.5)))*Math.max(X,Y),col=pal[h.i%pal.length]
      for(const flat of [1,0]){
        if(Math.abs(flat?Math.abs(y)-Y:Math.abs(x)-X)>1e-3*X)continue
        const end=flat?X:Y,p=flat?x:y,from=Math.max(-end,p-run),to=Math.min(end,p+run)
        const g=flat?c.createLinearGradient(p-run,y,p+run,y):c.createLinearGradient(x,p-run,x,p+run)
        g.addColorStop(0,col+'00');g.addColorStop(.5,'#fff1cf');g.addColorStop(1,col+'00')
        c.strokeStyle=g;c.lineWidth=3.4;c.globalAlpha=Math.min(1,a);c.beginPath()
        if(flat){c.moveTo(from,y);c.lineTo(to,y)}else{c.moveTo(x,from);c.lineTo(x,to)}
        c.stroke();glows++
      }
      continue
    }
    const u=(x+y+l.r)/2/l.r,v=(y-x+l.r)/2/l.r,run=.1+.75*(1-Math.exp(-age/.8))
    const edge=(w:number)=>Math.abs(w-Math.round(w))<1e-3
    for(const [on,f,sx] of [[edge(u),v,-1],[edge(v),u,1]] as const){
      if(!on)continue
      const from=Math.max(0,f-run)-f,to=Math.min(1,f+run)-f,g=c.createLinearGradient(x-sx*run*l.r,y-run*l.r,x+sx*run*l.r,y+run*l.r)
      const col=pal[h.i%pal.length]
      g.addColorStop(0,col+'00');g.addColorStop(.5,'#fff1cf');g.addColorStop(1,col+'00')
      c.strokeStyle=g;c.lineWidth=(l.bass?3:2.2)*k;c.globalAlpha=Math.min(1,a)
      c.beginPath();c.moveTo(x+sx*from*l.r,y+from*l.r);c.lineTo(x+sx*to*l.r,y+to*l.r);c.stroke()
      glows++
    }
  }
  // Balls that struck together, joined from the inner table outward.
  const melody=recent.filter(x=>!lanes[x.i].bass).sort((x,y)=>x.beat-y.beat||lanes[x.i].r-lanes[y.i].r)
  c.strokeStyle='#ffe5b3';c.lineWidth=.9
  for(let j=1;j<melody.length;j++){
    const o=melody[j-1],h=melody[j],a=Math.exp(-(b-h.beat)/spb/1.2)
    if((h.beat-o.beat)/spb>.02||a<.04)continue
    const [x,y]=at(o.i,phase(s,o.i,o.beat)),[x1,y1]=at(h.i,phase(s,h.i,h.beat))
    c.globalAlpha=.5*a*flash;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();links++
  }
  c.restore()
  Object.assign(billiardsDrawn,{tables:drawn.size,glows,links,frames:billiardsDrawn.frames+1,ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Registered for the stage (registry.ts); kept is this shape's window of strikes the audio plays (plate.ts).
stageViews.billiards={lanes:billiardsLanes,notes:billiardsNotes,drawn:billiardsDrawn,draw:(c,s,b,R,lanes,pal,flash,detail,kept,source)=>{
  const cache=plateRecent(s,b,kept as PlateCache|undefined,source)
  drawBilliards(c,s,b,R,lanes,pal,flash,cache.hits,detail)
  return cache
}}
