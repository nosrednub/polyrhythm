// Orrery (an Individual-voices view): each voice a planet on its own circular orbit, sized by
// Kepler's third law, playing at the top as on Orbits. Lines join pairs of planets at fixed moments
// of the cycle and weave a figure that closes at the full alignment (Venus and Earth at 13:8: a
// five-petal rose and a pentagram of conjunctions). Timing is Orbits' own (the Plate pins in
// fixtures/view-plate.json hold for Orrery too). Venus Rose and Resonant Chain are its pieces
// (docs/compositions/orrery.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {alignClock,crossings,cycleBeats,phase,rate,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,playbackBpm,chordLength} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {lookOf,validLook,geometries,everyView} from '../src/engine/kits.ts'
import {validRandomRhythm} from '../src/engine/randomize.ts'
import {makeViews} from '../src/engine/create.ts'
import {lanePoint,laneOrder,basePitch} from '../src/visualizers/lanes.ts'
import {orreryLineCaps,orreryLanes,keplerSizes,orreryOuter,orreryPairs,orreryPlan,orreryLines,orreryConjunctions,orreryFade,orreryLoop,orreryTogether,drawOrrery} from '../src/visualizers/orrery.ts'
import {plateHits} from '../src/visualizers/plate.ts'
import {motionRound} from '../src/visualizers/lens.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const orrery=s=>({...s,view:'Orrery'})
const venus=presets.find(p=>p.name==='Venus Rose'),chain=presets.find(p=>p.name==='Resonant Chain')
const scenes=()=>[presets[0],longArc,presets.find(p=>p.name==='Tidal Loom'),presets.find(p=>p.name==='Sunflower'),venus,chain,recallDiscovery(76,55,5),recallDiscovery(11,55,6)]
// Venus and Earth alone: two melody voices at 13 and 8 turns.
const pair=orrery({...structuredClone(presets.find(p=>p.name==='Still Water')),count:2})
pair.layers[0].turns=13;pair.layers[1].turns=8
const round=x=>Math.round(x*1e6)/1e6

test('Orrery strikes exactly as Orbits and Plate do under every Note trigger',()=>{
  let n=0
  for(const [name,s] of plateKeys()){
    assert.deepEqual(fingerprint(onsets({...s,view:'Orrery'})),golden[name],name.replace('/Plate/','/Orrery/'))
    n++
  }
  assert.ok(n>=60,String(n))
  const o=presets[0],p=orrery(o)
  for(let i=0;i<o.count;i++)assert.deepEqual(note(p,i,3,1),note(o,i,3,1))
})

test('Orrery lanes: concentric orbits sized by Kepler’s law, the bass inside, low notes inside, struck at the top',()=>{
  // Kepler: an orbit's size grows as its period to the power 2/3; Venus sits at 0.723 of Earth.
  const [v,e]=keplerSizes([13,8])
  assert.ok(Math.abs(v/e-(8/13)**(2/3))<1e-12&&e===1)
  const lanes=orreryLanes(pair,w,h,R)
  assert.ok(Math.abs(lanes[0].r/lanes[1].r-.7234)<1e-3)
  assert.ok(Math.abs(lanes[1].r-R*orreryOuter)<1e-9)
  // Speeds far apart are evened out: the innermost at least 0.15 of the outermost.
  const wide=keplerSizes([1,1000])
  assert.ok(wide[0]>=.15-1e-9&&wide[1]===1)
  for(const base of scenes())for(const pitchLayout of [undefined,'High inside']){
    const s=orrery({...base,pitchLayout:pitchLayout??base.pitchLayout}),lanes=orreryLanes(s,w,h,R),where=s.name+' '+(pitchLayout??'')
    assert.equal(lanes.length,s.count)
    for(const l of lanes){assert.ok(l.cx===0&&l.cy===0&&l.r===l.ry&&!l.frame&&l.r>0&&l.r<=R*orreryOuter+1e-9,where)}
    const bass=lanes.filter(l=>l.bass),tune=lanes.filter(l=>!l.bass)
    assert.ok(bass.every(b=>tune.every(t=>b.r<t.r)),where)
    // The melody in lane order, orbit by orbit outward, never two on one orbit.
    const melody=laneOrder(s,[...lanes.keys()].filter(i=>!lanes[i].bass))
    melody.forEach((i,k)=>assert.ok(!k||lanes[i].r>lanes[melody[k-1]].r,where))
    if(!pitchLayout&&s.pitchLayout!=='High inside'){
      const sorted=melody.map(i=>basePitch(s,i))
      assert.ok(sorted.every((p,k)=>!k||p>=sorted[k-1])||s.cleanLadder,where)
    }
    // Every strike is drawn at the top of its orbit.
    const c=cycleBeats(s)
    for(const x of crossings({...s,trigger:'Top'},c,c*1.1).slice(0,200)){
      const [px,py]=lanePoint('Orrery',lanes[x.i],phase(s,x.i,x.beat),w,h,R)
      assert.ok(Math.abs(px)<1e-6*R&&Math.abs(py+lanes[x.i].r)<1e-6*R,where)
    }
  }
  // The pieces play fastest lowest, so with a few planets every orbit is exactly where Kepler puts it.
  for(const s of [{...venus,layers:[...venus.layers.slice(0,2),venus.layers[8],...venus.layers.slice(12)],count:5,ladderGroups:venus.ladderGroups.map((g,k)=>k===1?{...g,size:1}:g)},{...chain,count:9}]){
    const lanes=orreryLanes(s,w,h,R),tune=[...lanes.keys()].filter(i=>!lanes[i].bass)
    const slowest=Math.min(...tune.map(i=>turns(s,i)))
    for(const i of tune)assert.ok(Math.abs(lanes[i].r-R*orreryOuter*(slowest/turns(s,i))**(2/3))<1e-9,s.name)
  }
})

