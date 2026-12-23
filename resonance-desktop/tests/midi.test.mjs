// MIDI (Mix → MIDI, src/engine/midi.ts): notes out to a DAW, chords and knobs in. No hardware:
// a fake MIDIAccess records every message, and a fake AudioContext runs on a virtual clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {presets,chordAt,openingScene} from '../src/engine/score.ts'
import {validateScore} from '../src/engine/library.ts'
import {midiTime,clockPair,midiVelocity,channelFor,MidiOut,MidiClock,ChordCapture,heldChord,writeChords,liveChord,
  KnobSmoother,MidiLink,readKnobs,knobsKey,panicMessages,sendAhead} from '../src/engine/midi.ts'

const scene=name=>structuredClone(presets.find(p=>p.name===name))
const round=x=>Math.round(x*1e6)/1e6
function fakeAudio(t,start=10){
  const created=[]
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a]);return p}
    return p
  }
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(){},gain:param(1),delayTime:param(0),frequency:param(440),offset:param(1),
      playbackRate:param(1),Q:param(0),pan:param(0),threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),
      oversample:'none',curve:null,type:'sine',buffer:null,start(at){n.started=at},stop(at){n.stopped=at}}
    created.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  const clock={now:start}
  globalThis.AudioContext=class{
    state='running';sampleRate=48000
    get currentTime(){return clock.now}
    createGain=node('gain');createConvolver=node('convolver');createDelay=node('delay');createBiquadFilter=node('filter');createWaveShaper=node('shaper')
    createDynamicsCompressor=node('compressor');createStereoPanner=node('pan');createOscillator=node('osc');createBufferSource=node('buffer')
    createConstantSource=node('constant')
    createBuffer(channels,length,sampleRate){
      const data=Array.from({length:channels},()=>new Float32Array(length))
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]}
    }
    close(){}
  }
  return {clock,created}
}
// A fake Web MIDI: ports that record what is sent, and inputs a test can play into.
function fakeMidi(){
  const sent=[]
  const output={id:'o1',name:'IAC Driver Bus 1',type:'output',state:'connected',send(data,ts){sent.push({data:[...data],ts})},open:async()=>{}}
  const input={id:'i1',name:'Keys',type:'input',state:'connected',onmidimessage:null}
  const access={inputs:new Map([['i1',input]]),outputs:new Map([['o1',output]]),onstatechange:null}
  return {sent,output,input,access,play:(data,timeStamp)=>input.onmidimessage?.({data:Uint8Array.from(data),timeStamp})}
}
function memory(){
  const m=new Map()
  return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),map:m}
}
// The performance.now() clock runs 1000 ms per audio second, 5 s ahead.
const pairAt=now=>({contextTime:now,performanceTime:now*1000+5000})
function linked(player,clock,storage=memory(),hooks={}){
  const midi=fakeMidi()
  const link=new MidiLink({request:async()=>midi.access,storage,now:()=>clock.now*1000+5000,transport:{
    clock:()=>player.mixer?{now:clock.now,pair:pairAt(clock.now)}:undefined,playing:()=>player.playing,
    bpm:()=>player.played.bpm/(player.played.slowdown??1),origin:()=>player.origin}})
  link.hooks={noteOn(){},noteOff(){},allOff(){},live(){},knob(){},change(){},...hooks}
  return {link,midi,storage}
}
// Every note-on is followed on its key by exactly one note-off, timed at or after it.
function balanced(sent){
  const keys=new Map(),problems=[]
  for(const {data:[status,note],ts} of sent){
    const kind=status&0xF0
    if(kind!==0x90&&kind!==0x80)continue
    const key=(status&15)*128+note,was=keys.get(key)
    if(kind===0x90){if(was)problems.push('on twice '+key+' at '+ts);keys.set(key,ts)}
    else{
      if(!was&&was!==0)problems.push('off without on '+key+' at '+ts)
      else if(ts<was)problems.push('off before its on '+key+': '+ts+' < '+was)
      keys.delete(key)
    }
  }
  return {problems,open:[...keys.keys()]}
}

