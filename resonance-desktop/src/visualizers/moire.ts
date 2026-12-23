import {playbackBpm,audible,chordLength,type Score} from '../engine/score.ts'
import {seen} from '../engine/unfold.ts'
import {phase,rate,cycleBeats} from '../engine/rhythm.ts'
import {laneOrder} from './lanes.ts'
import {stageViews} from './registry.ts'
import {plateRecent,type PlateCache} from './plate.ts'

// Moiré (an Individual-voices view): each melody voice turns a fine grating as it circles, and
// where two gratings overlap their interference draws large, slow shapes (docs/compositions/moire.md).
// The voices ride Orbits' rings and play at the top with Orbits' own timing (orbits.ts draws the
// rings and markers on top); this module draws the gratings and their interference under them.
// - A grating's turn is its voice's phase, so it leans toward the voice's marker: Rings and Spokes are
//   centred a little off the stage centre toward it, and Lines are straight lines through the centre
//   at its angle. Every centre sits the same distance out, so as voices meet their gratings coincide
//   and the moiré between them clears.
// - The shape two gratings make depends only on the angle between them, which turns as often as
//   their turns differ: |a − b| times a cycle (twice that for Lines, whose lines look the same after
//   half a turn). Two fast voices close in speed beat slowly.
// - Moiré is the slow part of the product of two gratings. The glow is that part, worked out cell by
//   cell for each pair of neighbouring gratings (moireField), and fades to dark where it is finer than
//   the eye can follow, so the stage never shimmers. The fine lines are drawn faintly above it.
// Everything is a pure function of the scene and the beat, so seeking, recording and captures draw
// the same frame. Drawing only: timing never reads it. Loaded the first time a scene shows Moiré
// (orbits.ts, registry.ts); the portable player bundles it.

const moireTau=2*Math.PI
// Detail (detail.ts levels): the most gratings drawn, and the side of the interference field in cells.
export const moireCaps=[6,6,5,4],moireCells=[176,144,112,80]
// How far out each kind of grating is centred, as a share of the stage radius (Lines turn about the
// centre itself), and how far the gratings reach.
export const moireLeans={Rings:.075,Spokes:.2,Lines:0},moireReach=.97
// What Rhythm and Visuals say about Moiré's strikes (Markers.tsx triggerText), loaded with the view.
export const moireNotes={view:'Moiré keeps the plain gate: each voice plays once a turn at the top of its ring. Its gratings follow the voices’ turns, and timing never does.',
  plain:'Each voice turns a fine grating as it circles and plays once a turn at the top. Where two gratings overlap they draw large, slow moiré shapes that change as often as their turns differ, and clear as the voices meet.'}

// The voices that carry a grating, innermost lane first: melody voices that sound. Past the Detail
// cap, an even spread of them from the inner lane to the outer, so the whole register still shows.
export function moireVoices(s:Score,detail=0){
  const melody=laneOrder(s,Array.from({length:s.count},(_,i)=>i).filter(i=>{const r=s.layers[i].role;return r!=='Bass'&&r!=='Drum'&&s.layers[i].volume>0&&audible(s,i)}))
  const cap=moireCaps[detail]
  if(melody.length<=cap)return melody
  return Array.from({length:cap},(_,k)=>melody[Math.round(k*(melody.length-1)/(cap-1))])
}
// A grating's spacing in stage pixels (Rings and Lines) and spoke count (Spokes), by Line density.
// Never closer than 4.5 px, so a phone never aliases it.
export function moirePitch(s:Score,R:number){
  const d=s.moire?.density??'Medium'
  return {p:Math.max(4.5,R/(d==='Fine'?38:d==='Coarse'?18:26)),n:d==='Fine'?48:d==='Coarse'?24:36}
}
// Each grating at a beat: its voice, its angle (the voice's phase, from the top, clockwise) and its centre.
export interface MoireGrating {i:number;angle:number;x:number;y:number}
export function moireState(s:Score,b:number,R:number,detail=0):MoireGrating[]{
  const e=R*moireLeans[s.moire?.grating??'Rings']
  return moireVoices(s,detail).map(i=>{
    const angle=moireTau*phase(s,i,b)
    return {i,angle,x:e*Math.sin(angle),y:-e*Math.cos(angle)}
  })
}
// How many times a cycle the moiré of two voices returns to the same shape (turned round as a whole):
// the difference of their turns, twice that for Lines; 0 when they turn together.
export function moireBeats(s:Score,a:number,c:number){
  const C=cycleBeats(s),d=Math.round(Math.abs(rate(s,a)-rate(s,c))*C)
  return (s.moire?.grating??'Rings')==='Lines'?2*d:d
}

