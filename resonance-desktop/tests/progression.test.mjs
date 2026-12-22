import test from 'node:test'
import assert from 'node:assert/strict'
import {openingScene,chordAt,note} from '../src/engine/score.ts'
import {applyProgression,progressionText} from '../src/engine/progression.ts'
import {validateScore} from '../src/engine/library.ts'

const still=()=>structuredClone(openingScene)

test('written chord names replace the sequence and play with their own roots and slash bass',()=>{
  const s=still()
  const next={...s,...applyProgression(s,'Am G C/E F',false)}
  assert.equal(next.progression.length,4)
  const length=chordAt(next,0).end-chordAt(next,0).start
  const chords=[0,1,2,3].map(i=>chordAt(next,i*length+.01))
  assert.deepEqual(chords.map(c=>c.name),['Am','G','C/E','F'])
  // C/E puts E in the bass; the other chords keep their roots.
  assert.deepEqual(chords.map(c=>(c.bass-31+7)%12),[9,7,4,5])
  assert.deepEqual(chords[2].pad.map(m=>m%12).sort((a,b)=>a-b),[0,4,7])
  assert.ok(chords.every((c,i)=>c.pad.every(m=>[[9,0,4],[7,11,2],[0,4,7],[5,9,0]][i].includes(m%12))))
})

test('roman numerals follow the key and scale, and smooth voice leading holds shared notes',()=>{
  const s=still() // D minor
  const written={...s,...applyProgression(s,'i–VI–III–VII',false)}
  assert.deepEqual([0,1,2,3].map(i=>written.voicings[i].root),[2,10,5,0])
  const major={...s,scale:'Major',root:0}
  const smooth={...major,...applyProgression(major,'I–IV–V–I',true)}
  const pitches=i=>smooth.voicings[i].tones.map(t=>smooth.voicings[i].root+t)
  // C stays put from C to F; G stays put from C to G.
  assert.ok(pitches(0).includes(0)&&pitches(1).includes(0))
  assert.ok(pitches(2).includes(pitches(0).find(p=>p%12===7)))
})

test('invalid text changes nothing, and applied progressions survive save, reload and text round trip',()=>{
  const s=still()
  assert.equal(applyProgression(s,'Am Xq F',true),undefined)
  assert.equal(applyProgression(s,'',true),undefined)
  const next={...s,...applyProgression(s,'Dm(add9)–B♭maj7–Fadd9–Csus4/G',true)}
  const restored=validateScore(JSON.parse(JSON.stringify(next)))
  assert.deepEqual(restored.voicings,next.voicings)
  assert.equal(progressionText(restored),'Dm(add9) – B♭maj7 – Fadd9 – Csus4/G')
  assert.deepEqual(applyProgression(restored,progressionText(restored),true).voicings,next.voicings)
  assert.equal(progressionText(s),'Dm – B♭ – F – C')
  assert.throws(()=>validateScore({...next,voicings:{0:{...next.voicings[0],bass:12}}}))
  // Moving notes still resolve to pitches from the written voicing.
  assert.ok(Number.isFinite(note(next,0,0,0).midi))
})
