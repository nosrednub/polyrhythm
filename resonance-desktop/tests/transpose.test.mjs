// Transpose (docs/FEATURES.md, TRANSPOSE): the whole scene up or down where it sounds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,heard,heardBed,heardKey,toKey,chordAt,transposes,transposeName} from '../src/engine/score.ts'
import {strikePlan} from '../src/engine/audio.ts'
import {readBackup,validateScore} from '../src/engine/library.ts'
import {readTyped,sceneOf,shareInfo} from '../src/engine/share.ts'

test('Transpose moves every struck note and keeps the low end clear',()=>{
  for(const s of presets)for(const n of transposes){
    const t=n?{...s,transpose:n}:s,where=s.name+' '+n
    validateScore(structuredClone(t))
    for(let i=0;i<Math.min(s.count,12);i++){
      const a=strikePlan(s,i,0),b=strikePlan(t,i,0)
      if(a.drum){assert.equal(b.midi,a.midi,where);continue}
      assert.equal(((b.midi-a.midi-n)%12+12)%12,0,where+': the interval, in some octave')
      // A note that has room moves by exactly the interval.
      if(a.l.role!=='Bass'&&a.midi+n>=36&&a.midi+n<=108)assert.equal(b.midi,a.midi+n,where)
      if(n<0&&a.l.role!=='Bass')assert.ok(b.midi<=a.midi,where+': never higher')
    }
    const c=chordAt(s,0),d=heardBed(t,c)
    assert.ok(d.bass>=Math.min(28,c.bass)&&Math.abs(d.bass-c.bass)<12,where+': the bass stays in its range')
    d.pad.forEach((m,j)=>{assert.equal(((m-c.pad[j]-n)%12+12)%12,0,where);assert.ok(Math.abs(m-c.pad[j])<=7,where)})
    if(!n)assert.equal(d,c,'absent: the same chord')
  }
  assert.throws(()=>validateScore({...structuredClone(presets[0]),transpose:-30}))
  assert.throws(()=>validateScore({...structuredClone(presets[0]),transpose:1.5}))
  assert.equal(heard(presets[0],60),60)
})

test('Octave range spreads the notes, keeps their names, order and distinctness, and leaves bass and pieces alone',()=>{
  const plain=presets.find(p=>!p.piece),all=Array.from({length:57},(_,i)=>40+i)
  const span=a=>Math.max(...a)-Math.min(...a)
  assert.deepEqual(all.map(m=>heard(plain,m)),all,'absent, nothing moves')
  for(const octaveRange of [1,2]){
    const s=validateScore({...structuredClone(plain),octaveRange}),out=all.map(m=>heard(s,m))
    assert.equal(span(out),span(all)+12*octaveRange)
    for(let i=0;i<all.length;i++){
      assert.equal(Math.abs(out[i]-all[i])%12,0,'the same note name')
      if(i)assert.ok(out[i]>out[i-1],'low to high, none doubled')
      assert.equal(heard(s,all[i],true),all[i],'bass voices stay')
    }
    assert.ok(Math.min(...out)>=21&&Math.max(...out)<=108)
    const piece={...presets.find(p=>p.piece),octaveRange}
    assert.deepEqual(all.map(m=>heard(piece,m)),all,'a piece is played as written')
  }
  assert.throws(()=>validateScore({...structuredClone(plain),octaveRange:3}))
})
test('Transpose offers a half tone and a whole tone each way',()=>{
  for(const n of [1,2,-1,-2])assert.ok(transposes.includes(n))
  assert.deepEqual([1,-2].map(transposeName),['Up a half tone','Down a whole tone'])
})

test('Key and pitch: every sum of its steps in range is valid, named in words, and survives a backup and a link',()=>{
  const s=presets.find(p=>p.name==='Low Tide'),names=new Set()
  for(let n=-24;n<=24;n++){
    const t={...structuredClone(s),transpose:n||undefined}
    names.add(transposeName(n))
    assert.equal(readBackup(JSON.stringify({format:'resonance-v1',current:t,favorites:[],saved:[],recent:[]})).current.transpose,n||undefined)
    assert.equal(sceneOf(readTyped(shareInfo(t,'https://a.b/').url,8).link,s.volume).transpose,n||undefined,String(n))
  }
  assert.equal(names.size,49,'no two shifts share a name')
  assert.deepEqual([-1,-3,-14].map(transposeName),['Down a half tone','Down 3 half tones','Down an octave and a whole tone'])
})
test('Key moves every built-in scene, tune, chords and bass together, and the old key brings the scene back',()=>{
  const mod=n=>((n%12)+12)%12,sounds=(s,b)=>{const c=heardBed(s,chordAt(s,b));return [c.bass,...c.pad].map(mod)}
  for(const s of presets){
    const home=heardKey(s),written=s.piece||Object.keys(s.voicings??{}).length
    for(let k=0;k<12;k++){
      const t={...s,...toKey(s,k)},by=mod(k-home),where=s.name+' to '+k
      validateScore(JSON.parse(JSON.stringify(t)))
      assert.equal(heardKey(t),k,where)
      for(const b of [.01,s.cycle*.4,s.cycle*.8])assert.deepEqual(new Set(sounds(t,b)),new Set(sounds(s,b).map(m=>mod(m+by))),where+': its chords')
      // Notes on the scale follow the home note; written ones move by Transpose, checked above.
      if(written)assert.deepEqual([t.root,mod(t.transpose??0),Math.abs(t.transpose??0)<=6],[s.root,by,true],where)
      const back={...t,...toKey(t,home)}
      if(back.transpose===undefined)delete back.transpose
      assert.deepEqual(back,s,where+' and back')
    }
  }
  // At the end of Transpose's range the key is reached the other way round.
  const carol=presets.find(p=>p.name==='Silent Night')
  assert.deepEqual(toKey({...carol,transpose:24},0),{transpose:14})
})
