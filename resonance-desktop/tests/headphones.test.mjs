// Headphones (headphones.ts, Mixer.trigger and stop): where each strike goes. How it sounds is measured by
// scripts/mixer.html (window.scene with headphones) in a real browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {makeSpace,direction,lowest} from '../src/engine/headphones.ts'
import {presets,note} from '../src/engine/score.ts'

const scene=presets.find(p=>p.name==='Low Tide')
function fakeAudio(t){
  const created=[],clock={now:10,heard:false}
  const param=value=>({value,events:[],setTargetAtTime(v,at){this.events.push([v,at])},setValueAtTime(v,at){this.events.push([v,at])},
    linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setValueCurveAtTime(){}})
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(){n.out=[];n.gone=true},start(){},stop(){n.stopped=true},fftSize:32,
      getFloatTimeDomainData(w){w.fill(clock.heard?.1:0)}}
    for(const k of ['gain','delayTime','frequency','offset','playbackRate','Q','pan','threshold','knee','ratio','attack','release','positionX','positionY','positionZ'])n[k]=param(0)
    created.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    state='running';sampleRate=48000;destination={}
    get currentTime(){return clock.now}
    createBuffer(channels,length,sampleRate){return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:()=>new Float32Array(length)}}
    close(){}
  }
  for(const [name,kind] of Object.entries({Gain:'gain',Convolver:'convolver',Delay:'delay',BiquadFilter:'filter',WaveShaper:'shaper',DynamicsCompressor:'compressor',
    StereoPanner:'pan',Oscillator:'osc',BufferSource:'buffer',ConstantSource:'constant',Panner:'panner',Analyser:'analyser'}))
    AudioContext.prototype['create'+name]=node(kind)
  return {created,clock}
}
async function ready(t){
  const fake=fakeAudio(t),p=new Player(scene)
  await p.unlock()
  const m=p.mixer
  // The stereo panner of a strike of voice i.
  const strike=i=>{const from=fake.created.length;m.trigger(scene,i,0,fake.clock.now+.2);return fake.created.slice(from).find(n=>n.kind==='pan')}
  return {...fake,p,m,strike,panners:()=>fake.created.filter(n=>n.kind==='panner').length}
}
// A voice above the bass with a pan of its own.
const high=scene.layers.findIndex((l,i)=>i<scene.count&&Math.abs(l.pan)>20&&note(scene,i,0,0,scene).midi>=lowest)

test('Off builds nothing, and strikes stay in stereo until the test tone comes through',async t=>{
  const {p,m,clock,strike,panners}=await ready(t)
  const off=strike(high)
  assert.equal(panners(),0)
  assert.equal(m.space,undefined)
  p.setHeadphones(makeSpace)
  assert.equal(panners(),1,'only the test tone')
  const waiting=strike(high)
  assert.equal(waiting.pan.value,off.pan.value)
  assert.equal(waiting.out[0],off.out[0])
  clock.heard=true
  assert.equal(strike(high).out[0].kind,'panner')
})
test('each strike goes to a shared direction from its pan, bass stays in the middle, and Off returns to stereo',async t=>{
  const {p,m,clock,strike,panners}=await ready(t),off=strike(high)
  p.setHeadphones(makeSpace)
  clock.heard=true
  const one=strike(high),count=panners(),angle=direction(100*off.pan.value)*Math.PI/180
  assert.equal(one.pan.value,0)
  assert.ok(Math.abs(one.out[0].positionX.value-Math.sin(angle))<1e-9&&Math.abs(one.out[0].positionZ.value+Math.cos(angle))<1e-9)
  assert.equal(strike(high).out[0],one.out[0])
  assert.equal(panners(),count,'the same place shares a panner')
  assert.equal(m.space.route(m.notes,-60,lowest-1),m.notes)
  assert.deepEqual([-100,-55,0,20,100].map(direction).map(d=>d+0),[-90,-75,0,30,90].map(d=>d))
  p.setHeadphones()
  const again=strike(high)
  assert.equal(again.out[0],off.out[0])
  assert.equal(again.pan.value,off.pan.value)
})
test('a hard stop shuts what is still in the panners, and the next strike gets new ones',async t=>{
  const {p,m,clock,strike}=await ready(t)
  p.setHeadphones(makeSpace)
  clock.heard=true
  const before=strike(high).out[0]
  let end=before
  while(end.out[0]!==m.notes)end=end.out[0]
  clock.now=12
  m.stop()
  const [level,at]=end.gain.events.at(-1)
  assert.equal(level,0)
  assert.ok(at>=12&&at<12.1)
  assert.notEqual(strike(high).out[0],before)
  clock.now=14
  m.stop()
  assert.ok(end.gone,'and they are let go at the next stop')
})
