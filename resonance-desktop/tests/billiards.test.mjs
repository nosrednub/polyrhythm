// Billiards (docs/compositions/billiards.md): each voice a ball on its own table. Under Play point
// it strikes as Orbits does; under View rhythm its Slope p:q strikes every cushion, p against q.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,figureReturn,heardMeeting,phase,returnLead,slopeFamilies,slopeOf,traversePlaces,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,chordWindow} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {geometries,everyView} from '../src/engine/kits.ts'
import {makeViews} from '../src/engine/create.ts'
import {laneLocal} from '../src/visualizers/lanes.ts'
import {billiardsLanes,greatBall,billiardsOuter,billiardsDrawn,drawBilliards} from '../src/visualizers/billiards.ts'
import {plateHits} from '../src/visualizers/plate.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {earlierScene} from './presets-0.10.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const corner=presets.find(p=>p.name==='Corner to Corner'),carom=presets.find(p=>p.name==='Carom')
const [w,h]=[1200,800],R=h*.436,r6=x=>+x.toFixed(6)
const plain=s=>({...s,layers:s.layers.map(({steps:_,...l})=>l)})
const sloped=(s,slope)=>({...plain(s),view:'Billiards',trigger:'View',figure:{slope}})
const melody=(s,i)=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
const scenes=[corner,carom,earlierScene('Low Tide'),recallDiscovery(69739,55,5)]
// How far a strike is drawn from the nearest cushion of its table, as a share of the table.
function gap(s,lanes,x){
  const l=lanes[x.i],[a,b]=laneLocal('Billiards',l,phase(s,x.i,x.beat),w,h,R)
  // The Great table stands upright: a landing is on one of its four rails.
  if(l.great)return Math.min(Math.abs(Math.abs(a)-l.great[0]),Math.abs(Math.abs(b)-l.great[1]))/l.r
  return Math.abs(Math.abs(a)+Math.abs(b)-l.r)/l.r
}

test('Billiards strikes exactly as Orbits until a Slope is chosen, and every strike is drawn on a cushion',()=>{
  for(const [name,s] of plateKeys())assert.deepEqual(fingerprint(onsets({...s,view:'Billiards'})),golden[name],name)
  const top={...plain(longArc),view:'Billiards',trigger:'Top'}
  assert.deepEqual(onsets({...top,trigger:'View',figure:{}}),onsets(top))
  assert.deepEqual(onsets({...top,figure:{slope:7}}),onsets(top),'Slope waits for View rhythm')
  for(const s of [top,...scenes.flatMap(s=>Object.keys(slopeFamilies).map(n=>sloped(s,+n)))]){
    const lanes=billiardsLanes(s,w,h,R),C=cycleBeats(s)
    for(const x of crossings(s,C,C*1.2))assert.ok(gap(s,lanes,x)<1e-6,s.name+' voice '+x.i)
    // Low notes inside, the bass innermost, no table past the stage.
    assert.ok(lanes.every(l=>l.great||l.r>0&&l.r<=R*billiardsOuter+1e-9))
    assert.ok(lanes.every(l=>!l.bass||l.great||lanes.every(m=>m.bass||l.r<m.r)))
  }
})

