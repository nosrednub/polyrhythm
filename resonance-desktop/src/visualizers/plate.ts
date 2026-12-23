import {note,playbackBpm,randomAt,type Score} from '../engine/score.ts'
import {crossings} from '../engine/rhythm.ts'
import {plateSide,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'
import {stageViews} from './registry.ts'

// Plate (an Individual-voices view): cymatics on a square Chladni plate. Each voice rings one
// standing-wave mode of the plate, u(x,y) = cos(nπx)·cos(mπy) ± cos(mπx)·cos(nπy) on the unit
// square, and sand gathers on the mode's nodal lines (u = 0). The picture is the sum of the
// modes struck lately, each fading with the note's release, so the figure morphs as the
// polyrhythm moves and blooms into a rich one when the voices meet. Everything here is a pure
// function of the scene and the beat (the strikes come from crossings(), as the audio's do), so
// seeking, recording and captures draw the same frame. Drawing only: timing never reads it.

// The plate's 36 modes, by m² + n² (a plate's frequency rises with it, so higher notes draw
// more intricate figures): the sum form with m < n ≤ 12 and m + n even. Every one of these
// figures, and every sum of them, is mirrored across both diagonals, so the figures the
// voices make together keep the plate's symmetry. lanes.ts gives the bass the first modes and
// the melody the next, in lane order; past 36 voices neighbouring voices share a mode.
const plateTop=12,plateCols=plateTop+1
export const plateModes:[number,number,number][]=(()=>{
  const out:[number,number,number][]=[]
  for(let n=1;n<=plateTop;n++)for(let m=n%2;m<n;m+=2)out.push([m,n,1])
  return out.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]||a[0]-b[0])
})()
// A mode's value and slope at a point of the unit square.
export function plateValue(k:number,x:number,y:number){
  const [m,n,sign]=plateModes[k],p=Math.PI
  return Math.cos(n*p*x)*Math.cos(m*p*y)+sign*Math.cos(m*p*x)*Math.cos(n*p*y)
}

// Grains: homes spread evenly over the plate (a low-discrepancy sequence with a little seeded
// jitter, so any count is even), with each home's cos and sin of jπx and jπy precomputed.
export interface PlateGrains {n:number;home:Float32Array;trig:Float32Array}
const plateGrainCache=new Map<number,PlateGrains>()
export function plateGrains(n:number):PlateGrains{
  const kept=plateGrainCache.get(n)
  if(kept)return kept
  const home=new Float32Array(2*n),trig=new Float32Array(4*plateCols*n),jitter=.35/Math.sqrt(n)
  for(let i=0;i<n;i++){
    const x=Math.min(.997,Math.max(.003,(.5+i*.7548776662)%1+(randomAt(41,i)-.5)*jitter))
    const y=Math.min(.997,Math.max(.003,(.5+i*.5698402910)%1+(randomAt(43,i)-.5)*jitter))
    home[2*i]=x;home[2*i+1]=y
    const at=4*plateCols*i
    for(let j=0;j<plateCols;j++){
      trig[at+j]=Math.cos(j*Math.PI*x);trig[at+plateCols+j]=Math.sin(j*Math.PI*x)
      trig[at+2*plateCols+j]=Math.cos(j*Math.PI*y);trig[at+3*plateCols+j]=Math.sin(j*Math.PI*y)
    }
  }
  const g={n,home,trig}
  plateGrainCache.set(n,g)
  return g
}

// How long a struck mode rings on the plate, in seconds: from the scene's note release, at
// least long enough to see the sand move.
export function plateTail(s:Score){return Math.min(8,Math.max(1.2,s.release/1000*.6))}
// The strikes that ring the plate: when, which voice, how hard (as the stage's impacts read it).
export interface PlateHit {i:number;beat:number;force:number}
export function plateHits(s:Score,from:number,to:number):PlateHit[]{
  // A silent voice (level 0) does not ring the plate.
  return crossings(s,Math.max(0,from),to).map(h=>({i:h.i,beat:h.beat,force:Math.min(1,note(s,h.i,h.k,h.beat).velocity*s.layers[h.i].volume/65)})).filter(h=>h.force>0)
}
// A window of strikes kept between frames: everything from five tails back to a little ahead.
export interface PlateCache {source:unknown;from:number;to:number;hits:PlateHit[]}
export function plateRecent(s:Score,b:number,cache:PlateCache|undefined,source:unknown):PlateCache{
  const spb=playbackBpm(s)/60,back=5*plateTail(s)*spb
  if(cache&&cache.source===source&&Math.max(0,b-back)>=cache.from&&b<=cache.to)return cache
  const from=Math.max(0,b-back*1.25),to=b+Math.max(back*.5,4*spb)
  return {source,from,to,hits:plateHits(s,from,to)}
}

