// Farey (an Individual-voices view, docs/compositions/farey.md): the rim is one cycle, each strike a
// fraction p/q of it under its Ford circle, and Voices per fraction (View rhythm) shares the fractions
// out. The view never moves a strike; the figure only chooses which of Play point's strikes sound.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns,sharesTurn,heardMeeting,returnLead} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {readLink,sceneOf,shareInfo} from '../src/engine/share.ts'
import {analyze} from '../src/engine/musicality.ts'
import {geometries,everyView} from '../src/engine/kits.ts'
import {makeViews} from '../src/engine/create.ts'
import {lanePoint} from '../src/visualizers/lanes.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {fareyBeads,fareyTouch,fareyLens,fareyPoint,fareyLanes,fareyRim,drawFarey,fareyDrawn} from '../src/visualizers/farey.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const mediant=presets.find(p=>p.name==='Mediant')
const farey=(s,share)=>({...s,view:'Farey',trigger:share?'View':'Top',figure:share?{share}:undefined})
const melodic=(s,i)=>!['Bass','Drum'].includes(s.layers[i].role)
const gcd=(a,b)=>b?gcd(b,a%b):a
const phi=n=>Array.from({length:n},(_,k)=>k+1).filter(k=>gcd(k,n)===1).length
const scenes=[mediant,longArc,recallDiscovery(76,55,5),recallDiscovery(69739,55,5),presets.find(p=>p.name==='The Great Convergence')]

test('Farey strikes exactly as Orbits and Plate do under every Note trigger, and without Voices per fraction',()=>{
  for(const [name,s] of plateKeys())assert.deepEqual(fingerprint(onsets({...s,view:'Farey'})),golden[name],name)
  for(const s of scenes)assert.deepEqual(onsets({...farey(s,1),figure:{tilt:45,knot:3}}),onsets(farey(s)),s.name)
})

test('Voices per fraction only thins Play point: through Glide, quantize, swing and offsets, and no voice falls silent',()=>{
  const key=x=>x.i+':'+x.k+':'+x.beat.toFixed(9)
  for(const base of scenes)for(const patch of [{},{grid:.5},{swing:30}]){
    const s={...base,...patch,layers:base.layers.map(({steps:_,...l})=>l)},C=cycleBeats(s)
    const all=crossings(farey(s),0,2*C),plain=new Set(all.map(key)),counts=[]
    for(const share of [1,2,3]){
      const some=crossings(farey(s,share),0,2*C),bass=x=>!melodic(s,x.i)
      assert.ok(some.every(x=>plain.has(key(x))),s.name+' moves no strike')
      assert.deepEqual(some.filter(bass).map(key),all.filter(bass).map(key),s.name+' bass')
      for(let i=0;i<s.count;i++)if(all.some(x=>x.i===i))assert.ok(some.some(x=>x.i===i),s.name+' voice '+i)
      counts.push(some.length)
      // At 1, with nothing moved, only doubles go: where a strike is dropped, a slower voice strikes.
      if(share===1&&!s.settle&&!s.grid&&!s.swing){
        const at=new Map(),kept=new Set(some.map(key))
        for(const x of all)if(melodic(s,x.i)){const b=x.beat.toFixed(6);at.set(b,[...at.get(b)??[],x])}
        for(const x of all)if(!kept.has(key(x)))assert.ok(at.get(x.beat.toFixed(6)).some(y=>turns(s,y.i)<turns(s,x.i)),s.name+' '+key(x))
      }
    }
    assert.ok(counts[0]<all.length&&counts[0]<=counts[1]&&counts[1]<=counts[2],s.name+' '+counts)
  }
  // Muting the voice that owns a fraction silences it: the others keep their own.
  const hush={...mediant,layers:mediant.layers.map((l,i)=>i===13?{...l,mute:true}:l)}
  for(let k=0;k<13;k++)assert.equal(sharesTurn(hush,2,k),sharesTurn(mediant,2,k))
  // A free-running voice meets no one exactly, so it plays every turn.
  assert.ok(sharesTurn({...mediant,layers:mediant.layers.map((l,i)=>i===3?{...l,drift:5}:l)},3,6)&&!sharesTurn(mediant,3,6))
})

test('Mediant sounds each fraction once: voice n plays φ(n) times, in the order of the Farey sequence, and reads the same backwards',()=>{
  const C=cycleBeats(mediant),tune=crossings(mediant,0,C).filter(x=>melodic(mediant,x.i))
  assert.equal(new Set(tune.map(x=>x.beat.toFixed(6))).size,tune.length)
  // Voice 2 also has the reunion: no voice turns once.
  for(let i=2;i<mediant.count;i++){const n=turns(mediant,i);assert.equal(tune.filter(x=>x.i===i).length,phi(n)+(n===2?1:0),'voice on '+n)}
  const beads=fareyBeads(mediant).slice().sort((a,b)=>a.x-b.x)
  assert.equal(beads.length,Array.from({length:13},(_,n)=>phi(n+1)).reduce((a,x)=>a+x,0))
  tune.forEach((x,j)=>{
    assert.ok(Math.abs(x.beat/C-beads[j].x)<1e-9)
    // Each strike's circle touches the last one's.
    assert.ok(fareyTouch(beads[j],beads[(j+1)%beads.length]))
    if(j)assert.equal(x.i,tune[tune.length-j].i)
  })
  // The readouts count to a strike.
  assert.equal(returnLead(mediant),0)
  for(let b=1;b<C-1;){const m=heardMeeting(mediant,b);if(!m)break;assert.ok(crossings(mediant,m.beat-1e-6,m.beat+1e-6).length);b=m.beat+1e-6}
})

