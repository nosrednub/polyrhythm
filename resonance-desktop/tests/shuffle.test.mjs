// Shuffle options, More like this, Add as layer and scene history (Back and
// Forward). Steered scenes must recall exactly from their number and stored
// options, and still meet the calm bar of docs/musicality.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,calm} from '../src/engine/musicality.ts'
import {presets,chordAt,chordLength,playbackBpm,note,ladderTones,scales,maxVoices,laneGroup,ladderCeiling} from '../src/engine/score.ts'
import {discoveryV6,discoveryV7,discoveryV8,recallDiscovery,moods,progressionBank,v4Notes} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {artClock,artLayers,maxArtLayers} from '../src/engine/art.ts'
import {soundFields,lookFields,soundOf,lookOf,validSound,validLook,bandOf,bandSound} from '../src/engine/kits.ts'
import {shuffleDefaults,shuffleRequest,cleanSettings,readShuffleSettings,writeShuffleSettings,customised,likeRequest,moodOf,sizeOf,
  buildShuffle,addAsLayer,layerRequest,canAddLayer,lendsRhythm,fewestNotes,mostNotes,cleanVoices} from '../src/engine/shuffle.ts'
import {emptyTrail,leave,go,canGo,keptScenes,restoreTrail,trailLimit,keptVisits,keptBudget} from '../src/engine/history.ts'
import {crossings} from '../src/engine/rhythm.ts'
import {ringFamilyOf} from '../src/engine/iris.ts'
import {linkFor,readLink,sceneOf,urlFor} from '../src/engine/share.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*7919%100000)
const roundTrip=s=>validateScore(JSON.parse(JSON.stringify(s)))
// Every voice and note, the other shapes included.
const fullSize=s=>sizeOf(s)+(s.stack??[]).reduce((n,a)=>n+(a.content?sizeOf(a.content):0),0)
const plain=s=>JSON.parse(JSON.stringify(s))
const settings=patch=>({...shuffleDefaults,notes:[...shuffleDefaults.notes],...patch})
const preset=name=>presets.find(p=>p.name===name)
const whole=s=>{
  if(s.ensemble)return {}
  const span=Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s))
  return {seconds:span,maxSeconds:span}
}
const group=(s,i)=>s.ladderGroups&&s.cleanLadder?laneGroup(s.ladderGroups,i).group:0
const misses=s=>analyze(s,whole(s)).checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`)

test('plain Shuffle passes no options: the defaults build the same plain v8 number',()=>{
  for(const current of [preset('Sixfold'),discoveryV6(12,55),discoveryV7(12,55)]){
    assert.deepEqual(shuffleRequest(shuffleDefaults,current),{})
    const {scene,dropped}=buildShuffle(4242,55,shuffleRequest(shuffleDefaults,current))
    assert.deepEqual(scene,discoveryV8(4242,55))
    assert.equal(scene.discoveryOptions,undefined)
    assert.deepEqual(dropped,[])
  }
  assert.equal(customised(shuffleDefaults),false)
  assert.equal(customised(settings({mood:'Night'})),true)
  assert.deepEqual(shuffleDefaults.notes,v4Notes)
  assert.equal(mostNotes(),maxVoices,'the Notes range reaches the engine ceiling')
})

test('settings are cleaned on the way in and persist in this browser',()=>{
  assert.deepEqual(cleanSettings(null),shuffleDefaults)
  assert.deepEqual(cleanSettings({mood:'Noon',arrangement:'Chaos',notes:[500,-3],keepKey:'yes',keepSound:true}),
    {...shuffleDefaults,notes:[fewestNotes,mostNotes()],keepSound:true})
  assert.deepEqual(cleanSettings({notes:[24,12]}).notes,[12,24])
  const store=new Map()
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}
  try{
    assert.deepEqual(readShuffleSettings(),shuffleDefaults)
    const mine=settings({mood:'Tide',arrangement:'Patterns',notes:[12,18],keepLook:true})
    assert.equal(writeShuffleSettings(mine),true)
    assert.deepEqual(readShuffleSettings(),mine)
    store.set('resonance.shuffle.v1','{not json')
    assert.deepEqual(readShuffleSettings(),shuffleDefaults)
  }finally{delete globalThis.localStorage}
})

test('every option and Keep toggle is stored on the scene and recalls exactly',()=>{
  const sources=[discoveryV6(4,55),discoveryV6(31,55,{arrangement:'Patterns'}),preset('Long Arc'),preset('Sixfold'),preset('Still Water')]
  let rhythms=0
  for(const [n,source] of sources.entries())for(const seed of seeds(6)){
    const choice=settings({mood:moods[(seed+n)%6],arrangement:['Any','Voices','Patterns'][seed%3],notes:[12+n,24+n],
      keepKey:true,keepSound:true,keepLook:true,keepRhythm:seed%2===0})
    const request=shuffleRequest(choice,source)
    const {scene,dropped}=buildShuffle(seed,55,request)
    const where=source.name+' → '+scene.name
    assert.deepEqual(dropped,[],where)
    assert.deepEqual(roundTrip(scene),scene,where+': valid and stored whole')
    assert.deepEqual(recallDiscovery(seed,55,8,scene.discoveryOptions),scene,where+': recalls exactly')
    assert.equal(scene.root,source.root,where+': Keep key')
    for(const k of soundFields)assert.deepEqual(scene[k],source[k],where+': Keep sound '+k)
    for(const k of lookFields)assert.deepEqual(scene[k],source[k],where+': Keep look '+k)
    assert.equal(scene.view,source.view??'Orbits',where+': Keep look view')
    // Instruments follow the source's registers.
    const kit=soundOf(source),used=new Set(scene.ensemble?Object.values(scene.ensemble.groupLayers).map(g=>g.sound):scene.layers.slice(0,scene.count).map(l=>l.sound))
    for(const x of used)assert.ok(Object.values(kit.bands).includes(x)||x===scene.sound||kit.bands.bass===undefined,where+': instrument '+x)
    if(request.keepRhythmFrom){
      rhythms++
      assert.ok(!scene.ensemble,where)
      assert.deepEqual([scene.bpm,scene.seconds],[source.bpm,source.seconds],where+': Keep rhythm')
    }else{
      const progression=progressionBank.find(p=>p.name===scene.name.split(' · ')[1])
      assert.equal(progression.mood,choice.mood,where+': mood')
      if(choice.arrangement!=='Any')assert.equal(!!scene.ensemble,choice.arrangement==='Patterns',where+': arrangement')
    }
  }
  assert.ok(rhythms>=8,'non-vacuous: '+rhythms)
  // Keep rhythm needs voices timed in seconds; a pattern lends none, and Shuffle says so.
  assert.equal(lendsRhythm(discoveryV6(31,55,{arrangement:'Patterns'})),false)
  assert.equal(shuffleRequest(settings({keepRhythm:true}),discoveryV6(31,55,{arrangement:'Patterns'})).keepRhythmFrom,undefined)
})

test('kits are checked before use, and a stored scene with a bad kit is refused',()=>{
  const s=buildShuffle(7,55,shuffleRequest(settings({keepSound:true,keepLook:true}),preset('Sixfold'))).scene
  assert.ok(validSound(s.discoveryOptions.sound)&&validLook(s.discoveryOptions.look))
  for(const bad of [{...s.discoveryOptions.sound,mix:{...s.discoveryOptions.sound.mix,tone:5}},{...s.discoveryOptions.sound,extra:1},
    {...s.discoveryOptions.sound,bands:{bass:'Kazoo'}}])
    assert.throws(()=>roundTrip({...s,discoveryOptions:{...s.discoveryOptions,sound:bad}}))
  assert.throws(()=>roundTrip({...s,discoveryOptions:{...s.discoveryOptions,look:{view:'Spiral',fields:{}}}}))
  assert.throws(()=>roundTrip({...s,discoveryVersion:3}),'kits are v4 only')
  assert.equal(validLook(lookOf(preset('Long Arc'))),true)
})

test('steering that cannot be stored is dropped and named, never opened broken',()=>{
  const odd={...preset('Still Water'),layers:preset('Still Water').layers.map(l=>({...l,turns:2.5}))}
  const {scene,dropped}=buildShuffle(5,55,{mood:'Dawn',keepRhythmFrom:odd,sound:soundOf(preset('Sixfold'))})
  assert.deepEqual(dropped,['rhythm'],'only the part that cannot be stored')
  assert.ok(scene.discoveryOptions.sound)
  assert.deepEqual(roundTrip(scene),scene)
  assert.equal(scene.discoveryOptions.mood,'Dawn')
  assert.equal(lendsRhythm(odd),false,'and Shuffle never asks for it')
})

// The calm bar (docs/musicality.md) for every mood and arrangement, with the
// default range, a sparse range, and with Keep sound, Keep look and Keep key
// from presets with other views.
test('steered shuffles meet the calm bar for every mood × arrangement',()=>{
  let scenes=0,calm=0,clean=0,kept=0
  for(const mood of moods)for(const arrangement of ['Voices','Patterns'])for(const [k,seed] of seeds(3).entries()){
    const notes=[[20,30],[8,14],[14,22]][k]
    const s=discoveryV8(seed,55,{mood,arrangement,notes})
    // Few voices leave a rough pair nowhere to hide: a check may be missed, never by much.
    const {checks,score}=analyze(s,whole(s)),missed=checks.filter(c=>!c.pass)
    assert.ok(score>=93,`${mood} ${arrangement} ${notes} seed ${seed}: ${missed.map(c=>c.id)}`)
    calm+=!missed.length;scenes++
  }
  assert.ok(calm>=.85*scenes,calm+' of '+scenes)
  // Every view: Lissajous, Pendulums, Cascade, Strings, Orbits (presets) and Ripples.
  const sources=[...['Long Arc','Low Tide','First Rain','Crossing Light','Sixfold','Still Water'].map(preset),{...preset('Prism'),view:'Ripples'}]
  for(const source of sources)for(const seed of seeds(4)){
    const name=source.name+' '+source.view
    const s=buildShuffle(seed,55,shuffleRequest(settings({keepKey:true,keepSound:true,keepLook:true,arrangement:'Voices'}),source)).scene
    // A kept view and sound can leave one chord a little close.
    const missed=misses(s)
    assert.ok(missed.length<=1,`keeping ${name}'s key, sound and look, seed ${seed} (${s.view}): ${missed}`)
    clean+=!missed.length;kept++
    scenes++
  }
  assert.ok(clean>=.75*kept,clean+' of '+kept)
  assert.ok(scenes>=50,String(scenes))
})

