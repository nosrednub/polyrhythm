// Long sessions stay bounded: the conversation caches, the Mixer's voice maps and what the
// Conversation view draws, all on virtual clocks; and Auto detail, fed made-up frame times.
// The browser side (heap, DOM nodes, listeners over simulated hours) is in studio.browser.mjs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {presets,longArc,playbackBpm,orreryFades} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {talkConversation,talkHits,talkNow,talkClockOf,talkCacheSize,talkCacheStats,talkCacheLimit,talkMemoLimit} from '../src/engine/voice.ts'
import {drawConversation,conversationDrawn} from '../src/visualizers/conversation.ts'
import {drawOrrery,orreryLanes,orreryPlan,orreryKept,orreryDrawn} from '../src/visualizers/orrery.ts'
import {DetailGovernor,detailCaps,detailLevels} from '../src/visualizers/detail.ts'

const between=presets.find(s=>s.name==='Between the Words')
// A scene object of its own, so the per-score cache starts empty.
const own=(s,patch={})=>({...structuredClone(s),...patch})

test('the conversation caches keep a few conversations however long the session or however many seeks',()=>{
  const s=own(between),k=talkClockOf(s)
  for(let n=0;n<40;n++){talkConversation(s,n);talkNow(s,n*k.T+k.T/2)}
  // Seeks anywhere in the first hundred conversations, by a fixed sequence.
  for(let i=0;i<60;i++)talkNow(s,((i*7919)%100)*k.T+(i*37)%k.T)
  const size=talkCacheSize(s)
  assert.ok(size.score<=talkCacheLimit&&size.memo<=talkMemoLimit,JSON.stringify(size))
  assert.ok(talkCacheLimit>=3,'playback reads the conversation before, the one sounding and the next')
})

test('playing straight through builds each conversation once: the cap never makes playback rebuild one',()=>{
  const s=own(between,{conversation:{...between.conversation,seed:4242}}),k=talkClockOf(s),bpm=playbackBpm(s)
  const before=talkCacheStats.builds
  // The scheduler's 25 ms ticks with their look-ahead, and a frame between each, over three conversations.
  const step=.025*bpm/60
  for(let b=0;b<3*k.T;b+=step){talkHits(s,b,b+.12*bpm/60);talkNow(s,b)}
  const builds=talkCacheStats.builds-before
  assert.ok(builds<=4,'built '+builds+' conversations for three played')
  assert.ok(talkCacheSize(s).score<=talkCacheLimit)
})
test('two Conversation shape layers play straight through without rebuilding each other\'s conversations',()=>{
  // Shape layers get a new score object on every call (art.ts artClock), so only the shared memo holds them.
  const a=own(between,{conversation:{...between.conversation,seed:5151}}),b=own(between,{conversation:{...between.conversation,seed:6161}})
  const k=talkClockOf(a),bpm=playbackBpm(a),step=.025*bpm/60,before=talkCacheStats.builds
  for(let t=0;t<3*k.T;t+=step)for(const s of [a,b]){talkHits({...s},t,t+.12*bpm/60);talkNow({...s},t)}
  const builds=talkCacheStats.builds-before
  assert.ok(builds<=8,'built '+builds+' conversations for three played in each of two layers')
  assert.ok(talkCacheSize().memo<=talkMemoLimit)
})

test('an hour of the Orrery keeps no more lines or places than its first cycles, on every Weave fade',()=>{
  const c=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true}})
  for(const name of ['Daybreak','Venus Rose'])for(const fade of orreryFades){
    const base=presets.find(s=>s.name===name),s=own(base,{orrery:{...base.orrery,fade}}),bpm=playbackBpm(s),R=300,lanes=orreryLanes(s,800,700,R),{pairs,samples}=orreryPlan(s,lanes)
    const melody=new Set(pairs.flat()).size
    for(let t=0;t<=3600;t+=8){
      drawOrrery(c,s,t*bpm/60,R,lanes,['#ffffff'],1)
      assert.ok(orreryDrawn.lines<=2*samples*pairs.length&&orreryKept(s)<=(3*samples+800)*melody,name+' '+fade+' '+t+' '+orreryKept(s))
    }
  }
})

