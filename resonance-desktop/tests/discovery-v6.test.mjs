// Discovery v6: many structures over every view (docs/musicality.md,
// "Structure (Discovery v6)"). Distribution, the whole-number design of each
// family, the legible start, the calm bar (shape layers heard with the main
// scene) and options. v1–v5 keep their own tests and fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chordWindow,chordAt,note,playbackBpm,chordLength} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery,surprise,structureOf,v6Family,v6Families,v6Stacked,v6Arms,v6Fan,v6Octaves,progressionBank} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {crossings,cycleBeats,phase} from '../src/engine/rhythm.ts'
import {population,ensembleRate,pathGate} from '../src/engine/ensemble.ts'
import {artClock} from '../src/engine/art.ts'
import {analyze,sweepOrder,sweepWindow} from '../src/engine/musicality.ts'
import {soundOf,lookOf} from '../src/engine/kits.ts'
import {voiceLanes,lanePoint} from '../src/visualizers/lanes.ts'
import {ensembleLanes,noteSlots,patternBody} from '../src/visualizers/ensemble.ts'
import {stages,round,bandsOf,measure,wrap,reach} from './layout-helpers.mjs'

const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)
const memo=new Map()
const v6=seed=>{if(!memo.has(seed))memo.set(seed,discoveryV6(seed,55));return memo.get(seed)}
const all=seeds(500).map(seed=>({seed,s:v6(seed)}))
const pinned=JSON.parse(readFileSync(new URL('./fixtures/discovery-v6.json',import.meta.url),'utf8'))
const pinnedOptions={steered:{mood:'Ember',key:2,arrangement:'Voices',notes:[16,18]},patterns:{arrangement:'Patterns'},large:{notes:[60,88],arrangement:'Voices'}}
const swings=view=>view==='Pendulums'||view==='Strings'?2:1
const moodOf=s=>progressionBank.find(p=>p.name===s.name.split(' · ')[1]).mood
// The kind a scene is counted under: its view, or its pattern's path.
const kindOf=s=>s.ensemble?s.ensemble.path+' path':s.view
const layerOf=s=>s.stack?.find(a=>a.id)
// Each layer as it plays (artClock): the main scene first.
const played=s=>(s.stack??[{id:0}]).map(a=>a.id?artClock(s,a).score:s)

// Shuffle moved to v7 (discovery-v7.test.mjs); v6 numbers recall as v6.
test('v6 is deterministic, Recall keeps it, v5 and older still recall as before',()=>{
  const a=discoveryV6(41207,40)
  discoveryV6(3,9);surprise(12);discoveryV5(41207,40)
  assert.deepEqual(discoveryV6(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,6),a)
  assert.equal(a.discoveryVersion,6)
  assert.equal(surprise(33).discoveryVersion,7)
  assert.equal(recallDiscovery(41207,40,5).discoveryVersion,5)
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV6(bad,50))
})

test('v6 numbers are pinned: a v6 number recalls the same scene forever',()=>{
  for(const [key,scene] of Object.entries(pinned)){
    const seed=Number(key.split(' ').at(-1)),kind=key.split(' ')[0]
    assert.equal(JSON.stringify(discoveryV6(seed,55,pinnedOptions[kind])),JSON.stringify(scene),key)
  }
  // The pins cover every family.
  assert.deepEqual([...new Set(Object.values(pinned).map(v6Family))].sort(),[...v6Families].sort())
})

