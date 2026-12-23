import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,devicePolyphony,polyphonyCeiling,polyphonyFloor} from '../src/engine/audio.ts'
import {makeScore,tidalLoom} from '../src/engine/score.ts'
import {ensembleDefaults} from '../src/engine/ensemble.ts'

// A fake AudioContext that records every automation call, so click-safety can be checked
// without audio: which voices ramp, which only stop, and how gates move.
function fakeAudio(t,start=10){
  const nodes=[]
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a]);return p}
    return p
  }
  let curveSets=0
  const node=()=>{
    const n={connect:x=>x,disconnect(){},gain:param(1),delayTime:param(0),frequency:param(0),Q:param(0),pan:param(0),
      threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),oversample:'none',
      start(at){n.started=at},stop(at){n.stopped=at}}
    let curve=null
    Object.defineProperty(n,'curve',{get:()=>curve,set:v=>{curve=v;curveSets++}})
    nodes.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  const clock={now:start}
  globalThis.AudioContext=class{
    state='running';sampleRate=48000
    get currentTime(){return clock.now}
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node;createWaveShaper=node
    createDynamicsCompressor=node;createStereoPanner=node;createOscillator=node;createBufferSource=node
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
    close(){}
  }
  return {clock,curveSets:()=>curveSets}
}
const names=p=>p.events.map(e=>e[0])
const strikeOscillators=m=>[...m.strikes.values()].flat()

test('a hard stop cancels voices that have not started and fades started ones through the transport gates',async t=>{
  const {clock}=fakeAudio(t)
  const p=new Player({...tidalLoom,resonance:80})
  await p.unlock()
  const m=p.mixer
  m.trigger(p.score,0,0,9.5)
  const played=strikeOscillators(m)
  for(let i=1;i<p.score.count;i++)m.trigger(p.score,i,0,10.2)
  const pending=strikeOscillators(m).filter(o=>!played.includes(o))
  const bloom=[...m.voices.keys()].filter(o=>!played.includes(o)&&!pending.includes(o))
  assert.ok(pending.length&&bloom.length,'strikes and a bloom are waiting to start')
  const gains=new Map([...m.voices].map(([o,g])=>[o,[g.gain,g.gain.events.length]]))
  m.stop()
  for(const o of [...pending,...bloom]){
    assert.equal(o.stopped,10,'a voice that has not started never plays')
    const [gain,count]=gains.get(o)
    assert.equal(gain.events.length,count,'and its envelope is never held at the default gain of 1')
  }
  for(const o of played){
    const [gain,count]=gains.get(o)
    assert.equal(gain.events.length,count,'the gates fade started voices; their envelopes are untouched')
  }
  for(const o of played)assert.ok(o.stopped>10&&o.stopped<10.035,'started voices stop at the bottom of the fade')
  assert.deepEqual(names(m.transport.gain),['cancelScheduledValues','setValueCurveAtTime','setValueAtTime','linearRampToValueAtTime'])
  const reopen=m.transport.gain.events.at(-1)
  assert.equal(reopen[1],1)
  assert.ok(reopen[2]<10.035,'the notes gate reopens before the next scene starts')
  assert.deepEqual(names(m.transportBed.gain),['cancelScheduledValues','setValueCurveAtTime','setValueAtTime','setValueCurveAtTime'])
  // A second stop during the fade lets the first fade finish instead of restarting it.
  clock.now=10.01
  m.trigger(p.score,0,1,10.045)
  m.stop()
  assert.equal(names(m.transport.gain).slice(-3).join(),'cancelScheduledValues,setValueAtTime,linearRampToValueAtTime')
})

test('releasing a voice that has not started stops it without touching its envelope',async t=>{
  const {clock}=fakeAudio(t)
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer
  m.sustain(tidalLoom,0,10.5,20)
  const bed=[...m.bed]
  const counts=bed.map(o=>m.voices.get(o).gain.events.length)
  m.retime(false)
  bed.forEach((o,i)=>{
    assert.equal(o.stopped,10)
    assert.equal(m.voices.get(o).gain.events.length,counts[i],'no hold at the default gain of 1')
  })
  clock.now=11
})

