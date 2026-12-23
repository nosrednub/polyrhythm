// Discovery v7: everything the app can play (docs/musicality.md, "Structure
// (Discovery v7)"). v6's eight structures on seven views (Spokes added) and
// five paths, Conversation and Harmonograph scenes, harmony walks, a bass that
// changes the chord, Space & depth by mood, Start Together and two points on
// swinging views. Shares, the whole-number design of each family, the legible
// start, the calm bar, options and links. v1–v6 keep their own tests and fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chordWindow,note,playbackBpm,chordLength,scales} from '../src/engine/score.ts'
import {discoveryV6,discoveryV7,recallDiscovery,surprise,structureOf,v7Family,v7Families,v6Families,v6Stacked,v6Arms,v6Octaves,v7Rings,v7TalkSeconds,progressionBank} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {crossings,cycleBeats,phase,startBeat} from '../src/engine/rhythm.ts'
import {population,ensembleRate} from '../src/engine/ensemble.ts'
import {artClock} from '../src/engine/art.ts'
import {analyze,onsets,sweepOrder,sweepWindow,secondsPerBeat} from '../src/engine/musicality.ts'
import {soundOf,lookOf} from '../src/engine/kits.ts'
import {irisPhrase,ringFamily,contextLengths,goldenAngle} from '../src/engine/iris.ts'
import {ratioSets,penDetunes,drawingPeriods,penSymmetries,lineFades,penBassLane,penBedLane} from '../src/engine/pendulum.ts'
import {penScene} from '../src/engine/harmonograph.ts'
import {talkClockOf} from '../src/engine/voice.ts'
import {readLink,sceneOf,unversionedLink,latestVersion,urlFor,linkFor} from '../src/engine/share.ts'
import {shuffleRequest,shuffleDefaults,lendsRhythm,buildShuffle} from '../src/engine/shuffle.ts'
import {voiceLanes,spokeLanes,lanePoint} from '../src/visualizers/lanes.ts'
import {stages,round,bandsOf,measure,wrap,reach} from './layout-helpers.mjs'

const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)
const memo=new Map()
const v7=seed=>{if(!memo.has(seed))memo.set(seed,discoveryV7(seed,55));return memo.get(seed)}
const all=seeds(500).map(seed=>({seed,s:v7(seed)}))
const pinned=JSON.parse(readFileSync(new URL('./fixtures/discovery-v7.json',import.meta.url),'utf8'))
const pinnedOptions={steered:{mood:'Ember',key:2,arrangement:'Voices',notes:[16,18]},patterns:{arrangement:'Patterns'},large:{notes:[60,88],arrangement:'Voices'},night:{mood:'Night'}}
const moodOf=s=>progressionBank.find(p=>p.name===s.name.split(' · ')[1]).mood
// The kind a scene is counted under: Conversation, Harmonograph, its pattern's path or its view.
const kindOf=s=>s.conversation?'Conversation':s.harmonograph?'Harmonograph':s.ensemble?s.ensemble.path+' path':s.view
const fresh=s=>s.conversation||s.harmonograph
const walked=s=>/ walk$/.test(s.name)
const layerOf=s=>s.stack?.find(a=>a.id)
const played=s=>(s.stack??[{id:0}]).map(a=>a.id?artClock(s,a).score:s)
// The lanes the renderer draws (orbits.ts): Spokes has its own.
const lanesOf=(score,view,w,h,R)=>view==='Spokes'?spokeLanes(score,w,h,R):voiceLanes(score,view,w,h,R)
// The window the calm bar reads: a whole conversation; six drawings; the whole
// cycle and progression (up to an hour); a pattern's lap.
const whole=s=>{
  if(s.conversation)return {seconds:talkClockOf(s).T*secondsPerBeat(s)}
  if(s.harmonograph){const t=6*s.harmonograph.period;return {seconds:t,maxSeconds:t}}
  if(s.ensemble)return {}
  const span=Math.min(3600,Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s)))
  return {seconds:span,maxSeconds:span}
}