test('Shuffle spreads over every view, path and family (500 seeds)',t=>{
  const count=(f)=>{const m=new Map();for(const {s} of all){const k=f(s);m.set(k,(m.get(k)??0)+1)};return m}
  const kinds=count(kindOf),families=count(v6Family),n=all.length
  const share=(m,k)=>m.get(k)/n
  t.diagnostic('views and paths: '+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(100*v/n).toFixed(1)+'%').join(', '))
  t.diagnostic('families: '+[...families].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(100*v/n).toFixed(1)+'%').join(', '))
  for(const k of kinds.keys())assert.ok(share(kinds,k)<=.2,k+' '+share(kinds,k))
  assert.ok([...kinds.keys()].filter(k=>share(kinds,k)>=.04).length>=8,JSON.stringify([...kinds]))
  assert.ok([...families.keys()].filter(f=>f&&share(families,f)>=.05).length>=6,JSON.stringify([...families]))
  assert.deepEqual([...families.keys()].filter(f=>!f),[],'every scene is one of the families')
  // Every view is drawn, Lissajous sparingly.
  for(const view of ['Orbits','Pendulums','Strings','Cascade','Ripples','Lissajous'])assert.ok(kinds.get(view)>0,view)
  assert.ok(share(kinds,'Lissajous')<=.06)
  const stacked=all.filter(({s})=>s.stack).length/n
  assert.ok(stacked>=.15,String(stacked))
  const combos=new Set(all.map(({s})=>{
    const voices=s.ensemble?population(s.ensemble):s.count
    const G=s.ensemble?s.ensemble.groups:s.ladderGroups.length-1
    const sounds=s.ensemble?Object.values(s.ensemble.groupLayers).map(g=>g.sound):[...new Set(s.layers.slice(0,s.count).map(l=>l.sound))]
    return [v6Family(s),kindOf(s),G,Math.floor(voices/5),sounds.join('/')].join('|')
  }))
  assert.ok(combos.size>=150,String(combos.size))
  t.diagnostic(`stacked ${(100*stacked).toFixed(1)}%, ${combos.size} distinct (family, view or path, groups, size, instruments)`)
  // The options v6 draws for its look and rhythm all occur.
  const some=f=>all.some(({s})=>f(s))
  assert.ok(some(s=>s.trigger==='View'&&s.figure?.bell)&&some(s=>s.trigger==='View'&&s.figure?.bow),'View rhythm on Pendulums and Strings')
  assert.ok(some(s=>s.shareRings)&&some(s=>s.chains)&&some(s=>s.ensemble&&s.camera)&&some(s=>s.ensemble&&!s.camera))
  assert.ok(some(s=>s.stack&&layerOf(s).content.view!==s.view&&!layerOf(s).content.ensemble),'a layer on another view')
})

test('every scene is valid, in range and on whole numbers, so it returns exactly',()=>{
  for(const {seed,s} of all){
    const where='seed '+seed+' '+v6Family(s)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,where)
    // 20–30 notes sound, every layer counted (a stacked layer's silent bass aside).
    const sounding=played(s).reduce((n,x)=>n+(x.ensemble?population(x.ensemble):x.layers.slice(0,x.count).filter(l=>!l.muted).length),0)
    assert.ok(sounding>=(s.stack?14:20)&&sounding<=30,where+': '+sounding+' notes')
    for(const score of played(s)){
      if(score.ensemble){
        // Whole laps: every note's rate times the super-cycle M is whole.
        const p=score.ensemble,unit=p.groups>1?p.drift/(p.groups-1):p.noteDrift/(p.notes-1),M=Math.round(10000/unit)
        assert.ok(M>=20&&M<=100,where+' M '+M)
        for(let i=0;i<population(p);i++)assert.ok(Math.abs(ensembleRate(p,i)*M-Math.round(ensembleRate(p,i)*M))<1e-9,where+' note '+i)
        // Corners: a whole number per phrase.
        if(p.path!=='Circle'&&p.path!=='Pendulum'){
          const phrases=p.groups*p.copies<=24?p.groups*p.copies:p.groups
          assert.equal(p.sides%phrases,0,where+' '+p.sides+' sides, '+phrases+' phrases')
          assert.equal(p.twist,0,where)
        }
        assert.equal(p.strikeLine,'Straight',where)
        continue
      }
      // Whole turns a cycle, distinct within each group, fastest first.
      for(const band of bandsOf(score)){
        const t=band.map(i=>score.layers[i].turns)
        assert.ok(t.every(Number.isInteger),where)
        assert.equal(new Set(t).size,t.length,where)
        if(score.layers[band[0]].role!=='Bass')assert.ok(t.every((x,j)=>!j||x<t[j-1]),where+' '+t)
      }
    }
    const layer=layerOf(s)
    if(layer){
      // A layer keeps the main clock: same tempo and cycle (or a lap that
      // divides it), at rate 1, so it returns with the main scene.
      assert.equal(layer.rate,1,where);assert.equal(layer.content.bpm,s.bpm,where)
      if(layer.content.ensemble)assert.equal(s.seconds%layer.content.ensemble.lap,0,where)
      else assert.equal(layer.content.seconds,s.seconds,where)
    }
  }
})

