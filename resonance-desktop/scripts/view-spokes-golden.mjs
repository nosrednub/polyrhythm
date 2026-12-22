// Pins the strike times of the Spokes view under every Note trigger, for the
// scenes view-rhythms.json pins on the older views (whose fixtures stay as
// they are: Spokes is not in their view list). Written with
// `node scripts/view-spokes-golden.mjs pin`; tests/spokes.test.mjs compares.
// Rewriting it changes what saved Spokes scenes sound like: record why in REGRESSION.md.
import {writeFileSync} from 'node:fs'
import {crossings} from '../src/engine/rhythm.ts'
import {viewScenes,onsets,fingerprint,windowOf,triggers} from './view-rhythms-golden.mjs'
export const spokeTriggers=[...triggers,'View']
export function spokeKeys(){
  const out=[]
  for(const [name,s] of viewScenes()){
    if(s.ensemble)continue
    for(const trigger of spokeTriggers)out.push([name+'/Spokes/'+trigger,{...s,view:'Spokes',trigger}])
  }
  return out
}
if(process.argv[2]==='pin'){
  const out={}
  for(const [name,s] of spokeKeys()){
    const [,to]=windowOf(s)
    if(crossings(s,to-1e-3,to+1e-3).some(c=>Math.abs(c.beat-to)<1e-6))throw Error(name+': a strike sits on the window edge; move the window')
    out[name]=fingerprint(onsets(s))
  }
  writeFileSync(new URL('../tests/fixtures/view-spokes.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
  console.log(Object.keys(out).length)
}
