// Discovery v8 (Shuffle) and Random v2 (Randomize): every voice has a note of its own, and scenes are fuller
// (docs/musicality.md). Pins, the no-repeat rule at every chord, voice counts, the newer material in proportion,
// the calm bar, steering, links and stories. Older versions keep their own tests and fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {note} from '../src/engine/score.ts'
import {discoveryV7,discoveryV8,recallDiscovery,surprise,v8Families,v8Family,v8Paths,moods} from '../src/engine/discovery.ts'
import {palettePairs,randomV1,randomV2,recallRandom,randomSize} from '../src/engine/randomize.ts'
import {validateScore} from '../src/engine/library.ts'
import {artClock,artLayers} from '../src/engine/art.ts'
import {analyze,chordSlots,clusters,events,stackOnsets} from '../src/engine/musicality.ts'
import {lookOf,soundOf} from '../src/engine/kits.ts'
import {latestVersion,linkFor,readLink,readTyped,sceneOf,shareInfo,urlFor} from '../src/engine/share.ts'
import {rhythmKit} from '../src/engine/shuffle.ts'
import {storyOf} from '../src/engine/story.ts'

const page='https://example.com/resonance/'
const plain=s=>JSON.parse(JSON.stringify(s))
const seeds=(n,step=197)=>Array.from({length:n},(_,i)=>i*step%100000)
const shuffles=seeds(400).map(seed=>({seed,s:discoveryV8(seed,55)})),randoms=seeds(400).map(seed=>({seed,s:randomV2(seed,55)}))
const apart=s=>s.conversation||s.harmonograph
// What each part plays: one note for each voice, and one for each note of a phrase (its copies are the same note).
// A conversation's or a pen's own notes are chosen as it goes, in a range of their own: the waves keep out of it.
const partNotes=(s,beat)=>artLayers(s).slice(apart(s)?1:0).map(a=>{
  const c=artClock(s,a).score
  return Array.from({length:c.ensemble?c.ensemble.notes:c.count},(_,i)=>note(c,i,0,beat,s).midi+a.transpose)
})
const inside=(s,m)=>{const c=apart(s);return !!c&&m>=c.low&&m<=c.high}
const repeats=s=>chordSlots(s).filter(beat=>{const all=partNotes(s,beat).flat();return new Set(all).size<all.length||all.some(m=>inside(s,m))}).length
const sizeOf=s=>(s.conversation?s.conversation.rings.length:s.harmonograph?2*s.harmonograph.pens:randomSize(s))+(s.stack??[]).reduce((n,a)=>n+(a.content?randomSize(a.content):0),0)
// Strikes in a row on one pitch, a note's own copies apart.
function twice(s){
  const hits=clusters(stackOnsets(s,{seconds:240,maxSeconds:240})).flatMap(events)
  const same=hits.filter((h,j)=>j&&h.midi===hits[j-1].midi&&!(h.written===hits[j-1].written&&h.i!==hits[j-1].i)).length
  return hits.length>1?same/(hits.length-1):0
}
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const recalls=(s,again)=>{assert.deepEqual(validateScore(plain(s)),s);assert.deepEqual(again,s)}

test('v8 and r2 numbers are pinned and are what Shuffle and Randomize draw; older numbers recall as before',()=>{
  const pins=name=>Object.entries(JSON.parse(readFileSync(new URL('./fixtures/'+name+'.json',import.meta.url),'utf8')))
  for(const [key,{options,scene}] of pins('discovery-v8'))assert.equal(JSON.stringify(discoveryV8(+key.split(' ')[0],55,options)),JSON.stringify(scene),'v8 '+key)
  for(const [key,{options,scene}] of pins('random-v2'))assert.equal(JSON.stringify(randomV2(+key.split(' ')[0],55,options)),JSON.stringify(scene),'r2 '+key)
  assert.deepEqual(new Set(pins('discovery-v8').map(([,{scene}])=>v8Family(scene))),new Set(v8Families),'every family is pinned')
  assert.equal(latestVersion,8)
  assert.equal(surprise(33).discoveryVersion,8)
  assert.deepEqual(recallDiscovery(41207,40),discoveryV8(41207,40))
  assert.deepEqual(recallDiscovery(41207,40,7),discoveryV7(41207,40))
  assert.deepEqual(recallRandom(41207,40),randomV2(41207,40))
  assert.deepEqual(recallRandom(41207,40,1),randomV1(41207,40))
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV8(bad,50))
})

test('no note is ever shared: 400 shuffles and 400 random scenes, every part, every chord, and no note strikes twice running',t=>{
  for(const [name,list] of [['Shuffle',shuffles],['Randomize',randoms]]){
    const scenes=list.filter(({s})=>!apart(s))
    for(const {seed,s} of list)assert.equal(repeats(s),0,name+' '+seed+' '+s.name)
    const share=mean(scenes.slice(0,120).map(({s})=>twice(s)))
    t.diagnostic(name+': the same note twice running '+(100*share).toFixed(2)+' %')
    assert.ok(share<.015,name+' '+share)
  }
})