test('each family keeps its design',()=>{
  const seen=new Map()
  for(const {seed,s} of all){
    const family=v6Family(s),where='seed '+seed+' '+family
    seen.set(family,(seen.get(family)??0)+1)
    if(s.ensemble)continue
    const [bass,...bands]=bandsOf(s),turns=b=>b.map(i=>s.layers[i].turns)
    assert.ok(bass.every(i=>s.layers[i].role==='Bass'&&s.layers[i].phase===0),where)
    const melody=bands.filter((_,k)=>!s.ladderGroups[k+1].above)
    const runs=melody.map(turns)
    if(family==='Rotations')runs.forEach(t=>assert.deepEqual(t,runs[0],where))
    if(family==='Rotations'||family==='Canon'||family==='Halo')runs.forEach(t=>t.forEach((x,j)=>!j||assert.equal(t[j-1]-x,runs[0][0]-runs[0][1],where)))
    if(family==='Octaves'){
      // Each band is the slowest run at a whole multiple of its speed: a rhythmic harmonic series.
      const base=runs[0]
      const speeds=runs.map(t=>t[0]/base[0])
      assert.ok(v6Octaves.some(o=>o.join()===speeds.join()),where+' '+speeds)
      runs.forEach((t,g)=>assert.deepEqual(t,base.map(x=>x*speeds[g]),where))
    }
    if(family==='Drone'){
      const drone=bandsOf(s).find((_,k)=>s.ladderGroups[k].above)
      assert.ok(drone.length>=2&&drone.length<=3,where)
      drone.forEach(i=>assert.equal(s.layers[i].turns%s.layers[0].turns,0,where+': the drone strikes on the chord clock'))
    }
    if(family==='Nested'){
      // The inner wave is spaced d apart and lines up d times a cycle; the outer ones once.
      const step=t=>t[0]-t[1],d=step(runs[0])
      assert.ok(d===2||d===3,where)
      runs.slice(1).forEach(t=>assert.equal(step(t),1,where))
      assert.ok(Math.min(...runs[0])>Math.max(...runs.slice(1).flat()),where)
      assert.ok(bands.flat().every(i=>s.layers[i].phase===0),where+': waves start on one line')
    }
    const layer=layerOf(s)?.content
    if(family==='Canon'){
      // The layer plays the main bands at half their speed, on their notes.
      const own=bandsOf(layer).slice(1)
      own.forEach((b,g)=>{
        assert.deepEqual(b.map(i=>2*layer.layers[i].turns),runs[g],where)
        const C=cycleBeats(s)
        for(const beat of [0,C/3])b.forEach((i,x)=>assert.equal(note(layer,i,0,beat,s).midi,note(s,melody[g][x],0,beat).midi,where))
      })
    }
    if(family==='Response'){
      // An odd run starting opposite the line; half a cycle in, it lines up on the strike line.
      const own=bandsOf(layer).slice(1).flat()
      assert.ok(own.every(i=>layer.layers[i].turns%2===1&&layer.layers[i].phase===180),where)
      const half=cycleBeats(layer)/2
      own.forEach(i=>assert.ok(Math.abs(phase(layer,i,half)-Math.round(phase(layer,i,half)))<1e-6,where))
      melody.flat().forEach(i=>assert.equal(s.layers[i].phase,0,where))
      assert.equal(new Set([...own.map(i=>layer.layers[i].turns),...melody.flat().map(i=>s.layers[i].turns)]).size,own.length+melody.flat().length,where)
    }
  }
  for(const f of v6Families)assert.ok(seen.get(f)>=10,f+' '+seen.get(f))
})

