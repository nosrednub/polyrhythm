import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The portable player concatenates an explicit list of modules with imports stripped.
// A module imported by a listed module but missing from the list only fails when that
// code path runs (e.g. a Melody shape scene), so check the import graph directly.
const root=new URL('../',import.meta.url)
const read=path=>readFileSync(new URL(path,root),'utf8')

test('the portable player bundles every module its engine and renderers import',()=>{
  const listed=JSON.parse(read('scripts/player.mjs').match(/const sources=(\[[^\]]*\])/)[1].replace(/'/g,'"'))
  const missing=new Set()
  for(const source of listed){
    const dir=source.split('/')[0]
    for(const [,path] of read('src/'+source+'.ts').matchAll(/^import\s+(?!type\b)[^'"]*from\s+'([^']+)'/gm)){
      const name=path.replace(/\.ts$/,'')
      const resolved=name.startsWith('../')?name.slice(3):dir+'/'+name.replace(/^\.\//,'')
      if(!listed.includes(resolved))missing.add(source+' → '+resolved)
    }
  }
  assert.deepEqual([...missing],[])
})

test('the bundled modules do not declare the same top-level name twice',()=>{
  const listed=JSON.parse(read('scripts/player.mjs').match(/const sources=(\[[^\]]*\])/)[1].replace(/'/g,'"'))
  const owners=new Map()
  for(const source of listed){
    for(const [,name] of read('src/'+source+'.ts').matchAll(/^(?:export\s+)?(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm)){
      owners.set(name,[...(owners.get(name)??[]),source])
    }
  }
  assert.deepEqual([...owners].filter(([,o])=>o.length>1),[])
})

// The player runs as a classic script, so a top-level const or let named after
// an unforgeable window property (top, window, document, location) throws on
// load and leaves the player empty.
test('the bundled modules do not reuse a window property name at top level',()=>{
  const listed=JSON.parse(read('scripts/player.mjs').match(/const sources=(\[[^\]]*\])/)[1].replace(/'/g,'"'))
  const reserved=new Set(['top','window','document','location','self','parent','frames','name','length','status','origin','history','navigator','screen','event','external','closed','opener'])
  const clashes=[]
  for(const source of listed)
    for(const [,name] of read('src/'+source+'.ts').matchAll(/^(?:export\s+)?(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm))
      if(reserved.has(name))clashes.push(source+' → '+name)
  assert.deepEqual(clashes,[])
})