test('the weave closes at the full alignment: Venus and Earth draw a five-fold rose and a pentagram',()=>{
  const lanes=orreryLanes(pair,w,h,R),{pairs,samples}=orreryPlan(pair,lanes),C=cycleBeats(pair)
  assert.deepEqual(pairs,[[0,1]])
  // The whole figure just before the reunion: every line of the cycle, as end points.
  const at=(i,b)=>{const a=2*Math.PI*phase(pair,i,b);return [lanes[i].r*Math.sin(a),-lanes[i].r*Math.cos(a)]}
  const lines=orreryLines(pair,C*(1-1e-9),pairs,samples)
  assert.equal(lines.length,samples)
  const key=([x,y],[u,v])=>[x,y,u,v].map(n=>Math.round(n*1e3)).join()
  const set=new Set(lines.map(l=>key(at(0,l.beat),at(1,l.beat))))
  // A fifth of a turn round the star maps the rose onto itself.
  const turn=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
  let hit=0
  for(const l of lines){if(set.has(key(turn(at(0,l.beat),2*Math.PI/5),turn(at(1,l.beat),2*Math.PI/5))))hit++}
  assert.equal(hit,lines.length)
  // The next cycle draws the same lines at the same places: the figure closes exactly.
  const next=orreryLines(pair,2*C*(1-1e-9),pairs,samples).filter(l=>l.beat>=C-1e-9)
  assert.equal(next.length,samples)
  for(let k=0;k<samples;k+=37)assert.equal(key(at(0,next[k].beat),at(1,next[k].beat)),key(at(0,lines[k].beat),at(1,lines[k].beat)))
  // Five inferior conjunctions a cycle, three fifths of a turn apart: a pentagram.
  const conj=orreryConjunctions(pair,0,1,0,C-1e-9)
  assert.equal(conj.length,5)
  conj.forEach((x,k)=>assert.ok(Math.abs(((x.angle/(2*Math.PI)-.6*k)%1+1)%1)<1e-9||Math.abs(((x.angle/(2*Math.PI)-.6*k)%1+1)%1-1)<1e-9,String(x.angle)))
  // Conjunctions are where Angular coincidence strikes both planets together.
  const meet=crossings({...pair,trigger:'Angle'},0,C-1e-9).map(x=>x.beat).filter((b,k,a)=>a.indexOf(b)===k)
  assert.deepEqual(meet.map(round),conj.map(x=>round(x.beat)))
  // Under Glide (Long Arc) and on any scene, conjunctions are the beats Angular coincidence strikes a pair.
  for(const base of [longArc,chain]){
    const s=orrery(base),C=cycleBeats(s),to=C*.3,hits=crossings({...s,trigger:'Angle'},0,to)
    let found=0
    for(const [i,j] of [[s.count-1,s.count-2],[s.count-3,s.count-4],[2,3],[2,s.count-1]]){
      const list=orreryConjunctions(s,i,j,0,to).map(x=>round(x.beat))
      found+=list.length
      const of=k=>new Set(hits.filter(x=>x.i===k).map(x=>round(x.beat)))
      assert.ok(list.every(b=>of(i).has(b)&&of(j).has(b)),s.name+' '+i+' '+j)
    }
    assert.ok(found>=3,s.name+' '+found)
  }
  // Venus Rose's conductor strikes at each inferior conjunction, its breath at the superior ones too.
  const lanesV=orreryLanes(venus,w,h,R),tune=[...lanesV.keys()].filter(i=>!lanesV[i].bass)
  const [ve,ea]=tune.filter(i=>[13,8].includes(turns(venus,i))).sort((a,b)=>turns(venus,b)-turns(venus,a))
  const cv=cycleBeats(venus),inferior=orreryConjunctions(venus,ve,ea,0,cv*(1-1e-6)).map(x=>round(x.beat))
  const strikes=i=>crossings(venus,0,cv*(1-1e-6)).filter(x=>x.i===i).map(x=>round(x.beat))
  assert.deepEqual(strikes(0),inferior)
  assert.equal(strikes(1).length,10)
  assert.ok(inferior.every(b=>strikes(1).includes(b)))
})

