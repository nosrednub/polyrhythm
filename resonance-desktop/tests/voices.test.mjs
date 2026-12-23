// The Mixer's voices: legacy oscillator strikes keep their exact node graph, and rendered
// instruments (buffer voices) share the same stop, retime, retire and budget rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Player,strikePlan,trims,bodyTrim,bufferCost,fallbackPatch,usesRendered,voiceBalance,slowBalance} from '../src/engine/audio.ts'
import {presets,makeScore,note,playbackBpm,instruments,tidalLoom,withVoices} from '../src/engine/score.ts'
import {renderedInstruments,layerFor} from '../src/engine/instruments.ts'
import {validateScore} from '../src/engine/library.ts'
import {cycleBeats,crossings} from '../src/engine/rhythm.ts'
import {population,ensembleDefaults,gateCount} from '../src/engine/ensemble.ts'
import {duplicateArt,artLayers,artClock} from '../src/engine/art.ts'

// Rounded so Linux CI and macOS agree on the last bits of Math.sin and friends.
const nano=x=>typeof x==='number'?Math.round(x*1e9)/1e9:x

// A fake AudioContext that records every node, connection, automation call, start and stop.
export function recorder(t,start=0){
  const created=[]
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a.map(v=>v instanceof Float32Array?'curve':nano(v))]);return p}
    return p
  }
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(){},gain:param(1),delayTime:param(0),frequency:param(440),
      playbackRate:param(1),Q:param(0),pan:param(0),threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),
      oversample:'none',curve:null,type:'sine',buffer:null,
      start(at){n.started=at},stop(at){n.stops=(n.stops??0)+1;n.stopped=at}}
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
    createBuffer(channels,length,sampleRate){
      const data=Array.from({length:channels},()=>new Float32Array(length))
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i],copyToChannel(src,i){data[i].set(src)}}
    }
    close(){}
  }
  return {clock,created}
}
// The oscillators of one strike: everything created by the call that feeds its panner.
function strikeGraph(created,from){
  const fresh=created.slice(from)
  const pan=fresh.find(n=>n.kind==='pan')
  if(!pan)return []
  return fresh.filter(n=>n.kind==='osc'&&n.out[0]?.out[0]===pan).map(o=>{
    const g=o.out[0]
    return {type:o.type,frequency:nano(o.frequency.value),sweep:o.frequency.events,gain:g.gain.events,start:nano(o.started),stop:nano(o.stopped)}
  })
}