test('More like this keeps the mood, arrangement, key and about the size',()=>{
  let near=0,voices=0
  for(const seed of seeds(60))for(const [older,current] of [[true,discoveryV6(seed,55)],[false,discoveryV8(seed,55)]]){
    if(current.conversation||current.harmonograph)continue
    const request=likeRequest(current,shuffleDefaults)
    const next=buildShuffle(seed+1,55,request).scene,where=current.name+' → '+next.name
    assert.equal(moodOf(next),moodOf(current),where)
    assert.equal(!!next.ensemble,!!current.ensemble,where)
    assert.equal(next.root,current.root,where)
    // Asked for within 3. Older scenes shared notes between voices: v8 gives as many as can each have their own.
    const from=fullSize(current),to=fullSize(next),by=to-from
    if(older&&!current.ensemble)assert.ok(by<=3&&(by>=-3||to>=11),where+': '+from+' → '+to)
    else{voices++;near+=Math.abs(by)<=3;assert.ok(Math.abs(by)<=8,where+': '+from+' → '+to)}
    assert.notEqual(next.name,current.name)
    assert.deepEqual(recallDiscovery(seed+1,55,8,next.discoveryOptions),next)
  }
  assert.ok(near>=.9*voices,near+' of '+voices)
  // A preset has no shuffle mood: More like this lets the mood vary but keeps the rest.
  assert.equal(moodOf(preset('Sixfold')),undefined)
  assert.equal(likeRequest(preset('Sixfold'),shuffleDefaults).mood,undefined)
  assert.equal(moodOf(discoveryV6(9,55,{mood:'Ember'})),'Ember')
  assert.ok(likeRequest(discoveryV6(9,55),settings({keepSound:true})).sound,'Keep sound applies to More like this')
})

