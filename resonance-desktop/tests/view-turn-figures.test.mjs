// View rhythm's once-a-turn figures (docs/plans/views-and-rhythms.md, increments
// 4 and 5): Gate tilt (Orbits), Wavefront (Ripples), Terraces (Cascade), Breath
// (Spokes) and Knot (Lissajous). Absent, each keeps the plain gate, so scenes
// saved with View rhythm on these views and Random v1 numbers sound as before
// (view-figures.json and view-spokes.json keep those pins).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns,speedRank,figureStart,knotOf,heardMeeting,returnBeats,figureReturn,returnLead,startPlan,nextStart,turnPlaces,targetTurns} from '../src/engine/rhythm.ts'
import {presets,laneGroup} from '../src/engine/score.ts'
import {recallDiscovery,discoveryV6,discoveryV7} from '../src/engine/discovery.ts'
import {randomV1} from '../src/engine/randomize.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {viewScenes,onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {earlierScene} from './presets-0.10.mjs'
import {turnFigureKeys,turnFigures} from '../scripts/view-turn-figures-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-turn-figures.json',import.meta.url),'utf8'))
const voiceScenes=viewScenes().filter(([,s])=>!s.ensemble)
const preset=name=>presets.find(p=>p.name===name)
const look=view=>({look:{view,fields:{}}})
const melody=(s,i)=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
const r6=x=>+x.toFixed(6)
// Strikes over cycles n to n+m, from an odd fraction past the start so no strike sits on an edge.
const cycle=(s,n=1,m=1)=>{const c=cycleBeats(s);return crossings(s,(n+.137)*c,(n+m+.137)*c)}
const within=(s,h)=>{const p=phase(s,h.i,h.beat);return r6(p-Math.floor(p+1e-9))}
const own=(s,view,figure)=>({...s,view,trigger:'View',figure})
const unstepped=s=>({...s,layers:s.layers.map(({steps:_,...l})=>l)})
// Terraces: the place of voice i's melody group, 0 for the first to 1 for the last (of 6 groups' worth of degrees).
function terrace(x,i){
  const groups=x.ladderGroups
  const tune=groups.map((g,j)=>j).filter(j=>{let from=0;for(let k=0;k<j;k++)from+=groups[k].size;return x.layers.slice(from,from+groups[j].size).some((l,n)=>melody(x,from+n))})
  return tune.indexOf(laneGroup(groups,i).group)/(tune.length-1)
}
// Every melody voice strikes once a turn at its own place, the bass on the gate.
function placed(x,where){
  for(const h of cycle(x)){
    const want=melody(x,h.i)?r6(where(h.i)%1):0
    assert.equal(within(x,h),want,x.name+' '+x.view+' voice '+h.i)
  }
}

test('View rhythm figures strike exactly as pinned for presets and discovery numbers',()=>{
  const keys=turnFigureKeys(),problems=[]
  assert.deepEqual(keys.map(([name])=>name).sort(),Object.keys(golden).sort(),
    'The scenes, views or figures changed. Pin new ones with node scripts/view-turn-figures-golden.mjs pin; never drop a pinned one.')
  for(const [name,s] of keys){
    const got=fingerprint(onsets(s)),want=golden[name]
    if(JSON.stringify(got)!==JSON.stringify(want))problems.push(name+': '+want.count+' strikes pinned, now '+got.count)
  }
  if(problems.length)assert.fail('View rhythm strike times moved:\n  '+problems.join('\n  ')+
    '\nFix the engine, or repin for a deliberate change recorded in resonance-desktop/REGRESSION.md.')
})

test('Gate tilt rolls a line-up evenly by speed, fastest on the gate; Wavefront by the square root of speed rank',()=>{
  for(const s of [preset('Long Arc'),recallDiscovery(69739,55,5),discoveryV6(197,55,look('Orbits'))]){
    placed(own(s,'Orbits',{tilt:45}),i=>speedRank(own(s,'Orbits'),i)/8)
    placed(own(s,'Ripples',{wave:90}),i=>Math.sqrt(speedRank(own(s,'Ripples'),i))/4)
    // Pitch layout and sweep order are drawing and pitch only.
    for(const [view,figure] of [['Orbits',{tilt:45}],['Ripples',{wave:45}]]){
      const x=own(s,view,figure),base=onsets(x)
      for(const pitchLayout of ['High inside','Voice order'])assert.deepEqual(onsets({...x,pitchLayout}),base,s.name+' '+view+' '+pitchLayout)
    }
  }
  // Wavefront quickens outward: equal steps of rank give shrinking steps of place.
  const ranks=[0,.25,.5,.75,1].map(r=>Math.sqrt(r)),steps=ranks.slice(1).map((v,j)=>v-ranks[j])
  assert.ok(steps.every((d,j)=>!j||d<steps[j-1]))
})

