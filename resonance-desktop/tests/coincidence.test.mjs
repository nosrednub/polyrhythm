import test from 'node:test'
import assert from 'node:assert/strict'
import {makeScore} from '../src/engine/score.ts'
import {phase,crossings,nextPartial,pathCircle} from '../src/engine/rhythm.ts'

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
