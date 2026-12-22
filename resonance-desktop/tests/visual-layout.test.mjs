// How a Shuffle (Discovery v5) scene is drawn at its start, read from the
// positions the renderer draws (lanePoint for individual voices, patternBody
// and trailPoints for patterns), on the desktop stage and on a phone with and
// without a sheet open. discovery-v5.test.mjs checks the phases in the score;
// this checks that the drawing keeps what they promise. Reasons:
// docs/musicality.md ("Sweep pitch order"), HANDOFF.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {discoveryV5,recallDiscovery} from '../src/engine/discovery.ts'
import {phase,cycleBeats,crossings} from '../src/engine/rhythm.ts'
import {population,pathGate} from '../src/engine/ensemble.ts'
import {note} from '../src/engine/score.ts'
import {voiceLanes,voiceSlots,lanePoint,basePitch,hasCopies} from '../src/visualizers/lanes.ts'
import {ensembleLanes,noteSlots,patternBody,trailPoints} from '../src/visualizers/ensemble.ts'

// Stage canvases: desktop at 1400×900, phone 390×844 with no sheet and with the Feel sheet.
const stages=[[812,612],[390,539],[390,197]]
const round=(x,d=3)=>Math.round(x*10**d)/10**d+0
const seeds=n=>Array.from({length:n},(_,i)=>i*389%100000)
const all=seeds(240).map(seed=>({seed,s:discoveryV5(seed,55)}))
const voiceScenes=all.filter(x=>!x.s.ensemble),patternScenes=all.filter(x=>x.s.ensemble)
// Voices of each ladder group: the bass first, then the melodic bands.
const bandsOf=s=>s.ladderGroups.map((g,k)=>{const from=s.ladderGroups.slice(0,k).reduce((a,x)=>a+x.size,0);return Array.from({length:g.size},(_,x)=>from+x)})
// A drawn point as (where along the swing or round the circle, how far out):
// Orbits by angle round the centre in turns, Pendulums by rod angle in turns
// about the pivot, Strings by height; then radius, rod length or x.
function measure(view,[x,y],R){
  if(view==='Orbits')return [Math.atan2(x,-y)/(2*Math.PI),Math.hypot(x,y)]
  if(view==='Pendulums')return [Math.atan2(x,y+R*.97)/(2*Math.PI),Math.hypot(x,y+R*.97)]
  return [y/R,x]
}
const wrap=x=>round(((x%1)+1.5)%1-.5,6)

test('every generated view is drawn: Orbits, Pendulums, Strings and every path',()=>{
  assert.deepEqual([...new Set(voiceScenes.map(x=>x.s.view))].sort(),['Orbits','Pendulums','Strings'])
  assert.deepEqual([...new Set(patternScenes.map(x=>x.s.ensemble.path))].sort(),['Circle','Pendulum','Petals','Polygon','Star'])
})

test('voice bands start as straight arms, evenly round the centre on Orbits and mirrored on Pendulums and Strings',()=>{
  let mirrored=0,rotated=0
  for(const {seed,s} of voiceScenes)for(const [w,h] of stages){
    const R=Math.min(w,h)*.436,lanes=voiceLanes(s,s.view,w,h,R),[,...bands]=bandsOf(s)
    const where='seed '+seed+' '+s.view+' '+w+'×'+h
    const drawn=bands.map(b=>b.map(i=>measure(s.view,lanePoint(s.view,lanes[i],phase(s,i,0),w,h,R),R)))
    // Each band is one arm: every voice at the same angle (or height on Strings).
    for(const [g,band] of drawn.entries())band.forEach(([a])=>assert.equal(wrap(a-band[0][0]),0,where+' band '+g))
    // Bands that are rotations of each other (the same turns).
    const runs=new Map()
    bands.forEach((b,g)=>{const key=b.map(i=>s.layers[i].turns).join();runs.set(key,[...runs.get(key)??[],g])})
    for(const same of runs.values()){
      const c=same.length
      if(c<2)continue
      const at=same.map(g=>drawn[g][0][0])
      if(s.view==='Orbits'){
        // Evenly round the circle: c arms 1/c of a turn apart.
        rotated++
        const sorted=at.map(a=>((a%1)+1)%1).sort((a,b)=>a-b)
        sorted.forEach((a,j)=>assert.equal(wrap(a-sorted[0]-j/c),0,where+' arms '+sorted.map(x=>round(x))))
      }else{
        // As far to one side of the strike line as to the other, arm for arm.
        mirrored++
        const sorted=at.map(a=>s.view==='Pendulums'?wrap(a):a).sort((a,b)=>a-b)
        sorted.forEach((a,j)=>assert.equal(round(a+sorted[c-1-j],6),0,where+' arms '+sorted.map(x=>round(x))))
      }
    }
  }
  assert.ok(rotated>=60&&mirrored>=60,rotated+' '+mirrored)
})

