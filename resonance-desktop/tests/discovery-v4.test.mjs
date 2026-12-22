// Discovery v4: the pendulum wave Shuffle. Musical bars (calm, pad rubs,
// sweeps) are in musicality.test.mjs; this file checks the scene itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeScore,ladderTones,groupRungs,lowIntervalLimits,roughLimits,note,chordAt,chordLength,scales,playbackBpm,swell,voicedPitch} from '../src/engine/score.ts'
import {settleHarmony,discoveryV3,discoveryV4,recallDiscovery,surprise,progressionBank,moods,sweepSeconds,v4Groups} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {population} from '../src/engine/ensemble.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)
const scenes=new Map()
const v4=seed=>{if(!scenes.has(seed))scenes.set(seed,discoveryV4(seed,55));return scenes.get(seed)}
const swings=s=>['Pendulums','Strings'].includes(s.view)?2:1
const gcd=(a,b)=>b?gcd(b,a%b):a
const slots=s=>s.progression.map((_,c)=>(c+.5)*chordLength(s))
const pinned=JSON.parse(readFileSync(new URL('./fixtures/discovery-v4.json',import.meta.url),'utf8'))
const rubs=(n,bed)=>bed.some(b=>Math.abs(n-b)===1||Math.abs(n-b)===13)
// Every pair within a minor ninth: no semitone or minor ninth, nothing under
// its low interval limit or rougher than an open third in the middle.
function clean(notes,where){
  const n=[...notes].sort((a,b)=>a-b)
  for(let x=0;x<n.length;x++)for(let y=x+1;y<n.length&&n[y]-n[x]<=13;y++){
    const gap=n[y]-n[x]
    assert.ok(gap!==1&&gap!==13,`${where}: ${n[x]}/${n[y]} in ${n}`)
    if(gap<12)assert.ok(n[x]>=Math.max(lowIntervalLimits[gap],roughLimits[gap]),`${where}: ${n[x]}/${n[y]} in ${n}`)
  }
}

test('v4 is deterministic, Shuffle and Recall use it, and it differs from v3',()=>{
  const a=discoveryV4(41207,40)
  discoveryV4(3,9);surprise(12);discoveryV3(41207,40)
  assert.deepEqual(discoveryV4(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40),a)
  assert.deepEqual(recallDiscovery(41207,40,4),a)
  assert.deepEqual({...discoveryV4(41207,90),volume:40},a)
  assert.equal(a.discoveryVersion,4)
  assert.equal(surprise(33).discoveryVersion,4)
  assert.equal(surprise(33).volume,33)
  for(const bad of [-1,12.5,100000,NaN])assert.throws(()=>discoveryV4(bad,50))
  assert.notDeepEqual(discoveryV4(41207,55).layers,discoveryV3(41207,55).layers)
})

test('v4 numbers are pinned: a v4 number recalls the same scene forever',()=>{
  for(const [key,scene] of Object.entries(pinned)){
    const seed=Number(key.split(' ').at(-1))
    const options=key.startsWith('steered')?{mood:'Night',key:5,arrangement:'Voices',notes:[16,18]}:key.startsWith('patterns')?{arrangement:'Patterns'}:undefined
    assert.equal(JSON.stringify(discoveryV4(seed,55,options)),JSON.stringify(scene),key)
  }
})

const rendered=['Felt Piano','Glass Bell','Celesta','Wood Marimba','Vibraphone','Harp','Kalimba','Singing Bowl','Soft Pad','Warm Bass']
const groupOf=(s,i)=>{let from=0;for(const [g,{size}] of s.ladderGroups.entries()){if(i<from+size)return g;from+=size}return -1}

