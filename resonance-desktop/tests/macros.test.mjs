// Feel dials (src/engine/macros.ts): plain-language controls over existing
// Score fields. They must never change a scene until moved, must move each
// field in one perceptual direction, and must keep every scene valid.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,discovery,note,chordLength,playbackBpm,maxVoices} from '../src/engine/score.ts'
import {discoveryV2,discoveryV3,moods} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {cycleBeats} from '../src/engine/rhythm.ts'
import {population,groupAudible} from '../src/engine/ensemble.ts'
import {readFeel,applyFeel,feelStatus,feelDials,feelMoods,feelMoodNames,feelInfo,nearestMood,feelTolerance} from '../src/engine/macros.ts'

function freeze(o){
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}
  return o
}
const named=(s,name)=>freeze({...structuredClone(s),name})
const corpus=[
  ...presets.map(s=>named(s,s.name)),
  ...[3,12,40,77,151,903,2024,31337].map(seed=>named(discoveryV3(seed,55),'v3 '+seed)),
  ...[5,64,4096].map(seed=>named(discoveryV3(seed,55,{arrangement:'Patterns'}),'v3 patterns '+seed)),
  ...[2,33,15316].map(seed=>named(discoveryV3(seed,55,{arrangement:'Voices'}),'v3 voices '+seed)),
  ...[7,88,15316,40000].map(seed=>named(discoveryV2(seed,55),'v2 '+seed)),
  ...[15316,123].map(seed=>named(discovery(seed,55),'v1 '+seed)),
]
const voiceScenes=corpus.filter(s=>!s.ensemble),patternScenes=corpus.filter(s=>s.ensemble)
const sweep=Array.from({length:21},(_,i)=>i*5)
const merged=(s,change,base)=>({...s,...applyFeel(s,change,base)})
const sounding=s=>s.ensemble?population(s.ensemble)/s.ensemble.groups*Array.from({length:s.ensemble.groups},(_,g)=>g).filter(g=>groupAudible(s.ensemble,g)).length:s.count
// Fields each dial may write. Nothing else may appear in a patch.
const owned={pace:['slowdown'],density:['count','ensemble'],depth:['resonance','bass','pad','bassOctave'],
  space:['space','delay','feedback','effectsLevel'],warmth:['tone','attack','release'],drift:['layers','ensemble']}
const ensembleOwned={density:['groupLayers'],drift:['drift','noteDrift']}
function nonDecreasing(list,label){
  for(let i=1;i<list.length;i++)assert.ok(list[i]>=list[i-1]-1e-9,label+': '+list.join(', '))
}

test('corpus covers voices, patterns and every Discovery version',()=>{
  assert.ok(voiceScenes.length>20&&patternScenes.length>=4)
  assert.ok(corpus.some(s=>s.ladder)&&corpus.some(s=>s.discoveryVersion===2)&&corpus.some(s=>s.discoveryVersion===1))
})

test('reading a scene and writing the reading back changes nothing',()=>{
  for(const s of corpus){
    const feel=readFeel(s)
    for(const k of feelDials)assert.ok(feel[k]>=0&&feel[k]<=100,s.name+' '+k)
    assert.deepEqual(applyFeel(s,feel),{},s.name)
    const rounded=Object.fromEntries(feelDials.map(k=>[k,Math.round(feel[k])]))
    assert.deepEqual(applyFeel(s,rounded),{},s.name+' rounded')
    assert.deepEqual(applyFeel(s,readFeel(s,s),s),{},s.name+' with base')
    assert.deepEqual(applyFeel(s,{}),{},s.name+' empty')
  }
})

test('each dial writes only its own fields and never turn counts, pitches or instruments',()=>{
  for(const s of corpus)for(const k of feelDials)for(const v of [0,37,100]){
    const patch=applyFeel(s,{[k]:v})
    for(const key of Object.keys(patch))assert.ok(owned[k].includes(key),s.name+' '+k+' wrote '+key)
    if(patch.ensemble){
      for(const key of new Set([...Object.keys(s.ensemble),...Object.keys(patch.ensemble)]))
        if(!ensembleOwned[k].includes(key))assert.deepEqual(patch.ensemble[key],s.ensemble[key],s.name+' '+k+' ensemble.'+key)
      if(k==='density')for(const [g,l] of Object.entries(patch.ensemble.groupLayers??{})){
        const {muted,...rest}=l,{muted:_,...before}=s.ensemble.groupLayers?.[g]??{}
        assert.deepEqual(rest,before,s.name+' group '+g)
      }
    }
    if(patch.layers){
      assert.equal(k,'drift')
      patch.layers.forEach((l,i)=>{
        const {humanize,...rest}=l,{humanize:_,...before}=s.layers[i]
        assert.deepEqual(rest,before,s.name+' layer '+i)
      })
    }
  }
})