test('audio-clock times become Web MIDI timestamps, and velocity is always a note-on',()=>{
  assert.equal(midiTime(12.5,{contextTime:12,performanceTime:3000}),3500)
  assert.equal(round(midiTime(11.99,{contextTime:12,performanceTime:3000})),2990)
  // getOutputTimestamp pairs the clocks at the output; without it both are read now.
  assert.deepEqual(clockPair({currentTime:4,getOutputTimestamp:()=>({contextTime:3.98,performanceTime:900})},()=>1000),{contextTime:3.98,performanceTime:900})
  assert.deepEqual(clockPair({currentTime:4,getOutputTimestamp:()=>({contextTime:0,performanceTime:0})},()=>1000),{contextTime:4,performanceTime:1000})
  assert.deepEqual(clockPair({currentTime:4},()=>1000),{contextTime:4,performanceTime:1000})
  assert.equal(midiVelocity(.8),80)
  assert.equal(midiVelocity(.8,40),40)
  assert.equal(midiVelocity(0),1,'never 0, which would be a note-off')
  assert.equal(midiVelocity(1.35*1.35,100),127)
})

test('channels: one for all, by role with bass on its own and drums on 10, by group, and by voice up to 16',()=>{
  const e=(voice,group,role='Melody')=>({voice,group,role})
  assert.deepEqual([e(0,0),e(5,2,'Bass')].map(x=>channelFor('One channel',x,3)),[3,3])
  assert.deepEqual([e(0,0),e(1,0,'Bass'),e(2,0,'Drum')].map(x=>channelFor('By role',x,0)),[0,1,9])
  assert.equal(channelFor('By role',e(2,0,'Drum'),4),9)
  assert.deepEqual([0,1,2,3].map(g=>channelFor('By group',e(0,g),0)),[0,1,2,3])
  assert.deepEqual([0,15,16,17].map(v=>channelFor('By voice',e(v,0),0)),[0,15,0,1])
})

test('the note queue sends only what is due, and a key struck again ends the note before it',()=>{
  const sent=[],out=new MidiOut((data,ts)=>sent.push([...data,ts])),stamp=t=>Math.round(t*1000)
  out.note(0,60,90,1,2)
  out.note(0,60,70,2,2)
  out.note(0,64,80,1.5,.25)
  out.pump(1.2,stamp)
  assert.deepEqual(sent,[[0x90,60,90,1000]],'nothing far ahead goes out')
  out.pump(5,stamp)
  // The second C ends the first at 2 s; the first C's own off at 3 s is dropped.
  assert.deepEqual(sent,[[0x90,60,90,1000],[0x90,64,80,1500],[0x80,64,64,1750],[0x80,60,64,2000],[0x90,60,70,2000],[0x80,60,64,4000]])
  assert.equal(out.sounding(),0)
  // Two voices on one key at one instant: one note, held for the longer.
  const unison=[],both=new MidiOut((data,ts)=>unison.push([...data,ts]))
  both.note(0,67,80,1,.5)
  both.note(0,67,90,1,2)
  both.pump(9,stamp)
  assert.deepEqual(unison,[[0x90,67,80,1000],[0x80,67,64,3000]])
})

test('a stop ends every sent note at or after its own note-on, and drops what was not sent',()=>{
  const sent=[],out=new MidiOut((data,ts)=>sent.push([...data,ts])),stamp=t=>Math.round(t*1000)
  out.note(0,60,90,1,5)
  out.note(1,62,90,1.05,5)
  out.note(2,64,90,1.3,5)
  out.pump(1.06,stamp)
  out.stop(1.01,stamp)
  // The note-on at 1.05 s was already sent: its off waits for it.
  assert.deepEqual(sent,[[0x90,60,90,1000],[0x91,62,90,1050],[0x80,60,64,1010],[0x81,62,64,1050]])
  out.pump(9,stamp)
  assert.equal(sent.length,4)
  const cancel=[],live=new MidiOut((data,ts)=>cancel.push([...data,ts]))
  live.note(0,48,72,0,Infinity,true)
  live.note(0,60,90,2,1)
  live.pump(.1,stamp)
  live.cancel(1,true,stamp)
  live.pump(9,stamp)
  assert.deepEqual(cancel,[[0x90,48,72,0]],'a live edit drops a strike not yet started and keeps the bed')
  live.cancel(1,false,stamp)
  assert.deepEqual(cancel.at(-1),[0x80,48,64,1000])
  assert.equal(panicMessages().length,48)
  assert.deepEqual(panicMessages().slice(0,3),[[0xB0,64,0],[0xB0,120,0],[0xB0,123,0]])
})

