import {drawBody} from './body.ts'
import {palettes,keys,chordAt,playbackBpm,type Score} from '../engine/score.ts'
import {pieceNow,pieceScene,pieceAudible,pieceLayer,pieceVoices,piecePart,pieceBaked,pieceSource,pedalAt,type PieceStrike} from '../engine/pieces.ts'
import {pieceLanes,pieceVoiceLane,pieceNames} from '../engine/piece.ts'
import {artLayers} from '../engine/art.ts'
import {heldName} from '../engine/chords.ts'
import {liveNotes,liveHeld} from '../engine/perform.ts'
import {plateModes,plateTail,drawPlate,type PlateHit} from './plate.ts'
import {drawSeeds,type SeedState} from './seeds.ts'
import {drawLake} from './lake.ts'
import {drawSnowfall} from './snowfall.ts'
import {seedHead,seedCap,type Lane} from './lanes.ts'
import {stageViews} from './registry.ts'

// The Pieces views (docs/plans/pieces.md), each drawn from (score, beat) alone, so a
// seek shows what playback does, with the keys played live (Perform) on top:
// - Score wheel: a spiral piano roll. One turn is one ground (or one bar of a piece
//   played as written); pitch is the radius, low inside; each note is an arc that
//   lights as it sounds, then sinks slowly inward, so the ground's repetitions stack
//   inside one another like tree rings. A gold hand marks now; the rest of the turn
//   waits faintly ahead.
// - Ground clock: the twelve keys round a circle of fifths. The bass is a slow gold
//   hand stepping from chord to chord, its path the shape of the ground (the
//   passacaglia's descending fifths walk round the circle); each variation voice is
//   a ring with its strikes marked, its dot going round once a ground, so all of them
//   meet at the top at each downbeat.
// - Timeline: a piano roll scrolling right to left past a playhead.
// - Plate and Seeds: the Individual-voices drawers (plate.ts, seeds.ts), given the piece's notes
//   as their strikes (piecePlate, pieceSeeds).
// Orrery is left out: its figures need planets at steady whole-number turns. A piece played as
// written has none, and the variation voices change at each ground, so no figure builds up.
const wheelTau=Math.PI*2
// Part colours: the bass gold, the inner voices and melody from the palette, the variation voices after them.
function pieceColours(s:Score){
  const pal=palettes[s.palette]??palettes.Dusk
  return ['#f2cf8a',pal[1%pal.length],pal[0],pal[2%pal.length],pal[3%pal.length],pal[4%pal.length],pal[5%pal.length]]
}
const liveColour='#fff1d2'
// The pitches a piece spans (its notes, its variation register), padded, for the radius and the roll.
const pieceSpans=new WeakMap<object,[number,number]>()
function pieceSpan(s:Score):[number,number]{
  const p=s.piece!,baked=pieceBaked(pieceSource(p))
  let hit=pieceSpans.get(baked)
  if(!hit){
    let lo=127,hi=0
    for(const n of baked.notes){lo=Math.min(lo,n.m);hi=Math.max(hi,n.m)}
    if(lo>hi){lo=48;hi=84}
    hit=[lo,hi]
    pieceSpans.set(baked,hit)
  }
  const voices=p.path!=='Play'&&p.voices>0
  return [Math.min(hit[0],voices?p.low:127)-2,Math.max(hit[1],voices?p.high:0)+2]
}
// A bar in beats; on average in a phrased piece, whose bars breathe.
const pieceBar=(s:Score)=>{const {bars,L}=pieceBaked(pieceSource(s.piece!));return bars.length<2?L:s.piece!.phrasing?L/bars.length:bars[1]-bars[0]}
// One turn of the Score wheel, in beats: the ground, or a bar of a piece played as written.
export function pieceTurn(s:Score){
  return s.piece!.path==='Play'?pieceBar(s):pieceBaked(pieceSource(s.piece!)).L
}
// Strikes of the passes that touch [from, to), audible ones only.
function pieceStrikes(s:Score,from:number,to:number){
  const L=pieceBaked(pieceSource(s.piece!)).L,out:PieceStrike[]=[]
  const heard=Array.from({length:pieceLanes},(_,i)=>pieceAudible(s,i))
  for(let n=Math.max(0,Math.floor(from/L)-1);n*L<to;n++)
    for(const e of pieceScene(s,n).strikes)if(heard[e.i]&&e.beat+e.d>=from&&e.beat<to)out.push(e)
  return out
}
// Keys played live, as beats on this clock: they flow with real time, so they keep moving when the transport stops.
function liveStrikes(b:number,bpm:number,from:number){
  const now=typeof performance==='undefined'?0:performance.now()/1000,out:{midi:number;velocity:number;beat:number;d:number;held:boolean}[]=[]
  for(const n of liveNotes){
    const start=b-(now-n.on)*bpm/60,end=n.off===undefined?b:b-(now-n.off)*bpm/60
    if(end<from)continue
    out.push({midi:n.midi,velocity:n.velocity,beat:start,d:Math.max(.02,end-start),held:n.off===undefined})
  }
  return out
}
function glowAt(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string,alpha:number){
  if(alpha<.01||r<=0)return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.globalAlpha=alpha;c.fillStyle=g
  c.beginPath();c.arc(x,y,r,0,wheelTau);c.fill()
}
// The chord held on the keyboard, named under the figure (Name held chords). Fingers land one by
// one, so a new name waits until the keys have been still for settleTime, and names change at most
// once in nameGap; each fades in as the last fades out.
const settleTime=.15,nameGap=.45,nameFade=.3
// read: the change of keys last named, so a held chord is looked up once.
const nameShown={name:'',was:'',at:-9,read:0}
export function heldNameAt(now:number){
  const v=nameShown
  if(v.read!==liveHeld.since&&now-liveHeld.since>=settleTime&&now-v.at>=nameGap){
    v.read=liveHeld.since
    const name=heldName([...liveHeld.notes.keys()])
    if(name!==v.name){v.was=v.name;v.name=name;v.at=now}
  }
  return {name:v.name,was:v.was,shown:Math.min(1,(now-v.at)/nameFade)}
}
// Below the figure where the stage is tall (a phone) or the view is the Timeline, else in the clear corner at its lower left.
function nameChord(c:CanvasRenderingContext2D,R:number,w:number,h:number,roll:boolean){
  const {name,was,shown}=heldNameAt(performance.now()/1000),size=Math.max(18,Math.round(R*.085)),below=roll||h>w,x=below?0:-R*1.1,y=below?Math.min(R*1.22,h/2-size):R*.98
  c.font='300 '+size+'px system-ui,sans-serif';c.textAlign=below?'center':'left';c.textBaseline='middle';c.fillStyle=liveColour
  for(const [text,alpha] of [[was,1-shown],[name,shown]] as const){
    if(!text||alpha<=0)continue
    c.globalAlpha=.72*alpha;c.fillText(text,x,y)
  }
}
// The pedal, in the lower right corner: Ped. and a line that runs on while it is down, and falls away as it lifts.
function pedalMark(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number){
  const pedal=pedalAt(s,b)
  if(!pedal)return
  const since=pedal.since*60/playbackBpm(s),on=pedal.down?Math.min(1,since/.15):Math.max(0,1-since/.35),size=Math.max(12,Math.round(R*.04))
  const x=Math.min(R*1.1,w/2-size*5),y=Math.min(R*(h>w?1.4:1.03),h/2-size)
  c.font='italic '+size+'px Georgia,serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle=c.strokeStyle='#f2cf8a';c.lineWidth=1.4;c.lineCap='round'
  c.globalAlpha=.25+.55*on;c.fillText('Ped.',x,y)
  const from=x+size*2.1,run=size*2*(pedal.down?1-Math.exp(-since/1.5):1)
  c.globalAlpha=.8*on;c.beginPath();c.moveTo(from,y+size*.3);c.lineTo(from+run,y+size*.3)
  if(!pedal.down)c.lineTo(from+run+size*.3,y-size*.35)
  c.stroke()
}
export function drawPieces(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,detail=0){
  const view=s.piece!.view??'Score wheel'
  c.save()
  if(view==='Ground clock')groundClock(c,s,b,R)
  else if(view==='Lake'||view==='Snowfall'){
    const bpm=playbackBpm(s),cols=pieceColours(s),[first]=artLayers(s).filter(a=>!a.hidden)
    let W=w,H=h
    c.save()
    // It fills the stage. Moved, turned, resized or over other shapes, it is a round window instead, so nothing is covered.
    if(first&&(first.id||first.repeats>1||first.x||first.y||first.angle||first.sx!==1||first.sy!==1)){W=H=R*2.3;c.beginPath();c.arc(0,0,R*1.15,0,wheelTau);c.clip()}
    ;(view==='Lake'?drawLake:drawSnowfall)(c,s,b,W,H,detail,{cols,live:liveColour,span:pieceSpan(s),notes:(from,to)=>[...pieceStrikes(s,from,to),...liveStrikes(b,bpm,from).map(e=>({...e,i:cols.length,ring:e.d,live:true}))]})
    c.restore()
  }
  else if(view==='Timeline')pieceTimeline(c,s,b,R,w,h)
  else if(view==='Plate')piecePlate(c,s,b,R,detail)
  else if(view==='Seeds')pieceSeeds(c,s,b,R,detail)
  else scoreWheel(c,s,b,R,detail)
  if(pieceNames(s.piece!))nameChord(c,R,w,h,['Timeline','Lake','Snowfall'].includes(view))
  // On Snowfall the rounds stand where the pedal's mark would.
  if(view!=='Snowfall')pedalMark(c,s,b,R,w,h)
  c.restore()
  c.globalAlpha=1
}

