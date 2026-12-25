// Which shape a click touches (visualizers/pick.ts, STAGE-PICK): a line against the glow around it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {standsOut} from '../src/visualizers/pick.ts'

const size=61,sheet=f=>Uint8ClampedArray.from({length:size*size},(_,i)=>f(i%size-30,Math.floor(i/size)-30))
test('a line stands out from the glow around it, and an even glow or an empty stage does not',()=>{
  assert.equal(standsOut(sheet(()=>0),size,4),0)
  assert.equal(standsOut(sheet(()=>120),size,20),0)
  assert.ok(standsOut(sheet((x,y)=>60-Math.hypot(x,y)*.5),size,20)<26)
  const line=sheet(x=>x===9?70:20)
  assert.ok(standsOut(line,size,12)>=26)
  assert.ok(standsOut(line,size,4)<26,'a line farther off is not under the click')
})
