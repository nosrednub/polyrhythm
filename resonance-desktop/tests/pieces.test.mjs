// Pieces (docs/plans/pieces.md): slow piano music with variations over a ground,
// a piece played as written, or played live. The built-in presets are Ground in
// G Minor (after Handel), Broken Chords in C and Prelude in C (after Bach).
import {holdStill} from '../src/visualizers/detail.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets,chordAt,chordWindow,chordLength,note,playbackBpm} from '../src/engine/score.ts'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {pieceWork,pieceWorks,workScore,pieceDefaults,pieceRhythms,pieceVoiceLane,pieceParts,pieceNoteCap} from '../src/engine/piece.ts'
import {piecePart,pieceSource,piecePedal,pedalAt,pieceBeats,pieceScene,pieceHits,pieceVariation,pieceVoiceCount,pieceClock,pieceBaked,pieceStride,pieceVoices,pieceGate,pieceArc,pieceFullness,pieceRounds} from '../src/engine/pieces.ts'
import {analyze,secondsPerBeat} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {readSmf,writeSmf,SmfError} from '../src/engine/smf.ts'
import {applyFeel,feelStatus} from '../src/engine/macros.ts'

const round=x=>Math.round(x*1e6)/1e6
const seconds=s=>pieceBeats(s)*secondsPerBeat(s)
const withPiece=(s,over={})=>({...s,piece:{...s.piece,...over}})
// The presets are played in phrases with the pedal; the structure is checked on steady copies of them, as a scene
// saved before either plays. played: as they ship.
const played=['Ground in G Minor','Broken Chords in C','Prelude in C'].map(name=>presets.find(p=>p.name===name))
const [ground,broken,prelude]=played.map(s=>withPiece(s,{phrasing:undefined,pedal:undefined}))

test('Pieces: three presets after public-domain works, appended after Mandala, that validate and recall',()=>{
  const names=presets.map(p=>p.name),at=names.indexOf('Mandala')
  // Venus Rose and Resonant Chain (Orrery), then Silk and Rosette (Moiré) and the Billiards pair and Mediant (Farey) and Evensong (Ringing) and Daybreak (Orrery) and the three that part (Repeating groups), sit between Mandala and the pieces.
  assert.deepEqual(names.slice(at,at+16),['Mandala','Venus Rose','Resonant Chain','Silk','Rosette','Corner to Corner','Carom','Mediant','Evensong','Daybreak','Three Choirs','Cloister','Fountain','Ground in G Minor','Broken Chords in C','Prelude in C'])
  for(const s of [ground,broken,prelude,...played]){
    assert.deepEqual(validateScore(structuredClone(s)).piece,s.piece)
    // Every work is labelled 'after' until checked against an edition.
    assert.equal(workScore(s.piece.work).fidelity,'after')
    assert.match(workScore(s.piece.work).after,/^after (Handel|Bach)/)
  }
  assert.equal(prelude.piece.path,'Play')
  assert.equal(ground.piece.path,undefined,'Variations')
})

test('Pieces: a ground is one pass, and every variation voice strikes a whole number of times a pass, so all meet at its downbeat',()=>{
  const L=pieceBeats(ground)
  assert.equal(L,32,'eight bars of four')
  assert.equal(cycleBeats(ground),L)
  for(let n=0;n<12;n++){
    const scene=pieceScene(ground,n),{active,double}=pieceVariation(ground,n)
    assert.equal(scene.voice.length,active)
    scene.voice.forEach((list,v)=>{
      assert.equal(list.length,pieceVoiceCount(ground,v,double))
      assert.ok(Number.isInteger(list.length))
      // The first strike of every voice is the ground's downbeat; the rest are evenly spaced.
      assert.equal(round(list[0].beat),round(n*L))
      list.forEach((e,q)=>assert.equal(round(e.beat),round(n*L+q*L/list.length)))
    })
  }
  // The first statement is the ground alone; then the voices enter one by one and thin out: a breath.
  assert.deepEqual(Array.from({length:10},(_,n)=>pieceVariation(ground,n).active),[0,1,2,3,2,1,2,3,2,1])
  // Gentle: 4, 3 and 2 notes every two bars for voices 1–3.
  assert.deepEqual([0,1,2].map(v=>pieceVoiceCount(ground,v)),[16,12,8])
})

test('Pieces: variation voices take one chord tone each per chord, rising from voice 1, within their register',()=>{
  for(const s of [ground,broken,withPiece(ground,{voices:4,rhythm:'Fives',seed:9}),withPiece(broken,{voices:4,low:62,high:86})]){
    for(let n=1;n<9;n++){
      const scene=pieceScene(s,n),byChord=new Map()
      for(const list of scene.voice)for(const e of list){
        const chord=chordAt(s,e.beat+1e-9),key=chord.index
        assert.ok(new Set([...chord.pad.map(m=>m%12),chord.bass%12]).has(e.midi%12),`${s.name} pass ${n}: ${e.midi} is a chord tone of ${chord.name}`)
        assert.ok(e.midi>=40&&e.midi<=96)
        if(!byChord.has(key))byChord.set(key,new Map())
        const voices=byChord.get(key)
        voices.set(e.i,[...voices.get(e.i)??[],e.midi])
      }
      for(const voices of byChord.values()){
        // One pitch per voice per chord, and higher voices higher.
        const each=[...voices].sort((a,b)=>a[0]-b[0]).map(([,list])=>{assert.equal(new Set(list).size,1);return list[0]})
        for(let j=1;j<each.length;j++)assert.ok(each[j]>each[j-1],`${s.name} pass ${n}: ${each}`)
      }
    }
  }
})

