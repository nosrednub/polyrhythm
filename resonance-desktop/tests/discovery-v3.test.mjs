import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeScore,ladderRungs,ladderCeiling,discovery,note,chordAt,chordLength,scales,playbackBpm,playsStep,baseVoices,maxVoices} from '../src/engine/score.ts'
import {settleHarmony,transposeProgression,discoveryV2,discoveryV3,recallDiscovery,surprise,progressionBank,moods,v3Families,peakStrikes,v3Release} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {rhythmOf} from '../src/engine/discovery.ts'
import {crossings,cycleBeats,reunionBeats} from '../src/engine/rhythm.ts'
import {population,ensembleRate} from '../src/engine/ensemble.ts'

const mod12=n=>((n%12)+12)%12
const seeds=(n,from=0)=>Array.from({length:n},(_,i)=>from+i*197%100000)
const scenes=new Map()
const v3=seed=>{if(!scenes.has(seed))scenes.set(seed,discoveryV3(seed,55));return scenes.get(seed)}
const swings=s=>['Pendulums','Strings'].includes(s.view)?2:1
// Every chord of the progression, sampled inside its window.
const slots=s=>s.progression.map((_,c)=>(c+.5)*chordLength(s))
const v1=JSON.parse(readFileSync(new URL('./fixtures/discovery-v1.json',import.meta.url),'utf8'))
const v3Pinned=JSON.parse(readFileSync(new URL('./fixtures/discovery-v3.json',import.meta.url),'utf8'))
const v2=JSON.parse(readFileSync(new URL('./fixtures/discovery-v2.json',import.meta.url),'utf8'))

// Shuffle moved to v4 (discovery-v4.test.mjs); v3 numbers recall unchanged.
test('v3 is deterministic, recalls by version, and v1 and v2 numbers still recall unchanged',()=>{
  const a=discoveryV3(41207,40)
  discoveryV3(3,9);surprise(12);discoveryV2(41207,40)
  assert.deepEqual(discoveryV3(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,3),a)
  assert.deepEqual({...discoveryV3(41207,90),volume:40},a)
  assert.equal(a.discoveryVersion,3)
  assert.equal(surprise(33).volume,33)
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV3(bad,50))
  for(const [seed,scene] of Object.entries(v2))assert.equal(JSON.stringify(recallDiscovery(+seed,55,2)),JSON.stringify(scene))
  for(const [seed,scene] of Object.entries(v1))assert.equal(JSON.stringify(recallDiscovery(+seed,55,1)),JSON.stringify(scene))
  assert.notEqual(discoveryV3(15316,55).name,discovery(15316,55).name)
})

test('500 seeds: 20–30 voices, a JSON round trip through validation, and names with the progression',()=>{
  let grouped=0
  for(const seed of seeds(500)){
    const s=v3(seed)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,'seed '+seed)
    const match=s.name.match(/^Discovery (\d+) · (.+)$/)
    assert.equal(Number(match[1]),seed)
    assert.ok(progressionBank.some(p=>p.name===match[2]))
    const voices=s.ensemble?population(s.ensemble):s.count
    // Patterns hold 20–30 notes; voices as many as stay distinct and clean under the ceiling.
    assert.ok(voices>=(s.ensemble?20:16)&&voices<=30,`seed ${seed}: ${voices} voices`)
    assert.equal(s.mode,'Fixed');assert.equal(s.chaos,0);assert.equal(s.harmony,100)
    assert.equal(s.overlay,undefined)
    if(s.ensemble){grouped++;continue}
    assert.equal(s.ladder,s.count)
    assert.equal(s.layers.length,baseVoices)
  }
  assert.ok(grouped>=70&&grouped<=180,String(grouped))
  assert.throws(()=>validateScore({...discoveryV3(1,55),ladder:maxVoices+1}))
  assert.throws(()=>validateScore({...discoveryV3(1,55),ladder:2.5}))
})

