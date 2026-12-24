// Night mode (Screen saver, Wind down, Sleep sounds): the timer fade, the gentle-sound profile,
// the peak and coincidence guard, and that leaving Night plays the scene exactly as it was.
// Fake audio contexts and a hand-moved clock: nothing here depends on machine speed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Player,strikePlan} from '../src/engine/audio.ts'
import {NightGuard,nightCurve,nightFadeMinutes,nightLevel,nightOrder,nightOver,nightPitch,nightPresets,nightSounds,nightTimer,nightTimerChoices} from '../src/engine/night.ts'
import {gentleScene,nightDefaults,nightSession,soundingParts,windDownEnding,windDownStages} from '../src/engine/nightScene.ts'
import {readFeel} from '../src/engine/macros.ts'
import {discoveryV3} from '../src/engine/discovery.ts'
import {longArc,makeScore,presets,tidalLoom,clearMix} from '../src/engine/score.ts'
import {validateScore} from '../src/engine/library.ts'

const nano=x=>typeof x==='number'?Math.round(x*1e9)/1e9:x
function freeze(o){
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}
  return o
}
// A fake AudioContext that records nodes, connections, automation, starts and stops.
function recorder(t,start=0,{constant=true}={}){
  const created=[]
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime','setValueCurveAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a.map(v=>v instanceof Float32Array?v:nano(v))]);return p}
    return p
  }
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(x){n.out=x?n.out.filter(y=>y!==x):[]},gain:param(1),delayTime:param(0),frequency:param(440),
      playbackRate:param(1),Q:param(0),pan:param(0),offset:param(1),threshold:param(-24),knee:param(30),ratio:param(12),attack:param(.003),release:param(.25),
      oversample:'none',curve:null,type:'sine',buffer:null,
      start(at){n.started=at},stop(at){n.stopped=at}}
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
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]}
    }
    close(){}
  }
  if(constant)globalThis.AudioContext.prototype.createConstantSource=node('constant')
  return {clock,created}
}
// A plain legacy scene: Felt, no chords, Resonance off.
const plain=(over={})=>({...makeScore('Night'),sound:'Felt',chaos:0,resonance:0,attack:8,...over})
async function night(t,score,preset='Sleep sounds',minutes=30,over={}){
  const rec=recorder(t)
  const p=new Player(score)
  await p.unlock()
  const options={...nightDefaults(preset,score),minutes,...over}
  const session=nightSession(options,p.mixer.ctx.currentTime)
  return {...rec,p,m:p.mixer,session,options}
}
// Screen saver plays the scene as it is: only these two have a sound of their own.
const gentlePresets=nightPresets.filter(p=>nightSounds[p])
const oscillatorsOf=m=>[...m.strikes.values()].flat()

test('the timer fades picture and sound together over 5-20 minutes, then ends silent; All night never moves',()=>{
  assert.deepEqual(nightFadeMinutes,{'Screen saver':5,'Wind down':10,'Sleep sounds':20})
  for(const preset of nightPresets)for(const minutes of nightTimerChoices(preset)){
    const timer=nightTimer(preset,minutes,100)
    const fade=timer.end-timer.fadeStart
    if(minutes){
      assert.equal(timer.end,100+minutes*60)
      assert.equal(fade,Math.min(nightFadeMinutes[preset],minutes/2)*60,preset+' '+minutes)
      assert.ok(fade>=5*60&&fade<=20*60)
      assert.equal(timer.floor,0)
    }else{
      assert.notEqual(preset,'Wind down','Wind down always ends')
      assert.deepEqual([fade,timer.floor],[0,1])
    }
    let last=1
    for(let i=0;i<=400;i++){
      const t=100+(timer.end-100+60)*i/400,v=nightLevel(timer,t)
      assert.ok(v<=last+1e-12,'never rises')
      last=v
      if(t<=timer.fadeStart)assert.equal(v,1)
    }
    assert.equal(nightLevel(timer,timer.end),timer.floor)
    assert.equal(nightLevel(timer,timer.end+3600),timer.floor)
    assert.equal(nightOver(timer,timer.end-1e-6),false)
    assert.equal(nightOver(timer,timer.end),!timer.floor)
    // The curve sent to the audio clock is the picture's curve, sampled.
    const curve=nightCurve(timer)
    assert.equal(curve.length,1025)
    if(minutes)for(const i of [0,256,512,1000,1024])assert.ok(Math.abs(curve[i]-nightLevel(timer,timer.fadeStart+fade*i/1024))<1e-6)
  }
  // Toward silence the fade is gentle at the end: -18 dB half-way, about -60 dB at 90 %.
  const timer=nightTimer('Sleep sounds',60,0),u=x=>timer.fadeStart+x*(timer.end-timer.fadeStart)
  assert.ok(Math.abs(20*Math.log10(nightLevel(timer,u(.5)))+18.06)<.01)
  assert.ok(Math.abs(20*Math.log10(nightLevel(timer,u(.9)))+60)<.01)
})

