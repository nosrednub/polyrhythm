// Sound and picture together (audio.ts heardBeat, outputDelay): the stage follows what the speaker sounds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,outputDelay} from '../src/engine/audio.ts'
import {presets,playbackBpm} from '../src/engine/score.ts'

const scene=presets.find(p=>p.name==='Low Tide'),bps=playbackBpm(scene)/60
// A player already going: its clock at `now`, begun at 10.
function playing(ctx){
  const p=new Player(scene)
  p.mixer={ctx:{currentTime:10,...ctx},stop(){},retime(){},mix(){},bank:{}}
  p.warm=p.tick=()=>{}
  p.playing=true
  p.seek(8)
  return p
}
const close=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-9,why+': '+a+' is not '+b)

test('the stage waits for the speaker: the reported delay plus Sound delay, and not before a new scene\'s start',()=>{
  const p=playing({outputLatency:.2})
  p.mixer.ctx.currentTime=10.1
  assert.equal(p.heardBeat(),8,'nothing is heard yet, so the stage waits at the start')
  p.mixer.ctx.currentTime=14
  close(p.beat()-p.heardBeat(),.2*bps,'the reported delay')
  p.trim=.3
  close(p.beat()-p.heardBeat(),.5*bps,'and the listener\'s own')
  p.playing=false
  assert.equal(p.heardBeat(),p.beat(),'paused, there is nothing to wait for')
})
test('a speaker that changes is followed: at once when far off, slowly when near',()=>{
  const p=playing({outputLatency:.01})
  p.mixer.ctx.currentTime=14
  p.heardBeat()
  p.mixer.ctx.outputLatency=.25
  close(p.beat()-p.heardBeat(),.25*bps,'a car takes over')
  p.mixer.ctx.outputLatency=.26
  const late=(p.beat()-p.heardBeat())/bps
  assert.ok(late>.25&&late<.2505,'jitter does not shake the picture: '+late)
})
test('the delay comes from outputLatency, or from the output timestamp, and nonsense counts as none',()=>{
  assert.equal(outputDelay({currentTime:5,outputLatency:.18}),.18)
  const performanceTime=performance.now()
  const late=outputDelay({currentTime:5,getOutputTimestamp:()=>({contextTime:4.8,performanceTime})})
  assert.ok(late>.1&&late<=.2+1e-9,String(late))
  for(const ctx of [{},{outputLatency:0},{outputLatency:NaN},{outputLatency:-1},{outputLatency:9},{getOutputTimestamp:()=>({contextTime:0,performanceTime:0})}])
    assert.equal(outputDelay({currentTime:5,...ctx}),0)
})