// The legacy strike, copied from audio.ts trigger() before rendered instruments were added
// (commit 3ee603d). Every legacy scene must keep building exactly this graph.
const legacyPartials={
  Glass:[[1,1,1],[2.01,.22,.5],[3.98,.095,.25]],
  Felt:[[1,1,1],[2,.28,.47],[3,.11,.19],[4,.04,.12]],
  Marimba:[[1,1,.5],[4,.18,.12],[7.8,.04,.06]],
  Pad:[[1,.8,1],[1.004,.5,.95],[2,.16,.9]]
}
const legacyWave={Triangle:'triangle',Square:'square',Saw:'sawtooth'}
function legacyStrike(s,i,k,t,b=0,harmony=s,art,sampleRate=48000){
  const p=s.ensemble
  const g=p?.groupLayers?.[Math.floor(i/(p.notes*p.copies))]
  const l=p?{degree:0,volume:64,muted:false,sound:'Inherit',phase:0,...g,pan:g?.pan??Math.round(55*Math.sin(i%p.notes*2.4))}:s.layers[i]
  const voice=l.sound==='Inherit'?(l.role==='Drum'?'Sine':s.sound):l.sound
  const hit=note(s,i,k,b,harmony)
  const midi=Math.min(120,Math.max(12,hit.midi+(art?.transpose??0)))
  const velocity=hit.velocity*(art?.level??100)/100,gate=hit.gate
  if(l.muted||!l.volume)return []
  const blend=s.overlay&&l.role!=='Drum'?(s.blend??30)/100:0
  const patch=(instrument,level)=>(legacyPartials[instrument]??[[1,legacyWave[instrument]?.45:1,1]]).map(([ratio,amp,length])=>({ratio,amp:amp*level,length,instrument}))
  const parts=patch(voice,1-blend)
  if(s.overlay&&blend)parts.push(...patch(s.overlay,blend))
  const body=Math.min(100,s.resonance??0)/100
  if(body&&l.role!=='Drum'){
    const weight=Math.max(.25,Math.min(1,(84-midi)/36))
    parts.push({ratio:.5,amp:.75*body*weight,length:2.6,instrument:'Sine'},{ratio:1.0035,amp:.3*body,length:1.4,instrument:'Sine'})
  }
  const density=s.ensemble?population(s.ensemble)*gateCount(s.ensemble)*playbackBpm(s)/s.bpm/s.ensemble.lap:0
  const balance=s.ensemble?Math.sqrt(7/Math.max(7,3*density)):Math.sqrt(7/s.count)*slowBalance(s)
  return parts.map(({ratio,amp,length,instrument})=>{
    const drum=l.role==='Drum'
    const sweep=[]
    if(drum){
      const pitch=44*2**(l.degree/12)
      sweep.push(['setValueAtTime',nano(pitch*3*ratio),nano(t)],['exponentialRampToValueAtTime',nano(pitch*ratio),nano(t+.06)])
    }
    const peak=t+(drum?.003:s.attack/1000)
    const end=peak+Math.max(.06,(drum?.34:s.release/1000)*length*gate)
    const level=.0016*l.volume*amp*velocity*balance
    return {type:legacyWave[instrument]??'sine',frequency:nano(Math.min(sampleRate*.44,440*2**((midi-69)/12)*ratio)),sweep,
      gain:[['setValueAtTime',.00001,nano(t)],['linearRampToValueAtTime',nano(level),nano(peak)],['exponentialRampToValueAtTime',.00001,nano(end)]],
      start:nano(t),stop:nano(end+.03)}
  })
}
const legacy=['Glass','Felt','Marimba','Pad','Sine','Triangle','Square','Saw']
// Legacy scenes and variations: every preset, every legacy sound, overlays, Resonance body,
// drums, group layers and shapes with transposes and levels.
function legacyScenes(){
  const scenes=presets.filter(s=>!usesRendered(s)).map(s=>({s}))
  for(const sound of legacy)scenes.push({s:{...makeScore(sound),sound,resonance:sound==='Felt'?70:0}})
  scenes.push({s:{...makeScore('Overlay'),sound:'Felt',overlay:'Glass',blend:40,resonance:55}})
  scenes.push({s:{...makeScore('Square pad'),sound:'Square',overlay:'Pad',blend:20}})
  const drums=makeScore('Drums')
  drums.layers=drums.layers.map((l,i)=>i%3===1?{...l,role:'Drum',degree:i%7}:i%3===2?{...l,sound:'Saw',role:'Bass',bassInterval:-12}:l)
  scenes.push({s:{...drums,overlay:'Marimba',resonance:40}})
  const sixfold=presets.find(s=>s.ensemble)
  if(sixfold)scenes.push({s:{...sixfold,resonance:30,ensemble:{...sixfold.ensemble,groupLayers:{0:{sound:'Saw',volume:50},1:{sound:'Marimba',pan:20},2:{muted:true}}}}})
  scenes.push({s:{...makeScore('Ensemble'),ensemble:{...ensembleDefaults}}})
  const base={...tidalLoom,resonance:20}
  const shape={...duplicateArt(base,artLayers(base)[0]),transpose:-7,level:70}
  scenes.push({s:{...base,stack:[artLayers(base)[0],shape]},art:true})
  return scenes
}