function scoreWheel(c:CanvasRenderingContext2D,s:Score,b:number,R:number,detail:number){
  const p=s.piece!,T=pieceTurn(s),bpm=playbackBpm(s),spb=60/bpm,cols=pieceColours(s),[lo,hi]=pieceSpan(s)
  const rings=p.rings??6,sink=.8,glow=(s.glow??72)/100
  const angle=(beat:number)=>-Math.PI/2+wheelTau*(((beat%T)+T)%T)/T
  // Pitch layout: low notes inside (absent, Low inside) or outside (High inside).
  const high=s.pitchLayout==='High inside',radius=(m:number)=>{const u=Math.max(0,Math.min(1,(m-lo)/(hi-lo)));return R*(.2+.78*(high?1-u:u))}
  // Bars (and beats in a one-bar turn) round the rim; the ground's downbeat in gold.
  const now=pieceNow(s,b),bar=pieceBar(s)
  const step=T<=bar+1e-9?1:bar
  c.lineWidth=1
  for(let x=0;x<T-1e-9;x+=step){
    const a=angle(x),top=x<1e-9
    c.globalAlpha=top?.5:.16;c.strokeStyle=top?'#f2cf8a':'#cdbb98'
    c.beginPath();c.moveTo(Math.cos(a)*R*1.01,Math.sin(a)*R*1.01);c.lineTo(Math.cos(a)*R*(top?1.07:1.04),Math.sin(a)*R*(top?1.07:1.04));c.stroke()
  }
  // Faint pitch rings: each C, so the octaves read.
  c.globalAlpha=.05;c.strokeStyle='#cdbb98'
  for(let m=Math.ceil(lo/12)*12;m<=hi;m+=12){c.beginPath();c.arc(0,0,radius(m),0,wheelTau);c.stroke()}
  const draw=(beat:number,d:number,midi:number,velocity:number,col:string,live=false)=>{
    const age=(b-beat)/T,a=angle(beat),rho=radius(midi)
    if(age<0){
      // Waiting: the rest of the turn, a faint ghost of the score, clearer as the hand nears.
      const k=1+age
      if(k<=0)return
      c.globalAlpha=.06+.2*k*k;c.strokeStyle=col;c.lineWidth=.8+velocity
      c.beginPath();c.arc(0,0,rho,a,a+Math.min(wheelTau*.5,Math.max(.012,wheelTau*d/T)));c.stroke()
      return
    }
    if(age>rings)return
    const r=rho*sink**age,sounding=b<beat+d,since=(b-beat)*spb
    const span=Math.min(wheelTau*.5,Math.max(.01,wheelTau*Math.min(d,b-beat+1e-6)/T))
    c.globalAlpha=sounding?.95:.75*Math.exp(-1.15*age)
    c.strokeStyle=sounding?(live?liveColour:'#fff3dc'):col
    c.lineWidth=(1+2.4*velocity)*(sounding?1.5:1)*Math.max(.55,sink**age)
    c.beginPath();c.arc(0,0,r,a,a+span);c.stroke()
    if(sounding&&!live){c.globalAlpha=.5;c.strokeStyle=col;c.lineWidth*=.45;c.beginPath();c.arc(0,0,r,a,a+span);c.stroke()}
    if(since<1.4&&glow)glowAt(c,Math.cos(a)*r,Math.sin(a)*r,R*(.025+.05*since)*(.7+velocity),live?liveColour:col,.5*glow*(1-since/1.4))
  }
  c.lineCap='round'
  c.globalCompositeOperation='lighter'
  for(const e of pieceStrikes(s,b-rings*T,b+T*.98))draw(e.beat,e.d,e.midi,e.velocity,cols[e.i]??cols[2])
  for(const e of liveStrikes(b,bpm,b-rings*T))draw(e.beat,e.held?Math.max(e.d,1e-3):e.d,e.midi,e.velocity,liveColour,true)
  c.globalCompositeOperation='source-over'
  // The hand: now, from the centre to the rim.
  const a=angle(b),downbeat=(b-now.start)*spb
  c.globalAlpha=.5;c.strokeStyle='#f2cf8a';c.lineWidth=1.2
  c.beginPath();c.moveTo(Math.cos(a)*R*.12,Math.sin(a)*R*.12);c.lineTo(Math.cos(a)*R*1.03,Math.sin(a)*R*1.03);c.stroke()
  c.globalAlpha=.85;c.fillStyle='#f6deb7'
  c.beginPath();c.arc(Math.cos(a)*R*1.03,Math.sin(a)*R*1.03,2.4,0,wheelTau);c.fill()
  // Each ground's downbeat, where the variation voices meet: a gold ring opens from the centre.
  if(p.path!=='Play'&&downbeat<2.4){
    const k=downbeat/2.4
    c.globalAlpha=.4*(1-k);c.strokeStyle='#f2cf8a';c.lineWidth=1.4
    c.beginPath();c.arc(0,0,R*(.12+.9*k),0,wheelTau);c.stroke()
  }
  // The centre breathes with the bass.
  const bass=pieceStrikes(s,b-8,b+1e-9).filter(e=>e.i===0&&e.beat<=b).pop()
  const breath=bass?Math.exp(-(b-bass.beat)*spb*.9):0
  glowAt(c,0,0,R*(.08+.04*breath),'#f2cf8a',(.18+.3*breath)*(detail>2?.7:1))
}

