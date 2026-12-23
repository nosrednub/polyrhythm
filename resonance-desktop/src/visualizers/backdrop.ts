import type {Score} from '../engine/score.ts'
import type {AlignClock} from '../engine/rhythm.ts'
import {chordAt,chordLength,palettes,playbackBpm} from '../engine/score.ts'
import {phase,turns,freeRunning} from '../engine/rhythm.ts'
import {stageViews} from './registry.ts'

// Backdrop (Visuals, Score.backdrop): a background with a job, drawn from the scene itself in place of
// the bass currents and chord lights. All three are functions of the scene and the beat (seconds only
// waves the curtains), stay behind the figure and well under its brightness.
// - Chord light: a curtain of light for each note of the chord playing. A note keeps its place and its
//   colour, so what two chords share stays lit while the rest changes over with the chord.
// - Echo: larger, fainter copies of the figure recede behind it after each reunion and come home into it at the next.
// - Tide: a line of water for each voice. The lines run apart as the voices do and close into one at the
//   reunion, as the water comes to its height.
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
  const strips=detail>1?14:26,wide=w*.15
  c.globalCompositeOperation='screen'
  chordLight(s,b).forEach((lit,pc)=>{
    if(lit<.01)return
    // Up the scale from the key note, left to right.
    const place=(((pc-s.root)%12+12)%12+.5)/12,x=w*(.04+.92*place),hue=noteLight(pc)
    const g=c.createLinearGradient(0,-1,0,1)
    g.addColorStop(0,hue+' / 0)');g.addColorStop(.38,hue+' / .35)');g.addColorStop(.8,hue+' / 1)');g.addColorStop(1,hue+' / 0)')
    c.fillStyle=g
    for(let j=0;j<strips;j++){
      const f=j/(strips-1)*2-1,wave=Math.sin(seconds*.045+pc*1.7+f*2.6)+.6*Math.sin(seconds*.031-f*4.1+pc)
      const fold=.55+.45*Math.sin(f*7+seconds*.06+pc*2.1)
      c.save()
      c.translate(x+f*wide+wave*w*.012,h*(.47+.05*wave))
      c.scale(1,h*(.4+.08*Math.sin(f*3.1+pc+seconds*.04)))
      c.globalAlpha=lit*.17*(1-f*f)**1.4*fold
      c.fillRect(-wide/strips*1.7,-1,wide/strips*3.4,2)
      c.restore()
    }
  })
}
// How far the echoes have gone: 0 at a reunion, 1 half way to the next.
export function echoSpread(clock:AlignClock){return clock.exact?Math.sin(Math.PI*clock.lap/clock.period):.8}
function figureEchoes(c:CanvasRenderingContext2D,w:number,h:number,clock:AlignClock,detail:number,figure:HTMLCanvasElement){
  const out=echoSpread(clock),copies=detail>1?2:3
  c.globalCompositeOperation='screen'
  for(let j=copies;j;j--){
    const k=1+.42*j*out
    c.save();c.translate(w/2,h/2);c.rotate(.2*j*out);c.scale(k,k)
    c.globalAlpha=.3*.58**(j-1)
    c.drawImage(figure,-w/2,-h/2,w,h);c.restore()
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
  const pal=palettes[s.palette],high=clock.exact?Math.cos(Math.PI*clock.lap/clock.period)**2:.3,y0=h*(.9-.26*high),steps=detail>1?40:80
  const root=chordAt(s,b).bass%12,hue=noteLight(root)
  const y=(turn:number,f:number)=>y0+R*.055*Math.sin(backTau*(f*1.5+turn-seconds*.012))+R*.018*Math.sin(backTau*(f*3.2-turn*2+seconds*.017))
  const water=c.createLinearGradient(0,y0-R*.08,0,h)
  water.addColorStop(0,hue+' / .24)');water.addColorStop(1,hue+' / .03)')
  const shifts=tideTurns(s,b,clock)
  c.fillStyle=water;c.globalAlpha=.55+.45*high
  c.beginPath();c.moveTo(0,h)
  for(let j=0;j<=steps;j++)c.lineTo(w*j/steps,y(0,j/steps))
  c.lineTo(w,h);c.fill()
  c.globalCompositeOperation='screen';c.lineWidth=1.2
  shifts.forEach((turn,i)=>{
    c.strokeStyle=pal[i%pal.length];c.globalAlpha=.1+.1*high
    c.beginPath()
    for(let j=0;j<=steps;j++)c.lineTo(w*j/steps,y(turn,j/steps))
    c.stroke()
  })
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first has a backdrop.
stageViews.backdrop=(c,s,b,R,w,h,clock,seconds,detail,figure)=>{
  c.save()
  if(s.backdrop==='Echo'){if(figure)figureEchoes(c,w,h,clock,detail,figure)}
  else if(s.backdrop==='Tide')tideLines(c,s,b,R,w,h,clock,seconds,detail)
  else chordCurtains(c,s,b,w,h,seconds,detail)
  c.restore()
}