test('v7 is deterministic and the Shuffle default; v6 and older still recall as before',()=>{
  const a=discoveryV7(41207,40)
  discoveryV7(3,9);surprise(12);discoveryV6(41207,40)
  assert.deepEqual(discoveryV7(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,7),a)
  assert.equal(a.discoveryVersion,7)
  assert.equal(surprise(33).discoveryVersion,7)
  assert.equal(recallDiscovery(41207,40,6).discoveryVersion,6)
  assert.deepEqual(recallDiscovery(41207,40,6),discoveryV6(41207,40))
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV7(bad,50))
})

test('v7 numbers are pinned: a v7 number recalls the same scene forever',()=>{
  for(const [key,scene] of Object.entries(pinned)){
    const seed=Number(key.split(' ').at(-1)),kind=key.split(' ')[0]
    assert.equal(JSON.stringify(discoveryV7(seed,55,pinnedOptions[kind])),JSON.stringify(scene),key)
  }
  // The pins cover every family and every v7 option.
  const plain=Object.entries(pinned).filter(([k])=>!k.includes(' ')).map(([,s])=>s)
  assert.deepEqual([...new Set(plain.map(v7Family))].sort(),[...v7Families].sort())
  for(const f of [walked,s=>s.markers,s=>s.start,s=>s.view==='Spokes',s=>s.layers[0]?.changesChord,s=>s.conversation&&walked(s),s=>s.harmonograph&&walked(s)])assert.ok(plain.some(f),String(f))
})

// More like this from a Conversation or a Harmonograph (options conversation and
// harmonograph): a number with them recalls the same scene forever, a ring family or none.
const likePinned=JSON.parse(readFileSync(new URL('./fixtures/more-like-this-v7.json',import.meta.url),'utf8'))
const likeOptions={talk:{key:1,conversation:{family:'Counting',rings:[10,14],agree:[2,3],canons:[2,4]}},
  rings:{mood:'Tide',key:5,conversation:{rings:[6,9],agree:[2,3],canons:[0,2]}},
  pens:{key:3,harmonograph:{pens:[2,4],ratios:'Fifths and fourths'}},
  thirds:{mood:'Night',key:8,harmonograph:{pens:[1,2],ratios:'Thirds'}}}
test('v7 More like this numbers are pinned: a Conversation or Harmonograph asked by kind recalls the same scene forever',()=>{
  assert.equal(Object.keys(likePinned).length,8)
  for(const [key,scene] of Object.entries(likePinned)){
    const [kind,seed]=key.split(' '),o=likeOptions[kind]
    assert.equal(JSON.stringify(discoveryV7(Number(seed),55,o)),JSON.stringify(scene),key)
    assert.equal(o.conversation?!!scene.conversation:!!scene.harmonograph,true,key)
    assert.deepEqual(scene.discoveryOptions,o,key)
  }
})

