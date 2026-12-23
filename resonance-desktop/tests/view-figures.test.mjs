// View rhythm (trigger 'View', docs/plans/views-and-rhythms.md, increment 3):
// Pendulums ring a bell, Strings are bowed on a slant. The older triggers keep
// their pins in view-rhythms.test.mjs; these pin the new one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns,speedRank,figureDefaults} from '../src/engine/rhythm.ts'
import {presets,laneGroup} from '../src/engine/score.ts'
import {discoveryV5,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {linkFor} from '../src/engine/share.ts'
import {analyze} from '../src/engine/musicality.ts'
import {viewScenes,onsets,fingerprint,views} from '../scripts/view-rhythms-golden.mjs'
import {figureKeys} from '../scripts/view-figures-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-figures.json',import.meta.url),'utf8'))
const voiceScenes=viewScenes().filter(([,s])=>!s.ensemble)
const preset=name=>presets.find(p=>p.name===name)
const look=view=>({look:{view,fields:{}}})
const melody=(s,i)=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
// Strikes over the second cycle (Long Arc glides its offsets over the first),
// starting at an odd fraction past its start so no strike sits on an edge.
const cycle=(s,n=1)=>{const c=cycleBeats(s);return crossings(s,(n+.137)*c,(n+1.137)*c)}
// Where in its turn each strike falls, as a fraction rounded for comparison.
const within=(s,h)=>{const p=phase(s,h.i,h.beat);return +(p-Math.floor(p+1e-9)).toFixed(6)}

test('View rhythm strikes exactly as pinned for presets and discovery numbers',()=>{
  const keys=figureKeys(),problems=[]
  assert.deepEqual(keys.map(([name])=>name).sort(),Object.keys(golden).sort(),
    'The scenes, views or figures changed. Pin new ones with node scripts/view-figures-golden.mjs pin; never drop a pinned one.')
  for(const [name,s] of keys){
    const got=fingerprint(onsets(s)),want=golden[name]
    if(JSON.stringify(got)!==JSON.stringify(want))problems.push(name+': '+want.count+' strikes pinned, now '+got.count)
  }
  if(problems.length)assert.fail('View rhythm strike times moved:\n  '+problems.join('\n  ')+
    '\nFix the engine, or repin for a deliberate change recorded in resonance-desktop/REGRESSION.md.')
})

test('Bell lilts every melody voice 1/3 then 2/3 of a turn, and the bass keeps the centre',()=>{
  for(const s of [recallDiscovery(69739,55,5),discoveryV5(197,55,look('Pendulums')),{...preset('Long Arc'),view:'Pendulums'}]){
    const x={...s,view:'Pendulums',trigger:'View'}
    assert.ok(x.layers.slice(0,x.count).some((_,i)=>melody(x,i)))
    for(const h of cycle(x)){
      const at=within(x,h),want=melody(x,h.i)?[+(1/12).toFixed(6),+(5/12).toFixed(6)]:[0,.5]
      assert.ok(want.includes(at),x.name+' voice '+h.i+' struck at '+at+' of a turn, expected '+want)
    }
    // Gaps: 1/3 then 2/3 of a turn for every melody voice.
    const i=x.layers.findIndex((l,j)=>j<x.count&&melody(x,j)),list=cycle(x).filter(h=>h.i===i).map(h=>h.beat)
    const turn=cycleBeats(x)/turns(x,i),gaps=list.slice(1,4).map((b,j)=>+((b-list[j])/turn).toFixed(6))
    assert.deepEqual(gaps.slice(0,2).sort(),[+(1/3).toFixed(6),+(2/3).toFixed(6)].sort(),x.name)
  }
  // A wider bell lilts more; 0° is the centre (Play point).
  const s={...recallDiscovery(69739,55,5),view:'Pendulums'}
  assert.deepEqual(onsets({...s,trigger:'View',figure:{bell:0}}),onsets({...s,trigger:'Top'}))
  const x={...s,trigger:'View',figure:{bell:60}},i=x.layers.findIndex((l,j)=>j<x.count&&melody(x,j))
  assert.deepEqual([...new Set(cycle(x).filter(h=>h.i===i).map(h=>within(x,h)))].sort(),[+(1/6).toFixed(6),+(1/3).toFixed(6)])
})

test('Bow grows from the fastest to the slowest voice of each group, by speed and never by lane',()=>{
  for(const s of [recallDiscovery(76,55,5),discoveryV5(394,55,look('Strings')),preset('Long Arc')]){
    const x={...s,view:'Strings',trigger:'View'},ranks=new Map()
    for(let i=0;i<x.count;i++)if(melody(x,i))ranks.set(i,speedRank(x,i))
    assert.ok([...ranks.values()].includes(0)&&[...ranks.values()].includes(1),x.name+': each group runs from rank 0 to rank 1')
    for(const h of cycle(x)){
      const m=melody(x,h.i)?ranks.get(h.i)*figureDefaults.bow/360:0,want=[m,.5-m].map(v=>+v.toFixed(6))
      assert.ok(want.includes(within(x,h)),x.name+' voice '+h.i+' (rank '+ranks.get(h.i)+') struck at '+within(x,h))
    }
    // Within a group, faster voices never lilt more than slower ones.
    const group=i=>x.cleanLadder&&x.ladderGroups?.length?laneGroup(x.ladderGroups,i).group:0
    for(const [i,r] of ranks)for(const [j,q] of ranks)if(group(i)===group(j)&&turns(x,i)>turns(x,j))assert.ok(r<=q,x.name+' voices '+i+' and '+j)
    // Pitch layout and sweep order are drawing and pitch only.
    const base=onsets(x)
    for(const pitchLayout of ['High inside','Voice order'])assert.deepEqual(onsets({...x,pitchLayout}),base,x.name+' '+pitchLayout)
    assert.deepEqual(onsets({...x,sweepOrder:x.sweepOrder==='Falling'?'Rising':'Falling'}),base,x.name+' sweep order')
  }
  // Ladder groups count their hidden lanes, so a lower count (Density) keeps
  // the strikes of the voices still shown. Without a ladder the shown voices
  // are the group, as for pitch (sweepRank): a lower count re-ranks them.
  const v5={...discoveryV5(394,55,look('Strings')),trigger:'View'},fewer={...v5,count:v5.count-1}
  const shown=list=>list.filter(([i])=>i<fewer.count)
  assert.deepEqual(onsets(fewer),shown(onsets(v5)))
  const plain={...preset('Celestial Clockwork'),view:'Strings',trigger:'View'}
  assert.ok(!plain.ladderGroups)
  // Its top voice is the fastest: hiding it makes the next one rank 0.
  const top=plain.count-1
  assert.ok(turns(plain,top)>turns(plain,top-1)&&speedRank(plain,top-1)>0)
  assert.equal(speedRank({...plain,count:top},top-1),0)
})

