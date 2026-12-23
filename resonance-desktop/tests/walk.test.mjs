// Harmony walk (docs/FEATURES.md, HARMONY-WALK and SCALE-FOLLOWS-CHORD):
// neo-Riemannian P, L and R moves, the walks built from them, and what a
// walk writes into a scene.
import test from 'node:test'
import assert from 'node:assert/strict'
import {transform,walk,walkMoves,homeTriad,triadTones,triadName,applyWalk,walkVoicings,walkChordSeconds,walkSpanSeconds,walkKinds,walkColours,freeWalkLengths} from '../src/engine/walk.ts'
import {presets,chordAt,chordWindow,note,chordMode,makeScore,chordLength,playbackBpm} from '../src/engine/score.ts'
import {talkClockOf} from '../src/engine/voice.ts'
import {analyze} from '../src/engine/musicality.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {progressionText} from '../src/engine/progression.ts'

const pc=n=>((n%12)+12)%12
const all=Array.from({length:24},(_,i)=>({root:i%12,minor:i>=12}))
const pcsOf=t=>triadTones(t).map(x=>pc(t.root+x))
const id=t=>t.root+(t.minor?12:0)
const scene=name=>structuredClone(presets.find(p=>p.name===name))

test('P, L and R undo themselves, keep two common tones and move one note by a step',()=>{
  assert.deepEqual(transform({root:0,minor:false},'P'),{root:0,minor:true})
  assert.deepEqual(transform({root:0,minor:false},'L'),{root:4,minor:true})
  assert.deepEqual(transform({root:0,minor:false},'R'),{root:9,minor:true})
  for(const t of all)for(const m of ['P','L','R']){
    const u=transform(t,m)
    assert.deepEqual(transform(u,m),t,m+' twice returns '+triadName(t))
    assert.notEqual(u.minor,t.minor,'every move swaps major and minor')
    const a=pcsOf(t),b=pcsOf(u),kept=a.filter(x=>b.includes(x))
    assert.equal(kept.length,2,m+' on '+triadName(t)+' keeps two notes')
    const from=a.find(x=>!b.includes(x)),to=b.find(x=>!a.includes(x)),step=Math.min(pc(to-from),pc(from-to))
    assert.ok(step===1||step===2,m+' on '+triadName(t)+' moves one note by a semitone or whole tone, not '+step)
  }
})

test('Hexatonic, Octatonic and Every chord once close their cycles; LR visits all 24 triads',()=>{
  for(const start of all){
    for(const [kind,n] of [['Hexatonic',6],['Octatonic',8],['Every chord once',24]]){
      const chords=walk(kind,start),moves=walkMoves(kind,start)
      assert.equal(chords.length,n);assert.equal(moves.length,n)
      assert.deepEqual(chords[0],start)
      chords.forEach((c,i)=>i&&assert.deepEqual(c,transform(chords[i-1],moves[i-1])))
      assert.deepEqual(transform(chords[n-1],moves[n-1]),start,kind+' returns home after '+n+' steps')
      assert.equal(new Set(chords.map(id)).size,n,kind+' visits '+n+' different chords')
    }
  }
  assert.equal(walkMoves('Hexatonic',all[0]).join(''),'PLPLPL')
  assert.equal(walkMoves('Octatonic',all[0]).join(''),'RPRPRPRP')
  assert.equal(walkMoves('Every chord once',all[0]).join(''),'LR'.repeat(12))
  assert.deepEqual(walk('Hexatonic',{root:0,minor:false}).map(triadName),['C','Cm','A♭','A♭m','E','Em'])
  assert.deepEqual(walk('Octatonic',{root:0,minor:false}).map(triadName),['C','Am','A','F♯m','F♯','E♭m','E♭','Cm'])
  // Asking for more steps repeats the pattern.
  assert.equal(walk('Hexatonic',all[0],12).length,12)
})

