// Listening checks for every rendered sound, measured on the renders themselves: no click at the
// start, steady loudness across the range, the sustained bass family's hold and low spectrum, and
// the original patches as Sound designer bases. The same checks through the real Mixer in an
// OfflineAudioContext (damper, hard stop, retire, a dense chord over the bed) are in
// studio.browser.mjs ("Sound quality: …") and `node scripts/mixer.mjs --quality`.
import test from 'node:test'
import assert from 'node:assert/strict'
import {renderNote,renderedInstruments,legacySounds,legacyModels,legacyPartials,legacyWaves,bassInstruments,layerBrightness,modelOf,normalPeak} from '../src/engine/instruments.ts'
import {trims,fallbackPatch,soundTail,soundTrim} from '../src/engine/audio.ts'
import {readSound,soundModel,soundBases} from '../src/engine/sounds.ts'
import {instruments} from '../src/engine/score.ts'
import {bedSounds,renderBed,aWeight} from '../src/engine/beds.ts'
import {soundFamilies} from '../src/engine/audition.ts'
import {bassFamilies} from '../src/engine/create.ts'

const sr=48000
const sustained=['Drawbar Organ','Low Strings','Breath Sub']
const every=[...renderedInstruments,...legacySounds]
const model=name=>legacyModels[name]??name
const cache=new Map()
const render=(name,midi,layer=1)=>{
  const k=name+'|'+midi+'|'+layer
  if(!cache.has(k))cache.set(k,renderNote(model(name),midi,layer,sr))
  return cache.get(k)
}
// The largest second difference (a high-pass rising 12 dB an octave) between two times, in seconds.
function edge(r,from,to){
  const x=r.channels[0]
  let top=0
  for(let i=Math.max(2,Math.round(from*r.sampleRate));i<Math.min(x.length,Math.round(to*r.sampleRate));i++)top=Math.max(top,Math.abs(x[i]-2*x[i-1]+x[i-2]))
  return top
}
const db=x=>20*Math.log10(x)
// RMS level (dB) of a strike over its first 1.5 s, at its Mixer trim.
function level(name,midi){
  const r=render(name,midi),x=r.channels[0],n=Math.round(1.5*r.sampleRate)
  let s=0
  for(let i=0;i<Math.min(n,x.length);i++)s+=x[i]*x[i]
  return db(Math.sqrt(s/n)*trims[name])
}
// RMS level (dB) of 100 ms from `t` seconds.
function at(r,t){
  const x=r.channels[0],a=Math.round(t*r.sampleRate),w=Math.round(.1*r.sampleRate)
  let s=0
  for(let i=a;i<a+w;i++)s+=x[i]*x[i]
  return 10*Math.log10(s/w)
}
// Share of the energy at or above `cut` Hz (dB) in an 8192-sample Hann window from `from` seconds.
function above(r,cut,from=.5){
  const x=r.channels[0],n=8192,start=Math.round(from*r.sampleRate),re=new Float64Array(n),im=new Float64Array(n)
  for(let i=0;i<n;i++)re[i]=(x[start+i]??0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}
  for(let len=2;len<=n;len<<=1){
    const w=-2*Math.PI/len
    for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){
      const c=Math.cos(w*k),s=Math.sin(w*k),a=i+k,b=a+len/2,tr=re[b]*c-im[b]*s,ti=re[b]*s+im[b]*c
      re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti
    }
  }
  let high=0,all=0
  for(let k=1;k<n/2;k++){const e=re[k]**2+im[k]**2;all+=e;if(k*r.sampleRate/n>=cut)high+=e}
  return 10*Math.log10(high/all)
}

test('no sound clicks at its start: the first millisecond is no sharper than the attack after it',()=>{
  for(const name of [...every,'Body'])for(const midi of bassInstruments.includes(name)?[28,40,52]:[36,60,84])for(const layer of [0,2]){
    const r=render(name,midi,layer),rise=db(edge(r,0,.001)/edge(r,.001,.02))
    assert.ok(Math.abs(r.channels[0][0])<1e-3&&r.channels[0].at(-1)===0,name)
    // Measured: -60 to +0.3 dB (Celesta's bright plate ping). A step or a broken ramp shows as +20 dB or more.
    assert.ok(rise<=3,`${name} ${midi}/${layer}: the first millisecond is ${rise.toFixed(1)} dB sharper`)
    if(sustained.includes(name))assert.ok(rise<=-6,`${name} ${midi}/${layer}: a sustained onset is soft (${rise.toFixed(1)} dB)`)
  }
})