test('Weave pairs, the line budget at every Detail level, and the fade',()=>{
  const s=orrery(chain),lanes=orreryLanes(s,w,h,R)
  const order=[...lanes.keys()].filter(i=>!lanes[i].bass).sort((a,b)=>lanes[a].r-lanes[b].r)
  assert.deepEqual(orreryPairs(s,lanes),order.slice(1).map((i,k)=>[order[k],i]))
  assert.equal(orreryPairs(s,lanes,'All pairs').length,45)
  assert.deepEqual(orreryPairs(s,lanes,'With the outermost'),order.slice(0,-1).map(i=>[i,order.at(-1)]))
  assert.deepEqual(orreryPairs(s,lanes,'Off'),[])
  // Silent voices and bass voices never weave.
  const hush=orrery({...chain,layers:chain.layers.map((l,i)=>i===order[2]?{...l,volume:0}:l)})
  assert.ok(!orreryPairs(hush,orreryLanes(hush,w,h,R)).flat().includes(order[2]))
  assert.deepEqual(orreryLineCaps,[6000,4000,2500,1200])
  for(const base of [chain,venus,longArc,recallDiscovery(76,55,5)])for(const weave of ['Neighbours','All pairs','With the outermost']){
    const t=orrery({...base,...withVoices(base,88),orrery:{weave}}),l=orreryLanes(t,w,h,R),C=cycleBeats(t)
    for(let d=0;d<4;d++){
      const {pairs,samples}=orreryPlan(t,l,d)
      assert.ok(pairs.length*samples<=orreryLineCaps[d],t.name+' '+weave+' '+d)
      const shown=orreryLines(t,C*.999,pairs,samples)
      assert.ok(shown.length<=orreryLineCaps[d],t.name+' '+weave+' '+d)
    }
  }
  // Whole cycle: just after the reunion last cycle's figure fades out under the new one.
  const v=orrery({...venus,orrery:{weave:'With the outermost'}}),lv=orreryLanes(v,w,h,R),{pairs,samples}=orreryPlan(v,lv),C=cycleBeats(v),spb=playbackBpm(v)/60,fade=orreryFade(v)
  const old=t=>orreryLines(v,C+t*spb,pairs,samples).filter(l=>l.beat<C-1e-9)
  assert.equal(orreryLines(v,C*.5,pairs,samples).filter(l=>l.beat<0).length,0)
  assert.equal(old(.05).length,samples*pairs.length)
  assert.ok(old(.05)[0].value>old(fade)[0].value&&old(fade)[0].value>old(2*fade)[0].value)
  assert.equal(old(8*fade).length,0)
  // The newest lines lead: brighter than the settled ones, whatever the moment.
  for(const f of [.2,.6,.95]){
    const shown=orreryLines(v,C*f,pairs,samples),newest=shown.at(-1),first=shown[0]
    assert.ok(newest.value>.9&&first.value<.5&&newest.beat>first.beat,String(f))
  }
  // Long and Short keep the newest half or eighth of a cycle, across the reunion.
  for(const [fade,share] of [['Long',.5],['Short',.125]]){
    const t={...v,orrery:{...v.orrery,fade}},shown=orreryLines(t,C*1.05,pairs,samples)
    const span=Math.max(...shown.map(l=>l.beat))-Math.min(...shown.map(l=>l.beat))
    assert.ok(span<=share*C+1e-9&&span>=.95*share*C,fade+' '+span/C)
    assert.ok(shown.some(l=>l.beat<C),fade)
  }
  // The same beat gives the same lines, however it is reached.
  const key=b=>JSON.stringify(orreryLines(v,b,pairs,samples))
  const beats=[.07,.52,.9,1.01].map(f=>f*C),direct=beats.map(key)
  for(let j=0;j<20;j++)key(C*1.1*j/20)
  assert.deepEqual([3,1,0,2].map(j=>key(beats[j])),[3,1,0,2].map(j=>direct[j]))
})

