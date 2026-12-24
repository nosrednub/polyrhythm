// Unfold (src/engine/unfold.ts): a scene that grows and thins out over whole cycles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,note,playbackBpm,chordWindow} from '../src/engine/score.ts'
import {alignClock,crossings,cycleBeats,turns,returnBeats,strikeRate} from '../src/engine/rhythm.ts'
import {unfoldRound,withStack,unfoldPlan,unfoldLevel,unfoldBed,unfoldBends,unfoldMarks,unfoldNext,unfoldShapes,unfoldStarts,unfolds,seen} from '../src/engine/unfold.ts'
import {artOrigin,duplicateArt,artClock,artLayers} from '../src/engine/art.ts'
import {validateScore} from '../src/engine/library.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {analyze} from '../src/engine/musicality.ts'
import {Mixer} from '../src/engine/audio.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

const named=n=>presets.find(p=>p.name===n),daybreak=named('Daybreak')
const plain=s=>({...s,unfold:undefined}),fold=(s,shape='Grow',cycles=2)=>({...s,unfold:{shape,cycles}})
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e
const scenes=presets.filter(p=>unfolds(fold(p)))
const id=h=>h.i+'|'+h.beat.toFixed(6)

test('Unfold only takes strikes away or softens them: the full scene between, the same notes and moments, every journey alike',()=>{
  for(const base of scenes.filter(s=>cycleBeats(s)<400))for(const shape of unfoldShapes){
    const s=fold(base,shape,2),p=unfoldPlan(s),where=base.name+' '+shape
    if(!p)continue
    const all=crossings(plain(s),0,p.length),hits=crossings(s,0,p.length),whole=new Set(all.map(id)),K=p.units.length-1
    assert.ok(hits.length&&hits.length<all.length&&hits.every(h=>whole.has(id(h))),where)
    // From the last join (once risen) to the first leave (before it falls) nothing differs.
    const fade=Math.max(...p.fade),from=p.enter[K]+fade,to=p.leave[K]-fade
    if(to>from)assert.deepEqual(crossings(s,from,to),crossings(plain(s),from,to),where)
    for(const h of hits.filter((_,j)=>j%7===0)){
      const a=note(s,h.i,h.k,h.beat),b=note(plain(s),h.i,h.k,h.beat)
      assert.equal(a.midi,b.midi,where)
      assert.ok(a.velocity>0&&a.velocity<=b.velocity+1e-12,where)
      if(h.beat>from&&h.beat<to)assert.equal(a.velocity,b.velocity,where)
    }
    // The next journey enters and leaves at the same places.
    for(let j=0;j<50;j++){const b=(j+.37)*p.length/50;for(let i=0;i<p.of.length;i++)assert.ok(near(unfoldLevel(s,i*p.size,b),unfoldLevel(s,i*p.size,b+p.length)),where)}
    assert.equal(strikeRate(s),strikeRate(plain(s)),where)
  }
})

test('Unfold: parts join low to high at moments the scene has, and leave in reverse',()=>{
  for(const base of scenes)for(const shape of unfoldShapes){
    const s=fold(base,shape,3),p=unfoldPlan(s),B=cycleBeats(s),where=base.name+' '+shape
    if(!p)continue
    const units=p.units,t=s.ensemble?[]:Array.from({length:s.count},(_,i)=>turns(s,i))
    assert.equal(new Set(units.flat()).size,units.flat().length,where)
    assert.ok(p.enter.every((x,u)=>!u||x>=p.enter[u-1])&&p.leave.every((x,u)=>!u||x<=p.leave[u-1])&&p.leave.at(-1)>p.enter.at(-1),where)
    if(shape==='One by one')assert.ok(units.slice(1).every(u=>u.length===1),where)
    // Each join and leave: a chord change, or a whole fraction of the cycle.
    for(const x of [...p.enter,...p.leave].filter(x=>x&&x<p.length)){
      const parts=[16,...s.ensemble?[s.ensemble.groups]:[...t,...Array.from({length:32},(_,q)=>q+1)]]
      assert.ok(near(chordWindow(s,x+p.origin+1e-6).start,x+p.origin,1e-4)||parts.some(q=>near(x*q/B,Math.round(x*q/B),1e-6)),where+' '+x)
    }
    if(s.ensemble)continue
    // Bass voices are always among the first in.
    const basses=units.flat().filter(i=>s.layers[i].role==='Bass').length,first=units.flat().slice(0,basses)
    assert.ok(first.every(i=>s.layers[i].role==='Bass'),where)
  }
  // Six groups: opposite sides of the lap first, so the phrases stay evenly spread.
  assert.deepEqual(unfoldPlan(fold(named('Sixfold'))).units,[[0,3],[1,4],[2,5]])
  assert.deepEqual(unfoldPlan(fold(named('Tidal Loom'))).units.flat().toSorted((a,b)=>a-b),Array.from({length:24},(_,i)=>i))
})

