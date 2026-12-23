// Feel dials (src/engine/macros.ts): plain-language controls over existing
// Score fields. They must never change a scene until moved, must move each
// field in one perceptual direction, and must keep every scene valid.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,discovery,note,chordAt,chordLength,playbackBpm,baseVoices} from '../src/engine/score.ts'
import {discoveryV2,discoveryV3,moods,progressionBank} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {cycleBeats,rate,reunionBeats,strikeBeat} from '../src/engine/rhythm.ts'
import {population,groupAudible,driftLimit} from '../src/engine/ensemble.ts'
import {readFeel,applyFeel,feelStatus,feelDials,feelMoods,feelMoodNames,feelInfo,nearestMood,feelTolerance,moodDirections} from '../src/engine/macros.ts'

function freeze(o){
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}
  return o
}
// Scenes are renamed for messages; the generated name (which carries the
// Discovery progression, and so its mood) is kept here.
const generated=new Map()
const named=(s,name)=>{generated.set(name,s.name);return freeze({...structuredClone(s),name})}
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
const sounding=s=>s.piece?1+s.piece.voices:s.conversation?1+s.conversation.canons:s.harmonograph?s.harmonograph.pens:s.ensemble?population(s.ensemble)/s.ensemble.groups*Array.from({length:s.ensemble.groups},(_,g)=>g).filter(g=>groupAudible(s.ensemble,g)).length:
  s.layers.slice(0,s.count).filter(l=>!l.muted&&l.volume>0).length
// Fields each dial may write. Nothing else may appear in a patch.
const owned={pace:['slowdown'],density:['count','ensemble','layers','conversation','harmonograph','piece'],depth:['resonance','bass','pad','bassOctave'],
  space:['space','delay','feedback','effectsLevel'],warmth:['tone','attack','release'],drift:['layers','ensemble']}
const ensembleOwned={density:['groupLayers'],drift:['drift','noteDrift']}
// Density in a Conversation moves only Canons, in a Harmonograph only Pens, in a piece only Variation voices.
const partOwned={conversation:'canons',harmonograph:'pens',piece:'voices'}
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
    for(const [field,own] of Object.entries(partOwned))if(patch[field]){
      assert.equal(k,'density',s.name+' '+k+' wrote '+field)
      const {[own]:_a,...rest}=patch[field],{[own]:_b,...before}=s[field]
      assert.deepEqual(rest,before,s.name+' '+field)
    }
    if(patch.layers){
      // Density only mutes voices; Drift only loosens their timing.
      const own={density:'muted',drift:'humanize'}[k]
      assert.ok(own,s.name+' '+k+' wrote layers')
      patch.layers.forEach((l,i)=>{
        const {[own]:_a,...rest}=l,{[own]:_b,...before}=s.layers[i]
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
      s.layers.forEach((l,i)=>{if(l.role==='Bass'&&i<s.count)assert.ok(i<r.count&&!r.layers[i].muted,s.name+' kept bass '+i)})
  }
})

test('Density hides the highest voices first and never moves or doubles a pitch',()=>{
  for(const s of corpus.filter(s=>s.ladder)){
    const beats=(s.progression??[0]).map((_,c)=>(c+.5)*chordLength(s))
    for(const v of [0,30,60,100]){
      const r=merged(s,{density:v},s)
      for(const b of beats){
        const all=Array.from({length:s.count},(_,i)=>note(s,i,0,b).midi)
        const kept=Array.from({length:r.count},(_,i)=>note(r,i,0,b).midi)
        assert.deepEqual(kept,all.slice(0,r.count),s.name+' pitches unchanged')
        // Voice groups (ladderGroups) may share notes with each other, never
        // within a group; their lanes run group by group, so the hidden
        // voices are the top lanes (the fastest group) rather than the
        // highest pitches.
        const groupOf=i=>{let from=0;for(const [g,{size}] of (s.ladderGroups??[{size:99}]).entries()){if(i<from+size)return g;from+=size}return -1}
        for(const g of new Set(kept.map((_,i)=>groupOf(i)))){
          const own=kept.filter((_,i)=>groupOf(i)===g)
          assert.equal(new Set(own).size,own.length,s.name+' distinct pitches')
        }
        // Hidden voices are the top of the ladder.
        if(r.count<s.count&&!s.ladderGroups)assert.ok(Math.max(...kept)<Math.min(...all.slice(r.count)),s.name+' hides the highest')
      }
    }
  }
  // Patterns rest whole groups, fastest (group 0) first.
  for(const s of patternScenes){
    const r=merged(s,{density:0}).ensemble
    assert.deepEqual(Array.from({length:r.groups},(_,g)=>groupAudible(r,g)),Array.from({length:r.groups},(_,g)=>g===r.groups-1),s.name)
  }
})