// The plate at a beat: each mode's amplitude (a quick rise, then the tail), the age of each
// voice's last strike, and together: how fully the voices just met, 1 as every voice that
// plays strikes within a fifth of a second, fading over a couple of seconds (the bloom).
// Fewer than half of them together is no meeting.
export interface PlateState {amps:Float64Array;age:Float64Array;force:Float64Array;together:number;energy:number;dominant:number}
export function plateState(s:Score,b:number,lanes:Lane[],hits:PlateHit[]):PlateState{
  const spb=playbackBpm(s)/60,tail=plateTail(s),back=5*tail*spb
  const amps=new Float64Array(plateModes.length),age=new Float64Array(s.count).fill(Infinity),force=new Float64Array(s.count)
  const playing=new Set<number>(),near:{i:number;a:number}[]=[]
  for(const h of hits){
    if(h.beat>b||h.beat<=b-back||h.i>=s.count)continue
    const a=(b-h.beat)/spb,k=lanes[h.i]?.mode
    // Every voice is a near-equal partner in the figure: loudness shades it, and sets the glow.
    if(k!==undefined)amps[k]+=(.5+.5*h.force)*(1-Math.exp(-a/.09))*Math.exp(-a/tail)
    if(a<age[h.i]){age[h.i]=a;force[h.i]=h.force}
    playing.add(h.i)
    if(a<4)near.push({i:h.i,a})
  }
  // The fullest meeting of the last few seconds: the most voices within a fifth of a second.
  near.sort((x,y)=>x.a-y.a||x.i-y.i)
  let together=0,energy=0,dominant=-1
  const count=new Map<number,number>(),whole=Math.max(2,playing.size)
  for(let j=0,from=0;j<near.length;j++){
    count.set(near[j].i,(count.get(near[j].i)??0)+1)
    while(near[j].a-near[from].a>.2){const i=near[from++].i,left=count.get(i)!-1;if(left)count.set(i,left);else count.delete(i)}
    const f=count.size/whole
    if(f>.5)together=Math.max(together,(f-.5)/.5*Math.exp(-near[from].a/2))
  }
  amps.forEach((a,k)=>{energy+=a;if(a>1e-4&&(dominant<0||a>amps[dominant]))dominant=k})
  return {amps,age,force,together,energy,dominant}
}

// The sand at a beat: each grain moves from its home toward the nearest nodal line of the
// summed field U (one Newton step, −U·∇U/|∇U|², no longer than half the active modes' line
// spacing), as far as the plate's energy carries it, so a quiet plate lets the sand spread
// again. owner is the active mode whose own line lies nearest the grain (its colour), and
// light how far the grain reached a line (0 dim, 1, 2 bright). The loudest few modes take
// part (ties to the simpler mode). No history: the same beat gives the same sand.
export const plateActive=10
export function plateField(g:PlateGrains,st:PlateState,pos:Float32Array,owner:Int16Array,light:Uint8Array){
  const ranked=[...st.amps.keys()].filter(k=>st.amps[k]>1e-4).sort((a,b)=>st.amps[b]-st.amps[a]||a-b).slice(0,plateActive)
  const K=ranked.length,M=new Int32Array(K),N=new Int32Array(K),S=new Float64Array(K),A=new Float64Array(K)
  let total=0,spacing=0
  // Weighted by amplitude squared, so the newest, loudest strike leads the figure.
  ranked.forEach((k,j)=>{[M[j],N[j],S[j]]=plateModes[k];A[j]=st.amps[k]**2;total+=A[j];spacing+=A[j]*N[j]})
  const gain=1-Math.exp(-st.energy/.35),reach=K?Math.min(.25,.5/(spacing/total)):0,p=Math.PI,C=plateCols
  const {n,home,trig}=g
  for(let i=0;i<n;i++){
    const hx=home[2*i],hy=home[2*i+1],at=4*C*i
    let U=0,Ux=0,Uy=0,best=Infinity,who=-1
    for(let j=0;j<K;j++){
      const m=M[j],nn=N[j],sg=S[j],a=A[j]
      const cnx=trig[at+nn],cmx=trig[at+m],snx=trig[at+C+nn],smx=trig[at+C+m]
      const cny=trig[at+2*C+nn],cmy=trig[at+2*C+m],sny=trig[at+3*C+nn],smy=trig[at+3*C+m]
      const u=cnx*cmy+sg*cmx*cny
      const ux=-p*(nn*snx*cmy+sg*m*smx*cny),uy=-p*(m*cnx*smy+sg*nn*cmx*sny)
      U+=a*u;Ux+=a*ux;Uy+=a*uy
      // This mode's own distance to its line, squared, in favour of the louder modes.
      const d=u*u/((ux*ux+uy*uy+1e-6)*a)
      if(d<best){best=d;who=ranked[j]}
    }
    let x=hx,y=hy,lit=0
    if(K){
      const slope=Ux*Ux+Uy*Uy,step=-U/(slope+1e-6),dx=step*Ux,dy=step*Uy,len=Math.hypot(dx,dy)
      const t=len>reach?reach/len:1,f=gain*t
      x=Math.min(1,Math.max(0,hx+f*dx));y=Math.min(1,Math.max(0,hy+f*dy))
      lit=f>.72?2:f>.36?1:0
    }
    pos[2*i]=x;pos[2*i+1]=y;owner[i]=who;light[i]=lit
  }
  return K
}

