// Pins the strike times of each view and Note trigger as they are before any
// "View rhythm" trigger exists (docs/plans/views-and-rhythms.md, increment 2).
// Written once with `node scripts/view-rhythms-golden.mjs write`; the test
// tests/view-rhythms.test.mjs compares. Rewriting the fixture changes what
// saved scenes and discovery numbers must sound like: record why in REGRESSION.md.
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {presets} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {earlierScene} from '../tests/presets-0.10.mjs'
export const views=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples']
export const triggers=['Top','Geometry','Custom','Angle','Intersection']
const preset=name=>{
  const s=presets.find(p=>p.name===name)
  if(!s)throw Error('No built-in preset named '+name)
  return s
}
// Long Arc and Low Tide as they were before they opened fuller, two of today's built-in presets (the 0.10 copies are pinned in layout-crossings.json),
// plus Discovery v5 and v4 numbers. Repeating groups ignore view and trigger.
export function viewScenes(){
  return [
    ['Long Arc',earlierScene('Long Arc')],
    ['Sixfold',preset('Sixfold')],
    ['Low Tide',earlierScene('Low Tide')],
    ['Crossing Light',preset('Crossing Light')],
    ['v5/76',recallDiscovery(76,55,5)],
    ['v5/69739',recallDiscovery(69739,55,5)],
    ['v4/41207',recallDiscovery(41207,55,4)],
    ['v4/16',recallDiscovery(16,55,4)],
  ]
}
// Each scene as saved, then every view × trigger for individual voices.
export function viewKeys(){
  const out=[]
  for(const [name,s] of viewScenes()){
    out.push([name+'/as saved',s])
    if(s.ensemble)continue
    for(const view of views)for(const trigger of triggers)out.push([name+'/'+view+'/'+trigger,{...s,view,trigger}])
  }
  return out
}
// Two full cycles from the start (Long Arc glides its offsets over the first),
// ending at an odd fraction past them so no strike sits on the window's edge.
export const windowOf=s=>[0,cycleBeats(s)*2.137]
// Rounded to 6 places and sorted by beat then voice, so float noise between
// macOS and Linux and the order of tied strikes cannot change the fingerprint.
export function onsets(s){
  const [from,to]=windowOf(s)
  return crossings(s,from,to).map(c=>[c.i,+c.beat.toFixed(6)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
}
export const fingerprint=list=>({count:list.length,sha256:createHash('sha256').update(JSON.stringify(list)).digest('hex')})
if(process.argv[2]==='write'){
  const out={}
  for(const [name,s] of viewKeys()){
    const [,to]=windowOf(s),list=onsets(s)
    // Look both sides of the end: a strike just past it is as fragile as one just inside.
    if(crossings(s,to-1e-3,to+1e-3).some(c=>Math.abs(c.beat-to)<1e-6))throw Error(name+': a strike sits on the window edge; move the window')
    out[name]=fingerprint(list)
  }
  writeFileSync(new URL('../tests/fixtures/view-rhythms.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
  console.log(Object.keys(out).length)
}