test('300 seeds: valid, explicit about pitch, 20–30 voices or pattern notes, rendered instruments',()=>{
  let grouped=0
  const counts={}
  for(const seed of seeds(300)){
    const s=v4(seed),where='seed '+seed
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s,where)
    assert.equal(s.melodyShape,'As composed');assert.equal(s.pitchLayout,'Low inside')
    assert.equal(s.mode,'Fixed');assert.equal(s.chaos,0);assert.equal(s.harmony,100)
    assert.ok(rendered.includes(s.sound),where)
    assert.ok(progressionBank.some(p=>s.name===`Discovery ${seed} · ${p.name}`),where)
    const voices=s.ensemble?population(s.ensemble):s.count
    counts[voices]=(counts[voices]??0)+1
    assert.ok(voices>=20&&voices<=30,`${where}: ${voices} voices`)
    if(s.ensemble){
      grouped++
      assert.equal(s.cleanLadder,undefined)
      assert.ok(Object.values(s.ensemble.groupLayers).every(g=>rendered.includes(g.sound)),where)
      continue
    }
    assert.equal(s.cleanLadder,true)
    assert.equal(s.ladder,s.count)
    assert.equal(s.ladderGroups.reduce((a,g)=>a+g.size,0),s.count)
    assert.deepEqual(s.ladderGroups.map(g=>g.kind).filter((k,j,a)=>!j||k!==a[j-1]).filter(k=>k!=='spread'),['chord','steps'].filter(k=>s.ladderGroups.some(g=>g.kind===k)),where)
    // One rendered instrument per group.
    for(let g=0;g<s.ladderGroups.length;g++){
      const sounds=new Set(s.layers.slice(0,s.count).filter((_,i)=>groupOf(s,i)===g).map(l=>l.sound))
      assert.equal(sounds.size,1,where);assert.ok(rendered.includes([...sounds][0]),where)
    }
  }
  assert.ok(grouped>=30&&grouped<=90,String(grouped))
  assert.ok(Object.keys(counts).length>=8,JSON.stringify(counts))
  assert.throws(()=>validateScore({...v4(1),sweeps:0}))
  assert.throws(()=>validateScore({...v4(1),sweeps:2.5}))
  assert.throws(()=>validateScore({...v4(1),cleanLadder:'yes'}))
  assert.throws(()=>validateScore({...v4(1),ladderGroups:[{size:2,floor:40,top:30,kind:'steps'}]}))
  assert.throws(()=>validateScore({...v4(1),ladderGroups:[{size:2,floor:40,top:60,kind:'zigzag'}]}))
  assert.throws(()=>validateScore({...v4(1),discoveryVersion:5}))
})

// Each voice owns a pitch in its group, rising with its lane; no struck note
// rubs the pad, the bass or any other voice (groups may share a note); the
// register stays pleasant: bass voices from E1, the rest from E2 to C7, the
// high wave to G6.
test('every chord: one note per voice in each group, rising, clean, in a pleasant register',()=>{
  for(const seed of seeds(300)){
    const s=v4(seed)
    if(s.ensemble)continue
    const basses=s.layers.slice(0,s.count).filter(l=>l.role==='Bass').length
    assert.ok(basses>=1&&basses<=3&&s.layers.slice(0,basses).every(l=>l.role==='Bass'),'seed '+seed)
    const scale=scales[s.scale].map(x=>(s.root+x)%12)
    for(const beat of [0,...slots(s)]){
      const where=`seed ${seed} beat ${beat}`
      const chord=chordAt(s,beat),bed=[chord.bass,...chord.pad]
      const midi=s.layers.slice(0,s.count).map((_,i)=>note(s,i,0,beat).midi)
      for(let g=0;g<s.ladderGroups.length;g++){
        const own=midi.filter((_,i)=>groupOf(s,i)===g)
        assert.ok(own.every((n,j)=>!j||n>own[j-1]),`${where} group ${g}: ${own}`)
        if(s.ladderGroups[g].kind!=='spread'){
          const pool=ladderTones(chord.pad.map(p=>p%12),chord.bass,chord.custom.root,scale,bed)
            .filter(p=>s.ladderGroups[g].kind==='steps'||chord.pad.some(q=>q%12===p%12))
          const at=pool.indexOf(own[0])
          assert.deepEqual(own,pool.slice(at,at+own.length),`${where}: group ${g} on consecutive notes`)
        }
        if(g===s.ladderGroups.length-1&&s.ladderGroups[g].kind==='steps')assert.ok(own.at(-1)<=91,`${where}: high wave ${own}`)
      }
      midi.forEach((n,i)=>assert.ok(s.layers[i].role==='Bass'?n>=28&&n<48:n>=40&&n<=96,`${where}: voice ${i} on ${n}`))
      assert.ok(midi.every(n=>!rubs(n,bed)),`${where}: ${midi} over ${bed}`)
      clean([...new Set(midi)],where)
    }
  }
})