test('Free walk is deterministic per seed, closed and never undoes a move',()=>{
  const shapes=new Set()
  const lengths=[...freeWalkLengths,...Array.from({length:30},(_,i)=>6+2*i)]
  for(const n of lengths)for(let seed=0;seed<(freeWalkLengths.includes(n)?40:3);seed++){
    const start=all[(seed*7)%24],moves=walkMoves('Free walk',start,n,seed)
    assert.equal(moves.length,n)
    assert.deepEqual(walkMoves('Free walk',start,n,seed),moves,'same seed, same walk')
    moves.forEach((m,i)=>assert.notEqual(m,moves[(i+1)%n],'move '+i+' of '+moves.join('')+' undoes the one before (the last never undoes the first)'))
    let t=start
    for(const m of moves)t=transform(t,m)
    assert.deepEqual(t,start,moves.join('')+' returns home')
    assert.deepEqual(walk('Free walk',start,n,seed),walk('Free walk',start,n,seed))
    shapes.add(moves.join(''))
  }
  assert.ok(shapes.size>40,'seeds give many different walks: '+shapes.size)
  // Odd or short lengths round up to an even length of six or more.
  assert.equal(walkMoves('Free walk',all[0],7,1).length,8)
  assert.equal(walkMoves('Free walk',all[0],2,1).length,6)
})

test('the home chord is the tonic triad, or the relative chord when the scale has none',()=>{
  assert.deepEqual(homeTriad({root:2,scale:'Minor'}),{root:2,minor:true})
  assert.deepEqual(homeTriad({root:0,scale:'Major'}),{root:0,minor:false})
  assert.deepEqual(homeTriad({root:0,scale:'Dorian'}),{root:0,minor:true})
  assert.deepEqual(homeTriad({root:0,scale:'Mixolydian'}),{root:0,minor:false})
  assert.deepEqual(homeTriad({root:0,scale:'Diminished'}),{root:3,minor:false},'C diminished has a minor third: E♭ major')
  assert.deepEqual(homeTriad({root:0,scale:'Whole tone'}),{root:9,minor:true},'C whole tone has a major third: A minor')
})

test('walk voicings move by common tones and colour sits over the triad',()=>{
  for(const start of all)for(const kind of walkKinds){
    const chords=walk(kind,start,undefined,724),led=walkVoicings(chords)
    // Every chord once sinks or climbs an octave over its 24 chords; in a few
    // keys Write progression's voice leading re-centres one voice by an octave
    // on the way (at most twice). Every other change moves one voice by a step.
    let leaps=0
    for(let i=1;i<led.length;i++){
      const a=led[i-1].tones.map(t=>t+led[i-1].root).sort((x,y)=>x-y),b=led[i].tones.map(t=>t+led[i].root).sort((x,y)=>x-y)
      const moved=a.map((x,j)=>Math.abs(x-b[j])).filter(Boolean)
      if(moved.length===1&&moved[0]<=2)continue
      leaps++
      assert.equal(kind,'Every chord once',kind+' from '+triadName(start)+' chord '+i+': '+a+' → '+b+' moves one voice by a step')
    }
    assert.ok(leaps<=2,kind+' from '+triadName(start)+' re-centres '+leaps+' times')
    for(const colour of walkColours){
      const v=walkVoicings(chords,colour)
      v.forEach((x,i)=>{
        assert.ok(led[i].tones.every(t=>x.tones.includes(t)),'the triad keeps its voicing under '+colour)
        assert.ok(x.tones.every(t=>t>=Math.min(...led[i].tones)),'colour sits over the triad’s lowest note')
        const notes=x.tones
        for(const a of notes)for(const b of notes)assert.ok(Math.abs(a-b)!==1&&Math.abs(a-b)!==13||a===b,colour+' '+x.label+' holds no semitone or minor ninth: '+notes)
        assert.equal(new Set(notes.map(pc)).size,{Triads:3,Sevenths:4,Ninths:5}[colour])
        assert.ok(notes.every(t=>t>=-24&&t<=48))
      })
    }
  }
})

