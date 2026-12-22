import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discovery} from '../src/engine/score.ts'

// Snapshot taken before the v2 generator existed. Old discovery numbers must
// recall exactly the same scene forever, so this fixture is never regenerated.
const v1=JSON.parse(readFileSync(new URL('./fixtures/discovery-v1.json',import.meta.url),'utf8'))

test('Discovery v1 numbers recall bit-for-bit identical scenes',()=>{
  for(const [seed,scene] of Object.entries(v1))
    assert.equal(JSON.stringify(discovery(Number(seed),55)),JSON.stringify(scene),'seed '+seed)
})
