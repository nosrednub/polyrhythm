// Randomize (src/engine/randomize.ts): a scene drawn from every setting, with
// no calm bar. Every draw must load, save and share like any scene, keep the
// listener's volume and stay within the level bands and the voice cap; a seed
// and version must rebuild it forever (tests/fixtures/random-v1.json).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomV1,recallRandom,validRandomOptions,validRandomRhythm,randomBands,randomCeiling,randomShapeCeiling,randomSize,randomTriggers,randomSeeds,pairwiseVoices,randomLayerNotes} from '../src/engine/randomize.ts'
import {artClock} from '../src/engine/art.ts'
import {validateScore} from '../src/engine/library.ts'
import {geometries,soundOf,lookOf} from '../src/engine/kits.ts'
import {paths,population} from '../src/engine/ensemble.ts'
import {crossings} from '../src/engine/rhythm.ts'
import {maxVoices,playbackBpm,presets} from '../src/engine/score.ts'
import {readLink,readTyped,sceneOf,linkFor,urlFor,shareInfo,cleanAddress,randomOptionsLimit} from '../src/engine/share.ts'
import {buildRandom,randomRequest,rhythmKit,shuffleDefaults} from '../src/engine/shuffle.ts'
import {discoveryV6} from '../src/engine/discovery.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*7919%randomSeeds)
const all=seeds(1000).map(seed=>({seed,s:randomV1(seed,55)}))
const roundTrip=s=>validateScore(JSON.parse(JSON.stringify(s)))
// Floats rounded before comparing goldens.
const rounded=x=>JSON.parse(JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e9)/1e9:v))
const within=(v,[lo,hi])=>v>=lo&&v<=hi
const total=s=>randomSize(s)+(s.stack??[]).reduce((a,l)=>a+(l.content?randomSize(l.content):0),0)
const page='https://example.test/resonance/'

test('1000 seeds: every random scene is valid, recalls identically, keeps the volume, stays in the level bands and under the voice cap',()=>{
  for(const {seed,s} of all){
    assert.deepEqual(roundTrip(s),s,'seed '+seed+' loads as stored')
    assert.deepEqual(randomV1(seed,55),s,'seed '+seed+' recalls')
    assert.equal(s.volume,55)
    assert.equal(s.randomVersion,1)
    assert.equal(s.discoveryVersion,undefined)
    assert.equal(s.randomOptions,undefined,'a plain draw on a computer stores no options')
    assert.equal(s.name,'Random #'+seed)
    assert.ok(total(s)<=maxVoices,'seed '+seed+': '+total(s)+' voices or notes')
    for(const shape of [s,...(s.stack??[]).filter(l=>l.content).map(l=>l.content)]){
      for(const k of ['notesLevel','ambienceLevel','effectsLevel'])assert.ok(within(shape[k],randomBands[k]),seed+' '+k+' '+shape[k])
      if(shape.ensemble){
        assert.equal(shape.ensemble.soloGroup,undefined)
        for(const g of Object.values(shape.ensemble.groupLayers))assert.ok(within(g.volume,randomBands.group)&&!g.muted,seed+' group')
      }else for(const l of shape.layers.slice(0,shape.count))
        assert.ok(within(l.volume,randomBands.voice)&&!l.muted&&!l.solo,seed+' voice '+JSON.stringify(l))
    }
    for(const l of (s.stack??[]).filter(l=>l.id)){
      assert.ok(within(l.level,randomBands.shape)&&!l.mute&&!l.hidden,seed+' shape level')
      assert.ok(randomSize(l.content)<=randomLayerNotes)
    }
    if(!s.ensemble&&['Angle','Intersection'].includes(s.trigger))assert.ok(s.count<=pairwiseVoices,seed+' pairwise '+s.count)
  }
})

test('the volume is never drawn: two volumes give the same scene but for the volume',()=>{
  for(const {seed,s} of all.slice(0,200)){
    const quiet=randomV1(seed,9)
    assert.equal(quiet.volume,9)
    assert.deepEqual({...quiet,volume:55,...quiet.stack?{stack:quiet.stack.map(l=>l.content?{...l,content:{...l.content,volume:55}}:l)}:{}},s)
  }
})

