// Sound designer (sounds.ts): user sound specs, their renders, their place in the bank and the
// Mixer, and the copies scenes keep of them through saving, backups and Keep sound.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readSound,cleanSound,soundKey,soundModel,soundDials,soundRefs,embedSounds,sceneSound,validSoundCopies,soundRef,isSoundRef,newSoundId,validSoundId,missingSoundBase,soundVersion} from '../src/engine/sounds.ts'
import {renderNote,renderedInstruments,models,modelOf,designedModels,InstrumentBank,layerBrightness,normalPeak} from '../src/engine/instruments.ts'
import {Player,strikePlan,strikeNotes,trims,soundTrim,soundTail,usesRendered} from '../src/engine/audio.ts'
import {presets,makeScore} from '../src/engine/score.ts'
import {validateScore,readBackup} from '../src/engine/library.ts'
import {soundOf,validSound} from '../src/engine/kits.ts'
import {shareInfo} from '../src/engine/share.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

const sr=48000
const spec=(base,params={},name='Test sound')=>({version:1,name,base,params})
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
// Magnitude-weighted mean frequency over the first 0.25 s after the onset (radix-2 FFT).
function centroid(r,from=.01){
  const n=8192,start=Math.round(from*r.sampleRate),x=r.channels[0],re=new Float64Array(n),im=new Float64Array(n)
  for(let i=0;i<n;i++)re[i]=(x[start+i]??0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
  for(let len=2;len<=n;len<<=1){
    const w=-2*Math.PI/len
    for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){
      const c=Math.cos(w*k),s=Math.sin(w*k),a=i+k,b=a+len/2,tr=re[b]*c-im[b]*s,ti=re[b]*s+im[b]*c
      re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti
    }
  }
  let sum=0,weight=0
  for(let k=1;k<n/2;k++){const m=Math.hypot(re[k],im[k]);sum+=m*k*r.sampleRate/n;weight+=m}
  return sum/weight
}
const render=(s,midi=60,layer=1)=>renderNote(soundModel(s),midi,layer,sr,{reduceRate:false})
// Energy after `t` seconds relative to the whole note.
function tailShare(r,t){
  const x=r.channels[0],at=Math.round(t*r.sampleRate)
  let all=0,late=0
  for(let i=0;i<x.length;i++){const e=x[i]*x[i];all+=e;if(i>=at)late+=e}
  return late/all
}
function peakTime(r){
  const x=r.channels[0]
  let best=0,at=0
  for(let i=0;i<x.length;i++)if(Math.abs(x[i])>best){best=Math.abs(x[i]);at=i}
  return at/r.sampleRate
}
const voicing=(s,midi=60,layer=1)=>{
  const m=modelOf(soundModel(s))
  let x=1
  return m.voice(440*2**((midi-69)/12),midi,layerBrightness[layer],()=>(x=(x*16807)%2147483647)/2147483647)
}

test('user sound specs: good ones are read and made canonical, bad ones and junk are refused',()=>{
  const good=readSound({format:'resonance-sound',version:1,name:'Night bell',base:'Glass Bell',params:{brightness:40,decay:100,exciter:'Pluck',level:-3}})
  assert.deepEqual(good,{version:1,name:'Night bell',base:'Glass Bell',params:{brightness:40,exciter:'Pluck',level:-3}},'defaults are left out')
  assert.deepEqual(readSound(good),good)
  assert.deepEqual(cleanSound(spec('Harp',{brightness:33.3333})).params,{brightness:33},'values sit on their dial steps')
  for(const d of soundDials){
    assert.ok(d.min<=d.neutral&&d.neutral<=d.max,d.key)
    readSound(spec('Celesta',{[d.key]:d.min}));readSound(spec('Celesta',{[d.key]:d.max}))
    assert.throws(()=>readSound(spec('Celesta',{[d.key]:d.max+1})),d.key+' above its range')
    assert.throws(()=>readSound(spec('Celesta',{[d.key]:d.min-1})),d.key+' below its range')
    assert.throws(()=>readSound(spec('Celesta',{[d.key]:String(d.neutral)})),d.key+' as text')
  }
  // The original patches are bases too (Glass, Saw); internal models and unknown names are not.
  for(const base of ['Glass','Saw','Drawbar Organ'])assert.equal(readSound(spec(base)).base,base)
  const bad=[null,undefined,7,'Glass Bell',[],{},spec('Body',{}),spec('Organ',{}),spec('Glass~1234abcd',{}),{...spec('Harp'),params:[]},
    {...spec('Harp'),params:{brightness:NaN}},{...spec('Harp'),params:{brightness:Infinity}},{...spec('Harp'),params:{warp:3}},
    {...spec('Harp'),params:{exciter:'Blow'}},{...spec('Harp'),name:''},{...spec('Harp'),name:'   '},{...spec('Harp'),name:'x'.repeat(61)},
    {...spec('Harp'),name:4},{...spec('Harp'),version:0},{...spec('Harp'),version:1.5},{...spec('Harp'),extra:1},{...spec('Harp'),format:'resonance-v1'},
    {name:'No version',base:'Harp',params:{}},{version:1,name:'No params',base:'Harp'}]
  for(const x of bad)assert.throws(()=>readSound(x),JSON.stringify(x))
  assert.ok(validSoundId(newSoundId())&&newSoundId()!==newSoundId())
  assert.ok(isSoundRef(soundRef('abcd1234'))&&!isSoundRef('user:')&&!isSoundRef('user:AB')&&!isSoundRef('Glass Bell'))
})

