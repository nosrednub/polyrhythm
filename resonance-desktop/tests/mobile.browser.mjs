// The studio on phones and tablets: Chrome device emulation with touch, isolated
// storage and muted output. Drags use real touch events through the DevTools
// protocol, so touch-action and pointer capture are exercised, not mouse events.
import {before,after} from 'node:test'
import {test} from './shard.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {launchBrowser} from '../scripts/browser.mjs'
import {createServer,build,preview} from 'vite'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {fresh,alignClock,alignMarks,stepAlignment} from '../src/engine/rhythm.ts'
import {latestVersion} from '../src/engine/share.ts'
import {sweepFinder,documentedDisabled,findNote} from './feature-registry.mjs'
import {stress} from './stress.mjs'
import {folded,openFolds} from './folds.mjs'
let server,browser
before(async()=>{
  server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  await server.listen()
  browser=await launchBrowser()
})
// Every test closes its contexts: none may be left holding a renderer.
after(async()=>{const open=browser?.contexts().length??0;await browser?.close();await server?.close();assert.equal(open,0,'browser contexts left open')})

const devices={phone:[390,844],landscape:[844,390],tablet:[820,1180]}
async function studio(t,device='phone',scene='Sixfold',userAgent,init){
  const [width,height]=devices[device]
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2,userAgent})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // A renderer crash (out of memory, say) is named as one, not left as a timeout.
  page.on('crash',()=>errors.push('renderer crashed'))
  page.setDefaultTimeout(15000)
  t.after(async()=>{
    const end=await touchState(page).catch(()=>undefined)
    if(end?.changes.length)t.diagnostic('touch emulation dropped and was restored · '+end.changes)
    if(end&&!end.touch)errors.push('touch emulation dropped during the test · '+JSON.stringify(end))
    await context.close();assert.deepEqual(errors,[])
  })
  await openFolds(page)
  if(init)await page.addInitScript(init)
  await page.exposeFunction('touchLost',()=>holdTouch(context,page).catch(()=>{}))
  await page.addInitScript(watchPointer)
  await stress(page)
  await page.goto(server.resolvedUrls.local[0])
  const start=await touchState(page)
  assert.ok(start.touch,'touch emulation missing at load · '+JSON.stringify(start))
  const cdp=await context.newCDPSession(page)
  const button=name=>page.getByRole('button',{name,exact:true})
  const tap=name=>button(name).tap()
  const score=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  async function drag(locator,dx,dy,steps=8){
    const box=await locator.boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    await touch('touchStart',x,y)
    for(let i=1;i<=steps;i++)await touch('touchMove',x+dx*i/steps,y+dy*i/steps)
    await touch('touchEnd')
  }
  async function poke(x,y){await touch('touchStart',x,y);await touch('touchEnd')}
  // The dock opens one panel; tapping the open one again closes it.
  async function panel(name){
    if(await button(name).getAttribute('aria-pressed')!=='true')await tap(name)
  }
  async function preset(label){
    await panel('Scene')
    await page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label})
  }
  await tap('Skip')
  await preset(scene)
  return {page,button,tap,score,drag,poke,touch,panel,preset}
}
// Each studio is a touch device: (pointer:coarse) and (hover:none) hold from load to the end of
// the test. Page script cannot change emulation, so a failed check or audit says whether the
// browser's emulation (with when it changed and the last taps) or the touch stylesheet went missing.
// Browsers running side by side lose it in the same instant now and then, so the cause is the Mac
// (an input device connecting or waking), not the app: holdTouch switches it back on.
function watchPointer(){
  const log=window.pointerLog=[]
  for(const q of ['(pointer:coarse)','(hover:none)'])matchMedia(q).addEventListener('change',e=>{log.push(q+' '+e.matches+' @'+Math.round(e.timeStamp));if(!e.matches)window.touchLost()})
}
const isTouch=()=>matchMedia('(pointer:coarse)').matches&&matchMedia('(hover:none)').matches
// A new DevTools session each time: one that already asked for touch would not ask again.
async function holdTouch(context,page){
  if(await page.evaluate(isTouch))return
  const cdp=await context.newCDPSession(page),set=enabled=>cdp.send('Emulation.setTouchEmulationEnabled',{enabled})
  await set(true)
  if(!await page.evaluate(isTouch)){await set(false);await set(true)}
}
const touchState=page=>page.evaluate(()=>{
  const coarse=matchMedia('(pointer:coarse)').matches,hover=matchMedia('(hover:none)').matches
  let rules=0
  for(const sheet of document.styleSheets)try{for(const r of sheet.cssRules)if(r.media?.mediaText.includes('pointer: coarse'))rules++}catch{/* cross-origin */}
  return {touch:coarse&&hover,coarse,hover,touchPoints:navigator.maxTouchPoints,touchRules:rules,sheets:document.styleSheets.length,changes:window.pointerLog,taps:window.taps?.slice(-8)}
})
// Every visible control is at least 44 px, inputs use 16 px text, and nothing scrolls sideways.
async function audit(page,where){
  await page.waitForFunction(isTouch).catch(()=>{}) // the failure below says what is missing
  const problems=await page.evaluate(()=>{
    const bad=[]
    if(document.scrollingElement.scrollWidth>innerWidth)bad.push('page scrolls sideways '+document.scrollingElement.scrollWidth)
    for(const el of document.querySelectorAll('button,select,summary,input:not([type=hidden]):not([type=file]),[role=slider]')){
      if(!el.getClientRects().length||el.closest('[hidden],.handles'))continue
      // Layout size, not the brief press-scale of a tapped button.
      const r={width:el.offsetWidth??el.getBoundingClientRect().width,height:el.offsetHeight??el.getBoundingClientRect().height},name=el.getAttribute('aria-label')||el.textContent.trim().slice(0,24)||el.tagName
      if(el.matches('.rail button')){
        const before=getComputedStyle(el,'::before')
        if(parseFloat(before.top)>-14)bad.push('small diamond hit area '+name)
        continue
      }
      if(r.height<43.5)bad.push('short '+name+' '+Math.round(r.height))
      if(el.matches('button')&&r.width<43.5)bad.push('narrow '+name+' '+Math.round(r.width))
      if(el.matches('input:not([type=range]),select,textarea')&&parseFloat(getComputedStyle(el).fontSize)<16)bad.push('small text '+name)
    }
    for(const el of document.querySelectorAll('.hint')){
      if(!el.getClientRects().length)continue
      const after=getComputedStyle(el,'::after'),r=el.getBoundingClientRect()
      if(r.width-2*parseFloat(after.left)<43.5)bad.push('small help target '+el.dataset.help)
    }
    return bad
  })
  assert.deepEqual(problems,[],problems.length?where+' · '+JSON.stringify(await touchState(page)):where)
}
async function transportVisible(page,where){
  for(const name of ['Play','Restart']){
    const box=await page.getByRole('button',{name,exact:true}).boundingBox()
    const size=page.viewportSize()
    assert.ok(box&&box.y>=0&&box.y+box.height<=size.height&&box.x>=0&&box.x+box.width<=size.width,name+' hidden · '+where)
  }
}
// Each named control is shown in the open panel, can be scrolled to and is not covered.
async function reachable(page,names,where){
  // Some editors load on first use.
  await page.waitForFunction(()=>!document.querySelector('aside [data-loading]'))
  const missing=await page.locator('aside').evaluate((aside,names)=>{
    for(const d of aside.querySelectorAll('details:not(.library details)'))d.open=true
    const out=[]
    for(const name of names){
      const help=aside.querySelector('[data-help="'+name+'"]')
      const block=help?.closest('label,.dial')
      const control=block?.querySelector('input,select,[role=slider]')
      if(!control||!control.getClientRects().length){out.push(name);continue}
      control.scrollIntoView({block:'center'})
      const r=control.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      if(!hit||!(control===hit||control.contains(hit)||hit.contains(control)&&hit.closest('label,.dial')===block))out.push(name+' covered')
    }
    return out
  },names)
  assert.deepEqual(missing,[],where)
}

