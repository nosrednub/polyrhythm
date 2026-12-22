import test from 'node:test'
import assert from 'node:assert/strict'
import {makeScore,presets} from '../src/engine/score.ts'
import {phase,crossings,nextPartial,pathCircle,reunionBeats,returnBeats,nextMeeting,armsReturn,cycleBeats,turns} from '../src/engine/rhythm.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

function scene(trigger,...counts){
  const s={...makeScore('Test'),trigger,count:counts.length,cycle:60}
  counts.forEach((n,i)=>s.layers[i].turns=n)
  return s
}
test('partial forecast lists all participating voices and skips full reunions',()=>{
  const s=scene('Top',6,9,12,5)
  assert.deepEqual(nextPartial(s,0),{beat:10,voices:[1,3]})
  assert.deepEqual(nextPartial(s,10),{beat:20,voices:[1,2,3]})
  assert.equal(nextPartial(s,51),null)
  s.layers[1].drift=1
  assert.equal(nextPartial(s,0),undefined)
  assert.equal(nextPartial(scene('Top',5,7,11),0),null)
})
test('overtakes play both participants, group meetings fire once per voice',()=>{
  const s=scene('Angle',2,4,6)
  const hits=crossings(s,0,60)
  assert.equal(hits.length,10)
  for(const b of [0,30])assert.deepEqual(hits.filter(h=>h.beat===b).map(h=>h.i),[0,1,2])
  assert.equal(crossings(scene('Angle',3,3),0,60).length,0)
  s.layers[0].muted=true
  s.layers[2].steps=[{rest:true}]
  assert.ok(crossings(s,0,60).every(h=>h.i===1))
})
test('path events occur at actual intersections with the next circle',()=>{
  const s=scene('Intersection',3,5,7,11)
  s.layers[0].phase=134
  const hits=crossings(s,0,60)
  assert.equal(hits.length,52)
  for(const {i,beat} of hits){
    const a=pathCircle(s,i),b=pathCircle(s,(i+1)%s.count)
    const angle=phase(s,i,beat)*2*Math.PI
    assert.ok(Math.abs(Math.hypot(a.x+a.radius*Math.sin(angle)-b.x,a.y-a.radius*Math.cos(angle)-b.y)-b.radius)<1e-8)
  }
})
for(const trigger of ['Intersection','Angle'])test(trigger+' events survive scheduler boundaries, offsets and swing',()=>{
  const s=scene(trigger,5,7,11,16)
  s.layers[1].phase=57;s.layers[3].drift=10;s.swing=29;s.grid=.25
  const expected=crossings(s,0,600)
  const actual=[]
  for(let j=0;j<12000;j++)actual.push(...crossings(s,j/20,(j+1)/20))
  const order=(a,b)=>a.i-b.i||a.beat-b.beat
  actual.sort(order);expected.sort(order)
  assert.equal(actual.length,expected.length)
  actual.forEach((h,j)=>{
    const ref=expected[j]
    assert.equal(h.i,ref.i)
    assert.equal(h.k,ref.k)
    assert.ok(Math.abs(h.beat-ref.beat)<1e-8)
  })
})

