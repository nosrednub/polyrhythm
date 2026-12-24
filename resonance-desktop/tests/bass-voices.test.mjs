// Bass voices (docs/FEATURES.md, BASS-VOICES): Add bass voice, Bass note,
// Changes chord, Bass dynamics and Bass voice octave. Every field is
// optional and leaving it out sounds as before (the fixtures elsewhere stay
// byte-identical); these tests cover what each one does when set.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,note,chordAt,chordWindow,chordLength,chordLeader,playbackBpm,bassLevel,bassPatches,bassFloor} from '../src/engine/score.ts'
import {crossings,cycleBeats,turns,returnBeats,turnPoints} from '../src/engine/rhythm.ts'
import {addBass} from '../src/engine/layers.ts'
import {applyFeel,feelStatus} from '../src/engine/macros.ts'
import {analyze} from '../src/engine/musicality.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {models,renderNote} from '../src/engine/instruments.ts'
import {earlierScene} from './presets-0.10.mjs'

const preset=name=>structuredClone(presets.find(p=>p.name===name))
const melodyOf=s=>Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum')
// A scene with Add bass voice applied, its new voice set as given.
function withBass(s,set={}){
  const r=addBass(s)
  return {score:{...s,...r,layers:r.layers.map((l,j)=>j===r.index?{...l,...set}:l)},i:r.index}
}
const round=x=>Math.round(x*1e6)/1e6
// The beats at which a cycle's chords change, walked as the audio clock does.
function boundaries(s,to){
  const out=[]
  for(let w=chordWindow(s,0);w.end<to-1e-6;w=chordWindow(s,w.end)){
    assert.ok(w.end>w.start,'every chord has length')
    out.push(w.end)
  }
  return out
}

test('Add bass voice keeps every other voice and plays the chord’s bass note under the melody',()=>{
  const scenes=[...['Low Tide','Long Arc','Still Water','Tidal Loom','Many Voices, One Breath'].map(preset),recallDiscovery(2,55,5),recallDiscovery(77,55,4),recallDiscovery(1,55,3)]
  for(const s of scenes){
    const {score,i}=withBass(s)
    assert.equal(score.count,s.count+1,s.name)
    assert.equal(i,s.count,s.name+': the new voice comes after the others')
    const l=score.layers[i]
    assert.equal(l.role,'Bass');assert.equal(l.bassNote,'Chord root');assert.equal(l.sound,'Warm Bass')
    assert.deepEqual(score.ladderGroups,s.ladderGroups,s.name+': voice groups unchanged')
    // Slow: one chord a strike lasts at least the calm bar's 40 s where the cycle allows.
    const strike=cycleBeats(s)*60/playbackBpm(s)/turns(score,i)/turnPoints(score,i).length
    assert.ok(strike>=40||turns(score,i)===1,s.name+': a strike every '+strike+' s')
    const C=cycleBeats(s),beats=[0,C/7,C/3,C/2,.91*C]
    for(const j of melodyOf(s))for(const b of beats)assert.equal(note(score,j,0,b).midi,note(s,j,0,b).midi,s.name+' voice '+j+' keeps its note')
    const others=list=>list.filter(h=>h.i!==i).map(h=>[h.i,h.k,round(h.beat)])
    assert.deepEqual(others(crossings(score,0,Math.min(C,240))),others(crossings(s,0,Math.min(C,240))),s.name+': every other voice keeps its timing')
    for(const b of beats){
      const bass=note(score,i,0,b).midi,low=Math.min(...melodyOf(s).map(j=>note(s,j,0,b).midi))
      assert.ok(bass<low,s.name+': the bass ('+bass+') sounds under the melody ('+low+')')
      assert.equal(((bass-chordAt(score,b).bass)%12+12)%12,0,s.name+': on the chord’s bass note')
    }
  }
})

