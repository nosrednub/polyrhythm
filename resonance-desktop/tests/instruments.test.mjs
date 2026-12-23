import test from 'node:test'
import assert from 'node:assert/strict'
import {renderNote,renderedInstruments,models,layerFor,InstrumentBank,playNote,normalPeak,hold,playCurve} from '../src/engine/instruments.ts'

const sr=48000
const keys=[33,48,60,72,96]
const cache=new Map()
const render=(name,midi,layer)=>{
  const k=name+midi+layer
  if(!cache.has(k))cache.set(k,renderNote(name,midi,layer,sr))
  return cache.get(k)
}
const names=[...renderedInstruments,'Body']

// Hann-windowed DFT magnitude at one frequency (Goertzel).
function magnitude(x,rate,freq,from=0,len=Math.min(x.length-from,Math.round(rate*.5))){
  const w=2*Math.PI*freq/rate,c=2*Math.cos(w)
  let s1=0,s2=0
  for(let i=0;i<len;i++){
    const s=x[from+i]*(.5-.5*Math.cos(2*Math.PI*i/(len-1)))+c*s1-s2
    s2=s1;s1=s
  }
  return Math.sqrt(s1*s1+s2*s2-c*s1*s2)
}
// Frequency of the strongest peak within +-cents of `freq`, in 0.25-cent steps.
function peak(x,rate,freq,cents=40,from=0,len){
  let best=0,at=freq
  for(let c=-cents;c<=cents;c+=.25){
    const f=freq*2**(c/1200),m=magnitude(x,rate,f,from,len)
    if(m>best){best=m;at=f}
  }
  return at
}
function fft(re,im){
  const n=re.length
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1
    for(;j&bit;bit>>=1)j^=bit
    j^=bit
    if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
  }
  for(let len=2;len<=n;len<<=1){
    const a=-2*Math.PI/len
    for(let i=0;i<n;i+=len)for(let j=0;j<len/2;j++){
      const wr=Math.cos(a*j),wi=Math.sin(a*j),k=i+j+len/2
      const tr=re[k]*wr-im[k]*wi,ti=re[k]*wi+im[k]*wr
      re[k]=re[i+j]-tr;im[k]=im[i+j]-ti;re[i+j]+=tr;im[i+j]+=ti
    }
  }
}
// Spectral centroid (Hz) of an 8192-sample Hann window starting at `from` seconds.
function centroid(note,from){
  const x=note.channels[0],rate=note.sampleRate,n=8192,start=Math.round(from*rate)
  const re=new Float64Array(n),im=new Float64Array(n)
  for(let i=0;i<n&&start+i<x.length;i++)re[i]=x[start+i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))
  fft(re,im)
  let num=0,den=0
  for(let k=1;k<n/2;k++){const m=Math.hypot(re[k],im[k]);num+=m*k*rate/n;den+=m}
  return num/den
}
function windows(x,rate,seconds){
  const w=Math.round(rate*seconds),out=[]
  for(let i=0;i+w<=x.length;i+=w){let s=0;for(let j=i;j<i+w;j++)s+=x[j]*x[j];out.push(Math.sqrt(s/w))}
  return out
}

test('rendering is deterministic',()=>{
  for(const name of names){
    const a=renderNote(name,61,1,sr),b=renderNote(name,61,1,sr)
    assert.deepEqual(a.channels[0],b.channels[0],name)
    if(name!=='Body')assert.notDeepEqual(renderNote(name,61,2,sr).channels[0],a.channels[0],name+' layers differ')
  }
})

test('every note starts near zero, ends at exactly zero, is normalised and DC-free',()=>{
  for(const name of names)for(const midi of [21,...keys,108])for(const layer of [0,2]){
    const note=render(name,midi,layer),x=note.channels[0],at=`${name} ${midi}/${layer}`
    assert.ok(Math.abs(x[0])<1e-3,at+' first sample '+x[0])
    assert.equal(x.at(-1),0,at+' last sample')
    let max=0,sum=0
    for(const v of x){max=Math.max(max,Math.abs(v));sum+=v}
    assert.ok(max<=1&&max>.25,at+' peak '+max)
    assert.ok(Math.abs(sum/x.length)<2e-3,at+' DC '+sum/x.length)
    assert.ok(x.length/note.sampleRate<=models[name].maxSeconds+1e-6,at+' length')
    // The onset ramp keeps the first quarter millisecond quiet, so a strike never clicks.
    for(let i=0;i<Math.round(note.sampleRate*.00025);i++)assert.ok(Math.abs(x[i])<.2,at+' onset '+x[i])
  }
})