test('legacy instruments build exactly the oscillator graph they always did',async t=>{
  const {created}=recorder(t)
  const p=new Player(makeScore('Graph'))
  await p.unlock()
  const m=p.mixer
  let strikes=0,checked=0
  for(const {s,art} of legacyScenes()){
    p.update(s)
    const layers=art?artLayers(s):[undefined]
    for(const a of layers){
      const {score}=a?artClock(s,a):{score:s}
      const voices=score.ensemble?Math.min(population(score.ensemble),12):score.count
      for(let i=0;i<voices;i++)for(let k=0;k<2;k++){
        const time=1+strikes*.01,beat=k*1.5+i*.25
        const before=created.length
        m.trigger(score,i,k,time,beat,s,a)
        const expected=legacyStrike(score,i,k,time,beat,s,a)
        assert.deepEqual(strikeGraph(created,before),expected,`${s.name} voice ${i} strike ${k}`)
        // Nothing else: no buffer source, and every other oscillator belongs to a Resonance bloom.
        const fresh=created.slice(before),pans=fresh.filter(n=>n.kind==='pan')
        assert.equal(fresh.filter(n=>n.kind==='buffer').length,0)
        const bloom=fresh.filter(n=>n.kind==='osc'&&n.out[0]?.out[0]?.out[0]===m.transportBed)
        assert.equal(fresh.filter(n=>n.kind==='osc').length,expected.length+bloom.length)
        assert.equal(fresh.filter(n=>n.kind==='gain').length,expected.length+bloom.length)
        assert.equal(pans.length,(expected.length?1:0)+bloom.length)
        strikes++
        if(expected.length)checked++
        m.stop()
      }
    }
  }
  assert.ok(checked>300,'enough strikes compared: '+checked)
})

// ---------- Rendered instruments ----------

const kinds=nodes=>nodes.reduce((n,x)=>(n[x.kind]=(n[x.kind]??0)+1,n),{})
async function mixer(t,score=makeScore('Rendered'),start=0){
  const rec=recorder(t,start)
  const p=new Player(score)
  await p.unlock()
  // Deterministic: the 16 ms per 100 ms limit on renders at strike time depends on wall time.
  p.mixer.bank.syncBudgetMs=Infinity
  return {...rec,p,m:p.mixer}
}
// A strike's nodes, created by one trigger call (a Resonance bloom excluded).
function strikeNodes(m,created,from){
  const fresh=created.slice(from)
  const bloom=new Set()
  for(const n of fresh)if(n.kind==='osc'&&n.out[0]?.out[0]?.out[0]===m.transportBed)bloom.add(n).add(n.out[0]).add(n.out[0].out[0])
  return fresh.filter(n=>!bloom.has(n))
}
const strikeSources=m=>[...m.strikes.values()].flat()
const names=p=>p.events.map(e=>e[0])

test('the instrument list appends the rendered sounds after the eight legacy ones',()=>{
  assert.deepEqual(instruments.slice(0,8),legacy)
  assert.deepEqual(instruments.slice(8),[...renderedInstruments])
  for(const name of renderedInstruments)assert.ok(legacy.includes(fallbackPatch[name])&&trims[name]>0)
})

