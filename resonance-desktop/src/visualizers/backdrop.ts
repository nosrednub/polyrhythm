import type {Score} from '../engine/score.ts'
import type {AlignClock} from '../engine/rhythm.ts'
import {chordAt,chordLength,chordWindow,palettes,playbackBpm} from '../engine/score.ts'
import {phase,turns,freeRunning} from '../engine/rhythm.ts'
import {holdStill} from './detail.ts'
import {stageViews} from './registry.ts'

// Backdrop (Visuals, Score.backdrop): a background with a job, drawn from the scene itself in place of
// the bass currents and chord lights. All are functions of the scene and the beat (seconds only
// waves the curtains), stay behind the figure and well under its brightness.
// - Chord light: a curtain of light for each note of the chord playing. A note keeps its place and its
//   colour, so what two chords share stays lit while the rest changes over with the chord.
// - Echo: larger, fainter copies of the figure recede behind it after each reunion and come home into it at the next.
// - Tide: a line of water for each voice. The lines run apart as the voices do and close into one at the
//   reunion, as the water comes to its height.
// - Moon: a moon goes round the figure once a chord. It comes in from the far side, waxing, and fills the
//   ring that waits round the figure exactly as the chord changes; the light of the change opens from there.
const backTau=2*Math.PI
// Notes a fifth apart are neighbours in colour, so near chords look near.
const noteLight=(pc:number)=>'hsl('+((pc*7%12)*30+200)%360+' 46% 58%'
// How bright each of the twelve notes is at a beat: held notes stay at 1, the others cross as the chord pad does (Mixer.sustain).
export function chordLight(s:Score,b:number){
  const now=chordAt(s,b),was=now.index?chordAt(s,Math.max(0,now.start-1e-6)):now,spb=60/playbackBpm(s),u=Math.min(1,(b-now.start)*spb/Math.min(2.8,chordLength(s)*spb/2))
  const pcs=(c:typeof now)=>new Set([...c.pad,c.bass].map(m=>((m%12)+12)%12)),on=pcs(now),off=pcs(was)
  return Array.from({length:12},(_,pc)=>on.has(pc)&&off.has(pc)?1:on.has(pc)?now.index?u:1:off.has(pc)?1-u:0)
}
function chordCurtains(c:CanvasRenderingContext2D,s:Score,b:number,w:number,h:number,seconds:number,detail:number){
  const folds=detail>1?4:7
  c.globalCompositeOperation='screen'
  chordLight(s,b).forEach((lit,pc)=>{
    if(lit<.01)return
    // Up the scale from the key note, left to right.
    const x=w*(.03+.94*(((pc-s.root)%12+12)%12+.5)/12),hue=noteLight(pc),g=c.createRadialGradient(0,.45,0,0,0,1)
    g.addColorStop(0,hue+' / 1)');g.addColorStop(.45,hue+' / .36)');g.addColorStop(1,hue+' / 0)')
    c.fillStyle=g
    for(let j=0;j<folds;j++){
      // Soft folds side by side, each leaning and breathing slowly.
      const f=j/(folds-1)*2-1,wave=Math.sin(seconds*.05+pc*1.7+f*2.6)+.6*Math.sin(seconds*.033-f*4.1+pc)
      c.save()
      c.translate(x+f*w*.075+wave*w*.014,h*(.44+.05*Math.sin(f*3+pc*2+seconds*.027)))
      c.rotate(.05*Math.sin(seconds*.04+pc+f*2))
      c.scale(w*(.022+.012*Math.sin(f*7+seconds*.06+pc*2.1)),h*(.46+.09*Math.sin(f*4.1+pc+seconds*.04)))
      c.globalAlpha=lit*.3*(1-.7*f*f)*(.7+.3*Math.sin(f*5+seconds*.08+pc))
      c.beginPath();c.arc(0,0,1,0,backTau);c.fill()
      c.restore()
    }
  })
}
// How far the echoes have gone: 0 at a reunion, 1 half way to the next.
export function echoSpread(clock:AlignClock){return clock.exact?Math.sin(Math.PI*clock.lap/clock.period):.8}
let soft:HTMLCanvasElement|undefined
function figureEchoes(c:CanvasRenderingContext2D,w:number,h:number,clock:AlignClock,detail:number,figure:HTMLCanvasElement){
  const out=echoSpread(clock),copies=detail?2:3,clear=Math.min(1,out*2.5)
  // Copied small and laid down large, so an echo is soft where a note is sharp.
  soft??=document.createElement('canvas')
  const W=Math.max(1,Math.round(w*.4)),H=Math.max(1,Math.round(h*.4)),q=soft.getContext('2d')!
  if(soft.width!==W||soft.height!==H){soft.width=W;soft.height=H}
  q.clearRect(0,0,W,H);q.drawImage(figure,0,0,W,H)
  c.globalCompositeOperation='screen'
  for(let j=copies;j;j--){
    const k=1+.5*j*out
    c.save();c.translate(w/2,h/2);c.rotate(.24*j*out);c.scale(k,k)
    c.globalAlpha=.24*.62**(j-1)*clear*clear
    c.drawImage(soft,-w/2,-h/2,w,h);c.restore()
  }
}
// Where each voice's water stands, in turns: its place in its round beside the slowest voice's, so voices
// that meet share a line. Arrangements without voices of their own take one more wave a line.
export function tideTurns(s:Score,b:number,clock:AlignClock):number[]{
  const share=clock.lap/clock.period
  if(s.ensemble||s.conversation||s.harmonograph||s.piece)return Array.from({length:7},(_,i)=>i*share)
  const all=Array.from({length:s.count},(_,i)=>i),pick=all.filter(i=>i%Math.ceil(s.count/12)===0)
  const base=pick.reduce((a,i)=>turns(s,i)<turns(s,a)?i:a,pick[0]),from=clock.exact?b-clock.lap:0
  return pick.map(i=>freeRunning(s.layers[i])?0:phase(s,i,b)-phase(s,i,from)-phase(s,base,b)+phase(s,base,from))
}
function tideLines(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,clock:AlignClock,seconds:number,detail:number){
  const pal=palettes[s.palette],high=clock.exact?Math.cos(Math.PI*clock.lap/clock.period)**2:.3,y0=h*(.88-.2*high),steps=detail>1?36:72
  const shifts=tideTurns(s,b,clock),deep=Math.max(1,Math.ceil(shifts.length/(detail>1?3:6)))
  const y=(turn:number,f:number)=>y0+R*.06*Math.sin(backTau*(f*1.3+turn-seconds*.012))+R*.02*Math.sin(backTau*(f*2.9-turn*2+seconds*.017))
  c.globalCompositeOperation='screen'
  shifts.forEach((turn,i)=>{
    const col=pal[i%pal.length]
    c.beginPath()
    for(let j=0;j<=steps;j++)c.lineTo(w*j/steps,y(turn,j/steps))
    c.strokeStyle=col;c.lineWidth=1.1;c.globalAlpha=.13+.12*high;c.stroke()
    if(i%deep)return
    // Water under a few of the lines, brightest at its surface.
    const water=c.createLinearGradient(0,y0-R*.08,0,y0+R*.62)
    water.addColorStop(0,col+'ff');water.addColorStop(.3,col+'66');water.addColorStop(1,col+'00')
    c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=water;c.globalAlpha=.035+.03*high;c.fill()
  })
}
// The moon's journey at a beat: from one arrival to the next, in beats, and its number. It arrives at a chord
// change; where chords pass in under moonLeast seconds, at every second, fourth, eighth or sixteenth of them. With no
// change to come (one chord, or Advance by Hold), at the reunions. Undefined where nothing comes round (Free).
const moonLeast=16
let moonKept:{s:Score;from:number;to:number;n:number}|undefined
export function moonTrip(s:Score,b:number,clock:AlignClock):{from:number;to:number;n:number}|undefined{
  if(moonKept?.s===s&&b>=moonKept.from&&b<moonKept.to)return moonKept
  const spb=60/playbackBpm(s),w=chordWindow(s,b)
  if((s.progression?.length??0)<2||!Number.isFinite(w.end)){
    if(!clock.exact)return undefined
    const many=Math.ceil(moonLeast/(clock.period*spb)-1e-9),lap=Math.round((b-clock.lap)/clock.period),n=Math.floor(lap/many),from=b-clock.lap-(lap-n*many)*clock.period
    return {from,to:from+many*clock.period,n}
  }
  let many=1
  while(many<16&&many*chordLength(s)*spb<moonLeast)many*=2
  const n=Math.floor(w.index/many)
  let first=w,last=w
  while(first.index>n*many)first=chordWindow(s,first.start-1e-6)
  while(last.index<(n+1)*many-1)last=chordWindow(s,last.end+1e-6)
  // A short first chord (Advance by Strike) finds the moon already on its way.
  moonKept={s,from:n?first.start:Math.min(0,last.end-many*chordLength(s)),to:last.end,n}
  return moonKept
}
// Where the moon is u of the way through its journey, in stage radii from the centre: near is 1 in the ring and 0 at the
// far side, size its radius beside the ring's, full how much of its face is lit, side the side the light is on.
export function moonPlace(u:number){
  const a=backTau*u,near=(1+Math.cos(a))/2,size=1/(1+2.4*(1-near))
  return {x:2.9*Math.sin(a)*size,y:-.62*(1-near),size,near,full:near,side:u<.5?-1:1}
}
export const moonRing=1.06
function moonRise(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,clock:AlignClock){
  const pal=palettes[s.palette],trip=moonTrip(s,b,clock),ring=R*moonRing,spb=60/playbackBpm(s)
  c.translate(w/2,h/2)
  c.globalCompositeOperation='screen'
  const circle=(r:number)=>{c.beginPath();c.arc(0,0,r,0,backTau)}
  c.strokeStyle='#d8c59c';c.lineWidth=1;c.globalAlpha=.16;circle(ring);c.stroke()
  if(!trip)return
  const {from,to,n}=trip,u=(b-from)/(to-from),since=(b-from)*spb,left=(to-b)*spb
  // It brings the coming chord's colour; the last one's leaves with it, and they change over in the dark of the far side.
  const old=pal[n%pal.length],next=pal[(n+1)%pal.length],p=moonPlace(u),col=u<.5?old:next
  // Held still, it stays in the ring and only waxes and wanes.
  const [x,y,size]=holdStill.on?[0,0,1]:[p.x*R,p.y*R,p.size],r=ring*size
  // The light of the change: it gathers as the moon slides home, opens from the ring's edge, and fades with the swell.
  const fade=Math.min(s.swellFade??8,.6*(to-from)*spb),x1=Math.min(1,since/.5)
  const lit=n>0&&since<fade?(.4+.6*x1*x1*(3-2*x1))*(1-since/fade)**2:left<2.5?.4*(1-left/2.5)**2:0
  if(lit>.01){
    const open=n>0&&since<fade?since/fade:0,out=ring*(1.35+.75*open),g=c.createRadialGradient(0,0,ring*.72,0,0,out),hue=n>0&&since<fade?old:next
    g.addColorStop(0,hue+'00');g.addColorStop((ring*.28)/(out-ring*.72),hue+'99');g.addColorStop(1,hue+'00')
    c.fillStyle=g;c.globalAlpha=.3*lit;circle(out);c.fill()
    c.strokeStyle='#fff1cf';c.lineWidth=1.6;c.globalAlpha=.55*lit;circle(ring);c.stroke()
    c.lineWidth=1;c.globalAlpha=.3*lit*(1-open);circle(ring*(1+.5*Math.sqrt(open)));c.stroke()
  }
  c.translate(x,y)
  // Its dark face, just there; then the lit part, round as a ball, from the shadow's line to the bright edge.
  const face=c.createRadialGradient(0,0,r*.86,0,0,r*1.12)
  face.addColorStop(0,'#8fa3c4aa');face.addColorStop(.5,'#8fa3c4ff');face.addColorStop(.54,col+'66');face.addColorStop(1,col+'00')
  c.fillStyle=face;c.globalAlpha=.05+.03*p.near;circle(r*1.12);c.fill()
  // Full, it is lit alike all over, so the light changes sides unseen as it passes the ring.
  const k=2*p.full-1,whole=p.full**6,shine=.17+.1*(1-p.near)+.05*lit
  c.scale(p.side,1)
  c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI/2);c.ellipse(0,0,Math.abs(k)*r,r,0,Math.PI/2,-Math.PI/2,k<0)
  const g=c.createLinearGradient(-k*r,0,r,0)
  g.addColorStop(0,col+'18');g.addColorStop(.45,col+'70');g.addColorStop(.85,col+'c0');g.addColorStop(1,'#fff1cfee')
  c.fillStyle=g;c.globalAlpha=shine*(1-whole);c.fill()
  c.fillStyle=col;c.globalAlpha=shine*.6*whole;circle(r);c.fill()
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first has a backdrop.
stageViews.backdrop=(c,s,b,R,w,h,clock,seconds,detail,figure)=>{
  c.save()
  if(s.backdrop==='Echo'){if(figure)figureEchoes(c,w,h,clock,detail,figure)}
  else if(s.backdrop==='Tide')tideLines(c,s,b,R,w,h,clock,seconds,detail)
  else if(s.backdrop==='Moon')moonRise(c,s,b,R,w,h,clock)
  else chordCurtains(c,s,b,w,h,seconds,detail)
  c.restore()
}
