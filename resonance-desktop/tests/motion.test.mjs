// Motion and Backdrop (Visuals, Movement & background): the figure's pose and the backgrounds drawn from
// the scene are functions of the scene and the beat, and a scene without them draws as it always did.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {alignClock} from '../src/engine/rhythm.ts'
import {presets,motionKinds,backdropKinds,chordAt,chordLength} from '../src/engine/score.ts'
import {validateScore} from '../src/engine/library.ts'
import {lookOf,validLook} from '../src/engine/kits.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {Lens,flatPose,isFlat,lensFit,motionPose,motionRound} from '../src/visualizers/lens.ts'
import {chordLight,echoSpread,tideTurns} from '../src/visualizers/backdrop.ts'
import {holdStill} from '../src/visualizers/detail.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import '../src/visualizers/farey.ts'
import '../src/visualizers/orrery.ts'

const [w,h]=[1200,800],R=Math.min(w,h)*.436
// The built-in scenes without a motion or backdrop of their own.
const plainOf=({motion:_m,backdrop:_b,...s})=>s,scenes=presets.map(plainOf),preset=name=>scenes.find(p=>p.name===name)
const moving=(s,kind='Turn',more)=>({...s,motion:{kind,amount:60,speed:40,...more}})
const near=(a,b,by=1e-6)=>Object.keys(a).every(k=>Math.abs(k==='spin'?Math.sin((a[k]-b[k])/2):a[k]-b[k])<by)
const clockAt=(s,b)=>alignClock(s,b),poseAt=(s,b)=>motionPose(s,clockAt(s,b),b)

test('every scene’s motion comes round with its reunions, slowly, and never shows the figure edge on',()=>{
  for(const p of scenes)for(const kind of motionKinds){
    const s=moving(p,kind,{amount:100}),clock=clockAt(s,0),round=motionRound(s,clock)
    if(clock.exact){
      const n=round/clock.period
      assert.ok(Math.abs(n-Math.round(n))<1e-9||Math.abs(1/n-Math.round(1/n))<1e-6,p.name+' '+n)
      const b=.31*round
      assert.ok(near(poseAt(s,b),poseAt(s,b+round),1e-5),p.name)
      if(kind==='Sway')assert.ok(near({...poseAt(s,round),bowl:0},flatPose,1e-5),p.name+' faces the front as the voices meet')
    }
    for(let j=0;j<40;j++){
      const q=poseAt(s,round*j/40)
      assert.ok(Math.cos(q.yaw)*Math.cos(q.pitch)>.45,p.name+' '+kind)
      const fit=lensFit(s,q,w,h);assert.ok(fit>.4&&fit<=1,p.name+' '+fit)
    }
    // At the top speed a round still takes 25 s or more.
    const fast=moving(p,kind,{speed:100}),c2=clockAt(fast,0)
    assert.ok(motionRound(fast,c2)*60/(p.bpm*(p.slowdown?1/p.slowdown:1))>=25,p.name+' too fast')
  }
  const rest=moving(preset('Still Water'),'Turn',{speed:0})
  assert.deepEqual(poseAt(rest,10),poseAt(rest,900),'speed 0 rests')
})

