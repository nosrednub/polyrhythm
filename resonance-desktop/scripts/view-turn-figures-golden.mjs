// Pins the strike times of View rhythm's once-a-turn figures (docs/plans/views-and-rhythms.md,
// increments 4 and 5): Gate tilt on Orbits, Wavefront on Ripples, Terraces on
// Cascade, Breath on Spokes and Knot on Lissajous, at the values choosing View
// rhythm writes and a few other dial settings. Written with
// `node scripts/view-turn-figures-golden.mjs pin`; tests/view-turn-figures.test.mjs
// compares. Bell and Bow keep their pins in view-figures.json, unchanged.
import {writeFileSync} from 'node:fs'
import {crossings,figureStart} from '../src/engine/rhythm.ts'
import {viewScenes,onsets,fingerprint,windowOf} from './view-rhythms-golden.mjs'
export const turnFigures=[['Orbits','tilt',[figureStart.tilt,15,90]],['Ripples','wave',[figureStart.wave,90]],
  ['Cascade','terraces',[figureStart.terraces,90]],['Spokes','breath',[figureStart.breath,30,180]],['Lissajous','knot',[2,3,4,5]]]
export function turnFigureKeys(){
  const out=[]
  for(const [name,s] of viewScenes()){
    if(s.ensemble)continue
    for(const [view,key,values] of turnFigures)for(const v of values)out.push([name+'/'+view+'/'+key+' '+v,{...s,view,trigger:'View',figure:{[key]:v}}])
  }
  return out
}
if(process.argv[2]==='pin'){
  const out={}
  for(const [name,s] of turnFigureKeys()){
    const [,to]=windowOf(s)
    if(crossings(s,to-1e-3,to+1e-3).some(c=>Math.abs(c.beat-to)<1e-6))throw Error(name+': a strike sits on the window edge; move the window')
    out[name]=fingerprint(onsets(s))
  }
  writeFileSync(new URL('../tests/fixtures/view-turn-figures.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
  console.log(Object.keys(out).length)
}