test('MIDI clock: Start, then 24 pulses a beat at the playback BPM, a new tempo from the next pulse, then Stop',()=>{
  const sent=[],clock=new MidiClock((data,ts)=>sent.push([data[0],ts])),stamp=t=>t*1000
  clock.begin(2,120,stamp)
  clock.pump(3,120,stamp)
  assert.deepEqual(sent[0],[0xFA,2000])
  const pulses=sent.filter(m=>m[0]===0xF8).map(m=>m[1])
  assert.equal(pulses.length,48,'two beats at 120 BPM')
  assert.ok(pulses.every((t,i)=>!i||Math.abs(t-pulses[i-1]-500/24)<1e-6))
  assert.equal(pulses[0],2000)
  clock.pump(4,60,stamp)
  const later=sent.filter(m=>m[0]===0xF8).map(m=>m[1]).slice(47)
  assert.ok(Math.abs(later[1]-later[0]-500/24)<1e-6&&later.slice(2).every((t,i)=>Math.abs(t-later[i+1]-1000/24)<1e-6))
  clock.end(4,stamp)
  assert.deepEqual(sent.at(-1),[0xFC,4000])
  clock.pump(9,60,stamp)
  assert.deepEqual(sent.at(-1),[0xFC,4000])
})

test('Low Tide sends ordered note messages from the audio clock, MIDI only silences the strikes, and stop, seek and a new scene leave no note hanging',async t=>{
  const {clock,created}=fakeAudio(t)
  const player=new Player(scene('Low Tide'))
  await player.unlock()
  const {link,midi}=linked(player,clock)
  await link.connect()
  link.set({output:'IAC Driver Bus 1',route:'MIDI only',bedChannel:16})
  assert.ok(link.sending())
  player.setTap(link.routing())
  assert.equal(player.mixer.tap,link.tap)
  player.playing=true
  player.seek(0)
  const strikes=created.length
  const run=seconds=>{for(let end=clock.now+seconds;clock.now<end;){clock.now=round(clock.now+.025);player.tick();link.tick()}}
  run(30)
  const ons=midi.sent.filter(m=>(m.data[0]&0xF0)===0x90)
  assert.ok(ons.length>20,'notes were sent: '+ons.length)
  assert.ok(ons.some(m=>m.data[0]===0x9F),'the chord bed is on channel 16')
  // MIDI only: the Mixer built no oscillators for strikes (the bed is kept).
  assert.ok(created.slice(strikes).filter(n=>n.kind==='osc').length<=ons.filter(m=>m.data[0]===0x9F).length*4+8)
  // Each timestamp is its strike's audio time on the performance clock, never far ahead of sending.
  const times=ons.filter(m=>m.data[0]===0x90).map(m=>m.ts)
  assert.ok(times.every((ts,i)=>!i||ts>=times[i-1]-1e-6),'note-ons in time order')
  assert.ok(times[0]>=10000+5000&&times.at(-1)<=(clock.now+sendAhead)*1000+5000+1e-6)
  player.seek(40)
  run(10)
  player.update(scene('Still Water'),true)
  run(10)
  player.pause()
  link.tick()
  const {problems,open}=balanced(midi.sent)
  assert.deepEqual(problems,[])
  assert.deepEqual(open,[],'no stuck notes')
  assert.equal(link.out.sounding(),0)
})

test('without a listener every strike sounds as before, and Both keeps the sound while sending',async t=>{
  const {clock,created}=fakeAudio(t)
  const s=scene('Low Tide'),player=new Player(s)
  await player.unlock()
  assert.equal(player.mixer.tap,undefined)
  const count=()=>{const before=created.length;player.mixer.trigger(s,0,0,clock.now+.1);return created.slice(before).map(n=>n.kind).join()}
  const plain=count()
  const {link,midi}=linked(player,clock)
  await link.connect()
  link.set({output:'IAC Driver Bus 1',route:'Both'})
  player.setTap(link.routing())
  assert.equal(count(),plain,'Both builds the same nodes')
  clock.now+=.1
  link.tick()
  link.set({route:'MIDI only'})
  player.setTap(link.routing())
  assert.equal(count(),'','MIDI only builds none')
  player.setTap(undefined)
  assert.equal(count(),plain)
  assert.ok(midi.sent.some(m=>m.data[0]===0x90))
})