test('More like this from a Conversation or a Harmonograph keeps the kind, calm, and recalls exactly from its number, options and link',()=>{
  const kind=s=>s.conversation?'Conversation':s.harmonograph?'Harmonograph':s.ensemble?'Patterns':'Voices'
  // The two presets, and v7 numbers that drew each kind.
  const drawn=f=>seeds(400).map(seed=>discoveryV7(seed,55)).filter(s=>kind(s)===f).slice(0,3)
  const sources=[preset('Between the Words'),preset('Pendulum Garden'),...drawn('Conversation'),...drawn('Harmonograph')]
  assert.equal(sources.length,8)
  let n=0,calm=0
  for(const current of sources)for(const keep of [{},{keepSound:true,keepLook:true}])for(const seed of seeds(5).map(x=>x+3)){
    const request=likeRequest(current,settings(keep))
    const {scene:next,dropped}=buildShuffle(seed,55,request),where=current.name+' → '+next.name
    assert.deepEqual(dropped,[],where)
    assert.equal(kind(next),kind(current),where)
    assert.equal(next.discoveryVersion,8)
    assert.equal(next.root,current.root,where)
    if(moodOf(current))assert.equal(moodOf(next),moodOf(current),where)
    if(current.conversation){
      const a=current.conversation,b=next.conversation,family=ringFamilyOf(a.rings)
      if(family&&family!=='Primes')assert.equal(ringFamilyOf(b.rings),family,where)
      assert.ok(Math.abs(b.rings.length-a.rings.length)<=2||ringFamilyOf(b.rings)==='Fibonacci',where+' rings '+a.rings.length+' → '+b.rings.length)
      assert.ok(Math.abs(b.agree-a.agree)<=1,where+' agree '+a.agree+' → '+b.agree)
      assert.ok(Math.abs(b.canons-a.canons)<=1||b.canons<a.canons&&b.canons>=2,where+' canons '+a.canons+' → '+b.canons)
    }else{
      const a=current.harmonograph,b=next.harmonograph
      assert.ok(Math.abs(b.pens-a.pens)<=1,where+' pens '+a.pens+' → '+b.pens)
      assert.equal(b.ratios,a.ratios,where)
    }
    // Recalled exactly from its number and options, its link and the link's address.
    roundTrip(next)
    assert.deepEqual(recallDiscovery(seed,55,8,next.discoveryOptions),next,where)
    const {link,exact}=linkFor(next)
    assert.ok(exact&&link.options,where)
    const read=readLink(new URL(urlFor(link,'https://example.com/resonance/')).search)
    assert.deepEqual(plain(sceneOf(read.link,55)),plain(next),where)
    // Calm over ten minutes, waves included, as Shuffle's own Conversations and Harmonographs are.
    if(!Object.keys(keep).length){const r=analyze(next,{seconds:600});assert.ok(r.score>=93,where+' '+r.score);calm+=r.checks.every(c=>c.pass)}
    n++
  }
  assert.equal(n,80)
  assert.ok(calm>=.9*n/2,calm+' of '+n/2)
  // Voices and patterns ask as before: no kind.
  for(const current of [discoveryV6(9,55),preset('Sixfold')]){
    const o=likeRequest(current,shuffleDefaults)
    assert.equal(o.conversation,undefined);assert.equal(o.harmonograph,undefined);assert.ok(o.arrangement&&o.notes)
  }
  // The options are v7's alone and checked: bands low to high, in range, one kind.
  const talk=buildShuffle(5,55,likeRequest(preset('Between the Words'),shuffleDefaults)).scene
  for(const bad of [{conversation:{rings:[9,4]}},{conversation:{agree:[1,3]}},{conversation:{canons:[0,5]}},{conversation:{family:'Squares'}},
    {conversation:{rings:[6,8],extra:1}},{harmonograph:{pens:[0,2]}},{harmonograph:{ratios:'Sevenths'}},{conversation:{},harmonograph:{}},{conversation:[]}])
    assert.throws(()=>roundTrip({...talk,discoveryOptions:{key:1,...bad}}),JSON.stringify(bad))
  assert.throws(()=>roundTrip({...discoveryV6(5,55,{key:1}),discoveryOptions:{key:1,conversation:{rings:[6,8]}}}),'not for v6')
  assert.throws(()=>sceneOf({kind:'discovery',seed:5,version:6,options:talk.discoveryOptions},55),'a v6 link with a kind does not open')
})