test('the guard strums notes that land together over 20-200 ms, ducks their sum and caps starts per second',()=>{
  for(const preset of gentlePresets){
    const {strum,cap}=nightSounds[preset]
    assert.ok(strum>=.02&&strum<=.2)
    const g=new NightGuard(strum,99)
    const placed=Array.from({length:30},()=>g.place(10))
    assert.equal(placed[0].at,10,'the first note keeps its time')
    for(let k=1;k<30;k++){
      const gap=placed[k].at-placed[k-1].at
      assert.ok(gap>0,'each later note starts later')
      assert.ok(Math.abs(placed[k].gain-1/Math.sqrt(k+1))<1e-12)
    }
    assert.ok(placed[1].at-10>=.02-1e-12,'at least 20 ms')
    assert.ok(placed.at(-1).at-10<=strum+1e-12,'at most the strum')
    // Ducked, not accented: the coherent worst case grows like 2 sqrt(n), the RMS sum like sqrt(log n).
    const sum=placed.reduce((s,p)=>s+p.gain,0),power=placed.reduce((s,p)=>s+p.gain**2,0)
    assert.ok(sum<2*Math.sqrt(30)&&Math.sqrt(power)<2.1,JSON.stringify({sum,power}))
    // The cap holds in every one-second window of a dense, irregular stream (a deterministic one).
    const capped=new NightGuard(strum,cap),kept=[]
    let seed=17
    for(let i=0;i<600;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const t=i*.05+(seed%3===0?0:.0005*(seed%7))
      const r=capped.place(t)
      if(r)kept.push(r.at)
    }
    kept.sort((a,b)=>a-b)
    for(const x of kept)assert.ok(kept.filter(y=>y>=x&&y<x+1).length<=cap,preset+' at '+x)
    assert.ok(kept.length>=cap*25,'starts still come through at the cap')
  }
})

test('notes that land together are ordered low to high, other notes keep their time order',()=>{
  const hits=[{t:1,midi:70,i:0},{t:.5,midi:80,i:3},{t:1.01,midi:50,i:1},{t:1,midi:60,i:2},{t:2,midi:40,i:4}]
  assert.deepEqual(nightOrder(hits).map(h=>h.i),[3,1,2,0,4])
  assert.equal(nightPitch(100,96),88)
  assert.equal(nightPitch(96,96),96)
  assert.equal(nightPitch(110,86),86)
  assert.equal(nightPitch(60),60)
})

test('Night off leaves the original graph: no low-pass, master straight into the shaper gate',async t=>{
  const {created}=recorder(t)
  const p=new Player(plain())
  await p.unlock()
  const m=p.mixer
  for(let i=0;i<6;i++)m.trigger(p.score,i,0,.5)
  assert.equal(m.nightChain,undefined)
  assert.equal(created.filter(n=>n.kind==='filter').length,1,'only the echo filter')
  // No timer source; the one constant is the silent source that keeps the notes gate running.
  assert.deepEqual(created.filter(n=>n.kind==='constant').map(n=>n.out),[[m.transport]])
  assert.deepEqual(m.master.out,[m.shaperGate])
  assert.equal(m.night,undefined)
})

