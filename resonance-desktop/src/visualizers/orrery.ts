import {playbackBpm,audible,chordLength,type Score} from '../engine/score.ts'
import {phase,rate,cycleBeats,since} from '../engine/rhythm.ts'
import type {Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'

// Orrery (an Individual-voices view): each voice a planet on its own circular orbit (lanes.ts
// orreryLanes, sizes by Kepler's third law), playing at the top as on Orbits. A faint line joins
// pairs of planets at fixed moments of the cycle, and the lines add up: two planets at a:b turns
// weave a rose of |a − b| / gcd(a, b) petals, as Earth and Venus at 8:13 draw the pentagram of
// Venus. The ratios are whole numbers, so every figure closes exactly at the full alignment.
// Conjunctions (two woven planets lined up with the centre) glow, and their points this cycle are
// joined in turn, a star polygon. Everything is a pure function of the scene and the beat (each
// voice's phase), so seeking, recording and captures draw the same frame. Drawing only: timing
// never reads it. Angular coincidence (Note trigger) makes the conjunctions strike.

const orreryTau=2*Math.PI
// The pairs a scene weaves, inner planet first: melody voices that sound, in orbit order. Pairs
// that turn at one speed draw one still line and are left out.
export function orreryPairs(s:Score,lanes:Lane[],weave=s.orrery?.weave??'Neighbours'):[number,number][]{
  if(weave==='Off')return []
  const planets=Array.from({length:s.count},(_,i)=>i).filter(i=>lanes[i]&&!lanes[i].bass&&s.layers[i].volume>0&&audible(s,i))
    .sort((a,b)=>lanes[a].r-lanes[b].r||a-b)
  const out:[number,number][]=[],moves=(a:number,b:number)=>Math.abs(rate(s,a)-rate(s,b))>1e-12
  if(weave==='Neighbours')for(let j=1;j<planets.length;j++){if(moves(planets[j-1],planets[j]))out.push([planets[j-1],planets[j]])}
  else if(weave==='With the outermost'){const o=planets.at(-1)!;for(const i of planets.slice(0,-1))if(moves(i,o))out.push([i,o])}
  else{
    // All pairs, the closest first, so a cap keeps the neighbours.
    for(let d=1;d<planets.length;d++)for(let j=d;j<planets.length;j++)if(moves(planets[j-d],planets[j]))out.push([planets[j-d],planets[j]])
  }
  return out
}
// Lines a pair draws over one cycle: enough for its faster planet to make a smooth figure (72 a
// turn, at least 360, at most 1440), fewer when the pairs would pass the Detail cap. Past the cap at
// 90 lines a pair, only the first pairs weave.
export function orreryPlan(s:Score,lanes:Lane[],detail=0){
  const cap=detailCaps.orreryLines[detail],all=orreryPairs(s,lanes),C=cycleBeats(s)
  const pairs=all.slice(0,Math.max(1,Math.floor(cap/90)))
  const fastest=Math.max(0,...pairs.flat().map(i=>rate(s,i)*C))
  // A multiple of 60, so a figure of 2, 3, 4, 5, 6, 10, 12, 15 or 20 petals is drawn exactly symmetric.
  const most=Math.min(1440,Math.max(360,Math.round(72*fastest)),Math.floor(cap/pairs.length))
  const samples=pairs.length?Math.max(1,most>=60?Math.floor(most/60)*60:most):0
  return {pairs,samples,dropped:all.length-pairs.length}
}
// How long the old figure takes to fade after the reunion, in seconds: a twelfth of the cycle, 3 s
// to 12 s. Long and Short keep the newest half or eighth of a cycle instead, fading with age.
export function orreryFade(s:Score){return Math.min(12,Math.max(3,cycleBeats(s)*60/playbackBpm(s)/12))}
export function orreryWindow(s:Score){const f=s.orrery?.fade??'Whole cycle';return f==='Long'?.5:f==='Short'?.125:1}
function orreryAt(s:Score,lanes:Lane[],i:number,b:number):[number,number]{
  const r=lanes[i].r,a=orreryTau*phase(s,i,b)
  return [r*Math.sin(a),-r*Math.cos(a)]
}
// The lines shown at a beat: each one's pair (index into pairs), its sample beat and how bright it
// is (0 to 1). Whole cycle: this cycle's lines so far, the newest brightest and the rest settled,
// with last cycle's figure fading out after the reunion. Long and Short: the newest half or eighth
// of a cycle, across the reunion, fading with age.
export interface OrreryLine {pair:number;beat:number;value:number}
export function orreryLines(s:Score,b:number,pairs:[number,number][],samples:number):OrreryLine[]{
  if(!pairs.length||!samples)return []
  const C=cycleBeats(s),step=C/samples,spb=playbackBpm(s)/60,origin=b-since(s,b),u=since(s,b)
  const window=orreryWindow(s),lead=Math.max(1.5,C/spb/40),out:OrreryLine[]=[]
  // The grid is fixed to the cycle: line j of a cycle at the same beat every cycle.
  const last=Math.floor(u/step+1e-9)
  const add=(from:number,to:number,value:(beat:number)=>number)=>{
    for(let j=Math.max(from,last-4*samples);j<=to;j++){
      const beat=origin+j*step,v=value(beat)
      if(v>.004)for(let q=0;q<pairs.length;q++)out.push({pair:q,beat,value:v})
    }
  }
  const glow=(beat:number)=>.42+.58*Math.exp(-(b-beat)/spb/lead)
  if(window===1){
    const m=Math.floor(u/C+1e-9),first=m*samples
    add(first,last,glow)
    if(m>0){
      const back=Math.exp(-(u-m*C)/spb/orreryFade(s))
      add(first-samples,first-1,()=>.42*back)
    }
  }else{
    const W=window*C
    add(Math.ceil((u-W)/step-1e-9),last,beat=>Math.max(0,1-(b-beat)/W)**1.3*glow(beat))
  }
  return out
}
// Conjunctions of a pair, from one beat to another: each beat its planets line up with the centre
// (their phases differ by a whole number of turns) and the angle there. Exact for voices whose
// phase grows evenly (no quantize, swing, shift or humanize), and close otherwise.
export function orreryConjunctions(s:Score,a:number,c:number,from:number,to:number){
  const out:{beat:number;angle:number}[]=[],dr=rate(s,a)-rate(s,c)
  if(Math.abs(dr)<1e-12||to<=from)return out
  const d0=phase(s,a,from)-phase(s,c,from),d1=d0+dr*(to-from)
  const lo=Math.min(d0,d1),hi=Math.max(d0,d1)
  for(let n=Math.ceil(lo-1e-9);n<=hi+1e-9&&out.length<400;n++){
    const beat=from+(n-d0)/dr
    if(beat<from-1e-9||beat>to+1e-9)continue
    out.push({beat,angle:orreryTau*phase(s,a,beat)})
  }
  return out.sort((x,y)=>x.beat-y.beat)
}

// What the Orrery view drew in its last frame (the ?debug readout and the browser tests).
export const orreryDrawn={lines:0,pairs:0,conjunctions:0,frames:0,ms:0}

// Mix two palette colours and lean them toward the gold of the stage.
function orreryTint(x:string,y:string){
  const v=parseInt(x.slice(1,7),16),u=parseInt(y.slice(1,7),16),gold=[0xe9,0xd3,0xa2]
  const ch=(k:number)=>Math.round(((v>>k&255)+(u>>k&255))/2*.6+gold[2-k/8]*.4).toString(16).padStart(2,'0')
  return '#'+ch(16)+ch(8)+ch(0)
}
// How fully the voices just met: 1 as every voice that plays strikes within a fifth of a second,
// fading over a couple of seconds, from the strikes the audio plays (as Plate and Seeds read them).
export function orreryTogether(s:Score,b:number,hits?:{i:number;beat:number}[]){
  if(!hits?.length)return 0
  const spb=playbackBpm(s)/60,near:{i:number;a:number}[]=[],playing=new Set<number>()
  for(const h of hits){
    if(h.beat>b+1e-9||h.i>=s.count||!audible(s,h.i))continue
    playing.add(h.i)
    const a=(b-h.beat)/spb
    if(a<4)near.push({i:h.i,a})
  }
  near.sort((x,y)=>x.a-y.a||x.i-y.i)
  let together=0
  const whole=Math.max(2,playing.size)
  for(let j=0,from=0;j<near.length;j++){
    while(near[j].a-near[from].a>.2)from++
    const f=new Set(near.slice(from,j+1).map(x=>x.i)).size/whole
    if(f>.5)together=Math.max(together,(f-.5)/.5*Math.exp(-near[from].a/2))
  }
  return together
}

// Draw the orrery on a stage centred at the origin with radius R, under the planets (orbits.ts
// draws the orbits and the planets on top): the star at the centre, the woven lines, the star
// polygons of the conjunctions and the glow of the newest ones.
export function drawOrrery(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,hits?:{i:number;beat:number}[],detail=0){
  const t0=typeof performance!=='undefined'?performance.now():0
  const spb=playbackBpm(s)/60,C=cycleBeats(s),u=since(s,b),start=b-(u-Math.floor(u/C+1e-9)*C)
  const meet=orreryTogether(s,b,hits),{pairs,samples}=orreryPlan(s,lanes,detail)
  c.save()
  // The star: a soft gold glow that breathes with the chords and flares when the voices meet.
  const breath=.5+.5*Math.cos(orreryTau*b/chordLength(s)),sun=R*(.11+.03*breath+.05*meet*flash)
  const g=c.createRadialGradient(0,0,0,0,0,sun*2.4)
  g.addColorStop(0,'#fff1cf');g.addColorStop(.18,'#f3d9a0cc');g.addColorStop(.5,'#d7b67533');g.addColorStop(1,'#d7b67500')
  c.globalAlpha=.55+.2*breath+.25*meet*flash;c.fillStyle=g;c.beginPath();c.arc(0,0,sun*2.4,0,orreryTau);c.fill()
  // The woven lines: one path per pair and brightness step.
  const lines=orreryLines(s,b,pairs,samples),steps=5,paths=new Map<number,number[]>()
  const place=new Map<string,[number,number]>()
  const at=(i:number,beat:number)=>{const key=i+':'+beat;let p=place.get(key);if(!p)place.set(key,p=orreryAt(s,lanes,i,beat));return p}
  for(const l of lines){
    const key=l.pair*steps+Math.min(steps-1,Math.floor(l.value*steps)),[x,y]=at(pairs[l.pair][0],l.beat),[p,q]=at(pairs[l.pair][1],l.beat),list=paths.get(key)
    if(list)list.push(x,y,p,q);else paths.set(key,[x,y,p,q])
  }
  const thin=(1500/Math.max(1500,lines.length))**.35
  c.lineWidth=.6*thin+.2
  for(const [key,list] of [...paths].sort((x,y)=>x[0]-y[0])){
    const [i,j]=pairs[Math.floor(key/steps)],v=(key%steps+.5)/steps
    c.strokeStyle=orreryTint(pal[i%pal.length],pal[j%pal.length])
    c.globalAlpha=Math.min(1,(.035+.45*v*v)*(1+.8*meet*flash)*thin)
    c.beginPath()
    for(let k=0;k<list.length;k+=4){c.moveTo(list[k],list[k+1]);c.lineTo(list[k+2],list[k+3])}
    c.stroke()
  }
  // The shuttle: the line joining each woven pair right now.
  c.lineWidth=1
  for(const [i,j] of pairs){
    const [x,y]=orreryAt(s,lanes,i,b),[p,q]=orreryAt(s,lanes,j,b)
    c.strokeStyle=orreryTint(pal[i%pal.length],pal[j%pal.length]);c.globalAlpha=.32
    c.beginPath();c.moveTo(x,y);c.lineTo(p,q);c.stroke()
  }
  // Conjunctions: the points this cycle where each woven pair lined up with the centre, on the
  // outer planet's orbit, joined in turn (Venus and Earth: a pentagram), and the newest glowing.
  let shown=0
  // Polygons for pairs that line up 3 to 12 times a cycle; the more of them, the fainter each.
  const polygon=(i:number,j:number)=>{const D=Math.round(Math.abs(rate(s,i)-rate(s,j))*C);return D>=3&&D<=12}
  const many=pairs.filter(([i,j])=>polygon(i,j)).length,shade=Math.min(1,1.6/Math.sqrt(Math.max(1,many)))
  for(const [i,j] of pairs){
    const outer=Math.max(lanes[i].r,lanes[j].r),list=orreryConjunctions(s,i,j,start-1e-6,b)
    if(!list.length||list.length>48)continue
    const pt=(a:number):[number,number]=>[outer*Math.sin(a),-outer*Math.cos(a)]
    // Just after the reunion, last cycle's polygon, closed, fades out under the new one.
    const back=u>=C?Math.exp(-(u-Math.floor(u/C+1e-9)*C)/spb/orreryFade(s)):0
    if(back>.01&&polygon(i,j)){
      const old=orreryConjunctions(s,i,j,start-C-1e-6,start+1e-6)
      c.strokeStyle='#f3d9a0';c.lineWidth=1.1;c.globalAlpha=.45*shade*back
      c.beginPath()
      old.forEach((x,k)=>{const [px,py]=pt(x.angle);if(k)c.lineTo(px,py);else c.moveTo(px,py)})
      c.stroke()
    }
    if(polygon(i,j)){
      c.strokeStyle='#f3d9a0';c.lineWidth=1.1;c.globalAlpha=(.45+.3*meet*flash)*shade
      c.beginPath()
      list.forEach((x,k)=>{const [px,py]=pt(x.angle);if(k)c.lineTo(px,py);else c.moveTo(px,py)})
      c.stroke()
    }
    c.fillStyle='#fff1cf'
    for(const x of list){const [px,py]=pt(x.angle);c.globalAlpha=.55*shade;c.beginPath();c.arc(px,py,1.8,0,orreryTau);c.fill()}
    const last=list.at(-1)!,age=(b-last.beat)/spb
    shown+=list.length
    if(age<4){
      const glow=Math.exp(-age/1.2)*flash,[px,py]=pt(last.angle),far=outer+R*.06
      c.strokeStyle='#f3d9a0';c.lineWidth=1.2;c.globalAlpha=.5*glow
      c.beginPath();c.moveTo(0,0);c.lineTo(far*Math.sin(last.angle),-far*Math.cos(last.angle));c.stroke()
      const halo=c.createRadialGradient(px,py,0,px,py,R*.07)
      halo.addColorStop(0,'#fff1cf');halo.addColorStop(1,'#fff1cf00')
      c.globalAlpha=.6*glow;c.fillStyle=halo;c.beginPath();c.arc(px,py,R*.07,0,orreryTau);c.fill()
    }
  }
  // The orbits, faint gold under the palette rings orbits.ts strokes; the bass orbits paler.
  c.lineWidth=.7;c.strokeStyle='#d7b675'
  for(let i=0;i<s.count;i++){
    const l=lanes[i]
    if(!l)continue
    c.globalAlpha=l.bass?.08:.12;c.beginPath();c.arc(0,0,l.r,0,orreryTau);c.stroke()
  }
  c.restore()
  Object.assign(orreryDrawn,{lines:lines.length,pairs:pairs.length,conjunctions:shown,frames:orreryDrawn.frames+1,
    ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
