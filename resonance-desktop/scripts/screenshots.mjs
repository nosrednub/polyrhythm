// Capture the README screenshots into docs/screenshots at the repository root.
// Usage: npm run screenshots                      (all shots)
//        npm run screenshots -- zen night-mode    (only the named shots)
// Desktop shots are 1440 × 900 at 2x; the phone shot is 390 × 844 at 2x with touch.
// A shot over 600 KB is re-taken at a lower JPEG quality.
// Starts a private Vite server and muted installed Chrome (or the Chromium binary at
// BROWSER_PATH, such as Playwright's headless shell), the same way tests/studio.browser.mjs does. Each shot gets a fresh browser context, so
// saved scenes and the guide state never leak between shots. Motion is real
// time, so frames differ slightly between runs, but scenes and settings match.
import {mkdir,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from './browser.mjs'
import {createServer} from 'vite'

const root=fileURLToPath(new URL('..',import.meta.url))
const out=fileURLToPath(new URL('../../docs/screenshots/',import.meta.url))
const desktop={width:1440,height:900}
// Phone portrait, emulated the way tests/mobile.browser.mjs does: touch, mobile, 2x.
const phone={width:390,height:844}
const phoneShots=new Set(['phone'])
// Shots served under the live site's address, so links in them read as they would there.
const publicUrl='https://nosrednub.com/resonance/'
const publicShots=new Set(['share'])
// Images over this size are re-taken at a lower JPEG quality.
const maxBytes=600*1024,shotBytes={mediant:400*1024,evensong:400*1024}
// The Randomize shot's seed, chosen for a legible scene.
const randomSeed=Number(process.env.RANDOM_SEED||123456)

// Wait until the Full alignment readout has at most this many seconds left, so a busy machine still
// reaches the moment.
const untilReturn=(ui,left)=>ui.page.waitForFunction(left=>{
  const label=[...document.querySelectorAll('small')].find(e=>e.textContent==='Full alignment')
  const m=/^(\d+):(\d+)$/.exec(label?.previousElementSibling?.textContent??'')
  return m&&+m[1]*60+ +m[2]<=left
},left,{timeout:120000})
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
  // Feel, the first tab: six dials and the mood chips, after the Tide mood.
  'feel':async ui=>{
    await ui.scene('Still Water')
    await ui.tab('Feel')
    await ui.click('Tide')
    await ui.speed('2×')
    await ui.play(10)
  },
  // Night mode sheet over a playing scene: presets, timer and picture options.
  'night-mode':async ui=>{
    await ui.scene('Low Tide')
    await ui.play(6)
    await ui.click('Night mode')
    await ui.page.getByRole('dialog',{name:'Night mode'}).waitFor()
    await ui.click('Wind down')
  },
  // Shuffle options, opened last because the panel closes on any click outside it.
  'shuffle-options':async ui=>{
    await ui.recall(2026,6)
    await ui.speed('2×')
    await ui.play(8)
    await ui.click('Shuffle options')
    await ui.page.getByRole('dialog',{name:'Shuffle options'}).waitFor()
  },
  // A Discovery v5 scene, recalled by number so the shot is the same every run:
  // three rotated copies of one wave, a third of the way through the cycle on
  // Orbits. 32× gets there; 1× for the last moment keeps the frame steady.
  'shuffle-v5':async ui=>{
    await ui.recall(76,5)
    const s=await ui.score()
    if(!/^Discovery 76 /.test(s.name)||s.discoveryVersion!==5)throw Error('Discovery 76 v5 was not recalled: '+s.name)
    await ui.click('Choose Orbits')
    await ui.tab('Music')
    await ui.speed('32×')
    await ui.play(15)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Share open over Discovery 1234 halfway through its cycle, its four bands
  // mirrored about the strike line. Served under the public address so the link reads as it would
  // on the live site; the clipboard is stubbed so the shot never touches it.
  'share':async ui=>{
    await ui.recall(1234,5)
    const s=await ui.score()
    if(!/^Discovery 1234 /.test(s.name)||s.discoveryVersion!==5)throw Error('Discovery 1234 v5 was not recalled: '+s.name)
    await ui.speed('32×')
    await ui.play(16.9)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
    await ui.click('Share')
    const link=ui.page.getByRole('textbox',{name:'Share link',exact:true})
    if(await link.inputValue()!==publicUrl+'?d=1234&v=5')throw Error('Unexpected share link '+await link.inputValue())
    await ui.page.getByText('Link copied').first().waitFor()
  },
  // Every key of a piano: Long Arc raised to 88 voices on the Orbits view, low notes inside.
  'voices-88':async ui=>{
    await ui.scene('Long Arc')
    await ui.click('Choose Orbits')
    await ui.tab('Rhythm')
    const voices=ui.page.locator('label').filter({has:ui.page.locator('[data-help="Orbital voices"]')}).locator('input[type=range]')
    await voices.fill('88')
    if((await ui.score()).count!==88)throw Error('88 voices were not set')
    await ui.speed('4×')
    await ui.play(10)
  },
  // Between the Words, a Conversation: rings that agree make a voice, each note a seed on the spiral.
  'between-the-words':async ui=>{
    await ui.scene('Between the Words')
    await ui.tab('Rhythm')
    await ui.speed('2×')
    await ui.play(24)
  },
  // Pendulum Garden, a Harmonograph: three pens on damped pendulums, half a drawing in.
  'pendulum-garden':async ui=>{
    await ui.scene('Pendulum Garden')
    await ui.tab('Visuals')
    await ui.speed('2×')
    await ui.play(22)
  },
  // Many Voices, One Breath on Spokes: 48 voices breathing in and out along their spokes.
  'spokes':async ui=>{
    await ui.scene('Many Voices, One Breath')
    await ui.tab('Visuals')
    await ui.speed('4×')
    await ui.play(12)
  },
  // The Layers panel in the scene rail: Discovery 14184's two layers, the front one selected
  // with its groups open, and the editor naming it.
  'layers-panel':async ui=>{
    await ui.recall(14184,6)
    const rows=ui.page.locator('.layerRows > li')
    if(await rows.count()!==2)throw Error('Discovery 14184 should show two layers')
    await rows.first().locator('.layerName').click()
    await rows.first().locator('.layerCaret').click()
    await ui.tab('Parts')
    await ui.speed('2×')
    await ui.play(10)
  },
  // Singing Sand on Plate just after the opening meeting: the sand on the lines of the patterns all fourteen voices struck.
  'singing-sand':async ui=>{
    await ui.scene('Singing Sand')
    await ui.tab('Visuals')
    await ui.play(1.5)
  },
  // Sunflower on Seeds late in its cycle: most of the head grown, the newest seeds glowing.
  // 32× gets there in about seven seconds; 1× for the last moment keeps the frame steady.
  'sunflower':async ui=>{
    await ui.scene('Sunflower')
    const s=await ui.score()
    if(s.view!=='Seeds')throw Error('Sunflower should open on Seeds')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(6.4)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Venus Rose on Orrery about 20 s before the reunion: the five-petal rose woven and four of the
  // five conjunctions of the pentagram joined. 32× gets there; 1× for the last moment keeps the
  // frame steady.
  'venus-rose':async ui=>{
    await ui.scene('Venus Rose')
    const s=await ui.score()
    if(s.view!=='Orrery')throw Error('Venus Rose should open on Orrery')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(5)
    await untilReturn(ui,22)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Mediant on Farey about two thirds of the way round, most of its circles lit.
  'mediant':async ui=>{
    await ui.scene('Mediant')
    await ui.tab('Visuals')
    await ui.speed('8×')
    await ui.play(13)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Evensong on Ringing about two thirds of the way round, the braid lit behind the hand.
  // The countdown runs in real time, 11 s a lap at 32×.
  'evensong':async ui=>{
    await ui.scene('Evensong')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(0)
    await untilReturn(ui,4)
    await ui.speed('1×')
    await ui.page.waitForTimeout(3000)
  },
  // Silk on Moiré a little over a third of the way through its four minutes: each neighbouring pair
  // of ring gratings has opened into a fan of soft rays, the fans crossing at the voices' angles.
  // 32× gets there; 1× for the last moment keeps the frame steady.
  'silk':async ui=>{
    await ui.scene('Silk')
    const s=await ui.score()
    if(s.view!=='Moiré')throw Error('Silk should open on Moiré')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(1)
    await untilReturn(ui,152)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Carom on Billiards partway round: four balls out on their tables, trails bent at the cushions.
  'carom':async ui=>{
    await ui.scene('Carom')
    const s=await ui.score()
    if(s.view!=='Billiards')throw Error('Carom should open on Billiards')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(.5)
    await untilReturn(ui,180)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  },
  // Mandala on Epicycles a few seconds before the reunion: nearly all of the eight-fold figure
  // drawn, older parts dimmer, the arms closing on the top. 32× gets there in about nine seconds.
  'mandala':async ui=>{
    await ui.scene('Mandala')
    const s=await ui.score()
    if(s.view!=='Epicycles')throw Error('Mandala should open on Epicycles')
    await ui.tab('Visuals')
    await ui.speed('32×')
    await ui.play(8.9)
    await ui.speed('1×')
    await ui.page.waitForTimeout(1200)
  },
  // A Discovery v7 shuffle, recalled by number: an Octaves scene on Spokes, which v6 never drew.
  'shuffle-v7':async ui=>{
    await ui.recall(1576,7)
    const s=await ui.score()
    if(!/^Discovery 1576 /.test(s.name)||s.discoveryVersion!==7||s.view!=='Spokes')throw Error('Discovery 1576 v7 on Spokes was not recalled: '+s.name)
    await ui.speed('2×')
    await ui.play(12)
  },
  // New scene: the first of its six steps in the editor panel, after choosing Pendulums.
  'new-scene':async ui=>{
    await ui.scene('Low Tide')
    await ui.play(4)
    await ui.click('New scene')
    const maker=ui.page.locator('aside .maker')
    await maker.first().waitFor()
    await maker.getByRole('button',{name:'Motion Pendulums',exact:true}).click()
    await ui.page.locator('section h1',{hasText:/Pendulums$/}).waitFor()
    await ui.settled()
    await ui.page.waitForTimeout(4000)
  },
  // The Sound designer in Music, open over Low Tide, with Brightness and Ring time turned.
  'sound-designer':async ui=>{
    await ui.scene('Low Tide')
    await ui.tab('Music')
    const box=ui.page.locator('.soundDesigner')
    await box.waitFor()
    await box.locator('summary').click()
    await ui.page.locator('.soundDesigner[open]').waitFor()
    await ui.settled()
    for(const [name,presses] of [['Brightness',4],['Ring time',3]]){
      const dial=ui.page.getByRole('slider',{name,exact:true})
      await dial.focus()
      for(let i=0;i<presses;i++)await dial.press('ArrowUp')
    }
    await box.evaluate(el=>el.scrollIntoView({block:'start'}))
    await ui.play(6)
  },
  // Every sound in this scene (Music): a row per voice group of Many Voices, One Breath, the Bass group's voices folded out.
  'sounds-overview':async ui=>{
    await ui.scene('Many Voices, One Breath')
    await ui.tab('Music')
    const overview=ui.page.locator('.soundsOverview')
    await overview.waitFor()
    await overview.locator('.soundVoices summary').first().click()
    await overview.evaluate(el=>el.scrollIntoView({block:'start'}))
    await ui.speed('2×')
    await ui.play(8)
  },
  // ▶ beside Instrument in Music: the sounds by family; moving through the list plays each one.
  'listen':async ui=>{
    await ui.scene('Still Water')
    await ui.tab('Music')
    await ui.play(6)
    await ui.page.getByRole('button',{name:'Listen and choose · Instrument',exact:true}).click()
    await ui.page.getByRole('listbox').first().waitFor()
  },
  // Randomize: a random scene opened from its link, so the shot is the same every run.
  'randomize':async ui=>{
    await ui.page.goto(ui.local+'?r='+randomSeed+'&rv=1')
    await ui.page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0]?.name?.startsWith('Random #'+n),randomSeed)
    await ui.tab('Mix')
    await ui.play(10)
  },
  // Phone portrait: the stage above the dock, with the Feel panel open.
  'phone':async ui=>{
    await ui.dock('Scene')
    await ui.scene('Low Tide')
    await ui.dock('Scene')
    await ui.play(6)
    await ui.dock('Feel')
    await ui.page.waitForTimeout(800)
  },
}

const only=process.argv.slice(2)
for(const name of only)if(!shots[name])throw Error('Unknown shot '+name+'. Choose from '+Object.keys(shots).join(', '))

const server=await createServer({root,configFile:fileURLToPath(new URL('../vite.config.ts',import.meta.url)),
  server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await launchBrowser(['--autoplay-policy=no-user-gesture-required'])
await mkdir(out,{recursive:true})
try{
  for(const [name,shoot] of Object.entries(shots)){
    if(only.length&&!only.includes(name))continue
    const mobile=phoneShots.has(name),viewport=mobile?phone:desktop
    const context=await browser.newContext({viewport,deviceScaleFactor:2,...mobile?{hasTouch:true,isMobile:true}:{}})
    const local=server.resolvedUrls.local[0]
    if(publicShots.has(name)){
      await context.route(publicUrl.replace(/\/resonance\/$/,'/**'),async route=>{
        const url=new URL(route.request().url())
        const response=await route.fetch({url:new URL(url.pathname.replace(/^\/resonance\//,'/')+url.search,local).href})
        await route.fulfill({response})
      })
      await context.addInitScript(()=>{if(navigator.clipboard)navigator.clipboard.writeText=async()=>{}})
    }
    // Detail Full: Auto may draw less on a slow machine (visualizers/detail.ts), which a document shot should not show.
    await context.addInitScript(()=>localStorage.setItem('resonance.detail.v1','Full'))
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.setDefaultTimeout(5000)
    await page.goto(publicShots.has(name)?publicUrl:local)
    const button=label=>page.getByRole('button',{name:label,exact:true})
    const ui={
      page,
      click:label=>mobile?button(label).tap():button(label).click(),
      // Phones show one panel at a time from the dock; tapping the open one closes it.
      dock:label=>page.getByRole('toolbar',{name:'Panels'}).getByRole('button',{name:label,exact:true}).tap(),
      tab:label=>page.locator('nav[aria-label="Editing tools"]').getByRole('button',{name:label,exact:true}).click(),
      scene:label=>page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label}),
      speed:label=>page.getByRole('combobox',{name:'Speed',exact:true}).selectOption({label}),
      score:()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]),
      local,
      // Panels that load on first use show a placeholder until they arrive.
      settled:()=>page.waitForFunction(()=>!document.querySelector('[data-loading]')),
      // Library → Discovery number → Version → Recall discovery.
      async recall(number,version){
        const library=page.locator('.library summary')
        await library.click()
        await page.locator('.library input[type=number]').fill(String(number))
        await page.getByRole('combobox',{name:'Discovery version',exact:true}).selectOption(String(version))
        await button('Recall discovery').click()
        await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0]?.name?.startsWith('Discovery '+n+' '),number)
        if(await page.locator('.library details').evaluate(d=>d.open))await library.click()
      },
      async play(seconds){
        await (mobile?button('Play').tap():button('Play').click())
        await button('Pause').waitFor()
        await page.waitForTimeout(seconds*1000)
      },
    }
    await (mobile?button('Skip').tap():button('Skip').click())
    await page.locator('.guide').waitFor({state:'detached'}).catch(()=>{})
    await shoot(ui)
    // Park the pointer away from controls so no tooltip or hover state shows.
    if(!mobile)await page.mouse.move(viewport.width/2,4)
    await page.waitForTimeout(250)
    const path=out+name+'.jpg'
    let quality=84,size=0
    for(;;quality-=8){
      await page.screenshot({path,type:'jpeg',quality})
      size=(await stat(path)).size
      if(size<=(shotBytes[name]??maxBytes)||quality<=52)break
    }
    if(errors.length)throw Error(name+': '+errors.join('; '))
    console.log('saved',path,Math.round(size/1024)+' KB','quality',quality)
    await context.close()
  }
}finally{
  await browser.close()
  await server.close()
}
