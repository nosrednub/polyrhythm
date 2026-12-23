import test from 'node:test'
import assert from 'node:assert/strict'
import {tidalLoom,presets,note,expandScore,maxVoices,baseVoices,makeScore,withVoices} from '../src/engine/score.ts'
import {cycleBeats,phase,turns,nextPartial,reunionBeats,crossings} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {editLayers} from '../src/engine/layers.ts'

for(const s of [tidalLoom,presets.find(p=>p.name==='Quiet Symmetry')]){
  test(s.name+' separates, partially aligns and returns to phase together',()=>{
    const duration=cycleBeats(s)
    assert.equal(reunionBeats(s),duration)
    assert.equal(nextPartial(s,0).voices.length,2)
    const positions=new Set()
    for(let i=0;i<s.count;i++){
      positions.add(Math.round((phase(s,i,duration/s.count)%1)*10000))
      assert.ok(Math.abs(phase(s,i,duration)-turns(s,i))<1e-8)
      assert.ok(Number.isFinite(note(s,i,0).midi))
    }
    assert.equal(positions.size,s.count)
    assert.equal(crossings(s,0,.001).length,s.count)
  })
  test(s.name+' virtual hour keeps the note and chord clocks aligned',()=>{
    const player=new Player(s),ctx={currentTime:0}
    let played=0,chords=0
    const last=Array(s.count).fill(-1)
    player.mixer={ctx,trigger:(_,i,k,t)=>{
      const pos=phase(s,i,t*s.bpm/60)
      const pass=Math.round(pos*(s.view==='Strings'?2:1))
      assert.ok(pass>last[i])
      assert.ok(Math.abs(pos-pass/(s.view==='Strings'?2:1))<1e-7)
      assert.equal(k,Math.floor(pos+1e-7))
      last[i]=pass;played++
    },sustain:(_,b,t)=>{assert.ok(Math.abs(t-chords*s.seconds*s.chordSpan)<1e-8);chords++},swell(){}}
    player.playing=true
    for(let j=0;j<144000;j++){ctx.currentTime=j/40;player.tick()}
    assert.equal(chords,3600/(s.seconds*s.chordSpan)+1)
    assert.equal(played,crossings(s,0,3600*s.bpm/60+.001).length)
  })
}
test('older 12-slot scores expand without altering existing notes or patterns',()=>{
  const old=structuredClone(tidalLoom)
  old.count=12;old.layers.length=12
  const expanded=expandScore(old)
  assert.deepEqual(expanded.layers.slice(0,12),old.layers)
  assert.equal(expanded.layers.length,baseVoices)
  assert.equal(old.layers.length,12)
  assert.equal(expandScore(expanded),expanded)
  const added=editLayers(expanded,0,'Add')
  assert.equal(added.count,13)
  const full={...makeScore('Large'),count:30}
  // Past the stored layers Add and Duplicate grow the scene, up to maxVoices.
  assert.equal(editLayers(full,29,'Duplicate').layers.length,31)
  const most={...full,...withVoices(full,maxVoices)}
  assert.equal(editLayers(most,maxVoices-1,'Duplicate'),undefined)
  assert.equal(editLayers(most,0,'Add'),undefined)
  assert.equal(editLayers(full,29,'Outward'),undefined)
  for(let i=0;i<30;i++)assert.ok(Number.isFinite(note(full,i,0).midi))
})
