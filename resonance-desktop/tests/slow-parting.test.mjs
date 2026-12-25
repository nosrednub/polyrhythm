// Slow Parting (Pendulums) and Part slowly (engine/partSlowly.ts): voices a turn apart leave as one line, open
// slowly enough to follow, pass through clear groups and meet again exactly.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,playbackBpm,chordLength,chordWindow,note} from '../src/engine/score.ts'
import {alignClock,crossings,cycleBeats,phase,rate,startBeat} from '../src/engine/rhythm.ts'
import {partSlowly} from '../src/engine/partSlowly.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

const scene=presets.find(p=>p.name==='Slow Parting'),melody=s=>s.layers.map((_,i)=>i).filter(i=>i<s.count&&!['Bass','Drum'].includes(s.layers[i].role))
const lines=(s,b)=>{const at=melody(s).map(i=>phase(s,i,b)%1).sort((a,b)=>a-b);return at.filter((v,k)=>(v-at.at(k-1)+(k?0:1))>1e-6).length}

test('Slow Parting: thirteen bobs leave as one line, gain a wave a minute, pass through clear groups and meet exactly',()=>{
  const s=scene,C=cycleBeats(s),minute=C/12
  assert.equal(playbackBpm(s),s.bpm);assert.equal(s.seconds,720);assert.equal(s.count,13)
  assert.deepEqual(s.layers.slice(0,13).map(l=>l.turns),Array.from({length:13},(_,i)=>60-i))
  // Four groups at three minutes, three at four, two at six, one only at the start and the end.
  assert.deepEqual([0,2,3,4,6,8,9,12].map(m=>lines(s,m*minute)),[1,6,4,3,2,3,4,1])
  assert.equal(alignClock(s,0).period,C)
  // Slow to open: half a minute in, the first and the last are half a swing apart, neighbours a twenty-fourth.
  assert.ok(Math.abs(phase(s,0,minute/2)-phase(s,12,minute/2)-.5)<1e-9)
  // Each chord arrives on the slowest bob's strike, a minute long, just as the first and last swing together.
  let at=0
  for(let k=1;k<=12;k++){
    at=chordWindow(s,at).end
    assert.ok(Math.abs(at/minute-k)<.13,'chord '+k+' at '+at/minute)
    assert.ok(crossings(s,at-1e-6,at+1e-6).some(x=>x.i===12))
  }
  assert.ok(Math.abs(chordLength(s)-minute)<1e-9)
  // Low at the top, rising to the last, a note each under every chord; calm; saved as it is.
  for(let k=0;k<6;k++){const midi=Array.from({length:13},(_,i)=>note(s,i,1,(k+.5)*minute).midi);assert.ok(midi.every((m,j)=>!j||m>midi[j-1]),String(midi))}
  assert.equal(analyze(s).score,100)
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  assert.equal(partSlowly(s).patch,undefined,'it already parts slowly')
})

test('Part slowly: every scene of voices keeps its pace, order, notes and chords, parts by one turn, and says when it meets',()=>{
  for(const s of [...presets,recallDiscovery(76,55,5),recallDiscovery(11,55,8),{...presets.find(p=>p.name==='Low Tide'),slowdown:2}]){
    const p=partSlowly(s)
    if(s.ensemble||s.conversation||s.harmonograph||s.piece){assert.equal(p,null);continue}
    if(s===scene)continue
    const next=validateScore(JSON.parse(JSON.stringify({...s,...p.patch}))),k=60/playbackBpm(s),list=melody(s),pace=v=>list.reduce((n,i)=>n+rate(v,i),0)/list.length
    assert.equal(playbackBpm(next),playbackBpm(s));assert.equal(next.count,s.count)
    // Neighbours one turn apart, never far apart in speed but where an hour is too short for it.
    const turns=[...new Set(list.map(i=>next.layers[i].turns))].sort((a,b)=>a-b)
    assert.deepEqual(turns,Array.from({length:turns.length},(_,i)=>turns[0]+i),s.name)
    assert.deepEqual([p.low,p.high],[turns[0],turns.at(-1)])
    if(p.seconds<3599)assert.ok(p.high/p.low<=1.34&&p.wave>=59.9,s.name+' '+p.low+'–'+p.high)
    assert.ok(Math.abs(pace(next)/pace(s)-1)<.12,s.name+' pace '+pace(s)/k+' → '+pace(next)/k)
    for(const a of list)for(const b of list)if(rate(s,a)>rate(s,b)*1.00001)assert.ok(next.layers[a].turns>next.layers[b].turns,s.name+' keeps the order')
    // One line at the start, and again after the time it names.
    const meet=alignClock(next,0);assert.ok(meet.exact&&meet.period>=cycleBeats(next)-1e-9,s.name)
    assert.equal(lines(next,0),1);assert.equal(lines(next,cycleBeats(next)),1);assert.equal(startBeat({...next,start:undefined}),0)
    assert.ok(Math.abs(chordLength(next)/chordLength(s)-1)<.16,s.name+' chord '+chordLength(s)*k+' → '+chordLength(next)*k)
    assert.equal(partSlowly(next).patch,undefined,s.name+': once is enough')
    assert.ok(Object.keys(p.patch).every(f=>['seconds','layers','settle','epoch','grid','chordSpan','chordRuns','unfold'].includes(f)))
  }
  // Copies set apart on one speed take turns of their own; voices moving as one stay one; a single voice has nothing to part.
  const tide=presets.find(p=>p.name==='Low Tide'),same=tide.layers.map((l,i)=>({...l,turns:6,phase:i<4?0:i*20}))
  const p=partSlowly({...tide,layers:same});assert.equal(new Set(p.patch.layers.slice(0,4).map(l=>l.turns)).size,1);assert.equal(p.high-p.low,6)
  assert.equal(partSlowly({...tide,count:1}),null)
  const unison=partSlowly({...tide,layers:tide.layers.map(l=>({...l,turns:6,phase:0}))});assert.equal(unison.high-unison.low,9)
})
