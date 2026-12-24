import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,outLevel,slowBalance} from '../src/engine/audio.ts'
import {presets,clearMix,originalMix,tidalLoom} from '../src/engine/score.ts'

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
  const node=()=>({connect:n=>n,gain:param(),delayTime:param(),frequency:param(),pan:{},threshold:{},knee:{},ratio:{},attack:{},release:{},start(){},stop(){}})
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    currentTime=0;state='running';sampleRate=8000
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node
    createDynamicsCompressor=node;createWaveShaper=node;createStereoPanner=node;createOscillator=node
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

// Resonance is opt-in: an absent or zero value must leave the original signal path untouched.
async function fakeMixer(t,score){
  // setValueAtTime is recorded too: resonator strings are tuned with a jump, not a glide.
  const param=()=>({events:[],value:undefined,setTargetAtTime(...a){this.events.push(a)},cancelScheduledValues(){},setValueAtTime(...a){this.events.push(a)},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  let oscillators=0
  const node=()=>({connect:n=>n,disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:{},threshold:{},knee:{},ratio:{},attack:{},release:{},curve:undefined,start(){},stop(){}})
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    currentTime=0;state='running';sampleRate=48000
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node;createWaveShaper=node
    createDynamicsCompressor=node;createStereoPanner=node
    createOscillator(){oscillators++;return node()}
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  const p=new Player(score)
  await p.unlock()
  return {p,m:p.mixer,count:()=>oscillators}
}

test('resonance off keeps the original limiter, a transparent shaper and no extra voices',async t=>{
  for(const resonance of [undefined,0]){
    const {m,count}=await fakeMixer(t,{...tidalLoom,resonance})
    assert.equal(m.warmth.curve,null)
    assert.equal(m.resonators,undefined)
    assert.deepEqual([m.output.threshold.value,m.output.ratio.value,m.output.attack.value,m.output.release.value],[-17,6,.003,.25])
  }
})

test('resonance adds body, tuned sympathetic strings, softer ducking and one bloom per full alignment',async t=>{
  const score={...tidalLoom,resonance:100}
  const {m,count}=await fakeMixer(t,score)
  assert.ok(m.warmth.curve instanceof Float32Array)
  assert.ok(m.resonators.lines.length===4)
  for(const line of m.resonators.lines){
    const [period]=line.delay.delayTime.events.at(-1)
    assert.ok(period>=129/48000&&period<.1,'every string is tunable inside a feedback loop')
    assert.ok(line.loop.gain.events.at(-1)[0]<1,'loop gain stays below unity')
  }
  assert.ok(m.output.ratio.value<6&&m.output.threshold.value>-17)
  // Same strikes with resonance off, to count only what resonance adds.
  const plain=await fakeMixer(t,{...tidalLoom})
  const strikes=(mixer,s,k,at)=>{const before=mixer.count();for(let i=0;i<s.count;i++)mixer.m.trigger(s,i,k,at);return mixer.count()-before}
  const base=strikes(plain,tidalLoom,0,.5)
  const voices=tidalLoom.layers.slice(0,tidalLoom.count).filter(l=>!l.muted&&l.volume&&l.role!=='Drum').length
  const bloom=4
  assert.equal(strikes({m,count},score,0,.5)-base,2*voices+bloom,'two body partials per strike and a single bloom')
  // Full ducking would be 5 dB; resonance 100 removes it.
  assert.equal(m.duck.gain.events.length,0)
  assert.equal(strikes({m,count},score,1,9)-strikes(plain,tidalLoom,1,9),2*voices+bloom,'a later alignment blooms again')
})

test('resonance round-trips through saved scenes and rejects out-of-range values',async()=>{
  const {validateScore}=await import('../src/engine/library.ts')
  const s=JSON.parse(JSON.stringify({...tidalLoom,resonance:75}))
  assert.equal(validateScore(s).resonance,75)
  assert.throws(()=>validateScore({...s,resonance:140}))
})

test('a live edit keeps sounding notes and the chord bed, and cancels only notes not yet started',async t=>{
  const stops=new Map()
  const param=()=>({value:1,events:[],setTargetAtTime(...a){this.events.push(['target',...a])},cancelScheduledValues(){},cancelAndHoldAtTime(n){this.events.push(['hold',n])},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=()=>{const n={connect:x=>x,disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:{},threshold:{},knee:{},ratio:{},attack:{},release:{},start(t){n.started=t},stop(t){stops.set(n,t)}};return n}
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  const ctx={}
  globalThis.AudioContext=class{
    constructor(){Object.assign(ctx,{self:this})}
    currentTime=10;state='running';sampleRate=48000
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node;createWaveShaper=node
    createDynamicsCompressor=node;createStereoPanner=node;createOscillator=node
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer
  m.sustain(tidalLoom,0,9.5,20)
  m.trigger(tidalLoom,0,0,9.9)
  m.trigger(tidalLoom,1,0,10.08)
  const bed=[...m.bed],played=[...m.voices.keys()].filter(o=>!m.bed.has(o)&&o.started<10),pending=[...m.voices.keys()].filter(o=>o.started>10)
  assert.ok(bed.length&&played.length&&pending.length)
  stops.clear()
  m.retime(true)
  assert.ok(pending.every(o=>stops.get(o)===10),'future notes are cancelled before they start')
  assert.ok(played.every(o=>!stops.has(o)),'sounding notes ring out')
  assert.ok(bed.every(o=>!stops.has(o)),'an unchanged chord bed keeps playing')
  m.retime(false)
  for(const o of bed){
    assert.ok(stops.get(o)>10,'a changed bed fades rather than cuts')
    assert.deepEqual(m.voices.get(o).gain.events.slice(-2).map(e=>e[0]),['hold','target'])
  }
})
test('Master volume comes last: it only scales, 100 is the safe most, and Night is gentler at every setting',()=>{
  for(let v=1;v<=100;v++){
    assert.ok(outLevel(v)>outLevel(v-1)&&outLevel(v,true)>outLevel(v-1,true),'the slider only rises')
    assert.ok(outLevel(v,true)<outLevel(v))
  }
  assert.equal(outLevel(0),0)
  assert.ok(outLevel(100)<=.85)
  // The stored volumes of the built-in scenes (46 and 55) are comfortable, not faint: within 6 dB of the top.
  assert.ok(outLevel(46)>outLevel(100)/2)
})
test('a slow scene of many voices plays each strike louder; busy scenes and scenes of a few voices stay as they are',()=>{
  const scene=n=>presets.find(p=>p.name===n)
  assert.equal(slowBalance(scene('Celestial Clockwork')),1)
  assert.equal(slowBalance(scene('Three against Two')),1)
  assert.equal(slowBalance(scene('Long Arc')),2)
  assert.ok(slowBalance(scene('Resonant Chain'))>1)
  for(const p of presets)if(!p.ensemble)assert.ok(slowBalance(p)>=1&&slowBalance(p)<=2,p.name)
})
