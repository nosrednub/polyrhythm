// Offline measurements of the real Mixer with rendered instruments (scripts/mixer.html), in
// the suites' browser (scripts/browser.mjs):
//   node scripts/mixer.mjs [--levels [--envelope A,R]] [--body] [--alignment] [--voices] [--dense] [--budget] [--night] [--bass] [--legacy] [--quality] [--beds]   (default: all)
// bass: Warm Bass and the sustained bass family, dry level of one strike low in the bass, and the
//   trim that puts each new sound 3 dB under Warm Bass over 0-1.5 s.
// legacy: each original patch against a neutral user sound made from it (its designer base).
// quality: clicks at the onset, damper, hard stop and retire (dB above the steady sound), the peak of a
//   dense full-velocity chord over the bed, and the level spread across the range, for every sound.
// beds: each rendered chord bed against the oscillators it replaces: level, clicks (loop point, chord
//   change, hard stop, takeover), a held chord crossfading with itself, movement, dense peak, cost.
// voices: Long Arc grown to 30, 60 and 88 voices at once (withVoices), full chain and dry, with the
//   polyphony load of the alignment; and a steered Shuffle at 88 voices (its own instruments).
// levels: dry RMS (0-400 ms and 0-1.5 s) of one strike per instrument, pitch and velocity layer,
//   and the trim each rendered instrument needs to match the mean of legacy Felt and Glass.
// alignment: Long Arc's 30 voices at once, legacy Felt against Felt Piano (with and without
//   Resonance), through the full chain: peak (must stay below 1), RMS and render time.
// night: the same alignment with each Night preset (peak, onset spread, spectral centroid) and a
//   null test that leaving Night restores the original signal (within the render's repeat noise).
// dense: all 88 keys at once. budget: how many strikes one polyphony budget holds, and their cost.
import {launchBrowser} from './browser.mjs'
import {createServer} from 'vite'
import {join} from 'node:path'