test('Pieces: bass-led, with the ground\'s bass on every chord\'s downbeat, the root or the written bass',()=>{
  for(const s of [ground,broken,prelude]){
    const L=pieceBeats(s),hits=crossings(s,0,2*L)
    let w=chordWindow(s,0)
    while(w.start<2*L-1e-9){
      const at=hits.filter(h=>Math.abs(h.beat-w.start)<1e-6),lowest=Math.min(...at.map(h=>note(s,h.i,h.k,h.beat).midi))
      const bass=at.find(h=>h.i===0)
      assert.ok(bass,`${s.name}: a bass note at beat ${w.start}`)
      assert.equal(note(s,bass.i,bass.k,bass.beat).midi,lowest,`${s.name}: the bass is lowest at beat ${w.start}`)
      assert.equal(lowest%12,(chordAt(s,w.start+1e-9).custom.bass??chordAt(s,w.start+1e-9).custom.root)%12)
      w=chordWindow(s,w.end)
    }
  }
})

test('Pieces: what plays is computed from the beat alone, so any window partition hears the same strikes',()=>{
  for(const s of [ground,broken,prelude,...played]){
    const span=3*pieceBeats(s),all=crossings(s,0,span),windows=[]
    for(let j=0;j<311;j++)windows.push(...crossings(s,j*span/311,(j+1)*span/311))
    assert.deepEqual(windows,all)
    // A fresh copy of the scene (no cache) hears the same notes.
    const copy=structuredClone(s)
    for(const h of all.slice(0,400))assert.deepEqual(note(copy,h.i,h.k,h.beat),note(s,h.i,h.k,h.beat))
  }
})

test('Pieces: the presets meet the calm bar over seven minutes but for the works\' own chord a bar',()=>{
  for(const s of [ground,broken,prelude,...played]){
    const r=analyze(s,{seconds:420,maxSeconds:420})
    assert.deepEqual(r.checks.filter(c=>!c.pass).map(c=>c.id),['chordMin'],s.name+': '+r.flags.join('; '))
    assert.ok(r.pacing.chordMin>=5,s.name+' chords last at least five seconds')
    assert.equal(r.harmony.semitoneClusters,0)
    assert.equal(r.harmony.outsideHarmony,0)
    assert.ok(r.pitch.low>=28&&r.pitch.high<=96)
  }
})

test('Pieces: Ground in G Minor is the descending-fifths ground, a chord a bar; Prelude in C bars 1–19 in the 1-2-3-4-5-3-4-5 figure',()=>{
  const names=s=>{const out=[];let w=chordWindow(s,0);while(w.start<pieceBeats(s)-1e-9){out.push(chordAt(s,w.start+1e-9).name);w=chordWindow(s,w.end)}return out}
  assert.deepEqual(names(ground),['Gm','Cm','F','B♭','E♭','Cm','D','D7'])
  assert.equal(chordLength(ground),4)
  const p=workScore('prelude-c')
  assert.equal(p.length,76)
  assert.deepEqual(names(prelude).slice(0,8),['C','Dm7/C','G7/B','C','Am/C','D7/C','G/B','Cmaj7/B'])
  // Each half bar: the bass held, the second note under it, then 3-4-5-3-4-5 in sixteenths.
  const bar=p.notes.filter(n=>n[0]<2).map(n=>n[2])
  assert.deepEqual(bar,[60,64,67,72,76,67,72,76])
  assert.equal(p.notes.length,19*16)
  // Broken Chords in C is the same figure over its first eight bars.
  assert.deepEqual(workScore('broken-chords-c').notes,p.notes.filter(n=>n[0]<32))
})

test('Pieces: a written length becomes the gate, so MIDI out holds each note for its length',()=>{
  const bpm=playbackBpm(prelude)
  for(const beats of [.25,1.75,2]){
    const gate=pieceGate(prelude,beats,bpm),held=prelude.attack/1000+.5*prelude.release/1000*gate
    assert.ok(Math.abs(held-beats*60/bpm)<1e-9,beats+' beats')
  }
})

test('Pieces: parts mute, solo and change sound without moving any note; voices past Variation voices and Play\'s voices are silent',()=>{
  const L=pieceBeats(ground),base=pieceHits(ground,0,6*L)
  assert.deepEqual(pieceHits(withPiece(ground,{parts:{1:{muted:true}}}),0,6*L),base.filter(h=>h.i!==1))
  assert.deepEqual(pieceHits(withPiece(ground,{soloPart:0}),0,6*L),base.filter(h=>h.i===0))
  assert.deepEqual(pieceHits(withPiece(ground,{parts:{3:{sound:'Kalimba'}}}),0,6*L),base)
  assert.ok(!pieceHits(withPiece(ground,{voices:1}),0,6*L).some(h=>h.i>pieceVoiceLane))
  assert.ok(!pieceHits(withPiece(ground,{path:'Play'}),0,6*L).some(h=>h.i>=pieceVoiceLane))
  // Perform with the ground resting plays nothing: the keyboard is the music.
  assert.deepEqual(pieceHits(withPiece(ground,{path:'Perform',accompany:false}),0,6*L),[])
  assert.deepEqual(pieceHits(withPiece(ground,{path:'Perform'}),0,6*L),base)
  assert.equal(pieceParts.length,7)
})

test('Pieces: New variations (seed) changes the variations, never the ground',()=>{
  const L=pieceBeats(ground),other=withPiece(ground,{seed:2})
  const groundOnly=list=>list.filter(h=>h.i<pieceVoiceLane)
  assert.deepEqual(groundOnly(pieceHits(other,0,8*L)),groundOnly(pieceHits(ground,0,8*L)))
  const lifts=s=>Array.from({length:8},(_,n)=>JSON.stringify(pieceVariation(s,n)))
  assert.notDeepEqual(lifts(other),lifts(ground))
})

test('Pieces: Ground in G Minor is pinned: its first three passes never change',()=>{
  const path=new URL('./fixtures/ground-in-g-minor.json',import.meta.url)
  const pinned=crossings(ground,0,3*pieceBeats(ground)).map(h=>[h.i,h.k,round(h.beat),note(ground,h.i,h.k,h.beat).midi])
  assert.deepEqual(pinned,JSON.parse(readFileSync(path,'utf8')))
  // Phrasing moves and shades the notes; which notes, in which order, never changes.
  const phrased=crossings(played[0],0,3*pieceBeats(ground)).map(h=>[h.i,h.k,note(played[0],h.i,h.k,h.beat).midi])
  assert.deepEqual(phrased.sort((a,b)=>a[1]-b[1]),pinned.map(([i,k,,m])=>[i,k,m]).sort((a,b)=>a[1]-b[1]))
})

