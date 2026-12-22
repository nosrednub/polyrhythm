// Starting audio must never leave Play waiting forever. iOS Safari can leave resume()
// pending (no gesture, another app or tab holding audio), so a start gives up after a
// short wait, says why, and the next Play begins again on a fresh context.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,AudioStartError,startContext} from '../src/engine/audio.ts'
import {tidalLoom} from '../src/engine/score.ts'

const never=()=>new Promise(()=>{})

test('startContext reports a resume that never settles, a refusal and a context left interrupted',async()=>{
  await startContext({state:'running',resume:never},10)
  const pending=await startContext({state:'suspended',resume:never},10).catch(e=>e)
  assert.ok(pending instanceof AudioStartError)
  assert.equal(pending.reason,'timeout')
  const refused=await startContext({state:'suspended',resume:()=>Promise.reject(new DOMException('no','NotAllowedError'))},10).catch(e=>e)
  assert.equal(refused.reason,'NotAllowedError')
  const interrupted=await startContext({state:'interrupted',resume:()=>Promise.resolve()},10).catch(e=>e)
  assert.equal(interrupted.reason,'interrupted')
  const ctx={state:'suspended',resume(){this.state='running';return Promise.resolve()}}
  await startContext(ctx,10)
  assert.equal(ctx.state,'running')
})

function fakeAudio(t,{start}){
  const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setValueCurveAtTime(){}})
  const node=()=>({connect:n=>n,disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:param(),
    threshold:param(),ratio:param(),attack:param(),release:param(),start(){},stop(){}})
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

test('a Play whose audio never starts fails with a reason and the next Play uses a fresh context',async t=>{
  // The first context never starts; later ones do.
  const contexts=fakeAudio(t,{start:(ctx,n)=>n===1?never():(ctx.state='running',Promise.resolve())})
  const p=new Player(tidalLoom)
  p.startWait=20
  const error=await p.play().catch(e=>e)
  assert.ok(error instanceof AudioStartError,'the stuck start is reported')
  assert.equal(p.playing,false)
  assert.equal(p.timer,undefined,'no scheduler runs without audio')
  await p.play()
  assert.equal(p.playing,true)
  assert.equal(contexts.length,2,'the stuck context was replaced')
  assert.notEqual(p.mixer.ctx,contexts[0])
  p.dispose()
})

test('a Pause or a newer Play supersedes a pending start without reporting its failure',async t=>{
  fakeAudio(t,{start:never})
  const p=new Player(tidalLoom)
  p.startWait=20
  const first=p.play()
  p.pause()
  assert.equal(await first,undefined,'the superseded start ends quietly')
  assert.equal(p.playing,false)
  const second=p.play(),third=p.play()
  assert.equal(await second,undefined)
  assert.ok(await third.catch(e=>e) instanceof AudioStartError,'only the latest start reports')
})

test('a context that starts late but within the wait still plays',async t=>{
  fakeAudio(t,{start:ctx=>new Promise(done=>setTimeout(()=>{ctx.state='running';done()},5))})
  const p=new Player(tidalLoom)
  p.startWait=200
  await p.play()
  assert.equal(p.playing,true)
  p.dispose()
})