test('a walk writes the progression and voicings, round-trips through save, validate and backup, and the bass plays each root',()=>{
  const s=scene('Low Tide'),patch=applyWalk(s,'Hexatonic','Sevenths')
  const next={...s,...patch}
  assert.equal(next.progression.length,6)
  assert.equal(next.scaleFollowsChord,true)
  assert.equal(progressionText(next),'Dm7 – Dmaj7 – F♯m7 – F♯maj7 – B♭m7 – B♭maj7')
  // Degrees are the nearest scale degree at or below each root, as Write progression stores.
  assert.deepEqual(next.progression,[0,0,2,2,5,5])
  const length=chordWindow(next,1).end-chordWindow(next,1).start
  const chords=next.progression.map((_,i)=>chordAt(next,(i+.5)*length))
  assert.deepEqual(chords.map(c=>c.name),['Dm7','Dmaj7','F♯m7','F♯maj7','B♭m7','B♭maj7'])
  assert.deepEqual(chords.map(c=>pc(c.bass)),[2,2,6,6,10,10],'the bass plays each root')
  const restored=validateScore(JSON.parse(JSON.stringify(next)))
  assert.deepEqual(restored.voicings,next.voicings)
  assert.deepEqual(restored.progression,next.progression)
  assert.equal(restored.scaleFollowsChord,true)
  const backup=JSON.stringify({format:'resonance-v1',favorites:[next],recent:[],saved:[next],current:next})
  const read=parseBackup(backup)
  assert.deepEqual(read.current.voicings,next.voicings)
  assert.deepEqual(read.saved[0].progression,next.progression)
  assert.equal(read.favorites[0].scaleFollowsChord,true)
  assert.throws(()=>validateScore({...next,scaleFollowsChord:'yes'}))
  // Repeating groups keep their own clock and play each chord's tones: no scale switch.
  const groups={...makeScore('Groups'),ensemble:presets.find(p=>p.ensemble)?.ensemble}
  if(groups.ensemble)assert.equal(applyWalk(groups,'Octatonic').scaleFollowsChord,undefined)
})

test('Fit to one cycle spreads the walk over the cycle and hands a Changes chord bass back to the clock',()=>{
  const s=scene('Low Tide')
  s.layers[7]={...s.layers[7],role:'Bass',changesChord:true}
  const fitted={...s,...applyWalk(s,'Every chord once','Triads',undefined,s.seed,true)}
  assert.equal(fitted.progression.length,24)
  assert.equal(fitted.chordSpan,1/24)
  assert.equal(fitted.layers[7].changesChord,undefined)
  assert.equal(fitted.layers[7].role,'Bass')
  assert.ok(Math.abs(walkChordSeconds(s,24,true)-64/24)<1e-9,'24 chords in a 64 s cycle last 2.7 s, under the calm bar’s 40 s')
  assert.ok(Math.abs(walkChordSeconds(fitted,24)-64/24)<1e-9)
  assert.equal(analyze(fitted,{seconds:64}).pacing.chordMin,2.7)
  // Without fit the clock (or the bass) stays as it was.
  const kept=applyWalk(s,'Every chord once')
  assert.equal(kept.chordSpan,undefined);assert.equal(kept.layers,undefined)
  // Long Arc's hour holds 24 chords of 150 s.
  assert.ok(Math.abs(walkChordSeconds(scene('Long Arc'),24,true)-150)<1e-9)
})

