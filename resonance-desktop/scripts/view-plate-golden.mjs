// Pins the strike times of the Plate view under every Note trigger, for the scenes
// view-rhythms.json pins on the older views and five Discovery v6 numbers (whose
// fixtures stay as they are: Plate is in no other view list). Plate keeps Orbits' timing:
// tests/plate.test.mjs also checks every pin against Orbits under the same trigger.
// Written with `node scripts/view-plate-golden.mjs pin`; tests/plate.test.mjs compares.
// Rewriting it changes what saved Plate scenes sound like: record why in REGRESSION.md.
import {writeFileSync} from 'node:fs'
import {crossings} from '../src/engine/rhythm.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {viewScenes,onsets,fingerprint,windowOf,triggers} from './view-rhythms-golden.mjs'
export const plateTriggers=[...triggers,'View']
export const plateV6=[1,11,123,4242,31337]
export function plateScenes(){
  return [...viewScenes(),...plateV6.map(n=>['v6/'+n,recallDiscovery(n,55,6)])].filter(([,s])=>!s.ensemble)
}
export function plateKeys(){
  const out=[]
  for(const [name,s] of plateScenes())for(const trigger of plateTriggers)out.push([name+'/Plate/'+trigger,{...s,view:'Plate',trigger}])
  return out
}
if(process.argv[2]==='pin'){
  const out={}
  for(const [name,s] of plateKeys()){
    const [,to]=windowOf(s)
    if(crossings(s,to-1e-3,to+1e-3).some(c=>Math.abs(c.beat-to)<1e-6))throw Error(name+': a strike sits on the window edge; move the window')
    out[name]=fingerprint(onsets(s))
  }
  writeFileSync(new URL('../tests/fixtures/view-plate.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
  console.log(Object.keys(out).length)
}