const args=process.argv.slice(2)
const all=!args.some(a=>a.startsWith('--'))
const value=(name,otherwise)=>args.includes('--'+name)?args[args.indexOf('--'+name)+1]:otherwise
const want=name=>all||args.includes('--'+name)
const server=await createServer({root:join(import.meta.dirname,'..'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await launchBrowser(['--autoplay-policy=no-user-gesture-required'])
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error('page error:',e.message))
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  if(want('levels')){
    // --envelope A,R measures at another Attack and Release (ms), e.g. Long Arc's 70,10500.
    const [attack,release]=args.includes('--envelope')?args[args.indexOf('--envelope')+1].split(',').map(Number):[8,2300]
    const {rows,trims}=await page.evaluate(e=>window.levels(undefined,undefined,e),{attack,release})
    const db=x=>20*Math.log10(x)
    // Reference: the mean of legacy Felt and Glass at the same pitch and velocity.
    const ref=new Map()
    for(const r of rows)if(r.sound==='Felt'||r.sound==='Glass'){
      const k=r.midi+'|'+r.velocity
      ref.set(k,[...(ref.get(k)??[]),r])
    }
    const by={}
    for(const r of rows){
      const refs=ref.get(r.midi+'|'+r.velocity)
      const mean=key=>Math.sqrt(refs.reduce((s,x)=>s+x[key]**2,0)/refs.length)
      const e=by[r.sound]??={sound:r.sound,d400:[],d1500:[],peak:0,fallbacks:0}
      e.d400.push(db(r.rms400/mean('rms400')))
      e.d1500.push(db(r.rms1500/mean('rms1500')))
      e.peak=Math.max(e.peak,r.peak)
      e.fallbacks+=r.fallbacks
    }
    const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
    console.log(`# dry strike level against the mean of legacy Felt and Glass (dB; MIDI 48-84, velocity layers 0-2; attack ${attack} ms, release ${release} ms)`)
    console.table(Object.values(by).map(e=>({sound:e.sound,trim:trims[e.sound]??'',db400:+avg(e.d400).toFixed(1),min400:+Math.min(...e.d400).toFixed(1),max400:+Math.max(...e.d400).toFixed(1),
      db1500:+avg(e.d1500).toFixed(1),suggestedTrim:trims[e.sound]?+(trims[e.sound]*10**(-avg(e.d400)/20)).toFixed(3):'',peak:+e.peak.toFixed(4),fallbacks:e.fallbacks})))
  }
  if(want('body')){
    const rows=await page.evaluate(()=>window.bodyLevels())
    const legacy=rows.filter(r=>r.sound==='Felt'),body=rows.filter(r=>r.sound!=='Felt')
    console.log('# Resonance body alone (dry, Resonance 60): legacy oscillators against the Body buffer, dB')
    console.table(legacy.map((r,j)=>({midi:r.midi,db1500:+(20*Math.log10(body[j].body1500/r.body1500)).toFixed(1),db4000:+(20*Math.log10(body[j].body4000/r.body4000)).toFixed(1)})))
  }
  if(want('alignment')){
    console.log('# Long Arc: 30 voices at once, full chain, 6 s offline at 48 kHz')
    console.table(await page.evaluate(()=>window.alignment()))
  }
  if(want('voices')){
    console.log('# Long Arc grown to 30, 60 and 88 voices, all at once, 6 s offline: full chain and dry (before the limiter); load in oscillator units')
    console.table(await page.evaluate(()=>window.voices()))
    console.log('# A steered Shuffle at 88 voices (notes [88, 88]), every voice at once in its own instrument, 6 s offline: full chain and dry, at a computer\'s and a phone\'s starting budget')
    console.table(await page.evaluate(()=>window.shuffled()))
  }
  if(want('dense')){
    console.log('# 88 keys at once (MIDI 21-108), 30-voice balance, full chain, 6 s offline')
    console.table(await page.evaluate(()=>window.dense()))
  }
  if(want('budget')){
    console.log('# One budget of 720 oscillator units filled with strikes (4 s offline): strikes held and render cost')
    console.table(await page.evaluate(()=>window.budget(720)))
  }
  if(want('night')){
    console.log('# Night: Long Arc, 30 voices aligned, full chain (Resonance 60 in the scene), 6 s offline')
    for(const sound of ['Felt Piano','Felt','Glass Bell'])console.table(await page.evaluate(s=>window.night(s),sound))
    console.log('# Night null test: never entered (twice, for the noise floor of the render itself) vs entered-and-left (chain at unity) vs chain removed, max |difference|')
    console.table(await page.evaluate(()=>window.nightNull()))
  }
  if(want('bass')){
    const {rows,trims}=await page.evaluate(()=>window.bassLevels())
    const db=x=>20*Math.log10(x),by={}
    const ref=new Map(rows.filter(r=>r.sound==='Warm Bass').map(r=>[r.midi+'|'+r.velocity,r]))
    for(const r of rows){
      const w=ref.get(r.midi+'|'+r.velocity),e=by[r.sound]??={sound:r.sound,d1500:[],d3000:[],peak:0}
      e.d1500.push(db(r.rms1500/w.rms1500));e.d3000.push(db(r.rms3000/w.rms3000));e.peak=Math.max(e.peak,r.peak)
    }
    const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
    console.log('# dry strike level against Warm Bass (dB; MIDI 33, 45, 57; velocities 85, 100, 125; default envelope); target -3 dB over 0-1.5 s')
    console.table(Object.values(by).map(e=>({sound:e.sound,trim:trims[e.sound],db1500:+avg(e.d1500).toFixed(1),min1500:+Math.min(...e.d1500).toFixed(1),max1500:+Math.max(...e.d1500).toFixed(1),
      db3000:+avg(e.d3000).toFixed(1),suggestedTrim:e.sound==='Warm Bass'?'':+(trims[e.sound]*10**((-3-avg(e.d1500))/20)).toFixed(3),peak:+e.peak.toFixed(4)})))
  }
  if(want('legacy')){
    const rows=await page.evaluate(()=>window.legacyMatch())
    const db=x=>+(20*Math.log10(x)).toFixed(1)
    console.log('# each original patch (oscillators) against a neutral user sound made from it, one dry strike, default envelope: base minus oscillators')
    console.table(rows.map(r=>({sound:r.sound,midi:r.midi,db400:db(r.base400/r.osc400),db1500:db(r.base1500/r.osc1500),oscHz:Math.round(r.oscCentroid),baseHz:Math.round(r.baseCentroid),fallbacks:r.fallbacks})))
  }
  if(args.includes('--scenes')){
    // --scenes [all, or name,name; #24680 or '#24680 v7' is a Shuffle number, 'random 123' or 'random 123 r1' a Randomize one] [--seconds N] [--from N] [--volume N] [--edit '{"octaveRange":2}'] [--soft Soft|Softest] [--headphones]
    const which=value('scenes','all'),names=which==='all'||which.startsWith('--')?await page.evaluate(()=>window.sceneNames):which.split(',')
    const o={seconds:+value('seconds','30'),from:+value('from','0'),...args.includes('--volume')?{volume:+value('volume')}:{},edit:JSON.parse(value('edit','{}')),soft:value('soft'),headphones:args.includes('--headphones')},rows=[]
    // Each page renders on its own thread, so a few at once share the machine's cores.
    await Promise.all(Array.from({length:Math.min(6,names.length)},async()=>{
      const own=await browser.newPage()
      await own.goto(page.url());await own.waitForFunction(()=>window.ready)
      while(names.length){const name=names.shift();rows.push(await own.evaluate(([n,o])=>window.scene(n,o),[name,o]))}
      await own.close()
    }))
    console.log('# whole scenes: gated loudness (LUFS), loudest and quietest 3 s, above 200 Hz (small speakers), peak, limiter dB, energy in 2.5-6 kHz (harsh)')
    console.table(rows.sort((a,b)=>a.lufs-b.lufs))
  }
  if(want('quality')){
    console.log('# clicks (dB of the largest 2nd difference at the event over the steady sound before it, or after an onset), dense chord peak (full chain; the ceiling\'s knee is 0.9), level spread across the range (dB)')
    console.table(await page.evaluate(()=>window.quality()))
  }
  if(want('beds')){
    const {rows,dense}=await page.evaluate(()=>window.beds())
    console.log('# rendered chord beds against the oscillators: levels in dB, clicks as in quality, again = residue when a chord crossfades with itself (dB under the peak), centroids in Hz, ms per loop')
    console.table(rows)
    console.log('# twelve Felt Piano notes at full velocity over both beds at 100, full chain')
    console.table(dense)
  }
}finally{
  await browser.close()
  await server.close()
}
