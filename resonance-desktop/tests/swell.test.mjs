// Chord swell and Tuning (docs/FEATURES.md CHORD-SWELL, TUNING): when a swell comes and how strong it
// is, for sound and picture. How it sounds is measured in studio.browser.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,chordWindow,playbackBpm} from '../src/engine/score.ts'
import {Player} from '../src/engine/audio.ts'
import {validateScore} from '../src/engine/library.ts'
import {swellAt,swellBed,swellGlow} from '../src/engine/swell.ts'

const deep=s=>({...s,chordSwell:'Deep'}),named=name=>deep(presets.find(p=>p.name===name))

test('a swell comes with every chord that changes, fades within it, and never where nothing changes',()=>{
  for(const s of presets.filter(p=>p.progression?.length).map(deep)){
    const pace=60/playbackBpm(s)
    for(let n=0,w=chordWindow(s,0);n<8;n++,w=chordWindow(s,w.end+1e-3)){
      const swell=swellAt(s,w.end),next=chordWindow(s,w.end+1e-3),length=(next.end-next.start)*pace
      if(!swell)continue
      assert.ok(swell.fade<=.8*length+1e-9&&swell.lead<=.2*(w.end-w.start)*pace+1e-9&&swell.size<=1,s.name)
      const at=x=>swellGlow(s,w.end+x/pace)
      const levels=Array.from({length:200},(_,j)=>at(-swell.lead+(swell.lead+swell.fade)*(j+.5)/200))
      assert.ok(levels.every(v=>v.level>=0&&v.level<=1&&v.open>=0&&v.open<=1),s.name)
      assert.ok(at(Math.min(.4,.3*swell.fade)).level>.3*swell.size,s.name+': bright after the change')
      assert.ok(at(swell.fade+.001).level<1e-5,s.name+': dark once it has faded')
      const bed=x=>swellBed(s,w.end+x/pace).level
      assert.ok(bed(.05)>.7&&Math.abs(bed(swell.fade)-.4)<1e-6,s.name+': the steady bed sinks')
    }
  }
  const s=named('Corner to Corner'),change=chordWindow(s,0).end
  assert.ok(swellAt(s,change))
  assert.equal(swellAt(s,0),undefined,'not at the start')
  assert.equal(swellAt({...s,progression:[0,0]},change),undefined,'not for the same chord again')
  assert.equal(swellAt({...s,chordSwell:undefined},change),undefined)
  assert.equal(swellAt({...s,progression:undefined},change),undefined)
  assert.equal(swellGlow({...s,bass:0,pad:0},change+.5).level,0,'nothing to see where nothing sounds')
  const hold=named('Sixfold')
  assert.equal(swellBed({...hold,ensemble:{...hold.ensemble,clock:'Hold'}},500).level,1,'a held chord stays steady')
})
test('each change is scheduled once, ahead of its rise; an edit or a seek in the rise starts it again, one that keeps the chord does not',()=>{
  const s=named('Corner to Corner'),pace=playbackBpm(s)/60,change=chordWindow(s,0).end/pace
  const run=(from,to,act)=>{
    const p=new Player(s),ctx={currentTime:0},out=[]
    p.mixer={ctx,mix(){},stop(){},breeze(){},retime(){},sustain(){},trigger(){},swell:(_,b,t)=>out.push([+(b/pace-change).toFixed(3),+(ctx.currentTime-t).toFixed(1),+t.toFixed(2)])}
    p.playing=true;p.seek(from*pace)
    for(let n=1;n<=(to-from)*40;n++){ctx.currentTime=n/40;if(act&&from+ctx.currentTime>=act[0]){act[1](p);act=undefined}p.tick()}
    return out.filter(v=>v[0]>=0)
  }
  const once=run(change-10,change+10)
  assert.equal(once.length,1)
  assert.ok(once[0][0]===0&&once[0][1]<=-1.6&&Math.abs(once[0][2]-10.03)<.02,'on the change, told in time for its rise')
  assert.equal(run(change-1,change+5).length,1)
  assert.equal(run(change,change+5).length,1,'a seek onto the change')
  assert.equal(run(change+1,change+5).length,0,'a seek past it')
  assert.equal(run(change-10,change+5,[change-.5,p=>p.update({...p.score,layers:p.score.layers.map((l,i)=>i?l:{...l,phase:9})})]).length,1,'the chord is kept')
  assert.equal(run(change-10,change+5,[change-.5,p=>p.update({...p.score,tuning:432})]).length,2)
})
test('Chord swell, Swell fade and Tuning are checked when a scene opens',()=>{
  const s=structuredClone(presets[8])
  for(const ok of [{chordSwell:'Soft',swellFade:14},{tuning:432},{tuning:444}])validateScore({...structuredClone(s),...ok})
  for(const bad of [{chordSwell:'Huge'},{swellFade:5},{tuning:528}])assert.throws(()=>validateScore({...structuredClone(s),...bad}))
})