test('Slope: every cushion once, p against q, as many strikes as turns, also with quantize, swing and Glide',()=>{
  assert.deepEqual(traversePlaces(2,3).map(r6),[0,1.333333,2,2.666667])
  for(const [sum,list] of Object.entries(slopeFamilies))for(const [p,q] of list){
    assert.equal(p+q,+sum)
    // Even steps of both, and the corner once.
    const N=p+q-1,want=[...new Set([p,q].flatMap(n=>Array.from({length:n},(_,j)=>r6(j*N/n))))].sort((a,b)=>a-b)
    assert.deepEqual(traversePlaces(p,q).map(r6),want)
    assert.equal(want.length,N)
  }
  for(const base of scenes)for(const n of Object.keys(slopeFamilies)){
    const s=sloped(base,+n),N=n-1,C=cycleBeats(s)
    for(const x of crossings(s,C*.137,C*1.137)){
      const p=phase(s,x.i,x.beat),at=melody(s,x.i)?traversePlaces(...slopeOf(s,x.i)):[0],turn=melody(s,x.i)?N:1
      const u=(p%turn+turn)%turn
      assert.ok(at.some(v=>Math.min(Math.abs(u-v),turn-Math.abs(u-v))<1e-6),s.name+' '+n+' voice '+x.i+' at '+u)
      assert.equal(x.k,Math.floor(p+1e-6))
    }
    // Pitch layout is drawing only.
    assert.deepEqual(onsets({...s,pitchLayout:'High inside'}),onsets({...s,pitchLayout:'Low inside'}))
    // Whole traverses: exactly the plain gate's count, whatever moves the strikes.
    for(const extra of [{},{grid:.25},{grid:.5,swing:30},{settle:true}]){
      const x={...s,...extra},list=crossings(x,C-1e-6,(1+N)*C-1e-6)
      for(let i=0;i<x.count;i++)assert.equal(list.filter(y=>y.i===i).length,N*turns(x,i),s.name+' '+n+' '+JSON.stringify(extra)+' voice '+i)
    }
  }
  // Quantize moves nearly every strike onto the grid (a close neighbour may hold one back).
  const list=crossings({...sloped(corner,5),grid:.25},0,cycleBeats(corner))
  assert.ok(list.filter(x=>Math.abs(x.beat*4-Math.round(x.beat*4))<1e-6).length>.9*list.length)
})

