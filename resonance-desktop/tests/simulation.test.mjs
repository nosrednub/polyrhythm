import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {crossings,phase,rate,reunionBeats,cycleBeats,retime,strikeBeat} from '../src/engine/rhythm.ts'
import {makeScore,note,presets,withVoices,maxVoices} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {editLayers} from '../src/engine/layers.ts'

// Exercise the real scheduler without a browser, speakers, timers or wall-clock sleeps.
function simulate(score,seconds,check){
  const player=new Player(score)
  const ctx={currentTime:0}
  const counts=Array(score.count).fill(0)
  player.mixer={ctx,trigger:(_,i,k,t)=>{
    assert.ok(t>=ctx.currentTime && t<=ctx.currentTime+.120001)
    if(t>=seconds-1e-8)return
    check(i,k,t,counts[i]++)
  }}
  player.playing=true
  for(let ms=0;ms<seconds*1000;ms+=25){
    ctx.currentTime=ms/1000
    player.tick()
  }
  return counts
}

test('one virtual hour across 12 voices has no skipped or duplicate crossings',()=>{
  const s=frozenPreset('The Great Convergence')
  const counts=simulate(s,3600,(i,k,t,index)=>{
    assert.equal(k,index)
    assert.ok(Math.abs(t-300*k/(150+i))<1e-8)
  })
  assert.deepEqual(counts,Array.from({length:12},(_,i)=>12*(150+i)))
})

test('3 against 2 and 5/7/11 return only on the shared boundary',()=>{
  for(const pattern of [[3,2],[5,7,11]]){
    const s={...makeScore('Ratio'),count:pattern.length,seconds:30}
    pattern.forEach((turns,i)=>s.layers[i].turns=turns)
    assert.equal(reunionBeats(s),cycleBeats(s))
    const counts=simulate(s,30,(i,k,t)=>assert.ok(Math.abs(t-k*30/pattern[i])<1e-8))
    assert.deepEqual(counts,pattern)
  }
})

test('a virtual hour of drift keeps the independent phase of both voices',()=>{
  const s={...makeScore('Duet'),count:2,bpm:120,cycle:32}
  Object.assign(s.layers[0],{drift:7,phase:90})
  Object.assign(s.layers[1],{multiplier:2/3,drift:-12})
  const speeds=[.5*1.0007,9/16*2/3*.9988]
  assert.equal(reunionBeats(s),null)
  const counts=simulate(s,3600,(i,k,t,index)=>{
    assert.equal(k,index+(i===0?1:0))
    assert.ok(Math.abs(t-(k-(i===0?.25:0))/speeds[i])<1e-8)
    assert.ok(Math.abs(phase(s,i,2*t)-k)<1e-8)
  })
  assert.deepEqual(counts,speeds.map((v,i)=>Math.ceil(v*3600+(i===0?.25:0))-(i===0?1:0)))
  s.layers[0].multiplier=11
  assert.equal(rate(s,0)*s.bpm,180)
})

test('rests, probability and solo agree across chunked scheduling and seeking',()=>{
  const s=makeScore('Steps')
  Object.assign(s.layers[2],{solo:true,steps:[{},{rest:true},{probability:0},{probability:50}]})
  const hits=crossings(s,0,512)
  assert.ok(hits.every(h=>h.i===2&&[0,3].includes(h.k%4)))
  assert.equal(hits.filter(h=>h.k%4===0).length,36)
  assert.ok(hits.length>36&&hits.length<72)
  assert.deepEqual(crossings(structuredClone(s),177,512),hits.filter(h=>h.beat>=177))
  assert.deepEqual(hits,[...crossings(s,0,177),...crossings(s,177,512)])
  s.layers[2].muted=true
  assert.deepEqual(crossings(s,0,512),[])
})

test('step accents, pitch, velocity and gate are repeatable',()=>{
  const s={...makeScore('Steps'),chaos:0}
  const base=note(s,0,0)
  s.layers[0].steps=[{pitch:7,accent:true,velocity:50,gate:25}]
  const edited=note(s,0,0)
  assert.equal(edited.midi,base.midi+12)
  assert.equal(edited.gate,.25)
  assert.ok(Math.abs(edited.velocity-base.velocity*.675)<1e-9)
  assert.deepEqual(edited,note(JSON.parse(JSON.stringify(s)),0,0))
})

test('layer edits retain thirty slots, names and independent patterns',()=>{
  let s=makeScore('Edit')
  Object.assign(s.layers[0],{name:'Lead',steps:[{rest:true}]})
  const duplicate=editLayers(s,0,'Duplicate')
  assert.equal(duplicate.layers[1].name,'Lead copy')
  duplicate.layers[1].steps[0].rest=false
  assert.equal(s.layers[0].steps[0].rest,true)
  s={...s,...duplicate}
  s={...s,...editLayers(s,1,'Outward')}
  assert.equal(s.layers[2].name,'Lead copy')
  s={...s,...editLayers(s,2,'Remove')}
  assert.equal(s.layers.length,30)
  assert.equal(s.count,8)
  assert.equal(editLayers({...s,count:30},0,'Add').layers.length,31)
  assert.equal(editLayers({...s,...withVoices(s,maxVoices)},0,'Add'),undefined)
  assert.equal(editLayers({...s,count:2},0,'Remove'),undefined)
  assert.equal(editLayers(s,0,'Inward'),undefined)
})

