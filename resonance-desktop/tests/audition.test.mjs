// Instrument menus (AUDITION): hear a sound before choosing it. The phrase is the current chord,
// rolled; each preview stops the last, and a late one is stopped as it arrives.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Audition,auditionNotes,auditionSound,soundFamilies} from '../src/engine/audition.ts'
import {Player} from '../src/engine/audio.ts'
import {chordAt,instruments,makeScore,presets} from '../src/engine/score.ts'
import {readSound,soundRef} from '../src/engine/sounds.ts'

test('every built-in sound is in exactly one family, with a few words on how it sounds',()=>{
  const listed=soundFamilies.flatMap(f=>f.sounds.map(([v])=>v))
  assert.deepEqual([...listed].sort(),[...instruments].sort())
  for(const f of soundFamilies)for(const [v,note] of f.sounds)assert.ok(note&&note.length<=24&&note===note.toLowerCase(),v+': '+note)
})

test('the preview plays the chord at the playhead, rolled up from its bass note, within E2–C7',()=>{
  for(const s of presets)for(const beat of [0,17.5,123,1000]){
    const c=chordAt(s,beat),notes=auditionNotes(s,beat)
    // Up to six chord tones (an 11th chord) plus the octave on top.
    assert.ok(notes.length>=3&&notes.length<=7,s.name+' '+notes)
    assert.ok(notes.every((m,i)=>i===0||m>notes[i-1]),'rising, distinct · '+s.name+' '+notes)
    assert.ok(notes.every(m=>m>=40&&m<=96),'E2–C7 · '+s.name+' '+notes)
    // Every chord tone sounds, and nothing outside the chord (the slash bass of a custom chord aside).
    const pcs=new Set(notes.map(m=>m%12)),pad=new Set(c.pad.map(m=>m%12))
    for(const p of pad)assert.ok(pcs.has(p),s.name+' misses '+p)
    assert.ok([...pcs].every(p=>pad.has(p)||p===notes[0]%12),s.name)
    assert.equal(notes.at(-1),notes[0]+12)
  }
  // A chord change moves the phrase; Warm Bass plays it an octave lower.
  const s={...makeScore('Chords'),progression:[0,3]},first=auditionNotes(s,0)
  const later=auditionNotes(s,chordAt(s,0).end+.01)
  assert.notDeepEqual(first,later)
  assert.deepEqual(auditionNotes(s,0,true),first.map(m=>m-12))
})

test('a menu value resolves to what it plays: Inherit follows, Off and Design a sound… are silent',()=>{
  const spec=readSound({version:1,name:'Night bell',base:'Glass Bell',params:{brightness:-20}})
  const copy=readSound({version:1,name:'Kept',base:'Harp',params:{}})
  const library=id=>id==='bell0001'?spec:undefined
  assert.deepEqual(auditionSound('Celesta','Felt',library),{sound:'Celesta'})
  assert.deepEqual(auditionSound('Inherit','Felt Piano',library),{sound:'Felt Piano'})
  assert.deepEqual(auditionSound('Inherit',soundRef('bell0001'),library),{sound:soundRef('bell0001'),spec})
  assert.equal(auditionSound('Off','Felt',library),undefined)
  assert.equal(auditionSound('Design a sound…','Felt',library),undefined)
  assert.deepEqual(auditionSound(soundRef('kept0001'),'Felt',library,{kept0001:copy}),{sound:soundRef('kept0001'),spec:copy})
  assert.deepEqual(auditionSound(soundRef('gone0001'),'Felt',library),{sound:'Felt Piano'})
  // After Update in another scene, this scene still plays its own copy, so the preview does too.
  assert.deepEqual(auditionSound(soundRef('bell0001'),'Felt',library,{bell0001:copy}),{sound:soundRef('bell0001'),spec:copy})
})

