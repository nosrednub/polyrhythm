// Exercise the actual React studio in a temporary browser profile on a separate
// local origin. The audio clock tests remain in *.test.mjs.
import {before,after} from 'node:test'
import {test} from './shard.mjs'
import assert from 'node:assert/strict'
import {launchBrowser} from '../scripts/browser.mjs'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build,createServer,preview} from 'vite'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {fresh,phase,nextStart,startPlan,crossings,cycleBeats,figureStart,alignClock,alignMarks} from '../src/engine/rhythm.ts'
import {voiceLanes,laneLocal} from '../src/visualizers/lanes.ts'
import {ensembleLanes,patternBody} from '../src/visualizers/ensemble.ts'
import {latestVersion,linkFor,urlFor} from '../src/engine/share.ts'
import {validateScore} from '../src/engine/library.ts'
import {presets,timeLabel,playbackBpm} from '../src/engine/score.ts'
import {pieceDefaults} from '../src/engine/piece.ts'
import {readSound,soundRef} from '../src/engine/sounds.ts'
import {walk,homeTriad,triadName} from '../src/engine/walk.ts'
import {sweepFinder,documentedDisabled,documentedNames,pageButtons,findNote} from './feature-registry.mjs'
import {stress} from './stress.mjs'
import {folded,openFolds} from './folds.mjs'
import {Player} from '../src/engine/audio.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {Lens,lensFit,motionPose} from '../src/visualizers/lens.ts'
import {talkCacheLimit,talkMemoLimit} from '../src/engine/voice.ts'
let server,browser
before(async()=>{
  server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  await server.listen()
  browser=await launchBrowser()
  // What ended a crashed page: 5 is a failed check inside Chromium, 11 a bad memory access.
  const cdp=await browser.newBrowserCDPSession()
  await cdp.send('Target.setDiscoverTargets',{discover:true})
  cdp.on('Target.targetCrashed',e=>console.log('page crashed: '+e.status+' '+e.errorCode))
})
// Every test closes its pages (each page is its own context): none may be left holding a renderer.
after(async()=>{const open=browser?.contexts().length??0;await browser?.close();await server?.close();assert.equal(open,0,'browser contexts left open')})
// The renderer's JS heap at the end of a test, in MB (Chrome's performance.memory). The heaviest
// scenes (Randomize, 88 voices, three shapes) use about 45 MB; a runaway leak shows far above.
const heapCeiling=256
const jsHeap=page=>page.evaluate(()=>performance.memory?.usedJSHeapSize/1048576).catch(()=>undefined)
async function studio(t,scene='Sixfold',init){
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // A renderer crash (out of memory, say) is named as one, not left as a timeout.
  page.on('crash',()=>errors.push('renderer crashed'))
  page.setDefaultTimeout(15000)
  t.after(async()=>{
    const heap=await jsHeap(page)
    await page.close()
    assert.deepEqual(errors,[])
    assert.ok(!(heap>heapCeiling),'renderer JS heap '+Math.round(heap)+' MB at the end of the test')
  })
  await openFolds(page)
  if(init)await page.addInitScript(init)
  await stress(page)
  await page.goto(server.resolvedUrls.local[0])
  const button=name=>page.getByRole('button',{name,exact:true})
  const click=name=>button(name).click()
  const menu=name=>page.getByRole('combobox',{name,exact:true})
  const preset=label=>menu('Preset').selectOption({label})
  const field=name=>page.locator('label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('select')
  const score=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
  // Shuffle, and the scene it opened: its engine may still be on its way (Loading… first).
  const shuffle=async()=>{const name=(await score()).name;await click('Shuffle');await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name!==n,name)}
  await click('Skip')
  await preset(scene)
  // Feel opens first for someone new; these tests start from the detailed editors.
  await click('Rhythm')
  return {page,button,click,menu,preset,score,field,shuffle}
}
test('someone new meets Three Choirs, playing from the first press; a stored scene opens itself',async t=>{
  const page=await browser.newPage({viewport:{width:1440,height:940}}),heading=page.locator('.heading h1')
  t.after(()=>page.close())
  await page.goto(server.resolvedUrls.local[0])
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  assert.equal(await heading.innerText(),'Three Choirs')
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor()
  // Anyone who has been here keeps their own scene, Long Arc or any other.
  await page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label:'Long Arc'})
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))?.[0].name==='Long Arc')
  await page.goto('about:blank')
  await page.goto(server.resolvedUrls.local[0])
  assert.equal(await heading.innerText(),'Long Arc')
})
test('Transpose lowers the whole scene, and opening a scene keeps the Master volume',async t=>{
  const {page,click,field,preset,score}=await studio(t,'Still Water'),stored=f=>page.waitForFunction(f)
  await page.getByRole('slider',{name:'Master volume',exact:true}).fill('83')
  await preset('Prism')
  await stored(()=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.name==='Prism'&&s.volume===83})
  assert.equal(await page.getByRole('combobox',{name:'Preset',exact:true}).locator('option:checked').innerText(),'Prism')
  await page.reload()
  assert.equal(await page.getByRole('combobox',{name:'Preset',exact:true}).locator('option:checked').innerText(),'Prism')
  const before=await score()
  await click('Music')
  await field('Transpose').selectOption({label:'Down a 5th'})
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].transpose===-7)
  assert.ok(await page.getByText('Tonality · down a 5th').isVisible())
  await field('Transpose').selectOption({label:'As written'})
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].transpose===undefined)
  assert.deepEqual(await score(),before)
})
test('disabling and restoring harmony keeps the edited sequence',async t=>{
  const {page,menu,click,score}=await studio(t)
  await click('Music')
  await click('Add chord')
  await menu('Chord 9').selectOption('4')
  const expected=(await score()).progression
  assert.equal(expected.length,9)
  await click('On')
  assert.equal((await score()).progression,undefined)
  await page.reload()
  await click('Music')
  await click('Off')
  assert.deepEqual((await score()).progression,expected)
})
test('navigation remains available when moving between compositions',async t=>{
  const {page,preset}=await studio(t,'Low Tide')
  const tabs=()=>page.locator('nav button').allTextContents()
  // The Christmas scenes are a group of their own, last of the built-ins.
  assert.deepEqual(await page.getByRole('combobox',{name:'Preset',exact:true}).evaluate(m=>[...m.children].slice(-1).map(g=>[g.label,g.children.length,g.children[0].textContent])),[['Christmas',6,'Silent Night']])
  const original=await tabs()
  await preset('Sixfold')
  assert.deepEqual(await tabs(),original)
  assert.deepEqual(original,['Feel','Rhythm','Parts','Music','Mix','Visuals'])
})
test('the guide opens the layer tools it describes in a grouped scene',async t=>{
  const {page,click,button}=await studio(t)
  await click('Guide')
  for(let i=0;i<3;i++)await click('Continue')
  assert.ok(await button('Solo').isVisible(),await page.locator('.guide').innerText())
})
test('every guide step opens the tab and panel of the controls it names, for voices, groups and a Conversation',async t=>{
  const {page,click,preset}=await studio(t,'Low Tide')
  // 'Name' is a button with that exact name; anything else is a CSS selector.
  const find=c=>/^[A-Z0-9]/.test(c)?page.getByRole('button',{name:c,exact:true}):page.locator(c)
  const guide=page.locator('.guide')
  async function tour(plan,check){
    await click('Guide')
    for(let i=0;i<17;i++){
      await guide.filter({hasText:'Studio guide　'+(i+1)+' / 17'}).waitFor()
      const [tab,...controls]=plan[i]??[]
      for(const c of tab?[tab,...controls]:[])try{
        await (c!==tab?find(c):tab==='Design'?page.locator('.layersEdit[aria-pressed="true"]'):
          page.locator('nav[aria-label="Editing tools"] button[aria-pressed="true"]',{hasText:tab})).first().waitFor()
      }catch{assert.fail('Guide step '+(i+1)+' ('+await guide.locator('strong').innerText()+') does not show '+(c===tab?'the '+tab+' tab':c))}
      await check?.(i,await guide.innerText())
      // Steps that name the scene rail show it again: hide it before them.
      if(plan[i+1]?.rail){
        const toggle=page.getByRole('button',{name:'Scene panel',exact:true})
        await toggle.click()
        assert.equal(await toggle.getAttribute('aria-expanded'),'false','the scene rail is hidden before step '+(i+2))
      }
      await click(i===16?'Finish':'Continue')
    }
    await guide.waitFor({state:'detached'})
  }
  const rail=(...a)=>Object.assign(a,{rail:true})
  await tour({
    0:['Feel','aside [data-help="Pace"]','.moods'],1:['Feel','Faster','Slower'],
    2:['Feel','[data-tool="Shuffle"]','[data-tool="Shuffle options"]','[data-tool="Randomize scene"]','[data-tool="New scene"]'],
    3:['Parts','.voices button','Solo','summary:has-text("Step pattern")','Clear solos'],
    4:['Visuals','[data-help="View"]','Chains','[data-help="Bass currents"]'],
    5:['Rhythm','[data-help="Points per turn"]','[data-help="Rotate points"]'],
    6:['Rhythm','[data-help="Start"]','Jump to together','Jump to apart'],
    7:['Rhythm','Repeating groups','Individual voices'],
    8:['Music','[data-help="Chord progression"]','[data-help="Bass instrument"]','[data-help="Bass octave"]','[data-help="Instrument"]','summary:has-text("Sound designer")'],
    9:['Parts','Add bass voice'],
    10:['Music','summary:has-text("Write progression")','summary:has-text("Harmony walk")'],
    11:['Mix','Original','Clear notes','Deep resonance','[data-help="Ambience"]'],
    12:['Mix','[data-help="Chorus"]','[data-help="Reflections"]','[data-help="Shimmer"]'],
    13:['Rhythm','Conversation','[aria-label="Preset"]'],
    14:['Design'],
    15:rail('Feel','[data-tool="Favorite"]','[data-tool="Share"]'),
    16:['Feel','input[aria-label="Find a tool"]']})
  await preset('Sixfold')
  await tour({
    3:['Parts','Solo','[data-help="Part instrument"]','Clear solos'],
    4:['Visuals','[data-help="Path"]','3D'],
    5:['Rhythm','[data-help="Points per lap"]'],
    6:['Rhythm','Individual voices'],
    8:['Music','[data-help="Advance by"]','[data-help="Chord sound"]']},
  (i,text)=>{if(i===6||i===9)assert.match(text,/belongs? to Individual voices on the left/)})
  await preset('Between the Words')
  await tour({
    3:['Parts','[data-help="Conversation part"]','Solo','Mute'],
    4:['Visuals','[data-help="Spiral angle"]','[data-help="Attention threads"]','Lattice'],
    5:['Rhythm','[data-help="Agreement"]'],
    8:['Music','[data-help="Temperature"]','[data-help="Canons"]'],
    13:['Rhythm','[data-help="Context length"]']},
  (i,text)=>{if(i===3)assert.match(text,/Conversation part/)
    if(i===5)assert.match(text,/rings/)})
})
test('view targets, custom markers and individual step edits survive group editing',async t=>{
  // Low Tide strikes at the center only; the edges toggle on.
  const {page,click,button,menu,field,score}=await studio(t,'Low Tide')
  assert.deepEqual((await score()).targets.Pendulums,[0,50])
  await click('Left edge')
  await click('Right edge')
  assert.deepEqual((await score()).targets.Pendulums,[0,25,50,75])
  await field('Note trigger').selectOption('Custom')
  await click('+ Point')
  assert.deepEqual((await score()).markers,[0,50])
  await click('Parts')
  await click('Duplicate')
  await page.getByLabel('Voice name',{exact:true}).fill('Reed')
  await field('Part instrument').selectOption('Marimba')
  await page.locator('summary').filter({hasText:'Step pattern'}).click()
  await click('Accent')
  const before=await score()
  assert.equal(before.layers[1].name,'Reed')
  assert.equal(before.layers[1].steps[0].accent,true)
  await click('Repeating groups')
  await menu('Group part').selectOption('1')
  await menu('Part instrument').selectOption('Felt')
  await click('Solo')
  assert.equal((await score()).ensemble.soloGroup,1)
  await click('Clear solos')
  await click('Individual voices')
  assert.deepEqual((await score()).layers,before.layers)
  await click('Rhythm')
  await field('Note trigger').selectOption('Geometry')
  assert.equal(await button('Center').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Left edge').getAttribute('aria-pressed'),'true')
  await click('Repeating groups')
  assert.equal((await score()).ensemble.groupLayers[1].sound,'Felt')
})
test('ducking shows its prerequisite, group pan shows its automatic spread and shapes share Music settings',async t=>{
  const {page,click,button,score,preset,field}=await studio(t,'Celestial Clockwork')
  await click('Mix')
  const duck=page.getByRole('slider',{name:'Ducking'})
  assert.equal(await duck.getAttribute('aria-disabled'),'true')
  const depth=(await score()).duckDepth
  await duck.press('ArrowUp')
  assert.equal((await score()).duckDepth,depth)
  assert.match(await page.locator('aside').innerText(),/Ducking works with Chord progression on/)
  await preset('Sixfold')
  await click('Mix')
  assert.equal(await duck.getAttribute('aria-disabled'),null)
  await click('Parts')
  const pan=page.getByRole('slider',{name:'Stereo pan'})
  assert.equal(await pan.getAttribute('aria-valuetext'),'Auto')
  assert.equal(await button('Auto spread').getAttribute('aria-pressed'),'true')
  await pan.press('ArrowUp')
  assert.equal((await score()).ensemble.groupLayers[0].pan,2)
  assert.equal(await button('Auto spread').getAttribute('aria-pressed'),'false')
  await click('Auto spread')
  assert.equal(await pan.getAttribute('aria-valuetext'),'Auto')
  assert.equal((await score()).ensemble.groupLayers[0].pan,undefined)
  await click('Edit shapes')
  await click('Duplicate shape')
  await click('Music')
  // The copy is picked, so Music shows its own settings; Whole scene sets what every shape follows.
  assert.match(await page.locator('aside').innerText(),/plays the scene’s sound unless it keeps its own/)
  await click('Whole scene')
  assert.match(await page.locator('aside').innerText(),/Every shape follows these settings unless it keeps its own/)
  await page.getByRole('slider',{name:'Attack'}).press('ArrowUp')
  await field('Second voice').selectOption('Pad')
  const s=await score()
  assert.deepEqual([s.stack[1].content.attack,s.stack[1].content.overlay],[s.attack,'Pad'])
  assert.notEqual(s.attack,8)
})
test('drift, path, camera, mix, chord clocks and speed survive a saved preset reload',async t=>{
  const {page,click,button,menu,score,preset}=await studio(t)
  await click('Play')
  await click('Slower')
  assert.equal(await menu('Speed').inputValue(),'2')
  await click('Faster');await click('Faster')
  assert.equal(await menu('Speed').inputValue(),'0.5')
  await page.getByRole('slider',{name:'Note drift'}).press('ArrowUp')
  const drift=(await score()).ensemble.noteDrift
  assert.ok(drift>700)
  await click('Lock speeds')
  assert.equal((await score()).ensemble.noteDrift,0)
  await click('Restore drift')
  assert.equal((await score()).ensemble.noteDrift,drift)
  await click('Visuals')
  for(const label of ['Pendulum','Star','Circle','Polygon','Petals'])await menu('Path').selectOption({label})
  await click('3D')
  const home=(await score()).camera
  const {x,y}=await page.locator('canvas').boundingBox()
  await page.mouse.move(x+150,y+150);await page.mouse.down()
  await page.mouse.move(x+250,y+215,{steps:3});await page.mouse.up()
  assert.notDeepEqual((await score()).camera,home)
  await click('Reset camera')
  assert.deepEqual((await score()).camera,home)
  await click('Music')
  for(const clock of ['Hold','Timer','Cycle','Strike']){
    await menu('Advance by').selectOption(clock)
    assert.equal((await score()).ensemble.clock,clock)
  }
  await menu('Strike pitch').selectOption('Incoming')
  await click('Mix');await click('Dry notes')
  assert.equal((await score()).ambienceLevel,0)
  await click('Clear notes')
  await click('Pause')
  const saved={...await score(),name:'Test pattern'}
  page.once('dialog',d=>d.accept(saved.name))
  await click('Save this scene')
  await page.locator('h1').filter({hasText:saved.name}).waitFor()
  await preset('Low Tide')
  await page.reload()
  await preset('★ Test pattern')
  await menu('Preset').locator('optgroup[label="Classical piano"]').waitFor({state:'attached'})
  assert.deepEqual(await menu('Preset').locator('optgroup').evaluateAll(g=>g.map(x=>x.label)),['Your saved scenes','Built-in scenes','Classical piano','Christmas'])
  assert.deepEqual(await score(),saved)
  assert.equal(await button('Repeating groups').getAttribute('aria-pressed'),'true')
})
test('View rhythm shows the Bell and Bow dials and stores the figure',async t=>{
  const {page,click,field,score}=await studio(t,'Still Water')
  await field('Note trigger').selectOption('View')
  assert.equal((await score()).trigger,'View')
  // Orbits shows its own dial, Gate tilt, set as View rhythm was chosen; no Bell or Bow.
  assert.equal(await page.locator('[data-help="Bell angle"],[data-help="Bow angle"]').count(),0)
  assert.equal(await page.getByRole('slider',{name:'Gate tilt'}).getAttribute('aria-valuenow'),String(figureStart.tilt))
  await click('Visuals')
  await field('View').selectOption('Pendulums')
  await click('Rhythm')
  const bell=page.getByRole('slider',{name:'Bell angle'})
  assert.equal(await bell.getAttribute('aria-valuenow'),'30')
  await bell.press('ArrowUp')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.bell===31)
  await click('Visuals')
  await field('View').selectOption('Strings')
  await click('Rhythm')
  const bow=page.getByRole('slider',{name:'Bow angle'})
  assert.equal(await bow.getAttribute('aria-valuenow'),'60')
  await bow.press('Home')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.bow===0)
  assert.deepEqual((await score()).figure,{...figureStart,bell:31,bow:0})
})
// VIEW-OFFER: an offer, never automatic.
test('picking a view offers its own rhythm on the stage: one press plays it, one Undo step, and back',async t=>{
  const {page,click,button,field,score}=await studio(t,'Still Water'),stored=f=>page.waitForFunction(f)
  const chip=page.locator('.viewOffer'),play=chip.getByRole('button',{name:"Play this view's rhythm"})
  assert.equal(await chip.count(),0,'nothing is offered before a view is picked')
  await button('Choose Pendulums').click()
  await play.waitFor()
  assert.equal((await score()).trigger??'Top','Top','picking a view leaves the rhythm alone')
  await play.click()
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].trigger==='View')
  await click('Undo')
  await play.waitFor()
  assert.equal((await score()).view,'Pendulums')
  assert.equal((await score()).trigger??'Top','Top')
  // Back returns to the trigger it came from, from the stage or from Visuals.
  await click('Rhythm')
  await field('Note trigger').selectOption('Geometry')
  await play.click()
  await chip.getByRole('button',{name:'Back to Follow geometry'}).waitFor()
  await click('Visuals')
  await page.locator('.inspector').getByRole('button',{name:'Back to Follow geometry'}).click()
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].trigger==='Geometry')
  // Plate has no rhythm of its own, so nothing is offered in either place.
  await field('View').selectOption('Plate')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Plate')
  await page.locator('.inspector').getByRole('button',{name:"Play this view's rhythm"}).waitFor({state:'detached'})
  assert.equal(await chip.count(),0)
  // × hides it on the stage until another view is picked.
  await field('View').selectOption('Strings')
  await chip.getByRole('button',{name:'Hide this offer'}).click()
  assert.equal(await chip.count(),0)
  await field('View').selectOption('Ripples')
  await play.waitFor()
  await click('Zen')
  await chip.waitFor({state:'detached'})
})
// Farey (docs/FEATURES.md, VIEWS and VIEW-RHYTHM): Mediant opens on it, and Voices per fraction shares its strikes out.
test('Farey: Mediant draws its circles, Voices per fraction thins the strikes, and it survives a reload',async t=>{
  const {page,click,score}=await studio(t,'Mediant'),stored=share=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.share===n,share)
  const strikes=s=>crossings(s,0,cycleBeats(s)).length,choice=name=>page.locator('.choices [data-help="Voices per fraction"]').filter({hasText:name})
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  await page.waitForFunction(()=>window.__resonance?.counters().farey.beads===172)
  await click('Rhythm')
  assert.equal(await choice('1').getAttribute('aria-pressed'),'true')
  const one=strikes(await score())
  await choice('2').click();await stored(2)
  const two=strikes(await score())
  await choice('All').click();await stored(undefined)
  assert.ok(one<two&&two<strikes(await score()))
  await choice('3').click();await stored(3)
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().farey.frames>0)
  assert.deepEqual((await score()).figure,{share:3})
})
// Ringing (docs/FEATURES.md, VIEWS and VIEW-RHYTHM): Evensong opens on it, and Method orders the bells.
test('Ringing: Evensong braids its bells, Method reorders the strikes, Ring together makes a band, and it survives a reload',async t=>{
  const {page,click,field,preset,score}=await studio(t,'Evensong'),stored=method=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.method===n,method)
  // The two methods part after the first lead, a seventh of the way.
  const strikes=s=>crossings(s,0,cycleBeats(s)/3).map(x=>x.i).join(),choice=name=>page.locator('.choices [data-help="Method"]').filter({hasText:name})
  const drawn=want=>page.waitForFunction(w=>{const r=window.__resonance?.counters().ringing;return r&&Object.entries(w).every(([k,v])=>r[k]===v)},want)
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  await drawn({bells:8,rows:112,closed:true})
  await click('Rhythm')
  assert.equal(await choice('Plain Bob').getAttribute('aria-pressed'),'true')
  const bob=strikes(await score())
  await choice('Plain hunt').click();await stored(1)
  assert.notEqual(strikes(await score()),bob)
  await choice('Off').click();await stored(undefined);await drawn({bells:0})
  // Still Water's voices all turn at different speeds: Ring together makes them one band of eight.
  await preset('Still Water')
  await click('Visuals');await field('View').selectOption('Ringing')
  await click('Rhythm');await field('Note trigger').selectOption('View');await stored(1);await drawn({bells:0})
  await click('Ring together');await drawn({bells:8,closed:true})
  const s=await score()
  await page.reload()
  await drawn({bells:8,closed:true})
  assert.deepEqual(await score(),s)
})
test('View rhythm dials on Orbits, Ripples, Cascade and Lissajous move the strikes and survive a reload',async t=>{
  // Long Arc has voice groups, so Terraces steps.
  const {page,click,field,score}=await studio(t,'Long Arc')
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
  const strikes=s=>crossings(s,0,cycleBeats(s)*1.3).map(h=>h.i+':'+h.beat.toFixed(6)).join()
  await field('Note trigger').selectOption('View')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.knot===3)
  const see=async view=>{await click('Visuals');await field('View').selectOption(view);await click('Rhythm')}
  for(const [view,label,key] of [['Orbits','Gate tilt','tilt'],['Ripples','Wavefront','wave'],['Cascade','Terraces','terraces']]){
    await see(view)
    const dial=page.getByRole('slider',{name:label})
    assert.equal(await dial.getAttribute('aria-valuenow'),String(figureStart[key]))
    await dial.press('ArrowUp')
    await page.waitForFunction(([k,v])=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.[k]===v,[key,figureStart[key]+1])
    const s=await score()
    assert.equal(s.view,view)
    assert.notEqual(strikes(s),strikes({...s,trigger:'Top'}),view+': the figure moves the strikes')
  }
  await see('Lissajous')
  const ratio=page.locator('.choices [data-help="Figure ratio"]')
  assert.equal(await ratio.count(),5)
  assert.equal(await ratio.filter({hasText:'3:2'}).getAttribute('aria-pressed'),'true')
  await ratio.filter({hasText:'4:3'}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.knot===4)
  const s=await score()
  assert.notEqual(strikes(s),strikes({...s,trigger:'Top'}),'Lissajous: the knot moves the strikes')
  await page.reload()
  await click('Skip').catch(()=>{})
  await click('Rhythm')
  assert.deepEqual((await stored()).figure,{...figureStart,tilt:figureStart.tilt+1,wave:figureStart.wave+1,terraces:figureStart.terraces+1,knot:4})
  assert.equal(await page.locator('.choices [data-help="Figure ratio"]').filter({hasText:'4:3'}).getAttribute('aria-pressed'),'true')
  // Off clears the knot: the play point again.
  await page.locator('.choices [data-help="Figure ratio"]').filter({hasText:'Off'}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.knot===undefined)
  const off=await score()
  assert.equal(strikes(off),strikes({...off,trigger:'Top'}))
})
test('every individual view, five trigger choices, typed rhythms and instrument menus are reachable',async t=>{
  const {page,click,field,score}=await studio(t,'Still Water')
  await page.locator('summary').filter({hasText:/^Rhythm/}).click()
  await page.getByLabel('Turns pattern',{exact:true}).fill('5 7 11')
  await click('Apply rhythm')
  assert.deepEqual((await score()).layers.slice(0,3).map(l=>l.turns),[5,7,11])
  for(const mode of ['Angle','Intersection','Custom','Geometry','Top']){
    await field('Note trigger').selectOption(mode)
    assert.equal((await score()).trigger,mode)
  }
  await click('Visuals')
  for(const view of ['Orbits','Pendulums','Strings','Ripples','Cascade','Lissajous','Spokes','Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing']){
    await field('View').selectOption(view)
    assert.equal((await score()).view,view)
  }
  await click('Music')
  await field('Instrument').selectOption('Marimba')
  await field('Second voice').selectOption('Sine')
  await field('Bass instrument').selectOption('Pipe organ')
  const s=await score()
  assert.deepEqual([s.sound,s.overlay,s.bassSound],['Marimba','Sine','Pipe organ'])
  // Rendered instruments sit in their own group in every instrument menu and play.
  assert.deepEqual(await field('Instrument').locator('optgroup').evaluateAll(g=>g.map(x=>x.label)),['Keys & plucked','Mallets & bells','Pads & bass','Original sounds'])
  await field('Instrument').selectOption('Felt Piano')
  await field('Second voice').selectOption('Glass Bell')
  await click('Play')
  await page.waitForFunction(()=>document.querySelector('.play')?.textContent==='Pause')
  await page.waitForTimeout(400)
  await click('Pause')
  const r=await score()
  assert.deepEqual([r.sound,r.overlay],['Felt Piano','Glass Bell'])
})
test('backup restores the opened pattern, favorites and numbered discovery after clearing local data',async t=>{
  const {page,click,button,menu,field,preset,score}=await studio(t)
  await click('Visuals')
  await menu('Path').selectOption('Star')
  await click('Favorite')
  const favorite=await score()
  await page.locator('.library summary').click()
  await field('Favorites').locator('option').filter({hasText:'Sixfold · Star'}).waitFor({state:'attached'})
  await page.locator('.library input[aria-label="Open discovery number"]').fill('15316')
  // 15316 is a v1 number; v2 is the default for new shuffles.
  await menu('Discovery version').selectOption('1')
  await click('Open')
  const discovery=await score()
  assert.equal(discovery.name,'Discovery 15316')
  // Opening a number closed the Library.
  await page.locator('.library summary').click()
  await field('Favorites').selectOption('0')
  await click('Parts')
  await menu('Part instrument').selectOption('Glass')
  const edited=await score()
  await page.locator('.library summary').click()
  const download=page.waitForEvent('download')
  await click('Export backup')
  const file=await (await download).path()
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await click('Skip')
  await page.locator('.library summary').click()
  await page.locator('input[type=file]').setInputFiles(file)
  await page.locator('h1').filter({hasText:'Sixfold'}).waitFor()
  assert.deepEqual(await score(),edited)
  await field('Favorites').selectOption('0')
  assert.deepEqual(await score(),favorite)
  assert.equal(await button('Favorite').getAttribute('aria-pressed'),'true')
  await field('Recent discoveries').selectOption('0')
  assert.deepEqual(await score(),discovery)
})
test('guide resets, shortcuts and help remain usable on desktop',async t=>{
  const {page,click,button}=await studio(t)
  await click('Guide')
  await click('Continue')
  await page.reload()
  await page.locator('.guide').filter({hasText:'Set the pace'}).waitFor()
  await click('Guide')
  assert.match(await page.locator('.guide').innerText(),/Start with sound/)
  assert.match(await page.locator('.guide').innerText(),/a shape on the left/)
  assert.match(await page.locator('.guide').innerText(),/Drag a dial in Feel up or down/)
  await click('Skip')
  // Closing the guide moves focus; focus the control only once it has gone.
  await page.locator('.guide').waitFor({state:'hidden'})
  // The guide's first step opens Feel; Note drift is in Rhythm.
  assert.equal(await button('Feel').getAttribute('aria-pressed'),'true')
  await click('Rhythm')
  // Park the pointer on the stage so a hover on a shifted control can't replace the focus tip.
  const stage=await page.locator('canvas').first().boundingBox()
  await page.mouse.move(stage.x+stage.width/2,stage.y+stage.height/2)
  await page.locator('[data-help="Note drift"]').focus()
  assert.match(await page.getByRole('tooltip').innerText(),/faster/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('z')
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.zenPill')).opacity>=.5)
  await page.keyboard.press('Escape')
  await page.keyboard.press('m')
  assert.ok(await button('Unmute').isVisible())
  await page.keyboard.press('m')
  assert.ok(await button('Mute').isVisible())
})
// Deliberately independent of the component definitions. New controls may be
// added without changing these checks. Removing one needs a reviewed decision.
test('desktop tool inventory keeps the core editors and advanced settings reachable',async t=>{
  const {page,click,preset,field}=await studio(t,'Still Water')
  async function tools(tab,expected){
    await click(tab)
    const actual=await page.locator('aside').evaluate(aside=>{
      for(const d of aside.querySelectorAll('details:not(.library details)'))d.open=true
      return [...aside.querySelectorAll('label,.dial')].filter(el=>el.getClientRects().length&&
        el.querySelector('input,select,[role=slider]')).map(el=>el.querySelector('[data-help]')?.dataset.help)
    })
    assert.deepEqual(expected.filter(name=>!actual.includes(name)),[],tab+' missing controls')
  }
  const instruments=['Transpose','Tuning','Chord swell','Key','Base octave','Scale','Instrument','Second voice','Bass instrument','Pad instrument','Bass octave','Blend','Attack','Release']
  const mix=['Struck notes','Ambience','Effects','Ducking','Recovery','Air','Bass root','Chord pad','Reverb','Delay','Feedback','Echo time','Wet filter','Chorus','Chorus rate','Reflections','Room size','Shimmer','Master volume']
  const visual=['Palette','Star field','Trail','Bloom','Links','Cue lead','Bass currents','Pass time','Detail','Pitch layout','Motion','Backdrop']
  const feel=['Pace','Density','Feel depth','Space','Warmth','Drift']
  await tools('Feel',feel)
  await tools('Rhythm',['Turns pattern','Orbital voices','Rotate points','Note trigger','Cycle length','Duration in seconds','Target base speed','Quantize to beat','Swing','Chaos'])
  await tools('Music',[...instruments,'Melodic motion','Melody shape','Harmony','Change chord'])
  await tools('Mix',mix)
  await tools('Visuals',[...visual,'View','Orbit path','Orbit flattening'])
  await preset('Long Arc')
  await tools('Parts',['Voice name','Part instrument','Role','Volume','Stereo pan','Scale degree index','Start phase','Turns per cycle','Speed ratio','Fine drift','Shift','Humanize','Pattern length','Pitch shift','Probability','Velocity','Gate'])
  await preset('Sixfold')
  await tools('Feel',feel)
  await tools('Rhythm',['Groups','Copies','Notes','Lap seconds','Note order','Copies part','Note drift','Group drift','Spacing'])
  await tools('Parts',['Group part','Part instrument','Volume','Stereo pan'])
  await tools('Music',[...instruments,'Advance by','Chord sound','Group','Copy','Note','Strike pitch'])
  await tools('Mix',mix)
  await tools('Visuals',[...visual,'Path','Travel','Sides','Twist'])
  await click('3D')
  await tools('Visuals',['Camera tilt','Camera turn','Zoom','3D depth'])
  await preset('Celestial Clockwork')
  await tools('Rhythm',['Master tempo'])
  await field('Note trigger').selectOption('Custom')
  await tools('Rhythm',['Point motion'])
})
test('palette opens the requested editor and preserves both arrangements across all shapes',async t=>{
  const {page,button,click,score}=await studio(t,'Low Tide')
  await click('Left edge')
  const original=await score()
  for(const path of ['Polygon','Petals','Circle','Star','Pendulum']){
    await click('Choose '+path)
    assert.equal((await score()).ensemble.path,path)
    assert.equal(await button('Visuals').getAttribute('aria-pressed'),'true')
  }
  await click('3D')
  const pattern=await score()
  for(const view of ['Orbits','Ripples','Strings','Cascade','Lissajous','Spokes','Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing','Pendulums']){
    await click('Choose '+view)
    assert.equal((await score()).view,view)
  }
  assert.deepEqual((await score()).targets,original.targets)
  assert.deepEqual((await score()).layers,original.layers)
  await click('Repeating groups')
  assert.deepEqual((await score()).ensemble,pattern.ensemble)
  assert.deepEqual((await score()).camera,pattern.camera)
  for(const [width,height] of [[1280,720],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    await page.locator('.inspector').evaluate(el=>el.scrollTop=el.scrollHeight)
    for(const name of ['Play','Save this scene','Reset preset','Visuals']){
      const box=await button(name).boundingBox()
      assert.ok(box.y>=0&&box.y+box.height<=height,name+' off screen')
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight))
  }
})
test('Pitch layout and Melody shape are chosen in Visuals and Music, explained, and kept through reload',async t=>{
  // Northern Lights has no Melody shape of its own.
  const {page,click,field,score,preset}=await studio(t,'Northern Lights')
  await click('Visuals')
  // Absent means Low inside; nothing is written until the user picks.
  assert.equal(await field('Pitch layout').inputValue(),'Low inside')
  assert.equal((await score()).pitchLayout,undefined)
  await page.getByText('Low notes on the inner orbits, high notes on the outer orbits.',{exact:false}).waitFor()
  await field('View').selectOption('Pendulums')
  await page.getByText('Low notes on the short pendulums at the top',{exact:false}).waitFor()
  await field('Pitch layout').selectOption('High inside')
  assert.equal((await score()).pitchLayout,'High inside')
  await page.getByText('High notes on the short pendulums at the top',{exact:false}).waitFor()
  await click('Music')
  assert.equal(await field('Melody shape').inputValue(),'As composed')
  await field('Melody shape').selectOption('Chord arpeggio')
  assert.equal((await score()).melodyShape,'Chord arpeggio')
  await page.getByText('Melodic motion moves all voices together',{exact:false}).waitFor()
  await click('Rhythm')
  await page.getByText('Chaos only varies loudness',{exact:false}).waitFor()
  await page.reload()
  await click('Skip').catch(()=>{})
  const kept=await score()
  assert.deepEqual([kept.pitchLayout,kept.melodyShape],['High inside','Chord arpeggio'])
  await preset('Sixfold')
  await click('Visuals')
  await field('Pitch layout').selectOption('Voice order')
  assert.equal((await score()).pitchLayout,'Voice order')
  await page.getByText('Note 1 of each phrase takes the inner lane',{exact:false}).waitFor()
  // Repeating groups keep their own note order; Melody shape is for individual voices.
  await click('Music')
  assert.equal(await field('Melody shape').count(),0)
})
// The timeline (Timeline.tsx, docs/alignment.md): a lap from one full alignment to the next, its ticks the readout's moments.
test('the timeline scrubs, steps between alignments and replays, by pointer and keys, and the scene is unchanged',async t=>{
  const {page,click,button,score}=await studio(t,'Low Tide')
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const s=await score(),before=JSON.stringify(s),bpm=playbackBpm(s),period=alignClock(s,0).period
  const marks=alignMarks(s,0,period).map(m=>m.beat)
  const beat=()=>page.evaluate(()=>window.__resonance.counters().beat)
  const at=(b,e=1e-6)=>page.waitForFunction(([b,e])=>Math.abs(window.__resonance?.counters().beat-b)<e,[b,e],{timeout:5000})
  const status=()=>page.locator('[role=status]').first().innerText()
  // The countdowns say what they count: how often Low Tide meets, when its chords come round with it, who meets next.
  await page.locator('.stats em',{hasText:'every 01:04 · with chords 08:32'}).waitFor()
  await page.locator('.stats em',{hasText:'voices 4 & 9'}).waitFor()
  // A tick for each moment: the full alignments at both ends (gold) and the partial ones between.
  await page.waitForFunction(n=>document.querySelectorAll('.timeline .scrub i').length===n,marks.length)
  assert.equal(await page.locator('.timeline .scrub i.full').count(),2)
  // Next alignment and → step forward through the ticks, Previous alignment and ← back.
  await click('Next alignment');await at(marks[1])
  assert.match(await status(),/^Voices 4 & 9 meet · 00:13 into the scene$/)
  await page.keyboard.press('ArrowRight');await at(marks[2])
  await page.keyboard.press('ArrowLeft');await at(marks[1])
  await click('Previous alignment');await at(0)
  // Shift+← and Replay go back ten seconds, never before the start.
  for(let j=0;j<5;j++)await click('Next alignment')
  await at(marks[5])
  await page.keyboard.press('Shift+ArrowLeft');await at(marks[5]-10*bpm/60)
  await click('Replay');await at(Math.max(0,marks[5]-20*bpm/60))
  // Drag the timeline: three quarters of the lap counts sixteen seconds to the full alignment.
  // A pixel of the timeline, in beats: how closely a pointer can place the playhead.
  const rail=await page.locator('.timeline .scrub').boundingBox(),y=rail.y+rail.height/2,pixel=period/rail.width
  await page.mouse.move(rail.x+rail.width*.5,y);await page.mouse.down()
  await page.mouse.move(rail.x+rail.width*.75,y,{steps:6});await page.mouse.up()
  await at(.75*period,pixel)
  // The drag leaves no text selection: Chrome on Linux drags one natively at the next press and cancels the pointer.
  assert.equal(await page.evaluate(()=>getSelection().type),'None')
  const left=timeLabel((period-await beat())*60/bpm)
  assert.ok(['00:16','00:17'].includes(left))
  await page.waitForFunction(left=>[...document.querySelectorAll('.stats div')].some(d=>d.querySelector('small')?.textContent==='Full alignment'&&d.querySelector('span')?.textContent===left),left)
  // Playing, a drag holds the music and plays on from where it is let go.
  await click('Play');await button('Pause').waitFor()
  await page.mouse.move(rail.x+rail.width*.6,y);await page.mouse.down()
  await page.mouse.move(rail.x+rail.width*.25,y,{steps:6})
  // The last pointer move may still be on its way: wait for the transport to arrive.
  await page.waitForFunction(([to,pixel])=>{const c=window.__resonance.counters();return Math.abs(c.beat-to)<pixel},[.25*period,pixel],{timeout:5000}).catch(()=>{})
  const dragging=await page.evaluate(()=>window.__resonance.counters())
  assert.ok(Math.abs(dragging.beat-.25*period)<pixel&&dragging.playing,'the transport holds where the pointer is: beat '+dragging.beat+', wanted '+.25*period+' ± '+pixel+', playing '+dragging.playing)
  await page.mouse.up()
  // Let go, it plays on from there: the playhead moves on from the place held.
  await page.waitForFunction(b=>window.__resonance.counters().beat>b,dragging.beat,{timeout:5000})
  await click('Pause')
  // Alignment glow is this device's choice, kept through a reload; the scene never changed.
  await click('Alignment glow')
  assert.equal(await button('Alignment glow').getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>localStorage.getItem('resonance.alignGlow')),'1')
  await page.reload()
  assert.equal(await button('Alignment glow').getAttribute('aria-pressed'),'true')
  assert.equal(JSON.stringify(await score()),before)
  // The keys leave a dial alone: ← on a focused dial turns it, not the timeline (and turns Pace).
  const held=await beat()
  await click('Feel');await page.locator('.dial [role=slider]').first().focus();await page.keyboard.press('ArrowLeft')
  assert.equal(await beat(),held)
  // Find a tool knows the plain words.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [words,first] of [['scrub','Timeline'],['go back','Previous alignment'],['seek','Timeline'],['replay','Replay'],['alignment','Alignment glow']]){
    await search.fill(words)
    await page.locator('.results button').first().waitFor()
    const names=await page.locator('.results button').evaluateAll(b=>b.map(x=>x.firstChild?.textContent?.trim()))
    assert.ok(names.includes(first),words+' → '+names.join(', '))
  }
  await search.fill('')
})
test('dragging the timeline keeps its tip away; hovering it again explains it',async t=>{
  const {page}=await studio(t),{mouse}=page,tip=page.getByRole('tooltip')
  const r=await page.locator('.timeline .scrub').boundingBox(),y=r.y+r.height/2
  await mouse.move(r.x+40,y);await tip.filter({hasText:'This lap'}).waitFor()
  await mouse.down();await tip.waitFor({state:'detached'})
  for(const x of [48,90,150,240])await mouse.move(r.x+x,y)
  const before=await page.locator('.scrub').getAttribute('aria-valuenow')
  assert.ok(+before>0,'the drag moves the playhead')
  // A hover tip waits 400 ms: a later timer in the page runs after it, however slow the machine.
  await page.evaluate(()=>new Promise(done=>setTimeout(done,450)))
  assert.equal(await tip.count(),0,'no tip over the countdowns while dragging')
  await mouse.up()
  await mouse.move(r.x+240,y-200);await mouse.move(r.x+200,y,{steps:4})
  await tip.filter({hasText:'This lap'}).waitFor()
})
test('Unfold brings voices or groups in over whole cycles, marks the timeline, undoes, reloads, and hides where it has no meaning',async t=>{
  const {page,click,field,score,preset}=await studio(t,'Low Tide')
  const stored=u=>page.waitForFunction(u=>JSON.stringify(JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].unfold??null)===u,JSON.stringify(u))
  const next=page.locator('.unfoldNext')
  assert.equal(await field('Unfold').inputValue(),'Off')
  assert.equal(await next.textContent(),'')
  // The first length is four minutes or more: four of Low Tide's 64 s cycles.
  await field('Unfold').selectOption('Grow')
  await stored({shape:'Grow',cycles:4})
  await page.getByText('3 voices begin softly. Then 7 at 01:43 join. All play until 02:34, then they leave in reverse, and it comes round every 04:16.',{exact:true}).waitFor()
  await next.filter({hasText:'7 voices join in 01:43'}).waitFor()
  await field('Unfold length').selectOption('8')
  await stored({shape:'Grow',cycles:8})
  await click('Undo')
  await stored({shape:'Grow',cycles:4})
  // Begins with: half the voices from the first note. A few leaves the scene as it was.
  await field('Begins with').selectOption('Half')
  await stored({shape:'Grow',cycles:4,begins:'Half'})
  await page.getByText(/^5 voices begin softly\. /).waitFor()
  await field('Begins with').selectOption('A few')
  await stored({shape:'Grow',cycles:4})
  await page.reload()
  await click('Rhythm')
  assert.equal(await field('Unfold').inputValue(),'Grow')
  // Repeating groups speak of groups and laps; Off leaves nothing behind.
  await preset('Sixfold')
  await field('Unfold').selectOption('One by one')
  await next.filter({hasText:/^1 group joins in /}).waitFor()
  await page.locator('.timeline i.joins[title^="1 group joins"]').first().waitFor({state:'attached'})
  assert.match(await field('Unfold length').locator('option:checked').textContent(),/^6 laps · 04:48$/)
  await field('Unfold').selectOption('Off')
  await stored(null)
  assert.equal('unfold' in await score(),false)
  // A Conversation has no such control, and Find a tool says why.
  await preset('Between the Words')
  await page.locator('aside [data-section="Iris"]').waitFor()
  assert.equal(await page.locator('[data-help="Unfold"]').count(),0)
  await page.getByRole('searchbox',{name:'Find a tool'}).fill('Unfold')
  await page.locator('.results button').first().click()
  await page.getByText('For Individual voices and Repeating groups. The others come and go',{exact:false}).waitFor()
})
test('Unfold with several shapes: Shapes join, the same journey whichever shape is picked, saved, undone and off again',async t=>{
  const {page,click,field,score}=await studio(t,'Sixfold')
  const stored=want=>page.waitForFunction(want=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return JSON.stringify([s.unfold?.shape??null,s.unfoldStack??null,s.stack?.length??1])===want},JSON.stringify(want))
  const next=page.locator('.unfoldNext')
  await click('Edit shapes')
  await click('Duplicate shape')
  await click('Rhythm')
  assert.equal(await field('Unfold').inputValue(),'Off')
  assert.equal(await page.locator('[data-help="Shapes join"]').count(),0)
  // The copy is picked, and the scene unfolds, not the copy.
  await field('Unfold').selectOption('Grow')
  await stored(['Grow','In turn',2])
  assert.equal((await score()).stack[1].content.unfold,undefined)
  await next.filter({hasText:/^\d+ parts? joins? in /}).waitFor()
  const words=await page.getByText(/parts begin softly/).innerText()
  await field('Shapes join').selectOption('Together')
  await stored(['Grow','Together',2])
  assert.notEqual(await page.getByText(/parts begin softly/).innerText(),words)
  await click('Undo')
  await stored(['Grow','In turn',2])
  await page.locator('[data-layer="0"] .layerName').click()
  await click('Rhythm')
  assert.equal(await field('Unfold').inputValue(),'Grow')
  assert.equal(await page.getByText(/parts begin softly/).innerText(),words)
  await page.reload()
  await click('Rhythm')
  assert.equal(await field('Shapes join').inputValue(),'In turn')
  await field('Unfold').selectOption('Off')
  await stored([null,null,2])
  assert.equal('unfoldStack' in await score(),false)
})
test('Start Together lines the voices up, Apart spreads them before they meet, and the choice survives reload',async t=>{
  const {page,click,field,score,preset}=await studio(t,'Low Tide')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  // The countdown under the stage, as the user reads it.
  const counts=text=>page.waitForFunction(text=>[...document.querySelectorAll('.stats div')].some(d=>
    d.querySelector('small')?.textContent==='Full alignment'&&d.querySelector('span')?.textContent===text),text,{timeout:5000})
  assert.equal(await field('Start').inputValue(),'As composed')
  assert.equal((await score()).start,undefined)
  // Low Tide's ten voices spread evenly 6.4 s before they meet; choosing Apart moves the playhead there.
  await field('Start').selectOption('Apart')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].start==='Apart')
  await page.getByText('Apart is 00:07 before they meet',{exact:false}).waitFor()
  await counts('00:07')
  await field('Start').selectOption('Together')
  await counts('01:04')
  // Long Arc lines up an hour in, once Glide has shed its offsets.
  await preset('Long Arc')
  await click('Rhythm')
  await field('Start').selectOption('Together')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].start==='Together')
  await page.getByText('Together is 01:00:00 in',{exact:false}).waitFor()
  // After a reload the playhead waits at Together (the debug readout shows the transport's beat).
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const s=await score(),together=nextStart(s,0,'Together')
  assert.equal(s.start,'Together')
  const beat=async()=>Number(/beat (\S+)/.exec(await page.getByLabel('Debug').innerText())?.[1])
  const at=b=>page.waitForFunction(b=>document.querySelector('[aria-label=Debug]')?.textContent.startsWith('beat '+b),b.toFixed(3),{timeout:5000})
  await at(together)
  // At the beat the page reports, every voice is in one line, on the strike line.
  const shown=await beat()
  for(let i=0;i<s.count;i++){const p=phase(s,i,shown);assert.ok(Math.abs(p-Math.round(p))<1e-6,'voice '+i)}
  // Played from Together, they are still all but in one line a moment later.
  await click('Rhythm')
  await click('Play')
  await page.waitForFunction(b=>Number(/beat (\S+)/.exec(document.querySelector('[aria-label=Debug]')?.textContent??'')?.[1])>b,together,{timeout:5000})
  const now=await beat(),spread=Array.from({length:s.count},(_,i)=>phase(s,i,now)-phase(s,i,together))
  assert.ok(Math.max(...spread)-Math.min(...spread)<.05,String(now))
  // Paused, Jump to apart: the next moment they are spread most evenly, about two minutes before they meet.
  await click('Pause')
  await click('Jump to apart')
  await at(nextStart(s,now,'Apart'))
  await counts('02:09')
})
test('Speed order draws the fastest voices inside, says when it mixes the pitches and is kept through reload',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  await click('Visuals')
  // Low Tide's fastest voices are its lowest: speed order keeps pitch rising.
  await field('Pitch layout').selectOption('Speed order')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].pitchLayout==='Speed order')
  await page.getByText('Fastest voices on the short pendulums at the top, slowest on the long outer pendulums',{exact:false}).waitFor()
  await page.getByText('Here the fastest voices are also the lowest',{exact:false}).waitFor()
  // Discovery 69739: its upper bands turn twice as fast as its lowest band.
  await page.goto(server.resolvedUrls.local[0]+'?d=69739&v=5')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 69739'))
  await click('Visuals')
  await page.getByText('In this scene speed and pitch order disagree',{exact:false}).waitFor()
  await field('Pitch layout').selectOption('Speed order')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].pitchLayout==='Speed order')
  await page.reload()
  await click('Skip').catch(()=>{})
  await click('Visuals')
  assert.equal(await field('Pitch layout').inputValue(),'Speed order')
  assert.equal((await score()).pitchLayout,'Speed order')
})
test('Copies share rings switches on in Visuals, explains itself and is kept through reload',async t=>{
  const {page,click,button,field,score}=await studio(t,'Northern Lights')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  await click('Visuals')
  // A scene without copied groups says so; nothing is written until the user switches.
  assert.equal(await button('Copies share rings').getAttribute('aria-pressed'),'false')
  await page.getByText('No voice group here repeats another at a different angle',{exact:false}).waitFor()
  assert.equal((await score()).shareRings,undefined)
  // Discovery 76: three copied groups, 120° apart on Orbits.
  await page.goto(server.resolvedUrls.local[0]+'?d=76&v=5')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 76'))
  await click('Visuals')
  await page.getByText('Turn on to draw voice groups that are copies on one set of rings',{exact:false}).waitFor()
  await click('Copies share rings')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].shareRings===true)
  assert.equal(await button('Copies share rings').getAttribute('aria-pressed'),'true')
  await page.getByText('their arms turn as true rotations',{exact:false}).waitFor()
  await field('View').selectOption('Ripples')
  await page.getByText('Ripples keeps a pool for each voice',{exact:false}).waitFor()
  await field('View').selectOption('Pendulums')
  await page.reload()
  await click('Skip').catch(()=>{})
  await click('Visuals')
  assert.equal(await button('Copies share rings').getAttribute('aria-pressed'),'true')
  assert.equal((await score()).shareRings,true)
  await click('Copies share rings')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].shareRings===undefined)
})
test('Chains switches on in Visuals in both arrangements and is kept through reload',async t=>{
  const {page,click,button,score}=await studio(t,'Still Water')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  await click('Visuals')
  assert.equal(await button('Chains').getAttribute('aria-pressed'),'false')
  assert.equal((await score()).chains,undefined)
  await page.getByText('Chains threads each voice group on one thin line',{exact:false}).waitFor()
  await click('Chains')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].chains===true)
  assert.equal(await button('Chains').getAttribute('aria-pressed'),'true')
  await page.reload()
  await click('Skip').catch(()=>{})
  await click('Visuals')
  assert.equal(await button('Chains').getAttribute('aria-pressed'),'true')
  // Repeating groups: the same switch shows each group's strand.
  await click('Repeating groups')
  await page.getByText('Chains shows each group’s strand',{exact:false}).waitFor()
  assert.equal(await button('Chains').getAttribute('aria-pressed'),'true')
  await click('Chains')
  await stored(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].chains===undefined)
})
test('Orbit path squares the orbits, steps aside for Path intersections and is kept through reload',async t=>{
  const {page,click,field}=await studio(t,'Still Water')
  const path=()=>page.waitForFunction(want=>(JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orbitPath??'Circle')===want,want,{timeout:5000})
  let want='Square'
  await click('Visuals')
  await field('View').selectOption('Orbits')
  assert.equal(await field('Orbit path').inputValue(),'Circle')
  await field('Orbit path').selectOption('Square')
  await path()
  await click('Undo');want='Circle'
  await path()
  await click('Redo');want='Square'
  await path()
  await page.reload()
  await click('Visuals')
  assert.equal(await field('Orbit path').inputValue(),'Square')
  // Path intersections keep their circles, and the path waits for another trigger.
  await click('Rhythm')
  await field('Note trigger').selectOption('Intersection')
  await click('Visuals')
  await page.getByText('Path intersections keep the orbits round, so Orbit path and Orbit flattening are off.').waitFor()
  assert.equal(await field('Orbit path').count(),0)
  await click('Rhythm')
  await field('Note trigger').selectOption('Top')
  await click('Visuals')
  assert.equal(await field('Orbit path').inputValue(),'Square')
  await field('Orbit path').selectOption('Circle');want='Circle'
  await path()
})
test('finder opens advanced controls and explains inactive options without changing a scene',async t=>{
  const {page,button,click,score}=await studio(t,'Low Tide')
  const before=await score()
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  async function find(q){
    await search.fill(q)
    await search.press('Enter')
  }
  await find('Fine drift')
  await page.locator('[data-help="Fine drift"]').waitFor()
  assert.equal(await button('Parts').getAttribute('aria-pressed'),'true')
  await find('Group drift')
  await page.getByRole('note').filter({hasText:'Repeating groups'}).waitFor()
  assert.deepEqual(await score(),before)
  await click('Repeating groups')
  await find('Zoom')
  await page.getByRole('note').filter({hasText:'Switch to 3D'}).waitFor()
  await click('3D')
  await page.keyboard.press('/')
  assert.ok(await search.evaluate(el=>el===document.activeElement))
  await search.fill('Zoom')
  await page.locator('.results button').first().click()
  await page.locator('[aria-label="Zoom"]:focus').waitFor()
})
test('Group drift reads at most two decimals and keeps the drift it was given',async t=>{
  const {page,click}=await studio(t,'Low Tide')
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await page.locator('[data-layer="1"] .layerName').click();await click('Rhythm')
  const drift=page.getByRole('slider',{name:'Group drift',exact:true}),stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].stack[1].content.ensemble.drift)
  await page.locator('.dial').filter({has:drift}).filter({hasText:'6.67%'}).waitFor()
  assert.equal(await stored(),2000/3)
})
// Copies part (docs/FEATURES.md, COPIES-PART).
test('Copies part: turn it on, set the reunion, save it, and turn it off again',async t=>{
  const {page,click,menu,score}=await studio(t,'Sixfold')
  await click('Rhythm')
  const before=(await score()).ensemble
  await menu('Copies part').selectOption('Low notes first')
  const parts=want=>page.waitForFunction(w=>JSON.stringify(JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].ensemble.parting)===w,want&&JSON.stringify(want))
  await parts({by:1,laps:12,lead:'Low notes first'})
  assert.equal((await score()).ensemble.copies,3)
  const laps=page.getByRole('spinbutton',{name:'Laps to reunion',exact:true})
  await laps.fill('8');await laps.press('Enter')
  await parts({by:1,laps:8,lead:'Low notes first'})
  await page.getByText('one again every',{exact:false}).waitFor()
  await page.getByText('Copies reunite',{exact:false}).first().waitFor()
  await page.reload()
  await click('Rhythm')
  await menu('Copies part').waitFor()
  assert.equal(await menu('Copies part').inputValue(),'Low notes first')
  // Off: the drifts and the rest of the pattern are as they were, with the copies it added.
  await menu('Copies part').selectOption('Off')
  await laps.waitFor({state:'detached'})
  await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].ensemble.parting)
  assert.deepEqual((await score()).ensemble,{...before,copies:3})
})
// Every Find a tool entry (docs/FEATURES.md, Find a tool): searched by its name, it opens its
// own control or the note ToolFinder documents, in both arrangements, and changes nothing.
// One scene for each arrangement, each its own test, so the parts (shard.mjs) share the sweep.
for(const scene of ['Still Water','Sixfold','Between the Words','Pendulum Garden','Ground in G Minor'])
test('Find a tool opens every entry or explains its prerequisite · '+scene,async t=>{
  const {page,score}=await studio(t,scene,folded),before=await score(),documented=documentedNames(),problems=[]
  // Buttons in the header, scene rail and transport must be in the registry too.
  for(const name of await pageButtons(page))if(!documented.has(name))problems.push('desktop '+scene+' · button "'+name+'" is not in docs/FEATURES.md. '+
    'Add "'+name+'" to its feature: a Find a tool entry in ToolFinder.tsx and the "- find:" line (preferred), or a "- controls:" line; and a Help tip in Help.tsx.')
  problems.push(...await sweepFinder(page,{place:'on the left',disabled:documentedDisabled(),where:'desktop '+scene}))
  assert.deepEqual(await score(),before,'Find a tool changed '+scene)
  if(problems.length)assert.fail('Find a tool entries that no longer open their control:\n  '+problems.join('\n  '))
})
// Plate (docs/FEATURES.md, VIEWS): cymatics. The strikes ring the plate and the sand follows them.
test('Plate: choose it, play, the strikes ring the plate and the sand moves, and it survives a reload',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,button,score}=await studio(t,'Still Water',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const voices=(await score()).layers
  await click('Choose Plate')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Plate')
  assert.deepEqual((await score()).layers,voices,'only the view changes')
  assert.equal(await button('Choose Plate').getAttribute('aria-pressed'),'true')
  // A fingerprint of the stage's pixels, after two more frames.
  const picture=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const c=document.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let h=0
    for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+3*d[i+1]+7*d[i+2])|0
    r(h)
  }))))
  const plate=()=>page.evaluate(()=>window.__resonance.counters().plate)
  await page.waitForFunction(()=>window.__resonance?.counters().plate.frames>0)
  const quiet=await plate()
  assert.ok([6000,4000,2500,1200].includes(quiet.grains),JSON.stringify(quiet))
  await click('Play')
  await button('Pause').waitFor()
  // Strikes play and ring the plate: its energy rises and the picture changes as the scene moves.
  await page.evaluate(()=>{window.skew+=4})
  await page.waitForFunction(()=>{const c=window.__resonance.counters();return c.recent>0&&c.plate.energy>0&&c.plate.active>0})
  const first=await picture()
  await page.evaluate(()=>{window.skew+=3})
  await page.waitForFunction(from=>window.__resonance.counters().plate.frames>from+2,(await plate()).frames)
  assert.notEqual(await picture(),first,'the sand moves')
  await click('Pause')
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().plate.frames>0)
  assert.equal((await score()).view,'Plate')
  assert.equal(await button('Choose Plate').getAttribute('aria-pressed'),'true')
})
// Seeds (docs/FEATURES.md, VIEWS): a sunflower head. Each strike drops a seed on the head.
test('Part slowly respaces the voices, says when they meet and is one Undo; Great table shows on Billiards alone',async t=>{
  const {page,click,button,score}=await studio(t,'Low Tide')
  const before=await score()
  await click('Rhythm')
  await page.getByText('Leave together as one line and part slowly: 50 to 59 turns each cycle, a new wave every 01:00. The voices meet again after 09:00.',{exact:false}).waitFor()
  await button('Part slowly').click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].seconds===540)
  assert.deepEqual((await score()).layers.slice(0,10).map(l=>l.turns).sort((a,b)=>a-b),Array.from({length:10},(_,i)=>50+i))
  await page.getByText('These voices already part slowly',{exact:false}).waitFor()
  assert.ok(await button('Part slowly').isDisabled())
  // The playhead goes to where the voices are together in the scene as it is now.
  await page.getByText(/^Together · (00|09):00 into the scene$/).waitFor()
  await click('Undo')
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].seconds===n,before.seconds)
  assert.deepEqual(await score(),before)
  await click('Visuals')
  assert.equal(await button('Great table').count(),0)
  await click('Choose Billiards')
  await page.getByText('Great table needs a Bass voice: add one in Parts.').waitFor()
  await button('Great table').click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].greatTable===true)
  await button('Great table').click()
  await page.waitForFunction(()=>!('greatTable' in JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]))
})

test('Seeds: choose it, play, the strikes drop seeds on the head, Seed spirals lights them, and it survives a reload',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,button,score}=await studio(t,'Still Water',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const voices=(await score()).layers
  await click('Choose Seeds')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Seeds')
  assert.deepEqual((await score()).layers,voices,'only the view changes')
  assert.equal(await button('Choose Seeds').getAttribute('aria-pressed'),'true')
  const seeds=()=>page.evaluate(()=>window.__resonance.counters().seeds)
  await page.waitForFunction(()=>window.__resonance?.counters().seeds.frames>0)
  // Still Water: eight voices on 2 to 9 turns, a head of 44 seeds.
  assert.equal((await seeds()).seeds,44)
  await click('Play')
  await button('Pause').waitFor()
  // Strikes play and drop seeds: more seeds show as the scene moves on.
  await page.evaluate(()=>{window.skew+=4})
  await page.waitForFunction(()=>{const c=window.__resonance.counters();return c.recent>0&&c.seeds.placed>0})
  const before=(await seeds()).placed
  await page.evaluate(()=>{window.skew+=14})
  await page.waitForFunction(from=>window.__resonance.counters().seeds.placed>from,before)
  // Seed spirals (Visuals): off until switched on; then each strike lights its spiral.
  await click('Visuals')
  assert.equal(await button('Seed spirals').getAttribute('aria-pressed'),'false')
  assert.equal((await score()).seedSpirals,undefined)
  await page.getByText('Turn on to light the spiral through each new seed',{exact:false}).waitFor()
  await click('Seed spirals')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].seedSpirals===true)
  await page.getByText('Each strike lights the spiral through its seed',{exact:false}).waitFor()
  // Move the audio clock on half a second at a time until a strike's arm is lit.
  await page.waitForFunction(()=>window.__resonance.counters().seeds.arms>0||void(window.skew+=.5),undefined,{polling:100})
  await click('Pause')
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().seeds.frames>0)
  assert.equal((await score()).view,'Seeds')
  assert.equal((await score()).seedSpirals,true)
  assert.equal(await button('Choose Seeds').getAttribute('aria-pressed'),'true')
})

// Epicycles (docs/FEATURES.md, EPICYCLES): a chain of turning arms; the last arm's tip draws the figure.
test('Epicycles: choose it, play, the pen draws the figure and the arms flash, Arm spin and Arm lengths are kept through reload',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,button,field,score}=await studio(t,'Still Water',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const voices=(await score()).layers
  await click('Choose Epicycles')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Epicycles')
  assert.deepEqual((await score()).layers,voices,'only the view changes')
  assert.equal(await button('Choose Epicycles').getAttribute('aria-pressed'),'true')
  const drawn=()=>page.evaluate(()=>window.__resonance.counters().epicycles)
  await page.waitForFunction(()=>window.__resonance?.counters().epicycles.frames>0)
  // Still Water: eight voices, eight arms, and a figure that closes at the return.
  assert.deepEqual([(await drawn()).arms,(await drawn()).closed],[8,true])
  await click('Play')
  await button('Pause').waitFor()
  // The pen draws more of the figure as the scene moves on, and an arm flashes as it strikes.
  await page.evaluate(()=>{window.skew+=4})
  await page.waitForFunction(()=>window.__resonance.counters().epicycles.points>0)
  const before=(await drawn()).points
  await page.evaluate(()=>{window.skew+=10})
  await page.waitForFunction(from=>window.__resonance.counters().epicycles.points>from,before)
  await page.waitForFunction(()=>{window.skew+=.25;return window.__resonance.counters().epicycles.flashing>0},null,{polling:100,timeout:10000})
  await click('Pause')
  // Arm spin and Arm lengths show under View on Epicycles and move only the drawing.
  await click('Visuals')
  await field('Arm spin').selectOption('Alternate')
  await field('Arm lengths').selectOption('Golden')
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.armSpin==='Alternate'&&s.armLengths==='Golden'})
  assert.deepEqual((await score()).layers,voices)
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().epicycles.frames>0)
  const s=await score()
  assert.deepEqual([s.view,s.armSpin,s.armLengths],['Epicycles','Alternate','Golden'])
  await click('Visuals')
  assert.equal(await field('Arm spin').inputValue(),'Alternate')
  assert.equal(await field('Arm lengths').inputValue(),'Golden')
  // Whole figure shows the coming figure from the start, and leaves the scene when off.
  await click('Whole figure')
  await page.waitForFunction(()=>window.__resonance.counters().epicycles.ahead)
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figureAhead===true)
  await click('Whole figure')
  await page.waitForFunction(()=>!window.__resonance.counters().epicycles.ahead)
  await page.waitForFunction(()=>!('figureAhead' in JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]))
  // Back on Forward and Harmonic the options leave the scene.
  await field('Arm spin').selectOption('Forward')
  await field('Arm lengths').selectOption('Harmonic')
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return !('armSpin' in s)&&!('armLengths' in s)})
})
// Orrery (docs/FEATURES.md, VIEWS and ORRERY-WEAVE): planets on Kepler orbits weave lines between them.
test('Orrery: choose it, play, the planets weave, Weave and Weave fade are kept, and it survives a reload',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,button,field,score}=await studio(t,'Still Water',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const voices=(await score()).layers
  // Weave shows only on Orrery.
  await click('Visuals')
  assert.equal(await field('Weave').count(),0)
  await click('Choose Orrery')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Orrery')
  assert.deepEqual((await score()).layers,voices,'only the view changes')
  assert.equal(await button('Choose Orrery').getAttribute('aria-pressed'),'true')
  const drawn=()=>page.evaluate(()=>window.__resonance.counters().orrery)
  await page.waitForFunction(()=>window.__resonance?.counters().orrery.frames>0)
  // Still Water: eight melody voices, seven neighbouring pairs.
  assert.equal((await drawn()).pairs,7)
  await click('Play')
  await button('Pause').waitFor()
  // The lines add up as the scene moves on.
  await page.evaluate(()=>{window.skew+=4})
  await page.waitForFunction(()=>window.__resonance.counters().orrery.lines>0)
  const before=(await drawn()).lines
  await page.evaluate(()=>{window.skew+=10})
  await page.waitForFunction(from=>window.__resonance.counters().orrery.lines>from,before)
  await click('Pause')
  await field('Weave').selectOption('All pairs')
  await page.waitForFunction(()=>window.__resonance.counters().orrery.pairs===28)
  await field('Weave fade').selectOption('Short')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orrery?.fade==='Short')
  assert.deepEqual((await score()).orrery,{weave:'All pairs',fade:'Short'})
  await field('Weave fade').selectOption('Unravel')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orrery?.fade==='Unravel')
  await click('Line-up marks')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orrery?.marks==='Off')
  await click('Line-up marks')
  // Back to the defaults stores nothing.
  await field('Weave').selectOption('Neighbours')
  await field('Weave fade').selectOption('Whole cycle')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orrery===undefined)
  await field('Weave').selectOption('With the outermost')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].orrery?.weave==='With the outermost')
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().orrery.frames>0)
  assert.equal((await score()).view,'Orrery')
  assert.deepEqual((await score()).orrery,{weave:'With the outermost'})
  assert.equal(await button('Choose Orrery').getAttribute('aria-pressed'),'true')
})
// Billiards (docs/FEATURES.md, VIEWS and VIEW-RHYTHM): balls play the cushions of their own tables.
test('Billiards: choose it, play, choose a Slope, and it survives a reload',async t=>{
  const {page,click,button,field,score}=await studio(t,'Still Water')
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  await click('Choose Billiards')
  const drawn=()=>page.evaluate(()=>window.__resonance.counters().billiards)
  await page.waitForFunction(()=>window.__resonance?.counters().billiards.frames>0)
  assert.equal((await drawn()).tables,(await score()).count)
  await click('Rhythm')
  await field('Note trigger').selectOption('View')
  const slope=name=>page.locator('.choices [data-help="Slope"]').filter({hasText:name})
  assert.equal(await slope('2:3').getAttribute('aria-pressed'),'true')
  await slope('3:5').click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].figure?.slope===8)
  await click('Play')
  await page.waitForFunction(()=>window.__resonance.counters().billiards.glows>0)
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().billiards.frames>0)
  const s=await score()
  assert.deepEqual([s.view,s.trigger,s.figure.slope],['Billiards','View',8])
  assert.equal(await button('Choose Billiards').getAttribute('aria-pressed'),'true')
})
// Stage views beyond Orbits load on first use (visualizers/registry.ts, docs/FEATURES.md FAST-START):
// a scene saved in one opens cold, plays while its view is still on its way, then draws it.
test('a scene saved in each stage view opens cold, plays while its view loads, then switches to it',async t=>{
  const {page,click,button,preset}=await studio(t,'Still Water')
  const base=server.resolvedUrls.local[0]
  const counters=()=>page.evaluate(()=>window.__resonance.counters())
  const views=['Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing']
  for(const [scene,view] of [['Plate','plate'],['Seeds','seeds'],['Epicycles','epicycles'],['Orrery','orrery'],['Moiré','moire'],['Billiards','billiards'],['Farey','farey'],['Ringing','ringing'],
    ['Between the Words','conversation'],['Pendulum Garden','harmonograph'],['Ground in G Minor','pieces']]){
    if(views.includes(scene)){
      await preset('Still Water')
      await click('Choose '+scene)
      await page.waitForFunction(v=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view===v,scene)
    }else{
      await preset(scene)
      await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name===n,scene)
    }
    // Hold the view's module back until the scene plays.
    let release
    const held=new Promise(done=>release=done),path='/src/visualizers/'+view+'.ts'
    const match=url=>url.pathname===path,hold=async route=>{await held;await route.continue()}
    await page.route(match,hold)
    await page.goto(base+'?debug')
    await page.waitForFunction(()=>window.__resonance?.counters())
    assert.ok(!(await counters()).views.includes(view),scene+' waits for its view')
    await click('Play')
    await button('Pause').waitFor()
    const beat=(await counters()).beat
    await page.waitForFunction(b=>window.__resonance.counters().beat>b,beat,{timeout:5000})
    release()
    await page.waitForFunction(v=>window.__resonance.counters().views.includes(v),view,{timeout:10000})
    if(view!=='harmonograph'&&view!=='pieces')
      await page.waitForFunction(v=>{const d=window.__resonance.counters()[v==='conversation'?'drawn':v];return d.frames>0||d.total>=0},view,{timeout:5000})
    await click('Pause')
    await page.unroute(match,hold)
  }
})
// Recording and Night on first use, while the scene's view is still on its way: a video waits for
// the view before its first frame (capture.ts viewsReady), and Night's picture takes it up once it arrives.
test('Recording and Night opened before a scene\'s view arrives: the video waits for it, Night draws it',async t=>{
  const {page,click,button}=await studio(t,'Still Water')
  await click('Choose Plate')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Plate')
  const base=server.resolvedUrls.local[0],path='/src/visualizers/plate.ts',match=url=>url.pathname===path
  const counters=()=>page.evaluate(()=>window.__resonance.counters())
  let release
  let held=new Promise(done=>release=done)
  const hold=async route=>{await held;await route.continue()}
  await page.route(match,hold)
  await page.goto(base+'?debug')
  await page.waitForFunction(()=>window.__resonance?.counters())
  const recorder=page.locator('.recorder .panel')
  await page.locator('[data-tool="Record"]').click()
  const start=recorder.getByRole('button',{name:'Start recording',exact:true})
  await start.waitFor()
  if(await start.isDisabled()){t.diagnostic('WebM recording unavailable in this browser: Night only');await button('Close recorder').click()}
  else{
    await recorder.getByRole('combobox',{name:/^Output/}).selectOption('720')
    await recorder.getByRole('combobox',{name:/^Save WebM/}).selectOption('download')
    await start.click()
    await recorder.getByText('Preparing capture…').waitFor()
    assert.ok(!(await counters()).views.includes('plate'),'Plate is still on its way')
    assert.equal(await recorder.getByRole('button',{name:'Stop and save'}).count(),0,'the video has not started')
    release()
    await recorder.getByRole('button',{name:'Stop and save'}).waitFor({timeout:10000})
    assert.ok((await counters()).views.includes('plate'))
    await recorder.getByRole('button',{name:'Stop and save'}).click()
    await recorder.getByRole('status').filter({hasText:/Download requested for|could not be saved/}).waitFor({timeout:10000})
    await button('Close recorder').click()
  }
  // Night, cold: Screen saver starts on the stand-in and draws the plate once it arrives.
  await page.unroute(match,hold)
  held=new Promise(done=>release=done)
  await page.route(match,hold)
  await page.goto(base+'?debug')
  await page.waitForFunction(()=>window.__resonance?.counters())
  await fakeWakeLock(page)
  await click('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  await sheet.getByRole('button',{name:'Screen saver',exact:true}).click()
  await sheet.getByRole('button',{name:'Start Screen saver'}).click()
  await button('Exit Night').waitFor()
  assert.ok(!(await counters()).views.includes('plate'),'Plate is still on its way')
  release()
  await page.waitForFunction(()=>window.__resonance.counters().plate.frames>0,undefined,{timeout:10000})
  await page.unroute(match,hold)
})
// Moiré (docs/FEATURES.md, VIEWS and MOIRE-GRATING): each voice turns a grating, and their interference glows.
test('Moiré: choose it, play, the gratings interfere, Grating and Line density are kept, and it survives a reload',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,button,field,score}=await studio(t,'Still Water',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const voices=(await score()).layers
  // Grating shows only on Moiré.
  await click('Visuals')
  assert.equal(await field('Grating').count(),0)
  await click('Choose Moiré')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].view==='Moiré')
  assert.deepEqual((await score()).layers,voices,'only the view changes')
  assert.equal(await button('Choose Moiré').getAttribute('aria-pressed'),'true')
  const drawn=()=>page.evaluate(()=>window.__resonance.counters().moire)
  // Still Water: eight melody voices, six gratings (the most drawn), and a field of glow under them.
  await page.waitForFunction(()=>window.__resonance?.counters().moire.frames>0)
  assert.equal((await drawn()).gratings,6)
  assert.ok((await drawn()).cells>0&&(await drawn()).lines>0)
  await click('Play')
  await button('Pause').waitFor()
  const frames=(await drawn()).frames
  await page.evaluate(()=>{window.skew+=7})
  await page.waitForFunction(from=>window.__resonance.counters().moire.frames>from+2,frames)
  await click('Pause')
  await field('Grating').selectOption('Spokes')
  await field('Line density').selectOption('Fine')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].moire?.density==='Fine')
  assert.deepEqual((await score()).moire,{grating:'Spokes',density:'Fine'})
  // Back to the defaults stores nothing.
  await field('Grating').selectOption('Rings')
  await field('Line density').selectOption('Medium')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].moire===undefined)
  await field('Grating').selectOption('Lines')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].moire?.grating==='Lines')
  await page.reload()
  await page.waitForFunction(()=>window.__resonance?.counters().moire.frames>0)
  assert.equal((await score()).view,'Moiré')
  assert.deepEqual((await score()).moire,{grating:'Lines'})
  assert.equal(await button('Choose Moiré').getAttribute('aria-pressed'),'true')
})
// Conversation (docs/FEATURES.md, CONVERSATION-ARRANGEMENT): the third arrangement keeps the others.
test('Conversation: choose it, play, watch the notes said grow, and it survives a reload',async t=>{
  // A scene with no Motion or Backdrop, so only the seeds light the stage.
  const {page,click,button,score}=await studio(t,'Three against Two')
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  await page.evaluate(()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  const voices=(await score()).layers,cycle=(await score()).seconds
  await click('Conversation')
  const s=await score()
  assert.ok(s.conversation,'the scene is a conversation')
  assert.deepEqual(s.layers,voices,'its individual voices are kept')
  // The stage draws the seeds: count its lit pixels now, at the first note.
  const lit=()=>page.evaluate(()=>{
    const c=document.querySelector('canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>400)n++
    return n
  })
  await page.waitForTimeout(300)
  const start=await lit()
  assert.equal(await button('Conversation').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Individual voices').getAttribute('aria-pressed'),'false')
  const said=()=>page.evaluate(()=>[...document.querySelectorAll('small')].find(x=>x.textContent==='Notes said')?.previousElementSibling?.textContent??'')
  // The opening full agreement is the first note.
  await page.waitForFunction(()=>/^1 \/ \d+$/.test([...document.querySelectorAll('small')].find(x=>x.textContent==='Notes said')?.previousElementSibling?.textContent??''))
  // Agreement in Rhythm: three rings make fewer notes a phrase.
  await page.locator('label').filter({has:page.locator('[data-help="Agreement"]')}).locator('input').fill('3')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.agree===3)
  await page.locator('label').filter({has:page.locator('[data-help="Agreement"]')}).locator('input').fill('2')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.agree===2)
  await click('Play')
  await button('Pause').waitFor()
  await page.evaluate(()=>{window.skew+=30})
  await page.waitForFunction(()=>{
    const m=/^(\d+) \/ (\d+)$/.exec([...document.querySelectorAll('small')].find(x=>x.textContent==='Notes said')?.previousElementSibling?.textContent??'')
    return m&&+m[1]>=6
  })
  // More of the stage is lit as the seeds grow.
  assert.ok(await lit()>start,'the flower grows: '+start)
  await click('Pause')
  const before=await said()
  await page.reload()
  await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation)
  assert.equal(await button('Conversation').getAttribute('aria-pressed'),'true')
  assert.match(before,/^\d+ \/ 144$/)
  // Back to Individual voices: the voices as they were, the conversation kept for later.
  await click('Individual voices')
  const away=await score()
  assert.equal(away.conversation,undefined)
  assert.deepEqual(away.savedConversation,s.conversation)
  assert.deepEqual(away.layers,voices)
  // Phrase length is the conversation's own: the voices keep their cycle.
  assert.equal(away.seconds,cycle)
  await click('Conversation')
  assert.deepEqual((await score()).conversation,s.conversation)
})
// Ticks (docs/FEATURES.md, CONVERSATION-TICKS): off by default, a plain on/off and a level in Rhythm.
test('Conversation: Ticks turns the ticks on and off and sets their level, and Find a tool knows them as clicking',async t=>{
  const {page,button,click,score}=await studio(t,'Between the Words')
  const ticks=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts?.[5])
  assert.deepEqual((await score()).conversation.parts[5],{muted:true},'off by default')
  assert.equal(await button('Ticks').getAttribute('aria-pressed'),'false')
  assert.ok(await page.getByText('Ticks: a soft tap when a ring crosses the line on its own. Off by default.',{exact:true}).isVisible())
  await click('Ticks')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts[5].muted===false)
  assert.equal(await button('Ticks').getAttribute('aria-pressed'),'true')
  await page.locator('label').filter({has:page.locator('[data-help="Tick level"]')}).locator('input').fill('10')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts[5].volume===10)
  await click('Ticks')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts[5].muted===true)
  assert.deepEqual(await ticks(),{muted:true,volume:10},'off keeps the level')
  // Layers' Reset part on Ticks returns them to off with their own level.
  await click('Ticks')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts[5].muted===false)
  await click('Parts')
  await page.getByRole('combobox',{name:'Conversation part',exact:true}).selectOption('5')
  await click('Reset part')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts[5].volume===undefined)
  assert.deepEqual(await ticks(),{muted:true})
  // Plain words reach Ticks first.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const word of ['click','clicking','tock','tick','metronome']){
    await search.fill(word)
    const found=await page.locator('.results button').evaluateAll(list=>list.map(b=>b.firstChild?.textContent?.trim()))
    assert.equal(found[0],'Ticks','"'+word+'" finds '+found.join(', '))
  }
  await search.fill('')
})
// A disabled button cannot take focus, so Find a tool says what to do first.
test('Find a tool says what to do first for disabled shape, solo and voice order buttons',async t=>{
  const {page,click,preset,score}=await studio(t,'Still Water')
  for(const name of ['Send back','Bring forward','Delete shape'])await findNote(page,name,'Add another shape layer first.')
  await findNote(page,'Clear solos','Solo a voice first.')
  await findNote(page,'Inward','Select a voice after the first.')
  // With two shape layers the note names the layer to select.
  await click('Edit shapes')
  await click('Duplicate shape')
  const before=await score()
  await findNote(page,'Bring forward','Select a shape behind the front one.')
  await page.locator('[data-layer="0"] .layerName').click()
  await findNote(page,'Send back','Select a shape in front of the back one.')
  await findNote(page,'Delete shape','The main shape stays. Select another shape.')
  assert.deepEqual(await score(),before)
  await preset('Sixfold')
  await findNote(page,'Clear solos','Solo a group first.')
})
test('Previous and Next, fullscreen, Clean output, Hide and Mute shape, Scatter and the debug readout respond',async t=>{
  const {page,click,button,field,menu,score}=await studio(t,'Still Water')
  const slot=await menu('Preset').inputValue()
  await button('Next').click()
  assert.notEqual(await menu('Preset').inputValue(),slot)
  await button('Previous').click()
  assert.equal(await menu('Preset').inputValue(),slot)
  // Fullscreen enters Zen, or says why it cannot.
  await button('Fullscreen').click()
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Exit Zen')||
    /Fullscreen/.test(document.querySelector('[role=status]')?.textContent??''))
  if(await button('Exit Zen').isVisible())await button('Exit Zen').click()
  await page.waitForFunction(()=>!document.fullscreenElement)
  // Clean output opens a stage-only window and closes it again.
  const popup=page.waitForEvent('popup')
  await click('Clean output')
  const output=await popup
  await output.locator('canvas').waitFor({state:'attached'})
  await click('Close output')
  await button('Clean output').waitFor()
  // Custom points scatter.
  await field('Note trigger').selectOption('Custom')
  const markers=(await score()).markers
  await click('Scatter')
  assert.notDeepEqual((await score()).markers,markers)
  // A shape layer can be hidden and muted.
  await click('Edit shapes')
  await click('Duplicate shape')
  await click('Hide Shape 2')
  await click('Mute Shape 2')
  const layer=(await score()).stack.at(-1)
  assert.deepEqual([layer.hidden,layer.mute],[true,true])
  assert.ok(await button('Show Shape 2').isVisible()&&await button('Unmute Shape 2').isVisible())
  // ?debug shows the on-device readout.
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  await page.getByLabel('Debug').filter({hasText:'ctx'}).waitFor()
})
test('strike points have one home in Rhythm, and Visuals leads there',async t=>{
  const {page,click,field,button,score}=await studio(t,'Low Tide')
  await click('Choose Pendulums')
  assert.equal(await field('Note trigger').count(),0)
  await click('Strike points are in Rhythm ›')
  assert.equal(await button('Rhythm').getAttribute('aria-pressed'),'true')
  // The section is brought into view.
  await page.waitForFunction(()=>{const el=document.querySelector('aside [data-section="Strike points"]'),box=el?.closest('.inspector');return el&&Math.abs(el.getBoundingClientRect().top-box.getBoundingClientRect().top-8)<3})
  await click('Left edge')
  await field('Note trigger').selectOption('Custom')
  await click('+ Point')
  assert.deepEqual((await score()).markers,[0,50])
  await field('Note trigger').selectOption('Geometry')
  assert.equal(await button('Left edge').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Center').getAttribute('aria-pressed'),'true')
})
test('shape handles, editable points, repetition and layer order survive undo and reload',async t=>{
  const {page,click,button,score}=await studio(t)
  async function drag(selector,dx,dy){
    const r=await page.locator(selector).first().boundingBox()
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+dx,y+dy,{steps:5})
    await page.mouse.up()
  }
  await click('Edit shapes')
  await click('Duplicate shape')
  const duplicated=await score()
  await drag('.handles .move',-90,-50)
  assert.ok((await score()).stack[1].x<duplicated.stack[1].x)
  await click('Undo')
  assert.deepEqual(await score(),duplicated)
  await click('Redo')
  await drag('[aria-label="Resize shape"]',-40,-35)
  assert.ok((await score()).stack[1].sx<.8)
  await drag('[aria-label="Rotate shape"]',60,0)
  assert.ok((await score()).stack[1].angle>0)
  await click('Choose Star')
  await click('Edit path points')
  await drag('.handles .node',35,25)
  const point=(await score()).stack[1].content.ensemble.anchors[0]
  assert.ok(Math.abs(point[0])>.01)
  await page.locator('.midpoint').first().click()
  assert.equal((await score()).stack[1].content.ensemble.anchors.length,17)
  await page.locator('[aria-label="Path point 3"]').click({modifiers:['Shift']})
  assert.equal((await score()).stack[1].content.ensemble.anchorGate,2)
  const repeat=page.getByRole('spinbutton',{name:'Shapes',exact:true})
  await repeat.fill('3');await repeat.press('Enter')
  await click('Send back')
  const scene=await score()
  assert.equal(scene.stack[0].repeats,3)
  await click('Play')
  await click('Zen')
  assert.ok(await page.locator('canvas').isVisible())
  assert.equal(await page.locator('.handles').count(),0)
  await page.keyboard.press('Escape')
  await page.reload()
  await button('Edit shapes').waitFor()
  assert.deepEqual(await score(),scene)
  assert.ok(await page.locator('h1').filter({hasText:'Sixfold'}).isVisible())
})
test('custom chord and bass interval can be changed and restored',async t=>{
  const {page,click,field,menu,score}=await studio(t,'Still Water')
  await click('Parts')
  await field('Role').selectOption('Bass')
  const slider=page.locator('label').filter({hasText:'Bass interval'}).locator('input')
  await slider.press('ArrowRight')
  assert.equal((await score()).layers[0].bassInterval,-11)
  await click('Music')
  await page.locator('summary').filter({hasText:'Custom chords'}).click()
  await menu('Chord root').selectOption('1')
  await page.getByLabel('Suffix',{exact:true}).fill('maj9')
  await page.getByLabel('Chord intervals',{exact:true}).fill('0 4 7 11 14')
  await click('Apply chord')
  assert.deepEqual((await score()).voicings[0],{root:1,label:'maj9',tones:[0,4,7,11,14]})
  await click('On');await click('Off')
  assert.equal((await score()).voicings[0].root,1)
  await menu('Chord 1').selectOption('3')
  assert.equal((await score()).voicings,undefined)
})
test('write a progression by name, voice-lead it, invert a chord and keep it through reload',async t=>{
  const {page,click,menu,score}=await studio(t,'Still Water')
  await click('Music')
  await page.locator('summary').filter({hasText:'Write progression'}).click()
  const text=page.getByLabel('Progression text',{exact:true})
  assert.equal(await text.inputValue(),'Dm – B♭ – F – C')
  await text.fill('Am Xq F')
  assert.ok(await page.getByRole('button',{name:'Apply progression'}).isDisabled())
  await menu('Examples').selectOption('I–IV–V–I')
  await click('Apply progression')
  const s=await score()
  assert.deepEqual(s.progression.map((_,i)=>s.voicings[i].root),[2,7,9,2])
  assert.equal(await text.inputValue(),'D – G – A – D')
  await page.locator('summary').filter({hasText:'Custom chords'}).click()
  const intervals=page.getByLabel('Chord intervals',{exact:true})
  const before=await intervals.inputValue()
  await click('Invert up')
  assert.notEqual(await intervals.inputValue(),before)
  await click('Apply chord')
  const inverted=(await score()).voicings[0].tones
  assert.notDeepEqual(inverted,s.voicings[0].tones)
  await page.reload()
  await click('Music')
  await page.locator('summary').filter({hasText:'Write progression'}).click()
  assert.equal(await page.getByLabel('Progression text',{exact:true}).inputValue(),'D – G – A – D')
  const saved=await score()
  assert.deepEqual(saved.voicings[0].tones,inverted)
  assert.equal(saved.voicings[1].root,7)
})
test('draw a new gate and path from a voice scene, then make a ring of visual repeats',async t=>{
  const {page,click,score}=await studio(t,'Low Tide')
  await click('Edit shapes')
  // Draw path is in Layers, under Add shape.
  await page.locator('.addShape summary').click()
  await click('Draw path')
  const paper=page.locator('svg[aria-label="Draw a path"]')
  const r=await paper.boundingBox()
  for(const [x,y] of [[0,-100],[120,10],[0,120],[-95,15]]){
    await page.mouse.click(r.x+r.width/2+x,r.y+r.height/2+y)
  }
  await click('Close path')
  const s=await score()
  assert.equal(s.view,'Pendulums')
  assert.equal(s.stack[1].content.ensemble.anchors.length,4)
  assert.equal(s.stack[1].content.ensemble.anchors[0][1],-1)
  const shapes=page.getByRole('spinbutton',{name:'Shapes',exact:true})
  await shapes.fill('5');await shapes.press('Enter')
  await page.locator('label').filter({hasText:'Repeat layout'}).locator('select').selectOption('Ring')
  assert.equal((await score()).stack[1].radial,true)
  await click('Play')
  await click('Pause')
  await click('Delete shape')
  assert.equal((await score()).stack.length,1)
  await click('Undo')
  assert.equal((await score()).stack[1].radial,true)
})
test('saved presets and favorites can be renamed and deleted, and the changes survive reload',async t=>{
  const {page,click,button,menu,field,preset,score}=await studio(t)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Rename')
  await search.press('Enter')
  await page.getByRole('note').filter({hasText:'Choose a saved preset or favorite first'}).waitFor()
  assert.equal(await page.locator('.library details').getAttribute('open'),'')
  await click('Favorite')
  page.once('dialog',d=>d.accept('First'))
  await click('Save this scene')
  await page.locator('h1').filter({hasText:'First'}).waitFor()
  await preset('Low Tide')
  page.once('dialog',d=>d.accept('Second'))
  await click('Save this scene')
  await page.locator('h1').filter({hasText:'Second'}).waitFor()
  await click('Favorite')
  await page.locator('.library summary').click()
  const manage=field('Saved scenes')
  await manage.selectOption({label:'First'})
  page.once('dialog',d=>d.accept('  Dawn chorus  '))
  await click('Rename')
  await menu('Preset').locator('option',{hasText:'★ Dawn chorus'}).waitFor({state:'attached'})
  // Renaming the favorite that is open renames the open scene, so its star stays filled.
  await manage.selectOption({label:'Second · #2'})
  page.once('dialog',d=>d.accept('Evening'))
  await click('Rename')
  await page.locator('h1').filter({hasText:'Evening'}).waitFor()
  assert.equal(await button('Favorite').getAttribute('aria-pressed'),'true')
  await manage.selectOption({label:'Second'})
  page.once('dialog',d=>d.dismiss())
  await click('Delete')
  assert.equal(await menu('Preset').locator('option',{hasText:'★ Second'}).count(),1)
  page.once('dialog',d=>d.accept())
  await click('Delete')
  await menu('Preset').locator('option',{hasText:'★ Second'}).waitFor({state:'detached'})
  await manage.selectOption({label:'Sixfold · #1'})
  page.once('dialog',d=>d.accept())
  await click('Delete')
  const open=await score()
  assert.equal(open.name,'Evening')
  await page.reload()
  await menu('Preset').locator('option',{hasText:'★ Dawn chorus'}).waitFor({state:'attached'})
  const presetNames=await menu('Preset').locator('option').allTextContents()
  assert.ok(presetNames.includes('★ Dawn chorus'))
  assert.ok(!presetNames.some(n=>['★ First','★ Second'].includes(n)))
  await page.locator('.library summary').click()
  const favorites=await field('Favorites').locator('option:not([disabled])').allTextContents()
  assert.deepEqual(favorites.map(n=>n.split(' · ')[0]),['Evening'])
  assert.deepEqual(await score(),open)
  assert.equal(await button('Favorite').getAttribute('aria-pressed'),'true')
  // The longer Library panel still reaches its last controls on a small display.
  await page.setViewportSize({width:1280,height:720})
  for(const name of ['Delete','Import backup']){
    await button(name).scrollIntoViewIfNeeded()
    const box=await button(name).boundingBox()
    assert.ok(box.y>=0&&box.y+box.height<=720,name+' off screen')
  }
  await preset('★ Dawn chorus')
  assert.equal((await score()).name,'Dawn chorus')
})
test('an unreadable saved scene is set aside without emptying favorites or the open scene',async t=>{
  const {page,score}=await studio(t,'Long Arc')
  const good=await score()
  const bad={...good,name:'Too long',seconds:4200}
  await page.evaluate(([good,bad])=>{
    localStorage.setItem('resonance.library.v1.favorites',JSON.stringify([bad,good]))
    localStorage.setItem('resonance.library.v1.last',JSON.stringify([bad,good]))
  },[good,bad])
  await page.reload()
  await page.getByRole('status').filter({hasText:'2 saved scenes could not be opened'}).waitFor()
  assert.deepEqual(await score(),good)
  assert.equal(await page.locator('.library summary').innerText(),'Library (1)')
  const aside=await page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.unreadable')))
  assert.deepEqual(aside.map(v=>v.source+' '+v.data.name).sort(),['favorites Too long','last Too long'])
})
test('Freeze on a shape layer keeps the transport running for the whole scene',async t=>{
  const {page,click,score}=await studio(t,'Five · Seven · Eleven')
  await click('Edit shapes')
  await click('Duplicate shape')
  await click('Rhythm')
  await page.getByText('Starting positions',{exact:true}).click()
  await click('Spread evenly')
  await page.locator('footer .play').click()
  // The lap's fill in the timeline under the stage: well on its way before Freeze, and no further back after it.
  const progress=()=>page.locator('.timeline .rail div').evaluate(e=>+/scaleX\(([^)]+)\)/.exec(e.style.transform)[1])
  await page.waitForFunction(()=>+/scaleX\(([^)]+)\)/.exec(document.querySelector('.timeline .rail div').style.transform)?.[1]>.008)
  const before=await progress()
  await click('Freeze')
  const after=await progress()
  assert.ok(after>=before,'transport went back from '+before+' to '+after)
  const s=await score()
  assert.equal(s.epoch,undefined)
  assert.ok(s.stack[1].content.epoch>0)
  await click('Restart')
  assert.equal((await score()).stack[1].content.epoch,undefined)
})
test('Shuffle builds a v8 discovery that survives reload, and Recall rebuilds v8, v7, v6, v5, v4, v3, v2 and v1 numbers',async t=>{
  const {page,click,menu,field,score,shuffle}=await studio(t)
  const library=async()=>{if(!await page.locator('.library details').evaluate(d=>d.open))await page.locator('.library summary').click()}
  await shuffle()
  const shuffled=await score()
  assert.equal(shuffled.discoveryVersion,8)
  // Notes sounding in every shape layer (a scene may stack a second
  // one); a Conversation's rings, a Harmonograph's pen bells (two a pen).
  const notes=s=>s.conversation?s.conversation.rings.length:s.harmonograph?2*s.harmonograph.pens:
    s.ensemble?s.ensemble.notes*s.ensemble.groups*s.ensemble.copies:s.layers.slice(0,s.count).filter(l=>!l.muted).length
  const voices=[shuffled,...(shuffled.stack??[]).filter(a=>a.content).map(a=>a.content)].reduce((n,s)=>n+notes(s),0)
  assert.ok(voices>=12&&voices<=50,String(voices))
  const [,number,title]=shuffled.name.match(/^Discovery (\d+) · (.+)$/)
  assert.ok(title.length>0)
  assert.ok(shuffled.progression.length>=4&&Object.keys(shuffled.voicings).length===shuffled.progression.length)
  assert.match(await page.locator('.titleLine').innerText(),new RegExp('(Discovery |#)'+number),'the number is in the title, or in the tag beside it')
  // A score that failed validation would be silently dropped from storage.
  await page.reload()
  await click('Skip').catch(()=>{})
  assert.deepEqual(await score(),shuffled)
  await library()
  await field('Recent discoveries').locator('option').filter({hasText:shuffled.name}).waitFor({state:'attached'})
  await page.locator('.library input[aria-label="Open discovery number"]').fill(number)
  assert.equal(await menu('Discovery version').inputValue(),'8')
  await click('Open')
  assert.deepEqual(await score(),shuffled)
  await library()
  await page.locator('.library input[aria-label="Open discovery number"]').fill('15316')
  await menu('Discovery version').selectOption('1')
  await click('Open')
  const old=await score()
  assert.equal(old.name,'Discovery 15316')
  assert.equal(old.discoveryVersion,1)
  await library()
  await menu('Discovery version').selectOption('2')
  await click('Open')
  const second=await score()
  assert.match(second.name,/^Discovery 15316 · /)
  assert.equal(second.discoveryVersion,2)
  await library()
  await menu('Discovery version').selectOption('3')
  await click('Open')
  const fresh=await score()
  assert.match(fresh.name,/^Discovery 15316 · /)
  assert.equal(fresh.discoveryVersion,3)
  assert.ok(fresh.ensemble||fresh.count>=16&&fresh.count<=30)
  // Fewer Orbital voices hide the fastest voices and keep the bass.
  if(!fresh.ensemble)assert.equal(fresh.layers[0].role,'Bass')
  await library()
  await menu('Discovery version').selectOption('4')
  await click('Open')
  const current=await score()
  assert.match(current.name,/^Discovery 15316 · /)
  assert.equal(current.discoveryVersion,4)
  assert.ok(current.ensemble||current.cleanLadder&&current.layers[0].role==='Bass')
  await library()
  await menu('Discovery version').selectOption('5')
  await click('Open')
  const latest=await score()
  assert.match(latest.name,/^Discovery 15316 · /)
  assert.equal(latest.discoveryVersion,5)
  assert.ok(latest.ensemble||latest.cleanLadder&&latest.sweepOrder==='Rising'&&latest.layers[0].role==='Bass')
  await library()
  await menu('Discovery version').selectOption('6')
  await click('Open')
  const sixth=await score()
  assert.match(sixth.name,/^Discovery 15316 · /)
  assert.equal(sixth.discoveryVersion,6)
  await library()
  await menu('Discovery version').selectOption('7')
  await click('Open')
  assert.equal((await score()).discoveryVersion,7)
  await library()
  await menu('Discovery version').selectOption('8')
  await click('Open')
  const newest=await score()
  assert.match(newest.name,/^Discovery 15316 · /)
  assert.equal(newest.discoveryVersion,8)
  await click('Play')
  await page.waitForTimeout(400)
  await click('Pause')
})
// Discovery v7 brings Conversation and Harmonograph scenes into Shuffle: their links open them exactly, show the kind and play.
test('v7 links open a Conversation and a Harmonograph that show their kind, play and match their number',async t=>{
  const {page,click,score}=await studio(t)
  const home=server.resolvedUrls.local[0],before=await score()
  for(const [n,kind] of [[1379,'Conversation'],[1773,'Harmonograph']]){
    await page.goto(home+'?d='+n+'&v=7')
    await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery '+n+' '),n)
    const opened=await score()
    assert.deepEqual(opened,JSON.parse(JSON.stringify(fresh(recallDiscovery(n,before.volume,7)))))
    assert.ok(kind==='Conversation'?opened.conversation:opened.harmonograph,kind)
    await page.locator('.heading small').filter({hasText:kind}).first().waitFor()
    await page.locator('.heading .versionTag').filter({hasText:'v7'}).waitFor()
    await click('Play')
    await page.waitForFunction(()=>document.querySelector('section [role=status]').textContent==='Playing')
    await page.waitForTimeout(400)
    await click('Pause')
  }
})
test('finder opens the library at the discovery version',async t=>{
  const {page}=await studio(t)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('discovery version')
  await search.press('Enter')
  await page.locator('[aria-label="Discovery version"]:focus').waitFor()
  assert.equal(await page.locator('.library details').evaluate(d=>d.open),true)
})
test('Discovery 76 shows its bass chord clock and counts down to its arms and next meeting',async t=>{
  const {page,click,button,menu,field,score}=await studio(t)
  await page.locator('.library summary').click()
  await page.locator('.library input[aria-label="Open discovery number"]').fill('76')
  await menu('Discovery version').selectOption('5')
  await click('Open')
  assert.match((await score()).name,/^Discovery 76 · /)
  // The conducting bass strikes 12 times a cycle, so each chord lasts 1/12.
  await click('Music')
  const chord=field('Change chord')
  assert.equal(await chord.inputValue(),String(1/12))
  assert.equal(await chord.locator('option:checked').innerText(),'Every 1/12 cycle · on each bass strike')
  assert.equal(await chord.locator(':scope>option').count(),8)
  const readout=label=>page.locator('.stats div').filter({has:page.locator('small',{hasText:new RegExp('^'+label+'$')})}).locator('span:not(.hint)')
  assert.ok(await button('Play').isVisible())
  // Stopped at the start: the arms return after the 24-minute cycle, and the
  // 96-turn voice meets the 24-turn bass after one minute.
  await page.locator('.stats span[title="Voices 2, 7"]').waitFor()
  assert.equal(await readout('Arms return').innerText(),'24:00')
  assert.equal(await readout('Partial alignment').innerText(),'01:00')
  // Another listed span replaces the extra entry.
  await chord.selectOption({label:'Every quarter cycle'})
  assert.equal((await score()).chordSpan,.25)
  assert.equal(await chord.locator(':scope>option').count(),7)
})
test('Change chord waits for the runs in voices and groups, the Moon is chosen, and both survive a reload',async t=>{
  const {page,click,field,score,preset}=await studio(t,'Silk')
  const stored=test=>page.waitForFunction(new Function('return ('+test+')(JSON.parse(localStorage.getItem("resonance.library.v1.last"))[0])'))
  await click('Music')
  const chord=field('Change chord')
  // Eight turns in four minutes: a run each 30 s, so a chord of a minute is two.
  await chord.selectOption({label:'Every 2 runs · 01:00'})
  await stored('s=>s.chordRuns===2')
  assert.match(await page.locator('aside').innerText(),/A run is over as voice 15, the slowest, comes home/)
  await click('Visuals')
  await field('Backdrop').selectOption('Moon')
  await stored('s=>s.backdrop==="Moon"')
  const kept=await score()
  await page.reload()
  await click('Music')
  assert.equal(await chord.inputValue(),'run2')
  assert.deepEqual(await score(),kept)
  // Its bass can lead again, or the clock.
  await chord.selectOption({label:'On each strike of voice 1'})
  await stored('s=>!("chordRuns" in s)&&s.layers[0].changesChord')
  await chord.selectOption('run2');await chord.selectOption({label:'Every quarter cycle'})
  await stored('s=>!("chordRuns" in s)&&!s.layers[0].changesChord')
  await preset('Cloister')
  await click('Music')
  await field('Change chord').selectOption({label:'Every 2 runs · 01:36'})
  await stored('s=>s.chordRuns===2')
  assert.match(await page.locator('aside').innerText(),/A run is one lap/)
})
// Bass voices (docs/FEATURES.md, BASS-VOICES): any scene can add one, and its strikes can change the chord.
test('a bass voice added to Low Tide changes the chord on its strikes',async t=>{
  const {page,click,button,field,score}=await studio(t,'Low Tide')
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  await page.evaluate(()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.waitForFunction(()=>/^Dm\s+→\s+B♭\s+·\s+01:04$/.test(document.querySelector('.heading small span')?.textContent??''))
  await click('Parts')
  await click('Add bass voice')
  const added=await score()
  assert.equal(added.count,11)
  assert.deepEqual([added.layers[10].role,added.layers[10].bassNote,added.layers[10].sound,added.layers[10].turns],['Bass','Chord root','Warm Bass',1])
  assert.equal(await field('Role').inputValue(),'Bass')
  await click('Changes chord')
  assert.equal(await button('Changes chord').getAttribute('aria-pressed'),'true')
  assert.equal((await score()).layers[10].changesChord,true)
  // One turn a cycle strikes twice on Pendulums: 32 s chords, under the calm bar's 40 s.
  assert.match(await page.locator('aside').innerText(),/Bass changes the chord on each strike, every 00:32\. That is faster than the calm bar likes/)
  await page.waitForFunction(()=>/^Dm\s+→\s+B♭\s+·\s+00:32$/.test(document.querySelector('.heading small span')?.textContent??''))
  await click('Music')
  assert.equal(await field('Change chord').locator('option:checked').innerText(),'On each strike of Bass')
  // Playing, the chord turns to B flat on the bass's second strike, 32 s in.
  await click('Play')
  await button('Pause').waitFor()
  await page.evaluate(()=>{window.skew+=33})
  await page.waitForFunction(()=>/^B♭\s+→\s+F\s+·/.test(document.querySelector('.heading small span')?.textContent??''))
  await click('Pause')
  // A span from the list returns the chords to the clock.
  await field('Change chord').selectOption({label:'Every full cycle'})
  assert.equal((await score()).layers[10].changesChord,undefined)
  assert.equal((await score()).chordSpan,1)
})
// Harmony walk (docs/FEATURES.md, HARMONY-WALK): the walk writes the progression the chord readout follows.
test('Harmony walk: Hexatonic in Low Tide walks the chord readout through six chords',async t=>{
  const {page,click,button,score}=await studio(t,'Low Tide')
  await page.evaluate(()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await click('Music')
  await page.locator('summary').filter({hasText:'Harmony walk'}).click()
  assert.equal(await page.getByLabel('Walk',{exact:true}).inputValue(),'Hexatonic')
  await click('Apply walk')
  const s=await score()
  const names=walk('Hexatonic',homeTriad(s)).map(triadName)
  assert.deepEqual(names,['Dm','D','F♯m','F♯','B♭m','B♭'])
  assert.equal(s.progression.length,6)
  assert.equal(s.scaleFollowsChord,true)
  assert.equal(await button('Scale follows chord').getAttribute('aria-pressed'),'true')
  const readout=(from,to)=>page.waitForFunction(([a,b])=>{
    const m=(document.querySelector('.heading small span')?.textContent??'').match(/^(\S+)\s+→\s+(\S+)\s+·/)
    return m&&m[1]===a&&m[2]===b
  },[from,to])
  await readout(names[0],names[1])
  // Playing, each 64 s chord hands over to the next, and the sixth leads home.
  await click('Play')
  await button('Pause').waitFor()
  for(let i=1;i<=6;i++){
    await page.evaluate(()=>{window.skew+=64})
    await readout(names[i%6],names[(i+1)%6])
  }
  await click('Pause')
  await page.reload()
  assert.deepEqual((await score()).voicings,s.voicings)
  // Every chord once fitted into Low Tide's 64 s cycle: 24 chords of 2.7 s, and Music says that is quick.
  await click('Music')
  await page.locator('summary').filter({hasText:'Harmony walk'}).click()
  await page.getByLabel('Walk',{exact:true}).selectOption('Every chord once')
  await page.getByLabel('Walk timing',{exact:true}).selectOption('fit')
  assert.match(await page.locator('aside').innerText(),/All 24 chords fit one cycle: each lasts 00:03\. That is shorter than the 40 s the calm bar likes\./)
  await click('Apply walk')
  const fitted=await score()
  assert.equal(fitted.progression.length,24)
  assert.equal(fitted.chordSpan,1/24)
})
// Review 2026-12-22 #7: Walk timing belongs to Individual voices; elsewhere the line states the real chord length.
test('Harmony walk timing: hidden in a Conversation and a Harmonograph, whose line states one chord a phrase or a drawing',async t=>{
  const {page,click,preset}=await studio(t,'Between the Words')
  for(const [scene,line] of [['Between the Words',/One chord a phrase: each lasts 00:40, the whole walk \d\d:\d\d\. The last chord of each conversation holds through its release\./],
    ['Pendulum Garden',/One chord a drawing: each lasts 01:36, the whole walk 09:36\./]]){
    await preset(scene)
    await click('Music')
    const walkBox=page.locator('details:not(.fold)').filter({has:page.locator('summary',{hasText:'Harmony walk'})})
    if(!await walkBox.evaluate(d=>d.open))await walkBox.locator('summary').click()
    assert.equal(await page.getByLabel('Walk timing',{exact:true}).count(),0,scene)
    assert.match(await walkBox.innerText(),line,scene)
  }
  // Individual voices keep Walk timing, and the whole walk follows Change chord.
  await preset('Low Tide')
  await click('Music')
  await page.getByLabel('Walk timing',{exact:true}).waitFor()
  assert.match(await page.locator('aside').innerText(),/Chords follow Change chord: each lasts \d\d:\d\d, the whole walk \d\d:\d\d\./)
})
test('rendered instruments stay below the output ceiling\'s knee for 88 keys and a 30-voice alignment, and a full budget sounds every strike',async t=>{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  const rows=await page.evaluate(()=>window.check())
  for(const row of rows){
    assert.equal(row.fallbacks,0)
    assert.equal(row.strikes,row.count,'every strike sounds within the budget')
  }
  // The safety ceiling is identity below 0.9 and tops out near 0.972, so test against the knee.
  for(const row of rows.slice(0,2))assert.ok(row.peak>.05&&row.peak<.9,JSON.stringify(row))
  assert.ok(rows[2].peak<.98)
})
// Listening checks through the real Mixer in an OfflineAudioContext (scripts/mixer.html quality and
// legacyMatch; `node scripts/mixer.mjs --quality --legacy` prints every sound). Clicks are the largest
// second difference at an event over the steady sound around it, in dB.
test('Sound quality: the sustained bass family and the original patches as bases play without clicks or clipping, at a steady level',async t=>{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  const rows=await page.evaluate(()=>window.quality(['Felt Piano','Warm Bass','Drawbar Organ','Low Strings','Breath Sub'],['Sine','Saw']))
  for(const r of rows){
    const at=JSON.stringify(r)
    // No click at the start, the damper, a hard stop or a retire (measured -44 to 0 dB).
    for(const k of ['onset','damper','stop','retire'])if(r[k]!==null)assert.ok(r[k]<=3,k+' '+at)
    // ... and the stop and the retire did happen: the sound is far quieter just after them.
    assert.ok(r.stopDrop>=30&&r.retireDrop>=20,at)
    // Twelve voices at full velocity over the chord bed stay under the ceiling's knee.
    assert.ok(r.densePeak>.02&&r.densePeak<.9,at)
    assert.ok(r.spread<=(r.sound==='Felt Piano'?11:4),at)
  }
  // A neutral user sound from an original patch matches its oscillators within 1.5 dB.
  for(const r of await page.evaluate(()=>window.legacyMatch([60])))
    for(const k of ['400','1500'])assert.ok(Math.abs(20*Math.log10(r['base'+k]/r['osc'+k]))<1.5&&r.fallbacks===0,JSON.stringify(r))
})
test('Sound quality: rendered chord beds match the oscillators\' level, with no click at the loop point, a chord change, a stop or the takeover',async t=>{
  const page=await browser.newPage()
  t.after(()=>page.close())
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  const {rows,dense}=await page.evaluate(()=>window.beds(['Soft choir','String section (bass)']))
  assert.equal(rows.length,2)
  for(const r of rows){
    const at=JSON.stringify(r)
    assert.ok(Math.abs(r.levelA)<1&&r.level<1.5,at)
    // Clicks as above; a step reads +20 dB or more (measured -25 to +2.6 dB).
    for(const k of ['loop','change','stop','join'])assert.ok(r[k]<=6,k+' '+at)
    // The same chord again crossfades with itself; loops that take over late reach the same level.
    assert.ok(r.again<-80&&Math.abs(r.joined)<.5&&r.dip>-5,at)
    // The loops did play, and the cold start did begin on oscillators.
    assert.deepEqual([r.loops,r.coldStats],[1,'1/1'],at)
  }
  for(const r of dense)assert.ok(r.peak>.02&&r.peak<.9,JSON.stringify(r))
})
// Whole scenes through the real player, rendered offline (window.scene in scripts/mixer.html; `node
// scripts/mixer.mjs --scenes all` prints every one). At the top of Master volume the busiest stay below
// the loudest calm music and never clip; the quietest is still easy to hear.
test('Loudness: no scene is faint, and none is too loud at full Master volume',async t=>{
  const page=await browser.newPage()
  t.after(()=>page.close())
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  for(const name of ['Northern Lights','Quiet Symmetry','Low Tide','Daybreak','Prelude in C']){
    const r=await page.evaluate(n=>window.scene(n,{seconds:12,volume:100}),name),at=JSON.stringify(r)
    assert.ok(r.loudest<=-9&&r.peak<=.85,at)
    assert.ok(r.lufs>=-22,at)
  }
})
// Everything the studio keeps between visits: local storage and the saved presets.
export async function stored(page){
  return page.evaluate(async()=>{
    const local=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('resonance.')).sort().map(k=>[k,localStorage.getItem(k)]))
    const db=await new Promise((done,fail)=>{const r=indexedDB.open('resonance',1);r.onupgradeneeded=()=>r.result.createObjectStore('scores',{autoIncrement:true});r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error)})
    const all=await new Promise(done=>{const q=db.transaction('scores').objectStore('scores').getAll();q.onsuccess=()=>done(q.result)})
    db.close()
    return {local,presets:JSON.stringify(all)}
  })
}
// A stand-in Screen Wake Lock that records requests; `refuse` makes the browser say no.
export async function fakeWakeLock(page,refuse=false){
  await page.evaluate(refuse=>{
    window.locks=[]
    Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async type=>{
      if(refuse)throw new DOMException('Not allowed','NotAllowedError')
      const listeners=[],sentinel={type,released:false,addEventListener:(_,f)=>listeners.push(f),
        release:async()=>{sentinel.released=true},drop:()=>{sentinel.released=true;listeners.forEach(f=>f())}}
      window.locks.push(sentinel)
      return sentinel
    }}})
  },refuse)
}
test('Night: three presets and a timer, a dimmed picture that keeps the screen on, and leaving it changes nothing saved',async t=>{
  const {page,click,button,preset}=await studio(t,'Long Arc')
  page.once('dialog',d=>d.accept('Evening'))
  await click('Save this scene')
  await page.locator('h1').filter({hasText:'Evening'}).waitFor()
  await click('Favorite')
  const before=await stored(page)
  assert.match(before.presets,/Evening/)
  const volumeBefore=await page.getByRole('slider',{name:'Master volume'}).inputValue()
  await fakeWakeLock(page)
  await page.clock.install()
  await click('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  // Night mode loads on first use: its sheet holds a placeholder until then.
  await sheet.getByRole('button',{name:'Screen saver',exact:true}).waitFor()
  for(const name of ['Screen saver','Wind down','Sleep sounds'])assert.ok(await sheet.getByRole('button',{name,exact:true}).isVisible(),name)
  // Wind down always ends; the other two can run all night.
  await sheet.getByRole('button',{name:'Wind down',exact:true}).click()
  assert.equal(await sheet.getByRole('button',{name:'All night'}).count(),0)
  await sheet.getByRole('button',{name:'Sleep sounds',exact:true}).click()
  assert.ok(await sheet.getByRole('button',{name:'All night'}).isVisible())
  assert.match(await sheet.innerText(),/as quiet as you can still hear it; keep the phone away from the pillow/)
  await sheet.getByRole('button',{name:'15 min',exact:true}).click()
  assert.equal(await sheet.getByRole('button',{name:'15 min',exact:true}).getAttribute('aria-pressed'),'true')
  await sheet.getByRole('button',{name:'Start Sleep sounds'}).click()
  await button('Exit Night').waitFor()
  const transport=()=>page.locator('footer .play').textContent()
  await page.waitForFunction(()=>document.querySelector('footer .play').textContent==='Pause')
  assert.match(await page.locator('main').getAttribute('class'),/\bnightMode\b/)
  assert.equal(await page.locator('.zenBar').count(),0,'no glow or pill over the night picture')
  // Keeps the screen on, and asks again when the browser drops the lock.
  assert.equal(await page.evaluate(()=>window.locks.length),1)
  assert.equal(await page.evaluate(()=>window.locks[0].type),'screen')
  await page.locator('.nightControls').getByText('Screen stays on').waitFor()
  await page.evaluate(()=>{window.locks[0].drop();document.dispatchEvent(new Event('visibilitychange'))})
  await page.waitForFunction(()=>window.locks.length===2)
  // The dimmer follows the Brightness slider.
  await page.clock.runFor(100)
  const opacity=()=>page.locator('.nightDim').evaluate(e=>+e.style.opacity)
  assert.ok(Math.abs(await opacity()-.92)<.005,String(await opacity()))
  await page.getByRole('slider',{name:'Brightness'}).fill('30')
  await page.clock.runFor(100)
  assert.ok(Math.abs(await opacity()-.7)<.005,String(await opacity()))
  const volume=page.getByRole('slider',{name:'Night volume'})
  assert.equal(await volume.inputValue(),String(volumeBefore),'Night starts at the volume in use')
  assert.equal(await volume.getAttribute('max'),'100')
  // Controls fade after about five seconds; the first tap only shows them again.
  const controls=page.locator('.nightControls')
  assert.ok(await controls.isVisible())
  await page.clock.runFor(6000)
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.nightControls')).visibility==='hidden')
  const box=await page.locator('.nightCatch').boundingBox()
  await page.mouse.click(box.x+box.width/2,box.y+box.height/3)
  await controls.getByRole('button',{name:'Exit Night'}).waitFor()
  assert.ok(await controls.isVisible())
  assert.equal(await transport(),'Pause','the reveal tap did not pause or change anything')
  assert.deepEqual(await stored(page),before,'nothing saved changes during Night')
  // Escape leaves Night; the scene, favorites and saved presets are exactly as they were.
  await page.keyboard.press('Escape')
  await page.locator('.night').waitFor({state:'detached'})
  assert.doesNotMatch(await page.locator('main').getAttribute('class'),/\bnightMode\b|zen/)
  assert.equal(await page.evaluate(()=>window.locks.every(l=>l.released)),true,'the screen lock is released')
  assert.deepEqual(await stored(page),before)
  assert.equal(await page.locator('h1').innerText(),'Evening')
  await click('Pause')
  await preset('Sixfold')
})
test('Headphones gives notes a direction, is remembered on the device, and is found by plain words',async t=>{
  const {page,click}=await studio(t,'Low Tide')
  await page.addInitScript(()=>{
    window.panners=[]
    const make=BaseAudioContext.prototype.createPanner
    BaseAudioContext.prototype.createPanner=function(){const p=make.call(this);window.panners.push(p);return p}
  })
  await page.reload()
  await click('Play')
  await page.locator('button[aria-label=Pause],button:text-is("Pause")').first().waitFor()
  assert.equal(await page.evaluate(()=>window.panners.length),0,'Off builds no panner')
  const search=page.getByRole('searchbox',{name:'Find a tool'}),button=page.getByRole('button',{name:'Headphones',exact:true})
  await search.fill('airpods')
  await page.locator('.results button').filter({hasText:'Headphones'}).first().waitFor()
  await search.press('Enter')
  await button.waitFor()
  const before=await stored(page)
  if(await button.getAttribute('aria-pressed')!=='true')await button.click()
  await page.waitForFunction(()=>new Set(window.panners.filter(p=>p.panningModel==='HRTF').map(p=>p.positionX.value)).size>2)
  assert.equal((await stored(page)).last,before.last,'it belongs to the device, not the scene')
  await page.reload()
  await click('Mix')
  await page.waitForFunction(()=>[...document.querySelectorAll('button[aria-pressed=true]')].some(b=>b.textContent==='Headphones'))
  await button.click()
  await page.waitForFunction(()=>localStorage.getItem('resonance.headphones')===null)
})
test('Softer high notes changes the notes while playing, is remembered on the device, and is found by plain words',async t=>{
  const {page,click}=await studio(t,'Three Choirs')
  await page.addInitScript(()=>{
    window.lows=[]
    const make=BaseAudioContext.prototype.createBiquadFilter
    BaseAudioContext.prototype.createBiquadFilter=function(){const f=make.call(this);window.lows.push(f);return f}
  })
  await page.reload()
  await click('Play')
  await page.locator('button[aria-label=Pause],button:text-is("Pause")').first().waitFor()
  const search=page.getByRole('searchbox',{name:'Find a tool'}),choice=page.getByRole('combobox',{name:'Softer high notes'})
  await search.fill('piercing')
  // Transpose answers to it too, and comes first.
  await page.locator('.results button').filter({hasText:'Softer high notes'}).first().click()
  await choice.waitFor()
  assert.equal(await choice.inputValue(),'')
  const before=await stored(page),built=await page.evaluate(()=>window.lows.length)
  await choice.selectOption('Softest')
  await page.waitForFunction(n=>window.lows.length>n+2,built)
  assert.equal((await stored(page)).last,before.last,'it belongs to the device, not the scene')
  await page.reload()
  await click('Mix')
  assert.equal(await choice.inputValue(),'Softest')
  await choice.selectOption('Off')
  await page.waitForFunction(()=>localStorage.getItem('resonance.softHighs')===null)
})
test('Sound delay holds the picture back, is remembered, and is found by plain words',async t=>{
  const {page,click}=await studio(t,'Low Tide')
  await click('Mix')
  const slider=page.getByRole('slider',{name:'Sound delay'})
  assert.equal(await slider.inputValue(),'0')
  const before=await stored(page)
  await slider.fill('300')
  assert.equal(await page.evaluate(()=>localStorage.getItem('resonance.soundDelay')),'300')
  assert.equal((await stored(page)).last,before.last,'it belongs to the device, not the scene')
  await page.reload()
  await click('Mix')
  assert.equal(await slider.inputValue(),'300')
  await click('Feel')
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('bluetooth')
  await page.locator('.results button').filter({hasText:'Sound delay'}).first().waitFor()
  await search.press('Enter')
  await slider.waitFor()
  await slider.fill('0')
  assert.equal(await page.evaluate(()=>localStorage.getItem('resonance.soundDelay')),null)
})
test('Night: a refused wake lock says so, and Screen saver can run silent',async t=>{
  const {page,click,button}=await studio(t)
  await fakeWakeLock(page,true)
  await click('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  await sheet.getByRole('button',{name:'Screen saver',exact:true}).click()
  assert.equal(await sheet.getByRole('button',{name:'All night'}).getAttribute('aria-pressed'),'true')
  await sheet.getByRole('button',{name:'Sound',exact:true}).click()
  await sheet.getByRole('button',{name:'Start Screen saver'}).click()
  await page.locator('.nightControls').getByText('the browser declined').waitFor()
  assert.equal(await page.getByRole('slider',{name:'Night volume'}).count(),0,'no volume without sound')
  await button('Exit Night').click()
  assert.ok(await button('Unmute').count()===0,'the mute setting is back as it was')
})

// Feel (src/components/Feel.tsx over src/engine/macros.ts). The fields each
// dial may write match the engine's own table in macros.test.mjs.
const feelOwned={Pace:['slowdown'],Density:['count','layers','ensemble'],Depth:['resonance','bass','pad','bassOctave'],
  Space:['space','delay','feedback','effectsLevel'],Warmth:['tone','attack','release'],Drift:['layers','ensemble']}
const feelLayerKeys={Density:['muted'],Drift:['humanize']},feelEnsembleKeys={Density:['groupLayers'],Drift:['drift','noteDrift']}
const differ=(a={},b={})=>Object.keys({...a,...b}).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))
function feelChanges(before,after,dial){
  const top=differ(before,after)
  assert.ok(top.length,dial+' changed nothing')
  assert.deepEqual(top.filter(k=>!feelOwned[dial].includes(k)),[],dial+' wrote '+top)
  if(top.includes('layers')){
    const keys=new Set(before.layers.flatMap((l,i)=>differ(l,after.layers[i])))
    assert.deepEqual([...keys].filter(k=>!feelLayerKeys[dial]?.includes(k)),[],dial+' layer fields '+[...keys])
  }
  if(top.includes('ensemble'))
    assert.deepEqual(differ(before.ensemble,after.ensemble).filter(k=>!feelEnsembleKeys[dial]?.includes(k)),[],dial+' pattern fields')
}
test('Feel is the first tab, opens for someone new and keeps the tab chosen later',async t=>{
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  page.setDefaultTimeout(15000)
  await page.goto(server.resolvedUrls.local[0])
  const button=name=>page.getByRole('button',{name,exact:true})
  assert.deepEqual(await page.locator('nav button').allTextContents(),['Feel','Rhythm','Parts','Music','Mix','Visuals'])
  assert.equal(await button('Feel').getAttribute('aria-pressed'),'true')
  const guide=await page.locator('.guide').innerText()
  assert.match(guide,/Start with sound/)
  assert.match(guide,/Drag a dial in Feel up or down/)
  await button('Skip').click()
  for(const name of ['Pace','Density','Depth','Space','Warmth','Drift'])
    assert.ok(await page.locator('aside').getByRole('slider',{name,exact:true}).isVisible(),name)
  for(const name of ['Dawn','Night','Tide','Glass','Ember','Cathedral','Sleep'])
    assert.ok(await page.locator('.moods').getByRole('button',{name,exact:true}).isVisible(),name)
  await button('Mix').click()
  await page.reload()
  assert.equal(await button('Mix').getAttribute('aria-pressed'),'true')
  // Parts was called Layers until 2026-12-22: a tab kept under the old name opens Parts.
  await page.evaluate(()=>localStorage.setItem('resonance.tab.v1','Layers'))
  await page.reload()
  assert.equal(await button('Parts').getAttribute('aria-pressed'),'true')
})
test('each Feel dial changes only its own settings in voices and patterns, and Undo restores it',async t=>{
  const {page,click,preset,score}=await studio(t,'Prism')
  const ends={Pace:'End',Density:'Home',Depth:'End',Space:'End',Warmth:'End',Drift:'End'}
  for(const scene of ['Prism','Long Arc','Sixfold']){
    await preset(scene)
    await click('Feel')
    for(const [dial,key] of Object.entries(ends)){
      const slider=page.locator('aside').getByRole('slider',{name:dial,exact:true})
      const before=await score(),reading=await slider.getAttribute('aria-valuenow')
      await slider.press(key)
      const after=await score()
      feelChanges(before,after,dial)
      assert.notEqual(await slider.getAttribute('aria-valuenow'),reading,scene+' '+dial+' reading')
      await click('Undo')
      assert.deepEqual(await score(),before,scene+' '+dial+' undo')
    }
  }
  // Density is the same setting as Orbital voices in Prism.
  await preset('Prism')
  await click('Feel')
  const full=(await score()).count
  await page.locator('aside').getByRole('slider',{name:'Density',exact:true}).press('ArrowDown')
  const thinner=(await score()).count
  assert.ok(thinner<full)
  assert.match(await page.locator('aside').innerText(),new RegExp(thinner+' of '+full+' voices'))
  // One arrow key always moves on, even where Pace sits on a Speed menu step.
  await page.locator('aside').getByRole('slider',{name:'Pace',exact:true}).press('ArrowUp')
  assert.ok((await score()).slowdown<1,'one key step is faster')
  assert.equal(await page.getByRole('combobox',{name:'Speed',exact:true}).inputValue(),String((await score()).slowdown))
  await click('Rhythm')
  assert.equal(await page.locator('label').filter({has:page.locator('[data-help="Orbital voices"]')}).locator('output,.accentText').first().innerText(),String(thinner))
})
test('a Feel drag is one undo step, and dragging back to where it started leaves the scene identical',async t=>{
  const {page,click,score}=await studio(t,'Sixfold')
  await click('Feel')
  const before=await score()
  const slider=page.locator('aside').getByRole('slider',{name:'Space',exact:true})
  const box=await slider.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y-60,{steps:6})
  assert.ok((await score()).space>before.space,'space rose during the drag')
  await page.mouse.move(x,y,{steps:6})
  await page.mouse.up()
  assert.deepEqual(await score(),before)
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y-40,{steps:4})
  await page.mouse.move(x,y-90,{steps:4})
  await page.mouse.up()
  const moved=await score()
  feelChanges(before,moved,'Space')
  await click('Undo')
  assert.deepEqual(await score(),before)
  await click('Redo')
  assert.deepEqual(await score(),moved)
})
test('Richer adds the level it names in one undo step, and Simpler takes it away',async t=>{
  const {page,click,score}=await studio(t,'Silk')
  await click('Feel')
  const panel=page.locator('.richer'),simpler=page.locator('[data-tool=Simpler]'),before=await score()
  await panel.getByText(/^Next: five high notes on \w/).waitFor()
  assert.equal(await simpler.isDisabled(),true)
  await page.locator('[data-tool=Richer]').click()
  await page.waitForFunction(()=>!document.querySelector('[data-tool=Simpler]').disabled)
  const rich=await score()
  assert.equal(rich.count,before.count+5)
  assert.deepEqual(rich.layers.slice(0,before.count),before.layers.slice(0,before.count))
  await click('Undo')
  assert.deepEqual(await score(),before)
  await click('Redo')
  await simpler.click()
  await page.waitForFunction(()=>document.querySelector('[data-tool=Simpler]').disabled)
  assert.deepEqual(await score(),before)
})
test('mood chips apply in one step, show the mood once close, and Sleep only calms',async t=>{
  const {page,click,score}=await studio(t,'Prism')
  await click('Feel')
  const mood=name=>page.locator('.moods').getByRole('button',{name,exact:true})
  const before=await score()
  assert.equal(await mood('Night').getAttribute('aria-pressed'),'false')
  await mood('Night').click()
  const night=await score()
  assert.deepEqual(differ(before,night).filter(k=>![...feelOwned.Depth,...feelOwned.Space,...feelOwned.Warmth].includes(k)),[])
  assert.equal(await mood('Night').getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('.feel').innerText(),/Feels like Night/)
  await click('Undo')
  assert.deepEqual(await score(),before)
  await mood('Sleep').click()
  const sleep=await score()
  assert.ok((sleep.slowdown??1)>(before.slowdown??1),'slower')
  assert.ok(sleep.count<before.count,'sparser')
  assert.ok(sleep.attack>before.attack&&(sleep.tone??5500)<(before.tone??5500),'warmer')
  assert.ok((sleep.resonance??0)<=(before.resonance??0)&&sleep.space>=before.space)
})
test('opening scenes and visiting Feel without touching a dial leaves every scene identical',async t=>{
  const {page,click,preset,score,button}=await studio(t,'Prism')
  for(const scene of ['Prism','Long Arc','Still Water','Three against Two','Sixfold']){
    await preset(scene)
    const before=await score()
    await click('Feel')
    for(const name of ['Pace','Density','Depth','Space','Warmth','Drift']){
      const slider=page.locator('aside').getByRole('slider',{name,exact:true})
      if(await slider.getAttribute('aria-disabled')!=='true')await slider.focus()
    }
    await page.mouse.move(700,400)
    assert.deepEqual(await score(),before,scene)
    assert.equal(await button('Undo').isDisabled(),true,scene+' has no undo step')
    await click('Rhythm')
  }
  // A dial that can do nothing says what it needs.
  await preset('Three against Two')
  await click('Feel')
  assert.equal(await page.locator('aside').getByRole('slider',{name:'Density',exact:true}).getAttribute('aria-disabled'),'true')
  assert.match(await page.locator('.feel .needs').innerText(),/Needs more voices/)
})
test('Feel works on a stacked scene: Warmth reaches every shape and the rest stays on the main layer',async t=>{
  const {page,click,score}=await studio(t,'Sixfold')
  await click('Edit shapes')
  await click('Duplicate shape')
  await click('Feel')
  assert.match(await page.locator('.feel').innerText(),/Warmth’s attack and tail reach every shape/)
  const before=await score()
  await page.locator('aside').getByRole('slider',{name:'Warmth',exact:true}).press('End')
  const warm=await score()
  assert.ok(warm.attack>before.attack)
  assert.deepEqual([warm.stack[1].content.attack,warm.stack[1].content.release],[warm.attack,warm.release])
  await page.locator('aside').getByRole('slider',{name:'Drift',exact:true}).press('Home')
  const tight=await score()
  assert.deepEqual(tight.stack[1].content.ensemble,warm.stack[1].content.ensemble,'other shapes keep their drift')
  assert.equal(tight.ensemble.drift,0)
})
test('Find a tool reaches Feel by plain words',async t=>{
  const {page,button}=await studio(t,'Prism')
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  const first=async q=>{await search.fill(q);return (await page.locator('.results button').first().innerText()).split('\n')[0]}
  assert.equal(await first('slower'),'Pace')
  assert.equal(await first('fewer notes'),'Density')
  assert.equal(await first('brighter'),'Warmth')
  assert.ok((await page.locator('.results').innerText()).length)
  await search.fill('calmer')
  assert.match(await page.locator('.results').innerText(),/Mood/)
  await search.fill('depth')
  const depth=await page.locator('.results').innerText()
  assert.match(depth,/Feel depth/)
  assert.match(depth,/3D depth\s*Repeating groups · Visuals/)
  await search.fill('fewer notes')
  await search.press('Enter')
  await page.locator('[aria-label="Density"]:focus').waitFor()
  assert.equal(await button('Feel').getAttribute('aria-pressed'),'true')
})
test('Find a tool knows plain words for camera angles, colours, groups, saving and sparser scenes',async t=>{
  const {page}=await studio(t,'Long Arc')
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  // The names each word must reach; other results may rank above them.
  const words={tilt:['Camera tilt','3D','Orbit flattening'],perspective:['3D','Orbit flattening'],angle:['3D','Orbit flattening'],sparser:['Density'],
    'add group':['Groups'],'more groups':['Groups'],theme:['Palette'],save:['Saved scenes'],export:['Saved scenes'],ellipse:['Orbit flattening'],square:['Orbit path'],
    camera:['3D','Zoom'],glow:['Bloom'],tonic:['Key'],major:['Scale']}
  for(const [word,names] of Object.entries(words)){
    await search.fill(word)
    await page.locator('.results button,.results p:not(:text-is("Loading…"))').first().waitFor()
    const found=(await page.locator('.results button').evaluateAll(list=>list.map(b=>b.firstChild?.textContent?.trim())))
    for(const name of names)assert.ok(found.includes(name),'"'+word+'" should offer '+name+'; found '+found.join(', '))
  }
})
test('Find a tool knows the words asked for: trigger points, loading, keys and pitch, Pianoteq',async t=>{
  const {page}=await studio(t,'Long Arc'),search=page.getByRole('searchbox',{name:'Find a tool'}),first=page.locator('.results button').first()
  for(const [words,name] of [['add trigger point','Points per turn'],['load preset','Composition'],['load a preset','Composition'],['save preset','Save as preset'],['change the key','Key'],['5th','Transpose'],
    ['lower the scale','Transpose'],['pianoteq','MIDI output'],['logic pro','MIDI output'],['screensaver','Night mode'],['partial alignment','Next alignment']]){
    await search.fill(words);await first.waitFor()
    assert.equal(await first.evaluate(b=>b.firstChild.textContent.trim()),name,words)
  }
})
// Find a tool (review 2026-12-22, #8 and #9): the header, the transport, Speed and Composition have
// entries of their own, the renamed Parts tab keeps its old words, and common plain words land.
const headerTools=['Undo','Redo','Guide','Night mode','Zen','Fullscreen','Record','Clean output','New scene','Randomize scene',
  'Play','Restart','Previous composition','Next composition','Mute all','Speed','Composition']
test('Find a tool reaches the header, transport, Speed and Composition, and knows louder, drums, minor key and the old Layers names',async t=>{
  const {page,score}=await studio(t,'Still Water')
  const before=await score()
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  const results=async q=>{
    await search.fill(q)
    // The index loads just after the studio draws.
    await page.locator('.results button,.results p:not(:text-is("Loading…"))').first().waitFor()
    return page.locator('.results button').evaluateAll(list=>list.map(b=>b.firstChild?.textContent?.trim()))
  }
  // [query, names it must offer, the name that must rank first]
  for(const [q,names,top] of [['louder',['Master volume','Volume']],['quieter',['Master volume','Volume']],['drums',['Role'],'Role'],
    ['change instrument',['Instrument'],'Instrument'],['minor key',['Key','Scale']],['background colour',['Palette']],
    ['night',['Night mode'],'Night mode'],['sleep timer',['Night mode']],['export video',['Record'],'Record'],['record video',['Record']],
    ['undo',['Undo'],'Undo'],['play',['Play'],'Play'],['pause',['Play']],['speed',['Speed'],'Speed'],['guide',['Guide'],'Guide'],
    ['zen',['Zen'],'Zen'],['fullscreen',['Fullscreen'],'Fullscreen'],['clean output',['Clean output'],'Clean output'],['preset',['Composition']],
    ['layer instrument',['Part instrument'],'Part instrument'],['group layer',['Group part']],['layers tab',['Part instrument','Solo','Role']],
    ['hide layer',['Layer visibility'],'Layer visibility'],['mute layer',['Mute layer'],'Mute layer']]){
    const found=await results(q)
    for(const name of names)assert.ok(found.includes(name),'"'+q+'" should offer '+name+'; found '+found.join(', '))
    if(top)assert.equal(found[0],top,'"'+q+'" ranks '+top+' first')
  }
  // The renamed tab: Parts entries say so.
  await search.fill('Part instrument')
  assert.match(await page.locator('.results button').first().innerText(),/Parts$/)
  // Each new entry opens its own control, at full width and with the extra header tools behind ⋯ (1150 px).
  const problems=await sweepFinder(page,{place:'on the left',disabled:documentedDisabled(),where:'desktop 1440',only:headerTools})
  await page.setViewportSize({width:1150,height:900})
  problems.push(...await sweepFinder(page,{place:'on the left',disabled:documentedDisabled(),where:'desktop 1150',only:headerTools}))
  if(problems.length)assert.fail(problems.join('\n  '))
  assert.deepEqual(await score(),before,'Find a tool changes nothing')
  // At 1150 px Randomize scene opens the ⋯ tools and focuses the button inside them.
  await search.fill('Randomize scene');await search.press('Enter')
  await page.locator('.headerExtra [data-tool="Randomize scene"]:focus').waitFor()
  assert.equal(await page.getByRole('button',{name:'More tools',exact:true}).getAttribute('aria-expanded'),'true')
})
// The header (review 2026-12-22, #12 and decision 7): one line at every desktop width, Find a tool
// never under 175 px, and below 1360 px the extra tools sit in a popover under ⋯.
test('the header stays one line at 1000, 1150, 1280, 1360 and 1440 px; Find a tool keeps its width and the extra tools move behind ⋯',async t=>{
  const {page,button}=await studio(t,'Still Water')
  const extra=['New scene','Randomize scene','Clean output','Record','Night mode','Zen','Fullscreen']
  for(const width of [1000,1150,1280,1360,1440]){
    await page.setViewportSize({width,height:720})
    const m=await page.evaluate(extra=>{
      const h=document.querySelector('header'),shown=el=>!!el&&el.getClientRects().length>0
      const buttons=[...h.querySelectorAll('button')].filter(shown)
      return {height:h.offsetHeight,overflow:h.scrollWidth-h.clientWidth,finder:document.querySelector('.finder').getBoundingClientRect().width,
        tall:buttons.filter(b=>b.offsetHeight>36).map(b=>b.getAttribute('aria-label')||b.textContent.trim()),
        outside:buttons.filter(b=>b.getBoundingClientRect().right>innerWidth).map(b=>b.getAttribute('aria-label')||b.textContent.trim()),
        more:shown(h.querySelector('.moreTools')),extra:extra.map(n=>shown(h.querySelector('[data-tool="'+n+'"]')))}
    },extra)
    const at=width+' px: '
    assert.equal(m.height,60,at+'one line')
    assert.ok(m.overflow<=0,at+'the header scrolls sideways by '+m.overflow)
    assert.deepEqual(m.tall,[],at+'buttons wrapped to two lines')
    assert.deepEqual(m.outside,[],at+'buttons past the window')
    assert.ok(m.finder>=175,at+'Find a tool is '+m.finder+' px')
    assert.equal(m.more,width<1360,at+'⋯ shown below 1360 px only')
    assert.deepEqual(m.extra,extra.map(()=>width>=1360),at+'extra tools in the row from 1360 px')
    // Shuffle options and the recorder open inside the window.
    const inside=sel=>page.locator(sel).first().evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})
    await button('Shuffle options').click()
    assert.ok(await inside('.shufflePanel'),at+'Shuffle options runs past the window')
    await page.keyboard.press('Escape')
    await page.locator('.shufflePanel').waitFor({state:'detached'})
    if(width<1360)await button('More tools').click()
    await page.locator('[data-tool="Record"]').click()
    assert.ok(await inside('.recorder .panel')&&await inside('.recorder .panel .accent'),at+'the recorder runs past the window')
    await button('Close recorder').click()
    if(width>=1360)continue
    await page.keyboard.press('Escape')
    // ⋯ opens the extra tools under the header, inside the window; Escape and a press outside close them.
    await button('More tools').click()
    const open=await page.evaluate(extra=>extra.map(n=>{const r=document.querySelector('[data-tool="'+n+'"]')?.getBoundingClientRect()
      return !!r&&r.width>0&&r.top>=60&&r.right<=innerWidth&&r.bottom<=innerHeight}),extra)
    assert.deepEqual(open,extra.map(()=>true),at+'the ⋯ tools show below the header')
    await page.keyboard.press('Escape')
    assert.equal(await button('More tools').getAttribute('aria-expanded'),'false',at+'Escape closes ⋯')
    await button('More tools').click()
    await page.locator('section canvas').first().click({position:{x:5,y:5}})
    assert.equal(await button('More tools').getAttribute('aria-expanded'),'false',at+'a press outside closes ⋯')
  }
})
// Shortcuts and Escape (review 2026-12-22, decision 8 and quick win 9).
test('New scene: Escape cancels as Cancel does and Forward returns to it, but Escape in Find a tool or a text field does not',async t=>{
  const {page,button,score}=await studio(t,'Low Tide')
  const before=await score()
  const maker=page.locator('aside .maker')
  await button('New scene').click()
  await maker.first().waitFor()
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name!==name,before.name)
  const made=await score()
  // Escape in Find a tool closes only its list; in the scene's name it stays in the field.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('drift')
  await search.press('Escape')
  assert.equal(await maker.count()>0,true,'Escape in Find a tool keeps New scene')
  for(let i=0;i<5;i++)await maker.getByRole('button',{name:'Next step',exact:true}).click()
  const name=maker.getByRole('textbox',{name:'Scene name',exact:true})
  await name.fill('Evening')
  await name.press('Escape')
  assert.equal(await maker.count()>0,true,'Escape in the name keeps New scene')
  // Escape closes what is open on top first: Shuffle options, then a tip.
  await button('Shuffle options').click()
  await page.keyboard.press('Escape')
  await page.locator('.shufflePanel').waitFor({state:'detached'})
  assert.equal(await maker.count()>0,true,'Escape closing Shuffle options keeps New scene')
  await maker.getByRole('button',{name:'Previous step',exact:true}).focus()
  await page.getByRole('tooltip').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('tooltip').waitFor({state:'detached'})
  assert.equal(await maker.count()>0,true,'Escape closing a tip keeps New scene')
  // Then Escape cancels: the scene before comes back, and Forward returns to the one made.
  await page.keyboard.press('Escape')
  await maker.first().waitFor({state:'detached'})
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name===name,before.name)
  assert.equal((await score()).name,before.name)
  await button('Forward to next scene').click()
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name===name,made.name)
})
test('Jump to scrolls each section of the long tabs into view and says what each tab edits',async t=>{
  const {page,click,preset,menu}=await studio(t,'Still Water',folded)
  const row=page.getByRole('group',{name:'Jump to',exact:true})
  const line=page.locator('.editScope .crumbs')
  // The Editing line says what the tab edits: the shape, then the whole scene or the arrangement.
  async function check(tab,scope,labels){
    await click(tab)
    assert.deepEqual((await line.locator('.crumb').allTextContents()).slice(1,1+scope.length),scope,tab+' scope')
    // Sections in a part that loads on first use (MIDI) once it has drawn.
    for(const label of labels)await page.locator('aside [data-section="'+label+'"]').first().waitFor({state:'attached'})
    assert.deepEqual(await row.getByRole('button').evaluateAll(list=>list.map(b=>b.textContent)),labels,tab+' sections')
    assert.deepEqual(await page.locator('aside [data-section]').evaluateAll(list=>list.map(el=>el.dataset.section)),labels,tab+' sections in order')
    for(const label of labels){
      await row.getByRole('button',{name:'Jump to '+label,exact:true}).click()
      // The heading reaches the top of the panel, or the panel is scrolled as far as it goes.
      await page.waitForFunction(label=>{
        const el=document.querySelector('aside [data-section="'+label+'"]'),box=el.closest('.inspector')
        const top=el.getBoundingClientRect().top-box.getBoundingClientRect().top
        return Math.abs(top-8)<3||top>0&&top<box.clientHeight&&box.scrollTop+box.clientHeight>=box.scrollHeight-2
      },label)
    }
  }
  await check('Music',['whole scene'],['Instruments','Key & scale','Chords','Bass & pad','Melody'])
  await check('Mix',['whole scene'],['Balance','Room for notes','Effect levels','Space & depth','MIDI'])
  await check('Rhythm',['Individual voices'],['Voices','Strike points','Cycle & tempo','Over time','Variation'])
  await check('Parts',[],['Voice','Sound','Pitch','Timing','Steps'])
  await check('Visuals',['Individual voices'],['Views','Camera & depth','Movement','Color & light','Pitch & cues'])
  await click('Music')
  await click('On')
  // Without chords Bass & pad keeps Bass voice octave (Individual voices); the sustained bass and pad go.
  await check('Music',['whole scene'],['Instruments','Key & scale','Chords','Bass & pad','Melody'])
  assert.equal(await page.locator('aside [data-help="Bass octave"]').count(),0)
  assert.equal(await page.locator('aside [data-help="Bass voice octave"]').count(),1)
  await preset('Sixfold')
  await check('Visuals',['Repeating groups'],['Path & motion','Camera & depth','Movement','Color & light','Pitch & cues'])
  await check('Rhythm',['Repeating groups'],['Strike points','Over time'])
  await click('Edit shapes')
  await click('Duplicate shape')
  await check('Visuals',['Shape 2','Repeating groups'],['Path & motion','Camera & depth','Movement','Color & light','Pitch & cues'])
  // The copy is picked: Music and Mix name it and Mix opens with its own mix; Whole scene goes back.
  await check('Music',['Shape 2'],['Instruments','Key & scale','Chords','Bass & pad','Melody'])
  await check('Mix',['Shape 2'],['Shape mix','Balance','Room for notes','Effect levels','Space & depth','MIDI'])
  await click('Whole scene')
  await check('Music',['whole scene'],['Instruments','Key & scale','Chords','Bass & pad','Melody'])
  await menu('Chord sound').selectOption('Notes only')
  assert.equal(await row.getByRole('button',{name:'Jump to Bass & pad',exact:true}).count(),0)
})
test('Key and pitch, under the stage, moves the key and the whole scene in steps, and stops at two octaves',async t=>{
  const {page,click,button,menu,preset,score}=await studio(t,'Still Water')
  const key=page.locator('.keyButton'),panel=page.getByRole('dialog',{name:'Key and pitch'}),shift=async()=>(await score()).transpose
  const stored=n=>page.waitForFunction(n=>(JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].transpose??0)===n,n)
  const before=await score()
  await key.click()
  await menu('Scene key').selectOption({label:'G'})
  assert.equal((await score()).root,7)
  assert.match(await key.textContent(),/^G /)
  let now=0
  for(const [name,by] of [['Down an octave',-12],['Down a 5th',-7],['Down a 3rd',-4],['Up a 5th',7],['Up a 3rd',4],['Down a whole tone',-2],['Down a half tone',-1],['Up a half tone',1],['Up a whole tone',2],['Up an octave',12],['Up a half tone',1]]){
    await click(name);await stored(now+=by)
  }
  assert.match(await panel.textContent(),/Up a half tone/)
  await click('Up an octave');await stored(13)
  assert.equal(await button('Up an octave').isDisabled(),true)
  assert.equal(await button('Down an octave').isDisabled(),false)
  // Music shows the same shift: one setting, two places to reach it.
  await click('Music')
  assert.equal(await page.locator('label').filter({has:page.locator('[data-help="Transpose"]')}).locator('select option:checked').textContent(),'Up an octave and a half tone')
  await key.click()
  assert.match(await key.textContent(),/octave/)
  await click('Back to as written');await stored(0)
  assert.equal(await shift(),undefined)
  await menu('Scene key').selectOption(String(before.root))
  assert.deepEqual(await score(),before)
  // A carol's notes are written out: there the key moves the whole scene, and Music names the same key.
  await preset('Silent Night')
  if(!await panel.count())await key.click()
  await menu('Scene key').selectOption({label:'C'});await stored(2)
  assert.match(await key.textContent(),/^C .*Up a whole tone/i)
  assert.equal(await page.locator('label').filter({has:page.locator('[data-help="Key"]')}).locator('select option:checked').textContent(),'C')
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'detached'})
})
test('Parts shows what a voice plays, changes it to a chosen note, and adds a group in Repeating groups',async t=>{
  const {page,click,button,menu,preset,score}=await studio(t,'Long Arc')
  await click('Parts')
  const notes=menu('Voice note'),before=await score()
  const from=await notes.locator('option:checked').textContent(),to=(await notes.locator('option').allTextContents()).find(n=>n!==from)
  assert.match(from,/^[A-G]♯?\d$/)
  await notes.selectOption({label:to})
  assert.equal(await notes.locator('option:checked').textContent(),to)
  const after=await score()
  assert.notDeepEqual(after.layers,before.layers)
  assert.deepEqual({...after,layers:0},{...before,layers:0})
  // Add voice is in view without a scroll.
  const box=await button('Add voice').boundingBox()
  assert.ok(box.y+box.height<940,'Add voice is off screen')
  await preset('Low Tide')
  await click('Repeating groups')
  await click('Parts')
  const {groups}=(await score()).ensemble
  await click('Add group')
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].ensemble.groups===n,groups+1)
  assert.equal(await menu('Group part').inputValue(),String(groups))
  await click('Notes in the phrase ›')
  assert.equal(await button('Rhythm').getAttribute('aria-pressed'),'true')
})
test('On desktop a section is open until you fold it, and stays as you leave it',async t=>{
  const {page,click}=await studio(t,'Still Water',folded)
  const kept=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.folds.v1')))
  const heading=page.locator('.fold.main>summary').filter({hasText:'Strike points'})
  await click('Rhythm')
  assert.equal(await page.locator('.fold.main:not([open])').count(),0)
  await heading.click()
  assert.deepEqual(await kept(),['-Strike points'])
  await click('Music');await click('Rhythm')
  assert.equal(await page.locator('.fold.main:not([open])').count(),1)
  // Jump to opens it without folding the others, and without remembering.
  await click('Jump to Strike points')
  assert.equal(await page.locator('.fold.main:not([open])').count(),0)
  assert.deepEqual(await kept(),['-Strike points'])
  await heading.click();await heading.click()
  assert.deepEqual(await kept(),['Strike points'])
})
test('A fold stays as you leave it, also after a reload; one that Find a tool or Jump to opens is not remembered',async t=>{
  const {page,click}=await studio(t,'Still Water',folded)
  await click('Mix')
  const fold=page.locator('.fold').filter({hasText:'More levels'}),air=page.getByRole('slider',{name:'Air',exact:true})
  const kept=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.folds.v1')))
  assert.equal(await air.isVisible(),false,'closed for someone new')
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Air')
  await search.press('Enter')
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Air')
  assert.equal(await air.isVisible(),true)
  assert.deepEqual(await kept(),[])
  await click('Music')
  await click('Mix')
  assert.equal(await air.isVisible(),false)
  await click('Jump to Space & depth')
  assert.equal(await page.getByRole('slider',{name:'Shimmer',exact:true}).isVisible(),true)
  assert.deepEqual(await kept(),[])
  await fold.locator('summary').click()
  assert.deepEqual(await kept(),['More levels'])
  await page.reload()
  await air.waitFor()
  await fold.locator('summary').click()
  assert.deepEqual(await kept(),[])
})
test('Find a tool opens the saving tools in the scene rail without changing the scene',async t=>{
  const {page,score}=await studio(t,'Sixfold')
  const before=await score()
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [query,name] of [['save as','Save as preset'],['export','Export backup'],['bookmark','Favorite'],['revert','Reset preset'],['restore file','Import backup']]){
    await search.fill(query)
    const first=page.locator('.results button').first()
    assert.equal(await first.evaluate(b=>b.firstChild.textContent.trim()),name)
    assert.equal(await first.locator('span').innerText(),'Scene')
    await search.press('Enter')
    await page.waitForFunction(name=>{
      const a=document.activeElement
      return !!a?.closest('.sceneRail')&&(a.textContent.trim()===name||a.getAttribute('aria-label')===name||a.dataset.tool===name)
    },name)
  }
  assert.equal(await page.locator('.library details').evaluate(d=>d.open),true,'the Library opened for the backup tools')
  assert.deepEqual(await score(),before)
})
test('a click shows no tip over the controls under it; the ?, keyboard focus and hover still explain',async t=>{
  const {page,click,button}=await studio(t,'Sixfold')
  // React renders a tip within a frame of the event that shows it.
  const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const tips=page.getByRole('tooltip')
  await click('Edit shapes')
  await frames()
  assert.equal(await tips.count(),0,'clicking Edit shapes leaves the shape tiles uncovered')
  await click('Edit shapes')
  await click('Visuals')
  assert.doesNotMatch(await page.locator('aside').innerText(),/Drag the 3D stage/,'2D says nothing about dragging')
  await click('3D')
  await frames()
  assert.equal(await tips.count(),0,'clicking 3D leaves the camera dials uncovered')
  assert.match(await page.locator('aside').innerText(),/Drag the 3D stage/)
  await page.locator('aside [data-help="Zoom"]').click()
  assert.match(await tips.innerText(),/closer/)
  await page.keyboard.press('Tab')
  assert.match(await tips.innerText(),/closer.*arrow keys/s,'keyboard focus explains the dial')
  const twist=await page.getByRole('slider',{name:'Twist',exact:true}).boundingBox()
  await page.mouse.move(twist.x+twist.width/2,twist.y+twist.height/2,{steps:4})
  await page.getByRole('tooltip').filter({hasText:'Rotate inner paths'}).waitFor()
  assert.ok(await button('Reset camera').isVisible())
})
test('Camera tilt and Camera turn move the same camera as a drag on the stage; 2D and older scenes keep theirs',async t=>{
  const {page,click,score,preset}=await studio(t,'Long Arc')
  await click('Visuals')
  const aside=page.locator('aside')
  assert.match(await aside.innerText(),/Choose Orbits to change the rings with Orbit path and Orbit flattening/)
  assert.match(await aside.innerText(),/full 3D camera with tilt, turn and zoom is in Repeating groups/)
  await preset('Sixfold')
  await click('Visuals')
  assert.equal((await score()).camera,undefined)
  assert.match(await aside.innerText(),/Switch to 3D to tilt, turn and zoom/)
  const tilt=aside.getByRole('slider',{name:'Camera tilt',exact:true}),turn=aside.getByRole('slider',{name:'Camera turn',exact:true})
  assert.equal(await tilt.count(),0,'no camera dials in 2D')
  assert.equal((await score()).camera,undefined,'looking at the camera section adds no camera')
  await click('3D')
  const shown=async()=>[Number(await tilt.getAttribute('aria-valuenow')),Number(await turn.getAttribute('aria-valuenow'))]
  const expected=camera=>[Math.round(camera.pitch),Math.round(((camera.yaw%360)+540)%360-180)]
  assert.deepEqual(await shown(),[32,-24])
  await tilt.press('ArrowUp')
  assert.equal((await score()).camera.pitch,34)
  await turn.press('Home')
  assert.equal((await score()).camera.yaw,-180)
  assert.deepEqual(await shown(),[34,-180])
  // A drag on the stage moves the same camera, and the dials follow it.
  const stage=await page.locator('canvas').first().boundingBox()
  const x=stage.x+stage.width/2,y=stage.y+stage.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x-140,y+40,{steps:6})
  await page.mouse.up()
  const dragged=(await score()).camera
  assert.notEqual(dragged.yaw,-180)
  assert.notEqual(dragged.pitch,34)
  assert.deepEqual(await shown(),expected(dragged))
  await click('Reset camera')
  assert.deepEqual(await shown(),[32,-24])
  assert.deepEqual((await score()).camera,{yaw:-24,pitch:32,zoom:100})
  await click('2D')
  assert.equal((await score()).camera,undefined)
})
// Points per turn and Rotate points: Long Arc's points move to the left of
// each figure and strike there; the choice survives a reload, and One point
// at 0° is Play point again.
test('Long Arc: Two points · both sides and Rotate points put strikes on the left and survive a reload',async t=>{
  const {page,click,button,score}=await studio(t,'Long Arc')
  const stored=check=>page.waitForFunction(check,undefined,{polling:50})
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  assert.equal(await button('One point').getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('aside').innerText(),/About 0\.15 strikes a second/)
  await click('Two points · both sides')
  await stored(`(s=>s.trigger==='Custom'&&String(s.markers)==='0,50')(${read})`)
  assert.equal(await button('Two points · both sides').getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('aside').innerText(),/About 0\.31 strikes a second \(Play point: 0\.15 strikes a second\)/)
  const dial=page.locator('aside').getByRole('slider',{name:'Rotate points',exact:true})
  await dial.press('Home')
  for(let j=0;j<45;j++)await dial.press('ArrowUp')
  await stored(`(s=>String(s.markers)==='50,0')(${read})`)
  assert.equal(await dial.getAttribute('aria-valuenow'),'180')
  await click('One point')
  await stored(`(s=>s.trigger==='Custom'&&String(s.markers)==='50')(${read})`)
  assert.match(await page.locator('aside').innerText(),/No point sits on the play point/)
  // Drawn and struck on the left: the renderer draws at laneLocal of each strike's phase.
  const s=await score()
  const lanes=voiceLanes(s,'Lissajous',1200,800,300),B=cycleBeats(s),list=crossings(s,B,B+200)
  assert.ok(list.length>20)
  for(const h of list.filter(h=>s.layers[h.i].role!=='Bass'))
    assert.ok(laneLocal('Lissajous',lanes[h.i],phase(s,h.i,h.beat),1200,800,300)[0]<=1e-9,'voice '+h.i)
  await page.reload()
  await click('Rhythm')
  assert.equal(await button('One point').getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('aside').getByRole('slider',{name:'Rotate points',exact:true}).getAttribute('aria-valuenow'),'180')
  // Edit points… opens the detailed editor on the same points.
  await click('Edit points…')
  await page.locator('aside .markers .rail button:focus').waitFor()
  assert.equal(await page.locator('aside .markers .rail button').first().getAttribute('aria-label'),'Trigger point 1 at 50%')
  // Back at 0° it is Play point again.
  await page.locator('aside').getByRole('slider',{name:'Rotate points',exact:true}).press('Home')
  await stored(`(s=>s.trigger==='Top')(${read})`)
})
// Discovery 14184 (v6): Orbits voices behind a Halo pattern on the Pendulum path.
// Layers picks the pattern; Two points · both sides strikes at both ends of its swing.
test('14184: Layers picks the Halo pendulum, Two points · both sides strikes at both ends and survives a reload',async t=>{
  const {page,click,button,menu}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  // The main layer (Orbits) is edited first; Layers lists the front layer first.
  const rows=page.locator('.layerRows .layerName')
  assert.deepEqual(await rows.evaluateAll(list=>list.map(b=>b.innerText.replace(/\s+/g,' ').trim())),['Halo Pendulum path · 12 notes','Main Orbits · 13 voices'])
  // Find a tool leads to the pattern layer, not to converting the orbits.
  await findNote(page,'Points per lap','Choose Halo in Layers, then open Rhythm.')
  await page.locator('[data-layer="1"] .layerName:focus').waitFor()
  assert.equal(await button('Points per lap').count()+await page.locator('aside [data-help="Points per lap"]').count(),0)
  await rows.filter({hasText:'Halo'}).click()
  await page.locator('.editScope').filter({hasText:'Repeating groups'}).waitFor()
  assert.equal(await button('One point').getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('aside').innerText(),/0° is the left end of the swing/)
  await click('Two points · both sides')
  await stored(`(s=>s.stack[1].content.ensemble.gates===2&&s.ensemble===undefined)(${read})`)
  assert.equal(await button('Two points · both sides').getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('aside').innerText(),/About 0\.60 strikes a second \(One point: 0\.30 strikes a second\)/)
  // Struck at both ends: the stage draws each body at patternBody, and the gates where they sound.
  const s=JSON.parse(await page.evaluate(`JSON.stringify(${read})`)),content=s.stack[1].content,p=content.ensemble
  const lanes=ensembleLanes(p,content.camera,300),B=cycleBeats(content)
  const sides=new Set(crossings(content,B,2*B).map(h=>{const b=patternBody(p,lanes,h.i,h.beat,B);return Math.sign(Math.round(b.at(b.u).x*1e6))}))
  assert.deepEqual([...sides].sort(),[-1,1])
  await page.reload()
  await click('Rhythm')
  await page.locator('.layerRows .layerName').filter({hasText:'Halo'}).click()
  await page.locator('.editScope').filter({hasText:'Repeating groups'}).waitFor()
  assert.equal(await button('Two points · both sides').getAttribute('aria-pressed'),'true')
  // Back to one point stores neither field.
  await click('One point')
  await stored(`(e=>!('gates' in e)&&!('gateRotate' in e))(${read}.stack[1].content.ensemble)`)
})
test('Target base speed says when every voice has a fixed speed',async t=>{
  const {page}=await studio(t,'Long Arc')
  await page.locator('summary').filter({hasText:'Orbit speeds'}).click()
  assert.match(await page.locator('aside').innerText(),/Not used: every voice has a fixed speed/)
})
test('Feel tips name its own dials, and Density offers to clear a solo it needs gone',async t=>{
  const {page,click,score}=await studio(t,'Sixfold')
  await click('Parts')
  await click('Solo')
  assert.equal((await score()).ensemble.soloGroup,0)
  await click('Feel')
  const density=page.locator('aside').getByRole('slider',{name:'Density',exact:true})
  assert.equal(await density.getAttribute('aria-disabled'),'true')
  assert.match(await page.locator('.feel .needs').innerText(),/Needs every group playing/)
  await page.locator('.feel .needs').getByRole('button',{name:'Clear solos',exact:true}).click()
  assert.equal((await score()).ensemble.soloGroup,undefined)
  assert.equal(await density.getAttribute('aria-disabled'),null)
  // Tips load just after the studio draws: a ? explains itself once they are here.
  await page.locator('aside .hint').first().hover()
  await page.getByRole('tooltip').waitFor()
  await page.mouse.move(700,400)
  await page.locator('aside').getByRole('slider',{name:'Depth',exact:true}).focus()
  const tip=await page.getByRole('tooltip').innerText()
  assert.match(tip,/Body underneath the notes/)
  assert.doesNotMatch(tip,/folds in space/)
})
// Review 2026-12-22 #2: in a Conversation Density sets Canons and in a Harmonograph Pens, with a readout
// that counts them; Drift is off with a note. Neither touches the hidden Individual-voices settings.
test('Feel in a Conversation and a Harmonograph: Density sets Canons or Pens, Drift is off with a note',async t=>{
  const {page,click,preset,score}=await studio(t,'Between the Words')
  const feelDial=name=>page.locator('.feelDial').filter({has:page.getByRole('slider',{name,exact:true})})
  for(const [scene,field,key,full,less,note] of [
    ['Between the Words','conversation','canons','The voice and 3 of 3 canons','The voice and 2 of 3 canons','Drift has no meaning for rings that must agree.'],
    ['Pendulum Garden','harmonograph','pens','4 of 4 pens','3 of 4 pens','Drift has no meaning for pendulums.']]){
    await preset(scene)
    await click('Feel')
    const before=await score()
    assert.equal(await feelDial('Density').locator('output').innerText(),full,scene)
    // One key press is one real step and one Undo step.
    await feelDial('Density').getByRole('slider').focus()
    await page.keyboard.press('ArrowDown')
    await page.waitForFunction(([f,k,n])=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0][f][k]===n,[field,key,before[field][key]-1])
    assert.equal(await feelDial('Density').locator('output').innerText(),less,scene)
    const after=await score()
    assert.deepEqual(after.layers,before.layers,scene+': hidden voices untouched');assert.equal(after.count,before.count)
    // Drift is off, says why, and Find a tool says it too.
    assert.equal(await feelDial('Drift').getByRole('slider').getAttribute('aria-disabled'),'true')
    assert.equal(await feelDial('Drift').locator('.needs').innerText(),note)
    await findNote(page,'Drift',note.replace('Drift has','It has'))
    await page.getByRole('button',{name:'Undo',exact:true}).click()
    await page.waitForFunction(([f,k,n])=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0][f][k]===n,[field,key,before[field][key]])
  }
  // Opened as Individual voices, then made a Conversation: Density goes down and back up, out of all four canons.
  await preset('Still Water')
  await click('Conversation')
  await click('Feel')
  const density=feelDial('Density')
  assert.equal(await density.locator('output').innerText(),'The voice and 2 of 4 canons')
  await density.getByRole('slider').focus()
  await page.keyboard.press('ArrowDown')
  await density.locator('output',{hasText:'The voice and 1 of 4 canons'}).waitFor()
  await page.keyboard.press('ArrowUp')
  await density.locator('output',{hasText:'The voice and 2 of 4 canons'}).waitFor()
})
test('Night: when the timer runs out the picture goes black, sound stops, the screen is released and the scene is untouched',async t=>{
  const {page,click}=await studio(t,'Long Arc')
  const before=await stored(page)
  await fakeWakeLock(page)
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  await page.evaluate(()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await click('Night mode')
  const sheet=page.getByRole('dialog',{name:'Night mode'})
  await sheet.getByRole('button',{name:'Sleep sounds',exact:true}).click()
  await sheet.getByRole('button',{name:'15 min',exact:true}).click()
  await sheet.getByRole('button',{name:'Start Sleep sounds'}).click()
  await page.waitForFunction(()=>document.querySelector('footer .play').textContent==='Pause')
  await page.evaluate(()=>{window.skew=15*60+1})
  await page.waitForFunction(()=>document.querySelector('footer .play').textContent==='Play')
  await page.waitForFunction(()=>+document.querySelector('.nightDim').style.opacity===1)
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.nightControls')).visibility==='hidden')
  assert.equal(await page.evaluate(()=>window.locks.every(l=>l.released)),true,'the screen may sleep')
  // A tap shows Play again; the scene and saved data are as they were.
  const box=await page.locator('.nightCatch').boundingBox()
  await page.mouse.click(box.x+box.width/2,box.y+box.height/3)
  await page.locator('.nightControls').getByRole('button',{name:'Play again'}).waitFor()
  await page.locator('.nightControls').getByText('Ended',{exact:true}).waitFor()
  assert.deepEqual(await stored(page),before)
  await page.locator('.nightControls').getByRole('button',{name:'Exit Night'}).click()
  assert.deepEqual(await stored(page),before)
})
// One home for each control (REGRESSION.md, 2026-12-23): the names of the removed copies still find it.
test('Find a tool knows the old names of controls that moved, and opens their one home',async t=>{
  const {page}=await studio(t)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [old,home] of [['shape instrument','Instrument'],['level %','Shape level'],['hide shape','Layer visibility'],['mute shape','Mute layer'],
    ['sustained bass','Bass instrument'],['sustained pad','Pad instrument'],['add as layer','Shuffled shape'],['discovery number','Open discovery'],
    ['recall discovery','Open discovery'],['keyboard shortcuts','Guide']]){
    await search.fill(old)
    await page.waitForFunction(home=>[...document.querySelectorAll('.results button')].slice(0,3).some(b=>b.firstChild?.textContent?.trim()===home),home,{timeout:5000})
      .catch(async()=>assert.fail('"'+old+'" should offer '+home+' in the first three; found '+(await page.locator('.results button').allInnerTexts()).join(' / ')))
  }
})
// Shuffle options, scene history, More like this and Shuffled shape.
function shufflePanel(page){
  const panel=page.locator('.shufflePanel')
  const chip=(name,group)=>(group?panel.getByRole('group',{name:group,exact:true}):panel).getByRole('button',{name,exact:true})
  const pressed=async(name,group)=>await chip(name,group).getAttribute('aria-pressed')==='true'
  const recall=s=>page.evaluate(async s=>(await import('/src/engine/discovery.ts')).recallDiscovery(s.seed,s.volume,s.discoveryVersion,s.discoveryOptions),s)
  return {panel,chip,pressed,recall}
}
test('Shuffle options steer every shuffle, persist through reload, and a steered scene recalls exactly',async t=>{
  const {page,click,score}=await studio(t)
  const {panel,chip,pressed,recall}=shufflePanel(page)
  const before=await score()
  await click('Shuffle options')
  assert.equal(await pressed('Any','Mood'),true)
  await chip('Night').click()
  await chip('Voices').click()
  await panel.getByRole('slider',{name:'Fewest notes',exact:true}).fill('12')
  await panel.getByRole('slider',{name:'Most notes',exact:true}).fill('16')
  await chip('Keep key').click()
  assert.equal(await panel.locator('.notesRange output').innerText(),'12–16')
  // Shuffle stays one tap, and honours the options.
  await click('Shuffle')
  const steered=await score()
  assert.deepEqual(steered.discoveryOptions,{mood:'Night',arrangement:'Voices',notes:[12,16],key:before.root})
  const voices=steered.count+(steered.stack??[]).reduce((n,a)=>n+(a.content?.count??0),0)
  assert.ok(!steered.ensemble&&voices>=12&&voices<=16,String(voices))
  assert.equal(steered.root,before.root)
  assert.match(await page.locator('section [role=status]').innerText(),/Night/)
  assert.deepEqual(await recall(steered),steered)
  await page.reload()
  assert.deepEqual(await score(),steered)
  // Library recalls the number with the options the scene stores.
  await page.locator('.library summary').click()
  await page.locator('.library input[aria-label="Open discovery number"]').fill(String(steered.seed))
  await page.getByRole('combobox',{name:'Recall options',exact:true}).selectOption('scene')
  await click('Open')
  assert.deepEqual(await score(),steered)
  await click('Shuffle options')
  assert.equal(await pressed('Night'),true)
  assert.equal(await pressed('Voices'),true)
  assert.equal(await pressed('Keep key'),true)
  assert.equal(await panel.locator('.notesRange output').innerText(),'12–16')
  // Keep sound and look: the new scene takes this one's instruments, mix and visuals, and still recalls.
  await chip('Keep sound').click()
  await chip('Keep look').click()
  await chip('Shuffle now').click()
  const kept=await score()
  assert.notEqual(kept.name,steered.name)
  assert.deepEqual([kept.root,kept.view,kept.palette,kept.resonance,kept.space,kept.trail],[steered.root,steered.view,steered.palette,steered.resonance,steered.space,steered.trail])
  assert.ok(kept.discoveryOptions.sound&&kept.discoveryOptions.look)
  assert.deepEqual(await recall(kept),kept)
  await chip('Reset options').click()
  assert.equal(await pressed('Any','Mood'),true)
  assert.equal(await pressed('Keep sound'),false)
  await click('Shuffle')
  assert.equal((await score()).discoveryOptions,undefined)
})
test('Notes 50–60 in Shuffle options gives 50 to 60 voices or pattern notes, up to 88 on a computer, and recalls exactly',async t=>{
  const {page,click,score}=await studio(t)
  const {panel,recall}=shufflePanel(page)
  await click('Shuffle options')
  const fewest=panel.getByRole('slider',{name:'Fewest notes',exact:true}),most=panel.getByRole('slider',{name:'Most notes',exact:true})
  assert.deepEqual([await fewest.getAttribute('max'),await most.getAttribute('max')],['88','88'])
  assert.match(await panel.locator('.notesCap').innerText(),/Up to 88/)
  await most.fill('60')
  await fewest.fill('50')
  assert.equal(await panel.locator('.notesRange output').innerText(),'50–60')
  for(let n=0;n<3;n++){
    await click('Shuffle')
    const s=await score()
    assert.deepEqual(s.discoveryOptions,{notes:[50,60]})
    const size=s.ensemble?s.ensemble.notes*s.ensemble.groups*s.ensemble.copies:s.count
    assert.ok(size>=50&&size<=60,`seed ${s.seed}: ${size}`)
    if(!s.ensemble)assert.ok(s.layers.length>=s.count)
    assert.deepEqual(await recall(s),s)
  }
  await page.reload()
  await click('Shuffle options')
  assert.equal(await panel.locator('.notesRange output').innerText(),'50–60','the range persists')
})
test('Back and Forward return scenes as they were left, with their undo steps, and survive a reload',async t=>{
  const {page,click,button,score,shuffle}=await studio(t)
  const back=button('Back to previous scene'),forward=button('Forward to next scene')
  const original=await score()
  const volume=page.getByRole('slider',{name:'Master volume',exact:true})
  await volume.fill('31')
  const edited=await score()
  assert.equal(edited.volume,31)
  await shuffle()
  await volume.fill('22')
  const shuffled=await score()
  assert.equal(await forward.isDisabled(),true)
  await back.click()
  assert.deepEqual(await score(),edited,'Back keeps the edits')
  assert.equal(await button('Undo').isDisabled(),false,'and the undo steps')
  await forward.click()
  assert.deepEqual(await score(),shuffled,'Forward keeps the shuffled scene\'s edits too')
  await back.click()
  await button('Undo').click()
  assert.equal((await score()).volume,original.volume)
  // Revert still returns to the preset as opened.
  await click('Reset preset')
  assert.deepEqual(await score(),original)
  await page.reload()
  await back.click()
  assert.equal((await score()).name,'Three Choirs','the scenes behind this one survive a reload')
  await forward.click()
  assert.deepEqual(await score(),original)
})
test('More like this keeps the mood, arrangement, key and size of the open scene',async t=>{
  const {page,click,score,shuffle}=await studio(t)
  const {chip,recall}=shufflePanel(page)
  await shuffle()
  const first=await score()
  await click('Shuffle options')
  await chip('More like this').click()
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name!==name,first.name)
  const next=await score()
  const mood=await page.evaluate(async s=>(await import('/src/engine/shuffle.ts')).moodOf(s),first)
  assert.equal(next.discoveryOptions.mood,mood)
  assert.equal(next.root,first.root)
  assert.equal(!!next.ensemble,!!first.ensemble)
  // Asked for within 3; a progression that holds fewer voices can give a few fewer.
  // (A Conversation or a Harmonograph gives another of its kind: its own test below.)
  const size=s=>s.count+(s.stack??[]).reduce((n,a)=>n+(a.content?.ensemble?a.content.ensemble.notes:a.content?.count??0),0)
  if(!first.ensemble&&!first.conversation&&!first.harmonograph)assert.ok(size(next)<=size(first)+3&&size(next)>=Math.max(8,size(first)-8),size(first)+' → '+size(next))
  assert.deepEqual(await recall(next),next)
})
test('More like this from Between the Words gives another Conversation that recalls from its link',async t=>{
  const {page,click,score}=await studio(t,'Between the Words')
  const {chip,recall}=shufflePanel(page)
  const first=await score()
  assert.ok(first.conversation)
  await click('Shuffle options')
  await chip('More like this').click()
  await page.waitForFunction(name=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name!==name,first.name)
  const next=await score()
  assert.ok(next.conversation&&!next.harmonograph&&!next.ensemble,'a Conversation again')
  assert.equal(next.discoveryVersion,8)
  assert.equal(next.root,first.root)
  assert.equal(next.discoveryOptions.conversation.family,'Counting')
  assert.ok(Math.abs(next.conversation.rings.length-first.conversation.rings.length)<=2)
  assert.deepEqual(await recall(next),next)
  const exact=await page.evaluate(async s=>(await import('/src/engine/share.ts')).linkFor(s).exact,next)
  assert.equal(exact,true,'its link rebuilds it exactly')
})
test('Shuffled shape stacks a quieter shuffled shape on the scene, plays, and Undo removes it',async t=>{
  const {page,click,button,score,shuffle}=await studio(t)
  const add=async()=>{await page.locator('.addShape summary').click();await click('Shuffled shape')}
  await shuffle()
  const main=await score()
  // A v6 shuffle may already hold a second shape layer of its own.
  const own=main.stack?.length??1
  await add()
  const one=await score()
  assert.equal(one.stack.length,own+1)
  assert.equal(one.name,main.name,'the open scene stays open')
  const layer=one.stack[own]
  assert.ok(layer.content&&layer.level<100&&layer.sx<1,JSON.stringify({level:layer.level,sx:layer.sx}))
  await add()
  assert.equal((await score()).stack.length,own+2)
  assert.match(await page.locator('.layersTop').innerText(),new RegExp((own+2)+' layers'))
  assert.match(await page.locator('section [role=status]').innerText(),new RegExp('shape layer '+(own+2)))
  await click('Play')
  await page.waitForFunction(()=>document.querySelector('section [role=status]').textContent==='Playing')
  await page.waitForTimeout(500)
  await click('Pause')
  await button('Undo').click()
  assert.equal((await score()).stack.length,own+1)
  await page.reload()
  assert.equal((await score()).stack.length,own+1,'a stacked scene is stored whole')
})
test('Find a tool reaches Shuffle options, scene Back and Shuffled shape',async t=>{
  const {page}=await studio(t)
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [q,tool] of [['more like this','More like this'],['keep key','Keep key'],['add as layer','Shuffled shape'],['back','Back']]){
    await search.fill(q)
    await search.press('Enter')
    await page.locator('[data-tool="'+tool+'"]:focus').waitFor()
  }
})
test('Orbital voices reaches 88 on a computer: raising it grows the scene, lowering keeps the new voices',async t=>{
  const {page,click,score}=await studio(t,'Long Arc')
  const voices=page.locator('label').filter({has:page.locator('[data-help="Orbital voices"]')}).locator('input[type=range]')
  assert.equal(await voices.getAttribute('max'),'88')
  const stored=await score()
  assert.equal(stored.layers.length,30)
  await voices.fill('60')
  const grown=await score()
  assert.equal(grown.count,60)
  assert.equal(grown.layers.length,60)
  assert.deepEqual(grown.layers.slice(0,30),stored.layers)
  assert.ok(grown.ladderGroups.reduce((a,g)=>a+g.size,0)>=60)
  await voices.fill('20')
  assert.equal((await score()).layers.length,60)
  // The turns pattern takes up to 88 numbers and grows the scene the same way.
  const pattern=page.getByLabel('Turns pattern',{exact:true})
  await page.locator('summary').filter({hasText:/^Rhythm/}).click()
  await pattern.fill(Array.from({length:70},(_,i)=>i+5).join(' '))
  await click('Apply rhythm')
  const applied=await score()
  assert.equal(applied.count,70);assert.equal(applied.layers.length,70)
  assert.equal(applied.layers[69].turns,74)
  // Applying remounts the editor closed.
  await page.locator('summary').filter({hasText:/^Rhythm/}).click()
  await pattern.fill(Array.from({length:89},(_,i)=>i+5).join(' '))
  assert.equal(await page.getByRole('button',{name:'Apply rhythm',exact:true}).isDisabled(),true)
  // Add stays available up to 88.
  await click('Parts')
  assert.equal(await page.getByRole('button',{name:'Add voice',exact:true}).isDisabled(),false)
  await click('Rhythm')
  await voices.fill('88')
  await click('Parts')
  assert.equal(await page.getByRole('button',{name:'Add voice',exact:true}).isDisabled(),true)
  assert.equal((await score()).layers.length,88)
  await click('Play')
  await page.waitForTimeout(600)
  await click('Pause')
})

// Add sits above the voice grid, so clicking it again and again at one spot
// lands every time: the button never moves as the grid grows. Each new voice
// takes a note no melody voice plays (layers.ts addVoice; add-voice.test.mjs).
test('Add stays put above the voice grid: repeated clicks at one spot each add a voice on a new note',async t=>{
  const {page,click,score}=await studio(t,'Resonant Chain')
  await click('Parts')
  const add=page.getByRole('button',{name:'Add voice',exact:true})
  await add.scrollIntoViewIfNeeded()
  const box=await add.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
  // Where it is laid out (a pressed button shrinks a little: :active).
  const spot=()=>add.evaluate(el=>{const r=el.parentElement.getBoundingClientRect();return [r.x,r.y,el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight]})
  const at=await spot(),base=(await score()).count
  const stored=n=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].count===n,n)
  for(let k=1;k<=8;k++){
    await page.mouse.click(x,y)
    await stored(base+k)
    assert.deepEqual(await spot(),at,'Add moved after click '+k)
  }
  // A quick burst at the same spot: every click lands.
  for(let k=0;k<6;k++)await page.mouse.click(x,y)
  await stored(base+14)
  assert.deepEqual(await spot(),at)
  assert.equal(await page.locator('.voices button').count(),base+14)
  // The grid comes after the actions.
  const grid=await page.locator('.voices').boundingBox()
  assert.ok(grid.y>=box.y+box.height,'voice grid below the actions')
  // The first new voices climb above the scene's highest note, each on its own.
  const s=await score()
  assert.equal(s.ladderGroups.reduce((a,g)=>a+g.size,0),base+14)
  assert.ok(s.ladderGroups.some(g=>g.kind==='steps'&&g.above&&g.top===96),'a voice group above the others holds the new voices')
})

// Share links. A desktop shares by copying (navigator.share is removed, as on
// most desktop browsers); the clipboard is stubbed so the copied text is read.
const copyOnly=()=>{
  Object.defineProperty(navigator,'share',{value:undefined,configurable:true})
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}},configurable:true})
}
const last=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
const status=page=>page.locator('section [role=status]').innerText()
// The scene Library's Recall builds, as stored (JSON) after opening.
const recalled=(seed,volume,version,options)=>JSON.parse(JSON.stringify(fresh(recallDiscovery(seed,volume,version,options))))
test('a discovery link opens that exact scene, stays in the address and keeps the last scene on Back',async t=>{
  const {page,click,score}=await studio(t)
  const before=await score()
  const home=server.resolvedUrls.local[0]
  await page.goto(home+'?d=4242&v='+latestVersion)
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 4242'))
  const opened=await score()
  assert.deepEqual(opened,recalled(4242,before.volume,latestVersion))
  await page.waitForURL(home+'?d=4242&v='+latestVersion)
  await page.locator('section [role=status]').filter({hasText:/^Opened shared link · Discovery 4242/}).waitFor()
  await page.locator('.heading .versionTag').filter({hasText:'v'+latestVersion}).waitFor()
  await click('Back to previous scene')
  assert.deepEqual(await score(),before)
  await click('Forward to next scene')
  assert.deepEqual(await score(),opened)
  // A reload finds the scene already open, so the link is not opened again, and the last scene is still behind it.
  await page.reload()
  assert.deepEqual(await score(),opened)
  await click('Back to previous scene')
  assert.deepEqual(await score(),before)
})
test('Share copies a link that opens the same discovery in another browser; edits and presets are handled',async t=>{
  const {page,click,score,preset,shuffle}=await studio(t,'Sixfold',copyOnly)
  const home=server.resolvedUrls.local[0]
  await shuffle()
  const shuffled=await score()
  const number=shuffled.name.match(/^Discovery (\d+)/)[1]
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  const url=await page.evaluate(()=>window.copied)
  assert.equal(url,home+'?d='+number+'&v='+shuffled.discoveryVersion)
  assert.equal(await page.getByRole('textbox',{name:'Share link',exact:true}).inputValue(),url)
  await page.locator('section [role=status]').filter({hasText:'Link copied'}).waitFor()
  assert.match(await page.getByRole('dialog',{name:'Share'}).innerText(),new RegExp('Discovery '+number+' · v'+shuffled.discoveryVersion+'[\\s\\S]*Opens this exact scene'))
  await click('Close share')
  // Another browser: its own storage, nothing in common but the link.
  const other=await browser.newPage({viewport:{width:1440,height:940}})
  t.after(()=>other.close())
  await other.goto(url)
  await other.waitForFunction(n=>localStorage.getItem('resonance.library.v1.last')?.includes('Discovery '+n),number)
  assert.deepEqual({...await last(other),volume:shuffled.volume},shuffled)
  // An edited discovery shares whole, and says how to get the number as first shuffled.
  await click('Slower')
  await page.evaluate(()=>{window.copied=''})
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  assert.ok((await page.evaluate(()=>window.copied)).startsWith(home+'#sv=1&s='))
  assert.match(await page.getByRole('dialog',{name:'Share'}).innerText(),new RegExp('whole scene[\\s\\S]*type '+number+' with v'+shuffled.discoveryVersion))
  await click('Close share')
  // A built-in composition shares its name.
  await preset('Low Tide')
  await page.evaluate(()=>{window.copied=''})
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  const tide=await page.evaluate(()=>window.copied)
  assert.equal(tide,home+'?p=low-tide')
  await other.goto(tide)
  await other.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Low Tide')
  assert.equal(await other.getByRole('combobox',{name:'Preset',exact:true}).locator('option:checked').innerText(),'Low Tide')
  await other.waitForURL(tide)
})
// The address bar (address.ts): always the open scene, rewritten in place.
test('the address follows the open scene without adding history, a reload keeps even the newest edit, and a link never loses the last scene',async t=>{
  const {page,click,score,preset}=await studio(t,'Low Tide')
  const home=server.resolvedUrls.local[0],stored=name=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name===n,name)
  await page.waitForURL(home+'?p=low-tide')
  const length=await page.evaluate(()=>history.length)
  await preset('Corner to Corner')
  await page.waitForURL(home+'?p=corner-to-corner')
  await click('Slower')
  await page.waitForURL(url=>url.hash.startsWith('#sv=1&s='))
  await click('Undo')
  await page.waitForURL(home+'?p=corner-to-corner')
  assert.equal(await page.evaluate(()=>history.length),length,'nothing added to the browser’s history')
  // Reloaded before the address caught up with an edit: the edit stays.
  await page.evaluate(()=>{const put=history.replaceState.bind(history);history.replaceState=(state,...rest)=>{if(state.scene!=='here')put(state,...rest)}})
  await click('Slower')
  await page.waitForFunction(()=>history.state?.scene==='behind')
  let edited=await score()
  await page.reload()
  await page.waitForURL(url=>url.hash.startsWith('#sv=1&s='))
  assert.deepEqual(await score(),edited)
  // Reloaded just as the address was being rewritten: the new mark lands beside the old address, and the edit still stays.
  await page.evaluate(()=>{const put=history.replaceState.bind(history),old=location.href;history.replaceState=(state,title)=>put(state,title,old)})
  await click('Faster');await click('Faster')
  await page.waitForFunction(()=>history.state?.scene==='here')
  edited=await score()
  await page.evaluate(()=>{window.before=true})
  await page.reload()
  await page.waitForFunction(()=>!window.before&&history.state?.scene==='here')
  assert.deepEqual(await score(),edited)
  // The browser can also come back at an older address with no mark at all: the edit still stays.
  await page.evaluate(()=>{window.before=true;history.replaceState(null,'','?p=corner-to-corner')})
  await page.reload()
  await page.waitForFunction(()=>!window.before&&history.state?.scene==='here')
  assert.deepEqual(await score(),edited)
  // Someone else's link, opened here: the edited scene is one Back away, and the Master volume stays.
  await page.getByRole('slider',{name:'Master volume',exact:true}).fill('37')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].volume===37)
  await page.goto(home+'?p=Still+Water')
  await stored('Still Water')
  assert.equal((await score()).volume,37)
  await page.waitForURL(home+'?p=still-water')
  await click('Back to previous scene')
  await stored('Corner to Corner')
  assert.deepEqual(await score(),{...edited,volume:37})
  // A link whose reader did not arrive opens on the next reload.
  await page.waitForURL(url=>url.hash.startsWith('#sv=1&s='))
  await page.route('**/engine/share.ts*',route=>route.abort())
  await page.goto(home+'?p=still-water')
  await page.getByText('This link could not be opened. Showing your last scene.').waitFor()
  await page.unroute('**/engine/share.ts*')
  await page.reload()
  await stored('Still Water')
  await click('Back to previous scene')
  await stored('Corner to Corner')
  // A link to the scene already open changes nothing: Back still leads where it did.
  const kept=await score()
  await page.goto('about:blank')
  await page.goto(urlFor({kind:'scene',scene:kept},home))
  await page.waitForFunction(()=>history.state?.scene==='here')
  assert.deepEqual(await score(),kept)
  await click('Back to previous scene')
  await stored('Low Tide')
})
// Whole-scene links (#sv=1&s=…): any scene, edits and user sounds included.
const soundTide=()=>{
  const s=structuredClone(presets.find(p=>p.name==='Low Tide'))
  s.sound=soundRef('abcd1234');s.layers[1].sound=soundRef('wxyz5678')
  s.userSounds={abcd1234:readSound({version:1,name:'Night bell',base:'Glass Bell',params:{brightness:35,detune:20}}),
    wxyz5678:readSound({version:1,name:'Low wood',base:'Wood Marimba',params:{decay:150,body:40}})}
  return {...s,name:'Low Tide · bells'}
}
test('an edited Low Tide shares whole: another browser opens the identical scene with its sounds at its own volume; a damaged link says so',async t=>{
  const {page,click,score}=await studio(t,'Low Tide',copyOnly)
  const home=server.resolvedUrls.local[0]
  // A whole-scene link pasted into a tab already showing the app (only the fragment changes).
  const sent=soundTide()
  await page.goto(urlFor({kind:'scene',scene:sent},home))
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Low Tide · bells')
  const opened=await score()
  assert.deepEqual(opened,JSON.parse(JSON.stringify(validateScore({...sent,volume:opened.volume}))))
  await page.waitForURL(urlFor({kind:'scene',scene:opened},home))
  await page.locator('section [role=status]').filter({hasText:/^Opened shared link · Low Tide · bells/}).waitFor()
  // Back returns Low Tide as it was left, its preset selected; Forward the shared scene.
  await click('Back to previous scene')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Low Tide')
  assert.equal(await page.getByRole('combobox',{name:'Preset',exact:true}).locator('option:checked').innerText(),'Low Tide')
  await click('Forward to next scene')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Low Tide · bells')
  assert.deepEqual(await score(),opened)
  // Edited at the sender's own volume, Share offers the whole scene and says how long the link is.
  await page.getByRole('slider',{name:'Master volume',exact:true}).fill('37')
  await click('Slower')
  await page.waitForFunction(o=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.volume===37&&JSON.stringify({...s,volume:o.volume})!==JSON.stringify(o)},opened)
  const edited=await score()
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  const url=await page.evaluate(()=>window.copied)
  assert.ok(url.startsWith(home+'#sv=1&s='),url.slice(0,80))
  assert.equal(await page.getByRole('textbox',{name:'Share link',exact:true}).inputValue(),url)
  const note=await page.getByRole('dialog',{name:'Share'}).innerText()
  assert.match(note,new RegExp('This link carries the whole scene \\('+url.length.toLocaleString('en-US')+' characters\\)'))
  await click('Close share')
  // Another browser: its own storage and volume, nothing in common but the link.
  const other=await browser.newPage({viewport:{width:1440,height:940}})
  t.after(()=>other.close())
  const errors=[]
  other.on('pageerror',e=>errors.push(e.message))
  await other.goto(url)
  await other.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0].name==='Low Tide · bells')
  const received=await last(other)
  assert.notEqual(received.volume,37,'the listener keeps their own volume')
  assert.deepEqual({...received,volume:37},edited)
  assert.deepEqual(received.userSounds,sent.userSounds,'the user sounds travel with the scene')
  await other.waitForURL(url)
  await other.locator('section [role=status]').filter({hasText:/^Opened shared link · Low Tide · bells/}).waitFor()
  // A damaged or cut-short link says so and keeps the last scene, in an open tab and on a fresh load.
  for(const address of [home+'#sv=1&s='+url.slice(home.length+8,home.length+60),home+'?from=chat#sv=1&s=@@@']){
    await other.goto(address)
    await other.locator('section [role=status]').filter({hasText:'damaged or cut short'}).waitFor()
    assert.match(await status(other),/Showing your last scene\.$/)
    // The address goes back to the scene on screen, beside its other parameters.
    await other.waitForURL(address.split('#')[0]+url.slice(home.length))
    assert.deepEqual(await last(other),received)
  }
  assert.deepEqual(errors,[])
})
test('a bad link says why and keeps the last scene; Open discovery takes a number or a link',async t=>{
  const {page,click,score}=await studio(t)
  const before=await score(),home=server.resolvedUrls.local[0],shown=urlFor(linkFor(before).link,home)
  for(const [search,reason] of [['?d=12&v='+(latestVersion+1),'reload to update'],['?d=123456&v=4','no discovery number'],['?d=12&v=4&o=%%%','damaged'],['?p=Nowhere','no composition']]){
    await page.goto(home+search)
    await page.locator('section [role=status]').filter({hasText:reason}).waitFor()
    assert.match(await status(page),/Showing your last scene\.$/)
    await page.waitForURL(shown)
    assert.deepEqual(await score(),before)
  }
  // Library: number and version.
  await page.locator('.library summary').click()
  const panel=page.locator('.library')
  await panel.getByRole('textbox',{name:'Open discovery number'}).fill('31')
  assert.equal(await panel.getByRole('combobox',{name:'Discovery version'}).inputValue(),String(latestVersion))
  await panel.getByRole('combobox',{name:'Discovery version'}).selectOption('2')
  await panel.getByRole('button',{name:'Open',exact:true}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 31 '))
  assert.deepEqual(await score(),recalled(31,before.volume,2))
  await page.locator('.heading .versionTag').filter({hasText:'v2'}).waitFor()
  // Library, found by plain words: a pasted link.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('open discovery')
  await search.press('Enter')
  const input=page.locator('.library').getByRole('textbox',{name:'Open discovery number'})
  await page.locator('.library [aria-label="Open discovery number"]:focus').waitFor()
  await input.fill(home+'?d=77&v=1')
  await input.press('Enter')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Discovery 77'))
  assert.deepEqual(await score(),recalled(77,before.volume,1))
  for(const [q,name] of [['share','Share'],['link','Share'],['number','Open discovery']]){
    await search.fill(q)
    assert.ok((await page.locator('.results button').allInnerTexts()).some(r=>r.startsWith(name)),q)
  }
  await search.fill('share')
  await search.press('Enter')
  await page.locator('header .shareScene:focus').waitFor()
})
test('About this scene tells its story beside the stage: try a change and put it back, open a setting, and keep playing',async t=>{
  const {page,click,button,score}=await studio(t,'The Great Convergence')
  const last=want=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].count===n,want)
  const book=button('About this scene'),panel=page.getByRole('dialog',{name:'About this scene'}),line=page.locator('.storyLine p')
  await line.filter({hasText:/^One long wait and one arrival/}).waitFor()
  const before=await score()
  await click('Play')
  await book.click()
  await panel.getByText('Listen for').waitFor()
  assert.ok(await page.evaluate(()=>document.activeElement.matches('.story')),'focus moves in')
  // Clear of the name, the transport and most of the stage.
  const [box,stage,play]=await Promise.all([panel.boundingBox(),page.locator('.artboard').boundingBox(),button('Pause').boundingBox()])
  assert.ok(box.y>=stage.y&&box.y+box.height<=stage.y+stage.height&&box.x+box.width<stage.x+stage.width/4&&play.y>box.y+box.height)
  // A change, put back by a second press or by Undo; the music and the panel stay.
  const few=panel.getByRole('button',{name:/^Keep only four voices/})
  await few.click();await last(4)
  assert.equal(await few.getAttribute('aria-pressed'),'true')
  await line.filter({hasText:/^Your version\./}).waitFor()
  await few.click();await last(12)
  assert.deepEqual(await score(),before)
  await few.click();await last(4)
  await click('Undo');await last(12)
  await few.click();await last(4)
  await panel.getByRole('button',{name:'Back to the original'}).click();await last(12)
  assert.deepEqual(await score(),before)
  assert.ok(await button('Pause').isVisible(),'still playing')
  // A setting opens its control, and the story stays to read.
  await panel.getByRole('button',{name:/^Open Turns pattern/}).click()
  await page.waitForFunction(()=>document.activeElement?.closest('aside'))
  assert.ok(await panel.isVisible())
  // The next scene brings its own story.
  await click('Next')
  await panel.getByText('The Great Convergence').waitFor({state:'detached'})
  // Escape in Find a tool is the field's own.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.focus();await search.press('Escape')
  await page.waitForFunction(()=>document.activeElement===document.body)
  assert.ok(await panel.isVisible())
  // A control in the scene rail, which the panel covers, takes its place.
  await search.fill('Layers panel');await search.press('Enter')
  await page.waitForFunction(()=>document.activeElement?.closest('.sceneRail'))
  await panel.waitFor({state:'detached'})
  await book.click();await panel.waitFor()
  // Escape gives focus back to the book; a press on the stage closes it too.
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'detached'})
  assert.ok(await book.evaluate(el=>el===document.activeElement))
  await book.click();await panel.waitFor()
  await page.locator('.artboard canvas').click({position:{x:600,y:300}})
  await panel.waitFor({state:'detached'})
  // A discovery's number leaves the title for the tag, so its line has room; the panel keeps the whole name.
  await page.goto(server.resolvedUrls.local[0]+'?d=69739&v=6')
  await page.locator('.heading .versionTag').filter({hasText:'#69739 · v6'}).waitFor()
  assert.equal(await page.locator('.heading h1').innerText(),'Rose Window')
  assert.ok(await line.isVisible())
  await book.click()
  await panel.locator('.storyHead').getByText('Discovery 69739 · Rose Window').waitFor()
})
// The notes gate reopens after a scene change even when the next scene's first strike is far
// off. Chrome stops processing a node once its inputs end and skipped the gate's reopen, so
// every note after Many Voices, One Breath to Sixfold was silent while the bed played on.
// Rendered offline in Chrome: the real Player and Mixer, ticked on the audio clock.
test('notes still sound after changing scene to one whose first strike comes later',async t=>{
  const page=await browser.newPage()
  t.after(()=>page.close())
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  const result=await page.evaluate(async()=>{
    const {Mixer,Player}=await import('/src/engine/audio.ts'),{presets}=await import('/src/engine/score.ts'),{fresh}=await import('/src/engine/rhythm.ts')
    const scene=name=>fresh(presets.find(p=>p.name===name)),rate=48000,seconds=5,change=2
    const Real=window.AudioContext
    window.AudioContext=class extends OfflineAudioContext{constructor(){super(2,seconds*rate,rate)}}
    let m;try{m=new Mixer()}finally{window.AudioContext=Real}
    const p=new Player(scene('Many Voices, One Breath'))
    p.mixer=m;p.playing=true
    m.mix(p.played,false);p.seek()
    const ctx=m.ctx,probe=ctx.createAnalyser(),wave=new Float32Array(probe.fftSize)
    m.transport.connect(probe)
    const strikes=[],peaks=[]
    const trigger=m.trigger.bind(m)
    m.trigger=(s,i,k,t,...rest)=>{if(s.name==='Sixfold')strikes.push(t);return trigger(s,i,k,t,...rest)}
    for(let n=1;n*.025<seconds-.1;n++){
      const t=n*.025
      ctx.suspend(t).then(()=>{
        if(Math.abs(t-change)<.01)p.update(scene('Sixfold'),true)
        p.tick()
        if(t>change+1.2){probe.getFloatTimeDomainData(wave);peaks.push(Math.max(...wave.map(Math.abs)))}
        ctx.resume()
      })
    }
    await ctx.startRendering()
    return {first:strikes[0]-change,strikes:strikes.length,gate:m.transport.gain.value,peak:Math.max(...peaks)}
  })
  // Sixfold's first strike lands after the scheduler's look-ahead: the case that went silent.
  assert.ok(result.first>.5&&result.strikes>0,JSON.stringify(result))
  assert.equal(result.gate,1)
  assert.ok(result.peak>.01,JSON.stringify(result))
})
// Chord swell and Tuning (Music), rendered offline through the real Player and Mixer.
test('Chord swell measured offline: it lands on the change, rises, fades to nothing and stays under the ceiling; Tuning keeps every level',async t=>{
  const page=await browser.newPage()
  t.after(()=>page.close())
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  await page.waitForFunction(()=>window.ready)
  const r=await page.evaluate(async()=>{
    const {Mixer,Player}=await import('/src/engine/audio.ts'),{presets,chordWindow,playbackBpm}=await import('/src/engine/score.ts')
    const rate=48000,scene={...presets.find(p=>p.name==='Corner to Corner'),chordSwell:'Deep',swellFade:4}
    // The swell alone (its bass note left, its chord and shimmer right) from 3 s before the first change;
    // `act` at [seconds, what].
    async function alone(act){
      const Real=window.AudioContext
      window.AudioContext=class extends OfflineAudioContext{constructor(){super(2,9*rate,rate)}}
      let m;try{m=new Mixer()}finally{window.AudioContext=Real}
      const p=new Player(scene),ctx=m.ctx,merge=ctx.createChannelMerger(2)
      m.trigger=()=>{};p.mixer=m;p.playing=true;m.mix(scene,false)
      m.makeup.disconnect();merge.connect(ctx.destination)
      m.swellFx.low.disconnect();m.swellFx.high.disconnect()
      for(const [i,n] of [m.swellFx.low,m.swellFx.high].entries())n.connect(merge,0,i)
      p.seek(chordWindow(scene,0).end-(3-.035)*playbackBpm(scene)/60)
      for(let q=.1;q<8.9;q+=.1)ctx.suspend(q).then(()=>{if(act&&q>=act[0]){act[1](p);act=undefined}p.tick();ctx.resume()})
      const buf=await ctx.startRendering()
      return {low:buf.getChannelData(0),high:buf.getChannelData(1)}
    }
    const level=(x,a,b)=>{let e=0;a=Math.round(a*rate);b=Math.round(b*rate);for(let i=a;i<b;i++)e+=x[i]*x[i];return Math.sqrt(e/(b-a))}
    const jump=(x,a,b)=>{let most=0;for(let i=Math.round(a*rate)+1;i<b*rate;i++)most=Math.max(most,Math.abs(x[i]-x[i-1]));return most}
    const {low,high}=await alone(),at=3
    const out={before:level(low,0,at-.002),first:low.findIndex(v=>Math.abs(v)>1e-4)/rate-at,hit:level(low,at+.03,at+.2),
      rise:[1.5,2,2.5,2.9].map(x=>level(high,x,x+.1)),bloom:level(high,at+.6,at+1.1),
      fall:[1,2,3].map(x=>level(low,at+x,at+x+.3)+level(high,at+x,at+x+.3)),after:level(low,at+4.05,8.9)+level(high,at+4.05,8.9)}
    // Turned off as it blooms: it is gone within a second, with no step larger than its own movement.
    const cut=await alone([at+.7,p=>p.update({...scene,chordSwell:undefined})])
    out.cut={step:Math.max(jump(cut.high,at+.69,at+1.6)/jump(high,at+.69,at+1),jump(cut.low,at+.69,at+1.6)/jump(low,at+.69,at+1)),left:level(cut.high,at+1.7,at+2)+level(cut.low,at+1.7,at+2)}
    const paused=await alone([at+.7,p=>p.pause()])
    out.paused=level(paused.high,at+.9,at+2)+level(paused.low,at+.9,at+2)
    out.full=await window.scene('Corner to Corner',{from:chordWindow(scene,0).end*60/playbackBpm(scene)-3,seconds:12,volume:100,edit:{chordSwell:'Deep',swellFade:14}})
    // One C above middle C in each tuning, dry: its level, and its power at 515, 523 and 528 Hz.
    const {makeScore,note}=await import('/src/engine/score.ts'),{artOrigin}=await import('/src/engine/art.ts')
    const one=async tuning=>{
      const Real=window.AudioContext
      window.AudioContext=class extends OfflineAudioContext{constructor(){super(1,2*rate,rate)}}
      let m;try{m=new Mixer()}finally{window.AudioContext=Real}
      const base=makeScore('Tuning'),s={...base,sound:'Felt Piano',tuning,chaos:0,layers:base.layers.map(l=>({...l,pan:0}))}
      m.mix(s,false);m.transport.disconnect();m.transport.connect(m.ctx.destination)
      m.trigger(s,0,0,.2,0,s,{...artOrigin,transpose:72-note(s,0,0,0,s).midi})
      const x=(await m.ctx.startRendering()).getChannelData(0)
      const power=f=>{let re=0,im=0;for(let i=.3*rate;i<1.8*rate;i++){const w=.5-.5*Math.cos(2*Math.PI*(i/rate-.3)/1.5),a=2*Math.PI*f*i/rate;re+=x[i]*w*Math.cos(a);im+=x[i]*w*Math.sin(a)}return re*re+im*im}
      const all=[515,523.25,528].map(power)
      return {db:20*Math.log10(level(x,.2,1.8)),at:all.indexOf(Math.max(...all))}
    }
    out.tuned=[await one(432),await one(undefined),await one(444)]
    return out
  })
  t.diagnostic(JSON.stringify(r))
  assert.equal(r.before,0,'no deep note before the change')
  assert.ok(r.first>=0&&r.first<.01,'the deep note starts on the change')
  assert.ok(r.rise.every((v,i)=>!i||v>1.3*r.rise[i-1])&&r.bloom>1.5*r.rise[3],'the chord rises into the change and blooms after it')
  assert.ok(r.hit>.02&&r.fall[1]<.6*r.fall[0]&&r.fall[2]<.6*r.fall[1],'it fades')
  assert.equal(r.after,0,'and leaves nothing')
  assert.ok(r.cut.step<1.3&&r.cut.left<1e-3&&r.paused===0,'an edit fades it without a step and a pause stops it')
  assert.ok(r.full.loudest<=-9&&r.full.peak<=.85,'never too loud at full volume')
  assert.deepEqual(r.tuned.map(v=>v.at),[0,1,2],'A = 444 puts C at 528 Hz')
  assert.ok(r.tuned.every(v=>Math.abs(v.db-r.tuned[1].db)<.2),'and every tuning is as loud')
})
// Space & depth (Mix), rendered offline in Chrome through the real Mixer: each effect adds energy
// where it should, peaks stay under the ceiling, and live edits never click.
test('chorus, reflections and shimmer measured offline: energy where expected, peaks under the ceiling, no clicks',async t=>{
  const page=await browser.newPage()
  t.after(()=>page.close())
  await page.goto(new URL('scripts/mixer.html',server.resolvedUrls.local[0]).href)
  const r=await page.evaluate(async()=>{
    const {Mixer}=await import('/src/engine/audio.ts'),{makeScore,longArc,note}=await import('/src/engine/score.ts'),{artOrigin}=await import('/src/engine/art.ts')
    const rate=48000,at=.25
    const offline=seconds=>{
      const Real=window.AudioContext
      window.AudioContext=class extends OfflineAudioContext{constructor(){super(2,Math.ceil(seconds*rate),rate)}}
      try{return new Mixer()}finally{window.AudioContext=Real}
    }
    // One plain voice, struck at `midi`.
    const plain=extra=>{
      const s={...makeScore('Depth'),sound:'Sine',chaos:0,harmony:100,resonance:0,attack:3,release:150,volume:55,...extra}
      s.layers=s.layers.map(l=>({...l,volume:80,pan:0,steps:[{velocity:100}]}))
      return s
    }
    const strike=(m,s,midi,when)=>m.trigger(s,0,0,when,0,s,{...artOrigin,transpose:midi-note(s,0,0,0,s).midi})
    // probe: a node played alone instead of the full chain. edits: [time, scene] applied live.
    async function render(s,seconds,{probe,strikes,edits=[]}={}){
      const m=offline(seconds)
      m.mix(s,false)
      if(probe){m.ceiling.disconnect();probe(m).connect(m.ctx.destination)}
      strikes(m)
      for(const [when,next] of edits)m.ctx.suspend(when).then(()=>{m.mix(next,false);m.ctx.resume()})
      return m.ctx.startRendering()
    }
    const energy=(buf,from,to)=>{
      let sum=0
      for(let c=0;c<2;c++){const x=buf.getChannelData(c);for(let i=Math.round(from*rate);i<Math.min(x.length,Math.round(to*rate));i++)sum+=x[i]*x[i]}
      return sum
    }
    const peak=buf=>Math.max(...[0,1].map(c=>buf.getChannelData(c).reduce((a,x)=>Math.max(a,Math.abs(x)),0)))
    // Power at one frequency (Goertzel, Hann window), both channels.
    const tone=(buf,hz,from,to)=>{
      let sum=0
      for(let c=0;c<2;c++){
        const x=buf.getChannelData(c),a=Math.round(from*rate),n=Math.round((to-from)*rate),w=2*Math.cos(2*Math.PI*hz/rate)
        let s1=0,s2=0
        for(let i=0;i<n;i++){const s0=x[a+i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))+w*s1-s2;s2=s1;s1=s0}
        sum+=s1*s1+s2*s2-w*s1*s2
      }
      return sum
    }
    const db=(a,b)=>Math.round(100*10*Math.log10(a/b))/100
    // The largest sample-to-sample step in [from, to).
    const jump=(buf,from,to)=>{
      let most=0
      for(let c=0;c<2;c++){const x=buf.getChannelData(c);for(let i=Math.round(from*rate)+1;i<Math.round(to*rate);i++)most=Math.max(most,Math.abs(x[i]-x[i-1]))}
      return most
    }
    const out={}
    // Reflections: the return alone is silent until 7 ms after the strike, and nearly all of it
    // falls between 7 and 80 ms. In the full chain they add energy there and nothing before.
    const short=plain({reflections:100})
    const taps=await render(short,1,{probe:m=>m.reflectFx.gate,strikes:m=>strike(m,short,69,at)})
    const total=energy(taps,0,1)
    out.reflections={before7ms:energy(taps,0,at+.0069)/total,share7to80ms:Math.round(1000*energy(taps,at+.007,at+.08)/total)/1000}
    const dry=await render(plain({}),1,{strikes:m=>strike(m,plain({}),69,at)})
    const wet=await render(short,1,{strikes:m=>strike(m,short,69,at)})
    const diff=(a,b,from,to)=>{let sum=0;for(let c=0;c<2;c++){const x=a.getChannelData(c),y=b.getChannelData(c);for(let i=Math.round(from*rate);i<Math.round(to*rate);i++)sum+=(x[i]-y[i])**2}return sum}
    out.reflections.addedBefore7ms=diff(wet,dry,0,at+.0069)
    out.reflections.gain7to80msDb=db(energy(wet,at+.007,at+.08),energy(dry,at+.007,at+.08))
    // Shimmer: in the reverb return, energy at 2x and 3x the note; the fundamental barely moves.
    const held=extra=>plain({attack:8,release:2300,...extra}),f=220
    const ret=async s=>render(s,2.6,{probe:m=>m.wet,strikes:m=>strike(m,s,57,at)})
    const [off,on]=[await ret(held({})),await ret(held({shimmer:100}))]
    out.shimmer=Object.fromEntries([1,2,3].map(k=>['x'+k+'Db',db(tone(on,f*k,at+.3,at+2.2),tone(off,f*k,at+.3,at+2.2))]))
    // How loud the halo is beside the note's own reverb, and in the whole mix.
    Object.assign(out.shimmer,{octaveVsNoteDb:db(tone(on,2*f,at+.3,at+2.2),tone(on,f,at+.3,at+2.2)),twelfthVsNoteDb:db(tone(on,3*f,at+.3,at+2.2),tone(on,f,at+.3,at+2.2))})
    const mixes=await Promise.all([held({}),held({shimmer:100})].map(s=>render(s,2.6,{strikes:m=>strike(m,s,57,at)})))
    out.shimmer.mixGainDb=db(energy(mixes[1],at,at+2.3),energy(mixes[0],at,at+2.3))
    out.shimmer.tailGainDb=db(energy(mixes[1],at+.5,at+2.3),energy(mixes[0],at+.5,at+2.3))
    out.shimmer.mixOctaveVsNoteDb=db(tone(mixes[1],2*f,at,at+2.3),tone(mixes[1],f,at,at+2.3))
    out.shimmer.mixTwelfthVsNoteDb=db(tone(mixes[1],3*f,at,at+2.3),tone(mixes[1],f,at,at+2.3))
    // Reverb at 0: Shimmer goes to the reverb alone, so the output is the same as without it.
    const [a,b]=[held({space:0}),held({space:0,shimmer:100})]
    const nulls=await Promise.all([a,b].map(s=>render(s,2.6,{strikes:m=>strike(m,s,57,at)})))
    out.shimmer.reverbOffDifference=Math.max(...[0,1].map(c=>nulls[0].getChannelData(c).reduce((most,x,i)=>Math.max(most,Math.abs(x-nulls[1].getChannelData(c)[i])),0)))
    // Chorus: wider. The side (left minus right) of a centred held note grows against its middle.
    const side=buf=>{let s=0,m=0;const x=buf.getChannelData(0),y=buf.getChannelData(1);for(let i=Math.round((at+.1)*rate);i<Math.round((at+2)*rate);i++){s+=(x[i]-y[i])**2;m+=(x[i]+y[i])**2}return s/m}
    const widths=await Promise.all([held({}),held({chorus:100})].map(s=>render(s,2.6,{strikes:m=>strike(m,s,57,at)})))
    out.chorus={sideVsMidDb:db(side(widths[0]),1),sideVsMidChorusDb:db(side(widths[1]),1),mixGainDb:db(energy(widths[1],at,at+2.3),energy(widths[0],at,at+2.3))}
    // Long Arc's 30 voices at once, full chain, with all three at 100 and without.
    const arc=extra=>({...longArc,sound:'Felt',...extra})
    const align=s=>render(s,3,{strikes:m=>{for(let j=0;j<30;j++)m.trigger(s,j,0,at,0,s)}})
    const [plainArc,deepArc]=[await align(arc({})),await align(arc({chorus:100,reflections:100,shimmer:100}))]
    out.alignment={peak:+peak(plainArc).toFixed(3),peakDepth:+peak(deepArc).toFixed(3),rmsGainDb:db(energy(deepArc,at,at+2),energy(plainArc,at,at+2))}
    // Live edits on a held note: Chorus on, Reflections on, Shimmer on, a bigger room, a faster
    // chorus, then all off. The largest step stays near the untouched render's.
    const pad=plain({sound:'Pad',attack:8,release:12000})
    const edits=[[1,{...pad,chorus:100}],[1.4,{...pad,chorus:100,reflections:100}],[1.8,{...pad,chorus:100,reflections:100,shimmer:100}],
      [2.2,{...pad,chorus:100,reflections:100,shimmer:100,roomSize:150}],[2.6,{...pad,chorus:100,chorusRate:1,reflections:100,shimmer:100,roomSize:150}],[3,{...pad,chorusRate:1,roomSize:150}]]
    const still=await render(pad,3.6,{strikes:m=>strike(m,pad,45,.2)})
    const moved=await render(pad,3.6,{strikes:m=>strike(m,pad,45,.2),edits})
    out.clicks={level:peak(still),still:jump(still,.9,3.5),edited:jump(moved,.9,3.5),edits:edits.map(([when])=>jump(moved,when-.005,when+.12))}
    return out
  })
  t.diagnostic(JSON.stringify(r))
  const {reflections:e,shimmer:h,alignment:p,clicks:c,chorus:w}=r
  assert.ok(w.sideVsMidChorusDb>w.sideVsMidDb+4,'chorus widens a centred note')
  assert.ok(e.before7ms<1e-9&&e.addedBefore7ms<1e-9,'no reflection before 7 ms')
  assert.ok(e.share7to80ms>.9&&e.gain7to80msDb>1,'reflections fill 7-80 ms')
  assert.ok(h.x2Db>20&&h.x3Db>20&&Math.abs(h.x1Db)<1,'shimmer adds the octave and twelfth, not the fundamental')
  assert.ok(h.mixOctaveVsNoteDb<-3&&h.mixTwelfthVsNoteDb<h.mixOctaveVsNoteDb,'a halo, quieter than the note')
  assert.ok(h.tailGainDb>.5,'and heard in the tail')
  assert.ok(h.reverbOffDifference<1e-5,'with Reverb at 0 shimmer adds nothing: it is in the reverb alone')
  assert.ok(p.peak<.9&&p.peakDepth<.9,'a full alignment stays under the ceiling\'s knee')
  // A step as large as the chorus or reflections switched on at once would be tens of times this.
  assert.ok(c.level>30*c.still,'the held note is loud enough to show a click')
  assert.ok(c.edited<2*c.still&&c.edits.every(x=>x<2*c.still),'live edits never step')
})
test('Space & depth dials set Chorus, Chorus rate, Reflections, Room size and Shimmer, and they persist through reload',async t=>{
  const {page,click,score}=await studio(t,'Low Tide')
  await click('Mix')
  const dial=name=>page.getByRole('slider',{name,exact:true})
  const before=await score()
  for(const k of ['chorus','chorusRate','reflections','roomSize','shimmer'])assert.ok(!(k in before),k+' is absent until chosen')
  assert.deepEqual(await Promise.all(['Chorus','Chorus rate','Reflections','Room size','Shimmer'].map(n=>dial(n).getAttribute('aria-valuenow'))),['0','0.25','0','100','0'])
  const keys=async(name,...list)=>{await dial(name).focus();for(const key of list)await page.keyboard.press(key)}
  await keys('Chorus','End','ArrowDown','ArrowDown')
  await keys('Chorus rate','ArrowUp','ArrowUp')
  await keys('Reflections','End')
  await keys('Room size','Home','ArrowUp')
  await keys('Shimmer','ArrowUp','ArrowUp','ArrowUp')
  const want={chorus:98,chorusRate:.35,reflections:100,roomSize:51,shimmer:3}
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0])
  await page.waitForFunction(w=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return Object.entries(w).every(([k,v])=>s[k]===v)},want)
  await page.reload()
  await click('Mix')
  const after=await stored()
  assert.deepEqual(Object.fromEntries(Object.keys(want).map(k=>[k,after[k]])),want)
  assert.equal(await dial('Chorus rate').getAttribute('aria-valuetext'),'0.35 Hz')
  assert.equal(await dial('Room size').getAttribute('aria-valuenow'),'51')
  assert.equal(await dial('Shimmer').getAttribute('aria-valuenow'),'3')
})
// Desktop side panels: [ and ] or the tabs at the stage corners hide the scene rail and the editor.
test('the side panels hide one at a time, widen a crisp stage, are kept through reload and leave Zen alone',async t=>{
  const {page,button,score}=await studio(t,'Long Arc')
  const before=await score()
  const toggle=name=>page.locator('.panelToggle[data-tool="'+name+'"]')
  const width=()=>page.locator('canvas').first().evaluate(c=>c.clientWidth)
  // The backing store follows the CSS box at the device pixel ratio, so the wider stage stays sharp.
  const crisp=()=>page.waitForFunction(()=>{
    const c=document.querySelector('canvas'),d=Math.min(devicePixelRatio,2)
    return c.clientWidth>0&&c.width===Math.round(c.clientWidth*d)&&c.height===Math.round(c.clientHeight*d)
  })
  const open=await width()
  assert.equal(await toggle('Scene panel').getAttribute('aria-expanded'),'true')
  assert.equal(await toggle('Editor panel').getAttribute('aria-expanded'),'true')
  await toggle('Scene panel').click()
  await page.locator('.sceneRail').waitFor({state:'hidden'})
  await page.waitForFunction(w=>document.querySelector('canvas').clientWidth>w+150,open)
  await crisp()
  assert.ok(await page.locator('aside').isVisible(),'the editor stays')
  assert.equal(await toggle('Scene panel').getAttribute('aria-expanded'),'false')
  const left=await width()
  await page.keyboard.press(']')
  await page.locator('aside').waitFor({state:'hidden'})
  await page.waitForFunction(w=>document.querySelector('canvas').clientWidth>w+250,left)
  await crisp()
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.panels.v1')))
  assert.deepEqual(await stored(),{scene:true,editor:true})
  await page.reload()
  await page.locator('canvas').first().waitFor()
  await toggle('Editor panel').waitFor()
  assert.ok(await page.locator('.sceneRail').isHidden(),'kept through reload')
  assert.ok(await page.locator('aside').isHidden(),'kept through reload')
  // Zen hides everything, ignores [ and ], and returns to the same panels.
  await page.keyboard.press('z')
  await button('Exit Zen').waitFor()
  assert.ok(await toggle('Scene panel').isHidden())
  await page.keyboard.press('[')
  await page.keyboard.press('Escape')
  await button('Exit Zen').waitFor({state:'hidden'})
  assert.deepEqual(await stored(),{scene:true,editor:true})
  assert.ok(await page.locator('.sceneRail').isHidden()&&await page.locator('aside').isHidden())
  await toggle('Scene panel').click()
  await page.locator('.sceneRail').waitFor()
  await page.keyboard.press(']')
  await page.locator('aside').waitFor()
  await page.waitForFunction(w=>document.querySelector('canvas').clientWidth===w,open)
  await crisp()
  assert.deepEqual(await stored(),{scene:false,editor:false})
  assert.deepEqual(await score(),before,'hiding panels never changes the scene')
})
// Zen's way back (ZenBar.tsx). Sixfold has the 3D camera, so a drag shows in the scene.
test('Zen: the pill rests and wakes, a drag from an edge turns the camera, and an edge opens its side',async t=>{
  const {page,button,click,score}=await studio(t)
  await click('Visuals');await click('3D')
  await page.mouse.move(700,450)
  await page.keyboard.press('z')
  const pill=o=>page.waitForFunction(o=>getComputedStyle(document.querySelector('.zenPill')).opacity===o,o)
  await pill('1')
  await pill('0')
  assert.equal(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight-50).tagName),'CANVAS','at rest the pill takes no press')
  await page.mouse.move(720,470);await page.mouse.move(740,480)
  await pill('1')
  await page.locator('.zenPill').getByRole('button',{name:'Exit Zen',exact:true}).waitFor()
  await page.mouse.move(6,(await page.locator('.zenEdge').first().boundingBox()).y+50)
  const yaw=(await score()).camera.yaw
  await page.mouse.down();await page.mouse.move(120,470,{steps:8});await page.mouse.up()
  await page.waitForFunction(yaw=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].camera.yaw!==yaw,yaw)
  assert.equal(await page.locator('.workspace.zen').count(),1,'a drag is no click')
  // By keyboard: focus alone shows the pill.
  await pill('0')
  for(let i=0;i<3;i++)await page.keyboard.press('Tab')
  await pill('1')
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Exit Zen')
  await page.locator('.zenEdge').first().click()
  await page.locator('.sceneRail').waitFor()
  assert.equal(await page.locator('.zenBar').count(),0)
  assert.ok(await page.locator('aside').isVisible(),'the other side is as it was')
  // A side hidden before Zen opens from its edge.
  await button('Scene panel').first().click()
  await page.locator('.sceneRail').waitFor({state:'hidden'})
  await page.keyboard.press('z')
  await page.locator('.zenEdge').first().click()
  await page.locator('.sceneRail').waitFor()
})
// Find a tool shows a hidden panel first. Both panels are hidden again before every entry.
test('Find a tool shows a hidden side panel to open its control, in Individual voices and Repeating groups',async t=>{
  const problems=[]
  for(const scene of ['Still Water','Sixfold']){
    const {page,score}=await studio(t,scene)
    const before=await score()
    async function hide(){
      for(const name of ['Scene panel','Editor panel']){
        const b=page.locator('.panelToggle[data-tool="'+name+'"]')
        if(await b.getAttribute('aria-expanded')==='true')await b.click()
      }
      await page.locator('.sceneRail').waitFor({state:'hidden'})
      await page.locator('aside').waitFor({state:'hidden'})
    }
    problems.push(...await sweepFinder(page,{place:'on the left',disabled:documentedDisabled(),where:'desktop, panels hidden, '+scene,beforeEach:hide,
      only:['Pace','Orbital voices','Groups','Volume','Key','Reverb','Master volume','Palette','Fit to stage','Saved scenes','Rename','Share',
        'Save as preset','Export backup','Back','Forward','Scene panel','Editor panel']}))
    assert.deepEqual(await score(),before,'Find a tool changed '+scene)
  }
  if(problems.length)assert.fail('Find a tool entries that no longer open their control with the panels hidden:\n  '+problems.join('\n  '))
})
test('Randomize draws a scene from every tab, keeps the volume, survives reload, goes Back, and its link reopens it',async t=>{
  const {page,click,button,score}=await studio(t,'Sixfold',copyOnly)
  const home=server.resolvedUrls.local[0]
  await page.getByRole('slider',{name:'Master volume',exact:true}).fill('37')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].volume===37)
  const before=await score()
  // Beside Shuffle in the header, with its own tip.
  const randomize=button('Randomize scene')
  assert.equal(await randomize.innerText(),'Randomize')
  assert.ok(await page.locator('header .headerTools').locator('[data-tool="Randomize scene"]').isVisible())
  await click('Randomize scene')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Random #'))
  const drawn=await score()
  assert.equal(drawn.randomVersion,2)
  assert.equal(drawn.volume,37,'the Master volume stays')
  assert.equal(drawn.name,'Random #'+drawn.seed)
  assert.match(await status(page),new RegExp('^Loaded Random #'+drawn.seed+' · Random: drawn by chance'))
  // It is exactly the seed's scene, as Share and Open discovery rebuild it.
  const rebuilt=await page.evaluate(async s=>(await import('/src/engine/randomize.ts')).recallRandom(s.seed,s.volume,s.randomVersion,s.randomOptions),drawn)
  assert.deepEqual(JSON.parse(JSON.stringify(rebuilt)),drawn)
  // Every tab opens on it, and it plays.
  for(const tab of ['Feel','Rhythm','Parts','Music','Mix','Visuals'])await click(tab)
  await click('Play')
  await page.locator('section [role=status]').filter({hasText:/^Playing$/}).waitFor()
  await click('Pause')
  assert.deepEqual(await score(),drawn)
  await page.reload()
  assert.deepEqual(await score(),drawn,'survives a reload')
  await click('Back to previous scene')
  assert.deepEqual(await score(),before,'Back returns the scene left')
  await click('Forward to next scene')
  assert.deepEqual(await score(),drawn)
  // D alone does nothing, so one stray key never replaces the scene.
  await page.locator('body').press('d')
  assert.deepEqual(await score(),drawn,'D alone leaves the scene')
  // Shift+D draws another; Undo history starts afresh, as with Shuffle.
  await page.locator('body').press('Shift+D')
  await page.waitForFunction(seed=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.randomVersion&&s.seed!==seed},drawn.seed)
  const next=await score()
  assert.equal(next.volume,37)
  assert.equal(await button('Undo').isDisabled(),true)
  // Recent discoveries keep it, and Share sends a link that opens it in another browser.
  await page.locator('.library select option',{hasText:'Random #'+next.seed}).first().waitFor({state:'attached'})
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  const url=await page.evaluate(()=>window.copied)
  assert.equal(url,home+'?r='+next.seed+'&rv=2')
  assert.match(await page.getByRole('dialog',{name:'Share'}).innerText(),/Opens this exact random scene/)
  await click('Close share')
  const other=await browser.newPage({viewport:{width:1440,height:940}})
  t.after(()=>other.close())
  await other.goto(url)
  await other.waitForFunction(n=>localStorage.getItem('resonance.library.v1.last')?.includes('Random #'+n),next.seed)
  // The other browser keeps its own Master volume, which shape layers' contents carry too.
  const opened=await last(other),atVolume=v=>s=>({...s,volume:v,...s.stack?{stack:s.stack.map(l=>l.content?{...l,content:{...l.content,volume:v}}:l)}:{}})
  assert.deepEqual(atVolume(next.volume)(opened),atVolume(next.volume)(next))
  await other.waitForURL(url)
  // Open discovery # takes "Random <number>".
  await page.locator('.library summary').first().click()
  await page.locator('.library .openDiscovery input').fill('Random '+drawn.seed)
  await page.locator('.library .openDiscovery').getByRole('button',{name:'Open',exact:true}).click()
  await page.waitForFunction(seed=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].seed===seed,drawn.seed)
  assert.deepEqual(await score(),drawn)
})
// New scene (NEW-SCENE): a guided path of six steps in the editor panel.
test('New scene: Rosette builds a Harmonograph, Pens sets its pens, the pace its drawing, and voice-only choices say why',async t=>{
  const {page,button,score}=await studio(t,'Sixfold',()=>{Math.random=()=>.4242})
  const key='resonance.library.v1.last',raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const maker=page.locator('aside .maker'),own=name=>maker.getByRole('button',{name,exact:true})
  async function choose(act){const before=await raw();await act();await page.waitForFunction(([k,b])=>localStorage.getItem(k)!==b,[key,before]);return score()}
  await choose(()=>button('New scene').click())
  await maker.first().waitFor()
  let s=await choose(()=>maker.getByRole('button',{name:'Motion Rosette',exact:true}).click())
  assert.ok(s.harmonograph&&!s.conversation&&!s.ensemble)
  assert.match(await page.locator('section h1').innerText(),/Rosette$/)
  await own('Next step').click()
  const pens=maker.getByRole('slider',{name:'Pens',exact:true}),P=+await pens.inputValue()===2?3:2
  s=await choose(()=>pens.fill(String(P)))
  assert.equal(s.harmonograph.pens,P)
  assert.match(await maker.locator('.makeSummary').innerText(),new RegExp(P+' pens'))
  await own('Next step').click()
  assert.equal(await own('Apart').isDisabled(),true,'Start is for Individual voices')
  s=await choose(()=>own('Long journey').click())
  assert.equal(s.harmonograph.period,150)
  assert.equal(s.harmonograph.pens,P,'a later choice keeps the pens')
})
test('New scene: Wheel plays a piece, a public-domain score loads when chosen, and choices that do not apply say why',async t=>{
  const {page,button,score}=await studio(t,'Sixfold',()=>{Math.random=()=>.4242})
  const maker=page.locator('aside .maker'),own=name=>maker.getByRole('button',{name,exact:true})
  const read='JSON.parse(localStorage.getItem("resonance.library.v1.last"))[0]',stored=check=>page.waitForFunction(check,undefined,{timeout:8000})
  await button('New scene').click()
  await stored(`${read}.name!=='Sixfold'`)
  await maker.first().waitFor()
  await maker.getByRole('button',{name:'Motion Wheel',exact:true}).click()
  await stored(`!!${read}.piece&&!${read}.ensemble`)
  assert.match(await page.locator('h1').innerText(),/Wheel$/)
  await own('Next step').click()
  const piece=maker.getByRole('combobox',{name:'New scene piece',exact:true})
  // Hold the score's file: the wait shows, and a piece chosen meanwhile is not replaced by it.
  let release
  const held=new Promise(done=>release=done)
  await page.route(/gymnopedie-1/,async route=>{await held;await route.continue()})
  await piece.selectOption('score:gymnopedie-1')
  await maker.getByText('Loading the score…').waitFor()
  await piece.selectOption('slow-waltz-d')
  await stored(`${read}.piece.work==='slow-waltz-d'`)
  release()
  await piece.selectOption('score:gymnopedie-1')
  await stored(`${read}.piece.fileName==='Gymnopédie No. 1'&&${read}.piece.path==='Play'`)
  const voices=maker.getByRole('slider',{name:'Variation voices',exact:true})
  assert.equal(await voices.isDisabled(),true)
  await maker.getByText('Variation voices rest while the piece plays as written.').waitFor()
  await own('Variations').click()
  await stored(`${read}.piece.path===undefined`)
  await voices.fill('1')
  await stored(`${read}.piece.voices===1`)
  await own('Next step').click()
  assert.equal(await own('Lively').isDisabled(),true)
  await own('Fives').click()
  await stored(`${read}.piece.rhythm==='Fives'`)
  await own('Next step').click()
  await own('High · G4 to A6').click()
  await stored(`${read}.piece.low===67`)
  await maker.getByText('the piece brings its own key and chords',{exact:false}).waitFor()
  await own('Next step').click()
  assert.equal(await own('Singing bowl').isDisabled(),true)
  await own('Harp').click()
  await stored(`${read}.piece.parts[2].sound==='Harp'`)
  const s=await score()
  assert.deepEqual([s.piece.voices,s.piece.rhythm,s.piece.fileName],[1,'Fives','Gymnopédie No. 1'],'later choices keep earlier ones')
})
test('New scene: Plate builds a Plate scene, and New scene from a Plate scene starts with Plate pressed',async t=>{
  const {page,button,score}=await studio(t,'Sixfold',()=>{Math.random=()=>.4242})
  const key='resonance.library.v1.last',raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const maker=page.locator('aside .maker'),plate=maker.getByRole('button',{name:'Motion Plate',exact:true})
  async function choose(act){const before=await raw();await act();await page.waitForFunction(([k,b])=>localStorage.getItem(k)!==b,[key,before]);return score()}
  await choose(()=>button('New scene').click())
  await maker.first().waitFor()
  assert.equal(await plate.getAttribute('aria-pressed'),'false')
  let s=await choose(()=>plate.click())
  assert.equal(s.view,'Plate');assert.ok(!s.ensemble&&!s.conversation&&!s.harmonograph)
  assert.equal(s.links,0)
  assert.equal(await plate.getAttribute('aria-pressed'),'true')
  assert.match(await page.locator('section h1').innerText(),/Plate$/)
  // A later step applies as on other views (another group count than the one drawn).
  const groups=x=>x.ladderGroups.filter(g=>g.kind!=='spread'||g.above).length,G=groups(s)===3?4:3
  await maker.getByRole('button',{name:'Next step',exact:true}).click()
  s=await choose(()=>maker.getByRole('slider',{name:'Groups',exact:true}).fill(String(G)))
  assert.equal(s.view,'Plate')
  assert.equal(groups(s),G)
  for(let i=0;i<4;i++)await maker.getByRole('button',{name:'Next step',exact:true}).click()
  await maker.getByRole('button',{name:'Finish',exact:true}).click()
  await maker.first().waitFor({state:'detached'})
  // New scene again, from this Plate scene: it starts on Plate.
  s=await choose(()=>button('New scene').click())
  await maker.first().waitFor()
  assert.equal(s.view,'Plate')
  assert.equal(await plate.getAttribute('aria-pressed'),'true')
  assert.equal(await maker.getByRole('button',{name:'Any motion',exact:true}).getAttribute('aria-pressed'),'false')
})
test('New scene: Ringing plays its own rhythm, and movement, background and chord swell are chosen there',async t=>{
  const {page,button,score}=await studio(t,'Evensong',()=>{Math.random=()=>.4242})
  const key='resonance.library.v1.last',raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const maker=page.locator('aside .maker'),own=name=>maker.getByRole('button',{name,exact:true})
  async function choose(act){const before=await raw();await act();await page.waitForFunction(([k,b])=>localStorage.getItem(k)!==b,[key,before]);return score()}
  // From a Ringing scene it starts on Ringing.
  let s=await choose(()=>button('New scene').click())
  await maker.first().waitFor()
  assert.deepEqual([s.view,s.trigger,s.figure,await own('Motion Ringing').getAttribute('aria-pressed')],['Ringing','View',{method:1},'true'])
  s=await choose(()=>own('Motion Orrery').click())
  assert.deepEqual([s.view,s.orrery.fade],['Orrery','Rays only'])
  await own('Step 5 · Sounds').click()
  s=await choose(()=>own('Deep').click())
  assert.equal(s.chordSwell,'Deep')
  await own('Step 6 · Colour and light').click()
  s=await choose(()=>own('Closer look').click())
  assert.equal(s.motion.kind,'Closer look')
  s=await choose(()=>own('Moon').click())
  assert.deepEqual([s.view,s.motion.kind,s.backdrop,s.chordSwell],['Orrery','Closer look','Moon','Deep'])
  await own('Finish').click()
  await maker.first().waitFor({state:'detached'})
})
test('New scene: six steps change the stage, Finish keeps the scene through reload, Undo steps back a choice and Cancel restores the scene before',async t=>{
  // One seed for New scene every run (it draws its seed from Math.random), so each choice differs from what was drawn.
  const {page,button,score}=await studio(t,'Sixfold',()=>{Math.random=()=>.4242})
  const key='resonance.library.v1.last',raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const maker=page.locator('aside .maker'),own=name=>maker.getByRole('button',{name,exact:true})
  // Each choice stores a new scene: wait for it rather than reading once.
  async function choose(act){const before=await raw();await act();await page.waitForFunction(([k,b])=>localStorage.getItem(k)!==b,[key,before]);return score()}
  const before=await score()
  assert.ok(await page.locator('header .headerTools [data-tool="New scene"]').isVisible())
  let s=await choose(()=>button('New scene').click())
  assert.ok(!s.discoveryVersion&&!s.randomVersion&&s.name!==before.name,'a plain new scene opens at once')
  assert.equal(s.volume,before.volume)
  await maker.first().waitFor()
  assert.equal(await page.locator('nav[aria-label="Editing tools"]').count(),0,'the steps take the editor panel')
  assert.match(await page.locator('.calmBadge').innerText(),/^(Calm|Lively)$/i)
  // 1 · How it moves.
  s=await choose(()=>maker.getByRole('button',{name:'Motion Strings',exact:true}).click())
  assert.equal(s.view,'Strings');assert.ok(!s.ensemble&&!s.conversation)
  assert.match(await page.locator('section h1').innerText(),/Strings$/)
  // 2 · Voices and symmetry.
  await own('Next step').click()
  await maker.getByRole('heading',{name:'2 · Voices and symmetry'}).waitFor()
  // A count other than the one drawn, so the slider changes the scene.
  const groups=maker.getByRole('slider',{name:'Groups',exact:true}),G=+await groups.inputValue()===4?3:4
  s=await choose(()=>groups.fill(String(G)))
  // Arms may match what was drawn, so the scene need not change.
  await own('Arms').click()
  await maker.locator('button[aria-pressed=true]',{hasText:/^Arms$/}).waitFor()
  s=await score()
  assert.equal(s.ladderGroups.filter(g=>g.kind!=='spread'||g.above).length,G)
  assert.match(await maker.locator('.makeSummary').innerText(),new RegExp('in '+G+' groups'))
  assert.ok(await own('Mirrored').isEnabled(),'Strings can mirror')
  // 3 · How they meet.
  await own('Next step').click()
  s=await choose(()=>own('Long journey').click())
  s=await choose(()=>own('Apart').click())
  assert.equal(s.start,'Apart')
  s=await choose(()=>own('2').click())
  assert.equal(s.trigger,'Custom');assert.equal(s.markers.length,2)
  // Back and Next keep the choices; Skip leaves the step to chance and moves on.
  await own('Previous step').click()
  await maker.getByRole('heading',{name:'2 · Voices and symmetry'}).waitFor()
  await own('Next step').click()
  assert.equal(await own('Apart').getAttribute('aria-pressed'),'true')
  s=await choose(()=>own('Skip step').click())
  await maker.getByRole('heading',{name:'4 · Harmony'}).waitFor()
  assert.equal(s.start,undefined);assert.notEqual(s.trigger,'Custom')
  await own('Step 3 · How they meet').click()
  assert.equal(await own('Apart').getAttribute('aria-pressed'),'false')
  s=await choose(()=>own('Apart').click())
  assert.equal(s.start,'Apart')
  // 4 · Harmony.
  await own('Next step').click()
  s=await choose(()=>maker.getByRole('combobox',{name:'New scene key'}).selectOption({label:'A'}))
  assert.equal(s.root,9)
  s=await choose(()=>own('Tide').click())
  s=await choose(()=>own('Hexatonic').click())
  assert.equal(s.progression.length,6);assert.equal(s.scaleFollowsChord,true);assert.match(s.name,/^Hexatonic walk · Strings$/)
  s=await choose(()=>maker.getByRole('checkbox',{name:'Bass changes the chords'}).check())
  assert.ok(s.layers.some((l,i)=>i<s.count&&l.role==='Bass'&&l.changesChord))
  // 5 · Sounds, with a quick listen.
  await own('Next step').click()
  s=await choose(()=>own('Felt keys').click())
  assert.equal(s.sound,'Felt Piano')
  s=await choose(()=>own('Hall').click())
  assert.equal(s.space,76);assert.equal(s.roomSize,140)
  await own('Listen to Felt keys').click()
  await page.locator('section [role=status]').filter({hasText:'Listening · Felt Piano'}).waitFor()
  // 6 · Colour and light: a choice, Undo and Redo step through the choices too.
  await own('Next step').click()
  const plain=await score()
  s=await choose(()=>maker.getByRole('button',{name:'Palette Ember',exact:true}).click())
  assert.equal(s.palette,'Ember')
  s=await choose(()=>button('Undo').click())
  assert.deepEqual(s,plain,'Undo returns the scene before the choice')
  assert.equal(await maker.getByRole('button',{name:'Palette Ember',exact:true}).getAttribute('aria-pressed'),'false','and the choice with it')
  s=await choose(()=>button('Redo').click())
  assert.equal(s.palette,'Ember')
  s=await choose(()=>own('No chains').click())
  assert.equal(s.chains,false)
  assert.ok(await own('3D').isDisabled(),'the camera is for groups')
  await maker.getByRole('textbox',{name:'Scene name'}).fill('River test')
  s=await choose(()=>own('Finish').click())
  assert.equal(s.name,'River test')
  assert.equal(await maker.count(),0,'Finish lands in the studio')
  await page.locator('nav[aria-label="Editing tools"] button[aria-pressed="true"]',{hasText:'Feel'}).waitFor()
  assert.match(await page.locator('section [role=status]').innerText(),/^Made River test/)
  const made=s
  await page.reload()
  assert.deepEqual(await score(),made,'survives a reload')
  // Reset preset returns to the scene as made; Back to the scene before New scene.
  await button('Reset preset').click()
  assert.deepEqual(await score(),made)
  // Cancel: another New scene, a choice, then back to the scene before.
  await button('New scene').click()
  await maker.first().waitFor()
  // Skip with nothing chosen only moves on.
  const drawn=await score()
  await own('Skip step').click()
  await maker.getByRole('heading',{name:'2 · Voices and symmetry'}).waitFor()
  assert.deepEqual(await score(),drawn)
  await own('Step 1 · How it moves').click()
  // Iris is never drawn, so choosing it always changes the scene.
  s=await choose(()=>maker.getByRole('button',{name:'Motion Iris',exact:true}).click())
  assert.ok(s.conversation)
  s=await choose(()=>own('Cancel').click())
  assert.deepEqual(s,made,'Cancel restores the scene before')
  assert.equal(await maker.count(),0)
  // Opening another scene from outside ends New scene, keeping that scene.
  await button('New scene').click()
  await maker.first().waitFor()
  await button('Shuffle').click()
  await maker.first().waitFor({state:'detached'})
})
test('Randomize keeps what Shuffle options keep, says so, and a kept scene still shares exactly',async t=>{
  const {page,click,score}=await studio(t,'Low Tide',copyOnly)
  const {chip}=shufflePanel(page)
  const before=await score()
  await click('Shuffle options')
  assert.match(await page.locator('.shufflePanel .randomNote').innerText(),/Randomize, beside Shuffle, keeps these too/)
  await chip('Keep key').click()
  await chip('Keep look').click()
  await chip('Keep rhythm').click()
  await click('Close shuffle options')
  await click('Randomize scene')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name.startsWith('Random #'))
  const kept=await score()
  assert.deepEqual([kept.root,kept.palette,kept.view,kept.seconds,!!kept.ensemble],[before.root,before.palette,before.view,before.seconds,false])
  // The bass keeps the slowest turns; the others are set out fastest first.
  const turns=s=>s.layers.slice(0,s.count).map(l=>l.turns).sort((a,b)=>a-b)
  assert.deepEqual(turns(kept),turns(before))
  assert.deepEqual(Object.keys(kept.randomOptions).sort(),['key','look','rhythm'])
  await click('Share')
  await page.waitForFunction(()=>window.copied)
  const url=await page.evaluate(()=>window.copied)
  assert.match(url,new RegExp('\\?r='+kept.seed+'&rv=2&o='))
  const other=await browser.newPage({viewport:{width:1440,height:940}})
  t.after(()=>other.close())
  await other.goto(url)
  await other.waitForFunction(n=>localStorage.getItem('resonance.library.v1.last')?.includes('Random #'+n),kept.seed)
  assert.deepEqual({...await last(other),volume:kept.volume},kept)
})
test('random scenes of every view and path, 3D, three shapes and over 70 voices open from their links, show every tab and play',async t=>{
  const {page,click,score}=await studio(t)
  const home=server.resolvedUrls.local[0]
  // Seeds picked for their kind; each opens as its link rebuilds it.
  const seeds={Pendulums:0,'Pendulum path 3D':1,'Star path 3D':2,'Circle path, three shapes':4,Cascade:10,Orbits:12,'Strings, 70+ voices':13,Ripples:14,
    'Polygon path':20,Spokes:21,'Petals path':26,Lissajous:27,'Spokes, 70+ voices':311,'Angular coincidence, 28+ voices':317,'Pendulums, 70+ voices':703}
  // Each seed is still the kind it is listed as.
  const kindOf=s=>s.ensemble?s.ensemble.path+' path'+(s.camera?' 3D':'')+(s.stack?.length===3?', three shapes':''):
    s.trigger==='Angle'&&s.count>=28?'Angular coincidence, 28+ voices':s.view+(s.count>=70?', 70+ voices':'')
  for(const [kind,seed] of Object.entries(seeds)){
    await page.goto(home+'?r='+seed+'&rv=1')
    await page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].name==='Random #'+n,seed)
    const s=await score()
    assert.equal(s.seed,seed,kind)
    assert.equal(kindOf(s),kind,'seed '+seed)
    for(const tab of ['Feel','Rhythm','Parts','Music','Mix','Visuals'])await click(tab)
    await click('Play')
    await page.locator('section [role=status]').filter({hasText:/^Playing$/}).waitFor()
    await click('Pause')
  }
})

// Layers (scene rail): the strikes the scheduler sends for a stored scene in its first minutes,
// counted per shape layer id, on a virtual clock.
function layerStrikes(scene,seconds=240){
  const player=new Player(fresh(scene)),out={},ctx={currentTime:0}
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(_,i,k,t,b,master,art)=>{out[art.id]=(out[art.id]??0)+1}}
  for(let n=0;n<seconds*10;n++){ctx.currentTime=n/10;player.tick()}
  return out
}
// STAGE-PICK. Places are in stage radii from the middle, at the scene's start.
test('a click on the stage picks the shape it touches; voices, drags, locked and hidden shapes keep their ways',async t=>{
  const {page,click,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await page.waitForFunction(`${read}.name.startsWith('Discovery 14184')`)
  await click('Rhythm')
  const stage=page.locator('.artboard canvas'),picked=page.locator('.editScope .shapeCrumb'),status=page.locator('section>[role=status]')
  const at=async([x,y])=>{const b=await stage.boundingBox(),R=Math.min(b.width,b.height)*.436;return [b.x+b.width/2+x*R,b.y+b.height/2+y*R]}
  const hit=async p=>page.mouse.click(...await at(p))
  // Past the wait for a second click, in the page's own time.
  const settle=()=>page.evaluate(()=>new Promise(r=>setTimeout(r,450)))
  const halo=[.5,.2],main=[-.3,-.35],voice=[0,-.24],empty=[-.9,-.9]
  assert.equal(await picked.innerText(),'Main')
  await hit(halo)
  await picked.filter({hasText:'Halo'}).waitFor()
  await status.filter({hasText:'Editing Halo'}).waitFor()
  assert.equal(await page.locator('[data-layer="1"] .layerName').getAttribute('aria-pressed'),'true')
  await page.locator('.inspector').getByText('Lap seconds').waitFor()
  await hit(empty);await settle()
  assert.equal(await picked.innerText(),'Halo')
  // A voice of Main plays its note and leaves the pick alone.
  await hit(voice);await settle()
  assert.equal(await picked.innerText(),'Halo')
  await hit(main)
  await picked.filter({hasText:'Main'}).waitFor()
  // A drag that starts on Main turns Halo's camera and picks nothing.
  await hit(halo)
  await picked.filter({hasText:'Halo'}).waitFor()
  await click('Visuals');await click('3D')
  const yaw=(await score()).stack.find(a=>a.id===1).content.camera.yaw,[x,y]=await at(main)
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+10,{steps:4});await page.mouse.up()
  await page.waitForFunction(`${read}.stack.find(a=>a.id===1).content.camera.yaw!==${yaw}`)
  await settle()
  assert.equal(await picked.innerText(),'Halo')
  await hit(main)
  await picked.filter({hasText:'Main'}).waitFor()
  await click('Undo');await click('Undo')
  await page.waitForFunction(`!${read}.stack.find(a=>a.id===1).content.camera`)
  // Locked: named, not picked. Hidden: passed over.
  await page.locator('[data-layer="1"]').getByRole('button',{name:/^Lock /}).click()
  await hit(halo)
  await status.filter({hasText:'Halo is locked. Pick it in Layers.'}).waitFor()
  assert.equal(await picked.innerText(),'Main')
  await page.locator('[data-layer="1"]').getByRole('button',{name:/^Unlock /}).click()
  await page.locator('[data-layer="1"]').getByRole('button',{name:/^Hide /}).click()
  await hit(halo);await settle()
  assert.equal(await picked.innerText(),'Main')
  await page.locator('[data-layer="1"]').getByRole('button',{name:'Show Halo',exact:true}).click()
  // A double click is Zen, and picks nothing.
  await page.mouse.dblclick(...await at(halo))
  await page.locator('main.zen').waitFor()
  await settle()
  await click('Exit Zen')
  assert.equal(await picked.innerText(),'Main')
})
test('Layers: 14184 shows two rows, picks the pendulum, hides, mutes, solos, reorders and locks it, and Undo restores each step',async t=>{
  const {page,click,button,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  const opened=await score()
  const rows=page.locator('.layerRows>li')
  assert.equal(await rows.count(),2)
  assert.deepEqual(await rows.evaluateAll(list=>list.map(li=>li.dataset.layer)),['1','0'])
  // Picking the pendulum makes the editor edit it and name it.
  await page.locator('[data-layer="1"] .layerName').click()
  await page.locator('.editScope').filter({hasText:'Halo'}).waitFor()
  assert.equal(await page.locator('[data-layer="1"] .layerName').getAttribute('aria-pressed'),'true')
  // Find a tool reaches the selected row's tools, and shows the rail if it was hidden.
  await button('Scene panel').click()
  await page.locator('.sceneRail').waitFor({state:'hidden'})
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Solo layer');await search.press('Enter')
  await page.locator('[data-layer="1"] .layerSolo:focus').waitFor()
  for(const [q,el] of [['hide layer','.layerEye'],['mute layer','.layerMute'],['lock layer','.layerLock'],['reorder','.layerGrip']]){
    await search.fill(q);await search.press('Enter')
    await page.locator('[data-layer="1"] '+el+':focus').waitFor()
  }
  assert.deepEqual(await score(),opened,'Find a tool changes nothing')
  // The eye only hides Halo: the row dims, the speaker stays on and every strike still plays.
  const all=layerStrikes(opened)
  assert.ok(all[0]>0&&all[1]>0,JSON.stringify(all))
  await button('Hide Halo').click()
  await stored(`(a=>a.hidden&&!a.mute)(${read}.stack[1])`)
  assert.deepEqual(layerStrikes(await score()),all)
  assert.match(await rows.first().getAttribute('class'),/\boff\b/)
  assert.equal(await button('Mute Halo').getAttribute('aria-pressed'),'false')
  await button('Show Halo').click()
  await stored(`(a=>!a.hidden&&!a.mute)(${read}.stack[1])`)
  // The speaker only mutes Halo: none of its strikes, Main's unchanged, the row not dimmed and the eye open.
  await button('Mute Halo').click()
  await stored(`(a=>!a.hidden&&a.mute)(${read}.stack[1])`)
  assert.deepEqual(layerStrikes(await score()),{0:all[0]})
  assert.doesNotMatch(await rows.first().getAttribute('class'),/\boff\b/)
  assert.equal(await button('Hide Halo').getAttribute('aria-pressed'),'false')
  assert.equal(await button('Unmute Halo').getAttribute('aria-pressed'),'true')
  // Solo: only Halo plays, so a solo unmutes it.
  await button('Solo Halo').click()
  await stored(`(a=>a.solo===true&&!a.mute)(${read}.stack[1])`)
  assert.deepEqual(layerStrikes(await score()),{1:all[1]})
  // A small drift while pressing a thumbnail is a click, not a move.
  const grip=await page.locator('[data-layer="1"] .layerGrip').boundingBox(),main=await page.locator('[data-layer="0"] .layerHead').boundingBox()
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2)
  await page.mouse.down()
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2+8,{steps:3})
  await page.mouse.up()
  assert.equal((await score()).stack.map(a=>a.id).join(),'0,1')
  // Drag Halo's thumbnail below Main: Main is drawn in front, last in the stack.
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2)
  await page.mouse.down()
  await page.mouse.move(grip.x+grip.width/2,main.y+main.height*.9,{steps:6})
  await page.mouse.up()
  await stored(`${read}.stack.map(a=>a.id).join()==='1,0'`)
  assert.deepEqual(await rows.evaluateAll(list=>list.map(li=>li.dataset.layer)),['0','1'])
  // The arrow keys move the focused thumbnail, and focus stays on it.
  await page.locator('[data-layer="1"] .layerGrip').focus()
  await page.keyboard.press('ArrowUp')
  await stored(`${read}.stack.map(a=>a.id).join()==='0,1'`)
  await page.locator('[data-layer="1"] .layerGrip:focus').waitFor()
  await page.keyboard.press('ArrowDown')
  await stored(`${read}.stack.map(a=>a.id).join()==='1,0'`)
  await page.locator('[data-layer="1"] .layerGrip:focus').waitFor()
  // Lock: Rhythm refuses the edit with a note, and the scene stays as it is.
  await button('Lock Halo').click()
  await stored(`${read}.stack[0].lock===true`)
  const locked=await score()
  await click('Rhythm')
  assert.match(await page.locator('.editScope').innerText(),/Halo · locked/)
  assert.ok(await page.locator('.lockedLayer').isVisible())
  await click('Two points · both sides')
  await page.getByRole('note').filter({hasText:'Halo is locked. Unlock it in Layers to edit it.'}).waitFor()
  assert.deepEqual(await score(),locked)
  // Undo restores each step: lock, the two key moves, the drag, solo, mute, show, hide.
  for(const check of [`!('lock' in ${read}.stack[0])`,`${read}.stack.map(a=>a.id).join()==='0,1'`,`${read}.stack.map(a=>a.id).join()==='1,0'`,
    `${read}.stack.map(a=>a.id).join()==='0,1'`,`!('solo' in ${read}.stack[1])&&${read}.stack[1].mute===true`,`${read}.stack[1].mute===false`,
    `${read}.stack[1].hidden===true`,`${read}.stack[1].hidden===false`]){
    await button('Undo').click()
    await stored(check)
  }
  assert.deepEqual(await score(),opened)
})
// A shape's own sound and mix (SHAPE-OWN) and the Editing line (EDIT-SCOPE).
// The strikes a stored scene sends to the mixer in its first seconds: each one's layer, its score and the layer.
function shapeStrikes(scene,seconds=20){
  const player=new Player(fresh(scene)),out=[],ctx={currentTime:0}
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(score,i,k,t,b,master,art)=>out.push({id:art.id,sound:score.sound,attack:score.attack,release:score.release,transpose:art.transpose,pan:art.pan,send:art.send})}
  for(let n=0;n<seconds*10;n++){ctx.currentTime=n/10;player.tick()}
  return out
}
test('Shape sound and mix: Halo keeps its own Music and Mix settings, marked and named, through reload, Undo, a backup and a share link, and Reset follows the scene again',async t=>{
  const {page,click,button,score,field}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  const halo=`${read}.stack.find(a=>a.id===1)`
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  const opened=await score()
  const scope=page.locator('.editScope'),dot=name=>page.locator('.dial,label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('.ownMark.own')
  // The scene: Music edits the whole scene, and the Editing line says so.
  await click('Music')
  await scope.filter({hasText:'whole scene'}).waitFor()
  assert.match(await scope.innerText(),/Discovery 14184/)
  assert.equal(await button('Whole scene').count(),0)
  // Picking Halo keeps Music open, now on Halo's own settings, every one following the scene.
  await page.locator('[data-layer="1"] .layerName').click()
  await scope.filter({hasText:'Halo'}).waitFor()
  assert.equal(await page.locator('nav[aria-label="Editing tools"] [aria-pressed=true]').innerText(),'Music')
  assert.equal(await page.locator('.dial .ownMark,label .ownMark').count(),0)
  assert.equal(await button('Reset melody to scene').isDisabled(),true)
  // Halo is a pattern: Find a tool says so for the melody controls and offers Whole scene.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const name of ['Melodic motion','Melody shape']){
    await search.fill(name);await search.press('Enter')
    await page.getByRole('note').filter({hasText:name+' · This shape is a pattern'}).waitFor()
    await page.locator('.wholeScene:focus').waitFor()
  }
  // Halo's own Attack, instrument and octave: the scene keeps its own.
  await page.getByRole('slider',{name:'Attack',exact:true}).press('ArrowUp')
  await stored(`${halo}.own?.includes('attack')&&${halo}.content.attack>${read}.attack`)
  await dot('Attack').waitFor()
  await field('Instrument').selectOption('Celesta')
  await field('Shape octave').selectOption('12')
  await stored(`${halo}.content.sound==='Celesta'&&${halo}.transpose===12`)
  let s=await score()
  assert.deepEqual([s.sound,s.attack,s.stack[0].transpose],[opened.sound,opened.attack,0])
  assert.deepEqual(s.stack[1].own,['sound','attack'])
  for(const name of ['Instrument','Shape octave','Attack'])assert.equal(await dot(name).count(),1,name)
  assert.equal(await dot('Release').count(),0)
  // The Mix tab: Halo's pan and effects send, with the scene's mix below.
  await click('Mix')
  await scope.filter({hasText:'Halo'}).waitFor()
  await page.getByRole('slider',{name:'Shape pan',exact:true}).press('ArrowLeft')
  await page.getByRole('slider',{name:'Effects send',exact:true}).press('End')
  await stored(`${halo}.pan===-2&&${halo}.send===200`)
  assert.equal(await dot('Shape pan').count(),1)
  assert.match(await page.locator('aside').innerText(),/Mix balance · whole scene/)
  // Whole scene: back to the scene, whose edits reach Halo except where it keeps its own.
  await click('Whole scene')
  await page.waitForFunction(()=>!document.querySelector('.editScope').textContent.includes('Halo'))
  assert.equal(await page.getByRole('slider',{name:'Shape pan',exact:true}).count(),0)
  await click('Music')
  await page.getByRole('slider',{name:'Release',exact:true}).press('ArrowUp')
  await field('Instrument').selectOption('Harp')
  await stored(`${read}.sound==='Harp'&&${read}.release>${JSON.stringify(opened.release)}`)
  const edited=await score(),own=edited.stack[1]
  assert.deepEqual([own.content.sound,own.content.attack,own.content.release],['Celesta',s.stack[1].content.attack,edited.release])
  // What the mixer is sent: Halo's own instrument, attack, octave, pan and send; the scene's release.
  const heard=shapeStrikes(edited),main=heard.filter(h=>!h.id),shape=heard.filter(h=>h.id===1)
  assert.ok(main.length&&shape.length,JSON.stringify([main.length,shape.length]))
  for(const h of shape)assert.deepEqual(h,{id:1,sound:'Celesta',attack:own.content.attack,release:edited.release,transpose:12,pan:-2,send:200})
  for(const h of main)assert.deepEqual([h.sound,h.attack,h.release],['Harp',edited.attack,edited.release])
  // Reload keeps it all, and Halo's marks come back when it is picked again.
  await page.reload()
  await stored(`${read}.sound==='Harp'`)
  assert.deepEqual(await score(),edited)
  await page.locator('[data-layer="1"] .layerName').click()
  await click('Music')
  await scope.filter({hasText:'Halo'}).waitFor()
  assert.equal(await field('Instrument').inputValue(),'Celesta')
  await dot('Attack').waitFor()
  // A share link opens the identical scene in another browser.
  const home=server.resolvedUrls.local[0]
  const other=await browser.newPage({viewport:{width:1440,height:940}})
  t.after(()=>other.close())
  await other.goto(urlFor({kind:'scene',scene:edited},home))
  await other.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0].name?.startsWith('Discovery 14184'))
  const received=await last(other)
  assert.deepEqual({...received,volume:edited.volume},edited)
  // A backup brings it back into an empty browser.
  await page.locator('.library summary').click()
  const download=page.waitForEvent('download')
  await click('Export backup')
  const file=await (await download).path()
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await click('Skip')
  await page.locator('.library summary').click()
  await page.locator('input[type=file]').setInputFiles(file)
  await stored(`${read}.sound==='Harp'`)
  assert.deepEqual(await score(),edited)
  await page.locator('.library summary').click()
  // Reset to scene, section by section: Halo follows the scene again, and Undo restores each.
  await page.locator('[data-layer="1"] .layerName').click()
  await click('Music')
  await scope.filter({hasText:'Halo'}).waitFor()
  await click('Reset melody to scene')
  await stored(`${halo}.own.join()==='sound'&&${halo}.content.attack===${read}.attack`)
  assert.equal(await dot('Attack').count(),0)
  await click('Reset sound to scene')
  await stored(`!('own' in ${halo})&&${halo}.content.sound==='Harp'&&${halo}.transpose===0`)
  await click('Mix')
  await click('Reset mix to scene')
  await stored(`!('pan' in ${halo})&&!('send' in ${halo})`)
  assert.equal(await button('Reset mix to scene').isDisabled(),true)
  for(const check of [`${halo}.pan===-2&&${halo}.send===200`,`${halo}.content.sound==='Celesta'&&${halo}.transpose===12`,`${halo}.own.join()==='sound,attack'`]){
    await button('Undo').click()
    await stored(check)
  }
  assert.deepEqual(await score(),edited)
})
test('Harmony has one home in Music: the scene\'s reaches the shapes that follow, a picked shape keeps its own, and it shows with chords off',async t=>{
  const {page,click,button,score}=await studio(t,'Long Arc')
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await click('Edit shapes')
  await click('Duplicate shape')
  await stored(`${read}.stack?.length===2`)
  await click('Rhythm')
  await page.locator('.editScope').filter({hasText:'Shape 2'}).waitFor()
  const harmony=page.getByRole('slider',{name:'Harmony',exact:true})
  assert.equal(await harmony.count(),0)
  await click('Music')
  await harmony.press('ArrowDown')
  await stored(`${read}.stack[1].own?.join()==='harmony'&&${read}.stack[1].content.harmony<${read}.harmony`)
  await page.locator('.dial').filter({has:page.locator('[data-help="Harmony"]')}).locator('.ownMark.own').waitFor()
  await click('Reset melody to scene')
  await stored(`!('own' in ${read}.stack[1])&&${read}.stack[1].content.harmony===${read}.harmony`)
  assert.equal(await button('Reset melody to scene').isDisabled(),true)
  // The scene's Harmony reaches the shape that follows it, with chords off as with chords on.
  await click('Whole scene')
  await click('On')
  await stored(`!${read}.progression`)
  await harmony.press('Home')
  await stored(`${read}.harmony===0&&${read}.stack[1].content.harmony===0`)
  assert.ok(!('own' in (await score()).stack[1]))
})
test('Shape look and Use as instrument: a shape keeps its own Palette and sound, the scene’s Trail reaches it, and Reset look follows the scene again',async t=>{
  const {page,click,button,score,field}=await studio(t,'Long Arc')
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`,shape=`${read}.stack[1]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  await click('Duplicate shape')
  await stored(`${read}.stack?.length===2`)
  const before=await score()
  await click('Visuals')
  await page.locator('aside').getByText('Color & light · Shape 2',{exact:true}).waitFor()
  assert.equal(await page.locator('.dial .ownMark,label .ownMark').count(),0)
  assert.equal(await button('Reset look to scene').isDisabled(),true)
  await field('Palette').selectOption('Ember')
  await page.getByRole('slider',{name:'Cue lead'}).press('End')
  await stored(`${shape}.own?.join()==='palette,cueSeconds'`)
  assert.equal(await page.locator('label .ownMark.own').count(),2)
  assert.deepEqual([(await score()).palette,(await score()).cueSeconds],[before.palette,before.cueSeconds])
  // The scene: its Palette stops at the shape's own, its Trail reaches it.
  await click('Whole scene')
  await page.locator('aside').getByText(/Every shape follows these settings unless it keeps its own/).waitFor()
  await field('Palette').selectOption('Dusk')
  await page.getByRole('slider',{name:'Trail',exact:true}).press('Home')
  await stored(`${read}.trail===0&&${shape}.content.trail===0&&${read}.palette==='Dusk'&&${shape}.content.palette==='Ember'`)
  // The Sound designer names what it will change: the whole scene, or the picked shape.
  await designer(page,click)
  await saveSound(page,click,'Hall bell')
  await button('Use as instrument · whole scene').waitFor()
  await page.locator('[data-layer="1"] .layerName').click()
  await button('Use as instrument · Shape 2').click()
  await click('All parts')
  await stored(`${shape}.own.includes('sound')&&${shape}.content.sound.startsWith('user:')`)
  const s=await score()
  assert.equal(s.sound,before.sound)
  assert.deepEqual(s.layers,before.layers)
  assert.ok(s.stack[1].content.layers.every(l=>l.role==='Drum'||l.sound==='Inherit'))
  assert.equal(Object.values(s.userSounds)[0].name,'Hall bell')
  assert.match(await page.locator('.soundStatus').innerText(),/^Shape 2 · Instrument: Hall bell/)
  await click('Visuals')
  await click('Reset look to scene')
  await stored(`${shape}.own.join()==='sound'&&${shape}.content.palette==='Dusk'`)
  await button('Undo').click()
  await stored(`${shape}.content.palette==='Ember'`)
})
test('Layers: voice and pattern groups open as rows that select, solo and mute a group, and a one-layer scene shows Add shape',async t=>{
  const {page,click,button,score,preset}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  // Sixfold has one layer: one row, with the eye, the speaker and the lock, and its pattern groups behind the arrow.
  assert.match(await page.locator('.layersTop').innerText(),/1 layer/)
  assert.equal(await page.locator('.layerRows>li').count(),1)
  assert.equal(await page.locator('.layerSolo').count(),0)
  const sixfold=await score()
  await click('Hide Main')
  await stored(`${read}.stack[0].hidden===true&&!${read}.stack[0].mute`)
  await click('Mute Main')
  await stored(`${read}.stack[0].mute===true`)
  await button('Undo').click();await button('Undo').click()
  await stored(`!${read}.stack?.[0].hidden`)
  assert.deepEqual(await score(),sixfold)
  await button('Show groups of Main').click()
  const groups=page.locator('.layerRows .groupRows>li')
  assert.equal(await groups.count(),sixfold.ensemble.groups)
  await button('Solo Group 2 in Main').click()
  await stored(`${read}.ensemble.soloGroup===1`)
  await button('Mute Group 3 in Main').click()
  await stored(`${read}.ensemble.groupLayers[2].muted===true`)
  // Selecting a group opens it in Parts.
  await button('Select Group 4 in Main').click()
  assert.equal(await button('Parts').getAttribute('aria-pressed'),'true')
  await page.waitForFunction(()=>document.querySelector('[aria-label="Group part"]')?.value==='3')
  await button('Undo').click();await button('Undo').click()
  await stored(`${read}.ensemble.soloGroup===undefined`)
  assert.deepEqual(await score(),sixfold)
  // One layer: Add shape and Duplicate shape are on; Delete shape and the order wait for a second layer.
  await page.locator('.addShape summary').waitFor()
  assert.deepEqual(await Promise.all(['Duplicate shape','Delete shape','Send back','Bring forward'].map(n=>button(n).isDisabled())),[false,true,true,true])
  await click('Duplicate shape')
  await page.locator('.layerRows>li').nth(1).waitFor()
  assert.match(await page.locator('.layersTop').innerText(),/2 layers/)
  // Duplicate shape and Delete shape act on the selected row; the main layer stays.
  await click('Duplicate shape')
  await stored(`${read}.stack.length===3`)
  // The copy is selected, so Edit shapes shows its properties and Delete shape removes it.
  const copy=(await score()).stack.find(a=>a.title.startsWith('Shape ')&&a.id>1)
  await page.locator('[data-layer="'+copy.id+'"] .layerName[aria-pressed=true]').waitFor()
  await click('Edit shapes')
  await page.locator('aside .shapeTitle').filter({hasText:'Shape · '+copy.title}).waitFor()
  await click('Edit shapes')
  await click('Delete shape')
  await stored(`${read}.stack.length===2&&!${read}.stack.some(a=>a.id===${copy.id})`)
  await page.locator('[data-layer="0"] .layerName').click()
  assert.equal(await button('Delete shape').isDisabled(),true)
  // A Conversation's parts are its groups: Ticks opens in Parts.
  await preset('Between the Words')
  // The main layer's rows stay open from Sixfold.
  assert.equal(await button('Hide groups of Main').getAttribute('aria-expanded'),'true')
  const parts=await page.locator('.layerRows .groupRows .groupName').allInnerTexts()
  assert.deepEqual([parts[0],...parts.slice(-4)],['Voice','Ticks','Root','Bed','Bowl'])
  await button('Select Ticks in Main').click()
  assert.equal(await button('Parts').getAttribute('aria-pressed'),'true')
  await page.waitForFunction(()=>document.querySelector('[aria-label="Conversation part"]')?.value==='5')
  // Ticks start muted (off by default): M turns them on, and M again mutes them.
  await button('Mute Ticks in Main').click()
  await stored(`${read}.conversation.parts[5].muted===false`)
  await button('Mute Ticks in Main').click()
  await stored(`${read}.conversation.parts[5].muted===true`)
  // Voice groups: 14184's Main opens as Bass, High 1 and High 2; High 2 opens its first voice.
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  await button('Show groups of Main').click()
  assert.deepEqual(await page.locator('[data-layer="0"] .groupName').allInnerTexts(),['Bass · 1 voice','High 1 · 6 voices','High 2 · 6 voices'])
  await button('Select High 2 in Main').click()
  assert.equal(await button('Parts').getAttribute('aria-pressed'),'true')
  await page.locator('.voices button[aria-pressed=true]').filter({hasText:/^8/}).waitFor()
  await button('Solo High 2 in Main').click()
  await stored(`${read}.layers.slice(0,13).map(v=>!!v.solo).join()===[...Array(7).fill(false),...Array(6).fill(true)].join()`)
  assert.equal(await button('Solo High 2 in Main').getAttribute('aria-pressed'),'true')
})
// Edit shapes (SHAPE-LAYERS): one list on the left (Layers), the picked shape's properties on the right.
test('Edit shapes: 14184 picks Halo in Layers and edits only its properties on the right; Add shape, Draw path, order, Hide, Mute and Undo work from the left',async t=>{
  const {page,click,button,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  const title=name=>page.locator('aside .shapeTitle').filter({hasText:'Shape · '+name}).waitFor()
  await page.goto(server.resolvedUrls.local[0]+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  const opened=await score()
  // Pick Halo in the list, then Edit shapes in the Layers header.
  await page.locator('[data-layer="1"] .layerName').click()
  await click('Edit shapes')
  assert.equal(await button('Edit shapes').getAttribute('aria-pressed'),'true')
  await title('Halo')
  await page.locator('.handles .move').waitFor()
  assert.equal(await page.getByLabel('Layer name',{exact:true}).inputValue(),'Halo')
  // The editor holds the properties only: no list, no add, delete or order.
  for(const name of ['Add shape','Draw path','Duplicate shape','Delete shape','Send back','Bring forward'])
    assert.equal(await page.locator('aside').getByRole('button',{name,exact:true}).count(),0,name+' is not in the editor')
  assert.equal(await page.locator('aside :is(.layerRows,.artList,.addShape)').count(),0)
  // Picking another row: the properties follow it.
  await page.locator('[data-layer="0"] .layerName').click()
  await title('Main')
  await page.locator('[data-layer="1"] .layerName').click()
  await title('Halo')
  // Hide and Mute, apart, in the row.
  await click('Hide Halo')
  await stored(`${read}.stack[1].hidden===true&&!${read}.stack[1].mute`)
  // The row agrees: the eye is closed and the speaker still on.
  assert.deepEqual([await button('Show Halo').getAttribute('aria-pressed'),await button('Mute Halo').getAttribute('aria-pressed')],['true','false'])
  await click('Show Halo')
  await click('Mute Halo')
  await stored(`${read}.stack[1].mute===true&&!${read}.stack[1].hidden`)
  assert.deepEqual([await button('Hide Halo').getAttribute('aria-pressed'),await button('Unmute Halo').getAttribute('aria-pressed')],['false','true'])
  await click('Unmute Halo')
  await stored(`!${read}.stack[1].mute`)
  // Send back and Bring forward, under the list.
  await click('Send back')
  await stored(`${read}.stack.map(a=>a.id).join()==='1,0'`)
  assert.equal(await button('Send back').isDisabled(),true)
  await click('Bring forward')
  await stored(`${read}.stack.map(a=>a.id).join()==='0,1'`)
  // Add shape opens in place: a tile adds a Star just in front of Halo, picked and open for editing.
  await page.locator('.addShape summary').click()
  await click('Add Star')
  await stored(`${read}.stack.length===3`)
  const star=(await score()).stack[2]
  assert.equal(star.content.ensemble.path,'Star')
  await title(star.title)
  assert.equal(await page.locator('.layerRows>li').count(),3)
  assert.equal(await page.locator('.addShape').evaluate(d=>d.open),false)
  // Draw path, from the same place: the pen covers the stage and the drawn layer opens.
  await page.locator('.addShape summary').click()
  await click('Draw path')
  const paper=await page.locator('svg[aria-label="Draw a path"]').boundingBox()
  for(const [x,y] of [[0,-100],[120,10],[-95,15]])await page.mouse.click(paper.x+paper.width/2+x,paper.y+paper.height/2+y)
  await click('Close path')
  await stored(`${read}.stack.length===4`)
  await title((await score()).stack[3].title)
  // Undo takes back each step: the path, the star, the two moves, unmute, mute, show and hide.
  for(let i=0;i<8;i++)await button('Undo').click()
  await stored(`${read}.stack.length===2&&!${read}.stack[1].hidden`)
  assert.deepEqual(await score(),opened)
  // With the rail hidden, Find a tool opens a shape property with the list beside it.
  await button('Scene panel').click()
  await page.locator('.sceneRail').waitFor({state:'hidden'})
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Width %');await search.press('Enter')
  await page.locator('aside [aria-label="Width %"]:focus').waitFor()
  await page.locator('.sceneRail').waitFor()
  // With the editor hidden, Edit shapes shows the properties again rather than stopping editing.
  await button('Editor panel').click()
  await page.locator('aside').waitFor({state:'hidden'})
  await click('Edit shapes')
  // Undo took back the drawn layer that was picked, so Main is picked now.
  await title('Main')
  // Edit shapes off: the editor shows its tab again.
  await click('Edit shapes')
  assert.equal(await page.locator('aside .shapeTitle').count(),0)
  assert.deepEqual(await score(),opened)
})
// Harmonograph (docs/FEATURES.md, HARMONOGRAPH-ARRANGEMENT): the fourth arrangement keeps the others.
test('Harmonograph: choose it, play, see lines drawn and strikes, and it survives a reload',async t=>{
  const {page,click,button,score}=await studio(t,'Still Water')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  // The audio clock, moved on by hand (window.skew seconds ahead), and the audio time of
  // every source made. The bed, the bass and the sustained chord all start with the swing;
  // a pen's first crossing comes later, so sources made after it are pen strikes.
  await page.evaluate(()=>{
    window.skew=0;window.made=[]
    window.AudioContext=class extends AudioContext{
      get currentTime(){return super.currentTime+window.skew}
      createBufferSource(){window.made.push(this.currentTime);return super.createBufferSource()}
      createOscillator(){window.made.push(this.currentTime);return super.createOscillator()}
    }
  })
  const voices=(await score()).layers
  await click('Harmonograph')
  const s=await score()
  assert.deepEqual(s.harmonograph,{pens:3,ratios:'Fifths and fourths',detune:1,period:96,bass:true,low:55,high:86,seed:1})
  assert.deepEqual(s.layers,voices,'its individual voices are kept')
  assert.equal(await button('Harmonograph').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Choose Rosette').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Individual voices').getAttribute('aria-pressed'),'false')
  const stat=label=>page.evaluate(label=>[...document.querySelectorAll('small')].find(x=>x.textContent===label)?.previousElementSibling?.textContent??'',label)
  await page.waitForFunction(()=>[...document.querySelectorAll('small')].find(x=>x.textContent==='Drawing')?.previousElementSibling?.textContent==='1')
  assert.match(await stat('Next swing'),/^01:3\d$/)
  // Lit pixels of the stage: the pen tips at first, then the lines as they draw.
  const lit=()=>{
    const c=document.querySelector('canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>330)n++
    return n
  }
  const litAbove=n=>page.waitForFunction(`(${lit})()>${n}`,undefined,{timeout:5000})
  await litAbove(0)
  const start=await page.evaluate(lit)
  await click('Play')
  await button('Pause').waitFor()
  // The pens' first crossings come within about a second of the swing: two strikes at least.
  await page.waitForFunction(()=>window.made.filter(t=>t>window.made[0]+.25).length>=8,undefined,{timeout:10000})
  await page.evaluate(()=>{window.skew+=30})
  await page.waitForFunction(()=>(document.querySelector('.stats')?.textContent??'').includes('01:0'),undefined,{timeout:5000})
  // Half a minute of lines lights far more of the stage than the three tips did.
  await litAbove(start+400)
  // Past a whole drawing the header counts the next.
  await page.evaluate(()=>{window.skew+=70})
  await page.waitForFunction(()=>[...document.querySelectorAll('small')].find(x=>x.textContent==='Drawing')?.previousElementSibling?.textContent==='2')
  await click('Pause')
  await page.reload()
  await stored(()=>!!JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].harmonograph)
  assert.equal(await button('Harmonograph').getAttribute('aria-pressed'),'true')
  // Back to Individual voices: the voices as they were, the harmonograph kept for later.
  await click('Individual voices')
  const away=await score()
  assert.equal(away.harmonograph,undefined)
  assert.deepEqual(away.savedHarmonograph,s.harmonograph)
  assert.deepEqual(away.layers,voices)
  // A Conversation and a Harmonograph keep each other too.
  await click('Conversation')
  await click('Harmonograph')
  const both=await score()
  assert.deepEqual(both.harmonograph,s.harmonograph)
  assert.ok(both.savedConversation&&!both.conversation)
})
// Harmonograph controls (docs/FEATURES.md, HARMONOGRAPH-RHYTHM, -SOUND, -PARTS and -VIEW).
test('Harmonograph: its controls change the drawing and the strikes, and Find a tool knows them',async t=>{
  const {page,button,click,score,field}=await studio(t,'Pendulum Garden')
  const pen=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].harmonograph)
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  const read='JSON.parse(localStorage.getItem("resonance.library.v1.last"))[0].harmonograph'
  // Rhythm.
  await page.locator('label').filter({has:page.locator('[data-help="Pens"]')}).locator('input').fill('2')
  await stored(`${read}.pens===2`)
  await field('Ratios').selectOption('Every ratio')
  await field('Figure turn').selectOption('0.5')
  await field('Strike at').selectOption('Turns')
  await field('Drawing period').selectOption('60')
  await stored(`${read}.period===60`)
  assert.deepEqual(await pen(),{pens:2,ratios:'Every ratio',detune:.5,period:60,bass:true,low:52,high:91,seed:1,strike:'Turns'})
  await page.getByText('A pen strikes where it turns back',{exact:false}).waitFor()
  // Music.
  await click('Music')
  await click('Bass pen')
  await stored(`${read}.bass===false`)
  await field('Pen register').selectOption('High · C4 to G6')
  await stored(`${read}.low===60&&${read}.high===91`)
  // Layers: the part menu, solo and reset.
  await click('Parts')
  await page.getByRole('combobox',{name:'Harmonograph part',exact:true}).selectOption('1')
  await click('Solo')
  await stored(`${read}.soloPart===1`)
  await page.getByRole('combobox',{name:'Part instrument',exact:true}).selectOption('Harp')
  await stored(`${read}.parts[1].sound==='Harp'`)
  await click('Clear solos')
  await click('Reset pen')
  await stored(`${read}.parts===undefined&&${read}.soloPart===undefined`)
  // Visuals: drawing only.
  await click('Visuals')
  await click('Show rig')
  await field('Line fade').selectOption('Whole drawing')
  await field('Symmetry').selectOption('6')
  await page.locator('label').filter({has:page.locator('[data-help="Line width"]')}).locator('input').fill('2')
  await stored(`${read}.width===2`)
  const h=await pen()
  assert.deepEqual([h.rig,h.fade,h.symmetry,h.width],[false,'Whole drawing',6,2])
  // The pens are child rows of the layer in Layers, with S and M.
  await click('Show groups of Main')
  const rows=await page.locator('.layerRows .groupRows .groupName').allInnerTexts()
  assert.deepEqual(rows,['Pen 1','Pen 2','Bed'])
  await button('Mute Pen 2 in Main').click()
  await stored(`${read}.parts[1].muted===true`)
  // Plain words find the controls.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [word,name] of [['kaleidoscope','Symmetry'],['physics','Show rig'],['figure turning','Figure turn'],['how many pens','Pens']]){
    await search.fill(word)
    const found=await page.locator('.results button').evaluateAll(list=>list.map(b=>b.firstChild?.textContent?.trim()))
    assert.equal(found[0],name,'"'+word+'" finds '+found.join(', '))
  }
  assert.ok((await score()).harmonograph)
})
// The guide in a Harmonograph names the controls it has (Guide.tsx, pens).
test('every guide step speaks of a Harmonograph\'s own controls',async t=>{
  const {page,click}=await studio(t,'Pendulum Garden')
  const find=c=>/^[A-Z0-9]/.test(c)?page.getByRole('button',{name:c,exact:true}):page.locator(c)
  const guide=page.locator('.guide')
  const plan={
    3:['Parts','[data-help="Harmonograph part"]','Solo','Mute'],
    4:['Visuals','[data-help="Line fade"]','[data-help="Symmetry"]','Show rig'],
    5:['Rhythm','[data-help="Strike at"]','[data-help="Ratios"]'],
    8:['Music','[data-help="Bass pen"]','[data-help="Pen register"]']}
  await click('Guide')
  for(let i=0;i<17;i++){
    await guide.filter({hasText:'Studio guide　'+(i+1)+' / 17'}).waitFor()
    const [tab,...controls]=plan[i]??[]
    if(tab){
      await page.locator('nav[aria-label="Editing tools"] button[aria-pressed="true"]',{hasText:tab}).first().waitFor()
      for(const c of controls)try{await find(c).first().waitFor()}catch{assert.fail('Guide step '+(i+1)+' does not show '+c)}
    }
    const text=await guide.innerText()
    assert.doesNotMatch(text,/Choose a numbered voice|Points per turn|Choose a group and press Solo/,'step '+(i+1)+' speaks of voices or groups')
    await click(i===16?'Finish':'Continue')
  }
  await guide.waitFor({state:'detached'})
})

// Simulated hours in seconds: the audio clock runs window.skew seconds ahead, and every note's
// start and stop are moved back onto the real clock, each ending within 60 ms, so its onended
// runs as it would have hours later. Night's timer and other constant sources keep their times.
function fastClock(){
  window.skew=0
  window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  const back=t=>Math.max(0,t-window.skew)
  for(const m of ['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime']){const f=AudioParam.prototype[m];AudioParam.prototype[m]=function(v,t){return f.call(this,v,back(t))}}
  {const f=AudioParam.prototype.setTargetAtTime;AudioParam.prototype.setTargetAtTime=function(v,t,c){return f.call(this,v,back(t),c)}}
  {const f=AudioParam.prototype.setValueCurveAtTime;AudioParam.prototype.setValueCurveAtTime=function(v,t,d){return f.call(this,v,back(t),d)}}
  for(const m of ['cancelScheduledValues','cancelAndHoldAtTime']){const f=AudioParam.prototype[m];if(f)AudioParam.prototype[m]=function(t){return f.call(this,back(t))}}
  {const f=ConstantSourceNode.prototype.start;ConstantSourceNode.prototype.start=function(t=0){return f.call(this,back(t))}}
  {const f=ConstantSourceNode.prototype.stop;ConstantSourceNode.prototype.stop=function(t=0){return f.call(this,back(t))}}
  const real=n=>n.context.currentTime-window.skew
  for(const kind of [OscillatorNode,AudioBufferSourceNode]){
    const start=kind.prototype.start,stop=kind.prototype.stop
    kind.prototype.start=function(t=0,...r){return start.call(this,Math.min(back(t),real(this)+.02),...r)}
    kind.prototype.stop=function(t=0){return stop.call(this,Math.min(back(t),real(this)+.06))}
  }
}
// Memory (docs/FEATURES.md, DETAIL): heap after GC, DOM nodes and listeners stay flat through
// conversations of Between the Words, two hours of Long Arc and thirty scene changes (presets
// and Randomize), the Mixer's voices drain, and the Conversation view draws within its caps.
test('long sessions stay bounded: heap, DOM nodes, listeners, voices and Conversation draw counts',async t=>{
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(15000)
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  await page.addInitScript(fastClock)
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const button=name=>page.getByRole('button',{name,exact:true})
  const preset=label=>page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label})
  const counters=()=>page.evaluate(()=>window.__resonance.counters())
  async function sample(){
    await cdp.send('HeapProfiler.collectGarbage')
    await cdp.send('HeapProfiler.collectGarbage')
    const {metrics}=await cdp.send('Performance.getMetrics')
    const m=Object.fromEntries(metrics.map(x=>[x.name,x.value]))
    return {heap:m.JSHeapUsedSize/1048576,nodes:m.Nodes,listeners:m.JSEventListeners}
  }
  const drawn=[]
  // Move the clock on in steps; after each, wait for the scheduler to pass it and two frames.
  async function advance(seconds,step){
    for(let at=0;at<seconds;at+=step){
      const from=(await counters()).cursor
      await page.evaluate(s=>{window.skew+=s},step)
      await page.waitForFunction(from=>window.__resonance.counters().cursor>from,from)
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const c=await counters()
      if(c.talk.memo)drawn.push(c)
    }
  }
  await button('Skip').click()
  await preset('Between the Words')
  await button('Play').click()
  await button('Pause').waitFor()
  // The Conversation view loads on first use (registry.ts): its counts read from then on.
  await page.waitForFunction(()=>'total' in window.__resonance.counters().drawn)
  // One conversation (328 s), then the baseline.
  await advance(328,8)
  const first=await sample()
  // Three more conversations, two hours of Long Arc, then thirty scene changes.
  await advance(3*328,8)
  await preset('Long Arc')
  await advance(7200,40)
  const labels=await page.getByRole('combobox',{name:'Preset',exact:true}).locator('option').allTextContents()
  for(let i=0;i<30;i++){
    // Randomize (Shift+D) from the stage, or a preset.
    if(i%3===2){await page.locator('canvas').first().click({position:{x:5,y:5}});await page.keyboard.press('Shift+D')}
    else await preset(labels[i%labels.length])
    await advance(20,10)
  }
  await preset('Between the Words')
  await advance(60,10)
  // The voices drain once playback stops.
  await button('Pause').click()
  await page.waitForFunction(()=>{const c=window.__resonance.counters();return !c.strikes&&!c.voices&&!c.sources&&!c.starts})
  const last=await sample()
  const growth={heap:+(last.heap-first.heap).toFixed(2),nodes:last.nodes-first.nodes,listeners:last.listeners-first.listeners}
  assert.ok(growth.heap<15,'heap grew '+growth.heap+' MB: '+JSON.stringify({first,last}))
  // Recent discoveries lists up to 20 Randomize scenes: a few dozen nodes, then no more.
  assert.ok(Math.abs(growth.nodes)<250,'DOM nodes changed by '+growth.nodes)
  assert.ok(growth.listeners<60,'listeners grew by '+growth.listeners)
  // The Conversation view: never more than Full's caps, and the caches hold a few conversations.
  assert.ok(drawn.length>100,'Conversation frames sampled: '+drawn.length)
  for(const c of drawn){
    assert.ok(c.drawn.seeds<=c.drawn.total&&c.drawn.reflections<=4*detailCaps.reflections[0]&&c.drawn.threads<=7+detailCaps.threads[0],JSON.stringify(c.drawn))
    assert.ok(c.talk.memo<=talkMemoLimit&&c.talk.score<=talkCacheLimit,JSON.stringify(c.talk))
  }
  assert.ok(drawn.some(c=>c.drawn.seeds>=55),'a full flower was drawn')
})
test('Detail: Light draws a lighter Between the Words and stays on this device, not in the scene',async t=>{
  // The audio clock, moved on by hand: window.skew seconds ahead of the real one.
  const {page,click,score,field}=await studio(t,'Between the Words',()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  await click('Visuals')
  const detail=field('Detail')
  assert.equal(await detail.inputValue(),'Auto')
  await detail.selectOption('Light')
  await click('Play')
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor()
  await page.evaluate(()=>{window.skew+=300})
  // Every seed said is drawn; reflections only for the newest 34 notes.
  await page.waitForFunction(()=>{const d=window.__resonance.counters().drawn;return d.detail===3&&d.seeds>100&&d.reflections<=4*34})
  await click('Pause')
  assert.equal(JSON.stringify(await score()).includes('etail'),false,'not saved with the scene')
  await page.reload()
  await click('Visuals')
  assert.equal(await field('Detail').inputValue(),'Light')
  await field('Detail').selectOption('Auto')
  assert.equal(await page.evaluate(()=>localStorage.getItem('resonance.detail.v1')),null)
})
test('Motion: a click finds each voice where the turned figure draws it, Hold still stops the figure alone, and Backdrop is kept',async t=>{
  const {page,click,field,score,preset}=await studio(t,'Still Water')
  // Whatever the built-in scene comes with, start flat and on the currents.
  await click('Visuals')
  await field('Motion').selectOption('Still')
  await field('Backdrop').selectOption('Currents')
  await page.locator('.holdStill').waitFor({state:'detached'})
  // Which voice a click on the stage plays, without playing it.
  await page.evaluate(async()=>{const {Player}=await import('/src/engine/audio.ts');Player.prototype.audition=async i=>{window.heard=i}})
  const [w,h]=await page.locator('canvas').first().evaluate(c=>[c.clientWidth,c.clientHeight])
  const all=spots=>page.evaluate(([spots,w,h])=>{
    const c=document.querySelector('canvas'),r=c.getBoundingClientRect()
    return spots.map(([x,y])=>{
      window.heard=-1
      c.dispatchEvent(new MouseEvent('click',{clientX:r.left+w/2+x,clientY:r.top+h/2+y}))
      return window.heard
    })
  },[spots,w,h])
  // The figure eases to its new pose: here, and no longer there.
  const moved=async(here,there)=>{for(let n=0;n<100;n++){const [a,b]=await all([here,there]);if(a===last&&b!==last)return true;await page.waitForTimeout(50)}return false}
  // Where the last voice is on the flat figure, paused at the start: the middle of the places that find it.
  const last=(await score()).count-1,R=Math.min(w,h)*.436,grid=[]
  for(let y=-h/2;y<h/2;y+=8)for(let x=-w/2;x<w/2;x+=8)grid.push([x,y])
  const hits=await all(grid),spots=grid.filter((_,i)=>hits[i]===last)
  assert.ok(spots.length>4)
  const flat=[0,1].map(k=>spots.reduce((n,p)=>n+p[k],0)/spots.length)
  assert.equal(await page.locator('.holdStill').count(),0)
  await field('Motion').selectOption('Turn')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].motion?.kind==='Turn')
  const s=await score(),pose=motionPose(s,alignClock(s,0),0),[x,y]=new Lens({},R,pose,true,lensFit(s,pose,w,h)).point(...flat)
  assert.ok(Math.hypot(x-flat[0],y-flat[1])>20,'the figure leans')
  assert.ok(await moved([x,y],flat),'the voice is found where it is drawn')
  // Closer look at speed 0 stays near: the voice is found where the view has brought it.
  await page.getByRole('slider',{name:'Motion speed',exact:true}).press('Home')
  await field('Motion').selectOption('Closer look')
  await page.waitForFunction(()=>{const m=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].motion;return m?.kind==='Closer look'&&m.speed===0})
  const c=await score(),close=motionPose(c,alignClock(c,0),0)
  assert.ok(close.near>1.7&&await moved(new Lens({},R,close).point(...flat).slice(0,2),flat),'the voice is found where it is drawn, closer')
  await field('Motion').selectOption('Turn')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].motion?.kind==='Turn')
  // Hold still, on the stage: the figure faces the front again, the scene keeps its Motion, the panel agrees.
  const stage=page.locator('.artboard .holdStill'),panel=page.locator('aside').getByRole('button',{name:'Hold still',exact:true})
  await stage.click()
  assert.equal(await panel.getAttribute('aria-pressed'),'true')
  assert.ok(await moved(flat,[x,y]))
  assert.deepEqual(await score(),{...s,motion:{...s.motion,speed:0}})
  await page.reload()
  assert.equal(await stage.getAttribute('aria-pressed'),'true')
  await click('Visuals')
  await panel.click()
  assert.equal(await stage.getAttribute('aria-pressed'),'false')
  // A shape picked in Layers: Motion and Backdrop still belong to the whole scene, and the figure faces its handles.
  await click('Edit shapes')
  await click('Duplicate shape')
  assert.equal(await stage.count(),0)
  await click('Visuals')
  await field('Motion').selectOption('Sway')
  await field('Backdrop').selectOption('Echo')
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.motion?.kind==='Sway'&&s.backdrop==='Echo'&&s.stack.length===2})
  await field('Backdrop').selectOption('Currents')
  await field('Motion').selectOption('Still')
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return !s.motion&&!s.backdrop})
  // Reduced motion: the figure holds still from the start, and can be let go.
  await page.evaluate(()=>localStorage.removeItem('resonance.holdStill'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await preset('Low Tide')
  await click('Visuals')
  await field('Motion').selectOption('Tumble')
  await page.locator('.holdStill[aria-pressed="true"]').click()
  await page.locator('.holdStill[aria-pressed="false"]').waitFor()
})
// Sound designer (SOUND-DESIGNER, USER-SOUNDS, SOUND-FILES).
const userSoundsKey='resonance.sounds.v1'
async function designer(page,click){
  await click('Music')
  const box=page.locator('.soundDesigner')
  if(!await box.evaluate(d=>d.open))await box.locator('summary').click()
  await page.locator('.soundDesigner[open]').waitFor()
}
async function turn(page,name,presses){
  const dial=page.getByRole('slider',{name,exact:true})
  await dial.focus()
  for(let i=0;i<Math.abs(presses);i++)await dial.press(presses>0?'ArrowUp':'ArrowDown')
  return Number(await dial.getAttribute('aria-valuenow'))
}
async function saveSound(page,click,name){
  page.once('dialog',d=>d.accept(name))
  await click('Save as new sound')
  await page.locator('label').filter({has:page.locator('[data-help="Your sounds"]')}).locator('select option',{hasText:name}).waitFor({state:'attached'})
}
const played=(page,n)=>page.locator('.keyStrip[data-played="'+n+'"]').waitFor({timeout:8000})
test('Sound designer: Design a sound… opens it from an instrument menu; a dial changes the draft and the keyboard plays it',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  await click('Parts')
  const before=await score()
  assert.equal(before.layers[0].sound,'Pad')
  await field('Part instrument').selectOption('Design a sound…')
  // Music opens at the designer, starting from that menu's sound: the original Pad patch itself, listed
  // under Original sounds after the rendered instruments; the scene is unchanged.
  await page.locator('.soundDesigner[open]').waitFor()
  assert.equal(await page.locator('nav[aria-label="Editing tools"] button[aria-pressed="true"]').innerText(),'Music')
  assert.equal(await field('Base sound').inputValue(),'Pad')
  assert.deepEqual(await field('Base sound').locator('optgroup').evaluateAll(g=>g.map(x=>x.label+': '+x.children.length)),['Rendered instruments: 14','Original sounds: 8'])
  assert.deepEqual(await score(),before)
  assert.equal(await page.locator('label').filter({has:page.locator('[data-help="Part instrument"]')}).count(),0)
  // A dial changes the draft; Reset dials puts it back.
  assert.equal(await turn(page,'Brightness',5),10)
  await field('Exciter').selectOption('Pluck')
  assert.equal(await page.getByRole('button',{name:'Reset dials',exact:true}).isEnabled(),true)
  // A key plays the draft, rendered on demand, even while the scene is paused.
  await page.getByRole('button',{name:'C4',exact:true}).click()
  await played(page,1)
  assert.match(await page.locator('.soundStatus').innerText(),/Playing C4 · unsaved sound/)
  // Computer keys play while the keyboard has focus and never reach the studio's shortcuts (Z is Zen, Shift+D randomizes).
  await page.keyboard.press('z')
  await page.keyboard.press('Shift+D')
  await played(page,3)
  assert.equal(await page.locator('.workspace.zen').count(),0)
  assert.equal((await score()).name,before.name)
  // Play chord: four notes, bass first.
  await click('Play chord')
  await played(page,7)
  assert.match(await page.locator('.soundStatus').innerText(),/Playing D3 A3 F4 A4/)
  // Find a tool's Keyboard lands on the first key, ready for computer keys.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('Keyboard')
  await search.press('Enter')
  await page.locator('.keyStrip button[aria-label="C3"]:focus').waitFor()
  await page.keyboard.press('q')
  await played(page,8)
  // Keys shown: more octaves in view, down to the piano's lowest and highest keys; computer keys stay put.
  const drawn=()=>page.locator('.keyStrip button').evaluateAll(b=>[b.length,b[0].ariaLabel,b.at(-1).ariaLabel])
  assert.deepEqual(await drawn(),[25,'C3','C5'])
  await field('Keys shown').selectOption('Four octaves')
  assert.deepEqual(await drawn(),[49,'C2','C6'])
  await field('Keys shown').selectOption('All 88 keys')
  assert.deepEqual(await drawn(),[88,'A0','C8'])
  assert.equal(await page.locator('.keyStrip .white').count(),52)
  assert.ok(await page.locator('.keyStrip').evaluate(s=>s.scrollLeft>0&&document.scrollingElement.scrollWidth<=innerWidth),'it opens on the computer keys')
  for(const [n,name] of ['A0','C8'].entries()){
    await page.getByRole('button',{name,exact:true}).click()
    await played(page,9+n)
    assert.match(await page.locator('.soundStatus').innerText(),RegExp('Playing '+name))
  }
  await page.keyboard.press('z')
  await played(page,11)
  assert.match(await page.locator('.soundStatus').innerText(),/Playing C3/)
  await click('Reset dials')
  assert.equal(await page.getByRole('slider',{name:'Brightness',exact:true}).getAttribute('aria-valuenow'),'0')
  assert.equal(await field('Exciter').inputValue(),'')
  assert.deepEqual(await score(),before,'designing changes no scene')
})
test('Sound designer: a saved sound joins the instrument menus, plays in Low Tide and stays after a reload',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  await designer(page,click)
  await field('Base sound').selectOption('Glass Bell')
  assert.equal(await turn(page,'Ring time',4),120)
  await turn(page,'Detune',10)
  await saveSound(page,click,'Night bell')
  const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),userSoundsKey)
  assert.equal(stored.length,1)
  const {id,sound}=stored[0]
  assert.deepEqual(sound,{version:1,name:'Night bell',base:'Glass Bell',params:{decay:120,detune:10}})
  // Every instrument menu offers it in a group of its own.
  const ref='user:'+id
  for(const name of ['Instrument','Second voice'])
    assert.equal(await field(name).locator('optgroup[label="Your sounds"] option').getAttribute('value'),ref,name)
  await click('Parts')
  assert.equal(await field('Part instrument').locator('optgroup[label="Your sounds"] option').innerText(),'Night bell')
  // Use it in Low Tide: the scene keeps a copy and plays.
  await field('Part instrument').selectOption(ref)
  await page.waitForFunction(([key,ref])=>JSON.parse(localStorage.getItem(key))[0].layers[0].sound===ref,['resonance.library.v1.last',ref])
  const scene=await score()
  assert.deepEqual(scene.userSounds,{[id]:sound})
  await click('Music')
  await click('Use as instrument')
  await click('Only parts set to Inherit')
  await page.waitForFunction(ref=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound===ref,ref)
  await click('Play')
  await page.waitForFunction(()=>document.querySelector('.play')?.textContent==='Pause')
  await page.waitForTimeout(400)
  await click('Pause')
  // After a reload the sound, the scene's choice and its copy are all still there.
  await page.reload()
  await click('Music')
  assert.equal(await field('Instrument').inputValue(),ref)
  assert.equal(await field('Instrument').locator('option:checked').innerText(),'Night bell')
  const back=await score()
  assert.equal(back.sound,ref);assert.deepEqual(back.userSounds,{[id]:sound})
  await designer(page,click)
  assert.equal(await field('Your sounds').locator('option',{hasText:'Night bell'}).count(),1)
  // Update: the open scene follows the new dials; Rename keeps the sound and its key.
  await field('Your sounds').selectOption(id)
  assert.equal(await turn(page,'Swell',3),60)
  await click('Update sound')
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].userSounds[id].params.attack===60,id)
  page.once('dialog',d=>d.accept('Evening bell'))
  await click('Rename sound')
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].userSounds[id].name==='Evening bell',id)
  assert.equal(await field('Instrument').locator('option:checked').innerText(),'Evening bell')
  // Duplicate makes a second sound to vary.
  await click('Duplicate sound')
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).length===2,userSoundsKey)
  assert.equal(await field('Your sounds').locator('option:checked').innerText(),'Evening bell copy')
})
test('Sound designer: a sound exports to a file and imports back; a backup carries it and the scene keeps its copy after the sound is deleted',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  await designer(page,click)
  await field('Base sound').selectOption('Kalimba')
  await turn(page,'Stretch',10)
  await saveSound(page,click,'Bright tine')
  await click('Use as instrument')
  await click('Only parts set to Inherit')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound.startsWith('user:'))
  const {sound:ref,userSounds}=await score(),id=ref.slice(5)
  // Export: a .resonance-sound.json file holding the spec.
  const download=page.waitForEvent('download')
  await click('Export sound')
  const file=await download
  assert.equal(file.suggestedFilename(),'Bright tine.resonance-sound.json')
  const path=await file.path(),text=readFileSync(path,'utf8')
  assert.deepEqual(JSON.parse(text),{format:'resonance-sound',...userSounds[id]})
  // Delete it from the library: the scene keeps its copy, and the menu says so.
  page.once('dialog',d=>d.accept())
  await click('Delete sound')
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).length===0,userSoundsKey)
  assert.equal(await field('Instrument').inputValue(),ref)
  assert.equal(await field('Instrument').locator('option:checked').innerText(),'Bright tine (this scene only)')
  assert.deepEqual((await score()).userSounds,userSounds)
  // Import it back; junk and sounds from a newer version are refused.
  const input=page.locator('.soundDesigner input[type=file]')
  await input.setInputFiles({name:'junk.resonance-sound.json',mimeType:'application/json',buffer:Buffer.from('{"version":1,"name":"x"}')})
  await page.locator('.soundStatus',{hasText:'Could not import'}).waitFor()
  await input.setInputFiles({name:'future.resonance-sound.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...userSounds[id],version:9}))})
  await page.locator('.soundStatus',{hasText:'newer version'}).waitFor()
  await input.setInputFiles(path)
  await page.locator('.soundStatus',{hasText:'Imported Bright tine'}).waitFor()
  const imported=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),userSoundsKey)
  assert.deepEqual(imported.map(v=>v.sound),[userSounds[id]])
  // A backup carries the user's sounds; importing it into a fresh browser brings them back.
  await page.locator('.library summary').click()
  const saved=page.waitForEvent('download')
  await click('Export backup')
  const backup=await (await saved).path()
  const data=JSON.parse(readFileSync(backup,'utf8'))
  assert.deepEqual(data.sounds.map(v=>v.sound),[userSounds[id]])
  assert.deepEqual(data.current.userSounds,userSounds)
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await click('Skip')
  await page.locator('.library summary').click()
  await page.locator('.library input[type=file]').setInputFiles(backup)
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'[]').length===1,userSoundsKey)
  await page.waitForFunction(ref=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))?.[0]?.sound===ref,ref)
  assert.deepEqual((await score()).userSounds,userSounds)
})
// Review 2026-12-22 #3: Instrument is what Inherit plays. The line under it counts the parts that play it,
// and Use as instrument asks All parts or Only parts set to Inherit, so it always does something audible.
test('Instrument says how many parts play it, and Use as instrument asks All parts or Only parts set to Inherit',async t=>{
  const {page,click,preset,score}=await studio(t,'Low Tide')
  await click('Music')
  const use=page.locator('aside .instrumentUse')
  assert.equal(await use.innerText(),'Plays in 6 of 10 voices.')
  await designer(page,click)
  await saveSound(page,click,'Hall bell')
  const [{id}]=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),userSoundsKey),ref='user:'+id
  const before=await score()
  // Only parts set to Inherit: Instrument alone changes.
  await click('Use as instrument')
  const choice=page.getByRole('group',{name:'Use as instrument in'})
  assert.deepEqual(await choice.getByRole('button').allInnerTexts(),['All parts','Only parts set to Inherit'])
  await click('Only parts set to Inherit')
  await page.waitForFunction(ref=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound===ref,ref)
  assert.deepEqual((await score()).layers,before.layers)
  assert.equal(await use.innerText(),'Plays in 6 of 10 voices.')
  // All parts: every voice inherits it, in one Undo step.
  await click('Use as instrument')
  await click('All parts')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].layers.every(l=>l.role==='Drum'||l.sound==='Inherit'))
  assert.equal(await use.innerText(),'Plays in all 10 voices.')
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  await page.waitForFunction(ref=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.sound===ref&&s.layers.some(l=>l.sound!=='Inherit')},ref)
  // A Harmonograph's parts each have their own sound: only All parts can be heard.
  await preset('Pendulum Garden')
  await click('Music')
  assert.equal(await use.innerText(),'No part plays this; each has its own sound. Change them in Every sound in this scene.')
  await designer(page,click)
  await page.locator('label').filter({has:page.locator('[data-help="Your sounds"]')}).locator('select').selectOption(id)
  await click('Use as instrument')
  assert.equal(await page.getByRole('button',{name:'Only parts set to Inherit',exact:true}).isDisabled(),true)
  await choice.getByText('No part is set to Inherit.').waitFor()
  await click('All parts')
  await page.waitForFunction(ref=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return s.sound===ref&&[0,1,2,3,4,5].every(i=>s.harmonograph.parts?.[i]?.sound==='Inherit')},ref)
  assert.equal(await use.innerText(),'Plays in all 6 parts.')
  assert.deepEqual((await score()).userSounds?.[id]?.name,'Hall bell')
})
// MIDI (docs/FEATURES.md, MIDI-*): a fake Web MIDI with one keyboard and one IAC-like output
// that records every message with the time it was sent.
function fakeMidi(){
  window.__midi={sent:[]}
  const output={id:'o1',name:'IAC Driver Bus 1',type:'output',state:'connected',
    send(data,ts){__midi.sent.push({data:[...data],ts:ts??performance.now(),at:performance.now()})},open(){return Promise.resolve(this)}}
  const input={id:'i1',name:'Fake Keys',type:'input',state:'connected',onmidimessage:null,open(){return Promise.resolve(this)}}
  const access={inputs:new Map([['i1',input]]),outputs:new Map([['o1',output]]),onstatechange:null,sysexEnabled:false}
  __midi.play=(data,timeStamp)=>input.onmidimessage?.({data:Uint8Array.from(data),timeStamp})
  Object.defineProperty(navigator,'requestMIDIAccess',{value:()=>Promise.resolve(access),configurable:true})
}
async function connectMidi(page,click){
  await click('Mix')
  await click('Connect MIDI')
  await page.locator('aside .midiStatus',{hasText:'Connected · 1 input · 1 output'}).waitFor()
  return name=>page.locator('label').filter({has:page.locator('[data-help="'+name+'"]')}).locator('select')
}
test('MIDI out: Low Tide sends ordered notes and clock to a fake output, a pause ends every note and Panic sends all notes off',async t=>{
  const {page,click,score}=await studio(t,'Low Tide',fakeMidi)
  const before=await score()
  const select=await connectMidi(page,click)
  await select('MIDI output').selectOption('IAC Driver Bus 1')
  await select('Note routing').selectOption('MIDI only')
  await select('MIDI channels').selectOption('By role')
  await select('Chord bed channel').selectOption('16')
  await click('MIDI clock')
  await click('Play')
  await page.waitForFunction(()=>__midi.sent.filter(m=>(m.data[0]&0xF0)===0x90&&m.data[0]!==0x9F).length>=6&&
    __midi.sent.filter(m=>m.data[0]===0xF8).length>10,undefined,{timeout:30000}).catch(async e=>{
    throw Error(e.message+' '+JSON.stringify(await page.evaluate(()=>__midi.sent.slice(0,12).map(m=>m.data))))})
  const sent=await page.evaluate(()=>__midi.sent)
  const ons=sent.filter(m=>(m.data[0]&0xF0)===0x90)
  // Timestamps follow the audio clock: in order, and sent a short lookahead before they are due.
  assert.ok(ons.every((m,i)=>!i||m.ts>=ons[i-1].ts-1),'note-ons in time order')
  assert.ok(ons.every(m=>m.ts-m.at<400&&m.data[2]>=1&&m.data[2]<=127),JSON.stringify(ons.slice(0,4)))
  assert.ok(ons.some(m=>m.data[0]===0x9F),'the chord bed on channel 16')
  assert.ok(sent.some(m=>m.data[0]===0xFA)&&sent.filter(m=>m.data[0]===0xF8).length>10,'MIDI clock with Start')
  await click('Pause')
  // Every note-on gets its note-off on the same key, timed at or after it.
  await page.waitForFunction(()=>{
    const open=new Map()
    for(const {data:[status,note],ts} of __midi.sent){
      const kind=status&0xF0,key=(status&15)*128+note
      if(kind===0x90)open.set(key,ts)
      else if(kind===0x80){if(!open.has(key)||ts<open.get(key))return false;open.delete(key)}
    }
    return open.size===0&&__midi.sent.some(m=>m.data[0]===0xFC)
  })
  await click('Panic')
  await page.waitForFunction(()=>__midi.sent.filter(m=>(m.data[0]&0xF0)===0xB0&&m.data[1]===123).length===16)
  // MIDI settings are kept in this browser, not in the scene.
  assert.deepEqual(await score(),before)
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('resonance.midi.v1'))).route,'MIDI only')
})
test('MIDI in: a learned knob moves Pace, a held chord records into Music\'s progression, and a chord played into the scene replaces the chord now',async t=>{
  const {page,click,menu,score}=await studio(t,'Low Tide',fakeMidi)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`
  await connectMidi(page,click)
  // Learn: the next knob moves Pace, kept for this keyboard in this browser; a sweep is one Undo step.
  await page.locator('aside details.midiKnobs summary').click()
  await page.getByRole('button',{name:'Learn Pace',exact:true}).click()
  await page.evaluate(()=>__midi.play([0xB0,21,64],performance.now()))
  await page.locator('.midiKnobs .knob',{hasText:'CC 21 · ch 1'}).waitFor()
  assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('resonance.midi.knobs.v1')))['All inputs'],{Pace:{cc:21,channel:0}})
  const slow=(await score()).slowdown??1
  await page.evaluate(()=>{for(const v of [90,110,127])__midi.play([0xB0,21,v],performance.now())})
  await page.waitForFunction(`(${read}.slowdown??1)===.25`)
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  await page.waitForFunction(`(${read}.slowdown??1)===${slow}`)
  // Down and back to the middle: the scene's own speed returns.
  await page.evaluate(()=>__midi.play([0xB0,21,0],performance.now()))
  await page.waitForFunction(`(${read}.slowdown??1)===8`)
  await page.evaluate(()=>__midi.play([0xB0,21,64],performance.now()))
  await page.waitForFunction(`(${read}.slowdown??1)===1`)
  await click('Record chords')
  // A rolled A minor chord, held 300 ms; then an arpeggio, which is left out.
  await page.evaluate(()=>{
    const t=performance.now()
    for(const [i,n] of [57,60,64].entries())__midi.play([0x90,n,90],t+i*10)
    for(const n of [57,60,64])__midi.play([0x80,n,0],t+300)
    for(const [i,n] of [62,65,69].entries()){__midi.play([0x90,n,90],t+400+i*200);__midi.play([0x80,n,0],t+550+i*200)}
  })
  await page.locator('aside .midiChords',{hasText:'Am'}).waitFor()
  assert.equal((await page.locator('aside .midiChords').innerText()).trim(),'Am')
  const length=(await score()).progression.length
  await click('Add to progression')
  await page.waitForFunction(`${read}.progression.length===${length+1}`)
  assert.deepEqual((await score()).voicings[length],{root:9,tones:[0,3,7],label:'m'})
  await click('Music')
  assert.equal(await menu('Chord '+(length+1)).locator('option:checked').innerText(),'Am')
  // Play chords into scene: a C major chord held now becomes the first chord.
  await click('Mix')
  await click('Play chords into scene')
  await page.evaluate(()=>{const t=performance.now();for(const n of [60,64,67])__midi.play([0x90,n,90],t)})
  await page.waitForFunction(`${read}.voicings[0]?.root===0&&${read}.voicings[0].tones.join()==='0,4,7'`)
  await page.evaluate(()=>{for(const n of [60,64,67])__midi.play([0x80,n,0],performance.now())})
  await click('Play chords into scene')
})
// Review 2026-12-22 #6: Keyboard sound is an instrument menu with your sounds and ▶, names a user sound
// by name, and a key played on the (fake) keyboard plays that sound's own design.
test('MIDI keyboard: Keyboard sound lists your sounds by name, and a key plays a user sound',async t=>{
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(15000)
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  await page.addInitScript(fakeMidi)
  await page.goto(server.resolvedUrls.local[0]+'?debug')
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await click('Skip')
  await page.getByRole('combobox',{name:'Preset',exact:true}).selectOption({label:'Low Tide'})
  await designer(page,click)
  await saveSound(page,click,'Key bell')
  const [{id}]=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),userSoundsKey),ref='user:'+id
  // A key on the designer's keyboard starts the audio, as any first sound does.
  await page.locator('.keyStrip button').first().click()
  await played(page,1)
  await click('Use as instrument')
  await click('Only parts set to Inherit')
  const field=await connectMidi(page,click)
  const menu=field('Keyboard sound')
  // The scene's Instrument is named, never shown as its id; your sounds have their own group.
  assert.equal(await menu.locator('option').first().innerText(),'Scene instrument · Key bell')
  assert.equal(await menu.locator('optgroup[label="Your sounds"] option').innerText(),'Key bell')
  await page.getByRole('button',{name:'Listen and choose · Keyboard sound',exact:true}).waitFor()
  // Scene instrument plays the user sound; so does choosing it outright.
  const hand=()=>page.evaluate(()=>window.__resonance.counters().hand)
  await page.evaluate(()=>{__midi.play([0x90,60,100],performance.now());__midi.play([0x80,60,0],performance.now())})
  await page.waitForFunction(()=>window.__resonance.counters().hand.includes('~'))
  await menu.selectOption('Harp')
  await page.evaluate(()=>__midi.play([0x90,62,100],performance.now()))
  await page.waitForFunction(()=>window.__resonance.counters().hand==='Harp')
  await menu.selectOption(ref)
  await page.evaluate(()=>__midi.play([0x90,64,100],performance.now()))
  await page.waitForFunction(()=>window.__resonance.counters().hand.includes('~'))
  assert.ok((await hand()).startsWith('Glass Bell~'),'the design of Key bell, on its base')
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('resonance.midi.v1'))).sound,ref)
})
// Listen to sounds (SOUND-AUDITION): ▶ beside an instrument menu lists its sounds and plays each
// one you move to; heard counts the notes the player scheduled. SOUNDS-OVERVIEW: Every sound in this scene.
const heard=(page,above)=>page.waitForFunction(n=>Number(document.querySelector('.soundList [role=listbox]')?.dataset.heard)>n,above)
const heardNow=async page=>Number(await page.locator('.soundList [role=listbox]').getAttribute('data-heard'))
test('Pad instrument: a rendered pad is chosen in Music, heard with ▶, kept through reload and returned to Pure tones',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  const saved=v=>page.waitForFunction(v=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].padSound===v,v)
  await click('Music')
  assert.equal(await field('Pad instrument').inputValue(),'Pure tones')
  await page.getByRole('button',{name:'Listen and choose · Pad instrument',exact:true}).click()
  const list=page.getByRole('listbox',{name:'Pad instrument',exact:true})
  await list.waitFor()
  await heard(page,0)
  const n=await heardNow(page)
  await page.keyboard.type('soft')
  await heard(page,n)
  await page.keyboard.press('Enter')
  await saved('Soft choir')
  await page.reload()
  await click('Music')
  assert.equal(await field('Pad instrument').inputValue(),'Soft choir')
  await field('Pad instrument').selectOption('Pure tones')
  await saved(undefined)
  assert.ok(!('padSound' in await score()))
})
test('Chord swell, Swell fade and Tuning are chosen in Music, undone and kept through reload',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide'),before=await score()
  const saved=v=>page.waitForFunction(v=>{const s=JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0];return JSON.stringify([s.chordSwell,s.swellFade,s.tuning])===v},JSON.stringify(v))
  await click('Music')
  assert.equal(await field('Swell fade').count(),0)
  await field('Chord swell').selectOption('Deep')
  await field('Swell fade').selectOption('14')
  await field('Tuning').selectOption('432')
  await saved(['Deep',14,432])
  await page.reload()
  await click('Music')
  assert.deepEqual(await Promise.all(['Chord swell','Swell fade','Tuning'].map(n=>field(n).inputValue())),['Deep','14','432'])
  await field('Swell fade').selectOption('8')
  await field('Chord swell').selectOption('Off')
  await field('Tuning').selectOption('440')
  await saved([null,null,null])
  assert.deepEqual(await score(),before)
})
test('Listen to sounds: moving through the list plays each sound, Enter chooses it and Escape keeps the old one',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  await click('Music')
  const before=await score(),listen=page.getByRole('button',{name:'Listen and choose · Instrument',exact:true})
  assert.equal(await listen.getAttribute('aria-haspopup'),'listbox')
  // ▶ opens the list on the current sound and plays it: the chord playing now, rolled.
  await listen.click()
  const list=page.getByRole('listbox',{name:'Instrument',exact:true})
  await list.waitFor()
  assert.equal(await listen.getAttribute('aria-expanded'),'true')
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('role')),'listbox')
  await heard(page,0)
  assert.deepEqual(await list.getByRole('group').evaluateAll(g=>g.map(x=>x.getAttribute('aria-label'))),['Keys & plucked','Mallets & bells','Pads & bass','Original sounds',null])
  assert.match(await list.getByRole('option',{name:/^Felt Piano/}).innerText(),/warm, soft attack/)
  const active=()=>list.evaluate(l=>document.getElementById(l.getAttribute('aria-activedescendant'))?.querySelector('.soundName')?.textContent)
  assert.equal(await active(),'Felt')
  assert.equal(await list.getByRole('option',{selected:true}).locator('.soundName').innerText(),'Felt')
  // Arrow keys move and play; the scene keeps its sound until a choice.
  let n=await heardNow(page)
  await page.keyboard.press('ArrowDown')
  assert.equal(await active(),'Marimba')
  await heard(page,n)
  assert.equal((await score()).sound,before.sound)
  // Typing a name jumps to it and plays it; Enter chooses it and closes the list.
  n=await heardNow(page)
  await page.keyboard.type('vib')
  assert.equal(await active(),'Vibraphone')
  await heard(page,n)
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound==='Vibraphone')
  await list.waitFor({state:'detached'})
  assert.equal(await field('Instrument').inputValue(),'Vibraphone')
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Listen and choose · Instrument')
  // Escape keeps the sound you had; studio shortcuts never see the keys (Z is Zen).
  await page.keyboard.press('Enter')
  await list.waitFor()
  await page.keyboard.press('End')
  await page.keyboard.press('z')
  await page.keyboard.press('Escape')
  await list.waitFor({state:'detached'})
  assert.equal(await page.locator('.workspace.zen').count(),0)
  assert.equal((await score()).sound,'Vibraphone')
  // The mouse: ▶ on a row plays it without choosing; a click on its name chooses it.
  await listen.click()
  await list.waitFor()
  n=await heardNow(page)
  await list.getByRole('option',{name:/^Harp/}).locator('.hear').click()
  await heard(page,n)
  assert.equal(await active(),'Harp')
  assert.equal((await score()).sound,'Vibraphone')
  await list.getByRole('option',{name:/^Celesta/}).locator('.soundName').click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].sound==='Celesta')
  // Second voice lists Off first; it plays nothing, and choosing it turns the second voice off.
  await page.getByRole('button',{name:'Listen and choose · Second voice',exact:true}).click()
  const second=page.getByRole('listbox',{name:'Second voice',exact:true})
  await page.keyboard.press('Home')
  assert.equal(await second.evaluate(l=>document.getElementById(l.getAttribute('aria-activedescendant'))?.querySelector('.soundName')?.textContent),'Off')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].overlay===undefined)
  // The menu beside ▶ still chooses on its own, and Find a tool's Listen to sounds lands on ▶.
  await field('Instrument').selectOption('Harp')
  assert.equal((await score()).sound,'Harp')
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill('audition')
  await search.press('Enter')
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Listen and choose · Instrument')
})
test('Listen to sounds: your sounds are listed and play their own design',async t=>{
  const {page,click,field,score}=await studio(t,'Low Tide')
  await designer(page,click)
  await field('Base sound').selectOption('Glass Bell')
  await turn(page,'Ring time',4)
  await saveSound(page,click,'Night bell')
  const [{id}]=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),userSoundsKey)
  await click('Parts')
  await page.getByRole('button',{name:'Listen and choose · Part instrument',exact:true}).click()
  const list=page.getByRole('listbox',{name:'Part instrument',exact:true})
  await list.waitFor()
  // Inherit says what it plays; your sounds have a group of their own, before Design a sound….
  assert.match(await list.getByRole('option',{name:/^Inherit/}).innerText(),/plays Felt/)
  assert.deepEqual(await list.getByRole('group',{name:'Your sounds'}).getByRole('option').locator('.soundName').allInnerTexts(),['Night bell'])
  const n=await heardNow(page)
  await page.keyboard.type('night')
  await heard(page,n)
  await page.keyboard.press('Enter')
  await page.waitForFunction(ref=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].layers[0].sound===ref,'user:'+id)
  assert.equal((await score()).userSounds[id].name,'Night bell')
  // Design a sound… from the list opens the Sound designer and changes nothing.
  const scene=await score()
  await page.getByRole('button',{name:'Listen and choose · Part instrument',exact:true}).click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.locator('.soundDesigner[open]').waitFor()
  assert.deepEqual(await score(),scene)
})
test('Every sound in this scene: a row per group, part, pen and shape; one menu re-voices a whole voice group',async t=>{
  const {page,click,preset,score}=await studio(t,'Tidal Loom')
  await click('Music')
  const overview=page.locator('.soundsOverview')
  const names=()=>overview.locator('select').evaluateAll(s=>s.map(x=>x.getAttribute('aria-label')))
  // The list loads on first use.
  await overview.locator('select').first().waitFor()
  assert.deepEqual((await names()).filter(n=>n.startsWith('Same sound')),['Same sound for Bass','Same sound for Low','Same sound for Arpeggio','Same sound for High'])
  // One menu sets every voice in the Arpeggio group (Same sound for the whole group); the others keep theirs.
  const before=await score()
  await page.getByRole('combobox',{name:'Same sound for Arpeggio',exact:true}).selectOption('Harp')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].layers.slice(4,13).every(l=>l.sound==='Harp'))
  const after=await score()
  assert.deepEqual(after.layers.slice(0,4).map(l=>l.sound),before.layers.slice(0,4).map(l=>l.sound))
  assert.deepEqual(after.layers.slice(13).map(l=>l.sound),before.layers.slice(13).map(l=>l.sound))
  // A voice inside a group, through its ▶ list: the group shows Mixed, and All inherit clears it.
  await overview.locator('.soundGroup').nth(2).locator('summary').click()
  await page.getByRole('button',{name:'Listen and choose · Sound of Voice 5',exact:true}).click()
  await page.getByRole('listbox',{name:'Sound of Voice 5',exact:true}).waitFor()
  await page.keyboard.type('kal')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].layers[4].sound==='Kalimba')
  assert.equal(await page.getByRole('combobox',{name:'Same sound for Arpeggio',exact:true}).inputValue(),'Mixed')
  await overview.locator('.soundGroup').nth(2).getByRole('button',{name:'All inherit',exact:true}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].layers.slice(4,13).every(l=>l.sound==='Inherit'))
  // A second shape gets its own row (its Instrument).
  await page.getByRole('button',{name:'Duplicate shape',exact:true}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].stack?.length===2)
  const shape=(await score()).stack.find(a=>a.id)
  await click('Music')
  await page.getByRole('combobox',{name:'Sound of '+shape.title,exact:true}).selectOption('Glass Bell')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].stack.find(a=>a.id).content.sound==='Glass Bell')
  assert.equal((await score()).sound,before.sound,'the main Instrument is unchanged')
  // Chosen here, the shape's instrument is its own: the scene's Instrument no longer reaches it.
  assert.deepEqual((await score()).stack.find(a=>a.id).own,['sound'])
  // In Layers the copy is selected: its voices' Inherit plays the shape's own sound.
  await click('Parts')
  await page.getByRole('button',{name:'Listen and choose · Part instrument',exact:true}).click()
  assert.match(await page.getByRole('listbox',{name:'Part instrument',exact:true}).getByRole('option',{name:/^Inherit/}).innerText(),/plays Glass Bell/)
  await page.keyboard.press('Escape')
  // The sustained bass has one home, with its own patches.
  await click('Music')
  assert.equal((await names()).filter(n=>/^Sustained/.test(n)).length,0)
  await page.locator('label').filter({has:page.locator('[data-help="Bass instrument"]')}).locator('select').selectOption('Bowed bass')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].bassSound==='Bowed bass')
  // Repeating groups: a row per group, written as Group part writes it.
  await preset('Sixfold')
  await click('Music')
  assert.deepEqual((await names()).filter(n=>n.startsWith('Sound of')),Array.from({length:6},(_,g)=>'Sound of group '+(g+1)))
  await page.getByRole('combobox',{name:'Sound of group 2',exact:true}).selectOption('Singing Bowl')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].ensemble.groupLayers?.[1]?.sound==='Singing Bowl')
  // Conversation: a row per part.
  await preset('Between the Words')
  await click('Music')
  assert.ok((await names()).includes('Sound of Bowl'))
  await page.getByRole('combobox',{name:'Sound of Voice',exact:true}).selectOption('Celesta')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].conversation.parts?.[0]?.sound==='Celesta')
  // Harmonograph: a row per pen, the bass pen and the bed, each showing and changing that part's real sound.
  await preset('Pendulum Garden')
  await click('Music')
  assert.deepEqual((await names()).filter(n=>n.startsWith('Sound of')),['Sound of Pen 1','Sound of Pen 2','Sound of Pen 3','Sound of Pen 4','Sound of Bass pen','Sound of Bed'])
  assert.equal(await page.getByRole('combobox',{name:'Sound of Pen 1',exact:true}).inputValue(),'Vibraphone')
  assert.equal(await page.getByRole('combobox',{name:'Sound of Bed',exact:true}).inputValue(),'Soft Pad')
  assert.equal(await overview.locator('[data-help="Same sound for the whole group"]').count(),0)
  await page.getByRole('combobox',{name:'Sound of Pen 1',exact:true}).selectOption('Harp')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].harmonograph.parts?.[0]?.sound==='Harp')
  // The pen's own menu agrees.
  await click('Parts')
  await page.getByRole('combobox',{name:'Harmonograph part',exact:true}).selectOption('0')
  assert.equal(await page.getByRole('combobox',{name:'Part instrument',exact:true}).inputValue(),'Harp')
})
test('Every sound in this scene follows the picked shape, changes and solos only that shape, and survives Undo, reload, a backup and a link',async t=>{
  const {page,click,button,menu,score}=await studio(t)
  const read=`JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0]`,halo=`${read}.stack.find(a=>a.id===1)`
  const stored=check=>page.waitForFunction(check,undefined,{polling:50,timeout:5000})
  const home=server.resolvedUrls.local[0]
  await page.goto(home+'?d=14184&v=6')
  await stored(`${read}.name.startsWith('Discovery 14184')`)
  const opened=await score(),shapes=page.locator('.soundShape'),open=()=>shapes.evaluateAll(d=>d.filter(x=>x.open).map(x=>x.querySelector('summary span').textContent))
  // All but one shape's content, and all but Main's voices.
  const besideHalo=s=>({...s,stack:s.stack.map(a=>a.id===1?0:a)}),besideMain=({layers,...s})=>s
  await click('Music')
  await page.locator('.soundShape[open]',{hasText:'Main'}).waitFor()
  assert.deepEqual(await open(),['Main'])
  // Halo picked: its groups are listed, with its own Instrument.
  await page.locator('[data-layer="1"] .layerName').click()
  await page.locator('.soundShape[open]',{hasText:'Halo'}).waitFor()
  assert.deepEqual(await open(),['Halo'])
  await menu('Sound of group 1 in Halo').selectOption('Kalimba')
  await stored(`${halo}.content.ensemble.groupLayers[0].sound==='Kalimba'`)
  const first=await score()
  assert.deepEqual(besideHalo(first),besideHalo(opened),'only Halo changed')
  // Main from the same place, without picking it: only its voices change.
  await shapes.filter({hasText:'Main'}).locator('summary').first().click()
  await menu('Same sound for Bass in Main').selectOption('Harp')
  await stored(`${read}.layers[0].sound==='Harp'`)
  const both=await score()
  assert.deepEqual(besideMain(both),besideMain(first),'only Main changed')
  assert.deepEqual(both.layers.slice(1),opened.layers.slice(1))
  // S plays one part of the running scene: Halo's second group, then nothing else strikes.
  await button('Solo Group 2 in Halo').click()
  await stored(`${halo}.content.ensemble.soloGroup===1`)
  const alone=shapeStrikes(await score())
  assert.ok(alone.length&&alone.every(h=>h.id===1),alone.length+' strikes')
  await shapes.filter({hasText:'solo · '}).waitFor()
  await button('Undo').click()
  await stored(`${halo}.content.ensemble.soloGroup===undefined`)
  assert.deepEqual(await score(),both)
  // A muted, locked shape: its menus are off, and S unmutes it.
  await button('Mute Halo').click();await button('Lock Halo').click()
  assert.ok(await menu('Sound of group 1 in Halo').isDisabled())
  await button('Solo Group 1 in Halo').click()
  await stored(`${halo}.content.ensemble.soloGroup===0&&!${halo}.mute&&${halo}.lock`)
  for(let i=0;i<3;i++)await button('Undo').click()
  await stored(`!${halo}.lock&&!${halo}.mute`)
  assert.deepEqual(await score(),both)
  await button('Undo').click();await stored(`${read}.layers[0].sound!=='Harp'`)
  await button('Redo').click();await stored(`${read}.layers[0].sound==='Harp'`)
  await page.reload()
  await click('Music')
  await page.waitForFunction(()=>document.querySelector('[aria-label="Same sound for Bass in Main"]')?.value==='Harp')
  await shapes.filter({hasText:'Halo'}).locator('summary').first().click()
  assert.equal(await menu('Sound of group 1 in Halo').inputValue(),'Kalimba')
  assert.deepEqual(await score(),both)
  const other=await browser.newPage()
  t.after(()=>other.close())
  await other.goto(urlFor({kind:'scene',scene:both},home))
  await other.waitForFunction(()=>JSON.parse(localStorage.getItem('resonance.library.v1.last')??'[{}]')[0].name?.startsWith('Discovery 14184'))
  assert.deepEqual({...await last(other),volume:both.volume},both)
  await page.locator('.library summary').click()
  const download=page.waitForEvent('download')
  await click('Export backup')
  const file=await (await download).path()
  await page.evaluate(()=>localStorage.clear())
  await page.reload();await click('Skip')
  await page.locator('.library summary').click()
  await page.locator('input[type=file]').setInputFiles(file)
  await stored(`${read}.layers[0].sound==='Harp'`)
  assert.deepEqual(await score(),both)
})
// Code split (src/lazy.ts, src/parts.tsx): rarely used panels load on first use. Each opens and draws
// its own controls, with no placeholder or load failure left behind.
test('panels that load on first use open and render: Sound designer, Harmony walk, MIDI, New scene, Night, Recorder, Library, Shuffle options',async t=>{
  const {page,click,button}=await studio(t,'Low Tide')
  const settled=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-loading]'))
    assert.equal(await page.locator('.lazyFailed').count(),0,'a part failed to load')
  }
  await click('Music')
  await page.locator('summary').filter({hasText:'Sound designer'}).click()
  await page.locator('.soundDesigner [data-help="Your sounds"]').waitFor()
  await page.locator('summary').filter({hasText:'Harmony walk'}).click()
  await page.locator('details[open]:not(.fold)').filter({has:page.locator('summary',{hasText:'Harmony walk'})}).locator('button').first().waitFor()
  await click('Mix')
  await button('Connect MIDI').waitFor()
  await settled()
  await page.locator('[data-tool="Record"]').click()
  await page.locator('.recorder .panel').getByText('Studio capture').waitFor()
  await button('Close recorder').click()
  await click('Night mode')
  await page.getByRole('dialog',{name:'Night mode'}).getByRole('button',{name:'Wind down',exact:true}).waitFor()
  await click('Night mode')
  await button('Shuffle options').click()
  await page.locator('.shufflePanel').getByRole('button',{name:'Shuffle now'}).waitFor()
  await button('Shuffle options').click()
  await page.locator('.library summary').filter({hasText:/^Library \(\d+\)$/}).waitFor()
  await button('New scene').click()
  await page.locator('aside .maker').first().waitFor()
  await settled()
  await page.locator('aside').getByRole('button',{name:'Cancel',exact:true}).click()
  await page.locator('aside .maker').first().waitFor({state:'detached'})
})
// The first use of a part that has not arrived yet (a slow network): its module is held back here
// until released, with no timers. Shuffle says Loading… and runs once, after it arrives; Find a
// tool waits for the panel to draw, shows no wrong note meanwhile, then focuses its control.
test('a first click waits for its part: Shuffle says Loading… once, and Find a tool focuses inside a panel still loading',async t=>{
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(15000)
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  const gates={}
  for(const path of ['/src/engine/shuffle.ts','/src/components/SoundDesigner.tsx']){
    let open
    const gate=new Promise(done=>open=done)
    gates[path]=open
    await page.route(url=>url.pathname===path,async route=>{await gate;await route.continue()})
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  const status=page.locator('section>[role=status]')
  const before=await page.locator('h1').innerText()
  await page.getByRole('button',{name:'Shuffle',exact:true}).click()
  await status.filter({hasText:/^Loading…$/}).waitFor()
  // A second press while it waits adds nothing: one scene opens, so Back leads to the first.
  await page.getByRole('button',{name:'Shuffle',exact:true}).click()
  gates['/src/engine/shuffle.ts']()
  await status.filter({hasText:/^Loaded /}).waitFor()
  assert.notEqual(await page.locator('h1').innerText(),before)
  await page.getByRole('button',{name:'Back to previous scene'}).click()
  await page.locator('h1').filter({hasText:before}).waitFor()
  assert.equal(await page.getByRole('button',{name:'Back to previous scene'}).isDisabled(),true)
  // Find a tool → Your sounds, inside the Sound designer, whose module is still held.
  const finder=page.getByRole('searchbox',{name:'Find a tool'})
  await finder.fill('Your sounds')
  await page.locator('.finder .results button').filter({hasText:/^Your sounds/}).first().waitFor()
  await finder.press('Enter')
  await page.locator('aside [data-loading]').filter({hasText:'Sound designer'}).waitFor()
  assert.equal(await page.locator('.finderTip').count(),0,'no note while the panel loads')
  gates['/src/components/SoundDesigner.tsx']()
  await page.waitForFunction(()=>!!document.activeElement?.closest('label')?.querySelector('[data-help="Your sounds"]'))
  assert.equal(await page.locator('.finderTip').count(),0,'no prerequisite note once it has drawn')
  assert.equal(await page.locator('details.soundDesigner').getAttribute('open'),'')
})
// A studio whose parts (src/parts.tsx) named in paths are held back until released, with no timers:
// release[path]() lets one through.
async function heldStudio(t,paths){
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(15000)
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])})
  await stress(page)
  const release={}
  for(const path of paths){
    let open
    const gate=new Promise(done=>open=done)
    release[path]=open
    await page.route(url=>url.pathname===path,async route=>{await gate;await route.continue()})
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  // A released part as the app sees it: arrived, and drawn a couple of frames since.
  const arrived=path=>page.evaluate(path=>import(path).then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))),path)
  // Every part arrived (lazy.ts preload, once none is held) and a few frames drawn: anything waiting on a part has run.
  const idle=()=>page.evaluate(async()=>{
    await (await import('/src/lazy.ts')).preload()
    for(let i=0;i<3;i++)await new Promise(done=>requestAnimationFrame(done))
  })
  return {page,release,arrived,idle,button:name=>page.getByRole('button',{name,exact:true})}
}
// Find a tool, with the shape properties' module (ArtEditor.tsx) still on its way: it shows the
// placeholder, then focuses Fit to stage once it arrives. It never ends with no control and no note.
// A newer search wins: one still waiting for its panel never takes focus or shows a note after it.
test('Find a tool waits for a panel still loading, then focuses its control, unless a newer search came first',async t=>{
  const {page,release,idle,button}=await heldStudio(t,['/src/components/ArtEditor.tsx','/src/components/SoundDesigner.tsx'])
  const finder=page.getByRole('searchbox',{name:'Find a tool'})
  async function find(name){
    await finder.fill(name)
    await page.locator('.finder .results button').filter({hasText:new RegExp('^'+name)}).first().waitFor()
    await finder.press('Enter')
  }
  // With both side panels hidden, as on CI.
  for(const name of ['Scene panel','Editor panel'])await page.locator('.panelToggle[data-tool="'+name+'"]').click()
  await page.locator('aside').waitFor({state:'hidden'})
  await find('Fit to stage')
  await page.locator('aside [data-loading]').filter({hasText:'Shape'}).waitFor()
  assert.equal(await page.locator('.finderTip').count(),0,'no note while the panel loads')
  release['/src/components/ArtEditor.tsx']()
  await button('Fit to stage').and(page.locator(':focus')).waitFor()
  assert.equal(await page.locator('.finderTip').count(),0,'no note once it has drawn')
  // Your sounds waits for the Sound designer; Pace, searched meanwhile, takes focus and keeps it.
  await find('Your sounds')
  await page.locator('aside [data-loading]').filter({hasText:'Sound designer'}).waitFor()
  await find('Pace')
  const pace=page.locator('[role=slider][aria-label="Pace"]:focus')
  await pace.waitFor()
  release['/src/components/SoundDesigner.tsx']()
  await idle()
  assert.equal(await pace.count(),1,'focus stays on Pace')
  assert.equal(await page.locator('.finderTip').count(),0,'no note for the older search')
})
// Find a tool's index and the tips load just after the studio draws. Enter pressed before the index is here
// opens the first result once it arrives; a ? hovered before the tips are here explains itself once they are.
test('Enter in Find a tool and a hovered ? work before their parts arrive',async t=>{
  const {page,release}=await heldStudio(t,['/src/components/ToolFinder.tsx','/src/components/Help.tsx'])
  const finder=page.getByRole('searchbox',{name:'Find a tool'})
  await finder.fill('Pace')
  await page.locator('.finder .results p').filter({hasText:/^Loading…$/}).waitFor()
  await finder.press('Enter')
  release['/src/components/ToolFinder.tsx']()
  await page.locator('[role=slider][aria-label="Pace"]:focus').waitFor()
  // Focus leaves Pace, so only the hovered ? can explain itself.
  await page.evaluate(()=>document.activeElement.blur())
  const hint=page.locator('aside .hint').first()
  await hint.hover()
  release['/src/components/Help.tsx']()
  await page.getByRole('tooltip').waitFor()
  assert.equal(await hint.evaluate(h=>{const t=document.querySelector('[role=tooltip]').getBoundingClientRect(),r=h.getBoundingClientRect()
    return Math.abs(t.top-(r.bottom+9))<2||Math.abs(t.top-(r.top-110))<2}),true,'the tip is the hovered ? own')
})
// A double press while a panel loads opens it once and keeps it open; New scene pressed twice, or
// pressed again after Escape, makes one scene; Escape on New scene's own placeholder cancels it.
test('a double press while a panel loads opens it once, and New scene makes one scene',async t=>{
  const {page,release,arrived,button}=await heldStudio(t,['/src/engine/shuffle.ts','/src/components/Night.tsx','/src/engine/create.ts','/src/components/Maker.tsx'])
  const options=page.locator('.shufflePanel')
  await button('Shuffle options').click({clickCount:2})
  await options.locator('[data-loading]').waitFor()
  release['/src/engine/shuffle.ts']()
  await page.getByRole('dialog',{name:'Shuffle options'}).waitFor()
  assert.equal(await button('Shuffle options').getAttribute('aria-expanded'),'true')
  await page.keyboard.press('Escape')
  await options.waitFor({state:'detached'})
  const night=page.getByRole('dialog',{name:'Night mode'})
  await button('Night mode').click({clickCount:2})
  await night.locator('[data-loading]').waitFor()
  release['/src/components/Night.tsx']()
  await night.getByRole('button',{name:'Screen saver',exact:true}).waitFor()
  await page.keyboard.press('Escape')
  await night.waitFor({state:'detached'})
  // New scene: a double press, Escape, then a press again, all while its engine loads.
  const name=await page.locator('h1').innerText()
  const status=page.locator('section>[role=status]')
  await button('New scene').click({clickCount:2})
  await page.keyboard.press('Escape')
  await status.filter({hasText:/^New scene cancelled$/}).waitFor()
  await button('New scene').click()
  release['/src/engine/create.ts']()
  await arrived('/src/engine/create.ts')
  await page.locator('aside [data-loading]').filter({hasText:'New scene'}).waitFor()
  await page.locator('h1').filter({hasNotText:name}).waitFor()
  // Escape on the placeholder cancels New scene: the scene before returns, with nothing more behind it.
  await page.keyboard.press('Escape')
  await page.locator('h1').filter({hasText:name}).waitFor()
  assert.equal(await button('Back to previous scene').isDisabled(),true,'one scene was made')
  release['/src/components/Maker.tsx']()
  await arrived('/src/components/Maker.tsx')
  assert.equal(await page.locator('aside .maker').count(),0)
})
// Jump to a section whose part is still loading (MIDI, in Mix): it scrolls there once the part has drawn.
test('Jump to a section still loading scrolls to it once it has drawn',async t=>{
  const {page,release,button}=await heldStudio(t,['/src/components/Midi.tsx'])
  await button('Mix').click()
  await page.locator('aside [data-loading]').filter({hasText:'MIDI'}).waitFor()
  await button('Jump to MIDI').click()
  release['/src/components/Midi.tsx']()
  await page.waitForFunction(()=>{
    const el=document.querySelector('aside [data-section="MIDI"]'),box=el?.closest('.inspector')
    if(!el)return false
    const top=el.getBoundingClientRect().top-box.getBoundingClientRect().top
    return Math.abs(top-8)<3||top>0&&top<box.clientHeight&&box.scrollTop+box.clientHeight>=box.scrollHeight-2
  })
})
// Escape closes the surface on top even while it is still loading, and it stays closed when its part arrives.
test('Escape closes Shuffle options, Night mode and New scene while their parts are still loading',async t=>{
  const {page,release,arrived,button}=await heldStudio(t,['/src/engine/shuffle.ts','/src/components/ShufflePanel.tsx','/src/components/Night.tsx','/src/engine/create.ts'])
  const options=page.locator('.shufflePanel')
  // Shuffle options, waiting for Shuffle's engine.
  await button('Shuffle options').click()
  await options.locator('[data-loading]').waitFor()
  await page.keyboard.press('Escape')
  await options.waitFor({state:'detached'})
  assert.equal(await button('Shuffle options').getAttribute('aria-expanded'),'false')
  // A press outside closes it too.
  await button('Shuffle options').click()
  await options.locator('[data-loading]').waitFor()
  await page.locator('section canvas').first().click({position:{x:5,y:5}})
  await options.waitFor({state:'detached'})
  release['/src/engine/shuffle.ts']()
  await arrived('/src/engine/shuffle.ts')
  assert.equal(await options.count(),0,'Shuffle options stays closed when its engine arrives')
  // Then waiting for the panel itself.
  await button('Shuffle options').click()
  await options.locator('[data-loading]').waitFor()
  await page.keyboard.press('Escape')
  await options.waitFor({state:'detached'})
  release['/src/components/ShufflePanel.tsx']()
  await arrived('/src/components/ShufflePanel.tsx')
  assert.equal(await options.count(),0)
  await button('Shuffle options').click()
  await page.getByRole('dialog',{name:'Shuffle options'}).waitFor()
  await page.keyboard.press('Escape')
  await options.waitFor({state:'detached'})
  // Night mode's sheet.
  const night=page.getByRole('dialog',{name:'Night mode'})
  await button('Night mode').click()
  await night.locator('[data-loading]').waitFor()
  await page.keyboard.press('Escape')
  await night.waitFor({state:'detached'})
  assert.equal(await button('Night mode').getAttribute('aria-expanded'),'false')
  release['/src/components/Night.tsx']()
  await arrived('/src/components/Night.tsx')
  assert.equal(await night.count(),0,'Night mode stays closed when it arrives')
  // New scene, waiting for its engine: Escape cancels it, and no scene is made when the engine arrives.
  const name=await page.locator('h1').innerText()
  const status=page.locator('section>[role=status]')
  await button('New scene').click()
  await status.filter({hasText:/^Loading…$/}).waitFor()
  await page.keyboard.press('Escape')
  await status.filter({hasText:/^New scene cancelled$/}).waitFor()
  release['/src/engine/create.ts']()
  await arrived('/src/engine/create.ts')
  assert.equal(await page.locator('aside .maker').count(),0,'New scene stays closed when its engine arrives')
  assert.equal(await page.locator('h1').innerText(),name,'no scene was made')
  assert.equal(await button('Back to previous scene').isDisabled(),true)
})
// Offline (scripts/sw.js): the built app, once loaded, reopens with no network, and the parts that load
// on first use come from the service worker's cache. Only a production build registers the worker.
test('the built studio reopens offline, and its first-use panels and Shuffle still load',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'resonance-offline-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  // The dev server set NODE_ENV to development for this process; a production build needs it back.
  const env=process.env.NODE_ENV
  process.env.NODE_ENV='production'
  try{await build({logLevel:'silent',mode:'production',build:{outDir:dir,emptyOutDir:true}})}
  finally{if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env}
  const site=await preview({logLevel:'silent',build:{outDir:dir},preview:{host:'127.0.0.1',port:0,strictPort:false}})
  let closed=false
  t.after(async()=>{if(!closed)await new Promise(done=>site.httpServer.close(()=>done()))})
  const context=await browser.newContext({viewport:{width:1440,height:940}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(15000)
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])})
  await page.goto(site.resolvedUrls.local[0])
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller)
  // Every file the worker lists is in its cache before it takes control.
  const cached=await page.evaluate(async()=>{const keys=await caches.keys();const c=await caches.open(keys.find(k=>k.startsWith('resonance-')));return (await c.keys()).length})
  assert.ok(cached>10,'the worker cached the split studio ('+cached+' files)')
  // No server at all now: everything must come from the cache.
  await new Promise(done=>site.httpServer.close(()=>done()));closed=true
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  await page.locator('footer .play').waitFor()
  const before=await page.locator('h1').innerText()
  await page.getByRole('button',{name:'Shuffle',exact:true}).click()
  await page.waitForFunction(name=>document.querySelector('h1')?.textContent!==name,before)
  await page.locator('nav').getByRole('button',{name:'Music',exact:true}).click()
  await page.locator('summary').filter({hasText:'Sound designer'}).waitFor()
  await page.getByRole('button',{name:'Night mode',exact:true}).click()
  await page.getByRole('dialog',{name:'Night mode'}).getByRole('button',{name:'Wind down',exact:true}).waitFor()
  assert.equal(await page.locator('.lazyFailed').count(),0)
})
// Pieces (docs/FEATURES.md, PIECES-ARRANGEMENT): the fifth arrangement keeps the others.
test('Classical piano: a group of the main menu opens a finished scene that plays, tells its story, keeps a short address and reopens from it',async t=>{
  const {page,button,click,menu,score}=await studio(t,'Still Water'),group=menu('Preset').locator('optgroup[label="Classical piano"]')
  await group.waitFor({state:'attached'})
  assert.deepEqual(await group.locator('option').evaluateAll(o=>[o.length,o[0].textContent,o.at(-1).textContent]),[16,'Bach · Prelude in C, BWV 846','Satie · Gnossienne No. 1'])
  const opened=name=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('resonance.library.v1.last'))?.[0].name===n,name)
  for(const [label,name,slug,notes] of [['Beethoven · Moonlight Sonata: first movement','Moonlight Sonata: first movement','moonlight-sonata-first-movement',1144],['Satie · Gnossienne No. 1','Gnossienne No. 1','gnossienne-no-1',822]]){
    await menu('Preset').selectOption({label})
    await opened(name)
    assert.equal(await page.locator('.heading h1').innerText(),name)
    assert.equal((await score()).piece.file.notes.length,notes)
    // The address names the scene; it does not carry its notes.
    await page.waitForFunction(p=>location.search==='?p='+p&&!location.hash,slug)
  }
  await click('Play')
  await button('Pause').waitFor()
  await click('Pause')
  assert.match(await page.locator('body').innerText(),/no bar lines at all/,'its story stands by the name')
  // Someone else's browser: the address alone opens it.
  await page.evaluate(()=>localStorage.clear())
  await page.goto('about:blank')
  await page.goto(server.resolvedUrls.local[0]+'?p=gnossienne-no-1')
  await opened('Gnossienne No. 1')
})
test('Pieces: choose it, play, see the Lake draw, and it survives a reload',async t=>{
  const {page,click,button,score}=await studio(t,'Still Water')
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  await page.evaluate(()=>{
    window.skew=0
    window.AudioContext=class extends AudioContext{get currentTime(){return super.currentTime+window.skew}}
  })
  const voices=(await score()).layers
  await click('Pieces')
  await stored(()=>!!JSON.parse(localStorage.getItem('resonance.library.v1.last'))[0].piece)
  const s=await score()
  assert.deepEqual(s.piece,{...pieceDefaults})
  // The first time, the piece brings its key, tempo and chords.
  assert.deepEqual([s.root,s.scale,s.bpm,s.progression.length],[7,'Minor',46,8])
  assert.deepEqual(s.layers,voices,'its individual voices are kept')
  assert.equal(await button('Pieces').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Choose Wheel').getAttribute('aria-pressed'),'true')
  assert.equal(await button('Individual voices').getAttribute('aria-pressed'),'false')
  const stat=label=>page.evaluate(label=>[...document.querySelectorAll('small')].find(x=>x.textContent===label)?.previousElementSibling?.textContent??'',label)
  await page.waitForFunction(()=>[...document.querySelectorAll('small')].find(x=>x.textContent==='Variation')?.previousElementSibling?.textContent==='Ground')
  assert.match(await stat('Next ground'),/^00:4\d$/)
  // Bright pixels of the stage: the moon and the notes to come at first, then the lights as they land.
  const lit=()=>{
    const c=document.querySelector('canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>330)n++
    return n
  }
  const litAbove=n=>page.waitForFunction(`(${lit})()>${n}`,undefined,{timeout:5000})
  await litAbove(0)
  const start=await page.evaluate(lit)
  await click('Play')
  await button('Pause').waitFor()
  await page.evaluate(()=>{window.skew+=30})
  await page.waitForFunction(()=>(document.querySelector('.stats')?.textContent??'').includes('00:1'),undefined,{timeout:5000})
  await litAbove(start+40)
  // Past a whole ground the header counts the first variation.
  await page.evaluate(()=>{window.skew+=15})
  await page.waitForFunction(()=>[...document.querySelectorAll('small')].find(x=>x.textContent==='Variation')?.previousElementSibling?.textContent==='1')
  await click('Pause')
  await page.reload()
  await page.waitForFunction(()=>[...document.querySelectorAll('button[aria-pressed=true]')].some(x=>x.textContent.trim().startsWith('Pieces')||x.getAttribute('aria-label')==='Pieces'))
  assert.ok((await score()).piece)
  // Back to Individual voices: the voices as they were, the piece kept for later.
  await click('Individual voices')
  const away=await score()
  assert.equal(away.piece,undefined)
  assert.deepEqual(away.savedPiece,s.piece)
  assert.deepEqual(away.layers,voices)
  // A Harmonograph and a piece keep each other too.
  await click('Harmonograph')
  await click('Pieces')
  const both=await score()
  assert.deepEqual(both.piece,s.piece)
  assert.ok(both.savedHarmonograph&&!both.harmonograph)
})
// Pieces controls (docs/FEATURES.md, PIECES-RHYTHM, -SOUND, -PARTS and -VIEW), a MIDI file and a keyboard.
test('Pieces: its controls change the music and the drawing, a MIDI file opens, and the keyboard draws live',async t=>{
  const {page,click,score,field}=await studio(t,'Ground in G Minor',fakeMidi)
  // Every audio source made: a key that sounds here makes some.
  await page.evaluate(()=>{
    window.made=0
    window.AudioContext=class extends AudioContext{
      createBufferSource(){window.made++;return super.createBufferSource()}
      createOscillator(){window.made++;return super.createOscillator()}
    }
  })
  const read='JSON.parse(localStorage.getItem("resonance.library.v1.last"))[0]'
  const stored=check=>page.waitForFunction(check,undefined,{timeout:5000})
  // Rhythm: the variations, then another piece (its key, tempo and chords come with it).
  await page.locator('label').filter({has:page.locator('[data-help="Variation voices"]')}).locator('input').fill('2')
  await stored(`${read}.piece.voices===2`)
  await field('Variation rhythm').selectOption('Fives')
  await click('New variations')
  await stored(`${read}.piece.rhythm==='Fives'&&${read}.piece.seed===2`)
  await field('Rounds').selectOption('Grow and return')
  await stored(`${read}.piece.rounds==='Grow and return'`)
  await field('Rounds').selectOption('Voices take turns')
  await stored(`${read}.piece.rounds===undefined`)
  await field('Piece').selectOption('broken-chords-c')
  await stored(`${read}.piece.work==='broken-chords-c'&&${read}.root===0&&${read}.bpm===40`)
  // A public-domain score plays as written: it loads when chosen and is kept in the scene.
  await field('Piece').selectOption('score:gymnopedie-1')
  await stored(`${read}.piece.work==='file'&&${read}.piece.fileName==='Gymnopédie No. 1'&&${read}.piece.path==='Play'&&${read}.bpm===60`)
  // Its key from the file's key signature (two sharps, marked minor), its chords read a bar at a time.
  assert.deepEqual(await page.evaluate(`[${read}.root,${read}.scale,${read}.progression.length]`),[11,'Minor',46])
  await page.getByText('from the Mutopia Project edition typeset by Evin Robertson (public domain)',{exact:false}).waitFor()
  await field('Piece').selectOption('broken-chords-c')
  await stored(`${read}.piece.work==='broken-chords-c'&&${read}.piece.path===undefined&&${read}.pad===14`)
  await field('Piece path').selectOption('Perform')
  await stored(`${read}.piece.path==='Perform'`)
  // A MIDI file from this device: it plays as written and brings no chords.
  const {writeSmf}=await import('../src/engine/smf.ts')
  const bytes=writeSmf([[0,960,48,70,1],[960,960,43,64,1],[0,240,72,90,2],[240,240,74,80,2],[480,1440,76,84,2]],{bpm:72,meter:[3,4]})
  await page.locator('aside input[type=file]').setInputFiles({name:'Test.mid',mimeType:'audio/midi',buffer:Buffer.from(bytes)})
  await stored(`${read}.piece.work==='file'&&${read}.piece.fileName==='Test.mid'&&${read}.bpm===72`)
  const opened=await score()
  assert.equal(opened.piece.file.notes.length,5)
  assert.equal(opened.piece.path,'Perform','Perform stays')
  // Its chords are read a bar at a time; the sustained bass and pad rest under it.
  assert.ok(opened.progression.length>=1&&opened.piece.file.chords.length===opened.progression.length)
  assert.deepEqual([opened.bass,opened.pad],[0,0])
  await page.locator('aside input[type=file]').setInputFiles({name:'notes.mid',mimeType:'audio/midi',buffer:Buffer.from('not a midi file at all')})
  await page.getByRole('alert').filter({hasText:'This is not a MIDI file (.mid).'}).waitFor()
  // Music.
  await click('Music')
  await click('Accompaniment')
  await stored(`${read}.piece.accompany===false`)
  await field('Pedal').selectOption('Off')
  await click('Phrasing')
  await stored(`${read}.piece.pedal==='Off'&&${read}.piece.phrasing==='Breathing'`)
  await click('Phrasing')
  await field('Pedal').selectOption('Follow the harmony')
  await stored(`${read}.piece.pedal==='Harmony'&&${read}.piece.phrasing===undefined`)
  await field('Variation register').selectOption('High · G4 to A6')
  await stored(`${read}.piece.low===67&&${read}.piece.high===93`)
  // Parts: the part menu, solo and reset.
  await click('Parts')
  await page.getByRole('combobox',{name:'Piece part',exact:true}).selectOption('3')
  await click('Solo')
  await stored(`${read}.piece.soloPart===3`)
  await page.getByRole('combobox',{name:'Part instrument',exact:true}).selectOption('Harp')
  await stored(`${read}.piece.parts[3].sound==='Harp'`)
  await click('Clear solos')
  await click('Reset piece part')
  await stored(`${read}.piece.parts[3].sound==='Grand Piano'&&${read}.piece.soloPart===undefined`)
  // Visuals: drawing only.
  await click('Visuals')
  await field('Piece view').selectOption('Timeline')
  await page.locator('label').filter({has:page.locator('[data-help="Rings shown"]')}).locator('input').fill('9')
  await stored(`${read}.piece.view==='Timeline'&&${read}.piece.rings===9`)
  for(const view of ['Plate','Seeds']){await field('Piece view').selectOption(view);await stored(`${read}.piece.view==='${view}'`)}
  await field('Piece view').selectOption('Score wheel')
  await stored(`${read}.piece.view===undefined`)
  // A keyboard: each key held draws a pale arc that grows until it is let go (counted here, not the
  // flash of its strike, which a slow machine can miss), and sounds here unless Your playing is Silent.
  const white=()=>{
    const c=document.querySelector('canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<d.length;i+=4)if(d[i]>135&&d[i+1]>135&&d[i+2]>125)n++
    return n
  }
  await connectMidi(page,click)
  const drawn=before=>page.waitForFunction(`(${white})()>${before+150}`,undefined,{timeout:15000})
  let before=await page.evaluate(white)
  const made=await page.evaluate(()=>window.made)
  await page.evaluate(()=>{__midi.play([0x90,60,100],performance.now());__midi.play([0x90,64,90],performance.now())})
  await drawn(before)
  await page.waitForFunction(n=>window.made>n,made)
  await page.evaluate(()=>{__midi.play([0x80,60,0],performance.now());__midi.play([0x80,64,0],performance.now())})
  await click('Music')
  await field('Your playing').selectOption('Silent')
  await stored(`${read}.piece.hands==='Silent'`)
  before=await page.evaluate(white)
  const quiet=await page.evaluate(()=>window.made)
  await page.evaluate(()=>__midi.play([0x90,67,100],performance.now()))
  await drawn(before)
  assert.equal(await page.evaluate(()=>window.made),quiet,'a silent key makes no sound here')
  await page.evaluate(()=>__midi.play([0x80,67,0],performance.now()))
  // Plain words find the controls.
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  for(const [word,name] of [['passacaglia','Piece'],['pianoteq','Your playing'],['sustain pedal','Pedal'],['rubato','Phrasing'],['midi file','Open MIDI file'],['tree rings','Piece view'],['as written','Piece path']]){
    await search.fill(word)
    const found=await page.locator('.results button').evaluateAll(list=>list.map(b=>b.firstChild?.textContent?.trim()))
    assert.equal(found[0],name,'"'+word+'" finds '+found.join(', '))
  }
})
// A performance (docs/FEATURES.md, PIECES-RECORD and Name held chords), played on the fake keyboard.
test('Pieces: a recorded performance becomes the piece in one Undo step, exports as a MIDI file, and held chords are named',async t=>{
  const {page,button,click,score,field}=await studio(t,'Ground in G Minor',()=>{
    window.wrote=new Set()
    const fill=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(text,...at){window.wrote.add(text);return fill.call(this,text,...at)}
  })
  await page.evaluate(fakeMidi)
  const play=(...list)=>page.evaluate(list=>{for(const m of list)__midi.play(m,performance.now())},list)
  await field('Piece path').selectOption('Perform')
  await connectMidi(page,click)
  await click('Rhythm')
  const before=await score()
  for(const name of ['Keep as piece','Export MIDI file'])assert.ok(await button(name).isDisabled(),name)
  await findNote(page,'Keep as piece','Record what you play first.')
  // An empty take changes nothing.
  await click('Record what I play');await click('Stop recording')
  await page.locator('aside').getByText('nothing was recorded',{exact:false}).waitFor()
  assert.ok(await button('Keep as piece').isDisabled())
  assert.deepEqual(await score(),before)
  // It goes on while another editor is open; the chord held is named on the stage.
  await click('Record what I play')
  await click('Visuals')
  assert.equal(await button('Name held chords').getAttribute('aria-pressed'),'true')
  await play(...[53,57,60,62].map(n=>[0x90,n,90]))
  await page.waitForFunction(()=>window.wrote.has('Dm7/F'))
  await play(...[53,57,60,62].map(n=>[0x80,n,0]),[0x90,72,60])
  await click('Rhythm')
  await page.locator('aside').getByText('5 notes',{exact:false}).waitFor()
  await click('Stop recording')
  await click('Keep as piece')
  const kept=await score()
  assert.deepEqual([kept.piece.work,kept.piece.path,kept.piece.fileName],['file','Play','My playing 1'])
  assert.deepEqual(kept.piece.file.notes.map(n=>n[2]).sort(),[53,57,60,62,72])
  const [file]=await Promise.all([page.waitForEvent('download'),click('Export MIDI file')])
  assert.match(file.suggestedFilename(),/^Resonance-My-playing-1-.*\.mid$/)
  const {readSmf}=await import('../src/engine/smf.ts')
  assert.deepEqual(readSmf(new Uint8Array(readFileSync(await file.path()))).notes,kept.piece.file.notes)
  // One Undo brings the ground back, and the take is still there.
  await click('Undo')
  assert.deepEqual(await score(),before)
  assert.ok(await button('Keep as piece').isEnabled())
  // A kept take is still in the Piece menu after another piece is chosen.
  await click('Keep as piece')
  await field('Piece').selectOption('broken-chords-c')
  await field('Piece').selectOption('file')
  assert.deepEqual((await score()).piece.file,kept.piece.file)
})
// The guide in a piece names the controls it has (Guide.tsx, piece).
test('every guide step speaks of a piece\'s own controls',async t=>{
  const {page,click}=await studio(t,'Ground in G Minor')
  const find=c=>/^[A-Z0-9]/.test(c)?page.getByRole('button',{name:c,exact:true}):page.locator(c)
  const guide=page.locator('.guide')
  const plan={
    3:['Parts','[data-help="Piece part"]','Solo','Mute'],
    4:['Visuals','[data-help="Piece view"]','[data-help="Rings shown"]'],
    5:['Rhythm','[data-help="Variation voices"]','[data-help="Variation rhythm"]'],
    6:['Rhythm','[data-help="Piece path"]'],
    8:['Music','[data-help="Pedal"]','[data-help="Variation register"]','[data-help="Your playing"]'],
    9:['Parts','[data-help="Piece part"]']}
  await click('Guide')
  for(let i=0;i<17;i++){
    await guide.filter({hasText:'Studio guide　'+(i+1)+' / 17'}).waitFor()
    const [tab,...controls]=plan[i]??[]
    if(tab){
      await page.locator('nav[aria-label="Editing tools"] button[aria-pressed="true"]',{hasText:tab}).first().waitFor()
      for(const c of controls)try{await find(c).first().waitFor()}catch{assert.fail('Guide step '+(i+1)+' does not show '+c)}
    }
    const text=await guide.innerText()
    assert.doesNotMatch(text,/Choose a numbered voice|Points per turn|Choose a group and press Solo|Bass pen/,'step '+(i+1)+' speaks of voices, groups or pens')
    await click(i===16?'Finish':'Continue')
  }
  await guide.waitFor({state:'detached'})
})