test('a rendered instrument plays one buffer voice per strike, with the legacy envelope timing and trimmed level',async t=>{
  const s={...makeScore('Bowl'),sound:'Singing Bowl',chaos:0,attack:20,release:3000}
  const {m,created}=await mixer(t,s)
  const before=created.length
  m.trigger(s,2,0,1,0)
  const nodes=strikeNodes(m,created,before)
  assert.deepEqual(kinds(nodes),{pan:1,buffer:1,gain:1})
  const [pan,source,gain]=[nodes.find(n=>n.kind==='pan'),nodes.find(n=>n.kind==='buffer'),nodes.find(n=>n.kind==='gain')]
  assert.equal(source.out[0],gain)
  assert.equal(gain.out[0],pan)
  assert.equal(pan.out[0],m.notes)
  const plan=strikePlan(s,2,0,0)
  const level=.0016*plan.l.volume*plan.velocity*Math.sqrt(7/s.count)*trims['Singing Bowl']
  const R=3*plan.gate
  assert.deepEqual(gain.gain.events,[['setValueAtTime',0,1],['linearRampToValueAtTime',nano(level),1.02],['setTargetAtTime',0,nano(1.02+.5*R),nano(R/11.5)]])
  assert.equal(source.started,1)
  assert.ok(source.stopped>1.02+.5*R&&source.stopped<=1+source.buffer.duration+1e-9)
  assert.equal(source.buffer.sampleRate<=48000,true)
  const entry=[...m.bank.cache.values()][0]
  assert.equal(entry.model,'Singing Bowl')
  assert.equal(entry.layer,layerFor(plan.hit.velocity))
  assert.deepEqual(m.summary().load,bufferCost)
  assert.deepEqual(m.renderedStats,{strikes:1,fallbacks:0})
})

test('second voice and Resonance body mix buffers and oscillators by what each sound is',async t=>{
  const {m,created}=await mixer(t)
  const cases=[
    [{sound:'Felt Piano',overlay:'Glass Bell',blend:30},{buffer:2,osc:0},2*bufferCost],
    [{sound:'Felt Piano',overlay:'Glass Bell',blend:30,resonance:60},{buffer:3,osc:0},3*bufferCost],
    [{sound:'Felt Piano',overlay:'Glass',blend:30},{buffer:1,osc:3},bufferCost+3],
    [{sound:'Felt',overlay:'Harp',blend:30},{buffer:1,osc:4},bufferCost+4],
    [{sound:'Felt',overlay:'Harp',blend:30,resonance:50},{buffer:1,osc:6},bufferCost+6],
    [{sound:'Kalimba',resonance:50},{buffer:2,osc:0},2*bufferCost]
  ]
  for(const [patch,want,load] of cases){
    const s={...makeScore('Mixed'),...patch}
    m.stop()
    const before=created.length
    m.trigger(s,1,0,2,0)
    const k=kinds(strikeNodes(m,created,before))
    assert.deepEqual([k.buffer??0,k.osc??0],[want.buffer,want.osc],JSON.stringify(patch))
    assert.equal(m.summary().load,load)
  }
  // The rendered body plays the Body model at the resonance amount (its weights are baked in).
  const s={...makeScore('Body'),sound:'Harp',resonance:50}
  m.stop()
  const before=created.length
  m.trigger(s,0,0,3,0)
  const sources=strikeNodes(m,created,before).filter(n=>n.kind==='buffer')
  const body=[...m.bank.cache.values()].find(e=>e.model==='Body'&&sources.some(n=>n.buffer===e.buffer))
  assert.ok(body,'one source plays the Body buffer')
  const plan=strikePlan(s,0,0,0)
  const level=.0016*plan.l.volume*plan.velocity*Math.sqrt(7/s.count)*.5*bodyTrim*body.note.scale/.9
  const g=sources.find(n=>n.buffer===body.buffer).out[0]
  assert.equal(g.gain.events[1][1],nano(level))
})

test('drums keep the oscillator sweep even when their instrument is rendered',async t=>{
  const s={...makeScore('Drums'),sound:'Felt Piano'}
  s.layers=s.layers.map((l,i)=>i===0?{...l,role:'Drum',sound:'Wood Marimba'}:l)
  const {m,created}=await mixer(t,s)
  const before=created.length
  m.trigger(s,0,0,1,0)
  const nodes=strikeNodes(m,created,before)
  assert.equal(kinds(nodes).buffer,undefined)
  const oscs=nodes.filter(n=>n.kind==='osc')
  assert.equal(oscs.length,3,'the Marimba patch')
  assert.ok(oscs.every(o=>names(o.frequency).join()==='setValueAtTime,exponentialRampToValueAtTime'))
})