test('rhythm: waves spaced d apart, slower voices below, an hour at most, chords of 40 s to 200 s',()=>{
  const ds=new Set()
  for(const seed of seeds(300)){
    const s=v4(seed),where='seed '+seed
    if(s.ensemble)continue
    const turns=s.layers.slice(0,s.count).map(l=>l.turns)
    assert.equal(new Set(turns).size,turns.length,where)
    const d=s.sweeps;ds.add(d)
    const slowest=Math.min(...turns.filter((_,i)=>s.ladderGroups[groupOf(s,i)].kind!=='spread'))
    for(let g=0;g<s.ladderGroups.length;g++){
      const own=turns.filter((_,i)=>groupOf(s,i)===g)
      if(s.ladderGroups[g].kind==='spread'){assert.ok(own.every(n=>n<slowest),`${where}: slow group ${own}`);continue}
      assert.ok(own.every((n,j)=>!j||n-own[j-1]===d),`${where}: wave ${own}`)
      assert.equal(gcd(own[0],d),1,where)
    }
    const largest=Math.max(...s.ladderGroups.filter(g=>g.kind!=='spread').map(g=>g.size))
    assert.ok(s.seconds<=3600&&s.seconds>=sweepSeconds*(largest-1)*d*swings(s),where)
    const chord=chordLength(s)*60/playbackBpm(s)
    assert.ok(chord>=40&&chord<=200,`${where}: ${chord} s chords`)
    const rate=crossings(s,0,cycleBeats(s)).length/s.seconds
    assert.ok(rate>=1&&rate<=3,`${where}: ${rate} strikes a second`)
  }
  assert.deepEqual([...ds].sort(),[2,3,4])
})

test('sweep events swell gently; reunions and the rest of the cycle do not',()=>{
  let louder=0
  for(const seed of seeds(60)){
    const s=v4(seed)
    if(s.ensemble)continue
    const events=s.sweeps*swings(s),gap=cycleBeats(s)/events
    for(let j=0;j<events;j++){
      const at=j*gap,peak=swell(s,at)
      if(j%s.sweeps===0)assert.equal(peak,1,`seed ${seed} reunion ${j}`)
      else assert.ok(Math.abs(peak-1.25)<1e-9,`seed ${seed} event ${j}: ${peak}`)
      assert.equal(swell(s,at+gap/2),1)
    }
    // note() carries the swell: the same strike is louder at a sweep event.
    const i=s.count-1
    assert.ok(Math.abs(note(s,i,3,gap).velocity/note(s,i,3,gap/2).velocity-1.25)<1e-9)
    louder++
  }
  assert.ok(louder>30)
  assert.equal(swell(makeScore('Plain'),10),1)
})

// The groups depend only on progression and key: every progression in every
// key holds at least twenty voices, and every group the generator can fill is
// clean against the pad and within the whole set.
test('every progression and key: the clean groups hold twenty voices or more',()=>{
  const totals={}
  for(const entry of progressionBank)for(let key=0;key<12;key++){
    const s={...makeScore(''),root:key,scale:entry.mode,octave:3,bassOctave:-1,chordSpan:1/8,seconds:240}
    const chords=settleHarmony(s,entry,key)
    const scale=scales[entry.mode].map(x=>(key+x)%12)
    const sounding=chords.map((_,c)=>chordAt(s,(c+.5)*30*s.bpm/60))
    const pools=sounding.map(ch=>({ch,pool:ladderTones(ch.pad.map(p=>p%12),ch.bass,ch.custom.root,scale,[ch.bass,...ch.pad])}))
    const sizes=v4Groups.map(()=>0)
    const fits=()=>pools.every(({ch,pool})=>groupRungs(pool,ch.pad,v4Groups.map((g,k)=>({...g,size:sizes[k]}))).every((r,k)=>r.length===sizes[k]))
    for(const k of [0,4,1,2,3])while(sizes[k]<v4Groups[k].size){sizes[k]++;if(!fits()){sizes[k]--;break}}
    const total=Math.min(30,sizes.reduce((a,b)=>a+b,0))
    totals[total]=(totals[total]??0)+1
    assert.ok(total>=20,`${entry.name} in ${key}: ${sizes}`)
    for(const {ch,pool} of pools){
      const rungs=groupRungs(pool,ch.pad,v4Groups.map((g,k)=>({...g,size:sizes[k]}))).flat()
      assert.ok(rungs.every(n=>!rubs(n,[ch.bass,...ch.pad])),entry.name)
      clean([...new Set(rungs)],`${entry.name} in ${key} ${ch.name}`)
    }
  }
  assert.ok(Object.keys(totals).length>1,JSON.stringify(totals))
})

