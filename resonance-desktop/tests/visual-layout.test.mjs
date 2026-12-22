// How a Shuffle (Discovery v5) scene is drawn at its start, read from the
// positions the renderer draws (lanePoint for individual voices, patternBody
// and trailPoints for patterns), on the desktop stage and on a phone with and
// without a sheet open. discovery-v5.test.mjs checks the phases in the score;
// this checks that the drawing keeps what they promise. Reasons:
// docs/musicality.md ("Sweep pitch order"), HANDOFF.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {discoveryV5,recallDiscovery} from '../src/engine/discovery.ts'
import {phase,cycleBeats,crossings,rate} from '../src/engine/rhythm.ts'
import {population,pathGate} from '../src/engine/ensemble.ts'
import {note} from '../src/engine/score.ts'
import {voiceLanes,voiceSlots,lanePoint,basePitch,hasCopies,speedMatchesPitch} from '../src/visualizers/lanes.ts'
import {ensembleLanes,noteSlots,patternBody,trailPoints} from '../src/visualizers/ensemble.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'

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
  // Copies that start at the same angle would hide each other: they keep their own lanes.
  for(const seed of [76,69739])for(const view of allViews){
    const s={...recallDiscovery(seed,55,5),view},zeroed={...s,layers:s.layers.map(l=>({...l,phase:0}))}
    assert.deepEqual(voiceLanes({...zeroed,shareRings:true},view,812,612,300),voiceLanes(zeroed,view,812,612,300),seed+' '+view)
    assert.equal(hasCopies(zeroed),false)
    // Shared, no two bodies start on one point.
    if(view==='Orbits'||view==='Pendulums'){
      const on={...s,shareRings:true},lanes=voiceLanes(on,view,812,612,300)
      const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>!lanes[i].bass)
      assert.equal(new Set(melody.map(i=>lanePoint(view,lanes[i],phase(on,i,0),812,612,300).map(x=>round(x,2)).join())).size,melody.length,seed+' '+view)
    }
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

