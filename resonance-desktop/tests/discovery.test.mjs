import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discovery,note,chordAt,scales,keys,playbackBpm} from '../src/engine/score.ts'
import {discoveryV2,recallDiscovery,surprise,progressionBank,moods,v2Scales,rhythmFamilies,familyTurns,transposeProgression} from '../src/engine/discovery.ts'
import {parseProgression,parseChord} from '../src/engine/chords.ts'
import {validateScore} from '../src/engine/library.ts'
import {crossings,cycleBeats,reunionBeats} from '../src/engine/rhythm.ts'

// Snapshot taken before the v2 generator existed. Old discovery numbers must
// recall exactly the same scene forever, so this fixture is never regenerated.
const v1=JSON.parse(readFileSync(new URL('./fixtures/discovery-v1.json',import.meta.url),'utf8'))
const v2=JSON.parse(readFileSync(new URL('./fixtures/discovery-v2.json',import.meta.url),'utf8'))
const mod12=n=>((n%12)+12)%12
const seeds=(n,from=0)=>Array.from({length:n},(_,i)=>from+i*197%100000)

test('Discovery v1 numbers recall bit-for-bit identical scenes',()=>{
  for(const [seed,scene] of Object.entries(v1)){
    assert.equal(JSON.stringify(discovery(Number(seed),55)),JSON.stringify(scene),'seed '+seed)
    assert.equal(JSON.stringify(recallDiscovery(Number(seed),55,1)),JSON.stringify(scene),'seed '+seed)
  }
})
test('Discovery v2 numbers are pinned, deterministic and independent of earlier calls',()=>{
  for(const [seed,scene] of Object.entries(v2))
    assert.equal(JSON.stringify(discoveryV2(Number(seed),55)),JSON.stringify(scene),'seed '+seed)
  const a=discoveryV2(41207,40)
  discoveryV2(3,9);surprise(12);discovery(41207,40)
  assert.deepEqual(discoveryV2(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,2),a)
  assert.deepEqual({...discoveryV2(41207,90),volume:40},a)
  assert.equal(surprise(33).discoveryVersion,3)
  assert.equal(surprise(33).volume,33)
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV2(bad,50))
})
test('v2 names carry the number and the progression name',()=>{
  for(const seed of seeds(50)){
    const s=discoveryV2(seed,50)
    const match=s.name.match(/^Discovery (\d+) · (.+)$/)
    assert.ok(match,s.name)
    assert.equal(Number(match[1]),seed)
    assert.ok(progressionBank.some(p=>p.name===match[2]),s.name)
  }
})
test('every v2 setting survives a JSON round trip through validation unchanged',()=>{
  for(const seed of seeds(500)){
    const s=discoveryV2(seed,55)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,'seed '+seed)
  }
  assert.throws(()=>validateScore({...discoveryV2(1,55),discoveryVersion:4}))
})

test('the progression bank: original, varied, and parsable in all twelve keys',()=>{
  assert.ok(progressionBank.length>=30)
  assert.equal(new Set(progressionBank.map(p=>p.name)).size,progressionBank.length)
  for(const mood of moods)assert.ok(progressionBank.filter(p=>p.mood===mood).length>=5,mood)
  for(const p of progressionBank){
    const own=parseProgression(p.text,0,p.mode)
    assert.deepEqual(own.errors,[],p.name)
    assert.ok(own.chords.length>=4&&own.chords.length<=8,p.name)
    assert.ok(new Set(own.chords.map(c=>c.name)).size>=4,p.name+' is not just a vamp')
    // Most chord tones agree with the declared mode; the rest are borrowed colour.
    const tones=own.chords.flatMap(c=>c.tones.map(t=>mod12(c.root+t)))
    assert.ok(tones.filter(pc=>scales[p.mode].includes(pc)).length/tones.length>=.8,p.name)
    // Extended harmony throughout, not bare triads.
    assert.ok(own.chords.filter(c=>c.tones.length>=4||c.label.includes('sus')||c.bass!==undefined).length>=own.chords.length/2,p.name)
    for(let key=0;key<12;key++){
      const text=transposeProgression(p.text,key)
      for(const scale of v2Scales){
        const moved=parseProgression(text,key,scale)
        assert.deepEqual(moved.errors,[],p.name+' in '+keys[key]+' '+scale)
        moved.chords.forEach((c,i)=>{
          assert.equal(c.root,mod12(own.chords[i].root+key))
          assert.deepEqual(c.tones,own.chords[i].tones)
          assert.ok(c.label.length<=16)
        })
      }
    }
  }
})