test('Night builds the low-pass and fade between master and the shaper gate, and leaving removes them exactly',async t=>{
  const {clock,p,m,session}=await night(t,plain(),'Sleep sounds',30)
  p.startNight(session)
  const n=m.nightChain
  assert.ok(n)
  assert.deepEqual(m.master.out,[n.fade])
  assert.deepEqual(n.fade.out,[n.dry,n.filter])
  assert.deepEqual(n.filter.out,[n.wet])
  assert.deepEqual([n.dry.out,n.wet.out],[[m.shaperGate],[m.shaperGate]])
  assert.equal(n.filter.type,'lowpass')
  assert.equal(n.filter.frequency.events.find(e=>e[0]==='setValueAtTime')[1],3000)
  assert.ok(nightSounds['Sleep sounds'].lowpass>=3000&&nightSounds['Wind down'].lowpass<=4000)
  // The fade is one curve on the audio clock ending at the timer's end.
  const curve=n.fade.gain.events.find(e=>e[0]==='setValueCurveAtTime')
  assert.ok(curve,'the fade is scheduled on the audio clock')
  const [,values,from,duration]=curve
  assert.equal(nano(from+duration),session.timer.end)
  assert.equal(from,session.timer.fadeStart)
  assert.ok(Math.abs(values.at(-1))<1e-9&&Math.abs(values[0]-1)<1e-9)
  // Leaving: back to unity and zero exactly, then the original connection.
  clock.now=40
  p.stopNight()
  for(const [g,v] of [[n.dry,1],[n.wet,0],[n.fade,1]]){
    const last=g.gain.events.at(-1)
    assert.deepEqual(last.slice(0,2),['setValueAtTime',v])
  }
  m.unwireNight()
  assert.ok(m.nightChain,'not before the crossfade settles')
  clock.now=43
  m.unwireNight()
  assert.equal(m.nightChain,undefined)
  assert.deepEqual(m.master.out,[m.shaperGate])
  assert.equal(m.night,undefined)
})

test('the gentle profile softens attacks, lowers very high notes, and turns Resonance bloom off',async t=>{
  for(const preset of gentlePresets){
    const score=plain({resonance:80,count:12,octave:5})
    const {p,m,session,created}=await night(t,score,preset)
    p.startNight(session)
    const s=p.played
    assert.equal(s.resonance,0,'bloom off in the played scene')
    const ceiling=nightSounds[preset].ceiling
    for(let i=0;i<12;i++){
      const before=created.length
      m.trigger(s,i,0,5+i)
      const plan=strikePlan(s,i,0,0,s,undefined,ceiling)
      assert.ok(plan.midi<=ceiling)
      for(const o of created.slice(before).filter(n=>n.kind==='osc')){
        const ramp=o.out[0].gain.events.find(e=>e[0]==='linearRampToValueAtTime')
        assert.ok(ramp[2]-o.started>=nightSounds[preset].attack/1000-1e-9,'attack floor')
        assert.ok(nightSounds[preset].attack>=80)
      }
    }
    for(const o of oscillatorsOf(m))assert.ok(o.frequency.value<=440*2**((ceiling-69)/12)*4.01,'partials of a note at most at the ceiling')
    // A big coincidence: no bloom voices beyond the strikes themselves.
    m.resonance=.8
    for(let i=0;i<12;i++)m.trigger(s,i,1,30)
    const bloom=[...m.voices.keys()].filter(o=>!oscillatorsOf(m).includes(o)&&!m.bed.has(o))
    assert.deepEqual(bloom,[],'no Resonance bloom in Night')
  }
})