test('the decay is monotone after the attack, within each model’s ripple',()=>{
  for(const name of names)for(const midi of keys){
    const note=render(name,midi,1),m=models[name]
    // Windows longer than the slowest beat or tremolo period.
    const size=m.ripple>2?1:.25
    const w=windows(note.channels[0],note.sampleRate,size)
    if(w.length<3)continue
    const top=w.indexOf(Math.max(...w))
    assert.ok(top*size<=Math.max(m.attack,.6)+size,`${name} ${midi} peaks late (${top*size}s)`)
    for(let i=top+1;i<w.length;i++)
      assert.ok(w[i]<=w[i-1]*10**(m.ripple/20),`${name} ${midi} rises at ${i*size}s: ${w[i-1]} -> ${w[i]}`)
    assert.ok(w.at(-1)<w[top]*.2,`${name} ${midi} decays`)
  }
})

test('brightness (spectral centroid) rises with the velocity layer',()=>{
  for(const name of renderedInstruments)for(const midi of [36,60,84]){
    const from=Math.max(.01,models[name].attack*.5)
    const c=[0,1,2].map(l=>centroid(render(name,midi,l),from))
    assert.ok(c[0]<c[1]&&c[1]<c[2],`${name} ${midi}: ${c.map(Math.round)}`)
  }
})

test('fundamentals are in tune at every register',()=>{
  for(const name of renderedInstruments)for(const midi of [28,45,60,76,96]){
    const note=render(name,midi,1),f=440*2**((midi-69)/12)
    // Skip the attack so the pad's swell and the strike noise don't bias the peak.
    const from=Math.round(Math.min(.6,models[name].attack+.05)*note.sampleRate)
    // The pad's detuned cluster needs a longer window to resolve its centre.
    const len=Math.min(note.channels[0].length-from,Math.round(note.sampleRate*(name==='Soft Pad'?3:midi<40?2:1)))
    const cents=1200*Math.log2(peak(note.channels[0],note.sampleRate,f,40,from,len)/f)
    const tolerance=name==='Singing Bowl'?6:name==='Soft Pad'?3:2
    assert.ok(Math.abs(cents)<=tolerance,`${name} ${midi}: ${cents.toFixed(2)} cents`)
  }
})

test('inharmonic modes are present where designed and absent where not',()=>{
  // [instrument, midi, designed ratio, nearest harmonic]
  const cases=[['Wood Marimba',60,3.93,4],['Wood Marimba',48,9.2,9],['Glass Bell',60,2.76,3],['Kalimba',60,6.12,6],['Singing Bowl',60,2.71,3],['Singing Bowl',60,5.15,5],['Celesta',72,5.8,6]]
  for(const [name,midi,ratio,harmonic] of cases){
    const note=render(name,midi,2),f=440*2**((midi-69)/12),x=note.channels[0],rate=note.sampleRate
    const from=Math.round(.005*rate),len=Math.round(.25*rate)
    const at=magnitude(x,rate,f*ratio,from,len),near=magnitude(x,rate,f*harmonic,from,len)
    assert.ok(at>4*near,`${name} has a ${ratio}x mode (${at.toFixed(2)} vs ${near.toFixed(2)} at ${harmonic}x)`)
  }
  // Felt piano partials are stretched sharp: the 8th sits above 8 x f0 by several cents.
  const felt=render('Felt Piano',72,2),f=440*2**(3/12)*2
  const p8=peak(felt.channels[0],felt.sampleRate,f*8,30,Math.round(.01*felt.sampleRate),Math.round(.4*felt.sampleRate))
  const stretch=1200*Math.log2(p8/(8*f))
  assert.ok(stretch>2&&stretch<25,'felt stretch '+stretch.toFixed(2))
  // The bass stays harmonic: its 2nd and 3rd partials are exact multiples.
  const bass=render('Warm Bass',40,2),fb=440*2**(-29/12)
  for(const k of [2,3]){
    const c=1200*Math.log2(peak(bass.channels[0],bass.sampleRate,fb*k,20,0,bass.sampleRate)/(fb*k))
    assert.ok(Math.abs(c)<1,`bass partial ${k}: ${c}`)
  }
})

test('rendering a note fits the per-note time budget',()=>{
  for(const name of names){
    let best=Infinity
    for(let i=0;i<3;i++){const t=performance.now();renderNote(name,50,2,sr);best=Math.min(best,performance.now()-t)}
    // Measured 1-25 ms on a laptop; the budget leaves room for a loaded CI machine.
    assert.ok(best<120,`${name} took ${best.toFixed(1)} ms`)
  }
})

