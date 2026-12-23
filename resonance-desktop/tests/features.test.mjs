// Feature retention guard: docs/FEATURES.md must describe every Find a tool entry and
// every named control, each feature must name tests that exist, and every entry needs a
// Help tip. A failure says exactly what to add. See docs/FEATURES.md, "How to keep this file".
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {app,features,toolFinder,helpTips,testNames,testFiles,hasTest,namedControls,documentedNames} from './feature-registry.mjs'

const doc='docs/FEATURES.md'
const list=features()
const finder=toolFinder()
const names=finder.entries.map(e=>e.name)
const listed=new Map()
for(const f of list)for(const name of f.find)listed.set(name,[...listed.get(name)??[],f.id])
const reject=(problems,title)=>{if(problems.length)assert.fail(title+':\n  '+problems.join('\n  '))}

test('docs/FEATURES.md lists features with unique IDs, a place, a purpose and tests',()=>{
  // Floors at the current size: dropping features needs a deliberate edit here too.
  assert.ok(list.length>=126,doc+' should list every feature; found '+list.length+'. Check the "### ID · Name" headings; '+
    'if the user decided to retire features, record it in resonance-desktop/REGRESSION.md and lower this floor.')
  const problems=[]
  const seen=new Set()
  for(const f of list){
    if(seen.has(f.id))problems.push('Duplicate feature ID '+f.id+'. Give the new feature an ID of its own; never reuse one.')
    seen.add(f.id)
    if(!f.where)problems.push(f.id+' has no "- where:" line.')
    if(!f.does)problems.push(f.id+' has no "- does:" line.')
    if(!f.tests.length)problems.push(f.id+' lists no tests. Add "- test: file :: exact test name" for a test that protects it.')
  }
  reject(problems,doc+' format')
})

test('every test listed in docs/FEATURES.md exists in its test file',()=>{
  const problems=[]
  for(const f of list)for(const {file,name} of f.tests){
    if(!name){problems.push(f.id+': "- test: '+file+'" needs " :: exact test name".');continue}
    if(!existsSync(join(app,'tests',file))){problems.push(f.id+' lists tests/'+file+', which does not exist.');continue}
    if(!hasTest(file,name))problems.push(f.id+' lists "'+name+'" in tests/'+file+', but no test has that name. '+
      'If the test was renamed or moved, update '+doc+'; if it was deleted, restore the coverage first.')
  }
  reject(problems,'Tests named in '+doc)
})

test('the test-name reader finds tests named per device and with quotes',()=>{
  assert.ok(testNames('mobile.browser.mjs').includes('*: every editor and the desktop control inventory are reachable by touch'))
  assert.ok(hasTest('mobile.browser.mjs','phone: every editor and the desktop control inventory are reachable by touch'))
  assert.ok(hasTest('ensemble.test.mjs','a straight strike line puts every lane\'s strike on one ray without changing timing'))
  assert.ok(!hasTest('studio.browser.mjs','no such test'))
})

test('every Find a tool entry is in docs/FEATURES.md and every listed name is a live entry',()=>{
  const problems=[]
  assert.ok(finder.entries.length>=260,'Find a tool has '+finder.entries.length+' entries, fewer than the 260 it had. Restore the lost entries; '+
    'if the user decided to remove one, record it in resonance-desktop/REGRESSION.md and lower this floor. If entries were added in a new form, teach tests/feature-registry.mjs to read it.')
  const counts=new Map()
  for(const name of names)counts.set(name,(counts.get(name)??0)+1)
  for(const [name,n] of counts)if(n>1)problems.push('Find a tool lists "'+name+'" '+n+' times. Names are keys: keep one entry.')
  for(const e of finder.entries){
    const ids=listed.get(e.name)
    if(!ids)problems.push('Add "'+e.name+'" to the "- find:" line of its feature in '+doc+' (Find a tool tab '+e.tab+
      (e.family?', '+e.family:'')+'), or add a new "### ID · Name" block for it, and give it a Help tip in src/components/Help.tsx.')
    else if(ids.length>1)problems.push('"'+e.name+'" is on the find: line of '+ids.join(' and ')+'. List it once.')
  }
  for(const f of list)for(const name of f.find)if(!names.includes(name))
    problems.push(f.id+' lists "'+name+'" under find:, but Find a tool has no such entry. Restore the entry in src/components/ToolFinder.tsx. '+
      'If the user decided to remove the control, record that decision in resonance-desktop/REGRESSION.md, then remove it here.')
  for(const key of Object.keys(finder.aliases))if(!names.includes(key))
    problems.push('ToolFinder aliases has "'+key+'", which is not an entry. Rename the alias key to the entry name.')
  for(const [key,[target]] of Object.entries(finder.prerequisites)){
    if(!names.includes(key))problems.push('ToolFinder prerequisites has "'+key+'", which is not an entry.')
    if(target&&!names.includes(target)&&target!=='Unmute')problems.push('The prerequisite of "'+key+'" points at "'+target+'", which is not a Find a tool entry.')
  }
  for(const name of finder.header)if(!names.includes(name))problems.push('ToolFinder header lists "'+name+'", which is not an entry.')
  for(const key of Object.keys(finder.unavailable))if(!names.includes(key))problems.push('ToolFinder unavailable has "'+key+'", which is not an entry.')
  reject(problems,'Find a tool and '+doc)
})

