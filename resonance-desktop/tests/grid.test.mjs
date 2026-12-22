import test from 'node:test'
import assert from 'node:assert/strict'
import {Player} from '../src/engine/audio.ts'
import {artOrigin,artClock,duplicateArt} from '../src/engine/art.ts'
import {crossings,cycleBeats,fresh,phase,rate,reunionBeats,retime,retraces,targetTurns} from '../src/engine/rhythm.ts'
import {makeScore,presets} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {validateScore} from '../src/engine/library.ts'

// Presets as shipped in 0.10: these timings were captured from them.
const preset=(name,patch)=>structuredClone({...frozenPreset(name),...patch})
const onGrid=(beat,grid)=>Math.abs(beat/grid-Math.round(beat/grid))<1e-9
const unique=hits=>new Set(hits.map(h=>h.i+':'+h.beat)).size===hits.length
// Times are rounded to 1e-9 beats so last-bit differences in Math.sin/cos
// between platforms (macOS arm64 vs Linux x64 CI) don't change the hash.
const nano=x=>Math.round(x*1e9)/1e9
function fingerprint(s,end){
  let h=2166136261
  const text=JSON.stringify(crossings(s,0,end).map(c=>[c.i,c.k,nano(c.beat)]))+JSON.stringify(Array.from({length:s.count},(_,i)=>nano(phase(s,i,end*.37))))
  for(let j=0;j<text.length;j++)h=Math.imul(h^text.charCodeAt(j),16777619)>>>0
  return h
}
// The scheduler hears every hit exactly once in 25 ms chunks, in seconds.
function heard(s,seconds){
  const player=new Player(s),ctx={currentTime:0},out=[]
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(_,i,k,t)=>{if(t<seconds-1e-8)out.push({i,k,t})}}
  for(let ms=0;ms<seconds*1000;ms+=25){ctx.currentTime=ms/1000;player.tick()}
  return out
}

test('quantize and swing absent leave timing identical to the previous engine',()=>{
  // Fingerprints were recorded from the engine before quantized knots (commit 10d64f9).
  const cases=[['Low Tide','Geometry',0,0],['Low Tide','Top',0,1],['Five · Seven · Eleven','Top',0,1],['Five · Seven · Eleven','Angle',0,1],
    ['Five · Seven · Eleven','Intersection','Pendulums',1],['Long Arc',0,0,0],['Crossing Light',0,0,1],['First Rain',0,0,1]]
  const expected=[2496421987,1436787063,2889719909,3378492973,2640074968,201497491,2160333766,2740168129]
  cases.forEach(([name,trigger,view,expressive],j)=>{
    const s=preset(name,{grid:0,swing:0})
    if(trigger)s.trigger=trigger
    if(view)s.view=view
    if(expressive)s.layers.forEach((l,i)=>{l.shift=(i%3-1)*40;l.humanize=i%2?30:0;if(i===1)l.phase=57;if(i===2)l.drift=8})
    assert.equal(fingerprint(s,200),expected[j],name+' '+trigger)
  })
})

test('a quarter-beat grid places every strike in every fixed trigger mode and view',()=>{
  // Before: Geometry 14/78, Intersection 76/76, Low Tide 372/941 and 1221/1878, First Rain 303/718, Tidal Loom 725/1148 off the grid.
  const cases=[['Five · Seven · Eleven','Top'],['Five · Seven · Eleven','Geometry'],['Five · Seven · Eleven','Intersection'],
    ['Low Tide','Top'],['Low Tide','Geometry'],['First Rain','Geometry'],['Tidal Loom','Geometry'],['Long Arc','Top'],['Long Arc','Geometry']]
  for(const [name,trigger] of cases){
    const s=preset(name,{grid:.25,trigger}),R=reunionBeats(s),hits=crossings(s,0,200)
    assert.ok(unique(hits),name+' '+trigger)
    const off=hits.filter(h=>!onGrid(h.beat,.25))
    // Full reunions stay exact on the cycle boundary, all voices together.
    for(const h of off){
      assert.ok(R&&onGrid(h.beat,R),name+' '+trigger+' '+h.beat)
      assert.equal(hits.filter(v=>v.beat===h.beat).length,s.count)
    }
    assert.equal(off.length,name==='Low Tide'?48:0,name+' '+trigger)
    // Motion follows the notes: each voice is on a target as its note sounds.
    const fold=s.view==='Cascade'?1:.5
    for(const h of hits){
      const p=phase(s,h.i,h.beat)
      const marks=targetTurns(s,h.i).flatMap(m=>retraces(s)?[m,fold-m]:[m])
      assert.ok(marks.some(m=>Math.abs(p-m-Math.round(p-m))<1e-8),name+' '+trigger)
      assert.ok(phase(s,h.i,h.beat-1e-5)<p&&phase(s,h.i,h.beat+1e-5)>p)
    }
  }
})

