// Change chord, When a run comes home (Score.chordRuns), and the Moon backdrop that brings the change: both are
// exact, worked out from the scene and the beat, and a scene without them is as it was.
import test from 'node:test'
import assert from 'node:assert/strict'
import {alignClock,crossings,phase,turnPoints} from '../src/engine/rhythm.ts'
import {presets,chordAt,chordLeader,chordLength,chordWindow,note,playbackBpm} from '../src/engine/score.ts'
import {population} from '../src/engine/ensemble.ts'
import {applyWalk} from '../src/engine/walk.ts'
import {validateScore} from '../src/engine/library.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {analyze} from '../src/engine/musicality.ts'
import {moonPlace,moonTrip} from '../src/visualizers/backdrop.ts'

const preset=name=>presets.find(p=>p.name===name),spb=s=>60/playbackBpm(s)
const windows=(s,n)=>{const out=[chordWindow(s,0)];while(out.length<n)out.push(chordWindow(s,out.at(-1).end));return out}

test('a chord by runs changes exactly as the slowest voice comes home, on a strike it already has, wherever you seek',()=>{
  const own=presets.filter(p=>!p.ensemble&&!p.conversation&&!p.harmonograph&&!p.piece)
  for(const p of own)for(const chordRuns of [1,4]){
    const s={...p,chordRuns},lead=chordLeader(s),points=turnPoints(s,lead),list=windows(s,6)
    assert.notEqual(s.layers[lead].role,'Bass',p.name)
    list.forEach((w,k)=>{
      assert.equal(w.index,k,p.name)
      const f=phase(s,lead,w.end),part=f-Math.floor(f)
      assert.ok(points.some(x=>Math.abs(x-part)<1e-6||Math.abs(Math.abs(x-part)-1)<1e-6),p.name+' '+k)
      // A seek anywhere inside gives the same chord.
      for(const u of [.001,.5,.999]){const v=chordWindow(structuredClone(s),w.start+(w.end-w.start)*u);assert.deepEqual([v.index,v.start,v.end],[w.index,w.start,w.end],p.name)}
    })
    if(!s.settle)assert.ok(Math.abs((list[5].end-list[0].end)/5-chordLength(s))<1e-6*chordLength(s),p.name)
    assert.ok(list[0].end>=chordLength({...s,chordRuns:1})/2-1e-9,p.name+' the first chord is no sliver')
    // Only the harmony waits: the strikes are the scene's own.
    assert.deepEqual(crossings(s,0,20),crossings(p,0,20),p.name)
  }
})
test('by the first change every voice has played, and a strike on the change sounds the new chord',()=>{
  for(const name of ['Tidal Loom','Silk','Daybreak','Still Water']){
    const s={...preset(name),chordRuns:1,unfold:undefined},w=chordWindow(s,0),lead=chordLeader(s)
    const hits=crossings(s,1e-6,w.end+1e-6)
    assert.equal(new Set(hits.filter(h=>s.layers[h.i].role!=='Bass').map(h=>h.i)).size,s.layers.slice(0,s.count).filter(l=>l.role!=='Bass').length,name)
    const last=hits.find(h=>h.i===lead&&Math.abs(h.beat-w.end)<1e-6)
    assert.equal(note(s,lead,last.k,last.beat).midi,note(s,lead,last.k,last.beat+.01).midi,name)
  }
})
test('repeating groups change as the last note of the phrase lands, and other clocks keep their own time',()=>{
  for(const p of presets.filter(p=>p.ensemble))for(const chordRuns of [1,3]){
    const e={...p.ensemble,clock:'Cycle'},s={...p,ensemble:e,chordRuns},lap=e.lap*s.bpm/60
    const end=population(e)-1-(e.parting?(e.copies-1)*e.notes:0)
    for(const w of windows(s,5))assert.ok(crossings(s,w.end-.001,w.end+.001).some(h=>h.i===end&&Math.abs(h.beat-w.end)<1e-6),p.name)
    assert.ok(Math.abs(chordLength(s)-chordRuns*lap)<1e-9)
    assert.ok(chordWindow(s,0).end>=lap/2)
    for(const clock of ['Timer','Strike','Hold'])for(const b of [0,31,200])
      assert.deepEqual(chordWindow({...s,ensemble:{...e,clock}},b),chordWindow({...p,ensemble:{...e,clock}},b))
  }
})
test('the moon is in its ring exactly at the change in every arrangement, after a seek as after playing',()=>{
  const plain={...preset('Still Water'),progression:undefined}
  for(const p of [...presets,...presets.filter(p=>!p.piece).map(p=>({...p,chordRuns:2})),plain,{...preset('Sixfold'),ensemble:{...preset('Sixfold').ensemble,clock:'Hold'}}]){
    const one=p.progression?.length>1&&chordWindow(p,0).end<Infinity
    let b=0
    for(let k=0;k<4;k++){
      const s=structuredClone(p),at=x=>moonTrip(s,x,alignClock(s,x)),t=at(b+1e-4)
      assert.equal(t.n,k,p.name)
      // It lands where a chord begins, or as the voices meet where none does.
      const landed=one?chordWindow(s,t.to+1e-6).start:t.to+1e-6-alignClock(s,t.to+1e-6).lap
      assert.ok(Math.abs(landed-t.to)<1e-6,p.name)
      const place=moonPlace((t.to-t.from-1e-9)/(t.to-t.from))
      assert.ok(Math.hypot(place.x,place.y)<1e-6&&place.size>1-1e-9&&place.full>1-1e-9,p.name)
      // Never faster than a slow pass, but for a first chord it is already on its way to.
      assert.ok((t.to-t.from)*spb(s)>=15.9,p.name+' '+(t.to-t.from)*spb(s))
      const mid=(b+t.to)/2,cold=structuredClone(p)
      at(t.to+1);assert.deepEqual(at(mid),moonTrip(cold,mid,alignClock(cold,mid)),p.name)
      b=t.to
    }
  }
  // Small and high on the far side half way, and drawn by no clock but the beat.
  const far=moonPlace(.5);assert.ok(far.size<.4&&far.y<0&&far.full<1e-9)
})
test('runs are saved, shared and refused when they make no sense; a clock or a fitted walk takes them away',()=>{
  const s={...preset('Tidal Loom'),chordRuns:2,backdrop:'Moon'}
  assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s)
  const open=unpackScene(packScene(s),s.volume)
  assert.deepEqual([open.chordRuns,open.backdrop],[2,'Moon'])
  for(const chordRuns of [0,1.5,65,'2'])assert.throws(()=>validateScore({...s,chordRuns}))
  const walked={...s,...applyWalk(s,'Hexatonic','Triads',undefined,1,true)}
  assert.equal(walked.chordRuns,undefined)
  assert.ok(Math.abs(chordLength(walked)-300*s.bpm/60/6)<1e-6)
})
// The scenes put forward for it keep the calm bar (docs/musicality.md): slow chords, no rubs.
test('scenes whose chords wait for the runs keep the calm bar',()=>{
  for(const [name,chordRuns] of [['Tidal Loom',3],['Silk',2],['First Rain',2],['Carom',3]]){
    const s={...preset(name),chordRuns},was=analyze(preset(name)),r=analyze(s)
    assert.ok(chordLength(s)*spb(s)>=40,name)
    assert.ok(r.score>=was.score,name+' '+was.score+' → '+r.score+' '+JSON.stringify(r.flags))
    assert.notEqual(chordAt(s,chordWindow(s,0).end).index,0)
  }
})
