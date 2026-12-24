// The feature registry (docs/FEATURES.md) and the sources it is checked against.
// Shared by tests/features.test.mjs (Node) and the Find a tool sweeps in
// tests/studio.browser.mjs and tests/mobile.browser.mjs. Not a test file itself.
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'

const here=dirname(fileURLToPath(import.meta.url))
export const app=join(here,'..')
export const featuresPath=join(app,'..','docs','FEATURES.md')
const read=path=>readFileSync(path,'utf8')

// Read a quoted JavaScript string starting at src[i] (', " or `). Returns [value,end].
function literal(src,i){
  const quote=src[i]
  let out=''
  for(let j=i+1;j<src.length;j++){
    const c=src[j]
    if(c==='\\'){
      const n=src[++j]
      out+=n==='n'?'\n':n==='t'?'\t':n
      continue
    }
    if(c===quote)return [out,j+1]
    out+=c
  }
  throw Error('Unterminated string at '+i)
}
// The text between the brace or bracket at src[i] and its partner, skipping strings and comments.
function block(src,i){
  const open=src[i],close={'{':'}','[':']','(':')'}[open]
  let depth=0
  for(let j=i;j<src.length;j++){
    const c=src[j]
    if(c==='\''||c==='"'||c==='`'){j=literal(src,j)[1]-1;continue}
    if(c==='/'&&src[j+1]==='/'){j=src.indexOf('\n',j);continue}
    if(c===open)depth++
    if(c===close&&--depth===0)return src.slice(i+1,j)
  }
  throw Error('Unbalanced '+open)
}
function declaration(src,name){
  const at=src.search(new RegExp('const '+name+'\\b[^=]*='))
  if(at<0)throw Error('ToolFinder.tsx no longer declares '+name+'; update tests/feature-registry.mjs')
  const start=src.slice(at).search(/=\s*(new Set\()?[[{]/)+at
  const body=src.slice(start).search(/[[{]/)+start
  return block(src,body)
}
// Keys of an object literal body ('Quoted key': or bare key:), with the raw value text.
function objectEntries(body){
  const out=[]
  let i=0
  while(i<body.length){
    const c=body[i]
    if(/[\s,]/.test(c)){i++;continue}
    if(c==='/'&&body[i+1]==='/'){i=body.indexOf('\n',i)+1||body.length;continue}
    let key
    if(c==='\''||c==='"'){[key,i]=literal(body,i)}
    else{const m=/^[A-Za-z_$][\w$]*/.exec(body.slice(i));if(!m)throw Error('Cannot read object key near: '+body.slice(i,i+40));key=m[0];i+=key.length}
    i=body.indexOf(':',i)+1
    while(/\s/.test(body[i]))i++
    let value
    if(body[i]==='['){value=block(body,i);i+=value.length+2}
    else if(/['"`]/.test(body[i])){const [, end]=literal(body,i);value=body.slice(i,end);i=end}
    else throw Error('Unexpected value for '+key)
    out.push([key,value])
  }
  return out
}
const strings=text=>{const out=[];for(let i=0;i<text.length;i++)if(/['"`]/.test(text[i])){const [v,end]=literal(text,i);out.push(v);i=end-1}return out}

// Find a tool: every entry with its tab and family, plus aliases, prerequisites, header tools
// and the notes for controls shown disabled.
export function toolFinder(src=read(join(app,'src/components/ToolFinder.tsx'))){
  const list=declaration(src,'entries')
  const entries=[]
  let rest=list.replace(/\/\/[^\n]*/g,'')
  for(const m of list.matchAll(/\.\.\.tools\(/g)){
    const args=strings(block(list,m.index+m[0].length-1))
    if(args.length<2||args.length>3)throw Error('Unexpected tools() call in ToolFinder entries: '+args.join(', '))
    const [tab,names,family]=args
    for(const name of names.split('|'))entries.push({tab,name,family})
  }
  rest=rest.replace(/\.\.\.tools\((?:[^()'"`]|'(?:[^'\\]|\\.)*')*\)/g,'').replace(/[\s,]/g,'')
  if(rest)throw Error('ToolFinder entries contain something other than ...tools(tab,names,family) calls: '+rest.slice(0,80)+
    '. Teach tests/feature-registry.mjs to read it so the new entries stay guarded.')
  const aliases=Object.fromEntries(objectEntries(declaration(src,'aliases')).map(([k,v])=>[k,literal(v,0)[0]]))
  const prerequisites=Object.fromEntries(objectEntries(declaration(src,'prerequisites')).map(([k,v])=>[k,strings(v)]))
  const header=strings(declaration(src,'header'))
  const unavailable=Object.fromEntries(objectEntries(declaration(src,'unavailable')).map(([k,v])=>[k,strings(v)]))
  return {entries,aliases,prerequisites,header,unavailable}
}

// Help.tsx: the keys of the tips table.
export function helpTips(src=read(join(app,'src/components/Help.tsx'))){
  return new Set(objectEntries(declaration(src,'tips')).map(([k])=>k))
}

// Test names in a test file. A name built as `expression+'literal'` (one test per device)
// is kept as a pattern: '*' stands for the expression.
export function testNames(file){
  const src=read(join(app,'tests',file))
  const names=[]
  for(const m of src.matchAll(/(?:^|[^\w.])test\(/gm)){
    let i=m.index+m[0].length,name=''
    for(;;){
      while(/\s/.test(src[i]))i++
      if(/['"`]/.test(src[i])){const [v,end]=literal(src,i);name+=v;i=end}
      else{const id=/^[\w.$]+/.exec(src.slice(i));if(!id)break;name+='*';i+=id[0].length}
      while(/\s/.test(src[i]))i++
      if(src[i]!=='+')break
      i++
    }
    if(name)names.push(name)
  }
  return names
}
export const testFiles=()=>readdirSync(join(app,'tests')).filter(f=>/\.(test|browser)\.mjs$/.test(f))
export function hasTest(file,name){
  return testNames(file).some(n=>n===name||n.includes('*')&&new RegExp('^'+n.split('*').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.+')+'$').test(name))
}

// docs/FEATURES.md: each feature is a level-3 heading "### ID · Name" followed by
// "- key: value" lines (where, does, find, controls, tip, disabled, test). Repeated keys collect.
export function features(text=read(featuresPath)){
  const out=[]
  let current
  for(const line of text.split('\n')){
    const heading=/^###\s+([A-Z][A-Z0-9-]*)\s+·\s+(.+?)\s*$/.exec(line)
    if(heading){current={id:heading[1],name:heading[2],where:'',does:'',find:[],controls:[],tips:{},disabled:{},tests:[]};out.push(current);continue}
    // Any other heading ends the feature above it.
    if(/^#{1,6}\s/.test(line)){current=undefined;continue}
    const item=current&&/^-\s+(where|does|find|controls|tip|disabled|test):\s*(.*?)\s*$/.exec(line)
    if(!item)continue
    const [,key,value]=item
    if(key==='find'||key==='controls')current[key].push(...value.split('|').map(v=>v.trim()).filter(Boolean))
    else if(key==='test'){
      const [file,...name]=value.split(' :: ')
      current.tests.push({file:file.trim(),name:name.join(' :: ').trim()})
    }else if(key==='tip'||key==='disabled'){
      const [name,...rest]=value.split(' => ')
      current[key==='tip'?'tips':'disabled'][name.trim()]=rest.join(' => ').trim()
    }else current[key]=value
  }
  return out
}

// Named controls in the source: literal <Hint name="…"> and data-tool="…" in src/.
export function namedControls(){
  const out=new Map()
  const walk=dir=>{
    for(const f of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,f.name)
      if(f.isDirectory())walk(path)
      else if(/\.tsx?$/.test(f.name))
        for(const m of read(path).matchAll(/(?:<Hint\s+name|data-tool)=(["'])([^"'{}+]+)\1/g))
          if(!out.has(m[2]))out.set(m[2],path.slice(app.length+1))
    }
  }
  walk(join(app,'src'))
  return out
}

// Search Find a tool for every entry by its exact name, press Enter and check what opened:
// its own visible, enabled control, or the note ToolFinder documents for this state, shown where it can be read.
// Returns a list of problems, each saying what to add or restore. `place` is where the
// other arrangement is chosen: 'on the left' (desktop) or 'in the Scene panel' (phone).
// `only` limits the sweep to some entry names; `beforeEach(entry)` runs before each search
// (e.g. to hide the side panels again, since opening an entry shows its panel).
export async function sweepFinder(page,{place,disabled={},where,only,beforeEach}){
  const {entries:all,prerequisites,unavailable}=toolFinder()
  const entries=only?all.filter(e=>only.includes(e.name)):all
  if(only&&entries.length!==only.length)throw Error('sweepFinder: unknown entries in '+only.join(', '))
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  const problems=[]
  // Header tools last: on a phone they leave the ⋯ tools open.
  const ordered=[...entries.filter(e=>e.tab!=='Shuffle'),...entries.filter(e=>e.tab==='Shuffle')]
  for(const entry of ordered){
    const {name,tab,family}=entry
    const fail=text=>problems.push(where+' · '+name+' ('+tab+(family?', '+family:'')+'): '+text)
    if(beforeEach)await beforeEach(entry)
    await search.fill(name)
    // The index loads just after the studio draws: wait for results (or the note that none match), not Loading….
    await page.locator('.results button,.results p:not(:text-is("Loading…"))').first().waitFor()
    const results=page.locator('.results button')
    if(!await results.count()){fail('Find a tool shows no result for its own name.');continue}
    const first=(await results.first().evaluate(b=>b.firstChild?.textContent??'')).trim()
    if(first!==name){fail('the first result is "'+first+'". Its own name must rank first.');continue}
    if(name==='Richer'){
      // Feel works the next level out while the scene rests, and Richer goes grey if there is none: open it and wait, then land on it.
      await search.press('Enter')
      await page.waitForFunction(()=>document.querySelector('.richer[aria-busy=false]'),null,{timeout:15000})
      await search.fill(name)
      await results.first().waitFor()
    }
    await search.press('Enter')
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')!=='Find a tool')
    // Find a tool is busy while a panel it opened is still loading (a slow network or machine): wait for it.
    await page.waitForFunction(()=>!document.querySelector('.finder[aria-busy=true]'),null,{timeout:15000})
    // ToolFinder moves focus and sets its note in the next frame; React then renders the note.
    const seen=await page.evaluate(name=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{
      const visible=el=>!!el&&el.getClientRects().length>0&&!el.closest('[hidden]')&&getComputedStyle(el).visibility!=='hidden'
      // A note can be read when it is on screen and nothing covers it, not merely rendered.
      const readable=el=>{
        if(!visible(el))return false
        const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+Math.min(r.height/2,12)
        return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(x,y))
      }
      const a=document.activeElement
      const notes=[...document.querySelectorAll('[role=note]')]
      const note=notes.find(readable)??notes[0]
      const keys=el=>{
        if(!el||el===document.body)return []
        const block=el.closest('label,.dial,.row')
        return [el.closest('[data-help]')?.dataset.help,el.closest('[data-tool]')?.dataset.tool,
          ...block?[...block.querySelectorAll('[data-help]')].map(h=>h.dataset.help):[],
          el.matches('button,summary')?el.textContent.trim():undefined].filter(Boolean)
      }
      // The entry's own control, wherever it is, for the disabled case.
      const own=[...document.querySelectorAll('[data-tool],[data-help],button,summary')].filter(el=>
        el.dataset.tool===name||el.dataset.help===name||el.matches('button,summary')&&el.textContent.trim()===name)
        .map(el=>el.matches('[data-help]')&&!el.matches('button,summary,input,select')?el.closest('label,.dial,.row')?.querySelector('input,select,button,[role=slider]')??el:el)
      done({focused:a!==document.body&&a!==null,keys:keys(a),visible:visible(a),
        disabled:!!a?.matches(':disabled,[aria-disabled=true]'),note:note?.textContent??'',noteVisible:readable(note),notes:notes.length,
        ownDisabled:own.some(el=>visible(el)&&el.matches(':disabled,[aria-disabled=true]')),phone:matchMedia('(max-width:980px)').matches})
    },0)))),name)
    const prefix=name+' · '
    if(seen.note){
      if(!seen.note.startsWith(prefix)){fail('the note reads "'+seen.note+'", not this entry.');continue}
      const text=seen.note.slice(prefix.length)
      const prerequisite=prerequisites[name]
      // A prerequisite that is out of reach too gives its own note.
      const chained=prerequisites[prerequisite?.[0]]
      const familyNote=family&&new RegExp('^(Select the main layer in Layers\\. )?Choose '+family+' '+place+', then open '+tab+'\\.$')
      const headerNote=tab==='Shuffle'&&['Available after going Back.','Available after opening another scene.','Not available in this scene.'].includes(text)
      // A control shown disabled says what to do first; it cannot take focus.
      const disabledNote=!!unavailable[name]?.includes(text)&&seen.ownDisabled
      // The other arrangement's note focuses the button for the entry's own family.
      const expected=familyNote?.test(text)?[family]:prerequisite?.[1]===text?[prerequisite[0]]:chained?.[1]===text?[chained[0]]:headerNote||disabledNote?[]:null
      if(!expected){
        fail('its control is missing here and Find a tool fell back to "'+text+'". Restore the control, or add a prerequisite for "'+name+
          '" to ToolFinder.tsx and document it in docs/FEATURES.md.')
        continue
      }
      // The note must point at a control that can be reached.
      if(expected.length&&!(seen.focused&&seen.visible&&expected.some(k=>seen.keys.includes(k))))
        fail('the note "'+text+'" should focus '+expected.join(' or ')+', but focus is on '+(seen.keys[0]??'nothing')+'.')
      // On a phone the note shows under the header while the Scene panel or the ⋯ tools hide the editor.
      if(!seen.noteVisible)fail('the note "'+text+'" is not visible on screen.')
      if(seen.notes>1)fail('there are '+seen.notes+' notes; Find a tool shows one.')
      continue
    }
    if(seen.focused&&seen.keys.includes(name)){
      if(!seen.visible)fail('its control is focused but not visible.')
      else if(seen.disabled)fail('its control is focused but disabled.')
      continue
    }
    if(disabled[name]&&seen.ownDisabled)continue
    fail(seen.ownDisabled?'its control is disabled here and Find a tool gives no note. Add a prerequisite to ToolFinder.tsx, or document "- disabled: '+name+' => <why>" in docs/FEATURES.md.':
      'Find a tool opened no control and no note (focus on '+(seen.keys[0]??'nothing')+'). Restore the control with data-help="'+name+'" or the button text "'+name+'", or add a prerequisite to ToolFinder.tsx.')
  }
  return problems
}
// Every control name docs/FEATURES.md accounts for: find:, controls: and the Help keys named by tip: lines.
export function documentedNames(){
  return new Set(features().flatMap(f=>[...f.find,...f.controls,...Object.values(f.tips).filter(v=>!v.startsWith('none:'))]))
}
// The names of the buttons in the header, scene rail and transport (aria-label, else text),
// leaving out the shape palette tiles (documented as ARRANGEMENT and VIEWS).
export async function pageButtons(page){
  return page.evaluate(()=>[...new Set([...document.querySelectorAll('header button,.sceneRail button,.pace button,section footer button')]
    .filter(b=>!b.closest('.shapes'))
    // A layer's row names its layer (Hide Main): its tool name is what the registry holds.
    .map(b=>(b.closest('.layerRows')?b.dataset.tool??'':b.getAttribute('aria-label')??b.textContent??'').trim()).filter(Boolean))])
}
// Every disabled: exception documented in docs/FEATURES.md.
export const documentedDisabled=()=>Object.assign({},...features().map(f=>f.disabled))
// Search Find a tool for `name` and wait until its note reads `text` where it can be read:
// on screen and not covered by anything.
export async function findNote(page,name,text){
  const search=page.getByRole('searchbox',{name:'Find a tool'})
  await search.fill(name)
  await search.press('Enter')
  await page.waitForFunction(text=>[...document.querySelectorAll('[role=note]')].some(el=>{
    const r=el.getBoundingClientRect()
    if(el.textContent!==text||!r.width||!r.height||r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)return false
    return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+Math.min(r.height/2,12)))
  }),name+' · '+text)
}
