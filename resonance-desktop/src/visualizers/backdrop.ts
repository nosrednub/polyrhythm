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
  const out=echoSpread(clock),copies=detail>1?2:3,clear=Math.min(1,out*2.5)
  // Copied small and laid down large, so an echo is soft where a note is sharp.
  soft??=document.createElement('canvas')
  const W=Math.max(1,Math.round(w*.4)),H=Math.max(1,Math.round(h*.4)),q=soft.getContext('2d')!
  if(soft.width!==W||soft.height!==H){soft.width=W;soft.height=H}
  q.clearRect(0,0,W,H);q.drawImage(figure,0,0,W,H)
  c.globalCompositeOperation='screen'
  for(let j=copies;j;j--){
    const k=1+.5*j*out
    c.save();c.translate(w/2,h/2);c.rotate(.24*j*out);c.scale(k,k)
    c.globalAlpha=.3*.62**(j-1)*clear*clear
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
// Registered for the stage (registry.ts): the studio loads this module when a scene first has a backdrop.
stageViews.backdrop=(c,s,b,R,w,h,clock,seconds,detail,figure)=>{
  c.save()
  if(s.backdrop==='Echo'){if(figure)figureEchoes(c,w,h,clock,detail,figure)}
  else if(s.backdrop==='Tide')tideLines(c,s,b,R,w,h,clock,seconds,detail)
  else chordCurtains(c,s,b,w,h,seconds,detail)
  c.restore()
}