test('the bass conducts: every chord change is a strike of the slowest bass',()=>{
  let changes=0
  for(const {seed,s} of all.slice(0,160)){
    if(s.ensemble)continue
    const C=cycleBeats(s),spb=60/s.bpm
    const strikes=crossings(s,0,C).filter(h=>h.i===0).map(h=>h.beat).filter(b=>b>1e-9)
    const bounds=[]
    for(let w=chordWindow(s,0);w.end<C-1e-6;w=chordWindow(s,w.end+1e-9))bounds.push(w.end)
    assert.equal(strikes.length,bounds.length,'seed '+seed)
    bounds.forEach((b,j)=>{assert.ok(Math.abs(strikes[j]-b)*spb<.001,'seed '+seed);changes++})
    assert.equal(Math.round(1/s.chordSpan)%s.progression.length,0,'seed '+seed)
  }
  assert.ok(changes>300,String(changes))
})

// The start, as the renderer draws it (lanePoint), main scene and voices layers.
test('every scene starts legible: one line, evenly spaced arms or a mirrored fan, each band rising outward',()=>{
  let fans=0,lines=0,arms=0
  for(const {seed,s} of all){
    if(s.ensemble)continue
    const family=v6Family(s)
    for(const score of played(s)){
      if(score.ensemble)continue
      const view=score.view,where='seed '+seed+' '+family+' '+view+(score===s?'':' layer')
      const groups=bandsOf(score).slice(1).filter((_,k)=>!score.ladderGroups[k+1].above)
      const drone=bandsOf(score).slice(1).filter((_,k)=>score.ladderGroups[k+1].above).flat()
      const start=groups.map(b=>b.map(i=>score.layers[i].phase/360))
      // Each band is one arm: every voice starts at one phase; a drone on the line.
      start.forEach(b=>b.forEach(p=>assert.equal(p,b[0],where)))
      drone.forEach(i=>assert.equal(score.layers[i].phase,0,where))
      const p=start.map(b=>b[0]),G=p.length
      const answer=family==='Response'&&score!==s
      if(answer||family==='Nested'||family==='Response'||G<2||p.every(x=>x===0)){
        lines++
        assert.ok(p.every(x=>x===(answer?.5:0)),where+' '+p)
      }else if(view==='Pendulums'||view==='Strings'){
        // A fan: angles evenly spaced and mirrored; or two bands half a turn apart, on one line.
        const [w,h]=stages[0],R=Math.min(w,h)*.436,lanes=voiceLanes(score,view,w,h,R)
        const at=groups.map(b=>measure(view,lanePoint(view,lanes[b[0]],phase(score,b[0],0),w,h,R),R)[0]).map(a=>view==='Pendulums'?wrap(a):a)
        if(G===2&&p[1]===.5){lines++;assert.equal(round(at[0]-at[1],6),0,where)}
        else{
          fans++
          const sorted=[...at].sort((a,b)=>a-b),gap=sorted[1]-sorted[0]
          // Phases are stored to a millionth of a degree.
          sorted.forEach((a,j)=>{assert.equal(round(a+sorted[G-1-j],5),0,where+' mirrored '+sorted);assert.equal(round(a-sorted[0]-j*gap,5),0,where+' even '+sorted)})
          assert.deepEqual(p.map(x=>round(x,6)),v6Arms(view,G,false).map(x=>round(x,6)),where)
          // Twins half a turn apart (sin 2π(u+½) = −sin 2πu): mirror images all cycle, not only at the start.
          for(let g=0;g<G/2-.5;g++)assert.equal(round(((p[g]-p[G-1-g])%1+1)%1,6),.5,where+' twins '+p)
        }
      }else{
        arms++
        const sorted=[...p].sort((a,b)=>a-b),each=view==='Cascade'?1/(2*G):1/G
        sorted.forEach((x,j)=>assert.equal(round(x-j*each,6),0,where+' '+sorted))
      }
      // Rising outward: in each band (and the drone) the lower the note, the nearer the lane.
      for(const [w,h] of stages){
        const R=Math.min(w,h)*.436,lanes=voiceLanes(score,view,w,h,R)
        for(const band of [...groups,drone]){
          // Ripples' pools spiral out from the centre in lane order (slot).
          const placed=band.map(i=>({pitch:note(score,i,0,0,s).midi,out:view==='Ripples'?lanes[i].slot:round(reach(view,lanes[i],R),3)})).sort((a,b)=>a.pitch-b.pitch)
          placed.forEach((v,k)=>assert.ok(!k||v.pitch>placed[k-1].pitch&&v.out>placed[k-1].out,where+' '+w+'×'+h+' '+JSON.stringify(placed)))
        }
      }
    }
  }
  assert.ok(fans>=20&&lines>=60&&arms>=60,JSON.stringify({fans,lines,arms}))
})