test('hand notes play at the key\'s velocity until released, and a hard stop ends any still held',async t=>{
  const {clock,created}=fakeAudio(t)
  const s={...scene('Low Tide'),sound:'Felt',attack:8}
  const player=new Player(s)
  await player.unlock()
  const m=player.mixer
  const peak=(velocity,key=60)=>{
    const before=created.length,h=m.hand(s,'Felt',key,velocity)
    const g=created.slice(before).find(n=>n.kind==='gain'&&n.gain.events.some(e=>e[0]==='linearRampToValueAtTime'))
    return {h,level:g.gain.events.find(e=>e[0]==='linearRampToValueAtTime')[1],g,osc:created.slice(before).find(n=>n.kind==='osc')}
  }
  const soft=peak(.25),loud=peak(1)
  assert.ok(Math.abs(loud.level/soft.level-4)<1e-9,'level follows velocity')
  assert.equal(m.hands.size,2)
  loud.h.release(clock.now+.5)
  assert.ok(loud.g.gain.events.some(e=>e[0]==='setTargetAtTime'&&e[1]===0&&e[2]===clock.now+.5))
  assert.ok(loud.osc.stopped<=clock.now+1.1)
  const high=peak(1)
  assert.equal(Math.round(Math.log2(high.osc.frequency.value/261.6255653)*12),0)
  const top=peak(1,127)
  assert.ok(top.osc.frequency.value<440*2**((120-69)/12)*1.01,'keys above 120 clamp')
  m.stop()
  assert.equal(m.hands.size,0)
  assert.ok(soft.osc.stopped<=clock.now+.05)
})

test('chord capture: notes held together make one chord, arpeggios and quick overlaps do not',()=>{
  const c=new ChordCapture(80)
  // A rolled chord: keys 20 ms apart, held, released unevenly.
  c.down(60,0);c.down(64,20);c.down(67,40)
  assert.equal(c.up(64,500),undefined)
  assert.equal(c.up(60,520),undefined)
  assert.deepEqual(c.up(67,560),[60,64,67])
  // A detached arpeggio and a legato one (40 ms overlaps).
  for(const [i,n] of [60,64,67].entries()){c.down(n,1000+i*200);assert.equal(c.up(n,1150+i*200),undefined)}
  c.down(60,2000);c.down(64,2200);c.up(60,2240);c.down(67,2400);c.up(64,2440)
  assert.equal(c.up(67,2600),undefined)
  // The steady chord, for Play chords into scene, once held 80 ms.
  c.down(57,3000);c.down(60,3005);c.down(64,3010)
  assert.equal(c.steady(3050),undefined)
  assert.deepEqual(c.steady(3100),[57,60,64])
})

test('held chords are named and voiced as played, and written into the progression they round-trip through validation',()=>{
  assert.deepEqual(heldChord([60,64,67]),{root:0,tones:[0,4,7],label:''})
  assert.deepEqual(heldChord([52,60,67]),{root:0,tones:[4,12,19],label:'/E',bass:4})
  assert.deepEqual(heldChord([57,60,64,67]),{root:9,tones:[0,3,7,10],label:'m7'})
  assert.deepEqual(heldChord([50,62,65,69,72]),{root:2,tones:[0,12,15,19,22],label:'m7'})
  assert.equal(heldChord([60]),undefined)
  assert.equal(heldChord([60,61]).label,'','an unnamed pair keeps the low note as root')
  const s=structuredClone(openingScene),chords=[[62,65,69],[58,62,65,69],[53,57,60],[60,64,67,70]].map(heldChord)
  const replaced={...s,...writeChords(s,chords,'replace')}
  validateScore(JSON.parse(JSON.stringify(replaced)))
  assert.equal(replaced.progression.length,4)
  const length=chordAt(replaced,0).end-chordAt(replaced,0).start
  assert.deepEqual([0,1,2,3].map(i=>chordAt(replaced,i*length+.01).name),['Dm','B♭maj7','F','C7'])
  // The pad plays the notes as held, in the pad's octave.
  assert.deepEqual(chordAt(replaced,length+.01).pad.map(m=>m%12),[10,2,5,9])
  const appended={...replaced,...writeChords(replaced,[heldChord([55,59,62])],'append')}
  validateScore(JSON.parse(JSON.stringify(appended)))
  assert.equal(appended.progression.length,5)
  assert.equal(chordAt(appended,4*length+.01).name,'G')
  assert.deepEqual(appended.voicings[0],replaced.voicings[0])
  // Append to a switched-off progression keeps its chords and turns it on.
  const off={...s,progression:undefined,savedProgression:[0,3]}
  const on={...off,...writeChords(off,[heldChord([60,64,67])],'append')}
  assert.deepEqual(on.progression.slice(0,2),[0,3])
  assert.equal(on.savedProgression,undefined)
  validateScore(JSON.parse(JSON.stringify(on)))
  // Play chords into scene: the sounding slot takes the held chord.
  const live={...replaced,...liveChord(replaced,6,heldChord([57,60,64]))}
  assert.equal(live.voicings[2].label,'m')
  assert.equal(chordAt(live,2*length+.01).name,'Am')
  validateScore(JSON.parse(JSON.stringify(live)))
})