test('quantized scenes are heard once per strike across scheduler chunks',()=>{
  for(const s of [preset('Low Tide',{grid:.25,swing:20}),preset('Five · Seven · Eleven',{grid:1/3,trigger:'Intersection',view:'Strings'}),
    preset('Five · Seven · Eleven',{grid:.5,swing:30,trigger:'Angle'})]){
    const seconds=2*cycleBeats(s)*60/s.bpm
    const expected=crossings(s,0,seconds*s.bpm/60).map(h=>({i:h.i,k:h.k,t:h.beat*60/s.bpm}))
    const actual=heard(s,seconds)
    const order=(a,b)=>a.i-b.i||a.t-b.t
    actual.sort(order);expected.sort(order)
    assert.equal(actual.length,expected.length)
    actual.forEach((h,j)=>{assert.equal(h.i,expected[j].i);assert.equal(h.k,expected[j].k);assert.ok(Math.abs(h.t-expected[j].t)<1e-8)})
    for(let j=1;j<actual.length;j++)if(actual[j].i===actual[j-1].i)assert.ok(actual[j].t-actual[j-1].t>1e-6)
  }
})

test('swing delays alternate strikes after the grid and keeps first starting angles',()=>{
  const s=preset('Five · Seven · Eleven',{grid:.25,swing:20})
  for(const h of crossings(s,0,240)){
    const speed=rate(s,h.i),nominal=h.k/speed,snapped=Math.round(nominal/.25)*.25
    const reunion=onGrid(nominal,cycleBeats(s))
    assert.ok(Math.abs(h.beat-snapped-(h.k%2&&!reunion?.2/speed:0))<1e-9)
  }
  const arc=preset('Long Arc',{grid:.125})
  for(let i=0;i<arc.count;i++)assert.equal(phase(arc,i,0),arc.layers[i].phase/360)
})

test('angular meetings snap together, swing alternate steps and keep the geometric meeting',()=>{
  const s={...makeScore('Meet'),trigger:'Angle',count:6,bpm:120,cycle:16,grid:.5,swing:25}
  ;[5,7,11,13,17,19].forEach((turns,i)=>s.layers[i].turns=turns)
  const hits=crossings(s,0,64)
  assert.ok(hits.length>100&&unique(hits))
  for(const h of hits){
    const step=Math.round(h.beat/.5)
    assert.ok(Math.abs(h.beat-step*.5-(step%2?.125:0))<1e-9)
    // A partner sounds on the same step, and both met at the geometric time.
    assert.ok(hits.some(v=>{
      const d=phase(s,h.i,h.at)-phase(s,v.i,h.at)
      return v.beat===h.beat&&v.i!==h.i&&Math.abs(d-Math.round(d))<1e-7
    }))
    assert.ok(Math.abs(h.at-h.beat)<=.375+1e-9)
  }
  // Meetings that fall on one step merge into a single note per voice.
  assert.ok(crossings({...s,grid:0,swing:0},0,64).length>hits.length)
})