test('expressive timing agrees with the visual phase and preserves reunions',()=>{
  const s={...makeScore('Timing'),swing:33,seconds:8,bpm:153,count:3}
  ;[13,21,24].forEach((turns,i)=>Object.assign(s.layers[i],{turns,humanize:100,shift:i===0?-100:100}))
  const cycle=cycleBeats(s)
  const hits=crossings(s,0,cycle*50)
  assert.equal(hits.length,50*(13+21+24))
  for(const hit of hits){
    assert.ok(Math.abs(phase(s,hit.i,hit.beat)-hit.k)<1e-8)
    assert.ok(phase(s,hit.i,hit.beat-.00001)<hit.k)
    assert.ok(phase(s,hit.i,hit.beat+.00001)>hit.k)
  }
  const pieces=[]
  for(let j=0;j<2000;j++)pieces.push(...crossings(s,j*cycle/40,(j+1)*cycle/40))
  assert.deepEqual(pieces,hits)
  for(let j=1;j<50;j++)assert.equal(crossings(s,j*cycle,j*cycle+.001).length,3)
})
test('base RPM rounds to integer turns while custom speed wins',()=>{
  const s={...makeScore('Speed'),seconds:300,baseRPM:30,bpm:73}
  s.layers[2].turns=55
  assert.ok(Math.abs(rate(s,0)*s.bpm-30)<1e-8)
  assert.ok(Math.abs(rate(s,1)*s.bpm-30.2)<1e-8)
  assert.ok(Math.abs(rate(s,2)*s.bpm-11)<1e-8)
})
test('bass sounds one octave below the melody',()=>{
  const s=makeScore('Roles')
  const root=note(s,0,0).midi
  s.layers[0].role='Bass'
  assert.equal(note(s,0,0).midi,root-12)
})
test('freeze and glide preserve positions, glide meets on the first boundary and stays aligned',()=>{
  const s={...makeScore('Glide'),seconds:37,bpm:73,count:3,swing:25,grid:.25}
  Object.assign(s.layers[0],{drift:17,phase:320,turns:1})
  Object.assign(s.layers[1],{phase:25,multiplier:1.5,humanize:50})
  const b=525.155
  const frozen=retime(s,b,'freeze'),glide=retime(s,b,'glide'),aligned=retime(s,b,'align')
  const end=cycleBeats(glide)
  assert.equal(reunionBeats(frozen),null)
  assert.equal(reunionBeats(glide),end)
  for(let i=0;i<s.count;i++){
    for(const next of [frozen,glide])assert.ok(Math.abs(phase(next,i,0)-phase(s,i,b)%1)<1e-8)
    assert.equal(phase(aligned,i,0),0)
    for(let j=1;j<=4;j++)assert.ok(Math.abs(phase(glide,i,end*j)-Math.round(phase(glide,i,end*j)))<1e-8)
  }
  for(const h of crossings(glide,0,4*end)){
    assert.ok(Math.abs(phase(glide,h.i,h.beat)-h.k)<1e-8)
  }
})
test('quantization snaps to beat fractions and leaves full reunion untouched',()=>{
  const s={...makeScore('Grid'),grid:.25}
  assert.equal(strikeBeat(s,1,1),3.75)
  assert.equal(strikeBeat(s,1,17),64)
})

test('names and visuals do not interrupt held notes, tempo edits preserve cycle position',()=>{
  const player=new Player({...makeScore('Live'),seconds:30})
  const ctx={currentTime:10}
  // Live edits reschedule through retime (which keeps sounding notes) rather than stop.
  let stops=0
  player.playing=true
  player.mixer={ctx,mix(){},trigger(){},stop(){stops++},retime(){stops++}}
  const next=structuredClone(player.score)
  next.layers[1].name='Strings'
  player.update({...next,view:'Ripples'})
  assert.equal(stops,0)
  player.update({...next,bpm:140})
  assert.equal(stops,1)
  assert.ok(Math.abs(player.beat()/cycleBeats(player.score)-1/3)<1e-9)
  ctx.currentTime=player.origin+20
  assert.ok(Math.abs(player.beat()-cycleBeats(player.score))<1e-9)
})

test('seeking repeatedly cancels scheduled work and replays each boundary once',()=>{
  const player=new Player(frozenPreset('The Great Convergence'))
  const pending=[]
  const ctx={currentTime:0}
  player.mixer={ctx,stop(){pending.length=0},trigger:(_,i,k,t)=>pending.push([i,k,t])}
  player.playing=true
  for(const b of [600,0,1200,600,1800]){
    player.seek(b)
    for(let i=0;i<3;i++){ctx.currentTime+=.025;player.tick()}
    assert.equal(pending.length,12)
    assert.equal(new Set(pending.map(v=>v[0])).size,12)
    for(const [i,k,t] of pending){
      assert.equal(k,(150+i)*b/600)
      assert.ok(Math.abs(t-player.origin)<1e-8)
    }
  }
})
