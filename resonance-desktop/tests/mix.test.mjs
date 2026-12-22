import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {clearMix,originalMix,tidalLoom} from '../src/engine/score.ts'

test('mix changes preserve transport position and existing voices',()=>{
  const player=new Player(tidalLoom)
  const changes=[]
  player.mixer={ctx:{currentTime:21},mix:s=>changes.push(s),stop(){assert.fail('unexpected transport reset')}}
  player.playing=true
  const before=player.beat()
  for(const patch of [originalMix,clearMix,{bass:20,pad:0,space:40,delay:10},{duckDepth:8,duckRecovery:900}]){
    player.update({...player.score,...patch})
    assert.equal(player.beat(),before)
  }
  assert.equal(changes.length,4)
})

test('mix levels are independent and simultaneous strikes duck the pad only once',async t=>{
  const param=()=>({events:[],setTargetAtTime(...args){this.events.push(args)},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=()=>({connect:n=>n,gain:param(),delayTime:param(),frequency:param(),pan:{},threshold:{},ratio:{},start(){},stop(){}})
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    currentTime=0;state='running';sampleRate=8000
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node
    createDynamicsCompressor=node;createStereoPanner=node;createOscillator=node
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer
  const levels=()=>[m.notes,m.ambience,m.effects].map(n=>n.gain.events.at(-1)[0])
  assert.deepEqual(levels(),[1.6,.4,.55])
  for(let i=0;i<24;i++)m.trigger(p.score,i,0,.1)
  const events=m.duck.gain.events
  assert.equal(events.length,2)
  assert.equal(events[0][0],10**(-5/20))
  assert.equal(events[1][0],1)
  p.update({...p.score,...originalMix})
  assert.deepEqual(levels(),[1,1,1])
  const count=events.length
  m.trigger(p.score,0,1,1)
  assert.equal(events.length,count)
  p.update({...p.score,...clearMix,notesLevel:0})
  assert.deepEqual(levels(),[0,.4,.55])
  const silent=events.length
  m.trigger(p.score,0,2,2)
  assert.equal(events.length,silent)
})
