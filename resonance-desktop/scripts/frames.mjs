// Frame cost of the stage renderer at 30, 60 and 88 voices (scripts/frames.html), in installed
// Chrome via Playwright: the time each animation-frame callback spends drawing, median and 95th
// percentile in ms. A frame at 60 fps has 16.7 ms in all, shared with the audio scheduler and the
// browser's own compositing, so drawing should stay well under half of that.
//   node scripts/frames.mjs [--desktop] [--phone] [--view=Plate]   (default: both, every view)
//     --motion=Turn --backdrop=Echo --path=Square turns those on; --scene='Pendulum Garden' measures one preset as it is; so do '#123 v8' and 'random 123'.
//     --speed=1 --from=80 plays at the scene's own pace (default 8 times as fast) from 80 seconds in.
// Set BROWSER_PATH to run a Chromium build (the headless shell) instead of installed Chrome.
// desktop: 1440 x 900 at device pixel ratio 2. phone: 390 x 844 at DPR 3 (the renderer caps its
// backing store at DPR 2) with the CPU slowed 4x through the DevTools protocol, roughly a
// mid-range phone against this machine.
import {launchBrowser} from './browser.mjs'
import {createServer} from 'vite'
import {join} from 'node:path'

const args=process.argv.slice(2)
const all=!args.some(a=>a==='--desktop'||a==='--phone')
const want=name=>all||args.includes('--'+name)
const value=name=>args.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)
const only=args.find(a=>a.startsWith('--view='))?.slice(7)
const look={motion:value('motion'),backdrop:value('backdrop'),path:value('path'),speed:+(value('speed')??8),from:+(value('from')??0)},one=value('scene')
const server=await createServer({root:join(import.meta.dirname,'..'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await launchBrowser()
const views=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples','Spokes','Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing'].filter(v=>!only||v===only)
try{
  for(const [name,device,throttle] of [['desktop',{viewport:{width:1440,height:900},deviceScaleFactor:2},1],['phone',{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true},4]]){
    if(!want(name))continue
    const context=await browser.newContext(device)
    const page=await context.newPage()
    page.on('pageerror',e=>console.error('page error:',e.message))
    await page.goto(new URL('scripts/frames.html',server.resolvedUrls.local[0]).href)
    await page.waitForFunction(()=>window.ready)
    const cdp=await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle})
    const rows=[]
    if(one)for(const scene of one.split(','))rows.push(await page.evaluate(o=>window.measure(o),{scene,...look}))
    else for(const scene of ['Long Arc','Celestial Clockwork'])for(const view of views)for(const voices of [30,60,88])
      rows.push(await page.evaluate(o=>window.measure(o),{scene,view,voices,...look}))
    // Seeds with Seed spirals: arms, meetings and the bass's ring on top of the head.
    if(!one&&(!only||only==='Seeds'))for(const scene of ['Long Arc','Celestial Clockwork'])for(const voices of [30,88])rows.push({...await page.evaluate(o=>window.measure(o),{scene,view:'Seeds',voices,spirals:true}),spirals:true})
    // Angle meetings search every pair of voices: the costliest trigger at 88.
    if(!one&&(!only||only==='Orbits'))for(const voices of [30,88])rows.push(await page.evaluate(o=>window.measure(o),{scene:'Celestial Clockwork',view:'Orbits',voices,trigger:'Angle'}))
    console.log(`# ${name}: drawing ms per frame (CPU ${throttle}x)`)
    console.table(rows)
    await context.close()
  }
}finally{
  await browser.close()
  await server.close()
}
