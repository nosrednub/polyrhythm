// Saved work must never be destroyed by one unreadable scene. These tests use
// an in-memory localStorage so they run without a browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import {discovery,longArc,presets} from '../src/engine/score.ts'
import {lookOf,validLook,applyLook} from '../src/engine/kits.ts'
import {customSeconds,nameLimit,parseBackup,readBackup,readScenes,sceneName,setAside,skippedScenes,
  unreadableScenes,validateScore,writeScenes} from '../src/engine/library.ts'

const data=new Map()
let refuse=''
Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{
  getItem:k=>data.has(k)?data.get(k):null,
  setItem:(k,v)=>{if(k===refuse)throw Error('Quota exceeded');data.set(k,String(v))},
  removeItem:k=>data.delete(k),clear:()=>data.clear()
}})
const key=name=>'resonance.library.v1.'+name
const raw=name=>JSON.parse(data.get(key(name)))
const good=presets[1],other=discovery(15316,40)
const tooLong={...longArc,seconds:4200}
const longName={...good,name:'n'.repeat(600)}
// Reading empty lists resets the per-list skipped counts between tests.
test.beforeEach(()=>{data.clear();refuse='';for(const name of ['last','recent','favorites'])readScenes(name)})

test('custom duration and preset names are clamped to what a saved scene accepts',()=>{
  assert.equal(customSeconds(1024*60/17),3600)
  assert.equal(customSeconds(1024*60/12),3600)
  assert.equal(customSeconds(3),8)
  assert.equal(customSeconds(Number.NaN),8)
  assert.equal(customSeconds(599.6),600)
  validateScore({...longArc,seconds:customSeconds(1024*60/12)})
  assert.throws(()=>validateScore(tooLong))
  const name=sceneName('  '+'é'.repeat(300)+'  ')
  assert.equal(Array.from(name).length,nameLimit)
  assert.equal(sceneName('  Night mix  '),'Night mix')
  validateScore({...good,name:sceneName('x'.repeat(5000))})
})

test('a list with unreadable scenes keeps the valid ones and sets the rest aside',()=>{
  data.set(key('favorites'),JSON.stringify([good,tooLong,other,longName]))
  const list=readScenes('favorites')
  assert.deepEqual(list.map(s=>s.name),[good.name,other.name])
  assert.equal(skippedScenes(),2)
  assert.deepEqual(unreadableScenes().map(v=>v.data),[tooLong,longName])
  assert.deepEqual(raw('favorites').map(s=>s.name),[good.name,other.name])
  // A later Favorite click rewrites the list without losing the unreadable scenes.
  assert.equal(writeScenes('favorites',[good]),true)
  assert.deepEqual(raw('unreadable').map(v=>[v.source,v.data]),[['favorites',tooLong],['favorites',longName]])
  // Reading again neither duplicates nor drops what was set aside.
  data.set(key('favorites'),JSON.stringify([good,tooLong]))
  readScenes('favorites')
  assert.equal(raw('unreadable').length,2)
})

test('an unreadable last scene falls back to its preset and stays recoverable',()=>{
  data.set(key('last'),JSON.stringify([tooLong,good]))
  assert.deepEqual(readScenes('last').map(s=>s.name),[good.name])
  assert.deepEqual(unreadableScenes(),[{source:'last',data:tooLong}])
  data.set(key('recent'),'{not json')
  assert.deepEqual(readScenes('recent'),[])
  assert.deepEqual(unreadableScenes().at(-1),{source:'recent',data:'{not json'})
  assert.equal(skippedScenes(),2)
})

test('backups import every valid scene and carry unreadable ones',()=>{
  const backup={format:'resonance-v1',current:tooLong,favorites:[good,longName],recent:[other,{}],saved:[good,tooLong],
    unreadable:[{source:'favorites',data:{name:'older'}}]}
  const text=JSON.stringify(backup)
  const copy=readBackup(text)
  assert.equal(copy.current,undefined)
  assert.deepEqual([copy.favorites,copy.recent,copy.saved].map(l=>l.map(s=>s.name)),[[good.name],[other.name],[good.name]])
  assert.equal(copy.skipped,4)
  assert.deepEqual(copy.unreadable.map(v=>v.source),['favorites','backup favorites','backup recent','backup saved','backup current'])
  assert.throws(()=>parseBackup(text))
  assert.equal(setAside(copy.unreadable),true)
  assert.equal(setAside(copy.unreadable),true)
  assert.equal(unreadableScenes().length,5)
  // A valid current scene still opens when only list entries are damaged.
  assert.deepEqual(readBackup(JSON.stringify({...backup,current:other})).current,validateScore(other))
  assert.throws(()=>readBackup(JSON.stringify({...backup,format:'other'})))
})

