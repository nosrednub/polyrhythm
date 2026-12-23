import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discoveryVersions,recallDiscovery} from '../src/engine/discovery.ts'
import {buildShuffle,shuffleDefaults,shuffleRequest} from '../src/engine/shuffle.ts'
import {workScore} from '../src/engine/piece.ts'
import {presets} from '../src/engine/score.ts'
import {addressFor,cleanAddress,latestVersion,linkFor,nameSlug,opens,optionsLimit,readLink,readTyped,sceneOf,shareInfo,urlFor,versionLabel} from '../src/engine/share.ts'

const page='https://example.test/resonance/'
const b64=text=>Buffer.from(text).toString('base64url')

test('the latest version is the newest generator, and every version has a label',()=>{
  assert.equal(latestVersion,Math.max(...discoveryVersions))
  assert.match(versionLabel(latestVersion),/current shuffles/)
  for(const v of discoveryVersions)assert.match(versionLabel(v),new RegExp('^v'+v+' · '))
})
test('a plain discovery link round-trips and opens the same scene as Library',()=>{
  for(const version of discoveryVersions){
    const scene=recallDiscovery(4242,55,version)
    const {link,exact}=linkFor(scene)
    assert.ok(exact,'v'+version)
    const url=urlFor(link,page+'index.html?d=1&x=2#top')
    assert.equal(url,page+'index.html?d=4242&v='+version)
    const read=readLink(new URL(url).search)
    assert.deepEqual(read,{link:{kind:'discovery',seed:4242,version}})
    assert.deepEqual(sceneOf(read.link,55),scene)
    // The listener's own volume is kept; nothing else changes.
    assert.deepEqual({...sceneOf(read.link,10),volume:55},scene)
  }
})
test('a steered shuffle carries its options and rebuilds exactly',()=>{
  const current=recallDiscovery(321,60,latestVersion)
  const settings={...shuffleDefaults,mood:'Night',notes:[16,24],keepKey:true,keepSound:true,keepLook:true,keepRhythm:true}
  const {scene}=buildShuffle(777,60,shuffleRequest(settings,current))
  assert.ok(scene.discoveryOptions)
  const {link,exact}=linkFor(scene)
  assert.ok(exact)
  const url=urlFor(link,page)
  assert.ok(url.length<page.length+optionsLimit,String(url.length))
  const read=readLink(new URL(url).search)
  assert.deepEqual(read.link.options,scene.discoveryOptions)
  assert.deepEqual(sceneOf(read.link,60),scene)
  assert.match(shareInfo(scene,page).note,/shuffle options included/)
})
test('an edited discovery links to the scene it came from and says so',()=>{
  const scene=recallDiscovery(99,40,latestVersion)
  const edited={...scene,bpm:scene.bpm+1}
  const {link,exact}=linkFor(edited)
  assert.equal(exact,false)
  assert.deepEqual(link,{kind:'discovery',seed:99,version:latestVersion})
  // Share sends the whole edited scene, and says how to get the number as first shuffled.
  const info=shareInfo(edited,page)
  assert.ok(info.whole&&info.url.startsWith(page+'#sv=1&s='))
  assert.match(info.note,new RegExp('^This link carries the whole scene \\('+info.url.length.toLocaleString('en-US')+' characters\\)[\\s\\S]*type 99 with v'+latestVersion+' into Open discovery'))
  // A volume change is the listener's, not an edit.
  assert.equal(linkFor({...scene,volume:90}).exact,true)
})
test('built-in compositions share by name; other scenes have no link',()=>{
  const preset=presets.find(p=>p.name==='Low Tide')
  const {link,exact}=linkFor(preset)
  assert.ok(exact)
  const url=urlFor(link,page)
  assert.equal(url,page+'?p=low-tide')
  assert.deepEqual(readLink(new URL(url).search),{link:{kind:'preset',name:'Low Tide'}})
  assert.equal(sceneOf({kind:'preset',name:'Low Tide'},10),preset)
  assert.equal(linkFor({...preset,bpm:preset.bpm+1}).exact,false)
  const own={...preset,name:'My mix'}
  assert.deepEqual(linkFor(own),{exact:false})
  // Share sends any other scene whole.
  assert.ok(shareInfo(own,page).url.startsWith(page+'#sv=1&s='))
  assert.match(shareInfo(own,page).note,/whole scene/)
})
test('bad, unknown and oversize links are refused with a reason',()=>{
  assert.equal(readLink(''),undefined)
  assert.equal(readLink('?utm_source=x'),undefined)
  const error=search=>readLink(search)?.error
  for(const search of ['?d=','?d=abc&v=4','?d=-1&v=4','?d=123456&v=4','?d=1.5&v=4','?v=4'])assert.match(error(search),/no discovery number 0–99999/,search)
  assert.match(error('?d=12&v=0'),/unknown discovery version/)
  assert.match(error('?d=12&v=x'),/unknown discovery version/)
  assert.match(error('?d=12&v='+(latestVersion+1)),new RegExp('^Link needs Discovery v'+(latestVersion+1)+' \\(this app has v'+latestVersion+'\\): reload'))
  assert.match(error('?p=Nope'),/no composition “Nope”/)
  assert.match(error('?d=12&v=4&o=!!'),/damaged/)
  assert.match(error('?d=12&v=4&o='+b64('[1,2]')),/damaged/)
  assert.match(error('?d=12&v=4&o='+b64('nope')),/damaged/)
  assert.match(error('?d=12&v=4&o='+'A'.repeat(optionsLimit+1)),/too long/)
  // Missing version: the latest.
  // A link without a version keeps opening what it opened before v6: the v5 scene.
  assert.deepEqual(readLink('?d=12'),{link:{kind:'discovery',seed:12,version:5}})
})
test('options that the score validator refuses never reach a generator',()=>{
  const v=latestVersion
  const open=options=>sceneOf(readLink('?d=12&v='+v+'&o='+b64(JSON.stringify(options))).link,50)
  for(const options of [{notes:[2,1e9]},{notes:[8]},{mood:'Party'},{key:12},{surprise:1},{rhythm:{view:'Orbits',bpm:60,seconds:60,turns:[1e9,2]}},
    JSON.parse('{"__proto__":{"mood":"Night"}}')])assert.throws(()=>open(options),JSON.stringify(options))
  // Kept sound and look are v4 options and later; v1 and v2 store none.
  assert.throws(()=>sceneOf({kind:'discovery',seed:12,version:2,options:{mood:'Night'}},50))
  assert.equal(open({mood:'Night'}).discoveryOptions.mood,'Night')
})
test('typed numbers and pasted links open the same way',()=>{
  assert.deepEqual(readTyped(' 123 ',3),{link:{kind:'discovery',seed:123,version:3}})
  assert.deepEqual(readTyped('#123 · v2',latestVersion),{link:{kind:'discovery',seed:123,version:2}})
  assert.deepEqual(readTyped('123v1',latestVersion),{link:{kind:'discovery',seed:123,version:1}})
  assert.deepEqual(readTyped(page+'?d=55&v=3',latestVersion),{link:{kind:'discovery',seed:55,version:3}})
  assert.deepEqual(readTyped('?p=Sixfold',latestVersion),{link:{kind:'preset',name:'Sixfold'}})
  assert.match(readTyped('hello',latestVersion).error,/^Type a discovery number/)
  assert.match(readTyped(page,latestVersion).error,/Type a discovery number/)
})
test('a short composition link keeps opening its scene, in the new form and the old',()=>{
  // Links people have sent. A new composition's name is added here once it has shipped.
  const pinned=JSON.parse(readFileSync(new URL('fixtures/scene-names.json',import.meta.url),'utf8'))
  for(const [slug,name] of Object.entries(pinned))for(const search of ['?p='+slug,'?'+new URLSearchParams({p:name})])
    assert.deepEqual(readLink(search),{link:{kind:'preset',name}},search)
  const slugs=presets.map(s=>nameSlug(s.name))
  assert.equal(new Set(slugs).size,slugs.length,'two compositions share a link')
  for(const slug of slugs)assert.match(slug,/^[a-z0-9]+(-[a-z0-9]+)*$/)
})
test('the address holds the open scene, shortest form first, beside the page’s own parameters',()=>{
  const at=(score,href=page)=>addressFor(score,href),tide=presets.find(p=>p.name==='Low Tide')
  assert.equal(at(tide),'/resonance/?p=low-tide')
  assert.equal(at({...tide,volume:12}),'/resonance/?p=low-tide','the volume is the listener’s')
  assert.equal(at(tide,page+'?debug&d=5&v=7#sv=1&s=x').replace('debug=','debug'),'/resonance/?debug&p=low-tide')
  assert.equal(at(recallDiscovery(4242,55,latestVersion),page+'?p=low-tide'),'/resonance/?d=4242&v='+latestVersion)
  // Every scene opens again from its address, and opening it again changes nothing.
  for(const score of [...presets,{...tide,bpm:tide.bpm+1},{...tide,name:'My mix'}]){
    const url=new URL(at(score),page),read=readLink(url.search,url.hash)
    assert.ok(read?.link&&opens(read.link,score),score.name)
    assert.equal(at(score,url.href),url.pathname+url.search+url.hash)
  }
  assert.equal(opens({kind:'preset',name:'Low Tide'},{...tide,bpm:tide.bpm+1}),false)
})
test('a link leaves out the volume and the names of files opened from this device',()=>{
  const piece=presets.find(p=>p.piece)
  const own={...piece,name:'Evening',piece:{...piece.piece,work:'file',path:'Play',fileName:'private-name.mid',file:{...workScore(piece.piece.work),title:'private-name',fidelity:'your file'}}}
  const {scene}=readLink('',new URL(urlFor({kind:'scene',scene:own},page)).hash).link
  assert.doesNotMatch(JSON.stringify(scene),/private-name/)
  assert.equal(scene.name,'Evening')
  assert.ok(opens({kind:'scene',scene},own),'a reload finds the scene already open and keeps its name here')
})
test('cleaning the address removes only share parameters',()=>{
  assert.equal(cleanAddress(page+'?d=1&v=4&o=abc'),'/resonance/')
  assert.equal(cleanAddress(page+'index.html?p=Sixfold&lang=en#x'),'/resonance/index.html?lang=en#x')
})
test('a shuffle that keeps a v5 structure (starting angles and groups) shares and rebuilds exactly',()=>{
  let shared=0
  for(const seed of [76,2,4242,69739]){
    const current=recallDiscovery(seed,55,5)
    if(current.ensemble)continue
    const {scene}=buildShuffle(seed+1,55,shuffleRequest({...shuffleDefaults,keepRhythm:true},current))
    if(!scene.discoveryOptions?.rhythm?.groups)continue
    shared++
    assert.equal(scene.discoveryVersion,latestVersion)
    const {link,exact}=linkFor(scene)
    assert.ok(exact,'seed '+seed)
    const url=urlFor(link,page)
    assert.ok(url.length<page.length+optionsLimit,String(url.length))
    assert.deepEqual(sceneOf(readLink(new URL(url).search).link,55),scene,'seed '+seed)
  }
  assert.ok(shared>=2,String(shared))
})
