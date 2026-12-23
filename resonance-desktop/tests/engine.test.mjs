import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,note,scales,timeLabel} from '../src/engine/score.ts'
import {surprise} from '../src/engine/discovery.ts'
import {crossings,phase,turns,cycleBeats,reunionBeats} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {frozenPreset} from './presets-0.10.mjs'

// The 0.10 Great Convergence (12 voices, 150–161 turns) is the timing fixture.
const convergence=frozenPreset('The Great Convergence')

test('every preset converges at the specified beat',()=>{
 // Back at its starting angle: turns a cycle past its starting offset (Long Arc glides its offsets away).
 // A Conversation's rings meet at every phrase end instead (conversation.test.mjs); a Harmonograph swings again each drawing (harmonograph.test.mjs); a piece starts its ground again (pieces.test.mjs); copies that part meet after their laps (parting.test.mjs).
 for(const s of presets.filter(p=>!p.conversation&&!p.harmonograph&&!p.piece&&!p.ensemble?.parting))for(let i=0;i<s.count;i++)assert.ok(Math.abs(phase(s,i,cycleBeats(s))-(s.layers[i].turns??s.cycle/4+i)-(s.settle?0:s.layers[i].phase/360))<1e-9)
 const s=presets.find(p=>p.name==='The Great Convergence')
 assert.equal(timeLabel(s.cycle*60/s.bpm),'05:00')
})
test('adjacent windows partition each full cycle exactly',()=>{
 for(const cycle of [16,32,64,128,256,480,512,1024]){
   const s={...convergence,cycle}
   const all=crossings(s,0,cycle),windows=[]
   for(let j=0;j<673;j++)windows.push(...crossings(s,j*cycle/673,(j+1)*cycle/673))
   assert.deepEqual(windows,all)
   assert.equal(all.length,12*cycle/4+66)
   assert.equal(crossings(s,cycle,cycle+.001).length,12)
 }
})
test('phase and mute alter crossing times',()=>{
 const s=structuredClone(presets[0])
 s.layers[0].phase=90;s.layers[1].muted=true
 assert.deepEqual(crossings(s,0,4).filter(h=>h.i<2),[{i:0,k:1,beat:3}])
})
test('fully harmonic notes are repeatable and in scale',()=>{
 for(const scale of Object.keys(scales)){
   const s={...convergence,scale,mode:'Wander',chaos:100}
   for(let i=0;i<12;i++)for(let k=0;k<50;k++){
     const x=note(s,i,k)
     assert.deepEqual(x,note(s,i,k))
     assert.ok(scales[scale].includes((x.midi-s.root)%12))
   }
 }
})
test('shuffle preserves volume and isolates layers',()=>{
 const s=surprise(32)
 s.layers[0].muted=true
 assert.equal(s.volume,32)
 assert.ok(presets.every(p=>!p.layers[0].muted))
})
test('live scheduler matches the analytical score over five minutes',()=>{
 const s=convergence,p=new Player(s),heard=[]
 const ctx={currentTime:0}
 p.mixer={ctx,trigger:(_,i,k,t)=>heard.push([i,k,t])}
 p.playing=true
 for(let j=0;j<=12000;j++){ctx.currentTime=j/40;p.tick()}
 const expected=crossings(s,0,s.cycle+.001)
 assert.equal(heard.length,expected.length)
 expected.forEach(({i,k,beat},j)=>{
   assert.deepEqual(heard[j].slice(0,2),[i,k])
   assert.ok(Math.abs(heard[j][2]-beat*60/s.bpm)<1e-8)
 })
})
test('long interruption skips stale events without a burst',()=>{
 const p=new Player(convergence),hits=[]
 p.mixer={ctx:{currentTime:89},trigger:(_,i,k,t)=>hits.push(t)}
 p.playing=true;p.tick()
 assert.ok(hits.length<=12&&hits.every(t=>t>=89))
})

test('Great Convergence makes 150 through 161 turns in 300 seconds (0.10 copy)',()=>{
 const s=convergence
 assert.equal(reunionBeats(s)*60/s.bpm,300)
 for(let i=0;i<12;i++) assert.equal(turns(s,i),150+i)
 assert.equal(crossings(s,0,cycleBeats(s)).length,1866)
})
test('Great Convergence now makes 60 through 71 turns and still meets at five minutes',()=>{
 const s=presets.find(p=>p.name==='The Great Convergence')
 assert.equal(reunionBeats(s)*60/s.bpm,300)
 for(let i=0;i<12;i++) assert.equal(turns(s,i),60+i)
 assert.equal(crossings(s,0,cycleBeats(s)).length,786)
})
test('timed scores retain duration across tempos and reunite on fractional beats',()=>{
 for(const seconds of [8,30,37,300,600,3600])for(const bpm of [40,73,160]){
   const s={...convergence,seconds,bpm}
   const end=cycleBeats(s)
   assert.ok(Math.abs(reunionBeats(s)*60/bpm-seconds)<1e-8)
   assert.equal(crossings(s,end,end+.001).length,12)
   assert.equal(crossings(s,end-.001,end).length,0)
 }
})
test('custom counts reveal earlier reunions and respect phase and speed limits',()=>{
 const s={...structuredClone(presets[0]),count:2,seconds:30}
 s.layers[0].turns=10
 s.layers[1].turns=15
 assert.equal(reunionBeats(s),cycleBeats(s)/5)
 assert.equal(crossings(s,0,cycleBeats(s)).length,25)
 s.layers[1].phase=15
 assert.equal(reunionBeats(s),null)
 s.layers[0].turns=100
 assert.equal(turns(s,0),90)
 s.seconds=60
 assert.equal(turns(s,0),100)
})
