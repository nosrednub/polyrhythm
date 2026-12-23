// The built-in presets as shipped in 0.10, before the deliberate preset
// changes listed in REGRESSION.md. Users' saved copies keep exactly this
// data. Engine tests that use a preset only as a convenient fixture read it
// here, so improving a preset never weakens an engine check.
import {readFileSync} from 'node:fs'
export const frozen=JSON.parse(readFileSync(new URL('./fixtures/presets-0.10.json',import.meta.url),'utf8'))
export const frozenPreset=name=>{
  const s=frozen.find(p=>p.name===name)
  if(!s)throw Error('No 0.10 preset named '+name)
  return s
}
// Built-in scenes as they were before they opened fuller (REGRESSION.md, Fuller openings, and a new first scene), for the
// timing pins and checks written on them: saved copies of these keep playing exactly so.
const earlier=JSON.parse(readFileSync(new URL('./fixtures/earlier-scenes.json',import.meta.url),'utf8'))
export const earlierScene=name=>{
  const s=earlier.find(p=>p.name===name)
  if(!s)throw Error('No earlier scene named '+name)
  return s
}