test('low and mellow notes render at a reduced buffer rate, and the bank keeps that rate',()=>{
  const low=render('Warm Bass',33,1)
  assert.equal(low.sampleRate,12000)
  const ctx=fakeContext(),bank=new InstrumentBank(ctx),e=bank.render('Warm Bass',33,1)
  assert.equal(e.buffer.sampleRate,12000)
  assert.equal(e.buffer.duration,low.channels[0].length/12000)
  assert.equal(e.note.channels,undefined,'samples are stored once, in the buffer')
  assert.equal(e.bytes,low.channels[0].length*4)
  assert.equal(new InstrumentBank(ctx,{reduceRate:false}).render('Warm Bass',33,1).buffer.sampleRate,48000)
  assert.equal(renderNote('Warm Bass',33,1,22050).sampleRate,11025,'never below 8 kHz')
  assert.equal(render('Glass Bell',96,2).sampleRate,48000)
  assert.equal(renderNote('Warm Bass',33,1,sr,{reduceRate:false}).sampleRate,48000)
})

test('velocity picks the layer',()=>{
  assert.deepEqual([.4,.67,.77,.86,1.2].map(layerFor),[0,1,1,2,2])
})

// A fake context: buffers keep their data; params record automation calls.
function fakeContext(start=10){
  const param=value=>{
    const p={value,events:[]}
    for(const name of ['setValueAtTime','setTargetAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','cancelScheduledValues','cancelAndHoldAtTime'])
      p[name]=(...a)=>{p.events.push([name,...a]);return p}
    return p
  }
  const node=()=>({connect:x=>x,disconnect(){},gain:param(1),pan:param(0),playbackRate:param(1),stops:[],
    start(at){this.started=at},stop(at){this.stops.push(at)}})
  return {currentTime:start,sampleRate:sr,createGain:node,createStereoPanner:node,createBufferSource:node,
    createBuffer(channels,length,rate){
      const data=Array.from({length:channels},()=>new Float32Array(length))
      return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,copyToChannel(c,i){data[i].set(c)},getChannelData:i=>data[i]}
    }}
}

test('the bank caches, evicts least recently used notes and repitches between anchors',async()=>{
  const ctx=fakeContext()
  const bank=new InstrumentBank(ctx,{budgetBytes:3*2**20,stride:3})
  assert.equal(bank.anchor(22),21)
  assert.equal(bank.anchor(23.4),24)
  assert.equal(bank.anchor(12),21)
  assert.equal(bank.anchor(120),108)
  const r=bank.resolve('Wood Marimba',62,.7)
  assert.equal(r.entry.midi,63)
  assert.ok(Math.abs(r.rate-2**(-1/12))<1e-12)
  assert.equal(bank.resolve('Wood Marimba',63,.7).entry,r.entry,'cached')
  for(let m=21;m<=108;m+=3)bank.render('Glass Bell',m,1)
  assert.ok(bank.bytes<=bank.budgetBytes,'within budget')
  assert.ok(!bank.cache.has(r.entry.key),'oldest note evicted')
  assert.equal(bank.bytes,[...bank.cache.values()].reduce((s,e)=>s+e.bytes,0))
})

test('without synchronous rendering a miss falls back, queues the note and pre-warming fills it',async()=>{
  const bank=new InstrumentBank(fakeContext(),{syncRender:false})
  assert.equal(bank.resolve('Kalimba',60,.7),undefined)
  assert.equal(bank.pending.size,1)
  await bank.drain()
  assert.equal(bank.resolve('Kalimba',60,.7).entry.midi,60)
  // A different layer of a cached note stands in until its own layer arrives.
  assert.equal(bank.resolve('Kalimba',60,1).entry.layer,1)
  await bank.prewarm([{model:'Kalimba',midi:62},{model:'Harp',midi:50}],[1])
  assert.ok(bank.get('Kalimba',62,1)&&bank.get('Harp',50,1)&&bank.get('Kalimba',60,2))
})

test('a note someone is waiting to hear is rendered ahead of the queue, and is ready before the rest',async()=>{
  const bank=new InstrumentBank(fakeContext(),{syncRender:false})
  for(let midi=36;midi<60;midi++)bank.request('Soft choir',midi,1)
  await bank.soon('String section',[62,66],1)
  assert.ok(bank.get('String section',62,1)&&bank.get('String section',66,1))
  assert.ok(bank.pending.size>=20,'the scene is still queued: '+bank.pending.size)
  await bank.soon('String section',[62],1)
  await bank.drain()
  assert.equal(bank.pending.size,0)
})
test('synchronous misses are limited per 100 ms, then fall back to queued rendering',t=>{
  // A virtual clock: each reading moves 2 ms, so a render always costs time and both misses
  // land in the same window however fast or slow the machine renders.
  let clock=1000
  t.mock.method(performance,'now',()=>clock+=2)
  const bank=new InstrumentBank(fakeContext(),{syncBudgetMs:1})
  assert.equal(bank.resolve('Soft Pad',60,.7)?.entry.midi,60,'the first miss in a window renders')
  assert.equal(bank.resolve('Soft Pad',72,.7),undefined,'the next waits for idle time')
  assert.equal(bank.pending.size,1)
})

