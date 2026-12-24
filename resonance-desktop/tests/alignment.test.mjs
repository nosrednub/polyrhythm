// What Full alignment means (docs/alignment.md), and the timeline that travels through it.
// The countdown under the stage runs to alignClock's next lap start: every voice back at its
// starting angle together (Arms return: at its own starting angle), on the layer's own clock,
// counted to the first strike after it under View rhythm; with several shapes, every shape at
// once. The timeline marks those moments and the partial ones, and seeking never changes a note.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,longArc,playbackBpm,chordWindow} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {artLayers,artClock} from '../src/engine/art.ts'
import {alignClock,alignMarks,stepAlignment,pieceReturn,chordLoop,phase,crossings,cycleBeats,figureReturn,returnBeats,returnLead,since,retime,startBeat,heardMeeting} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'

const frac=x=>((x%1)+1)%1
const same=(a,b)=>{const d=frac(a-b);return Math.min(d,1-d)<1e-6}
const named=n=>structuredClone(presets.find(p=>p.name===n))
const garden=named('Japanese Garden')
// The beat where the countdown reads 0:00, first after b.
const zero=(s,b)=>{const c=alignClock(s,b);return b+c.period-c.lap}
// Before this change the stage counted with this formula (orbits.ts); one shape counts as it did.
function before(s,b){
  const sync=s.ensemble?cycleBeats(s):figureReturn(s,b),period=sync??cycleBeats(s)
  const local=since(s,b)-(sync&&!s.ensemble?returnLead(s):0)
  return {period,lap:local%period+(local<0?period:0),exact:!!sync}
}
const scenes=()=>{
  const list=presets.filter(s=>!s.conversation&&!s.harmonograph&&!s.ensemble).map(s=>[s.name,s])
  for(const view of ['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade','Spokes','Plate','Seeds'])list.push(['Japanese Garden on '+view,{...garden,view}])
  for(const [label,patch] of [['View rhythm Pendulums',{view:'Pendulums',trigger:'View'}],['View rhythm Spokes',{view:'Spokes',trigger:'View',figure:{breath:90}}],
    ['Knot 3:2',{view:'Lissajous',trigger:'View',figure:{knot:3}}],['Angle',{trigger:'Angle'}],['Intersection',{trigger:'Intersection'}],['Geometry',{trigger:'Geometry'}],
    ['grid and swing',{grid:1,swing:30}],['offsets of the user’s own',{layers:garden.layers.map((l,i)=>({...l,phase:i*30}))}]])list.push([label,{...garden,...patch}])
  for(const [seed,v] of [[38,1],[17,3],[76,5],[69739,5],[7,6],[487,6],[42,7],[1043,7],[1234,7]])list.push(['Discovery v'+v+' '+seed,recallDiscovery(seed,55,v)])
  return list
}

