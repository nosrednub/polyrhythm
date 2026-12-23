import {chordAt,playbackBpm,type Score} from '../engine/score.ts'
import {holdStill} from './detail.ts'
import {pieceNow,pieceBaked,pieceSource,pieceScene,pieceAudible,pedalAt,type PieceStrike,type PieceScene} from '../engine/pieces.ts'

// Lake: the piece as a night lake, seen from the shore (docs/plans/pieces.md). Every note comes down out of the sky as
// a light, on its own straight path to its own place on the water, low notes left and high notes right, and lands
// there on its beat: the one bright moment on the stage. What it leaves is quieter and of another kind: a
// ripple, a pool of light that lies on the water for as long as the pedal holds it, and a rise in the hills across the
// lake. A bar is one ridge, high where its notes were; each new bar pushes the last ones back into the mist, so the
// hills are the piece so far. The sky and water take the colour of the harmony.
const lakeTau=Math.PI*2
export interface LakeNote {i:number;midi:number;velocity:number;beat:number;d:number;ring:number;live?:boolean}
// The one projection. The plane of the places the notes land on (z=0) is the screen, so those never move; what lies
// beyond it is drawn towards the eye's own place, (x, y), and shifts as the eye drifts. dist: from the eye to the plane.
export interface LakeEye {x:number;y:number;dist:number}
export function lakePoint(eye:LakeEye,x:number,y:number,z:number):[number,number,number]{
  const k=eye.dist/(eye.dist+z)
  return [eye.x+(x-eye.x)*k,eye.y+(y-eye.y)*k,k]
}
// The eye drifts a step to each side over about a minute and a half, farther with Motion; Hold still, or no Motion
// and Bass currents (Stage) at 0, rests it.
export function lakeEye(s:Score,b:number,w:number,h:number):LakeEye{
  const t=b*60/playbackBpm(s),sway=holdStill.on?0:Math.max(Math.min(1,(s.currentDepth??0)/16),(s.motion?.amount??0)/40)
  return {x:Math.sin(t*lakeTau/96)*w*.1*sway,y:-h*.02+Math.sin(t*lakeTau/71)*h*.012*sway,dist:h}
}
// A harmony's night: its root's place on the circle of fifths from the key's, so near harmonies are near in colour.
// Home is blue; each fifth up is a step to violet and rose, each fifth down a step to green.
function lakeHue(s:Score,chord:ReturnType<typeof chordAt>){
  const steps=((((chord.custom?.root??chord.bass)-s.root)*7)%12+12)%12
  return 224+(steps>6?(steps-12)*13:steps*20)
}
// The lines' own colours, bright and at least 40 degrees apart, from the scene's palette.
const lakeColourMemo=new Map<string,string[]>()
function lakeColours(cols:string[]){
  const key=cols.join(),hit=lakeColourMemo.get(key)
  if(hit)return hit
  const hues:number[]=[],out=cols.map(hex=>{
    const [r,g,b]=[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)/255),hi=Math.max(r,g,b),span=hi-Math.min(r,g,b)||1
    let hue=(60*(hi===r?(g-b)/span:hi===g?(b-r)/span+2:(r-g)/span+4)+360)%360
    for(let n=0;n<9&&hues.some(x=>Math.abs((x-hue+540)%360-180)<40);n++)hue=(hue+320)%360
    hues.push(hue)
    const f=(n:number)=>{const k=(n+hue/30)%12;return Math.round(255*(.7-.3*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}
    return '#'+f(0)+f(8)+f(4)
  })
  lakeColourMemo.set(key,out)
  return out
}
const lakeEase=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
const lakeTint=(h:number,sat:number,l:number,a=1)=>`hsla(${Math.round(h)},${Math.round(sat)}%,${Math.round(l*10)/10}%,${a})`
function lakeGlow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,col:string,alpha:number){
  if(alpha<.012||rx<=0)return
  c.save();c.translate(x,y);c.scale(1,ry/rx)
  const g=c.createRadialGradient(0,0,0,0,0,rx)
  g.addColorStop(0,col);g.addColorStop(.35,col+'70');g.addColorStop(1,col+'00')
  c.globalAlpha=Math.min(1,alpha);c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,lakeTau);c.fill();c.restore()
}
const lakeRidges=[14,12,8,6],lakePoints=[96,72,48,36]

