// What each view and Note trigger strikes on today, before any "View rhythm"
// trigger (docs/plans/views-and-rhythms.md, increment 2). Saved scenes and
// discovery numbers must keep these strike times exactly.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {viewScenes,viewKeys,onsets,fingerprint,views,triggers} from '../scripts/view-rhythms-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-rhythms.json',import.meta.url),'utf8'))
const voiceScenes=viewScenes().filter(([,s])=>!s.ensemble)
const rotary=['Orbits','Lissajous','Ripples','Cascade'],swinging=['Pendulums','Strings']
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
// Strikes over the doc's measuring window, the second cycle (whole turns only).
const secondCycle=(s,view,trigger)=>{const c=cycleBeats(s);return crossings({...s,view,trigger},c,2*c)}
const key=list=>list.map(c=>c.i+'@'+c.beat.toFixed(6))

test('each view and trigger strikes exactly as pinned for presets and discovery numbers',()=>{
  const keys=viewKeys(),problems=[]
  assert.deepEqual(keys.map(([name])=>name).sort(),Object.keys(golden).sort(),
    'The scenes, views or triggers changed. Pin new ones with node scripts/view-rhythms-golden.mjs write; never drop a pinned one.')
  for(const [name,s] of keys){
    const got=fingerprint(onsets(s)),want=golden[name]
    if(!same(got,want))problems.push(name+' (scene/view/trigger): '+want.count+' strikes pinned, now '+got.count+(got.count===want.count?' at different times':''))
  }
  if(problems.length)assert.fail('Strike times moved; saved scenes and discovery numbers would sound different:\n  '+problems.join('\n  ')+
    '\nFix the engine. Only rewrite tests/fixtures/view-rhythms.json (node scripts/view-rhythms-golden.mjs write) for a deliberate engine or built-in preset change recorded in resonance-desktop/REGRESSION.md.')
})

test('under Play point the four rotary views strike identically, and Pendulums and Strings match each other at twice the rate',()=>{
  for(const [name,s] of voiceScenes){
    const list=Object.fromEntries(views.map(view=>[view,onsets({...s,view,trigger:'Top'})]))
    for(const view of rotary)assert.deepEqual(list[view],list.Orbits,name+': '+view+' should strike with Orbits under Play point')
    assert.deepEqual(list.Strings,list.Pendulums,name+': Strings should strike with Pendulums under Play point')
    // Swinging views strike at the centre on both passes: every rotary strike plus one half a turn later.
    const turn=Object.fromEntries(views.map(view=>[view,secondCycle(s,view,'Top')]))
    assert.equal(turn.Pendulums.length,2*turn.Orbits.length,name+': Pendulums should strike twice as often as Orbits over a cycle')
    const swing=new Set(key(turn.Pendulums))
    assert.ok(key(turn.Orbits).every(k=>swing.has(k)),name+': every Orbits strike should also be a Pendulums strike')
  }
})

test('under Follow geometry Orbits matches Ripples and Pendulums matches Strings unless a scene stores its own targets',()=>{
  for(const [name,s] of voiceScenes){
    const list=view=>onsets({...s,view,trigger:'Geometry'})
    if(s.targets){
      // Low Tide stores targets for Pendulums only, so Strings keeps its edges.
      assert.ok(!same(list('Strings'),list('Pendulums')),name+': stored Pendulums targets should not apply to Strings')
      continue
    }
    assert.deepEqual(list('Ripples'),list('Orbits'),name+': Ripples should strike with Orbits under Follow geometry')
    assert.deepEqual(list('Strings'),list('Pendulums'),name+': Strings should strike with Pendulums under Follow geometry')
  }
})

test('Long Arc strikes per cycle match the views plan table',()=>{
  const s=viewScenes().find(([name])=>name==='Long Arc')[1]
  const table={Orbits:[555,1110],Lissajous:[555,2220],Ripples:[555,1110],Cascade:[555,555],Pendulums:[1110,1110],Strings:[1110,1110]}
  for(const [view,[top,geometry]] of Object.entries(table)){
    assert.equal(secondCycle(s,view,'Top').length,top,'Long Arc '+view+' Play point')
    assert.equal(secondCycle(s,view,'Geometry').length,geometry,'Long Arc '+view+' Follow geometry')
  }
})

test('Repeating groups strike the same under every view, trigger and path',()=>{
  for(const [name,s] of viewScenes().filter(([,s])=>s.ensemble)){
    const base=onsets(s)
    assert.ok(base.length>0,name+' should strike')
    for(const view of views)for(const trigger of triggers)assert.deepEqual(onsets({...s,view,trigger}),base,name+' '+view+' '+trigger)
    for(const path of ['Circle','Polygon','Star','Petals','Pendulum'])assert.deepEqual(onsets({...s,ensemble:{...s.ensemble,path}}),base,name+' '+path)
  }
})
