// Space & depth (Mix): Chorus, Reflections and Shimmer. Opt-in: absent or 0 must build nothing,
// so every existing scene keeps its exact graph. Offline renders of the real sound (energy,
// peaks, clicks) are in studio.browser.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,strikePlan} from '../src/engine/audio.ts'
import {makeScore,tidalLoom} from '../src/engine/score.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {buildShuffle,shuffleDefaults,shuffleRequest} from '../src/engine/shuffle.ts'
import {latestVersion,linkFor,readLink,sceneOf,urlFor} from '../src/engine/share.ts'
import {validSound,soundOf,applySound} from '../src/engine/kits.ts'
import {gentleScene,nightDefaults} from '../src/engine/nightScene.ts'

// A fake AudioContext that records every node by kind, its connections and automation.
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
const kinds=nodes=>nodes.map(n=>n.kind).join(' ')
const last=p=>p.events.at(-1)
// A scene's graph: the Mixer after unlock, then one strike of every voice.
async function graph(t,score){
  const {created}=fakeAudio(t)
  const p=new Player(score)
  await p.unlock()
  for(let i=0;i<score.count;i++)p.mixer.trigger(score,i,0,10.2)
  return {p,m:p.mixer,created}
}

test('chorus, reflections and shimmer absent or at 0 build no nodes and leave the original graph',async t=>{
  const base=await graph(t,tidalLoom)
  for(const extra of [{chorus:0,reflections:0,shimmer:0},{chorus:undefined,reflections:undefined,shimmer:undefined},{chorus:0,chorusRate:.6,reflections:0,roomSize:150,shimmer:0}]){
    const {m,created}=await graph(t,{...tidalLoom,...extra})
    assert.equal(kinds(created),kinds(base.created),JSON.stringify(extra))
    assert.equal(m.chorusFx,undefined)
    assert.equal(m.reflectFx,undefined)
    assert.equal(m.shimmerFx,undefined)
    assert.equal(m.shimmer,0)
  }
})

test('space and depth build once, move only their sends, and retime the room while silent',async t=>{
  const {clock,created}=fakeAudio(t)
  const p=new Player(tidalLoom)
  await p.unlock()
  const m=p.mixer,before=created.length
  p.update({...p.score,chorus:60,reflections:40})
  const added=created.slice(before)
  assert.equal(added.filter(n=>n.kind==='delay').length,3+8,'three chorus lines and eight reflection taps')
  assert.equal(added.filter(n=>n.kind==='osc').length,3,'three chorus LFOs, which run on their own')
  for(const lfo of m.chorusFx.lfos)assert.ok(!m.voices.has(lfo),'a hard stop never stops an LFO')
  // The chorus lines stay between 8 and 25 ms and swing at about 0.25 Hz.
  const lines=added.filter(n=>n.kind==='delay').slice(0,3)
  for(const d of lines){
    const swing=d.delayTime.value
    assert.ok(swing>=.008&&swing<=.025)
  }
  assert.deepEqual(m.chorusFx.lfos.map(o=>Math.round(o.frequency.value*1000)/1000),[.25,.328,.193])
  // Reflection taps: 7 to 80 ms at room size 100%, quieter as they go.
  const taps=m.reflectFx.taps.map(d=>d.delayTime.value)
  assert.ok(taps.every((x,i)=>x>=.007&&x<=.08&&(!i||x>taps[i-1])),String(taps))
  // Both listen to the notes after the transport gate, and their sends rise smoothly.
  assert.ok(m.transport.out.includes(m.chorusFx.send)&&m.transport.out.includes(m.reflectFx.send))
  assert.deepEqual(last(m.chorusFx.send.gain).slice(0,2),['setTargetAtTime',.6*.8])
  assert.equal(m.chorusFx.send.gain.value,0,'built silent, then faded in')
  // Edits reuse the nodes: 0 closes the send; a rate change glides the LFOs.
  clock.now=12
  const built=created.length
  p.update({...p.score,chorus:0,chorusRate:.4,reflections:0})
  assert.equal(created.length,built)
  assert.deepEqual(last(m.chorusFx.send.gain).slice(0,2),['setTargetAtTime',0])
  assert.deepEqual(last(m.reflectFx.send.gain).slice(0,2),['setTargetAtTime',0])
  for(const o of m.chorusFx.lfos)assert.equal(last(o.frequency)[0],'setTargetAtTime')
  // Room size: dip the taps, jump the delays while silent, then bring them back.
  p.update({...p.score,reflections:50,roomSize:150})
  const gate=m.reflectFx.gate.gain.events.map(e=>e[0])
  assert.deepEqual(gate,['cancelAndHoldAtTime','setTargetAtTime','setTargetAtTime'])
  assert.equal(m.reflectFx.gate.gain.events[1][1],0)
  for(const [i,d] of m.reflectFx.taps.entries()){
    const [name,value,at]=last(d.delayTime)
    assert.equal(name,'setValueAtTime')
    assert.ok(at>=12.05&&Math.abs(value-taps[i]*1.5)<1e-9)
  }
  assert.equal(created.length,built)
})

