import {palettes,type Score} from '../engine/score.ts'
import {penNow,penScene,penPoint,type PenScene} from '../engine/harmonograph.ts'
import {penBassLane,penBedLane,swingAt} from '../engine/pendulum.ts'

// The Harmonograph view (docs/compositions/pendulum-garden.md), back to front:
// 1. the centre lines, where the pens strike (Crossings), flashing as they do;
// 2. each pen's line, fine and luminous, fading with age (Line fade), in
//    rotated copies with Symmetry; the last drawing's lines fade after a swing;
// 3. strike rings at the pen, a bloom where two pens align;
// 4. the pen tips, glowing, lifted near the end of a drawing and placed at the swing;
// 5. the rig: each pen's two crossed pendulum rods at the stage edge, and the bass pen.
// Everything is drawn from (score, beat) alone, so a seek shows what playback does.
const penTau=Math.PI*2
// Each pen's line is sampled on a fixed grid of its drawing and kept in a
// buffer that only grows to the drawing's end, so memory is bounded; finished
// stretches of it are cached as Path2D chunks and reused every frame.
const penChunk=48
interface PenInk {scene:PenScene;step:number;count:number;filled:number;xy:Float32Array[];chunks:(Path2D|undefined)[][]}
const penInks:PenInk[]=[]
function penInk(scene:PenScene):PenInk{
  let ink=penInks.find(k=>k.scene===scene)
  if(ink)return ink
  const {D,pens}=scene.drawing
  // About 40 points a cycle of the fastest swing, 600 to 1600 a drawing.
  const fastest=Math.max(1,...pens.map(p=>Math.max(p.fx,p.fy,p.fr)))
  const count=Math.max(600,Math.min(1600,Math.ceil(40*fastest)))
  ink={scene,step:D/count,count,filled:0,xy:pens.map(()=>new Float32Array(2*(count+1))),chunks:pens.map(()=>[])}
  penInks.unshift(ink)
  // The current drawing and the one before it (fading after a swing), and a spare.
  penInks.length=Math.min(penInks.length,3)
  return ink
}
function fillInk(ink:PenInk,upTo:number){
  const want=Math.min(ink.count,Math.floor(upTo))
  for(let j=ink.filled;j<=want;j++){
    const t=j*ink.step
    ink.scene.drawing.pens.forEach((pen,p)=>{const [x,y]=penPoint(pen,t);ink.xy[p][2*j]=x;ink.xy[p][2*j+1]=y})
  }
  ink.filled=Math.max(ink.filled,want+1)
}
const penHasPath=typeof Path2D!=='undefined'
// The layer Symmetry draws the lines into once, reused while the stage keeps its size.
let penSheetCanvas:HTMLCanvasElement|undefined
function penSheet(side:number){
  if(!penSheetCanvas)penSheetCanvas=document.createElement('canvas')
  if(penSheetCanvas.width!==side){penSheetCanvas.width=side;penSheetCanvas.height=side}
  return penSheetCanvas
}
// One stretch of a pen's line, points j0…j1, in the pen's own units (the
// caller scales them), so a cached chunk serves at any stage size.
function penStretch(c:CanvasRenderingContext2D,ink:PenInk,p:number,j0:number,j1:number){
  const xy=ink.xy[p],k=Math.floor(j0/penChunk)
  const whole=j1-j0===penChunk&&j0%penChunk===0
  if(whole&&penHasPath){
    let path=ink.chunks[p][k]
    if(!path){
      path=new Path2D()
      for(let j=j0;j<=j1;j++)j===j0?path.moveTo(xy[2*j],xy[2*j+1]):path.lineTo(xy[2*j],xy[2*j+1])
      ink.chunks[p][k]=path
    }
    c.stroke(path)
    return
  }
  c.beginPath()
  for(let j=j0;j<=j1;j++)j===j0?c.moveTo(xy[2*j],xy[2*j+1]):c.lineTo(xy[2*j],xy[2*j+1])
  c.stroke()
}
const penFadeSeconds={Short:14,Long:40} as const
// The size of pen p's figure: the inner pens (lower notes) smaller, or larger with High inside.
export function penSize(R:number,p:number,pens:number,high=false){const k=high?pens-1-p:p;return R*.8*(.42+.58*(k+1)/pens)}