test('through the Mixer, a 30-voice alignment rolls over the strum and keeps to the cap',async t=>{
  const score={...longArc,sound:'Felt'}
  const {p,m,session}=await night(t,score,'Sleep sounds',0)
  p.startNight(session)
  const s=p.played
  for(let i=0;i<s.count;i++)m.trigger(s,i,0,12)
  const starts=[...m.strikes.values()].map(g=>Math.min(...g.map(o=>o.started)))
  const {strum,cap}=nightSounds['Sleep sounds']
  assert.ok(starts.length<=cap&&starts.length>=Math.min(cap,soundingParts(s)),String(starts.length))
  assert.equal(Math.min(...starts),12)
  assert.ok(Math.max(...starts)-12>=.02&&Math.max(...starts)-12<=strum+1e-9)
})

test('leaving Night restores exactly the scene that was playing, including edits made during Night',async t=>{
  for(const scene of [plain(),tidalLoom,presets.find(s=>s.ensemble),discoveryV3(77,55)]){
    const day=freeze(structuredClone(scene)),copy=JSON.stringify(day)
    for(const preset of nightPresets){
      const {p,m,session,clock}=await night(t,day,preset,45)
      p.playing=true
      p.startNight(session)
      assert.equal(p.score,day,'the scene of record never changes')
      if(preset==='Screen saver')assert.equal(p.played,day);else assert.notEqual(p.played,day)
      assert.equal(JSON.stringify(day),copy)
      assert.ok(validateScore(structuredClone(p.played)))
      clock.now=20*60
      p.tick()
      assert.equal(p.score,day)
      p.stopNight()
      assert.equal(p.played,day,'the very same scene plays again')
      assert.equal(m.night,undefined)
      assert.equal(p.night,undefined)
      // Edits while Night is on go to the scene; Night plays its version of them.
      p.startNight(nightSession(nightDefaults(preset,day),clock.now))
      const edited={...day,name:'Edited'}
      p.update(edited)
      assert.equal(p.score,edited)
      assert.equal(p.played.name,'Edited')
      if(preset==='Screen saver')assert.equal(p.played,edited);else assert.notEqual(p.played,edited)
      p.stopNight()
      assert.equal(p.played,edited)
      assert.equal(JSON.stringify(day),copy)
      p.playing=false
    }
  }
})

test('the timer ends on the audio clock: playback stops once, and the next Night plays at full level',async t=>{
  const {clock,p,m,session}=await night(t,plain(),'Wind down',15)
  let ended=0
  p.onNightEnd=()=>ended++
  p.playing=true
  p.startNight(session)
  for(const at of [1,60,300,600,890,899.9]){clock.now=at;p.tick();assert.equal(p.playing,true,'still playing at '+at)}
  clock.now=900
  p.tick()
  assert.equal(p.playing,false)
  assert.equal(ended,1)
  assert.equal(session.ended,true)
  p.tick()
  assert.equal(ended,1)
  // The audio-clock event fires too, but the end happens once.
  m.nightChain?.timer?.onended?.()
  assert.equal(ended,1)
  // A new session lifts the fade straight back to unity before its own curve.
  const next=nightSession(nightDefaults('Wind down',p.score),clock.now)
  p.startNight(next)
  const events=m.nightChain.fade.gain.events
  const lift=events.findLast(e=>e[0]==='setTargetAtTime')
  assert.deepEqual(lift.slice(0,3),['setTargetAtTime',1,900])
  assert.equal(events.at(-1)[0],'setValueCurveAtTime')
  assert.equal(nano(events.at(-1)[2]+events.at(-1)[3]),next.timer.end)
})

test('All night never stops and never turns down',async t=>{
  const {clock,p,session}=await night(t,plain(),'Sleep sounds',0)
  p.playing=true
  p.startNight(session)
  clock.now=12*3600
  p.tick()
  assert.equal(p.playing,true)
  assert.equal(session.light(clock.now),1)
  assert.equal(p.mixer.nightChain.fade.gain.events.some(e=>e[0]==='setValueCurveAtTime'),false)
})