export function drawLake(c:CanvasRenderingContext2D,s:Score,b:number,w:number,h:number,detail:number,{notes,cols:given,live,span:[lo,hi]}:{notes:(from:number,to:number)=>LakeNote[];cols:string[];live:string;span:[number,number]}){
  const cols=[...lakeColours(given),live],bpm=playbackBpm(s),spb=60/bpm,shine=(s.glow??72)/72,eye=lakeEye(s,b,w,h),F=eye.dist
  const now=pieceNow(s,b),baked=pieceBaked(pieceSource(s.piece!)),pedal=pedalAt(s,b)
  const wide=Math.min(w*.88,h*1.55),shore=h*(h>w?.27:.235),unit=Math.min(wide/(hi-lo+1),h*.03),big=Math.min(w,h)
  const X=(m:number)=>((m-lo)/(hi-lo)-.5)*wide,far=(m:number)=>{const u=X(m)*2/wide;return F*.1*(1-u*u)}
  const flat=(shore-eye.y)/F,far0=eye.y+h*.075
  // The harmony's colour, crossfaded over a second as it changes.
  const chord=chordAt(s,b),was=chordAt(s,Math.max(0,chord.start-1e-6)),k=chord.index?lakeEase((b-chord.start)*spb/1.2):1
  const from=lakeHue(s,was),hue=from+(lakeHue(s,chord)-from)*k,bloom=chord.index?Math.exp(-(b-chord.start)*spb/1.6)*lakeEase((b-chord.start)*spb/.35):0
  // The sky, lit from the horizon.
  const sky=c.createLinearGradient(0,-h/2,0,far0)
  sky.addColorStop(0,lakeTint(hue-14,50,3.5));sky.addColorStop(.55,lakeTint(hue-6,50,9));sky.addColorStop(1,lakeTint(hue+10,52,25+7*bloom))
  c.globalAlpha=1;c.fillStyle=sky;c.fillRect(-w/2,-h/2,w,far0+h/2+1)
  // Stars, and a moon that crosses the sky once a pass.
  c.fillStyle='#e9eefc'
  const stars=[90,60,36,24][detail]
  for(let n=0;n<stars;n++){
    const u=(n*.6180339887)%1,v=(n*.7548776662)%1,x=(u-.5)*w*1.05-eye.x*.25,y=-h/2+v*v*(h*.42)
    c.globalAlpha=(.12+.3*((n*.3819)%1))*(1-v*.7)*(1+.3*Math.sin(b*spb*.35+n*2.4))
    c.fillRect(x,y,n%7?1.2:2,n%7?1.2:2)
  }
  const u=(b-now.start)/now.L,mx=(u-.5)*w*.84-eye.x*.3,my=-h*(.2+.2*Math.sin(Math.PI*u)),mr=big*.02,rise=lakeEase(Math.min(u,1-u)*14)
  c.globalCompositeOperation='lighter'
  lakeGlow(c,mx,my,mr*6,mr*6,'#cfd8f2',.2*rise)
  c.globalCompositeOperation='source-over'
  c.globalAlpha=.8*rise;c.fillStyle='#e6e8f0';c.beginPath();c.arc(mx,my,mr,0,lakeTau);c.fill()
  // The hills: a ridge a bar, the newest nearest, rising note by note as it is played.
  const bars=baked.bars,points=lakePoints[detail],local=b-now.start
  let bar=0;while(bar+1<bars.length&&bars[bar+1]<=local+1e-9)bar++
  const part=(local-bars[bar])/((bars[bar+1]??now.L)-bars[bar]),total=now.n*bars.length+bar,keep=lakeRidges[detail]
  const back=(age:number)=>age<0?-h*.02:h*.13*Math.sqrt(age/(keep+1))*lakeEase(age)
  for(let a=Math.min(keep,total);a>=0;a--){
    const N=total-a,pass=Math.floor(N/bars.length),j=N-pass*bars.length,age=a+part,deep=age/(keep+1),fade=deep**1.5
    const line=lakeRidge(s,pass,j,points,lo,hi,a>1?undefined:b,spb),own=lakeHue(s,chordAt(s,pass*now.L+bars[j]+1e-6)),kk=lakePoint(eye,0,0,F*(1.7+.34*age))[2]
    const lift=back(age),tall=h*.42*kk*(.75+.25*lakeEase(age)),left=-w*.6+eye.x*(1-kk)*.8
    // The farthest melt into the sky. Each is painted only down to the one before it.
    c.globalAlpha=Math.min(1,(keep+1-age)/2)
    c.beginPath()
    for(let q=0;q<=points;q++)c.lineTo(left+(q/points)*w*1.2,far0-lift-line[q]*tall-.5)
    c.strokeStyle=lakeTint(own,30-14*fade,46);c.lineWidth=1;c.stroke()
    const foot=far0-back(age-1)+2,top=lakeTint(own,34-6*fade,14+10*fade)
    c.lineTo(w*.6+2,foot);c.lineTo(-w*.6-2,foot);c.closePath()
    if(a<3){
      const g=c.createLinearGradient(0,far0-lift-tall*.8,0,far0)
      g.addColorStop(0,top);g.addColorStop(1,lakeTint(hue+10,30,9+16*deep));c.fillStyle=g
    }else c.fillStyle=top
    c.fill()
  }
  const held=pedal?pedal.down?lakeEase(pedal.since*spb/1.5):1-lakeEase(pedal.since*spb/.3):0
  const water=c.createLinearGradient(0,far0,0,h/2)
  water.addColorStop(0,lakeTint(hue+10,50,17+5*bloom,0));water.addColorStop(.05,lakeTint(hue+10,50,16+5*bloom));water.addColorStop(.3,lakeTint(hue,52,9+3*held));water.addColorStop(1,lakeTint(hue-14,50,3))
  c.globalAlpha=1;c.fillStyle=water;c.fillRect(-w/2,far0,w,h/2-far0)
  // The moon on the water.
  c.fillStyle='#e6e8f0'
  for(let q=0;q<(detail>1?4:9);q++){
    const y=far0+h*(.02+.004*q*q+.02*q);c.globalAlpha=(.2-.018*q)*rise
    c.beginPath();c.ellipse(mx+Math.sin(b*spb*.5+q*1.7)*mr*.3,y,mr*(.5+.16*q+.2*Math.sin(b*spb*.7+q*2.3)),1+q*.18,0,0,lakeTau);c.fill()
  }
  // Mist where the hills meet the water, and the light a new harmony sends across it.
  const mist=c.createLinearGradient(0,far0-h*.05,0,far0+h*.06)
  mist.addColorStop(0,lakeTint(hue+10,45,40,0));mist.addColorStop(.45,lakeTint(hue+10,50,50,.22+.35*bloom));mist.addColorStop(1,lakeTint(hue,45,30,0))
  c.globalAlpha=1;c.fillStyle=mist;c.fillRect(-w/2,far0-h*.05,w,h*.11)
  // The line the lights come down to.
  c.globalAlpha=.16;c.strokeStyle='#e9eefc';c.lineWidth=1;c.beginPath()
  for(let q=0;q<=24;q++){const [x,y]=lakePoint(eye,(q/24-.5)*wide*1.06,shore,far(lo+(hi-lo)*(q/24)));q?c.lineTo(x,y):c.moveTo(x,y)}
  c.stroke()
  c.globalCompositeOperation='lighter';c.lineCap='round'
  const ahead=Math.max(3,Math.min(8,6/spb)),all=notes(b-9/spb,b+ahead*1.02),spot=(m:number)=>lakePoint(eye,X(m),shore,far(m))
  // On the water: ripples, and pools of light while the strings ring.
  const ringing:LakeNote[]=[]
  for(const e of all){
    const since=(b-e.beat)*spb
    if(since<0)continue
    const [x,y,kk]=spot(e.midi),col=cols[e.i],low=e.i===0?1.9:e.i===1?1:1.15,left=(b-e.beat-e.ring)*spb
    if(since<3.2)for(let q=0;q<(detail>1?1:2);q++){
      const t=since-q*.5
      if(t<=0||t>2.7)continue
      const r=big*(.012+.052*Math.sqrt(t))*low*(.6+.5*e.velocity)
      c.globalAlpha=.34*(1-t/2.7)**2;c.strokeStyle=col;c.lineWidth=1.1
      c.beginPath();c.ellipse(x,y,r*kk,r*kk*flat*1.15,0,0,lakeTau);c.stroke()
    }
    const hold=Math.exp(-since/(e.i===0?5:3))*(left>0?Math.max(0,1-left/.45):1)
    if(hold>.03){
      ringing.push(e)
      const r=big*(e.i===0?.15:.075)*(.65+.5*e.velocity)
      lakeGlow(c,x,y+r*.02,r,r*.3,col,.42*hold*shine)
      // Its light stands in the water, towards us.
      c.globalAlpha=.16*hold;c.fillStyle=col
      for(let q=0;q<(detail>1?3:6);q++){
        const half=unit*(.5-.05*q)*low*(1+.25*Math.sin(b*spb*1.1+q*1.9+e.midi))
        c.beginPath();c.ellipse(x+Math.sin(b*spb*.8+q*1.3+e.midi)*unit*.12*q,y+big*(.022+.026*q),Math.max(1,half),big*.0042,0,0,lakeTau);c.fill()
      }
    }
  }
  // The harmony so far: its places joined, low to high.
  const held1=[...new Map(ringing.filter(e=>e.beat>=chord.start-1e-6).sort((x,y)=>x.midi-y.midi).map(e=>[e.midi,e])).values()]
  if(held1.length>1){
    c.globalAlpha=.2;c.strokeStyle=lakeTint(hue,60,78);c.lineWidth=1;c.beginPath()
    held1.forEach((e,j)=>{const [x,y]=spot(e.midi);j?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()
  }
  // Coming: a light on its way down to its place, clearer all the way, a ring there closing in as it lands.
  c.globalCompositeOperation='source-over'
  const top=(-h*.52-eye.y)/(1/(1+.5))+eye.y,fall=(shore-top)/ahead
  const path=(m:number,beats:number)=>lakePoint(eye,X(m),shore-fall*beats,far(m)+F*.5*beats/ahead)
  // The melody's thread, a line through the lights to come.
  const lead=all.filter(e=>!e.live&&e.i===2&&e.beat>b-.01)
  if(lead.length>1){
    c.globalAlpha=.2;c.strokeStyle=cols[2];c.lineWidth=1.2;c.beginPath()
    lead.forEach((e,j)=>{const [x,y]=path(e.midi,Math.max(0,e.beat-b));j?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()
  }
  for(const e of all){
    const until=e.beat-b
    if(e.live||until<=0&&b>=e.beat+e.d)continue
    const near=1-Math.max(0,until)/ahead,hot=until<=0?1:lakeEase(1-until*spb/.7),col=cols[e.i],[x0,y0,k0]=path(e.midi,Math.max(0,until))
    const [x1,y1]=path(e.midi,Math.min(ahead,Math.max(.06,until+e.d*(e.i>2?.55:1)-.04))),wide0=unit*(e.i===0?1.15:e.i===1?.52:e.i===2?.72:.5)*k0,alpha=lakeEase(near*5)*(.42+.4*near)
    // A comet: brightest at its head, where its beat is, its tail as long as the note.
    const body=c.createLinearGradient(x0,y0,x1,y1)
    body.addColorStop(0,col);body.addColorStop(1,col+(e.i===0?'80':'38'))
    c.strokeStyle=body;c.lineWidth=wide0
    if(detail<3){c.globalAlpha=alpha*.1;for(const q of detail?[2.2]:[2.8,1.9]){c.lineWidth=wide0*q;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}}
    c.globalAlpha=alpha;c.lineWidth=wide0;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
    lakeGlow(c,x0,y0,unit*(1.5+1.7*hot)*(e.i===0?1.7:1),unit*(1.5+1.7*hot)*(e.i===0?1.7:1),col,(.1+.25*near+.4*hot)*shine)
    c.fillStyle='#fffaf0';c.globalAlpha=.25+.3*near+.45*hot;c.beginPath();c.arc(x0,y0,wide0*(.36+.2*hot),0,lakeTau);c.fill()
    const [sx,sy]=spot(e.midi)
    if(until>0&&until*spb<1.1){
      const g=until*spb/1.1,r=unit*(.8+2.6*g)*(e.i===0?1.6:1)
      c.globalAlpha=.5*(1-g);c.strokeStyle=col;c.lineWidth=1.3;c.beginPath();c.ellipse(sx,sy,r,r*flat*1.2,0,0,lakeTau);c.stroke()
    }
  }
  c.globalCompositeOperation='lighter'
  // Places on the water, and the strike itself: the brightest thing there is.
  const marks=new Set(all.filter(e=>e.beat>b).map(e=>e.midi))
  for(const m of marks){const [x,y]=spot(m);c.globalAlpha=.3;c.fillStyle='#e9eefc';c.beginPath();c.ellipse(x,y,2.2,1.1,0,0,lakeTau);c.fill()}
  for(const e of all){
    const since=(b-e.beat)*spb
    if(since<0)continue
    const on=b<e.beat+e.d||since<.12,bright=(e.live&&on?1:Math.exp(-since/.55))*(on?1:.8)
    if(bright<.03)continue
    const [x,y]=spot(e.midi),col=cols[e.i],r=unit*(e.i===0?4.6:3)*(.7+.5*e.velocity)
    lakeGlow(c,x,y,r*1.3,r*1.05,col,.85*bright*shine);lakeGlow(c,x,y,r*.55,r*.46,'#fff6e2',bright)
    c.globalAlpha=bright;c.fillStyle='#ffffff';c.beginPath();c.ellipse(x,y,unit*(e.i===0?.7:.46),unit*(e.i===0?.42:.3),0,0,lakeTau);c.fill()
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1
}
// A bar's ridge, 0 to about 1 across the stage: a rise over each of its notes, higher for longer and higher ones.
// Kept once its last note has risen; the newest two grow with their strikes.
const lakeRidgeMemo=new WeakMap<PieceScene,Map<string,Float32Array>>()
function lakeRidge(s:Score,n:number,j:number,points:number,lo:number,hi:number,b:number|undefined,spb:number){
  const scene=pieceScene(s,n),bars=pieceBaked(pieceSource(s.piece!)).bars,from=scene.start+bars[j],to=scene.start+(bars[j+1]??scene.L)
  let kept=lakeRidgeMemo.get(scene)
  if(!kept)lakeRidgeMemo.set(scene,kept=new Map())
  const key=j+'|'+points,hit=b===undefined&&kept.get(key)
  if(hit)return hit
  const out=new Float32Array(points+1),add=(e:PieceStrike)=>{
    if(!pieceAudible(s,e.i)||e.beat<from-1e-9||e.beat>=to-1e-9)return
    const grown=b===undefined?1:lakeEase((b-e.beat)*spb/1.4)
    if(!grown)return
    const x=((e.midi-lo)/(hi-lo)-.5)*.66+.5,size=(e.i===0?.5:.3)*(.55+.5*e.velocity)*grown,spread=e.i===0?.045:.02
    for(let q=0;q<=points;q++){const t=(q/points-x)/spread;out[q]+=size*Math.exp(-t*t/2)}
  }
  for(const e of scene.strikes)add(e)
  // Soft summits: the more notes agree on a place the less each adds.
  for(let q=0;q<=points;q++)out[q]=1-Math.exp(-out[q]*1.1)+.05*(1+Math.sin(q/points*17+n*5+j*2.4))
  if(b===undefined)kept.set(key,out)
  return out
}
