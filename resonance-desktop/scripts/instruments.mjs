// Audition and benchmark for the rendered instruments (src/engine/instruments.ts).
//   node scripts/instruments.mjs [--out DIR] [--no-bench] [--no-audition] [--quick]
// Audition: renders a short phrase per instrument to DIR (default: the OS temp folder, never the
// repo) as 16-bit WAV, and prints peak, RMS, spectral centroid and decay time per note.
// Benchmark: opens scripts/instruments.html in installed Chrome (Playwright) and compares N
// simultaneous strikes as legacy oscillators vs one buffer source each, offline (render time)
// and realtime (renderer CPU from the DevTools protocol).
import {mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {renderNote,renderedInstruments,models} from '../src/engine/instruments.ts'

const args=process.argv.slice(2)
const flag=name=>args.includes(name)
const out=args.includes('--out')?args[args.indexOf('--out')+1]:join(tmpdir(),'resonance-instruments')
const quick=flag('--quick')
const sr=48000

function wav(samples,rate){
  const n=samples.length,buf=Buffer.alloc(44+n*2)
  buf.write('RIFF',0);buf.writeUInt32LE(36+n*2,4);buf.write('WAVE',8);buf.write('fmt ',12)
  buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24)
  buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40)
  for(let i=0;i<n;i++)buf.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),44+i*2)
  return buf
}
// Linear-interpolating resample into the mix (as Chrome's buffer source does for other rates).
function mixInto(mix,note,start,gain){
  const x=note.channels[0],step=note.sampleRate/sr,s0=Math.round(start*sr)
  for(let i=0;s0+i<mix.length;i++){
    const p=i*step,j=Math.floor(p)
    if(j+1>=x.length)break
    mix[s0+i]+=gain*(x[j]+(x[j+1]-x[j])*(p-j))
  }
}
function analyse(note){
  const x=note.channels[0],rate=note.sampleRate
  let peak=0
  for(const v of x)peak=Math.max(peak,Math.abs(v))
  const r=Math.min(x.length,Math.round(.3*rate))
  let s=0
  for(let i=0;i<r;i++)s+=x[i]*x[i]
  // Centroid of a 4096-sample Hann window from 10 ms (plain DFT on 512 bins is enough here).
  const n=4096,from=Math.min(Math.round(.01*rate),Math.max(0,x.length-n))
  let num=0,den=0
  for(let k=1;k<n/2;k+=4){
    let re=0,im=0
    const w=2*Math.PI*k/n
    for(let i=0;i<n&&from+i<x.length;i++){const v=x[from+i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));re+=v*Math.cos(w*i);im-=v*Math.sin(w*i)}
    const m=Math.hypot(re,im);num+=m*k*rate/n;den+=m
  }
  // Decay: 50 ms RMS windows, from the loudest window down 30 dB, doubled for T60.
  const win=Math.round(.05*rate),env=[]
  for(let i=0;i+win<=x.length;i+=win){let e=0;for(let j=i;j<i+win;j++)e+=x[j]*x[j];env.push(Math.sqrt(e/win))}
  const top=env.indexOf(Math.max(...env))
  let t30=NaN
  for(let i=top;i<env.length;i++)if(env[i]<env[top]*10**(-30/20)){t30=(i-top)*.05;break}
  return {peak:+peak.toFixed(3),rms:+Math.sqrt(s/r).toFixed(3),centroidHz:Math.round(num/den),t60s:+(2*t30).toFixed(2),seconds:+(x.length/rate).toFixed(2),rate,kB:Math.round(x.length*4/1024)}
}

if(!flag('--no-audition')){
  mkdirSync(out,{recursive:true})
  console.log('# audition ->',out)
  const rows=[]
  for(const name of renderedInstruments){
    const notes=name==='Warm Bass'?[33,36,40,43,45]:name==='Soft Pad'?[48,55,60,64,67]:[60,64,67,72,76,79,84]
    const seconds=3*2.4+models[name].maxSeconds*.6,mix=new Float64Array(Math.ceil(seconds*sr))
    for(let l=0;l<3;l++)notes.forEach((m,i)=>mixInto(mix,renderNote(name,m,l,sr),l*2.4+i*.25,.22))
    let peak=0
    for(const v of mix)peak=Math.max(peak,Math.abs(v))
    const file=join(out,name.replace(/\s+/g,'-').toLowerCase()+'.wav')
    writeFileSync(file,wav(mix.map(v=>v*.9/peak),sr))
    for(const [midi,layer] of [[45,1],[60,0],[60,1],[60,2],[84,1]])rows.push({instrument:name,midi,layer,...analyse(renderNote(name,midi,layer,sr))})
  }
  console.table(rows)
}

if(!flag('--no-bench')){
  const {chromium}=await import('playwright-core')
  const {createServer}=await import('vite')
  const server=await createServer({root:join(import.meta.dirname,'..'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  await server.listen()
  const browser=await chromium.launch({...process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.env.BROWSER_CHANNEL||'chrome'},args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
  try{
    const page=await browser.newPage()
    page.on('pageerror',e=>console.error('page error:',e.message))
    await page.goto(new URL('scripts/instruments.html',server.resolvedUrls.local[0]).href)
    await page.waitForFunction(()=>window.ready)
    const ns=quick?[30,400]:[30,88,200,400]
    console.log('# offline: 4 s at 48 kHz, N simultaneous Felt strikes (median wall ms; realtimeX = 4000/ms)')
    console.log('# reduced-rate playback check (aboveNyquistDb: energy above the reduced buffer\'s Nyquist, relative to the total)')
    console.table(await page.evaluate(()=>window.resampleCheck()))
    const off=await page.evaluate(([ns,runs])=>window.offlineBench(ns,runs),[ns,quick?3:5])
    console.log('pre-warm 60 pitches x (Felt Piano + Body) at layer 1:',JSON.stringify(off.warm))
    console.table(off.rows)
    console.log('# realtime: N strikes every 2 s (each ~2 s long), renderer CPU over 6 s, % of one core')
    const cdp=await browser.newBrowserCDPSession()
    const cpu=async()=>{
      const {processInfo}=await cdp.send('SystemInfo.getProcessInfo')
      const by={}
      for(const p of processInfo)by[p.type]=(by[p.type]??0)+p.cpuTime
      return by
    }
    const measure=async(kind,n,resonance)=>{
      const info=await page.evaluate(([k,n,r])=>window.realtimeStart(k,n,{resonance:r}),[kind,n,resonance])
      await page.waitForTimeout(1500)
      const a=await cpu(),w0=performance.now()
      await page.waitForTimeout(6000)
      const b=await cpu(),wall=(performance.now()-w0)/1000
      const end=await page.evaluate(()=>window.realtimeStop())
      return {kind,n,resonance,rendererPct:+((b.renderer-a.renderer)/wall*100).toFixed(1),allPct:+(Object.keys(b).reduce((s,k)=>s+b[k]-(a[k]??0),0)/wall*100).toFixed(1),
        advanced:+(end.time-info.time).toFixed(1),renderCapacity:info.capacity,playout:end.stats?JSON.stringify(end.stats):'n/a'}
    }
    const rt=[await measure('idle',0,false)]
    for(const resonance of [false,true])for(const n of ns)for(const kind of ['osc','buffer','buffer48k'])rt.push(await measure(kind,n,resonance))
    console.table(rt)
  }finally{
    await browser.close()
    await server.close()
  }
}