test('Shuffle spreads over every kind, view, path and family; no one dominates (500 seeds)',t=>{
  const count=f=>{const m=new Map();for(const {s} of all){const k=f(s);m.set(k,(m.get(k)??0)+1)};return m}
  const kinds=count(kindOf),families=count(v7Family),n=all.length,share=(m,k)=>(m.get(k)??0)/n
  const table=m=>[...m].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(100*v/n).toFixed(1)+'%').join(', ')
  t.diagnostic('kinds: '+table(kinds))
  t.diagnostic('families: '+table(families))
  assert.deepEqual([...families.keys()].filter(f=>!f),[],'every scene is one of the families')
  for(const k of kinds.keys())assert.ok(share(kinds,k)<=.15,k+' '+share(kinds,k))
  for(const f of families.keys())assert.ok(share(families,f)<=.15||f==='Patterns',f+' '+share(families,f))
  for(const f of ['Conversation','Harmonograph'])assert.ok(share(families,f)>=.08&&share(families,f)<=.14,f+' '+share(families,f))
  assert.ok([...families.keys()].filter(f=>share(families,f)>=.04).length>=10,table(families))
  for(const view of ['Orbits','Pendulums','Strings','Cascade','Ripples','Lissajous','Spokes'])assert.ok(kinds.get(view)>0,view)
  for(const path of ['Polygon','Star','Petals','Circle','Pendulum'])assert.ok(kinds.get(path+' path')>0,path)
  // Harmony walks on about a sixth of scenes, never on a pattern.
  const walks=all.filter(({s})=>walked(s)).length/n
  assert.ok(walks>=.15&&walks<=.25,String(walks))
  assert.ok(all.every(({s})=>!walked(s)||!s.ensemble))
  const combos=new Set(all.map(({s})=>{
    if(s.conversation){const c=s.conversation;return ['Conversation',c.rings.join(),c.agree,c.canons,c.parts[0].sound,walked(s)].join('|')}
    if(s.harmonograph){const c=s.harmonograph;return ['Harmonograph',c.pens,c.ratios,c.detune,c.period,c.symmetry??1,walked(s)].join('|')}
    const voices=s.ensemble?population(s.ensemble):s.count
    const G=s.ensemble?s.ensemble.groups:s.ladderGroups.length-1
    const sounds=s.ensemble?Object.values(s.ensemble.groupLayers).map(g=>g.sound):[...new Set(s.layers.slice(0,s.count).map(l=>l.sound))]
    return [v7Family(s),kindOf(s),G,Math.floor(voices/5),sounds.join('/'),walked(s),!!s.layers[0]?.changesChord,!!s.markers].join('|')
  }))
  t.diagnostic(`${combos.size} distinct (family, kind, structure, size, instruments, options); walks ${(100*walks).toFixed(1)}%`)
  assert.ok(combos.size>=300,String(combos.size))
  // Every option v7 draws occurs.
  const some=f=>all.some(({s})=>f(s))
  assert.ok(some(s=>s.layers[0]?.bassDynamics==='Cycle arc')&&some(s=>s.layers[0]?.bassDynamics==='Meetings'),'bass dynamics')
  assert.ok(some(s=>s.start==='Together')&&some(s=>s.markers)&&some(s=>s.trigger==='View'),'start, two points and View rhythm')
  assert.ok(some(s=>walked(s)&&s.name.includes('Hexatonic'))&&some(s=>walked(s)&&s.name.includes('Octatonic')),'both walks')
  assert.ok(some(s=>s.conversation?.spiral===120)&&some(s=>s.conversation?.spiral===144)&&some(s=>s.conversation&&s.conversation.spiral===undefined),'spiral angles')
  assert.ok(some(s=>s.harmonograph?.strike==='Turns')&&some(s=>s.harmonograph?.symmetry>1)&&some(s=>s.harmonograph?.fade),'harmonograph drawing')
  assert.ok(some(s=>s.stack&&layerOf(s).content.view==='Spokes')||some(s=>s.stack&&s.view==='Spokes'),'Spokes in a stacked scene')
})

