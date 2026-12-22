// Shuffle's Notes range past 30 (Discovery v4 options): a request above what
// one clean ladder or the phrase table holds grows the scene to a size drawn
// in the range, so recallDiscovery(seed, volume, 4, options) rebuilds it
// exactly. Voices grow as raising the voice count does (withVoices), then the
// added groups are timed as slower canons of the waves they copy, thinned by
// a fixed rest pattern where no slow run is free, so the scene stays under
// the unchanged calm bar (3 strikes a second). Patterns gain groups or copies
// of the phrase. The Notes range reaches this device's voice cap (88 on a
// computer, 48 on a phone). Requests up to 30 build exactly what they did.
import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,onsets} from '../src/engine/musicality.ts'
import {chordLength,playbackBpm,note,laneGroup,maxVoices,withVoices} from '../src/engine/score.ts'
import {discoveryV4,recallDiscovery,moods,minGrownPhrase,patternFits,grownStrikes} from '../src/engine/discovery.ts'
import {population} from '../src/engine/ensemble.ts'
import {validateScore} from '../src/engine/library.ts'
import {phoneVoices} from '../src/engine/audio.ts'
import {shuffleDefaults,shuffleRequest,cleanSettings,likeRequest,mostNotes,buildShuffle,fewestNotes} from '../src/engine/shuffle.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*397%100000+7)
const json=s=>JSON.stringify(s)
const size=s=>s.ensemble?population(s.ensemble):s.count
const cycle=s=>{
  if(s.ensemble)return {}
  const span=Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s))
  return {seconds:span,maxSeconds:span}
}
const arrangements=[undefined,'Voices','Patterns']
const named=a=>a??'Any'
const ranges=[[40,60],[60,88]]

test('steered past 30: exact recall, valid, and the count lands in the range (seeds 11, 222, 3333 and more)',()=>{
  for(const notes of [...ranges,[20,88],[30,88],[50,60],[88,88]])for(const arrangement of arrangements)
    for(const seed of [11,222,3333,...seeds(12)]){
      const o={notes,...(arrangement?{arrangement}:{})},where=`${seed} ${json(o)}`
      const s=recallDiscovery(seed,55,4,o)
      assert.equal(json(recallDiscovery(seed,55,4,o)),json(s),where)
      assert.equal(json(validateScore(JSON.parse(json(s)))),json(s),where)
      assert.deepEqual(s.discoveryOptions,o,where)
      // A Patterns request no phrase reaches exactly (88) takes the largest size under it.
      if(arrangement==='Patterns'&&notes[0]===88)assert.ok(size(s)>=60&&size(s)<=88,`${where}: ${size(s)}`)
      else assert.ok(size(s)>=notes[0]&&size(s)<=notes[1],`${where}: ${size(s)}`)
      if(!s.ensemble)assert.ok(s.layers.length>=s.count&&s.ladderGroups.reduce((a,g)=>a+g.size,0)>=s.count,where)
    }
  // The reported cases: 30–34 voices before.
  for(const seed of [11,222,3333]){
    assert.ok(recallDiscovery(seed,55,4,{notes:[40,60]}).count>=40)
    assert.ok(recallDiscovery(seed,55,4,{notes:[60,88]}).count>=60)
  }
})

test('requests up to 30 are untouched: no grown groups, no copies, and plain numbers keep their fixtures',()=>{
  for(const notes of [[8,14],[20,30],[29,30],[16,18],[8,30]])for(const arrangement of arrangements)for(const seed of seeds(40)){
    const s=recallDiscovery(seed,55,4,{notes,...(arrangement?{arrangement}:{})})
    if(s.ensemble)assert.equal(s.ensemble.copies,1)
    else assert.ok(s.count<=30&&!s.ladderGroups.some(g=>g.copy)&&s.layers.slice(0,s.count).every(l=>!l.steps),`${seed} ${notes}`)
  }
  // Arrangement Any over a small range still gives patterns (Add as layer asks [8, 14]).
  assert.ok(seeds(60).some(seed=>recallDiscovery(seed,55,4,{notes:[8,14]}).ensemble))
})