test('a newer sound plays as its base in scenes and is refused as a file',()=>{
  const newer={version:soundVersion+1,name:'From the future',base:'Kalimba',params:{shimmer:12}}
  assert.equal(readSound(newer).base,'Kalimba')
  assert.equal(soundModel(readSound(newer)),'Kalimba')
  assert.throws(()=>readSound(newer,'reject'),/newer version/)
  assert.ok(validSoundCopies({abcd1234:newer}))
})

test('neutral parameters render every base exactly, and a user sound renders the same samples every time',()=>{
  for(const base of renderedInstruments){
    const neutral=spec(base,Object.fromEntries(soundDials.map(d=>[d.key,d.neutral])))
    assert.deepEqual(neutral.params,Object.fromEntries(soundDials.map(d=>[d.key,d.neutral])))
    for(const layer of [0,2]){
      const a=renderNote(base,57,layer,sr),b=renderNote(soundModel(neutral),57,layer,sr)
      assert.ok(same(a.channels[0],b.channels[0])&&a.sampleRate===b.sampleRate,base+' layer '+layer)
    }
    const designed=spec(base,{brightness:30,stretch:-20,decay:140,decayTilt:40,attack:20,exciter:'Strike',hardness:25,body:40,detune:30,velocity:150})
    const first=renderNote(soundModel(designed),64,1,sr).channels[0]
    designedModels.delete(soundModel(designed))
    assert.ok(same(first,renderNote(soundModel(designed),64,1,sr).channels[0]),base+' renders again identically')
  }
})

