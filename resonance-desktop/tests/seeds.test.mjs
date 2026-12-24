// Seeds (an Individual-voices view): a sunflower head. The voices share one golden-angle spiral
// in lane order, each a run of as many seeds as it has turns a cycle, and each turn a voice
// drops its next seed where it plays; the head is whole at the reunion, then breathes out and
// starts again. Timing is Orbits' own (the Plate pins in fixtures/view-plate.json, which match
// Orbits, hold for Seeds too). Sunflower is its built-in piece (docs/compositions/sunflower.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,playbackBpm,playsStep} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {lookOf,validLook,applyLook,geometries,everyView} from '../src/engine/kits.ts'
import {validRandomRhythm} from '../src/engine/randomize.ts'
import {makeViews} from '../src/engine/create.ts'
import {seedLanes,seedRun,seedPoint,seedAngle,seedCap,seedHead,lanePoint,laneOrder,basePitch,voiceGroup} from '../src/visualizers/lanes.ts'
import {seedState,seedLattice,seedFade,drawSeeds,seedLight,seedArms,seedArm,seedFloor} from '../src/visualizers/seeds.ts'
import {plateHits} from '../src/visualizers/plate.ts'
import {withPoints} from '../src/engine/rhythm.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const seeds=s=>({...s,view:'Seeds'})
const sunflower=presets.find(p=>p.name==='Sunflower')
const scenes=()=>[presets[0],longArc,presets.find(p=>p.name==='Tidal Loom'),presets.find(p=>p.name==='Singing Sand'),sunflower,recallDiscovery(76,55,5),recallDiscovery(11,55,6),recallDiscovery(31337,55,6)]
// The strikes a voice has played in its current run of the cycle, as the audio plays them.
function struck(s,b){
  const out=new Map(),c=cycleBeats(s),from=Math.floor(b/c+1e-9)*c
  // A strike on the beat itself counts (the head shows the seed as it is struck).
  for(const x of crossings({...s,trigger:'Top'},from,b+1e-6))
    if(x.beat<=b+1e-7&&s.layers[x.i].volume>0&&(!s.layers[x.i].steps||playsStep(s,x.i,x.k)))out.set(x.i,(out.get(x.i)??0)+1)
  return out
}

test('Seeds strikes exactly as Orbits and Plate do under every Note trigger',()=>{
  let n=0
  for(const [name,s] of plateKeys()){
    assert.deepEqual(fingerprint(onsets({...s,view:'Seeds'})),golden[name],name.replace('/Plate/','/Seeds/'))
    n++
  }
  assert.ok(n>=60,String(n))
  // Notes and strikes do not read the view.
  const o=presets[0],p=seeds(o)
  for(let i=0;i<o.count;i++)assert.deepEqual(note(p,i,3,1),note(o,i,3,1))
})