test('Terraces land each voice group together, group by group; one group is one terrace',()=>{
  for(const s of [preset('Long Arc'),recallDiscovery(69739,55,5),discoveryV7(394,55,look('Cascade'))]){
    const x=own(s,'Cascade',{terraces:60}),groups=x.ladderGroups
    assert.ok(x.cleanLadder&&groups?.length>1,s.name+' has voice groups')
    placed(x,i=>terrace(x,i)/6)
    // Once a turn: the drop strikes its terrace falling, not again rising.
    const plain=unstepped(x)
    assert.equal(cycle(plain).length,cycle({...plain,trigger:'Top'}).length,s.name)
  }
  // Low Tide had no voice groups before it opened fuller: one terrace, the plain gate.
  const tide=earlierScene('Low Tide')
  assert.ok(!tide.ladderGroups)
  assert.deepEqual(onsets(own(tide,'Cascade',{terraces:60})),onsets({...tide,view:'Cascade',trigger:'Top'}))
})

test('Breath plays every melody voice once a turn at one ring across the spokes',()=>{
  for(const s of [preset('Long Arc'),preset('Low Tide'),recallDiscovery(76,55,5)]){
    placed(own(s,'Spokes',{breath:90}),()=>.25)
    placed(own(s,'Spokes',{breath:180}),()=>.5)
    const plain=unstepped(own(s,'Spokes',{breath:30}))
    assert.equal(cycle(plain).length,cycle({...plain,trigger:'Top'}).length,s.name)
  }
})

test('Knot walks each voice through a cell of a turns: turn k plays (−k mod a)/a, one long gap and a−1 short',()=>{
  const v6=discoveryV6(197,55,look('Lissajous'))
  assert.ok(!v6.ensemble&&v6.view==='Lissajous')
  for(const s of [preset('Long Arc'),recallDiscovery(69739,55,5),v6])for(const a of [2,3,4,5]){
    const x=own(s,'Lissajous',{knot:a})
    assert.equal(knotOf(x),a)
    for(const h of cycle(x)){
      const k=Math.floor(phase(x,h.i,h.beat)+1e-9),want=melody(x,h.i)?r6(((-k%a)+a)%a/a):0
      assert.equal(within(x,h),want,s.name+' a='+a+' voice '+h.i+' turn '+k)
    }
    const i=x.layers.findIndex((l,j)=>j<x.count&&melody(x,j)),list=cycle(unstepped(x)).filter(h=>h.i===i).map(h=>h.beat)
    const turn=cycleBeats(x)/turns(x,i),gaps=list.slice(1,a+1).map((b,j)=>r6((b-list[j])/turn))
    assert.deepEqual(gaps.sort(),[...Array(a-1).fill(r6((a-1)/a)),r6(1+(a-1)/a)].sort(),s.name+' a='+a)
  }
  // 3:2 is two short gaps and one long: 2/3, 2/3 and 5/3 of a turn.
  assert.equal(figureStart.knot,3)
})

test('Knot keeps one strike a turn with quantize and swing, and with Glide',()=>{
  const s=unstepped(recallDiscovery(69739,55,5))
  // Three cycles from the end of Glide's first: every voice plays three cycles of turns.
  for(const extra of [{grid:.25},{grid:.5,swing:30},{settle:true}]){
    const x={...own(s,'Lissajous',{knot:3}),...extra},c=cycleBeats(x),list=crossings(x,c-1e-6,4*c-1e-6)
    for(let i=0;i<x.count;i++)assert.equal(list.filter(h=>h.i===i).length,3*turns(x,i),JSON.stringify(extra)+' voice '+i)
  }
})