test('each voice band rises along its arm: low notes inside, high outside',()=>{
  for(const {seed,s} of voiceScenes)for(const [w,h] of stages){
    const R=Math.min(w,h)*.436,lanes=voiceLanes(s,s.view,w,h,R),[,...bands]=bandsOf(s)
    for(const [g,band] of bands.entries()){
      const placed=band.map(i=>({pitch:basePitch(s,i),out:round(measure(s.view,lanePoint(s.view,lanes[i],phase(s,i,0),w,h,R),R)[1],3)}))
        .sort((a,b)=>a.pitch-b.pitch)
      placed.forEach((v,k)=>assert.ok(!k||v.pitch>placed[k-1].pitch&&v.out>placed[k-1].out,
        'seed '+seed+' '+s.view+' '+w+'×'+h+' band '+g+' '+JSON.stringify(placed)))
    }
  }
})

test('patterns start evenly spaced along their path, each phrase rising outward on the strike line',()=>{
  for(const {seed,s} of patternScenes)for(const [w,h] of stages){
    const p=s.ensemble,R=Math.min(w,h)*.436,size=R*(s.camera?s.camera.zoom*.0084:1)
    const lanes=ensembleLanes(p,s.camera,size,noteSlots(s)),lap=cycleBeats(s),n=population(p)
    const where='seed '+seed+' '+p.path+' '+w+'×'+h
    // Every body a whole step of 1/population along the path, no two together.
    const steps=Array.from({length:n},(_,i)=>round(patternBody(p,lanes,i,0,lap).u*n,6))
    steps.forEach(x=>assert.equal(x,Math.round(x),where+' '+steps))
    assert.equal(new Set(steps.map(x=>Math.round(x)%n)).size,n,where)
    // Where each lane meets the strike line, its distance from the centre rises with its pitch.
    const gate=pathGate(p),placed=Array.from({length:p.notes},(_,k)=>{const v=lanes[k](gate);return {pitch:note(s,k,0,0).midi,out:round(Math.hypot(v.x,v.y),3)}})
      .sort((a,b)=>a.pitch-b.pitch)
    placed.forEach((v,k)=>assert.ok(!k||v.out>placed[k-1].out,where+' '+JSON.stringify(placed)))
  }
})

test('pattern trails bend with their path, through the corners of polygons and stars',()=>{
  const away=(q,a,b)=>{
    const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/l)):0
    return Math.hypot(a.x+t*dx-q.x,a.y+t*dy-q.y)
  }
  let cornered=0
  for(const {seed,s} of patternScenes){
    const p=s.ensemble,[w,h]=stages[0],R=Math.min(w,h)*.436,lap=cycleBeats(s),length=.055*s.trail/100
    const lanes=ensembleLanes(p,s.camera,R,noteSlots(s))
    if(p.path==='Polygon'||p.path==='Star')cornered++
    for(const b of [0,lap*.013,lap*.37])for(let i=0;i<population(p);i++){
      const {u,n,along,at}=patternBody(p,lanes,i,b,lap),trail=trailPoints(p,lanes[n],along,u,length)
      assert.deepEqual([round(trail.at(-1).x),round(trail.at(-1).y)],[round(at(u).x),round(at(u).y)])
      // The lane between the trail's ends, finely sampled, never leaves the drawn trail.
      let worst=0
      for(let j=0;j<=64;j++){
        const q=at(u-length*j/64)
        worst=Math.max(worst,Math.min(...trail.slice(1).map((v,k)=>away(q,trail[k],v))))
      }
      assert.ok(round(worst,2)<=.25,'seed '+seed+' '+p.path+' body '+i+' strays '+round(worst,2)+' px')
    }
  }
  assert.ok(cornered>=12,String(cornered))
})

