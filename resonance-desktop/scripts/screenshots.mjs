// Capture the manual's pictures into docs/screenshots at the repository root (README.md and docs/guide use them).
// Usage: npm run screenshots                       (all shots)
//        npm run screenshots -- zen night-mode     (only the named shots)
//        npm run screenshots -- view-              (every shot whose name starts with view-)
// A shot is the whole studio (1440 × 900), or one part of it named by `clip`: the stage, a panel or a dialog.
// Names starting phone are a phone, 390 × 844 with touch. Every file is a JPEG under maxBytes: a bigger one is
// re-taken at a lower quality. tests/manual.test.mjs fails on a picture no page uses.
// Starts a private Vite server and the muted browser of scripts/browser.mjs, the same way the browser suites do.
// Each shot gets a fresh browser context, so saved scenes and the guide state never leak between shots. Motion is
// real time, so frames differ slightly between runs, but scenes and settings match.
import {mkdir,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from './browser.mjs'
import {createServer} from 'vite'

const root=fileURLToPath(new URL('..',import.meta.url))
const out=fileURLToPath(new URL('../../docs/screenshots/',import.meta.url))
const desktop={width:1440,height:900},phone={width:390,height:844}
// Shots served under the live site's address, so links in them read as they would there.
const publicUrl='https://nosrednub.com/resonance/',publicShots=new Set(['share'])
const maxBytes=195*1024
// The Randomize shot's seed, chosen for a legible scene.
const randomSeed=Number(process.env.RANDOM_SEED||123456)
// Parts of the studio a shot can be clipped to.
const stage='.artboard',editor='aside[aria-label="Editor"]',rail='.sceneRail'

// Wait until the Full alignment readout has at most this many seconds left, so a busy machine still
// reaches the moment.
const untilReturn=(ui,left)=>ui.page.waitForFunction(left=>{
  const label=[...document.querySelectorAll('small')].find(e=>e.textContent==='Full alignment')
  const m=/^(\d+):(\d+)$/.exec(label?.parentElement.querySelector('span')?.textContent??'')
  return m&&+m[1]*60+ +m[2]<=left
},left,{timeout:120000})
// The stage of a scene after a while at a speed. With `left`, once that many seconds remain before the full alignment.
const view=(scene,speed,seconds,{left,view:look,then}={})=>({clip:stage,async go(ui){
  await ui.scene(scene)
  if(look)await ui.click('Choose '+look)
  if(then)await then(ui)
  await ui.speed(speed)
  await ui.play(seconds)
  if(left!==undefined)await untilReturn(ui,left)
  if(left!==undefined||speed==='32×'){
    await ui.speed('1×')
    await ui.page.waitForTimeout(1500)
  }
}})
// One editor tab of a scene, scrolled to a section or a named control.
const panel=(scene,tab,{to,then,seconds=3,folds}={})=>({clip:editor,folds,async go(ui){
  await ui.scene(scene)
  await ui.tab(tab)
  if(then)await then(ui)
  await ui.play(seconds)
  if(to)await ui.top(to)
}})
const shots={
  // The whole studio, Star over Bethlehem playing: the picture on the front page.
  'studio':async ui=>{
    await ui.scene('Star over Bethlehem')
    await ui.tab('Feel')
    await ui.play(28)
  },
  // The parts of the window, with a calm scene.
  'window':async ui=>{
    await ui.scene('Low Tide')
    await ui.tab('Feel')
    await ui.play(7)
  },
  // Find a tool with a search typed.
  'find-a-tool':{clip:{x:0,y:0,width:900,height:420},async go(ui){
    await ui.scene('Low Tide')
    await ui.play(3)
    await ui.page.keyboard.press('/')
    await ui.page.keyboard.type('bass')
    await ui.page.locator('.results').first().waitFor()
  }},
  'about-scene':{clip:'.story',async go(ui){
    await ui.scene('Three Choirs')
    await ui.play(4)
    await ui.click('About this scene')
    await ui.page.getByRole('dialog',{name:'About this scene'}).waitFor()
  }},
  // The left side: Open a scene, Save this scene, Library, Layers and the shapes.
  'open-a-scene':{clip:rail,go:async ui=>{await ui.scene('Low Tide');await ui.play(2)}},
  // Wider than the rail: the Library opens over the stage.
  'library':{clip:{x:0,y:50,width:370,height:800},async go(ui){
    await ui.recall(1234,8)
    await ui.recall(2026,8)
    await ui.page.locator('.library summary').first().click()
  }},
  'shuffle':async ui=>{
    await ui.recall(1234,8)
    await ui.tab('Feel')
    await ui.speed('2×')
    await ui.play(14)
  },
  // Shuffle options, opened last because the panel closes on any click outside it.
  'shuffle-options':{clip:'.shufflePanel',async go(ui){
    await ui.recall(2026,8)
    await ui.play(3)
    await ui.click('Shuffle options')
    await ui.page.getByRole('dialog',{name:'Shuffle options'}).waitFor()
  }},
  // A random scene opened from its link, so the shot is the same every run.
  'randomize':{clip:stage,async go(ui){
    await ui.page.goto(ui.local+'?r='+randomSeed+'&rv=2')
    await ui.page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0]?.name?.startsWith('Random #'+n),randomSeed)
    await ui.play(12)
  }},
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
  'feel':panel('Still Water','Feel',{then:ui=>ui.click('Tide')}),

  // Scenes named on the library page. Silent Night is also Snowfall, on the page about pieces.
  'scene-three-choirs':view('Three Choirs','2×',14),
  'scene-daybreak':view('Daybreak','4×',35),
  'scene-star-over-bethlehem':view('Star over Bethlehem','2×',26),
  'scene-silent-night':view('Silent Night','4×',35),
  'scene-greensleeves':view('Greensleeves','8×',25),
  'scene-bleak-midwinter':view('In the Bleak Midwinter','1×',6),
  'scene-veni-emmanuel':view('Veni Emmanuel','4×',14),
  'scene-shchedryk':view('Shchedryk','2×',9),
  'scene-fountain':view('Fountain','2×',14),
  'scene-slow-parting':view('Slow Parting','4×',12),
  'scene-moonlight':view('Beethoven · Moonlight Sonata: first movement','2×',40),
  'scene-waltz':view('Chopin · Waltz in A minor, B. 150','2×',30),

  // One picture a view, each on the scene that suits it.
  'view-orbits':view('Celestial Clockwork','1×',7),
  'view-pendulums':view('Low Tide','1×',7),
  'view-strings':view('Tidal Loom','2×',11),
  'view-ripples':view('Long Arc','4×',12,{view:'Ripples'}),
  'view-lissajous':view('Long Arc','4×',9),
  'view-cascade':view('First Rain','2×',10),
  'view-spokes':view('Many Voices, One Breath','4×',12),
  'view-plate':view('Singing Sand','1×',1.5),
  'view-seeds':view('Sunflower','32×',6.4),
  'view-epicycles':view('Mandala','32×',8.9),
  'view-orrery':view('Venus Rose','32×',5,{left:22}),
  'view-moire':view('Silk','32×',1,{left:152}),
  'view-billiards':view('Carom','32×',.5,{left:180}),
  'view-farey':view('Mediant','8×',13),
  'view-ringing':view('Evensong','32×',0,{left:8}),
  'view-polygon':view('Sixfold','2×',8),
  'view-square':view('Cloister','2×',20),
  'view-conversation':view('Between the Words','2×',24),
  'view-harmonograph':view('Pendulum Garden','2×',22),

  'rhythm':panel('Low Tide','Rhythm'),
  'strike-points':panel('Long Arc','Rhythm',{to:'Strike points'}),
  'unfold':panel('Tidal Loom','Rhythm',{async then(ui){await ui.select('Unfold','Grow and settle')},to:'Over time'}),
  'groups-rhythm':panel('Sixfold','Rhythm',{folds:['More rhythm']}),
  // 88 voices, the whole keyboard, low notes inside.
  'voices-88':view('Long Arc','4×',10,{view:'Orbits',async then(ui){
    await ui.tab('Rhythm')
    await ui.page.locator('label').filter({has:ui.page.locator('[data-help="Orbital voices"]')}).locator('input[type=range]').fill('88')
    if((await ui.score()).count!==88)throw Error('88 voices were not set')
  }}),

  'key-and-pitch':{clip:'.keyPanel',async go(ui){
    await ui.scene('Low Tide')
    await ui.play(3)
    await ui.page.locator('.keyButton').click()
    await ui.page.getByRole('dialog',{name:'Key and pitch'}).waitFor()
  }},
  'progression':panel('Still Water','Music',{seconds:6,async then(ui){
    const writer=ui.page.locator('summary').filter({hasText:'Write progression'})
    await writer.click()
    await ui.page.getByRole('combobox',{name:'Examples',exact:true}).selectOption({label:'Open air · Dm(add9)–B♭maj7–Fadd9–Csus4'})
    await ui.click('Apply progression')
  },to:'Write progression'}),

  // ▶ beside Instrument in Music: the sounds by family; moving through the list plays each one.
  'listen':{clip:{x:900,y:100,width:540,height:760},async go(ui){
    await ui.scene('Still Water')
    await ui.tab('Music')
    await ui.play(4)
    await ui.page.getByRole('button',{name:'Listen and choose · Instrument',exact:true}).click()
    await ui.page.getByRole('listbox').first().waitFor()
  }},
  'all-sounds':panel('Many Voices, One Breath','Music',{folds:['All sounds'],to:'All sounds'}),
  'sound-designer':{clip:editor,async go(ui){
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
    await ui.play(3)
    await box.evaluate(el=>el.scrollIntoView({block:'start'}))
  }},

  'mix':panel('Long Arc','Mix',{then:ui=>ui.click('Clear notes')}),
  'headphones':panel('Long Arc','Mix',{async then(ui){await ui.click('Headphones')},to:'Headphones'}),

  'look':panel('Low Tide','Visuals',{to:'Movement'}),
  'motion':view('Venus Rose','8×',9,{async then(ui){await ui.tab('Visuals');await ui.select('Motion','Turn');await ui.select('Backdrop','Chord light')}}),
  'zen':async ui=>{
    await ui.scene('Quiet Symmetry')
    await ui.speed('4×')
    await ui.play(8)
    await ui.click('Zen')
    await ui.page.getByRole('button',{name:'Exit Zen'}).waitFor()
    await ui.page.waitForTimeout(1500)
  },

  // Discovery 14184's two layers, the front one picked with its groups open.
  'layers':{clip:rail,go:async ui=>{await twoLayers(ui);await ui.play(3)}},
  'edit-shapes':async ui=>{
    await twoLayers(ui)
    await ui.play(5)
    await ui.page.locator('.layersPanel').getByRole('button',{name:'Edit shapes'}).click()
    await ui.page.waitForTimeout(1500)
  },

  'piece-lake':view('Ground in G Minor','2×',30),
  'piece-wheel':view('Broken Chords in C','2×',20,{async then(ui){await ui.tab('Visuals');await ui.select('Piece view','Score wheel')}}),
  'pieces':panel('Ground in G Minor','Rhythm'),

  // Not connected, so no device name of this computer can show.
  'midi':panel('Low Tide','Mix',{async then(ui){await ui.page.locator('summary').filter({hasText:'DAW setup'}).click()},to:'MIDI'}),

  'night-mode':{clip:'[role=dialog][aria-label="Night mode"]',async go(ui){
    await ui.scene('Low Tide')
    await ui.play(4)
    await ui.click('Night mode')
    await ui.page.getByRole('dialog',{name:'Night mode'}).waitFor()
    await ui.click('Wind down')
  }},

  // Served under the public address so the link reads as it would on the live site; the clipboard is
  // stubbed so the shot never touches it.
  'share':{clip:'.sharePanel',async go(ui){
    await ui.recall(1234,8)
    await ui.play(4)
    await ui.click('Share')
    const link=ui.page.getByRole('textbox',{name:'Share link',exact:true})
    if(await link.inputValue()!==publicUrl+'?d=1234&v=8')throw Error('Unexpected share link '+await link.inputValue())
    await ui.page.getByText('Link copied').first().waitFor()
  }},
  'record':{clip:'.recorder .panel',async go(ui){
    await ui.scene('Low Tide')
    await ui.page.locator('[data-tool="Record"]').click()
    await ui.page.getByText('Studio capture').waitFor()
  }},

  // Phone portrait.
  'phone-stage':async ui=>{await ui.phoneScene('Low Tide');await ui.play(6)},
  'phone-feel':async ui=>{await ui.phoneScene('Low Tide');await ui.play(6);await ui.dock('Feel');await ui.page.waitForTimeout(800)},
  'phone-scene':async ui=>{await ui.phoneScene('Three Choirs');await ui.play(5);await ui.dock('Scene');await ui.page.waitForTimeout(800)},
  'phone-tools':async ui=>{await ui.phoneScene('Low Tide');await ui.play(6);await ui.click('More tools');await ui.page.waitForTimeout(500)},
}
async function twoLayers(ui){
  await ui.recall(14184,6)
  const rows=ui.page.locator('.layerRows > li')
  if(await rows.count()!==2)throw Error('Discovery 14184 should show two layers')
  await rows.first().locator('.layerName').click()
  await rows.first().locator('.layerCaret').click()
}

