// Musicality: the checker itself, the calm bar for Shuffle (Discovery v3),
// a baseline for every preset, and explicit known issues for presets and the
// older discovery versions. Thresholds and reasons: docs/musicality.md.
//
// Known issues are ceilings, not targets. A value may improve freely (the test
// prints a diagnostic so the entry can be tightened or removed); it fails only
// when a scene gets worse than recorded. Never raise a recorded value to make
// a change pass without saying why in the comment beside it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,onsets,clusters,dyadRoughness,roughness,muddy,kendall,intervalContent,layout,chordSlots,calm,sweepWindow,sweepEvents,sweepOrder,sweepRise,laneBands} from '../src/engine/musicality.ts'
import {crossings,turns} from '../src/engine/rhythm.ts'
import {presets,makeScore,roughLimits,chordLength,playbackBpm,note} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)
const reports=new Map()
const report=(version,seed)=>{
  const key=version+':'+seed
  if(!reports.has(key))reports.set(key,analyze(recallDiscovery(seed,55,version)))
  return reports.get(key)
}
// Allowance over a recorded value before a known issue counts as worse.
const slack={duplicateVoices:0,sharedPitchVoices:.01,pitchesPerVoice:.05,order:.01,semitoneClusters:.01,minorNinthClusters:.01,
  mudClusters:.01,bedRubClusters:.01,roughnessP95:.02,outsideHarmony:.01,perSecondMean:.1,betweenP95:0,betweenSparse:.01,silence:.01,chordMin:0}

function within(c,known){
  return c.kind==='max'?c.value<=known+slack[c.id]+1e-9:c.value>=known-slack[c.id]-1e-9
}

// ---------------------------------------------------------------- the checker

test('checker: roughness orders intervals the way the ear does',()=>{
  assert.ok(Math.abs(dyadRoughness(60,61)-1)<.01,'a minor second at C4 is the unit')
  assert.equal(dyadRoughness(60,60),0)
  assert.ok(dyadRoughness(60,72)<.02,'an octave is smooth')
  const order=[1,2,3,4,5,7].map(g=>dyadRoughness(60,60+g))
  assert.ok(order[0]>order[1]&&order[1]>order[2]&&order[2]>order[3]&&order[3]>order[4]&&order[4]>order[5],String(order))
  assert.ok(dyadRoughness(40,44)>dyadRoughness(60,64),'a third is rougher low than in the middle')
  assert.ok(dyadRoughness(72,73)<dyadRoughness(60,61),'and smoother high')
  assert.equal(roughness([60,64,67,72]),dyadRoughness(60,64),'a coincidence is as rough as its roughest pair')
  assert.equal(roughness([60]),0)
})

test('checker: interval content, low interval limits and order',()=>{
  assert.deepEqual(intervalContent([60,61,74,66]),{semitones:1,minorNinths:1,tritones:1,mud:0})
  assert.deepEqual(intervalContent([60,60,67]),{semitones:0,minorNinths:0,tritones:0,mud:0})
  assert.ok(muddy(40,44),'a major third on E2 is mud')
  assert.ok(!muddy(48,52)&&!muddy(36,43)&&!muddy(36,48),'C3 thirds, low fifths and octaves are clear')
  assert.equal(kendall([0,1,2,3],[48,55,60,64]),1)
  assert.equal(kendall([0,1,2,3],[64,60,55,48]),-1)
  assert.ok(Math.abs(kendall([0,1,2,3],[48,64,55,60]))<.5)
})

test('checker: clusters are anchored at their first strike, so dense runs never chain',()=>{
  const at=t=>({t,midi:60,i:0})
  assert.deepEqual(clusters([0,.02,.04,.06,.2].map(at)).map(c=>c.length),[2,2,1])
})

// Three against Two: voice 1 strikes at 0, 20 and 40 s, voice 2 at 0 and 30 s.
test('checker: a hand-counted scene',()=>{
  const s=presets.find(p=>p.name==='Three against Two')
  const list=onsets(s)
  assert.deepEqual(list.map(o=>[o.i,Math.round(o.t)]),[[0,0],[1,0],[0,20],[1,30],[0,40]])
  assert.deepEqual(clusters(list).map(c=>c.length),[2,1,1,1])
  const r=analyze(s)
  assert.equal(r.onsets,5);assert.equal(r.seconds,60);assert.equal(r.rhythm.reunions,1)
  assert.equal(r.harmony.multiClusters,1)
  assert.equal(r.pacing.chordMin,60)
  assert.equal(r.score,Math.round(100-r.checks.reduce((a,c)=>a+c.penalty,0)))
})