test('views and paths are drawn evenly (1000 seeds): voices and patterns about half each, every view and path within 5 points of its share',t=>{
  const n=all.length,voices=all.filter(({s})=>!s.ensemble),patterns=all.filter(({s})=>s.ensemble)
  const tally=(list,key)=>{const m=new Map();for(const {s} of list)m.set(key(s),(m.get(key(s))??0)+1);return m}
  const views=tally(voices,s=>s.view),routes=tally(patterns,s=>s.ensemble.path),triggers=tally(voices,s=>s.trigger??'Top')
  const show=(m,of)=>[...m].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v+' ('+(100*v/of).toFixed(1)+'%)').join(', ')
  t.diagnostic('voices '+voices.length+', patterns '+patterns.length)
  t.diagnostic('views (share of voices): '+show(views,voices.length))
  t.diagnostic('paths (share of patterns): '+show(routes,patterns.length))
  t.diagnostic('triggers: '+show(triggers,voices.length))
  assert.ok(Math.abs(voices.length/n-.5)<=.05,'voices '+voices.length)
  assert.deepEqual([...views.keys()].sort(),[...geometries].sort(),'every view is drawn, Spokes included')
  assert.deepEqual([...routes.keys()].sort(),paths.slice(0,5).sort(),'every path v1 had is drawn')
  for(const [view,k] of views)assert.ok(Math.abs(k/voices.length-1/geometries.length)<=.05,view+' '+k)
  for(const [path,k] of routes)assert.ok(Math.abs(k/patterns.length-1/5)<=.05,path+' '+k)
  // Points per turn and Rotate points turn Play point into Custom points, so the two are read together.
  for(const trigger of randomTriggers.filter(v=>v!=='Top'&&v!=='Custom'))assert.ok(within(triggers.get(trigger)/voices.length,[1/6-.05,1/6+.05]),trigger)
  // The rest of the space is reached too.
  const some=f=>all.some(({s})=>f(s))
  assert.ok(some(s=>s.stack?.length===2)&&some(s=>s.stack?.length===3),'two and three shapes')
  assert.ok(some(s=>s.ensemble&&s.camera)&&some(s=>s.ensemble&&!s.camera),'2D and 3D')
  assert.ok(some(s=>s.layers.some((l,i)=>i<s.count&&!s.ensemble&&l.role==='Bass'&&l.changesChord))&&some(s=>!s.ensemble&&s.layers.some(l=>l.bassDynamics)),'bass voices conduct and swell')
  assert.ok(some(s=>!s.ensemble&&s.layers.some(l=>l.role==='Drum'))&&some(s=>!s.ensemble&&s.layers.some(l=>l.steps)),'drums and steps')
  assert.ok(some(s=>!s.ensemble&&s.count>=80)&&some(s=>!s.ensemble&&s.count<=3),'2 to 88 voices')
  assert.ok(some(s=>s.start==='Together')&&some(s=>s.start==='Apart')&&some(s=>s.grid&&s.swing),'Start, quantize and swing')
  assert.ok(some(s=>!s.progression)&&some(s=>s.progression?.length===8),'chords off and long progressions')
  assert.ok(some(s=>s.chorus&&s.reflections&&s.shimmer)&&some(s=>!s.chorus&&!s.reflections&&!s.shimmer),'depth on and off')
  for(const f of ['chains','shareRings','pitchLayout','melodyShape','overlay','bassVoiceOctave'])assert.ok(some(s=>s[f]!==undefined),f)
})

test('random v1 is pinned: fixture seeds rebuild the same scenes forever',()=>{
  const pinned=JSON.parse(readFileSync(new URL('./fixtures/random-v1.json',import.meta.url),'utf8'))
  assert.ok(Object.keys(pinned).length>=10)
  for(const [key,scene] of Object.entries(pinned)){
    const phone=key.startsWith('phone ')
    const seed=Number(phone?key.slice(6):key)
    const built=randomV1(seed,55,phone?{most:48}:{})
    assert.deepEqual(rounded(built),rounded(scene),'random v1 seed '+key)
    assert.deepEqual(rounded(recallRandom(seed,55,1,phone?{most:48}:undefined)),rounded(scene))
  }
})

test('the phone cap (48) bounds every draw, is stored on the scene and its link, and rebuilds the same on a computer',()=>{
  for(const seed of seeds(300)){
    const s=randomV1(seed,55,{most:48})
    assert.ok(total(s)<=48,seed+' '+total(s))
    assert.deepEqual(s.randomOptions,{most:48})
    assert.deepEqual(roundTrip(s),s)
  }
  const s=randomV1(99999,55,{most:48}),{link,exact}=linkFor(s)
  assert.ok(exact)
  const url=urlFor(link,page)
  assert.match(url,/\?r=99999&rv=1&o=/)
  assert.deepEqual(sceneOf(readLink(new URL(url).search).link,30),{...s,volume:30})
})