test('Begins with: a third or half of the parts play from the first beat to the last, and scenes without it are as they were',()=>{
  const begun=(s,shape,begins)=>unfoldPlan({...s,unfold:{shape,cycles:2,begins}})
  for(const base of scenes)for(const shape of unfoldShapes){
    const few=unfoldPlan(fold(base,shape,2)),where=base.name+' '+shape
    if(!few)continue
    assert.deepEqual(begun(base,shape,'A few'),few,where)
    const all=few.units.flat().length,first=few.units[0].length
    for(const [begins,share] of [['A third',1/3],['Half',1/2]]){
      const s={...base,unfold:{shape,cycles:2,begins}},p=unfoldPlan(s),n=Math.min(all-1,Math.max(first,Math.ceil(all*share)))
      assert.equal(p.units[0].length,n,where+' '+begins)
      assert.deepEqual(p.units.flat().toSorted((a,b)=>a-b),few.units.flat().toSorted((a,b)=>a-b),where+' '+begins)
      assert.ok(p.units.length>1&&p.enter.every((x,u)=>!u||x>=p.enter[u-1]),where+' '+begins)
      // The first parts play at both ends, a little softer, and the rest are away.
      for(const b of [p.origin,p.origin+p.length-1e-3])p.of.forEach((u,part)=>{
        const level=unfoldLevel(s,part*p.size,b)
        assert.ok(u?level<=.5:near(level,.9,1e-3),where+' '+begins+' '+part+' '+level)
      })
      if(!s.ensemble&&!s.ladderGroups){const pitch=i=>note(plain(s),i,0).midi,melody=p.units[0].filter(i=>s.layers[i].role!=='Bass');melody.forEach((i,j)=>assert.ok(!j||pitch(i)>=pitch(melody[j-1]),where))}
    }
  }
  assert.deepEqual(begun(named('Sixfold'),'Grow','Half').units[0],[0,3,1])
  // Voice groups begin whole, the lowest first: Daybreak's piano and harp.
  assert.deepEqual(begun(daybreak,'Grow and settle','Half').units,[[0,1,2,3,4,5,6,7,8],[9,10,11,12],[13,14,15,16]])
  // Two voices: one begins, one joins.
  assert.deepEqual(begun(named('Three against Two'),'Grow','Half').units.map(u=>u.length),[1,1])
  // Saved, shared and checked.
  const s=validateScore({...structuredClone(daybreak),unfold:{shape:'Grow',cycles:2,begins:'A third'}})
  assert.deepEqual(unpackScene(packScene(s),s.volume).unfold,s.unfold)
  for(const begins of ['Third','',null,2])assert.throws(()=>validateScore({...s,unfold:{...s.unfold,begins}}),String(begins))
  assert.deepEqual([...unfoldStarts],['A few','A third','Half'])
})

test('Unfold follows mutes and Start, and waits unused where it has no meaning',()=>{
  const muted={...daybreak,layers:daybreak.layers.map((l,i)=>i===4?{...l,muted:true}:l)}
  assert.ok(!unfoldPlan(muted).units.flat().includes(4))
  assert.equal(seen(muted,4,200),0)
  // Apart: the first voices play up to the next return, where the journey begins.
  const apart=unfoldPlan({...daybreak,start:'Apart'})
  assert.equal(apart.origin,cycleBeats(daybreak))
  assert.equal(unfoldLevel({...daybreak,start:'Apart'},11,apart.origin-1),0)
  for(const base of [...presets.filter(p=>p.conversation||p.harmonograph||p.piece),{...daybreak,stack:[artOrigin,duplicateArt(daybreak,artOrigin)].map((a,j)=>({...a,id:j}))}]){
    const s=fold(base)
    assert.ok(!unfolds(s)&&unfoldPlan(s)===null&&unfoldNext(s,0)==='',base.name)
    assert.deepEqual(crossings(s,0,60),crossings(plain(s),0,60),base.name)
    assert.equal(unfoldLevel(s,0,0)*unfoldBed(s,0)*seen(s,0,0),1,base.name)
  }
  // One voice left: nothing to join.
  assert.equal(unfoldPlan({...daybreak,layers:daybreak.layers.map((l,i)=>({...l,muted:i>0}))}),null)
})