test('checker: catches doubled voices and wrapped degrees',()=>{
  const twelve={...makeScore('Twelve'),count:12,chaos:0,harmony:100,mode:'Fixed'}
  const thirteen={...twelve,count:13}
  assert.equal(analyze(twelve).pitch.duplicateVoices,0)
  // Degrees wrap at twelve voices, so voice 13 repeats voice 1.
  assert.equal(analyze(thirteen).pitch.duplicateVoices,2)
  assert.ok(analyze(thirteen).flags.some(f=>f.includes('share a note')))
  const [first,last]=layout(thirteen).filter(v=>v.i===0||v.i===12)
  assert.equal(first.midi,last.midi)
})

test('checker: the roughness limits of the clean ladder match dyadRoughness',()=>{
  // roughLimits[gap] is the lowest lower note whose interval is no rougher
  // than the calm limit; one semitone lower it is rougher (or the floor).
  for(let gap=1;gap<12;gap++){
    const lo=roughLimits[gap]
    for(let a=lo;a<=100;a++)assert.ok(dyadRoughness(a,a+gap)<=calm.roughnessP95,`${gap} at ${a}`)
    if(lo>20)assert.ok(dyadRoughness(lo-1,lo-1+gap)>calm.roughnessP95,`${gap} at ${lo-1}`)
  }
})

// ------------------------------------------------------------- Shuffle (v3)

// Discovery v3 scenes that miss one calm check today. Ceilings: the number
// of the 200 seeds that miss, and the worst value among them.
const v3Known={
  // A struck chord tone sits a semitone from a pad tone (often the root struck
  // beside the pad's major seventh or ninth in maj7/maj9 chords): the ladder
  // avoids semitones between voices but not against the sustained pad.
  bedRubClusters:{seeds:64,worst:.241},
  // Seeds 0 and 3152 (20 voices): quarter-cycle meetings of 5–6 voices fall
  // just under the third-of-voices alignment size, so they count as clutter.
  betweenSparse:{seeds:2,worst:.782},
  // Seeds 2561 and 28171 (21–22 voices in a 180 s cycle, about 3 strikes a
  // second): a few seconds between alignments carry six strikes.
  betweenP95:{seeds:2,worst:6},
}

test('Shuffle v3, 200 seeds: one pitch per voice, clean coincidences, ordered, calm and slow',t=>{
  let multi=0,struck=0
  const missed={}
  for(const seed of seeds(200)){
    const s=recallDiscovery(seed,55,3),r=report(3,seed),where='seed '+seed
    assert.ok(r.onsets>0,where);struck+=r.onsets;multi+=r.harmony.multiClusters
    // Pitch: no two voices of a group on one note, one pitch per voice per chord.
    assert.equal(r.pitch.duplicateVoices,0,where)
    assert.equal(r.pitch.sharedPitchVoices,0,where)
    assert.equal(r.pitch.pitchesPerVoice,1,where)
    // No semitone neighbours at any chord, and pitch follows position. Voices
    // rise with their lane; a pattern's phrase may run either way.
    for(const beat of chordSlots(s)){
      const lay=layout(s,beat)
      for(const g of new Set(lay.map(v=>v.group))){
        const notes=lay.filter(v=>v.group===g).map(v=>v.midi).sort((a,b)=>a-b)
        for(let j=1;j<notes.length;j++)assert.ok(notes[j]-notes[j-1]>1,`${where}: semitone neighbours ${notes}`)
      }
    }
    const start=layout(s,0).filter(v=>!v.bass&&v.group===0)
    const tau=kendall(start.map(v=>v.position),start.map(v=>v.midi))
    assert.ok(s.ensemble?Math.abs(tau)>=.99:tau>=.99,`${where}: order ${tau}`)
    // Coincidences: no semitone rubs, few minor ninths, no mud, low roughness, in key.
    assert.equal(r.harmony.semitoneClusters,0,where)
    assert.ok(r.harmony.minorNinthClusters<=calm.minorNinthClusters,where)
    assert.ok(r.harmony.mudClusters<=calm.mudClusters,where)
    assert.ok(r.harmony.roughnessP95<=calm.roughnessP95,`${where}: roughness ${r.harmony.roughnessP95}`)
    assert.ok(r.harmony.outsideHarmony<=calm.outsideHarmony,where)
    // Density and space.
    assert.ok(r.rhythm.perSecondMean<=calm.perSecondMean,where)
    assert.ok(r.rhythm.silence>=calm.silence,where)
    // Harmony moves slowly.
    assert.ok(r.pacing.chordMin>=calm.chordMin,`${where}: ${r.pacing.chordMin} s chord`)
    for(const c of r.checks)if(!c.pass){
      assert.ok(v3Known[c.id],`${where}: new failure ${c.id} = ${c.value}`)
      const m=missed[c.id]??={seeds:0,kind:c.kind,worst:c.value}
      m.seeds++;m.worst=c.kind==='max'?Math.max(m.worst,c.value):Math.min(m.worst,c.value)
    }
  }
  assert.ok(struck>20000&&multi>2000,`non-vacuous: ${struck} strikes, ${multi} coincidences`)
  for(const [id,known] of Object.entries(v3Known)){
    const now=missed[id]??{seeds:0,worst:undefined}
    assert.ok(now.seeds<=known.seeds,`v3 ${id}: ${now.seeds} seeds miss, recorded ${known.seeds}`)
    if(now.seeds)assert.ok(within({...now,id,value:now.worst},known.worst),`v3 ${id}: worst ${now.worst}, recorded ${known.worst}`)
    if(now.seeds<known.seeds)t.diagnostic(`v3 ${id} improved: ${now.seeds} seeds (recorded ${known.seeds}); tighten v3Known`)
  }
})

