// Captures crossing times and note() pitches before the Pitch layout and
// Melody shape settings existed. Both are written once; the tests compare.
import {createHash} from 'node:crypto'
import {writeFileSync,readFileSync} from 'node:fs'
import {note} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {crossings} from '../src/engine/rhythm.ts'
const views=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples']
const triggers=['Top','Geometry','Angle','Intersection','Custom']
// The built-in presets as they were when these goldens were written (0.10).
// Presets may be improved later; users' saved copies keep this data, so the
// goldens check the engine against the copies, not the current presets.
export const frozenPresets=JSON.parse(readFileSync(new URL('../tests/fixtures/presets-0.10.json',import.meta.url),'utf8'))
export function goldenScenes(){
  const base=frozenPresets.map(p=>[p.name,p])
  for(const seed of [0,7,31,402,1999,12345,40404,77777,99999,315])base.push(['v3/'+seed,recallDiscovery(seed,55,3)])
  for(const seed of [3,15316,60921])base.push(['v2/'+seed,recallDiscovery(seed,55,2)])
  for(const seed of [5,15316])base.push(['v1/'+seed,recallDiscovery(seed,55,1)])
  return base
}
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function crossingKeys(){
  const out=[]
  for(const [name,s] of goldenScenes()){
    if(s.ensemble){out.push([name,s]);continue}
    for(const view of views)for(const trigger of triggers)out.push([name+'/'+view+'/'+trigger,{...s,view,trigger}])
  }
  return out
}
export const timing=s=>[...crossings(s,0,64),...crossings(s,203.25,231.5)]
export function noteList(s){
  const n=s.ensemble?Math.min(60,s.ensemble.notes*s.ensemble.groups*s.ensemble.copies):s.count,list=[]
  for(let i=0;i<n;i++)for(let k=0;k<12;k++)for(const beat of [0,17.5,93.25,400,2222.5]){
    // Velocity is rounded to 8 places: Math.sin differs in the last bits between
    // macOS arm64 and Linux x64 CI, and randomAt amplifies it past 12 places.
    const h=note(s,i,k,beat);list.push([h.midi,+h.velocity.toFixed(8),h.gate,h.rogue])
  }
  return list
}
if(process.argv[2]==='write'){
  const cross={},notes={}
  for(const [name,s] of crossingKeys()){const l=timing(s);cross[name]={count:l.length,sha256:hash(l)}}
  for(const [name,s] of goldenScenes()){const l=noteList(s);notes[name]={count:l.length,sha256:hash(l)}}
  writeFileSync(new URL('../tests/fixtures/layout-crossings.json',import.meta.url),JSON.stringify(cross,null,1)+'\n')
  writeFileSync(new URL('../tests/fixtures/composed-notes.json',import.meta.url),JSON.stringify(notes,null,1)+'\n')
  console.log(Object.keys(cross).length,Object.keys(notes).length)
}