test('every scene is valid, in range and on whole numbers, so it returns exactly',()=>{
  for(const {seed,s} of all){
    const where='seed '+seed+' '+v7Family(s)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,where)
    assert.equal(s.discoveryVersion,7,where)
    // Space & depth on every scene.
    for(const k of ['chorus','reflections','shimmer'])assert.ok(s[k]>=0&&s[k]<=50,where+' '+k)
    assert.ok(s.roomSize>=70&&s.roomSize<=150&&s.chorusRate>=.08&&s.chorusRate<=.45,where)
    if(fresh(s))continue
    // 20–30 notes sound, every layer counted (a stacked layer's silent bass
    // aside). A halo of at least three phrases can go past 30, as in v6 (up to 35 over 3,000 v6 seeds).
    const sounding=played(s).reduce((n,x)=>n+(x.ensemble?population(x.ensemble):x.layers.slice(0,x.count).filter(l=>!l.muted).length),0)
    assert.ok(sounding>=(s.stack?14:20)&&sounding<=(v7Family(s)==='Halo'?32:30),where+': '+sounding+' notes')
    for(const score of played(s)){
      if(score.ensemble){
        const p=score.ensemble,unit=p.groups>1?p.drift/(p.groups-1):p.noteDrift/(p.notes-1),M=Math.round(10000/unit)
        assert.ok(M>=20&&M<=100,where+' M '+M)
        for(let i=0;i<population(p);i++)assert.ok(Math.abs(ensembleRate(p,i)*M-Math.round(ensembleRate(p,i)*M))<1e-9,where+' note '+i)
        assert.equal(p.gates,undefined,where)
        continue
      }
      for(const band of bandsOf(score)){
        const t=band.map(i=>score.layers[i].turns)
        assert.ok(t.every(Number.isInteger),where)
        assert.equal(new Set(t).size,t.length,where)
        if(score.layers[band[0]].role!=='Bass')assert.ok(t.every((x,j)=>!j||x<t[j-1]),where+' '+t)
      }
    }
    const layer=layerOf(s)
    if(layer){
      assert.equal(layer.rate,1,where);assert.equal(layer.content.bpm,s.bpm,where)
      if(layer.content.ensemble)assert.equal(s.seconds%layer.content.ensemble.lap,0,where)
      else assert.equal(layer.content.seconds,s.seconds,where)
    }
  }
})

test('each family keeps its design: v6 structures, a conversation of whole rings, a harmonograph of musical ratios',()=>{
  const seen=new Map()
  for(const {seed,s} of all){
    const family=v7Family(s),where='seed '+seed+' '+family
    seen.set(family,(seen.get(family)??0)+1)
    if(s.conversation){
      const c=s.conversation,k=talkClockOf(s)
      // Rings of one family, 6–14 of them, whole turns a phrase, inside out.
      assert.ok(v7Rings.some(([f,lo,hi])=>c.rings.length>=lo&&c.rings.length<=hi&&ringFamily(f,c.rings.length).join()===c.rings.join()),where+' '+c.rings)
      assert.ok(c.rings.every((t,j)=>Number.isInteger(t)&&(!j||t>c.rings[j-1])),where)
      // The agreement gives a calm phrase: 6 to 34 notes, three to twelve minutes a conversation.
      assert.ok(k.N>=6&&k.N<=34,where+' '+k.N+' notes')
      const seconds=k.S*k.P*secondsPerBeat(s)
      assert.ok(seconds>=v7TalkSeconds[0]&&seconds<=v7TalkSeconds[1]||c.context===contextLengths[0],where+' '+seconds)
      assert.ok(c.temperature>=20&&c.temperature<=70&&c.canons>=0&&c.canons<=3&&c.phrase>=40,where)
      assert.equal(c.parts[5].muted,true,where+': ticks off')
      assert.ok(c.spiral===undefined||c.spiral===120||c.spiral===144,where)
      assert.ok(c.low>=40&&c.high<=96,where)
      continue
    }
    if(s.harmonograph){
      const c=s.harmonograph
      assert.ok(c.pens>=1&&c.pens<=4&&ratioSets.some(r=>r.name===c.ratios)&&penDetunes.includes(c.detune)&&drawingPeriods.includes(c.period),where)
      assert.ok((c.symmetry===undefined||penSymmetries.includes(c.symmetry))&&(c.fade===undefined||lineFades.includes(c.fade)),where)
      assert.equal(s.seconds,c.period,where)
      continue
    }
    if(s.ensemble)continue
    const [bass,...bands]=bandsOf(s),turns=b=>b.map(i=>s.layers[i].turns)
    assert.ok(bass.every(i=>s.layers[i].role==='Bass'&&s.layers[i].phase===0),where)
    const melody=bands.filter((_,k)=>!s.ladderGroups[k+1].above)
    const runs=melody.map(turns)
    if(family==='Rotations')runs.forEach(t=>assert.deepEqual(t,runs[0],where))
    if(family==='Octaves'){
      const speeds=runs.map(t=>t[0]/runs[0][0])
      assert.ok(v6Octaves.some(o=>o.join()===speeds.join()),where+' '+speeds)
    }
    if(family==='Drone'){
      const drone=bandsOf(s).find((_,k)=>s.ladderGroups[k].above)
      drone.forEach(i=>assert.equal(s.layers[i].turns%s.layers[0].turns,0,where))
    }
    if(family==='Nested')assert.ok([2,3].includes(runs[0][0]-runs[0][1]),where)
    // A bass that changes the chord is the conductor, with Cycle arc or Meetings on every bass voice.
    if(s.layers[0].changesChord)bass.forEach(i=>assert.ok(['Cycle arc','Meetings'].includes(s.layers[i].bassDynamics),where))
    assert.ok(s.layers.slice(1).every(l=>!l.changesChord),where)
    // Two points · both sides: only on a swinging view, a scene of its own, with the bass changing the chord.
    if(s.markers){
      assert.ok(['Pendulums','Strings'].includes(s.view)&&!s.stack&&s.trigger==='Custom'&&s.layers[0].changesChord,where)
      assert.deepEqual(s.markers,[25,75],where)
    }
    if(s.start)assert.ok(s.start==='Together'&&family==='Rotations'&&!s.stack,where)
    if(walked(s))assert.equal(s.scaleFollowsChord,true,where)
  }
  for(const f of v7Families)assert.ok(seen.get(f)>=20,f+' '+seen.get(f))
})