// ---------------------------------------------------------------- presets

// Every preset must clear this floor: it sounds, it stays in key, and it is
// not harsh or frantic. The calm bar is stricter; misses are listed below.
test('every preset meets the baseline',()=>{
  for(const p of presets){
    const r=analyze(p),where=p.name
    assert.ok(r.onsets>0,where)
    assert.ok(r.harmony.semitoneClusters<=.2,where)
    assert.ok(r.harmony.outsideHarmony<=calm.outsideHarmony,where)
    assert.ok(r.harmony.roughnessP95<=1.1,where)
    assert.ok(r.rhythm.perSecondMean<=8,where)
    assert.ok(r.rhythm.silence>=.1,where)
    assert.ok(r.pacing.chordMin>=5,where)
  }
})

// Presets that miss the calm bar today, with the measured values and the
// reason. Every other preset meets the whole bar (see the deliberate preset
// changes in REGRESSION.md for the values before).
const presetKnown={
  // Pieces keep the harmonic rhythm of the work they are after, a chord a bar
  // (docs/plans/pieces.md): far quicker than the calm bar's 40 s, slowed only as
  // far as the music allows. Every other check passes.
  'Ground in G Minor':{chordMin:5},
  'Broken Chords in C':{chordMin:5.8},
  'Prelude in C':{chordMin:5.3},
  'Silent Night':{chordMin:5},
  'Greensleeves':{chordMin:5},
}

test('presets: the calm bar, or a known issue that has not got worse',t=>{
  assert.deepEqual(Object.keys(presetKnown).filter(n=>!presets.some(p=>p.name===n)),[],'known issues name real presets')
  for(const p of presets){
    const r=analyze(p),known=presetKnown[p.name]??{}
    for(const c of r.checks){
      if(c.pass){
        if(known[c.id]!==undefined)t.diagnostic(`${p.name}: ${c.id} now passes (${c.value}); remove it from presetKnown`)
        continue
      }
      assert.ok(known[c.id]!==undefined,`${p.name}: new calm-bar miss ${c.id} = ${c.value}`)
      assert.ok(within(c,known[c.id]),`${p.name}: ${c.id} got worse, ${c.value} vs recorded ${known[c.id]}`)
    }
  }
})

// ------------------------------------------------------------ v1 and v2

