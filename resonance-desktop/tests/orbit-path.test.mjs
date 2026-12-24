// Orbit path (Visuals): Individual voices on Orbits travel a square, a rectangle or a cross. A look only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,palettes,longArc,withVoices} from '../src/engine/score.ts'
import {straightPaths} from '../src/engine/ensemble.ts'
import {crossings,cycleBeats,phase} from '../src/engine/rhythm.ts'
import {duplicateArt,artOrigin} from '../src/engine/art.ts'
import {validateScore} from '../src/engine/library.ts'
import {lookOf,validLook,applyLook} from '../src/engine/kits.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {recallRandom} from '../src/engine/randomize.ts'
import {richer} from '../src/engine/richer.ts'
import {motionPose,lensFit,Lens} from '../src/visualizers/lens.ts'
import {pale,trackPoint,trackSize} from '../src/visualizers/lanes.ts'
import {still} from './layout-helpers.mjs'

const water=presets.find(p=>p.name==='Still Water')
const four={...water,...withVoices(water,4),view:'Orbits',motion:undefined,backdrop:undefined,chaos:0}
const bassed={...four,layers:four.layers.map((l,i)=>i?l:{...l,role:'Bass'})}
const triggers={
  'Play point':{},'Custom points':{trigger:'Custom',markers:[12.5,40,75]},'Moving points':{trigger:'Custom',markers:[0,33],sweep:1},
  'Follow geometry':{trigger:'Geometry'},'Gate tilt':{trigger:'View',figure:{tilt:45}},'Orbit flattening':{ellipse:35}}