test('each preview stops the last one, and one that arrives late is stopped at once',async()=>{
  const log=[],waiting=[]
  const audition=new Audition((sound,notes)=>new Promise(done=>waiting.push(()=>done(notes.map(m=>({stop(){log.push('stop '+sound+' '+m)}}))))))
  const a=audition.play('Glass',[48,52])
  waiting.shift()()
  assert.equal(await a,2)
  assert.deepEqual(log,[])
  // B starts: A's notes stop before B's arrive.
  const b=audition.play('Harp',[50])
  assert.deepEqual(log,['stop Glass 48','stop Glass 52'])
  // C starts before B's notes arrive: B is stopped as soon as they do, C keeps playing.
  const c=audition.play('Celesta',[55])
  waiting.shift()()
  assert.equal(await b,0)
  assert.deepEqual(log.slice(2),['stop Harp 50'])
  waiting.shift()()
  assert.equal(await c,1)
  assert.equal(audition.heard,3)
  audition.stop()
  assert.deepEqual(log.slice(3),['stop Celesta 55'])
  // A stop while a preview is on its way silences it too.
  const d=audition.play('Pad',[60])
  audition.stop()
  waiting.shift()()
  assert.equal(await d,0)
  assert.deepEqual(log.slice(4),['stop Pad 60'])
})

// A fake AudioContext that records what is created (see sounds.test.mjs).
function fakeAudio(t){
  const created=[]
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a]);return p}
    return p
  }
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(){},gain:param(1),delayTime:param(0),frequency:param(440),
      playbackRate:param(1),Q:param(0),pan:param(0),threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),
      oversample:'none',curve:null,type:'sine',buffer:null,stops:[],start(at){n.started=at},stop(at){n.stops.push(at)}}
    created.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    state='running';sampleRate=48000;currentTime=2
    createGain=node('gain');createConvolver=node('convolver');createDelay=node('delay');createBiquadFilter=node('filter');createWaveShaper=node('shaper')
    createDynamicsCompressor=node('compressor');createStereoPanner=node('pan');createOscillator=node('osc');createBufferSource=node('buffer')
    createBuffer(channels,length,sampleRate){
      const data=Array.from({length:channels},()=>new Float32Array(length))
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i],copyToChannel(src,i){data[i].set(src)}}
    }
    resume(){}
    close(){}
  }
  return created
}

test('the player plays any sound as rolled notes on the notes bus, and a new preview cuts the last one short',async t=>{
  const created=fakeAudio(t)
  const p=new Player(makeScore('Audition'))
  await p.unlock()
  const m=p.mixer
  m.bank.syncRender=false
  const audition=new Audition((sound,notes,spec)=>p.sample(sound,notes,spec))
  const notes=auditionNotes(p.played,p.beat())
  // A rendered sound: rendered first, one buffer per note, each a little later than the last.
  assert.equal(await audition.play('Glass Bell',notes),notes.length)
  const buffers=created.filter(n=>n.kind==='buffer')
  assert.equal(buffers.length,notes.length)
  assert.ok(buffers.every(b=>b.buffer),'rendered before it plays')
  assert.ok(buffers.every((b,i)=>i===0||b.started-buffers[i-1].started>.08))
  assert.ok(buffers.every(b=>b.out[0].out[0].out[0]===m.notes),'through the notes bus')
  // An original sound plays its oscillator partials (Glass has three).
  const before=created.length
  assert.equal(await audition.play('Glass',notes),notes.length)
  assert.equal(created.slice(before).filter(n=>n.kind==='osc').length,3*notes.length)
  // The Glass Bell notes were cut short when Glass began: each buffer stops within a quarter second.
  for(const b of buffers)assert.ok(Math.min(...b.stops)<=m.ctx.currentTime+.3,'cut short '+b.stops)
  // A user sound plays its own design.
  const spec=readSound({version:1,name:'Soft tine',base:'Kalimba',params:{brightness:-30}})
  const mark=created.length
  assert.equal(await audition.play(soundRef('tine0001'),[60],spec),1)
  assert.ok([...m.bank.cache.values()].some(e=>e.model.startsWith('Kalimba~')))
  assert.equal(created.slice(mark).filter(n=>n.kind==='buffer').length,1)
  assert.equal(p.samples,2*notes.length+1)
  // A hard stop ends the preview too.
  m.stop()
  assert.equal(m.hands.size,0)
  p.dispose()
})
