// Epicycles (an Individual-voices view): a Fourier chain of turning arms. Each voice is one arm
// pinned to the tip of the arm inside it, the bass first and longest, and points straight up
// as it plays; the last arm's tip draws a figure that closes at the return. Timing is Orbits'
// own (the Plate pins in fixtures/view-plate.json, which match Orbits, hold for Epicycles too).
// Rose Window and Mandala are its built-in pieces (docs/compositions/epicycles.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns,figureReturn} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,playbackBpm} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {shareInfo,readLink,sceneOf} from '../src/engine/share.ts'
import {analyze} from '../src/engine/musicality.ts'
import {lookOf,validLook,geometries,everyView} from '../src/engine/kits.ts'
import {validRandomRhythm} from '../src/engine/randomize.ts'
import {makeViews} from '../src/engine/create.ts'
import {lanePoint,laneLocal,laneOrder,laneChain,basePitch} from '../src/visualizers/lanes.ts'
import {epicycleLanes,epicycleLengths,epicycleSpin,epicyclePeriod,epicycleBlock,epicyclePen,epicycleShade,epicycleFade,epicycleReach,drawEpicycles,epicyclesDrawn} from '../src/visualizers/epicycles.ts'
import {plateHits} from '../src/visualizers/plate.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
// On Epicycles with exactly these options (a preset's own are replaced).
const arms=(s,patch={})=>{const out={...s,view:'Epicycles',...patch};if(!patch.armSpin)delete out.armSpin;if(!patch.armLengths)delete out.armLengths;delete out.figureAhead;return out}
const roseWindow=presets.find(p=>p.name==='Rose Window'),mandala=presets.find(p=>p.name==='Mandala')
const options=[{},{armSpin:'Alternate'},{armLengths:'Golden'},{armSpin:'Alternate',armLengths:'Golden'}]
const scenes=()=>[presets[0],longArc,presets.find(p=>p.name==='Tidal Loom'),presets.find(p=>p.name==='Sunflower'),roseWindow,mandala,recallDiscovery(76,55,5),recallDiscovery(11,55,6),recallDiscovery(31337,55,6)]
const close=(a,b,tol)=>Math.hypot(a[0]-b[0],a[1]-b[1])<tol

test('Epicycles strikes exactly as Orbits and Plate do under every Note trigger, whatever the arms do',()=>{
  let n=0
  for(const [name,s] of plateKeys())for(const patch of options){
    assert.deepEqual(fingerprint(onsets(arms(s,patch))),golden[name],name.replace('/Plate/','/Epicycles/')+' '+JSON.stringify(patch))
    n++
  }
  assert.ok(n>=240,String(n))
  // Notes and strikes do not read the view or its options.
  const o=presets[0],p=arms(o,{armSpin:'Alternate',armLengths:'Golden'})
  for(let i=0;i<o.count;i++)assert.deepEqual(note(p,i,3,1),note(o,i,3,1))
})

test('Epicycles lanes: one chain, the bass first and longest, arms shorter and higher outward, each pointing straight up as it plays',()=>{
  for(const base of scenes())for(const patch of options)for(const pitchLayout of [undefined,'High inside']){
    const s=arms({...base,pitchLayout:pitchLayout??base.pitchLayout},patch),where=s.name+' '+JSON.stringify(patch)+' '+(pitchLayout??'')
    const chain=laneChain(s),len=epicycleLengths(s,chain.length)
    // Every voice once: the bass first, then the melody in lane order.
    assert.deepEqual([...chain].sort((a,b)=>a-b),[...Array(s.count).keys()],where)
    const bass=chain.filter(i=>s.layers[i].role==='Bass'),melody=chain.filter(i=>s.layers[i].role!=='Bass')
    assert.deepEqual(chain,[...bass,...melody],where)
    assert.deepEqual(melody,laneOrder(s,[...melody].sort((a,b)=>a-b)),where)
    // Lengths share the reach, each shorter than the one inside it (1/n, or 1/φ each).
    assert.ok(Math.abs(len.reduce((a,x)=>a+x,0)-1)<1e-9,where)
    len.forEach((x,j)=>assert.ok(!j||x<len[j-1],where))
    if(len.length>1)assert.ok(Math.abs(len[1]/len[0]-(patch.armLengths==='Golden'?2/(1+Math.sqrt(5)):.5))<1e-9,where)
    // Alternate turns every other arm back, the first forward.
    chain.forEach((_,j)=>assert.equal(epicycleSpin(s,j),patch.armSpin==='Alternate'&&j%2?-1:1,where))
    // At any beat each arm's joint is the tip of the arm inside it, and the last tip is the pen.
    const c=cycleBeats(s)
    for(const b of [0,c*.137,c*.61]){
      const lanes=epicycleLanes(s,w,h,R,b)
      let at=[0,0]
      chain.forEach((i,j)=>{
        const l=lanes[i]
        assert.ok(close([l.cx,l.cy],at,1e-6*R)&&Math.abs(l.r-R*epicycleReach*len[j])<1e-9&&l.arm===j,where)
        at=lanePoint('Epicycles',l,phase(s,i,b),w,h,R)
      })
      const pen=epicyclePen(s,b)
      assert.ok(close(at,[pen[0]*R*epicycleReach,pen[1]*R*epicycleReach],1e-6*R),where)
    }
  }
  // Every strike is drawn with its arm straight up from its joint, forward or back.
  for(const base of scenes())for(const patch of options){
    const s=arms(base,patch),c=cycleBeats(s)
    for(const x of crossings({...s,trigger:'Top'},c,c*1.2).slice(0,200)){
      const l=epicycleLanes(s,w,h,R,x.beat)[x.i],[px,py]=laneLocal('Epicycles',l,phase(s,x.i,x.beat),w,h,R)
      assert.ok(close([px,py],[l.cx,l.cy-l.r],1e-6*R),s.name+' voice '+x.i)
    }
  }
})