test('scenes are full: 12 to 48 voices or notes in a shuffle, 12 to 72 in a random scene, single pens included',()=>{
  for(const [list,most] of [[shuffles,48],[randoms,72]]){
    const sizes=list.map(({s})=>sizeOf(s)).sort((a,b)=>a-b)
    assert.ok(sizes[0]>=12&&sizes.at(-1)<=most,sizes[0]+' to '+sizes.at(-1))
    // Copies aside, a phrase alone never comes down to a handful of notes.
    assert.ok(list.every(({s})=>!s.ensemble||s.stack||s.ensemble.notes>=8))
    assert.ok(sizes[sizes.length>>1]>=16,'half have '+sizes[sizes.length>>1]+' or more')
  }
  assert.ok(shuffles.every(({s})=>!apart(s)||s.stack),'a conversation or a drawing always has a wave with it')
})

test('no kind of scene takes over: every family comes, choirs stay under a fifth, and the newer material is in proportion',()=>{
  const share=(list,f)=>list.filter(({s})=>f(s)).length/list.length
  for(const f of v8Families)assert.ok(share(shuffles,s=>v8Family(s)===f)>=.02&&share(shuffles,s=>v8Family(s)===f)<=.15,f)
  assert.ok(share(shuffles,apart)>=.07&&share(shuffles,apart)<=.14)
  for(const list of [shuffles,randoms]){
    for(const [path] of v8Paths)assert.ok(share(list,s=>s.ensemble?.path===path)>.005,path)
    assert.ok(share(list,s=>s.ensemble?.parting)>=.1&&share(list,s=>s.ensemble?.parting)<=.22)
    assert.ok(list.every(({s})=>!s.ensemble||!s.ensemble.parting===(s.ensemble.copies===1)&&s.ensemble.groups===1),'copies always part and reunite')
    // No backdrop named is Currents.
    for(const [b,low,high] of [[undefined,.32,.48],['Chord light',.23,.4],['Tide',.18,.34]]){const of=share(list,s=>s.backdrop===b);assert.ok(of>=low&&of<=high,b+' '+of)}
    assert.ok(share(list,s=>s.motion)>=.6&&share(list,s=>s.motion)<=.95)
    assert.ok(share(list,s=>s.chordSwell)>=.4&&share(list,s=>s.chordSwell)<=.7)
    assert.ok(share(list,s=>JSON.stringify(s).includes('Grand Piano'))>=.12)
    // Echo costs the most to draw: seldom, and only over one small pattern.
    assert.ok(share(list,s=>s.backdrop==='Echo')<=.05&&list.every(({s})=>s.backdrop!=='Echo'||s.ensemble&&!s.stack&&sizeOf(s)<=32))
  }
})

test('a second part takes the scene’s look: its palette or one that goes with it, never the default by accident',()=>{
  for(const list of [shuffles,randoms]){
    const parts=list.flatMap(({seed,s})=>(s.stack??[]).filter(a=>a.content).map(a=>({seed,s,c:a.content})))
    for(const {seed,s,c} of parts){
      assert.ok(c.palette===s.palette||s.randomVersion&&palettePairs[s.palette].includes(c.palette),seed+' '+s.palette+' '+c.palette)
      for(const k of ['trail','glow','links'])assert.equal(c[k],s[k],seed+' '+k)
      assert.equal(!!c.chains,!!s.chains,seed+' chains')
    }
    assert.ok(parts.filter(({s,c})=>c.palette==='Aurora'&&s.palette!=='Aurora').length<.25*parts.length)
  }
  // A kept look covers every part.
  const look=lookOf(discoveryV7(394,55))
  for(const seed of seeds(40))for(const a of randomV2(seed,55,{look}).stack??[])if(a.content)assert.equal(a.content.palette,look.fields.palette)
  const phrases=randoms.filter(({s})=>s.ensemble&&!s.ensemble.parting)
  assert.ok(phrases.length>=.15*randoms.length&&phrases.length<=.25*randoms.length,phrases.length+' of two phrases')
  assert.ok(phrases.every(({s})=>s.ensemble.notes>=7&&s.ensemble.notes+s.stack[1].content.ensemble.notes>=15))
})

test('the calm bar holds: nearly every shuffle meets all of it and none strays far; random scenes stay close',t=>{
  for(const [name,list,all,least] of [['Shuffle',shuffles,.95,95],['Randomize',randoms,.85,88]]){
    let clean=0
    const scenes=list.slice(0,120)
    for(const {seed,s} of scenes){
      const r=analyze(s,apart(s)?{seconds:600}:{seconds:Math.min(1200,s.seconds),maxSeconds:1200}),missed=r.checks.filter(c=>!c.pass).map(c=>c.id+' '+c.value)
      if(!missed.length)clean++
      assert.ok(r.score>=least,name+' '+seed+' '+r.score+': '+missed)
      assert.ok(r.rhythm.perSecondMean<=3,name+' '+seed+' strikes '+r.rhythm.perSecondMean+' a second')
    }
    t.diagnostic(name+': '+clean+' of '+scenes.length+' meet every check')
    assert.ok(clean>=all*scenes.length,name+' '+clean)
  }
})