test('Freeze, Glide and Realign keep the transport, chords and other shapes in place',()=>{
  const master=preset('Still Water')
  const copy=duplicateArt(master,artOrigin)
  copy.rate=1.5
  Object.assign(copy.content.layers[0],{drift:9,phase:40})
  Object.assign(copy.content.layers[2],{multiplier:1.5})
  const s={...master,stack:[artOrigin,copy]},ratio=artClock(s,copy).ratio
  function run(action){
    const player=new Player(s),ctx={currentTime:0},log={main:[],shape:[],chords:[],stops:0}
    player.playing=true
    player.mixer={ctx,mix(){},breeze(){},stop(){log.stops++},sustain:(_,b,t)=>log.chords.push([b,t]),
      trigger:(_,i,k,t,b,m,art)=>(art.id?log.shape:log.main).push([i,k,t])}
    for(let ms=0;ms<=120000;ms+=25){
      ctx.currentTime=ms/1000
      if(action&&ms===50000){
        const before=player.beat(),at=before*ratio,content=copy.content
        const timed=retime(content,at,action,true)
        const next={...content,layers:timed.layers,settle:timed.settle,epoch:timed.epoch}
        player.update({...s,stack:[artOrigin,{...copy,content:next}]})
        assert.ok(Math.abs(player.beat()-before)<1e-9&&before>40)
        const C=cycleBeats(next)
        for(let i=0;i<next.count;i++){
          const p=phase(next,i,at)
          if(action==='freeze')assert.ok(Math.abs(p-phase(content,i,at)%1)<1e-8)
          if(action==='align')assert.ok(Math.abs(p-Math.round(p))<1e-9)
          // Glide sheds the offsets over one cycle and then stays aligned.
          if(action==='glide')for(const j of [1,2]){const q=phase(next,i,at+j*C);assert.ok(Math.abs(q-Math.round(q))<1e-8)}
          assert.equal(next.layers[i].drift,0)
        }
        log.next=next;log.at=at
      }
      player.tick()
    }
    return log
  }
  const reference=run()
  for(const action of ['freeze','glide','align']){
    const log=run(action)
    assert.deepEqual(log.main,reference.main,action)
    assert.deepEqual(log.chords,reference.chords,action)
    assert.equal(log.stops,0)
    // After the lookahead the edited shape follows its own new cycle.
    const late=log.shape.filter(h=>h[2]>50.2&&h[2]<119.8)
    const expected=crossings(log.next,50.2*ratio,119.8*ratio).map(h=>[h.i,h.k,h.beat/ratio])
    assert.equal(late.length,expected.length)
    late.forEach((h,j)=>assert.ok(h[0]===expected[j][0]&&h[1]===expected[j][1]&&Math.abs(h[2]-expected[j][2])<1e-8))
  }
})

test('retiming the main layer keeps the transport position and chord timing',()=>{
  const s=preset('Still Water')
  Object.assign(s.layers[1],{drift:12,phase:90})
  function run(edit){
    const player=new Player(s),ctx={currentTime:30},chords=[]
    player.playing=true
    player.mixer={ctx,mix(){},breeze(){},stop(){},retime(){},trigger(){},sustain:(_,b,t)=>chords.push([b,t])}
    player.seek(30)
    ctx.currentTime+=.035
    const at=player.beat()
    if(edit){
      const timed=retime(s,at,'glide',true)
      player.update({...s,layers:timed.layers,settle:timed.settle,epoch:timed.epoch})
      assert.ok(Math.abs(player.beat()-at)<1e-9)
      for(let i=0;i<s.count;i++)assert.ok(Math.abs(phase(player.score,i,at)-phase(s,i,at)%1)<1e-8)
      assert.equal(reunionBeats(player.score,at),cycleBeats(s))
    }
    for(let n=0;n<4000;n++){ctx.currentTime+=.025;player.tick()}
    return {player,at,chords:chords.filter(c=>c[0]>at+1e-6)}
  }
  const reference=run(false),edited=run(true)
  assert.ok(reference.chords.length>=3)
  assert.equal(edited.chords.length,reference.chords.length)
  // Player.update re-anchors main-layer edits 35 ms ahead; the beat position is kept.
  edited.chords.forEach((c,j)=>{assert.equal(c[0],reference.chords[j][0]);assert.ok(Math.abs(c[1]-reference.chords[j][1]-.035)<1e-9)})
  const saved=JSON.parse(JSON.stringify(edited.player.score))
  assert.deepEqual(validateScore(saved),saved)
  assert.throws(()=>validateScore({...saved,epoch:-1}))
})

test('a retimed layer keeps the transport grid and restarts fresh with the transport',()=>{
  const s=preset('Five · Seven · Eleven',{grid:.25,trigger:'Geometry'})
  s.layers[0].phase=40;s.layers[1].drift=7
  // The engine snaps in transport time even from an epoch between steps.
  const frozen=retime(s,37.13,'freeze',true),hits=crossings(frozen,37.13,237)
  assert.ok(hits.length>50&&unique(hits))
  assert.equal(hits.filter(h=>!onGrid(h.beat,.25)).length,0)
  // The studio starts the new cycle on a step, so reunions land on the grid too.
  for(const action of ['align','glide']){
    const next=retime(s,37,action,true)
    assert.equal(crossings(next,37,400).filter(h=>!onGrid(h.beat,.25)).length,0,action)
  }
  const glide=retime(s,525.155,'glide',true),restarted=fresh(glide),original=retime(s,525.155,'glide')
  assert.equal(restarted.epoch,undefined)
  assert.deepEqual(crossings(restarted,0,240),crossings(original,0,240))
  for(let i=0;i<s.count;i++)assert.equal(phase(restarted,i,0),phase(original,i,0))
  const layered={...s,stack:[artOrigin,{...duplicateArt(s,artOrigin),content:glide}]}
  assert.equal(fresh(layered).stack[1].content.epoch,undefined)
  assert.equal(fresh(s),s)
})
