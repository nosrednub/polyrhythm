import {palettes,playbackBpm,chordAt,keys,scales,type Score} from '../engine/score.ts'
import {talkNow,talkClockOf,type TalkNote} from '../engine/voice.ts'
import {goldenAngle,canonVoices} from '../engine/iris.ts'
import {detailCaps} from './detail.ts'
import {stageViews} from './registry.ts'

// The Conversation view (docs/compositions/between-the-words.md), back to front:
// 1. the lattice field, a faint Tonnetz whose current chord sits behind the iris;
// 2. the sunflower, every note of this conversation on a golden-angle spiral;
// 3. reflections, the canons as faint rotated copies of the sunflower;
// 4. attention threads from the newest note back to earlier ones;
// 5. the iris, rings and beads round a vertical line, flashing where they agree;
// 6. the probability cloud, the candidates of the next note before it sounds.
// Everything is drawn from (score, beat) alone, so a seek shows what playback does.
// Detail (detail.ts) sets how soon the oldest seeds dim and shrink (every seed stays, so the
// flower keeps its shape) and caps reflections and threads to the newest notes. All of it
// depends on note order alone.
const talkTau=Math.PI*2,talkRoot3=Math.sqrt(3)/2
// What the last frame drew (the ?debug counters and the long-session test read it).
export const conversationDrawn={seeds:0,reflections:0,threads:0,detail:0,total:0}
// Glows: one radial gradient per colour and canvas, at unit size, scaled where it is drawn.
const talkGlows=new WeakMap<CanvasRenderingContext2D,Map<string,CanvasGradient>>()
function talkGlow(c:CanvasRenderingContext2D,x:number,y:number,k:number,col:string){
  let own=talkGlows.get(c)
  if(!own)talkGlows.set(c,own=new Map())
  let gr=own.get(col)
  if(!gr){gr=c.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');own.set(col,gr)}
  c.save();c.translate(x,y);c.scale(k,k);c.fillStyle=gr
  c.beginPath();c.arc(0,0,1,0,talkTau);c.fill();c.restore()
}
// Attention threads of note n, worked out once per note rather than every frame.
type TalkLine=[number,number,string]
const talkThreadMemo=new WeakMap<TalkNote[],{key:string;lines:TalkLine[]}>()
function talkThreads(s:Score,voice:TalkNote[],n:number,many:number,reach:number){
  const key=n+'|'+many+'|'+reach,hit=talkThreadMemo.get(voice)
  if(hit?.key===key)return hit.lines
  const last=voice[n],from=Math.max(0,n-reach)
  const chord=chordAt(s,last.beat+1e-6),root=((chord.bass%12)+12)%12,pc=(m:number)=>((m%12)+12)%12
  const lines:TalkLine[]=[]
  // Three heads: the bass, the previous notes, the last time this pitch was heard.
  let found=0
  for(let g=n-1;g>=from&&found<3;g--)if(pc(voice[g].midi)===root){lines.push([g,[.55,.3,.18][found],'#f2cf8a']);found++}
  for(let k=1;k<=2&&n-k>=0;k++)lines.push([n-k,k===1?.6:.3,'#8fd6cf'])
  found=0
  for(let g=n-1;g>=from&&found<2;g--)if(pc(voice[g].midi)===pc(last.midi)){lines.push([g,found?.25:.6,'#b9a3ff']);found++}
  // The faint field: earlier notes weighed by nearness in pitch and time.
  const field:{g:number;w:number}[]=[]
  for(let g=from;g<n;g++)field.push({g,w:Math.exp(-Math.abs(voice[g].midi-last.midi)/4)*Math.exp(-(n-g)/30)})
  field.sort((x,y)=>y.w-x.w||x.g-y.g)
  for(const f of field.slice(0,many))lines.push([f.g,.05+.12*f.w,'#c9dbe8'])
  talkThreadMemo.set(voice,{key,lines})
  return lines
}
// Pitch-class colours: the palette as a gradient round the circle of fifths.
const talkColours=new Map<string,string[]>()
function talkMix(a:string,b:string,f:number){
  const p=(h:string,i:number)=>parseInt(h.slice(1+2*i,3+2*i),16)
  return '#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*f).toString(16).padStart(2,'0')).join('')
}
export function pitchColours(palette:string){
  let hit=talkColours.get(palette)
  if(!hit){
    const pal=palettes[palette]??palettes.Dusk
    hit=Array.from({length:12},(_,pc)=>{
      const x=((pc*7)%12)/12*pal.length,j=Math.floor(x)
      return talkMix(pal[j%pal.length],pal[(j+1)%pal.length],x-j)
    })
    talkColours.set(palette,hit)
  }
  return hit
}
// Tonnetz: pitch class at lattice point (a, b) is 7a + 4b: fifths along a,
// major thirds along b, minor thirds along b − a. A major triad is the
// triangle (a,b),(a+1,b),(a,b+1); a minor triad (a+1,b),(a,b+1),(a+1,b+1).
const latticePc=(a:number,b:number)=>(((7*a+4*b)%12)+12)%12
function latticeXY(a:number,b:number,sp:number){return [sp*(a+b/2),-sp*talkRoot3*b]}
interface Triad {a:number;b:number;minor:boolean;cx:number;cy:number;root:number}
function triadNear(root:number,minor:boolean,near:[number,number]):Triad{
  let best:Triad|undefined,dist=Infinity
  const [na,nb]=near
  for(let a=Math.round(na)-8;a<=Math.round(na)+8;a++)for(let b=Math.round(nb)-8;b<=Math.round(nb)+8;b++){
    if(minor?latticePc(a,b+1)!==root:latticePc(a,b)!==root)continue
    const cx=minor?a+2/3:a+1/3,cy=minor?b+2/3:b+1/3
    const d=(cx-na)**2+(cy-nb)**2+(cx-na)*(cy-nb)
    if(d<dist-1e-9){dist=d;best={a,b,minor,cx,cy,root}}
  }
  return best!
}
// The walk: each chord's triangle placed nearest the one before it.
const walkMemo=new WeakMap<Score,Triad[]>()
function chordWalk(s:Score,index:number){
  let path=walkMemo.get(s)
  if(!path)walkMemo.set(s,path=[])
  const clock=talkClockOf(s)
  while(path.length<=index){
    const i=path.length,n=Math.floor(i/clock.S),q=i-n*clock.S
    const chord=chordAt(s,n*clock.T+q*clock.P+1e-6),scale=scales[s.scale]
    const root=((chord.custom?.root??s.root+scale[chord.degree%scale.length])%12+12)%12
    const pcs=new Set([...chord.pad,chord.bass].map(m=>((m%12)+12)%12))
    const minor=pcs.has((root+3)%12)&&!pcs.has((root+4)%12)
    const last=path[i-1]
    path.push(triadNear(root,minor,last?[last.cx,last.cy]:[0,0]))
  }
  return path
}
function triadPoints(t:Triad):[number,number][]{
  return t.minor?[[t.a+1,t.b],[t.a,t.b+1],[t.a+1,t.b+1]]:[[t.a,t.b],[t.a+1,t.b],[t.a,t.b+1]]
}
const talkEase=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x)

