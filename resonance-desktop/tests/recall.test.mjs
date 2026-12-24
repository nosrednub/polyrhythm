import test from 'node:test'
import assert from 'node:assert/strict'
import {discovery,longArc as today,note,playbackBpm,presets,timeLabel} from '../src/engine/score.ts'
import {cycleBeats,crossings,phase} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {parseBackup,uniqueScenes} from '../src/engine/library.ts'
import {earlierScene} from './presets-0.10.mjs'

// The clock checks count on its entries six seconds apart, which saved copies keep.
const longArc=earlierScene('Long Arc')

test('Discovery v1 numbers reconstruct the scene independently of previous shuffles',()=>{
  const a=discovery(15316,42)
  discovery(99999,11)
  assert.deepEqual(discovery(15316,42),a)
  assert.deepEqual([a.view,a.sound,a.root,a.scale,a.palette,a.bassSound,a.trigger,a.sweep,a.slowdown],
    ['Pendulums','Sine',1,'Mixolydian','Liquid','Pipe organ','Custom',2,4])
  assert.deepEqual({...discovery(15316,2),volume:42},a)
  assert.throws(()=>discovery(-1,1))
  assert.throws(()=>discovery(12.5,2))
})
test('backups preserve full edited scenes and reject damaged scores',()=>{
  const scene={...discovery(15316,42),slowdown:64,currentDepth:72,notesLevel:175}
  const data={format:'resonance-v1',current:scene,favorites:[scene],saved:presets,recent:[discovery(0,60)]}
  const copy=parseBackup(JSON.stringify(data))
  assert.deepEqual(copy.current,scene)
  assert.equal(copy.saved.length,presets.length)
  assert.equal(uniqueScenes([scene,...copy.favorites]).length,1)
  for(const patch of [{seconds:0},{slowdown:0},{count:31},{stars:200},{markers:[null]},{layers:[]}]){
    assert.throws(()=>parseBackup(JSON.stringify({...data,current:{...scene,...patch}})))
  }
})
test('Long Arc opens quickly, every voice in within two minutes, and converges after one hour',()=>{
  const s=today,f=60/playbackBpm(s),early=crossings(s,0,20/f)
  assert.ok(early.length>=10&&early[0].beat*f<=1+1e-9)
  assert.ok(new Set(early.map(({i,k,beat})=>note(s,i,k,beat).midi)).size>=8,'eight pitches in twenty seconds')
  // One at a time, in order, each a little later than the last; then all thirty are in.
  const first=Array.from({length:s.count},(_,i)=>crossings(s,0,120/f).find(h=>h.i===i).beat*f)
  first.forEach((t,j)=>assert.ok(!j||t-first[j-1]>1.1))
  assert.ok(first.at(-1)<110)
  assert.equal(crossings(s,cycleBeats(s),cycleBeats(s)+.001).length,30)
  assert.deepEqual(s.layers.map(l=>l.turns),longArc.layers.map(l=>l.turns),'the same hour as before')
})
test('Long Arc as it was starts with single notes and converges after one hour',()=>{
  const s=longArc
  const hits=crossings(s,0,115*playbackBpm(s)/60)
  assert.equal(hits.length,19)
  hits.forEach(({i,beat},j)=>{
    assert.equal(i,j)
    assert.ok(Math.abs(beat*60/playbackBpm(s)-(3+j*6))<1e-8)
  })
  assert.equal(crossings(s,cycleBeats(s),cycleBeats(s)+.001).length,30)
})
test('virtual slow clocks keep onset, cue and chord timing in real seconds',()=>{
  for(const slowdown of [1,2,16,256]){
    const s={...longArc,slowdown},p=new Player(s),heard=[],bed=[]
    const ctx={currentTime:0}
    p.mixer={ctx,trigger:(_,i,k,t)=>heard.push(t),sustain:(_,b,t,d)=>bed.push(d),swell(){}}
    p.playing=true
    for(let j=0;j<=40*slowdown*9;j++){ctx.currentTime=j/40;p.tick()}
    assert.equal(heard.length,2)
    assert.ok(Math.abs(heard[0]-3*slowdown)<1e-7)
    assert.ok(Math.abs(heard[1]-9*slowdown)<1e-7)
    assert.equal(bed[0],56.25*slowdown)
    assert.equal(p.elapsed(),9*slowdown)
    assert.ok(Math.abs(phase(s,1,p.beat())-1)<1e-8)
  }
  assert.equal(timeLabel(256*3600),'256:00:00')
})
test('rate changes preserve motion phase, and background time stops with pause',()=>{
  const p=new Player(longArc)
  const ctx={currentTime:10}
  p.mixer={ctx,stop(){},retime(){},mix(){},trigger(){},sustain(){},swell(){}}
  p.playing=true
  const before=p.beat()
  p.update({...longArc,slowdown:64})
  assert.equal(p.beat(),before)
  assert.equal(p.elapsed(),10)
  ctx.currentTime=p.origin+64
  assert.ok(Math.abs(p.beat()-before-.4)<1e-8)
  p.pause()
  ctx.currentTime+=10
  assert.equal(p.elapsed(),74)
  p.seek()
  assert.equal(p.elapsed(),0)
})

test('accelerated playback scales strikes and chords and survives a backup',()=>{
  for(const speed of [1.25,1.5,2,3,4,8,16,32]){
    const scene={...longArc,slowdown:1/speed}
    const {current}=parseBackup(JSON.stringify({format:'resonance-v1',current:scene,favorites:[],saved:[],recent:[]}))
    const p=new Player(current),heard=[],chords=[],ctx={currentTime:0}
    p.mixer={ctx,trigger:(_,i,k,t)=>heard.push(t),sustain:(_,b,t,d)=>chords.push(d),swell(){}}
    p.playing=true
    for(let j=0;j/40<=9/speed;j++){ctx.currentTime=j/40;p.tick()}
    assert.equal(heard.length,2)
    assert.ok(Math.abs(heard[0]-3/speed)<1e-8)
    assert.ok(Math.abs(heard[1]-9/speed)<1e-8)
    assert.ok(Math.abs(chords[0]-56.25/speed)<1e-8)
    ctx.currentTime=9/speed
    assert.ok(Math.abs(phase(current,1,p.beat())-1)<1e-8)
  }
})