test('circles: as many voices as a fraction divides, touching where |ps − qr| = 1, never overlapping, and each voice touches the rim at its fraction',()=>{
  for(const x of fareyBeads(mediant))assert.deepEqual(new Set(x.voices),new Set([...Array(mediant.count).keys()].filter(i=>turns(mediant,i)%x.q===0)),x.p+'/'+x.q)
  for(const s of scenes){
    const beads=fareyBeads(s),k=fareyLens(s)
    beads.forEach((x,j)=>beads.slice(0,j).forEach(y=>{
      const d=Math.abs(x.x-y.x),a=1/(2*x.q**2),b=1/(2*y.q**2),gap=Math.hypot(Math.min(d,1-d),a-b)-a-b
      assert.ok(gap>-1e-9,s.name)
      assert.equal(gap<1e-9,fareyTouch(x,y),s.name+' '+[x.p,x.q,y.p,y.q])
    }))
    // The wrap closes opposite the hand, runs clockwise round it and inward from the rim, so it keeps circles apart.
    for(const u of [0,.37]){
      const at=(x,y)=>{const [a,b]=fareyPoint(x,y,u,k,R);return [Math.atan2(a,-b),Math.hypot(a,b)]}
      const [p,q]=[fareyPoint(u+.5-1e-9,.01,u,k,R),fareyPoint(u-.5+1e-9,.01,u,k,R)]
      assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-3)
      for(let j=0;j<40;j++){
        const x=u-.49+j*.0245,turn=(at(x+.001,.02)[0]-at(x,.02)[0]+7)%(2*Math.PI)-(7-2*Math.PI)
        assert.ok(turn>0&&turn<.3,s.name+' '+turn);assert.ok(at(x,.021)[1]<at(x,.02)[1])
      }
    }
    // Long Arc glides in over its first cycle; every scene is in place in the second.
    const C=cycleBeats(s)
    for(const x of crossings(farey(s,1),C,1.3*C).slice(0,60)){
      const [px,py]=lanePoint('Farey',fareyLanes(farey(s),w,h,R,x.beat)[x.i],phase(s,x.i,x.beat),w,h,R)
      const a=2*Math.PI*x.beat/C
      assert.ok(Math.hypot(px-R*fareyRim*Math.sin(a),py+R*fareyRim*Math.cos(a))<1e-3*R,s.name+' voice '+x.i)
    }
  }
})

test('the lens opens where turns are many and rests when the hand goes round in under 30 s',()=>{
  const great=scenes[4]
  assert.equal(fareyLens(mediant),0)
  assert.ok(fareyLens(great)>10&&fareyLens({...great,slowdown:1/32})===0)
})

test('Farey draws within its Detail caps, finite at 88 voices, and lights the circle just struck',()=>{
  const seen=[]
  const ctx=new Proxy({},{get:(t,key)=>key in t?t[key]:(...a)=>{seen.push(...a);return {addColorStop(){}}},set:(t,key,v)=>{t[key]=v;return true}})
  const crowd={...longArc,...withVoices(longArc,88)}
  for(const s of [mediant,crowd,scenes[2]])for(let d=0;d<4;d++){
    const b=1.31*cycleBeats(s),hits=crossings(farey(s,1),Math.max(0,b-8),b).map(x=>({...x,force:1}))
    drawFarey(ctx,s,b,R,['#88aacc'],1,hits,d)
    assert.ok(fareyDrawn.beads>0&&fareyDrawn.beads<=detailCaps.fareyBeads[d])
  }
  assert.ok(seen.every(v=>typeof v!=='number'||Number.isFinite(v)))
  drawFarey(ctx,mediant,.5,R,['#88aacc'],1,crossings(mediant,0,.5).map(x=>({...x,force:1})))
  assert.equal(fareyDrawn.lit,1)
})

test('Farey and Billiards keep their figures side by side: both validate and travel in a link, and each view reads only its own',()=>{
  const both=s=>({...structuredClone(s),figure:{slope:7,share:2}}),carom=presets.find(p=>p.name==='Carom'),C=cycleBeats(mediant)
  for(const s of [mediant,carom]){
    assert.deepEqual(validateScore(both(s)).figure,{slope:7,share:2})
    const at=new URL(shareInfo(both(s),'https://example.com/').url)
    assert.deepEqual(sceneOf(readLink(at.search,at.hash).link,55).figure,{slope:7,share:2})
  }
  assert.deepEqual(onsets(both(mediant)),onsets({...mediant,figure:{share:2}}))
  assert.deepEqual(onsets(both(carom)),onsets({...carom,figure:{slope:7}}))
  assert.ok(crossings(both(mediant),0,C).length<crossings({...mediant,figure:undefined},0,C).length)
})

test('Farey is saved and validated, never drawn by Randomize, Discovery or New scene, and Mediant meets the calm bar',()=>{
  assert.deepEqual(validateScore(structuredClone(mediant)),mediant)
  for(const share of [0,4,1.5,'1'])assert.throws(()=>validateScore({...structuredClone(mediant),figure:{share}}),String(share))
  assert.ok(everyView.includes('Farey')&&!geometries.includes('Farey')&&!makeViews.includes('Farey'))
  assert.equal(analyze(mediant).score,100)
})