test('shimmer adds two partials per strike to the reverb alone, inside the budget, and fades on a hard stop',async t=>{
  const {clock,created}=fakeAudio(t)
  const s={...makeScore('Halo'),sound:'Sine',shimmer:80,release:3000}
  s.layers=s.layers.map((l,i)=>({...l,role:i===2?'Drum':'Melody'}))
  const p=new Player(s)
  await p.unlock()
  const m=p.mixer,fx=m.shimmerFx
  assert.ok(fx&&m.room)
  assert.ok(fx.send.out.includes(fx.gate)&&fx.gate.out.includes(m.room),'send → gate → reverb')
  assert.ok(created.some(n=>n.kind==='constant'&&n.out.includes(fx.send)),'a silent source keeps the gate running')
  assert.equal(last(fx.send.gain)[1],.8*.8*1.6,'Shimmer, scaled by the Struck notes level')
  const strike=(i,at)=>{
    const from=created.length
    m.trigger(s,i,0,at)
    const fresh=created.slice(from),pans=fresh.filter(n=>n.kind==='pan')
    const halo=pans.find(n=>n.out.includes(fx.send))
    return {fresh,halo,partials:halo?fresh.filter(n=>n.kind==='osc'&&n.out[0]?.out[0]===halo):[]}
  }
  const one=strike(0,10.5)
  const midi=strikePlan(s,0,0).midi,f=440*2**((midi-69)/12)
  assert.deepEqual(one.partials.map(o=>Math.round(o.frequency.value/f*1000)/1000),[2,3],'an octave and a twelfth: the note\'s own harmonics')
  for(const o of one.partials){
    const g=o.out[0].gain.events
    assert.deepEqual(g[0],['setValueAtTime',.00001,10.5])
    assert.equal(g[1][0],'linearRampToValueAtTime')
    assert.ok(g[1][2]>=10.8,'a slow attack')
    assert.equal(g[2][0],'exponentialRampToValueAtTime')
    assert.ok(m.sources.get(o).cost===1&&m.voices.has(o))
  }
  assert.ok(!one.halo.out.includes(m.notes),'never in the dry notes')
  assert.equal(m.strikes.get(one.halo).length,2,'a strike of its own, so the budget can retire it')
  // Drums get no halo; a full budget or a strained device skips it rather than retire a note.
  assert.equal(strike(2,10.6).partials.length,0)
  let load=0
  for(const g of m.strikes.values())load+=m.cost(g)
  m.budget=load+1
  const full=strike(1,10.7)
  assert.equal(full.partials.length,0)
  assert.ok(full.fresh.some(n=>n.kind==='osc'&&n.out[0]?.out[0]?.out.includes(m.notes)),'the note itself still plays')
  m.budget=10000
  m.strained=true
  assert.equal(strike(3,10.8).partials.length,0)
  m.strained=false
  // Shimmer to 0: the send closes and new strikes add nothing.
  p.update({...p.score,shimmer:0})
  assert.equal(last(fx.send.gain)[1],0)
  assert.equal(strike(4,10.9).partials.length,0)
  // A hard stop fades the shimmer gate with the transport gates.
  clock.now=11
  m.stop()
  assert.equal(fx.gate.gain.events[0][0],'cancelScheduledValues')
  assert.equal(fx.gate.gain.events[1][0],'setValueCurveAtTime')
  assert.ok(one.partials.every(o=>o.stopped<=11.04),'sounding partials stop at the bottom of the fade')
})

test('space and depth round-trip through saved scenes, sound kits and Night',()=>{
  const s=JSON.parse(JSON.stringify({...tidalLoom,chorus:35,chorusRate:.15,reflections:60,roomSize:120,shimmer:44}))
  const v=validateScore(s)
  assert.deepEqual([v.chorus,v.chorusRate,v.reflections,v.roomSize,v.shimmer],[35,.15,60,120,44])
  for(const bad of [{chorus:101},{chorusRate:0},{chorusRate:2},{reflections:-1},{roomSize:40},{roomSize:151},{shimmer:'50'}])
    assert.throws(()=>validateScore({...s,...bad}),JSON.stringify(bad))
  // Keep sound carries them; a kit without them leaves them absent.
  const kit=soundOf(v)
  assert.ok(validSound(JSON.parse(JSON.stringify(kit))))
  assert.deepEqual([kit.mix.chorus,kit.mix.chorusRate,kit.mix.reflections,kit.mix.roomSize,kit.mix.shimmer],[35,.15,60,120,44])
  const plain=applySound(v,soundOf(tidalLoom))
  for(const k of ['chorus','chorusRate','reflections','roomSize','shimmer'])assert.ok(!(k in plain),k)
  assert.ok(!validSound({...kit,mix:{...kit.mix,shimmer:200}}))
  // Night halves Shimmer and leaves a scene without it unchanged.
  for(const preset of ['Screen saver','Wind down','Sleep sounds']){
    assert.equal(gentleScene(v,nightDefaults(preset,v)).shimmer,preset==='Screen saver'?44:22)
    assert.ok(!('shimmer' in gentleScene(tidalLoom,nightDefaults(preset,tidalLoom))))
  }
})

test('Keep sound carries space and depth into a shuffle whose link and backup rebuild it exactly',()=>{
  const depth={chorus:40,chorusRate:.3,reflections:55,roomSize:80,shimmer:25}
  const current={...recallDiscovery(321,60,latestVersion),...depth}
  const {scene}=buildShuffle(777,60,shuffleRequest({...shuffleDefaults,keepSound:true},current))
  assert.deepEqual(Object.fromEntries(Object.keys(depth).map(k=>[k,scene[k]])),depth)
  const read=readLink(new URL(urlFor(linkFor(scene).link,'https://example.test/resonance/')).search)
  assert.deepEqual(sceneOf(read.link,60),scene)
  const backup={format:'resonance-v1',current:scene,favorites:[scene],recent:[],saved:[]}
  const back=parseBackup(JSON.stringify(backup))
  assert.deepEqual(back.current,scene)
  assert.deepEqual(back.favorites[0],scene)
  // A shuffle without Keep sound takes its own, drawn by mood (Discovery v7), not these.
  const plain=buildShuffle(777,60,shuffleRequest(shuffleDefaults,current)).scene
  assert.deepEqual(plain,recallDiscovery(777,60,latestVersion))
  assert.notDeepEqual(Object.fromEntries(Object.keys(depth).map(k=>[k,plain[k]])),depth)
})