test('Wind down drops one voice at a time, slows, then fades the notes to the pad or Air',()=>{
  for(const scene of [plain({count:8}),tidalLoom,presets.find(s=>s.ensemble),discoveryV3(12,55)]){
    const options=nightDefaults('Wind down',scene)
    const gentle=gentleScene(scene,options)
    const stages=windDownStages(gentle)
    const drops=stages.length-1-windDownEnding
    assert.ok(drops>=1,scene.name)
    for(let k=1;k<=drops;k++){
      assert.equal(soundingParts(stages[k]),soundingParts(stages[k-1])-1,scene.name+' step '+k)
      assert.ok(readFeel(stages[k]).pace<=readFeel(stages[k-1]).pace+.6,'never speeds up')
    }
    const levels=stages.slice(drops).map(s=>s.notesLevel??clearMix.notesLevel)
    for(let j=1;j<levels.length;j++)assert.ok(levels[j]<=levels[j-1])
    assert.equal(levels.at(-1),0)
    const last=stages.at(-1),chords=!!last.progression?.length&&last.ensemble?.texture!=='Notes only'
    assert.ok(chords||last.air>0,'ends on the pad or on Air')
    // Driven by the clock: stages only ever advance, reaching the last before the fade.
    const session=nightSession({...options,minutes:45},0)
    let prev=0
    for(let x=0;x<=45*60;x+=15){
      const k=session.stage(x),s=session.derive(scene,x)
      assert.ok(k>=prev);prev=k
      assert.equal(s.notesLevel,stages[Math.min(stages.length-1,k)].notesLevel)
    }
    assert.equal(session.stage(session.timer.fadeStart),stages.length-1)
    assert.ok(session.light(session.timer.fadeStart)<session.light(0))
  }
})

// Review 2026-12-22 #2: in a Conversation Wind down rests canons, in a Harmonograph pens, through
// Feel's Density; the hidden Individual-voices count and layers stay as they were.
test('Wind down in a Conversation or a Harmonograph rests canons or pens one at a time',()=>{
  for(const [name,field,key] of [['Between the Words','conversation','canons'],['Pendulum Garden','harmonograph','pens']]){
    const scene=presets.find(s=>s.name===name)
    const stages=windDownStages(gentleScene(scene,nightDefaults('Wind down',scene),scene),scene)
    const drops=stages.length-1-windDownEnding
    assert.ok(drops>=1,name)
    for(let k=1;k<=drops;k++){
      assert.equal(soundingParts(stages[k]),soundingParts(stages[k-1])-1,name+' step '+k)
      assert.equal(stages[k][field][key],stages[k-1][field][key]-1,name+' '+key+' step '+k)
    }
    for(const s of stages){assert.equal(s.count,scene.count,name);assert.equal(s.layers,scene.layers,name)}
  }
})

test('the Night scenes are slower, sparser and gentler, and keep the volume',()=>{
  for(const scene of [plain(),tidalLoom,discoveryV3(40,55),presets.find(s=>s.ensemble)]){
    const day=readFeel(scene)
    for(const preset of gentlePresets){
      assert.equal(nightDefaults(preset,scene).volume,scene.volume)
      const options={...nightDefaults(preset,scene),volume:100}
      const s=nightSession(options,0).derive(scene,0),feel=readFeel(s)
      assert.ok(feel.pace<=day.pace+.6,preset+' never faster')
      assert.ok(feel.density<=day.density+.6,preset+' never fuller')
      assert.equal(s.resonance,0)
      assert.ok(s.glow<=35&&s.trail<=45)
      assert.equal(s.volume,100)
      assert.ok(s.attack>=80&&(s.tone??5500)<4000,preset)
    }
  }
})

test('Night text makes no health or loudness promises',()=>{
  const files=['src/engine/night.ts','src/engine/nightScene.ts','src/components/Night.tsx']
  const banned=/deep sleep|clinical|brain ?wave|binaural|insomnia|\bproven\b|\bcure|\btherap|\bdecibel|\bdB\b|\balarm|\bimproves? (your )?sleep|\bhealth/i
  for(const file of files){
    const text=readFileSync(new URL('../'+file,import.meta.url),'utf8')
    // Only what users read: string literals and JSX text, not code comments.
    const shown=text.replace(/\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'')
    assert.equal(shown.match(banned),null,file)
  }
})