test('knobs glide to their value, apply at most every 50 ms, and always reach the last value',()=>{
  const k=new KnobSmoother(40,50),applied=[]
  k.set('Pace',0,0)
  applied.push(...k.step(0))
  for(let t=1;t<=40;t++){k.set('Pace',t*2.5,t);applied.push(...k.step(t))}
  assert.ok(applied.length<=2,'a 40 ms sweep makes at most two edits: '+applied.length)
  for(let t=50;t<=600;t+=25)applied.push(...k.step(t))
  assert.equal(applied.at(-1).value,100)
  assert.ok(applied.every((a,i)=>!i||a.value>=applied[i-1].value),'it glides one way')
  assert.ok(applied.length<14)
  assert.ok(k.idle())
})

test('Learn maps a knob to Pace for this keyboard, kept in this browser; the pedal holds notes and a disconnect lets go',async t=>{
  const {clock}=fakeAudio(t)
  const player=new Player(scene('Low Tide'))
  const knobs=[],notes=[],let_go=[]
  const {link,midi,storage}=linked(player,clock,memory(),{knob:(target,value)=>knobs.push([target,value]),noteOn:n=>notes.push(['on',n]),noteOff:n=>notes.push(['off',n]),allOff:()=>let_go.push(1)})
  await link.connect()
  link.set({input:'Keys'})
  link.learn('Pace')
  midi.play([0xB0,21,10],0)
  assert.deepEqual(link.knobs,{Pace:{cc:21,channel:0}})
  assert.deepEqual(readKnobs(storage,'Keys'),{Pace:{cc:21,channel:0}})
  assert.ok(JSON.parse(storage.getItem(knobsKey)).Keys)
  midi.play([0xB0,21,127],100)
  assert.deepEqual(knobs,[['Pace',100]])
  midi.play([0xB1,21,0],200)
  assert.equal(knobs.length,1,'another channel is another knob')
  // Sustain pedal: a key let go while it is down sounds on until the pedal lifts.
  midi.play([0x90,60,100],300);midi.play([0xB0,64,127],310);midi.play([0x80,60,0],320)
  assert.deepEqual(notes,[['on',60]])
  midi.play([0xB0,64,0],400)
  assert.deepEqual(notes,[['on',60],['off',60]])
  midi.play([0x90,62,100],500)
  const before=let_go.length
  midi.input.state='disconnected'
  midi.access.onstatechange({port:midi.input})
  assert.equal(let_go.length,before+1)
  assert.equal(link.down.size,0)
  // Record chords collects held chords into the list.
  link.recording=true
  midi.input.state='connected'
  midi.access.onstatechange({port:midi.input})
  // All inputs leaves out a port that notes also go out on (an IAC bus is both in and out).
  const loop={id:'i2',name:'IAC Driver Bus 1',type:'input',state:'connected',onmidimessage:null}
  midi.access.inputs.set('i2',loop)
  link.set({input:''})
  assert.equal(typeof loop.onmidimessage,'function')
  link.set({output:'IAC Driver Bus 1'})
  assert.equal(loop.onmidimessage,null)
  assert.equal(typeof midi.input.onmidimessage,'function')
  link.set({input:'Keys'})
  midi.play([0x90,57,90],1000);midi.play([0x90,60,90],1010);midi.play([0x90,64,90],1020)
  midi.play([0x80,57,0],1400);midi.play([0x80,60,0],1400);midi.play([0x80,64,0],1410)
  assert.deepEqual(link.captured.map(v=>v.label),['m'])
})

test('Panic ends sent notes, then sends sustain off, All sound off and All notes off on every channel',async t=>{
  const {clock}=fakeAudio(t)
  const player=new Player(scene('Low Tide'))
  await player.unlock()
  const {link,midi}=linked(player,clock)
  await link.connect()
  link.set({output:'IAC Driver Bus 1',route:'Both'})
  link.tap.strike({midi:60,velocity:.8,time:clock.now+.01,duration:4,voice:0,group:0,layer:0,role:'Melody',volume:80})
  link.panic()
  const kinds=midi.sent.map(m=>m.data[0]&0xF0)
  assert.deepEqual(kinds.slice(0,2),[0x90,0x80])
  assert.equal(midi.sent.filter(m=>m.data[0]>=0xB0&&m.data[0]<0xC0&&m.data[1]===123).length,16)
  assert.deepEqual(balanced(midi.sent),{problems:[],open:[]})
})