// Strikes a second over the first seconds of a shape as it plays.
const perSecond=(s,seconds=20)=>crossings(s,0,seconds*playbackBpm(s)/60).length/seconds
const played=s=>(s.stack??[{id:0}]).map(a=>a.id?artClock(s,a).score:s)
test('the busiest draws stay near the density ceiling: no flood of strikes at 88 voices, shapes included',t=>{
  let worst=0,at,whole=0,wholeAt
  for(const {seed,s} of all){
    const rate=perSecond(s)
    if(rate>worst){worst=rate;at=seed}
    const shapes=played(s),sum=shapes.reduce((a,x)=>a+perSecond(x),0),limit=randomCeiling+(shapes.length-1)*randomShapeCeiling
    assert.ok(sum<=limit*1.25,seed+': '+sum+' strikes a second over '+shapes.length+' shapes')
    if(sum>whole){whole=sum;wholeAt=seed}
  }
  t.diagnostic('busiest main shape: '+worst.toFixed(1)+' strikes a second (seed '+at+'), ceiling '+randomCeiling+'; busiest whole scene '+whole.toFixed(1)+' (seed '+wholeAt+')')
  assert.ok(worst<=randomCeiling*1.25,String(worst))
})

test('every random scene sounds in its first minute, nearly all within 20 seconds',t=>{
  let late=0
  for(const {seed,s} of all){
    const hits=crossings(s,0,60*playbackBpm(s)/60)
    assert.ok(hits.length>0,'seed '+seed+' is silent for a minute')
    if(hits[0].beat*60/playbackBpm(s)>20)late++
  }
  t.diagnostic(late+' of '+all.length+' first strike after 20 s')
  assert.ok(late<=all.length*.02,String(late))
})

test('a kept rhythm of 70 voices or more, on every trigger, stays near the ceiling and drops what it cannot hold',()=>{
  const big=all.filter(({s})=>!s.ensemble&&s.count>=70).slice(0,8)
  assert.ok(big.length>=5)
  const triggers=new Set()
  for(const {s:from} of big){
    const rhythm=rhythmKit(from)
    assert.ok(rhythm,'a random voices scene lends its rhythm')
    for(const seed of seeds(40)){
      const s=randomV1(seed,55,{rhythm})
      triggers.add(s.trigger??'Top')
      assert.deepEqual(s.layers.slice(0,s.count).map(l=>l.turns),rhythm.turns)
      assert.ok(!['Angle','Intersection'].includes(s.trigger),'no pairwise trigger over '+s.count+' voices')
      assert.ok(perSecond(s)<=randomCeiling*1.25,seed+' '+perSecond(s))
    }
  }
  assert.ok(triggers.size>=3,[...triggers].join())
  // The largest kept rhythm still fits in a link, which rebuilds it exactly.
  const widest={...big[0].s,count:88,seconds:3600,layers:Array.from({length:88},(_,i)=>({...big[0].s.layers[i%big[0].s.count],turns:19000+i,phase:359.987654321-i}))}
  const s=randomV1(5,55,randomRequest({...shuffleDefaults,keepKey:true,keepSound:true,keepLook:true,keepRhythm:true},widest,88).options)
  const {link,exact}=linkFor(s),o=new URL(urlFor(link,page)).searchParams.get('o')
  assert.ok(exact&&link.options&&o.length<=randomOptionsLimit,String(o?.length))
  assert.deepEqual(sceneOf(readLink(new URL(urlFor(link,page)).search).link,55),s)
})

test('Keep key, sound, look and rhythm carry into the random scene, are stored on it, and recall exactly',()=>{
  const from=presets.find(p=>p.name==='Low Tide')
  const options={key:from.root,sound:soundOf(from),look:lookOf(from),rhythm:rhythmKit({...from,view:'Strings'})}
  assert.ok(validRandomOptions(options))
  for(const seed of seeds(60)){
    const s=randomV1(seed,55,options)
    assert.deepEqual(roundTrip(s),s)
    assert.deepEqual(s.randomOptions,options)
    assert.equal(s.root,from.root)
    assert.ok(!s.ensemble,'Keep rhythm makes voices')
    assert.equal(s.view,'Strings','the kept rhythm brings its own view')
    assert.deepEqual(s.layers.slice(0,s.count).map(l=>l.turns),options.rhythm.turns)
    assert.deepEqual([s.seconds,s.bpm],[from.seconds,from.bpm])
    assert.deepEqual([s.palette,s.trail,s.glow,s.space,s.delay,s.sound],[from.palette,from.trail,from.glow,from.space,from.delay,from.sound])
    assert.deepEqual(randomV1(seed,55,options),s)
    assert.deepEqual(sceneOf(readLink(new URL(urlFor(linkFor(s).link,page)).search).link,55),s)
  }
  // Keep look alone sets the view of a voices draw, and keeps its palette on a pattern.
  const look=lookOf({...from,view:'Spokes',palette:'Ember'})
  for(const seed of seeds(40)){
    const s=randomV1(seed,55,{look})
    if(!s.ensemble)assert.equal(s.view,'Spokes')
    assert.equal(s.palette,'Ember')
  }
})

