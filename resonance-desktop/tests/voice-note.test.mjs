// The note a voice plays (docs/FEATURES.md, VOICE-NOTE): what Parts names is what sounds, and choosing
// another changes that voice alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets} from '../src/engine/score.ts'
import {strikePlan} from '../src/engine/audio.ts'
import {voiceNotes} from '../src/engine/layers.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'

test('Plays names what is heard, and each choice changes that voice alone to the note it names',()=>{
  const plain=[...presets,...[12,345,6789].flatMap(n=>[3,5,8].map(v=>recallDiscovery(n,50,v)))].filter(s=>!s.ensemble&&!s.conversation&&!s.harmonograph&&!s.piece)
  let changed=0
  for(const base of plain)for(const s of [base,{...base,transpose:-3}]){
    const heardAt=t=>t.layers.slice(0,t.count).map((_,i)=>strikePlan(t,i,0).midi),now=heardAt(s)
    for(let i=0;i<s.count;i+=Math.ceil(s.count/4)){
      const where=s.name+' voice '+(i+1),drum=s.layers[i].role==='Drum',{now:plays,choices}=voiceNotes(s,i)
      if(drum)continue
      assert.equal(plays,now[i],where)
      const set=!!s.melodyShape&&s.melodyShape!=='As composed'&&s.layers[i].role!=='Bass'
      assert.equal(choices.length>0,!set,where+': notes to choose')
      for(const c of [choices[0],choices.at(-1)].filter(Boolean)){
        const after=heardAt(validateScore(structuredClone({...s,layers:c.layers})))
        assert.deepEqual(after,now.map((n,j)=>j===i?c.to:n),where)
        changed++
      }
    }
  }
  assert.ok(changed>100,String(changed))
})