test('history: Back and Forward return scenes as they were left; opening a scene drops Forward',()=>{
  const visit=(name,edit=0)=>{const s={...preset('Sixfold'),name,volume:40+edit};return {score:s,baseline:{...s,volume:40},slot:-1,past:edit?[{...s,volume:40}]:[],future:[]}}
  let t=emptyTrail()
  assert.equal(canGo(t,-1)||canGo(t,1),false)
  const a=visit('A',5),b=visit('B'),c=visit('C',2)
  t=leave(t,a,b.score)
  t=leave(t,b,c.score)
  assert.deepEqual(t.back.map(v=>v.score.name),['A','B'])
  let r=go(t,c,-1)
  assert.equal(r.target.score.name,'B')
  r=go(r.trail,r.target,-1)
  assert.deepEqual(r.target,a,'A comes back edited, with its undo step and Revert target')
  assert.equal(canGo(r.trail,-1),false)
  r=go(r.trail,{...a,score:{...a.score,volume:77}},1)
  assert.equal(r.target.score.name,'B')
  assert.equal(r.trail.back[0].score.volume,77,'edits made after going Back are kept too')
  assert.equal(canGo(r.trail,1),true)
  const d=visit('D')
  t=leave(r.trail,r.target,d.score)
  assert.equal(canGo(t,1),false,'opening a scene drops Forward')
  assert.deepEqual(t.back.map(v=>v.score.name),['A','B'])
  assert.equal(leave(t,d,d.score),t,'reopening the open scene unchanged adds nothing')
  for(let i=0;i<50;i++)t=leave(t,visit('S'+i),visit('S'+(i+1)).score)
  assert.equal(t.back.length,trailLimit-1,'about thirty scenes in memory')
  assert.deepEqual(keptScenes(t).map(s=>s.name),['S45','S46','S47','S48','S49'])
  assert.equal(keptScenes(t).length,keptVisits)
  const huge=leave(t,{...visit('big'),score:{...visit('big').score,name:'x'.repeat(keptBudget)}},visit('after').score)
  assert.deepEqual(keptScenes(huge),[],'never more than its share of storage')
  const restored=restoreTrail(keptScenes(t).map(roundTrip))
  assert.deepEqual(restored.back.map(v=>v.score.name),['S45','S46','S47','S48','S49'])
  assert.equal(go(restored,visit('now'),-1).target.score.name,'S49')
})