test('every result passes validateScore: sweeps, extremes together and every mood',()=>{
  for(const s of corpus){
    for(const k of feelDials)for(const v of sweep)validateScore(merged(s,{[k]:v}))
    for(const v of [0,100])validateScore(merged(s,Object.fromEntries(feelDials.map(k=>[k,v]))))
    for(const mood of feelMoodNames)validateScore(merged(s,{mood}))
  }
})

test('Pace raises playback speed only through the Speed field',()=>{
  for(const s of corpus){
    const runs=sweep.map(v=>merged(s,{pace:v}))
    nonDecreasing(runs.map(playbackBpm),s.name+' playback bpm')
    nonDecreasing(runs.map(r=>-cycleBeats(r)*60/playbackBpm(r)),s.name+' cycle seconds')
    assert.ok(playbackBpm(runs[20])>playbackBpm(runs[0]),s.name)
    for(const r of runs){
      assert.equal(r.bpm,s.bpm);assert.equal(r.seconds,s.seconds);assert.equal(r.layers,s.layers)
    }
  }
  // Detents land on the Speed menu's steps.
  const s=corpus[0]
  assert.equal(merged(s,{pace:0}).slowdown,8)
  assert.equal(merged({...s,slowdown:2},{pace:50}).slowdown,1)
  assert.equal(merged(s,{pace:100}).slowdown,.25)
  assert.equal(merged(s,{pace:100/3}).slowdown,2)
})

test('Density adds voices or groups as it rises and keeps every bass voice',()=>{
  for(const s of corpus){
    if(!feelStatus(s).density.available)continue
    const runs=sweep.map(v=>merged(s,{density:v},s))
    nonDecreasing(runs.map(sounding),s.name+' sounding parts')
    assert.ok(sounding(runs[0])<sounding(runs[20]),s.name)
    assert.equal(sounding(runs[20]),sounding(s),s.name+' full density is the scene as opened')
    for(const r of runs)if(!s.ensemble)
      s.layers.forEach((l,i)=>{if(l.role==='Bass'&&i<s.count)assert.ok(i<r.count,s.name+' kept bass '+i)})
  }
})

test('Density hides the highest voices first and never moves or doubles a pitch',()=>{
  for(const s of corpus.filter(s=>s.ladder)){
    const beats=s.progression.map((_,c)=>(c+.5)*chordLength(s))
    for(const v of [0,30,60,100]){
      const r=merged(s,{density:v},s)
      for(const b of beats){
        const all=Array.from({length:s.count},(_,i)=>note(s,i,0,b).midi)
        const kept=Array.from({length:r.count},(_,i)=>note(r,i,0,b).midi)
        assert.deepEqual(kept,all.slice(0,r.count),s.name+' pitches unchanged')
        assert.equal(new Set(kept).size,kept.length,s.name+' distinct pitches')
        // Hidden voices are the top of the ladder.
        if(r.count<s.count)assert.ok(Math.max(...kept)<Math.min(...all.slice(r.count)),s.name+' hides the highest')
      }
    }
  }
  // Patterns rest whole groups, fastest (group 0) first.
  for(const s of patternScenes){
    const r=merged(s,{density:0}).ensemble
    assert.deepEqual(Array.from({length:r.groups},(_,g)=>groupAudible(r,g)),Array.from({length:r.groups},(_,g)=>g===r.groups-1),s.name)
  }
})

test('Density is reversible and honours the scene as opened',()=>{
  for(const s of corpus){
    if(!feelStatus(s).density.available)continue
    const thin=merged(s,{density:0},s)
    const back=merged(thin,{density:100},s)
    if(s.ensemble)assert.deepEqual(back.ensemble,s.ensemble,s.name)
    else assert.equal(back.count,s.count,s.name)
    // Without the base, a voice scene's own count is its ceiling, except a
    // Discovery voice ladder, which records the designed count.
    if(!s.ensemble&&s.ladder)assert.equal(merged(thin,{density:100}).count,s.ladder,s.name)
  }
  // Too few voices to thin.
  const pair=corpus.find(s=>s.name==='Three against Two')
  assert.equal(feelStatus(pair).density.available,false)
  assert.deepEqual(applyFeel(pair,{density:0}),{})
})