test('each sound parameter moves the render the way its name says',()=>{
  const base='Felt Piano',plain=render(spec(base))
  // Brightness and Hardness raise the spectral centroid; Overtones lowers it.
  assert.ok(centroid(render(spec(base,{brightness:60})))>centroid(plain)*1.15,'brightness')
  assert.ok(centroid(render(spec(base,{brightness:-60})))<centroid(plain)*.9,'darker')
  assert.ok(centroid(render(spec(base,{hardness:80})))>centroid(plain),'hardness')
  assert.ok(centroid(render(spec(base,{partials:2})))<centroid(plain)*.8,'fewer overtones')
  assert.ok(voicing(spec(base,{partials:3})).partials.every(p=>p.freq/261.63<=3.5||p.rise),'overtones above the third are gone')
  // Ring time lengthens the tail; High fade shortens the upper partials only.
  assert.ok(tailShare(render(spec(base,{decay:250})),1.5)>tailShare(plain,1.5)*1.5,'ring time')
  assert.ok(tailShare(render(spec(base,{decay:40})),1.5)<tailShare(plain,1.5)*.5,'shorter ring')
  const tilted=voicing(spec(base,{decayTilt:80})),flat=voicing(spec(base))
  assert.equal(tilted.partials[0].t60,flat.partials[0].t60,'the fundamental keeps its ring')
  const high=flat.partials.findIndex(p=>p.freq>261.63*6)
  assert.ok(tilted.partials[high].t60<flat.partials[high].t60*.5,'high partials fade faster')
  // Stretch moves overtones up (or down) and keeps the fundamental in tune.
  const stretched=voicing(spec(base,{stretch:100}))
  assert.equal(stretched.partials[0].freq,flat.partials[0].freq)
  assert.ok(stretched.partials[high].freq>flat.partials[high].freq*1.05)
  assert.ok(voicing(spec(base,{stretch:-100})).partials[high].freq<flat.partials[high].freq*.95)
  // Swell delays the loudest point.
  assert.ok(peakTime(render(spec(base,{attack:600})))>peakTime(plain)+.2,'swell')
  // Exciters: Bow has no transient and a slow rise; Pluck reshapes the overtones; Strike a hammer.
  const bow=voicing(spec(base,{exciter:'Bow'}))
  assert.deepEqual(bow.noise,[]);assert.ok(bow.partials.every(p=>p.rise>=.07))
  assert.notDeepEqual(voicing(spec(base,{exciter:'Pluck'})).partials.map(p=>p.amp),flat.partials.map(p=>p.amp))
  assert.equal(voicing(spec(base,{exciter:'Strike'})).noise.length,2)
  // Body adds sympathetic octave, twelfth and double octave; Detune adds side copies.
  assert.equal(voicing(spec(base,{body:60})).partials.length,flat.partials.length+3)
  assert.equal(voicing(spec(base,{detune:50})).partials.length,flat.partials.length+12)
  // Touch spreads the velocity layers apart in brightness, or brings them together.
  const spread=touch=>centroid(render(spec(base,{velocity:touch}),60,2))-centroid(render(spec(base,{velocity:touch}),60,0))
  assert.ok(spread(200)>spread(100)*1.2&&spread(0)<spread(100)*.2,'touch')
  // Tail and Sound level act at playback: the damper length and the strike's level.
  const tail=soundModel(spec('Harp',{release:200,level:-6}))
  assert.equal(soundTail(tail),2)
  assert.ok(Math.abs(soundTrim(tail)-trims.Harp*10**(-6/20))<1e-12)
  assert.equal(soundTrim('Harp'),trims.Harp);assert.equal(soundTail('Harp'),1)
})

test('every user sound stays within the peak and loudness guard',()=>{
  let x=12345
  const rand=()=>(x=(x*48271)%2147483647)/2147483647
  for(let n=0;n<24;n++){
    const base=renderedInstruments[n%renderedInstruments.length],params={}
    for(const d of soundDials)if(rand()<.6)params[d.key]=d.min+Math.round(rand()*(d.max-d.min)/d.step)*d.step
    if(rand()<.5)params.exciter=['Strike','Pluck','Bow'][Math.floor(rand()*3)]
    const s=readSound(spec(base,params)),midi=[33,60,84][n%3],r=renderNote(soundModel(s),midi,n%3,sr)
    let peak=0,sum=0
    for(const v of r.channels[0]){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v}
    assert.ok(peak<=normalPeak+1e-6&&peak>.5,JSON.stringify(s)+' peak '+peak)
    assert.ok(sum>0&&r.channels[0].at(-1)===0)
    assert.ok(r.channels[0].length/r.sampleRate<=16.001,'at most 16 s long')
    // The strike level is at most 6 dB above the base's.
    assert.ok(soundTrim(soundModel(s))<=trims[base]*2+1e-9)
  }
})

test('bank keys carry the sound\'s hash: renaming keeps it, any parameter change makes a new one, and drop frees a draft',()=>{
  const a=spec('Vibraphone',{brightness:20}),key=soundKey(a)
  assert.match(key,/^Vibraphone~[0-9a-f]{8}$/)
  assert.equal(soundKey({...a,name:'Another name'}),key,'the name is not part of the sound')
  assert.equal(soundKey(spec('Vibraphone',{brightness:20,decay:100})),key,'a default value is the same as none')
  assert.notEqual(soundKey(spec('Vibraphone',{brightness:21})),key)
  assert.notEqual(soundKey(spec('Kalimba',{brightness:20})),key.replace('Vibraphone','Kalimba').replace(/~.*/,'~0'))
  const keys=new Set(soundDials.map(d=>soundKey(spec('Vibraphone',{[d.key]:d.min===d.neutral?d.max:d.min}))))
  assert.equal(keys.size,soundDials.length,'each parameter changes the key')
  const created=[]
  const ctx={sampleRate:sr,createBuffer(c,length,rate){const b={length,sampleRate:rate,duration:length/rate,copyToChannel(){}};created.push(b);return b}}
  const bank=new InstrumentBank(ctx,{syncRender:true})
  const draft=soundModel(a),other=soundModel(spec('Vibraphone',{brightness:-20}))
  bank.render(draft,60,1);bank.render(draft,64,1);bank.render(other,60,1);bank.render('Vibraphone',60,1)
  assert.ok(bank.key(draft,60,1).startsWith(key+'|'))
  assert.notEqual(bank.get(draft,60,1).buffer,bank.get('Vibraphone',60,1).buffer)
  const before=bank.bytes,freed=bank.get(draft,60,1).bytes+bank.get(draft,64,1).bytes
  bank.request(draft,67,1)
  bank.drop(draft)
  assert.equal(bank.bytes,before-freed)
  assert.equal(bank.get(draft,60,1),undefined);assert.equal(bank.pending.size,0)
  assert.ok(bank.get(other,60,1)&&bank.get('Vibraphone',60,1),'other sounds stay')
})