test('Phrasing: phrases swell and ease at their ends, and every phrase still starts on its beat',()=>{
  for(const [j,s] of [ground,broken,prelude].entries()){
    const a=pieceBaked(pieceSource(s.piece)),b=pieceBaked(pieceSource(played[j].piece)),starts=pieceWork(s.piece.work).phrases??[0,4]
    assert.equal(b.L,a.L)
    for(const bar of starts)assert.equal(round(b.bars[bar]),bar*4,s.name+' bar '+bar)
    // The last bar of a phrase is the longest, by at most two fifths; the others give way by a few parts in a hundred.
    const long=b.bars.map((x,n)=>(b.bars[n+1]??b.L)-x)
    for(const bar of starts.slice(1))assert.ok(long[bar-1]>4.1&&long[bar-1]<=5.6)
    assert.ok(Math.min(...long)>3.8)
    // Loudest a little past the middle, quieter at both ends.
    const mean=(from,to)=>{const l=b.notes.filter(e=>e.b>=from&&e.b<to&&e.part!==0).map(e=>e.v);return l.reduce((x,y)=>x+y,0)/l.length}
    assert.ok(mean(8,12)>1.12*mean(0,2),s.name)
  }
})

test('Pedal: held through each harmony and lifted just after the next, it joins what was struck and blurs nothing',()=>{
  for(const s of played){
    const L=pieceBeats(s),{notes,chords}=pieceBaked(pieceSource(s.piece)),{down,rings}=piecePedal(s.piece)
    assert.equal(down.length,chords.length)
    notes.forEach((e,j)=>{
      const next=chords.find(c=>c.b>e.b+1e-6)?.b??L,again=notes.find(o=>o.b>e.b&&o.m===e.m)?.b??Infinity
      // To the next change and a moment past it, unless the same key is struck again first.
      if(e.b+e.d>=down.find(([,to])=>to>e.b+.1)[0])assert.ok(rings[j]>=Math.min(next,again)-e.b-1e-6&&rings[j]<=next-e.b+.06,s.name+' note '+j)
    })
    // Off leaves every note its written length, and no strings answering.
    const dry=withPiece(s,{pedal:'Off'}),h=crossings(s,0,4)[1]
    assert.ok(note(s,h.i,h.k,h.beat).gate>note(dry,h.i,h.k,h.beat).gate)
    assert.deepEqual([note(s,h.i,h.k,h.beat).open,note(dry,h.i,h.k,h.beat).open],[true,undefined])
  }
  assert.equal(piecePedal(ground.piece),undefined,'a scene saved before the pedal has none')
  const [t]=played
  assert.deepEqual([pedalAt(t,.5).down,pedalAt(t,4.1).down,pedalAt(t,4.3).down],[true,false,true])
})

test('Pieces: a tempo map is baked into steady beats at the first tempo',()=>{
  const score={...workScore('ground-g-minor'),tempo:[[0,60],[16,30]]}
  const at=pieceClock(score)
  assert.equal(at(8),8)
  assert.equal(at(16),16)
  assert.equal(at(24),32,'half the tempo takes twice the beats')
  assert.equal(pieceBaked(score).L,48)
})

test('MIDI file import: a type 1 file reads as a piece, hands split by track, tempo and meter kept, pedal held',()=>{
  const tpq=480,file=writeSmf([[0,960,48,70,1],[960,960,43,64,1],[0,240,72,90,2],[240,240,74,80,2],[480,1440,76,84,2]],{tpq,bpm:72,meter:[3,4]})
  const p=readSmf(file,'Test.mid')
  assert.equal(p.v,1)
  assert.equal(p.fidelity,'your file')
  assert.deepEqual(p.meter,[3,4])
  assert.deepEqual(p.tempo,[[0,72]])
  assert.equal(p.length,6,'two bars of 3/4')
  assert.deepEqual(p.notes,[[0,2,48,70,0],[0,.5,72,90,2],[.5,.5,74,80,2],[1,3,76,84,2],[2,2,43,64,0]])
  // It validates inside a scene, and plays.
  const s=validateScore(structuredClone(withPiece(ground,{work:'file',file:p,fileName:'Test.mid',path:'Play',voices:0})))
  assert.equal(s.piece.file.notes.length,5)
  const hits=crossings({...s,progression:undefined,voicings:undefined},0,6)
  assert.deepEqual(hits.map(h=>h.i),[0,2,2,2,0])
  // Not a MIDI file, or too many notes: a plain reason, never a crash.
  assert.throws(()=>readSmf(new TextEncoder().encode('hello there, not midi')),SmfError)
  assert.throws(()=>validateScore(structuredClone(withPiece(ground,{work:'file',file:{...p,notes:Array(pieceNoteCap+1).fill([0,1,60,64,2])}}))))
  assert.throws(()=>validateScore(structuredClone(withPiece(ground,{work:'file',file:{...p,notes:[[0,1,200,64,2]]}}))))
})

test('MIDI file import: the sustain pedal holds released notes until it lifts',()=>{
  // A hand-built track: note on C4, pedal down, note off, pedal up a beat later.
  const body=[0,0x90,60,80, 0,0xB0,64,127, 0x81,0x70,0x80,60,0, 0x83,0x60,0xB0,64,0, 0,0xFF,0x2F,0]
  const bytes=new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,0,0,1,1,224,0x4D,0x54,0x72,0x6B,0,0,0,body.length,...body])
  const p=readSmf(bytes)
  assert.deepEqual([p.notes,p.pedal],[[[0,.5,60,80,2]],[[0,1.5]]],'the finger and the foot, each as played')
  const file={...ground.piece,work:'file',file:p,path:'Play'}
  assert.deepEqual([piecePedal(file).rings,piecePedal({...file,pedal:'Off'})],[[1.5],undefined])
})