test('Unfold is saved, shared and checked; a shape layer never holds one',()=>{
  const s=validateScore(structuredClone(daybreak))
  assert.deepEqual(s.unfold,{shape:'Grow and settle',cycles:2,begins:'Half'})
  assert.deepEqual(unpackScene(packScene(s),s.volume).unfold,s.unfold)
  assert.equal(validateScore(structuredClone(named('Long Arc'))).unfold,undefined)
  for(const unfold of [{},{shape:'Grow'},{shape:'Bloom',cycles:2},{shape:'Grow',cycles:5},{shape:'Grow',cycles:'2'},'Grow',null])
    assert.throws(()=>validateScore({...structuredClone(daybreak),unfold}),JSON.stringify(unfold))
  const copy=duplicateArt(daybreak,artOrigin)
  assert.equal(copy.content.unfold,undefined)
  const stack=content=>({...structuredClone(daybreak),stack:[artOrigin,{...copy,id:1,content}]})
  validateScore(stack(copy.content))
  assert.throws(()=>validateScore(stack({...copy.content,unfold:daybreak.unfold})))
})

test('Unfold: the bass and pad rise and fall with the voices and never pass their full level',()=>{
  const p=unfoldPlan(daybreak),K=p.units.length-1,K1=p.enter[K],K2=p.leave[K]
  assert.equal(unfoldBed(daybreak,0),.7)
  assert.equal(unfoldBed(daybreak,(K1+K2)/2),1)
  assert.deepEqual(unfoldBends(daybreak,0,p.length+1),[K1,K2,p.length])
  let last=0
  for(let b=0;b<=K1;b+=K1/40){const v=unfoldBed(daybreak,b);assert.ok(v>=last&&v<=1);last=v}
  // The Mixer's envelopes, on a stand-in for the bed's own audio context.
  const bed=s=>{
    const ramps=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(v,t){ramps.push([v,t])}})
    const node=()=>({gain:param(),frequency:{},pan:{},connect:x=>x,disconnect(){},start(){},stop(){}})
    const m=Object.assign(Object.create(Mixer.prototype),{ctx:{createGain:node,createOscillator:node,createStereoPanner:node},voices:new Map(),starts:new Map(),bed:new Set(),bedStats:{},
      bank:{anchor:x=>x,key:String,cache:{has:()=>false},request(){}}})
    m.sustain(s,0,0,p.length*60/playbackBpm(s))
    return ramps
  }
  const soft=bed(daybreak),full=bed(plain(daybreak)),peak=Math.max(...full.map(r=>r[0])),at=t=>soft.filter(r=>near(r[1],t)).map(r=>r[0])
  assert.ok(soft.length>full.length&&Math.max(...soft.map(r=>r[0]))<=peak+1e-12)
  assert.ok(near(Math.max(...at(K1*60/playbackBpm(daybreak))),peak),'full as the last voices join')
  assert.ok(near(Math.max(...at(p.length*60/playbackBpm(daybreak))),peak*.7),'softer at the end, still heard')
})

test('Unfold on the timeline: its marks and what comes next, in words',()=>{
  const p=unfoldPlan(daybreak),f=60/playbackBpm(daybreak),cycle=returnBeats(daybreak,0)
  assert.deepEqual(unfoldMarks(daybreak,0,p.length-1).map(m=>[Math.round(m.beat*f),m.joins,m.parts]),
    [[40,true,4],[80,true,4],[144,false,4],[232,false,4]])
  assert.deepEqual(unfoldMarks(daybreak,p.length,p.length+cycle-1).filter(m=>m.joins).map(m=>m.beat-p.length),p.enter.slice(1))
  assert.equal(unfoldNext(daybreak,0),'4 voices join in 00:40')
  assert.equal(unfoldNext(daybreak,130/f),'4 voices leave in 00:14')
  assert.equal(unfoldNext(daybreak,p.leave[1]),'Begins again in 01:28')
  assert.equal(unfoldNext(plain(daybreak),0),'')
})