test('a scene keeps copies of the sounds it plays through save, validation, backup and Keep sound',()=>{
  const id='abcd1234',sound=readSound(spec('Glass Bell',{brightness:35,detune:20},'Night bell')),library=new Map([[id,sound]])
  const low=presets.find(s=>s.name==='Low Tide')
  assert.equal(embedSounds(low,k=>library.get(k)),low,'a scene without user sounds is returned as it is')
  const using={...low,sound:soundRef(id)}
  const kept=embedSounds(using,k=>library.get(k))
  assert.deepEqual(kept.userSounds,{[id]:sound})
  assert.equal(embedSounds(kept,()=>undefined),kept,'the scene keeps its copy when the library loses the sound')
  assert.deepEqual([...soundRefs(kept)],[id])
  // Stored, validated and read back, it plays the same design.
  const back=validateScore(JSON.parse(JSON.stringify(kept)))
  assert.deepEqual(back.userSounds,kept.userSounds)
  assert.equal(strikePlan(back,1,0).main,soundModel(sound),'an inheriting voice plays it')
  assert.ok(usesRendered(back))
  assert.ok(strikeNotes(strikePlan(back,1,0)).some(n=>n.model===soundModel(sound)))
  // Switching back to a built-in drops the copy.
  const plain=embedSounds({...kept,sound:'Celesta'},()=>undefined)
  assert.equal(plain.userSounds,undefined);assert.ok(!('userSounds' in plain))
  // Shapes and kept arrangements count; a shape's own copy is used when the main layer has none.
  const shape={...kept,userSounds:undefined,sound:'Glass',stack:[{...kept.stack?.[0]??{id:0,title:'Main',x:0,y:0,sx:1,sy:1,angle:0,repeats:1,shrink:100,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false}},
    {id:1,title:'Shape 2',x:0,y:0,sx:1,sy:1,angle:0,repeats:1,shrink:100,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false,
      content:{...makeScore('Inner'),sound:soundRef(id),userSounds:{[id]:sound}}}]}
  const lifted=embedSounds(shape,()=>undefined)
  assert.deepEqual(lifted.userSounds,{[id]:sound})
  assert.equal(strikePlan(lifted.stack[1].content,0,0,0,lifted).main,soundModel(sound))
  validateScore(JSON.parse(JSON.stringify(lifted)))
  // Backups carry the user's sounds; one that cannot be read is kept aside, not lost.
  const backup=JSON.stringify({format:'resonance-v1',current:kept,favorites:[kept],saved:[],recent:[],
    sounds:[{id,sound},{id:'zzzz9999',sound:{...sound,base:'Organ'}}]})
  const read=readBackup(backup)
  assert.deepEqual(read.sounds,[{id,sound}]);assert.equal(read.badSounds,1)
  assert.ok(read.unreadable.some(u=>u.source==='backup sounds'))
  assert.deepEqual(read.current.userSounds,kept.userSounds)
  assert.deepEqual(readBackup(JSON.stringify({format:'resonance-v1',current:low,favorites:[],saved:[],recent:[]})).sounds,[])
  assert.throws(()=>readBackup(JSON.stringify({format:'resonance-v1',current:low,favorites:[],saved:[],recent:[],sounds:{}})))
  // Bad copies and refs are refused like any other bad field.
  for(const bad of [{...kept,userSounds:{[id]:{...sound,base:'Organ'}}},{...kept,userSounds:{'NO':sound}},{...kept,userSounds:[sound]},{...kept,sound:'user:'}])
    assert.throws(()=>validateScore(JSON.parse(JSON.stringify(bad))))
  // A share link carries the whole scene with its sounds; Keep sound carries the sound as its base.
  const found=recallDiscovery(4242,70,6),shared={...found,sound:soundRef(id),userSounds:{[id]:sound}}
  const info=shareInfo(shared,'https://example.test/')
  assert.ok(info.whole);assert.match(info.note,/whole scene[\s\S]*sounds included/)
  const kit=soundOf(shared)
  assert.equal(kit.mix.sound,'Glass Bell')
  assert.ok(validSound(kit),'a kit from a scene with user sounds stays valid')
  assert.ok(!JSON.stringify(kit).includes('user:'))
})