test('patterns start evenly spaced along their path, each phrase rising outward on the strike line, with or without the camera',()=>{
  let tilted=0,halos=0
  for(const {seed,s} of all){
    for(const score of played(s)){
      if(!score.ensemble)continue
      if(score!==s)halos++
      if(score.camera)tilted++
      for(const [w,h] of stages){
        const p=score.ensemble,R=Math.min(w,h)*.436,size=R*(score.camera?score.camera.zoom*.0084:1)
        const lanes=ensembleLanes(p,score.camera,size,noteSlots(score)),lap=cycleBeats(score),n=population(p)
        const where='seed '+seed+' '+p.path+' '+w+'×'+h
        const steps=Array.from({length:n},(_,i)=>round(patternBody(p,lanes,i,0,lap).u*n,6))
        steps.forEach(x=>assert.equal(x,Math.round(x),where))
        assert.equal(new Set(steps.map(x=>Math.round(x)%n)).size,n,where)
        const gate=pathGate(p),placed=Array.from({length:p.notes},(_,k)=>{const v=lanes[k](gate);return {pitch:note(score,k,0,0,s).midi,out:round(Math.hypot(v.x,v.y),3)}})
          .sort((a,b)=>a.pitch-b.pitch)
        placed.forEach((v,k)=>assert.ok(!k||v.pitch>placed[k-1].pitch&&v.out>placed[k-1].out,where+' '+JSON.stringify(placed)))
      }
    }
  }
  assert.ok(tilted>=30&&halos>=15,JSON.stringify({tilted,halos}))
})

// The calm bar over the whole cycle and progression (up to an hour); every
// shape layer is heard with the main scene (musicality.ts stackOnsets).
// Patterns are judged over one lap, as v5's are.
const whole=s=>{
  if(s.ensemble)return {}
  const span=Math.min(3600,Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s)))
  return {seconds:span,maxSeconds:span}
}
test('Shuffle v6, 500 seeds: the whole calm bar over the whole cycle, shape layers included, no pad rubs',t=>{
  let struck=0,stacked=0
  const rate=new Map()
  for(const {seed,s} of all){
    const r=analyze(s,whole(s)),where='v6 seed '+seed+' '+v6Family(s)
    struck+=r.onsets
    if(s.stack)stacked++
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],where)
    assert.ok(r.harmony.bedRubClusters<=.02,`${where}: pad rubs ${r.harmony.bedRubClusters}`)
    assert.equal(r.score,100,where)
    const f=v6Family(s);rate.set(f,[...rate.get(f)??[],r.rhythm.perSecondMean])
  }
  assert.ok(struck>300000&&stacked>=75,`${struck} strikes, ${stacked} stacked`)
  t.diagnostic('strikes a second by family: '+[...rate].map(([f,v])=>f+' '+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)).join(', '))
})