test('a note that is not ready falls back to the legacy patch and is queued; a neighbour stands in once cached',async t=>{
  const s={...makeScore('Cold'),sound:'Vibraphone',chaos:0}
  const {m,created}=await mixer(t,s)
  m.bank.syncRender=false
  const plan=strikePlan(s,0,0,0)
  let before=created.length
  m.trigger(s,0,0,1,0)
  let k=kinds(strikeNodes(m,created,before))
  assert.deepEqual([k.buffer??0,k.osc],[0,3],'the Marimba patch plays it')
  assert.deepEqual(m.renderedStats,{strikes:1,fallbacks:1})
  assert.ok(m.bank.pending.has(m.bank.key('Vibraphone',plan.midi,layerFor(plan.hit.velocity))),'and the note is queued')
  await m.bank.drain()
  before=created.length
  m.trigger(s,0,0,2,0)
  k=kinds(strikeNodes(m,created,before))
  assert.deepEqual([k.buffer,k.osc??0],[1,0])
  // A semitone away, a cached neighbour is repitched rather than falling back.
  const neighbour={...s,layers:s.layers.map((l,i)=>i?l:{...l,steps:[{pitch:1}]})}
  const up=strikePlan(neighbour,0,0,0).midi
  assert.ok(up>plan.midi&&up<=plan.midi+2)
  before=created.length
  m.trigger(neighbour,0,0,3,0)
  const source=strikeNodes(m,created,before).find(n=>n.kind==='buffer')
  assert.ok(source&&Math.abs(source.playbackRate.value-2**((up-plan.midi)/12))<1e-12)
  assert.equal(m.renderedStats.fallbacks,1)
})

test('hard stop, live retime and the budget treat buffer voices like oscillators',async t=>{
  const s={...makeScore('Mixed voices'),sound:'Glass Bell',overlay:'Glass',blend:30,release:4000}
  s.layers=s.layers.map((l,i)=>({...l,volume:i===1?10:90,sound:i===3?'Felt':'Inherit'}))
  const {m,clock}=await mixer(t,s,10)
  m.trigger(s,0,0,9.5,0)
  m.trigger(s,1,0,9.8,0)
  const played=strikeSources(m)
  m.trigger(s,2,0,10.2,0)
  m.trigger(s,3,0,10.3,0)
  const pending=strikeSources(m).filter(o=>!played.includes(o))
  assert.ok(played.some(o=>o.kind==='buffer')&&pending.some(o=>o.kind==='buffer')&&pending.some(o=>o.kind==='osc'))
  // Retime: voices that have not started are cancelled without touching their envelopes.
  const quiet=strikeSources(m).filter(o=>!played.includes(o)&&!pending.includes(o))
  assert.equal(quiet.length,0)
  const events=new Map(strikeSources(m).map(o=>[o,m.voices.get(o).gain.events.length]))
  m.retime(false)
  for(const o of pending){assert.equal(o.stopped,10);assert.equal(m.voices.get(o).gain.events.length,events.get(o))}
  for(const o of played)assert.equal(m.voices.get(o).gain.events.length,events.get(o))
  // Hard stop: the same, and started voices stop at the bottom of the transport fade.
  m.trigger(s,2,1,10.4,0)
  const waiting=strikeSources(m).filter(o=>!played.includes(o)&&!pending.includes(o))
  const counts=new Map([...m.voices].map(([o,g])=>[o,g.gain.events.length]))
  m.stop()
  for(const o of waiting){assert.equal(o.stopped,10);assert.equal(counts.get(o),o.out[0].gain.events.length)}
  for(const o of played.filter(o=>o.kind==='buffer')){
    assert.equal(o.out[0].gain.events.length,counts.get(o),'the gates fade started buffer voices')
    assert.ok(o.stopped>10&&o.stopped<10.035)
  }
  // Budget: costs in oscillator units, quietest started strike retired first with a held release.
  clock.now=20
  m.trigger(s,0,0,20,0)
  const loud=strikeSources(m)
  m.trigger(s,1,0,20.2,0)
  const soft=strikeSources(m).filter(o=>!loud.includes(o))
  clock.now=21
  m.trigger(s,2,0,21.5,0)
  assert.equal(m.summary().load,3*(bufferCost+3))
  m.budget=m.summary().load
  m.trigger(s,4,0,21.6,0)
  assert.equal(m.summary().load,3*(bufferCost+3),'one strike of the same cost was retired')
  for(const o of soft){
    const g=m.voices.get(o).gain
    assert.deepEqual(names(g).slice(-2),['cancelAndHoldAtTime','setTargetAtTime'],o.kind)
    assert.equal(g.events.at(-1)[3],.025)
  }
  assert.ok(loud.every(o=>names(m.voices.get(o).gain).at(-1)!=='setTargetAtTime'||o.kind==='buffer'&&names(m.voices.get(o).gain).at(-2)!=='cancelAndHoldAtTime'),'the louder strike keeps ringing')
  assert.equal(m.retire(),bufferCost+3,'retire returns the cost it freed')
  m.stop()
})

