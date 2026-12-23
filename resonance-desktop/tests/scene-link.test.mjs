// Full-scene share links (sceneLink.ts, deflate.ts): any scene, edits and user
// sounds included, in #sv=1&s=<deflated canonical JSON, base64url>.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {deflateRaw,inflateRaw} from '../src/engine/deflate.ts'
import {packScene,sceneLinkLimit,sceneLinkVersion,scenePayloadLimit,unpackScene} from '../src/engine/sceneLink.ts'
import {cleanAddress,linkFor,readLink,readTyped,sceneOf,shareInfo,urlFor} from '../src/engine/share.ts'
import {validateScore} from '../src/engine/library.ts'
import {fresh} from '../src/engine/rhythm.ts'
import {artOrigin} from '../src/engine/art.ts'
import {presets,makeScore} from '../src/engine/score.ts'
import {recallRandom} from '../src/engine/randomize.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {makeScene} from '../src/engine/create.ts'
import {readSound,soundRef,soundModel} from '../src/engine/sounds.ts'
import {strikePlan} from '../src/engine/audio.ts'

const page='https://example.test/resonance/'
const preset=name=>structuredClone(presets.find(p=>p.name===name))
// What opening a link gives: the stored scene as the validator reads it, at the listener's volume.
const expected=(s,volume)=>validateScore(JSON.parse(JSON.stringify({...fresh(s),volume})))
const roundTrip=(s,volume=33)=>{
  const url=urlFor({kind:'scene',scene:s},page),read=readLink('',new URL(url).hash)
  assert.ok(read?.link,url.slice(0,80)+' '+read?.error)
  return {url,scene:sceneOf(read.link,volume)}
}
const longArcEdited=()=>{
  const s=preset('Long Arc')
  s.bpm+=3;s.palette='Ember';s.layers[2].volume=41;s.layers[5].muted=true;s.layers[7].steps=[{},{rest:true},{pitch:2,velocity:90}]
  return {...s,name:'Long Arc · mine',chorus:30}
}
const twoSounds=()=>{
  const a=readSound({version:1,name:'Night bell',base:'Glass Bell',params:{brightness:35,detune:20}})
  const b=readSound({version:1,name:'Low wood',base:'Wood Marimba',params:{decay:150,body:40}})
  const s=preset('Low Tide')
  s.sound=soundRef('abcd1234');s.layers[1].sound=soundRef('wxyz5678')
  return {...s,userSounds:{abcd1234:a,wxyz5678:b}}
}
// 88 voices over the main shape and two added shapes.
const random88=()=>recallRandom(2411,55,1)
const sceneOfRandom=s=>{const {randomVersion:_,randomOptions:__,...rest}=s;return rest}
// Twelve shapes, each a different random draw: far past what a link should carry.
const huge=()=>{
  const s=random88(),stack=[artOrigin]
  for(let k=1;k<12;k++)stack.push({...artOrigin,id:k,title:'Shape '+(k+1),rate:1,level:60,content:sceneOfRandom({...recallRandom(9000+k,55,1),stack:undefined,name:'Shape '+(k+1)})})
  return {...s,stack}
}

test('the deflate codec reads and writes standard deflate-raw, as zlib does',()=>{
  const texts=[new Uint8Array(0),Uint8Array.of(7),new TextEncoder().encode('ab'.repeat(5000)),new TextEncoder().encode(JSON.stringify(random88()))]
  const noise=new Uint8Array(40000);let x=1
  for(let i=0;i<noise.length;i++){x=(x*1103515245+12345)>>>0;noise[i]=i%4?x>>>24:x>>>29}
  texts.push(noise)
  for(const t of texts){
    const ours=deflateRaw(t),plain=Buffer.from(t)
    assert.deepEqual(inflateRawSync(ours),plain,'zlib reads ours · '+t.length)
    assert.deepEqual(Buffer.from(inflateRaw(ours,1e7)),plain,'we read ours · '+t.length)
    for(const options of [{level:9},{level:1},{level:0},{strategy:4}])
      assert.deepEqual(Buffer.from(inflateRaw(new Uint8Array(deflateRawSync(t,options)),1e7)),plain,'we read zlib '+JSON.stringify(options))
    // Within a few percent of zlib's best.
    if(t.length>1000)assert.ok(ours.length<=deflateRawSync(t,{level:9}).length*1.05,ours.length+' bytes')
  }
  assert.throws(()=>inflateRaw(deflateRaw(new Uint8Array(5000)),4999),'the output limit holds')
})
test('the deflate codec reads what CompressionStream writes',async()=>{
  if(typeof CompressionStream!=='function')return
  const text=new TextEncoder().encode(JSON.stringify(preset('Pendulum Garden')))
  const native=new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
  assert.deepEqual(inflateRaw(native,1e7),text)
})