// Speed order (Pitch layout): drawing only. The fastest voice takes the inner
// lane (the shortest rod) and no lane turns faster than the one inside it, so
// the melody draws one pendulum wave whatever its voice groups.
test('Speed order draws one wave: fastest inside, no lane faster than the one inside it, strikes unchanged',async()=>{
  const {presets}=await import('../src/engine/score.ts')
  const {noteSlots}=await import('../src/visualizers/ensemble.ts')
  const named=[76,69739,2671,92138,13207].map(seed=>({seed,s:recallDiscovery(seed,55,5)}))
  const scenes=[...presets.filter(p=>!p.ensemble).map(s=>({seed:s.name,s})),...named,...voiceScenes.slice(0,30)]
  let checked=0
  for(const {seed,s:plain} of scenes)for(const view of allViews.slice(0,5))for(const share of [undefined,true]){
    const s={...plain,view,pitchLayout:'Speed order',shareRings:share},[w,h]=stages[0],R=Math.min(w,h)*.436
    const lanes=voiceLanes(s,view,w,h,R),slots=lanes?null:voiceSlots(s),where=seed+' '+view+' '+share
    const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>!lanes?.[i].bass)
    // Lanes outward, read from what the renderer draws (a lane's slot without bass lanes).
    const out=i=>lanes?round(reach(view,lanes[i],R),6):slots[i]
    const placed=melody.slice().sort((a,b)=>out(a)-out(b))
    placed.forEach((i,k)=>{
      if(!k)return
      const j=placed[k-1]
      assert.ok(rate(s,i)<=rate(s,j),where+' lane '+k+' turns faster than the one inside it')
      if(out(i)===out(j))assert.equal(rate(s,i),rate(s,j),where+' only equal speeds share a lane')
    })
    if(view==='Pendulums')assert.equal(rate(s,placed[0]),Math.max(...melody.map(i=>rate(s,i))),where+' the shortest rod is fastest')
    checked++
  }
  assert.ok(checked>=400,String(checked))
  // Discovery 69739: the doubled upper bands sit inside, side by side, then the slower band.
  const s={...recallDiscovery(69739,55,5),pitchLayout:'Speed order'},lanes=voiceLanes(s,'Pendulums',812,612,300)
  const order=Array.from({length:s.count},(_,i)=>i).filter(i=>!lanes[i].bass).sort((a,b)=>lanes[a].length-lanes[b].length)
  assert.deepEqual(order.map(i=>s.layers[i].turns),[80,80,78,78,76,76,74,74,72,72,70,70,68,68,40,39,38,37,36,35,34])
  // Copies share rings: equal speeds at different angles share a rod; no two bodies start on one point.
  const shared=voiceLanes({...s,shareRings:true},'Pendulums',812,612,300)
  assert.equal(new Set(order.map(i=>shared[i].length)).size,14)
  // (13207's copies are half a turn apart: on Pendulums both would pass the centre together.)
  for(const [seed,view] of [[76,'Orbits'],[76,'Pendulums'],[69739,'Pendulums'],[13207,'Orbits']])for(const zero of [false,true]){
    const base=recallDiscovery(seed,55,5),on={...base,view,pitchLayout:'Speed order',shareRings:true}
    if(zero)on.layers=on.layers.map(l=>({...l,phase:0}))
    const drawn=voiceLanes(on,view,812,612,300),melody=Array.from({length:on.count},(_,i)=>i).filter(i=>!drawn[i].bass)
    assert.equal(new Set(melody.map(i=>lanePoint(view,drawn[i],phase(on,i,0),812,612,300).map(x=>round(x,2)).join())).size,melody.length,seed+' '+view+' '+zero)
  }
  // Timing and pitch never read the layout.
  for(const {seed,s:base} of [...named,...scenes.slice(0,8)]){
    const end=cycleBeats(base)/4,fast={...base,pitchLayout:'Speed order'}
    assert.deepEqual(crossings(fast,0,end),crossings(base,0,end),String(seed))
    for(let i=0;i<base.count;i++)assert.deepEqual(note(fast,i,3,1),note(base,i,3,1))
  }
  // Where the fastest voices are the lowest (Low Tide, and Long Arc band by band) speed order is Low inside;
  // the note says when the two disagree (Tidal Loom's bands, Discovery's faster upper bands).
  for(const name of ['Low Tide','Long Arc']){
    const p=presets.find(p=>p.name===name),R=300
    assert.equal(speedMatchesPitch(p),true,name)
    assert.deepEqual(voiceLanes({...p,pitchLayout:'Speed order'},'Pendulums',812,612,R)??voiceSlots({...p,pitchLayout:'Speed order'}),voiceLanes(p,'Pendulums',812,612,R)??voiceSlots(p),name)
  }
  assert.equal(speedMatchesPitch(presets.find(p=>p.name==='Tidal Loom')),false)
  for(const {seed,s} of named)assert.equal(speedMatchesPitch(s),false,String(seed))
  // Repeating groups share one speed per phrase: Speed order draws as Low inside.
  for(const p of presets.filter(p=>p.ensemble))assert.deepEqual(noteSlots({...p,pitchLayout:'Speed order'}),noteSlots({...p,pitchLayout:'Low inside'}))
})

test('Pitch layout absent or Low inside draws exactly as before Speed order existed',()=>{
  for(const {seed,s} of [...voiceScenes.slice(0,40),...[76,69739].map(seed=>({seed,s:recallDiscovery(seed,55,5)}))])for(const view of allViews)for(const share of [undefined,true]){
    const base={...s,view,shareRings:share},[w,h]=stages[0],R=Math.min(w,h)*.436
    assert.deepEqual(voiceLanes({...base,pitchLayout:'Low inside'},view,w,h,R),voiceLanes({...base,pitchLayout:undefined},view,w,h,R),seed+' '+view)
    assert.deepEqual(voiceSlots({...base,pitchLayout:'Low inside'}),voiceSlots({...base,pitchLayout:undefined}))
  }
})