test('Daybreak: bass, piano and harp first, then a group with each new chord in one proportion, calm with and without Unfold',()=>{
  const p=unfoldPlan(daybreak),t=i=>turns(daybreak,i)
  assert.deepEqual(p.units,[[0,1,2,3,4,5,6,7,8],[9,10,11,12],[13,14,15,16]])
  assert.deepEqual([1,5,9,13].map(i=>[i,i+1,i+2,i+3].map(t)),[8,4,3,2].map(n=>[5*n,4*n,3*n,2*n]))
  for(const s of [daybreak,plain(daybreak)]){
    const a=analyze(s)
    assert.equal(a.score,100)
  }
  assert.equal(analyze(daybreak).seconds,320)
  assert.deepEqual([daybreak.orrery,daybreak.backdrop],[{weave:'Neighbours',fade:'Rays only'},'Moon'],'clear rays, by the user’s choice')
  // Eight pitches of the melody in the first twenty seconds, and more once the others join.
  const b=20*playbackBpm(daybreak)/60,heard=from=>crossings(daybreak,from,from+b).filter(h=>h.i)
  assert.ok(new Set(heard(0).map(h=>note(daybreak,h.i,h.k,h.beat).midi)).size>=8)
  assert.ok(heard(4*b).length>1.3*heard(0).length)
  const end=crossings(daybreak,p.leave[1]+1,p.length-1e-6)
  assert.ok(end.length&&end.every(h=>h.i<9&&note(daybreak,h.i,h.k,h.beat).velocity<.99*note(plain(daybreak),h.i,h.k,h.beat).velocity))
})

// Shuffled scenes of several shapes (Discovery v8): waves over orbits, a halo and rounds in groups, canon with an answer.
const shaped=[4,5,9,11,12,14,15,16].map(n=>recallDiscovery(n,55,8))
const join=(s,order='In turn',shape='Grow',cycles=2)=>({...s,unfold:{shape,cycles},unfoldStack:order})
// Every strike of every sounding shape, on the main clock.
const heardIn=(s,from,to)=>artLayers(s).filter(a=>!a.mute&&a.level).flatMap(a=>{
  const {score,ratio}=artClock(s,a)
  return crossings(score,from*ratio,to*ratio).map(h=>({key:a.id+'|'+h.i+'|'+(h.beat/ratio).toFixed(5),id:a.id,i:h.i,beat:h.beat/ratio,velocity:note(score,h.i,h.k,h.beat/ratio,s).velocity,midi:note(score,h.i,h.k,h.beat/ratio,s).midi}))
})

test('Several shapes: parts of every shape share one journey, which only takes strikes away or softens them, every round alike',()=>{
  for(const base of shaped)for(const order of ['In turn','Together'])for(const shape of ['Grow','One by one']){
    const s=join(base,order,shape),p=unfoldPlan(s),where=base.name+' '+order+' '+shape
    if(!p){assert.equal(order,'Together',where);continue}
    assert.equal(p.length,2*unfoldRound(s),where)
    const from=p.origin,to=from+p.length,all=new Map(heardIn(base,from,to-1e-3).map(h=>[h.key,h])),hits=heardIn(s,from,to-1e-3),K=p.units.length-1
    assert.ok(hits.length&&hits.length<all.size,where)
    for(const h of hits){
      const full=all.get(h.key)
      assert.ok(full&&h.midi===full.midi&&h.velocity>0&&h.velocity<=full.velocity+1e-12,where+' '+h.key)
    }
    // Full in the middle: every strike of the whole scene.
    const mid=(p.enter[K]+p.leave[K])/2+from,span=Math.min(8,(p.leave[K]-p.enter[K])/4)
    assert.equal(heardIn(s,mid-span,mid+span).length,heardIn(base,mid-span,mid+span).length,where)
    // Counted by place in the round, not by a strike on its very edge.
    const again=heardIn(s,from+.5+p.length,to-.5+p.length).length
    assert.equal(again,heardIn(s,from+.5,to-.5).length,where+' comes round')
    // The timeline names every part that joins.
    assert.equal(unfoldMarks(s,from,to-1e-3).filter(m=>m.joins).reduce((n,m)=>n+m.parts,0),p.units.slice(1).flat().length,where)
    assert.match(unfoldNext(s,from),/^\d+ parts? joins? in /,where)
  }
})