test('Density rests the fastest voices first in every voice scene',()=>{
  let muting=0
  for(const s of voiceScenes){
    if(!feelStatus(s,s).density.available)continue
    for(const v of [0,25,50,75]){
      const r=merged(s,{density:v},s)
      if(r.layers!==s.layers)muting++
      const hidden=[],kept=[]
      for(let i=0;i<s.count;i++){
        if(s.layers[i].muted||s.layers[i].role==='Bass')continue
        ;(i>=r.count||r.layers[i].muted?hidden:kept).push(rate(s,i))
      }
      if(hidden.length&&kept.length)assert.ok(Math.min(...hidden)>=Math.max(...kept)-1e-12,s.name+' '+v)
    }
  }
  assert.ok(muting>0,'Long Arc runs fast to slow, so Density mutes there')
})

test('Density is reversible and honours the scene as opened',()=>{
  for(const s of corpus){
    if(!feelStatus(s).density.available)continue
    const thin=merged(s,{density:0},s)
    const back=merged(thin,{density:100},s)
    if(s.ensemble)assert.deepEqual(back.ensemble,s.ensemble,s.name)
    else{assert.equal(back.count,s.count,s.name);assert.deepEqual(back.layers,s.layers,s.name)}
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
    for(let i=0;i<baseVoices;i++)nonDecreasing(runs.map(r=>r.layers[i].humanize??0),s.name+' humanize '+i)
    for(const r of runs){
      assert.equal(r.chaos,s.chaos);assert.equal(r.mode,s.mode)
      r.layers.forEach((l,i)=>{
        assert.ok((l.humanize??0)<=Math.max(40,s.layers[i].humanize??0),s.name)
        assert.equal(l.turns,s.layers[i].turns);assert.equal(l.drift,s.layers[i].drift);assert.equal(l.multiplier,s.layers[i].multiplier)
      })
    }
  }
  // Full reunions stay exact under the loosest timing.
  for(const s of voiceScenes){
    const full=reunionBeats(s),r=merged(s,{drift:100})
    if(!full)continue
    assert.equal(reunionBeats(r),full,s.name)
    for(let i=0;i<s.count;i++){
      const k=Math.round(rate(s,i)*full)
      assert.ok(Math.abs(strikeBeat(r,i,k)-strikeBeat(s,i,k))<1e-9,s.name+' voice '+i)
    }
  }
  for(const s of patternScenes){
    const runs=sweep.map(v=>merged(s,{drift:v}).ensemble)
    nonDecreasing(runs.map(p=>p.drift),s.name+' group drift')
    nonDecreasing(runs.map(p=>p.noteDrift??0),s.name+' note drift')
    assert.equal(runs[0].drift,0);assert.equal(runs[0].noteDrift??0,0)
    // Copies that part may drift by whole laps; the dial keeps the same share of that wider range.
    const wide=driftLimit(s.ensemble)/2500
    assert.ok(runs[20].drift<=1000*wide&&runs[20].noteDrift<=Math.max(1200*wide,s.ensemble.noteDrift??0))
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
  // The Discovery moods colour a scene; they never change its speed, parts or timing.
  assert.ok(others.every(m=>m.pace===undefined&&m.density===undefined&&m.drift===undefined))
  assert.ok(others.every(m=>sleep.depth<m.depth&&sleep.warmth>m.warmth&&sleep.space>m.space))
  // Depth follows the Discovery Resonance ranges: Glass lightest, Cathedral deepest.
  const depthOrder=[...moods].sort((a,b)=>feelMoods[a].depth-feelMoods[b].depth)
  assert.equal(depthOrder[0],'Glass');assert.equal(depthOrder.at(-1),'Cathedral')
})

const v3Scenes=corpus.filter(s=>s.discoveryVersion===3)
const ownMood=s=>progressionBank.find(b=>generated.get(s.name).endsWith(' · '+b.name)).mood

test('a mood lands its scene nearest to that mood',()=>{
  for(const s of v3Scenes)for(const mood of feelMoodNames){
    const r=merged(s,{mood},s),feel=readFeel(r,s)
    assert.equal(feel.mood,mood,s.name+' '+mood)
    if(mood!=='Sleep')assert.ok(feel.moodDistance<=1.5,s.name+' '+mood+' '+feel.moodDistance)
  }
  assert.equal(nearestMood(feelMoods.Cathedral).mood,'Cathedral')
})

test("a Discovery scene's own mood changes only its sound",()=>{
  const sound=['resonance','bass','pad','bassOctave','space','delay','feedback','effectsLevel','tone','attack','release']
  for(const s of v3Scenes){
    const patch=applyFeel(s,{mood:ownMood(s)},s)
    for(const key of Object.keys(patch))assert.ok(sound.includes(key),s.name+' wrote '+key)
  }
})

test('Sleep only ever calms a scene',()=>{
  for(const s of corpus){
    const r=merged(s,{mood:'Sleep'},s),before=readFeel(s,s),after=readFeel(r,s)
    assert.ok(playbackBpm(r)<=playbackBpm(s)+1e-9,s.name+' never faster')
    assert.ok(sounding(r)<=sounding(s),s.name+' never fuller')
    assert.ok(after.depth<=before.depth&&(r.resonance??0)<=(s.resonance??0)&&(r.bass??55)<=(s.bass??55)&&(r.pad??48)<=(s.pad??48),s.name+' never deeper')
    assert.equal(r.bassOctave,s.bassOctave,s.name+' bass octave')
    assert.ok(after.space>=before.space&&r.space>=s.space,s.name+' never closer')
    assert.ok(after.warmth>=before.warmth&&r.attack>=s.attack&&(r.tone??5500)<=(s.tone??5500),s.name+' never brighter')
    assert.equal(after.drift,before.drift,s.name+' timing untouched')
    validateScore(r)
  }
})

test('Sleep on a Discovery scene: half speed, fewer parts, soft, dark, with the bass still underneath',()=>{
  for(const s of v3Scenes){
    const r=merged(s,{mood:'Sleep'},s)
    assert.equal(r.slowdown,2,s.name+' half speed')
    assert.ok(sounding(r)<sounding(s),s.name+' fewer parts')
    assert.ok(r.attack>=80,s.name+' soft attacks '+r.attack)
    assert.ok(r.tone<=4000,s.name+' dark echoes '+r.tone)
    assert.ok(r.resonance<s.resonance,s.name+' less bloom')
    assert.equal(r.bassOctave,s.bassOctave,s.name+' bass octave kept')
    if(s.ensemble)continue
    for(const [c] of r.progression.entries()){
      const b=(c+.5)*chordLength(r),floor=chordAt(r,b).bass
      for(let i=0;i<r.count;i++)if(!r.layers[i].muted)assert.ok(note(r,i,0,b).midi>=floor,s.name+' voice '+i+' above the bass')
    }
  }
})

test('one-way mood dials still follow an explicit change',()=>{
  assert.deepEqual(Object.keys(moodDirections),['Sleep'])
  const s=corpus.find(s=>s.name==='v3 77')
  const r=merged(s,{mood:'Sleep',pace:50},s)
  assert.equal(r.slowdown??1,1)
  assert.ok(Math.abs(readFeel(r,s).warmth-feelMoods.Sleep.warmth)<=1.5)
  // v1 discoveries already run at a quarter speed: Sleep leaves that alone.
  const v1=corpus.find(s=>s.discoveryVersion===1)
  assert.equal(v1.slowdown,4)
  assert.equal(applyFeel(v1,{mood:'Sleep'},v1).slowdown,undefined)
  assert.ok(feelTolerance>0&&feelTolerance<1)
})

// Review 2026-12-22 #2: Feel in a Conversation and a Harmonograph. Density moves Canons or Pens,
// with a readout that counts them; Drift is unavailable; neither touches the hidden
// Individual-voices settings (count, layers) a later switch to Individual voices would play.
const talkScene=corpus.find(s=>s.name==='Between the Words'),penScene=corpus.find(s=>s.name==='Pendulum Garden')
test('Density in a Conversation or a Harmonograph moves Canons or Pens, and never the hidden voices',()=>{
  for(const [s,field,key,floor] of [[talkScene,'conversation','canons',0],[penScene,'harmonograph','pens',1]]){
    const top=s[field][key],runs=sweep.map(v=>merged(s,{density:v},s))
    nonDecreasing(runs.map(r=>r[field][key]),s.name+' '+key)
    assert.equal(runs[0][field][key],floor,s.name+' sparse')
    assert.equal(runs[20][field][key],top,s.name+' full is the scene as opened')
    for(const r of runs){
      assert.equal(r.count,s.count,s.name+' count');assert.equal(r.layers,s.layers,s.name+' layers');assert.equal(r.ensemble,s.ensemble,s.name+' ensemble')
      const {[key]:_a,...rest}=r[field],{[key]:_b,...before}=s[field]
      assert.deepEqual(rest,before,s.name+' only '+key)
    }
    // Sleep calms through the same field and nothing else of the arrangement.
    const sleep=merged(s,{mood:'Sleep'},s)
    assert.ok(sleep[field][key]<top,s.name+' Sleep rests '+key)
    assert.equal(sleep.count,s.count);assert.equal(sleep.layers,s.layers)
  }
  const status=(s,base)=>feelStatus(s,base).density
  assert.deepEqual(status(talkScene,talkScene),{available:true,readout:'The voice and 3 of 3 canons'})
  assert.equal(status(merged(talkScene,{density:40},talkScene),talkScene).readout,'The voice and 1 of 3 canons')
  assert.deepEqual(status(penScene,penScene),{available:true,readout:'4 of 4 pens'})
  assert.equal(status(merged(penScene,{density:50},penScene),penScene).readout,'3 of 4 pens')
  // A solo hides the change; a scene with one pen, or no canons, has nothing to thin.
  assert.equal(status({...penScene,harmonograph:{...penScene.harmonograph,soloPart:0}}).available,false)
  assert.equal(status({...penScene,harmonograph:{...penScene.harmonograph,pens:1}}).available,false)
  assert.equal(status({...talkScene,conversation:{...talkScene.conversation,canons:0}}).available,false)
  // A scene opened as Individual voices and switched to a Conversation or a Harmonograph: down then
  // up returns to where it was, never ratcheting down.
  const voices=corpus.find(s=>s.name==='Still Water')
  for(const [field,key,arrangement] of [['conversation','canons',{...talkScene.conversation,canons:2}],['harmonograph','pens',{...penScene.harmonograph,pens:2}]]){
    const switched={...voices,[field]:arrangement}
    const down=merged(switched,{density:readFeel(switched,voices).density-20},voices)
    assert.equal(down[field][key],1,field+' down')
    assert.equal(merged(down,{density:readFeel(switched,voices).density},voices)[field][key],2,field+' back up')
    assert.ok(feelStatus(down,voices).density.available)
  }
})
test('Drift is unavailable in a Conversation or a Harmonograph and writes nothing',()=>{
  for(const s of [talkScene,penScene]){
    const st=feelStatus(s,s).drift
    assert.deepEqual(st,{available:false,readout:'Exact timing'},s.name)
    assert.equal(readFeel(s,s).drift,0,s.name+' reads Exact')
    for(const v of [0,60,100])assert.deepEqual(applyFeel(s,{drift:v},s),{},s.name)
    // Even with hidden voices that once had humanize, Drift neither reads nor writes them.
    const loose={...s,layers:s.layers.map(l=>({...l,humanize:30}))}
    assert.equal(readFeel(loose).drift,0)
    assert.deepEqual(applyFeel(loose,{drift:0}),{})
  }
})