// Chains (Visuals): one still frame through a recording canvas, as many-voices.test.mjs draws.
function still(s,beat=0){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,stroke:target.strokeStyle,alpha:target.globalAlpha,join:target.lineJoin});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  const canvas={width:1200,height:800,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>beat,recent:[],playing:false,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}
// The calls Chains adds: the frame with it on is the frame without it plus one
// block (the same calls before and after it; the bodies after it only fill).
function added(off,on){
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),call=c=>({key:c.key,args:c.args})
  let a=0
  while(a<off.length&&same(off[a],on[a]))a++
  const extra=on.length-off.length
  assert.ok(same(on.slice(a+extra).map(call),off.slice(a).map(call)),'only one block is added')
  return on.slice(a,a+extra)
}
// Each path of a block: [colour, alpha, points].
function paths(block){
  const out=[]
  for(const c of block){
    if(c.key==='beginPath')out.push({stroke:null,points:[]})
    else if(c.key==='lineTo')out.at(-1).points.push(c.args.map(x=>round(x)))
    else if(c.key==='stroke'){out.at(-1).stroke=c.stroke;out.at(-1).alpha=c.alpha}
  }
  return out
}

test('Chains thread each voice group once, low to high, and change nothing else',async()=>{
  const {palettes,presets}=await import('../src/engine/score.ts')
  const [w,h]=[1200,800],R=Math.min(w,h)*.436,beat=7.3
  for(const seed of [76,69739])for(const view of allViews)for(const share of [undefined,true]){
    const s={...recallDiscovery(seed,55,5),view,shareRings:share},pal=palettes[s.palette],where=seed+' '+view+' '+share
    const off=still(s,beat)
    assert.equal(JSON.stringify(still({...s,chains:false},beat)),JSON.stringify(off),where+' off draws as absent')
    const drawn=paths(added(off,still({...s,chains:true},beat)))
    const lanes=voiceLanes(s,view,w,h,R),[,...bands]=bandsOf(s)
    // One faint line per melody group, in its colour, through its voices from low to high.
    assert.deepEqual(drawn.map(p=>p.stroke),bands.map((_,g)=>pal[(g+1)%pal.length]),where)
    drawn.forEach((p,g)=>{
      assert.ok(p.alpha<=.3,where)
      const order=bands[g].slice().sort((a,b)=>basePitch(s,a)-basePitch(s,b))
      assert.deepEqual(p.points,order.map(i=>lanePoint(view,lanes[i],phase(s,i,beat),w,h,R).map(x=>round(x))),where+' group '+(g+1))
    })
  }
  // Without voice groups the melody is one chain; strikes and notes never move.
  const plain=presets.find(p=>p.name==='Still Water')
  const one=paths(added(still(plain,3),still({...plain,chains:true},3)))
  assert.equal(one.length,1)
  assert.equal(one[0].points.length,plain.count)
  const end=cycleBeats(plain)
  assert.deepEqual(crossings({...plain,chains:true},0,end),crossings(plain,0,end))
})

test('Chains add one short path per voice group at 88 voices',async()=>{
  // Cost is counted, not timed: one path per group, one segment per voice.
  const {withVoices}=await import('../src/engine/score.ts')
  const base=recallDiscovery(76,55,5),s={...base,...withVoices(base,88),view:'Pendulums',shareRings:true}
  const block=added(still(s,2),still({...s,chains:true},2)),drawn=paths(block)
  const melody=s.ladderGroups.slice(1)
  assert.equal(drawn.length,melody.length)
  assert.deepEqual(drawn.map(p=>p.points.length),melody.map(g=>g.size))
  assert.equal(block.filter(c=>c.key==='stroke').length,melody.length)
  assert.ok(block.length<=2*melody.length+86+4,String(block.length))
})
