// Long sessions stay bounded: the conversation caches, the Mixer's voice maps and what the
// Conversation view draws, all on virtual clocks; and Auto detail, fed made-up frame times.
// The browser side (heap, DOM nodes, listeners over simulated hours) is in studio.browser.mjs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {presets,longArc,playbackBpm} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {talkConversation,talkHits,talkNow,talkClockOf,talkCacheSize,talkCacheStats,talkCacheLimit} from '../src/engine/voice.ts'
import {drawConversation,conversationDrawn} from '../src/visualizers/conversation.ts'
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
  assert.ok(size.score<=talkCacheLimit&&size.memo<=talkCacheLimit,JSON.stringify(size))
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
      playbackRate:param(1),Q:param(0),pan:param(0),offset:param(1),threshold:param(-24),ratio:param(12),attack:param(.003),release:param(.25),curve:null,type:'sine',buffer:null,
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
  const scenes=[['Between the Words',between,1100],['Long Arc',longArc,900],['14184',recallDiscovery(14184,6),600]]
  for(const [name,scene,seconds] of scenes){
    const {clock,run}=context(t)
    const p=new Player(structuredClone(scene))
    await p.unlock()
    const m=p.mixer
    // Deterministic: renders at strike time are limited by wall time otherwise.
    m.bank.syncBudgetMs=Infinity
    p.playing=true
    p.seek(0)
    let most=0
    // 25 ms scheduler ticks on the audio clock, as play() runs them.
    for(let i=1;i*.025<=seconds;i++){
      clock.now=i*.025
      p.tick()
      run()
      most=Math.max(most,m.strikes.size)
    }
    assert.ok(most>0,name+' played')
    // While playing, the strikes held stay within the polyphony budget.
    assert.ok(most<=m.maxBudget,name+': '+most+' strikes held')
    assert.ok(p.recent.length<200,name+': recent '+p.recent.length)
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
test('the Conversation view draws at most its caps at every detail level, the oldest seeds first to go',()=>{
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
      assert.equal(n.seeds,Math.min(total,detailCaps.seeds[d]),context+' at level '+d)
      assert.ok(n.reflections<=4*detailCaps.reflections[d],context+' reflections '+n.reflections)
      assert.ok(n.threads>0&&n.threads<=7+detailCaps.threads[d],context+' threads '+n.threads)
      drawn.push(n)
    }
    for(let d=1;d<detailLevels;d++)assert.ok(drawn[d].arcs<drawn[d-1].arcs||drawn[d].arcs===drawn[d-1].arcs&&d===1,'level '+d+' draws less: '+drawn.map(x=>x.arcs))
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