test('a whole scene round-trips: presets, edits, Randomize, New scene, Conversation, Harmonograph and user sounds',()=>{
  const samples=[...presets.map(p=>structuredClone(p)),longArcEdited(),random88(),recallRandom(132,55,1),twoSounds(),
    makeScene(77,48,{shape:'Orbits'}).scene,{...recallDiscovery(4242,40,6),bpm:50},{...preset('Sixfold'),epoch:3}]
  for(const s of samples){
    const {url,scene}=roundTrip(s)
    assert.ok(url.startsWith(page+'#sv=1&s='),s.name)
    assert.deepEqual(scene,expected(s,33),s.name)
  }
  // The master volume stays out of the link; the listener keeps their own.
  const a=longArcEdited()
  assert.equal(packScene({...a,volume:10}),packScene({...a,volume:90}))
  assert.equal(roundTrip({...a,volume:90},12).scene.volume,12)
  // The same scene gives the same link, whatever order its fields were set in.
  const reordered=Object.fromEntries(Object.entries(a).reverse())
  assert.equal(packScene(reordered),packScene(a))
  // User sounds travel with the scene and play: the main sound, and a voice's own.
  const sounds=twoSounds(),opened=roundTrip(sounds).scene
  assert.deepEqual(opened.userSounds,sounds.userSounds)
  assert.equal(strikePlan(opened,3,0).main,soundModel(sounds.userSounds.abcd1234))
  assert.equal(strikePlan(opened,1,0).main,soundModel(sounds.userSounds.wxyz5678))
})

// Link lengths, whole address included, at https://example.test/resonance/.
test('link lengths stay well under the limit for real scenes; a scene too long for a link goes by backup',t=>{
  const rows=[['Long Arc edited',longArcEdited(),3000],['Randomize 2411 (88 voices, three shapes)',random88(),5000],
    ['Randomize 132 (largest of 2,000 draws)',recallRandom(132,55,1),sceneLinkLimit],['Between the Words',preset('Between the Words'),2000],
    ['Pendulum Garden',preset('Pendulum Garden'),2000],['Low Tide with two user sounds',twoSounds(),2000]]
  for(const [name,s,most] of rows){
    const n=urlFor({kind:'scene',scene:s},page).length
    t.diagnostic(name+': '+n+' characters (JSON '+JSON.stringify(s).length+')')
    assert.ok(n<most,name+' '+n)
  }
  // Edited, Share offers the whole-scene link and says how long it is.
  const info=shareInfo(longArcEdited(),page)
  assert.ok(info.whole)
  assert.equal(info.note.match(/whole scene \(([\d,]+) characters\)/)[1],info.url.length.toLocaleString('en-US'))
  // Very long: a link still, and a plain note that some apps cut it. Past what a link opens: Export backup.
  const big=huge()
  validateScore(JSON.parse(JSON.stringify(big)))
  const long=shareInfo(big,page)
  t.diagnostic('twelve random shapes: '+urlFor({kind:'scene',scene:big},page).length+' characters')
  assert.ok(long.url&&long.long)
  assert.match(long.note,/^This link is very long \([\d,]+ characters\), and some apps cut long links\. If it does not open: use Export backup in Library/)
})