test('the pen draws a finite Fourier series that closes exactly at the return',()=>{
  for(const base of scenes())for(const patch of options){
    const s=arms(base,patch),b=cycleBeats(s)*.3,{period,closed}=epicyclePeriod(s,b),where=s.name+' '+JSON.stringify(patch)
    assert.equal(period,figureReturn(s,b)??cycleBeats(s),where)
    if(!closed)continue
    // Whole turns: one period on, every arm is back where it was, and so is the pen (after
    // Glide's first cycle, which sheds the starting angles).
    const c=cycleBeats(s)
    for(const f of [.1,.45,.83])assert.ok(close(epicyclePen(s,c+period*f),epicyclePen(s,c+period*(f+1)),1e-7),where)
    const path=epicycleBlock(s,laneChain(s),epicycleLengths(s,s.count),2*period,period,600)
    assert.ok(close([path[0],path[1]],[path.at(-2),path.at(-1)],1e-7),where)
    // At the reunion every arm points up: the pen is at the top, the whole reach out.
    if(!s.settle&&s.layers.slice(0,s.count).every(l=>!l.phase))assert.ok(close(epicyclePen(s,period),[0,-1],1e-7),where)
  }
})

test('Rose Window and Mandala: Epicycles presets whose figures have six- and eight-fold symmetry, meet the calm bar and save as they are',()=>{
  for(const [s,fold,rates,seconds,count] of [[roseWindow,6,[1,-11,7,-17,13,-29,25,-23,19],60,9],[mandala,8,[1,-7,25,-23,17,-39,33,-31,57,-55,49,-47],300,12]]){
    assert.ok(s,'the preset exists')
    assert.equal(s.view,'Epicycles')
    assert.equal(s.count,count)
    assert.equal(cycleBeats(s)*60/playbackBpm(s),seconds,s.name)
    // The chain's signed rates, innermost first: every one a whole number one more than a multiple
    // of the fold, so turning the figure by 1/fold of a turn maps it onto itself.
    const chain=laneChain(s),signed=chain.map((i,j)=>epicycleSpin(s,j)*turns(s,i))
    assert.deepEqual(signed,rates,s.name)
    assert.ok(signed.every(f=>((f-1)%fold+fold)%fold===0),s.name)
    const period=figureReturn(s,0),a=2*Math.PI/fold
    assert.equal(period,cycleBeats(s),s.name+': the figure closes once a cycle')
    for(const f of [.03,.29,.71]){
      const [x,y]=epicyclePen(s,period*f),[u,v]=epicyclePen(s,period*(f+1/fold))
      assert.ok(close([u,v],[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],1e-7),s.name+' at '+f)
    }
    // Pitch rises along the chain, the bass first, under every chord of the progression (Rose
    // Window takes four cycles to play it through, Mandala one).
    const span=cycleBeats(s)*(s===roseWindow?4:1)
    for(let k=0;k<16;k++){
      const midi=chain.map(i=>note(s,i,1,span*(k+.5)/16).midi)
      midi.forEach((m,j)=>assert.ok(!j||m>midi[j-1],s.name+' '+k+' '+midi))
    }
    assert.ok(s.layers[0].role==='Bass'&&s.layers.slice(0,count).some(l=>l.role==='Bass'&&l.changesChord),s.name)
    const r=analyze(s)
    assert.equal(r.score,100,s.name+' '+JSON.stringify(r.flags))
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  }
  // Appended after the older presets, in this order.
  const at=name=>presets.findIndex(p=>p.name===name)
  assert.ok(at('Sunflower')<at('Rose Window')&&at('Rose Window')+1===at('Mandala'))
  assert.equal(mandala.armSpin,'Alternate');assert.equal(mandala.armLengths,'Golden')
  assert.equal(roseWindow.armSpin,'Alternate');assert.equal(roseWindow.armLengths,undefined)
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

test('the drawing: the figure so far, the finished figure fading after the return, arms that flash as they strike',()=>{
  const s={...mandala,count:8,figureAhead:undefined},lanes=b=>epicycleLanes(s,w,h,R,b),c=cycleBeats(s),spb=playbackBpm(s)/60,pal=['#ffffff','#ff0000']
  const draw=(b,detail=0,hits=plateHits(s,Math.max(0,b-8*spb),b))=>{const r=recorder();drawEpicycles(r.ctx,s,b,R,lanes(b),pal,1,hits,detail);return {...r,drawn:{...epicyclesDrawn}}}
  // The figure grows with the cycle: points drawn follow the share of the period gone.
  const n=detailCaps.armPoints[0],early=draw(c*.2).drawn.points,late=draw(c*.8).drawn.points
  assert.ok(late>early&&Math.abs(early-.2*n)<40&&Math.abs(late-.8*n)<40,early+' '+late)
  // Older parts are dimmer: brightness falls with age, never below a faint floor; Trail keeps it longer.
  assert.ok(epicycleShade(s,0)>epicycleShade(s,.5)&&epicycleShade(s,.5)>epicycleShade(s,1)&&epicycleShade(s,1)>=.1)
  assert.ok(epicycleShade({...s,trail:100},.7)>epicycleShade({...s,trail:20},.7))
  // After the return the finished figure is drawn whole, then fades within a few fade times.
  // (Points past the new figure's own, which grows from the return.)
  const fade=epicycleFade(s,c),after=t=>draw(c+t*spb).drawn.points-t*spb/c*n
  assert.ok(after(.1)>=n+1&&after(.1)<n+40,String(after(.1)))
  assert.ok(after(8*fade)<40,String(after(8*fade)))
  assert.equal(draw(c*.999).drawn.points>n*.99,true)
  // An arm flashes as it strikes and settles within a couple of seconds; strikes it never heard light nothing.
  const x=crossings(s,c*.4,c*.5)[0]
  assert.ok(draw(x.beat+.05*spb).drawn.flashing>=1)
  assert.equal(draw(x.beat+.05*spb,0,[]).drawn.flashing,0)
  // Detail Light drops the arms' circles, never the arms or the figure.
  const full=draw(c*.5,0),light=draw(c*.5,3)
  assert.deepEqual([detailCaps.armCircles,detailCaps.armPoints.every((v,j)=>!j||v<=detailCaps.armPoints[j-1])],[[true,true,true,false],true])
  assert.equal(full.calls.filter(q=>q.key==='arc').length-light.calls.filter(q=>q.key==='arc').length,s.count)
  assert.ok(light.drawn.points<full.drawn.points&&light.drawn.points>0)
  // The same beat draws the same frame, however it is reached.
  const key=b=>JSON.stringify(draw(b).calls.map(q=>[q.key,q.args.map(v=>typeof v==='number'?+v.toFixed(6):v)]))
  const beats=[.07,.52,1.003].map(f=>f*c),direct=beats.map(key)
  for(let j=0;j<10;j++)key(c*1.1*j/10)
  assert.deepEqual([2,0,1].map(j=>key(beats[j])),[2,0,1].map(j=>direct[j]))
  // Every frame through the stage is finite, up to 88 voices, both spins and lengths.
  for(const base of [presets[0],longArc,recallDiscovery(76,55,5)])for(const patch of options){
    const big=arms({...base,...withVoices(base,88)},patch)
    const calls=frame(big,cycleBeats(big)*.21)
    assert.ok(calls.every(q=>q.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+': finite drawing')
    assert.equal(epicyclesDrawn.arms,88)
  }
})

test('Whole figure shows all of the coming figure faintly, only when it closes, and leaves the rest of the drawing alone',()=>{
  assert.equal(roseWindow.figureAhead,true);assert.equal(mandala.figureAhead,true)
  const draw=(s,b)=>{const r=recorder();drawEpicycles(r.ctx,s,b,R,epicycleLanes(s,w,h,R,b),['#ffffff'],1,[]);return {...r,drawn:{...epicyclesDrawn}}}
  const key=q=>JSON.stringify([q.key,q.args]),n=detailCaps.armPoints[0]
  for(const base of [roseWindow,mandala]){
    const b=cycleBeats(base)*.02,on=draw(base,b),off=draw({...base,figureAhead:undefined},b)
    assert.deepEqual([on.drawn.ahead,off.drawn.ahead,on.drawn.points===off.drawn.points],[true,false,true])
    // One line of the whole path more, and nothing else changes.
    assert.equal(on.calls.length-off.calls.length,n+3)
    const from=on.calls.findIndex((q,i)=>!off.calls[i]||key(q)!==key(off.calls[i]))
    assert.ok(from>=0)
    // It reaches as far out as the finished figure from the first seconds, on every side.
    const pts=on.calls.filter(q=>q.key==='lineTo').map(q=>q.args)
    const far=side=>Math.max(...pts.map(side))/(R*epicycleReach)
    assert.ok([p=>-p[1],p=>p[1],p=>p[0],p=>-p[0]].every(side=>far(side)>.8),base.name)
  }
  // Drift never closes: nothing is promised.
  const drift={...roseWindow,layers:roseWindow.layers.map((l,i)=>i===3?{...l,drift:7}:l)}
  assert.equal(epicyclePeriod(drift,5).closed,false)
  assert.equal(draw(drift,5).drawn.ahead,false)
  assert.throws(()=>validateScore({...structuredClone(roseWindow),figureAhead:'yes'}))
  const look=lookOf(roseWindow)
  assert.equal(look.fields.figureAhead,true)
  assert.ok(validLook(look)&&!validLook({...look,fields:{...look.fields,figureAhead:1}}))
})

test('Epicycles is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly',()=>{
  assert.ok(!geometries.includes('Epicycles')&&everyView.includes('Epicycles')&&makeViews.includes('Epicycles'))
  const s=arms(recallDiscovery(76,55,5),{armSpin:'Alternate',armLengths:'Golden'})
  s.figureAhead=true
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Epicycle'}))
  assert.throws(()=>validateScore({...structuredClone(s),armSpin:'Backwards'}))
  assert.throws(()=>validateScore({...structuredClone(s),armLengths:'Forward'}))
  assert.ok(validRandomRhythm({view:'Epicycles',bpm:60,cycle:64,turns:[3,5,8],phases:[0,0,0]}))
  // Keep look carries the arms' options with the view; a look without them leaves the defaults.
  const look=lookOf(s)
  assert.deepEqual([look.view,look.fields.armSpin,look.fields.armLengths],['Epicycles','Alternate','Golden'])
  assert.ok(validLook(look))
  assert.ok(!validLook({...look,fields:{...look.fields,armSpin:'Forward'}}))
  for(const [version,make] of [[5,(n,o)=>discoveryV5(n,55,o)],[6,(n,o)=>discoveryV6(n,55,o)]]){
    for(const request of [{look},{keepRhythmFrom:s}]){
      const kept=make(4242,request)
      assert.equal(kept.view,'Epicycles','v'+version)
      if(request.look)assert.deepEqual([kept.armSpin,kept.armLengths],['Alternate','Golden'],'v'+version)
      const stored=JSON.parse(JSON.stringify(kept))
      assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept),'v'+version)
      assert.equal(JSON.stringify(recallDiscovery(4242,55,version,stored.discoveryOptions)),JSON.stringify(kept),'v'+version)
    }
  }
  // Backups and whole-scene share links carry the options.
  const own={...s,name:'My arms'}
  const copy=parseBackup(JSON.stringify({format:'resonance-v1',current:own,favorites:[],recent:[own],saved:[]}))
  assert.deepEqual([copy.current.armSpin,copy.current.armLengths,copy.current.figureAhead,copy.recent[0].armSpin],['Alternate','Golden',true,'Alternate'])
  const url=new URL(shareInfo(own,'https://example.test/resonance/').url),read=readLink(url.search,url.hash)
  const back=sceneOf(read.link,60)
  assert.deepEqual([back.view,back.armSpin,back.armLengths,back.figureAhead],['Epicycles','Alternate','Golden',true])
  // Pitch layout still decides the chain: High inside puts the high notes on the long arms.
  const high=arms({...roseWindow,pitchLayout:'High inside'}),chain=laneChain(high).filter(i=>high.layers[i].role!=='Bass')
  chain.forEach((i,k)=>assert.ok(!k||basePitch(high,i)<basePitch(high,chain[k-1])))
})

test('Epicycles: fast arms take more steps, so the pen draws curves and not corners, and the built-in scenes keep theirs',()=>{
  const c=new Proxy({},{get:(_,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
  const steps=(turns,detail=0)=>{
    const p=presets.find(p=>p.name==='Rose Window'),s={...p,layers:p.layers.map((l,i)=>i?{...l,turns:turns+i}:l)}
    drawEpicycles(c,s,cycleBeats(s)*.9999,300,[],['#fff'],1,[],detail);return epicyclesDrawn.points/.9999
  }
  const n=detailCaps.armPoints[0]
  assert.ok(steps(20)<n+20);assert.ok(steps(100)/108>=40);assert.ok(steps(900)<3*n+20)
  // Light draws in proportion, so a phone is spared.
  assert.ok(steps(100,3)<.4*steps(100));assert.ok(steps(20,3)<detailCaps.armPoints[3]+20)
})