test('Rays only keeps no line and lights each ray as its planet plays; Line-up marks off leaves the rim clear',()=>{
  const star=presets.find(p=>p.name==='Star over Bethlehem'),C=cycleBeats(star),spb=playbackBpm(star)/60
  const lanes=orreryLanes(star,w,h,R),{pairs,samples}=orreryPlan(star,lanes)
  assert.equal(pairs.length,16)
  assert.deepEqual(orreryLines(star,C*.7,pairs,samples),[])
  const [i]=pairs[4],b=C*.7,rays=hits=>{
    const log=[],stops={addColorStop(){}};let from
    const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{if(k==='moveTo')from=a;if(k==='lineTo')log.push([o.globalAlpha,...from,...a].map(x=>Math.round(x*1e6)/1e6));return k.startsWith('create')?stops:undefined},set:(o,k,v)=>{o[k]=v;return true}})
    drawOrrery(c,star,b,R,lanes,['#ffffff'],1,hits)
    return log
  }
  const still=rays([]),lit=rays([{i,beat:b-.1*spb}])
  assert.equal(still.length,16,'one line a pair, and none on the rim')
  assert.deepEqual(lit.map(l=>l[0]>still[0][0]*2),pairs.map((_,q)=>q===4),'only the ray of the planet that played is lit')
  assert.ok(rays([{i,beat:b-12*spb}]).every((l,q)=>Math.abs(l[0]-still[q][0])<1e-3),'and it fades')
})
test('Unravel: each pair winds its own figure once, then takes it up from the first line as it passes',()=>{
  const day=presets.find(p=>p.name==='Daybreak')
  for(const base of [day,venus,chain]){
    const s=orrery({...base,orrery:{...base.orrery,fade:'Unravel'}}),lanes=orreryLanes(s,w,h,R),{pairs,samples}=orreryPlan(s,lanes),C=cycleBeats(s),spb=playbackBpm(s)/60
    let most=0
    for(const [q,[i,j]] of pairs.entries()){
      const D=orreryLoop(s,i,j),n=C/D,whole=x=>Math.abs(x-Math.round(x))<1e-6
      assert.ok(whole(n)&&whole(rate(s,i)*D)&&whole(rate(s,j)*D)&&(n===1||D/spb>=20-1e-6),s.name+' the figure closes')
      const every=2*D>C+1e-9?2*C:C,from=q/pairs.length*every+2*every,step=C/samples,at=u=>orreryLines(s,from+u*D,pairs,samples).filter(l=>l.pair===q&&l.beat>=from-1e-9)
      const half=at(.5),full=at(1-1e-6),taking=at(1.5),gone=at(2-1e-6)
      assert.ok(Math.abs(half.length-D/step/2)<=1&&Math.abs(full.length-D/step)<=1,s.name+' wound once')
      // Halfway back, the first half is fading or gone and the second half is whole; the shuttle is on the line it takes up.
      const settled=taking.filter(l=>l.value>.255)
      assert.ok(settled[0].beat>=from+D/2-step&&Math.abs(settled.length-D/step/2)<=2,s.name+' taken up')
      const l=full[full.length>>1]
      for(const v of [i,j]){const turn=phase(s,v,l.beat+D)-phase(s,v,l.beat);assert.ok(whole(turn),s.name+' retraces')}
      assert.ok(gone.filter(l=>l.value>.255).length<=1,s.name+' all taken up')
    }
    for(let k=0;k<60;k++){
      const shown=orreryLines(s,C*(4+k/30),pairs,samples);most=Math.max(most,shown.length)
      if(k%20===7)assert.deepEqual(orreryLines(s,C*(4+k/30),pairs,samples),shown)
    }
    const was=orreryLines({...s,orrery:{...base.orrery,fade:undefined}},C*(5-1e-6),pairs,samples).length
    assert.ok(most<was*(s.name==='Daybreak'?.25:.55),s.name+' '+most+' of '+was)
    // Nothing is drawn that the scene has not woven yet.
    assert.ok(orreryLines(s,C*.1,pairs,samples).every(l=>l.beat>=0&&l.beat<=C*.1))
  }
})

