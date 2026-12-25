// Softer high notes (soft.ts, Mixer.trigger): which strikes are softened, and by how much. How it sounds is measured by
// scripts/mixer.html (window.highs, and window.scene with soft) in a real browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {soften} from '../src/engine/soft.ts'
import {presets,note} from '../src/engine/score.ts'
import {artOrigin} from '../src/engine/art.ts'
import {fakeAudio} from './fake-audio.mjs'

const scene={...presets.find(p=>p.name==='Low Tide'),sound:'Felt',attack:8}
async function ready(t){
  const {created,clock}=fakeAudio(t),p=new Player(scene)
  await p.unlock()
  // What one strike sounding `midi` builds: its panner, its low-pass if any, and its attack in ms.
  const strike=midi=>{
    const from=created.length,at=clock.now+.2
    p.mixer.trigger(scene,0,0,at,0,scene,{...artOrigin,transpose:midi-note(scene,0,0,0,scene).midi})
    const made=created.slice(from),low=made.filter(n=>n.kind==='filter')
    assert.ok(low.length<2)
    return {pan:made.find(n=>n.kind==='pan'),low:low[0],sources:made.filter(n=>n.kind==='osc'||n.kind==='buffer'),
      attack:Math.round(1000*(made.find(n=>n.gain.ramps.length).gain.ramps[0][1]-at))}
  }
  return {p,strike}
}

test('Off builds nothing; on, only high strikes get a low-pass and a slower attack, from the next strike',async t=>{
  const {p,strike}=await ready(t),off=strike(96)
  assert.equal(off.low,undefined)
  assert.equal(off.attack,8)
  p.setSoft(soften('Softest'))
  const low=strike(80),high=strike(96)
  assert.equal(low.low,undefined)
  assert.equal(low.attack,8)
  assert.equal(low.pan.out[0],off.pan.out[0])
  assert.equal(high.pan.out[0],high.low)
  assert.equal(high.low.out[0],off.pan.out[0],'on to where it went before')
  assert.ok(high.attack>30&&high.attack<=40)
  for(const o of high.sources)o.onended()
  assert.ok(high.low.gone,'let go when the note ends')
  p.setSoft()
  assert.equal(strike(96).low,undefined)
})
test('higher notes are softened more, and Softest more than Soft',()=>{
  const ctx={sampleRate:48000,createBiquadFilter:()=>({frequency:{},Q:{}})}
  // What the low-pass leaves of the note's partial n.
  const left=(much,midi,n)=>1/Math.hypot(1,(n*440*2**((midi-69)/12)/soften(much)(ctx,midi).node.frequency.value)**2)
  for(const much of ['Soft','Softest']){
    for(let m=82;m<=96;m++){
      assert.ok(left(much,m,2)<left(much,m-1,2)+1e-9,much+' '+m)
      assert.ok(soften(much)(ctx,m).attack>soften(much)(ctx,m-1).attack)
    }
    assert.ok(left(much,84,1)>.97,'C6 itself keeps its level')
    assert.ok(left(much,108,1)>.6,'the very highest still sound')
  }
  for(let m=81;m<=108;m++)assert.ok(left('Softest',m,2)<left('Soft',m,2)&&soften('Softest')(ctx,m).attack>soften('Soft')(ctx,m).attack)
})
test('a player keeps the choice when its audio starts again, and Night keeps its longer attack',async t=>{
  const {p,strike}=await ready(t)
  p.setSoft(soften('Soft'))
  p.mixer=undefined
  await p.unlock()
  assert.ok(strike(96).low)
  p.mixer.night={attack:120,strum:0,cap:99}
  assert.equal(strike(96).attack,120)
})
