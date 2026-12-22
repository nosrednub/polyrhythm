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
import {analyze,onsets,clusters,dyadRoughness,roughness,muddy,kendall,intervalContent,layout,chordSlots,calm} from '../src/engine/musicality.ts'
import {presets,makeScore} from '../src/engine/score.ts'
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
  assert.equal(r.pacing.chordMin,30)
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

// Presets that miss the calm bar today, with the measured values. Each line
// names the musical problem; these are the improvement candidates.
const presetKnown={
  // Chaos 8 and Harmony 85 likely move voices onto each other's notes. The
  // roughness miss is one coincidence: D3–F3 (50/53), a low minor third. The
  // low interval limits call that clear, so treat it as mild.
  'Celestial Clockwork':{sharedPitchVoices:.875,pitchesPerVoice:2.125,roughnessP95:.804},
  // Wander mode: every voice roams the scale, so voices trade notes freely.
  'Midnight Rain':{sharedPitchVoices:1,pitchesPerVoice:5.889},
  // Twelve voices at 120 BPM: over six strikes a second, little silence, and
  // degrees that land a semitone apart in the Major scale.
  'The Great Convergence':{semitoneClusters:.036,roughnessP95:.766,perSecondMean:6.22,betweenP95:10,silence:.166},
  // Rise mode walks every voice through four notes.
  'Japanese Garden':{sharedPitchVoices:1,pitchesPerVoice:4,roughnessP95:.603},
  // Voices 4 and 5 start on E4 and F4 (major seventh and root of F Lydian), a
  // semitone apart in the layout itself; chaos likely adds the shared notes.
  'Northern Lights':{sharedPitchVoices:.875,pitchesPerVoice:2.875,semitoneClusters:.167,roughnessP95:.962},
  // Bounce mode and chaos 28 at 104 BPM, likely the source of the semitones and
  // minor ninths; busy.
  'Ember Dance':{sharedPitchVoices:1,pitchesPerVoice:4.571,semitoneClusters:.167,minorNinthClusters:.333,roughnessP95:.962,perSecondMean:4.17,silence:.243},
  // Octave 2: the layout starts E2 G2 B2 D3 E3, so E2–G2 is mud.
  'Deep Space':{sharedPitchVoices:1,pitchesPerVoice:3.8,mudClusters:.25,roughnessP95:.986},
  // Whole tone, Wander, Harmony 40: degrees likely collide and order is lost.
  'Prism':{duplicateVoices:6,sharedPitchVoices:1,pitchesPerVoice:5.4,order:.622,roughnessP95:.698,perSecondMean:4.7,betweenP95:6},
  // Slow scenes: the opening reunion has D3–F3 (50/53), a low minor third
  // (mild, see Celestial Clockwork). Chords last 24 or 30 s, and struck voices
  // rub the pad.
  'Still Water':{bedRubClusters:.3,roughnessP95:.804,chordMin:24},
  'Five · Seven · Eleven':{roughnessP95:.804},
  'Three against Two':{bedRubClusters:.25,roughnessP95:.804,chordMin:30},
  // Journey scenes: degrees repeat every eight voices, so many voices share a
  // note and pitch does not follow the lane; steps of ±2 add more notes.
  'Tidal Loom':{duplicateVoices:24,sharedPitchVoices:1,pitchesPerVoice:1.635,order:.163,semitoneClusters:.028,bedRubClusters:.103,roughnessP95:.804,chordMin:37.5},
  'Quiet Symmetry':{duplicateVoices:30,sharedPitchVoices:1,pitchesPerVoice:1.643,order:.094,roughnessP95:.804},
  'First Rain':{duplicateVoices:16,sharedPitchVoices:1,order:.25,semitoneClusters:.083,roughnessP95:.698,chordMin:15},
  'Crossing Light':{duplicateVoices:18,sharedPitchVoices:1,pitchesPerVoice:1.514,order:.085,semitoneClusters:.043,bedRubClusters:.158,roughnessP95:.804,perSecondMean:3.16,betweenP95:6,betweenSparse:.796,chordMin:30},
  'Low Tide':{duplicateVoices:2,sharedPitchVoices:1,order:.536,roughnessP95:.804,perSecondMean:3.75,chordMin:8},
  // Thirty voices on a fifteen-note melody: pairs of voices share each note
  // and pitch zigzags across the lanes.
  'Long Arc':{duplicateVoices:30,sharedPitchVoices:.867,order:.014},
  // Strike clock: a chord every lap (24 s) and the struck phrase rubs the pad.
  'Sixfold':{bedRubClusters:.245,roughnessP95:.641,chordMin:24},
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