test('Feel in a piece: Density sets Variation voices, Drift is off',()=>{
  const status=feelStatus(ground,ground)
  assert.equal(status.drift.available,false)
  assert.equal(status.density.readout,'3 of 3 variation voices','up to the scene as opened')
  assert.equal(applyFeel(ground,{density:0},ground).piece.voices,0)
  assert.equal(pieceVoices({...ground,piece:{...ground.piece,voices:2}}),2)
})

test('Pieces: the cache is bounded, and keys stay apart',()=>{
  assert.ok(pieceStride>pieceNoteCap+65536)
  for(const w of pieceWorks)assert.ok(workScore(w.id).notes.length>0,w.id)
  assert.equal(pieceRhythms[0].name,pieceDefaults.rhythm)
})

// Public-domain scores (docs/pieces/SOURCES.md): Mutopia MIDI files converted by smf.ts.
const {libraryCredit,libraryScores}=await import('../src/pieces/index.ts')
const {readdirSync}=await import('node:fs')
const libraryScore=id=>JSON.parse(readFileSync(new URL('../src/pieces/'+id+'.json',import.meta.url),'utf8'))
test('Public-domain scores: every one is listed with its source, validates as a piece, and has a sane range, tempo and length',async()=>{
  const files=readdirSync(new URL('../src/pieces/',import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).sort()
  assert.deepEqual(libraryScores.map(x=>x.id).sort(),files,'each JSON file is listed once in src/pieces/index.ts')
  for(const x of libraryScores){
    const f=libraryScore(x.id),bar=f.meter[0]*4/f.meter[1]
    assert.match(x.source,x.licence==='CC0'?/^https:\/\/huggingface\.co\/datasets\/openmusic\/pdmx$/:/^https:\/\/www\.mutopiaproject\.org\/cgibin\/piece-info\.cgi\?id=\d+$/)
    assert.ok(['Public Domain','CC BY 3.0','CC0'].includes(x.licence),x.id+': no share-alike or non-commercial licence')
    assert.equal(f.fidelity,'as written')
    // Attribution travels with the notes (CC BY): composer, the Mutopia Project, the typesetter and the licence.
    if(x.licence==='CC0')assert.ok(f.after.includes(x.composer)&&f.after.includes('(CC0)')&&/MuseScore/.test(f.after)&&/\(CC0\)$/.test(libraryCredit(x))&&/^read against/.test(x.edition),x.id)
    else assert.ok(f.after.includes('Mutopia Project')&&f.after.includes(x.maintainer)&&f.after.includes(x.licence==='CC BY 3.0'?'CC BY 3.0':'public domain'),x.id)
    // As the Piece menu applies it: chords read a bar at a time, the key from the file, the pad at rest.
    const {inferChords}=await import('../src/engine/smf.ts'),{pieceHarmony}=await import('../src/engine/piece.ts')
    const file={...f,chords:inferChords(f)}
    const s=validateScore(structuredClone({...ground,...pieceHarmony(file),root:f.key.root,scale:f.key.scale,pad:0,bass:0,piece:{...ground.piece,work:'file',file,fileName:x.title,path:'Play'}}))
    assert.equal(s.progression.length,file.chords.length)
    const midis=f.notes.map(n=>n[2])
    assert.ok(Math.min(...midis)>=21&&Math.max(...midis)<=108,x.id+' on a piano')
    assert.ok(f.tempo[0][1]>=30&&f.tempo[0][1]<=112,x.id+' slow: '+f.tempo[0][1])
    assert.ok(f.length/bar>=12&&f.length/bar<=128,x.id+' bars: '+f.length/bar)
    // Bass, inner voices and melody each play, and the piece sounds from its first beat.
    assert.ok(f.notes.filter(n=>n[4]===0).length&&f.notes.filter(n=>n[4]===2).length,x.id)
    assert.ok(crossings(s,0,4).length>0,x.id)
  }
})
test('Public-domain scores: their keys, from each file\'s key signature',()=>{
  const keys=Object.fromEntries(libraryScores.map(x=>{const k=libraryScore(x.id).key;return [x.id,k.root+' '+k.scale]}))
  assert.deepEqual(keys,{'gymnopedie-1':'11 Minor','gymnopedie-2':'9 Minor','gymnopedie-3':'9 Minor','bach-prelude-c':'0 Major','chopin-prelude-4':'4 Minor','chopin-prelude-6':'11 Minor',
    'chopin-prelude-15':'1 Major','chopin-prelude-20':'0 Minor','traumerei':'5 Major','consolation-3':'1 Major','pathetique-adagio':'8 Major','january':'9 Major','handel-passacaille':'7 Minor','moonlight':'1 Minor','chopin-waltz-a-minor':'9 Minor','gnossienne-1':'5 Minor'})
})
test('Public-domain scores: bar counts of the editions (Bach 35, Chopin No. 20 13 and No. 15 89, Träumerei 24 and a pickup)',()=>{
  const bars=id=>{const f=libraryScore(id);return f.length/(f.meter[0]*4/f.meter[1])}
  assert.deepEqual(['bach-prelude-c','chopin-prelude-20','chopin-prelude-15','chopin-prelude-6','pathetique-adagio'].map(bars),[35,13,89,26,73])
  assert.equal(bars('traumerei'),25)
})
test('Prelude in C\'s bars 1–19 are note for note the public-domain edition\'s',()=>{
  const edition=libraryScore('bach-prelude-c'),mine=workScore('prelude-c')
  for(let bar=0;bar<19;bar++){
    const notes=list=>[...new Set(list.filter(n=>n[0]>=4*bar&&n[0]<4*bar+4).map(n=>n[2]))].sort((a,b)=>a-b)
    assert.deepEqual(notes(mine.notes),notes(edition.notes),'bar '+(bar+1))
  }
  // And the figure: 1-2-3-4-5-3-4-5 twice a bar, as in the edition's first bar.
  assert.deepEqual(edition.notes.filter(n=>n[0]<4).sort((a,b)=>a[0]-b[0]||a[2]-b[2]).map(n=>n[2]),mine.notes.filter(n=>n[0]<4).sort((a,b)=>a[0]-b[0]||a[2]-b[2]).map(n=>n[2]))
})
test('Chords read from a score, a bar at a time, let variation voices sing over it',async()=>{
  const {inferChords}=await import('../src/engine/smf.ts')
  const {voicingName}=await import('../src/engine/score.ts')
  const names=id=>inferChords(libraryScore(id)).map(c=>voicingName(c))
  assert.deepEqual(names('bach-prelude-c').slice(0,11),['C','Dm7/C','G7/B','C','Am/C','D7/C','G/B','Cmaj7/B','Am7','D7','G'])
  assert.deepEqual(names('gymnopedie-1').slice(0,4),['Gmaj7','Dmaj7','Gmaj7','Dmaj7'])
  // Over Gymnopédie No. 1 the voices take its chord tones: the score plays as written in the first pass, voices from the second.
  const f=libraryScore('gymnopedie-1'),file={...f,chords:inferChords(f)}
  const {pieceHarmony}=await import('../src/engine/piece.ts')
  const s=validateScore(structuredClone({...ground,bpm:60,...pieceHarmony(file),piece:{...ground.piece,work:'file',file,fileName:'Gymnopédie No. 1',voices:2}}))
  assert.equal(pieceScene(s,0).voice.length,0)
  const voices=pieceScene(s,1).voice.flat()
  assert.ok(voices.length>0)
  for(const e of voices){const c=chordAt(s,e.beat+1e-9);assert.ok(new Set([...c.pad.map(m=>m%12),c.bass%12]).has(e.midi%12))}
})
test('Pieces in Layers and the sound panels: a row per part, each with its own sound',async()=>{
  const {layerGroups,describeLayer,soloGroup,muteGroup}=await import('../src/engine/stack.ts')
  const {instrumentUseText,useAsInstrument}=await import('../src/engine/inherit.ts')
  assert.equal(describeLayer(ground),'Pieces · 3 variation voices')
  assert.deepEqual(layerGroups(ground).map(g=>g.name),['Bass','Inner','Melody','Voice 1','Voice 2','Voice 3'])
  assert.equal(soloGroup(ground,4).piece.soloPart,4)
  assert.equal(muteGroup(ground,0).piece.parts[0].muted,true)
  assert.equal(instrumentUseText(ground),'No part plays this; each has its own sound. Change them in Every sound in this scene.')
  const all=useAsInstrument(ground,'Harp',true)
  assert.ok(pieceParts.every((_,i)=>all.piece.parts[i].sound==='Inherit'))
  assert.equal(instrumentUseText({...ground,...all}),'Plays in all 6 parts.')
})
test('Pieces on the timeline: a ground\'s downbeat is the full alignment, and Previous and Next step chord by chord',async()=>{
  const {stepAlignment,alignClock,chordLoop}=await import('../src/engine/rhythm.ts')
  assert.equal(alignClock(ground,10).period,32)
  assert.equal(chordLoop(ground),0,'the piece comes round with its ground; chords do not add a longer return')
  const steps=[];let b=0
  for(let j=0;j<9;j++){const m=stepAlignment(ground,b,1);steps.push(m.beat+(m.full?' full':''));b=m.beat}
  assert.deepEqual(steps,['4','8','12','16','20','24','28','32 full','36'])
  assert.equal(stepAlignment(ground,40,-1).beat,36)
  // Played as written: a bar a step, and the piece's start again the full alignment.
  assert.equal(alignClock(prelude,5).period,76)
  assert.equal(stepAlignment(prelude,74,1).beat,76)
  assert.ok(stepAlignment(prelude,74,1).full)
})

// The Pieces views on the Individual-voices drawers (visualizers/pieces.ts, plate.ts, seeds.ts), drawn on a stand-in canvas.
const {pieceSeedState,pieceHeadPasses,drawPieces,heldNameAt}=await import('../src/visualizers/pieces.ts')
const {scorePatch}=await import('../src/engine/pieceScene.ts')
const {lakeEye,lakePoint}=await import('../src/visualizers/lake.ts')
const {plateDrawn}=await import('../src/visualizers/plate.ts')
const {liveUp,livePedal,liveOn,liveOff,liveAllOff,liveNotes,liveCap,takes,startTake,stopTake,takeNow,takeSaid,takeAtRisk,takeMinutes,takeNoteCap}=await import('../src/engine/perform.ts')
const canvas=(seen={})=>new Proxy(seen,{get:(o,k)=>k in o?o[k]:k.startsWith('create')?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;if(k==='fillStyle')(o.fills??=new Set).add(v);return true}})
test('Pieces on Seeds: a head is whole passes, a seed a note in time order, whole as it comes round, and the same after a seek',()=>{
  // One breath of three voices is four grounds; a long score is a head in one pass.
  assert.deepEqual([pieceHeadPasses(ground),pieceHeadPasses(prelude)],[4,1])
  for(const s of [ground,prelude,withPiece(ground,{work:'slow-waltz-d',voices:0})]){
    const span=pieceHeadPasses(s)*pieceBeats(s),notes=pieceHits(s,0,span).length
    assert.ok(notes>=89,'a head is never sparse: '+notes)
    const half=pieceSeedState(s,span/2-.01),whole=pieceSeedState(s,span-.01)
    assert.equal(half.placed,pieceHits(s,0,span/2-.01).length)
    assert.deepEqual([whole.placed,whole.total],[notes,notes])
    // The spiral grows outward in time: every seed up to the newest, none past it.
    assert.ok(half.shown.every((v,n)=>v===(n<half.placed?1:0)))
    // The new head starts while the old one fades, then stands alone.
    const next=pieceSeedState(s,span+.01)
    assert.ok(next.placed<10&&next.old.some(Boolean))
    assert.ok(!pieceSeedState(s,span+pieceBeats(s)/2).old.some(Boolean))
    assert.deepEqual(pieceSeedState(structuredClone(s),span/2-.01),half,'a seek builds the same head')
  }
  // A file of many notes stays within the most seeds a head draws, and still fills.
  const file={v:1,title:'',after:'',fidelity:'your file',meter:[4,4],tempo:[[0,60]],length:4000,notes:Array.from({length:8000},(_,j)=>[j/2,.5,60+j%12,80,2])}
  const many=pieceSeedState(withPiece(ground,{work:'file',path:'Play',file}),3999.9)
  assert.deepEqual([many.total,many.placed],[3000,3000])
  // A rested ground drops no seeds; a muted part keeps its seeds and stops glowing.
  assert.equal(pieceSeedState(withPiece(ground,{path:'Perform',accompany:false}),20).total,0)
  const muted=pieceSeedState(withPiece(ground,{parts:{0:{muted:true}}}),20)
  assert.equal(muted.placed,pieceSeedState(ground,20).placed)
  assert.ok(!muted.glows.some(g=>g.i===0))
})
test('Pieces on Plate: each sounding note and each key held rings a mode, higher notes more intricate, and drawing changes no sound',()=>{
  const plate=(s,b)=>{const seen={};drawPieces(canvas(seen),withPiece(s,{view:'Plate'}),b,300,900,900);return {active:plateDrawn.active,energy:plateDrawn.energy,fills:seen.fills}}
  const rest=withPiece(ground,{path:'Perform',accompany:false})
  assert.equal(plate(rest,20).active,0,'a ground at rest leaves the sand still')
  assert.ok(plate(ground,20).active>=3)
  // A held bass note still rings long after the plate's own tail (1.6 s).
  const held={...ground,piece:{...ground.piece,work:'file',path:'Play',file:{v:1,title:'',after:'',fidelity:'your file',meter:[4,4],tempo:[[0,60]],length:16,notes:[[0,12,43,80,0],[12,1,80,80,2]]}}}
  assert.ok(plate(held,6).energy>.05)
  liveNotes.length=0;liveOn(64,.8,performance.now()/1000-1)
  try{
    const live=plate(rest,20)
    assert.equal(live.active,1)
    assert.deepEqual(pieceHits(rest,0,64),[])
    // And as a petal on Seeds.
    const seen={};drawPieces(canvas(seen),withPiece(rest,{view:'Seeds'}),20,300,900,900)
    assert.ok(seen.fills.has('#fff1d2'))
  }finally{liveNotes.length=0}
  for(const view of ['Plate','Seeds']){
    const s=validateScore(structuredClone(withPiece(ground,{view})))
    assert.deepEqual(pieceHits(s,0,64),pieceHits(ground,0,64))
  }
})
test('Lake: the same picture after a seek, nothing undefined, less to draw in Light, and every place on the water stays put',()=>{
  const draw=(s,b,detail=0)=>{
    const log=[],stops={addColorStop:(...a)=>log.push(['stop',...a])}
    const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{log.push([k,...a]);return k.startsWith('create')?stops:undefined},set:(o,k,v)=>{o[k]=v;log.push([k,typeof v==='object'?'':v]);return true}})
    drawPieces(c,s,b,300,1200,800,detail)
    return log
  }
  for(const s of played)for(const b of [0,17.3,3*pieceBeats(s)+5.1]){
    const full=draw(s,b)
    assert.deepEqual(draw(structuredClone(s),b),full)
    assert.ok(full.every(l=>l.every(v=>v!==undefined&&!Number.isNaN(v)&&!/NaN|undefined/.test(v))),s.name+' at '+b)
    assert.ok(draw(s,b,3).length<full.length)
  }
  // Wherever the eye drifts, the plane the notes land on does not move, and what is behind it does.
  const near=[lakeEye(played[2],10,1200,800),lakeEye(played[2],30,1200,800)]
  assert.notEqual(near[0].x,near[1].x)
  assert.deepEqual(...near.map(e=>lakePoint(e,120,90,0).map(round)))
  assert.notDeepEqual(...near.map(e=>lakePoint(e,120,90,400).map(round)))
  assert.equal(Math.abs(lakeEye({...played[2],currentDepth:0,motion:undefined},30,1200,800).x),0,'with no Motion and Bass currents at 0 it rests')
  assert.ok(lakeEye({...played[2],motion:{kind:'Sway',amount:80,speed:40}},10,1200,800).x>1.5*lakeEye({...played[2],motion:undefined},10,1200,800).x,'Motion carries it farther')
  holdStill.on=true
  assert.equal(Math.abs(lakeEye(played[2],30,1200,800).x),0,'Hold still rests it')
  holdStill.on=false
})
test('Pedal in a score that has none: it changes with the bass and wherever two notes would blur',()=>{
  for(const {id} of libraryScores){
    const {piece}=scorePatch(ground.piece,libraryScore(id),id),{notes,L}=pieceBaked(pieceSource(piece)),{rings,down}=piecePedal(piece)
    // How much of the piece has two notes below C5 a semitone apart sounding together.
    const rub=length=>{let n=0;for(let b=.1;b<L;b+=.5){const on=[...new Set(notes.flatMap((e,j)=>e.m<72&&e.b<=b&&b<e.b+length(e,j)?[e.m]:[]))].sort((x,y)=>x-y);n+=on.some((m,q)=>q&&m-on[q-1]===1)}return n/(L*2)}
    assert.ok(rub((e,j)=>rings[j])<=rub(e=>e.d)+.05,id+' '+rub((e,j)=>rings[j]))
    assert.ok(down.length>=L/16&&down.every(([a,b],j)=>b-a>.5&&(!j||a>=down[j-1][1])),id)
  }
})
test('A piece saved before the Grand Piano, the pedal, phrasing and the Lake keeps its own sound and look',()=>{
  const {view,pedal,phrasing,parts,...piece}=ground.piece,s=validateScore(JSON.parse(JSON.stringify({...ground,piece})))
  assert.deepEqual([view,parts[0].sound,piecePart(s,0).sound,piecePart(s,3).sound],['Lake','Grand Piano','Felt Piano','Glass Bell'])
  const h=crossings(s,0,4)[1],n=note(s,h.i,h.k,h.beat)
  assert.deepEqual([n.damp,n.open,s.piece.view,pedalAt(s,2)],[undefined,undefined,undefined,undefined])
  assert.deepEqual(validateScore(structuredClone(played[0])).piece,played[0].piece)
  assert.throws(()=>validateScore(structuredClone(withPiece(s,{pedal:'Half'}))))
})