test('options steer v6, are stored and rebuild it; Keep rhythm and ranges outside 12–40 are built as v5 builds them',()=>{
  for(const seed of seeds(24)){
    const where='seed '+seed
    const check=(o,scene)=>{
      assert.deepEqual(validateScore(JSON.parse(JSON.stringify(scene))),scene,where)
      assert.equal(scene.discoveryVersion,6,where)
      assert.deepEqual(recallDiscovery(seed,55,6,scene.discoveryOptions),scene,where)
    }
    const night=discoveryV6(seed,55,{mood:'Night',key:7})
    check({},night);assert.equal(moodOf(night),'Night');assert.equal(night.root,7)
    const voices=discoveryV6(seed,55,{arrangement:'Voices'})
    check({},voices);assert.ok(!voices.ensemble&&!['Patterns','Halo'].includes(v6Family(voices)),where)
    const patterns=discoveryV6(seed,55,{arrangement:'Patterns'})
    check({},patterns);assert.ok(patterns.ensemble,where)
    for(const notes of [[8,14],[16,18],[31,40]]){
      const sized=discoveryV6(seed,55,{notes,arrangement:'Voices'})
      check({},sized)
      assert.ok(sized.count>=notes[0]&&sized.count<=notes[1]&&!sized.stack,where+' '+notes+': '+sized.count)
    }
    // Keep look: its view is an input; Keep sound: its instruments.
    const source=v6(seed+1)
    const looked=discoveryV6(seed,55,{look:lookOf(source),sound:soundOf(source)})
    check({},looked)
    assert.ok(!looked.stack,where+': kits dress the main scene, which stands alone')
    if(!looked.ensemble)assert.equal(looked.view,lookOf(source).view,where)
    // Past v6's sizes, and Keep rhythm, v5's structure, stored as v6.
    const large=discoveryV6(seed,55,{notes:[60,88],arrangement:'Voices'})
    check({},large);assert.ok(large.count>=60,where)
    const plain=all.find(({s})=>!s.ensemble&&!s.stack&&structureOf(s).groups)?.s
    const kept=discoveryV6(seed,55,{keepRhythmFrom:plain})
    check({},kept)
    // Its turns exactly, or, where the new chords cannot hold its groups, the same turns slow to fast (as v5 keeps them).
    const order=t=>[...t].sort((a,b)=>a-b)
    assert.deepEqual(order(kept.layers.slice(0,kept.count).map(l=>l.turns)),order(plain.layers.slice(0,plain.count).map(l=>l.turns)),where)
  }
  // Stacked families need room: never under a notes range.
  for(const f of v6Stacked)assert.ok(all.some(({s})=>v6Family(s)===f))
  assert.equal(v6Fan<1,true)
})

// Sweeps (docs/musicality.md, "Sweep pitch order"): every band's first sweep
// climbs, inside to outside, and neighbouring voices follow one another in the
// first minute. Later sweeps (after each line-up of the whole scene) hold v5's
// bar where every band shares one speed; where bands line up at different
// times (a drone on the chord clock, octaves, a nested wave) a band can be
// spread when the scene lines up, and the measured floors are kept as ceilings.
const laterFloor={Drone:.5,Octaves:.65,Nested:.45}
test('every first sweep climbs and neighbours follow in the first minute; E2–C7 everywhere',t=>{
  const first=[]
  for(const {seed,s} of all){
    if(s.ensemble)continue
    const f=v6Family(s),o=sweepOrder(s),where='seed '+seed+' '+f+' '+s.view
    assert.ok(o.first>=.9&&o.firstWorst>=.9&&o.lanes===1,where+' '+JSON.stringify(o))
    if(o.later!==null)assert.ok(o.later>=(laterFloor[f]??.85),where+' '+JSON.stringify(o))
    const w=sweepWindow(s,0,60)
    first.push(w.neighbourVoice)
    if(f!=='Nested')assert.ok(w.neighbourVoice>=.75,where+' '+w.neighbourVoice)
  }
  const mean=first.reduce((a,b)=>a+b,0)/first.length
  assert.ok(mean>=.85,String(mean))
  t.diagnostic('first-minute neighbour voices: mean '+mean.toFixed(3)+', worst '+Math.min(...first))
  // Melody within E2–C7, the bass from E1, in every layer, at every chord.
  for(const {seed,s} of all)for(const score of played(s)){
    const voices=score.ensemble?Math.min(60,population(score.ensemble)):score.count
    const beats=[0,...s.progression.map((_,c)=>(c+.5)*chordLength(s))]
    for(let i=0;i<voices;i++)for(const b of beats){
      if(!score.ensemble&&score.layers[i].muted)continue
      const midi=note(score,i,0,b,s).midi,bass=!score.ensemble&&score.layers[i].role==='Bass'
      assert.ok(bass?midi>=28&&midi<=96:midi>=40&&midi<=96,'seed '+seed+': voice '+i+' on '+midi)
    }
  }
})
