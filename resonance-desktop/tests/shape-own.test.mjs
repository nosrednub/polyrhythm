// Per-shape sound and mix (art.ts ArtLayer.own, pan, send): a shape picked in Layers shows its
// Music and Mix settings, each following the scene unless the shape keeps its own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {artOrigin,duplicateArt,artClock,shareMusic,editShape,resetShape,shapeSetting,shapeOwnKeys} from '../src/engine/art.ts'
import {presets,tidalLoom} from '../src/engine/score.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {Player} from '../src/engine/audio.ts'

const longArc=presets.find(s=>s.name==='Long Arc')
function stacked(base,edit=c=>c,art={}){
  const copy={...duplicateArt(base,artOrigin),...art}
  copy.content=edit(copy.content)
  return {...base,stack:[artOrigin,copy]}
}
const shape=s=>s.stack[1]

test('a shape follows the scene until it keeps its own setting, and Reset follows the scene again',()=>{
  const s=stacked(longArc)
  assert.equal(shape(s).own,undefined)
  for(const key of ['sound','attack','release','mode'])assert.equal(shapeSetting(s,shape(s),key),'scene')
  // The scene's Instrument now reaches a shape that plays the scene's instrument.
  const pad=shareMusic(s,{sound:'Pad',attack:120})
  assert.deepEqual([shape(pad).content.sound,shape(pad).content.attack],['Pad',120])
  assert.equal(shape(pad).own,undefined,'nothing kept, nothing written')
  // An edit to the shape makes that setting its own; the scene no longer reaches it.
  const own=editShape(pad,1,{attack:600,sound:'Marimba'})
  assert.deepEqual(shape(own).own,['sound','attack'])
  assert.equal(shapeSetting(own,shape(own),'attack'),'own')
  const later=shareMusic(own,{attack:40,release:5000,sound:'Felt'})
  assert.deepEqual([shape(later).content.attack,shape(later).content.sound,shape(later).content.release],[600,'Marimba',5000])
  // Reaching the shape's value from the scene never makes it follow again.
  const same=shareMusic(later,{attack:600}),after=shareMusic(same,{attack:30})
  assert.equal(shape(after).content.attack,600)
  // Reset: the scene's values, and the list goes when it is empty.
  const reset=resetShape(after,1,['attack'])
  assert.deepEqual([shape(reset).content.attack,shape(reset).own],[30,['sound']])
  const clear=resetShape(reset,1,['sound'])
  assert.equal(shape(clear).content.sound,'Felt')
  assert.ok(!('own' in shape(clear)))
  // Edits that leave a Music value as it was mark nothing (a wholesale patch from Rhythm).
  assert.ok(!('own' in shape(editShape(clear,1,{...shape(clear).content,chaos:30}))))
  // The main layer is the scene: it never keeps anything.
  assert.equal(editShape(clear,0,{attack:9}).stack[0],clear.stack[0])
  assert.deepEqual(shapeOwnKeys(clear,artOrigin),[])
})

test('older scenes: a different instrument stays the shape’s own, other differences follow the next scene edit',()=>{
  const old=stacked({...tidalLoom,attack:8},c=>({...c,attack:300,sound:'Marimba'}))
  assert.equal(shapeSetting(old,shape(old),'sound'),'own')
  assert.equal(shapeSetting(old,shape(old),'attack'),'differs')
  assert.deepEqual(shapeOwnKeys(old,shape(old)),['sound'])
  // Untouched, it sounds exactly as saved.
  assert.equal(artClock(old,shape(old)).score.attack,300)
  const s=shareMusic(old,{attack:40,sound:'Pad'})
  assert.deepEqual([shape(s).content.attack,shape(s).content.sound,shape(s).own],[40,'Marimba',['sound']])
  // A scene edit that touches no Music setting writes nothing.
  assert.equal(shareMusic(old,{space:10}).stack,old.stack)
})

test('own, pan and send are checked, survive backups, links and duplicates, and are refused on the main layer',()=>{
  const s=editShape(stacked(longArc,c=>c,{pan:-40,send:150,transpose:12}),1,{release:9000})
  assert.deepEqual(validateScore(structuredClone(s)),s)
  const back=parseBackup(JSON.stringify({format:'resonance-v1',favorites:[s],recent:[],saved:[],current:s}))
  assert.deepEqual(back.current.stack[1],s.stack[1])
  const link=unpackScene(packScene(s),s.volume)
  assert.deepEqual([link.stack[1].own,link.stack[1].pan,link.stack[1].send,link.stack[1].content.release],[['release'],-40,150,9000])
  const copy=duplicateArt(s,s.stack[1])
  assert.deepEqual([copy.own,copy.pan,copy.send],[['release'],-40,150])
  const bad=(patch,id=1)=>{const v=structuredClone(s);Object.assign(v.stack[id],patch);return ()=>validateScore(v)}
  for(const patch of [{pan:101},{send:-1},{send:201},{own:[]},{own:['space']},{own:['attack','attack']},{own:'attack'}])assert.throws(bad(patch),JSON.stringify(patch))
  for(const patch of [{pan:10},{send:50},{own:['attack']}])assert.throws(bad(patch,0),JSON.stringify(patch))
})