test('Seeds lanes: one golden-angle spiral, the bass inside, then the melody rising with pitch, a seed a turn',()=>{
  // Vogel's model: seed n at n golden angles from the top, √(n + ½) spacings out.
  assert.ok(Math.abs(seedAngle*180/Math.PI-137.50776)<1e-4)
  const one={seedUnit:10}
  for(const n of [0,1,5,89]){
    const [x,y]=seedPoint(one,n)
    assert.ok(Math.abs(Math.hypot(x,y)-10*Math.sqrt(n+.5))<1e-9)
    assert.ok(Math.abs(Math.atan2(y,x)-(((n*seedAngle-Math.PI/2+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI))<1e-9)
  }
  for(const base of scenes()){
    for(const pitchLayout of [undefined,'High inside']){
      const s=seeds({...base,pitchLayout:pitchLayout??base.pitchLayout}),lanes=seedLanes(s,w,h,R),where=s.name+' '+(pitchLayout??'')
      assert.equal(lanes.length,s.count)
      // The runs tile the head without gaps or overlaps, a seed a turn, and fill it to its rim.
      const runs=lanes.map((l,i)=>({i,from:l.seedFrom,count:l.seedCount})).sort((a,b)=>a.from-b.from)
      runs.forEach((r,k)=>assert.equal(r.from,k?runs[k-1].from+runs[k-1].count:0,where))
      const total=runs.at(-1).from+runs.at(-1).count
      assert.ok(total<=seedCap,where)
      const all=lanes.reduce((a,l)=>a+l.seedTurns,0)
      lanes.forEach((l,i)=>{assert.equal(l.seedTurns,Math.max(1,turns(s,i)));if(all<=seedCap)assert.equal(l.seedCount,l.seedTurns,where);else assert.ok(l.seedCount>=1&&l.seedCount<=l.seedTurns,where)})
      assert.ok(Math.abs(lanes[0].seedUnit*Math.sqrt(total)-R*seedHead)<1e-9,where)
      // The bass sits innermost, then the melody in lane order (low notes inside with Low inside).
      const bass=lanes.filter(l=>l.bass),tune=lanes.filter(l=>!l.bass)
      assert.ok(bass.every(b=>tune.every(t=>b.seedFrom<t.seedFrom)),where)
      const melody=laneOrder(s,[...lanes.keys()].filter(i=>!lanes[i].bass))
      melody.forEach((i,k)=>assert.ok(!k||lanes[i].seedFrom>lanes[melody[k-1]].seedFrom,where))
      if(!pitchLayout||pitchLayout==='Low inside'){
        const groups=new Map()
        for(const i of melody)groups.set(voiceGroup(s,i),[...groups.get(voiceGroup(s,i))??[],i])
        for(const list of groups.values()){
          const placed=list.map(i=>({pitch:basePitch(s,i),from:lanes[i].seedFrom})).sort((a,b)=>a.pitch-b.pitch||a.from-b.from)
          placed.forEach((v,k)=>assert.ok(!k||v.from>placed[k-1].from,where+' '+JSON.stringify(placed)))
        }
      }
    }
    // Every strike is drawn on its own seed: turn k of a run is that run's seed k.
    const s=seeds(base),lanes=seedLanes(s,w,h,R),c=cycleBeats(s)
    for(const x of crossings({...s,trigger:'Top'},c,c*1.25).slice(0,300)){
      const l=lanes[x.i],p=phase(s,x.i,x.beat),N=l.seedTurns,k=Math.round(seedRun(l,p).u)
      assert.ok(k>=0&&k<N&&Math.abs(seedRun(l,p).u-k)<1e-6,s.name+' voice '+x.i)
      const [px,py]=lanePoint('Seeds',l,p,w,h,R),[sx,sy]=seedPoint(l,l.seedFrom+k*l.seedCount/N)
      assert.ok(Math.hypot(px-sx,py-sy)<1e-6*R,s.name+' voice '+x.i)
    }
  }
})

test('each strike drops one seed: the head shows the strikes so far this cycle, and is whole by the reunion',()=>{
  for(const base of [presets[0],presets.find(p=>p.name==='Tidal Loom'),sunflower,recallDiscovery(11,55,6)]){
    const s=seeds(base),lanes=seedLanes(s,w,h,R),c=cycleBeats(s)
    for(const f of [.03,.31,.62,.97,1.2,2.5]){
      const b=c*f,st=seedState(s,b,lanes),got=new Map()
      for(let n=0;n<st.total;n++)if(st.shown[n]===1&&!st.old[n])got.set(st.owner[n],(got.get(st.owner[n])??0)+1)
      // Past seedCap seeds a seed takes more than a turn: never more seeds than strikes.
      if(lanes.every(l=>l.seedCount===l.seedTurns))assert.deepEqual([...got].sort((a,b)=>a[0]-b[0]),[...struck(s,b)].sort((a,b)=>a[0]-b[0]),s.name+' at '+f)
      else for(const [i,n] of got)assert.ok(n<=struck(s,b).get(i),s.name+' at '+f)
    }
    // Just before the reunion every seed of a voice that plays every turn is shown.
    const full=seedState(s,c*(1-1e-4),lanes)
    if(!s.layers.some(l=>l.steps))assert.equal(full.placed,full.total,s.name)
  }
  // A silent voice (level 0) drops no seeds; its sockets stay empty.
  const hush=seeds({...presets[0],layers:presets[0].layers.map((l,i)=>i===2?{...l,volume:0}:l)}),lanes=seedLanes(hush,w,h,R)
  const st=seedState(hush,cycleBeats(hush)*.9,lanes)
  for(let n=lanes[2].seedFrom;n<lanes[2].seedFrom+lanes[2].seedCount;n++)assert.equal(st.shown[n],0)
  assert.ok(!st.glows.some(g=>g.i===2))
})

test('the head breathes at the reunion: the old head fades out as the new one starts, and blooms only when the voices meet',()=>{
  for(const base of [presets[0],sunflower,presets.find(p=>p.name==='Singing Sand'),recallDiscovery(31337,55,6)]){
    const s=seeds(base),lanes=seedLanes(s,w,h,R),c=cycleBeats(s),spb=playbackBpm(s)/60,fade=seedFade(s)
    const old=t=>{const st=seedState(s,c+t*spb,lanes);let sum=0;for(let n=0;n<st.total;n++)if(st.old[n])sum+=st.shown[n];return sum/st.total}
    // The first cycle has no old head; just after the reunion nearly all of it is there, then it fades.
    assert.equal([...seedState(s,c*.5,lanes).old].filter(Boolean).length,0,s.name)
    assert.ok(old(.05)>.8&&old(.05)>old(fade)&&old(fade)>old(3*fade),s.name+' '+[old(.05),old(fade),old(3*fade)])
    assert.ok(old(7*fade)<.01,s.name)
    // The voices meet at the reunion: a full bloom that fades; between meetings, none.
    const at=t=>seedState(s,c+t*spb,lanes).together
    assert.ok(at(.1)>.85&&at(.1)>at(1)&&at(1)>at(3),s.name+' '+[at(.1),at(1),at(3)])
    let quiet=0
    for(let j=1;j<20;j++)if(seedState(s,c*(.3+j*.02),lanes).together===0)quiet++
    assert.ok(quiet>=15,s.name+' '+quiet)
    // The newest seed glows as it is struck and settles.
    const x=crossings({...s,trigger:'Top'},c*.4,c*.5).find(x=>s.layers[x.i].volume>0&&(!s.layers[x.i].steps||playsStep(s,x.i,x.k)))
    const glow=t=>seedState(s,x.beat+t*spb,lanes).glows.find(g=>g.i===x.i)?.glow??0
    assert.ok(glow(.02)>glow(.8)&&glow(.8)>glow(2.5),s.name)
  }
  // The same beat gives the same head, however it is reached.
  const s=seeds(sunflower),lanes=seedLanes(s,w,h,R),c=cycleBeats(s),key=b=>{const st=seedState(s,b,lanes);return JSON.stringify([[...st.shown],[...st.old],st.glows,st.together])}
  const beats=[.07,.52,.9,1.01].map(f=>f*c),direct=beats.map(key)
  for(let j=0;j<30;j++)key(c*1.1*j/30)
  assert.deepEqual([3,1,0,2].map(j=>key(beats[j])),[3,1,0,2].map(j=>direct[j]))
})

test('a seed a turn under every Note trigger, and the glow follows the strikes the audio plays',()=>{
  for(const base of [presets[0],sunflower,presets.find(p=>p.name==='Crossing Light')]){
    for(const patch of [{trigger:'Top'},withPoints(base,2),{trigger:'Custom',markers:[25]},{trigger:'Angle'}]){
      const s=seeds({...base,...patch}),lanes=seedLanes(s,w,h,R),c=cycleBeats(s),spb=playbackBpm(s)/60,where=s.name+' '+JSON.stringify(patch)
      const hits=plateHits(s,0,2*c)
      // A seed a turn: the seeds shown are the turns begun this cycle, whatever the trigger.
      const b=c*.37,st=seedState(s,b,lanes,hits),plain=seedState({...s,trigger:'Top',markers:undefined},b,lanes)
      assert.deepEqual([...st.shown],[...plain.shown],where)
      // Just after each strike its voice's seed glows brightly; the glow never lights a voice
      // with no strike in the last four seconds.
      for(const x of hits.filter(x=>x.beat>c*.2).slice(0,12)){
        const at=seedState(s,x.beat+.05*spb,lanes,hits),g=at.glows.find(g=>g.i===x.i)
        assert.ok(g&&g.glow>.9*x.force*Math.exp(-.05/1.1)-1e-9,where+' voice '+x.i)
        const l=lanes[x.i],k=Math.floor(seedRun(l,phase(s,x.i,x.beat)).u+1e-9)
        assert.equal(g.index,l.seedFrom+Math.floor(Math.max(0,Math.min(l.seedTurns-1,k))*l.seedCount/l.seedTurns+1e-9),where)
        for(const q of at.glows)assert.ok(hits.some(y=>y.i===q.i&&y.beat<=x.beat+.05*spb+1e-9&&y.beat>x.beat+.05*spb-4*spb),where)
      }
    }
  }
})

test('Sunflower: a Seeds preset on every Fibonacci number from 3 to 89 and their Lucas cousins that meets the calm bar and saves as it is',()=>{
  const s=sunflower
  assert.ok(s,'the preset exists')
  // Appended after the older presets: just after Singing Sand (newer pieces follow it).
  assert.equal(presets.indexOf(s),presets.findIndex(p=>p.name==='Singing Sand')+1,'appended after the older presets')
  assert.equal(s.view,'Seeds')
  assert.equal(s.count,12)
  assert.equal(cycleBeats(s)*60/playbackBpm(s),240,'a 4-minute cycle')
  // The conductor and the breath, then Harp, Glass Bell and Celesta, the fastest lowest in each.
  assert.deepEqual(s.layers.slice(0,12).map(l=>l.turns),[3,5,21,13,8,47,29,18,11,89,55,34])
  assert.ok(s.layers[0].role==='Bass'&&s.layers[0].changesChord&&s.layers[1].role==='Bass')
  assert.deepEqual(s.layers.slice(2,12).map(l=>l.sound),['Harp','Harp','Harp',...Array(4).fill('Glass Bell'),'Celesta','Celesta','Celesta'])
  // Fibonacci numbers, and Lucas numbers between them: each run adds its last two, so neighbours are near the golden ratio.
  const sums=run=>run.every((n,k)=>k<2||n===run[k-1]+run[k-2]),has=n=>s.layers.slice(0,12).some(l=>l.turns===n)
  for(const run of [[3,5,8,13,21,34,55,89],[11,18,29,47]])assert.ok(sums(run)&&run.every(has))
  // The head: 333 seeds, every voice's notes rising from the centre to the rim, under every chord.
  const lanes=seedLanes(s,w,h,R),out=[...lanes.keys()].sort((a,b)=>lanes[a].seedFrom-lanes[b].seedFrom)
  assert.equal(lanes.reduce((a,l)=>a+l.seedCount,0),333)
  for(const f of [.01,.35,.7]){
    const midi=out.map(i=>note(s,i,1,cycleBeats(s)*f).midi)
    midi.forEach((m,k)=>assert.ok(!k||m>midi[k-1],f+' '+midi))
  }
  const r=analyze(s)
  assert.equal(r.score,100,JSON.stringify(r.flags))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
})

// Seed spirals (Visuals, seedSpirals): the head stays alive between reunions.
const fib=[1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584]
const leanOf=f=>Math.sin(f*seedAngle)>0?0:1
test('Seed spirals: each arm follows one family of Fibonacci spirals from the centre to the rim',()=>{
  // The families lean opposite ways: 1, 3, 8, 21, 55 one way; 2, 5, 13, 34, 89 the other.
  assert.deepEqual(fib.slice(0,10).map(leanOf),[0,1,0,1,0,1,0,1,0,1])
  for(const total of [14,228,1000,3000]){
    assert.equal(seedArms(total),seedArms(total),'kept per head size')
    const rho=n=>Math.sqrt((n+.5)/total)
    for(const n of [0,Math.floor(total/3),Math.floor(total*.7),total-1])for(const lean of [0,1]){
      const arm=seedArm(total,n,lean)
      assert.ok(arm.includes(n),total+' '+n)
      // Every step is outwards by a Fibonacci number of the arm's family, to a near neighbour.
      for(let k=1;k<arm.length;k++){
        const f=arm[k]-arm[k-1]
        assert.ok(fib.includes(f)&&leanOf(f)===lean,total+' '+n+' '+lean+': step '+f)
        const [x,y]=seedPoint({seedUnit:1},arm[k-1]),[u,v]=seedPoint({seedUnit:1},arm[k])
        assert.ok(Math.hypot(x-u,y-v)<2.9)
      }
      // A full head: the arm runs from near the centre to near the rim.
      if(total>=228)assert.ok(rho(arm[0])<.25&&rho(arm.at(-1))>.9,total+' '+n+' '+lean+' '+[rho(arm[0]),rho(arm.at(-1))])
    }
  }
})

test('Seed spirals: settled seeds dim and the newest are brightest, a growth front in every run, until the reunion lights the whole head',()=>{
  const s=sunflower,lanes=seedLanes(s,w,h,R),c=cycleBeats(s),spb=playbackBpm(s)/60
  assert.equal(s.seedSpirals,true,'Sunflower opts in')
  const mean=b=>{const st=seedState(s,b,lanes),{lit}=seedLight(s,lanes,st);let sum=0,n=0;for(let q=0;q<st.total;q++)if(st.shown[q]){sum+=lit[q];n++}return sum/n}
  for(const f of [.3,.62,.9]){
    const st=seedState(s,c*f,lanes),{lit}=seedLight(s,lanes,st)
    for(let q=0;q<st.total;q++)if(st.shown[q])assert.ok(lit[q]>=seedFloor-1e-6&&lit[q]<=1+1e-6)
    // In each voice's run the seeds brighten from its inner edge to its newest seed: the front.
    for(const l of lanes){
      const run=[];for(let q=l.seedFrom;q<l.seedFrom+l.seedCount;q++)if(st.shown[q]&&!st.old[q])run.push(lit[q])
      run.forEach((v,k)=>assert.ok(!k||v>=run[k-1]-1e-6,f+' '+run))
      if(run.length)assert.ok(Math.abs(run.at(-1)-1)<1e-6,'each run\'s newest seed is brightest until the next falls')
      if(run.length>3)assert.ok(run.at(-1)>run[0]+.2,f+' '+run)
    }
  }
  // Late in the cycle most of the head has settled; at the reunion all of it lights again.
  assert.ok(mean(c*.9)<.6,String(mean(c*.9)))
  assert.ok(mean(c+.1*spb)>.9,String(mean(c+.1*spb)))
  assert.ok(mean(c+6*spb)<mean(c+.1*spb))
})

test('Seed spirals: a strike lights its spiral from the struck seed outwards, the bass sends a ring, and two voices that meet light the way between them',()=>{
  const s=sunflower,lanes=seedLanes(s,w,h,R),c=cycleBeats(s),spb=playbackBpm(s)/60
  const at=(b,hits)=>{const st=seedState(s,b,lanes,hits);return {st,light:seedLight(s,lanes,st)}}
  // A melody strike between meetings.
  const melody=x=>!lanes[x.i].bass
  const x=crossings({...s,trigger:'Top'},c*.4,c*.45).find(melody)
  const arm=t=>at(x.beat+t*spb).light.arms.find(a=>a.i===x.i)
  const early=arm(.05),late=arm(1.5)
  assert.ok(early&&late,'the struck voice lights its arm')
  const k0=early.seeds.indexOf(at(x.beat+.05*spb).st.glows.find(g=>g.i===x.i).index)
  assert.ok(k0>=0&&early.light[k0]>.3,'bright at the struck seed')
  // The light travels: the far ends are dark just after the strike and lit a moment later.
  assert.equal(early.light[0],0);assert.equal(early.light.at(-1),0)
  assert.ok(late.light[0]>0||late.light.at(-1)>0)
  // Neighbouring runs lean opposite ways, from the centre out.
  const order=[...lanes.keys()].filter(i=>!lanes[i].bass).sort((a,b)=>lanes[a].seedFrom-lanes[b].seedFrom)
  for(const a of at(c*.4+.3*spb).light.arms){
    const lean=order.indexOf(a.i)%2
    for(let k=1;k<a.seeds.length;k++)assert.equal(leanOf(a.seeds[k]-a.seeds[k-1]),lean)
  }
  // The bass: a ring that travels out from the centre and fades.
  const b=crossings({...s,trigger:'Top'},c*.3,c*.5).find(x=>lanes[x.i].bass)
  const ring=t=>at(b.beat+t*spb).light.waves.find(w=>w.i===b.i)
  assert.ok(ring(.5).r<ring(2).r&&ring(.5).light>ring(2).light,'out from the centre')
  assert.equal(ring(4),undefined)
  // Halfway through, the 8-, 18- and 34-turn voices strike together: the light runs from one struck
  // seed to another through the seed where their spirals cross.
  const half=crossings({...s,trigger:'Top'},c*.5-1e-6,c*.5+1e-6).filter(melody).map(x=>s.layers[x.i].turns).sort((a,b)=>a-b)
  assert.deepEqual(half,[8,18,34])
  const then=at(c*.5+.3*spb),[meet]=then.light.meets
  assert.ok(meet&&meet.light>.3,'a meeting')
  const struckSeeds=then.st.glows.filter(g=>!lanes[g.i].bass&&g.age<1).map(g=>g.index).sort((a,b)=>a-b)
  assert.equal(struckSeeds.length,3)
  for(const m of then.light.meets)assert.ok([m.path[0],m.path.at(-1)].every(n=>struckSeeds.includes(n)))
  assert.ok(meet.path.includes(meet.at))
  // Only strikes on the same beat meet: over a whole cycle, the light runs between two voices
  // only after two struck together in the last three seconds, never on a near miss.
  const tune=crossings({...s,trigger:'Top'},c*.01,c*.99).filter(melody),shared=tune.filter((x,j)=>j&&x.beat-tune[j-1].beat<1e-6).map(x=>x.beat)
  for(const x of tune)if(at(x.beat+.05*spb).light.meets.length)assert.ok(shared.some(b=>x.beat>=b-1e-6&&x.beat<b+3*spb),String(x.beat/c))
  // Between meetings, none; at the reunion the whole head lights instead.
  assert.equal(at(c*.41+3.5*spb).light.meets.length,0)
  assert.equal(at(c+.1*spb).light.meets.length,0)
  // Under other Note triggers the arms follow the strikes the audio plays.
  const q={...s,...withPoints(s,2)},hits=plateHits(q,0,2*c),y=hits.find(h=>h.beat>c*.4&&melody(h))
  const st=seedState(q,y.beat+.05*spb,lanes,hits)
  assert.ok(seedLight(q,lanes,st).arms.some(a=>a.i===y.i))
  // The same beat gives the same light, however it is reached.
  const key=b=>JSON.stringify(seedLight(s,lanes,seedState(s,b,lanes)),(k,v)=>v instanceof Float32Array?[...v].map(x=>+x.toFixed(5)):v)
  const direct=key(c*.5+.3*spb)
  for(let j=0;j<10;j++)key(c*j/10)
  assert.equal(key(c*.5+.3*spb),direct)
})

test('Seed spirals off or absent draws exactly as before; on, Detail caps the arms and every frame is finite at 88 voices',()=>{
  assert.deepEqual([detailCaps.seedArms,detailCaps.seedMeets],[[10,10,5,2],[3,3,2,1]])
  const base=seeds({...sunflower,seedSpirals:undefined}),lanes=seedLanes(base,w,h,R),c=cycleBeats(base)
  for(const f of [.05,.5,.9,1.004]){
    const draw=s=>{const {ctx,calls}=recorder();drawSeeds(ctx,s,c*f,R,lanes,['#ffffff','#ff0000'],1);return JSON.stringify(calls)}
    assert.equal(draw({...base,seedSpirals:false}),draw(base),String(f))
    assert.notEqual(draw({...base,seedSpirals:true}),draw(base),String(f))
  }
  // Detail: at most 10, 10, 5 and 2 arms at once, and 3, 3, 2 and 1 meetings, up to 30 voices.
  for(const scene of [longArc,presets[0]]){
    const big=seeds({...scene,...withVoices(scene,88),seedSpirals:true}),lanes=seedLanes(big,w,h,R),c=cycleBeats(big)
    for(let d=0;d<4;d++)for(const f of [.21,.5,.77]){
      const st=seedState(big,c*f,lanes),light=seedLight(big,lanes,st,d)
      // At 88 voices, a third as many: past 30 voices fewer in proportion.
      assert.ok(light.arms.length<=Math.max(1,Math.round(detailCaps.seedArms[d]*30/88))&&light.meets.length<=Math.round(detailCaps.seedMeets[d]*30/88))
    }
    const calls=frame(big,c*.21)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+': finite drawing')
  }
})

test('Seed spirals is saved, validated and kept by Keep look',()=>{
  const s=seeds({...presets[0],seedSpirals:true})
  assert.equal(validateScore(structuredClone(s)).seedSpirals,true)
  for(const bad of ['yes',0,null])assert.throws(()=>validateScore({...structuredClone(s),seedSpirals:bad}))
  assert.ok(validLook(lookOf(s))&&!validLook({...lookOf(s),fields:{seedSpirals:1}}))
  assert.equal(applyLook(presets[1],lookOf(s)).seedSpirals,true)
  assert.equal('seedSpirals' in applyLook(s,lookOf(presets[1])),false)
})

// One frame through a recording canvas, as plate.test.mjs draws.
function recorder(){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  return {ctx,calls}
}
function frame(s,b){
  const {ctx,calls}=recorder()
  const canvas={width:w,height:h,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>b,recent:[],playing:true,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}

test('Seeds draws every seed and socket, holds at most 3000 seeds, and every frame is finite at 88 voices',()=>{
  assert.deepEqual([detailCaps.seedLines,detailCaps.seedSockets],[[true,true,false,false],[true,true,true,false]])
  // Each socket and seed is one arc; each glowing seed adds a halo and a core (Seed spirals off).
  const s=seeds({...sunflower,seedSpirals:undefined}),lanes=seedLanes(s,w,h,R),b=cycleBeats(s)*.43,st=seedState(s,b,lanes)
  const {ctx,calls}=recorder()
  drawSeeds(ctx,s,b,R,lanes,['#ffffff','#ff0000'],1)
  const lit=st.glows.filter(g=>g.glow>=.01).length
  assert.equal(calls.filter(c=>c.key==='arc').length,333+2+2*lit+(st.together>.01?1:0))
  // Detail Light draws the seeds, never the sockets or the lattice.
  const light=recorder(),shownSeeds=[...st.shown].filter(v=>v>0).length
  drawSeeds(light.ctx,s,b,R,lanes,['#ffffff','#ff0000'],1,undefined,3)
  assert.equal(light.calls.filter(c=>c.key==='arc').length,shownSeeds+2+2*lit+(st.together>.01?1:0))
  assert.equal(light.calls.filter(c=>c.key==='lineTo').length,0)
  assert.ok(calls.filter(c=>c.key==='lineTo').length>0)
  // The lattice joins each seed to its two nearest neighbours a Fibonacci number back.
  const pairs=seedLattice(228)
  assert.equal(pairs.length,2*(2*227-1))
  for(let q=0;q<pairs.length;q+=2){const d=pairs[q+1]-pairs[q];assert.ok([1,2,3,5,8,13,21,34,55,89,144].includes(d)&&pairs[q]>=0)}
  assert.equal(seedLattice(228),pairs)
  for(const base of [presets[0],longArc,recallDiscovery(76,55,5)]){
    const big=seeds({...base,...withVoices(base,88)}),lanes=seedLanes(big,w,h,R)
    assert.ok(lanes.reduce((a,l)=>a+l.seedCount,0)<=seedCap,big.name)
    assert.ok(lanes.every(l=>l.seedCount>=1),big.name)
    const calls=frame(big,cycleBeats(big)*.21)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+': finite drawing')
  }
})

test('Seeds is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly',()=>{
  assert.ok(!geometries.includes('Seeds')&&everyView.includes('Seeds')&&!makeViews.includes('Seeds'))
  const s=seeds(recallDiscovery(76,55,5))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Seed'}))
  assert.ok(validRandomRhythm({view:'Seeds',bpm:60,cycle:64,turns:[3,5,8],phases:[0,0,0]}))
  const look=lookOf(s)
  assert.ok(validLook(look))
  for(const [version,make] of [[5,(n,o)=>discoveryV5(n,55,o)],[6,(n,o)=>discoveryV6(n,55,o)]]){
    for(const request of [{look},{keepRhythmFrom:s}]){
      const kept=make(4242,request)
      assert.equal(kept.view,'Seeds','v'+version)
      const stored=JSON.parse(JSON.stringify(kept))
      assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept),'v'+version)
      assert.equal(JSON.stringify(recallDiscovery(4242,55,version,stored.discoveryOptions)),JSON.stringify(kept),'v'+version)
    }
  }
})
