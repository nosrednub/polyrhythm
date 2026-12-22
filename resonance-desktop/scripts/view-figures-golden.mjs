// Pins the strike times of View rhythm (trigger 'View', docs/plans/views-and-rhythms.md,
// increment 3) on every view, with the default figures and a few dial settings.
// Written with `node scripts/view-figures-golden.mjs pin` (not "write": that word
// also rewrites view-rhythms.json, whose script this one imports);
// tests/view-figures.test.mjs compares. The pins of the older triggers stay in view-rhythms.json, unchanged.
import {writeFileSync} from 'node:fs'
import {crossings} from '../src/engine/rhythm.ts'
import {viewScenes,onsets,fingerprint,windowOf,views} from './view-rhythms-golden.mjs'
export const figures=[['bell 0',{bell:0}],['bell 60',{bell:60}],['bow 30',{bow:30}],['bow 80',{bow:80}]]
export function figureKeys(){
  const out=[]
  for(const [name,s] of viewScenes()){
    if(s.ensemble)continue
    for(const view of views)out.push([name+'/'+view+'/View',{...s,view,trigger:'View'}])
    for(const view of ['Pendulums','Strings'])for(const [label,figure] of figures)out.push([name+'/'+view+'/View '+label,{...s,view,trigger:'View',figure}])
  }
  return out
}
if(process.argv[2]==='pin'){
  const out={}
  for(const [name,s] of figureKeys()){
    const [,to]=windowOf(s)
    if(crossings(s,to-1e-3,to+1e-3).some(c=>Math.abs(c.beat-to)<1e-6))throw Error(name+': a strike sits on the window edge; move the window')
    out[name]=fingerprint(onsets(s))
  }
  writeFileSync(new URL('../tests/fixtures/view-figures.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
  console.log(Object.keys(out).length)
}