test('the bass conducts: every chord change is a strike of the slowest bass, at the ends of the swing with two points',()=>{
  let changes=0,ends=0
  for(const {seed,s} of all.slice(0,260)){
    if(s.ensemble||fresh(s))continue
    const C=cycleBeats(s),spb=60/s.bpm
    const strikes=crossings(s,0,C).filter(h=>h.i===0).map(h=>h.beat).filter(b=>b>1e-9)
    const bounds=[]
    for(let w=chordWindow(s,0);w.end<C-1e-6;w=chordWindow(s,w.end+1e-9))bounds.push(w.end)
    // With two points the first strike falls a quarter turn in: the first chord runs to it.
    const due=s.markers?strikes.slice(0,bounds.length):strikes
    assert.equal(due.length,bounds.length,'seed '+seed)
    bounds.forEach((b,j)=>{assert.ok(Math.abs(due[j]-b)*spb<.001,'seed '+seed);changes++})
    if(s.markers)ends++
    assert.equal(Math.round(1/s.chordSpan)%s.progression.length,0,'seed '+seed)
  }
  assert.ok(changes>300&&ends>=3,JSON.stringify({changes,ends}))
})

// The start, as the renderer draws it (lanePoint), main scene and voices
// layers, at the beat playback starts (Start Together starts at the return).
test('every scene starts legible: one line, evenly spaced arms or a mirrored fan, each band rising outward; rings agree, pens rise',()=>{
  let fans=0,lines=0,arms=0,spokes=0,together=0
  for(const {seed,s} of all){
    if(s.conversation){
      // The phrase opens with every ring on the line: a full agreement.
      const p=irisPhrase(s.conversation.rings,s.conversation.agree)
      assert.ok(p.notes[0].pos===0&&p.notes[0].count===s.conversation.rings.length,'seed '+seed)
      continue
    }
    if(s.harmonograph){
      // Each pen's two bells rise (x below y), pens rise one above the other; the bed and bass sound at the swing.
      const scene=penScene(s,0),lanes=scene.lanes.slice(0,2*s.harmonograph.pens)
      lanes.forEach((m,j)=>assert.ok((!j||m>lanes[j-1])&&m>=40&&m<=96,'seed '+seed+' '+lanes))
      if(s.harmonograph.bass)assert.ok(scene.strikes.some(e=>e.i===penBassLane&&e.beat===0),'seed '+seed)
      assert.ok(scene.strikes.some(e=>e.i===penBedLane&&e.beat===0),'seed '+seed)
      continue
    }
    if(s.ensemble)continue
    if(s.start){together++;assert.equal(startBeat(s),0,'seed '+seed+': Together is the return')}
    const family=v7Family(s)
    for(const score of played(s)){
      if(score.ensemble)continue
      const view=score.view,where='seed '+seed+' '+family+' '+view+(score===s?'':' layer')
      if(view==='Spokes')spokes++
      const groups=bandsOf(score).slice(1).filter((_,k)=>!score.ladderGroups[k+1].above)
      const drone=bandsOf(score).slice(1).filter((_,k)=>score.ladderGroups[k+1].above).flat()
      const start=groups.map(b=>b.map(i=>score.layers[i].phase/360))
      start.forEach(b=>b.forEach(p=>assert.equal(p,b[0],where)))
      drone.forEach(i=>assert.equal(score.layers[i].phase,0,where))
      const p=start.map(b=>b[0]),G=p.length
      const answer=family==='Response'&&score!==s
      if(answer||family==='Nested'||family==='Response'||G<2||p.every(x=>x===0)){
        lines++
        assert.ok(p.every(x=>x===(answer?.5:0)),where+' '+p)
      }else if(view==='Pendulums'||view==='Strings'){
        const [w,h]=stages[0],R=Math.min(w,h)*.436,lanes=voiceLanes(score,view,w,h,R)
        const at=groups.map(b=>measure(view,lanePoint(view,lanes[b[0]],phase(score,b[0],0),w,h,R),R)[0]).map(a=>view==='Pendulums'?wrap(a):a)
        if(G===2&&p[1]===.5){lines++;assert.equal(round(at[0]-at[1],6),0,where)}
        else{
          fans++
          const sorted=[...at].sort((a,b)=>a-b),gap=sorted[1]-sorted[0]
          sorted.forEach((a,j)=>{assert.equal(round(a+sorted[G-1-j],5),0,where+' mirrored '+sorted);assert.equal(round(a-sorted[0]-j*gap,5),0,where+' even '+sorted)})
          assert.deepEqual(p.map(x=>round(x,6)),v6Arms(view,G,false).map(x=>round(x,6)),where)
        }
      }else{
        // Rotary views, Spokes included: arms evenly round the centre.
        arms++
        const sorted=[...p].sort((a,b)=>a-b),each=view==='Cascade'?1/(2*G):1/G
        sorted.forEach((x,j)=>assert.equal(round(x-j*each,6),0,where+' '+sorted))
      }
      for(const [w,h] of stages){
        const R=Math.min(w,h)*.436,lanes=lanesOf(score,view,w,h,R)
        for(const band of [...groups,drone]){
          const placed=band.map(i=>({pitch:note(score,i,0,0,s).midi,out:view==='Ripples'?lanes[i].slot:round(reach(view,lanes[i],R),3)})).sort((a,b)=>a.pitch-b.pitch)
          placed.forEach((v,k)=>assert.ok(!k||v.pitch>placed[k-1].pitch&&v.out>placed[k-1].out,where+' '+w+'×'+h+' '+JSON.stringify(placed)))
        }
      }
    }
  }
  assert.ok(fans>=15&&lines>=50&&arms>=60&&spokes>=30&&together>=10,JSON.stringify({fans,lines,arms,spokes,together}))
})