test('loudness is steady across the range: no jumps between neighbouring registers',()=>{
  for(const name of every){
    const bass=bassInstruments.includes(name),levels=[]
    for(let midi=bass?28:36;midi<=(bass?64:96);midi+=6)levels.push(level(name,midi))
    const spread=Math.max(...levels)-Math.min(...levels),step=Math.max(...levels.slice(1).map((v,i)=>Math.abs(v-levels[i])))
    const at=name+': '+levels.map(v=>v.toFixed(1)).join(' ')
    // Struck sounds fade sooner up high (Felt Piano 9.5 dB from C2 to C7, Harp 8.3); none jumps.
    assert.ok(step<=4.5&&spread<=11,at)
    if(sustained.includes(name)||legacySounds.includes(name))assert.ok(spread<=3&&step<=2.5,at)
  }
})

test('the sustained bass family holds, stays low and clear of the melody, and sits under Warm Bass',()=>{
  for(const name of sustained){
    assert.ok(bassInstruments.includes(name)&&instruments.includes(name)&&soundBases.includes(name),name+' is a bass instrument in every menu and a designer base')
    assert.equal(soundTail(name),2,name+' holds twice as long as a struck note before the damper')
    assert.equal(modelOf(name).maxSeconds,9)
    for(const midi of [33,45]){
      const r=render(name,midi,2)
      // Nearly level while held (Warm Bass falls 18-25 dB over the same stretch).
      const fall=at(r,.6)-at(r,2.5)
      assert.ok(fall<4,`${name} ${midi}: falls ${fall.toFixed(1)} dB from 0.6 to 2.5 s`)
      assert.ok(at(render('Warm Bass',midi,2),.6)-at(render('Warm Bass',midi,2),2.5)>15)
      // Little energy above 1 kHz, where the melody lives.
      const high=above(r,1000)
      assert.ok(high<-17,`${name} ${midi}: ${high.toFixed(1)} dB above 1 kHz`)
    }
    // Trimmed about 3 dB under Warm Bass at the start of a note (scripts/mixer.mjs --bass), so the
    // held sound is not louder over time than the struck bass it joins.
    assert.ok(trims[name]<trims['Warm Bass']&&trims[name]>=.3,name)
    // A dense full-velocity chord sums no higher than one of Warm Bass, the bass sound every scene already plays.
    const chord=n=>{
      const mix=new Float64Array(3*sr)
      for(const midi of [28,35,40,44,47,52]){
        const r=render(n,midi,2),x=r.channels[0],step=r.sampleRate/sr
        for(let i=0;i<mix.length;i++){const p=i*step,j=Math.floor(p);if(j+1>=x.length)break;mix[i]+=trims[n]*(x[j]+(x[j+1]-x[j])*(p-j))}
      }
      let peak=0
      for(const v of mix)peak=Math.max(peak,Math.abs(v))
      return peak
    }
    assert.ok(chord(name)<=chord('Warm Bass'),name)
    // Brighter with velocity, as every rendered instrument is.
    assert.ok(above(render(name,45,2),400)>above(render(name,45,0),400),name)
  }
  // The guided New scene offers each one with the sustained bass under it.
  assert.deepEqual(sustained.map(v=>Object.values(bassFamilies).find(f=>f.voice===v)?.bed),['Drawbar organ','Low strings','Sub bass'])
  assert.deepEqual(soundFamilies.find(f=>f.name==='Pads & bass').sounds.map(([v])=>v).slice(-3),sustained)
  assert.deepEqual(sustained.map(v=>fallbackPatch[v]),['Pad','Pad','Sine'])
})