const instruments=['Transpose','Tuning','Chord swell','Key','Base octave','Scale','Instrument','Second voice','Bass instrument','Pad instrument','Bass octave','Blend','Attack','Release']
const mix=['Struck notes','Ambience','Effects','Ducking','Recovery','Air','Bass root','Chord pad','Reverb','Delay','Feedback','Echo time','Wet filter','Chorus','Chorus rate','Reflections','Room size','Shimmer','Master volume']
const visual=['Palette','Star field','Trail','Bloom','Links','Cue lead','Bass currents','Pass time','Detail','Pitch layout']
const feel=['Pace','Density','Feel depth','Space','Warmth','Drift']
for(const device of Object.keys(devices))
test(device+': every editor and the desktop control inventory are reachable by touch',async t=>{
  const {page,tap,panel,preset,button}=await studio(t,device,'Still Water')
  async function tools(tab,expected){
    await panel(tab)
    assert.equal(await button(tab).getAttribute('aria-pressed'),'true')
    await reachable(page,expected,device+' '+tab)
    await transportVisible(page,device+' '+tab)
    await audit(page,device+' '+tab)
  }
  await tools('Feel',feel)
  await tools('Rhythm',['Turns pattern','Orbital voices','Note trigger','Cycle length','Duration in seconds','Target base speed','Quantize to beat','Swing','Chaos'])
  await tools('Music',[...instruments,'Melodic motion','Melody shape','Change chord'])
  await tools('Mix',mix)
  await tools('Visuals',[...visual,'View','Orbit path','Orbit flattening'])
  await preset('Long Arc')
  await audit(page,device+' Scene')
  await transportVisible(page,device+' Scene')
  await tools('Parts',['Voice name','Part instrument','Role','Volume','Stereo pan','Scale degree index','Start phase','Turns per cycle','Speed ratio','Fine drift','Shift','Humanize','Pattern length','Pitch shift','Probability','Velocity','Gate'])
  await preset('Sixfold')
  await tools('Feel',feel)
  await tools('Rhythm',['Groups','Copies','Notes','Lap seconds','Note order','Copies part','Note drift','Group drift','Spacing'])
  await tools('Parts',['Group part','Part instrument','Volume','Stereo pan'])
  await tools('Music',[...instruments,'Advance by','Chord sound','Group','Copy','Note','Strike pitch'])
  await tools('Visuals',[...visual,'Path','Travel','Sides','Twist'])
  await tap('3D')
  await tools('Visuals',['Camera tilt','Camera turn','Zoom','3D depth'])
  // Enlarge, shrink and close the panel; the transport stays put.
  await tap('Enlarge panel')
  await transportVisible(page,device+' enlarged')
  await audit(page,device+' enlarged')
  await tap('Shrink panel')
  await tap('Close panel')
  assert.equal(await page.locator('aside').isVisible(),false)
  await tap('Mix');await tap('Mix')
  assert.equal(await page.locator('aside').isVisible(),false)
  await transportVisible(page,device+' closed')
  // The header tools and the recorder panel fit the screen.
  await tap('More tools')
  for(const name of ['Guide','Shuffle','Clean output','Zen'])assert.ok(await button(name).isVisible(),name)
  await tap('● Record')
  const box=await page.locator('.recorder .panel').boundingBox(),size=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=size.width,'recorder panel fits')
  await audit(page,device+' recorder')
  await tap('Close recorder')
})
test('touch emulation lost during a test comes back, and the touch layout with it',async t=>{
  const {page}=await studio(t)
  const cdp=await page.context().newCDPSession(page)
  for(const enabled of [true,false])await cdp.send('Emulation.setTouchEmulationEnabled',{enabled})
  await page.waitForFunction(()=>window.pointerLog.some(x=>x.includes('false')))
  await audit(page,'touch restored')
})
test("a tap on a shape picks it on a phone, and the sheet's top bar names it whole",async t=>{
  const {page,panel}=await studio(t)
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 14184'))
  await panel('Rhythm')
  const name=page.locator('.sheetBar .shapeCrumb'),b=await page.locator('.artboard canvas').boundingBox(),R=Math.min(b.width,b.height)*.436
  assert.equal(await name.innerText(),'Main')
  await page.touchscreen.tap(b.x+b.width/2+.5*R,b.y+b.height/2+.2*R)
  await name.filter({hasText:'Halo'}).waitFor()
  assert.ok(await name.evaluate(el=>el.scrollWidth<=el.clientWidth),'the name is not cut')
  // The panel stays open on the pendulum's own Rhythm.
  await page.locator('.inspector').getByText('Lap seconds').waitFor()
  await audit(page,'picked on the stage')
})
test('picking a view on a phone offers its own rhythm on the stage',async t=>{
  const {page,tap,score}=await studio(t,'phone','Still Water')
  await page.getByRole('button',{name:'Choose Pendulums',exact:true}).tap()
  const chip=page.locator('.viewOffer'),play=chip.getByRole('button',{name:"Play this view's rhythm"})
  await play.waitFor()
  // Whole on the stage, above the panel and clear of its edges.
  const at=await chip.boundingBox(),stage=await page.locator('.artboard').boundingBox()
  assert.ok(at.x>=stage.x&&at.x+at.width<=stage.x+stage.width&&at.y>=stage.y&&at.y+at.height<=stage.y+stage.height,JSON.stringify([at,stage]))
  await audit(page,'offer')
  await play.tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].trigger==='View')
  await chip.getByRole('button',{name:'Back to Play point'}).tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].trigger==='Top')
  assert.equal((await score()).view,'Pendulums')
  await tap('Hide this offer')
  assert.equal(await chip.count(),0)
})
test('phone: Classical piano is a group of the Scene menu, and a piece opens and plays from it',async t=>{
  const {page,tap,button,preset,panel}=await studio(t,'phone','Prism')
  await panel('Scene')
  const group=page.getByRole('combobox',{name:'Preset',exact:true}).locator('optgroup[label="Classical piano"]')
  await group.waitFor({state:'attached'})
  assert.equal(await group.locator('option').count(),16)
  await preset('Chopin · Waltz in A minor, B. 150')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Waltz in A minor, B. 150')
  await tap('Play')
  await button('Pause').waitFor()
  await audit(page,'phone classical scene')
})
test('phone: Pitch layout and Melody shape are reachable and saved',async t=>{
  const {page,panel,preset,score}=await studio(t,'phone','Prism')
  const field=name=>page.locator('label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('select')
  await panel('Visuals')
  await field('Pitch layout').scrollIntoViewIfNeeded()
  assert.equal(await field('Pitch layout').inputValue(),'Low inside')
  await field('Pitch layout').selectOption('Speed order')
  assert.equal((await score()).pitchLayout,'Speed order')
  await field('Pitch layout').selectOption('High inside')
  assert.equal((await score()).pitchLayout,'High inside')
  await audit(page,'phone pitch layout')
  await panel('Music')
  await field('Melody shape').scrollIntoViewIfNeeded()
  await field('Melody shape').selectOption('Pentatonic')
  assert.equal((await score()).melodyShape,'Pentatonic')
  assert.ok(await page.getByText('Melodic motion moves all voices together',{exact:false}).isVisible())
  await audit(page,'phone melody shape')
  await preset('Sixfold')
  await panel('Visuals')
  await field('Pitch layout').selectOption('Voice order')
  assert.equal((await score()).pitchLayout,'Voice order')
})
test("phone: a tab's sections are one line each, and Jump to opens one and folds the others",async t=>{
  const {page,panel,button}=await studio(t,'phone','Low Tide',undefined,folded)
  const open=()=>page.locator('.inspector .fold[open]>summary>span').allInnerTexts()
  const kept=()=>page.evaluate(()=>localStorage.getItem('resonance.folds.v1'))
  await panel('Rhythm')
  assert.deepEqual(await open(),[])
  assert.equal(await page.locator('.inspector [data-help="Note trigger"]').isVisible(),false)
  const tall=await page.locator('.inspector').evaluate(el=>el.scrollHeight/el.clientHeight)
  assert.ok(tall<3,'Rhythm is '+tall.toFixed(1)+' panels tall')
  await button('Jump to Strike points').tap()
  await page.locator('.inspector').locator('[data-help="Note trigger"]').waitFor()
  await button('Jump to Cycle & tempo').tap()
  await page.locator('.inspector').locator('[data-help="Cycle length"]').waitFor()
  assert.deepEqual(await open(),['Cycle & tempo'])
  assert.equal(await kept(),'[]','Jump to is not remembered')
  // A tap on the line is, on this phone.
  await page.locator('.fold.main>summary').filter({hasText:'Over time'}).tap()
  await panel('Music')
  assert.deepEqual(await open(),[])
  await panel('Rhythm')
  assert.deepEqual(await open(),['Over time'])
  // The button in Visuals still leads to the strike points.
  await panel('Visuals')
  await button('Jump to Pitch & cues').tap()
  await button('Strike points are in Rhythm ›').tap()
  await page.locator('.inspector').locator('[data-help="Note trigger"]').waitFor()
  assert.deepEqual(await open(),['Strike points'])
  await audit(page,'folded sections')
})
test('phone: Jump to is one line that scrolls sideways, and each link brings its section into view',async t=>{
  const {page,panel,button}=await studio(t,'phone','Sixfold',undefined,folded)
  await panel('Music')
  const row=page.getByRole('group',{name:'Jump to',exact:true})
  assert.ok((await row.boundingBox()).height<60,'one line')
  assert.ok(await row.evaluate(el=>el.scrollWidth>el.clientWidth),'the row scrolls sideways inside itself')
  await audit(page,'phone Jump to')
  for(const label of ['Melody','Key & scale','Chords','Instruments']){
    await button('Jump to '+label).tap()
    await page.waitForFunction(label=>{
      const el=document.querySelector('aside [data-section="'+label+'"]'),box=el.closest('.inspector')
      const top=el.getBoundingClientRect().top-box.getBoundingClientRect().top
      return Math.abs(top-8)<3||top>0&&top<box.clientHeight&&box.scrollTop+box.clientHeight>=box.scrollHeight-2
    },label)
  }
})
test('a dial drags by touch without scrolling its panel, and the panel still scrolls elsewhere',async t=>{
  const {page,drag,touch,panel,score}=await studio(t)
  await panel('Mix')
  const dial=page.getByRole('slider',{name:'Effects'})
  await dial.scrollIntoViewIfNeeded()
  const inspector=page.locator('aside .inspector')
  const top=await inspector.evaluate(el=>el.scrollTop)
  const level=Number(await dial.getAttribute('aria-valuenow'))
  await drag(dial,0,-70)
  // The scene is stored as the finger moves; the dial is drawn a moment later.
  await page.waitForFunction(level=>{
    const shown=Number(document.querySelector('[role=slider][aria-label=Effects]').getAttribute('aria-valuenow'))
    return shown>level&&shown===JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].effectsLevel
  },level)
  assert.equal(await inspector.evaluate(el=>el.scrollTop),top,'panel did not scroll during the drag')
  const text=page.locator('aside .inspector p').first()
  const box=await text.boundingBox(),before=await inspector.evaluate(el=>el.scrollTop)
  const x=box.x+20,y=Math.min(box.y+box.height/2,page.viewportSize().height-200)
  await touch('touchStart',x,y)
  for(let i=1;i<=10;i++)await touch('touchMove',x,y-12*i)
  await touch('touchEnd')
  await page.waitForTimeout(300)
  assert.notEqual(await inspector.evaluate(el=>el.scrollTop),before,'a swipe on text scrolls the panel')
})
// The timeline (Timeline.tsx) by touch: a drag along it travels through the lap and moves nothing else.
test('phone: the timeline scrubs by touch without moving the panel, and its buttons are 44 px',async t=>{
  const {page,button,tap,score,touch,panel}=await studio(t,'phone','Low Tide')
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const s=await score(),before=JSON.stringify(s),period=alignClock(s,0).period
  const beat=()=>page.evaluate(()=>window.__resonance.counters().beat)
  const at=(b,e=1e-6)=>page.waitForFunction(([b,e])=>Math.abs(window.__resonance?.counters().beat-b)<e,[b,e],{timeout:5000})
  // Every control is a 44 px target, on screen with the stage and the countdowns.
  const rail=page.locator('.timeline .scrub')
  for(const target of [button('Previous alignment'),button('Replay'),button('Next alignment'),button('Alignment glow'),rail]){
    const box=await target.boundingBox()
    assert.ok(box&&box.width>=44&&box.height>=44&&box.y+box.height<=page.viewportSize().height,JSON.stringify(box))
  }
  await page.locator('.stats em',{hasText:'every 01:04'}).waitFor()
  // A finger drags from the middle of the lap to three quarters: the playhead follows, the page and panels stay.
  const box=await rail.boundingBox(),y=box.y+box.height/2
  const still=()=>page.evaluate(()=>[scrollX,scrollY,document.querySelector('main').className])
  const was=await still()
  await touch('touchStart',box.x+box.width*.5,y)
  for(let i=1;i<=8;i++)await touch('touchMove',box.x+box.width*(.5+.25*i/8),y)
  await touch('touchEnd')
  await at(.75*period,.01*period)
  assert.deepEqual(await still(),was,'the drag moved only the playhead')
  // Chrome takes a tap right after a touch drag as a fling stop: a human pause first.
  await page.waitForTimeout(500)
  // Previous and Next alignment step between the ticks.
  const b=await beat(),back=stepAlignment(s,b,-1).beat
  await tap('Previous alignment');await at(back)
  await tap('Next alignment');await at(stepAlignment(s,back,1).beat)
  // A panel covers the timeline on a phone; Find a tool closes it to reach Replay.
  await panel('Rhythm')
  assert.equal(await button('Replay').isVisible(),false)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Replay');await page.locator('.results button').first().waitFor();await search.press('Enter')
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Replay')
  assert.ok(await button('Replay').isVisible())
  assert.equal(JSON.stringify(await score()),before)
  // In landscape the timeline stays under the stage beside an open panel, so the panel stays open.
  const wide=await studio(t,'landscape','Low Tide')
  assert.equal(await wide.button('Scene').getAttribute('aria-pressed'),'true')
  const field=wide.page.getByRole('searchbox',{name:'Find a tool'})
  await field.fill('Replay');await wide.page.locator('.results button').first().waitFor();await field.press('Enter')
  await wide.page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Replay')
  assert.ok(await wide.button('Replay').isVisible())
  assert.equal(await wide.button('Scene').getAttribute('aria-pressed'),'true')
})
test('phone: a tap on a countdown opens its tip with the whole line, and the keyboard reaches it',async t=>{
  const {page,tap}=await studio(t,'phone','Still Water')
  if(await page.locator('.dock [aria-pressed=true]').count())await tap('Close panel')
  const boxes=()=>page.evaluate(()=>['canvas','.stats','.timeline'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}))
  const tip=page.getByRole('tooltip'),was=await boxes()
  await page.locator('.stats em',{hasText:'every 00:48'}).waitFor()
  await page.locator('.stats small',{hasText:'Full alignment'}).tap()
  await tip.filter({hasText:/^Every 00:48 · with chords 03:12\. /}).waitFor()
  await page.locator('.stats .hint[data-help="Partial alignment"]').tap()
  await tip.filter({hasText:/^Voices 3, 7\. /}).waitFor()
  const box=await tip.boundingBox()
  assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height,JSON.stringify(box))
  assert.deepEqual(await boxes(),was,'nothing moves')
  // Each ? answers over 44 px, and leaves the stage above and the timeline below their taps.
  const missed=p=>p.evaluate(()=>[...document.querySelectorAll('.stats .hint')].flatMap(h=>{
    const r=h.getBoundingClientRect(),x=r.x+r.width/2,at=(dx,y)=>document.elementFromPoint(x+dx,y)
    return [[-21,r.y-4],[21,r.y-4],[-21,r.y+38],[21,r.y+38]].filter(([dx,y])=>at(dx,y)!==h).concat(at(0,r.y-8)?.tagName==='CANVAS'&&at(0,document.querySelector('.timeline').getBoundingClientRect().y+1)?.closest('.timeline')?[]:['steals'])
  }))
  assert.deepEqual(await missed(page),[])
  const wide=await studio(t,'tablet','Still Water')
  if(await wide.page.locator('.dock [aria-pressed=true]').count())await wide.tap('Close panel')
  await wide.page.locator('.stats .hint').first().waitFor()
  assert.deepEqual(await missed(wide.page),[],'tablet')
  // The keyboard: Tab reaches the second ? from the first, Escape closes its tip.
  await page.keyboard.press('Shift+Tab')
  await tip.filter({hasText:/^Every 00:48/}).waitFor()
  await page.keyboard.press('Escape')
  await tip.waitFor({state:'detached'})
})
test('double tap enters Zen, Exit Zen is visible on touch, and tooltips open from the ? or a long press',async t=>{
  const {page,tap,poke,button,panel,touch}=await studio(t)
  await tap('Close panel')
  const box=await page.locator('canvas').boundingBox()
  const x=box.x+box.width*.8,y=box.y+box.height*.8
  await poke(x,y);await page.waitForTimeout(60);await poke(x,y)
  await page.locator('.workspace.zen').waitFor()
  const exit=button('Exit Zen'),pill=o=>page.waitForFunction(o=>getComputedStyle(document.querySelector('.zenPill')).opacity===o,o)
  await pill('1')
  // It rests after a few seconds; one still tap on the stage brings it back.
  await pill('0')
  await poke(x,y*.6)
  await pill('1')
  await exit.tap()
  assert.doesNotMatch(await page.locator('main').getAttribute('class'),/zen/)
  await poke(x,y);await page.waitForTimeout(60);await poke(x,y)
  await page.waitForTimeout(400)
  await poke(x,y);await page.waitForTimeout(60);await poke(x,y)
  await page.waitForTimeout(400)
  assert.doesNotMatch(await page.locator('main').getAttribute('class'),/zen/,'double tap leaves Zen')
  await panel('Mix')
  await page.waitForTimeout(700)
  assert.equal(await page.getByRole('tooltip').count(),0,'a tap on a control opens no tooltip')
  await page.locator('.hint[data-help="Effects"]').tap()
  assert.match(await page.getByRole('tooltip').innerText(),/reverb and echo/)
  await tap('Visuals')
  assert.equal(await page.getByRole('tooltip').count(),0)
  // A long press on a button explains it and does not press it.
  const zen=await button('Visuals').boundingBox()
  await touch('touchStart',zen.x+zen.width/2,zen.y+zen.height/2)
  await page.waitForTimeout(800)
  await touch('touchEnd')
  assert.match(await page.getByRole('tooltip').innerText(),/geometry, color and light/)
  assert.equal(await button('Visuals').getAttribute('aria-pressed'),'true','the long press did not close the panel')
})
test('the 3D camera turns with a one-finger drag on the stage',async t=>{
  const {page,tap,drag,panel,score}=await studio(t)
  await panel('Visuals')
  await tap('3D')
  await tap('Close panel')
  const before=(await score()).camera
  await drag(page.locator('canvas'),80,-30)
  const after=(await score()).camera
  assert.notEqual(after.yaw,before.yaw)
  assert.notEqual(after.pitch,before.pitch)
  // The Camera tilt and Camera turn dials show the dragged camera. A tap right after a drag needs a human-length pause.
  await page.waitForTimeout(500)
  await panel('Visuals')
  const value=name=>page.locator('aside').getByRole('slider',{name,exact:true}).getAttribute('aria-valuenow').then(Number)
  assert.equal(await value('Camera tilt'),Math.round(after.pitch))
  assert.equal(await value('Camera turn'),Math.round(((after.yaw%360)+540)%360-180))
})
test('phone: a panel\'s top bar pulls it taller, to the whole screen, back and closed, and the Editing line sits in the bar',async t=>{
  const {page,button,panel,drag,touch}=await studio(t)
  await panel('Mix')
  const bar=page.locator('aside .sheetBar')
  await bar.locator('.editScope').filter({hasText:'whole scene'}).waitFor()
  assert.equal(await page.locator('.editorBody .editScope').count(),0)
  const height=async()=>(await page.locator('aside').boundingBox()).height,small=await height()
  // A pull stays where it is left, with the stage still in sight.
  await drag(bar.locator('.grip'),0,-70)
  assert.ok(Math.abs(await height()-small-70)<3,small+' to '+await height())
  assert.equal(await button('Shrink panel').count(),0)
  assert.ok((await page.locator('.artboard').boundingBox()).height>50)
  await transportVisible(page,'pulled taller')
  // Past its limit it takes the screen.
  await drag(bar.locator('.grip'),0,-170)
  await button('Shrink panel').waitFor()
  assert.ok(await height()>small+200)
  await drag(bar.locator('strong'),0,70)
  await button('Enlarge panel').waitFor()
  assert.ok(await height()>small+70,'back to the taller panel')
  await drag(bar.locator('strong'),0,30)
  assert.ok(await page.locator('aside').isVisible())
  // A small slip, and a gesture the system takes, change nothing and leave the sheet in its place.
  await drag(bar.locator('strong'),0,20)
  const box=await bar.locator('strong').boundingBox()
  await touch('touchStart',box.x+9,box.y+9);await touch('touchMove',box.x+9,box.y+60)
  await page.waitForFunction(()=>document.querySelector('aside').style.translate)
  await bar.dispatchEvent('pointercancel')
  await touch('touchEnd')
  assert.equal(await page.locator('aside').evaluate(el=>el.style.translate),'')
  assert.ok(await page.locator('aside').isVisible())
  // Fails only on CI so far: say what the browser made of the tap, and whether a second one works.
  await page.evaluate(()=>{window.seen=[];for(const k of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click'])
    addEventListener(k,e=>window.seen.push(Math.round(performance.now())+' '+k+' '+Math.round(e.clientY??0)+' '+(e.target.getAttribute?.('aria-label')||e.target.textContent||e.target.nodeName).slice(0,20)),true)})
  await drag(bar.locator('.grip'),0,240)
  await page.locator('aside').waitFor({state:'hidden'})
  // A finger's pause: Chrome takes a tap that lands while a swipe is settling as a fling stop.
  await page.waitForTimeout(500)
  await panel('Scene')
  await page.locator('.sceneRail').waitFor({timeout:4000}).catch(async()=>{
    const state=()=>page.evaluate(()=>[document.querySelector('.workspace').className,window.seen.splice(0).join(', ')].join(' | ')),first=await state()
    await button('Scene').tap();await page.waitForTimeout(500)
    assert.fail('the Scene panel did not open: '+first+' · second tap: '+await state())
  })
  await drag(page.locator('.sceneRail .sheetBar strong'),0,70)
  await page.locator('.sceneRail').waitFor({state:'hidden'})
})
// The side panel tabs are a desktop tool. A hidden state stored on this device changes nothing on a phone.
test('phone: the side panel tabs are hidden and a stored hidden panel changes nothing',async t=>{
  const {page,panel}=await studio(t,'phone','Sixfold',undefined,()=>{
    if(!localStorage.getItem('resonance.panels.v1'))localStorage.setItem('resonance.panels.v1','{"scene":true,"editor":true}')
  })
  for(const name of ['Scene panel','Editor panel'])assert.ok(await page.locator('.panelToggle[data-tool="'+name+'"]').isHidden(),name)
  await panel('Scene')
  assert.ok(await page.locator('.sceneRail').isVisible(),'the Scene panel opens')
  await panel('Rhythm')
  assert.ok(await page.locator('aside').isVisible(),'the editor opens')
  await page.keyboard.press('[')
  await page.keyboard.press(']')
  assert.ok(await page.locator('aside').isVisible(),'[ and ] do nothing on a phone')
  assert.equal(await page.evaluate(()=>localStorage.getItem('resonance.panels.v1')),'{"scene":true,"editor":true}')
})
test('a touch tablet in landscape keeps the desktop layout with touch-sized controls',async t=>{
  const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true})
  t.after(()=>context.close())
  const page=await context.newPage()
  page.setDefaultTimeout(15000)
  await page.goto(server.resolvedUrls.local[0])
  await page.getByRole('button',{name:'Skip',exact:true}).tap()
  for(const tab of ['Feel','Rhythm','Parts','Music','Mix','Visuals']){
    await page.getByRole('button',{name:tab,exact:true}).tap()
    await audit(page,'tablet landscape '+tab)
    await transportVisible(page,'tablet landscape '+tab)
    assert.ok(await page.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+1),'no page scroll '+tab)
  }
})
test('shape handles, point tools, trigger markers and the pen work by touch',async t=>{
  const {page,tap,drag,poke,score,panel,preset}=await studio(t)
  await tap('Edit shapes')
  assert.equal(await page.locator('aside').isVisible(),true)
  await tap('Edit path points')
  const count=(await score()).ensemble.anchors.length
  await tap('Remove point')
  const point=page.locator('[aria-label="Path point 3"]')
  const b=await point.boundingBox()
  await poke(b.x+b.width/2+6,b.y+b.height/2+6)
  assert.equal((await score()).ensemble.anchors.length,count-1,'a nearby tap removes the point')
  await tap('Set strike gate')
  const g=await page.locator('[aria-label="Path point 2"]').boundingBox()
  await poke(g.x+g.width/2,g.y+g.height/2)
  assert.equal((await score()).ensemble.anchorGate,1)
  await tap('Drag point')
  const first=(await score()).ensemble.anchors[0]
  await drag(page.locator('[aria-label="Path point 1"]'),-20,10)
  assert.notDeepEqual((await score()).ensemble.anchors[0],first)
  await drag(page.locator('[aria-label="Rotate shape"]'),40,30)
  assert.notEqual((await score()).stack[0].angle,0)
  // Draw path is in Layers (the Scene panel), under Add shape. A tap right after a drag can be lost.
  await page.waitForTimeout(500)
  await tap('Back to Layers')
  await page.locator('.addShape summary').tap()
  await tap('Draw path')
  const pen=await page.getByLabel('Draw a path').boundingBox()
  const c=[pen.x+pen.width/2,pen.y+pen.height/2]
  for(const [dx,dy] of [[0,-40],[40,20],[-40,20]])await poke(c[0]+dx,c[1]+dy)
  await poke(c[0]+6,c[1]-36)
  assert.equal((await score()).stack.length,2,'tapping near the first point closes the path')
  await preset('Low Tide')
  await panel('Rhythm')
  await page.locator('label').filter({has:page.locator('[data-help="Note trigger"]')}).locator('select').selectOption('Custom')
  await tap('+ Point')
  const markers=(await score()).markers
  const diamond=page.locator('.rail button').first()
  await diamond.scrollIntoViewIfNeeded()
  await drag(diamond,60,0)
  assert.notDeepEqual((await score()).markers,markers)
})
test('find a tool with the on-screen keyboard opens the right panel',async t=>{
  const {page,button}=await studio(t)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.tap()
  await page.keyboard.type('Air')
  await page.locator('.results button').filter({hasText:/^Air/}).tap()
  assert.equal(await button('Mix').getAttribute('aria-pressed'),'true')
  await page.locator('[data-help="Air"]').waitFor()
  await search.tap()
  await page.keyboard.type('Discovery number')
  await page.keyboard.press('Enter')
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
  await page.getByRole('textbox',{name:'Open discovery number'}).waitFor()
  await audit(page,'library open')
})
// Every Find a tool entry on a phone (docs/FEATURES.md, Find a tool), without changing the scene.
// One scene for each arrangement, each its own test, so the parts (shard.mjs) share the sweep.
for(const scene of ['Still Water','Sixfold','Between the Words','Pendulum Garden','Ground in G Minor'])
test('phone: Find a tool opens every entry or explains its prerequisite · '+scene,async t=>{
  const {page,score}=await studio(t,'phone',scene,undefined,folded),before=await score()
  const problems=await sweepFinder(page,{place:'in the Scene panel',disabled:documentedDisabled(),where:'phone '+scene})
  assert.deepEqual(await score(),before,'Find a tool changed '+scene)
  if(problems.length)assert.fail('Find a tool entries that no longer open their control:\n  '+problems.join('\n  '))
})
// The Scene panel and the ⋯ tools hide the editor on a phone, so their notes show under the header.
test('phone: Find a tool notes are on screen from the Scene panel, the ⋯ tools and the editor',async t=>{
  const {page,tap,button}=await studio(t)
  // Start with no panel open.
  await tap('Scene')
  await page.waitForFunction(()=>document.querySelector('.workspace:not(.sheet-scene)'))
  await findNote(page,'Forward','Available after going Back.')
  assert.equal(await button('More tools').getAttribute('aria-expanded'),'true')
  // Closing the surface clears its note, so it does not come back over another panel.
  await tap('More tools')
  await page.waitForFunction(()=>!document.querySelector('[role=note]'))
  await tap('Scene')
  await button('Scene').and(page.locator('[aria-pressed=true]')).waitFor()
  assert.equal(await page.getByRole('note').count(),0)
  await findNote(page,'Rename','Choose a saved preset or favorite first.')
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
  await tap('Scene')
  await page.waitForFunction(()=>!document.querySelector('[role=note]'))
  await tap('More tools')
  await button('More tools').and(page.locator('[aria-expanded=true]')).waitFor()
  assert.equal(await page.getByRole('note').count(),0)
  await tap('More tools')
  await findNote(page,'Rename','Choose a saved preset or favorite first.')
  await findNote(page,'Inward','Choose Individual voices in the Scene panel, then open Parts.')
  await page.locator('.family[aria-pressed=false]:focus').waitFor()
  // A note for a disabled editor button sits in the editor panel.
  await findNote(page,'Clear solos','Solo a group first.')
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'false')
  // Send back is in Layers: its note shows under the header, with the Scene panel open.
  await findNote(page,'Send back','Add another shape layer first.')
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
})
test('play pauses cleanly when the phone hides the page',async t=>{
  const {page,tap,button}=await studio(t)
  await tap('Play')
  await button('Pause').waitFor()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await button('Play').waitFor()
  assert.match(await page.locator('section [role=status]').innerText(),/background/)
})
test('a phone that hides the page while Play is still starting stays silent, and a mouse connecting does not stop the pause',async t=>{
  const {page,tap,button}=await studio(t)
  const hide=on=>page.evaluate(on=>{
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>on})
    document.dispatchEvent(new Event('visibilitychange'))
  },on)
  // The context starts when the test says so.
  await page.evaluate(()=>{
    const gate=new Promise(open=>window.openAudio=open)
    window.AudioContext=class extends AudioContext{
      get state(){return window.audioOpen?super.state:'suspended'}
      async resume(){await gate;return super.resume()}
    }
  })
  const status=page.locator('section [role=status]')
  await tap('Play')
  await status.filter({hasText:'Starting audio'}).waitFor()
  await hide(true)
  await status.filter({hasText:'Paused in the background'}).waitFor()
  await page.evaluate(async()=>{window.audioOpen=true;window.openAudio();await new Promise(r=>setTimeout(r,1000))})
  assert.equal(await button('Pause').count(),0,'it does not start behind the user')
  await hide(false)
  await tap('Play')
  await button('Pause').waitFor()
  // The device no longer says it is a touch screen: it still pauses, as at the last tap.
  await page.evaluate(()=>{const real=window.matchMedia.bind(window);window.matchMedia=q=>q==='(hover:none) and (pointer:coarse)'?{matches:false}:real(q)})
  await hide(true)
  await button('Play').waitFor()
})
// iOS Safari can leave resume() pending for good. Play must say so and try again on the next tap.
test('Play reports audio that does not start, and the next tap starts it',async t=>{
  const {page,tap,button}=await studio(t)
  // The first context never starts; the next Play must replace it, and closing the old
  // one must not be mistaken for an interruption of the new one.
  await page.evaluate(()=>{
    let first=true
    window.AudioContext=class extends AudioContext{
      constructor(...a){super(...a);this.stuck=first;first=false}
      get state(){return this.stuck?'suspended':super.state}
      resume(){return this.stuck?new Promise(()=>{}):super.resume()}
    }
  })
  const status=page.locator('section [role=status]')
  await tap('Play')
  assert.match(await status.innerText(),/Starting audio/)
  await status.filter({hasText:'has not started'}).waitFor({timeout:6000})
  assert.ok(await button('Play').isVisible())
  await tap('Play')
  await button('Pause').waitFor()
  await page.waitForTimeout(400)
  assert.ok(await button('Pause').isVisible())
  assert.equal(await status.innerText(),'Playing')
})
// The stage keeps a backing store of its CSS size x pixel ratio (at most 2) and the matching
// transform through reflows, panels, rotation and a canvas reset (as iOS does when it
// discards and restores a canvas), so it never draws at the wrong scale or into a corner.
test('the stage canvas keeps its size and scale through reflows, rotation and a context reset',async t=>{
  // Detail Full: Auto may lower the pixel ratio on a slow machine (detail.ts).
  const {page,tap,button}=await studio(t,'phone','Sixfold',undefined,()=>localStorage.setItem('resonance.detail.v1','Full'))
  async function check(where){
    const r=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const c=document.querySelector('canvas[aria-label="Harmonic orbits"]'),m=c.getContext('2d').getTransform()
      done({w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight,d:Math.min(devicePixelRatio,2),a:m.a,b:m.b,c:m.c,dd:m.d,e:m.e,f:m.f})
    }))))
    const what=where+' '+JSON.stringify(r)
    assert.ok(r.cw>0&&r.ch>0,what)
    assert.equal(r.w,Math.round(r.cw*r.d),what)
    assert.equal(r.h,Math.round(r.ch*r.d),what)
    assert.ok(Math.abs(r.a*r.cw-r.w)<1e-6&&Math.abs(r.dd*r.ch-r.h)<1e-6&&!r.b&&!r.c&&!r.e&&!r.f,what)
  }
  await check('scene panel open')
  await tap('Mute');await button('Unmute').waitFor()
  await check('muted')
  await tap('Scene')
  await check('panel closed')
  await tap('More tools')
  await check('tools open')
  await tap('More tools')
  await page.setViewportSize({width:844,height:390})
  await check('landscape')
  await page.setViewportSize({width:390,height:844})
  await check('portrait again')
  await page.evaluate(()=>{const c=document.querySelector('canvas[aria-label="Harmonic orbits"]');c.width=c.width})
  await check('after a context reset')
})
test('the guide names the Scene panel for shapes on a phone',async t=>{
  const {page,tap}=await studio(t)
  await tap('More tools')
  await tap('Guide')
  // The card is folded to one line on a phone: its title unfolds the text.
  await page.locator('.guideFold').tap()
  await page.locator('.guide.open').waitFor()
  const text=await page.locator('.guide').innerText()
  assert.match(text,/a shape in the Scene panel/)
  assert.doesNotMatch(text,/on the left/)
  assert.match(text,/In Feel, slide a finger up or down on a dial/)
  assert.doesNotMatch(text,/Drag a dial/)
  assert.equal(await page.getByRole('button',{name:'Feel',exact:true}).getAttribute('aria-pressed'),'true')
  for(let i=0;i<7;i++)await tap('Continue')
  const pattern=await page.locator('.guide').innerText()
  assert.match(pattern,/Build a pattern/)
  assert.match(pattern,/Repeating groups in the Scene panel/)
})
test('phone: rendered instruments play from a cold bank (no strike-time renders, every other key)',async t=>{
  const phone='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
  const {page,panel,tap,button,score}=await studio(t,'phone','Sixfold',phone)
  const field=name=>page.locator('label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('select')
  // The Mixer's device test (audio.ts detectDevice) sees a phone: small bank, no strike-time renders.
  assert.equal(await page.evaluate(()=>navigator.userAgentData?.mobile??/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)),true)
  await panel('Music')
  await field('Instrument').selectOption('Felt Piano')
  await field('Second voice').selectOption('Singing Bowl')
  await tap('Play')
  await button('Pause').waitFor()
  await page.waitForTimeout(1200)
  await tap('Pause')
  await button('Play').waitFor()
  const s=await score()
  assert.deepEqual([s.sound,s.overlay],['Felt Piano','Singing Bowl'])
})
test('the production build is an installable web app that works offline',async t=>{
  const out=mkdtempSync(join(tmpdir(),'resonance-build-'))
  t.after(()=>rmSync(out,{recursive:true,force:true}))
  // The dev server above set NODE_ENV to development in this process; build as the deploy does.
  const env=process.env.NODE_ENV
  process.env.NODE_ENV='production'
  try{await build({mode:'production',logLevel:'error',build:{outDir:out,emptyOutDir:true}})}finally{process.env.NODE_ENV=env}
  const manifest=JSON.parse(readFileSync(join(out,'manifest.webmanifest'),'utf8'))
  assert.equal(manifest.name,'Resonance')
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.start_url,'./')
  for(const icon of manifest.icons)assert.ok(existsSync(join(out,icon.src)),icon.src)
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))
  const html=readFileSync(join(out,'index.html'),'utf8')
  for(const tag of ['rel="manifest" href="./manifest.webmanifest"','apple-touch-icon','viewport-fit=cover','apple-mobile-web-app-capable'])assert.ok(html.includes(tag),tag)
  const sw=readFileSync(join(out,'sw.js'),'utf8')
  const assets=[...html.matchAll(/\.\/(assets\/[^"]+)/g)].map(m=>m[1])
  for(const file of [...assets,'index.html','manifest.webmanifest'])assert.ok(sw.includes('"'+file+'"'),file+' precached')
  const site=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:0}})
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  try{
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(site.resolvedUrls.local[0])
    const ready=await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(()=>'ready'),
      new Promise(r=>setTimeout(()=>navigator.serviceWorker.getRegistrations().then(list=>r('not ready: '+list.length+' registrations')),8000))]))
    assert.equal(ready,'ready')
    await page.reload()
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    // Reopen the app with the network gone, as launching it from the home screen would.
    await context.setOffline(true)
    // Refreshing the installed app while offline keeps it running too.
    await page.reload()
    await page.getByRole('button',{name:'Play',exact:true}).waitFor()
    const offline=await context.newPage()
    offline.setDefaultTimeout(15000)
    await offline.goto(site.resolvedUrls.local[0])
    await offline.getByRole('button',{name:'Play',exact:true}).waitFor()
    assert.equal(await offline.title(),'Resonance · Harmonic Orbits')
    // A share link opens offline too: the service worker serves the page for any query.
    await offline.goto(site.resolvedUrls.local[0]+'?d=4242&v='+latestVersion)
    await offline.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0].name?.startsWith('Discovery 4242'))
    await offline.waitForURL(site.resolvedUrls.local[0]+'?d=4242&v='+latestVersion)
    const opened=await offline.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
    assert.deepEqual(opened,JSON.parse(JSON.stringify(fresh(recallDiscovery(4242,opened.volume,latestVersion)))))
  }finally{
    await context.close()
    site.httpServer.closeAllConnections?.()
    await new Promise(r=>site.httpServer.close(r))
  }
})
// Night on a phone: the entry in the ⋯ tools, a bottom sheet and night controls sized for touch,
// tap to reveal, the wake lock, and a stored scene that Night never touches.
test('phone: Night opens from the tools, reveals its controls on the first tap, and leaves the stored scene identical',async t=>{
  const {page,tap,button,poke}=await studio(t,'phone','Long Arc')
  await tap('Close panel')
  const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('resonance.')).sort().map(k=>[k,localStorage.getItem(k)])))
  const before=await snapshot()
  await page.evaluate(()=>{
    window.locks=[]
    Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async type=>{
      const s={type,released:false,addEventListener(){},release:async()=>{s.released=true}}
      window.locks.push(s);return s}}})
  })
  await page.clock.install()
  await tap('More tools')
  await tap('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  // The panel itself, not the placeholder it loads behind.
  await sheet.getByRole('button',{name:'Wind down',exact:true}).waitFor()
  const box=await sheet.boundingBox(),size=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=size.width&&box.y+box.height<=size.height+1,'the sheet fits the phone')
  await audit(page,'phone Night sheet')
  await sheet.getByRole('button',{name:'Wind down',exact:true}).tap()
  await sheet.getByRole('button',{name:'30 min',exact:true}).tap()
  await sheet.getByRole('button',{name:'Start Wind down'}).tap()
  await button('Exit Night').waitFor()
  await audit(page,'phone Night controls')
  assert.equal(await page.evaluate(()=>window.locks.length),1)
  await page.clock.runFor(6000)
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.nightControls')).visibility==='hidden')
  await poke(size.width/2,size.height/3)
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.nightControls')).visibility==='visible')
  assert.equal(await page.locator('footer .play').textContent(),'Pause','the reveal tap only showed the controls')
  assert.deepEqual(await snapshot(),before)
  await button('Exit Night').tap()
  await page.locator('.nightControls').waitFor({state:'detached'})
  assert.deepEqual(await snapshot(),before,'the stored scene is identical after Night')
  assert.equal(await page.evaluate(()=>window.locks[0].released),true)
  await button('Pause').tap()
  await transportVisible(page,'after Night')
})
// The user's phone slept in the car: its sound stops with its screen, so playing keeps it on.
test('phone: the screen stays on while anything plays, and may sleep once paused',async t=>{
  const {page,button}=await studio(t,'phone','Low Tide')
  await page.evaluate(()=>{
    window.locks=[];window.refuse=true
    Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async type=>{
      if(window.refuse){window.refuse=false;throw new DOMException('low battery','NotAllowedError')}
      const s={type,released:false,addEventListener(){},release:async()=>{s.released=true}}
      window.locks.push(s);return s}}})
  })
  await button('Play').tap()
  await button('Pause').waitFor()
  await page.waitForFunction(()=>!window.refuse)
  // Refused once: the next tap asks again.
  await page.locator('h1').first().tap()
  await page.waitForFunction(()=>window.locks.length===1&&!window.locks[0].released)
  await button('Pause').tap()
  await page.waitForFunction(()=>window.locks[0].released)
})
// Records presses, keys and clicks, so a failed Undo says whether its click arrived and what came before it.
function watchTaps(){
  window.taps=[]
  const note=(e,what)=>{const el=e.target.closest?.('button,[role=slider]')??e.target;window.taps.push(what+' '+(el.getAttribute?.('aria-label')||el.tagName)+(e.pointerId===undefined?'':' #'+e.pointerId)+' @'+Math.round(e.timeStamp))}
  for(const type of ['pointerdown','pointerup','pointercancel','keydown','click'])document.addEventListener(type,e=>note(e,type),true)
  addEventListener('click',e=>note(e,'click delivered'))
}
const tapLog=page=>page.evaluate(()=>window.taps.slice(-14).join(', ')+' · status: '+document.querySelector('section [role=status]').textContent)
test('phone: Feel is first in the dock, its dials drag by touch as one undo step, and moods fit',async t=>{
  const {page,tap,drag,touch,panel,score}=await studio(t,'phone','Prism',undefined,watchTaps)
  assert.deepEqual(await page.locator('.dock button').allTextContents(),['Scene','Feel','Rhythm','Parts','Music','Mix','Visuals'])
  await panel('Feel')
  const dial=page.getByRole('slider',{name:'Space',exact:true})
  await dial.scrollIntoViewIfNeeded()
  const before=await score(),inspector=page.locator('aside .inspector'),top=await inspector.evaluate(el=>el.scrollTop)
  const level=Number(await dial.getAttribute('aria-valuenow'))
  await drag(dial,0,-70)
  assert.ok(Number(await dial.getAttribute('aria-valuenow'))>level,'Space rose')
  const after=await score()
  assert.ok(after.space>before.space)
  assert.deepEqual(Object.keys({...before,...after}).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).filter(k=>!['space','delay','feedback','effectsLevel'].includes(k)),[])
  assert.equal(await inspector.evaluate(el=>el.scrollTop),top,'panel did not scroll during the drag')
  // Up and back down in one touch leaves the scene as it was, then one Undo removes the first drag.
  await drag(dial,0,-50,6)
  const moved=await score()
  // Slower machines (CI) commit the edit and the undo a moment later; wait for the stored scene.
  const becomes=async(want,what)=>{
    const end=Date.now()+5000
    let got=await score()
    while(JSON.stringify(got)!==JSON.stringify(want)&&Date.now()<end){await page.waitForTimeout(50);got=await score()}
    assert.deepEqual(got,want,JSON.stringify(got)===JSON.stringify(want)?what:what+' · '+await tapLog(page))
  }
  // Chrome treats a tap that lands while a just-finished swipe is still settling as "stop the
  // fling" and sends no click (seen on GitHub's faster runners ~110 ms after the drag). A person
  // pauses before reaching for Undo; so does the test.
  await page.waitForTimeout(500)
  await tap('Undo')
  await becomes(after,'one Undo removes the round-trip drag')
  await tap('Undo')
  await becomes(before,'a second Undo removes the first drag')
  const box=await dial.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
  await touch('touchStart',x,y)
  for(let i=1;i<=6;i++)await touch('touchMove',x,y-10*i)
  for(let i=5;i>=0;i--)await touch('touchMove',x,y-10*i)
  await touch('touchEnd')
  assert.deepEqual(await score(),before,'a round trip leaves the scene identical')
  assert.notDeepEqual(moved,before)
  const night=page.locator('.moods').getByRole('button',{name:'Night',exact:true})
  await night.scrollIntoViewIfNeeded()
  // The round trip above is a touch drag too: pause before the tap, as before Undo.
  await page.waitForTimeout(500)
  await night.tap()
  await page.locator('.moods button[aria-pressed=true]').filter({hasText:/^Night$/}).waitFor({timeout:5000})
    .catch(async()=>assert.fail('Night is pressed · '+await tapLog(page)))
  assert.equal(await night.getAttribute('aria-pressed'),'true')
  await audit(page,'phone Feel')
  await transportVisible(page,'phone Feel')
})
test('phone: Richer and Simpler sit at the top of Feel and answer a tap',async t=>{
  const {page,panel,score}=await studio(t,'phone','Silk')
  await panel('Feel')
  const richer=page.locator('[data-tool=Richer]'),simpler=page.locator('[data-tool=Simpler]'),before=await score()
  await page.locator('.richer').getByText(/^Next: /).waitFor()
  await richer.tap()
  await page.waitForFunction(()=>!document.querySelector('[data-tool=Simpler]').disabled)
  assert.equal((await score()).count,before.count+5)
  for(const b of [richer,simpler]){const box=await b.boundingBox();assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=390,JSON.stringify(box))}
  await simpler.tap()
  await page.waitForFunction(()=>document.querySelector('[data-tool=Simpler]').disabled)
  assert.deepEqual(await score(),before)
  await audit(page,'phone Richer')
})
// A drag is one undo step from press to lift. A key pressed mid-drag (a tablet keyboard's Shift)
// used to end the step, so each later move took its own step and one Undo only stepped back a notch.
test('phone: Unfold says what comes next under the timeline, in a line that fits',async t=>{
  const {page,panel,tap}=await studio(t,'phone','Daybreak')
  await panel('Rhythm')
  await page.locator('label').filter({has:page.locator('[data-help="Unfold"]')}).locator('select').selectOption('One by one')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].unfold?.shape==='One by one')
  assert.ok((await page.locator('label').filter({has:page.locator('[data-help="Begins with"]')}).locator('select').boundingBox()).width>100)
  // Closing the panel shows the timeline again.
  await tap('Rhythm')
  const next=page.locator('.unfoldNext').filter({hasText:/^1 voice joins in \d\d:\d\d$/})
  await next.waitFor()
  const line=await next.boundingBox(),play=await page.getByRole('button',{name:'Play',exact:true}).boundingBox()
  assert.ok(line.x>=0&&line.x+line.width<=390&&line.y+line.height<=play.y+1,JSON.stringify([line,play]))
  assert.ok(await page.locator('.timeline i.joins').count())
})
test('phone: a dial drag stays one undo step when a key is pressed during it',async t=>{
  const {page,tap,touch,panel,score}=await studio(t,'phone','Prism',undefined,watchTaps)
  await panel('Feel')
  const dial=page.getByRole('slider',{name:'Space',exact:true})
  await dial.scrollIntoViewIfNeeded()
  const before=await score(),box=await dial.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
  await touch('touchStart',x,y)
  for(let i=1;i<=3;i++)await touch('touchMove',x,y-12*i)
  await page.keyboard.down('Shift')
  for(let i=4;i<=6;i++)await touch('touchMove',x,y-12*i)
  await page.keyboard.up('Shift')
  await touch('touchEnd')
  const dragged=await score()
  assert.ok(dragged.space>before.space,'Space rose')
  // A tap right after a swipe can be taken as a fling stop with no click; pause as a person would.
  await page.waitForTimeout(500)
  await tap('Undo')
  await page.locator('section [role=status]').filter({hasText:/^Undone$/}).waitFor()
  assert.deepEqual(await score(),before,'one Undo removes the whole drag · '+await tapLog(page))
  assert.equal(await page.getByRole('button',{name:'Undo',exact:true}).isDisabled(),true,'and it was the only step')
})
test('iPhone: the Night mode sheet says that sound stops when the screen locks',async t=>{
  const {page,tap}=await studio(t,'phone','Long Arc','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
  await tap('More tools')
  await tap('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  // Night mode loads on first use: its sheet holds a placeholder until then.
  await sheet.getByRole('button',{name:'Screen saver',exact:true}).waitFor()
  assert.match(await sheet.innerText(),/sound stops when the screen locks\. Keep the screen on \(Night dims it\) and plug in/)
  await audit(page,'iPhone Night sheet')
})
test('phone: Shuffle options, Back, Forward and Shuffled shape work by touch from the tools, and fit the screen',async t=>{
  const {page,tap,score,panel:openPanel}=await studio(t)
  const panel=page.locator('.shufflePanel')
  const chip=name=>panel.getByRole('button',{name,exact:true})
  const before=await score()
  await tap('More tools')
  for(const name of ['Back to previous scene','Shuffle','Shuffle options','Forward to next scene'])assert.ok(await page.getByRole('button',{name,exact:true}).isVisible(),name)
  await tap('Shuffle options')
  await panel.waitFor()
  const box=await panel.boundingBox(),size=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=size.width&&box.y>=0&&box.y+box.height<=size.height,'the panel fits the screen')
  await audit(page,'phone shuffle options')
  await chip('Night').tap()
  await chip('Keep key').tap()
  await chip('Shuffle now').tap()
  const shuffled=await score()
  assert.equal(shuffled.discoveryOptions.mood,'Night')
  assert.equal(shuffled.root,before.root)
  await chip('More like this').tap()
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name!==name,shuffled.name)
  const like=await score()
  assert.deepEqual([like.discoveryOptions.mood,like.root,!!like.ensemble],['Night',shuffled.root,!!shuffled.ensemble])
  // One more shape than the scene had: some shuffles come with two or three.
  await tap('Close shuffle options')
  await openPanel('Scene')
  await page.locator('.addShape summary').tap()
  await tap('Shuffled shape')
  const shapes=(like.stack?.length??1)+1
  assert.equal((await score()).stack.length,shapes)
  await tap('Play')
  await page.waitForFunction(()=>document.querySelector('section [role=status]').textContent==='Playing')
  await page.waitForTimeout(400)
  await tap('Pause')
  await tap('Back to previous scene')
  assert.equal((await score()).name,shuffled.name)
  await tap('Back to previous scene')
  assert.deepEqual(await score(),before)
  await tap('Forward to next scene')
  await tap('Forward to next scene')
  assert.equal((await score()).stack.length,shapes,'Forward returns the scene with its layer')
  await page.reload()
  await tap('More tools')
  await tap('Shuffle options')
  assert.equal(await chip('Night').getAttribute('aria-pressed'),'true','options persist')
  await tap('Close shuffle options')
  await tap('Back to previous scene')
  assert.equal((await score()).name,shuffled.name,'the scenes behind survive a reload')
})
test('phone: the Notes range in Shuffle options reaches 48, and says so',async t=>{
  const phone='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
  const {page,tap,score}=await studio(t,'phone','Long Arc',phone)
  const panel=page.locator('.shufflePanel')
  await tap('More tools')
  await tap('Shuffle options')
  await panel.waitFor()
  const fewest=panel.getByRole('slider',{name:'Fewest notes',exact:true}),most=panel.getByRole('slider',{name:'Most notes',exact:true})
  assert.deepEqual([await fewest.getAttribute('max'),await most.getAttribute('max')],['48','48'])
  assert.match(await panel.locator('.notesCap').innerText(),/Up to 48 on this phone/)
  await most.fill('48')
  await fewest.fill('40')
  assert.equal(await panel.locator('.notesRange output').innerText(),'40–48')
  await panel.getByRole('button',{name:'Shuffle now',exact:true}).tap()
  const s=await score()
  const size=s.ensemble?s.ensemble.notes*s.ensemble.groups*s.ensemble.copies:s.count
  assert.deepEqual(s.discoveryOptions,{notes:[40,48]})
  assert.ok(size>=40&&size<=48,`seed ${s.seed}: ${size}`)
  const box=await panel.boundingBox(),view=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=view.width,'the panel fits the screen')
  await audit(page,'phone shuffle notes cap')
})
test('phone: Orbital voices offers up to 48 voices and says why',async t=>{
  const phone='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
  const {page,panel,score}=await studio(t,'phone','Long Arc',phone)
  await panel('Rhythm')
  const voices=page.locator('label').filter({has:page.locator('[data-help="Orbital voices"]')}).locator('input[type=range]')
  assert.equal(await voices.getAttribute('max'),'48')
  await voices.fill('48')
  const s=await score()
  assert.equal(s.count,48);assert.equal(s.layers.length,48)
  assert.match(await page.locator('body').innerText(),/Up to 48 voices on this device/)
  await audit(page,'phone 48 voices')
  // 48 voice buttons in Parts stay touch-sized and nothing scrolls sideways; Add is off at the cap.
  await panel('Parts')
  assert.equal(await page.locator('.voices button').count(),48)
  assert.equal(await page.getByRole('button',{name:'Add voice',exact:true}).isDisabled(),true)
  await audit(page,'phone 48 voices Layers')
})