test('a grown voices scene is the generated scene raised by withVoices, its added groups re-timed as slower canons',()=>{
  for(const seed of seeds(20)){
    const s=recallDiscovery(seed,55,4,{notes:[60,88],arrangement:'Voices'})
    const own=s.ladderGroups.filter(g=>!g.copy),lanes=own.reduce((a,g)=>a+g.size,0)
    assert.ok(own.length>=3&&lanes<=42&&s.count>lanes,String(seed))
    // Groups are the generated ones, then copies of its waves, as raising the voice count builds them.
    assert.deepEqual(s.ladderGroups,withVoices({...s,ladderGroups:own},s.count).ladderGroups??own)
    const d=s.sweeps,turns=s.layers.slice(0,s.count).map(l=>l.turns)
    assert.equal(new Set(turns).size,s.count,`${seed}: every voice has its own speed`)
    let from=lanes
    for(const g of s.ladderGroups.filter(g=>g.copy)){
      const run=turns.slice(from,from+g.size),wave=s.layers[from]
      // A run d apart, so the copy lines up at the scene's sweep events.
      assert.ok(run.every((n,j)=>!j||n-run[j-1]===d),`${seed}: ${run}`)
      // A fixed rest pattern: strike once, then rest, never randomly.
      const steps=wave.steps??[{}]
      assert.ok(!steps[0].rest&&steps.slice(1).every(x=>x.rest&&x.probability===undefined),json(steps))
      assert.ok(s.layers.slice(from,from+g.size).every(l=>json(l.steps??[{}])===json(steps)&&l.sound===wave.sound))
      from+=g.size
    }
  }
})

// The calm bar over the whole cycle for every mood and arrangement, at
// [40, 60] and [60, 88]: one note per voice within its group, no pad rubs,
// melody within E2–C7 (bass from E1), density under the unchanged 3 a second.
test('steered past 30, every mood × arrangement: the calm bar, no pad rubs, distinct notes in each group, register',()=>{
  let struck=0,grown=0
  for(const notes of ranges)for(const arrangement of arrangements)for(const mood of moods)for(const seed of seeds(6)){
    const o={notes,mood,...(arrangement?{arrangement}:{})},where=`${seed} ${json(o)}`
    const s=recallDiscovery(seed,55,4,o),r=analyze(s,cycle(s))
    struck+=r.onsets
    if(!s.ensemble&&s.ladderGroups.some(g=>g.copy))grown++
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],where)
    assert.equal(r.harmony.bedRubClusters,0,`${where}: pad rubs`)
    assert.equal(r.pitch.duplicateVoices,0,where)
    assert.ok(r.rhythm.perSecondMean<=grownStrikes+.05,`${where}: ${r.rhythm.perSecondMean} strikes a second`)
    // Every voice and pattern note, at the start and the middle of every chord.
    const beats=[0,...(s.progression??[]).map((_,c)=>(c+.5)*chordLength(s))]
    for(let i=0;i<size(s);i++)for(const b of beats)for(let k=0;k<2;k++){
      const midi=note(s,i,k,b).midi,bass=!s.ensemble&&s.layers[i].role==='Bass'
      assert.ok(bass?midi>=28&&midi<=96:midi>=40&&midi<=96,`${where}: voice ${i} on ${midi}`)
    }
    // Within each group (a pattern line, a voice group): one voice per note.
    for(const b of beats){
      const by=new Map()
      for(let i=0;i<size(s);i++){
        const g=s.ensemble?Math.floor(i/s.ensemble.notes):laneGroup(s.ladderGroups,i).group
        if(!s.ensemble&&s.layers[i].role==='Bass')continue
        const m=note(s,i,0,b).midi,seen=by.get(g)??new Set()
        assert.ok(!seen.has(m),`${where}: group ${g} doubles ${m}`)
        seen.add(m);by.set(g,seen)
      }
    }
    // Every counted voice sounds within one cycle, rests and all.
    if(!s.ensemble)assert.equal(new Set(onsets(s,{seconds:s.seconds,maxSeconds:s.seconds}).map(x=>x.i)).size,s.count,`${where}: a voice never sounds`)
  }
  assert.ok(struck>300000&&grown>50,`non-vacuous: ${struck} strikes, ${grown} grown voices scenes`)
})

