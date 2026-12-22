// Discovery v5: one structure, related groups, the bass on the chord clock.
// The structure, the start, the conductor and the sweeps are checked here;
// the calm bar for Shuffle is in musicality.test.mjs. Reasons: docs/musicality.md
// ("Structure (Discovery v5)").
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chordWindow,chordAt,note} from '../src/engine/score.ts'
import {discoveryV4,discoveryV5,recallDiscovery,surprise,structureOf,v5Relations,v5Bands,v5Notes,progressionBank} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {crossings,cycleBeats,rate} from '../src/engine/rhythm.ts'
import {population} from '../src/engine/ensemble.ts'
import {sweepOrder,analyze,calm} from '../src/engine/musicality.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)
const scenes=new Map()
const v5=seed=>{if(!scenes.has(seed))scenes.set(seed,discoveryV5(seed,55));return scenes.get(seed)}
const swings=s=>['Pendulums','Strings'].includes(s.view)?2:1
const voices=s=>s.ladderGroups.map((g,k)=>{const from=s.ladderGroups.slice(0,k).reduce((a,x)=>a+x.size,0);return Array.from({length:g.size},(_,x)=>from+x)})
// A scene's mood, from its progression's name.
const moodOf=s=>progressionBank.find(p=>p.name===s.name.split(' · ')[1]).mood
const pinned=JSON.parse(readFileSync(new URL('./fixtures/discovery-v5.json',import.meta.url),'utf8'))
const pinnedOptions={steered:{mood:'Night',key:5,arrangement:'Voices',notes:[16,18]},patterns:{arrangement:'Patterns'},large:{notes:[60,88],arrangement:'Voices'}}

test('v5 is deterministic, Shuffle and Recall use it, v4 still recalls as v4',()=>{
  const a=discoveryV5(41207,40)
  discoveryV5(3,9);surprise(12);discoveryV4(41207,40)
  assert.deepEqual(discoveryV5(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,5),a)
  assert.equal(a.discoveryVersion,5)
  assert.equal(surprise(33).discoveryVersion,5)
  assert.equal(recallDiscovery(41207,40,4).discoveryVersion,4)
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV5(bad,50))
})

test('v5 numbers are pinned: a v5 number recalls the same scene forever',()=>{
  for(const [key,scene] of Object.entries(pinned)){
    const seed=Number(key.split(' ').at(-1)),kind=key.split(' ')[0]
    assert.equal(JSON.stringify(discoveryV5(seed,55,pinnedOptions[kind])),JSON.stringify(scene),key)
  }
})

test('one structure: every band plays one run of consecutive turns, or twice it',()=>{
  for(const seed of seeds(120)){
    const s=v5(seed),where='seed '+seed
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,where)
    if(s.ensemble){assert.equal(s.sweepOrder,undefined);continue}
    assert.equal(s.cleanLadder,true);assert.equal(s.sweepOrder,'Rising');assert.equal(s.pitchLayout,'Low inside')
    const [bass,...bands]=voices(s),turns=i=>s.layers[i].turns
    assert.ok(bass.every(i=>s.layers[i].role==='Bass'),where)
    assert.ok(bands.length>=1&&bands.every(b=>b.length===bands[0].length),where+': bands of one size')
    const k=bands[0].length,run=Math.min(...bands.flat().map(turns))
    assert.ok(run>=k,where+': the run starts at N ≥ k, so a doubled band never shares a count with it')
    const plan=v5Bands(v5Relations[moodOf(s)],bands.length,swings(s))
    bands.forEach((b,g)=>{
      const m=plan[g].speed
      // Fastest lane first: m·(N+k−1), …, m·N.
      assert.deepEqual(b.map(turns),Array.from({length:k},(_,x)=>m*(run+k-1-x)),where+' band '+g)
      // Bands of one speed start evenly spaced: rotations of each other.
      for(const i of b)assert.ok(Math.abs(s.layers[i].phase-360*plan[g].phase)<1e-6,where+' band '+g+' phase')
    })
    assert.ok(bass.every(i=>s.layers[i].phase===0),where)
  }
})

test('rotations start evenly spaced: strikes 1/c of a strike apart, drawn as a symmetric figure',()=>{
  let rotations=0
  for(const seed of seeds(120)){
    const s=v5(seed)
    if(s.ensemble)continue
    const [,...bands]=voices(s),w=swings(s)
    const speeds=bands.map(b=>s.layers[b[b.length-1]].turns/s.layers[bands[0][bands[0].length-1]].turns)
    for(const m of new Set(speeds)){
      const same=bands.filter((_,g)=>speeds[g]===m),c=same.length,where='seed '+seed+' speed '+m
      if(c<2)continue
      rotations++
      const p=same.map(b=>s.layers[b[0]].phase/360)
      // Time to each band's next strike, in strikes: 0, 1/c, 2/c, … in some order.
      const next=p.map(x=>(((-x)%(1/w))+1/w)%(1/w)*w).sort((a,b)=>a-b)
      next.forEach((x,j)=>assert.ok(Math.abs(x-next[0]-j/c)<1e-6,where+' '+next))
      if(w===1){
        // Orbits: arms evenly round the circle, so they balance.
        assert.ok(Math.hypot(p.reduce((a,x)=>a+Math.cos(2*Math.PI*x),0),p.reduce((a,x)=>a+Math.sin(2*Math.PI*x),0))<1e-6,where)
      }else{
        // Pendulums and Strings: as far to one side of the line as to the other.
        assert.ok(Math.abs(p.reduce((a,x)=>a+Math.sin(2*Math.PI*x),0))<1e-6,where+' '+p)
      }
    }
  }
  assert.ok(rotations>40,String(rotations))
})