// Each voice owns a pitch: at every chord no two audible voices share a
// note, and pitch rises strictly with speed. Lowering Orbital voices hides
// the fastest, highest voices; the rest keep their notes and the bass.
test('every chord: distinct pitches rising with speed, also with fewer Orbital voices',()=>{
  for(const seed of seeds(500)){
    const s=v3(seed)
    if(s.ensemble)continue
    const basses=s.layers.filter(l=>l.role==='Bass').length
    assert.ok(basses>=2&&basses<=4)
    assert.ok(s.layers.slice(0,basses).every(l=>l.role==='Bass'),'bass voices come first')
    const turns=s.layers.slice(0,s.count).map(l=>l.turns)
    assert.ok(turns.every((t,i)=>!i||t>turns[i-1]),'slowest voices first')
    assert.ok(s.layers.every(l=>l.phase===0),'all voices start together')
    for(const beat of [0,...slots(s)]){
      const full=s.layers.slice(0,s.count).map((_,i)=>note(s,i,0,beat).midi)
      for(let i=1;i<full.length;i++)assert.ok(full[i]>full[i-1],`seed ${seed} beat ${beat}: ${full}`)
      assert.ok(full.slice(0,basses).every(n=>n<48),`seed ${seed}: bass ${full}`)
      assert.ok(full.every(n=>n>=28&&n<=104),`seed ${seed}: ${full}`)
      for(const count of [8,12,16,20].filter(n=>n<s.count)){
        const fewer={...s,count}
        const kept=fewer.layers.slice(0,count).map((_,i)=>note(fewer,i,0,beat).midi)
        assert.deepEqual(kept,full.slice(0,count))
        assert.equal(fewer.layers.slice(0,count).filter(l=>l.role==='Bass').length,basses)
      }
    }
  }
})

// Mud check as in v2, over the whole progression or three cycles: at each
// coincidence no semitone below C4, nothing closer than a minor third below
// C3 (the chord's bass part included). Every note is a chord tone or a scale
// tension that is not a semitone above a chord tone, and one instant always
// hears one chord.
test('coincidences are clean, consonant and on one chord',()=>{
  let full=0,together=0
  for(const seed of seeds(300)){
    const s=v3(seed)
    if(s.ensemble)continue
    const end=Math.min(s.progression.length*chordLength(s),3*cycleBeats(s))
    const groups=new Map()
    for(const h of crossings(s,0,end)){
      const key=Math.round(h.beat*1e6)
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(h)
    }
    const scale=scales[s.scale].map(x=>mod12(s.root+x))
    for(const hits of groups.values()){
      const chords=new Set(hits.map(h=>chordAt(s,h.beat).index))
      assert.equal(chords.size,1,`seed ${seed}: one instant, two chords`)
      const chord=chordAt(s,hits[0].beat)
      const tones=new Set(chord.pad.map(mod12))
      const notes=hits.map(h=>note(s,h.i,h.k,h.beat).midi)
      assert.equal(new Set(notes).size,notes.length,`seed ${seed}: doubled note ${notes}`)
      for(const n of notes){
        const pc=mod12(n)
        const pedalFifth=n<48&&pc===mod12(chord.bass+7)&&scale.includes(pc)
        assert.ok(tones.has(pc)||pc===mod12(chord.bass)||pedalFifth||scale.includes(pc)&&!tones.has(mod12(pc-1)),`seed ${seed}: ${n} against ${chord.name}`)
      }
      if(hits.length<2)continue
      together++
      if(hits.length===s.count)full++
      const all=[...new Set([...notes,chord.bass])].sort((a,b)=>a-b)
      for(let x=0;x<all.length;x++)for(let y=x+1;y<all.length;y++){
        const gap=all[y]-all[x]
        assert.ok(!(gap===1&&all[x]<60),`seed ${seed}: semitone ${all[x]}/${all[y]} in ${all}`)
        assert.ok(!(all[y]<48&&gap<3),`seed ${seed}: low cluster ${all[x]}/${all[y]} in ${all}`)
      }
    }
  }
  assert.ok(full>200&&together>full,full+' '+together)
})