// The calm bar over each scene's whole run: a whole conversation, six drawings,
// the whole cycle and progression (up to an hour, shape layers heard with the
// main scene), a pattern's lap. A Conversation or Harmonograph strikes its root
// and bed on each chord, so a pedal chord's own minor ninth (bass under the pad)
// counts against it: those keep the calm bar's own pad limit; voices and
// patterns keep v6's tighter 2 %.
test('Shuffle v7, 500 seeds: the whole calm bar over each scene\'s run, no pad rubs',t=>{
  let struck=0
  const rate=new Map()
  for(const {seed,s} of all){
    const r=analyze(s,whole(s)),where='v7 seed '+seed+' '+v7Family(s)+' '+kindOf(s)+(walked(s)?' walk':'')
    struck+=r.onsets
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],where)
    assert.ok(r.harmony.bedRubClusters<=(fresh(s)?.05:.02),`${where}: pad rubs ${r.harmony.bedRubClusters}`)
    assert.equal(r.score,100,where)
    const f=v7Family(s);rate.set(f,[...rate.get(f)??[],r.rhythm.perSecondMean])
  }
  assert.ok(struck>300000,String(struck))
  t.diagnostic('strikes a second by family: '+[...rate].map(([f,v])=>f+' '+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)).join(', '))
})