test('every Full alignment the stage counts to is a true meeting: each voice back at its start angle, across presets, views, triggers and Discovery',()=>{
  let checked=0
  for(const [name,s] of scenes()){
    if((s.stack?.length??0)>1)continue
    for(const b0 of [0,cycleBeats(s)*.37]){
      const c=alignClock(s,b0),old=before(s,b0)
      // One shape: the same countdown as before, to the float.
      assert.deepEqual([c.period,c.lap,c.exact],[old.period,old.lap,old.exact],name)
      if(!c.exact)continue
      const z=zero(s,b0),lead=returnLead(s),gate=z-lead,start=Array.from({length:s.count},(_,i)=>phase(s,i,startBeat({...s,start:undefined})))
      // At the gate every voice is where it started (Glide: where it ends its first cycle, all in one line).
      const home=s.settle?start.map(()=>0):start
      for(let i=0;i<s.count;i++)assert.ok(same(phase(s,i,gate),home[i]),name+': voice '+(i+1)+' is back at its start at the count’s end')
      // And never sooner: half, a third or a fifth of the period is no return. (Knot: the voices
      // line up at the gate sooner, and the count runs on to the figure's return, every cell whole.)
      if(figureReturn(s,b0)===returnBeats(s,b0))for(const p of [2,3,5])assert.ok(!home.every((q,i)=>same(phase(s,i,gate-c.period/p),q)),name+': no return '+(1/p)+' of the period sooner')
      // Under View rhythm the count ends on a strike.
      if(lead)assert.ok(crossings(s,z-1e-6,z+1e-6).length>0,name+': a strike where the count ends')
      checked++
    }
  }
  assert.ok(checked>=50,'checked '+checked)
  // A layer retimed mid-play (Realign, Freeze, Glide) counts from its own epoch.
  const drifted={...garden,layers:garden.layers.map((l,i)=>i===1?{...l,drift:30}:l)},B=cycleBeats(garden)
  for(const action of ['align','freeze','glide']){
    const s=retime(drifted,B*.37,action,true),z=zero(s,B*.37)
    assert.ok(Math.abs(z-B*.37-B)<1e-6,action+': one cycle after the retime')
    // Realign and Freeze: back where the retime left them; Glide: all in one line at the cycle's end.
    for(let i=0;i<s.count;i++)assert.ok(same(phase(s,i,z),action==='glide'?0:phase(s,i,B*.37)),action+': voice '+(i+1)+' back where the retime left it')
  }
  // Start Apart: playback starts a tenth of the cycle, 6.4 s, before Low Tide's ten voices meet, and the count reads it.
  const tide={...named('Low Tide'),start:'Apart'},b=startBeat(tide)
  assert.ok(Math.abs((zero(tide,b)-b)*60/playbackBpm(tide)-6.4)<1e-9)
  // A common factor brings the return sooner than the cycle: 16, 18 … 26 turns return twice a cycle.
  const twice={...garden,layers:garden.layers.map((l,i)=>({...l,turns:16+2*i}))}
  assert.equal(cycleBeats(twice)/alignClock(twice,0).period,2)
  // With a second shape that needs the whole cycle (v6 487), the scene waits for it.
  const stacked=recallDiscovery(487,55,6)
  assert.deepEqual([cycleBeats(stacked)/figureReturn(stacked,0),cycleBeats(stacked)/alignClock(stacked,0).period],[2,1])
})

test('several shapes count to when every shape is back at its start, not the main shape alone',()=>{
  let longer=0
  for(const seed of [2,3,13,14,17,18,23,26,33,36]){
    const s=recallDiscovery(seed,55,6),c=alignClock(s,0)
    assert.ok(c.exact&&c.all,'v6 '+seed)
    const z=c.period-c.lap
    for(const art of artLayers(s)){
      const {score,ratio}=artClock(s,art)
      if(score.ensemble){const r=z*ratio/cycleBeats(score);assert.ok(Math.abs(r-Math.round(r))<1e-6);continue}
      for(let i=0;i<score.count;i++)assert.ok(same(phase(score,i,z*ratio),phase(score,i,0)),'v6 '+seed+' shape '+art.id+' voice '+(i+1))
    }
    if(c.period>figureReturn(s,0)+1e-9)longer++
  }
  // v6 2: the second shape needs two of the main shape's returns.
  const two=recallDiscovery(2,55,6)
  assert.equal(figureReturn(two,0),200)
  assert.equal(alignClock(two,0).period,400)
  assert.ok(longer>=5,longer+' scenes wait for another shape')
  // A shape at a rate that never meets the main one: the main shape counts alone and says so.
  const odd={...two,stack:two.stack.map((a,j)=>j?{...a,rate:Math.SQRT2}:a)}
  assert.deepEqual([alignClock(odd,0).period,alignClock(odd,0).all],[200,false])
  // Hidden and muted shapes are left out.
  const quiet={...two,stack:two.stack.map((a,j)=>j?{...a,hidden:true,mute:true}:a)}
  assert.equal(alignClock(quiet,0).period,200)
})

test('the chords keep their own loop: rhythm and chords come round together at whole returns',()=>{
  const still=named('Still Water'),tide=named('Low Tide'),sand=named('Singing Sand')
  // Still Water returns every 48 s; its four chords of 48 s come round every 3:12.
  assert.deepEqual([alignClock(still,0).period,chordLoop(still),pieceReturn(still,alignClock(still,0).period)],[48,192,192])
  assert.equal(pieceReturn(tide,alignClock(tide,0).period)*60/playbackBpm(tide),512)
  assert.equal(pieceReturn(sand,alignClock(sand,0).period),alignClock(sand,0).period)
  // At the return Still Water is on its second chord; at 3:12 on its first again.
  assert.equal(chordWindow(still,48).index%4,1)
  assert.equal(chordWindow(still,192).index%4,0)
})