test('melody shapes read each chord’s own scale when the scale follows the chord',()=>{
  for(const shape of ['Scale steps','Pentatonic','Chord arpeggio'])for(const name of ['Low Tide','Long Arc']){
    const s={...scene(name),melodyShape:shape},walked={...s,...applyWalk(s,'Hexatonic')}
    const w=chordWindow(walked,1),r=analyze(walked,{seconds:Math.max((w.end-w.start)*60/walked.bpm*6,walked.seconds),maxSeconds:1e5})
    assert.equal(r.harmony.outsideHarmony,0,name+' '+shape+' stays in each chord’s scale')
    const off=analyze({...walked,scaleFollowsChord:undefined},{seconds:Math.max((w.end-w.start)*60/walked.bpm*6,walked.seconds),maxSeconds:1e5})
    if(shape!=='Chord arpeggio')assert.ok(off.harmony.bedRubClusters>r.harmony.bedRubClusters,name+' '+shape+': following the chord rubs the pad less')
  }
})

test('Scale follows chord changes nothing when absent and follows each walk chord when on',()=>{
  assert.deepEqual(chordMode({root:0,tones:[0,4,7],label:''}),[0,2,4,5,7,9,11])
  assert.deepEqual(chordMode({root:0,tones:[0,3,7,10],label:'m7'}),[0,2,3,5,7,8,10])
  assert.deepEqual(chordMode({root:0,tones:[0,4,7,10],label:'7'}),[0,2,4,5,7,9,10],'a dominant seventh is Mixolydian')
  assert.deepEqual(chordMode({root:0,tones:[0,3,6],label:'dim'}),[0,2,3,5,6,8,10],'a diminished triad is Locrian')
  for(const name of ['Low Tide','Long Arc']){
    const s=scene(name),walked={...s,...applyWalk(s,'Octatonic')},off={...walked,scaleFollowsChord:undefined}
    const length=chordWindow(walked,1).end-chordWindow(walked,1).start
    let changed=0
    for(let c=0;c<8;c++){
      const beat=(c+.5)*length,chord=chordAt(walked,beat)
      const scale=new Set(chordMode(chord.custom).map(x=>pc(chord.custom.root+x)))
      for(let i=0;i<s.count;i++){
        const on=note(walked,i,0,beat).midi
        assert.ok(scale.has(pc(on)),name+' voice '+i+' plays in '+chord.name+'’s own scale')
        if(on!==note(off,i,0,beat).midi)changed++
      }
    }
    assert.ok(changed>0,name+': Scale follows chord moves some notes')
  }
  // Absent, a scene plays exactly as before (the fixtures hold the rest).
  const plain=scene('Low Tide')
  assert.equal(plain.scaleFollowsChord,undefined)
  assert.deepEqual([0,1,2].map(i=>note(plain,i,0,0).midi),[0,1,2].map(i=>note({...plain,scaleFollowsChord:false},i,0,0).midi))
})