// Recall-only versions, measured on the same 200 seeds as v3. Ceilings are
// seeds missing each check and the worst value. v1 assigns degrees by voice
// index (wrapping every twelve) with Rise/Bounce/Wander and chaos; v2 voices
// climb chord tones with neighbour-note steps, and its patterns repeat notes
// inside a phrase.
const legacyKnown={
  1:{duplicateVoices:{seeds:200,worst:24},sharedPitchVoices:{seeds:200,worst:1},order:{seeds:200,worst:.011},
    semitoneClusters:{seeds:135,worst:.333},minorNinthClusters:{seeds:68,worst:.235},roughnessP95:{seeds:160,worst:1.043},
    pitchesPerVoice:{seeds:140,worst:2.282},bedRubClusters:{seeds:126,worst:.42},betweenSparse:{seeds:5,worst:.765},mudClusters:{seeds:6,worst:.158}},
  2:{duplicateVoices:{seeds:192,worst:36},sharedPitchVoices:{seeds:195,worst:1},bedRubClusters:{seeds:92,worst:.556},
    pitchesPerVoice:{seeds:44,worst:4},minorNinthClusters:{seeds:81,worst:.227},roughnessP95:{seeds:55,worst:.839},
    chordMin:{seeds:31,worst:30},order:{seeds:47,worst:.036},betweenSparse:{seeds:5,worst:.789}},
}
test('Discovery v1 and v2: known issues have not got worse',t=>{
  for(const version of [1,2]){
    const missed={}
    for(const seed of seeds(200)){
      const r=report(version,seed)
      assert.ok(r.onsets>0,`v${version} seed ${seed}`)
      for(const c of r.checks)if(!c.pass){
        assert.ok(legacyKnown[version][c.id],`v${version} seed ${seed}: new miss ${c.id} = ${c.value}`)
        const m=missed[c.id]??={seeds:0,kind:c.kind,worst:c.value}
        m.seeds++;m.worst=c.kind==='max'?Math.max(m.worst,c.value):Math.min(m.worst,c.value)
      }
    }
    for(const [id,known] of Object.entries(legacyKnown[version])){
      const now=missed[id]
      if(!now){t.diagnostic(`v${version} ${id} no longer misses; remove it`);continue}
      assert.ok(now.seeds<=known.seeds+2,`v${version} ${id}: ${now.seeds} seeds miss, recorded ${known.seeds}`)
      assert.ok(within({...now,id,value:now.worst},known.worst),`v${version} ${id}: worst ${now.worst}, recorded ${known.worst}`)
    }
  }
})

// ------------------------------------------------------------- Shuffle (v4)

// Discovery v4 over the same 200 seeds, each analysed over its whole cycle
// and progression (up to an hour), not only the first ten minutes: the full
// calm bar with no known issues, and pad rubs at most 2 %.
const whole=s=>{
  if(s.ensemble)return {}
  const span=Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s))
  return {seconds:span,maxSeconds:span}
}
test('Shuffle v4, 200 seeds: the whole calm bar over the whole cycle, and no pad rubs',()=>{
  let struck=0,multi=0
  for(const seed of seeds(200)){
    const s=recallDiscovery(seed,55,4),r=analyze(s,whole(s)),where='v4 seed '+seed
    struck+=r.onsets;multi+=r.harmony.multiClusters
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],where)
    assert.ok(r.harmony.bedRubClusters<=.02,`${where}: pad rubs ${r.harmony.bedRubClusters}`)
    assert.equal(r.score,100,where)
  }
  assert.ok(struck>200000&&multi>2000,`non-vacuous: ${struck} strikes, ${multi} coincidences`)
})