// A mode's nodal lines (u = 0) traced on a G×G grid of the unit square by marching squares:
// segments x1,y1,x2,y2 in plate units. Kept per mode and grid.
const plateLineCache=new Map<string,number[]>()
export function plateLines(k:number,G:number){
  const key=k+':'+G,kept=plateLineCache.get(key)
  if(kept)return kept
  const v=new Float64Array((G+1)*(G+1)),out:number[]=[]
  // A hair off the grid, so lines along the diagonal fall inside cells, not on their corners.
  const at=(j:number)=>(j+.0137)/(G+.0274)
  for(let r=0;r<=G;r++)for(let q=0;q<=G;q++)v[r*(G+1)+q]=plateValue(k,at(q),at(r))
  const cross=(a:number,b:number)=>a/(a-b)
  for(let r=0;r<G;r++)for(let q=0;q<G;q++){
    const a=v[r*(G+1)+q],b=v[r*(G+1)+q+1],c=v[(r+1)*(G+1)+q+1],d=v[(r+1)*(G+1)+q]
    const x0=at(q),x1=at(q+1),y0=at(r),y1=at(r+1),pts:number[]=[]
    if(a>0!==b>0)pts.push(x0+(x1-x0)*cross(a,b),y0)
    if(b>0!==c>0)pts.push(x1,y0+(y1-y0)*cross(b,c))
    if(c>0!==d>0)pts.push(x1+(x0-x1)*cross(c,d),y1)
    if(d>0!==a>0)pts.push(x0,y1+(y0-y1)*cross(d,a))
    if(pts.length===4)out.push(...pts)
    else if(pts.length===8){
      // A saddle: pair the crossings by the cell's centre.
      const centre=(a+b+c+d)/4>0===a>0
      if(centre)out.push(pts[0],pts[1],pts[2],pts[3],pts[4],pts[5],pts[6],pts[7])
      else out.push(pts[0],pts[1],pts[6],pts[7],pts[2],pts[3],pts[4],pts[5])
    }
  }
  plateLineCache.set(key,out)
  return out
}

// One whole plate at a beat at a detail level, for tests and captures: the state and the sand.
export function plateFrame(s:Score,b:number,lanes:Lane[],hits:PlateHit[],level=0){
  const g=plateGrains(detailCaps.grains[level]),st=plateState(s,b,lanes,hits)
  const pos=new Float32Array(2*g.n),owner=new Int16Array(g.n),light=new Uint8Array(g.n)
  const active=plateField(g,st,pos,owner,light)
  return {grains:g,state:st,pos,owner,light,active}
}

// What the Plate view drew in its last frame (the ?debug readout and the browser tests).
export const plateDrawn={grains:0,active:0,detail:0,ms:0,frames:0,energy:0}
const plateBuffers={n:0,pos:new Float32Array(0),owner:new Int16Array(0),light:new Uint8Array(0),order:new Int32Array(0)}