// Consonance: the pad never stacks a semitone between neighbouring tones,
// every voicing names a chord that parses back to the same notes, and the
// melody cannot add a rogue semitone (chaos and harmony < 100 never combine).
test('500 seeds: allowed scales, a progression, clean pads and no rogue notes',()=>{
  for(const seed of seeds(500)){
    const s=discoveryV2(seed,55)
    assert.ok(v2Scales.includes(s.scale),s.scale)
    assert.ok(!['Diminished','Whole tone','Blues','Phrygian','Harmonic minor'].includes(s.scale))
    assert.ok(['Fixed','Rise','Bounce'].includes(s.mode),s.mode)
    assert.ok(s.progression.length>=4&&Object.keys(s.voicings).length===s.progression.length)
    assert.equal(s.chaos*(100-s.harmony),0,'seed '+seed)
    assert.ok(s.chaos<=6&&s.harmony>=90)
    assert.ok(s.resonance>=40&&s.resonance<=75)
    for(const v of Object.values(s.voicings)){
      const parsed=parseChord(keys[v.root]+v.label,s.root,s.scale)
      assert.ok(!('error' in parsed),v.label)
      assert.deepEqual(new Set(parsed.tones.map(t=>mod12(t))),new Set(v.tones.map(t=>mod12(t))),keys[v.root]+v.label)
      const pad=[...v.tones].sort((a,b)=>a-b).map(t=>48+v.root+t)
      for(let j=1;j<pad.length;j++){
        assert.notEqual(pad[j]-pad[j-1],1,`seed ${seed} ${keys[v.root]+v.label} ${pad}`)
        if(pad[j-1]<55)assert.ok(pad[j]-pad[j-1]>=3,`low cluster, seed ${seed} ${pad}`)
      }
      // The pad rests on the root, the fifth or the written bass.
      const floor=mod12(pad[0]-48-v.root)
      assert.ok([0,7,3,4,2,5].includes(floor)||v.bass!==undefined&&mod12(v.bass-v.root)===floor,`seed ${seed} floor ${floor}`)
    }
  }
})

// Mud check. Over one full pass of the progression, group every strike by
// time. At each coincidence (two or more voices together, full alignments
// included) gather the struck notes plus the chord's bass part.
// Rule: no two notes a semitone apart with the lower one below C4 (MIDI 60),
// and below C3 (MIDI 48) no two different notes closer than a minor third.
// Upper-register semitones (a major seventh rubbing the octave) are allowed.
// Every struck note must also be a tone of the sounding chord, never clamped.
test('coincidences and full alignments are chord tones free of low clusters',()=>{
  let full=0,together=0
  for(const seed of seeds(500)){
    const s=discoveryV2(seed,55)
    if(s.ensemble)continue
    const groups=new Map()
    for(const h of crossings(s,0,s.progression.length*cycleBeats(s))){
      const key=Math.round(h.beat*1e6)
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(h)
    }
    for(const hits of groups.values()){
      if(hits.length<2)continue
      together++
      if(hits.length===s.count)full++
      const b=hits[0].beat,chord=chordAt(s,b)
      const notes=hits.map(h=>note(s,h.i,h.k,h.beat).midi)
      for(const n of notes){
        assert.ok(n>24&&n<108,`clamped ${n}, seed ${seed}`)
        assert.ok(chord.custom.tones.some(t=>mod12(chord.custom.root+t)===mod12(n)),`seed ${seed}: ${n} outside ${chord.name}`)
      }
      const all=[...new Set([...notes,chord.bass])].sort((a,b)=>a-b)
      for(let x=0;x<all.length;x++)for(let y=x+1;y<all.length;y++){
        const gap=all[y]-all[x]
        assert.ok(!(gap===1&&all[x]<60),`seed ${seed} beat ${b}: semitone ${all[x]}/${all[y]} in ${all}`)
        assert.ok(!(all[y]<48&&gap<3),`seed ${seed} beat ${b}: low cluster ${all[x]}/${all[y]} in ${all}`)
      }
    }
  }
  assert.ok(full>1000&&together>full,full+' '+together)
})
test('every struck note in whole cycles stays a chord tone below the clamp',()=>{
  for(const seed of seeds(40,7)){
    const s=discoveryV2(seed,55)
    const end=Math.min(s.progression.length,3)*cycleBeats(s)
    for(const h of crossings(s,0,end)){
      const n=note(s,h.i,h.k,h.beat)
      assert.equal(n.rogue,false)
      assert.ok(n.midi>24&&n.midi<108,`seed ${seed}: ${n.midi}`)
      // A Strike-clock conductor resolves the outgoing chord at the boundary.
      const chords=[chordAt(s,h.beat),chordAt(s,Math.max(0,h.beat-1e-6))]
      assert.ok(chords.some(c=>c.custom.tones.some(t=>mod12(c.custom.root+t)===mod12(n.midi))),`seed ${seed}`)
    }
  }
})