// Sweeps (individual voices; pattern phrases are pad arpeggios by design).
// Windows are fixed in real seconds: the first minute, and the half-minute
// either side of the first sweep event (5–11 minutes in). Each voice group is
// read as its own line (sweepWindow): the waves are layered in their own
// instruments and registers. Neighbour voices: successive single strikes of a
// line from neighbouring lanes; stepwise: its successive tops moving at most
// two semitones.
//
// Known shortfall: the brief asked for 50 % stepwise. The stepwise waves
// reach about 48 % (only about 57 % of clean gaps above E4 are whole steps,
// and each sweep wraps from top to bottom); the arpeggio wave moves by chord
// tones by design (about 21 %), so all lines together average about 39 %.
// These are floors, not targets.
test('Shuffle v4 sweeps: mostly neighbouring voices in the first minute and around sweep events',t=>{
  const first=[],event=[]
  for(const seed of seeds(200)){
    const s=recallDiscovery(seed,55,4)
    if(s.ensemble)continue
    const at=sweepEvents(s)[0]
    assert.ok(at>=300&&at<=700,`seed ${seed}: first sweep at ${at} s`)
    first.push(sweepWindow(s,0,60));event.push(sweepWindow(s,at-30,at+30))
  }
  const mean=(list,k)=>list.reduce((a,w)=>a+w[k],0)/list.length
  const least=(list,k)=>Math.min(...list.map(w=>w[k]))
  assert.ok(first.length>140,String(first.length))
  for(const [name,list] of [['first minute',first],['around the first sweep',event]]){
    assert.ok(least(list,'neighbourVoice')>=.75,`${name}: worst neighbour share ${least(list,'neighbourVoice')}`)
    assert.ok(mean(list,'neighbourVoice')>=.85,`${name}: mean neighbour share ${mean(list,'neighbourVoice')}`)
    assert.ok(mean(list,'stepwise')>=.35,`${name}: mean stepwise ${mean(list,'stepwise')}`)
    assert.ok(least(list,'stepwise')>=.2,`${name}: worst stepwise ${least(list,'stepwise')}`)
    t.diagnostic(`${name}: neighbours ${mean(list,'neighbourVoice').toFixed(2)} (worst ${least(list,'neighbourVoice')}), stepwise ${mean(list,'stepwise').toFixed(2)} (worst ${least(list,'stepwise')})`)
  }
  // Line by line, v4 is more ordered than v3 over its first ten minutes too.
  const tenMinutes=v=>{
    const w=seeds(60).map(seed=>recallDiscovery(seed,55,v)).filter(s=>!s.ensemble).map(s=>sweepWindow(s,0,600))
    return w.reduce((a,x)=>a+x.neighbourVoice,0)/w.length
  }
  const [v3,v4]=[tenMinutes(3),tenMinutes(4)]
  assert.ok(v4>v3+.1,JSON.stringify({v3,v4}))
})

// A pleasant register: melody from E2 (MIDI 40) to C7 (96), only Bass-role
// voices lower (from E1, 28). Every preset (Melody shapes and motion as
// written, the first strikes of every chord) and every v4 scene.
test('register: presets and Shuffle v4 keep melody within E2–C7 and bass from E1',()=>{
  const check=(s,where)=>{
    // A Conversation's parts: voice, canons, ticks, root (its bass), bed and bowl. A Harmonograph's lanes: pens, bass pen (8), bed.
    // A piece's lanes: its bass (0), inner voices, melody and four variation voices.
    const voices=s.piece?7:s.conversation?9:s.harmonograph?10:s.ensemble?Math.min(60,s.ensemble.notes*s.ensemble.groups*s.ensemble.copies):s.count
    const beats=[0,...(s.progression??[]).map((_,c)=>(c+.5)*chordLength(s))]
    for(let i=0;i<voices;i++)for(const b of beats)for(let k=0;k<4;k++){
      const midi=note(s,i,k,b).midi,bass=s.piece?i===0:s.conversation?i===6:s.harmonograph?i===8:!s.ensemble&&s.layers[i].role==='Bass'
      assert.ok(bass?midi>=28&&midi<=96:midi>=40&&midi<=96,`${where}: voice ${i} on ${midi}`)
    }
  }
  for(const p of presets)check(p,p.name)
  for(const seed of seeds(200))check(recallDiscovery(seed,55,4),'v4 seed '+seed)
  for(const seed of seeds(200))check(recallDiscovery(seed,55,5),'v5 seed '+seed)
})

test('Shuffle v5, 200 seeds: the whole calm bar over the whole cycle, no pad rubs, neighbouring voices in the first minute',()=>{
  let struck=0
  const first=[]
  for(const seed of seeds(200)){
    const s=recallDiscovery(seed,55,5),r=analyze(s,whole(s)),where='v5 seed '+seed
    struck+=r.onsets
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>`${c.id} ${c.value}`),[],where)
    assert.ok(r.harmony.bedRubClusters<=.02,`${where}: pad rubs ${r.harmony.bedRubClusters}`)
    if(!s.ensemble)first.push(sweepWindow(s,0,60))
  }
  assert.ok(struck>200000,String(struck))
  const mean=k=>first.reduce((a,w)=>a+w[k],0)/first.length
  assert.ok(Math.min(...first.map(w=>w.neighbourVoice))>=.75&&mean('neighbourVoice')>=.85,String(mean('neighbourVoice')))
})

