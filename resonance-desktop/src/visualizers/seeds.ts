import {note,playbackBpm,audible,playsStep,type Score} from '../engine/score.ts'
import {phase,rate,cycleBeats} from '../engine/rhythm.ts'
import {seedPoint,seedHead,seedRun,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'

// Seeds (an Individual-voices view): a sunflower head that fills in over the cycle. Each voice
// is a run of one golden-angle spiral (lanes.ts seedLanes), and each turn it drops its next
// seed where it plays, so by the reunion the head is whole. Seeds glow when struck, then
// settle in the voice's colour. At the reunion the old head breathes out and fades while the
// new one starts from the centre of each run. The faint sockets of the whole head show where
// the seeds will fall, and a gold lattice joins each seed to its nearest neighbours, so the
// spirals that count Fibonacci numbers appear as the head fills. Everything here is a pure
// function of the scene and the beat (each voice's phase), so seeking, recording and captures
// draw the same frame. Drawing only: timing never reads it.

// How long the old head takes to fade after the reunion, in seconds: a thirtieth of the cycle,
// 1.5 s to 8 s.
export function seedFade(s:Score){return Math.min(8,Math.max(1.5,cycleBeats(s)*60/playbackBpm(s)/30))}
// One seed's turn: whether voice i played it (a rest, a skipped probability step or a silent
// voice drops no seed).
function seedSounds(s:Score,i:number,k:number){return s.layers[i].volume>0&&(!s.layers[i].steps||playsStep(s,i,k))}

// The head at a beat. A voice drops a seed a turn: under Play point at each strike, and under
// other Note triggers as each turn it played in begins. For every seed of the head: shown, 1
// for a seed dropped this cycle, a fading share for last cycle's seed after the reunion, 0 for
// an empty socket; old, 1 for last cycle's; owner, its voice. Then the seed of each voice's
// newest strike and how brightly it glows (a quick flash that settles over a couple of
// seconds), and together: how fully the voices just met, 1 as every voice that plays strikes
// within a fifth of a second, fading over a couple of seconds (the bloom). With hits (the
// strikes the audio plays, plate.ts plateHits) the glow and the bloom follow the strikes under
// every trigger; without them, each turn's play point.
export interface SeedGlow {i:number;index:number;glow:number}
export interface SeedState {total:number;shown:Float32Array;old:Uint8Array;owner:Int16Array;glows:SeedGlow[];together:number;placed:number}
export function seedState(s:Score,b:number,lanes:Lane[],hits?:{i:number;beat:number;force:number}[]):SeedState{
  const total=lanes.reduce((a,l)=>Math.max(a,(l.seedFrom??0)+(l.seedCount??0)),0)
  const shown=new Float32Array(total),old=new Uint8Array(total),owner=new Int16Array(total).fill(-1)
  const spb=playbackBpm(s)/60,fade=seedFade(s),glows:SeedGlow[]=[],ages:{i:number;a:number}[]=[]
  let placed=0,playing=0
  for(let i=0;i<s.count;i++){
    const l=lanes[i]
    if(l?.seedTurns===undefined)continue
    const N=l.seedTurns,C=l.seedCount!,F=l.seedFrom!,p=phase(s,i,b)
    // This run (cycle) and the turns into it; k is the newest seed's turn (−1: none yet).
    const {m:cycle,u,d}=seedRun(l,p),k=Math.min(N-1,Math.floor(u+1e-9)),turn=(j:number)=>cycle*N+d+j
    // Seconds since this voice's newest strike, and since its run began again (the reunion).
    const sec=(x:number)=>x/rate(s,i)/spb
    const back=cycle>0?Math.exp(-sec(u+d-(l.seedShift??0))/fade):0
    if(s.layers[i].volume>0&&audible(s,i))playing++
    for(let q=0;q<C;q++){
      // The first turn that drops seed q (more than one turn a seed past seedCap).
      const j=Math.ceil(q*N/C-1e-9),at=F+q
      owner[at]=i
      if(j<=k){if(seedSounds(s,i,turn(j))){shown[at]=1;placed++}}
      else if(back>.004&&seedSounds(s,i,turn(j)-N)){shown[at]=back;old[at]=1}
    }
    if(hits||k<0||!seedSounds(s,i,turn(k))||!audible(s,i))continue
    const age=sec(u-k),force=Math.min(1,note(s,i,turn(k),b).velocity*s.layers[i].volume/65)
    if(age<4){glows.push({i,index:F+Math.floor(k*C/N+1e-9),glow:force*Math.exp(-age/1.1)});ages.push({i,a:age})}
  }
  // From the strikes: each voice's newest one lights the seed of the turn it fell in.
  if(hits){
    const newest=new Map<number,{beat:number;force:number}>()
    for(const x of hits){const was=newest.get(x.i);if(x.beat<=b+1e-9&&x.i<s.count&&(!was||was.beat<x.beat))newest.set(x.i,x)}
    for(const [i,x] of newest){
      const l=lanes[i],age=(b-x.beat)/spb
      if(l?.seedTurns===undefined||!audible(s,i)||age>=4)continue
      const N=l.seedTurns,k=Math.min(N-1,Math.max(0,Math.floor(seedRun(l,phase(s,i,x.beat)).u+1e-9)))
      glows.push({i,index:l.seedFrom!+Math.floor(k*l.seedCount!/N+1e-9),glow:x.force*Math.exp(-age/1.1)});ages.push({i,a:age})
    }
    glows.sort((x,y)=>x.i-y.i)
  }
  // The fullest meeting of the last few seconds: the most voices within a fifth of a second.
  ages.sort((x,y)=>x.a-y.a||x.i-y.i)
  let together=0
  const whole=Math.max(2,playing)
  for(let j=0,from=0;j<ages.length;j++){
    while(ages[j].a-ages[from].a>.2)from++
    const f=(j-from+1)/whole
    if(f>.5)together=Math.max(together,(f-.5)/.5*Math.exp(-ages[from].a/2))
  }
  return {total,shown,old,owner,glows,together,placed}
}

// The lattice: each seed joined to its two nearest neighbours among the seeds a Fibonacci
// number before it, the spirals (parastichies) a sunflower is read by. Kept per head size.
const seedFibonacci=[1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584]
const seedLatticeCache=new Map<number,Int32Array>()
export function seedLattice(total:number){
  const kept=seedLatticeCache.get(total)
  if(kept)return kept
  const unit={seedUnit:1} as Lane,out:number[]=[]
  for(let n=1;n<total;n++){
    const [x,y]=seedPoint(unit,n),near:{m:number;d:number}[]=[]
    for(const f of seedFibonacci){
      if(f>n)break
      const [u,v]=seedPoint(unit,n-f)
      near.push({m:n-f,d:Math.hypot(x-u,y-v)})
    }
    near.sort((a,b)=>a.d-b.d||a.m-b.m)
    for(const {m} of near.slice(0,2))out.push(m,n)
  }
  const pairs=Int32Array.from(out)
  seedLatticeCache.set(total,pairs)
  return pairs
}

// What the Seeds view drew in its last frame (the ?debug readout and the browser tests).
export const seedsDrawn={seeds:0,placed:0,glowing:0,frames:0,ms:0}

// Draw the head on a stage centred at the origin with radius R: a faint gold rim, the sockets
// of the whole head, the lattice, the seeds in their voices' colours (the bass pale), the
// newest seeds glowing, and a bloom when the voices meet.
export function drawSeeds(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,hits?:{i:number;beat:number;force:number}[],detail=0){
  const t0=typeof performance!=='undefined'?performance.now():0
  const st=seedState(s,b,lanes,hits),{total,shown,old,owner}=st,meet=st.together
  const unit=lanes.find(l=>l?.seedUnit)?.seedUnit??0,head=R*seedHead,tau=2*Math.PI
  // Old seeds breathe out a little as they fade.
  const at=(n:number):[number,number]=>{
    const [x,y]=seedPoint({seedUnit:unit} as Lane,n)
    if(!old[n])return [x,y]
    const out=1+.07*(1-shown[n])
    return [x*out,y*out]
  }
  const size=(n:number)=>unit*.46*(.8+.35*Math.sqrt((n+.5)/total))
  c.save()
  // The bloom when the voices meet, and the rim.
  if(meet>.01){
    const glow=c.createRadialGradient(0,0,0,0,0,head*1.35)
    glow.addColorStop(0,'#f3d9a0');glow.addColorStop(.55,'#f3d9a033');glow.addColorStop(1,'#f3d9a000')
    c.globalAlpha=.28*meet*flash;c.fillStyle=glow;c.beginPath();c.arc(0,0,head*1.35,0,tau);c.fill()
  }
  c.strokeStyle='#d7b675';c.lineWidth=1.1;c.globalAlpha=.3+.4*meet*flash
  c.beginPath();c.arc(0,0,head+unit*.9,0,tau);c.stroke()
  c.globalAlpha=.08;c.beginPath();c.arc(0,0,head+unit*.9+R*.014,0,tau);c.stroke()
  // Sockets: the whole head, faint, where no seed is shown.
  c.fillStyle='#cdbd98';c.globalAlpha=.09
  c.beginPath()
  if(detailCaps.seedSockets[detail])for(let n=0;n<total;n++)if(!shown[n]){const [x,y]=at(n),r=size(n)*.32;c.moveTo(x+r,y);c.arc(x,y,r,0,tau)}
  c.fill()
  // The lattice between shown seeds, in four steps of brightness.
  const pairs=detailCaps.seedLines[detail]?seedLattice(total):new Int32Array(0),steps:number[][]=[[],[],[],[]]
  for(let q=0;q<pairs.length;q+=2){
    const v=Math.min(shown[pairs[q]],shown[pairs[q+1]])
    if(v>.05)steps[Math.min(3,Math.floor(v*4))].push(pairs[q],pairs[q+1])
  }
  c.strokeStyle='#e9d3a2';c.lineWidth=.7
  steps.forEach((list,j)=>{
    if(!list.length)return
    c.globalAlpha=(j+.5)/4*(.07+.3*meet*flash)
    c.beginPath()
    for(let q=0;q<list.length;q+=2){const [x,y]=at(list[q]),[u,v]=at(list[q+1]);c.moveTo(x,y);c.lineTo(u,v)}
    c.stroke()
  })
  // Seeds: one path per voice and brightness step.
  const paths=new Map<number,number[]>()
  for(let n=0;n<total;n++){
    if(!shown[n]||owner[n]<0)continue
    const key=owner[n]*5+Math.min(4,Math.floor(shown[n]*5)),list=paths.get(key)
    if(list)list.push(n);else paths.set(key,[n])
  }
  for(const [key,list] of [...paths].sort((a,b)=>a[0]-b[0])){
    const i=Math.floor(key/5),step=(key%5+.5)/5,col=pal[i%pal.length]
    c.fillStyle=lanes[i].bass?pale(col,.3):col
    c.globalAlpha=Math.min(1,.62*step*(audible(s,i)?1:.3)*(1+.35*meet))
    c.beginPath()
    for(const n of list){const [x,y]=at(n),r=size(n);c.moveTo(x+r,y);c.arc(x,y,r,0,tau)}
    c.fill()
  }
  // The newest seeds glow, then settle.
  c.globalCompositeOperation='lighter'
  let glowing=0
  for(const {i,index,glow} of st.glows){
    if(glow<.01)continue
    glowing++
    const [x,y]=at(index),r=size(index),col=pal[i%pal.length],halo=r*(3.5+2*glow)
    const g=c.createRadialGradient(x,y,0,x,y,halo)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.globalAlpha=.55*glow*flash;c.fillStyle=g;c.beginPath();c.arc(x,y,halo,0,tau);c.fill()
    c.globalAlpha=.9*glow*flash;c.fillStyle='#fff4de';c.beginPath();c.arc(x,y,r*(.55+.45*glow),0,tau);c.fill()
  }
  c.globalCompositeOperation='source-over'
  c.restore()
  Object.assign(seedsDrawn,{seeds:total,placed:st.placed,glowing,frames:seedsDrawn.frames+1,
    ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