// Many lines of a short phrase meet in every pair of its notes: before grown
// phrases kept only pairs as clean as a clean ladder's, roughness at
// coincidences passed the bar in up to 4 % of these (0.62–0.83).
test('grown patterns, 100 seeds × every mood at [50, 60], [60, 88] and [88, 88]: the whole calm bar',()=>{
  let lines=0
  for(const notes of [[50,60],[60,88],[88,88]])for(const mood of moods)for(const seed of seeds(100)){
    const s=recallDiscovery(seed,55,4,{notes,mood,arrangement:'Patterns'}),r=analyze(s),p=s.ensemble
    lines=Math.max(lines,p.groups*p.copies)
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],`${seed} ${mood} ${notes}`)
    assert.equal(r.harmony.bedRubClusters,0)
  }
  assert.ok(lines>=30,String(lines))
})

test('patterns grow by groups and copies within the table; with Any, a short phrase gives way to voices',()=>{
  assert.deepEqual(patternFits(5,6,[40,60]),[[8,1],[9,1],[10,1],[11,1],[12,1],[4,2],[5,2],[6,2],[4,3]].filter(([g])=>g>=6))
  for(const seed of seeds(60)){
    const s=recallDiscovery(seed,55,4,{notes:[60,88],arrangement:'Patterns'}),p=s.ensemble
    assert.ok(p.groups<=12&&p.copies<=3&&p.copy===p.copies&&p.group===p.groups,json(p))
    assert.equal(new Set(p.motif).size,p.motif.length)
  }
  // With arrangement Any, a phrase under five notes never repeats past 30: those shuffles are voices.
  for(const seed of seeds(200)){
    const s=recallDiscovery(seed,55,4,{notes:[60,88]})
    if(s.ensemble)assert.ok(s.ensemble.notes>=minGrownPhrase,String(seed))
  }
  // A size no phrase reaches, with arrangement Any: voices, exactly.
  for(const seed of seeds(20))assert.equal(size(recallDiscovery(seed,55,4,{notes:[61,61]})),61)
})

test('Notes range reaches the device cap: 88 on a computer, 48 on a phone; requests are clamped, scenes recall anywhere',t=>{
  assert.equal(mostNotes(),maxVoices)
  const big=buildShuffle(4242,55,shuffleRequest({...shuffleDefaults,notes:[80,88]},discoveryV4(1,55))).scene
  assert.ok(big.count>=80&&big.count<=88)
  const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile',hardwareConcurrency:6,maxTouchPoints:5}})
  t.after(()=>Object.defineProperty(globalThis,'navigator',previous))
  assert.equal(mostNotes(),phoneVoices)
  assert.equal(phoneVoices,48)
  // Settings stored on a computer are clamped on the phone, and so is any request.
  assert.deepEqual(cleanSettings({notes:[60,88]}).notes,[48,48])
  assert.deepEqual(cleanSettings({notes:[fewestNotes,88]}).notes,[fewestNotes,48])
  assert.deepEqual(shuffleRequest({...shuffleDefaults,notes:[40,88]},big).notes,[40,48])
  const phone=buildShuffle(4242,55,shuffleRequest({...shuffleDefaults,notes:[40,88]},big))
  assert.deepEqual(phone.dropped,[])
  assert.ok(phone.scene.count>=40&&phone.scene.count<=48,String(phone.scene.count))
  assert.ok(likeRequest(big,shuffleDefaults).notes[1]<=48)
  // A computer's 88-voice scene recalls exactly on the phone, and keeps its voices.
  assert.equal(json(recallDiscovery(big.seed,big.volume,big.discoveryVersion,big.discoveryOptions)),json(big))
})