// Add sits above the voice grid in the Parts sheet: tapping one spot again
// and again adds a voice each time, and the button never moves.
test('phone: Add stays put above the voice grid, and each tap at one spot adds a voice',async t=>{
  const {page,panel,poke,score}=await studio(t,'phone','Singing Sand')
  await panel('Parts')
  const add=page.getByRole('button',{name:'Add voice',exact:true})
  await add.scrollIntoViewIfNeeded()
  const box=await add.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
  // Where it is laid out (a pressed button shrinks a little: :active).
  const spot=()=>add.evaluate(el=>{const r=el.parentElement.getBoundingClientRect();return [r.x,r.y,el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight]})
  const at=await spot(),base=(await score()).count
  const stored=n=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].count===n,n)
  for(let k=1;k<=8;k++){
    await poke(x,y)
    await stored(base+k)
    assert.deepEqual(await spot(),at,'Add moved after tap '+k)
  }
  assert.equal(await page.locator('.voices button').count(),base+8)
  await audit(page,'phone Parts after Add')
})

test('phone: About this scene opens as a panel by touch, and a setting opens its control',async t=>{
  const {page,tap,score}=await studio(t,'phone','Midnight Rain')
  const before=await score(),panel=page.getByRole('dialog',{name:'About this scene'})
  await tap('About this scene')
  await panel.getByText(/^Steady rain at night/).waitFor()
  assert.ok(await page.locator('.storyLine').isHidden())
  const [box,stage,size]=[await panel.boundingBox(),await page.locator('.artboard').boundingBox(),page.viewportSize()]
  assert.ok(box.x>=0&&box.x+box.width<=size.width&&box.y+box.height<=size.height&&stage.height>120&&stage.y+stage.height<=box.y,'the stage shows above the panel')
  await audit(page,'phone story')
  const light=panel.getByRole('button',{name:/^Rain in daylight/})
  await light.tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].scale==='Pentatonic')
  await light.tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].scale==='Minor pentatonic')
  assert.deepEqual(await score(),before)
  // The story hides the timeline, so Find a tool closes it to show one.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Next alignment');await search.press('Enter')
  await page.locator('[data-tool="Next alignment"]:focus').waitFor()
  await tap('About this scene')
  // The control's own panel takes the story's place.
  await panel.getByRole('button',{name:/^Open Orbital voices/}).tap()
  await page.waitForFunction(()=>document.activeElement?.closest('aside'))
  await panel.waitFor({state:'detached'})
})
test('phone: a shared link opens its scene over the last one, and Share uses the share sheet',async t=>{
  const share=()=>{
    Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data},configurable:true})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}},configurable:true})
  }
  const {page,tap,score,panel}=await studio(t,'phone','Sixfold',undefined,share)
  const before=await score(),home=server.resolvedUrls.local[0]
  await page.goto(home+'?d=4242&v='+latestVersion)
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 4242'))
  const opened=await score()
  assert.deepEqual(opened,JSON.parse(JSON.stringify(fresh(recallDiscovery(4242,before.volume,latestVersion)))))
  await page.waitForURL(home+'?d=4242&v='+latestVersion)
  // The title is one line on a phone; the tag beside it carries the number and version.
  await page.locator('.heading .versionTag').filter({hasText:'#4242 · v'+latestVersion}).waitFor()
  await tap('More tools')
  await tap('Back to previous scene')
  assert.deepEqual(await score(),before)
  await tap('Forward to next scene')
  assert.deepEqual(await score(),opened)
  await tap('More tools')
  // Share is always in the header, beside ⋯.
  await tap('Share')
  await page.waitForFunction(()=>window.shared)
  assert.deepEqual(await page.evaluate(()=>window.shared),{title:'Resonance · Discovery 4242 · v'+latestVersion,url:home+'?d=4242&v='+latestVersion})
  const dialog=page.getByRole('dialog',{name:'Share'})
  assert.equal(await dialog.getByRole('textbox',{name:'Share link'}).inputValue(),home+'?d=4242&v='+latestVersion)
  const box=await dialog.boundingBox(),size=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=size.width&&box.y>=0&&box.y+box.height<=size.height,'the share panel fits the screen')
  await audit(page,'phone share')
  await dialog.getByRole('button',{name:'Copy link'}).tap()
  await page.waitForFunction(()=>window.copied)
  await tap('Close share')
  // Open discovery # in the Scene panel's Library, by touch.
  await panel('Scene')
  await page.locator('.library summary').tap()
  await audit(page,'phone library')
  const input=page.locator('.library').getByRole('textbox',{name:'Open discovery number'})
  await input.tap()
  await input.fill('808')
  await page.locator('.library').getByRole('button',{name:'Open',exact:true}).tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 808 '))
  assert.deepEqual(await score(),JSON.parse(JSON.stringify(fresh(recallDiscovery(808,before.volume,latestVersion)))))
  // A built-in composition by name, then a link this app cannot open: the reason comes first on the one-line status.
  await page.goto(home+'?p=Low+Tide')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Low Tide')
  await page.waitForURL(home+'?p=low-tide')
  const tide=await score()
  await page.goto(home+'?d=12&v='+(latestVersion+1))
  await page.locator('section [role=status]').filter({hasText:/^Link needs Discovery v\d+ .*Showing your last scene\.$/}).waitFor()
  await page.waitForURL(home+'?p=low-tide')
  assert.deepEqual(await score(),tide)
})
test('phone: Randomize in the ⋯ tools draws a random scene by touch, keeps the volume and caps it at 48',async t=>{
  const phone='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
  const {page,tap,score}=await studio(t,'phone','Sixfold',phone)
  const before=await score()
  await tap('More tools')
  const randomize=page.getByRole('button',{name:'Randomize scene',exact:true})
  assert.ok(await randomize.isVisible())
  await audit(page,'phone tools with Randomize')
  await randomize.tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Random #'))
  const drawn=await score()
  const size=drawn.ensemble?drawn.ensemble.notes*drawn.ensemble.groups*drawn.ensemble.copies:drawn.count
  assert.equal(drawn.volume,before.volume)
  assert.deepEqual(drawn.randomOptions,{most:48},'the phone cap is stored, so the scene rebuilds the same elsewhere')
  assert.ok(size<=48,String(size))
  assert.match(await page.locator('section [role=status]').innerText(),/drawn by chance/)
  await tap('Back to previous scene')
  assert.deepEqual(await score(),before)
})
// New scene (NEW-SCENE) on a phone: a bottom sheet over the dock, the stage still in view.
test('phone: New scene in the ⋯ tools steps through by touch in a bottom sheet that keeps the stage in view and fits touch targets',async t=>{
  const {page,tap,score}=await studio(t,'phone','Sixfold',undefined,()=>{Math.random=()=>.4242})
  const key='resonance.library.v1.last',raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
  async function choose(act){const before=await raw();await act();await page.waitForFunction(([k,b])=>localStorage.getItem(k)!==b,[key,before])}
  const before=await score()
  await tap('More tools')
  await choose(()=>tap('New scene'))
  const maker=page.locator('aside .maker'),own=name=>maker.getByRole('button',{name,exact:true})
  await maker.first().waitFor()
  const stage=await page.locator('canvas').boundingBox(),sheet=await page.locator('aside').boundingBox()
  assert.ok(stage.height>=150&&stage.y+stage.height<=sheet.y+1,'the stage stays visible above the sheet')
  await audit(page,'phone New scene step 1')
  await choose(()=>maker.getByRole('button',{name:'Motion Pendulums',exact:true}).tap())
  assert.equal((await score()).view,'Pendulums')
  for(let step=2;step<=6;step++){
    await own('Next step').tap()
    await maker.getByRole('heading',{name:new RegExp('^'+step+' · ')}).waitFor()
    await audit(page,'phone New scene step '+step)
  }
  await choose(()=>maker.getByRole('button',{name:'Palette Glacier',exact:true}).tap())
  assert.equal((await score()).palette,'Glacier')
  // The progress row jumps between steps.
  await own('Step 3 · How they meet').tap()
  await choose(()=>own('Apart').tap())
  assert.equal((await score()).start,'Apart')
  await own('Step 6 · Colour and light').tap()
  await own('Finish').tap()
  await maker.first().waitFor({state:'detached'})
  const made=await score()
  assert.notDeepEqual(made,before)
  await page.reload()
  assert.deepEqual(await score(),made)
})
// Layers (LAYERS-PANEL): on a phone the list sits in the Scene panel, with touch-sized rows.
test('phone: the Layers list in the Scene panel picks a layer and fits touch targets',async t=>{
  const {page,tap,panel,button}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await page.waitForFunction(`${read}.name.startsWith('Discovery 14184')`,undefined,{polling:50,timeout:5000})
  await panel('Scene')
  await page.locator('.layerRows>li').nth(1).waitFor()
  await tap('Show groups of Halo')
  await page.locator('[data-layer="1"] .groupRows').waitFor()
  await audit(page,'phone Layers')
  await page.locator('[data-layer="1"] .layerName').tap()
  await page.locator('[data-layer="1"] .layerName[aria-pressed=true]').waitFor()
  // The Scene panel stays open; the editor then edits Halo.
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
  await panel('Rhythm')
  await page.locator('.editScope').filter({hasText:'Halo'}).waitFor()
  // Find a tool opens the Scene panel at the selected row's tools.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Lock layer');await search.press('Enter')
  await page.locator('[data-layer="1"] .layerLock:focus').waitFor()
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
  // A touch tablet in landscape keeps the narrow desktop rail: the row's tools take a second line.
  const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true})
  t.after(()=>context.close())
  const tablet=await context.newPage()
  tablet.setDefaultTimeout(15000)
  await tablet.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await tablet.getByRole('button',{name:'Skip',exact:true}).tap()
  await tablet.locator('.layerRows>li').nth(1).waitFor()
  await tablet.getByRole('button',{name:'Show groups of Main',exact:true}).tap()
  await tablet.locator('[data-layer="0"] .groupRows').waitFor()
  await audit(tablet,'tablet landscape Layers')
})
// A shape's own sound and mix on a phone (SHAPE-OWN, EDIT-SCOPE): the Editing line stays at the top of the sheet.
test('phone: a picked shape shows its own Music, Mix and Visuals in the sheet, the Editing line names it above the scroll, and Whole scene goes back',async t=>{
  const {page,tap,panel,button}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  await panel('Scene')
  await page.locator('[data-layer="1"] .layerName').tap()
  await page.locator('[data-layer="1"] .layerName[aria-pressed=true]').waitFor()
  await panel('Music')
  const scope=page.locator('.editScope')
  await scope.filter({hasText:'Halo'}).waitFor()
  await audit(page,'phone shape Music')
  const attack=page.getByRole('slider',{name:'Attack',exact:true})
  await attack.focus();await page.keyboard.press('ArrowUp')
  await stored(`${read}.stack[1].own?.includes('attack')`)
  await page.locator('.dial').filter({has:page.locator('[data-help="Attack"]')}).locator('.ownMark.own').waitFor()
  // Scrolled to the end of the tab, the Editing line is still in sight above it.
  await page.locator('.inspector').evaluate(el=>el.scrollTo({top:el.scrollHeight}))
  const box=await scope.boundingBox(),sheet=await page.locator('aside').boundingBox()
  assert.ok(box&&box.y>=sheet.y&&box.y+box.height<=sheet.y+sheet.height&&box.y<sheet.y+120,JSON.stringify([box,sheet]))
  assert.ok(await page.locator('.wholeScene').isVisible())
  await panel('Mix')
  await scope.filter({hasText:'Halo'}).waitFor()
  await page.getByRole('slider',{name:'Shape pan',exact:true}).waitFor()
  await audit(page,'phone shape Mix')
  await panel('Visuals')
  await scope.filter({hasText:'Halo'}).waitFor()
  const trail=page.getByRole('slider',{name:'Trail',exact:true})
  await trail.focus();await page.keyboard.press('End')
  await stored(`${read}.stack[1].own?.includes('trail')&&${read}.trail<100`)
  await audit(page,'phone shape Visuals')
  await tap('Reset look to scene')
  await stored(`${read}.stack[1].content.trail===${read}.trail`)
  await panel('Mix')
  await tap('Whole scene')
  await page.waitForFunction(()=>!document.querySelector('.editScope').textContent.includes('Halo'))
  assert.equal(await page.getByRole('slider',{name:'Shape pan',exact:true}).count(),0)
  assert.match(await scope.innerText(),/whole scene/)
})
// Edit shapes on a phone (SHAPE-LAYERS): pick in the Scene panel, then one tap to the properties and one back.
test('phone: Layers, then Edit shapes, opens the picked shape\'s properties; Back to Layers, Add shape and the handles work by touch',async t=>{
  const {page,tap,panel,button,drag,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  await panel('Scene')
  await page.locator('[data-layer="1"] .layerName').tap()
  await page.locator('[data-layer="1"] .layerName[aria-pressed=true]').waitFor()
  await audit(page,'phone Layers tools')
  await tap('Edit shapes')
  // The editor sheet shows Halo's properties, named in its bar.
  await page.locator('aside .sheetBar strong').filter({hasText:'Shape · Halo'}).waitFor()
  await page.locator('aside .shapeTitle').filter({hasText:'Shape · Halo'}).waitFor()
  assert.equal(await page.getByLabel('Layer name',{exact:true}).inputValue(),'Halo')
  await audit(page,'phone shape properties')
  // The frame's handles work by touch.
  const angle=(await score()).stack[1].angle
  await drag(page.locator('[aria-label="Rotate shape"]'),40,30)
  await stored(`${read}.stack[1].angle!==${angle}`)
  // Back to Layers: the list, with Halo still picked.
  await page.waitForTimeout(500)
  await tap('Back to Layers')
  assert.equal(await button('Scene').getAttribute('aria-pressed'),'true')
  await page.locator('[data-layer="1"] .layerName[aria-pressed=true]').waitFor()
  // Editing stays on there: pick Main, and Edit shapes shows its properties again in one tap.
  await page.locator('[data-layer="0"] .layerName').tap()
  await tap('Edit shapes')
  await page.locator('aside .sheetBar strong').filter({hasText:'Shape · Main'}).waitFor()
  await page.locator('.handles .move').waitFor({state:'attached'})
  await tap('Back to Layers')
  // Add shape opens in place; a tile adds a layer and opens its properties.
  await page.locator('.addShape summary').tap()
  await page.locator('.addTiles').first().waitFor()
  await audit(page,'phone Add shape')
  await tap('Add Circle')
  await stored(`${read}.stack.length===3`)
  const added=(await score()).stack.find(a=>a.id>1)
  assert.equal(added.content.ensemble.path,'Circle')
  await page.locator('aside .shapeTitle').filter({hasText:'Shape · '+added.title}).waitFor()
})
// Phone Edit shapes (review 2026-12-22, decision 6): a Done editing chip on the stage ends it, and
// closing the panel ends it too, so a drag on the stage never moves a shape out of sight.
test('phone: Done editing on the stage ends Edit shapes, closing the panel ends it too, and a stage drag then moves no shape',async t=>{
  const {page,tap,panel,button,drag,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  await panel('Scene')
  await page.locator('[data-layer="1"] .layerName').tap()
  await tap('Edit shapes')
  await page.locator('.handles .move').waitFor({state:'attached'})
  // The chip sits on the stage, touch-sized and uncovered.
  const chip=button('Done editing')
  const hit=await chip.evaluate(b=>{const r=b.getBoundingClientRect(),stage=document.querySelector('.artboard').getBoundingClientRect()
    return {inside:r.top>=stage.top&&r.bottom<=stage.bottom&&r.left>=stage.left&&r.right<=stage.right,top:b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),h:b.offsetHeight}})
  assert.deepEqual(hit,{inside:true,top:true,h:hit.h},JSON.stringify(hit))
  assert.ok(hit.h>=44,'Done editing is '+hit.h+' px tall')
  await audit(page,'phone Done editing')
  // Back to Layers keeps editing (Edit is lit there), with the chip still on the stage.
  await tap('Back to Layers')
  assert.equal(await button('Edit shapes').getAttribute('aria-pressed'),'true')
  assert.ok(await chip.isVisible())
  await tap('Done editing')
  await page.locator('.handles').waitFor({state:'detached'})
  assert.equal(await button('Edit shapes').getAttribute('aria-pressed'),'false')
  assert.equal(await chip.count(),0)
  // Edit again, then close the panel: editing ends with it.
  await tap('Edit shapes')
  await page.locator('.handles .move').waitFor({state:'attached'})
  await page.locator('aside').getByRole('button',{name:'Close panel',exact:true}).tap()
  await page.locator('.handles').waitFor({state:'detached'})
  assert.equal(await chip.count(),0)
  // A drag on the stage now moves no shape.
  const frames=s=>s.stack.map(a=>[a.x,a.y,a.sx,a.sy,a.angle].join())
  const before=frames(await score())
  await drag(page.locator('section canvas').first(),70,50)
  assert.deepEqual(frames(await score()),before)
})
// The Studio guide on a phone (review 2026-12-22, decision 9): one line at the top of the panel, so the
// controls a step names show below it and Continue is never covered.
test('phone: the guide is one line at the top of the panel, Continue is never covered, and a tap unfolds it',async t=>{
  const {page,tap,button}=await studio(t,'phone','Low Tide')
  await tap('More tools')
  await tap('Guide')
  const guide=page.locator('.guide')
  for(let i=0;i<17;i++){
    await guide.filter({hasText:(i+1)+'/17 · '}).waitFor()
    // The step's tab and sheet may still be settling on a slower machine (CI): wait for the layout
    // to come to rest before judging, rather than reading it once.
    const measure=()=>page.evaluate(()=>{
      const g=document.querySelector('.guide'),next=[...g.querySelectorAll('button')].find(b=>/^(Continue|Finish)$/.test(b.textContent.trim()))
      const r=next.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      return {height:g.offsetHeight,covered:!next.contains(hit),inView:r.top>=0&&r.bottom<=innerHeight,text:getComputedStyle(g.querySelector('p')).display,
        by:hit&&!next.contains(hit)?hit.outerHTML.slice(0,160):hit?'':'nothing, at x '+Math.round(r.left)+'–'+Math.round(r.right)+' of '+innerWidth+' ('+[...g.querySelectorAll(':scope>*,:scope>*>*')].filter(e=>e.offsetWidth).map(e=>(e.className||e.tagName)+' '+e.offsetWidth).join(', ')+')'}
    })
    let m=await measure()
    for(const end=Date.now()+5000;(m.covered||!m.inView)&&Date.now()<end;m=await measure())await page.waitForTimeout(50)
    const at='step '+(i+1)+': '
    assert.ok(m.height<=60,at+'the folded guide is '+m.height+' px tall')
    assert.equal(m.covered,false,at+'Continue is covered by '+m.by)
    assert.equal(m.inView,true,at+'Continue is off screen')
    assert.equal(m.text,'none',at+'the text is folded')
    // Step 4 names the voices and Solo: the voices show under the guide.
    if(i===3)assert.ok(await page.locator('.voices button').first().evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),'step 4 hides the voices')
    if(i===14){
      // Unfolded, the longest step scrolls with the panel, so Continue can still be reached.
      await page.locator('.guideFold').tap()
      await page.locator('.guide.open p').waitFor()
      assert.ok(await page.locator('.guide.open .guideNav .accent').evaluate(b=>{b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect()
        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),at+'Continue is covered when unfolded')
      await page.locator('.guideFold').scrollIntoViewIfNeeded()
      await page.locator('.guideFold').tap()
      await page.locator('.guide:not(.open)').waitFor()
    }
    if(i===5){
      // A tap on the title unfolds the text and Skip; another folds it again.
      await page.locator('.guideFold').tap()
      await page.locator('.guide.open p').waitFor()
      assert.ok(await button('Skip').isVisible())
      await page.locator('.guideFold').tap()
      await page.locator('.guide:not(.open)').waitFor()
    }
    await tap(i===16?'Finish':'Continue')
  }
  await guide.waitFor({state:'detached'})
  await audit(page,'phone after the guide')
})
// Sound designer on a phone (SOUND-DESIGNER): in the Music sheet, with 44 px keys that play by touch.
test('phone: the Sound designer opens in the Music sheet and its keyboard keys are 44 px touch targets',async t=>{
  const {page,panel}=await studio(t,'phone','Low Tide')
  await panel('Parts')
  await page.locator('label').filter({has:page.locator('[data-help="Part instrument"]')}).locator('select').selectOption('Design a sound…')
  await page.locator('aside .sheetBar strong').filter({hasText:'Music'}).waitFor()
  await page.locator('.soundDesigner[open]').waitFor()
  await page.locator('.keyStrip').scrollIntoViewIfNeeded()
  await audit(page,'phone Sound designer')
  const sizes=await page.locator('.keyStrip button').evaluateAll(keys=>keys.map(k=>[k.offsetWidth,k.offsetHeight]))
  assert.equal(sizes.length,25)
  assert.ok(sizes.every(([w,h])=>w>=44&&h>=44),JSON.stringify(sizes))
  // The strip scrolls inside its box; the page never scrolls sideways.
  assert.ok(await page.locator('.keyStrip').evaluate(s=>s.scrollWidth>s.clientWidth&&document.scrollingElement.scrollWidth<=innerWidth))
  // A tap on a key plays it; so does a tap on Play chord.
  await page.waitForTimeout(500)
  // White keys are tapped below the black ones, as on a piano.
  await page.getByRole('button',{name:'C4',exact:true}).tap({position:{x:22,y:88}})
  await page.locator('.keyStrip[data-played="1"]').waitFor({timeout:8000})
  await page.getByRole('button',{name:'Play chord',exact:true}).tap()
  await page.locator('.keyStrip[data-played="5"]').waitFor({timeout:8000})
  // Keys shown: every one of the 88 keys is as easy to tap, and only the strip scrolls.
  await page.locator('label').filter({has:page.locator('[data-help="Keys shown"]')}).locator('select').selectOption('All 88 keys')
  const wide=await page.locator('.keyStrip button').evaluateAll(keys=>keys.map(k=>[k.offsetWidth,k.offsetHeight]))
  assert.equal(wide.length,88)
  assert.ok(wide.every(([w,h])=>w>=44&&h>=44),JSON.stringify(wide))
  assert.ok(await page.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth))
})
// Listen to sounds on a phone (SOUND-AUDITION): the list is a sheet with 44 px rows; ▶ on a row
// plays it without choosing, and a tap on its name chooses it.
test('phone: ▶ on a row plays a sound and a tap on its name chooses it, with 44 px targets',async t=>{
  const {page,panel,score}=await studio(t,'phone','Low Tide')
  await panel('Music')
  const listen=page.getByRole('button',{name:'Listen and choose · Instrument',exact:true})
  await listen.scrollIntoViewIfNeeded()
  await audit(page,'phone instrument menus')
  await listen.tap()
  const list=page.getByRole('listbox',{name:'Instrument',exact:true})
  await list.waitFor()
  const heard=above=>page.waitForFunction(n=>Number(document.querySelector('.soundList [role=listbox]')?.dataset.heard)>n,above)
  await heard(0)
  const box=await page.locator('.soundList').boundingBox(),size=page.viewportSize()
  assert.ok(box.x>=0&&box.x+box.width<=size.width&&box.y>=0&&box.y+box.height<=size.height,'the list fits the screen '+JSON.stringify(box))
  const rows=await list.locator('.soundOption').evaluateAll(r=>r.map(o=>[o.offsetHeight,o.querySelector('.hear').offsetWidth]))
  assert.ok(rows.length>=18&&rows.every(([h,w])=>h>=44&&w>=44),JSON.stringify(rows))
  await audit(page,'phone sound list')
  const harp=list.getByRole('option',{name:/^Harp/})
  // The tap lands on the row, not on what is behind the sheet.
  await harp.scrollIntoViewIfNeeded()
  const target=await harp.locator('.hear').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})
  assert.ok(target,'▶ is not covered')
  const n=Number(await list.getAttribute('data-heard'))
  await harp.locator('.hear').tap()
  await heard(n)
  assert.equal((await score()).sound,'Felt')
  await harp.locator('.soundName').tap()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound==='Harp')
  await list.waitFor({state:'detached'})
  // A tap outside closes the list and keeps the sound.
  await listen.tap()
  await list.waitFor()
  await page.locator('section h1').tap()
  await list.waitFor({state:'detached'})
  assert.equal((await score()).sound,'Harp')
})
// Motion on a phone (MOTION): Hold still is on the stage at 44 px, clear of the transport, and a tap turns it on and off.
test('phone: Hold still sits on the stage while the scene has Motion, and a tap stops and frees the figure',async t=>{
  const {page,panel,tap}=await studio(t,'phone','Low Tide'),motion=page.locator('label').filter({has:page.locator('[data-help="Motion"]')}).locator('select')
  await panel('Visuals')
  await motion.selectOption('Sway')
  const hold=page.locator('.artboard .holdStill')
  await hold.waitFor()
  await audit(page,'phone Movement & background')
  await tap('Visuals')
  await hold.tap()
  await page.locator('.holdStill[aria-pressed="true"]').waitFor()
  await hold.tap()
  await page.locator('.holdStill[aria-pressed="false"]').waitFor()
  await panel('Visuals')
  await motion.selectOption('Still')
  await hold.waitFor({state:'detached'})
})

test('phone: Key and pitch opens from the key under the stage and fits the screen',async t=>{
  const {page,tap,score}=await studio(t,'phone','Still Water')
  const sheet=page.locator('.dock button[aria-pressed="true"]')
  if(await sheet.count())await sheet.first().tap()
  await page.locator('.keyButton').tap()
  const panel=page.getByRole('dialog',{name:'Key and pitch'}),box=await panel.boundingBox(),{width,height}=page.viewportSize()
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify(box))
  await audit(page,'phone Key and pitch')
  await tap('Down a whole tone')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].transpose===-2)
  assert.equal((await score()).transpose,-2)
  await tap('Close key and pitch')
  await panel.waitFor({state:'detached'})
  // A small phone scrolls it; one held sideways has no readouts, so Find a tool opens Transpose in Music.
  await page.setViewportSize({width:320,height:568})
  await page.locator('.keyButton').tap()
  assert.ok((await panel.boundingBox()).y>=0,'cut off at the top')
  await tap('Close key and pitch')
  await page.setViewportSize({width:844,height:390})
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Key and pitch');await search.press('Enter')
  await page.waitForFunction(()=>document.activeElement?.closest('label')?.querySelector('[data-help="Transpose"]'))
})