test('rhythm: graded families, reunions of 3–10 minutes, slow chords on sub-alignments',()=>{
  const families=new Set()
  for(const seed of seeds(500)){
    const s=v3(seed)
    if(s.ensemble)continue
    const turns=s.layers.slice(0,s.count).map(l=>l.turns)
    const steps=new Set(turns.slice(1).map((t,i)=>t-turns[i]))
    assert.equal(steps.size,1,`seed ${seed}: ${turns}`)
    families.add(turns[0]===1||turns[0]===2&&steps.has(1)?'Harmonic':steps.has(2)?'Odd ladder':'Consecutive')
    const reunion=reunionBeats(s)*60/playbackBpm(s)/swings(s)
    assert.ok(reunion>=180&&reunion<=600,`seed ${seed}: ${reunion}`)
    const chordSeconds=chordLength(s)*60/playbackBpm(s)
    assert.ok(chordSeconds>=40&&chordSeconds<=600,`seed ${seed}: chord lasts ${chordSeconds}s`)
    assert.ok([1,2,3,4].some(q=>Math.abs(s.chordSpan*q*swings(s)-1)<1e-12),String(s.chordSpan))
    // At least three voices strike together where the chord changes.
    const at=chordLength(s)
    const meet=crossings(s,at-1e-6,at+1e-6).length
    assert.ok(s.chordSpan===1||meet>=3,`seed ${seed}: ${meet} voices at the change`)
  }
  assert.deepEqual([...families].sort(),[...v3Families].sort())
})

test('rests breathe between alignments but every voice sounds at each reunion',()=>{
  let resting=0
  for(const seed of seeds(200)){
    const s=v3(seed)
    if(s.ensemble)continue
    if(s.layers.some(l=>l.steps?.some(step=>step.rest)))resting++
    const period=cycleBeats(s)/swings(s)
    for(const m of [0,1,2,3]){
      const b=m*period,heard=new Set(crossings(s,b-1e-6,b+1e-6).map(h=>h.i))
      assert.equal(heard.size,s.count,`seed ${seed} reunion ${m}`)
    }
  }
  assert.ok(resting>20,String(resting))
})

test('instrument bands are contiguous, coherent and balanced',()=>{
  const layouts=new Set()
  for(const seed of seeds(300)){
    const s=v3(seed)
    if(s.ensemble){
      const sounds=Array.from({length:s.ensemble.groups},(_,g)=>s.ensemble.groupLayers[g].sound)
      const runs=sounds.filter((x,g)=>!g||x!==sounds[g-1])
      assert.equal(new Set(runs).size,runs.length,`seed ${seed}: ${sounds}`)
      continue
    }
    const voices=s.layers.slice(0,s.count)
    const basses=voices.filter(l=>l.role==='Bass').length
    const melodic=voices.slice(basses).map(l=>l.sound)
    const runs=melodic.filter((x,i)=>!i||x!==melodic[i-1])
    assert.equal(runs.length,3,`seed ${seed}: ${melodic}`)
    assert.equal(new Set(runs).size,3)
    assert.equal(s.sound,runs[1])
    assert.ok(new Set(voices.slice(0,basses).map(l=>l.sound)).size===1)
    layouts.add(runs.join('/'))
    // The high band, with the most voices striking fastest, sits quietest.
    const level=name=>{const v=voices.filter((l,i)=>i>=basses&&l.sound===name).map(l=>l.volume);return v.reduce((a,b)=>a+b,0)/v.length}
    assert.ok(level(runs[2])<level(runs[1])&&level(runs[1])<level(runs[0]))
    assert.ok(voices.every(l=>!['Square','Saw'].includes(l.sound)))
  }
  assert.ok(layouts.size>=8,String(layouts.size))
})

// The mixer keeps at most 96 strikes ringing; a strike rings for attack plus
// release times its longest partial (the Resonance body).
test('ringing strikes stay under the oscillator budget, reunions included',()=>{
  for(const seed of seeds(150)){
    const s=v3(seed)
    if(s.ensemble)continue
    const life=(s.attack+s.release*v3Release.life)/1000
    const toSeconds=60/playbackBpm(s)
    const times=crossings(s,0,cycleBeats(s)).map(h=>h.beat*toSeconds)
    const cycle=cycleBeats(s)*toSeconds,all=[...times,...times.map(t=>t+cycle)]
    let peak=0
    for(let a=0,b=0;a<times.length;a++){
      while(b<all.length&&all[b]<all[a]+life-1e-9)b++
      peak=Math.max(peak,b-a)
    }
    assert.ok(peak<=96,`seed ${seed}: ${peak} strikes ringing`)
    const rate=times.length/cycle
    assert.ok(rate>=.8&&rate<=3.5,`seed ${seed}: ${rate.toFixed(2)} strikes a second`)
  }
  assert.equal(peakStrikes([1,2],10,1,1),2)
})