// Starting offsets (v5 bands as rotated or mirrored copies) are not free:
// the figure returns at B/gcd(turns) and pairs meet at exact beats.
function offsets(cycle,...voices){
  const s={...makeScore('Arms'),trigger:'Top',count:voices.length,cycle}
  voices.forEach(([n,degrees],i)=>Object.assign(s.layers[i],{turns:n,phase:degrees}))
  return s
}
const round=x=>x===undefined?null:+x.toFixed(6)
// Scan every strike-line crossing and every return to a voice's own arm.
function scan(s,b){
  const B=cycleBeats(s),full=returnBeats(s,b),end=(Math.floor(b/full+1e-9)+1)*full,at=new Map()
  const add=(beat,key)=>{if(beat>b+1e-7&&beat<end-1e-7){const k=beat.toFixed(6);at.set(k,[...at.get(k)??[],key])}}
  for(let i=0;i<s.count;i++){
    const t=turns(s,i),f=s.layers[i].phase/360
    for(let n=Math.ceil(b*t/B+f);(n-f)*B/t<end;n++)add((n-f)*B/t,'line')
    if(f)for(let n=Math.ceil(b*t/B);n*B/t<end;n++)add(n*B/t,'arm'+f)
  }
  const meets=[...at].filter(([,v])=>new Set(v).size<v.length).map(([k])=>+k).sort((x,y)=>x-y)
  return meets.length?meets[0]:null
}
test('rotated copies return as symmetric arms and meet at exact beats',()=>{
  // Three bands of 6 and 5 turns, 120° apart.
  const s=offsets(60,[6,0],[5,0],[6,120],[5,120],[6,240],[5,240])
  assert.equal(reunionBeats(s),null)
  assert.ok(armsReturn(s))
  assert.equal(returnBeats(s),60)
  assert.equal(returnBeats(s,61),60)
  // 6u and 5u+1/3 are whole at u=1/3; 6u and 5u+2/3 at u=2/3.
  assert.deepEqual(nextMeeting(s,0),{beat:20,voices:[1,4]})
  assert.deepEqual(nextMeeting(s,20),{beat:40,voices:[1,6]})
  assert.equal(nextMeeting(s,40),null)
  assert.deepEqual(nextMeeting(s,61),{beat:80,voices:[1,4]})
  for(const v of [1,4])assert.ok(Math.abs(phase(s,v-1,20)-2)<1e-9)
  // Swing, grid and humanize move strikes off the grid: still free.
  s.swing=20;s.grid=.25
  assert.ok(!armsReturn(s))
  assert.equal(returnBeats(s),null)
  assert.equal(nextMeeting(s,0),undefined)
  delete s.swing;delete s.grid;s.layers[2].humanize=30
  assert.equal(returnBeats(s),null)
})
test('mirrored copies meet the bass and a doubled band realigns at halves',()=>{
  // Bands at ±45° (±1/8 turn) and a bass of 8 turns at zero.
  const s=offsets(64,[4,315],[3,315],[4,45],[3,45],[8,0])
  assert.equal(returnBeats(s),64)
  // 8u and 3u+7/8 are whole at u=3/8; 8u and 3u+1/8 at u=5/8.
  assert.deepEqual(nextMeeting(s,0),{beat:24,voices:[2,5]})
  assert.deepEqual(nextMeeting(s,24),{beat:40,voices:[4,5]})
  assert.equal(nextMeeting(s,40),null)
  // Octaves: a band at zero and doubled bands at ±90° line up on their own
  // arms at the half cycle, and nothing meets before.
  const o=offsets(60,[3,0],[2,0],[6,90],[4,90],[6,270],[4,270])
  assert.equal(returnBeats(o),60)
  assert.deepEqual(nextMeeting(o,0),{beat:30,voices:[3,4,5,6]})
  assert.equal(nextMeeting(o,30),null)
  for(const x of [s,o])for(const b of [0,7.5,24,31,50])assert.equal(round(nextMeeting(x,b)?.beat),scan(x,b))
  // Drift is still free.
  s.layers[0].drift=5
  assert.equal(returnBeats(s),null)
  assert.equal(nextMeeting(s,0),undefined)
})
test('Discovery 76 counts down to its arms and its next meeting',()=>{
  const s=recallDiscovery(76,70,5)
  assert.ok(armsReturn(s))
  assert.equal(returnBeats(s,0)*60/s.bpm,1440)
  // The 96-turn voice strikes with the 24-turn bass every minute.
  assert.deepEqual(nextMeeting(s,0),{beat:20,voices:[2,7]})
  for(const seed of [76,69739,5])for(const f of [0,.13,.5,.77]){
    const d=recallDiscovery(seed,70,5),b=f*cycleBeats(d)
    assert.equal(round(nextMeeting(d,b)?.beat),scan(d,b),seed+' at '+b)
  }
})
test('scenes without starting offsets keep their alignment readouts',()=>{
  // Many Voices, One Breath starts its arms at offsets (many-voices-one-breath.test.mjs).
  const scenes=presets.filter(p=>p.settle||!p.layers.slice(0,p.count).some(l=>l.phase%360))
  for(const v of [1,2,3,4])for(let seed=0;seed<40;seed++)scenes.push(recallDiscovery(seed*2477%100000,70,v))
  for(const s of scenes){
    assert.ok(!armsReturn(s),s.name)
    if(s.ensemble)continue
    const B=cycleBeats(s)
    for(const b of [0,.37*B,B/2,1.4*B]){
      assert.equal(returnBeats(s,b),reunionBeats(s,b),s.name)
      assert.deepEqual(nextMeeting(s,b),nextPartial(s,b),s.name)
    }
  }
})