function groundClock(c:CanvasRenderingContext2D,s:Score,b:number,R:number){
  const p=s.piece!,bpm=playbackBpm(s),spb=60/bpm,cols=pieceColours(s),now=pieceNow(s,b),L=now.L,glow=(s.glow??72)/100
  // The circle of fifths, C at the top.
  const at=(pc:number)=>-Math.PI/2+wheelTau*((pc*7)%12)/12,ring=R*.86
  const point=(pc:number,r=ring):[number,number]=>[Math.cos(at(pc))*r,Math.sin(at(pc))*r]
  c.font=Math.max(9,Math.round(R*.045))+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(let pc=0;pc<12;pc++){
    const [x,y]=point(pc),[tx,ty]=point(pc,R*.97)
    c.globalAlpha=.22;c.fillStyle='#cdbb98'
    c.beginPath();c.arc(x,y,2,0,wheelTau);c.fill()
    c.globalAlpha=.32;c.fillText(keys[pc],tx,ty)
  }
  // The ground's walk: its bass notes, chord to chord, as a path round the circle.
  const baked=pieceBaked(pieceSource(p)),marks=baked.chords.length?baked.chords.map(x=>x.b):baked.bars
  const basses=marks.map(m=>{const ch=chordAt(s,now.start+m+1e-6);return ch.bass%12})
  if(basses.length>1){
    c.globalAlpha=.14;c.strokeStyle='#f2cf8a';c.lineWidth=1
    c.beginPath()
    basses.forEach((pc,j)=>{const [x,y]=point(pc,ring*.98);j?c.lineTo(x,y):c.moveTo(x,y)})
    c.closePath();c.stroke()
  }
  // The bass hand: it steps to each new chord's bass over about half a second.
  const chord=chordAt(s,b),before=chordAt(s,Math.max(0,chord.start-1e-6)),since=(b-chord.start)*spb
  const turn=(x:number)=>((x%wheelTau)+wheelTau)%wheelTau
  let from=at(before.bass%12),to=at(chord.bass%12)
  let delta=turn(to-from);if(delta>Math.PI)delta-=wheelTau
  const ease=Math.min(1,since/.6),k=chord.index===0&&b<chord.end?1:ease*ease*(3-2*ease)
  const hand=from+delta*k
  c.globalAlpha=.7;c.strokeStyle='#f2cf8a';c.lineWidth=2
  c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(hand)*ring*.92,Math.sin(hand)*ring*.92);c.stroke()
  const [bx,by]=point(chord.bass%12)
  glowAt(c,bx,by,R*.07,'#f2cf8a',.5*glow*(1-.5*Math.min(1,since/3)))
  // The variation voices: a ring each, its strikes marked, its dot round once a ground.
  const scene=now.scene,u=(b-now.start)/L
  scene.voice.forEach((list,v)=>{
    const r=R*(.26+.13*v),col=cols[pieceVoiceLane+v]
    if(!pieceAudible(s,pieceVoiceLane+v))return
    c.globalAlpha=.12;c.strokeStyle=col;c.lineWidth=1
    c.beginPath();c.arc(0,0,r,0,wheelTau);c.stroke()
    for(const e of list){
      if(!e.velocity)continue
      const a=-Math.PI/2+wheelTau*(e.beat-now.start)/L,age=(b-e.beat)*spb,hit=age>=0&&age<1.2
      c.globalAlpha=hit?.9*(1-age/1.2)+.25:.25;c.fillStyle=hit?'#fff3dc':col
      c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r,hit?2.6:1.5,0,wheelTau);c.fill()
      if(hit&&glow)glowAt(c,Math.cos(a)*r,Math.sin(a)*r,R*.05,col,.45*glow*(1-age/1.2))
    }
    const a=-Math.PI/2+wheelTau*u
    const since=Math.min(...list.map(e=>e.beat<=b?(b-e.beat)*spb:Infinity))
    drawBody(c,Math.cos(a)*r,Math.sin(a)*r,Math.max(3.2,R*.013),col,glow*.7,Math.exp(-since*2.4))
  })
  // The written notes and the keys played live glow on the circle as they sound, higher octaves further out.
  const lit=(midi:number,velocity:number,col:string,alpha:number)=>{
    const [x,y]=point(midi%12,ring*(1+(Math.floor(midi/12)-5)*.035))
    glowAt(c,x,y,R*(.03+.03*velocity),col,alpha*glow)
    c.globalAlpha=Math.min(1,alpha*1.4);c.fillStyle=col
    c.beginPath();c.arc(x,y,2+2*velocity,0,wheelTau);c.fill()
  }
  for(const e of pieceStrikes(s,b-4,b+1e-9))if(e.i<pieceVoiceLane&&e.beat<=b){
    const age=(b-e.beat)*spb,held=b<e.beat+e.d
    if(age<2||held)lit(e.midi,e.velocity,cols[e.i],held?.8:.6*(1-age/2))
  }
  const live=liveStrikes(b,bpm,b-4)
  for(const e of live)if(e.held||(b-e.beat-e.d)*spb<1)lit(e.midi,e.velocity,liveColour,e.held?.95:.5)
  // Played live, the lowest held key is the bass: a white hand to it.
  const held=live.filter(e=>e.held)
  if(held.length){
    const low=Math.min(...held.map(e=>e.midi)),[x,y]=point(low%12,ring*.9)
    c.globalAlpha=.55;c.strokeStyle=liveColour;c.lineWidth=1.4
    c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.stroke()
  }
  glowAt(c,0,0,R*.06,'#f2cf8a',.3)
}