test('Bass voice octave moves Bass voices by octaves and never below A0',()=>{
  // Still Water's sustained bass is at Original, so its Chord root voice can go lower.
  const {score:s,i}=withBass(preset('Still Water'))
  const deep={...preset('Deep Space')}
  for(const b of [0,30,70]){
    const home=note(s,i,0,b).midi
    assert.equal(note({...s,bassVoiceOctave:-1},i,0,b).midi,home-12,'a Chord root voice drops an octave over an Original bass')
    for(const octave of [-2,-1,1]){
      const m=note({...s,bassVoiceOctave:octave},i,0,b).midi
      assert.ok(m>=bassFloor&&m<=108,'A0 floor at '+octave)
      assert.equal(((m-home)%12+12)%12,0,'the same note name')
      assert.equal(m,Math.max(home+12*octave,home+12*octave+12*Math.ceil((bassFloor-home-12*octave)/12)),'folded up by whole octaves')
    }
    // Own-pitch bass voices move too; melody voices and the sustained bass do not.
    for(const j of [0,1])assert.equal(note({...deep,bassVoiceOctave:-1},j,0,b).midi,note(deep,j,0,b).midi-12)
    for(const j of [2,3,4])assert.equal(note({...deep,bassVoiceOctave:-2},j,0,b).midi,note(deep,j,0,b).midi)
    assert.equal(chordAt({...s,bassVoiceOctave:-3},b).bass,chordAt(s,b).bass)
    assert.equal(note({...s,bassVoiceOctave:0},i,0,b).midi,note(s,i,0,b).midi,'Original is the absent value')
  }
  // Low Tide's sustained bass is at Deep: its Chord root voice is already in the lowest octave and stays put.
  const {score:tide,i:j}=withBass(preset('Low Tide'))
  for(const b of [0,40])for(const octave of [-2,-1])assert.equal(note({...tide,bassVoiceOctave:octave},j,0,b).midi,note(tide,j,0,b).midi)
  // The lowest bass voice note is A0; the sustained bass's Deep (−1) already reaches G0 to F♯1.
  const lowest=Math.min(...[-2,-1].flatMap(o=>Array.from({length:12},(_,r)=>note({...s,root:r,bassVoiceOctave:o},i,0,0).midi)))
  assert.equal(lowest,21)
  assert.deepEqual([...new Set(Array.from({length:12},(_,r)=>chordAt({...s,root:r,bassOctave:-1},0).bass))].sort((a,b)=>a-b),Array.from({length:12},(_,k)=>19+k))
})

test('below E1 the bass sounds can still be heard through their harmonics',()=>{
  // Warm Bass (struck bass voices) renders down to A0 with its 2nd–5th harmonics.
  const voice=models['Warm Bass'].voice(27.5,21,.68)
  assert.ok(voice.partials.some(p=>p.freq>=55&&p.amp>.1),'Warm Bass at A0 has a strong second harmonic')
  const rendered=renderNote('Warm Bass',21,1,22050)
  assert.ok(Math.max(...rendered.channels[0].slice(0,22050).map(Math.abs))>.1,'Warm Bass renders A0')
  // The sustained Sub bass and Bowed bass carry harmonics above their fundamental.
  for(const name of ['Sub bass','Bowed bass'])assert.ok(bassPatches[name][1]>.1,name)
})

test('Changes chord: each strike of the bass moves to the next chord, on every view and trigger',()=>{
  const views=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples','Spokes']
  const triggers=[{trigger:'Top'},{trigger:'Geometry'},{trigger:'Custom',markers:[0,30]},{trigger:'View'},{trigger:'Intersection'},{trigger:'Geometry',grid:.5,swing:30}]
  for(const view of views)for(const t of triggers){
    const base={...preset('Low Tide'),view,...t,targets:undefined}
    const {score:s,i}=withBass(base,{changesChord:true,turns:2})
    const where=view+'/'+JSON.stringify(t)
    assert.equal(chordLeader(s),i,where)
    const C=cycleBeats(s),strikes=crossings(s,0,C).filter(h=>h.i===i).map(h=>h.beat).filter(b=>b>1e-9)
    const bounds=boundaries(s,C-1e-6)
    assert.deepEqual(bounds.map(round),strikes.filter(b=>b<C-1e-6).map(round),where+': chord boundaries are the bass strikes')
    assert.ok(strikes.length>=1,where)
    const names=s.progression.map((_,c)=>chordAt({...s,layers:s.layers.map(l=>({...l,changesChord:undefined})),chordSpan:1/64},(c+.5)*cycleBeats(s)/64).name)
    bounds.forEach((b,j)=>{
      // The strike itself plays the new chord; the readout counts down to it.
      assert.equal(chordAt(s,b).index,j+1,where)
      assert.equal(chordAt(s,b).name,names[(j+1)%names.length],where)
      assert.ok(Math.abs(chordAt(s,b-1e-4).end-b)<1e-9,where+': Next change counts down to the strike')
      assert.ok(Math.abs(chordAt(s,b+1e-4).start-b)<1e-9,where)
      // The pad and the bass bed change with it.
      assert.deepEqual(chordAt(s,b+1e-4).pad,chordAt(s,(b+(bounds[j+1]??C))/2).pad,where)
      const struck=note(s,i,0,b).midi
      assert.equal(((struck-chordAt(s,b).bass)%12+12)%12,0,where+': the bass strike plays the new chord’s bass')
    })
    // A seek reads the same chord as the walk.
    for(const b of [C*.37,C*.81])assert.equal(chordWindow(s,b).index,bounds.filter(x=>x<=b+1e-9).length,where+' seek')
  }
})

test('Changes chord: the slowest Bass voice leads; other roles and repeating groups ignore it',()=>{
  const {score:one,i}=withBass(preset('Still Water'),{changesChord:true,turns:4})
  const two=addBass(one)
  const s={...one,...two,layers:two.layers.map((l,j)=>j===two.index?{...l,changesChord:true,turns:1}:l)}
  assert.equal(chordLeader(s),two.index,'the voice with one turn leads')
  assert.equal(chordLength(s),cycleBeats(s))
  assert.equal(chordLeader({...s,layers:s.layers.map((l,j)=>j===two.index?{...l,role:'Melody'}:l)}),i,'a voice that is no longer Bass adds nothing')
  assert.equal(chordLeader({...s,count:i}),-1,'hidden voices add nothing')
  const groups=preset('Sixfold')
  assert.equal(chordLeader({...groups,layers:groups.layers.map(l=>({...l,role:'Bass',changesChord:true}))}),-1)
  // Without it, the clock is Change chord as before.
  const plain=preset('Still Water')
  assert.equal(chordLeader(plain),-1)
  assert.equal(chordLength(plain),48)
})

