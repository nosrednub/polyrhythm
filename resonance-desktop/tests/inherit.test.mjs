// Instrument is what Inherit plays (src/engine/inherit.ts). Review 2026-12-22 #3: the line under
// Instrument counts the parts that really play it, and Use as instrument (Sound designer) either
// sets every part to Inherit or only changes Instrument. Lanes are read by the Mixer's own rule.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets} from '../src/engine/score.ts'
import {instrumentUse,instrumentUseText,useAsInstrument} from '../src/engine/inherit.ts'
import {talkLayer} from '../src/engine/voice.ts'
import {penLayer} from '../src/engine/harmonograph.ts'
import {talkTicks} from '../src/engine/iris.ts'
import {penLanes} from '../src/engine/pendulum.ts'
import {layerGroups} from '../src/engine/stack.ts'

const scene=name=>structuredClone(presets.find(s=>s.name===name))
const ref='user:abc123'
// What each sounding lane plays, as audio.ts resolves it: Inherit is Instrument, except a Drum.
function lanes(s){
  const plays=l=>l.sound==='Inherit'?(l.role==='Drum'?'Sine':s.sound):l.sound
  if(s.conversation)return layerGroups(s).map(g=>({part:g.index,sound:plays(talkLayer(s,g.index))}))
  if(s.harmonograph)return Array.from({length:penLanes},(_,i)=>({part:i,sound:plays(penLayer(s,i))}))
  if(s.ensemble)return Array.from({length:s.ensemble.groups},(_,g)=>({part:g,sound:s.ensemble.groupLayers?.[g]?.sound??'Inherit'})).map(x=>({...x,sound:x.sound==='Inherit'?s.sound:x.sound}))
  return s.layers.slice(0,s.count).map((l,i)=>({part:i,sound:plays(l),drum:l.role==='Drum'}))
}

test('the line under Instrument counts the parts that really play it',()=>{
  assert.equal(instrumentUseText(scene('Low Tide')),'Plays in 6 of 10 voices.')
  assert.equal(instrumentUseText(scene('Sixfold')),'Plays in all 6 groups.')
  // Every Conversation part and every pen has its own sound; Ticks that inherit are a tock.
  for(const name of ['Between the Words','Pendulum Garden'])
    assert.equal(instrumentUseText(scene(name)),'No part plays this; each has its own sound. Change them in Every sound in this scene.',name)
  // It agrees with what the lanes play.
  for(const s of presets){
    const {plays}=instrumentUse(s),heard=lanes(s).filter(l=>l.sound===s.sound&&!l.drum)
    if(!s.conversation&&!s.harmonograph)assert.ok(heard.length>=plays,s.name)
  }
  const one={...scene('Low Tide'),count:1}
  one.layers[0]={...one.layers[0],sound:'Inherit'}
  assert.equal(instrumentUseText(one),'Plays in the only voice.')
})

test('Use as instrument: All parts makes every part play it, in every arrangement, as one patch',()=>{
  for(const name of ['Low Tide','Sixfold','Between the Words','Pendulum Garden','Tidal Loom']){
    const s=scene(name),patch=useAsInstrument(s,ref,true),after={...s,...patch}
    assert.equal(patch.sound,ref,name)
    for(const l of lanes(after)){
      // Drum voices and inheriting Ticks never play Instrument, and keep their own.
      if(l.drum||after.conversation&&l.part===talkTicks)continue
      assert.equal(l.sound,ref,name+' part '+l.part)
    }
    const use=instrumentUse(after)
    assert.equal(use.plays,use.of-(after.conversation?1:0)-after.layers.slice(0,after.count).filter(l=>!after.conversation&&!after.harmonograph&&!after.ensemble&&l.role==='Drum').length,name)
    // Nothing else of the arrangement moves.
    if(s.conversation){const {parts:_a,...a}=after.conversation,{parts:_b,...b}=s.conversation;assert.deepEqual(a,b)}
    if(s.harmonograph){const {parts:_a,...a}=after.harmonograph,{parts:_b,...b}=s.harmonograph;assert.deepEqual(a,b)}
    if(s.ensemble)for(const [g,l] of Object.entries(after.ensemble.groupLayers??{})){const {sound:_,...b}=s.ensemble.groupLayers[g];assert.deepEqual(l,b)}
  }
  // Ticks keep their tock: Inherit stays Inherit.
  const talk=scene('Between the Words'),after={...talk,...useAsInstrument(talk,ref,true)}
  assert.equal(after.conversation.parts[talkTicks].sound,undefined)
  assert.equal(after.conversation.parts[talkTicks].muted,true)
})

test('Use as instrument: Only parts set to Inherit changes Instrument alone',()=>{
  for(const name of ['Low Tide','Between the Words','Pendulum Garden']){
    const s=scene(name)
    assert.deepEqual(useAsInstrument(s,ref,false),{sound:ref},name)
  }
  const s=scene('Low Tide'),after={...s,...useAsInstrument(s,ref,false)},inheriting=s.layers.slice(0,s.count).filter(l=>l.sound==='Inherit'&&l.role!=='Drum').length
  assert.equal(lanes(after).filter(l=>l.sound===ref).length,inheriting)
})