// Draw the plate on a stage centred at the origin with radius R: a dark plate in a thin gold
// frame, its sand tinted by the voices whose lines it lies on, the loudest mode's lines faint,
// a struck voice's lines glowing in its colour for a moment, and a bloom when the voices meet
// (together, when the caller knows it, as a piece does).
export function drawPlate(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],hits:PlateHit[],detail:number,flash:number,together?:number){
  const t0=typeof performance!=='undefined'?performance.now():0
  const H=R*plateSide,g=plateGrains(detailCaps.grains[detail]),st=plateState(s,b,lanes,hits)
  if(plateBuffers.n!==g.n)Object.assign(plateBuffers,{n:g.n,pos:new Float32Array(2*g.n),owner:new Int16Array(g.n),light:new Uint8Array(g.n),order:new Int32Array(g.n)})
  const {pos,owner,light,order}=plateBuffers
  const active=plateField(g,st,pos,owner,light)
  // Each mode's colour: its first voice's.
  const voiceOf=new Map<number,number>()
  lanes.forEach((l,i)=>{if(l.mode!==undefined&&!voiceOf.has(l.mode))voiceOf.set(l.mode,i)})
  c.save()
  // The plate itself, and a bloom when the voices meet.
  c.globalAlpha=.62;c.fillStyle='#080c13';c.fillRect(-H,-H,2*H,2*H)
  const meet=together??st.together
  if(meet>.01){
    const glow=c.createRadialGradient(0,0,0,0,0,H*1.45)
    glow.addColorStop(0,'#f3d9a0');glow.addColorStop(.55,'#f3d9a033');glow.addColorStop(1,'#f3d9a000')
    c.globalAlpha=.3*meet*flash;c.fillStyle=glow;c.fillRect(-H*1.45,-H*1.45,2.9*H,2.9*H)
  }
  // Sand: one path per colour and brightness.
  const keys:number[]=[],counts=new Map<number,number>()
  for(let i=0;i<g.n;i++){
    const key=(owner[i]+1)*3+light[i]
    counts.set(key,(counts.get(key)??0)+1)
  }
  let start=0
  const starts=new Map<number,number>()
  for(const key of [...counts.keys()].sort((a,b)=>a-b)){starts.set(key,start);keys.push(key);start+=counts.get(key)!}
  const fill=new Map(starts)
  for(let i=0;i<g.n;i++){const key=(owner[i]+1)*3+light[i],at=fill.get(key)!;order[at]=i;fill.set(key,at+1)}
  const size=Math.max(1,H/170)*(detail>=2?1.25:1),half=size/2,span=2*H,alphas=[.26,.5,.86]
  for(const key of keys){
    const mode=Math.floor(key/3)-1,lit=key%3,voice=mode<0?-1:voiceOf.get(mode)??-1
    c.fillStyle=voice<0?'#cdbd98':pale(pal[voice%pal.length],.15)
    c.globalAlpha=Math.min(1,alphas[lit]*(1+.3*meet))
    c.beginPath()
    const from=starts.get(key)!,to=from+counts.get(key)!
    for(let q=from;q<to;q++){const i=order[q];c.rect(pos[2*i]*span-H-half,pos[2*i+1]*span-H-half,size,size)}
    c.fill()
  }
  const G=detailCaps.plateGrid[detail]
  const trace=(k:number)=>{
    const seg=plateLines(k,G)
    c.beginPath()
    for(let q=0;q<seg.length;q+=4){c.moveTo(seg[q]*span-H,seg[q+1]*span-H);c.lineTo(seg[q+2]*span-H,seg[q+3]*span-H)}
    c.stroke()
  }
  // The loudest mode's lines, faint.
  if(st.dominant>=0){
    c.strokeStyle='#e9d3a2';c.lineWidth=.8;c.globalAlpha=Math.min(.16,.05+.12*st.amps[st.dominant])
    trace(st.dominant)
  }
  // A struck voice's lines glow in its colour for a moment (once per mode, its newest strike);
  // when several glow at once they share the light, so a meeting shows its sand, not a drawing.
  c.globalCompositeOperation='lighter';c.lineWidth=1.4
  const glowed:number[]=[]
  const fresh=[...st.age.keys()].filter(i=>st.age[i]<1.1&&lanes[i]?.mode!==undefined).sort((x,y)=>st.age[x]-st.age[y]||x-y)
  for(const i of fresh){
    if(glowed.length>=detailCaps.plateGlows[detail])break
    if(!glowed.some(j=>lanes[j].mode===lanes[i].mode))glowed.push(i)
  }
  for(const i of glowed){
    const u=st.age[i]/1.1
    c.strokeStyle=pal[i%pal.length];c.globalAlpha=(1-u)**2*.5*st.force[i]*flash/Math.sqrt(glowed.length)
    trace(lanes[i].mode!)
  }
  c.globalCompositeOperation='source-over'
  // The frame: a thin gold line, brighter as the voices meet.
  c.strokeStyle='#d7b675';c.lineWidth=1.2;c.globalAlpha=.42+.4*meet*flash
  c.strokeRect(-H,-H,2*H,2*H)
  c.globalAlpha=.1;c.lineWidth=1;c.strokeRect(-H-R*.012,-H-R*.012,2*H+R*.024,2*H+R*.024)
  c.restore()
  Object.assign(plateDrawn,{grains:g.n,active,detail,energy:st.energy,frames:plateDrawn.frames+1,
    ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first shows Plate.
// kept is this shape's window of strikes the audio plays, on this canvas.
stageViews.plate={drawn:plateDrawn,draw:(c,s,b,R,lanes,pal,flash,detail,kept,source)=>{
  const cache=plateRecent(s,b,kept as PlateCache|undefined,source)
  drawPlate(c,s,b,R,lanes,pal,cache.hits,detail,flash)
  return cache
}}