test('Depth raises Resonance, bass and pad, and lowers the bass octave only at the deep end',()=>{
  for(const s of corpus){
    const runs=sweep.map(v=>merged(s,{depth:v}))
    for(const key of ['resonance','bass','pad'])nonDecreasing(runs.map(r=>r[key]??{resonance:0,bass:55,pad:48}[key]),s.name+' '+key)
    nonDecreasing(runs.map(r=>-(r.bassOctave??0)),s.name+' bass octave')
    const now=readFeel(s).depth
    for(const v of [now-10,now+10])if(v>30&&v<70)assert.equal(merged(s,{depth:v}).bassOctave,s.bassOctave,s.name+' small moves keep the octave')
  }
})

test('Space raises reverb, echo, repeats and the effects bus, never the echo time',()=>{
  for(const s of corpus){
    const runs=sweep.map(v=>merged(s,{space:v}))
    for(const key of ['space','delay','feedback','effectsLevel'])nonDecreasing(runs.map(r=>r[key]??{feedback:34,effectsLevel:55}[key]),s.name+' '+key)
    assert.ok(runs[20].space>runs[0].space)
    for(const r of runs){assert.equal(r.echoTime,s.echoTime);assert.ok((r.feedback??34)<=Math.max(65,s.feedback??34))}
  }
})

test('Warmth darkens the echo filter and softens attacks and tails without swapping instruments',()=>{
  for(const s of corpus){
    const runs=sweep.map(v=>merged(s,{warmth:v}))
    nonDecreasing(runs.map(r=>-(r.tone??5500)),s.name+' tone')
    nonDecreasing(runs.map(r=>r.attack),s.name+' attack')
    nonDecreasing(runs.map(r=>r.release),s.name+' release')
    assert.ok((runs[20].tone??5500)<(runs[0].tone??5500)&&runs[20].attack>runs[0].attack,s.name)
    for(const r of runs){assert.equal(r.sound,s.sound);assert.equal(r.overlay,s.overlay);assert.equal(r.layers,s.layers)}
  }
})

test('Drift loosens timing or spreads phrases, gently and without touching pitch',()=>{
  for(const s of voiceScenes){
    const runs=sweep.map(v=>merged(s,{drift:v}))
    for(let i=0;i<maxVoices;i++)nonDecreasing(runs.map(r=>r.layers[i].humanize??0),s.name+' humanize '+i)
    for(const r of runs){
      assert.equal(r.chaos,s.chaos);assert.equal(r.mode,s.mode)
      r.layers.forEach((l,i)=>{
        assert.ok((l.humanize??0)<=Math.max(40,s.layers[i].humanize??0),s.name)
        assert.equal(l.turns,s.layers[i].turns);assert.equal(l.drift,s.layers[i].drift);assert.equal(l.multiplier,s.layers[i].multiplier)
      })
    }
  }
  for(const s of patternScenes){
    const runs=sweep.map(v=>merged(s,{drift:v}).ensemble)
    nonDecreasing(runs.map(p=>p.drift),s.name+' group drift')
    nonDecreasing(runs.map(p=>p.noteDrift??0),s.name+' note drift')
    assert.equal(runs[0].drift,0);assert.equal(runs[0].noteDrift??0,0)
    assert.ok(runs[20].drift<=1000&&runs[20].noteDrift<=1200)
  }
})

test('a dial lands where it was set and leaves the other dials where they were',()=>{
  const tolerance={pace:2,depth:1.5,space:1.5,warmth:1.5,drift:1.5}
  for(const s of corpus){
    const before=readFeel(s,s),status=feelStatus(s,s)
    for(const k of feelDials){
      // Density moves whole voices or groups: it lands on the nearest step it can reach.
      const steps=k==='density'?[...new Set(Array.from({length:101},(_,v)=>readFeel(merged(s,{density:v},s),s).density))]:[]
      for(const v of [0,20,45,80,100]){
        const after=readFeel(merged(s,{[k]:v},s),s)
        for(const other of feelDials)if(other!==k)assert.equal(after[other],before[other],s.name+' '+k+' moved '+other)
        if(!status[k].available)continue
        const miss=Math.abs(after[k]-v)
        if(k==='density')assert.ok(steps.every(r=>miss<=Math.abs(r-v)+.1),s.name+' density '+v+' read '+after[k]+' of '+steps)
        else assert.ok(miss<=tolerance[k],s.name+' '+k+' '+v+' read '+after[k])
      }
    }
  }
})