test('Wind down keeps the chord bed ringing through its steps, except at its two changes of pace',async t=>{
  const {clock,p,m,session}=await night(t,tidalLoom,'Wind down',60)
  p.playing=true
  p.startNight(session)
  const kept=[]
  const retime=m.retime.bind(m)
  m.retime=keep=>{kept.push(keep);retime(keep)}
  const stages=new Set()
  for(let x=0;x<=session.timer.fadeStart;x+=5){clock.now=x;p.tick();stages.add(session.stage(x))}
  assert.ok(stages.size>windDownEnding,'the descent ran through its steps')
  const speeds=new Set(windDownStages(gentleScene(tidalLoom,nightDefaults('Wind down',tidalLoom))).map(s=>s.slowdown??1))
  assert.ok(speeds.size<=3,'two changes of pace at most')
  assert.ok(kept.filter(k=>!k).length<=speeds.size-1,JSON.stringify(kept))
  assert.ok(kept.filter(k=>k).length>=3,'voice steps keep the bed')
})

test('notes from different shape layers that land together share one strum, low to high',async t=>{
  const {duplicateArt,artLayers}=await import('../src/engine/art.ts')
  const base=plain({count:4})
  const layered={...base,stack:[...artLayers(base),{...duplicateArt(base,artLayers(base)[0]),id:1}]}
  const {p,m,session,clock}=await night(t,layered,'Wind down',45)
  const seen=[]
  const trigger=m.trigger.bind(m)
  m.trigger=(s,i,k,at,b,h,art)=>{seen.push({at,art:art?.id??0,i});trigger(s,i,k,at,b,h,art)}
  p.playing=true
  p.startNight(session)
  clock.now=.05
  p.tick()
  const first=seen.filter(x=>x.at<.2)
  assert.ok(new Set(first.map(x=>x.art)).size===2,'both layers strike at the start: '+JSON.stringify(first))
  const starts=[...m.strikes.values()].map(g=>Math.min(...g.map(o=>o.started))).sort((a,b)=>a-b)
  assert.ok(starts.length>=2)
  // One roll: each start later than the last, the first gap at least 20 ms, all within the strum.
  for(let j=1;j<starts.length;j++)assert.ok(starts[j]>starts[j-1],starts.join(', '))
  assert.ok(starts[1]-starts[0]>=.02-1e-9)
  assert.ok(starts.at(-1)-starts[0]<=nightSounds['Wind down'].strum+1e-9)
  // Low to high across both layers.
  const pitches=[...m.strikes.values()].map(g=>Math.min(...g.map(o=>o.frequency.value)))
  const order=[...m.strikes.values()].map((g,j)=>[Math.min(...g.map(o=>o.started)),pitches[j]]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
  for(let j=1;j<order.length;j++)assert.ok(order[j]>=order[j-1]-1e-9,order.join(', '))
})

test('Screen saver plays the very same scene at the same volume, with no night sound',async t=>{
  for(const minutes of [0,30]){
    const {clock,p,m,session}=await night(t,tidalLoom,'Screen saver',minutes)
    const level=m.makeup.gain.events.length
    p.playing=true
    p.startNight(session)
    clock.now=.05
    p.tick()
    assert.equal(p.played,tidalLoom)
    assert.equal(m.night,undefined,'no gentle profile')
    assert.equal(m.makeup.gain.events.length,level,'the output level is not touched')
    assert.equal(session.picture.flash,1)
    if(!minutes){assert.equal(m.nightChain,undefined,'nothing joins the signal');continue}
    // With a timer only the last minutes fade; the low-pass stays silent.
    const n=m.nightChain
    assert.equal(n.wet.gain.events.some(e=>e[0]==='setTargetAtTime'&&e[1]!==0),false)
    const curve=n.fade.gain.events.find(e=>e[0]==='setValueCurveAtTime')
    assert.deepEqual([nano(curve[2]),nano(curve[2]+curve[3])],[session.timer.fadeStart,session.timer.end])
    clock.now=session.timer.end
    p.tick()
    assert.equal(p.playing,false)
  }
})