test('a buffer voice reports its level for retirement, and holds it when released',async t=>{
  const s={...makeScore('Level'),sound:'Harp',release:5000}
  const {m,clock}=await mixer(t,s)
  m.trigger(s,0,0,.5,0)
  const [source]=strikeSources(m)
  const v=m.sources.get(source)
  assert.equal(v.cost,bufferCost)
  const peak=v.level(.4)
  assert.ok(peak>0&&v.level(.6)<=peak&&v.level(3)<v.level(.6))
  clock.now=1
  v.release(1,.025)
  assert.ok(v.level(1.3)<v.level(1)*1e-4)
  assert.ok(source.stopped<=1.2+1e-9)
})

test('pre-warm requests exactly the rendered notes the next strikes play, and only for rendered sounds',async t=>{
  const s={...makeScore('Warm'),sound:'Celesta',overlay:'Kalimba',blend:25,resonance:40,count:10}
  const {m,p,created}=await mixer(t,s)
  const to=Math.min(cycleBeats(s),24)
  const requested=p.warm(0,to)
  const keys=new Set([...m.bank.pending.keys(),...m.bank.cache.keys()])
  assert.equal(requested,keys.size,'each distinct note once')
  const wanted=new Set()
  for(const hit of crossings(s,0,to)){
    const plan=strikePlan(s,hit.i,hit.k,hit.beat)
    if(plan.l.muted||!plan.l.volume)continue
    for(const model of ['Celesta','Kalimba'])wanted.add(m.bank.key(model,m.bank.anchor(plan.midi),layerFor(plan.hit.velocity)))
    wanted.add(m.bank.key('Body',m.bank.anchor(plan.midi),1))
  }
  assert.deepEqual([...wanted].filter(k=>!keys.has(k)),[])
  assert.deepEqual([...keys].filter(k=>!wanted.has(k)),[])
  await m.bank.drain()
  // Warmed: the strikes neither fall back nor render at strike time.
  const renders=m.bank.renders
  m.bank.syncRender=false
  for(const hit of crossings(s,0,to))m.trigger(s,hit.i,hit.k,1+hit.beat,hit.beat)
  assert.equal(m.bank.renders,renders)
  assert.equal(m.renderedStats.fallbacks,0)
  assert.ok(created.some(n=>n.kind==='buffer'))
  // Legacy scenes ask for nothing.
  const bytes=m.bank.bytes
  p.score=makeScore('Legacy')
  assert.equal(usesRendered(p.score),false)
  assert.equal(p.warm(0,to),0)
  assert.equal(m.bank.bytes,bytes)
  assert.equal(m.bank.pending.size,0)
})

