// Points per turn and Rotate points (Strike points, rhythm.ts withPoints and
// rotatePoints): plain presets over Custom points. n points a turn give n
// strikes a turn (a swing passes a point twice unless it is an end), every
// voice still completes whole turns, so the scene returns exactly, and the
// diamonds sit where the strikes sound in every view.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeScore,presets,longArc} from '../src/engine/score.ts'
import {crossings,cycleBeats,phase,withPoints,rotatePoints,pointLayout,pointsNow,evenPoints,strikeRate,turns} from '../src/engine/rhythm.ts'
import {analyze} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {voiceLanes,spokeLanes,laneLocal} from '../src/visualizers/lanes.ts'

const views=['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade','Spokes']
const apply=(s,patch)=>({...s,...patch})
function pair(view){
  const s={...makeScore('Points'),count:2,bpm:60,seconds:24,view}
  s.layers[0].turns=2;s.layers[1].turns=3
  return s
}
// The same strikes, whatever order simultaneous strikes are listed in.
const strikes=list=>list.map(h=>[h.i,h.k,Math.round(h.beat*1e7)/1e7]).sort((a,b)=>a[2]-b[2]||a[0]-b[0]||a[1]-b[1])

test('points per turn: n points strike n times a turn; a swing passes its centre twice and its ends once',()=>{
  // Strikes a turn for One to Four points at the presets' own rotation.
  const expected={Orbits:[1,2,3,4],Ripples:[1,2,3,4],Lissajous:[1,2,3,4],Cascade:[1,2,3,4],Spokes:[1,2,3,4],
    // One point is the centre (both passes); both sides are the two ends (90°); three
    // points are the centre and two mirrored places (each passed twice); four add both ends.
    Pendulums:[2,2,6,4],Strings:[2,2,6,4]}
  for(const view of views){
    const s=pair(view)
    const got=[1,2,3,4].map(n=>crossings(apply(s,withPoints(s,n)),0,24).length/5)
    assert.deepEqual(got,expected[view],view)
    for(const n of [1,2,3,4])assert.equal(pointLayout(apply(s,withPoints(s,n))).count,n,view+' '+n)
  }
  assert.deepEqual(withPoints(pair('Pendulums'),2).markers,[25,75])
  assert.deepEqual(withPoints(pair('Lissajous'),2).markers,[0,50])
  assert.deepEqual(evenPoints(3,0),[0,33.333333,66.666667])
  // Turned a quarter, one pendulum point is the right end: one strike a turn.
  const s=pair('Pendulums')
  assert.equal(crossings(apply(s,rotatePoints(s,90)),0,24).length,5)
})

test('one point at 0° is Play point: the same strikes in every view, and choosing it again restores Play point',()=>{
  for(const p of presets.filter(p=>!p.ensemble&&!(p.stack?.length>1)))for(const view of views)for(const extra of [{},{grid:.25,swing:20}]){
    const top={...p,view,trigger:'Top',sweep:0,...extra}
    const custom={...top,trigger:'Custom',markers:[0],layers:p.layers.map(l=>({...l,markers:undefined}))}
    const B=Math.min(cycleBeats(top),400)
    assert.deepEqual(strikes(crossings(custom,0,B)),strikes(crossings(top,0,B)),p.name+' '+view)
  }
  const arc={...longArc}
  assert.deepEqual(pointLayout(arc),{count:1,degrees:0})
  const two=apply(arc,withPoints(arc,2))
  assert.deepEqual([two.trigger,two.markers],['Custom',[0,50]])
  const back=apply(two,withPoints(two,1))
  assert.equal(back.trigger,'Top')
  const B=cycleBeats(arc)
  assert.deepEqual(strikes(crossings(back,0,2*B)),strikes(crossings(arc,0,2*B)))
  // Rotating back to 0° is Play point again too.
  assert.equal(rotatePoints(apply(arc,rotatePoints(arc,120)),0).trigger,'Top')
  // With Point motion the single point keeps moving, so it stays Custom.
  assert.equal(withPoints({...arc,trigger:'Custom',markers:[50],sweep:2},1).trigger,'Custom')
})