test('unedited discoveries, random scenes and presets keep their short links',()=>{
  const d=recallDiscovery(4242,55,6),r=recallRandom(2411,55,1),p=preset('Low Tide')
  assert.equal(shareInfo(d,page).url,page+'?d=4242&v=6')
  assert.equal(shareInfo(r,page).url,page+'?r=2411&rv=1')
  assert.equal(shareInfo(p,page).url,page+'?p=low-tide')
  for(const s of [d,r,p])assert.equal(shareInfo(s,page).whole,undefined)
  // A short link's address is read as before, with or without an unrelated fragment.
  assert.deepEqual(readLink('?d=12&v=4','#top'),{link:{kind:'discovery',seed:12,version:4}})
  assert.equal(readLink('','#top'),undefined)
})

test('a damaged, cut short, oversize or newer whole-scene link is refused with a reason',()=>{
  const s=longArcEdited(),payload=packScene(s),error=hash=>readLink('',hash)?.error
  assert.match(error('#sv=1&s='+payload.slice(0,payload.length>>1)),/damaged or cut short/)
  assert.match(error('#sv=1&s='+payload.slice(0,-1)+(payload.at(-1)==='A'?'B':'A')),/damaged or cut short/)
  assert.match(error('#sv=1&s=%%%'),/damaged or cut short/)
  assert.match(error('#sv=1&s='),/damaged or cut short/)
  assert.match(error('#s='+payload),/damaged or cut short/)
  assert.match(error('#sv=2&s='+payload),/^Link needs a newer Resonance: reload to update/)
  assert.match(error('#sv=1&s='+'A'.repeat(scenePayloadLimit+1)),/too long/)
  const pack=v=>Buffer.from(deflateRawSync(Buffer.from(typeof v==='string'?v:JSON.stringify(v)))).toString('base64url')
  // Valid compression, but not a valid scene.
  for(const bad of [[1,2],'"text"',{...s,bpm:1e9},{...s,layers:[]},{...s,sound:'user:'},'{"name":'])assert.match(error('#sv=1&s='+pack(bad)),/damaged/,JSON.stringify(bad).slice(0,40))
  // Megabytes of zeros in a few hundred characters: refused before they are read.
  const bomb=Buffer.from(deflateRawSync(Buffer.alloc(5e6,32))).toString('base64url')
  assert.ok(bomb.length<scenePayloadLimit)
  assert.match(error('#sv=1&s='+bomb),/damaged/)
  assert.throws(()=>unpackScene('!!',50))
  // The query works too, for apps that drop fragments.
  assert.deepEqual(sceneOf(readLink('?sv=1&s='+payload).link,20),expected(s,20))
})

test('pasted whole-scene links open from Open discovery, and the address is cleaned of them',()=>{
  const s=longArcEdited(),url=urlFor({kind:'scene',scene:s},page)
  assert.deepEqual(sceneOf(readTyped(url,6).link,44),expected(s,44))
  assert.deepEqual(sceneOf(readTyped(new URL(url).hash,6).link,44),expected(s,44))
  assert.equal(cleanAddress(url),'/resonance/')
  assert.equal(cleanAddress(page+'?sv=1&s=abc&keep=1'),'/resonance/?keep=1')
  assert.equal(cleanAddress(page+'?p=Sixfold#top'),'/resonance/#top')
  assert.equal(linkFor(s).exact,false)
})

// A link made today opens the same scene in every later version.
test('a pinned sv=1 link keeps opening the identical scene',()=>{
  const pinned=JSON.parse(readFileSync(new URL('./fixtures/scene-link-v1.json',import.meta.url),'utf8'))
  assert.equal(sceneLinkVersion,1)
  for(const {name,hash,scene} of pinned){
    const read=readLink('',hash)
    assert.ok(read?.link,name)
    assert.deepEqual(JSON.parse(JSON.stringify(sceneOf(read.link,scene.volume))),scene,name)
  }
})