// The calm bar over every chord of the walk (one full lap) and at least one
// whole cycle (Long Arc's hour), not just the first chord.
const span=s=>{const w=chordWindow(s,1),lap=(w.end-w.start)*60/s.bpm*s.progression.length;return {seconds:Math.max(lap,s.seconds??0),maxSeconds:1e5}}
const calmBar=(name,kind,colour='Triads')=>{
  const s=scene(name),walked={...s,...applyWalk(s,kind,colour)}
  return analyze(walked,span(walked))
}
test('Hexatonic and Octatonic pass the calm bar on Long Arc and Low Tide',()=>{
  for(const name of ['Low Tide','Long Arc'])for(const kind of ['Hexatonic','Octatonic']){
    const r=calmBar(name,kind)
    const failing=r.checks.filter(c=>!c.pass).map(c=>c.id+' '+c.value+' (limit '+c.limit+')')
    assert.deepEqual(failing,[],name+' '+kind)
    assert.ok(r.pacing.chordMin>=40)
    assert.equal(r.harmony.outsideHarmony,0)
    assert.equal(r.pitch.duplicateVoices,0)
  }
})
// Every other walk and colour, reported honestly as ceilings (as in
// musicality.test.mjs): a value may improve, never get worse. Not listed:
// passes. Sevenths and ninths hold a semitone between octaves (a maj7 under
// the root, a ninth under a minor third), which Low Tide's open melody strikes
// against the pad. Long Arc's Every chord once reaches E and E minor, where its
// voice ladder has one note for the two-voice low group, as a written E has.
test('Every chord once, Free walk and colours on Long Arc and Low Tide stay within their recorded calm-bar results',()=>{
  const known={
    'Low Tide|Hexatonic|Sevenths':{bedRubClusters:.119},'Low Tide|Octatonic|Sevenths':{bedRubClusters:.125},
    'Low Tide|Every chord once|Sevenths':{bedRubClusters:.107},'Low Tide|Free walk|Sevenths':{bedRubClusters:.107},
    'Low Tide|Hexatonic|Ninths':{bedRubClusters:.234},'Low Tide|Octatonic|Ninths':{bedRubClusters:.247},
    'Low Tide|Every chord once|Ninths':{bedRubClusters:.225},'Low Tide|Free walk|Ninths':{bedRubClusters:.25},
    'Long Arc|Every chord once|Triads':{duplicateVoices:2,sharedPitchVoices:.067,order:0},
    'Long Arc|Every chord once|Sevenths':{duplicateVoices:2,sharedPitchVoices:.067,order:0},'Long Arc|Every chord once|Ninths':{duplicateVoices:2,sharedPitchVoices:.067,order:0},
  }
  for(const name of ['Low Tide','Long Arc'])for(const kind of walkKinds)for(const colour of walkColours){
    const key=name+'|'+kind+'|'+colour,limits=known[key]??{},r=calmBar(name,kind,colour)
    assert.ok(r.pacing.chordMin>=40,key)
    for(const c of r.checks){
      if(c.pass)continue
      assert.ok(c.id in limits,key+': '+c.id+' fails at '+c.value+' (limit '+c.limit+') and is not recorded')
      const v=limits[c.id]
      assert.ok(c.kind==='max'?c.value<=v+.01:c.value>=v-.01,key+': '+c.id+' is '+c.value+', worse than the recorded '+v)
    }
    for(const id of Object.keys(limits))
      if(r.checks.find(x=>x.id===id).pass)console.log('diagnostic: '+key+' now passes '+id+'; remove it from the record')
  }
})

// Review 2026-12-22 #7: the walk's timing line states the real chord length in every
// arrangement, measured window by window as playback moves the chords.
test('the whole walk is timed window by window: a phrase, a drawing, the clock or Advance by',()=>{
  const r=x=>Math.round(x*1e6)/1e6
  const talk=presets.find(s=>s.name==='Between the Words'),k=talkClockOf(talk),spb=60/playbackBpm(talk)
  // One chord a phrase; the last chord of each conversation holds through the release.
  for(const n of [1,6,k.S,k.S+1,24])assert.equal(r(walkSpanSeconds(talk,n)),r((n*k.P+Math.floor(n/k.S)*k.R)*spb),'Conversation '+n)
  assert.equal(r(walkChordSeconds(talk,6)),r(k.P*spb))
  // Fit to one cycle is not offered here: the chord moves once a phrase either way.
  assert.equal(walkChordSeconds(talk,6,true),walkChordSeconds(talk,6,false))
  const pens=presets.find(s=>s.name==='Pendulum Garden'),drawing=pens.harmonograph.period*pens.bpm/playbackBpm(pens)
  assert.equal(r(walkSpanSeconds(pens,6)),r(6*drawing))
  assert.equal(r(walkChordSeconds(pens,6)),r(drawing))
  // Individual voices on the clock: n chord lengths.
  const tide=presets.find(s=>s.name==='Low Tide')
  assert.equal(r(walkSpanSeconds(tide,6)),r(6*chordLength(tide)*60/playbackBpm(tide)))
  // Repeating groups follow Advance by; Hold never moves on.
  const groups=presets.find(s=>s.ensemble)
  assert.ok(Number.isFinite(walkSpanSeconds(groups,6)))
  assert.equal(walkSpanSeconds({...groups,ensemble:{...groups.ensemble,clock:'Hold'}},6),Infinity)
})