test('Slope returns exactly when every ball is home, and the readouts count to strikes',()=>{
  const listed=(s,from,to)=>crossings(s,from-1e-6,to-1e-6).map(x=>[x.i,r6(x.beat-from)+0]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
  for(const base of scenes.map(s=>({...s,settle:undefined,layers:s.layers.map(l=>({...l,phase:0}))})))for(const n of Object.keys(slopeFamilies)){
    const s=sloped(base,+n),P=figureReturn(s),lanes=billiardsLanes(s,w,h,R)
    assert.deepEqual(listed(s,P,P*1.5),listed(s,0,P*.5),s.name+' '+n)
    for(let i=0;i<s.count;i++)if(melody(s,i)){
      const [x,y]=laneLocal('Billiards',lanes[i],phase(s,i,P),w,h,R)
      assert.ok(Math.abs(x)<1e-6*R&&Math.abs(y+lanes[i].r)<1e-6*R,s.name+' '+n+' voice '+i+' is home')
    }
    const struck=b=>crossings(s,b-1e-6,b+1e-6).length>0
    assert.ok(struck(P+returnLead(s)))
    for(let k=0,b=.2*cycleBeats(s);k<8;k++){const m=heardMeeting(s,b);if(!m)break;assert.ok(m.beat>b&&struck(m.beat));b=m.beat+1e-6}
  }
})

test('Corner to Corner and Carom: calm, bass-led, home once a cycle, and saved as they are',()=>{
  for(const [s,runs] of [[corner,[6,12,80,72,64,56,48,40,32,24,16,8]],[carom,[4,12,108,96,72,60,48,36,24,12]]]){
    const C=cycleBeats(s),r=analyze(s)
    assert.deepEqual(s.layers.slice(0,s.count).map(l=>l.turns),runs)
    assert.equal(figureReturn(s),C)
    assert.equal(r.score,100,s.name+' '+JSON.stringify(r.flags))
    assert.ok(s.layers[0].role==='Bass'&&s.layers[0].changesChord)
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
    for(const f of [.01,.3,.5,.7,.9]){
      const midi=Array.from({length:s.count},(_,i)=>note(s,i,1,C*f).midi)
      assert.ok(midi.every((m,k)=>!k||m>midi[k-1]),s.name+' '+midi)
    }
    // Every ball, the bass too, is in the top corner at the reunion.
    for(const [i,l] of billiardsLanes(s,w,h,R).entries()){
      const [x,y]=laneLocal('Billiards',l,phase(s,i,C),w,h,R)
      assert.ok(l.great?Math.hypot(x+l.great[0],y+l.great[1])<1e-6*R:Math.abs(y+l.r)<1e-6*R)
    }
  }
  // Corner to Corner: all ten balls meet a cushion together with every chord.
  for(let k=0;k<6;k++)assert.equal(crossings(corner,k*20-1e-6,k*20+1e-6).length,corner.count)
})

test('Great table: the chord leader rolls round the whole stage and lands as each chord changes; the rest is as before',()=>{
  for(const [W,H] of [[1300,800],[390,700]]){
    const r=Math.min(W,H)*.4,lanes=billiardsLanes(corner,W,H,r),i=greatBall(corner),l=lanes[i],plain=billiardsLanes({...corner,greatTable:undefined},W,H,r)
    assert.equal(i,0);assert.ok(corner.layers[i].changesChord)
    assert.ok(l.great[0]>W*.38&&l.great[0]<W/2&&l.great[1]>H*.36&&l.great[1]<H/2,'as large as the stage, inside it')
    assert.deepEqual(lanes.map(v=>v.great?0:v.r).slice(2),plain.map(v=>v.r).slice(2),'the ten balls keep their tables')
    // Six landings a cycle, each at a change of chord, on a rail; the far corner at halfway.
    const C=cycleBeats(corner);let at=0
    for(let k=0;k<6;k++){
      const change=chordWindow(corner,at).end;at=change
      const [x,y]=laneLocal('Billiards',l,phase(corner,i,change),W,H,r),side=Math.abs(Math.abs(x)-l.great[0])<1e-6*W,end=Math.abs(Math.abs(y)-l.great[1])<1e-6*H
      assert.ok(side||end);assert.equal(side&&end,k===2||k===5)
      if(k===2)assert.ok(x>0&&y>0)
    }
    assert.ok(Math.abs(at-C)<1e-6)
  }
  // Without a bass voice, or off, nothing changes; the sound never does.
  assert.equal(greatBall({...corner,greatTable:undefined}),-1)
  assert.equal(greatBall({...corner,layers:corner.layers.map(l=>({...l,role:'Melody'}))}),-1)
  assert.deepEqual(onsets({...corner,greatTable:undefined}),onsets(corner))
  assert.throws(()=>validateScore({...corner,greatTable:'yes'}))
  assert.equal(validateScore({...carom,greatTable:true}).greatTable,true)
})

test('Billiards draws at 88 voices, is validated, and is never drawn by Randomize, Discovery or New scene',()=>{
  assert.ok(everyView.includes('Billiards')&&!geometries.includes('Billiards')&&!makeViews.includes('Billiards'))
  for(const n of Object.keys(slopeFamilies))assert.equal(validateScore(sloped(corner,+n)).figure.slope,+n)
  for(const slope of [4,6,6.5,10,'5'])assert.throws(()=>validateScore(sloped(corner,slope)),String(slope))
  for(const base of [longArc,corner]){
    const s=sloped({...base,...withVoices(base,88)},9),b=cycleBeats(s)*.21,lanes=billiardsLanes(s,w,h,R),args=[]
    const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{args.push(...a);return {addColorStop(){}}},set:(o,k,v)=>{o[k]=v;return true}})
    drawBilliards(c,s,b,R,lanes,['#ffffff','#ff0000'],1,plateHits(s,b-10,b),0)
    assert.ok(args.length>1000&&args.every(a=>typeof a!=='number'||Number.isFinite(a)))
    assert.ok(billiardsDrawn.tables>=s.count-2&&billiardsDrawn.glows>0)
  }
})
