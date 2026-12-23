// Starting audio must never leave Play waiting silently. iOS Safari can leave resume()
// pending (no gesture, another app or tab holding audio), so a slow start is reported
// after a short wait, and the next Play begins again on a fresh context.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,AudioStartError,startContext} from '../src/engine/audio.ts'
import {tidalLoom} from '../src/engine/score.ts'

const never=()=>new Promise(()=>{})

test('startContext reports a slow resume, a refusal and a context left interrupted',async()=>{
  let slow=0
  await startContext({state:'running',resume:never},10,()=>slow++)
  const ctx={state:'suspended',resume(){return new Promise(done=>setTimeout(()=>{this.state='running';done()},40))}}
  await startContext(ctx,10,()=>slow++)
  assert.equal(slow,1,'a slow start is reported once and still completes')
  assert.equal(ctx.state,'running')
  const refused=await startContext({state:'suspended',resume:()=>Promise.reject(new DOMException('no','NotAllowedError'))},10).catch(e=>e)
  assert.ok(refused instanceof AudioStartError)
  assert.equal(refused.reason,'NotAllowedError')
  const interrupted=await startContext({state:'interrupted',resume:()=>Promise.resolve()},10).catch(e=>e)
  assert.equal(interrupted.reason,'interrupted')
})

function fakeAudio(t,{start}){
  const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setValueCurveAtTime(){}})
  const node=()=>({connect:n=>n,disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:param(),
    threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),start(){},stop(){}})
  const contexts=[]
  const previous=globalThis.AudioContext,hadWindow='window' in globalThis
  t.after(()=>{
    if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext
    if(!hadWindow)delete globalThis.window
  })
  // The scheduler is not under test; Play only needs somewhere to register it.
  if(!hadWindow)globalThis.window={setInterval:()=>1}
  globalThis.AudioContext=class{
    currentTime=0;state='suspended';sampleRate=8000;closed=false
    constructor(){contexts.push(this)}
    resume(){return start(this,contexts.length)}
    close(){this.closed=true;this.state='closed';return Promise.resolve()}
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node
    createDynamicsCompressor=node;createWaveShaper=node;createStereoPanner=node;createOscillator=node
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  return contexts
}

test('a Play whose audio never starts is reported, and the next Play uses a fresh context',async t=>{
  // The first context never starts; later ones do.
  const contexts=fakeAudio(t,{start:(ctx,n)=>n===1?never():(ctx.state='running',Promise.resolve())})
  const p=new Player(tidalLoom)
  p.startWait=20
  let slow=0
  void p.play(()=>slow++)
  await new Promise(r=>setTimeout(r,40))
  assert.equal(slow,1,'the stalled start is reported')
  assert.equal(p.playing,false)
  assert.equal(p.timer,undefined,'no scheduler runs without audio')
  await p.play()
  assert.equal(p.playing,true)
  assert.equal(contexts.length,2,'the stalled context was replaced')
  assert.notEqual(p.mixer.ctx,contexts[0])
  await new Promise(r=>setTimeout(r,200))
  assert.ok(contexts[0].closed,'the stalled context is closed')
  p.dispose()
})

test('a Pause or a newer Play supersedes a pending start quietly',async t=>{
  fakeAudio(t,{start:ctx=>new Promise(done=>setTimeout(()=>{ctx.state='running';done()},30))})
  const p=new Player(tidalLoom)
  p.startWait=10
  let slow=0
  const first=p.play(()=>slow++)
  p.pause()
  assert.equal(await first,undefined)
  assert.equal(p.playing,false,'a paused start does not begin playing')
  assert.equal(slow,0,'a superseded start does not report')
  const second=p.play(()=>slow++),third=p.play()
  await Promise.all([second,third])
  assert.equal(slow,0)
  assert.equal(p.playing,true)
  p.dispose()
})

test('a refused start rejects with its reason and nothing plays',async t=>{
  fakeAudio(t,{start:()=>Promise.reject(new DOMException('no','NotAllowedError'))})
  const p=new Player(tidalLoom)
  const error=await p.play().catch(e=>e)
  assert.equal(error.reason,'NotAllowedError')
  assert.equal(p.playing,false)
})

test('a context that starts late still plays',async t=>{
  fakeAudio(t,{start:ctx=>new Promise(done=>setTimeout(()=>{ctx.state='running';done()},30))})
  const p=new Player(tidalLoom)
  p.startWait=10
  let slow=0
  await p.play(()=>slow++)
  assert.equal(slow,1)
  assert.equal(p.playing,true)
  p.dispose()
})