test('Closer look comes near and draws back at each reunion, keeps the strike points in the picture and lines thin',()=>{
  for(const p of [preset('Daybreak'),preset('Venus Rose'),preset('Silk'),preset('Celestial Clockwork'),preset('Tidal Loom'),preset('Sixfold')])for(const amount of [60,100]){
    const s=moving(p,'Closer look',{amount}),clock=clockAt(s,0),round=motionRound(s,clock),top=1+1.25*amount/100
    if(clock.exact){
      assert.ok(isFlat(poseAt(s,0)),p.name)
      assert.ok(near(poseAt(s,Math.ceil(clock.period/round)*Math.max(round,clock.period)),flatPose,1e-4),p.name+' drawn back')
    }
    assert.ok(Math.abs(poseAt(s,round/2).near-top)<1e-9,p.name)
    let was=1
    for(let j=0;j<=200;j++){
      const q=poseAt(s,round*j/200)
      assert.ok(q.near>=1&&q.near<=top+1e-9&&Math.abs(q.near-was)<.05,p.name+' eases')
      was=q.near
      if(p.ensemble||!['Orbits','Orrery','Moiré'].includes(p.view??'Orbits'))continue
      for(const [w,h] of [[1200,800],[390,700]]){
        const R=Math.min(w,h)*.436,lens=new Lens({},R,q)
        for(const y of [-.15,-.5,-.93]){const [X,Y]=lens.point(0,y*R);assert.ok(Math.abs(X)<w/2&&Math.abs(Y)<h/2,p.name+' '+y+' '+j)}
      }
    }
  }
  // As it starts to come near nothing jumps: the drawing just before and just after is the same, 3D groups included.
  for(const p of [{...preset('Sixfold'),camera:{yaw:25,pitch:36,zoom:118}},preset('Daybreak')]){
    const s=moving(p,'Closer look'),round=motionRound(s,clockAt(s,0)),discs=b=>frame(s,b).filter(c=>c[0]==='arc').map(c=>[c[1],c[2]]),a=discs(round*.0419),b=discs(round*.0421)
    let jump=0
    a.forEach(([x,y],i)=>{if(a.length===b.length&&b[i])jump=Math.max(jump,Math.hypot(x-b[i][0],y-b[i][1]))})
    assert.ok(a.length===b.length&&jump<2.5,p.name+' '+a.length+' '+b.length+' '+jump)
  }
  const s=moving(preset('Venus Rose'),'Closer look',{speed:0});assert.ok(poseAt(s,0).near>1.7,'speed 0 stays near')
  const c={beginPath(){},moveTo(){},lineTo(){},stroke(){}},lens=new Lens(c,R,{...flatPose,near:2})
  lens.lineWidth=.5;lens.beginPath();lens.moveTo(0,0);lens.lineTo(R,0);lens.stroke();assert.equal(c.lineWidth,.5)
})

test('the lens has every canvas member the views use',()=>{
  const api='arc arcTo beginPath bezierCurveTo clearRect clip closePath createConicGradient createLinearGradient createPattern createRadialGradient drawImage ellipse fill fillRect fillText filter getImageData getTransform isPointInPath lineTo measureText moveTo putImageData quadraticCurveTo rect resetTransform restore rotate roundRect save scale setLineDash setTransform stroke strokeRect strokeText transform translate fillStyle font globalAlpha globalCompositeOperation imageSmoothingEnabled imageSmoothingQuality lineCap lineDashOffset lineJoin lineWidth miterLimit shadowBlur shadowColor shadowOffsetX shadowOffsetY strokeStyle textAlign textBaseline'.split(' ')
  // On a view's own sheet or the stage itself, never through the lens.
  const own=['clearRect','setTransform','putImageData','getImageData']
  const dir=new URL('../src/visualizers/',import.meta.url),lens=new Lens({},R,flatPose)
  const used=new Set(readdirSync(dir).filter(f=>!['lens.ts','backdrop.ts'].includes(f)).flatMap(f=>
    [...readFileSync(new URL(f,dir),'utf8').matchAll(/\b(?:c|ink)\.(\w+)/g)].map(m=>m[1]).filter(k=>api.includes(k))))
  assert.ok(used.size>20)
  assert.deepEqual([...used].filter(k=>!(k in lens)&&!own.includes(k)),[])
})

// What one captured frame draws, call by call.
function frame(s,b){
  const calls=[],ctx=new Proxy({},{get(t,key){
    if(key in t)return t[key]
    if(key==='getTransform')return ()=>({a:1,b:0,c:0,d:1,e:0,f:0})
    return (...args)=>{calls.push([key,...args.map(v=>typeof v==='number'?+v.toFixed(6):typeof v==='string'?v:'')]);return {addColorStop(){}}}
  },set(t,key,v){t[key]=v;return true}})
  const canvas={width:w,height:h,getContext:()=>ctx},element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>b,recent:[],playing:true,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}