test('every first sweep climbs and neighbours follow; every note within E2–C7 (bass from E1), every kind',()=>{
  const laterFloor={Drone:.5,Octaves:.65,Nested:.45}
  for(const {seed,s} of all){
    const where='seed '+seed+' '+v7Family(s)
    if(fresh(s)){
      // Onsets name a conversation's part, and a harmonograph's bed, as part·128 + note.
      for(const o of onsets(s,whole(s))){
        const part=s.conversation||o.i>=128?Math.floor(o.i/128):o.i,bass=s.conversation?part===6:part===penBassLane
        assert.ok(bass?o.midi>=28&&o.midi<=96:o.midi>=40&&o.midi<=96,where+': '+o.i+' on '+o.midi)
      }
      continue
    }
    if(!s.ensemble){
      const o=sweepOrder(s)
      assert.ok(o.first>=.9&&o.firstWorst>=.9&&o.lanes===1,where+' '+JSON.stringify(o))
      if(o.later!==null)assert.ok(o.later>=(laterFloor[v7Family(s)]??.85),where+' '+JSON.stringify(o))
      // A walk revoices the ladder at each chord, and two points strike a
      // quarter turn from the line, so a neighbour can cross: a little lower there
      // (measured: two points mean 0.84, worst 0.71; walks worst 0.73).
      if(v7Family(s)!=='Nested')assert.ok(sweepWindow(s,0,60).neighbourVoice>=(walked(s)||s.markers?.7:.75),where+' '+sweepWindow(s,0,60).neighbourVoice)
    }
    for(const score of played(s)){
      const voices=score.ensemble?Math.min(60,population(score.ensemble)):score.count
      const beats=[0,...s.progression.map((_,c)=>(c+.5)*chordLength(s))]
      for(let i=0;i<voices;i++)for(const b of beats){
        if(!score.ensemble&&score.layers[i].muted)continue
        const midi=note(score,i,0,b,s).midi,bass=!score.ensemble&&score.layers[i].role==='Bass'
        assert.ok(bass?midi>=28&&midi<=96:midi>=40&&midi<=96,where+': voice '+i+' on '+midi)
      }
    }
  }
})