export function drawConversation(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,detail=0){
  const talk=s.conversation!,now=talkNow(s,b),{clock,local,q,release,said}=now,conv=now.talk
  const spb=60/playbackBpm(s),colours=pitchColours(s.palette),pal=palettes[s.palette]??palettes.Dusk
  const rings=talk.rings,nr=rings.length,glow=(s.glow??72)/100
  const r0=R*.085,rI=R*.27,ringR=(j:number)=>nr>1?r0+(rI-r0)*j/(nr-1):rI
  const total=clock.S*clock.N,seedOut=R*.98,seedIn=rI+R*.04
  const spiral=(talk.spiral??goldenAngle)*Math.PI/180
  // Seeds fill the ring between the iris and the edge evenly by area, so the
  // golden angle packs them as a sunflower's are. The flower turns a quarter
  // turn over a conversation, slowly enough to read.
  const turn=talkTau/4*Math.min(local,clock.S*clock.P)/(clock.S*clock.P)
  const seedAt=(g:number):[number,number]=>{
    const r=Math.sqrt(seedIn*seedIn+(seedOut*seedOut-seedIn*seedIn)*(g+.5)/Math.max(1,total)),a=-Math.PI/2+g*spiral+turn
    return [r*Math.cos(a),r*Math.sin(a)]
  }
  const pitch=Math.sqrt(Math.PI*(seedOut*seedOut-seedIn*seedIn)/Math.max(1,total))
  const seedSize=(count:number)=>Math.max(1.6,pitch*.2)*(.72+.55*Math.sqrt(Math.max(0,count-2)/Math.max(1,nr-2)))
  const age=(beat:number)=>(b-beat)*spb
  // Release: the seeds drift outward and fade; at rebirth a new flower starts.
  const out=release?talkEase((local-clock.S*clock.P)/clock.R):0
  const drift=(x:number,y:number):[number,number]=>{
    if(!out)return [x,y]
    const k=1+.55*out**1.3,a=.18*out,co=Math.cos(a),si=Math.sin(a)
    return [(x*co-y*si)*k,(x*si+y*co)*k]
  }
  const fade=(1-out)**1.5
  const d=Math.max(0,Math.min(detailCaps.seedKeep.length-1,Math.round(detail)))
  conversationDrawn.detail=d;conversationDrawn.total=total

  // 1. Lattice field.
  if(talk.lattice!==false){
    const chordNow=chordAt(s,b),path=chordWalk(s,chordNow.index),cur=path[chordNow.index]
    const prev=path[Math.max(0,chordNow.index-1)]
    const since=Math.max(0,(b-chordNow.start)*spb),move=chordNow.index?talkEase(since/3.2):1
    const sp=R*.46,fx=prev.cx+(cur.cx-prev.cx)*move,fy=prev.cy+(cur.cy-prev.cy)*move
    const [ox,oy]=latticeXY(fx,fy,sp)
    const names=detailCaps.latticeNames[d],dots=detailCaps.latticeDots[d]
    c.save()
    c.translate(-ox,-oy)
    // The visible patch of lattice.
    const span=Math.ceil(Math.max(w,h)/sp/talkRoot3)+2,ca=Math.round(fx),cb=Math.round(fy)
    c.lineWidth=.6;c.strokeStyle='#b9d2e6';c.globalAlpha=.055
    c.beginPath()
    for(let a=ca-span;a<=ca+span;a++)for(let bb=cb-span;bb<=cb+span;bb++){
      // Only the edges that can be seen.
      const [x,y]=latticeXY(a,bb,sp)
      if(Math.abs(x-ox)>w/2+sp||Math.abs(y-oy)>h/2+sp)continue
      const [x1,y1]=latticeXY(a+1,bb,sp),[x2,y2]=latticeXY(a,bb+1,sp),[x3,y3]=latticeXY(a-1,bb+1,sp)
      c.moveTo(x,y);c.lineTo(x1,y1);c.moveTo(x,y);c.lineTo(x2,y2);c.moveTo(x,y);c.lineTo(x3,y3)
    }
    c.stroke()
    // The path walked: recent chords, oldest faintest.
    const from=Math.max(0,chordNow.index-12)
    const link=Math.max(.12,(s.links??20)/100)
    c.lineWidth=1.2;c.strokeStyle='#e8cf9e'
    for(let i=from+1;i<=chordNow.index;i++){
      const [x0,y0]=latticeXY(path[i-1].cx,path[i-1].cy,sp),[x1,y1]=latticeXY(path[i].cx,path[i].cy,sp)
      c.globalAlpha=link*.5*(1-(chordNow.index-i)/13)*(i===chordNow.index?move:1)
      c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+(x1-x0)*(i===chordNow.index?move:1),y0+(y1-y0)*(i===chordNow.index?move:1));c.stroke()
    }
    // The current chord's triangle fills softly; the one it left fades.
    for(const [t,alpha] of [[prev,chordNow.index?(1-move):0],[cur,move]] as [Triad,number][]){
      if(alpha<.01)continue
      const pts=triadPoints(t).map(([a,bb])=>latticeXY(a,bb,sp))
      c.globalAlpha=.13*alpha;c.fillStyle=colours[t.root]
      c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
      c.globalAlpha=.32*alpha;c.strokeStyle=colours[t.root];c.lineWidth=1;c.stroke()
    }
    // Nodes and their names; the current chord's in gold.
    const own=new Set(triadPoints(cur).map(([a,bb])=>a+','+bb))
    c.font=Math.max(8,Math.round(R*.034))+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle'
    for(let a=ca-span;a<=ca+span;a++)for(let bb=cb-span;bb<=cb+span;bb++){
      const [x,y]=latticeXY(a,bb,sp),pc=latticePc(a,bb),mine=own.has(a+','+bb)
      if(Math.abs(x-ox)>w/2+20||Math.abs(y-oy)>h/2+20||!dots&&!mine)continue
      c.globalAlpha=mine?.55*move+.1:.12
      c.fillStyle=mine?'#f3dcae':colours[pc]
      c.beginPath();c.arc(x,y,mine?2.6:1.6,0,talkTau);c.fill()
      if(!names&&!mine)continue
      c.globalAlpha=mine?.5*move+.08:.1
      c.fillText(keys[pc],x,y-R*.045)
    }
    c.restore()
  }

  // 2–4. The sunflower, its reflections and the attention threads.
  const voice=conv.voice
  const shown=Math.min(said,voice.length)
  const canonCount=Math.min(talk.canons,canonVoices.length)
  // Seeds: the newest `keep` at full strength, then `fadeN` dimming to the floor.
  const keep=detailCaps.seedKeep[d],fadeN=detailCaps.seedFade[d],floor=detailCaps.seedFloor[d]
  const kept=(g:number)=>{const r=shown-1-g;return r<keep?1:1-(1-floor)*Math.min(1,(r-keep+1)/fadeN)}
  // Reflections: the canons of the newest notes only, thinning out toward the cut.
  const mirror=detailCaps.reflections[d],mirrorFrom=Math.max(0,shown-mirror)
  let seeds=0,mirrored=0,threaded=0
  // 3. Reflections first, behind the flower itself.
  for(let j=0;j<canonCount;j++){
    const turn=talkTau*(j+1)/(canonCount+1),co=Math.cos(turn),si=Math.sin(turn)
    for(const note of conv.canons[j]){
      if(note.beat>b)break
      const g=note.index!
      if(g<mirrorFrom)continue
      const thin=Math.min(1,(g-mirrorFrom+1)/Math.max(1,mirror/3))*kept(g)
      const [sx,sy]=seedAt(g),[x,y]=drift(sx*co-sy*si,sx*si+sy*co),a=age(note.beat)
      // A glimmer as the canon sounds, then only a faint trace: the other
      // conversations are glimpsed, never in the way of this one.
      const r=seedSize(voice[g]?.count??2)*(.45+.5*Math.exp(-a*1.5))*(a<.12?a/.12:1)
      c.globalAlpha=(.07*thin+.6*Math.exp(-a*1.2))*fade
      c.strokeStyle=colours[((note.midi%12)+12)%12];c.lineWidth=.8
      c.beginPath();c.arc(x,y,r,0,talkTau);c.stroke()
      mirrored++
    }
  }
  // Chains: the latest sentence, the last dozen notes joined in order, oldest faintest.
  if(s.chains&&shown>1){
    c.lineWidth=.8;c.strokeStyle='#e9d6ae'
    for(let g=Math.max(1,shown-12);g<shown;g++){
      const [x0,y0]=drift(...seedAt(g-1)),[x1,y1]=drift(...seedAt(g))
      c.globalAlpha=.3*fade*(1-(shown-1-g)/12)
      c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
    }
  }
  // 4. Attention threads from the newest note, for a while after it sounds.
  const threads=talk.threads??'Subtle'
  if(threads!=='Off'&&shown>1){
    const n=shown-1,last=voice[n],a=age(last.beat),hold=.8+3.2*(s.trail??65)/100
    if(a<hold){
      const fadeT=Math.exp(-a/hold*2.2)*fade,[x0,y0]=drift(...seedAt(n))
      const many=Math.min(threads==='Full'?14:5,detailCaps.threads[d])
      const lines=talkThreads(s,voice,n,many,detailCaps.threadReach[d])
      c.lineWidth=threads==='Full'?.9:.75
      for(const [g,strength,col] of lines){
        threaded++
        const [x1,y1]=drift(...seedAt(g)),mx=(x0+x1)/2*.55,my=(y0+y1)/2*.55
        c.globalAlpha=strength*fadeT;c.strokeStyle=col
        c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(mx,my,x1,y1);c.stroke()
      }
    }
  }
  // 2. The flower: settled seeds, then the newest ones blooming. The oldest dim and shrink a
  // little, so the flower keeps its shape as it grows and the newest notes stand out.
  for(let g=0;g<shown;g++){
    const v=voice[g],a=age(v.beat),[x,y]=drift(...seedAt(g)),dim=kept(g),r=seedSize(v.count??2)*(.6+.4*dim)
    const grow=a<.15?a/.15:1,swell=1+.8*Math.exp(-a*3)
    const col=colours[((v.midi%12)+12)%12]
    if(a<2&&glow){
      c.globalAlpha=.5*glow*Math.exp(-a*1.5)*fade
      talkGlow(c,x,y,r*(4+6*glow)*Math.exp(-a*1.2),col)
    }
    c.globalAlpha=.88*fade*dim;c.fillStyle=col
    c.beginPath();c.arc(x,y,r*grow*swell,0,talkTau);c.fill()
    // Full agreements, where the chord moves, wear a thin gold ring.
    if(v.count===nr){c.globalAlpha=.5*fade*dim;c.strokeStyle='#f3dcae';c.lineWidth=1;c.beginPath();c.arc(x,y,r*grow*swell+2.5,0,talkTau);c.stroke()}
    seeds++
  }
  conversationDrawn.seeds=seeds;conversationDrawn.reflections=mirrored;conversationDrawn.threads=threaded

  // 5. The iris.
  const u=release?0:(local-q*clock.P)/clock.P
  // The line, and its flash when the rings agree.
  const lastNote=shown?voice[shown-1]:undefined,flashAge=lastNote?age(lastNote.beat):Infinity
  const flash=lastNote&&!release?Math.exp(-flashAge*2.4)*(lastNote.count??2)/nr:0
  c.lineCap='round'
  c.strokeStyle='#f6deb7';c.lineWidth=1+2.5*flash;c.globalAlpha=.28+.6*flash
  c.beginPath();c.moveTo(0,-r0*.6);c.lineTo(0,-rI-R*.03-R*.12*flash);c.stroke()
  c.lineCap='butt'
  for(let j=0;j<nr;j++){
    const r=ringR(j),turns=rings[j],p=turns*u,f=p-Math.floor(p)
    // Seconds since this ring last crossed, and until it next does.
    const since=f*clock.P/turns*spb,until=(1-f)*clock.P/turns*spb
    const lit=release?.35:Math.max(Math.exp(-since*3.2),Math.exp(-until*6)*.5)
    c.globalAlpha=.14+.16*lit;c.strokeStyle='#c4e1ec';c.lineWidth=.9
    c.beginPath();c.arc(0,0,r,0,talkTau);c.stroke()
    const angle=-Math.PI/2+talkTau*f,x=r*Math.cos(angle),y=r*Math.sin(angle)
    const col=pal[j%pal.length],br=Math.max(1.8,R*.012)*(1+.6*lit)
    // A short tail behind each bead, so every ring's speed reads at a glance.
    if(!release&&s.trail){
      const tail=Math.min(talkTau*.45,talkTau*turns/nr*.06*(.4+s.trail/100)),steps=6
      c.strokeStyle=col;c.lineWidth=Math.max(1,br*.7)
      for(let k=0;k<steps;k++){
        c.globalAlpha=.32*(1-k/steps)
        c.beginPath();c.arc(0,0,r,angle-tail*(k+1)/steps,angle-tail*k/steps);c.stroke()
      }
    }
    if(lit>.05&&glow){
      c.globalAlpha=.55*lit*glow
      talkGlow(c,x,y,br*5,col)
    }
    c.globalAlpha=.7+.3*lit;c.fillStyle=col
    c.beginPath();c.arc(x,y,br,0,talkTau);c.fill()
  }
  // The silence at the centre, breathing with the conversation.
  const breath=release?.5+.5*Math.cos(talkTau*(local-clock.S*clock.P)/clock.R):.5+.5*Math.cos(talkTau*u)
  c.globalAlpha=1;c.fillStyle='#070b11'
  c.beginPath();c.arc(0,0,r0*.72,0,talkTau);c.fill()
  c.globalAlpha=.25+.3*breath;c.strokeStyle='#e7c98f';c.lineWidth=1
  c.beginPath();c.arc(0,0,r0*.72,0,talkTau);c.stroke()
  // Ticks: a ring crossing alone leaves a small ripple where it meets the line.
  if(!release){
    const phraseStart=now.n*clock.T+q*clock.P,L=clock.phrase.L
    for(const e of clock.phrase.ticks){
      const a=(b-(phraseStart+clock.P*e.pos/L))*spb
      if(a<0||a>.9)continue
      const r=ringR(e.rings[0])
      c.globalAlpha=.5*(1-a/.9);c.strokeStyle='#f6deb7';c.lineWidth=1
      c.beginPath();c.arc(0,-r,2+a*10,0,talkTau);c.stroke()
    }
  }
  // An agreement's spark carries the new note from the line out to its seed.
  if(lastNote&&flashAge<.9&&!release){
    const [sx,sy]=drift(...seedAt(shown-1)),k=talkEase(flashAge/.55),y0=-rI
    const x=sx*k,y=y0+(sy-y0)*k,col=colours[((lastNote.midi%12)+12)%12]
    c.globalAlpha=.55*(1-flashAge/.9);c.strokeStyle=col;c.lineWidth=1.4
    c.beginPath();c.moveTo(0,y0);c.quadraticCurveTo(sx*.15,y0+(sy-y0)*.15-R*.08,x,y);c.stroke()
    c.globalAlpha=.9*(1-flashAge/.9);c.fillStyle='#fff6e2'
    c.beginPath();c.arc(x,y,Math.max(1.5,R*.008),0,talkTau);c.fill()
  }

  // 6. The probability cloud: the next note's candidates, as bright as they are likely.
  const lead=s.cueSeconds??2
  const cloud=(v:TalkNote,g:number,alpha:number,chosenOnly:boolean)=>{
    const cands=v.cands!,weights=v.weights!,top=Math.max(...weights),[sx,sy]=seedAt(g),d=Math.hypot(sx,sy)||1
    const ux=sx/d,uy=sy/d,inward=s.pitchLayout==='High inside'?-1:1,K=cands.length
    cands.forEach((m,j)=>{
      const chosen=m===v.midi
      if(chosenOnly&&!chosen)return
      const off=(j-(K-1)/2)*pitch*.32*inward,fan=(j-(K-1)/2)*pitch*.08
      const x=sx+ux*off-uy*fan,y=sy+uy*off+ux*fan,p=weights[j]/top,col=colours[((m%12)+12)%12]
      // A thread from the top of the line to each possibility, as bright as it is likely.
      if(!chosenOnly){c.globalAlpha=alpha*.3*p;c.strokeStyle=col;c.lineWidth=.7;c.beginPath();c.moveTo(0,-rI);c.lineTo(x,y);c.stroke()}
      const r=Math.max(1.8,pitch*.19)*(.5+.7*Math.sqrt(p))
      c.globalAlpha=alpha*(.18+.5*p);c.fillStyle=col
      c.beginPath();c.arc(x,y,r,0,talkTau);c.fill()
      c.globalAlpha=Math.min(1,alpha*(.45+.8*p));c.strokeStyle=col;c.lineWidth=1.2
      c.stroke()
    })
  }
  if(lead>0&&!release){
    const next=voice[shown]
    if(next?.cands&&(next.beat-b)*spb<lead)cloud(next,shown,talkEase(1-(next.beat-b)*spb/lead)*.9,false)
    if(lastNote?.cands&&flashAge<.6)cloud(lastNote,shown-1,(1-flashAge/.6)*.6,false)
  }
  c.globalAlpha=1
}
// Registered for the stage (registry.ts): the studio loads this module when a Conversation first plays.
stageViews.conversation={draw:drawConversation,drawn:conversationDrawn}