test('applying the same change twice gives the same result and never mutates the scene',()=>{
  for(const s of corpus){
    const change={pace:20,density:40,depth:80,space:10,warmth:90,drift:60}
    assert.deepEqual(applyFeel(s,change,s),applyFeel(s,change,s))
  }
  // The corpus is deep-frozen; any mutation above would have thrown.
  assert.ok(Object.isFrozen(corpus[0].layers[0]))
})

test('bad input is ignored or clamped',()=>{
  const s=corpus.find(s=>s.name==='v3 40')
  assert.deepEqual(applyFeel(s,{pace:Number.NaN,depth:Infinity}),{})
  assert.deepEqual(applyFeel(s,{space:150}),applyFeel(s,{space:100}))
  assert.deepEqual(applyFeel(s,{warmth:-20}),applyFeel(s,{warmth:0}))
})

test('moods are the Discovery moods plus Sleep, as feel vectors',()=>{
  assert.deepEqual([...feelMoodNames],[...moods,'Sleep'])
  for(const name of feelMoodNames)for(const [k,v] of Object.entries(feelMoods[name])){
    assert.ok(feelDials.includes(k)&&v>=0&&v<=100,name+' '+k)
  }
  for(const k of feelDials)assert.ok(feelInfo[k].label&&feelInfo[k].caption)
  const sleep=feelMoods.Sleep,others=moods.map(m=>feelMoods[m])
  assert.ok(others.every(m=>m.density===undefined),'only Sleep thins a scene')
  assert.ok(others.every(m=>sleep.pace<m.pace&&sleep.depth<m.depth&&sleep.warmth>m.warmth&&sleep.drift<=m.drift))
  assert.ok(sleep.space>=Math.max(...others.map(m=>m.space))-10)
  // Depth follows the Discovery Resonance ranges: Glass lightest, Cathedral deepest.
  const depthOrder=[...moods].sort((a,b)=>feelMoods[a].depth-feelMoods[b].depth)
  assert.equal(depthOrder[0],'Glass');assert.equal(depthOrder.at(-1),'Cathedral')
})

test('a mood lands its scene nearest to that mood',()=>{
  for(const s of corpus.filter(s=>s.discoveryVersion===3))for(const mood of feelMoodNames){
    const r=merged(s,{mood},s)
    assert.equal(readFeel(r,s).mood,mood,s.name+' '+mood)
  }
  assert.equal(nearestMood(feelMoods.Cathedral).mood,'Cathedral')
})

test('Sleep is slow, sparse, soft, dark and spacious with little Resonance bloom',()=>{
  for(const s of corpus.filter(s=>s.discoveryVersion===3)){
    const r=merged(s,{mood:'Sleep'},s),before=readFeel(s,s),after=readFeel(r,s)
    assert.equal(r.slowdown,2,s.name+' half speed')
    assert.ok(sounding(r)<sounding(s),s.name+' fewer parts')
    assert.ok(r.attack>=80,s.name+' soft attacks '+r.attack)
    assert.ok(r.tone<=4000,s.name+' dark echoes '+r.tone)
    assert.ok(r.resonance<=s.resonance,s.name+' less bloom')
    assert.ok(after.space>before.space&&r.space>=s.space,s.name+' more space')
    if(!s.ensemble)assert.ok(r.layers.every(l=>!l.humanize),s.name+' exact timing')
  }
})

test('a corrected individual feel change can be combined with a mood',()=>{
  const s=corpus.find(s=>s.name==='v3 77')
  const r=merged(s,{mood:'Sleep',pace:50},s)
  assert.equal(r.slowdown??1,1)
  assert.ok(Math.abs(readFeel(r,s).warmth-feelMoods.Sleep.warmth)<=1.5)
  assert.ok(feelTolerance>0&&feelTolerance<1)
})