test('the timeline marks are the readout\'s own moments, and Previous and Next step through them',()=>{
  // With several shapes (v6 2) or a Knot, the main shape lines up before the full alignment: the ticks go on past it.
  for(const s of [named('Low Tide'),named('Celestial Clockwork'),named('Singing Sand'),recallDiscovery(76,55,5),named('Many Voices, One Breath'),
    recallDiscovery(2,55,6),{...garden,view:'Lissajous',trigger:'View',figure:{knot:3}}]){
    const c=alignClock(s,1),start=1-c.lap,marks=alignMarks(s,start,start+c.period)
    // The lap's two ends are full alignments; between them, each partial is the next heard meeting after the one before.
    assert.ok(marks[0].full&&Math.abs(marks[0].beat-start)<1e-9&&marks.at(-1).full&&Math.abs(marks.at(-1).beat-start-c.period)<1e-6,s.name)
    const partials=marks.filter(m=>!m.full)
    assert.ok(partials.length<=48)
    let b=start
    for(const m of partials){
      let h=heardMeeting(s,b)
      // None before the main shape's line-up: the next one after it.
      while(h===null){const line=returnBeats(s,b);b=(Math.floor(b/line+1e-9)+1)*line;h=heardMeeting(s,b)}
      assert.ok(Math.abs(h.beat-m.beat)<1e-9,s.name);assert.deepEqual(h.voices,m.voices);b=m.beat
    }
    if(figureReturn(s,0)<c.period||c.period>returnBeats(s,0))assert.ok(partials.some(m=>m.beat>start+returnBeats(s,0)+1e-9),s.name+': ticks after the main shape lines up')
    // Next from each mark is the following one, Previous the one before.
    for(let j=1;j<marks.length-1;j++){
      assert.ok(Math.abs(stepAlignment(s,marks[j].beat,1).beat-marks[j+1].beat)<1e-9,s.name+' next '+j)
      assert.ok(Math.abs(stepAlignment(s,marks[j].beat,-1).beat-marks[j-1].beat)<1e-9,s.name+' previous '+j)
    }
  }
  // Just after a moment, with grace, Previous goes to the one before; without, to the moment itself.
  const tide=named('Low Tide'),marks=alignMarks(tide,0,cycleBeats(tide)),m=marks[2],second=playbackBpm(tide)/60
  assert.equal(stepAlignment(tide,m.beat+.5*second,-1).beat,m.beat)
  assert.equal(stepAlignment(tide,m.beat+.5*second,-1,1.5*second).beat,marks[1].beat)
  // At the very start there is nothing before.
  assert.equal(stepAlignment(tide,0,-1),null)
  // Free timing, a Conversation and a Harmonograph step between their cycles, conversations and drawings.
  const free={...garden,layers:garden.layers.map((l,i)=>i?l:{...l,multiplier:1.5})}
  assert.equal(alignClock(free,0).exact,false)
  assert.equal(stepAlignment(free,1,1).beat,cycleBeats(free))
  for(const s of [named('Between the Words'),named('Pendulum Garden'),named('Sixfold')]){
    const c=alignClock(s,1)
    assert.ok(Math.abs(stepAlignment(s,1,1).beat-c.period)<1e-9,s.name)
    assert.ok(alignMarks(s,0,c.period).every(m=>m.full),s.name)
  }
})