test('the star flares when the voices meet, and only then',()=>{
  for(const base of [venus,chain,presets[0]]){
    const s=orrery(base),C=cycleBeats(s),spb=playbackBpm(s)/60,hits=plateHits(s,0,2*C)
    const at=t=>orreryTogether(s,C+t*spb,hits)
    assert.ok(at(.1)>.85&&at(.1)>at(1)&&at(1)>at(3),s.name+' '+[at(.1),at(1),at(3)])
    let quiet=0
    for(let j=1;j<20;j++)if(orreryTogether(s,C*(.3+j*.02),hits)===0)quiet++
    assert.ok(quiet>=15,s.name+' '+quiet)
  }
})

// One frame through a recording canvas, as seeds.test.mjs draws.
function recorder(){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  return {ctx,calls}
}
function frame(s,b){
  const {ctx,calls}=recorder()
  const canvas={width:w,height:h,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>b,recent:[],playing:true,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}

test('Orrery draws every line it plans, and every frame is finite at 88 voices',()=>{
  const s=orrery(venus),lanes=orreryLanes(s,w,h,R),C=cycleBeats(s),b=C*.43,{pairs,samples}=orreryPlan(s,lanes)
  const {ctx,calls}=recorder()
  drawOrrery(ctx,s,b,R,lanes,['#ffffff','#ff0000'],1)
  // Each woven line is one moveTo and lineTo; each pair adds its shuttle line now.
  const lines=orreryLines(s,b,pairs,samples).length
  assert.ok(calls.filter(c=>c.key==='lineTo').length>=lines+pairs.length)
  for(const base of [presets[0],longArc,chain,recallDiscovery(76,55,5)])for(const weave of ['Neighbours','All pairs']){
    const big=orrery({...base,...withVoices(base,88),orrery:{weave}})
    const calls=frame(big,cycleBeats(big)*.21)
    assert.ok(calls.some(c=>c.key==='lineTo'),big.name)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+': finite drawing')
  }
})

test('the weave is drawn in hairlines on a fine screen, as bright as before, and the same after a seek',()=>{
  const s=orrery({...venus,orrery:{weave:'With the outermost'}}),lanes=orreryLanes(s,w,h,R),b=cycleBeats(s)*.43,{pairs}=orreryPlan(s,lanes)
  // The weave's strokes: the first of the frame, one path of many lines each, with its width and brightness.
  const weave=(px,scene=s,...beats)=>{
    const strokes=[];let lines=0
    const ctx=new Proxy({getTransform:()=>({a:px,b:0}),beginPath(){lines=0},lineTo(){lines++},stroke(){if(lines>20)strokes.push([lines,ctx.lineWidth*px,ctx.globalAlpha])}},{
      get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true}})
    for(const at of beats){strokes.length=0;drawOrrery(ctx,scene,at,R,lanes,['#ffffff','#ff0000'],1)}
    return strokes
  }
  const plain=weave(1,s,b),fine=weave(2,s,b),large=weave(6,s,b)
  assert.ok(plain.length>=pairs.length&&fine.length===plain.length&&large.length===plain.length)
  fine.forEach(([lines,width,alpha],j)=>{
    assert.equal(lines,plain[j][0],'every line is still drawn')
    // At one device pixel or less the canvas takes its quick path (a wider stroke outlines every crossing).
    assert.ok(width<=1,'a hairline: '+width)
    assert.ok(Math.abs(width*alpha-plain[j][1]*2*plain[j][2])<1e-9,'the light a line gives is kept')
  })
  // A very large picture keeps the line's true width.
  large.forEach(([,width],j)=>assert.ok(Math.abs(width-plain[j][1]*6)<1e-9))
  // Playing up to a beat, or coming back to it, draws what a seek there draws.
  assert.deepEqual(weave(2,structuredClone(s),b*.4,b*.99,b*1.2,b),weave(2,structuredClone(s),b))
})