test('the figures keep Play point’s density and return exactly: every cycle, or Knot every a cycles',()=>{
  const listed=(list,shift)=>list.map(h=>[h.i,r6(h.beat-shift)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
  for(const [name,s] of voiceScenes)for(const [view,key] of turnFigures){
    const x=unstepped(own(s,view,{[key]:figureStart[key]})),c=cycleBeats(s)
    // Knot: a voice whose turns are not a multiple of a plays its cell over a cycles.
    const a=key==='knot'?figureStart.knot:1
    assert.equal(cycle(x,1,a).length,cycle({...x,trigger:'Top'},1,a).length,name+' '+view+': same strikes as Play point')
    assert.deepEqual(listed(cycle(x,1+a),a*c),listed(cycle(x),0),name+' '+view+': returns after '+a+' cycles')
  }
  // Knot returns every cycle when every melody voice's turns are a multiple of a.
  const s=unstepped(recallDiscovery(69739,55,5)),c=cycleBeats(s)
  const tripled={...s,layers:s.layers.map(l=>l.turns?{...l,turns:l.turns*3}:l)},x=own(tripled,'Lissajous',{knot:3})
  if(x.layers.slice(0,x.count).every((l,i)=>turns(x,i)%3===0)){
    assert.deepEqual(listed(cycle(x,2),c),listed(cycle(x),0))
    // The figure's return divides the cycle.
    const q=cycleBeats(x)/figureReturn(x)
    assert.ok(Math.abs(q-Math.round(q))<1e-9&&figureReturn(x)>=returnBeats(x),String(q))
  }
  // Otherwise Full alignment (or Arms return) counts to the figure's return.
  const knot=own(s,'Lissajous',{knot:3}),n=figureReturn(knot)/returnBeats(knot)
  assert.ok(Number.isInteger(n)&&n>1&&3%n===0,'Knot return '+n+' line-ups')
  // Start (Together, Apart) and bass dynamics keep the line-ups: Knot moves neither.
  const plain={...knot,figure:{}},flat={...knot,layers:knot.layers.map(l=>({...l}))},flatPlain={...plain,layers:knot.layers.map(l=>({...l}))}
  assert.equal(returnBeats(knot),returnBeats(plain))
  assert.deepEqual(startPlan(flat),startPlan(flatPlain))
  for(const to of ['Together','Apart'])assert.equal(nextStart(flat,cycleBeats(s)*.3,to),nextStart(flatPlain,cycleBeats(s)*.3,to))
})

test('absent or zero, the once-a-turn figures keep the plain gate',()=>{
  for(const [name,s] of voiceScenes)for(const [view,key] of turnFigures){
    const top=onsets({...s,view,trigger:'Top'})
    assert.deepEqual(onsets({...s,view,trigger:'View'}),top,name+' '+view+' absent')
    if(key!=='knot')assert.deepEqual(onsets(own(s,view,{[key]:0})),top,name+' '+view+' 0°')
    // Another view's key does nothing here.
    assert.deepEqual(onsets(own(s,view,{bell:60,bow:20,...Object.fromEntries(turnFigures.filter(([v])=>v!==view).map(([,k])=>[k,figureStart[k]]))})),top,name+' '+view+' other keys')
  }
  // Random v1 draws View rhythm on any view: those numbers sound as before.
  let seen=0
  for(let seed=1;seed<=400&&seen<3;seed++){
    const r=randomV1(seed,55)
    if(r.trigger!=='View'||r.ensemble||['Pendulums','Strings'].includes(r.view??'Orbits'))continue
    seen++
    assert.deepEqual(onsets(r),onsets({...r,trigger:'Top'}),'random '+seed)
  }
  assert.ok(seen,'a Random v1 number with View rhythm on another view')
})

test('the figures play the same strikes as Custom points placed at the figure',()=>{
  const s=unstepped(recallDiscovery(69739,55,5))
  // Once a turn: Custom points on Orbits, which passes each point once.
  for(const [view,key] of turnFigures.filter(([,k])=>k!=='knot')){
    const x=own(s,view,{[key]:figureStart[key]})
    const place=i=>!melody(s,i)?0:key==='tilt'?speedRank(x,i)*figureStart.tilt/3.6:key==='wave'?Math.sqrt(speedRank(x,i))*figureStart.wave/3.6
      :key==='breath'?figureStart.breath/3.6:terrace(x,i)*figureStart.terraces/3.6
    const marks=x.layers.map((l,i)=>[place(i)])
    assert.deepEqual(onsets(x),onsets({...s,view:'Orbits',trigger:'Custom',layers:s.layers.map((l,i)=>({...l,markers:marks[i]}))}),view)
  }
  // Knot 3 on turns 3t equals three Custom points a turn on turns t, at the
  // cell's places (starting offsets cleared: an offset is a fraction of a turn).
  const flat={...s,layers:s.layers.map(l=>({...l,phase:0}))}
  const tripled={...flat,layers:flat.layers.map((l,i)=>({...l,turns:3*turns(flat,i)}))},x=own(tripled,'Lissajous',{knot:3})
  assert.ok(x.layers.slice(0,x.count).every((l,i)=>turns(x,i)===3*turns(flat,i)))
  const cell=[0,(1+2/3)/3,(2+1/3)/3].map(v=>v*100),plain=[0,1/3,2/3].map(v=>v*100)
  assert.deepEqual(onsets(x),onsets({...flat,view:'Orbits',trigger:'Custom',layers:flat.layers.map((l,i)=>({...l,markers:melody(flat,i)?cell:plain}))}))
})

test('the figures keep the calm bar on Long Arc, Low Tide and Discovery v6 and v7 scenes, as Play point does',()=>{
  const lows=[]
  for(const [view,key] of turnFigures){
    const scenes=[['Long Arc',preset('Long Arc')],['Low Tide',preset('Low Tide')]]
    // Twelve scenes from each generator where the figure moves strikes (patterns ignore the trigger).
    for(const [label,make] of [['v6',discoveryV6],['v7',discoveryV7]]){
      let found=0
      for(let k=1;k<=80&&found<12;k++){
        // v6 draws no Spokes scene of its own: Spokes plays the Orbits moments, so it takes Orbits scenes.
        const s=make(197*k,55,look(view==='Spokes'&&label==='v6'?'Orbits':view)),x=own(s,view,{[key]:figureStart[key]})
        if(s.ensemble||s.conversation||s.harmonograph||onsets(x).join()===onsets({...x,trigger:'Top'}).join())continue
        scenes.push([label+'/'+197*k,s]);found++
      }
      assert.equal(found,12,label+' '+view+': twelve scenes the figure moves')
    }
    for(const [name,s] of scenes){
      const x=own(s,view,{[key]:figureStart[key]}),r=analyze(x)
      if(r.score===100)continue
      const top=analyze({...x,trigger:'Top'})
      lows.push(name+' '+view+' '+r.score)
      assert.ok(r.score>=top.score,name+' on '+view+': '+r.score+' below Play point '+top.score+' ('+r.checks.filter(c=>!c.pass).map(c=>c.id).join(', ')+')')
    }
  }
  // Measured: every scene scores 100 at the starting values; a miss may never fall below Play point.
  assert.ok(lows.length<=2,lows.join('; '))
})

test('readouts count to the first strike after a line-up under View rhythm',()=>{
  for(const s of [unstepped(recallDiscovery(69739,55,5)),unstepped(preset('Long Arc'))])for(const [view,figure] of [
    ['Orbits',{tilt:45}],['Ripples',{wave:45}],['Cascade',{terraces:45}],['Spokes',{breath:90}],['Lissajous',{knot:3}],['Pendulums',{}],['Strings',{}]]){
    const x={...own(s,view,figure),settle:undefined,layers:s.layers.map(l=>({...l,phase:0}))},c=cycleBeats(x)
    const struck=b=>crossings(x,b-1e-6,b+1e-6).some(h=>Math.abs(h.beat-b)<1e-6)
    let b=c*.2,seen=0,rolled=0
    for(let n=0;n<20;n++){
      const m=heardMeeting(x,b)
      if(!m)break
      assert.ok(m.beat>b&&struck(m.beat),view+': a strike at the counted meeting '+m.beat)
      assert.ok(m.gate<=m.beat+1e-9)
      if(m.beat>m.gate+1e-6)rolled++
      b=m.beat+1e-6;seen++
    }
    assert.ok(seen,view+': meetings read')
    // Some line-ups sound later than the gate: the count waits for them.
    if(view!=='Cascade'||x.ladderGroups)assert.ok(rolled,view+': a rolled meeting')
    // Full alignment: the return plus the lead is a strike.
    const at=figureReturn(x)+returnLead(x)
    assert.ok(struck(at),view+': a strike where Full alignment ends')
  }
  // Play point and Pendulums with a bass on the gate need no lead.
  assert.equal(returnLead({...preset('Long Arc'),trigger:'Top'}),0)
})

test('diamonds and Spokes rings are drawn where the figures strike',()=>{
  // The stage draws a voice's diamonds at turnPlaces for its current turn (Spokes'
  // rings at targetTurns): every strike falls on one of them, on its turn.
  for(const s of [unstepped(recallDiscovery(69739,55,5)),unstepped(preset('Long Arc'))])for(const [view,key] of turnFigures){
    const x=own(s,view,{[key]:figureStart[key]})
    for(const h of cycle(x)){
      const k=Math.floor(phase(x,h.i,h.beat)+1e-9),at=within(x,h)
      assert.ok(turnPlaces(x,h.i,k).some(m=>r6(m%1)===at),view+' voice '+h.i+' struck at '+at+' of turn '+k)
      if(key!=='knot')assert.ok(targetTurns(x,h.i).some(m=>r6(m%1)===at),view+' ring '+h.i)
    }
  }
})

test('the new figure fields are checked on import',()=>{
  const s=recallDiscovery(69739,55,5)
  const ok={tilt:90,wave:0,terraces:45,breath:180,knot:5,bell:30,bow:60}
  assert.deepEqual(validateScore({...s,trigger:'View',figure:ok}).figure,ok)
  for(const figure of [{tilt:91},{wave:-1},{terraces:'45'},{breath:181},{knot:1},{knot:6},{knot:2.5},{ratio:3},{floor:2}])
    assert.throws(()=>validateScore({...s,trigger:'View',figure}),JSON.stringify(figure))
})
