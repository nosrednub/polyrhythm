import {chordAt,playbackBpm,type Score} from '../engine/score.ts'
import {holdStill} from './detail.ts'
import {pieceNow,pieceScene,pieceAudible,pieceFullness,pieceRounds} from '../engine/pieces.ts'
import type {LakeNote} from './lake.ts'

// Snowfall: the piece as a quiet night of snow. Every note is a flake that drifts down to its own place on the ground,
// low notes left and high notes right, and settles there on its beat. One star stands over it, small while the tune is
// alone and fullest when every part sings; a thread of light joins it to each note as it lands, and the notes of one
// harmony are joined to each other. Under the ground each round of the piece is a furrow, one below the other from its
// first beat to its last. The tune is the same gold marks in each, so what differs between two rounds is easy to see.
const snowTau=Math.PI*2
const snowEase=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
function snowGlow(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string,alpha:number){
  if(alpha<.01||r<=0)return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(.3,col+'55');g.addColorStop(1,col+'00')
  c.globalAlpha=Math.min(1,alpha);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,snowTau);c.fill()
}
// A six-armed flake, its branches set by the note's name, so the same note is always the same flake. flat: 1 upright, less as it lies down.
export function snowFlake(c:CanvasRenderingContext2D,x:number,y:number,r:number,turn:number,midi:number,flat=1,plain=false){
  const name=(midi%12+12)%12,near=.34+.05*(name%4),far=near+.24+.04*(name%3),barb=.2+.03*(name%5)
  c.beginPath()
  for(let q=0;q<6;q++){
    const a=turn+q*snowTau/6,ux=Math.cos(a),uy=Math.sin(a)
    c.moveTo(x,y);c.lineTo(x+ux*r,y+uy*r*flat)
    if(!plain)for(const [at,len] of [[near,barb],[far,barb*.7]])for(const side of [-1,1]){
      const v=a+side*snowTau/6,px=x+ux*r*at,py=y+uy*r*at*flat
      c.moveTo(px,py);c.lineTo(px+Math.cos(v)*r*len,py+Math.sin(v)*r*len*flat)
    }
  }
  c.stroke()
}
// The rounds shown, as furrows: the five of one arc, or the five of this stretch.
export const snowRounds=(n:number)=>Array.from({length:pieceRounds},(_,j)=>n-n%pieceRounds+j)