test('Play renders the first strikes at once and queues the rest of the window',async t=>{
  const s={...makeScore('Play'),sound:'Wood Marimba',bpm:120}
  const {m,p}=await mixer(t,s)
  p.playing=true
  p.seek(0)
  assert.ok(m.bank.renders>0,'the first strikes are rendered before they are scheduled')
  assert.equal(m.renderedStats.fallbacks,0)
  assert.ok(m.bank.pending.size>0,'later strikes wait for idle time')
  assert.ok(p.warmedTo>=30*playbackBpm(s)/60)
  p.playing=false
  await m.bank.drain()
})

test('an instrument edit warms its notes once edits settle, without rescheduling',async t=>{
  const {m,p}=await mixer(t,makeScore('Edit'))
  p.playing=true
  let retimes=0
  const retime=m.retime.bind(m)
  m.retime=k=>{retimes++;retime(k)}
  p.update({...p.score,sound:'Soft Pad'})
  assert.equal(retimes,0)
  assert.equal(m.bank.pending.size,0)
  await new Promise(r=>setTimeout(r,200))
  assert.ok(m.bank.pending.size+m.bank.cache.size>0)
  // A pitch edit that does not reschedule (octave) warms the new notes and drops the stale queue.
  // Let the first warm finish rendering, or a slow machine's still-running drain loop
  // would render the stale note below before the octave edit can drop it.
  await m.bank.drain()
  const before=new Set([...m.bank.pending.keys(),...m.bank.cache.keys()])
  // Queued, not yet drained: a note for what played before.
  m.bank.pending.set(m.bank.key('Harp',60,1),{model:'Harp',midi:60,layer:1})
  p.update({...p.score,octave:p.score.octave+1})
  await new Promise(r=>setTimeout(r,200))
  await m.bank.drain()
  const after=[...m.bank.pending.keys(),...m.bank.cache.keys()]
  assert.ok(!after.includes(m.bank.key('Harp',60,1)),'the stale request was dropped, never rendered')
  assert.ok(after.some(k=>!before.has(k)),'new notes for the new octave')
  p.playing=false
  await m.bank.drain()
})

test('the Body buffer is one render per key whatever the velocity; shapes count as rendered sounds',async t=>{
  const s={...makeScore('Body layers'),sound:'Celesta',resonance:50,chaos:0}
  s.layers=s.layers.map((l,i)=>({...l,steps:[{velocity:i%2?125:70}]}))
  const {m}=await mixer(t,s)
  for(let i=0;i<4;i++)m.trigger(s,i,0,1,0)
  const layers=new Set([...m.bank.cache.values()].filter(e=>e.model==='Celesta').map(e=>e.layer))
  assert.ok(layers.size>1,'the instrument follows the velocity layers')
  assert.deepEqual(new Set([...m.bank.cache.values()].filter(e=>e.model==='Body').map(e=>e.layer)),new Set([1]))
  const sixfold=presets.find(p=>p.ensemble)
  const shape={...duplicateArt(sixfold,artLayers(sixfold)[0])}
  shape.content={...shape.content,sound:'Harp'}
  assert.equal(usesRendered(sixfold),false)
  assert.equal(usesRendered({...sixfold,stack:[artLayers(sixfold)[0],shape]}),true)
  assert.equal(usesRendered({...sixfold,ensemble:{...sixfold.ensemble,groupLayers:{1:{sound:'Kalimba'}}}}),true)
})

test('phones keep a smaller bank, never render at strike time and skip every other key',async t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile',hardwareConcurrency:6,maxTouchPoints:5}})
  t.after(()=>Object.defineProperty(globalThis,'navigator',previous))
  const {m}=await mixer(t,{...makeScore('Phone'),sound:'Harp'})
  assert.equal(m.device.mobile,true)
  assert.equal(m.bank.budgetBytes,96*2**20)
  assert.equal(m.bank.syncRender,false)
  assert.equal(m.bank.stride,2)
})