test('Several shapes: In turn waits for the shape before, Together grows them all, and a silent shape takes no part',()=>{
  const s=join(shaped[0]),first=(v,id)=>Math.min(...heardIn(v,0,unfoldPlan(v).length).filter(h=>h.id===id).map(h=>h.beat))
  const p=unfoldPlan(s),other=s.stack[1].id,mainLast=Math.max(...p.of.map(u=>p.enter[u]))
  assert.ok(first(s,other)>=mainLast-1e-6&&mainLast>0)
  const both=join(shaped[0],'Together')
  assert.ok(first(both,other)<first(s,other)/2)
  assert.ok(unfoldPlan(both).units[0].some(n=>n>=1000)&&unfoldPlan(both).units[0].some(n=>n<1000))
  // A shape that is away is drawn faint; one that is only seen, not heard, is drawn as ever.
  const shapeAt=v=>artClock(v,v.stack[1]).score
  assert.equal(seen(shapeAt(s),0,0),0)
  const mute=(v,on)=>({...v,stack:v.stack.map((a,j)=>j===on?{...a,mute:true}:a)})
  assert.ok(unfoldPlan(mute(s,1)).units.flat().every(n=>n<1000))
  assert.equal(shapeAt(mute(s,1)).unfold,undefined)
  // With the main shape silent the next one begins.
  assert.ok(heardIn(mute(s,0),0,p.length/8).length)
  // Two single phrases grow In turn only.
  assert.ok(unfoldPlan(join(shaped[5])))
})

test('Several shapes: a round is a full alignment, unless the shapes meet too far apart',()=>{
  // Rounds: the shapes meet every five laps of the main one.
  const rounds=shaped[5]
  assert.ok(near(unfoldRound(rounds),alignClock(rounds,0).period)&&near(unfoldRound(rounds)/cycleBeats(rounds),5))
  const never={...rounds,stack:rounds.stack.map(a=>a.id?{...a,rate:.7071}:a)}
  assert.equal(unfoldRound(never),cycleBeats(never))
  assert.ok(unfoldPlan(join(never)))
})

test('Several shapes: scenes saved before play whole, a second shape keeps Unfold going, and nothing is stored in a shape',()=>{
  const before=base=>heardIn(base,0,40).map(h=>h.key+h.velocity)
  for(const base of shaped){
    const s={...base,unfold:{shape:'Grow',cycles:2}}
    assert.ok(!unfolds(s)&&unfoldPlan(s)===null)
    assert.deepEqual(before(s),before(base),base.name)
    const saved=validateScore(JSON.parse(JSON.stringify(join(base))))
    assert.ok(saved.stack.every(a=>!a.content?.unfold))
    assert.equal(unpackScene(packScene(saved),saved.volume).unfoldStack,'In turn')
  }
  for(const bad of ['Turn','',null,1])assert.throws(()=>validateScore({...structuredClone(daybreak),unfoldStack:bad}),String(bad))
  const two=[artOrigin,duplicateArt(daybreak,artOrigin)],s=withStack(daybreak,two)
  assert.ok(unfolds(s)&&s.unfoldStack==='In turn'&&!two[1].content.unfoldStack)
  assert.equal(withStack(plain(daybreak),two).unfoldStack,undefined)
  assert.equal(withStack({...daybreak,stack:two},[...two,{...two[1],id:2}]).unfoldStack,undefined,'an older scene stays whole')
  assert.equal(duplicateArt(s,artOrigin).content.unfoldStack,undefined)
})

test('Several shapes: a shape on a clock of its own fades at its own strikes, and a seek plays what playing through does',()=>{
  for(const base of shaped.slice(0,4))for(const rate of [.5,1.5]){
    const slow={...base,stack:base.stack.map(a=>a.id?{...a,rate}:a)},s=join(slow),p=unfoldPlan(s)
    let faded=0
    for(const [j,a] of s.stack.entries()){
      const {score,ratio}=artClock(s,a),whole=artClock(slow,slow.stack[j]).score
      if(a.id)assert.ok(near(ratio,rate),base.name+' '+ratio)
      for(const h of crossings(score,p.origin*ratio,(p.origin+p.length)*ratio-1e-3)){
        const level=unfoldLevel(score,h.i,h.beat),beat=h.beat/ratio,full=note(whole,h.i,h.k,beat,slow).velocity
        assert.ok(near(note(score,h.i,h.k,beat,s).velocity,full*level),base.name+' '+rate+' '+h.i+' '+h.beat)
        if(a.id&&level<1)faded++
      }
    }
    assert.ok(faded,'some strikes of the shape are rising or falling')
    const at=p.origin+p.length*.37,span=p.length*.1
    assert.deepEqual(heardIn(s,at,at+span).map(h=>h.key),heardIn(s,p.origin,at+span).filter(h=>h.beat>=at-1e-9).map(h=>h.key))
  }
})