// Sweep pitch order (docs/musicality.md): the first strikes of each group
// after the voices line up should climb, and each group should be drawn as
// one band of lanes rising outward. Bars: first sweep ≥ 0.9 rising in every
// group, lanes 1, for presets with voice groups and for Shuffle (v5).
// Heard with every part playing: under Unfold (Daybreak) a group may join between line-ups.
const swept=presets.map(p=>({...p,unfold:undefined})),grouped=swept.filter(p=>p.ladderGroups?.length&&!p.layers.some(l=>l.written))
test('checker: sweep order reads a rising, a falling and an interleaved line',()=>{
  const s=presets.find(p=>p.name==='Quiet Symmetry')
  assert.equal(sweepRise(s,0).worst,1)
  // Without the sweep order its groups fall: the fastest voice took the top note.
  assert.equal(sweepRise({...s,sweepOrder:undefined},0).rising,0)
  assert.equal(sweepRise({...s,sweepOrder:'Falling'},0).rising,0)
  assert.equal(laneBands(s),1)
  assert.equal(laneBands({...s,pitchLayout:'High inside'}),0)
})
test('presets with voice groups: every first sweep climbs, each group one band, timing untouched',t=>{
  // Sunflower (2026-12-22) made it 7: two bass voices, a chord group and a steps group;
  // Rose Window and Mandala (2026-12-23) made it 9, Venus Rose and Resonant Chain 11, Silk and Rosette 13, Corner to Corner and Carom 15, Mediant 16, Evensong 17, Daybreak 18, Northern Lights and Low Tide (a ladder of ten each) 20, Star over Bethlehem 21, Slow Parting (a ladder of thirteen) 22.
  // Scenes with a written tune are left out: a tune is not a sweep (sweepExceptions).
  assert.equal(grouped.length,22)
  for(const s of grouped){
    const o=sweepOrder(s)
    assert.ok(o.first>=.9&&o.firstWorst>=.9,s.name+' '+JSON.stringify(o))
    assert.equal(o.lanes,1,s.name)
    // Only pitch moves: the strikes are the same with or without the order.
    const plain={...s,sweepOrder:undefined}
    assert.deepEqual(crossings(s,0,400),crossings(plain,0,400),s.name)
    t.diagnostic(`${s.name}: first sweep ${o.first} (was ${sweepOrder(plain).first})`)
  }
  // Long Arc already ran fastest-lowest: its notes are unchanged.
  const arc=presets.find(p=>p.name==='Long Arc'),plain={...arc,sweepOrder:undefined}
  for(let i=0;i<arc.count;i++)for(const beat of [0,500,4000])assert.equal(note(arc,i,0,beat).midi,note(plain,i,0,beat).midi)
})
// Every built-in preset's first sweep climbs in every group, inside to
// outside. An exception needs a reason here and in docs/musicality.md.
const sweepExceptions={Fountain:'falls on purpose: high notes in the middle, each phrase running outward from them',
  ...Object.fromEntries(['Shchedryk','Veni Emmanuel','In the Bleak Midwinter'].map(n=>[n,'plays a written tune, whose notes come in the tune’s order (christmas.test.mjs)']))}