test('saved scenes with rendered instruments validate and round-trip; unknown names do not',()=>{
  const s={...makeScore('Saved'),sound:'Felt Piano',overlay:'Singing Bowl',blend:20}
  s.layers=s.layers.map((l,i)=>i===2?{...l,sound:'Warm Bass',role:'Bass'}:i===3?{...l,sound:'Harp'}:l)
  const shape={...duplicateArt(s,artLayers(s)[0])}
  shape.content={...shape.content,sound:'Glass Bell'}
  const scene={...s,stack:[artLayers(s)[0],shape]}
  const copy=JSON.parse(JSON.stringify(scene))
  assert.deepEqual(validateScore(copy),scene)
  const sixfold=presets.find(p=>p.ensemble)
  validateScore(JSON.parse(JSON.stringify({...sixfold,ensemble:{...sixfold.ensemble,groupLayers:{0:{sound:'Kalimba'},1:{sound:'Vibraphone'}}}})))
  for(const bad of [{sound:'Body'},{overlay:'Piano'},{sound:'felt piano'}])assert.throws(()=>validateScore({...makeScore('Bad'),...bad}))
  assert.throws(()=>validateScore({...makeScore('Bad layer'),layers:makeScore('x').layers.map((l,i)=>i?l:{...l,sound:'Body'})}))
})

// 88 voices (many-voices.test.mjs covers the rest).
test('an 88-voice strike plays at the 1/n balance, and alignments retire the quietest strikes first',async t=>{
  const {clock}=recorder(t)
  const dense={...makeScore('Dense'),sound:'Felt',release:3000},s={...dense,...withVoices(dense,88)}
  const p=new Player(s)
  await p.unlock()
  const m=p.mixer
  m.trigger(s,40,0,.1,0)
  const level=g=>g.gain.events.find(e=>e[0]==='linearRampToValueAtTime')[1]
  const [first]=[...m.strikes.values()][0]
  const g88=level(m.voices.get(first))
  m.stop()
  const s30={...makeScore('Thirty'),sound:'Felt',release:3000,count:30}
  clock.now=5
  m.trigger(s30,10,0,5.1,0)
  const [other]=[...m.strikes.values()].at(-1)
  const g30=level(m.voices.get(other))
  const velocity=(sc,i)=>note(sc,i,0,0).velocity
  assert.ok(Math.abs(g88/g30-voiceBalance(88)/voiceBalance(30)*velocity(s,40)/velocity(s30,10))<1e-6)
  m.stop()
  // Two alignments of all 88 voices, the second while the first still rings, on a small budget.
  clock.now=10
  m.budget=200
  for(let i=0;i<88;i++)m.trigger(s,i,0,10.05,0)
  const firstWave=new Set([...m.strikes.keys()])
  // The first alignment cannot be trimmed before it starts: it is the newest music.
  assert.equal(firstWave.size,88)
  clock.now=11
  const before=m.summary().load
  const loudness=new Map([...m.strikes].map(([pan,group])=>[pan,group.reduce((a,o)=>a+m.sources.get(o).level(11),0)]))
  for(let i=0;i<88;i++)m.trigger(s,i,1,11.05,0)
  const kept=[...m.strikes.keys()].filter(pan=>firstWave.has(pan))
  const retired=[...firstWave].filter(pan=>!kept.includes(pan))
  assert.ok(Math.max(...retired.map(pan=>loudness.get(pan)))<=Math.min(...kept.map(pan=>loudness.get(pan)))+1e-12,'quietest first')
  // Every strike of the first alignment that still sounds was released or kept within budget,
  // and the second alignment sounds in full.
  assert.equal([...m.strikes.keys()].filter(pan=>!firstWave.has(pan)).length,88)
  assert.ok(kept.length<firstWave.size,'older strikes retired for the new alignment')
  assert.ok(m.summary().load<before+88*4+1e-9)
  m.stop()
})