// The glow of the interference at a point: for each neighbouring pair of gratings, the slow part of
// their product (0.5 + 0.5 cos of their phase difference), faded where its fringes are finer than the
// eye can follow or wider than the stage, squared so the bright fringes stay narrow, and weighted by
// the two gratings' mean strength. Returns a function of a point (stage pixels from the centre) that fills `out`
// with each pair's glow and gives their sum. cell: the size of a cell of the field, which fringes
// must stay wider than. weights: each grating's strength (1 at rest, more just after its voice strikes, less as Unfold brings it in; a pair fades with its fainter one).
export function moireSampler(s:Score,state:MoireGrating[],R:number,cell:number,weights=state.map(()=>1)){
  const g=state.length,kind=s.moire?.grating??'Rings',{p,n}=moirePitch(s,R),E=R*moireReach,k=moireTau/p
  // Fringes finer than two grating spacings (and two and a half cells) fade out, whole from four (and
  // five cells), so the field never aliases. Fringes wider than the stage fade too: as two gratings
  // coincide the moiré clears.
  const thin=Math.max(2*p,2.5*cell),wide=Math.max(4*p,5*cell),open=.9*E,far=2.4*E
  const ease=(u:number)=>u<=0?0:u>=1?1:u*u*(3-2*u)
  const fade=(L:number)=>ease((L-thin)/(wide-thin))*(1-ease((L-open)/(far-open)))
  const ox=state.map(x=>x.x),oy=state.map(x=>x.y),th=state.map(x=>x.angle)
  // Lines: each grating's lines run along its voice's radius, so their normal is (cos θ, sin θ).
  const co=th.map(a=>Math.cos(a)),si=th.map(a=>Math.sin(a))
  const dx=new Float64Array(g),dy=new Float64Array(g),rho=new Float64Array(g)
  // Lines: each pair's difference and sum fringes are straight, with one spacing each over the stage.
  const lineFade=th.slice(1).map((a,j)=>{const h=(a-th[j])/2;return [fade(p/Math.max(1e-9,2*Math.abs(Math.sin(h)))),fade(p/Math.max(1e-9,2*Math.abs(Math.cos(h))))]})
  // How fast each pair's fringes can sweep past a point, in cycles a second at the playback speed, and
  // the glow faded from 1.5 to 3.5 a second, so fast voices or fast playback never make it flicker: the
  // glow rests and the lines carry on. Rings: the phase difference moves only as the centres do, at
  // most lean × (ωa + ωb) / p. Spokes: n times the turn between them, plus the centres' motion seen
  // from six tenths of the reach. Lines: the fringes breathe at E |ωa − ωb| / p and turn with the
  // pair's mean speed, passing the rim at E ω / (4p) where they are wide enough to show. Spokes and
  // Lines are estimates; moire.test.mjs measures the field frame to frame at 1× to 32×.
  const spin=state.map(x=>moireTau*Math.abs(rate(s,x.i))*playbackBpm(s)/60),lean=Math.hypot(ox[0]??0,oy[0]??0)
  const calm=spin.slice(1).map((w,j)=>{
    const sum=w+spin[j],hz=kind==='Rings'?lean*sum/p:kind==='Spokes'?n*(Math.abs(w-spin[j])+lean*sum/(.6*E))/moireTau:E*(Math.abs(w-spin[j])+sum/8)/p
    return 1-ease((hz-1.5)/2)
  })
  const sample=(x:number,y:number,out:Float64Array)=>{
    let sum=0
    for(let q=0;q<g;q++){const u=x-ox[q],v=y-oy[q];dx[q]=u;dy[q]=v;rho[q]=Math.sqrt(u*u+v*v)+1e-9}
    for(let q=1;q<g;q++){
      const a=q-1
      let glow=0
      if(kind==='Rings'){
        // Δφ = 2π(ρa − ρb)/p; its gradient is 2π/p times the difference of the two unit vectors.
        const ux=dx[a]/rho[a]-dx[q]/rho[q],uy=dy[a]/rho[a]-dy[q]/rho[q],f=fade(p/Math.max(1e-9,Math.sqrt(ux*ux+uy*uy)))
        if(f)glow=f*(.5+.5*Math.cos(k*(rho[a]-rho[q])))
      }else if(kind==='Spokes'){
        // Δφ = n(αa − αb − (θa − θb)), α the direction from each centre; its gradient is n times the
        // difference of (−dy, dx)/ρ² for the two centres.
        const ra=rho[a]*rho[a],rq=rho[q]*rho[q],gx=dy[a]/ra-dy[q]/rq,gy=dx[a]/ra-dx[q]/rq
        const f=fade(moireTau/Math.max(1e-9,n*Math.sqrt(gx*gx+gy*gy)))
        if(f)glow=f*(.5+.5*Math.cos(n*(Math.atan2(dx[q]*dy[a]-dy[q]*dx[a],dx[q]*dx[a]+dy[q]*dy[a])-(th[a]-th[q]))))
      }else{
        // Lines through the centre: the difference and the sum fringes, each faded by its spacing.
        const [fd,fs]=lineFade[a],pa=k*(x*co[a]+y*si[a]),pq=k*(x*co[q]+y*si[q])
        glow=fd*(.5+.5*Math.cos(pa-pq))*(1-fs)+fs*(.5+.5*Math.cos(pa+pq))
      }
      glow*=glow*calm[a]*(weights[a]+weights[q])/2*Math.min(1,weights[a],weights[q])
      out[a]=glow;sum+=glow
    }
    return sum
  }
  // quiet: every pair rests (fast voices or fast playback), so the field need not be worked out.
  return Object.assign(sample,{quiet:calm.every(v=>v<=0)})
}
// The interference field: an N × N square of cells over the reach, each the glow of every neighbouring
// pair in the pair's tint, under a soft lens. Returned as RGBA bytes.
export function moireField(s:Score,state:MoireGrating[],R:number,N:number,tints:number[][],weights:number[],out?:Uint8ClampedArray){
  const data=out&&out.length===N*N*4?out:new Uint8ClampedArray(N*N*4)
  data.fill(0)
  const g=state.length
  if(g<2)return data
  const E=R*moireReach,cell=2*E/N,glow=moireSampler(s,state,R,cell,weights),each=new Float64Array(g-1),gain=1/Math.sqrt(g-1)
  if(glow.quiet)return data
  for(let row=0;row<N;row++){
    const y=-E+(row+.5)*cell
    for(let col=0;col<N;col++){
      const x=-E+(col+.5)*cell,r2=(x*x+y*y)/(E*E)
      if(r2>=1)continue
      glow(x,y,each)
      let red=0,green=0,blue=0
      for(let a=0;a<g-1;a++){const t=tints[a],v=each[a];red+=v*t[0];green+=v*t[1];blue+=v*t[2]}
      // A soft lens: fading to nothing at the reach, and quieter at the very centre, where the
      // gratings' own centres crowd.
      const lens=gain*(1-r2)**.8*Math.min(1,r2*40),at=(row*N+col)*4
      data[at]=Math.min(255,red*lens);data[at+1]=Math.min(255,green*lens);data[at+2]=Math.min(255,blue*lens)
      data[at+3]=255
    }
  }
  return data
}

