// The classical scenes of the main menu (docs/compositions/classical.md): their notes, how each opens, and that nothing else draws them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classical,classicalScene,openedClassic} from '../src/engine/classical.ts'
import {pieceWorks} from '../src/engine/piece.ts'
import {crossings} from '../src/engine/rhythm.ts'
import {presets} from '../src/engine/score.ts'
import {validateScore} from '../src/engine/library.ts'
import {nameSlug,readLink,sceneOf} from '../src/engine/share.ts'
import {libraryScores} from '../src/pieces/index.ts'
import {toolFinder} from './feature-registry.mjs'

const notes=id=>JSON.parse(readFileSync(new URL('../src/pieces/'+id+'.json',import.meta.url),'utf8'))
const at=(f,from,to)=>f.notes.filter(n=>n[0]>=from&&n[0]<to)
const pitches=(f,from,to,part)=>at(f,from,to).filter(n=>part===undefined||n[4]===part).map(n=>n[2])
const bars=f=>f.length/(f.meter[0]*4/f.meter[1])

test('Classical piano: every public-domain score is a finished scene on the Grand Piano, with views and colours that differ',()=>{
  assert.deepEqual(classical.map(x=>x.id).sort(),libraryScores.map(x=>x.id).sort())
  const scenes=classical.map(x=>classicalScene(x.id,notes(x.id))),views=scenes.map(s=>s.piece.view)
  for(const [i,s] of scenes.entries()){
    validateScore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.name,classical[i].title)
    assert.equal(s.piece.path,'Play');assert.equal(s.piece.voices,0);assert.equal(s.pad,0);assert.equal(s.bass,0)
    assert.ok([0,1,2].every(p=>s.piece.parts[p].sound==='Grand Piano'),s.name)
    assert.equal(s.piece.pedal,'Harmony',s.name)
    assert.ok(crossings(s,0,8).length>1,s.name+' sounds from the start')
    // One loudness in the file: phrases breathe instead.
    if(new Set(s.piece.file.notes.map(n=>n[3])).size===1)assert.equal(s.piece.phrasing,'Breathing',s.name)
  }
  assert.ok(new Set(views).size>=5&&!views.includes('Timeline')&&!views.includes('Lake'),'five looks, and nothing that falls in bright lines')
  assert.ok(views.every((v,i)=>v!==views[i+1]||scenes[i].palette!==scenes[i+1].palette),'neighbours look different')
})
test('Classical piano stays out of the built-ins and of New scene, and no name or address is used twice',()=>{
  assert.equal(presets.length,46);assert.ok(!pieceWorks.some(w=>libraryScores.some(x=>x.id===w.id)))
  const slugs=[...presets.map(p=>p.name),...classical.map(x=>x.title)].map(nameSlug)
  assert.equal(new Set(slugs).size,slugs.length)
})
test('A classical scene has a short address, which opens once its notes are here',()=>{
  const read=readLink('?p=gnossienne-no-1')
  assert.deepEqual(read,{link:{kind:'classic',name:'Gnossienne No. 1'}})
  assert.equal(openedClassic('Gnossienne No. 1'),undefined)
  assert.throws(()=>sceneOf(read.link,50),/Not loaded/)
})
test('Moonlight: 69 bars, twelve triplets over the bass, the song on G♯ at bar 5, and the last chord',()=>{
  const f=notes('moonlight')
  assert.equal(bars(f),69)
  assert.deepEqual(pitches(f,0,4,1),[56,61,64,56,61,64,56,61,64,56,61,64])
  assert.deepEqual(pitches(f,0,4,0),[37,49])
  assert.deepEqual([4,8,10,12,14].map(b=>pitches(f,b,b+.01,0)),[[35,47],[33,45],[30,42],[32,44],[32,44]],'B, A, F♯, G♯')
  assert.ok(!f.notes.some(n=>n[4]===2&&n[0]<19));assert.deepEqual(pitches(f,19,24,2),[68,68,68,68,68])
  assert.deepEqual(pitches(f,272,276),[37,44,49,52,56,61])
  // Bar 48 (the third triplet has E, not F♯) and bar 39 (D natural): where copies of this movement disagree, as engraved.
  assert.deepEqual(pitches(f,191,192,1).slice(0,3),[61,64,68]);assert.ok(pitches(f,154,155).includes(50)&&!pitches(f,154,155).includes(51))
})
test('Gnossienne No. 1: 81 groups of four beats over three bass notes, its grace notes before the beat',()=>{
  const f=notes('gnossienne-1')
  assert.equal(bars(f),81)
  assert.deepEqual([...new Set(f.notes.filter(n=>n[4]===0).map(n=>n[2]))].sort((a,b)=>a-b),[34,41,48])
  assert.deepEqual(pitches(f,0,8,2),[72,75,74,72,72,71,72,71])
  assert.deepEqual(pitches(f,1,2,1),[56,60,65])
  assert.ok(f.notes.filter(n=>n[1]<.2).every(n=>n[4]===2&&Math.abs(n[0]%1-.85)<1e-6))
})
test('Waltz in A minor: 57 bars, 81 with the repeats, a pickup, and the autograph’s chords where copies disagree',()=>{
  const f=notes('chopin-waltz-a-minor')
  assert.equal(bars(f),81)
  assert.deepEqual(f.notes[0].slice(0,3),[2,1,64]);assert.deepEqual(pitches(f,3,6,2),[69,71,72,72]);assert.deepEqual(pitches(f,3,6,0),[33])
  // Bar 8: G D F on its third beat. The run up to E7, played twice.
  assert.deepEqual(pitches(f,23,24,1),[55,62,65])
  assert.equal(f.notes.filter(n=>n[2]===100).length,4,'E7, twice in each pass of the run')
  assert.deepEqual(at(f,17*3,25*3).map(n=>[+(n[0]-51).toFixed(3),...n.slice(1,3)]),at(f,25*3,33*3).map(n=>[+(n[0]-75).toFixed(3),...n.slice(1,3)]),'its first repeat')
})
test('Passacaille: a theme and fifteen variations of four bars, each played twice, over one bass',()=>{
  const f=notes('handel-passacaille')
  assert.equal(bars(f),128)
  for(let k=0;k<16;k++)assert.deepEqual(at(f,32*k,32*k+16).map(n=>[n[0]-32*k,...n.slice(1)]),at(f,32*k+16,32*k+32).map(n=>[n[0]-32*k-16,...n.slice(1)]),'variation '+k)
  assert.deepEqual([0,2,4,6,8,10,12,13,14].map(b=>Math.min(...pitches(f,b,b+.01))),[55,51,53,46,51,48,50,38,43])
  // Corrected to the print: variation 9 begins its last half bar on the upper G, and variation 11 runs down through F♯ and E.
  assert.deepEqual(pitches(f,302,303,0).concat(pitches(f,302,303,1)).includes(43),false)
  assert.deepEqual(pitches(f,366,367,2),[70,67,66,64])
})
test('Find a tool knows the classical scenes by composer and title',()=>{
  const words=toolFinder().aliases.Composition.toLowerCase(),plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  for(const x of classical){assert.ok(plain(words).includes(plain(x.composer)),x.composer);assert.ok(plain(words).includes(plain(x.title).split(/[ :,]/)[0].replace(/^the$/,'seasons')),x.title)}
})