// The strikes the player sends to the mixer over a few seconds, by layer.
function strikes(s,seconds=12){
  const player=new Player(s),ctx={currentTime:0},out=[]
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(score,i,k,t,b,master,art)=>out.push({id:art.id,score,art})}
  for(let n=0;n<seconds*20;n++){ctx.currentTime=n/20;player.tick()}
  return out
}
test('an overridden shape sounds overridden: its own instrument and envelope reach its strikes, the scene’s reach the rest',()=>{
  const s=shareMusic(editShape(stacked(longArc),1,{sound:'Marimba',attack:600}),{sound:'Pad',release:5000})
  const heard=strikes(s)
  const main=heard.filter(h=>!h.id),own=heard.filter(h=>h.id===1)
  assert.ok(main.length&&own.length)
  for(const h of own)assert.deepEqual([h.score.sound,h.score.attack,h.score.release],['Marimba',600,5000])
  for(const h of main)assert.deepEqual([h.score.sound,h.score.release],['Pad',5000])
  // After Reset the shape plays the scene's instrument and envelope.
  for(const h of strikes(resetShape(s,1,['sound','attack'])).filter(h=>h.id===1))
    assert.deepEqual([h.score.sound,h.score.attack],['Pad',s.attack])
})

// A mixer on a fake AudioContext that records each node's connections.
async function mixer(t,score){
  const param=()=>({value:0,events:[],calls:[],setTargetAtTime(...a){this.events.push(a)},cancelScheduledValues(){},setValueAtTime(){},
    linearRampToValueAtTime(v){this.calls.push(['ramp',v])},exponentialRampToValueAtTime(){},setValueCurveAtTime(){this.calls.push(['curve'])}})
  const nodes=[]
  const node=kind=>()=>{const n={kind,out:[],connect(m){n.out.push(m);return m},disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:{value:0},threshold:{},ratio:{},attack:{},release:{},offset:param(),start(){},stop(){}};nodes.push(n);return n}
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    currentTime=0;state='running';sampleRate=48000
    createGain=node('gain');createConvolver=node('convolver');createDelay=node('delay');createBiquadFilter=node('filter');createWaveShaper=node('shaper')
    createDynamicsCompressor=node('compressor');createOscillator=node('oscillator');createStereoPanner=node('panner');createConstantSource=node('constant')
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  const p=new Player(score)
  await p.unlock()
  return {p,m:p.mixer,nodes}
}
test('a shape’s pan moves its voices and its effects send splits its notes between dry and wet',async t=>{
  const plain=stacked(longArc)
  const {m,nodes}=await mixer(t,plain)
  const before=nodes.length
  const strike=(art,i=0)=>{
    const from=nodes.length
    m.trigger(art.content??plain,i,0,1,0,plain,art)
    return nodes.slice(from).find(n=>n.kind==='panner')
  }
  // No pan or send: the voice's own pan, straight into the notes bus, and no new buses.
  const own=strike(shape(plain),1)
  assert.equal(own.pan.value,shape(plain).content.layers[1].pan/100)
  assert.deepEqual(own.out,[m.notes])
  assert.equal(m.sendFx,undefined)
  assert.ok(nodes.length-before<40)
  // Pan adds to every voice's pan and stays within the field.
  const left={...shape(plain),pan:-60}
  for(const i of [0,1,2]){
    const v=shape(plain).content.layers[i].pan
    assert.equal(strike(left,i).pan.value,Math.max(-1,(v-60)/100))
  }
  // Send 0: all of it to the dry bus, which skips the effects and goes to master.
  const dry=strike({...shape(plain),send:0})
  const route=m.sendFx.shapes.get(1)
  assert.deepEqual(dry.out,[route.input])
  assert.deepEqual([route.main.gain.value,route.dry.gain.value,route.wet.gain.value],[0,1,0])
  assert.deepEqual([route.main.out,route.dry.out,route.wet.out],[[m.notes],[m.sendFx.dry],[m.sendFx.wet]])
  assert.deepEqual(m.sendFx.dry.out,[m.sendFx.dryGate])
  assert.deepEqual(m.sendFx.dryGate.out,[m.master])
  assert.deepEqual(m.sendFx.wetGate.out,[m.filter])
  // Send 150: the whole note as before, and half again into the echo and reverb.
  strike({...shape(plain),send:150})
  assert.deepEqual(route.main.gain.events.at(-1).slice(0,1),[1])
  assert.deepEqual(route.dry.gain.events.at(-1).slice(0,1),[0])
  assert.deepEqual(route.wet.gain.events.at(-1).slice(0,1),[.5])
  // The buses follow Struck notes, and a hard stop fades their gates with the notes.
  m.mix({...plain,notesLevel:150},false)
  assert.equal(m.sendFx.dry.gain.events.at(-1)[0],1.5)
  m.stop()
  for(const gate of [m.sendFx.dryGate,m.sendFx.wetGate,m.transport])assert.deepEqual(gate.gain.calls,[['curve'],['ramp',1]])
})