export function drawSnowfall(c:CanvasRenderingContext2D,s:Score,b:number,w:number,h:number,detail:number,{notes,cols:given,live,span:[lo,hi]}:{notes:(from:number,to:number)=>LakeNote[];cols:string[];live:string;span:[number,number]}){
  const cols=[...given.map((col,i)=>i===2?'#f0d8a4':i?col:'#c9b48a'),live],spb=60/playbackBpm(s),shine=(s.glow??72)/72,t=holdStill.on?0:b*spb,now=pieceNow(s,b),full=pieceFullness(s,b)
  const tall=h>w,wide=Math.min(w*.86,h*1.5),big=Math.min(w,h),unit=Math.max(4,Math.min(wide/(hi-lo+1)*1.1,big*.022)),ground=h*(tall?.17:.16),sky=-h*.5
  const X=(m:number)=>((m-lo)/(hi-lo)-.5)*wide
  // The snow lies in soft drifts, a little deeper while the piece is full.
  const lie=(x:number)=>{const u=x/w;return ground-h*(.012+.022*full)*(1+.6*Math.sin(u*5.1+1)+.35*Math.sin(u*11.7+2.3))}
  // The star, and its place over the ground.
  const sx=0,sy=-h*(tall?.33:.36),star=big*(.02+.05*snowEase(full)),pulse=1+.05*Math.sin(t*.5)
  snowGlow(c,sx,sy,star*7,'#f3e2b8',(.16+.3*full)*shine)
  // Quiet snow behind, more of it as more parts sing.
  c.fillStyle='#dfe6f2'
  const loose=[130,90,50,24][detail]
  for(let n=0;n<loose;n++){
    const u=(n*.6180339887)%1,v=(n*.7548776662)%1,on=snowEase((.12+.88*full-n/loose)*6)
    if(!on)continue
    const drop=(v+t*(.009+.008*u))%1,x=((u+.012*Math.sin(t*.22+n))%1-.5)*w*1.04,y=sky+drop*(ground-sky)
    c.globalAlpha=(.1+.2*((n*.3819)%1))*on*Math.min(1,drop*8,(1-drop)*8)
    c.beginPath();c.arc(x,y,.7+1.1*((n*.2371)%1),0,snowTau);c.fill()
  }
  // The ground.
  const steps=[60,48,36,24][detail],bank=c.createLinearGradient(0,ground-h*.06,0,h/2)
  bank.addColorStop(0,'#8ea2bd3a');bank.addColorStop(.3,'#51627c30');bank.addColorStop(1,'#1c263600')
  c.globalAlpha=1;c.fillStyle=bank;c.beginPath();c.moveTo(-w*.75,h*.85)
  for(let q=0;q<=steps;q++){const x=(q/steps-.5)*w*1.5;c.lineTo(x,lie(x))}
  c.lineTo(w*.75,h*.85);c.closePath();c.fill()
  c.globalAlpha=.3;c.strokeStyle='#cfdaea';c.lineWidth=1;c.beginPath()
  for(let q=0;q<=steps;q++){const x=(q/steps-.5)*w*1.5;if(q)c.lineTo(x,lie(x));else c.moveTo(x,lie(x))}
  c.stroke()
  const ahead=7/spb,all=notes(b-9/spb,b+ahead),chord=chordAt(s,b)
  c.lineCap='round'
  // The star's points: four, the lowest longest, and four more between them as the parts join.
  c.strokeStyle='#f7e9c6'
  for(let q=0;q<8;q++){
    const on=q%4===0?1:q%2?snowEase((full-.35)*3):.5+.5*full,a=-Math.PI/2+q*snowTau/8
    if(!on)continue
    const len=star*pulse*(q===4?2.6:q%4===0?1.7:q%2?.9:1.4)*(.5+.5*on)
    c.globalAlpha=(.35+.4*full)*on;c.lineWidth=q%4?1:1.4
    c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*len,sy+Math.sin(a)*len);c.stroke()
  }
  c.globalAlpha=.95;c.fillStyle='#fff6e2';c.beginPath();c.arc(sx,sy,star*.16+1.2,0,snowTau);c.fill()
  // On the ground: each note where it settled, fading as its sound does, and a thread to the star as it lands.
  const ringing:LakeNote[]=[]
  for(const e of all){
    const since=(b-e.beat)*spb
    if(since<0)continue
    const left=(b-e.beat-e.ring)*spb,held=Math.exp(-since/(e.i===0?5:3))*(left>0?Math.max(0,1-left/.6):1)
    if(held<.03)continue
    const x=X(e.midi),y=lie(x),col=cols[e.i],r=unit*(e.i===2?1.05:e.i===0?1.25:.8),hot=Math.exp(-since/.7)
    ringing.push(e)
    c.globalAlpha=.24*Math.exp(-since/.9)*shine;c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(sx,sy);c.lineTo(x,y);c.stroke()
    snowGlow(c,x,y,r*(2.4+1.6*hot),col,(.22*held+.4*hot*(.5+.5*e.velocity))*shine)
    c.globalAlpha=.85*held;c.strokeStyle=col;c.lineWidth=1.2;snowFlake(c,x,y,r,e.midi,e.midi,.42,detail>2)
    c.globalAlpha=.9*hot;c.fillStyle='#fff6e2';c.beginPath();c.arc(x,y,r*.22+hot,0,snowTau);c.fill()
  }
  // The harmony, its places joined from low to high.
  const joined=[...new Map(ringing.filter(e=>e.beat>=chord.start-1e-6).sort((x,y)=>x.midi-y.midi).map(e=>[e.midi,e])).values()]
  if(joined.length>1){
    c.globalAlpha=.34;c.strokeStyle='#d8dfeb';c.lineWidth=1;c.beginPath()
    joined.forEach((e,j)=>{const x=X(e.midi);if(j)c.lineTo(x,lie(x));else c.moveTo(x,lie(x))});c.stroke()
  }
  // Coming: each flake drifts down, turning, and clearer as it nears its place.
  const path=(e:LakeNote):[number,number]=>{
    const u=Math.max(0,Math.min(1,(e.beat-b)/ahead)),from=((e.beat*7.13+e.midi*.6180339887+e.i*.37)%1+1)%1-.5
    // Each comes in from a side of its own and swings as it falls, so no two follow one line.
    const x=X(e.midi),sway=wide*(.3*from*u+.03*u**.5*Math.sin((e.beat-b)*spb*1.1+from*9))
    return [x+sway,lie(x)-(ground-sky)*1.03*u**1.12]
  }
  const tune=all.filter(e=>!e.live&&e.i===2&&e.beat>b)
  if(tune.length>1){
    c.globalAlpha=.22;c.strokeStyle=cols[2];c.lineWidth=1;c.beginPath()
    tune.forEach((e,j)=>{const [x,y]=path(e);if(j)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke()
  }
  for(const e of all){
    const until=(e.beat-b)*spb
    if(e.live||until<=0)continue
    const near=1-until/7,[x,y]=path(e),r=unit*(e.i===2?1.05:e.i===0?1.25:.8)*(.62+.38*near),shade=(.35+.65*Math.min(1,e.velocity*1.7))*snowEase(near*5)
    snowGlow(c,x,y,r*2.2,cols[e.i],(.08+.14*near)*shade*shine)
    c.globalAlpha=(.4+.5*near)*shade;c.strokeStyle=cols[e.i];c.lineWidth=e.i===2?1.3:1
    snowFlake(c,x,y,r,e.midi+(holdStill.on?0:until*.25*(e.midi%2?1:-1)),e.midi,1-.58*snowEase((near-.88)/.12),detail>2)
  }
  // The rounds. Every note of a round is a mark, left to right in time and low to high, the tune in gold.
  const field=ground+h*.085,room=(h*.46-field)/pieceRounds,L=now.L,place=(at:number)=>(at-.5)*wide,size=Math.max(1.2,Math.min(2.2,big*.0022)),here=place((b-now.start)/L)
  c.font=Math.max(9,Math.round(big*.013))+'px system-ui,sans-serif';c.textAlign='right';c.textBaseline='middle'
  for(const [j,n] of snowRounds(now.n).entries()){
    const y=field+room*(j+.5),on=n===now.n,done=n<now.n,scene=pieceScene(s,n)
    c.globalAlpha=on?.75:.3;c.fillStyle='#e6d9bb';c.fillText(String(n+1),-wide/2-size*5,y)
    c.globalAlpha=on?.2:.09;c.strokeStyle='#cfdaea';c.lineWidth=1;c.beginPath();c.moveTo(-wide/2,y+room*.36);c.lineTo(wide/2,y+room*.36);c.stroke()
    for(const e of scene.strikes){
      if(!pieceAudible(s,e.i)||detail>2&&e.i>2&&e.k%2)continue
      const x=place((e.beat-scene.start)/L),past=e.beat<=b,hot=past?Math.exp(-(b-e.beat)*spb/.8):0
      c.globalAlpha=Math.min(1,(e.i===2?1:.72)*(on?past?.8:.34:done?.42:.2)*(.5+e.velocity)+hot*.5);c.fillStyle=cols[e.i]
      const d=size*(e.i===2?1.5:1)*(1+hot);c.fillRect(x-d/2,y+room*(.32-.62*(e.midi-lo)/(hi-lo))-d/2,d,d)
    }
  }
  // Now, across every round, so the same moment of each can be compared.
  c.globalAlpha=.3;c.strokeStyle='#f2cf8a';c.lineWidth=1;c.beginPath();c.moveTo(here,field);c.lineTo(here,field+room*pieceRounds);c.stroke()
  c.globalAlpha=1
}