const asked=process.argv.slice(2),wanted=name=>!asked.length||asked.some(a=>a===name||a.endsWith('-')&&name.startsWith(a))
for(const a of asked)if(!Object.keys(shots).some(name=>a===name||a.endsWith('-')&&name.startsWith(a)))
  throw Error('Unknown shot '+a+'. Choose from '+Object.keys(shots).join(', '))

const server=await createServer({root,configFile:fileURLToPath(new URL('../vite.config.ts',import.meta.url)),
  server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await launchBrowser(['--autoplay-policy=no-user-gesture-required'])
await mkdir(out,{recursive:true})
try{
  const failed=[]
  for(const [name,shot] of Object.entries(shots)){
    if(!wanted(name))continue
    const {go,clip,folds=[]}=typeof shot==='function'?{go:shot}:shot
    const mobile=name.startsWith('phone'),viewport=mobile?phone:desktop,scale=clip===stage?1.25:clip||mobile?1.6:1
    const context=await browser.newContext({viewport,deviceScaleFactor:scale,...mobile?{hasTouch:true,isMobile:true}:{}})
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
    await context.addInitScript(folds=>{localStorage.setItem('resonance.detail.v1','Full');localStorage.setItem('resonance.folds.v1',JSON.stringify(folds))},folds)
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
      // A menu of the editor by its Help name.
      select:(name,value)=>page.locator('aside label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('select').selectOption(value),
      // Bring a section, fold or control of the editor to the top of its panel.
      top:async name=>{
        const at=page.locator('aside [data-section="'+name+'"]').or(page.locator('aside summary').filter({hasText:name})).or(page.locator('aside').getByRole('button',{name,exact:true})).first()
        await at.evaluate(el=>el.scrollIntoView({block:'start'}))
      },
      phoneScene:async label=>{await ui.dock('Scene');await ui.scene(label);await ui.dock('Scene')},
      local,
      // Panels that load on first use show a placeholder until they arrive.
      settled:()=>page.waitForFunction(()=>!document.querySelector('[data-loading]')),
      // Library → Open discovery # → Version → Open.
      async recall(number,version){
        const library=page.locator('.library summary')
        await library.click()
        await page.locator('.library input[aria-label="Open discovery number"]').fill(String(number))
        await page.getByRole('combobox',{name:'Discovery version',exact:true}).selectOption(String(version))
        await button('Open').click()
        await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0]?.name?.startsWith('Discovery '+n+' '),number)
        if(await page.locator('.library details').evaluate(d=>d.open))await library.click()
      },
      async play(seconds){
        await (mobile?button('Play').tap():button('Play').click())
        await button('Pause').waitFor()
        await page.waitForTimeout(seconds*1000)
      },
    }
    try{
      await (mobile?button('Skip').tap():button('Skip').click())
      await page.locator('.guide').waitFor({state:'detached'}).catch(()=>{})
      await go(ui)
      // Park the pointer away from controls so no tooltip or hover state shows.
      if(!mobile)await page.mouse.move(viewport.width/2,4)
      await page.waitForTimeout(250)
      const path=out+name+'.jpg'
      let quality=82,size=0
      for(;;quality-=8){
        await (typeof clip==='string'?page.locator(clip).first().screenshot({path,type:'jpeg',quality}):page.screenshot({path,type:'jpeg',quality,clip}))
        size=(await stat(path)).size
        if(size<=maxBytes||quality<=44)break
      }
      if(errors.length)throw Error(name+': '+errors.join('; '))
      console.log('saved',path,Math.round(size/1024)+' KB','quality',quality)
    // One shot that fails leaves the others to finish.
    }catch(e){failed.push(name+': '+e.message);console.error('failed',name,e.message)}
    await context.close()
  }
  if(failed.length)throw Error(failed.length+' shots failed: '+failed.join('; '))
}finally{
  await browser.close()
  await server.close()
}