test('the polyphony budget retires the quietest sounding strike with a held release, never one waiting to start',async t=>{
  const {clock}=fakeAudio(t,0)
  const s={...makeScore('Budget'),release:4000}
  s.layers=s.layers.map((l,i)=>({...l,volume:i===1?10:90}))
  const p=new Player(s)
  await p.unlock()
  const m=p.mixer
  m.trigger(s,0,0,0)
  const loud=strikeOscillators(m)
  m.trigger(s,1,0,.2)
  const quiet=strikeOscillators(m).filter(o=>!loud.includes(o))
  clock.now=1
  m.trigger(s,2,0,1.5)
  const waiting=strikeOscillators(m).filter(o=>!loud.includes(o)&&!quiet.includes(o))
  m.budget=strikeOscillators(m).length
  m.trigger(s,3,0,1.6)
  for(const o of quiet){
    assert.deepEqual(names(m.voices.get(o).gain).slice(-2),['cancelAndHoldAtTime','setTargetAtTime'])
    assert.equal(m.voices.get(o).gain.events.at(-1)[3],.025)
  }
  assert.ok(loud.every(o=>names(m.voices.get(o).gain).at(-1)==='exponentialRampToValueAtTime'),'the louder, older strike keeps ringing')
  assert.ok(waiting.every(o=>names(m.voices.get(o).gain).at(-1)==='exponentialRampToValueAtTime'),'a strike about to start is kept')
  // When every other strike is still waiting to start, nothing is retired.
  while(m.retire());
  assert.ok(m.strikes.size>0)
  m.budget=1
  const count=m.strikes.size
  m.trigger(s,4,0,1.7)
  assert.equal(m.strikes.size,count+1)
})

test('the budget starts from the device class, drops on strain, recovers slowly and keeps a floor',async t=>{
  const desktop=devicePolyphony({cores:8}),phone=devicePolyphony({cores:8,mobile:true})
  assert.ok(desktop>phone&&phone>=polyphonyFloor)
  assert.ok(devicePolyphony({cores:16})>desktop&&devicePolyphony({cores:8,memory:2})<desktop)
  assert.ok(devicePolyphony({cores:8,sampleRate:96000})<desktop)
  assert.equal(devicePolyphony({cores:1,mobile:true,memory:1,sampleRate:192000}),polyphonyFloor)
  assert.ok(polyphonyCeiling({mobile:true})<polyphonyCeiling({}))
  const {clock}=fakeAudio(t,0)
  const p=new Player(makeScore('Strain'))
  await p.unlock()
  const m=p.mixer
  const start=m.budget
  assert.ok(start>=polyphonyFloor&&start<=m.maxBudget)
  m.pulse(0)
  clock.now+=.025;m.pulse(2)
  assert.equal(m.budget,Math.round(start*.75),'late notes lower the budget at once')
  assert.ok(m.strained)
  clock.now+=.025;m.pulse(3)
  assert.equal(m.budget,Math.round(start*.75),'one drop per half second')
  clock.now+=.3;m.pulse(0)
  assert.ok(m.budget<start,'a stalled scheduler (a 300 ms gap) is strain too')
  clock.now+=2;m.pulse(0)
  assert.ok(m.budget<start,'a background-tab gap is not')
  for(let i=0;i<40;i++){clock.now+=.6;m.pulse(1)}
  assert.equal(m.budget,polyphonyFloor,'never below the floor')
  const low=m.budget
  for(let i=0;i<400;i++){clock.now+=.025;m.pulse(0)}
  assert.equal(m.budget,low,'no raise while the budget is not in use')
  assert.equal(m.strained,false)
  m.strikes.set({},Array(low).fill({}))
  for(let i=0;i<80;i++){clock.now+=.025;m.pulse(0)}
  assert.ok(m.budget>low&&m.budget<low*1.3,'a healthy, busy stretch raises it slowly')
  m.stop()
})