function pieceTimeline(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number){
  const bpm=playbackBpm(s),spb=60/bpm,cols=pieceColours(s),[lo,hi]=pieceSpan(s),glow=(s.glow??72)/100
  const now=pieceNow(s,b),baked=pieceBaked(pieceSource(s.piece!)),bar=baked.bars.length>1?pieceBar(s):4
  // About three bars ahead and one behind, whatever the tempo.
  const ahead=3*bar,behind=1.2*bar,left=-w*.46,right=w*.46,play=left+(right-left)*.28
  const ppb=(right-play)/ahead,x=(beat:number)=>play+(beat-b)*ppb
  const top=-Math.min(h*.4,R*1.05),bottom=Math.min(h*.4,R*1.05),row=(bottom-top)/(hi-lo+1)
  const y=(m:number)=>bottom-(m-lo+.5)*row
  // Bars, with each ground's downbeat in gold.
  for(let n=Math.max(0,now.n-1);n*now.L<b+ahead;n++)for(const m of baked.bars){
    const beat=n*now.L+m,X=x(beat),ground=!m
    if(X<left||beat>=b+ahead)continue
    c.globalAlpha=ground?.35:.1;c.strokeStyle=ground?'#f2cf8a':'#cdbb98';c.lineWidth=1
    c.beginPath();c.moveTo(X,top);c.lineTo(X,bottom);c.stroke()
  }
  c.globalAlpha=.06;c.strokeStyle='#cdbb98'
  for(let m=Math.ceil(lo/12)*12;m<=hi;m+=12){c.beginPath();c.moveTo(left,y(m));c.lineTo(right,y(m));c.stroke()}
  const bar1=(beat:number,d:number,midi:number,velocity:number,col:string,live=false)=>{
    const X0=Math.max(left,x(beat)),X1=Math.min(right,x(beat+d))
    if(X1<=X0)return
    const sounding=b>=beat&&b<beat+d,past=beat+d<b,Y=y(midi),H=Math.max(1.5,row*.7)
    c.globalAlpha=sounding?.95:past?.35+.3*Math.max(0,1-(b-beat-d)/behind):.55
    c.fillStyle=sounding?(live?liveColour:'#fff3dc'):col
    c.beginPath();c.roundRect?.(X0,Y-H/2,X1-X0,H,H/2);c.fill()
    const since=(b-beat)*spb
    if(since>=0&&since<1.2&&glow)glowAt(c,x(beat),Y,R*.05*(.6+velocity),live?liveColour:col,.45*glow*(1-since/1.2))
  }
  c.globalCompositeOperation='lighter'
  for(const e of pieceStrikes(s,b-behind,b+ahead))bar1(e.beat,e.d,e.midi,e.velocity,cols[e.i]??cols[2])
  for(const e of liveStrikes(b,bpm,b-behind))bar1(e.beat,e.d,e.midi,e.velocity,liveColour,true)
  c.globalCompositeOperation='source-over'
  // The playhead.
  c.globalAlpha=.6;c.strokeStyle='#f2cf8a';c.lineWidth=1.2
  c.beginPath();c.moveTo(play,top-6);c.lineTo(play,bottom+6);c.stroke()
}
// How far a note's ring has run, in seconds, a beats after its strike: slowly while it is held, then
// at the view's own pace, so a held chord keeps its figure.
const pieceRing=(since:number,d:number,spb:number)=>(since-.65*Math.min(since,d))*spb
// How hard a note strikes, as Plate and Seeds read a voice's strike (its velocity and its part's level).
const pieceForce=(s:Score,e:PieceStrike)=>Math.min(1,e.velocity*piecePart(s,e.i).volume/65)
// The bloom of a ground's downbeat, where the variation voices meet; a piece as written has none.
const pieceMeet=(s:Score,b:number,spb:number)=>s.piece!.path==='Play'?0:Math.exp(-pieceNow(s,b).t*spb/2)

