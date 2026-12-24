import test from 'node:test'
import assert from 'node:assert/strict'
import {openingScene, chordAt, chordLength, note, presets} from '../src/engine/score.ts'
import {Player} from '../src/engine/audio.ts'
import {cycleBeats,turns} from '../src/engine/rhythm.ts'

test('Still Water follows the four roots and resolves back to D minor',()=>{
  // Each chord lasts the whole 48 s cycle (24 s until 0.10).
  const s=openingScene
  assert.equal(chordLength(s),48)
  const chords=[0,48,96,144,192].map(b=>chordAt(s,b))
  assert.deepEqual(chords.map(c=>c.name),['Dm','B♭','F','C','Dm'])
  assert.deepEqual(chords.map(c=>c.bass),[38,34,41,36,38])
  assert.equal(chordAt(s,47.999).name,'Dm')
  // The fastest voice (9 turns) plays the lowest note, the root (sweepOrder Rising).
  assert.deepEqual(chords.map((_,i)=>note(s,7,0,i*48).midi%12),[2,10,5,0,2])
  assert.equal(chordLength({...s,chordSpan:.5}),24)
})
test('one simulated hour schedules each chord once, even when no orbit strikes',()=>{
  const s={...openingScene,chordSpan:.125}
  const p=new Player(s),ctx={currentTime:0},heard=[]
  p.mixer={ctx,sustain:(_,b,t,d)=>heard.push([b,t,d]),trigger(){}}
  p.playing=true
  for(let n=0;n<144000;n++){ctx.currentTime=n/40;p.tick()}
  assert.equal(heard.length,601)
  heard.forEach((v,i)=>assert.deepEqual(v,[6*i,6*i,6]))
})
test('mid-chord playback resumes only the remaining duration',()=>{
  const p=new Player(openingScene),heard=[]
  p.mixer={ctx:{currentTime:0},stop(){},trigger(){},sustain:(_,b,t,d)=>heard.push([b,d])}
  p.playing=true;p.seek(35)
  assert.deepEqual(heard,[[35,13]])
})
test('5/7/11 uses a two-minute cycle with no orbit faster than ten seconds per turn',()=>{
  const s=presets.find(p=>p.name==='Five · Seven · Eleven')
  assert.deepEqual([0,1,2].map(i=>turns(s,i)),[5,7,11])
  assert.equal(cycleBeats(s)*60/s.bpm,120)
  assert.ok(s.seconds/11>10)
})