test('rhythm: families, 8–24 voices, long slow cycles and chord changes on simple fractions',()=>{
  assert.deepEqual(familyTurns('Consecutive',4,5),[5,6,7,8])
  assert.deepEqual(familyTurns('Harmonic',4,1),[1,2,3,4])
  assert.deepEqual(familyTurns('Odd ladder',3,2),[5,7,9])
  assert.deepEqual(familyTurns('Golden',5,3),[4,6,7,9,11])
  assert.deepEqual(familyTurns('Silver',5,3),[4,5,7,8,10])
  const gcd=(a,b)=>b?gcd(b,a%b):a
  for(const family of rhythmFamilies)for(const start of [1,2,3,4,5,6,7,8,12])for(const n of [8,13,24])
    assert.equal(familyTurns(family,n,start).reduce(gcd),1,family+' '+start+' '+n)
  let grouped=0
  for(const seed of seeds(300)){
    const s=discoveryV2(seed,55)
    if(s.ensemble){
      grouped++
      assert.equal(s.ensemble.strikeLine,'Straight')
      assert.equal(s.ensemble.order,'Custom')
      assert.equal(s.chordSpan,1)
      continue
    }
    const seconds=s.seconds*(s.slowdown??1)
    assert.ok(seconds>=180&&seconds<=600,String(seconds))
    // Every voice meets once per cycle; Pendulums and Strings also meet halfway.
    const reunion=reunionBeats(s)*60/playbackBpm(s)/(['Pendulums','Strings'].includes(s.view)?2:1)
    assert.ok(reunion>=180&&reunion<=600,`seed ${seed}: all voices meet every ${reunion}s`)
    assert.ok(s.layers.slice(0,s.count).every(l=>(l.steps??[]).every(step=>step.probability===undefined)),'no rests')
    assert.ok(s.count>=8&&s.count<=24)
    assert.ok(s.bpm<=40)
    assert.ok([1,1/2,1/4,1/8].includes(s.chordSpan),String(s.chordSpan))
    const turns=s.layers.slice(0,s.count).map(l=>l.turns)
    assert.ok(turns.every((t,i)=>!i||t>turns[i-1]),'slowest voices first')
    // Register = size: slower voices never sit above faster ones on average.
    const calm={...s,chaos:0}
    const mid=s.layers.slice(0,s.count).map((l,i)=>{
      const p=Object.keys(s.voicings).map(c=>note(calm,i,0,(+c+.5)*chordLengthBeats(s)).midi)
      return p.reduce((a,b)=>a+b,0)/p.length
    })
    for(let i=1;i<mid.length;i++)assert.ok(mid[i]>=mid[i-1]-1e-9,`seed ${seed}: voice ${i} below voice ${i-1}`)
  }
  assert.ok(grouped>=40&&grouped<=110,String(grouped))
})
function chordLengthBeats(s){return cycleBeats(s)*s.chordSpan}

test('note density stays calm',()=>{
  for(const seed of seeds(60,3)){
    const s=discoveryV2(seed,55)
    const beats=cycleBeats(s),seconds=beats*60/playbackBpm(s)
    const rate=crossings(s,0,beats).length/seconds
    assert.ok(rate>=.15&&rate<=3.5,`seed ${seed}: ${rate.toFixed(2)} notes per second`)
  }
})

test('variety across 200 seeds',()=>{
  const all=seeds(200).map(seed=>discoveryV2(seed,55))
  const names=new Set(all.map(s=>s.name.split(' · ')[1]))
  assert.ok(names.size>=25,String(names.size))
  const used=new Set(all.map(s=>progressionBank.find(p=>p.name===s.name.split(' · ')[1]).mood))
  assert.deepEqual([...used].sort(),[...moods].sort())
  const views=new Set(all.filter(s=>!s.ensemble).map(s=>s.view))
  assert.deepEqual([...views].sort(),['Cascade','Lissajous','Orbits','Pendulums','Ripples','Strings'])
  assert.ok(new Set(all.map(s=>s.root)).size===12)
  assert.ok(new Set(all.map(s=>s.scale)).size>=6)
  for(const field of ['sound','bassSound','palette'])assert.ok(new Set(all.map(s=>s[field])).size>=3,field)
  assert.ok(all.every(s=>['Glass','Felt','Marimba','Pad'].includes(s.sound)))
  assert.ok(all.every(s=>['Bowed bass','Pipe organ','Sub bass'].includes(s.bassSound)))
  assert.ok(all.some(s=>s.layers.some(l=>l.role==='Bass')))
})