// Copies share rings (Visuals): drawing only. Copies are voice groups with the
// same speeds, voice for voice; with the switch on they share one block of
// lanes, so the k-th voice of each copy sits as far out as the k-th of the others.
const copyRuns=s=>{
  const runs=new Map()
  bandsOf(s).slice(1).forEach(b=>{const key=b.map(i=>s.layers[i].turns).join();runs.set(key,[...runs.get(key)??[],b])})
  return [...runs.values()]
}
const allViews=['Orbits','Pendulums','Strings','Lissajous','Cascade','Ripples']
// How far out a voice's lane sits, read from the lane the renderer draws.
function reach(view,lane,R){
  switch(view){
    case 'Orbits':return lane.r
    case 'Pendulums':return lane.length
    case 'Strings':case 'Cascade':return lane.x
    case 'Lissajous':return lane.scale
    default:return Math.hypot(...lane.pool)
  }
}

test('Copies share rings: copies sit at equal distances on every view but Ripples, still rising inside to outside',()=>{
  // 76 (Orbits): three arms 120° apart; 69739 (Pendulums): two mirrored arms, and one group of its own.
  const named=[[76,'Orbits',[3]],[69739,'Pendulums',[1,2]]]
  for(const [seed,view,sizes] of named){
    const s={...recallDiscovery(seed,55,5),shareRings:true}
    assert.equal(s.view,view)
    assert.deepEqual(copyRuns(s).map(r=>r.length).sort(),sizes.sort(),'seed '+seed)
  }
  let shared=0
  const scenes=[...voiceScenes,...[76,69739].map(seed=>({seed,s:recallDiscovery(seed,55,5)}))]
  for(const {seed,s:plain} of scenes)for(const view of allViews)for(const [w,h] of stages){
    const s={...plain,shareRings:true,view},R=Math.min(w,h)*.436,lanes=voiceLanes(s,view,w,h,R),off=voiceLanes({...s,shareRings:undefined},view,w,h,R)
    const where='seed '+seed+' '+view+' '+w+'×'+h
    for(const run of copyRuns(s)){
      if(run.length<2)continue
      for(let k=0;k<run[0].length;k++){
        const out=run.map(b=>round(reach(view,lanes[b[k]],R),6))
        if(view==='Ripples')assert.equal(new Set(out).size,run.length,where+' pools stay apart '+out)
        else{shared++;assert.equal(new Set(out).size,1,where+' lane '+k+' '+out)}
      }
    }
    if(view==='Ripples')assert.deepEqual(lanes,off,where)
    // Each band still rises along its arm, and the drawn point sits on its lane.
    if(view==='Orbits'||view==='Pendulums'||view==='Strings')for(const band of bandsOf(s).slice(1)){
      const placed=band.map(i=>({pitch:basePitch(s,i),out:round(measure(view,lanePoint(view,lanes[i],phase(s,i,0),w,h,R),R)[1],3)})).sort((a,b)=>a.pitch-b.pitch)
      placed.forEach((v,k)=>assert.ok(!k||v.out>placed[k-1].out,where+' '+JSON.stringify(placed)))
    }
  }
  assert.ok(shared>=500,String(shared))
})

test('Copies share rings off or absent draws exactly as before and never moves a strike',()=>{
  for(const {seed,s} of voiceScenes.slice(0,40))for(const view of allViews){
    const [w,h]=stages[0],R=Math.min(w,h)*.436,base={...s,view}
    const before=voiceLanes(base,view,w,h,R)
    assert.deepEqual(voiceLanes({...base,shareRings:false},view,w,h,R),before,'seed '+seed+' '+view)
    assert.deepEqual(voiceSlots({...base,shareRings:false}),voiceSlots(base))
    // Without copies the switch changes nothing at all.
    if(!hasCopies(base))assert.deepEqual(voiceLanes({...base,shareRings:true},view,w,h,R),before)
    const on={...base,shareRings:true},end=cycleBeats(base)/3
    assert.deepEqual(crossings(on,0,end),crossings(base,0,end),'seed '+seed+' '+view)
    for(let i=0;i<s.count;i++)assert.deepEqual(note(on,i,3,1),note(base,i,3,1))
  }
  // A scene without bass lanes shares through its slots, and keeps them apart on Ripples.
  const plain={...recallDiscovery(76,55,5),view:'Orbits'}
  plain.layers=plain.layers.map(l=>l.role==='Bass'?{...l,role:undefined}:l)
  assert.equal(voiceLanes(plain,'Orbits',812,612,300),null)
  const off=voiceSlots(plain),on=voiceSlots({...plain,shareRings:true})
  assert.equal(new Set(off).size,plain.count)
  assert.equal(new Set(on).size,plain.count-18)
  assert.deepEqual(voiceSlots({...plain,shareRings:true,view:'Ripples'}),off)
})
