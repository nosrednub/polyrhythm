// Points per lap and Rotate points for Repeating groups (ensemble.ts gates and
// gateRotate): every note strikes at each point it passes, at whole divisions
// of its lap, so it still returns once a lap. Absent fields sound as before.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets} from '../src/engine/score.ts'
import {discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {crossings,cycleBeats,strikeRate} from '../src/engine/rhythm.ts'
import {orbitTiming,population,gateCount,gateTurns,pathGate,paths,motions} from '../src/engine/ensemble.ts'
import {analyze,calm} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {outline,ensembleLanes,patternBody,gatePhases} from '../src/visualizers/ensemble.ts'

const round=v=>Math.round(v*1e6)/1e6+0
const sixfold=presets.find(p=>p.name==='Sixfold')
const pattern=s=>s.ensemble?s:s.stack.find(a=>a.content?.ensemble).content
const points=(s,gates,gateRotate)=>({...s,ensemble:{...s.ensemble,...gates>1?{gates}:{},...gateRotate?{gateRotate}:{}}})
const pinned=JSON.parse(readFileSync(new URL('./fixtures/ensemble-gates.json',import.meta.url),'utf8'))
const scenes={Sixfold:sixfold,...Object.fromEntries([21,56,63,252,266].map(n=>['v6 '+n,pattern(discoveryV6(n,55))])),'v6 14184 Halo':pattern(recallDiscovery(14184,6,6))}
const strikes=(s,from,to)=>crossings(s,from,to).map(h=>[h.i,h.k,round(h.beat)])

test('absent points per lap: Sixfold and v6 patterns strike exactly as pinned',()=>{
  for(const [name,s] of Object.entries(scenes)){
    assert.equal(s.ensemble.gates,undefined,name)
    assert.equal(s.ensemble.gateRotate,undefined,name)
    const B=cycleBeats(s)
    assert.deepEqual(strikes(s,0,2*B).slice(0,600),pinned[name],name)
    // One point at 0° written out is the same scene.
    assert.deepEqual(crossings({...s,ensemble:{...s.ensemble,gates:1,gateRotate:0}},0,2*B),crossings(s,0,2*B),name)
  }
})

test('points per lap: each note strikes n times a lap at whole divisions of its lap, its first point unchanged',()=>{
  const B=cycleBeats(sixfold),one=crossings(sixfold,0,4*B),total=population(sixfold.ensemble)
  for(const n of [2,3,4]){
    const s=points(sixfold,n),p=s.ensemble,list=crossings(s,0,4*B)
    assert.equal(gateCount(p),n)
    assert.deepEqual(gateTurns(p),Array.from({length:n},(_,m)=>m/n))
    // The first point strikes exactly where the single strike point did.
    const base=list.filter(h=>orbitTiming(p,h.i,B).first<=h.beat+1e-9&&(h.k-(n-1))%n===0)
    assert.deepEqual(base.map(h=>[h.i,h.beat]),one.map(h=>[h.i,h.beat]).filter(([i,b])=>b>0),n+' points')
    for(let i=0;i<total;i+=7){
      const {period}=orbitTiming(p,i,B),mine=list.filter(h=>h.i===i)
      // k counts the note's strikes, and strikes are period/n apart.
      mine.forEach((h,j)=>{if(j){assert.equal(h.k,mine[j-1].k+1);assert.ok(Math.abs(h.beat-mine[j-1].beat-period/n)<1e-9)}})
    }
    // After the first lap every note strikes n times per lap of its own.
    const late=crossings(s,B,3*B).length,lateOne=crossings(sixfold,B,3*B).length
    assert.ok(Math.abs(late-n*lateOne)<=n*total,n+': '+late+' vs '+lateOne)
  }
})

test('a note strikes the points it passes before its first lap, never at the start',()=>{
  const s=points(sixfold,2),p=s.ensemble,B=cycleBeats(s)
  const early=crossings(s,0,B).filter(h=>h.beat<orbitTiming(p,h.i,B).first-1e-9)
  assert.ok(early.length>0)
  assert.ok(crossings(s,0,B).every(h=>h.beat>0&&h.k>=0))
})

test('the pattern still returns: strikes after 100 laps repeat the second lap exactly',()=>{
  for(const n of [2,3,4])for(const rotate of [0,40]){
    const s=points(sixfold,n,rotate),B=cycleBeats(s)
    // Sorted after rounding: notes that strike together may list in either order.
    const order=list=>list.sort((x,y)=>x[1]-y[1]||x[0]-y[0])
    const a=order(crossings(s,B,2*B).map(h=>[h.i,round(h.beat)]))
    const b=order(crossings(s,101*B,102*B).map(h=>[h.i,round(h.beat-100*B)]))
    assert.deepEqual(b,a,n+' points at '+rotate+'°')
  }
})

test('two points sit at both ends of the pendulum, and points are evenly spaced on every path',()=>{
  const base={...sixfold.ensemble,path:'Pendulum'}
  const [left,right]=gatePhases({...base,gates:2}).map(u=>outline(base,u))
  assert.ok(left[0]<-.9&&right[0]>.9,'ends '+left+' / '+right)
  assert.ok(Math.abs(left[0]+right[0])<1e-12&&Math.abs(left[1]-right[1])<1e-12,'mirrored ends')
  // One point: the left end, as today.
  assert.deepEqual(gatePhases(base),[0])
  // Circle: top, right, bottom, left.
  const circle={...base,path:'Circle',gates:4}
  assert.deepEqual(gatePhases(circle).map(u=>outline(circle,u).map(v=>round(v))),[[0,-1],[1,0],[0,1],[-1,0]])
  // Polygon and Star: a count that divides the corners lands on corners; Every corner strikes each.
  for(const path of ['Polygon','Star']){
    const p={...base,path,sides:6}
    for(const gates of [2,3,6]){
      const corner=j=>outline(p,j/6).map(v=>round(v))
      assert.deepEqual(gatePhases({...p,gates}).map(u=>outline(p,u).map(v=>round(v))),Array.from({length:gates},(_,m)=>corner(m*6/gates)),path+' '+gates)
    }
  }
  // Rotate points moves every point along the path together.
  const turned={...circle,gateRotate:90}
  assert.equal(pathGate(turned),.25)
  assert.deepEqual(gatePhases(turned).map(u=>outline(circle,u).map(v=>round(v))),[[1,0],[0,1],[-1,0],[0,-1]])
})

test('drawn points sit where the notes strike, on every path, direction and rotation',()=>{
  for(const path of paths)for(const motion of motions)for(const [gates,gateRotate] of [[2,0],[3,30],[4,0],[1,120]]){
    const s=points({...sixfold,ensemble:{...sixfold.ensemble,path,motion,sides:5}},gates,gateRotate),p=s.ensemble,B=cycleBeats(s)
    const lanes=ensembleLanes(p,s.camera,300),sets=gatePhases(p).map(u=>lanes.map(l=>l(u)))
    for(const h of crossings(s,B,B+B/3)){
      const body=patternBody(p,lanes,h.i,h.beat,B),at=body.at(body.u)
      const near=Math.min(...sets.map(set=>Math.hypot(set[body.n].x-at.x,set[body.n].y-at.y)))
      assert.ok(near<1e-6,path+' '+motion+' '+gates+'@'+gateRotate+': '+near)
    }
  }
})

test('strike rate grows with the points, and Sixfold with Two points meets the calm bar',()=>{
  const one=strikeRate(sixfold)
  for(const n of [2,3,4])assert.ok(Math.abs(strikeRate(points(sixfold,n))-n*one)<.06*n,n+' points')
  const two=points(sixfold,2)
  assert.deepEqual(analyze(two).checks.filter(c=>!c.pass).map(c=>c.id+' '+c.value),[])
  // Three and four points are livelier than the bar: the panel says so, but allows them.
  assert.ok(strikeRate(points(sixfold,4))>calm.perSecondMean)
})

test('14184: Two points on the Halo pendulum strike at both ends, keep the calm bar and load from a backup',()=>{
  const d=recallDiscovery(14184,6,6),halo=d.stack.findIndex(a=>a.content?.ensemble)
  const s={...d,stack:d.stack.map((a,j)=>j===halo?{...a,content:points(a.content,2)}:a)}
  const content=s.stack[halo].content,p=content.ensemble,B=cycleBeats(content)
  assert.equal(p.path,'Pendulum')
  const lanes=ensembleLanes(p,content.camera,300)
  const sides=new Set(crossings(content,B,2*B).map(h=>{const b=patternBody(p,lanes,h.i,h.beat,B);return Math.sign(Math.round(b.at(b.u).x*1e6))}))
  assert.deepEqual([...sides].sort(),[-1,1])
  assert.deepEqual(analyze(s).checks.filter(c=>!c.pass).map(c=>c.id),[])
  const back=validateScore(JSON.parse(JSON.stringify(s)))
  assert.equal(back.stack[halo].content.ensemble.gates,2)
  assert.throws(()=>validateScore({...sixfold,ensemble:{...sixfold.ensemble,gates:25}}))
  assert.throws(()=>validateScore({...sixfold,ensemble:{...sixfold.ensemble,gateRotate:360}}))
  assert.throws(()=>validateScore({...sixfold,ensemble:{...sixfold.ensemble,gates:1.5}}))
})