// Plate: each pitch the piece spans rings its own mode of the plate, low notes the simple ones, as long
// as the note sounds and at least pedal beats (2.5 s), so a broken chord builds one figure instead of
// flickering through its notes. A row a MIDI note, in the colour of the part (or white, the key) that struck it last.
function piecePlate(c:CanvasRenderingContext2D,s:Score,b:number,R:number,detail:number){
  const bpm=playbackBpm(s),spb=60/bpm,[lo,hi]=pieceSpan(s),cols=pieceColours(s),pedal=2.5*bpm/60,tail=5*plateTail(s)*bpm/60+pedal
  const lanes=Array.from({length:128},()=>({}) as Lane),pal:string[]=Array(128).fill(liveColour),hits:PlateHit[]=[]
  const ring=(midi:number,beat:number,d:number,force:number,col:string)=>{
    if(beat>b)return
    lanes[midi].mode=Math.max(0,Math.min(plateModes.length-1,Math.floor((midi-lo)/(hi-lo+1)*plateModes.length)))
    pal[midi]=col
    hits.push({i:midi,beat:b-pieceRing(b-beat,Math.max(d,pedal),spb)*bpm/60,force})
  }
  for(const e of pieceStrikes(s,b-tail,b+1e-9))ring(e.midi,e.beat,e.d,pieceForce(s,e),cols[e.i])
  for(const e of liveStrikes(b,bpm,b-tail))ring(e.midi,e.beat,e.d,e.velocity,liveColour)
  drawPlate(c,{...s,count:128},b,R,lanes,pal,hits,detail,(s.glow??72)/72,pieceMeet(s,b,spb))
}