test('volume, pan and sound drags reach the next notes without rescheduling; mutes still reschedule',()=>{
  const ens={...makeScore('Groups'),ensemble:{...ensembleDefaults,texture:'Notes only'}}
  for(const base of [makeScore('Voices'),ens]){
    const player=new Player(base)
    let retimes=0
    player.playing=true
    player.mixer={ctx:{currentTime:5},mix(){},trigger(){},sustain(){},stop(){retimes++},retime(){retimes++}}
    const edit=patch=>{
      const s=player.score
      if(s.ensemble)player.update({...s,ensemble:{...s.ensemble,groupLayers:{...s.ensemble.groupLayers,0:{...s.ensemble.groupLayers?.[0],...patch}}}})
      else player.update({...s,layers:s.layers.map((l,i)=>i?l:{...l,...patch})})
    }
    for(let v=80;v>20;v-=5)edit({volume:v})
    for(let pan=-50;pan<50;pan+=10)edit({pan})
    edit({sound:'Felt'})
    assert.equal(retimes,0)
    edit({volume:0})
    assert.equal(retimes,1,'volume 0 silences the voice like a mute')
    edit({volume:40})
    edit({muted:true})
    assert.equal(retimes,3)
  }
})

test('resonance is applied once per change, ramps the limiter and swaps the shaper while silent',async t=>{
  const {clock,curveSets}=fakeAudio(t,0)
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer
  const sets=curveSets(),events=m.output.threshold.events.length
  for(let i=0;i<5;i++)p.update({...p.score,space:i})
  assert.equal(curveSets(),sets,'unchanged resonance leaves the shaper alone')
  assert.equal(m.output.threshold.events.length,events)
  p.update({...p.score,resonance:50})
  assert.equal(m.warmth.curve,null,'the curve waits for the dip to reach silence')
  assert.equal(names(m.shaperGate.gain).at(-1),'setValueCurveAtTime')
  assert.equal(names(m.output.threshold).at(-1),'setTargetAtTime','limiter settings ramp')
  clock.now=.05
  m.flushShaper()
  assert.ok(m.warmth.curve instanceof Float32Array)
  assert.equal(m.warmth.oversample,'2x')
  assert.equal(m.shaperGate.gain.events.at(-1)[0],'setValueCurveAtTime')
  const after=curveSets()
  p.update({...p.score,resonance:50,space:9})
  assert.equal(curveSets(),after)
  p.update({...p.score,resonance:60})
  assert.equal(curveSets(),after+1,'curve to curve needs no dip')
  m.stop()
})

test('a key change silences the sympathetic strings, retunes them while silent, then restores them',async t=>{
  const {clock}=fakeAudio(t,0)
  const p=new Player({...tidalLoom,resonance:60})
  await p.unlock()
  const m=p.mixer
  clock.now=3
  p.update({...p.score,root:(p.score.root+5)%12})
  const {out,lines}=m.resonators
  for(const param of [out.gain,...lines.map(l=>l.loop.gain)]){
    const i=param.events.findIndex(e=>e[0]==='cancelAndHoldAtTime'&&e[1]===3)
    assert.ok(i>=0)
    assert.deepEqual(param.events[i+1].slice(0,3),['setTargetAtTime',0,3])
    assert.ok(param.events.at(-1)[2]>3.04&&param.events.at(-1)[1]>0,'restored after the retune')
  }
  for(const line of lines){
    const [name,period,at]=line.delay.delayTime.events.at(-1)
    assert.equal(name,'setValueAtTime')
    assert.ok(Math.abs(at-3.04)<1e-9&&period>=129/48000)
  }
  m.stop()
})

test('an echo time change ducks the delay output and jumps rather than glides',async t=>{
  const {clock}=fakeAudio(t,0)
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer
  clock.now=2
  for(const echoTime of [400,450,500])p.update({...p.score,echoTime})
  const delay=m.delay.delayTime.events.filter(e=>e[0]==='setValueAtTime')
  assert.deepEqual(delay.at(-1),['setValueAtTime',.5,2.05])
  assert.ok(m.delay.delayTime.events.every(e=>e[0]!=='setTargetAtTime'),'no pitch slide')
  assert.deepEqual(names(m.echoGate.gain).slice(-3),['cancelAndHoldAtTime','setTargetAtTime','setTargetAtTime'])
  assert.equal(m.echoGate.gain.events.at(-2)[1],0)
  assert.equal(m.echoGate.gain.events.at(-1)[1],1)
  m.stop()
})