test('repeating groups: distinct pitches rising with speed inside every group',()=>{
  let checked=0
  for(const seed of seeds(500)){
    const s=v3(seed)
    if(!s.ensemble)continue
    checked++
    const p=s.ensemble,per=p.notes*p.copies
    assert.equal(p.order,'Custom');assert.equal(p.strikeLine,'Straight')
    const lap=cycleBeats(s)
    for(let c=0;c<s.progression.length;c++){
      const beat=(c+.5)*chordLength(s)
      if(beat>lap*64)break
      for(let g=0;g<p.groups;g++){
        const members=Array.from({length:per},(_,n)=>g*per+n)
        const midi=members.map(i=>note(s,i,0,beat).midi)
        assert.equal(new Set(midi).size,midi.length,`seed ${seed} group ${g}: ${midi}`)
        const bySpeed=[...members].sort((a,b)=>ensembleRate(p,a)-ensembleRate(p,b)).map(i=>note(s,i,0,beat).midi)
        assert.ok(bySpeed.every((n,i)=>!i||n>bySpeed[i-1]),`seed ${seed}: ${bySpeed}`)
        assert.ok(midi.every(n=>n<=103))
      }
    }
  }
  assert.ok(checked>50)
})

test('variety across 200 seeds',()=>{
  const all=seeds(200).map(v3)
  assert.ok(new Set(all.map(s=>s.name.split(' · ')[1])).size>=25)
  const used=new Set(all.map(s=>progressionBank.find(p=>p.name===s.name.split(' · ')[1]).mood))
  assert.deepEqual([...used].sort(),[...moods].sort())
  assert.deepEqual([...new Set(all.filter(s=>!s.ensemble).map(s=>s.view))].sort(),['Orbits','Pendulums','Strings'])
  assert.equal(new Set(all.map(s=>s.root)).size,12)
  assert.ok(new Set(all.map(s=>s.palette)).size>=4)
  assert.ok(all.every(s=>['Glacier','Liquid','Ember','Dusk'].includes(s.palette)))
  const counts=new Set(all.filter(s=>!s.ensemble).map(s=>s.count))
  assert.ok(counts.size>=6,[...counts].join())
})

// A ladder depends only on progression, key and size, so check every one a
// v3 scene can use: all rungs strike together at a reunion.
test('every progression, key and size: ladders the generator accepts are clean and hold the bass',()=>{
  let used=0
  for(const entry of progressionBank)for(let key=0;key<12;key++)for(const bassOctave of [-1]){
    const s={...makeScore(''),root:key,scale:entry.mode,octave:3,bassOctave,chordSpan:1/8,seconds:240}
    const chords=settleHarmony(s,entry,key)
    const scale=scales[entry.mode].map(x=>(key+x)%12)
    const sounding=chords.map((_,c)=>chordAt(s,(c+.5)*30*s.bpm/60))
    for(let size=16;size<=30;size++){
      const ladders=sounding.map(ch=>({ch,rungs:ladderRungs(ch.pad.map(p=>p%12),ch.bass,ch.custom.root,scale,size).rungs}))
      if(size>16&&ladders.some(l=>Math.max(...l.rungs)>ladderCeiling+3))continue
      used++
      for(const {ch,rungs} of ladders){
        const where=`${entry.name} in ${key} size ${size} ${ch.name}: ${rungs}`
        assert.equal(rungs.length,size,where)
        assert.ok(rungs.every((n,i)=>!i||n>rungs[i-1]&&!(n-rungs[i-1]===1||rungs[i-1]<60&&n-rungs[i-1]<=2))&&rungs.at(-1)<=104,where)
        assert.ok(rungs.filter(n=>n<48).length>=2,where)
        assert.ok(rungs[0]>=ch.bass||mod12(rungs[0]-ch.bass)===0,where)
        const all=[...new Set([...rungs,ch.bass])].sort((a,b)=>a-b)
        for(let x=1;x<all.length;x++){
          assert.ok(!(all[x]-all[x-1]===1&&all[x-1]<60),'semitone '+where)
          assert.ok(!(all[x]<48&&all[x]-all[x-1]<3),'low cluster '+where)
        }
      }
    }
  }
  assert.ok(used>2000,String(used))
})

