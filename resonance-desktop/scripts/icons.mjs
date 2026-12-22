// Render the app icons from public/icons/icon.svg with installed Chrome.
// Run after editing the SVG: node scripts/icons.mjs
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
const dir=new URL('../public/icons/',import.meta.url)
const svg=readFileSync(new URL('icon.svg',dir),'utf8')
// "any" icons get rounded corners; maskable and Apple icons stay full bleed and opaque.
const icons=[['icon-192.png',192,true],['icon-512.png',512,true],['maskable-512.png',512,false],['apple-touch-icon.png',180,false]]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
const page=await browser.newPage({deviceScaleFactor:1})
for(const [name,size,round] of icons){
  await page.setViewportSize({width:size,height:size})
  await page.setContent('<style>html,body{margin:0;background:transparent}svg{display:block;width:'+size+'px;height:'+size+'px;'+
    (round?'border-radius:22%;':'')+'}</style>'+svg)
  await page.screenshot({path:new URL(name,dir).pathname,omitBackground:round})
}
await browser.close()