test('every Find a tool entry has a Help tip',()=>{
  const tips=helpTips()
  const overrides=Object.assign({},...list.map(f=>f.tips))
  const problems=[]
  for(const name of names){
    const override=overrides[name]
    if(override===undefined){
      if(!tips.has(name))problems.push('Add a Help tip for "'+name+'" to the tips table in src/components/Help.tsx (keyed by its help name), '+
        'or, if its tooltip is keyed differently, add "- tip: '+name+' => <Help key>" to its feature in '+doc+'.')
    }else if(override.startsWith('none:')){
      if(override.slice(5).trim().length<10)problems.push('"- tip: '+name+' => none: …" needs a reason.')
    }else if(!tips.has(override))problems.push('"- tip: '+name+' => '+override+'" in '+doc+' names a Help key that does not exist in src/components/Help.tsx.')
  }
  for(const f of list)for(const name of [...Object.keys(f.tips),...Object.keys(f.disabled)])
    if(!f.find.includes(name))problems.push(f.id+' has a tip: or disabled: line for "'+name+'", which is not on its find: line.')
  reject(problems,'Help tips')
})

test('every named control in the source is documented in docs/FEATURES.md',()=>{
  const documented=new Set(list.flatMap(f=>[...f.find,...f.controls]))
  const problems=[]
  for(const [name,file] of namedControls())if(!documented.has(name))
    problems.push('"'+name+'" ('+file+') is not in '+doc+'. Add it to a feature: on the "- find:" line with a Find a tool entry in '+
      'src/components/ToolFinder.tsx (preferred), or on a "- controls:" line; give it a Help tip in src/components/Help.tsx.')
  for(const f of list)for(const name of f.controls)if(names.includes(name))
    problems.push(f.id+' lists "'+name+'" under controls:, but it is a Find a tool entry. Move it to find:.')
  reject(problems,'Named controls')
})

test('every test file protects at least one feature in docs/FEATURES.md',()=>{
  const used=new Set(list.flatMap(f=>f.tests.map(t=>t.file)))
  const problems=testFiles().filter(f=>!used.has(f)).map(f=>'tests/'+f+' is not listed by any feature. Add "- test: '+f+
    ' :: <test name>" to the feature it protects in '+doc+' (or a new "### ID · Name" block for a new feature, such as a new Discovery version).')
  reject(problems,'Test files')
})

test('every Help tip names a documented control',()=>{
  const documented=documentedNames()
  const problems=[...helpTips()].filter(key=>!documented.has(key)).map(key=>'Help.tsx has a tip for "'+key+'", which is not in '+doc+
    '. Add it to its feature: on the "- find:" line with a Find a tool entry (preferred), or on a "- controls:" line.')
  reject(problems,'Help tips')
})

test('the first download knows every Guide step, and which of them point at the scene rail',async()=>{
  const {guideTabs,guideRail}=await import('../src/guide.ts')
  const text=readFileSync(join(app,'src/components/Guide.tsx'),'utf8').replaceAll("'+onlyVoices+'",'{shapes}')
  const steps=text.slice(text.indexOf('const steps')).split(/\n  \{title:/).slice(1).map(s=>s.split('\n]')[0].split('pens:')[0].split('piece:')[0])
  assert.equal(steps.length,guideTabs.length,'src/guide.ts lists one tab for each step in Guide.tsx')
  assert.deepEqual(steps.flatMap((s,i)=>/\{shapes\}|Composition/.test(s)?[i]:[]),guideRail,'update guideRail in src/guide.ts')
})