test('Copies share rings is saved, validated, kept by Keep look and carried through backups',()=>{
  const scene={...other,shareRings:true}
  assert.equal(validateScore(structuredClone(scene)).shareRings,true)
  for(const bad of ['yes',1,null])assert.throws(()=>validateScore({...other,shareRings:bad}))
  writeScenes('favorites',[scene,other])
  assert.deepEqual(readScenes('favorites').map(s=>s.shareRings),[true,undefined])
  const copy=parseBackup(JSON.stringify({format:'resonance-v1',current:scene,favorites:[scene],recent:[],saved:[other]}))
  assert.equal(copy.current.shareRings,true)
  assert.equal(copy.favorites[0].shareRings,true)
  assert.equal('shareRings' in copy.saved[0],false)
  assert.deepEqual(lookOf(scene).fields.shareRings,true)
  assert.ok(validLook(lookOf(scene))&&!validLook({...lookOf(scene),fields:{shareRings:'on'}}))
  assert.equal(applyLook(other,lookOf(scene)).shareRings,true)
  assert.equal('shareRings' in applyLook(scene,lookOf(other)),false)
})

test('Chains is saved, validated, kept by Keep look and carried through backups',()=>{
  const scene={...other,chains:true}
  assert.equal(validateScore(structuredClone(scene)).chains,true)
  for(const bad of ['yes',0,null])assert.throws(()=>validateScore({...other,chains:bad}))
  writeScenes('recent',[scene,other])
  assert.deepEqual(readScenes('recent').map(s=>s.chains),[true,undefined])
  const copy=parseBackup(JSON.stringify({format:'resonance-v1',current:scene,favorites:[],recent:[scene],saved:[other]}))
  assert.equal(copy.current.chains,true)
  assert.equal(copy.recent[0].chains,true)
  assert.equal('chains' in copy.saved[0],false)
  assert.ok(validLook(lookOf(scene))&&!validLook({...lookOf(scene),fields:{chains:1}}))
  assert.equal(applyLook(other,lookOf(scene)).chains,true)
  assert.equal('chains' in applyLook(scene,lookOf(other)),false)
})

test('Start is saved, validated and carried through backups',()=>{
  for(const start of ['Together','Apart']){
    const scene={...other,start}
    assert.equal(validateScore(structuredClone(scene)).start,start)
    writeScenes('favorites',[scene,other])
    assert.deepEqual(readScenes('favorites').map(s=>s.start),[start,undefined])
    const copy=parseBackup(JSON.stringify({format:'resonance-v1',current:scene,favorites:[scene],recent:[],saved:[other]}))
    assert.equal(copy.current.start,start)
    assert.equal(copy.favorites[0].start,start)
    assert.equal('start' in copy.saved[0],false)
  }
  for(const bad of ['As composed','together',1,null,true])assert.throws(()=>validateScore({...other,start:bad}))
  // Start is the transport's, not the look's: Keep look leaves it alone.
  assert.equal('start' in lookOf({...other,start:'Apart'}).fields,false)
})

test('bass voice fields are saved, validated and carried through backups',()=>{
  const layers=other.layers.map((l,i)=>i===0?{...l,role:'Bass',changesChord:true,bassNote:'Chord root',bassDynamics:'Cycle arc'}:i===1?{...l,role:'Bass',bassDynamics:'Meetings'}:l)
  const scene={...other,layers,bassVoiceOctave:-3}
  const check=s=>{
    assert.equal(s.bassVoiceOctave,-3)
    assert.deepEqual([s.layers[0].changesChord,s.layers[0].bassNote,s.layers[0].bassDynamics,s.layers[1].bassDynamics],[true,'Chord root','Cycle arc','Meetings'])
  }
  check(validateScore(structuredClone(scene)))
  writeScenes('favorites',[scene,other])
  const [saved,plain]=readScenes('favorites')
  check(saved)
  assert.equal('bassVoiceOctave' in plain,false)
  assert.ok(plain.layers.every(l=>!('changesChord' in l)&&!('bassNote' in l)&&!('bassDynamics' in l)))
  const copy=parseBackup(JSON.stringify({format:'resonance-v1',current:scene,favorites:[scene],recent:[],saved:[other]}))
  check(copy.current);check(copy.favorites[0])
  for(const bad of [-4,2,.5,'low'])assert.throws(()=>validateScore({...other,bassVoiceOctave:bad}))
  const bent=(patch)=>({...other,layers:other.layers.map((l,i)=>i?l:{...l,...patch})})
  for(const patch of [{changesChord:1},{bassNote:'Root'},{bassDynamics:'Steady'},{bassDynamics:'loud'}])assert.throws(()=>validateScore(bent(patch)),JSON.stringify(patch))
})

// Runs last: a list that could not be set aside stays held for the session.
test('when the unreadable scenes cannot be set aside the original list is never overwritten',()=>{
  const original=JSON.stringify([tooLong,good])
  data.set(key('recent'),original)
  refuse=key('unreadable')
  assert.deepEqual(readScenes('recent').map(s=>s.name),[good.name])
  assert.equal(writeScenes('recent',[good,other]),false)
  assert.equal(data.get(key('recent')),original)
  assert.deepEqual(unreadableScenes(),[{source:'recent',data:tooLong}])
})