test('Randomize follows Shuffle options’ Keep toggles, names what it could not keep, and every request builds',()=>{
  const from=discoveryV6(4242,55)
  assert.deepEqual(randomRequest(shuffleDefaults,from,88),{options:{},lost:[]})
  assert.deepEqual(randomRequest(shuffleDefaults,from,48).options,{most:48})
  const keepAll={...shuffleDefaults,keepKey:true,keepSound:true,keepLook:true,keepRhythm:true}
  const {options,lost}=randomRequest(keepAll,from,88)
  assert.deepEqual(Object.keys(options).sort(),from.ensemble?['key','look','sound']:['key','look','rhythm','sound'])
  if(from.ensemble)assert.deepEqual(lost,['rhythm not kept: it needs a voices scene'])
  const {scene,dropped}=buildRandom(777,55,options)
  assert.deepEqual(dropped,[])
  assert.deepEqual(scene.randomOptions,options)
  // A pattern lends no rhythm.
  const pattern=presets.find(p=>p.ensemble)
  assert.deepEqual(randomRequest({...shuffleDefaults,keepRhythm:true},pattern,88),{options:{},lost:['rhythm not kept: it needs a voices scene']})
  // A random scene lends its own rhythm, sound and look to the next one.
  for(const {s} of all.slice(0,100)){
    const next=randomRequest(keepAll,s,88)
    const built=buildRandom(5,55,next.options)
    assert.deepEqual(built.dropped,[])
    assert.deepEqual(roundTrip(built.scene),built.scene)
  }
})

test('a random scene shares as ?r=…&rv=1, its link rebuilds it exactly, and bad random links are refused',()=>{
  const s=randomV1(123456,40),{link,exact}=linkFor(s)
  assert.deepEqual(link,{kind:'random',seed:123456,version:1})
  assert.ok(exact)
  const url=urlFor(link,page)
  assert.equal(url,page+'?r=123456&rv=1')
  assert.deepEqual(readLink(new URL(url).search),{link})
  assert.deepEqual(sceneOf(link,72),{...s,volume:72})
  assert.deepEqual(readTyped('Random #123456 r1',6),{link})
  assert.deepEqual(readTyped(url,6),{link})
  assert.equal(cleanAddress(page+'?r=1&rv=1&keep=yes#top'),'/resonance/?keep=yes#top')
  const info=shareInfo(s,page)
  assert.equal(info.title,'Random #123456 · r1')
  assert.match(info.note,/^Opens this exact random scene/)
  // Edited, the link carries the whole scene; the number still gives the first draw.
  const changed={...s,trail:(s.trail+1)%100},edited=shareInfo(changed,page)
  assert.ok(edited.whole&&edited.url.startsWith(page+'#sv=1&s='),edited.url)
  assert.match(edited.note,/^This link carries the whole scene \([\d,]+ characters\)[\s\S]*type Random 123456 r1 into Open discovery/)
  const back=readLink('',new URL(edited.url).hash)
  assert.deepEqual(sceneOf(back.link,72),{...changed,volume:72})
  for(const [search,reason] of [['?r=12&rv=3','reload to update'],['?r=1234567&rv=1','no random scene number'],['?r=12','unknown random version'],
    ['?r=12&rv=1&o=%%%','damaged'],['?r=12&rv=1&o='+btoa(JSON.stringify({most:4})),'damaged'],['?r=12&rv=1&o='+btoa(JSON.stringify({volume:100})),'damaged']])
    assert.match(readLink(search).error,new RegExp(reason),search)
})

test('stored random options are checked: damaged ones are refused by Library and never reach the generator',()=>{
  const s=randomV1(31337,55)
  assert.throws(()=>validateScore({...s,randomVersion:3}))
  assert.throws(()=>validateScore({...s,randomVersion:undefined,randomOptions:{most:48}}))
  assert.throws(()=>validateScore({...s,randomOptions:{most:200}}))
  assert.throws(()=>validateScore({...s,randomOptions:{volume:100}}))
  assert.throws(()=>validateScore({...s,randomOptions:{rhythm:{view:'Orbits',bpm:60,seconds:60,cycle:64,turns:[1,2],phases:[0,0]}}}))
  assert.ok(validRandomRhythm({view:'Spokes',bpm:60,cycle:64,turns:[3,4,5],phases:[0,90,180]}))
  assert.ok(!validRandomRhythm({view:'Spokes',bpm:60,cycle:64,turns:[3,4.5],phases:[0,90]}))
  assert.ok(!validRandomOptions({sound:{bands:{},mix:{}}}))
  // Older scenes and discoveries carry neither field and load as before.
  for(const p of presets)assert.equal(roundTrip(p).randomVersion,undefined)
})