test('View rhythm keeps the density of Play point, returns exactly every cycle and plays as Play point on views without a figure',()=>{
  const listed=(list,shift)=>list.map(h=>[h.i,+(h.beat-shift).toFixed(5)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
  for(const [name,s] of voiceScenes)for(const view of views){
    const top={...s,view,trigger:'Top'},own={...s,view,trigger:'View'}
    // Step patterns (rests) advance per turn and may take several cycles to
    // come round, so density and return are read without them; the pins
    // above hold them.
    const plain={...own,layers:own.layers.map(({steps:_,...l})=>l)},c=cycleBeats(s)
    assert.equal(cycle(plain).length,cycle({...plain,trigger:'Top'}).length,name+' '+view+': same strikes a cycle as Play point')
    // Whole turns a cycle: every strike comes back one cycle later.
    assert.deepEqual(listed(cycle(plain,2),c),listed(cycle(plain),0),name+' '+view+': the next cycle repeats exactly')
    if(view!=='Pendulums'&&view!=='Strings')assert.deepEqual(onsets(own),onsets(top),name+' '+view)
  }
  // Repeating groups ignore the trigger.
  const sixfold=preset('Sixfold')
  for(const view of views)assert.deepEqual(onsets({...sixfold,view,trigger:'View',figure:{bell:60,bow:20}}),onsets(sixfold))
})

test('View rhythm plays the same strikes as Custom points placed at the figure',()=>{
  const s=recallDiscovery(69739,55,5)
  for(const view of ['Pendulums','Strings']){
    const own={...s,view,trigger:'View'}
    const layers=s.layers.map((l,i)=>({...l,markers:[melody(s,i)?(view==='Pendulums'?figureDefaults.bell:speedRank(own,i)*figureDefaults.bow)/3.6:0]}))
    assert.deepEqual(onsets(own),onsets({...s,view,trigger:'Custom',layers}),view)
  }
})

test('View rhythm keeps the calm bar on Long Arc, Low Tide and Discovery v5 scenes',()=>{
  const scenes=[['Long Arc',preset('Long Arc')],['Low Tide',preset('Low Tide')],['v5/69739',recallDiscovery(69739,55,5)]]
  for(let k=1;k<=12;k++)for(const view of ['Pendulums','Strings'])scenes.push(['v5/'+197*k+' '+view,discoveryV5(197*k,55,look(view))])
  for(const [name,s] of scenes)for(const view of ['Pendulums','Strings']){
    const r=analyze({...s,view,trigger:'View'})
    assert.equal(r.score,100,name+' on '+view+': '+r.checks.filter(c=>!c.pass).map(c=>c.id).join(', '))
  }
  // A scene composed for Orbits plays twice as many strikes on a swinging
  // view under any trigger. The views plan measured 96–98 there.
  const orbits=recallDiscovery(76,55,5)
  assert.equal(orbits.view??'Orbits','Orbits')
  for(const view of ['Pendulums','Strings']){
    const r=analyze({...orbits,view,trigger:'View'}),top=analyze({...orbits,view,trigger:'Top'})
    assert.ok(r.score>=96&&r.score>=top.score-3,'v5/76 on '+view+': '+r.score+' (Play point '+top.score+')')
    assert.ok(r.checks.filter(c=>!c.pass).every(c=>['perSecondMean','betweenP95'].includes(c.id)),'v5/76 on '+view+': only density checks may miss')
  }
})

test('the figure field is optional and checked on import, and other triggers ignore it',()=>{
  const s=recallDiscovery(69739,55,5)
  assert.equal(validateScore({...s,trigger:'View',figure:{bell:45,bow:10}}).trigger,'View')
  assert.equal(validateScore({...s,trigger:'View'}).figure,undefined)
  for(const figure of [{bell:90},{bow:-1},{tilt:100},{ratio:3},[30],{bell:'30'}])
    assert.throws(()=>validateScore({...s,trigger:'View',figure}),JSON.stringify(figure))
  for(const trigger of ['Top','Geometry','Custom'])
    assert.deepEqual(onsets({...s,trigger,figure:{bell:70,bow:70}}),onsets({...s,trigger}),trigger)
  // A discovery number alone cannot carry View rhythm: its link is marked inexact.
  assert.equal(linkFor({...s,trigger:'View'}).exact,false)
})