test('the original patches as designer bases: the same oscillators, rendered, at the oscillators\' own level',()=>{
  const f0=440*2**(-9/12)
  for(const name of legacySounds){
    const v=legacyModels[name].voice(f0,60,layerBrightness[1],()=>.5)
    if(legacyWaves[name]){
      // A wave as its harmonics (odd only for square and triangle), the fundamental the strongest.
      const ratios=v.partials.map(p=>p.freq/f0)
      assert.ok(ratios.every(r=>Math.abs(r-Math.round(r))<1e-9),name)
      if(name!=='Saw')assert.ok(ratios.every(r=>Math.round(r)%2===1),name+' has odd harmonics')
      assert.ok(v.partials.length>=30&&v.partials[0].amp===Math.max(...v.partials.map(p=>p.amp)),name)
    }else{
      assert.deepEqual(v.partials.map(p=>[+(p.freq/f0).toFixed(6),p.amp]),legacyPartials[name]?.map(([r,a])=>[r,a])??[[1,1]],name)
      // Each oscillator rings in proportion to its patch length.
      const lengths=legacyPartials[name]?.map(p=>p[2])??[1]
      v.partials.forEach((p,i)=>assert.ok(Math.abs(p.t60/v.partials[0].t60-lengths[i]/lengths[0])<1e-9,name))
    }
    // No velocity layers, as the oscillators have none.
    assert.deepEqual(render(name,60,0).channels[0],render(name,60,2).channels[0],name)
    // The trim restores the oscillators' level: the render's own peak over 0.9, within 10 % over three octaves.
    for(const midi of [48,60,72]){
      const want=render(name,midi).scale/normalPeak
      assert.ok(Math.abs(trims[name]/want-1)<.12,`${name} ${midi}: trim ${trims[name]} for ${want.toFixed(3)}`)
    }
    // A neutral user sound from it renders the base exactly, plays at its trim and falls back to the patch itself.
    const spec=readSound({version:1,name:name+' variant',base:name,params:{}}),designed=soundModel(spec)
    assert.deepEqual(renderNote(designed,57,1,sr).channels[0],renderNote(legacyModels[name],57,1,sr).channels[0],name)
    assert.equal(soundTrim(designed),trims[name])
    assert.equal(fallbackPatch[name],name)
  }
  // A user sound from Sine with a darker Brightness and a Swell keeps rendering cleanly.
  const shaped=renderNote(soundModel(readSound({version:1,name:'Soft sine',base:'Sine',params:{attack:300,detune:40}})),45,1,sr)
  assert.ok(shaped.channels[0].length>0&&shaped.channels[0].at(-1)===0&&Math.abs(shaped.channels[0][0])<1e-3)
})

test('the chord beds loop without a seam, in tune, and move slowly at the level they report',()=>{
  const run=(name,midi)=>{let x=7;const job=renderBed(name,440*2**((midi-69)/12),sr,()=>(x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32);for(;;){const step=job.next();if(step.done)return step.value}}
  for(const name of bedSounds)for(const midi of [31,48,67]){
    const at=name+' '+midi,r=run(name,midi),[left,right]=r.channels,n=left.length,hz=440*2**((midi-69)/12)
    assert.deepEqual(run(name,midi).channels[0],left,at+' is deterministic')
    assert.ok(n/r.sampleRate>=6&&n/r.sampleRate<=12,at)
    // A whole number of periods of the fundamental, exactly in tune at the reported rate.
    const periods=hz/r.tune*n/r.sampleRate
    assert.ok(Math.abs(periods-Math.round(periods))<1e-6&&Math.abs(1200*Math.log2(r.tune))<1,at)
    // The seam: the step across the loop point is no sharper than any inside; a loop cut short is.
    const sharp=(x,i)=>Math.abs(x.at(i)-2*x.at(i-1)+x.at(i-2)),seam=x=>Math.max(sharp(x,0),sharp(x,1))
    let inside=0
    for(let i=2;i<n;i++)inside=Math.max(inside,sharp(left,i))
    assert.ok(seam(left)<=inside,at)
    assert.ok(seam(left.subarray(0,Math.round(n*.7)))>inside,at+': the check sees a seam')
    // The level over the loop swings gently, by quarter seconds.
    const w=r.sampleRate/4,levels=[]
    for(let i=0;i+w<=n;i+=w){let sum=0;for(let j=i;j<i+w;j++)sum+=left[j]**2+right[j]**2;levels.push(10*Math.log10(sum/w))}
    const swing=Math.max(...levels)-Math.min(...levels)
    assert.ok(swing>.5&&swing<10,at+' swings '+swing.toFixed(1)+' dB')
  }
  assert.ok(Math.abs(aWeight(1000)-1)<.001&&Math.abs(db(aWeight(100))+19.1)<.2)
})