test('the bass conducts: every chord change is a strike of the slowest bass, and it sounds the new chord',()=>{
  let changes=0
  for(const seed of seeds(80)){
    const s=v5(seed)
    if(s.ensemble)continue
    const C=cycleBeats(s),spb=60/s.bpm
    const strikes=crossings(s,0,2*C).filter(h=>h.i===0).map(h=>h.beat).filter(b=>b>1e-9)
    const bounds=[]
    for(let w=chordWindow(s,0);w.end<2*C-1e-6;w=chordWindow(s,w.end+1e-9))bounds.push(w.end)
    assert.equal(strikes.length,bounds.length,'seed '+seed+': one change per conductor strike')
    bounds.forEach((b,j)=>{
      assert.ok(Math.abs(strikes[j]-b)*spb<.001,'seed '+seed+' change '+j)
      assert.equal(chordAt(s,strikes[j]).index,chordAt(s,b+1e-6).index,'seed '+seed+' strike '+j+' sounds the new chord')
      changes++
    })
    // A whole number of progressions a cycle, chords of 40 s or more.
    assert.equal(Math.round(1/s.chordSpan)%s.progression.length,0,'seed '+seed)
    assert.ok(C*s.chordSpan*spb>=40-1e-9,'seed '+seed)
    // The conductor is the deepest voice and the slowest bass.
    const bass=s.ladderGroups[0].size
    for(let i=1;i<bass;i++){
      assert.equal(s.layers[i].turns,2*s.layers[0].turns,'seed '+seed+': the second bass strikes twice as often')
      assert.ok(note(s,0,0,0).midi<note(s,i,0,0).midi)
    }
  }
  assert.ok(changes>1000,String(changes))
})

test('every sweep climbs: the first after the start and after each line-up, inside to outside',()=>{
  for(const seed of seeds(60)){
    const o=sweepOrder(v5(seed)),where='seed '+seed
    assert.ok(o.first>=.9&&o.firstWorst>=.9,where+' '+JSON.stringify(o))
    if(o.later!==null)assert.ok(o.later>=.85,where+' '+JSON.stringify(o))
    assert.equal(o.lanes,1,where)
  }
})

test('notes range: counts stay in range up to 87, held near two strikes a second, calm and in register',()=>{
  for(const [lo,hi] of [[8,14],[v5Notes[0],v5Notes[1]],[31,40],[60,88]])for(const seed of seeds(8)){
    const s=discoveryV5(seed,55,{notes:[lo,hi],arrangement:'Voices'}),where=`seed ${seed} ${lo}–${hi}`
    assert.ok(s.count>=lo&&s.count<=hi,where+': '+s.count)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,where)
    const r=analyze(s,{cycles:1,maxSeconds:3600})
    assert.ok(r.rhythm.perSecondMean<=2.1,where+' '+r.rhythm.perSecondMean)
    for(const id of ['duplicateVoices','sharedPitchVoices','semitoneClusters','minorNinthClusters','mudClusters','bedRubClusters','roughnessP95','chordMin'])
      assert.ok(r.checks.find(c=>c.id===id).pass,where+' '+id)
    assert.ok(r.pitch.low>=28&&r.pitch.high<=96,where)
  }
})

test('Keep rhythm from a v5 scene keeps its structure exactly where the new chords hold it; otherwise v4 groups that still rise',()=>{
  let exact=0,fallback=0
  for(const seed of seeds(40)){
    const source=v5(seed)
    if(source.ensemble)continue
    for(const mood of ['Dawn','Night','Glass']){
      const next=discoveryV5(seed+1,55,{keepRhythmFrom:source,mood}),where=`seed ${seed} ${mood}`
      assert.deepEqual(validateScore(JSON.parse(JSON.stringify(next))),next,where)
      assert.deepEqual(recallDiscovery(seed+1,55,5,next.discoveryOptions),next,where)
      assert.equal(next.sweepOrder,'Rising',where)
      const r=analyze(next)
      assert.equal(r.pitch.duplicateVoices,0,where)
      if(next.discoveryOptions.rhythm.groups){
        exact++
        assert.deepEqual(next.discoveryOptions.rhythm,structureOf(source),where)
        assert.deepEqual(next.layers.slice(0,next.count).map(l=>[l.turns,l.phase]),source.layers.slice(0,source.count).map(l=>[l.turns,l.phase]),where)
        assert.equal(next.seconds,source.seconds)
      }else{
        // Kept as v4 keeps a rhythm from another version: its turns, slow to fast, in v4's groups.
        fallback++
        const own=new Set(source.layers.slice(0,source.count).map(l=>l.turns))
        assert.ok(next.layers.slice(0,next.count).every(l=>own.has(l.turns)),where)
        assert.equal(next.seconds,source.seconds,where)
      }
    }
  }
  assert.ok(exact>fallback,JSON.stringify({exact,fallback}))
  const older=discoveryV5(9,55,{keepRhythmFrom:discoveryV4(4,55)})
  assert.equal(older.discoveryVersion,5);assert.equal(older.sweepOrder,'Rising')
  assert.deepEqual(recallDiscovery(9,55,5,older.discoveryOptions),older)
})

test('patterns rise: each phrase starts on its lowest step',()=>{
  let n=0
  for(const seed of seeds(60)){
    const s=discoveryV5(seed,55,{arrangement:'Patterns'})
    if(!s.ensemble)continue
    n++
    const m=s.ensemble.motif
    assert.ok(m.every((x,j)=>!j||x>m[j-1]),'seed '+seed+' '+m)
    assert.equal(population(s.ensemble)>=8,true)
  }
  assert.ok(n>40)
})