test('rotate points turns every point and voice override, reads back, loads from a backup and the scene still returns exactly',()=>{
  const arc=apply(longArc,withPoints(longArc,2))
  const turned=apply(arc,rotatePoints(arc,37))
  assert.deepEqual(pointLayout(turned),{count:2,degrees:37})
  assert.deepEqual(turned.markers.map(v=>Math.round(v*3.6)),[37,217])
  const late=apply(arc,rotatePoints(arc,359))
  assert.ok(late.markers[0]>99&&late.markers[0]<100)
  assert.doesNotThrow(()=>validateScore(late))
  assert.throws(()=>validateScore({...late,markers:[100]}))
  // Voice overrides turn with the shared points.
  const own={...turned,layers:turned.layers.map((l,i)=>i===3?{...l,markers:[10]}:l)}
  assert.equal(pointLayout(own).count,null)
  const moved=apply(own,rotatePoints(own,47))
  assert.ok(Math.abs(moved.layers[3].markers[0]-(10+10/3.6))<1e-5)
  // Choosing a count again clears voice overrides.
  assert.ok(apply(own,withPoints(own,2)).layers.every(l=>!l.markers))
  // Whole turns: two strikes a turn for every voice, and the second cycle repeats in the third.
  const B=cycleBeats(turned),second=crossings(turned,B,2*B),third=crossings(turned,2*B,3*B)
  const total=Array.from({length:turned.count},(_,i)=>turns(turned,i)).reduce((a,b)=>a+b,0)
  assert.equal(second.length,2*total)
  // (turn numbers k run on; the strikes repeat beat for beat)
  assert.deepEqual(strikes(third).map(([i,,b])=>[i,b]),strikes(second.map(h=>({...h,beat:h.beat+B}))).map(([i,,b])=>[i,b]))
  // Geometry targets are the starting points for a turn.
  const geo={...pair('Lissajous'),trigger:'Geometry'}
  assert.deepEqual(pointsNow(geo),[0,25,50,75])
  assert.deepEqual(apply(geo,rotatePoints(geo,90)).markers,[25,50,75,0])
  // A rotation starts where Follow geometry's targets sit: at their own angle nothing moves, and a nudge moves each by as much.
  const swing={...pair('Pendulums'),trigger:'Geometry'}
  for(const s of [presets.find(p=>p.name==='First Rain'),swing]){
    const {degrees}=pointLayout(s),now=pointsNow(s)
    assert.ok(degrees>0,s.name)
    const same=apply(s,rotatePoints(s,degrees)),B=Math.min(cycleBeats(s),400)
    assert.deepEqual(strikes(crossings(same,0,B)),strikes(crossings(s,0,B)),s.name)
    const nudged=apply(s,rotatePoints(s,degrees+4))
    assert.deepEqual(nudged.markers.map(v=>Math.round(v*1e4)),now.map(v=>Math.round((v+4/3.6)*1e4)),s.name)
  }
  // Voice overrides left from an earlier Custom choice do not wake unturned.
  const stale={...geo,layers:geo.layers.map((l,i)=>i?l:{...l,markers:[40]})}
  assert.ok(apply(stale,rotatePoints(stale,30)).layers.every(l=>!l.markers))
})

test('Long Arc: each preset meets the calm bar, and the strike rate is exact',()=>{
  const B=cycleBeats(longArc),seconds=3600
  assert.equal(B*60/longArc.bpm,seconds)
  const total=Array.from({length:longArc.count},(_,i)=>turns(longArc,i)).reduce((a,b)=>a+b,0)
  assert.equal(total,555)
  for(const n of [1,2,3,4]){
    const s=apply(longArc,withPoints(longArc,n))
    assert.ok(Math.abs(strikeRate(s)-n*total/seconds)<1e-9,'rate '+n)
    const misses=analyze(s).checks.filter(c=>!c.pass).map(c=>c.id+' '+c.value)
    assert.deepEqual(misses,[],n+' points')
  }
  const left=apply(longArc,rotatePoints(longArc,180))
  assert.deepEqual(analyze(left).checks.filter(c=>!c.pass).map(c=>c.id),[])
})

// The renderer draws a voice and its diamonds at laneLocal(view, lane, phase).
function lanesOf(s,view){return view==='Spokes'?spokeLanes(s,1200,800,300):voiceLanes(s,view,1200,800,300)}
test('drawn points sit where they sound in every view',()=>{
  for(const view of views){
    const base={...longArc,view}
    const s=apply(base,rotatePoints(apply(base,withPoints(base,3)),30))
    const lanes=lanesOf(s,view),B=cycleBeats(s)
    const list=crossings(s,B,B+120)
    assert.ok(list.length>100,view+' '+list.length)
    for(const h of list){
      const at=laneLocal(view,lanes[h.i],phase(s,h.i,h.beat),1200,800,300)
      const near=s.markers.some(m=>{const [x,y]=laneLocal(view,lanes[h.i],m/100,1200,800,300);return Math.hypot(x-at[0],y-at[1])<1e-6})
      assert.ok(near,view+' voice '+h.i+' at '+h.beat)
    }
  }
})

test('Long Arc: rotated to 180° the point sits left of centre on every melody figure, and both sides keep one on each side',()=>{
  const left=apply(longArc,rotatePoints(longArc,180))
  assert.deepEqual(left.markers,[50])
  const lanes=voiceLanes(left,'Lissajous',1200,800,300),B=cycleBeats(left)
  const melody=[...Array(left.count).keys()].filter(i=>left.layers[i].role!=='Bass')
  for(const i of melody)assert.ok(laneLocal('Lissajous',lanes[i],.5,1200,800,300)[0]<=1e-9,'voice '+i)
  // Its strikes happen there: half way round each turn.
  for(const h of crossings(left,B,2*B))assert.ok(Math.abs(phase(left,h.i,h.beat)%1-.5)<1e-6)
  const both=apply(longArc,withPoints(longArc,2))
  for(const i of melody){
    const xs=both.markers.map(m=>laneLocal('Lissajous',lanes[i],m/100,1200,800,300)[0])
    assert.ok(Math.min(...xs)<=1e-9&&Math.max(...xs)>=-1e-9,'voice '+i)
  }
})
