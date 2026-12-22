import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {presets} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {crossings,phase,targetTurns,sweepRate} from '../src/engine/rhythm.ts'
import {bassWeights,voiceLanes,lanePoint,applyFrame,pale} from '../src/visualizers/lanes.ts'

// Bass lanes only move drawing. These timings were captured before bass
// voices had their own lanes and must never change because of them.
const golden=JSON.parse(readFileSync(new URL('./fixtures/bass-crossings.json',import.meta.url),'utf8'))
const views=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples']
const triggers=['Top','Geometry','Angle','Intersection','Custom']
function bassScenes(){
  const base={
    d60921:recallDiscovery(60921,55,2),
    d102:recallDiscovery(102,55,2),
    d105:recallDiscovery(105,55,2),
    lowTideBass3:(()=>{const s=structuredClone(frozenPreset('Low Tide'));s.layers[3]={...s.layers[3],role:'Bass',bassInterval:-24};return s})(),
    d60921swing:{...recallDiscovery(60921,55,2),grid:.5,swing:30},
    d60921sweep:{...recallDiscovery(60921,55,2),markers:[0,30],sweep:2},
  }
  const scenes=[]
  for(const [name,s] of Object.entries(base))
    for(const view of views)for(const trigger of triggers)
      scenes.push([name+'/'+view+'/'+trigger,{...s,view,trigger}])
  return scenes
}
const timing=s=>[...crossings(s,0,96),...crossings(s,203.25,251.5)]

test('scenes with Bass voices keep bit-identical crossings',()=>{
  const scenes=bassScenes()
  assert.equal(scenes.length,Object.keys(golden).length)
  for(const [name,s] of scenes){
    const list=timing(s)
    assert.deepEqual({count:list.length,sha256:createHash('sha256').update(JSON.stringify(list)).digest('hex')},golden[name],name)
  }
})
test('the Bass role changes pitch and drawing, never timing',()=>{
  for(const [name,s] of bassScenes().filter((_,j)=>j%3===0)){
    const plain={...s,layers:s.layers.map(({role,bassInterval,...l})=>l)}
    assert.deepEqual(timing(plain),timing(s),name)
  }
})
test('scenes without Bass voices keep the original drawing path',()=>{
  for(const p of presets){
    if(p.layers.slice(0,p.count).some(l=>l.role==='Bass'))continue
    assert.equal(bassWeights(p),null,p.name)
    for(const view of views)assert.equal(voiceLanes(p,view,1200,800,349),null,p.name)
  }
})
test('bass weight grows with depth and slowness',()=>{
  const s=recallDiscovery(102,55,2)
  const w=bassWeights(s)
  assert.ok(w[0]>=.35&&w[0]<=1&&w[1]>=.35&&w[1]<=1)
  assert.ok(w.slice(2,s.count).every(v=>v===0))
  const shallow=structuredClone(s)
  shallow.layers[0].bassInterval=0
  assert.ok(bassWeights(shallow)[0]<w[0])
})

// Every strike in a scene with Bass voices, melody included, is drawn exactly on
// one of its lane's target diamonds, so light and sound meet after the transform.
test('every lane in a bass scene draws each strike on its target diamond',()=>{
  const [w,h,R]=[1200,800,349]
  let checked=0
  for(const [name,s] of bassScenes()){
    if(s.trigger==='Angle')continue
    const lanes=voiceLanes(s,s.view,w,h,R)
    for(const hit of crossings(s,0,120)){
      const lane=lanes[hit.i]
      const beat=hit.at??hit.beat
      const [x,y]=lanePoint(s.view,lane,phase(s,hit.i,beat),w,h,R)
      const gap=Math.min(...targetTurns(s,hit.i).map(m=>{
        const [u,v]=lanePoint(s.view,lane,m-sweepRate(s)*beat,w,h,R)
        return Math.hypot(x-u,y-v)
      }))
      assert.ok(gap<1e-6*R,name+' voice '+hit.i+' at beat '+beat+': '+gap)
      checked++
    }
  }
  assert.ok(checked>5000,String(checked))
})
test('bass strikes sit on their own lane, apart from the melody strike line',()=>{
  const [w,h,R]=[1200,800,349]
  for(const seed of [60921,102,105])for(const view of views){
    const s={...recallDiscovery(seed,55,2),view,trigger:'Top'}
    const lanes=voiceLanes(s,view,w,h,R)
    const strike=i=>lanePoint(view,lanes[i],0,w,h,R)
    const melody=lanes.map((_,i)=>i).filter(i=>i<s.count&&!lanes[i].bass)
    for(const i of lanes.map((_,i)=>i).filter(i=>lanes[i].bass)){
      const [x,y]=strike(i)
      const nearest=Math.min(...melody.map(j=>Math.hypot(x-strike(j)[0],y-strike(j)[1])))
      assert.ok(nearest>.1*R,seed+' '+view+' voice '+i+': '+nearest)
    }
  }
  // Orbits: the outer band strikes at the bottom, the melody at the top.
  const s={...recallDiscovery(60921,55,2),view:'Orbits',trigger:'Top'}
  const lanes=voiceLanes(s,'Orbits',w,h,R)
  const [bx,by]=lanePoint('Orbits',lanes[0],0,w,h,R),[mx,my]=lanePoint('Orbits',lanes[1],0,w,h,R)
  assert.ok(Math.abs(bx)<1e-9&&by>.85*R&&my<0)
  assert.ok(Math.min(...lanes.filter(l=>l.bass).map(l=>l.r))>Math.max(...lanes.filter(l=>!l.bass).map(l=>l.r))+.05*R)
  // Pendulums share the pivot; bass strings are longer than every melody string.
  const p=voiceLanes({...s,view:'Pendulums'},'Pendulums',w,h,R)
  assert.ok(p.every(l=>!l.frame))
  assert.ok(Math.min(...p.filter(l=>l.bass).map(l=>l.length))>Math.max(...p.filter(l=>!l.bass).map(l=>l.length)))
})
test('Angle and Intersection keep the geometry their meetings rely on',()=>{
  const s={...recallDiscovery(102,55,2),view:'Orbits'}
  const angle=voiceLanes({...s,trigger:'Angle'},'Orbits',1200,800,349)
  assert.ok(angle.every(l=>!l.frame))
  const meet=voiceLanes({...s,trigger:'Intersection'},'Orbits',1200,800,349)
  assert.ok(meet.every(l=>!l.frame&&Math.abs(l.r-.62*349)<1e-9))
})
test('frames and tints',()=>{
  const [x,y]=applyFrame({x:10,y:-4,angle:Math.PI},[3,5])
  assert.ok(Math.abs(x-7)<1e-12&&Math.abs(y+9)<1e-12)
  assert.deepEqual(applyFrame(undefined,[3,5]),[3,5])
  assert.equal(pale('#000000'),'#8c8c8c')
  assert.equal(pale('#ffffff'),'#ffffff')
})