test('every preset: the first sweep climbs in each group, drawn as rising bands; timing untouched',t=>{
  assert.deepEqual(Object.keys(sweepExceptions).filter(n=>!presets.some(p=>p.name===n)),[],'exceptions name real presets')
  // A Conversation, a Harmonograph or a piece has no lanes or sweeps: their own checks are in conversation.test.mjs, harmonograph.test.mjs and pieces.test.mjs.
  for(const s of swept.filter(p=>!p.conversation&&!p.harmonograph&&!p.piece)){
    const o=sweepOrder(s),lines=sweepRise(s,0).lines,rises=o.firstWorst>=.9&&o.lanes===1&&lines>=1
    if(sweepExceptions[s.name]){assert.ok(!rises,`${s.name} now rises: remove it from sweepExceptions`);continue}
    assert.ok(rises,`${s.name}: first sweep ${JSON.stringify(o)}, ${lines} lines`)
    // Only pitch moves: the strikes are the same with or without the order.
    if(s.sweepOrder&&!s.ensemble)assert.deepEqual(crossings(s,0,400),crossings({...s,sweepOrder:undefined},0,400),s.name)
    t.diagnostic(`${s.name}: first sweep ${o.firstWorst} in ${lines} lines`)
  }
})
// Presets without a voice ladder take their notes by speed (sweepRank): the
// same notes as before, reordered, so the fastest voice plays the lowest.
test('presets without a voice ladder: Rising reorders the same notes by speed',()=>{
  const plain=presets.filter(p=>p.sweepOrder&&!p.ladder&&!p.ensemble)
  assert.ok(plain.length>=10,String(plain.length))
  for(const s of plain){
    const voices=Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum')
    for(const beat of [0,chordLength(s)*1.5]){
      const now=voices.map(i=>note(s,i,0,beat).midi),was=voices.map(i=>note({...s,sweepOrder:undefined},i,0,beat).midi)
      assert.deepEqual(now.slice().sort((a,b)=>a-b),was.slice().sort((a,b)=>a-b),s.name)
      const fastFirst=voices.slice().sort((a,b)=>turns(s,b)-turns(s,a)||a-b).map(i=>now[voices.indexOf(i)])
      assert.ok(fastFirst.every((m,k)=>!k||m>fastFirst[k-1]),`${s.name} beat ${beat}: ${fastFirst}`)
    }
  }
  // A voice ladder keeps its own rule: a v5 scene under a Melody shape
  // sounds as it did before presets used the order without a ladder.
  for(const seed of seeds(10)){
    const v5=recallDiscovery(seed,55,5)
    if(v5.ensemble)continue
    const shaped={...v5,melodyShape:'Pentatonic'}
    for(let i=0;i<v5.count;i++)if(v5.layers[i].role!=='Bass')
      assert.equal(note(shaped,i,0,100).midi,note({...shaped,sweepOrder:undefined},i,0,100).midi,'v5 seed '+seed)
  }
})
test('Shuffle v5 sweeps climb (100 seeds); v4 sweeps fell, kept for recall',t=>{
  let v4=0
  for(const seed of seeds(100)){
    const o=sweepOrder(recallDiscovery(seed,55,5))
    assert.ok(o.first>=.9&&o.firstWorst>=.9&&o.lanes===1,'v5 seed '+seed+' '+JSON.stringify(o))
    if(o.later!==null)assert.ok(o.later>=.85,'v5 seed '+seed+' '+JSON.stringify(o))
    v4+=sweepOrder(recallDiscovery(seed,55,4)).first
  }
  // Known (v4, recall only): its waves gave the fastest voice the top note.
  assert.ok(v4/100<=.05,String(v4/100))
  t.diagnostic('v4 first sweep rising share '+(v4/100).toFixed(3))
})

// Shape layers (score.stack): the checker hears a stacked scene as the
// scheduler plays it, every sounding layer on the main clock, in the main
// scene's harmony and transposed; a muted layer adds nothing.
test('the checker hears shape layers: each layer\'s strikes on the main clock, in the main harmony',async()=>{
  const {stackOnsets,onsets,layerStride}=await import('../src/engine/musicality.ts')
  const {artClock}=await import('../src/engine/art.ts')
  const {crossings}=await import('../src/engine/rhythm.ts')
  const {discoveryV6}=await import('../src/engine/discovery.ts')
  let stacked=0
  for(let seed=0;seed<400&&stacked<6;seed+=7){
    const s=discoveryV6(seed,55)
    if(!s.stack)continue
    stacked++
    const w={seconds:240},{stack,...plain}=s,art=s.stack[1],{score,ratio}=artClock(s,art)
    const all=stackOnsets(s,w),main=onsets(plain,w),layer=all.filter(o=>o.i>=layerStride)
    assert.equal(all.length-layer.length,main.length,'seed '+seed+': the main scene as before')
    const beats=240*s.bpm/60
    const hits=crossings(score,0,beats*ratio).filter(h=>!score.layers[h.i]?.muted||score.ensemble)
    assert.equal(layer.length,hits.length,'seed '+seed)
    for(const o of layer.slice(0,40)){
      const h=hits.find(x=>x.i===o.i-layerStride&&x.k===o.k)
      assert.equal(o.midi,note(score,h.i,h.k,h.beat/ratio,s).midi,'seed '+seed+': in the main harmony')
    }
    assert.equal(analyze(s,w).onsets,all.length)
    const up={...s,stack:[s.stack[0],{...art,transpose:12}]},muted={...s,stack:[s.stack[0],{...art,mute:true}]}
    assert.deepEqual(stackOnsets(up,w).filter(o=>o.i>=layerStride).map(o=>o.midi),layer.map(o=>Math.min(120,o.midi+12)))
    assert.equal(stackOnsets(muted,w).length,main.length)
  }
  assert.equal(stacked,6)
})