test('v3 numbers are pinned: a v3 number recalls the same scene forever',()=>{
  for(const [seed,scene] of Object.entries(v3Pinned))
    assert.equal(JSON.stringify(discoveryV3(Number(seed),55)),JSON.stringify(scene),'seed '+seed)
})

test('options steer v3 deterministically, are stored, validated and rebuild the scene',()=>{
  assert.deepEqual(discoveryV3(4242,55,{}),discoveryV3(4242,55))
  assert.equal(discoveryV3(4242,55).discoveryOptions,undefined)
  for(const seed of seeds(60)){
    const night=discoveryV3(seed,55,{mood:'Night',key:5,arrangement:'Voices',notes:[24,26]})
    assert.equal(progressionBank.find(p=>p.name===night.name.split(' · ')[1]).mood,'Night')
    assert.equal(night.root,5)
    assert.ok(!night.ensemble&&night.count>=16&&night.count<=26,String(night.count))
    assert.deepEqual(night.discoveryOptions,{mood:'Night',key:5,arrangement:'Voices',notes:[24,26]})
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(night))),night)
    assert.deepEqual(recallDiscovery(seed,55,3,night.discoveryOptions),night)
    const groups=discoveryV3(seed,55,{arrangement:'Patterns',notes:[20,24]})
    assert.ok(groups.ensemble&&population(groups.ensemble)>=20&&population(groups.ensemble)<=24)
    // Keep the rhythm of one scene under the harmony of another number.
    const source=v3(seed)
    if(source.ensemble)continue
    const kept=discoveryV3(seed+1,55,{keepRhythmFrom:source})
    assert.equal(kept.discoveryOptions.rhythm.turns.length,source.count)
    assert.deepEqual([kept.view,kept.bpm,kept.seconds,kept.count],[source.view,source.bpm,source.seconds,source.count])
    assert.deepEqual(kept.layers.slice(0,kept.count).map(l=>l.turns),source.layers.slice(0,source.count).map(l=>l.turns))
    assert.deepEqual(recallDiscovery(seed+1,55,3,kept.discoveryOptions),kept)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(kept))),kept)
    assert.deepEqual(rhythmOf(kept),rhythmOf(source))
  }
  assert.throws(()=>validateScore({...discoveryV3(3,55,{mood:'Night'}),discoveryOptions:{mood:'Noon'}}))
  assert.throws(()=>validateScore({...discoveryV3(3,55),discoveryOptions:{notes:[25,21]}}))
})

// Whatever sounds together at a chord change never rubs: sorted, no two
// neighbours a semitone apart, and below C4 none closer than a minor third.
// Repeating groups are checked group by group (copies and groups may share notes).
test('500 seeds: no semitone neighbours and no low seconds at any chord change',()=>{
  let pairs=0
  const clean=(notes,where)=>{
    const sorted=[...notes].sort((a,b)=>a-b)
    for(let x=1;x<sorted.length;x++){
      pairs++
      const gap=sorted[x]-sorted[x-1]
      assert.ok(gap!==1&&!(sorted[x-1]<60&&gap<=2),`${where}: ${sorted[x-1]}/${sorted[x]} in ${sorted}`)
    }
  }
  for(const seed of seeds(500)){
    const s=v3(seed)
    const beats=s.progression.map((_,c)=>c*chordLength(s)).filter(b=>b<=cycleBeats(s)*s.progression.length)
    for(const beat of [...beats,...slots(s)]){
      if(s.ensemble){
        // A Strike clock's conductor closes the outgoing chord exactly at the
        // change, so read each group just after it.
        const p=s.ensemble,per=p.notes*p.copies,at=beat+1e-5
        for(let g=0;g<p.groups;g++)for(let c=0;c<p.copies;c++)
          clean(Array.from({length:p.notes},(_,n)=>note(s,g*per+c*p.notes+n,0,at).midi),`seed ${seed} group ${g}`)
      }else clean(s.layers.slice(0,s.count).map((_,i)=>note(s,i,0,beat).midi),`seed ${seed} beat ${beat}`)
    }
  }
  assert.ok(pairs>20000,String(pairs))
})