// A fake AudioContext on a virtual clock whose sources end, as real ones do, once the clock
// passes their stop time: run(now) fires their onended.
function context(t){
  const sources=[],clock={now:0}
  const param=value=>{
    const p={value}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])p[name]=()=>p
    return p
  }
  const node=(kind,source)=>()=>{
    const n={kind,connected:0,connect(x){n.connected++;return x},disconnect(){n.connected=0;n.disconnected=true},gain:param(1),delayTime:param(0),frequency:param(440),
      playbackRate:param(1),Q:param(0),pan:param(0),offset:param(1),threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),curve:null,type:'sine',buffer:null,
      start(at=0){n.started=at},stop(at=0){n.stopped=at}}
    if(source)sources.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    state='running';sampleRate=48000
    get currentTime(){return clock.now}
    createGain=node('gain');createConvolver=node('convolver');createDelay=node('delay');createBiquadFilter=node('filter');createWaveShaper=node('shaper')
    createDynamicsCompressor=node('compressor');createStereoPanner=node('pan');createOscillator=node('osc',true);createBufferSource=node('buffer',true);createConstantSource=node('constant',true)
    createBuffer(channels,length,sampleRate){
      const data=Array.from({length:channels},()=>new Float32Array(length))
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i],copyToChannel(src,i){data[i].set(src)}}
    }
    resume(){return Promise.resolve()}
    close(){}
  }
  let ended=0
  function run(){
    for(let i=0;i<sources.length;i++){
      const n=sources[i]
      if(n.stopped!==undefined&&n.stopped<=clock.now&&!n.ended){n.ended=true;ended++;n.onended?.()}
    }
    // Forget ended sources, as the browser does.
    for(let i=sources.length-1;i>=0;i--)if(sources[i].ended)sources.splice(i,1)
  }
  return {clock,run,sources,ended:()=>ended}
}
const sizes=m=>({strikes:m.strikes.size,voices:m.voices.size,sources:m.sources.size,starts:m.starts.size,bed:m.bed.size})

test('the Mixer\'s voice maps return to empty once the notes end, through long plays of dense scenes',async t=>{
  const scenes=[['Between the Words',between,1100],['Long Arc',longArc,900],['14184',recallDiscovery(14184,6,6),600]]
  for(const [name,scene,seconds] of scenes){
    const {clock,run}=context(t)
    const p=new Player(structuredClone(scene))
    await p.unlock()
    const m=p.mixer
    // Deterministic: renders at strike time are limited by wall time otherwise.
    m.bank.syncBudgetMs=Infinity
    p.playing=true
    p.seek(0)
    const peak={strikes:0,voices:0,sources:0,starts:0,bed:0}
    // 25 ms scheduler ticks on the audio clock, as play() runs them.
    for(let i=1;i*.025<=seconds;i++){
      clock.now=i*.025
      p.tick()
      run()
      for(const [k,v] of Object.entries(sizes(m)))peak[k]=Math.max(peak[k],v)
    }
    assert.ok(peak.strikes>0,name+' played')
    // While playing, what is held stays within the polyphony budget (sources cost at least one
    // unit each) plus the chord bed: nothing piles up over the session.
    assert.ok(peak.sources<=m.maxBudget&&peak.strikes<=m.maxBudget,name+': '+JSON.stringify(peak))
    // Voices are the sources, the bed (with a Chord swell's 23 while it sounds: 7 low, 12 of the chord, 4 of shimmer)
    // and Resonance blooms (four oscillators, ringing 14 s).
    assert.ok(peak.bed<=48+(scene.chordSwell?23:0)&&peak.voices<=peak.sources+peak.bed+32,name+': '+JSON.stringify(peak))
    assert.ok(p.recent.length<200,name+': recent '+p.recent.length)
    // Without a stop: once the last notes have rung out, only a held chord bed remains.
    clock.now+=60
    run()
    const rest=sizes(m)
    assert.deepEqual({strikes:rest.strikes,sources:rest.sources,voices:rest.voices-rest.bed,starts:rest.starts-rest.bed},{strikes:0,sources:0,voices:0,starts:0},name+' rung out')
    p.pause()
    clock.now+=30
    run()
    assert.deepEqual(sizes(m),{strikes:0,voices:0,sources:0,starts:0,bed:0},name+' after the notes end')
  }
})

// A 2D context that draws nothing and counts arcs.
function canvas(){
  const counts={arc:0}
  const c=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    if(key==='arc')return ()=>{counts.arc++}
    if(key==='createRadialGradient'||key==='createLinearGradient')return ()=>({addColorStop(){}})
    if(key==='measureText')return ()=>({width:10})
    return ()=>{}
  },set(target,key,value){target[key]=value;return true}})
  return {c,counts}
}
test('the Conversation view keeps every seed and caps reflections and threads at every detail level',()=>{
  for(const context of [144,233]){
    const s=own(between,{conversation:{...between.conversation,context,canons:4,threads:'Full'}})
    const k=talkClockOf(s),total=k.S*k.N
    // The end of the context, just after the last note: the whole flower, threads fresh.
    const talk=talkConversation(s,0),b=talk.voice.at(-1).beat+.1
    assert.equal(talkNow(s,b).said,total)
    const drawn=[]
    for(let d=0;d<detailLevels;d++){
      const {c,counts}=canvas()
      drawConversation(c,s,b,300,800,800,d)
      const n={...conversationDrawn,arcs:counts.arc}
      drawConversation(canvas().c,s,b,300,800,800,d)
      assert.deepEqual({...conversationDrawn,arcs:n.arcs},n,'the same beat draws the same')
      // Every seed stays (the flower keeps its shape); the oldest only dim.
      assert.equal(n.seeds,total,context+' at level '+d)
      assert.ok(n.reflections<=4*detailCaps.reflections[d],context+' reflections '+n.reflections)
      assert.ok(n.threads>0&&n.threads<=7+detailCaps.threads[d],context+' threads '+n.threads)
      drawn.push(n)
    }
    for(let d=1;d<detailLevels;d++)assert.ok(drawn[d].arcs<=drawn[d-1].arcs,'level '+d+' draws no more: '+drawn.map(x=>x.arcs))
    assert.ok(drawn[3].arcs<drawn[0].arcs*.75,'Light draws less: '+drawn.map(x=>x.arcs))
  }
})