// A Player on a hand-moved audio clock, its mixer recording what it is asked to play.
function rig(s){
  const p=new Player(s),ctx={currentTime:0},heard=[],beds=[],stops={n:0}
  p.mixer={ctx,trigger:(_,i,k,t,b)=>heard.push({i,k,t,b}),sustain:(_,at)=>beds.push(at),stop(){stops.n++},mix(){},retime(){},breeze(){}}
  p.playing=true
  p.seek(0)
  const run=(to,step=1/40)=>{for(let t=ctx.currentTime;t<=to+1e-9;t+=step){ctx.currentTime=t;p.tick()}}
  return {p,ctx,heard,beds,stops,run}
}
test('scrubbing holds the transport silent, then plays on from the place let go with no burst of skipped notes and the chord of that moment',()=>{
  const s=named('Still Water'),score=JSON.stringify(s),{p,ctx,heard,beds,stops,run}=rig(s),bpm=playbackBpm(s)
  run(5)
  const before=heard.length,stopped=stops.n
  assert.ok(before>0)
  // Drag back and forth for three seconds: the stage follows, nothing sounds, the notes faded once.
  for(let j=0;j<120;j++){ctx.currentTime=5+j/40;p.scrub(100+30*Math.sin(j/9));p.tick()}
  assert.equal(heard.length,before)
  assert.equal(stops.n,stopped+1)
  assert.ok(Math.abs(p.beat()-(100+30*Math.sin(119/9)))<1e-9,'the stage shows the place held')
  // Let go at 151 beats (the chord of 144 to 192): playing resumes there.
  p.scrub(151);p.release()
  const resumed=heard.length,t0=ctx.currentTime
  run(t0+6)
  const after=heard.slice(resumed),window=crossings(s,151,p.cursor)
  assert.ok(after.length>0&&after.every(h=>h.b>=151-1e-9),'nothing from before the place let go')
  // Voices that strike together may be listed in any order.
  const listed=l=>l.map(h=>h.i+' '+h.k).sort()
  assert.deepEqual(listed(after),listed(window),'every strike from there, once')
  assert.equal(beds.at(-1),151)
  assert.equal(p.lastChord,chordWindow(s,151).index)
  // A pause in the middle of a drag stays at the place held.
  p.scrub(60);ctx.currentTime+=2;p.pause()
  assert.equal(p.beat(),60)
  p.playing=true;p.seek(p.anchor)
  // Paused, a scrub only moves the playhead; release does nothing more.
  p.pause();const n=heard.length;p.scrub(20);p.release()
  assert.equal(p.beat(),20);assert.equal(heard.length,n)
  assert.equal(JSON.stringify(p.score),score,'the scene is unchanged')
})

// One frame of the stage through a recording canvas, at the Player's beat (a capture's fixed size).
function stage(player){
  const calls=[]
  const ctx=new Proxy({},{get(t,k){
    if(k in t)return t[k]
    return (...args)=>{calls.push([k,...args.map(a=>typeof a==='number'?Math.round(a*1e4)/1e4:typeof a)],t.globalAlpha===undefined?0:Math.round(t.globalAlpha*1e4));return {addColorStop(){}}}
  },set(t,k,v){t[k]=v;return true}})
  const canvas={width:640,height:480,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{},dataset:{},replaceChildren(){}})
  let next
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=f=>{next=f;return 1};globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  const stop=mountOrbits(canvas,player,element(),element(),true)
  return {draw(){calls.length=0;next();return JSON.stringify(calls)},stop(){stop();[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}}
}
test('a jump back draws the same frame as a fresh visit in every view, impacts included',()=>{
  const list=[...['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade','Spokes','Plate','Seeds'].map(view=>({...named('Low Tide'),view,trigger:undefined})),
    named('Singing Sand'),named('Sunflower'),named('Between the Words'),named('Pendulum Garden'),named('Sixfold'),recallDiscovery(2,55,6)]
  for(const s of list){
    const X=cycleBeats(s)*.43,Y=cycleBeats(s)*.81
    // Fresh: the stage opened at X.
    const a=new Player(s);a.travel(X)
    const fresh=stage(a),first=fresh.draw()
    fresh.stop()
    // Travelled: drawn at X, then Y, then back to X.
    const b=new Player(s),view=stage(b)
    b.travel(X);view.draw();b.travel(Y);view.draw();b.travel(X)
    assert.equal(view.draw(),first,s.name+' '+(s.view??''))
    view.stop()
    // The impacts of the six seconds before X are there, as playing to X leaves them.
    const back=X-6*playbackBpm(s)/60
    if(!s.conversation&&!s.harmonograph)assert.deepEqual(b.recent.map(h=>h.beat),artLayers(s).flatMap(art=>{const {score,ratio}=artClock(s,art);return crossings(score,Math.max(0,back)*ratio,X*ratio).map(h=>h.beat/ratio)}).sort((x,y)=>x-y),s.name)
  }
})

test('Long Arc’s Glide counts its first hour, then every return after it',()=>{
  const c=alignClock(longArc,0)
  assert.equal(c.period,cycleBeats(longArc))
  const marks=alignMarks(longArc,0,2*cycleBeats(longArc))
  assert.ok(marks.filter(m=>m.full).length>=2)
  assert.equal(marks[0].beat,0)
})