test('steered shuffles and kept parts rebuild exactly from their options and link, each voice still on its own note',()=>{
  const from=discoveryV7(394,55),kit={sound:soundOf(from),look:lookOf(from)}
  const asked=[...moods.map(mood=>({mood})),{key:4},{arrangement:'Voices'},{arrangement:'Patterns'},{notes:[8,12]},{notes:[14,20]},{notes:[30,60],arrangement:'Patterns'},{notes:[20,26],arrangement:'Voices'},kit,{...kit,arrangement:'Voices'}]
  for(const [k,request] of asked.entries())for(const seed of seeds(8,7919)){
    const s=discoveryV8(seed,55,request),where=JSON.stringify(request).slice(0,60)+' '+seed
    recalls(s,discoveryV8(seed,55,s.discoveryOptions))
    if(!apart(s))assert.equal(repeats(s),0,where)
    if(request.arrangement)assert.equal(!!s.ensemble,request.arrangement==='Patterns',where)
    if(request.key!==undefined)assert.equal(s.root,request.key)
    // A range the voices cannot fill with notes of their own gives fewer, never doubles.
    if(request.notes)assert.ok(sizeOf(s)<=request.notes[1]&&(sizeOf(s)>=request.notes[0]||request.arrangement==='Voices'&&sizeOf(s)>=11),where+' '+sizeOf(s))
    if(request.look&&!s.ensemble)assert.equal(s.view,request.look.view)
    if(!(seed%3)&&k%4===0){const {link,exact}=linkFor(s);assert.ok(exact);assert.deepEqual(sceneOf(readLink(new URL(urlFor(link,page)).search).link,55),s)}
  }
  // Past what one instrument range holds, voices come as copies of a wave, as v5 to v7 make them.
  const many=discoveryV8(5,55,{notes:[60,88],arrangement:'Voices'})
  assert.ok(many.count>=60);recalls(many,discoveryV8(5,55,many.discoveryOptions))
  // Keep rhythm: the lent turns, each on a note of its own while they can be.
  const small=shuffles.find(({s})=>v8Family(s)==='Two paces').s,kept=discoveryV8(77,55,{keepRhythmFrom:small}),turns=s=>s.layers.slice(0,s.count).map(l=>l.turns).sort((a,b)=>a-b)
  assert.deepEqual(turns(kept),turns(small));assert.equal(repeats(kept),0);recalls(kept,discoveryV8(77,55,kept.discoveryOptions))
})

test('Randomize keeps the key, sound, look and rhythm, fits a phone, and an r1 or r2 number opens as typed',()=>{
  const from=discoveryV8(shuffles.find(({s})=>v8Family(s)==='Arms').seed,55),options={key:from.root,sound:soundOf(from),look:lookOf(from),rhythm:rhythmKit(from)}
  for(const seed of seeds(20,7919)){
    const s=randomV2(seed,55,options)
    recalls(s,randomV2(seed,55,s.randomOptions))
    assert.deepEqual([s.root,s.view,s.count,s.palette,s.space],[from.root,from.view,from.count,from.palette,from.space])
    assert.deepEqual(s.layers.slice(0,s.count).map(l=>l.turns).sort((a,b)=>a-b),options.rhythm.turns.toSorted((a,b)=>a-b))
    const phone=randomV2(seed,55,{most:48})
    assert.ok(sizeOf(phone)<=48&&sizeOf(phone)>=12,String(sizeOf(phone)));assert.equal(repeats(phone),0);recalls(phone,randomV2(seed,55,{most:48}))
  }
  const s=randomV2(123456,40),{link,exact}=linkFor(s)
  assert.ok(exact);assert.equal(urlFor(link,page),page+'?r=123456&rv=2')
  assert.deepEqual(readTyped('Random #123456',8),{link})
  assert.deepEqual(readTyped('random 123456 r1',8),{link:{...link,version:1}})
  assert.match(shareInfo(s,page).note,/type Random 123456 r2 into Open discovery/)
})

test('a generated scene’s story says what is true of it: notes of their own, copies that part, and the second part',()=>{
  for(const {s} of [...shuffles.slice(0,60),...randoms.slice(0,60)]){
    const told=storyOf(s),p=s.ensemble
    assert.match(told.why[0],s.randomVersion?/^Randomize drew .*note of its own/:apart(s)?/^Shuffle built/:/^Shuffle built .*each voice a note of its own/)
    if(s.stack)assert.match(told.line,/[Hh]igher|above|low set|high set/)
    assert.ok(p?.parting||!/copies/.test(JSON.stringify([told.line,told.listen,told.watch])))
    if(p?.parting){assert.match(told.line,new RegExp('copies of each note.* after '+p.parting.laps+' laps'));assert.match(told.watch,/part, .*close up again|spread along the path, and close up again/)}
    assert.ok(!/Nobody checked|Each group keeps/.test(JSON.stringify([told.line,told.why,told.listen,told.watch])))
  }
})