// Seeds: every note drops the next seed of one golden spiral, so the head grows outward as the piece
// goes and is whole as it comes round. A head holds whole passes: one breath of the variations (their
// voices enter and thin out again), at least seedLeast notes, so a short ground still fills it, and few
// enough passes for a long score to stay within seedCap seeds; past that a seed takes several notes.
const seedLeast=89
export function pieceHeadPasses(s:Score){
  const notes=Math.max(1,pieceBaked(pieceSource(s.piece!)).notes.length)
  return Math.max(1,Math.min(Math.max(2*pieceVoices(s)-2,Math.ceil(seedLeast/notes)),Math.floor(seedCap/notes)))
}
const pieceHeads=new WeakMap<Score,Map<number,PieceStrike[]>>()
function pieceHead(s:Score,h:number,G:number){
  let kept=pieceHeads.get(s)
  if(!kept)pieceHeads.set(s,kept=new Map())
  let list=kept.get(h)
  if(!list){
    if(kept.size>3)kept.clear()
    list=[]
    // A muted part keeps its seeds, dimmed; a ground at rest under Perform has none.
    if(h>=0&&s.piece!.accompany!==false)for(let n=h*G;n<(h+1)*G;n++)list.push(...pieceScene(s,n).strikes)
    kept.set(h,list)
  }
  return list
}
// The head at a beat, as seeds.ts seedState gives it for voices: the seeds dropped so far, last head's
// fading over four seconds as a new one starts, and the newest glowing. from is the size it grows from.
export function pieceSeedState(s:Score,b:number):SeedState&{from:number}{
  const G=pieceHeadPasses(s),L=pieceBaked(pieceSource(s.piece!)).L,spb=60/playbackBpm(s),h=Math.max(0,Math.floor(b/(G*L)+1e-12))
  const now=pieceHead(s,h,G),was=pieceHead(s,h-1,G),age=(b-h*G*L)*spb,back=age<4?(1-age/4)**2:0
  const seeds=(list:PieceStrike[])=>Math.min(seedCap,list.length),from=seeds(back?was:now),total=Math.max(seeds(now),from)
  const st:SeedState&{from:number}={total,shown:new Float32Array(total),old:new Uint8Array(total),
    owner:new Int16Array(total).fill(-1),since:new Float32Array(total),glows:[],together:pieceMeet(s,b,spb),placed:0,from}
  // The seed of note n, and the first note to reach it.
  const drop=(list:PieceStrike[],n:number,value:number)=>{
    const q=Math.floor(n*seeds(list)/list.length)
    if(!st.shown[q]){st.shown[q]=value;st.owner[q]=list[n].i;if(value<1)st.old[q]=1;else st.placed++}
    return q
  }
  for(let n=0;n<now.length&&now[n].beat<=b+1e-9;n++){
    const e=now[n],q=drop(now,n,1),a=pieceRing(b-e.beat,e.d,spb),force=pieceForce(s,e)
    if(a<4&&pieceAudible(s,e.i))st.glows.push({i:e.i,index:q,glow:force*Math.exp(-a/1.1),age:a,force})
  }
  if(back<1)for(let n=0;n<was.length&&back;n++)drop(was,n,back)
  return st
}
function pieceSeeds(c:CanvasRenderingContext2D,s:Score,b:number,R:number,detail:number){
  const st=pieceSeedState(s,b),bpm=playbackBpm(s),cols=pieceColours(s),grown=1-st.shown.reduce((a,v,n)=>st.old[n]?Math.max(a,v):a,0)
  // A new head of another size grows into its own spacing as the old one fades.
  const size=Math.max(seedLeast,st.from+(st.total-st.from)*grown),lane={seedUnit:R*seedHead/Math.sqrt(size),bass:0} as Lane
  drawSeeds(c,{...s,count:pieceLanes,layers:cols.map((_,i)=>pieceLayer(s,i)),seedSpirals:undefined},b,R,cols.map((_,i)=>i?lane:{...lane,bass:1}),cols,(s.glow??72)/72,undefined,detail,st)
  // Keys played live open as white petals round the rim, low notes from the top clockwise, and fold as they are let go.
  c.globalCompositeOperation='lighter'
  for(const e of liveStrikes(b,bpm,b-bpm/60*1.5)){
    const gone=(b-e.beat-e.d)*60/bpm,open=Math.min(1,(b-e.beat)*60/bpm/.25)*(e.held?1:Math.max(0,1-gone/1.5))
    if(open<=0)continue
    c.save();c.rotate((e.midi-20.5)/88*wheelTau)
    glowAt(c,0,-R*.95,R*.13,liveColour,.3*open)
    c.globalAlpha=(.35+.5*e.velocity)*open;c.fillStyle=liveColour
    c.beginPath();c.ellipse(0,-R*(.95+.09*open),R*.022,R*.1*open,0,0,wheelTau);c.fill()
    c.restore()
  }
}
// Registered for the stage (registry.ts): the studio loads this module when a piece opens.
stageViews.pieces=drawPieces