// Auto detail, fed the frame times of a made-up device whose frames get quicker as it draws less.
function device(times,mode='Auto'){
  const g=new DetailGovernor(()=>mode),levels=[]
  let downs=0,ups=0,last=0
  return {g,levels,run(seconds){
    for(let t=0;t<seconds*1000;){
      const dt=times[g.level]
      const level=g.feed(dt)
      if(level>last)downs++;if(level<last)ups++
      last=level;levels.push(level);t+=dt
    }
    return {downs,ups}
  }}
}
test('Auto detail steps down while frames run long, probes back up with backoff and leaves a 30 Hz display alone',()=>{
  // Quick enough: stays at Full.
  const fast=device([16.7,16.7,16.7,16.7])
  assert.deepEqual(fast.run(60),{downs:0,ups:0})
  // Slow at Full and level 1, fine from level 2: settles at 2, probing level 1 less and less often.
  const slow=device([40,30,20,15])
  const {ups}=slow.run(600)
  assert.equal(slow.g.level,2)
  const tail=slow.levels.slice(-2000)
  assert.ok(tail.filter(l=>l===2).length>.95*tail.length,'mostly at level 2')
  assert.ok(ups<=8,'probes back off: '+ups+' probes in ten minutes')
  assert.ok(slow.g.probe>6000)
  // Only Light helps (fewer pixels on a phone): the steps that gain nothing carry on down to it.
  const steep=device([70,70,70,16.7])
  steep.run(60)
  assert.equal(steep.g.level,3)
  // A display that runs at 30 Hz whatever is drawn: even Light gains nothing, so back to Full.
  const capped=device([33.3,33.3,33.3,33.3])
  capped.run(120)
  assert.equal(capped.g.level,0)
  assert.ok(capped.levels.slice(-1000).every(l=>l===0))
  // A 30 Hz display that later runs heavy still steps down.
  const display=[33.3,33.3,33.3,33.3],busy=device(display)
  busy.run(60)
  assert.equal(busy.g.level,0)
  display.splice(0,4,60,45,25,20)
  busy.run(30)
  assert.equal(busy.g.level,2)
  // Full and Light are fixed whatever the frames; gaps over 250 ms (a hidden tab) are ignored.
  assert.equal(device([90,90,90,90],'Full').run(30).downs,0)
  const light=new DetailGovernor(()=>'Light')
  assert.equal(light.feed(5),detailLevels-1)
  const auto=new DetailGovernor(()=>'Auto')
  for(let i=0;i<200;i++)auto.feed(1000)
  assert.equal(auto.level,0)
})

test('a chord bed starts on oscillators, its loops take over during the chord, and later chords start on loops',async t=>{
  const {clock,run,sources}=context(t)
  const p=new Player({...longArc,padSound:'Soft choir',bassSound:'Reed organ'})
  await p.unlock()
  // Sources fading out (a released one stops within 8 time constants, about 7 s) are not the bed any more.
  const m=p.mixer,bed=()=>[...m.bed].filter(v=>v.stopped===undefined||v.stopped>clock.now+8),step=s=>{for(const end=clock.now+s;clock.now<end;){clock.now+=.025;p.tick();run()}}
  p.playing=true
  p.seek(0)
  assert.deepEqual([m.bedStats.loops,m.bedStats.fallbacks],[0,2],'the pad and the bass wait on oscillators')
  assert.ok(m.bed.size&&[...m.bed].every(v=>v.kind==='osc'))
  await m.bank.drain()
  step(.05)
  assert.equal(m.bedStats.loops,2)
  assert.ok(bed().length&&bed().every(v=>v.kind==='buffer'&&v.loop&&v.buffer.duration>=6&&v.buffer.duration<=12),'loops carry the chord on; the oscillators are fading')
  // A live edit keeps the chord as it sounds; a new pad sound replaces it; a hard stop ends everything.
  const held=bed()
  p.update({...p.score,glow:10,swing:20})
  assert.deepEqual(bed(),held)
  p.update({...p.score,padSound:undefined})
  assert.ok(bed().some(v=>v.kind==='osc'))
  p.update({...p.score,padSound:'Soft choir'})
  const chord=m.bedStats.loops,waits=m.bedStats.fallbacks
  for(let i=0;i<400&&m.bedStats.loops<chord+2;i++){step(1);await m.bank.drain()}
  assert.deepEqual([m.bedStats.loops,m.bedStats.fallbacks],[chord+2,waits],'the next chord was prepared ahead')
  p.pause()
  assert.deepEqual([m.bed.size,m.bedWaits.length],[0,0])
  clock.now+=60;run()
  assert.equal(sources.filter(v=>v.kind==='buffer').length,0,'no loop plays on')
})
