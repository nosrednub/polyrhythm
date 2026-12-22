// Capture the README screenshots into docs/screenshots at the repository root.
// Usage: npm run screenshots            (all shots)
//        npm run screenshots -- zen mix (only the named shots)
// Starts a private Vite server and muted installed Chrome, the same way
// tests/studio.browser.mjs does. Each shot gets a fresh browser context, so
// saved scenes and the guide state never leak between shots. Motion is real
// time, so frames differ slightly between runs, but scenes and settings match.
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const root=fileURLToPath(new URL('..',import.meta.url))
const out=fileURLToPath(new URL('../../docs/screenshots/',import.meta.url))
const viewport={width:1440,height:900}

const shots={
  // Default scene: 30 voices on Lissajous curves, a few seconds in at 4×.
  'long-arc':async ui=>{
    await ui.scene('Long Arc')
    await ui.speed('4×')
    await ui.play(9)
  },
  // 24 strings at 2×, after the first returns have started to ripple.
  'tidal-loom':async ui=>{
    await ui.scene('Tidal Loom')
    await ui.speed('2×')
    await ui.play(11)
  },
  // Eight pendulums with edge and centre targets and countdown rings.
  'low-tide':async ui=>{
    await ui.scene('Low Tide')
    await ui.play(7)
  },
  // Repeating groups on the Polygon path, Strike line Straight.
  'repeating-groups':async ui=>{
    await ui.scene('Sixfold')
    await ui.click('Choose Polygon')
    await ui.tab('Visuals')
    const line=ui.page.getByRole('combobox',{name:'Strike line',exact:true})
    await line.selectOption('Straight')
    const s=await ui.score()
    if(s.ensemble?.path!=='Polygon'||s.ensemble?.strikeLine!=='Straight')
      throw Error('Polygon with a Straight strike line was not selected')
    await ui.speed('2×')
    await ui.play(8)
  },
  // Music tab: chord progression on, Write progression open with an example.
  'progression':async ui=>{
    await ui.scene('Still Water')
    await ui.tab('Music')
    const writer=ui.page.locator('summary').filter({hasText:'Write progression'})
    await writer.scrollIntoViewIfNeeded()
    await writer.click()
    await ui.page.getByRole('combobox',{name:'Examples',exact:true}).selectOption({label:'Open air · Dm(add9)–B♭maj7–Fadd9–Csus4'})
    await ui.click('Apply progression')
    await writer.evaluate(el=>el.scrollIntoView({block:'start'}))
    await ui.play(14)
  },
  // First Rain (Cascade) with the Mix tab after Deep resonance.
  'mix-resonance':async ui=>{
    await ui.scene('First Rain')
    await ui.tab('Mix')
    await ui.click('Deep resonance')
    const s=await ui.score()
    if(s.resonance!==75)throw Error('Deep resonance did not apply')
    await ui.page.locator('[data-help="Resonance"]').scrollIntoViewIfNeeded()
    await ui.speed('2×')
    await ui.play(10)
  },
  // Zen mode hides every panel and leaves the stage.
  'zen':async ui=>{
    await ui.scene('Quiet Symmetry')
    await ui.speed('4×')
    await ui.play(8)
    await ui.click('Zen')
    await ui.page.getByRole('button',{name:'Exit Zen'}).waitFor()
    await ui.page.waitForTimeout(1500)
  },
}

const only=process.argv.slice(2)
for(const name of only)if(!shots[name])throw Error('Unknown shot '+name+'. Choose from '+Object.keys(shots).join(', '))

const server=await createServer({root,configFile:fileURLToPath(new URL('../vite.config.ts',import.meta.url)),
  server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',
  args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
await mkdir(out,{recursive:true})
try{
  for(const [name,shoot] of Object.entries(shots)){
    if(only.length&&!only.includes(name))continue
    const context=await browser.newContext({viewport,deviceScaleFactor:2})
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.setDefaultTimeout(5000)
    await page.goto(server.resolvedUrls.local[0])
    const button=label=>page.getByRole('button',{name:label,exact:true})
    const ui={
      page,
      click:label=>button(label).click(),
      tab:label=>page.locator('nav[aria-label="Editing tools"]').getByRole('button',{name:label,exact:true}).click(),
      scene:label=>page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label}),
      speed:label=>page.getByRole('combobox',{name:'Speed',exact:true}).selectOption({label}),
      score:()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]),
      async play(seconds){
        await button('Play').click()
        await button('Pause').waitFor()
        await page.waitForTimeout(seconds*1000)
      },
    }
    await ui.click('Skip')
    await page.locator('.guide').waitFor({state:'detached'}).catch(()=>{})
    await shoot(ui)
    // Park the pointer away from controls so no tooltip or hover state shows.
    await page.mouse.move(viewport.width/2,4)
    await page.waitForTimeout(250)
    const path=out+name+'.jpg'
    await page.screenshot({path,type:'jpeg',quality:84})
    if(errors.length)throw Error(name+': '+errors.join('; '))
    console.log('saved',path)
    await context.close()
  }
}finally{
  await browser.close()
  await server.close()
}