// What the Moiré view drew in its last frame (the ?debug readout and the browser tests).
export const moireDrawn={gratings:0,lines:0,cells:0,frames:0,ms:0}
function moireRgb(x:string){const v=parseInt(x.slice(1,7),16);return [v>>16&255,v>>8&255,v&255]}
// A pair's tint: its two colours mixed and leaned toward the stage's gold.
function moireTint(x:string,y:string){const u=moireRgb(x),v=moireRgb(y);return [0,1,2].map(c=>((u[c]+v[c])/2*.55+[233,211,162][c]*.45))}
// The offscreen field for each shape layer, reused while its size stays the same.
const moireBuffers=new Map<number,{N:number;canvas:HTMLCanvasElement|OffscreenCanvas;image:ImageData}>()
const moireRecent=new Map<number,PlateCache>()

// Draw the gratings and their interference on a stage centred at the origin with radius R, under
// the rings and markers orbits.ts draws.
export function drawMoire(c:CanvasRenderingContext2D,s:Score,b:number,R:number,pal:string[],flash:number,hits:{i:number;beat:number;force?:number}[],detail=0,art=0){
  const t0=typeof performance!=='undefined'?performance.now():0
  const state=moireState(s,b,R,detail),g=state.length,spb=playbackBpm(s)/60
  const kind=s.moire?.grating??'Rings',{p,n}=moirePitch(s,R),E=R*moireReach
  // Each voice's last strike lifts its grating; a bass strike lifts the whole light.
  const lift=new Map<number,number>()
  let lamp=0
  for(const h of hits){
    if(h.beat>b+1e-9||h.i>=s.count)continue
    const age=(b-h.beat)/spb,v=Math.exp(-age/1.4)*(h.force??1)
    if(s.layers[h.i].role==='Bass')lamp=Math.max(lamp,v)
    else lift.set(h.i,Math.max(lift.get(h.i)??0,v))
  }
  const weights=state.map(x=>seen(s,x.i,b)*(1+1.6*(lift.get(x.i)??0)*flash))
  const breath=.5+.5*Math.cos(moireTau*b/chordLength(s))
  c.save()
  c.beginPath();c.arc(0,0,E,0,moireTau);c.clip()
  // The interference field, from an offscreen square of cells, smoothed as it is scaled up.
  // Cells of at least 2.5 stage pixels: the glow is smooth, so a phone needs fewer.
  const N=Math.min(moireCells[detail],Math.max(48,Math.round(2*E/2.5)))
  let cells=0
  if(g>1&&typeof document!=='undefined'){
    let buf=moireBuffers.get(art)
    if(!buf||buf.N!==N){
      const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(N,N):Object.assign(document.createElement('canvas'),{width:N,height:N})
      buf={N,canvas,image:new ImageData(N,N)}
      if(moireBuffers.size>16)moireBuffers.clear()
      moireBuffers.set(art,buf)
    }
    const tints=state.map((x,q)=>moireTint(pal[x.i%pal.length],pal[state[Math.max(0,q-1)].i%pal.length]))
    moireField(s,state,R,N,tints.slice(1),weights,buf.image.data)
    ;(buf.canvas.getContext('2d') as CanvasRenderingContext2D).putImageData(buf.image,0,0)
    c.globalCompositeOperation='lighter'
    c.globalAlpha=Math.min(1,.3+.06*breath+.22*lamp*flash)
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
    c.drawImage(buf.canvas as CanvasImageSource,-E,-E,2*E,2*E)
    c.globalCompositeOperation='source-over'
    cells=N*N
  }
  // The fine lines, faint, each grating in its voice's colour, brighter just after it strikes. They
  // fade while they move more than a quarter of their spacing a frame (fast playback), never strobing.
  let lines=0
  c.lineWidth=Math.min(1.2,p*.16)
  for(const x of state){
    const turnsPerSecond=Math.abs(rate(s,x.i))*spb,move=moireTau*turnsPerSecond/60
    const step=kind==='Rings'?move*R*moireLeans.Rings:move*E
    const calm=Math.min(1,.25*(kind==='Spokes'?moireTau*E/n:p)/Math.max(1e-9,step))
    c.globalAlpha=(.05+.22*(lift.get(x.i)??0)*flash)*calm*(.85+.15*breath)*seen(s,x.i,b)
    if(c.globalAlpha<.004)continue
    c.strokeStyle=pal[x.i%pal.length]
    c.beginPath()
    if(kind==='Rings'){
      for(let r=p;r<E+R*moireLeans.Rings;r+=p){c.moveTo(x.x+r,x.y);c.arc(x.x,x.y,r,0,moireTau);lines++}
    }else if(kind==='Spokes'){
      // From where neighbouring spokes are a spacing apart, so the hub never turns to a blur.
      const from=n*p/moireTau
      for(let j=0;j<n;j++){
        const a=x.angle+moireTau*j/n,u=Math.sin(a),v=-Math.cos(a)
        c.moveTo(x.x+from*u,x.y+from*v);c.lineTo(x.x+2*E*u,x.y+2*E*v);lines++
      }
    }else{
      const u=Math.cos(x.angle),v=Math.sin(x.angle)
      for(let d=-Math.floor(E/p)*p;d<=E;d+=p){
        const h=Math.sqrt(Math.max(0,E*E-d*d))
        c.moveTo(d*u-h*v,d*v+h*u);c.lineTo(d*u+h*v,d*v-h*u);lines++
      }
    }
    c.stroke()
  }
  c.restore()
  Object.assign(moireDrawn,{gratings:g,lines,cells,frames:moireDrawn.frames+1,ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first shows Moiré.
stageViews.moire={notes:moireNotes,drawn:moireDrawn,
  draw:(c,s,b,R,pal,flash,detail,art,source)=>{
    if(moireRecent.size>32)moireRecent.clear()
    const cache=plateRecent(s,b,moireRecent.get(art),source)
    moireRecent.set(art,cache)
    drawMoire(c,s,b,R,pal,flash,cache.hits,detail,art)
  }}
