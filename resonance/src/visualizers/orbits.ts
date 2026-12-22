import {palettes,randomAt,timeLabel,note} from '../engine/score.ts'
import {phase,rate,reunionBeats,cycleBeats} from '../engine/rhythm.ts'
import type {Player} from '../engine/audio.ts'

export function mountOrbits(canvas:HTMLCanvasElement,player:Player,timer:HTMLElement,progress:HTMLElement){
  const c=canvas.getContext('2d')!,tau=2*Math.PI
  let w=0,h=0,id=0,last='',points:number[][]=[]
  const resize=new ResizeObserver(()=>{
    const d=Math.min(devicePixelRatio,2)
    w=canvas.clientWidth;h=canvas.clientHeight
    canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
  })
  resize.observe(canvas)
  const stars=Array.from({length:300},(_,i)=>[randomAt(2,i),randomAt(5,i),randomAt(9,i)])
  function disk(x:number,y:number,r:number,fill:string|CanvasGradient){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  }
  function bloom(x:number,y:number,r:number,col:string,alpha:number){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.globalAlpha=alpha;disk(x,y,r,g);c.globalAlpha=1
  }
  function draw(){
    id=requestAnimationFrame(draw)
    if(!w||!h)return
    const s=player.score,b=player.beat(),R=Math.min(w,h)*.436,pal=palettes[s.palette]
    const sync=reunionBeats(s), period=sync??cycleBeats(s)
    const label=sync?timeLabel((period-b%period)*60/s.bpm):'Free'
    if(label!==last){timer.textContent=last=label}
    progress.style.transform='scaleX('+b%period/period+')'
    c.clearRect(0,0,w,h)
    for(const [x,y,a] of stars)disk(x*w,y*h,a*.85+.18,'#c7dcff55')
    c.save();c.translate(w/2,h/2)
    bloom(0,0,R*1.25,'#244c77',.23)
    for(let j=0;j<120;j++){
      const a=tau*j/120
      disk(Math.cos(a)*R*1.065,Math.sin(a)*R*1.065,j%10?.7:1.5,'#bedfff66')
    }
    c.strokeStyle='#cdeaff40';c.lineWidth=1;c.setLineDash([2,5])
    c.beginPath();c.moveTo(0,-R*1.05);c.lineTo(0,-R*.1);c.stroke();c.setLineDash([])
    const beatPulse=player.playing?Math.exp(-(b%1)*5):0
    bloom(0,0,R*.22,pal[0],.25+beatPulse*.47)
    disk(0,0,R*.026+beatPulse*2,'#efffff')
    c.beginPath();c.arc(0,0,R*(.07+.7*(b%1)),0,tau)
    c.strokeStyle=pal[0];c.globalAlpha=beatPulse*.42;c.stroke();c.globalAlpha=1
    points=[]
    for(let i=0;i<s.count;i++){
      const r=R*(.12+.88*(i+1)/s.count),ry=r*(1-s.ellipse/100)
      const p=phase(s,i,b),a=tau*(p%1)-Math.PI/2,col=pal[i%pal.length],muted=s.layers[i].muted
      points.push([r*Math.cos(a),ry*Math.sin(a)])
      c.strokeStyle=col;c.lineWidth=1;c.globalAlpha=muted?.06:.24
      c.beginPath();c.ellipse(0,0,r,ry,0,0,tau);c.stroke()
      disk(0,-ry,1.8,col)
      if(muted)continue
      const span=s.trail*.026
      if(span)for(let j=0;j<24;j++){
        c.lineWidth=3-j*.1;c.globalAlpha=.83*(1-j/24)**2
        c.beginPath();c.ellipse(0,0,r,ry,0,a-(j+1)*span/24,a-j*span/24+.003);c.stroke()
      }
      const age=(p%1)/rate(s,i)*60/s.bpm
      if(player.playing&&age<.7){
        const hit=note(s,i,Math.floor(p)),size=1+age*R*.29
        c.globalAlpha=(1-age/.7)**2*hit.velocity*s.layers[i].volume/100
        c.strokeStyle=hit.rogue?'#ff596f':col;c.lineWidth=1.6
        c.beginPath();c.arc(0,-ry,size,0,tau);c.stroke()
        for(let n=0;n<7;n++)disk(Math.cos(n*tau/7)*size,-ry+Math.sin(n*tau/7)*size,1.4,col)
      }
    }
    if(s.links)for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
      const [x,y]=points[i],[u,v]=points[j]
      c.globalAlpha=.004*s.links*Math.max(0,1-Math.hypot(x-u,y-v)/(1.3*R))
      c.lineWidth=.8;c.strokeStyle=pal[i%pal.length];c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    points.forEach(([x,y],i)=>{
      const col=pal[i%pal.length],l=s.layers[i],r=Math.max(4,Math.min(9,R*.03))*(1+l.degree*.022)
      if(!l.muted)bloom(x,y,r*5,col,s.glow*.006)
      c.globalAlpha=l.muted?.25:1
      const g=c.createRadialGradient(x-r*.3,y-r*.35,0,x,y,r)
      g.addColorStop(0,'white');g.addColorStop(.5,col);g.addColorStop(1,col+'9f')
      disk(x,y,r,g)
      if(i%3===1){c.beginPath();c.ellipse(x,y,r*1.6,r*.47,-.5,0,tau);c.strokeStyle=col;c.lineWidth=1;c.stroke()}
    })
    c.restore()
  }
  canvas.onclick=e=>{
    const i=points.findIndex(([x,y])=>Math.hypot(e.offsetX-w/2-x,e.offsetY-h/2-y)<18)
    if(i>=0)void player.audition(i).catch(()=>{timer.textContent='Audio blocked'})
  }
  draw()
  return ()=>{cancelAnimationFrame(id);resize.disconnect();canvas.onclick=null}
}