// Recording and chord names in Perform (perform.ts), on explicit times: no keyboard and no clock.
const {takeFile}=await import('../src/engine/smf.ts')
const {takePatch}=await import('../src/engine/pieceScene.ts')
const {heldName}=await import('../src/engine/chords.ts')
const clear=()=>{stopTake(0);liveAllOff(0);liveNotes.length=0;takes.length=0}
test('Recording what is played: a take keeps every note past the stage\'s cap, and kept or exported it plays as it was played',()=>{
  clear()
  startTake(46,[4,4],100)
  // A pedal note held under 600 others, and a last chord, its fingers 15 ms apart, still down at Stop.
  liveOn(36,.5,103)
  for(let j=0;j<600;j++){liveOn(60+j%12,.8,103.2+j*.13);liveOff(60+j%12,103.3+j*.13)}
  assert.equal(liveNotes.length,liveCap)
  liveOff(36,182)
  ;[43,59,62,67].forEach((m,j)=>liveOn(m,1,190+j*.015))
  stopTake(192)
  assert.equal(takeNow(),undefined)
  assert.equal(takeAtRisk(),true)
  const t=takes[0],s=validateScore(JSON.parse(JSON.stringify({...ground,slowdown:4,transpose:-5,...takePatch({...ground.piece,path:'Perform',accompany:false},t)}))),file=s.piece.file
  assert.deepEqual([takes.length,file.notes.length,s.piece.fileName,s.piece.path,s.bpm,s.slowdown,s.transpose],[1,605,'My playing 1','Play',46,1,undefined])
  // Every note, at the second it was played and for as long as it was held, whatever the tempo.
  const at=b=>b*60/s.bpm+103,near=(a,b,what)=>assert.ok(Math.abs(a-b)<.003,what+' '+a+' '+b)
  t.notes.forEach(n=>{
    const hit=file.notes.find(([b,,m])=>m===n.midi&&Math.abs(at(b)-n.on)<.003)
    assert.ok(hit,'note '+n.midi+' at '+n.on)
    near(hit[1]*60/s.bpm,n.off-n.on,'length')
  })
  near(file.notes.find(n=>n[2]===36)[1]*60/46,79,'held past the cap')
  near(file.notes.find(n=>n[2]===43)[1]*60/46,2,'held at Stop')
  // The last chord is one onset: a bass, two inner notes and a melody.
  assert.deepEqual(file.notes.slice(-4).map(n=>n[4]),[0,1,1,2])
  assert.equal(pieceHits(s,0,file.length).length,605,'it sounds, though the ground was resting')
  // The export opens as the same piece.
  assert.deepEqual(readSmf(takeFile(t)).notes,file.notes)
  clear()
})
test('Recording what is played: the pedal is kept as the foot played it, and holds the notes again',()=>{
  clear()
  startTake(60,[4,4],0)
  // C, let go under the pedal; E struck after the lift; the pedal down again and never lifted.
  liveOn(60,.5,1);livePedal(true,1.2);liveUp(60,1.5);liveOff(60,3);livePedal(false,3);liveOn(64,.5,4);liveOff(64,4.5);livePedal(true,5)
  stopTake(6);livePedal(false,7)
  const file=readSmf(takeFile(takes[0]))
  assert.deepEqual(file.notes.map(n=>n.slice(0,3)),[[0,.5,60],[3,.5,64]])
  assert.deepEqual(file.pedal.map(p=>p.map(round)),[[.2,2]],'counted from the first key')
  const s=validateScore(JSON.parse(JSON.stringify({...ground,...takePatch({...ground.piece},takes[0])})))
  assert.deepEqual(pieceScene(s,0).strikes.map(e=>round(e.ring)),[2,.5])
  clear()
})
test('Recording what is played: a take in time with the piece starts in its bar, an empty one is not kept, and a full one says so',t=>{
  clear()
  startTake(60,[3,4],0)
  liveOn(60,.5,5,7.5);liveOff(60,6);stopTake(8)
  assert.deepEqual(readSmf(takeFile(takes[0])).notes,[[1.5,1,60,64,2]])
  startTake(60,[4,4],10);stopTake(20)
  assert.equal(takes.length,1)
  assert.match(takeSaid(),/nothing was recorded/)
  startTake(60,[4,4],30)
  for(let j=0;j<takeNoteCap+5;j++)liveOn(60+j%2,.5,30+j*.01)
  assert.equal(takeNow(),undefined)
  assert.equal(takes[1].notes.length,takeNoteCap)
  assert.match(takeSaid(),new RegExp('at most '+takeMinutes+' minutes or '+takeNoteCap+' notes'))
  assert.equal(readSmf(takeFile(takes[1])).notes.length,takeNoteCap)
  // Twenty minutes, with the last key still down.
  t.mock.timers.enable({apis:['setTimeout']})
  startTake(60,[4,4],1000);liveOn(60,.5,1010)
  t.mock.timers.tick(takeMinutes*60000)
  assert.equal(takeNow(),undefined)
  assert.equal(takes[2].notes[0].off,1000+takeMinutes*60)
  clear()
})
test('Held chords are named exactly or not at all, once the keys settle, and never flicker',t=>{
  for(const [notes,name] of [[[53,57,60,62],'Dm7/F'],[[60,64,67],'C'],[[52,60,67],'C/E'],[[43,59,62,65],'G7'],[[38,57,61,66],'Dmaj7'],
    [[60,61,62],''],[[60,64,65,66],''],[[60,67],''],[[60],''],[[],'']])assert.equal(heldName(notes),name,notes.join())
  clear()
  const names=[],step=(from,to)=>{for(let t=from;t<to;t+=.01){const {name}=heldNameAt(t);if(name!==names.at(-1)?.[0])names.push([name,t])}}
  // Fingers landing over 90 ms, a quick passing note, then a cluster and hands off.
  step(9,10)
  ;[60,64,67,71].forEach((m,j)=>liveOn(m,.6,10+j*.03));step(10.09,11)
  liveOn(74,.6,11);step(11,11.1);liveOff(74,11.1);step(11.1,12)
  liveOn(61,.6,12);step(12,13)
  liveAllOff(13);step(13,14)
  assert.deepEqual(names.map(n=>n[0]),['','Cmaj7',''])
  assert.ok(names[1][1]>=10.24&&names[1][1]<10.27)
  // Fast changes: never more than about two names a second.
  names.length=0
  for(let j=0;j<20;j++){liveAllOff(20+j*.2);for(const m of j%2?[60,64,67]:[62,65,69])liveOn(m,.6,20+j*.2);step(20+j*.2,20+(j+1)*.2)}
  assert.ok(names.length>2&&names.every((n,j)=>j<2||n[1]-names[j-1][1]>.44))
  // The stage writes it in Perform, and only when asked elsewhere.
  let now=40
  t.mock.method(performance,'now',()=>now*1000)
  liveAllOff(39);for(const m of [53,57,60])liveOn(m,.6,39)
  const wrote=piece=>{const texts=[];drawPieces(canvas({fillText:x=>texts.push(x)}),withPiece(ground,piece),1,300,900,700);return texts.includes('F')}
  wrote({path:'Perform'});now=41
  assert.deepEqual([{path:'Perform'},{path:'Perform',chordNames:false},{},{chordNames:true}].map(wrote),[true,false,false,true])
  assert.equal(validateScore(structuredClone(withPiece(ground,{chordNames:true}))).piece.chordNames,true)
  clear()
})
test('Grow and return: the tune alone, every part in the middle round, and the tune alone again, the same after a seek',()=>{
  for(const s of [presets.find(p=>p.name==='Silent Night'),withPiece(played[0],{rounds:'Grow and return'})]){
    const L=pieceBeats(s),parts=(from,to)=>[...new Set(pieceHits(s,from,to).map(h=>h.i))].sort()
    validateScore(structuredClone(s))
    for(const turn of [0,pieceRounds]){
      assert.deepEqual(parts((turn+.01)*L,(turn+.32)*L),s.name==='Silent Night'?[2]:[],s.name+' begins with the tune alone')
      assert.deepEqual(parts((turn+4.7)*L,(turn+5)*L-1e-3),s.name==='Silent Night'?[2]:[],'and ends so')
      const all=parts((turn+2)*L,(turn+3)*L)
      assert.ok([0,1,3,4,5].every(i=>all.includes(i)),'every part in the middle')
    }
    // Parts join in order, stay until the middle, and leave in reverse; the tune never changes.
    for(const i of [0,1,3,4,5]){
      const at=Array.from({length:51},(_,j)=>pieceArc(s,i,j/10*L))
      for(let j=1;j<=25;j++)assert.ok(at[j]>=at[j-1]&&Math.abs(at[j]-at[50-j])<1e-9)
      assert.equal(at[25],1)
    }
    assert.ok(pieceFullness(s,.1*L)===0&&pieceFullness(s,2.5*L)===1)
    const tune=n=>pieceScene(s,n).strikes.filter(e=>e.i===2).map(e=>[round(e.beat-n*L),e.midi,e.velocity])
    assert.deepEqual(tune(2),tune(0))
    // What is struck is what is drawn, softer while a part joins.
    for(const e of pieceScene(s,1).strikes)assert.ok(Math.abs(note(s,e.i,e.k,e.beat).velocity-e.velocity)<1e-9)
    const {rounds,...rest}=s.piece,plain={...s,piece:rest}
    assert.equal(pieceArc(plain,3,.1*L),1);assert.equal(pieceVariation(plain,4).active,2)
    // Played as written there is nothing to grow.
    assert.equal(pieceArc(withPiece(s,{path:'Play'}),0,0),1)
  }
})
test('Snowfall: the same picture after a seek, nothing undefined, less to draw in Light, and the tune marks the same places in every round',()=>{
  const carol=presets.find(p=>p.name==='Silent Night'),L=pieceBeats(carol)
  const draw=(s,b,detail=0,w=1200,h=800)=>{
    const log=[],stops={addColorStop:(...a)=>log.push(['stop',...a])}
    const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{log.push([k,...a]);return k.startsWith('create')?stops:undefined},set:(o,k,v)=>{o[k]=v;log.push([k,typeof v==='object'?'':v]);return true}})
    drawPieces(c,s,b,300,w,h,detail)
    return log
  }
  for(const s of [carol,withPiece(played[0],{view:'Snowfall'}),withPiece(played[2],{view:'Snowfall'})])for(const b of [0,17.3,2.4*pieceBeats(s)])for(const [w,h] of [[1200,800],[390,700]]){
    const full=draw(s,b,0,w,h)
    assert.deepEqual(draw(structuredClone(s),b,0,w,h),full)
    assert.ok(full.every(l=>l.every(v=>v!==undefined&&!Number.isNaN(v)&&!/NaN|undefined/.test(v))),s.name+' at '+b)
    assert.ok(draw(s,b,3,w,h).length<full.length)
  }
  // The marks of the tune, by round: the same places from left to right, whichever rounds are full.
  const marks=(()=>{let col='';const rows={};for(const [k,...a] of draw(carol,2.5*L)){if(k==='fillStyle')col=a[0];if(k==='fillRect'&&col==='#f0d8a4'){const x=a[0]+a[2]/2,y=Math.floor((a[1]+a[3]/2)/((800*.46-800*(.16+.085))/5)*1-(800*(.16+.085))/((800*.46-800*(.16+.085))/5));(rows[y]??=[]).push(Math.round(x))}}return Object.values(rows)})()
  assert.equal(marks.length,5)
  for(const row of marks)assert.deepEqual(row,marks[0])
})