test('a moving figure held still, or with its shapes being edited, draws exactly as without motion',()=>{
  for(const name of ['Still Water','Low Tide','Sixfold','Mediant','Venus Rose']){
    const s=preset(name),b=clockAt(s,0).period*.37,plain=frame(s,b)
    try{
      for(const kind of motionKinds){
        const m=moving(s,kind)
        assert.notDeepEqual(frame(m,b),plain,name+' moves')
        holdStill.on=true;assert.deepEqual(frame(m,b),plain,name+' held still')
        holdStill.on=false;holdStill.editing=true;assert.deepEqual(frame(m,b),plain,name+' being edited')
        holdStill.editing=false
      }
    }finally{holdStill.on=holdStill.editing=false}
  }
})

test('backdrops follow the scene: notes two chords share stay lit, echoes come home and the tide closes at a reunion',()=>{
  const s=preset('Low Tide'),len=chordLength(s)
  let shared=0
  for(let k=1;k<s.progression.length;k++){
    const pcs=c=>new Set([...c.pad,c.bass].map(m=>m%12)),was=pcs(chordAt(s,k*len-1e-3)),now=pcs(chordAt(s,k*len+1e-3))
    for(const u of [0,.02,.1,.3,.9]){
      const lit=chordLight(s,(k+u)*len)
      for(let pc=0;pc<12;pc++){
        assert.ok(lit[pc]>=0&&lit[pc]<=1)
        if(was.has(pc)&&now.has(pc)){assert.equal(lit[pc],1);shared++}
        else if(!was.has(pc)&&!now.has(pc))assert.equal(lit[pc],0)
        else if(u===.9)assert.equal(lit[pc],now.has(pc)?1:0)
      }
    }
  }
  assert.ok(shared)
  // Each draws on the stage, and nothing where there is no canvas to copy the figure on.
  const at=clockAt(s,0).period*.37,plain=frame(s,at)
  for(const backdrop of ['Chord light','Tide'])assert.notDeepEqual(frame({...s,backdrop},at),plain,backdrop)
  assert.ok(frame({...s,backdrop:'Echo'},at).length)
  for(const p of [s,preset('Many Voices, One Breath'),preset('Sixfold')]){
    const {period}=clockAt(p,0),at=b=>tideTurns(p,b,clockAt(p,b)),whole=v=>Math.abs(v-Math.round(v))<1e-4
    assert.ok(at(period-1e-6).every(whole),p.name+' closes')
    assert.ok(!at(period*.37).every(whole),p.name+' runs apart')
    assert.ok(echoSpread(clockAt(p,period-1e-6))<1e-4)
    assert.ok(Math.abs(echoSpread(clockAt(p,period/2))-1)<1e-6)
  }
})

test('Motion and Backdrop are saved, shared and kept in a look, and bad values are refused',()=>{
  const base=preset('Still Water')
  for(const backdrop of backdropKinds){
    const s={...moving(base,'Sway'),backdrop}
    assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s)
    const open=unpackScene(packScene(s),s.volume);assert.deepEqual([open.motion,open.backdrop],[s.motion,backdrop])
    const look=lookOf(s);assert.deepEqual([look.fields.motion,look.fields.backdrop],[s.motion,backdrop]);assert.ok(validLook(look))
  }
  for(const kind of motionKinds){
    const s={...preset('Daybreak'),motion:{kind,amount:60,speed:40},orrery:{fade:'Unravel'}},open=unpackScene(packScene(s),s.volume)
    assert.deepEqual([open.motion,open.orrery],[s.motion,s.orrery],kind);assert.deepEqual(validateScore(structuredClone(s)).motion,s.motion)
    assert.deepEqual(lookOf(s).fields.motion,s.motion);assert.ok(validLook(lookOf(s)),kind)
  }
  for(const motion of [{kind:'Spin',amount:50,speed:50},{kind:'Turn',amount:101,speed:50},{kind:'Turn',amount:50},{kind:'Turn',amount:50,speed:-1},'Turn'])
    assert.throws(()=>validateScore({...base,motion}))
  assert.throws(()=>validateScore({...base,backdrop:'Rainbow'}))
})