test('playNote uses one source and one gain, damps at the gate and releases without clicks',()=>{
  // Unlimited strike-time rendering: with the default 16 ms budget a slow CI machine spends it
  // on the first note, the second then falls back to oscillators and playNote returns nothing.
  const ctx=fakeContext(10),bank=new InstrumentBank(ctx,{syncBudgetMs:Infinity})
  const dest={}
  const h=playNote(ctx,bank,{instrument:'Felt Piano',midi:60,velocity:.7,gain:.5,when:10.1,gateSeconds:.4,releaseSeconds:.1},dest)
  assert.equal(h.source.started,10.1)
  assert.deepEqual(h.gain.gain.events,[['setValueAtTime',.5,10.1],['setTargetAtTime',0,10.5,.1]])
  assert.ok(Math.abs(h.end-(10.5+.7))<1e-9)
  assert.equal(h.level(10),.5,'a note waiting to start counts at its peak')
  assert.ok(h.level(10.2)>h.level(10.45)&&h.level(10.45)>h.level(10.8)&&h.level(12)===0)
  // Not started yet: stop only, never touch the envelope (it would start at the default 1).
  const events=h.gain.gain.events.length
  h.release(10.05)
  assert.equal(h.gain.gain.events.length,events)
  assert.equal(h.source.stops.at(-1),10.05)
  // Started: hold the current level, then fall with setTargetAtTime.
  const k=playNote(ctx,bank,{instrument:'Glass Bell',midi:72,velocity:.9,gain:.3,when:10,attackSeconds:.02,pan:-.5},dest)
  assert.deepEqual(k.gain.gain.events.map(e=>e[0]),['setValueAtTime','linearRampToValueAtTime'])
  ctx.currentTime=11
  const before=k.level(11)
  k.release(11,.02)
  assert.deepEqual(k.gain.gain.events.slice(-2).map(e=>e[0]),['cancelAndHoldAtTime','setTargetAtTime'])
  assert.ok(Math.abs(k.source.stops.at(-1)-11.16)<1e-9)
  assert.ok(k.level(11.05)<before*.1)
  assert.ok(before>0&&before<=.3)
})

test('absolute playback restores the Body register weight',()=>{
  // Unlimited strike-time rendering: this test is about level, not the render budget,
  // which a slow CI machine can use up on the first note.
  const ctx=fakeContext(),bank=new InstrumentBank(ctx,{syncBudgetMs:Infinity})
  const gains=[36,84].map(midi=>playNote(ctx,bank,{instrument:'Body',midi,velocity:.7,gain:1,when:10,absolute:true},{}).gain.gain.events[0][1])
  // Low notes carry the full sub-octave weight (0.75), high notes a quarter of it.
  assert.ok(gains[0]>gains[1]*1.5,String(gains))
})

test('peaks are normalised to the same level so the Mixer controls loudness',()=>{
  for(const name of names){
    const x=render(name,60,1).channels[0]
    let max=0
    for(const v of x)max=Math.max(max,Math.abs(v))
    assert.ok(Math.abs(max-normalPeak)<1e-6,name)
  }
})

test('holding a parameter inside a playing curve sets its level there; cancelAndHoldAtTime, which can crash Chrome in a curve, is left for the rest',()=>{
  const calls=[],p=Object.fromEntries(['setValueCurveAtTime','cancelScheduledValues','setValueAtTime','cancelAndHoldAtTime'].map(k=>[k,(...a)=>calls.push([k,...a.filter(x=>typeof x==='number')])]))
  playCurve(p,Float32Array.of(0,.5,1),2,4)
  hold(p,5)
  assert.deepEqual(calls.slice(1),[['cancelScheduledValues',5],['setValueAtTime',.75,5]])
  // Once cancelled, or before it starts or after it ends, there is no curve to cut.
  for(const t of [5.5,1,6]){
    if(t!==5.5)playCurve(p,Float32Array.of(0,.5,1),2,4)
    hold(p,t)
    assert.deepEqual(calls.at(-1),['cancelAndHoldAtTime',t])
  }
})