// Add as layer: the layer plays in the main scene's harmony. Its pitches are
// clean-ladder notes of the main scene's chord at that moment (v4 main), or
// tones of the main scene's chord and scale (any main), whatever key the
// layer was shuffled in.
test('Add as layer stacks a lighter, quieter shape that plays in the main scene\'s harmony',()=>{
  const m=n=>((n%12)+12)%12
  let checked=0
  for(const master of [discoveryV6(4,55),discoveryV6(77,55,{arrangement:'Patterns'}),discoveryV6(123,55,{arrangement:'Patterns'}),preset('Sixfold'),preset('Long Arc'),preset('Prism'),preset('Japanese Garden')]){
    for(const arrangement of ['Voices','Patterns']){
      const req={...layerRequest(master,settings({arrangement})),key:m(master.root+5)}
      const layered=addAsLayer(master,buildShuffle(11,55,req).scene)
      const where=master.name+' + '+arrangement
      assert.deepEqual(roundTrip(layered),layered,where+': valid')
      assert.equal(artLayers(layered).length,artLayers(master).length+1)
      const art=layered.stack.at(-1)
      assert.ok(art.id>0&&art.content&&!art.content.stack&&art.title.length<=40)
      assert.ok(art.level<100&&art.sx<1&&art.sy<1&&(art.x||art.y),where+': smaller, off-centre and quieter')
      if(!art.content.ensemble)assert.ok(art.content.count>=8&&art.content.count<=14,String(art.content.count))
      const main=master
      // Voices only over a clean (v4) ladder; elsewhere the layer is a pattern fitted to the main chords.
      assert.equal(!art.content.ensemble,cleanVoices(main)&&arrangement==='Voices',where)
      if(!art.content.ensemble){
        // Seated on the main scene's upper lanes: no sounding voice in the main bass, each in its lane's register.
        const kit=soundOf(buildShuffle(11,55,req).scene)
        for(let i=0;i<art.content.count;i++){
          const l=art.content.layers[i],band=bandOf(main.ladderGroups[laneGroup(main.ladderGroups,i+l.degree).group])
          assert.ok(band==='bass'?l.muted:!l.muted&&l.sound===bandSound(kit,band)&&!l.role,`${where}: voice ${i} in ${band}`)
        }
        assert.ok(art.content.layers.slice(0,art.content.count).filter(l=>!l.muted).length>=6,where+': most of the layer sounds')
      }
      const {score,ratio}=artClock(layered,art)
      // Over every main chord: a voices layer's voices each hold their own note, and a phrase stays in register.
      for(const [c] of (main.progression??[0]).entries()){
        const beat=(c+.5)*chordLength(main)
        const live=Array.from({length:score.ensemble?score.ensemble.notes:score.count},(_,i)=>i).filter(i=>score.ensemble||!score.layers[i].muted)
        const pitches=live.map(i=>note(score,i,0,beat,main).midi)
        // Voice groups may share a note with each other, never within one (the main scene's groups set the lanes).
        const rank=i=>i+score.layers[i].degree
        if(!score.ensemble)for(const g of new Set(live.map(i=>group(main,rank(i))))){
          const own=pitches.filter((_,j)=>group(main,rank(live[j]))===g)
          assert.equal(new Set(own).size,own.length,`${where}: chord ${c}, group ${g}: ${own}`)
        }
        assert.ok(pitches.every(x=>x>=40&&x<=96),`${where}: chord ${c}: ${pitches} outside E2–C7`)
      }
      const span=(main.progression?.length??1)*chordLength(main)
      for(const hit of crossings(score,0,span*ratio).slice(0,400)){
        const beat=hit.beat/ratio,chord=chordAt(main,beat),{midi}=note(score,hit.i,hit.k,beat,main)
        const scalePcs=scales[main.scale].map(x=>m(main.root+x))
        const allowed=new Set([...chord.pad.map(m),m(chord.bass),...scalePcs])
        assert.ok(allowed.has(m(midi)),`${where}: ${midi} at beat ${beat.toFixed(1)} outside ${chord.name}`)
        if(main.cleanLadder&&!score.ensemble){
          const root=chord.custom?.root??main.root+scales[main.scale][chord.degree%scales[main.scale].length]
          const pool=ladderTones(chord.pad.map(m),chord.bass,root,scalePcs,[chord.bass,...chord.pad])
          assert.ok(pool.includes(midi),`${where}: ${midi} is a clean-ladder note of ${chord.name}`)
        }
        checked++
      }
    }
  }
  assert.ok(checked>1000,'non-vacuous: '+checked)
  // Lighter and at half speed: with two added layers a v4 scene strikes no
  // more than the calm bar's mean (three a second) over ten minutes. A third
  // can reach it (3.03 measured); stacking more is the listener's choice.
  const rate=(s,secs=600)=>{
    let n=0
    for(const a of artLayers(s)){
      const {score,ratio}=artClock(s,a)
      n+=crossings(score,0,secs*playbackBpm(s)/60*ratio).filter(h=>score.ensemble||!score.layers[h.i].muted).length
    }
    return n/secs
  }
  for(const seed of seeds(6)){
    const master=discoveryV6(seed,55)
    let s=master
    for(let k=1;k<=2;k++)s=addAsLayer(s,buildShuffle(seed+k,55,layerRequest(master,shuffleDefaults)).scene)
    assert.ok(rate(s)<=calm.perSecondMean,`${master.name} + 2 layers: ${rate(s).toFixed(2)} strikes a second`)
    // The added layers (a v6 scene may already hold its own, at the main speed).
    assert.ok(s.stack.slice(artLayers(master).length).every(a=>a.rate===.5))
  }
  // Up to the shape layer limit.
  let full=discoveryV6(4,55)
  for(let i=1;i<maxArtLayers;i++)full=addAsLayer(full,discoveryV6(100+i,55,{notes:[8,10]}))
  assert.equal(artLayers(full).length,maxArtLayers)
  assert.equal(canAddLayer(full),false)
  assert.equal(addAsLayer(full,discoveryV6(1,55)),full)
  assert.deepEqual(roundTrip(full),full)
  assert.equal(new Set(full.stack.map(a=>a.x+','+a.y)).size,maxArtLayers,'each layer sits in its own place')
})
