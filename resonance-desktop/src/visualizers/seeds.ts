import {note,playbackBpm,playsStep,type Score} from '../engine/score.ts'
import {seen,between} from '../engine/unfold.ts'
import {phase,rate,cycleBeats} from '../engine/rhythm.ts'
import {seedPoint,seedHead,seedRun,seedAngle,pale,type Lane} from './lanes.ts'
import {detailCaps} from './detail.ts'
import {plateRecent,type PlateCache} from './plate.ts'
import {stageViews} from './registry.ts'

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
// since: for each seed shown, the share of the cycle since its run's next seed fell (0 for
// each run's newest seed, about 1 or more for last cycle's), which Seed spirals dims settled
// seeds by; age: seconds since the strike, and
// force: how hard it was struck (0 to 1).
export interface SeedGlow {i:number;index:number;glow:number;age:number;force:number}
export interface SeedState {total:number;shown:Float32Array;old:Uint8Array;owner:Int16Array;since:Float32Array;glows:SeedGlow[];together:number;placed:number}
export function seedState(s:Score,b:number,lanes:Lane[],hits?:{i:number;beat:number;force:number}[]):SeedState{
  const total=lanes.reduce((a,l)=>Math.max(a,(l.seedFrom??0)+(l.seedCount??0)),0)
  const shown=new Float32Array(total),old=new Uint8Array(total),owner=new Int16Array(total).fill(-1),since=new Float32Array(total)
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
    if(s.layers[i].volume>0&&seen(s,i,b))playing++
    for(let q=0;q<C;q++){
      // The first turn that drops seed q (more than one turn a seed past seedCap).
      const j=Math.ceil(q*N/C-1e-9),at=F+q
      owner[at]=i
      // When the run's next seed falls (the end of the run for its last seed).
      const next=Math.ceil((q+1)*N/C-1e-9)
      if(j<=k){if(seedSounds(s,i,turn(j))){shown[at]=1;placed++;since[at]=Math.max(0,u-next)/N}}
      else if(back>.004&&seedSounds(s,i,turn(j)-N)){shown[at]=back;old[at]=1;since[at]=(u+N-next)/N}
    }
    if(hits||k<0||!seedSounds(s,i,turn(k))||!seen(s,i,b))continue
    const age=sec(u-k),force=Math.min(1,note(s,i,turn(k),b).velocity*s.layers[i].volume/65)
    if(age<4){glows.push({i,index:F+Math.floor(k*C/N+1e-9),glow:force*Math.exp(-age/1.1),age,force});ages.push({i,a:age})}
  }
  // From the strikes: each voice's newest one lights the seed of the turn it fell in.
  if(hits){
    const newest=new Map<number,{beat:number;force:number}>()
    for(const x of hits){const was=newest.get(x.i);if(x.beat<=b+1e-9&&x.i<s.count&&(!was||was.beat<x.beat))newest.set(x.i,x)}
    for(const [i,x] of newest){
      const l=lanes[i],age=(b-x.beat)/spb
      if(l?.seedTurns===undefined||!seen(s,i,b)||age>=4)continue
      const N=l.seedTurns,k=Math.min(N-1,Math.max(0,Math.floor(seedRun(l,phase(s,i,x.beat)).u+1e-9)))
      glows.push({i,index:l.seedFrom!+Math.floor(k*l.seedCount!/N+1e-9),glow:x.force*Math.exp(-age/1.1),age,force:x.force});ages.push({i,a:age})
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
  return {total,shown,old,owner,since,glows,together,placed}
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

// Seed spirals (Visuals, optional seedSpirals): the head stays alive between reunions, all
// from the music. Each seed's next seed out and in along the two spiral families through it.
// A family is the Fibonacci steps whose golden-angle turns lean the same way (1, 3, 8, 21, 55
// one way; 2, 5, 13, 34, 89 the other), and an arm takes the nearest seed of its family, so it
// follows the spiral the eye reads at each radius (5 and 8 near the centre, 13 and 21 further
// out), from the centre to the rim. Rows: out in each family, then in. Kept per head size.
const seedArmCache=new Map<number,Int32Array[]>()
export function seedArms(total:number){
  const kept=seedArmCache.get(total)
  if(kept)return kept
  const unit={seedUnit:1} as Lane,rows=[0,1,2,3].map(()=>new Int32Array(total).fill(-1))
  for(let n=0;n<total;n++){
    const [x,y]=seedPoint(unit,n),best=[2.9,2.9,2.9,2.9]
    for(const f of seedFibonacci){
      const lean=Math.sin(f*seedAngle)>0?0:1
      for(const [m,row] of [[n+f,lean],[n-f,2+lean]]){
        if(m<0||m>=total)continue
        const [u,v]=seedPoint(unit,m),d=Math.hypot(x-u,y-v)
        if(d<best[row]){best[row]=d;rows[row][n]=m}
      }
    }
  }
  seedArmCache.set(total,rows)
  return rows
}
// The arm through seed n in family lean, from its innermost seed to its outermost.
export function seedArm(total:number,n:number,lean:number){
  const rows=seedArms(total),inward:number[]=[],outward:number[]=[]
  for(let m=rows[2+lean][n];m>=0;m=rows[2+lean][m])inward.push(m)
  for(let m=rows[lean][n];m>=0;m=rows[lean][m])outward.push(m)
  return [...inward.reverse(),n,...outward]
}
// How Seed spirals lights the head at a beat, from the seeds and strikes of seedState:
// - lit: each seed's brightness. A seed stays brightest until its run's next seed falls, then
//   settles over a fourteenth of the cycle to a floor, so in every run the newest seeds, its
//   growth front, read clearest and travel from the run's inner edge to its outer edge over
//   the cycle. The bloom when the voices meet lifts the whole head again.
// - arms: each melody strike sends light along the spiral arm through its seed, out to the rim
//   and in to the centre, quickest to fade on the fastest voices. Voices' arms lean in turn
//   from the centre out, so neighbouring runs draw spirals crossing each way, as a sunflower's
//   13 and 21 do.
// - meets: when two melody voices strike on the same beat (between the reunions), their arms meet:
//   the second voice's arm leans the other way, and the light runs from each struck seed to
//   the seed where the two spirals cross, which flares.
// - waves: each bass strike sends a ring out from the centre to the rim, lifting the seeds it
//   passes.
// lift is the extra light of arms and waves on each seed (sockets on an arm too).
export interface SeedArm {i:number;seeds:number[];light:Float32Array}
export interface SeedMeet {path:number[];at:number;light:number}
export interface SeedLight {lit:Float32Array;lift:Float32Array;arms:SeedArm[];meets:SeedMeet[];waves:{i:number;r:number;light:number}[]}
export const seedFloor=.4,seedRecent=.07,seedSpeed=.45,seedWave=.32
export function seedLight(s:Score,lanes:Lane[],st:SeedState,detail=0):SeedLight{
  const {total,shown,since}=st,lit=new Float32Array(total),lift=new Float32Array(total),spb=playbackBpm(s)/60
  const rho=(n:number)=>Math.sqrt((n+.5)/total)
  for(let n=0;n<total;n++)if(shown[n])lit[n]=seedFloor+(1-seedFloor)*Math.max(Math.exp(-since[n]/seedRecent),st.together)
  const melody=[...lanes.keys()].filter(i=>i<s.count&&lanes[i]?.seedTurns!==undefined&&!lanes[i].bass).sort((a,b)=>lanes[a].seedFrom!-lanes[b].seedFrom!)
  const lean=new Map(melody.map((i,k)=>[i,k%2]))
  // The bass: a ring out from the centre.
  const waves:SeedLight['waves']=[]
  for(const g of st.glows){
    const r=g.age*seedWave
    if(!lanes[g.i]?.bass||r>1.1)continue
    const light=(.45+.55*g.force)*(1-r/1.1)
    waves.push({i:g.i,r,light})
    for(let n=0;n<total;n++)if(shown[n]){const x=(rho(n)-r)/.06;if(x*x<9)lift[n]+=.7*light*Math.exp(-x*x)}
  }
  // The melody: light along each struck seed's arm, from the strike outwards both ways.
  // Past 30 voices, fewer arms and meetings in proportion, so a crowded head stays calm.
  const crowd=Math.min(1,30/s.count),arms:SeedArm[]=[],cap=Math.max(1,Math.round(detailCaps.seedArms[detail]*crowd))
  const struck=st.glows.filter(g=>lean.has(g.i)).sort((a,b)=>a.age-b.age||a.i-b.i)
  for(const g of struck.slice(0,cap)){
    const seeds=seedArm(total,g.index,lean.get(g.i)!),light=new Float32Array(seeds.length)
    const tau=Math.min(1,.4/Math.abs(rate(s,g.i))/spb),r0=rho(g.index)
    seeds.forEach((m,k)=>{
      // A bright bead runs ahead and the arm glows on behind it.
      const dr=Math.abs(rho(m)-r0),x=g.age-dr/seedSpeed
      light[k]=x<0?0:(.45+.55*g.force)*(.5*Math.exp(-x/tau)+.5*Math.exp(-x/.2))*Math.exp(-dr)
      lift[m]+=light[k]
    })
    arms.push({i:g.i,seeds,light})
  }
  // Two melody voices that strike on the same beat: the light runs between them to where their
  // spirals cross. Near misses are left to the glows.
  const meets:SeedMeet[]=[]
  if(st.together<=.01){
    const pairs:[SeedGlow,SeedGlow][]=[]
    for(let a=0;a<struck.length;a++)for(let c=a+1;c<struck.length;c++)
      if(struck[a].age<3&&Math.abs(struck[a].age-struck[c].age)<.02)pairs.push(lanes[struck[a].i].seedFrom!<lanes[struck[c].i].seedFrom!?[struck[a],struck[c]]:[struck[c],struck[a]])
    for(const [x,y] of pairs.slice(0,Math.round(detailCaps.seedMeets[detail]*crowd))){
      const one=lean.get(x.i)!,A=seedArm(total,x.index,one),B=seedArm(total,y.index,1-one)
      const a0=A.indexOf(x.index),b0=B.indexOf(y.index),inA=new Map(A.map((m,k)=>[m,k]))
      let best=Infinity,ka=a0,kb=b0
      B.forEach((m,k)=>{const j=inA.get(m);if(j!==undefined&&Math.abs(j-a0)+Math.abs(k-b0)<best){best=Math.abs(j-a0)+Math.abs(k-b0);ka=j;kb=k}})
      if(best===Infinity){
        // Spirals that pass between seeds: the closest pair of their seeds.
        const unit={seedUnit:1} as Lane
        A.forEach((m,j)=>{const [p,q]=seedPoint(unit,m);B.forEach((o,k)=>{const [u,v]=seedPoint(unit,o),d=Math.hypot(p-u,q-v);if(d<best){best=d;ka=j;kb=k}})})
      }
      const path=[...(ka>=a0?A.slice(a0,ka+1):A.slice(ka,a0+1).reverse()),...(kb>=b0?B.slice(b0,kb+1).reverse():B.slice(kb,b0+1))]
      meets.push({path,at:A[ka],light:(.45+.55*Math.min(x.force,y.force))*Math.exp(-y.age/1.6)})
    }
  }
  return {lit,lift,arms,meets,waves}
}

// What the Seeds view drew in its last frame (the ?debug readout and the browser tests).
export const seedsDrawn={seeds:0,placed:0,glowing:0,arms:0,frames:0,ms:0}

// Draw the head on a stage centred at the origin with radius R: a faint gold rim, the sockets
// of the whole head, the lattice, the seeds in their voices' colours (the bass pale), the
// newest seeds glowing, and a bloom when the voices meet. own is a head built elsewhere (a piece's).
export function drawSeeds(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,hits?:{i:number;beat:number;force:number}[],detail=0,own?:SeedState){
  const t0=typeof performance!=='undefined'?performance.now():0
  const st=own??seedState(s,b,lanes,hits),{total,shown,old,owner}=st,meet=st.together
  // Seed spirals: settled seeds dim, and strikes light the arms (seedLight).
  const light=s.seedSpirals?seedLight(s,lanes,st,detail):undefined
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
  // Seed spirals: the light along each struck arm, in its voice's colour, under the seeds.
  let arms=0
  if(light){
    c.globalCompositeOperation='lighter';c.lineWidth=1.4
    for(const {i,seeds,light:on} of light.arms){
      const steps:number[][]=[[],[],[],[]]
      for(let k=0;k+1<seeds.length;k++){
        const v=(on[k]+on[k+1])/2
        if(v>.03)steps[Math.min(3,Math.floor(v*4))].push(seeds[k],seeds[k+1])
      }
      if(steps.every(x=>!x.length))continue
      arms++
      c.strokeStyle=pal[i%pal.length]
      steps.forEach((list,j)=>{
        if(!list.length)return
        c.globalAlpha=.8*(j+.5)/4*flash
        c.beginPath()
        for(let q=0;q<list.length;q+=2){const [x,y]=at(list[q]),[u,v]=at(list[q+1]);c.moveTo(x,y);c.lineTo(u,v)}
        c.stroke()
      })
    }
    // Two voices that struck together: the light runs between them along their spirals.
    c.strokeStyle='#f3d9a0';c.lineWidth=1.5
    for(const {path,light:v} of light.meets){
      if(v<.02)continue
      c.globalAlpha=.55*v*flash
      c.beginPath()
      path.forEach((n,k)=>{const [x,y]=at(n);if(k)c.lineTo(x,y);else c.moveTo(x,y)})
      c.stroke()
    }
    // The bass's ring, out from the centre.
    c.strokeStyle='#e9d3a2';c.lineWidth=1
    for(const {r,light:v} of light.waves){
      if(v<.02||r<.02)continue
      c.globalAlpha=.22*v*flash;c.beginPath();c.arc(0,0,head*r,0,tau);c.stroke()
    }
    c.globalCompositeOperation='source-over'
  }
  // Seeds: one path per voice and brightness step.
  const paths=new Map<number,number[]>()
  for(let n=0;n<total;n++){
    if(!shown[n]||owner[n]<0)continue
    const key=owner[n]*5+Math.min(4,Math.floor(shown[n]*(light?Math.min(1,light.lit[n]):1)*5)),list=paths.get(key)
    if(list)list.push(n);else paths.set(key,[n])
  }
  for(const [key,list] of [...paths].sort((a,b)=>a[0]-b[0])){
    const i=Math.floor(key/5),step=(key%5+.5)/5,col=pal[i%pal.length]
    c.fillStyle=lanes[i].bass?pale(col,.3):col
    c.globalAlpha=Math.min(1,.62*step*between(seen(s,i,b),.3,1)*(1+.35*meet))
    c.beginPath()
    for(const n of list){const [x,y]=at(n),r=size(n);c.moveTo(x+r,y);c.arc(x,y,r,0,tau)}
    c.fill()
  }
  c.globalCompositeOperation='lighter'
  // Seed spirals: the seeds (and sockets) an arm or the bass's ring passes light up.
  if(light){
    const steps:number[][]=[[],[],[],[]]
    for(let n=0;n<total;n++)if(light.lift[n]>.08)steps[Math.min(3,Math.floor(light.lift[n]*4))].push(n)
    c.fillStyle='#fff4de'
    steps.forEach((list,j)=>{
      if(!list.length)return
      c.globalAlpha=.6*(j+.5)/4*flash
      c.beginPath()
      for(const n of list){const [x,y]=at(n),r=size(n)*(shown[n]?.62:.34);c.moveTo(x+r,y);c.arc(x,y,r,0,tau)}
      c.fill()
    })
    // Where two voices' spirals cross, the seed flares.
    for(const {at:n,light:v} of light.meets){
      if(v<.02)continue
      const [x,y]=at(n),halo=size(n)*6,g=c.createRadialGradient(x,y,0,x,y,halo)
      g.addColorStop(0,'#f3d9a0');g.addColorStop(1,'#f3d9a000')
      c.globalAlpha=.6*v*flash;c.fillStyle=g;c.beginPath();c.arc(x,y,halo,0,tau);c.fill()
    }
  }
  // The newest seeds glow, then settle.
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
  Object.assign(seedsDrawn,{seeds:total,placed:st.placed,glowing,arms,frames:seedsDrawn.frames+1,
    ms:typeof performance!=='undefined'?performance.now()-t0:0})
}
// Registered for the stage (registry.ts): the studio loads this module when a scene first shows Seeds.
// The glow follows the strikes the audio plays: kept is the same window of strikes Plate keeps.
stageViews.seeds={drawn:seedsDrawn,draw:(c,s,b,R,lanes,pal,flash,detail,kept,source)=>{
  const cache=plateRecent(s,b,kept as PlateCache|undefined,source)
  drawSeeds(c,s,b,R,lanes,pal,flash,cache.hits,detail)
  return cache
}}
