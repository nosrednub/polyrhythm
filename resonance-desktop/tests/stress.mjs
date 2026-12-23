// Run the browser suites as on a slow CI machine, to find timing-sensitive tests and races in the app.
// Off unless asked: CPU_THROTTLE=4 slows the page's CPU four times; LAZY_DELAY=1500 holds every part
// that loads on first use (src/parts.tsx) that many milliseconds, as on a slow network. WIDE_FONT=1
// sets every text in Verdana, wider than macOS's system font, as CI's Linux fonts can be.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const parts=new Set([...readFileSync(join(import.meta.dirname,'..','src','parts.tsx'),'utf8').matchAll(/import\('\.\/([^']+)'\)/g)].map(m=>'/src/'+m[1]))
export async function stress(page){
  if(process.env.CPU_THROTTLE){
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_THROTTLE)})
  }
  if(process.env.WIDE_FONT)await page.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{
    const style=document.createElement('style');style.textContent='*{font-family:Verdana,sans-serif!important}';document.head.append(style)}))
  const delay=Number(process.env.LAZY_DELAY)
  if(delay)await page.route(url=>parts.has(url.pathname),async route=>{await new Promise(done=>setTimeout(done,delay));await route.continue()})
}