test('Venus Rose and Resonant Chain: Orrery pieces on real orbital ratios that meet the calm bar and save as they are',()=>{
  assert.ok(venus&&chain,'the presets exist')
  // Appended after the older presets (other pieces may follow them).
  assert.ok(presets.indexOf(chain)>presets.indexOf(venus))
  assert.ok(presets.indexOf(venus)>presets.findIndex(p=>p.name==='Sunflower'),'appended after the older presets')
  for(const s of [venus,chain]){
    assert.equal(s.view,'Orrery')
    assert.equal(cycleBeats(s)*60/playbackBpm(s),240,'a 4-minute cycle')
    assert.ok(s.layers[0].role==='Bass'&&s.layers[0].changesChord&&s.layers[1].role==='Bass')
    const r=analyze(s)
    assert.equal(r.score,100,s.name+' '+JSON.stringify(r.flags))
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
    // Low notes inside: the melody's notes rise orbit by orbit outward, under every chord.
    const lanes=orreryLanes(s,w,h,R),out=[...lanes.keys()].filter(i=>!lanes[i].bass).sort((a,b)=>lanes[a].r-lanes[b].r)
    for(const f of [.01,.3,.5,.7,.9]){
      const midi=out.map(i=>note(s,i,1,cycleBeats(s)*f).midi)
      midi.forEach((m,k)=>assert.ok(!k||m>midi[k-1],s.name+' '+f+' '+midi))
    }
  }
  // Venus Rose: Mercury, Venus and Earth at 33, 13 and 8 turns over the 5- and 10-turn bass, and nine
  // more voices a multiple of five from them, so every line to Earth keeps the five petals.
  assert.equal(venus.count,14)
  assert.deepEqual(venus.layers.slice(0,14).map(l=>l.turns),[5,10,63,58,53,48,43,38,33,28,23,18,13,8])
  assert.ok(venus.layers.slice(2,14).every(l=>(l.turns-8)%5===0))
  assert.deepEqual(venus.orrery,{weave:'With the outermost',fade:'Unravel'})
  // The view comes nearer and is back out, whole, exactly as each chord changes and Venus passes.
  const round=motionRound(venus,alignClock(venus,0));assert.ok(Math.abs(round*60/playbackBpm(venus)-48)<1e-6);assert.ok(Math.abs(chordLength(venus)-round)<1e-6)
  // Resonant Chain: TRAPPIST-1 b to h at 24, 15, 9, 6, 4, 3 and 2 turns: 8:5, 5:3, 3:2, 3:2, 4:3, 3:2,
  // and three voices inside them that begin the chain once more.
  assert.equal(chain.count,12)
  const t=chain.layers.slice(2,12).map(l=>l.turns)
  assert.deepEqual(t,[96,60,36,24,15,9,6,4,3,2])
  assert.deepEqual(t.slice(1).map((n,k)=>t[k]/n),[8/5,5/3,3/2,8/5,5/3,3/2,3/2,4/3,3/2])
  assert.deepEqual(chain.orrery,{fade:'Unravel'})
})

test('Orrery is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly',()=>{
  assert.ok(!geometries.includes('Orrery')&&everyView.includes('Orrery')&&!makeViews.includes('Orrery'))
  const s=orrery(recallDiscovery(76,55,5))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  for(const orreryOptions of [{weave:'All pairs'},{fade:'Short'},{fade:'Unravel'},{fade:'Rays only',marks:'Off'},{weave:'Off',fade:'Long'},{}]){
    const t={...s,orrery:orreryOptions}
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(t)))),JSON.stringify(t))
  }
  for(const bad of [{weave:'Everything'},{fade:'Never'},{weave:'Off',extra:1},[],'Neighbours'])
    assert.throws(()=>validateScore({...structuredClone(s),orrery:bad}),JSON.stringify(bad))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Orrey'}))
  assert.ok(validRandomRhythm({view:'Orrery',bpm:60,cycle:64,turns:[3,5,8],phases:[0,0,0]}))
  const look=lookOf(s)
  assert.ok(validLook(look))
  for(const [version,make] of [[5,(n,o)=>discoveryV5(n,55,o)],[6,(n,o)=>discoveryV6(n,55,o)]]){
    for(const request of [{look},{keepRhythmFrom:s}]){
      const kept=make(4242,request)
      assert.equal(kept.view,'Orrery','v'+version)
      const stored=JSON.parse(JSON.stringify(kept))
      assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept),'v'+version)
      assert.equal(JSON.stringify(recallDiscovery(4242,55,version,stored.discoveryOptions)),JSON.stringify(kept),'v'+version)
    }
  }
  // Weave options are drawing only: strikes and notes never read them.
  const a=crossings(s,0,cycleBeats(s)),b=crossings({...s,orrery:{weave:'All pairs',fade:'Short'}},0,cycleBeats(s))
  assert.deepEqual(a,b)
  assert.ok(rate(s,0)>0)
})