test('scenes without user sounds are unchanged, and a missing copy plays Felt Piano',()=>{
  for(const s of presets){
    assert.equal(embedSounds(s,()=>undefined),s)
    assert.equal(s.userSounds,undefined)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))).userSounds,undefined)
  }
  const missing={...makeScore('Lost'),sound:soundRef('gone0000')}
  assert.equal(sceneSound(missing.sound,missing.userSounds),undefined)
  assert.equal(strikePlan(missing,0,0).main,missingSoundBase)
  assert.equal(missingSoundBase,'Felt Piano')
})

// A fake AudioContext that records buffer sources and gains (see voices.test.mjs).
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
      oversample:'none',curve:null,type:'sine',buffer:null,start(at){n.started=at},stop(at){n.stopped=at}}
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

// Review 2026-12-22 #6: a MIDI keyboard plays a user sound's own design (Keyboard sound, or a
// scene Instrument that is one), rendered first like the menus' previews, at its own level.
test('a note played by hand on a MIDI keyboard plays a user sound\'s design, rendered first',async t=>{
  const created=fakeAudio(t)
  const p=new Player(makeScore('Hand'))
  await p.unlock()
  const m=p.mixer
  m.bank.syncRender=false
  const mine=readSound(spec('Kalimba',{brightness:20,level:-3}))
  const h=m.hand(p.played,soundRef('hand0001'),60,.8,mine)
  const source=created.filter(n=>n.kind==='buffer').at(-1)
  assert.ok(source?.buffer,'the note is rendered before it plays')
  assert.equal(m.handModel,soundModel(mine))
  assert.ok([...m.bank.cache.values()].some(e=>e.model===soundModel(mine)))
  assert.ok(Number.isFinite(soundTrim(soundModel(mine)))&&soundTrim(soundModel(mine))!==trims.Kalimba,'its own level')
  h.release(m.ctx.currentTime+.2)
  // A built-in sound still plays as before.
  m.hand(p.played,'Harp',62,.8)
  assert.equal(m.handModel,'Harp')
  p.dispose()
})

test('the Sound designer previews a draft on the notes bus, rendered first even on a phone, and drops the draft it replaces',async t=>{
  const created=fakeAudio(t)
  const p=new Player({...makeScore('Preview'),release:2000})
  await p.unlock()
  const m=p.mixer
  m.bank.syncRender=false
  const draft=readSound(spec('Kalimba',{brightness:20}))
  assert.equal(await p.preview(draft,[60]),1)
  const source=created.filter(n=>n.kind==='buffer').at(-1)
  assert.ok(source.buffer,'the note is rendered before it plays, even with strike-time rendering off')
  assert.equal(source.out[0].out[0].out[0],m.notes)
  assert.equal(m.previews,1)
  assert.ok([...m.bank.cache.values()].some(e=>e.model===soundModel(draft)))
  // A chord, its notes spread in time.
  assert.equal(await p.preview(draft,[48,55,64],.75,.02),3)
  const chord=created.filter(n=>n.kind==='buffer').slice(-3).map(n=>n.started)
  assert.ok(chord[1]-chord[0]>.019&&chord[2]-chord[1]>.019)
  // Another draft drops the first one's notes, unless the scene plays it.
  const next=readSound(spec('Kalimba',{brightness:40}))
  await p.preview(next,[60])
  assert.ok(![...m.bank.cache.values()].some(e=>e.model===soundModel(draft)))
  p.played={...p.played,sound:soundRef('keep0001'),userSounds:{keep0001:next}}
  await p.preview(draft,[60])
  assert.ok([...m.bank.cache.values()].some(e=>e.model===soundModel(next)),'the scene still plays it')
  p.dispose()
})