export function drawHarmonograph(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number){
  const pg=s.harmonograph!,pal=palettes[s.palette]??palettes.Dusk,now=penNow(s,b),scene=now.scene
  const {pens,D,quiet}=scene.drawing,t=now.t,spb=60/s.bpm,glow=(s.glow??72)/100
  const fade=pg.fade??'Long',span=fade==='Whole drawing'?D:penFadeSeconds[fade]
  const copies=Math.max(1,pg.symmetry??1),width=pg.width??1.2,P=pens.length,shared=copies>1?.8/Math.sqrt(copies):1
  const colour=(p:number)=>pal[p%pal.length],high=s.pitchLayout==='High inside'
  const size=(p:number)=>penSize(R,p,P,high),hold=.8+1.2*(s.trail??65)/100
  // Lifted near the end of a drawing, placed at the swing.
  const lift=Math.max(0,Math.min(1,(t-(D-1.6))/1.2)),place=Math.max(0,1-t/1.4)
  // 1. The centre lines: where the pens strike.
  const reach=R*.98
  c.save()
  c.lineWidth=1;c.strokeStyle='#e7c98f';c.globalAlpha=.1
  c.beginPath();c.moveTo(-reach,0);c.lineTo(reach,0);c.moveTo(0,-reach);c.lineTo(0,reach);c.stroke()
  // 2. The lines: this drawing, and the last one fading for a few seconds after the swing.
  // With Symmetry and the Whole drawing (many points) they are drawn once into a layer of
  // their own, then laid down turned round the centre; shorter lines are simply drawn again.
  const m=c.getTransform(),scale=Math.hypot(m.a,m.b)||1,side=Math.ceil(2*R*1.02*scale)
  const sheet=copies>1&&fade==='Whole drawing'?penSheet(side):undefined,g=sheet?.getContext('2d')
  const turns=sheet?1:copies
  const ink:CanvasRenderingContext2D=g??c
  if(g){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,side,side);g.setTransform(scale,0,0,scale,side/2,side/2)}
  ink.globalCompositeOperation='lighter'
  ink.lineJoin='round';ink.lineCap='round'
  const layers:{ink:PenInk;at:number;dim:number}[]=[]
  const before=now.n>0&&t<3?penScene(s,now.n-1):undefined
  if(before)layers.push({ink:penInk(before),at:before.drawing.D,dim:1-t/3})
  layers.push({ink:penInk(scene),at:t,dim:1})
  for(const {ink:line,at,dim} of layers){
    const head=at/line.step
    fillInk(line,Math.ceil(head))
    const last=Math.min(line.count,Math.floor(head)),first=Math.max(0,Math.floor((at-span)/line.step))
    if(last<=first)continue
    for(let copy=0;copy<turns;copy++)line.scene.drawing.pens.forEach((_,p)=>{
      const A=size(p)
      ink.save();ink.rotate(penTau*copy/turns);ink.scale(A,-A)
      ink.strokeStyle=colour(p);ink.lineWidth=width/A
      // Chunk by chunk, each as bright as its age allows.
      for(let j0=Math.floor(first/penChunk)*penChunk;j0<last;j0+=penChunk){
        const a=Math.max(j0,first),z=Math.min(last,j0+penChunk)
        const age=at-z*line.step,f=Math.max(0,1-age/span)
        // Lines add up where they cross, so many copies or a whole drawing draw fainter.
        const alpha=(fade==='Whole drawing'?.1+.5*f*f:.75*f**1.4)*dim*shared
        if(alpha<.01||z<=a)continue
        ink.globalAlpha=alpha
        penStretch(ink,line,p,a,z)
      }
      // The last stretch up to the pen itself.
      if(dim===1){
        const [x,y]=penPoint(line.scene.drawing.pens[p],at),j=last
        ink.globalAlpha=.8*shared;ink.beginPath();ink.moveTo(line.xy[p][2*j],line.xy[p][2*j+1]);ink.lineTo(x,y);ink.stroke()
      }
      ink.restore()
    })
  }
  if(sheet){
    c.globalCompositeOperation='lighter';c.globalAlpha=1
    for(let copy=0;copy<copies;copy++){
      c.save();c.rotate(penTau*copy/copies)
      c.drawImage(sheet,-side/2/scale,-side/2/scale,side/scale,side/scale)
      c.restore()
    }
  }
  c.globalCompositeOperation='source-over'
  // Cue lead: a ring closes on the place where each pen will next strike.
  const lead=s.cueSeconds??2
  if(lead>0)pens.forEach((pen,p)=>{
    const next=scene.strikes.find(e=>e.beat>b&&e.i<penBassLane&&e.i>>1===p)
    if(!next)return
    const u=(next.beat-b)*spb
    if(u>=lead)return
    const A=size(p),[x,y]=penPoint(pen,next.t),k=1-u/lead
    c.globalAlpha=.32*k;c.strokeStyle=colour(p);c.lineWidth=1
    c.beginPath();c.arc(A*x,-A*y,2+R*.06*(1-k),0,penTau);c.stroke()
  })
  // 3. Strikes just past (Trail holds them longer): a ring at the pen, a bloom where
  // two pens align, a link between them (Links); crossings also light the line crossed.
  const recent=scene.strikes.filter(e=>e.beat<=b+1e-9&&(b-e.beat)*spb<hold)
  for(const e of recent){
    const a=(b-e.beat)*spb
    if(e.i===penBedLane)continue
    if(e.i===penBassLane){
      // The bass pen: a slow gold breath round the centre.
      c.globalAlpha=.35*(1-a/hold);c.strokeStyle='#f2cf8a';c.lineWidth=1.2
      c.beginPath();c.arc(0,0,R*(.05+.12*a),0,penTau);c.stroke()
      continue
    }
    const p=e.i>>1,pen=pens[p]
    if(!pen)continue
    const A=size(p),[x,y]=penPoint(pen,e.t),X=A*x,Y=-A*y,col=colour(p),k=1-a/hold
    if(pg.strike!=='Turns'){
      // The line it crossed: a short bright stroke along the centre line.
      c.globalAlpha=.45*k*k;c.strokeStyle='#f6deb7';c.lineWidth=1
      c.beginPath()
      if(e.i%2)c.moveTo(X-R*.06,0),c.lineTo(X+R*.06,0)
      else c.moveTo(0,Y-R*.06),c.lineTo(0,Y+R*.06)
      c.stroke()
    }
    c.globalAlpha=.7*k*e.velocity;c.strokeStyle=col;c.lineWidth=1.1
    c.beginPath();c.arc(X,Y,2+R*.05*a,0,penTau);c.stroke()
    if(e.align&&s.links){
      // Links: a fine line to the other pen that struck with it.
      const o=recent.find(f=>f!==e&&f.align&&f.i<penBassLane&&f.i>>1!==p&&Math.abs(f.t-e.t)<=.06)
      if(o&&o.i>>1>p&&pens[o.i>>1]){
        const B=size(o.i>>1),[ox,oy]=penPoint(pens[o.i>>1],o.t)
        c.globalAlpha=.6*k*s.links/100;c.strokeStyle='#f2cf8a';c.lineWidth=1
        c.beginPath();c.moveTo(X,Y);c.lineTo(B*ox,-B*oy);c.stroke()
      }
    }
    if(e.align&&glow){
      const r=R*(.05+.1*a),g=c.createRadialGradient(X,Y,0,X,Y,r)
      g.addColorStop(0,'#fff1d2');g.addColorStop(1,'#f2cf8a00')
      c.globalAlpha=.55*k*glow;c.fillStyle=g
      c.beginPath();c.arc(X,Y,r,0,penTau);c.fill()
    }
  }
  // Chains: a fine line through the pen tips, inner to outer.
  if(s.chains&&P>1){
    c.globalAlpha=.3*(1-lift);c.strokeStyle='#e9d6ae';c.lineWidth=.8
    c.beginPath()
    pens.forEach((pen,p)=>{const A=size(p),[x,y]=penPoint(pen,t);p?c.lineTo(A*x,-A*y):c.moveTo(A*x,-A*y)})
    c.stroke()
  }
  // 4. The pen tips: glowing, brighter just after a strike; a closing ring as the pen is placed.
  pens.forEach((pen,p)=>{
    const A=size(p),[x,y]=penPoint(pen,t),X=A*x,Y=-A*y,col=colour(p)
    const struck=recent.filter(e=>e.i>>1===p&&e.i<penBassLane).map(e=>(b-e.beat)*spb)
    const hot=struck.length?Math.exp(-Math.min(...struck)*3):0,on=1-lift
    if(glow){
      const r=Math.max(6,R*.035)*(1+hot),g=c.createRadialGradient(X,Y,0,X,Y,r)
      g.addColorStop(0,col);g.addColorStop(1,col+'00')
      c.globalAlpha=(.35+.45*hot)*glow*on;c.fillStyle=g
      c.beginPath();c.arc(X,Y,r,0,penTau);c.fill()
    }
    c.globalAlpha=(.85+.15*hot)*on;c.fillStyle=hot>.3?'#fff6e2':col
    c.beginPath();c.arc(X,Y,Math.max(1.6,R*.008)*(1+.5*hot),0,penTau);c.fill()
    if(place>0){
      c.globalAlpha=.6*place;c.strokeStyle=col;c.lineWidth=1
      c.beginPath();c.arc(X,Y,2+R*.08*place,0,penTau);c.stroke()
    }
    if(lift>0){
      c.globalAlpha=.4*lift*(1-lift);c.strokeStyle=col;c.lineWidth=1
      c.beginPath();c.arc(X,Y,2+R*.06*lift,0,penTau);c.stroke()
    }
  })
  // 5. The rig, faint at the stage edge: each pen's x rod hangs and swings side to
  // side, its y rod pivots at its left end and swings up and down; the bass pen swings in the middle.
  if(pg.rig!==false){
    const L=Math.max(14,R*.09),y0=Math.min(h/2,R*1.12)-L*.4,gap=L*2.6,start=-(P-1)/2*gap-(pg.bass?gap*.7:0)
    c.lineWidth=1;c.lineCap='round'
    pens.forEach((pen,p)=>{
      const [x,y]=penPoint(pen,t),cx=start+p*gap,cy=y0-L*.55,col=colour(p)
      const ax=.55*x/1.2,ay=.55*y/1.2
      c.globalAlpha=.22;c.strokeStyle='#cdbb98'
      c.beginPath();c.moveTo(cx,cy-L*.55);c.lineTo(cx+L*Math.sin(ax),cy-L*.55+L*Math.cos(ax))
      c.moveTo(cx-L*.55,cy);c.lineTo(cx-L*.55+L*Math.cos(ay),cy-L*Math.sin(ay));c.stroke()
      c.globalAlpha=.55;c.fillStyle=col
      c.beginPath();c.arc(cx+L*Math.sin(ax),cy-L*.55+L*Math.cos(ax),2.2,0,penTau)
      c.arc(cx-L*.55+L*Math.cos(ay),cy-L*Math.sin(ay),2.2,0,penTau);c.fill()
    })
    if(pg.bass){
      const cx=start+(P-1)*gap+gap*1.4,cy=y0-L*.9,a=.5*swingAt(scene.drawing.bass,Math.min(t,D))
      c.globalAlpha=.22;c.strokeStyle='#cdbb98'
      c.beginPath();c.moveTo(cx,cy-L*.4);c.lineTo(cx+1.4*L*Math.sin(a),cy-L*.4+1.4*L*Math.cos(a));c.stroke()
      c.globalAlpha=.5;c.fillStyle='#f2cf8a'
      c.beginPath();c.arc(cx+1.4*L*Math.sin(a),cy-L*.4+1.4*L*Math.cos(a),3,0,penTau);c.fill()
    }
  }
  // The quiet: past the strike floor the pens settle without striking.
  if(t>quiet){c.globalAlpha=.18*Math.min(1,(t-quiet)/2)*(1-lift);c.strokeStyle='#e7c98f';c.lineWidth=1;c.beginPath();c.arc(0,0,R*.02,0,penTau);c.stroke()}
  c.restore()
  c.globalAlpha=1
}