// Every diamond: its centre and ink.
function diamonds(calls){
  const out=[]
  calls.forEach((c,j)=>{
    if(c.key!=='moveTo'||calls[j+4]?.key!=='closePath')return
    const [x,y]=c.args,r=calls[j+1].args[0]-x
    if(Math.abs(calls[j+1].args[1]-y-r)<1e-9)out.push({x,y:y+r,ink:c.stroke})
  })
  return out
}
test('Orbit path: every strike is drawn at its marked place, on the path, under every trigger',()=>{
  for(const base of [four,bassed])for(const [name,rhythm] of Object.entries(triggers))for(const path of straightPaths){
    const s={...base,...rhythm,orbitPath:path},pal=palettes[s.palette],where=[path,name,base===bassed&&'bass'].join(' ')
    const hits=crossings(s,1,cycleBeats(s)*2).slice(0,14),R=800*.436,shut=1-(s.ellipse??0)/100
    assert.ok(hits.length>5,where)
    for(const h of hits){
      const bass=base===bassed&&!h.i,ink=bass?pale(pal[0]):pal[h.i],calls=still(s,h.beat)
      const bodies=calls.filter(c=>c.key==='arc').map(c=>c.args),marks=diamonds(calls).filter(d=>d.ink===ink)
      // The bass lane is drawn half a turn round, so its marks are written upside down.
      const at=marks.map(d=>bass?{x:-d.x,y:-d.y}:d).find(d=>bodies.some(([x,y])=>Math.hypot(x-d.x,y-d.y)<.01))
      assert.ok(at,where+' voice '+h.i+' at '+h.beat)
      // On the outline: some size of it, at this share of the way round.
      const [x,y]=trackPoint({path,cx:0,cy:0,r:1,ry:shut},phase(s,h.i,h.beat)+(bass?.5:0)),size=Math.hypot(at.x,at.y)/Math.hypot(x,y)
      assert.ok(Math.abs(at.x-size*x)<.02&&Math.abs(at.y-size*y)<.02&&size<R+.01,where)
    }
  }
})
test('Orbit path: voices that meet at one angle stand on one ray from the centre',()=>{
  for(const path of straightPaths)for(let j=0;j<40;j++){
    const angle=r=>{const [x,y]=trackPoint({path,cx:0,cy:0,r,ry:r*.7},j/40);return Math.atan2(y,x)}
    assert.ok(Math.abs(angle(90)-angle(300))<1e-9)
  }
})
test('Orbit path changes the drawing alone: strikes are the same, and without it circles are drawn',()=>{
  for(const [name,rhythm] of [...Object.entries(triggers),['Path intersections',{trigger:'Intersection'}],['Angular coincidence',{trigger:'Angle'}]]){
    const s={...bassed,...rhythm},end=cycleBeats(s)/2
    for(const orbitPath of straightPaths)assert.deepEqual(crossings({...s,orbitPath},0,end),crossings(s,0,end),name)
  }
  // The stage's middle is 0, 0 to the orbits alone.
  const ellipses=s=>still(s,3).filter(c=>c.key==='ellipse'&&!c.args[0]).length
  assert.ok(ellipses(four)>four.count);assert.equal(ellipses({...four,orbitPath:'Square'}),0)
  // Where it cannot apply, a stored path changes nothing: circles set Path intersections' timing, and other views have paths of their own.
  for(const patch of [{trigger:'Intersection'},{view:'Pendulums'},{view:'Moiré'},{view:'Orrery'},{view:'Epicycles'}])
    assert.equal(JSON.stringify(still({...four,...patch,orbitPath:'Cross'},3)),JSON.stringify(still({...four,...patch},3)),JSON.stringify(patch))
})
test('Orbit path stays on the stage, also as Motion turns it',()=>{
  for(const [w,h] of [[1400,700],[812,612],[390,600]])for(const path of straightPaths){
    const R=Math.min(w,h)*.436,r=R*trackSize(path,w,R),edge=Array.from({length:120},(_,j)=>trackPoint({path,cx:0,cy:0,r,ry:r},j/120))
    assert.ok(edge.every(([x,y])=>Math.abs(x)<w*.45&&Math.abs(y)<h*.45),path)
    for(const kind of ['Sway','Turn','Tumble'])for(const amount of [30,70]){
      const s={...four,orbitPath:path,motion:{kind,amount,speed:40}}
      for(let lap=0;lap<1000;lap+=20){
        const pose=motionPose(s,{exact:true,period:1000,lap},lap),lens=new Lens({},R,pose,true,lensFit(s,pose,w,h))
        for(const [x,y] of edge){const v=lens.point(x,y);assert.ok(Math.abs(v[0])<=w/2&&Math.abs(v[1])<=h/2,[path,kind,amount,w,lap].join(' '))}
      }
    }
  }
})
test('Orbit path is saved, validated, shared, kept in a look and by Richer, and is a shape’s own',()=>{
  const scene={...water,view:'Orbits',orbitPath:'Cross'}
  assert.equal(validateScore(structuredClone(scene)).orbitPath,'Cross')
  for(const bad of ['Circle','Star',1,null])assert.throws(()=>validateScore({...water,orbitPath:bad}))
  assert.equal(unpackScene(packScene(scene),55).orbitPath,'Cross')
  const kit=lookOf(scene)
  assert.ok(validLook(kit)&&!validLook({...kit,fields:{orbitPath:'Circle'}}))
  assert.equal(applyLook(longArc,kit).orbitPath,'Cross')
  assert.equal('orbitPath' in applyLook(scene,lookOf(water)),false)
  assert.equal(recallDiscovery(133,55,8,{look:kit}).orbitPath,'Cross')
  assert.equal({...scene,...richer(scene).patch}.orbitPath,'Cross')
  const shape=duplicateArt(scene,artOrigin)
  assert.equal(validateScore({...scene,orbitPath:undefined,stack:[artOrigin,shape]}).stack[1].content.orbitPath,'Cross')
})
test('Orbit path is chosen by hand: no built-in scene, Shuffle or Randomize number has one',()=>{
  assert.ok(presets.every(p=>!p.orbitPath))
  for(let seed=0;seed<60;seed++)for(const s of [recallDiscovery(seed*389,55),recallRandom(seed*389,55)])
    assert.ok(!JSON.stringify(s).includes('orbitPath'))
})