// Pattern phrases arpeggiate the pad's own notes where they can: whatever
// mood, key and number, no phrase note rubs the pad or the bass.
test('patterns: phrase notes never rub the pad or the bass, in every mood and key',()=>{
  const names=new Set()
  for(const mood of moods)for(let key=0;key<12;key++)for(let n=0;n<8;n++){
    const s=discoveryV4(n*7919%100000,55,{mood,key,arrangement:'Patterns'})
    names.add(s.name.split(' · ')[1])
    const p=s.ensemble,where=s.name
    assert.ok(p&&population(p)>=20&&population(p)<=30,where)
    const motif=p.motif.map(m=>m-1)
    for(let c=0;c<s.progression.length;c++){
      const chord=chordAt(s,(c+.5)*chordLength(s)),bed=[chord.bass,...chord.pad]
      const notes=motif.map(m=>voicedPitch(s.octave,chord.custom,m))
      assert.equal(new Set(notes).size,notes.length,where)
      assert.ok(notes.every(x=>!rubs(x,bed)),`${where} ${chord.name}: ${notes} over ${bed}`)
    }
  }
  assert.equal(names.size,progressionBank.length)
})

test('options steer v4 deterministically, are stored, validated and rebuild the scene',()=>{
  assert.deepEqual(discoveryV4(4242,55,{}),discoveryV4(4242,55))
  assert.equal(discoveryV4(4242,55).discoveryOptions,undefined)
  let wavy=0,keptSweeps=0
  for(const seed of seeds(40)){
    const night=discoveryV4(seed,55,{mood:'Night',key:5,arrangement:'Voices',notes:[16,18]})
    assert.equal(progressionBank.find(p=>p.name===night.name.split(' · ')[1]).mood,'Night')
    assert.equal(night.root,5)
    assert.ok(!night.ensemble&&night.count>=16&&night.count<=18,String(night.count))
    assert.deepEqual(night.discoveryOptions,{mood:'Night',key:5,arrangement:'Voices',notes:[16,18]})
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(night))),night)
    assert.deepEqual(recallDiscovery(seed,55,4,night.discoveryOptions),night)
    const groups=discoveryV4(seed,55,{arrangement:'Patterns',notes:[20,24]})
    assert.ok(groups.ensemble&&population(groups.ensemble)>=20&&population(groups.ensemble)<=24)
    // Keep the rhythm of a v4 scene under the harmony of another number: the
    // view, tempo, cycle and the turn counts of the voices the new ladder holds.
    const source=v4(seed)
    if(source.ensemble)continue
    const kept=discoveryV4(seed+1,55,{keepRhythmFrom:source})
    assert.deepEqual([kept.view,kept.bpm,kept.seconds],[source.view,source.bpm,source.seconds])
    assert.ok(kept.count<=source.count&&kept.count>=16)
    assert.deepEqual(kept.layers.slice(0,kept.count).map(l=>l.turns),source.layers.slice(0,kept.count).map(l=>l.turns))
    wavy++;if(kept.sweeps===source.sweeps)keptSweeps++
    assert.deepEqual(recallDiscovery(seed+1,55,4,kept.discoveryOptions),kept)
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(kept))),kept)
    // A v3 rhythm works too.
    const old=discoveryV3(seed,55)
    if(!old.ensemble){
      const mixed=discoveryV4(seed,55,{keepRhythmFrom:old})
      assert.equal(mixed.seconds,old.seconds)
      assert.ok(mixed.count<=old.count)
      const turns=mixed.layers.slice(0,mixed.count).map(l=>l.turns)
      assert.ok(turns.every((n,i)=>!i||n>=turns[i-1]),'a v3 rhythm stays slow to fast')
    }
  }
  // Most kept v4 rhythms keep their wave on the pitch wave, and so their sweeps.
  assert.ok(keptSweeps>=.8*wavy,`${keptSweeps} of ${wavy}`)
  // A preset whose turn counts fall with the lane (Long Arc) is sorted slow to fast.
  const arc=discoveryV4(5,55,{keepRhythmFrom:{...makeScore('Falling'),seconds:600,count:12,layers:makeScore('').layers.map((l,i)=>({...l,turns:40-i}))}})
  const arcTurns=arc.layers.slice(0,arc.count).map(l=>l.turns)
  assert.ok(arcTurns.every((n,i)=>!i||n>arcTurns[i-1]),String(arcTurns))
  assert.throws(()=>validateScore({...discoveryV4(3,55,{mood:'Night'}),discoveryOptions:{mood:'Noon'}}))
})