test('Bass dynamics are deterministic, seekable, never louder than Steady, and Steady is unchanged',()=>{
  const base=earlierScene('Low Tide')
  const {score:s,i}=withBass(base,{turns:4})
  const C=cycleBeats(s),R=returnBeats(s,0)
  const steady=crossings(s,0,2*C).filter(h=>h.i===i)
  assert.ok(steady.every(h=>bassLevel(s,i,h.beat)===1),'Steady is a gain of 1')
  for(const mode of ['Cycle arc','Meetings']){
    const v={...s,layers:s.layers.map((l,j)=>j===i?{...l,bassDynamics:mode}:l)}
    const hits=crossings(v,0,2*C).filter(h=>h.i===i)
    const level=h=>note(v,i,h.k,h.beat).velocity/note(s,i,h.k,h.beat).velocity
    for(const h of hits){
      assert.ok(level(h)<=1+1e-12&&level(h)>=.55-1e-12,mode+' between 0.55 and 1')
      assert.equal(note(v,i,h.k,h.beat).midi,note(s,i,h.k,h.beat).midi,'pitch unchanged')
      // Seeking: the same strike read from a later chunk.
      const again=crossings(v,h.beat-1e-3,h.beat+1e-3).find(x=>x.i===i)
      assert.ok(Math.abs(note(v,i,again.k,again.beat).velocity-note(v,i,h.k,h.beat).velocity)<1e-12)
    }
    const at=b=>level(hits.find(h=>Math.abs(h.beat-b)<1e-6))
    assert.ok(Math.abs(at(0)-1)<1e-9&&Math.abs(at(R)-1)<1e-9,mode+': full on the return')
    if(mode==='Cycle arc'){
      const first=hits.filter(h=>h.beat>1e-6&&h.beat<R-1e-6).map(level)
      for(let j=1;j<first.length;j++)assert.ok(first[j]>first[j-1],'swells toward the return')
      assert.ok(first[0]<.7,'soft just after the meeting')
    }else{
      // Half way, the eight voices Low Tide had stand in two lines of four.
      assert.ok(Math.abs(at(R/2)-(.6+.3*Math.sqrt(3/7)))<1e-9,'a partial meeting is accented by its size')
      const alone=hits.filter(h=>Math.abs(level(h)-.6)<1e-9)
      assert.ok(alone.length>0,'strikes that land alone are softest')
    }
  }
})

test('Density keeps an added bass voice and mutes melody voices instead',()=>{
  for(const name of ['Low Tide','Long Arc','Still Water']){
    const {score:s,i}=withBass(preset(name),{changesChord:true})
    assert.ok(feelStatus(s,s).density.available,name)
    const low={...s,...applyFeel(s,{density:0},s)}
    assert.equal(low.count,s.count,name+': no voice hidden')
    assert.equal(low.layers[i].muted,false,name+': the bass plays on')
    assert.equal(chordLeader(low),i,name+': and still leads the chords')
    assert.ok(low.layers.slice(0,s.count).filter(l=>!l.muted).length<s.count,name+': melody voices rest')
  }
})

test('a chord-changing bass keeps Long Arc on the calm bar and flags Low Tide’s short chords',()=>{
  const arc=preset('Long Arc')
  const {score:conducted}=withBass(arc,{changesChord:true})
  const a=analyze(conducted)
  assert.deepEqual(a.flags,[],'Long Arc: '+a.flags.join('; '))
  assert.ok(a.pacing.chordMin>=40)
  // Low Tide's chords last a whole 64 s cycle; a bass of one turn strikes twice a
  // turn on Pendulums, so its chords last 32 s: Layers and Music say so. Every
  // other check is as good as the same scene on its own clock over the same two
  // chords (the second, B flat, rubs Low Tide's melody against the pad either way).
  const {score:t,i}=withBass(preset('Low Tide'),{changesChord:true})
  assert.equal(turns(t,i),1)
  assert.equal(chordLength(t)*60/playbackBpm(t),32)
  const after=analyze(t),before=analyze({...t,layers:t.layers.map(l=>({...l,changesChord:undefined}))},{cycles:2})
  const value=(r,id)=>r.checks.find(c=>c.id===id)
  for(const c of after.checks){
    if(c.id==='chordMin'){assert.equal(c.value,32);continue}
    const was=value(before,c.id)
    assert.ok(c.kind==='max'?c.value<=was.value+.02:c.value>=was.value-.02,'Low Tide '+c.id+': '+c.value+' (its own clock over two chords: '+was.value+')')
  }
})