test('options steer v7 and rebuild it; a request for an arrangement, a range or a kit never draws a Conversation or a Harmonograph',()=>{
  const check=(seed,scene)=>{
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(scene))),scene,'seed '+seed)
    assert.equal(scene.discoveryVersion,7,'seed '+seed)
    assert.deepEqual(recallDiscovery(seed,55,7,scene.discoveryOptions),scene,'seed '+seed)
  }
  let moodFresh=0
  for(const seed of seeds(40)){
    const night=discoveryV7(seed,55,{mood:'Night',key:7})
    check(seed,night);assert.equal(moodOf(night),'Night');assert.equal(night.root,7)
    if(fresh(night))moodFresh++
    const voices=discoveryV7(seed,55,{arrangement:'Voices'})
    check(seed,voices);assert.ok(!voices.ensemble&&!fresh(voices)&&!['Patterns','Halo'].includes(v7Family(voices)))
    const patterns=discoveryV7(seed,55,{arrangement:'Patterns'})
    check(seed,patterns);assert.ok(patterns.ensemble)
    for(const notes of [[8,14],[16,18],[31,40]]){
      const sized=discoveryV7(seed,55,{notes,arrangement:'Voices'})
      check(seed,sized);assert.ok(sized.count>=notes[0]&&sized.count<=notes[1]&&!sized.stack&&!fresh(sized))
    }
    const ranged=discoveryV7(seed,55,{notes:[20,26]})
    check(seed,ranged);assert.ok(!fresh(ranged)&&!ranged.stack)
    // Keep sound and Keep look from every kind of v7 scene, new kinds included.
    const source=v7(seeds(500)[seed%500])
    const looked=discoveryV7(seed,55,{look:lookOf(source),sound:soundOf(source)})
    check(seed,looked);assert.ok(!looked.stack&&!fresh(looked))
    if(!looked.ensemble)assert.equal(looked.view,lookOf(source).view)
    const large=discoveryV7(seed,55,{notes:[60,88],arrangement:'Voices'})
    check(seed,large);assert.ok(large.count>=60)
  }
  assert.ok(moodFresh>=3,'a mood alone may still draw the new kinds: '+moodFresh)
  // The new kinds as sources: their sounds and looks travel, a Conversation lends its rings, a Harmonograph no rhythm.
  const conversation=all.find(({s})=>s.conversation).s,harmonograph=all.find(({s})=>s.harmonograph).s
  for(const source of [conversation,harmonograph]){
    const kit=soundOf(source)
    assert.ok(kit.bands.bass&&kit.bands.arp&&kit.bands.high,JSON.stringify(kit.bands))
    const every={...shuffleDefaults,keepKey:true,keepSound:true,keepLook:true,keepRhythm:true}
    const request=shuffleRequest(every,source)
    assert.equal(!!request.keepRhythmFrom,lendsRhythm(source))
    const {scene,dropped}=buildShuffle(4321,55,request)
    assert.deepEqual(dropped,[],JSON.stringify(dropped))
    check(4321,scene)
    assert.equal(scene.root,source.root)
  }
  assert.ok(lendsRhythm(conversation)&&!lendsRhythm(harmonograph))
  // Keep rhythm from a plain v7 voices scene keeps its structure (built as v5 builds it, stored as v7).
  const plain=all.find(({s})=>!s.ensemble&&!s.stack&&!fresh(s)&&structureOf(s).groups).s
  const kept=discoveryV7(77,55,{keepRhythmFrom:plain})
  check(77,kept)
  const order=t=>[...t].sort((a,b)=>a-b)
  assert.deepEqual(order(kept.layers.slice(0,kept.count).map(l=>l.turns)),order(plain.layers.slice(0,plain.count).map(l=>l.turns)))
  for(const f of v6Stacked)assert.ok(all.some(({s})=>v7Family(s)===f))
  assert.deepEqual(v7Families.slice(0,v6Families.length),[...v6Families])
})

test('links: ?d=n&v=7 opens the v7 scene, links made now carry v7, and a link without a version still opens v5',()=>{
  assert.equal(latestVersion,7)
  for(const {seed,s} of all.filter(({s})=>fresh(s)||s.view==='Spokes').slice(0,12)){
    const read=readLink('?d='+seed+'&v=7')
    assert.deepEqual(sceneOf(read.link,55),s)
    assert.deepEqual(linkFor(s),{link:{kind:'discovery',seed,version:7},exact:true})
    assert.match(urlFor(read.link,'https://example.com/resonance/'),/\?d=\d+&v=7$/)
  }
  assert.equal(unversionedLink,5)
  assert.deepEqual(readLink('?d=394').link,{kind:'discovery',seed:394,version:5})
  assert.equal(sceneOf(readLink('?d=394').link,55).discoveryVersion,5)
  // Scales: a walk's own chords bring their own scales; the scene's scale stays its mode.
  assert.ok(all.filter(({s})=>walked(s)).every(({s})=>Object.hasOwn(scales,s.scale)))
  assert.ok(Math.abs(goldenAngle-137.5077640500378)<1e-9)
})
