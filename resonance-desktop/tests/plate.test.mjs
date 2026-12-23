// Plate (an Individual-voices view): cymatics on a square Chladni plate. Each voice is a small
// wheel at the plate's edge that plays as it touches the plate, and rings one mode of the plate;
// sand gathers on the nodal lines of the modes struck lately. Timing is Orbits' own: pins in
// fixtures/view-plate.json (scripts/view-plate-golden.mjs); the older views keep theirs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {crossings,cycleBeats,phase,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,playbackBpm} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {lookOf,validLook,geometries,everyView} from '../src/engine/kits.ts'
import {validRandomRhythm} from '../src/engine/randomize.ts'
import {plateLanes,plateSide,lanePoint,basePitch,voiceGroup,hasCopies} from '../src/visualizers/lanes.ts'
import {plateModes,plateValue,plateFrame,plateState,plateHits,plateRecent,plateTail,plateLines,drawPlate} from '../src/visualizers/plate.ts'
import {detailCaps} from '../src/visualizers/detail.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const older=JSON.parse(readFileSync(new URL('./fixtures/view-rhythms.json',import.meta.url),'utf8'))
const round=(x,d=6)=>Math.round(x*10**d)/10**d+0
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const plate=s=>({...s,view:'Plate'})
const scenes=()=>[presets[0],longArc,presets.find(p=>p.name==='Tidal Loom'),recallDiscovery(76,55,5),recallDiscovery(69739,55,5),discoveryV5(394,55),recallDiscovery(11,55,6),recallDiscovery(31337,55,6)]
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex')

test('Plate strikes exactly as pinned under every Note trigger',()=>{
  const keys=plateKeys(),problems=[]
  assert.deepEqual(keys.map(([name])=>name).sort(),Object.keys(golden).sort(),
    'The scenes or triggers changed. Pin new ones with node scripts/view-plate-golden.mjs pin; never drop a pinned one.')
  for(const [name,s] of keys){
    const got=fingerprint(onsets(s)),want=golden[name]
    if(JSON.stringify(got)!==JSON.stringify(want))problems.push(name+': '+want.count+' strikes pinned, now '+got.count)
  }
  if(problems.length)assert.fail('Plate strike times moved:\n  '+problems.join('\n  ')+
    '\nFix the engine, or repin for a deliberate change recorded in resonance-desktop/REGRESSION.md.')
})

test('Plate strikes as Orbits does under every Note trigger, for presets and Discovery v6',()=>{
  let pinned=0
  for(const [name,s] of plateKeys()){
    const orbits={...s,view:'Orbits'},want=golden[name]
    assert.deepEqual(fingerprint(onsets(orbits)),want,name+': Orbits strikes differently')
    // Where view-rhythms.json pins the same scene and trigger on Orbits, the pins agree.
    const twin=older[name.replace('/Plate/','/Orbits/')]
    if(twin){assert.deepEqual(twin,want,name);pinned++}
  }
  assert.ok(pinned>=30,String(pinned))
  // Play point: once a turn, at the play point (the wheel touching the plate).
  for(const base of scenes()){
    const s={...plate(base),trigger:'Top'},c=cycleBeats(s),list=crossings(s,1.137*c,2.137*c)
    if(!s.layers.some(l=>l.steps))for(let i=0;i<s.count;i++)assert.equal(list.filter(x=>x.i===i).length,turns(s,i),s.name+' voice '+i)
  }
})

test('Plate modes: the bass the simplest, the melody rising with pitch along each group, copies sharing a mode with Copies share rings',()=>{
  // 36 modes, every figure, and every sum of them, mirrored on both diagonals.
  assert.equal(plateModes.length,36)
  assert.ok(plateModes.every(([m,n,sign])=>sign>0&&(m+n)%2===0&&m<n&&n<=12))
  const pts=[[.13,.71],[.42,.07],[.9,.33],[.61,.58]]
  for(const k of [0,5,17,35])for(const [x,y] of pts){
    assert.ok(Math.abs(plateValue(k,x,y)-plateValue(k,y,x))<1e-12,'mirrored on x = y')
    assert.ok(Math.abs(plateValue(k,x,y)-plateValue(k,1-y,1-x))<1e-12,'mirrored on x + y = 1')
  }
  // Higher modes ring higher: m² + n² never falls within a family.
  for(let k=1;k<36;k++){const [a,b]=plateModes[k-1],[c,d]=plateModes[k];assert.ok(c*c+d*d>=a*a+b*b)}
  for(const base of scenes()){
    for(const shareRings of [undefined,true]){
      const s={...plate(base),shareRings},lanes=plateLanes(s,w,h,R),where=s.name+(shareRings?' shared':'')
      // Past 36 places neighbouring voices share a mode.
      const crowded=s.count>36
      assert.equal(lanes.length,s.count)
      const bass=lanes.filter(l=>l.bass),tune=lanes.filter(l=>!l.bass)
      assert.ok(bass.every(l=>tune.every(t=>l.mode<t.mode)),where+': the bass rings the simplest modes')
      assert.ok(lanes.every(l=>Number.isInteger(l.mode)&&l.mode>=0&&l.mode<plateModes.length),where)
      // Low inside: within each voice group the mode rises with pitch (shared pitches may share).
      const groups=new Map()
      for(let i=0;i<s.count;i++)if(!lanes[i].bass)groups.set(voiceGroup(s,i),[...groups.get(voiceGroup(s,i))??[],i])
      for(const list of groups.values()){
        const placed=list.map(i=>({pitch:basePitch(s,i),mode:lanes[i].mode})).sort((a,b)=>a.pitch-b.pitch||a.mode-b.mode)
        placed.forEach((v,k)=>assert.ok(!k||v.mode>placed[k-1].mode||v.pitch===placed[k-1].pitch||crowded&&v.mode===placed[k-1].mode,where+' '+JSON.stringify(placed)))
      }
      // Copies share a mode only with the switch on; off, every melody voice rings its own.
      const modes=new Set(tune.map(l=>l.mode))
      if(!shareRings&&!crowded)assert.equal(modes.size,tune.length,where)
      else if(hasCopies(s)&&!crowded)assert.ok(modes.size<tune.length,where)
    }
    // High inside reverses the melody's modes.
    const low=plateLanes(plate(base),w,h,R),high=plateLanes(plate({...base,pitchLayout:'High inside'}),w,h,R)
    const tune=[...low.keys()].filter(i=>!low[i].bass)
    for(const a of tune)for(const b of tune)if(low[a].mode<low[b].mode)assert.ok(high[a].mode>high[b].mode||base.count>36&&high[a].mode===high[b].mode,base.name+' '+a+' '+b)
  }
  // 88 voices: every mode in use, the bass on the simplest, rising along the lanes.
  for(const base of [presets[0],longArc,recallDiscovery(76,55,5)]){
    const s=plate({...base,...withVoices(base,88)}),lanes=plateLanes(s,w,h,R)
    const modes=lanes.map(l=>l.mode)
    assert.equal(Math.min(...modes),0);assert.equal(Math.max(...modes),35)
    assert.ok(lanes.filter(l=>l.bass).every(l=>lanes.filter(t=>!t.bass).every(t=>l.mode<=t.mode)),s.name)
    const bySlot=lanes.filter(l=>!l.bass).sort((a,b)=>a.slot-b.slot)
    bySlot.forEach((l,k)=>assert.ok(!k||l.mode>=bySlot[k-1].mode,s.name))
  }
})

test('Plate wheels sit outside the plate, apart, and every strike is drawn where its wheel touches the plate',()=>{
  for(const base of [...scenes(),{...presets[0],...withVoices(presets[0],88)},{...longArc,...withVoices(longArc,88)}]){
    const s=plate(base),lanes=plateLanes(s,w,h,R),H=R*plateSide,where=s.name+' '+s.count
    for(const l of lanes)assert.ok([l.cx,l.cy,l.r,l.spoke].every(Number.isFinite)&&l.r>0&&Math.max(Math.abs(l.cx),Math.abs(l.cy))-l.r>H,where)
    // Melody wheels never overlap.
    const tune=lanes.filter(l=>!l.bass)
    for(let a=0;a<tune.length;a++)for(let b=0;b<a;b++)
      assert.ok(Math.hypot(tune[a].cx-tune[b].cx,tune[a].cy-tune[b].cy)>=tune[a].r+tune[b].r-1e-9,where+' wheels '+a+' '+b)
    // The play point: the wheel's point nearest the plate.
    for(const hit of crossings({...s,trigger:'Top'},0,cycleBeats(s)/4)){
      const l=lanes[hit.i],[x,y]=lanePoint('Plate',l,phase(s,hit.i,hit.beat),w,h,R)
      const toward=[l.cx+l.r*Math.cos(l.spoke),l.cy+l.r*Math.sin(l.spoke)]
      assert.ok(Math.hypot(x-toward[0],y-toward[1])<1e-6*R,where+' voice '+hit.i)
      assert.ok(Math.max(Math.abs(x),Math.abs(y))<Math.max(Math.abs(l.cx),Math.abs(l.cy)),where)
    }
  }
})

test('the sand is a function of the beat: the same beat gives identical grains, however it is reached',()=>{
  for(const base of [presets[0],longArc,recallDiscovery(31337,55,6)]){
    const s=plate(base),lanes=plateLanes(s,w,h,R),c=cycleBeats(s),spb=playbackBpm(s)/60
    const beats=[.07,.31,.52,.9].map(f=>f*c)
    // Straight from the strikes, at each detail level.
    const direct=beats.map(b=>[0,3].map(level=>{
      const f=plateFrame(s,b,lanes,plateHits(s,b-5*plateTail(s)*spb,b),level)
      return hash(f.pos)+hash(f.owner)+hash(f.light)
    }).join())
    // Through the stage's cache of strikes, playing forward, then seeking back in another order.
    let cache
    const cached=b=>{cache=plateRecent(s,b,cache,s);const f=plateFrame(s,b,lanes,cache.hits,0),g=plateFrame(s,b,lanes,cache.hits,3);return [f,g].map(x=>hash(x.pos)+hash(x.owner)+hash(x.light)).join()}
    for(let j=0;j<40;j++)cached(beats[1]*j/40)
    assert.deepEqual([3,1,0,2].map(j=>cached(beats[j])),[3,1,0,2].map(j=>direct[j]),s.name)
    // Early in a scene the window of strikes is kept between frames too.
    const early=plateRecent(s,spb,undefined,s)
    assert.equal(plateRecent(s,1.5*spb,early,s),early,s.name)
    // Every grain stays on the plate.
    const f=plateFrame(s,beats[0],lanes,plateHits(s,0,beats[0]),0)
    assert.ok(f.pos.every(v=>Number.isFinite(v)&&v>=0&&v<=1),s.name)
  }
})

test('after a strike the sand gathers on the struck mode’s nodal lines',()=>{
  let cases=0,ratio=0
  for(const base of [presets[0],longArc,presets.find(p=>p.name==='Tidal Loom')]){
    const s=plate(base),lanes=plateLanes(s,w,h,R),spb=playbackBpm(s)/60,c=cycleBeats(s)
    const hits=crossings(s,0,c)
    // Strikes alone: nothing else for a tail before and 0.3 s after.
    const alone=hits.filter(x=>x.beat>2*plateTail(s)*spb&&!hits.some(y=>y!==x&&y.beat>x.beat-plateTail(s)*spb&&y.beat<x.beat+.3*spb)).slice(0,6)
    for(const x of alone){
      const k=lanes[x.i].mode,all=plateHits(s,0,x.beat+spb)
      const mean=f=>{let sum=0;for(let i=0;i<f.grains.n;i++)sum+=Math.abs(plateValue(k,f.pos[2*i],f.pos[2*i+1]));return sum/f.grains.n}
      const before=plateFrame(s,x.beat-.01*spb,lanes,all,1),after=plateFrame(s,x.beat+.3*spb,lanes,all,1)
      assert.equal(after.state.dominant,k,s.name+' voice '+x.i+': the struck mode is the loudest')
      assert.ok(mean(after)<mean(before),s.name+' voice '+x.i+' '+mean(after)+' vs '+mean(before))
      ratio+=mean(after)/mean(before);cases++
    }
  }
  assert.ok(cases>=8,String(cases))
  assert.ok(ratio/cases<.6,'on average the sand sits much nearer the lines: '+ratio/cases)
  // A quiet plate lets the sand spread again: long after the last strike every grain is home.
  const s=plate(presets[0]),lanes=plateLanes(s,w,h,R),late=plateFrame(s,10*cycleBeats(s),lanes,[],2)
  assert.deepEqual([...late.pos],[...late.grains.home])
})

test('the plate blooms when the voices meet, and only then',()=>{
  for(const base of [presets[0],longArc,presets.find(p=>p.name==='Tidal Loom'),recallDiscovery(31337,55,6)]){
    const s=plate(base),lanes=plateLanes(s,w,h,R),spb=playbackBpm(s)/60,c=cycleBeats(s),hits=plateHits(s,0,2*c)
    // Just after the cycle returns every voice has struck together: a full bloom that fades.
    const at=t=>plateState(s,c+t*spb,lanes,hits).together
    assert.ok(at(.1)>.85&&at(.1)>at(1)&&at(1)>at(3),s.name+' '+[at(.1),at(1),at(3)])
    // Between alignments, fewer than half the voices meet: no bloom.
    let quiet=0
    for(let j=1;j<20;j++)if(plateState(s,c*(.3+j*.02),lanes,hits).together===0)quiet++
    assert.ok(quiet>=15,s.name+' '+quiet)
  }
})

test('Singing Sand: a Plate preset of fourteen voices on consecutive turns that meets the calm bar and saves as it is',()=>{
  const s=presets.find(p=>p.name==='Singing Sand')
  assert.ok(s,'the preset exists')
  // Appended after the older presets: just after Pendulum Garden (newer pieces follow it).
  assert.equal(presets.indexOf(s),presets.findIndex(p=>p.name==='Pendulum Garden')+1,'appended after the older presets')
  assert.equal(s.view,'Plate')
  assert.equal(s.count,14)
  // Two bass voices, then twelve on consecutive turns, the fastest lowest.
  const melody=s.layers.slice(2,s.count)
  assert.deepEqual(melody.map(l=>l.turns),Array.from({length:12},(_,k)=>24-k))
  assert.ok(s.layers.slice(0,2).every(l=>l.role==='Bass'))
  const pitch=melody.map((_,k)=>basePitch(s,k+2))
  assert.ok(pitch.slice(0,6).every((p,k)=>!k||p>pitch[k-1])&&pitch.slice(6).every((p,k)=>!k||p>pitch[k+5]),JSON.stringify(pitch))
  assert.ok(melody.every(l=>['Vibraphone','Glass Bell'].includes(l.sound))&&s.shimmer>0)
  // The modes: bass (0,2) and (1,3), the melody the first family's next twelve, so every figure is mirrored.
  const lanes=plateLanes(s,w,h,R)
  assert.deepEqual(lanes.map(l=>l.mode).sort((a,b)=>a-b),Array.from({length:14},(_,k)=>k))
  const r=analyze(s)
  assert.equal(r.score,100,JSON.stringify(r.flags))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
})

// One frame through a recording canvas, as many-voices.test.mjs draws.
function recorder(){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,alpha:target.globalAlpha,style:target.strokeStyle});return {addColorStop(){}}}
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

test('Detail caps the sand at 6000, 4000, 2500 and 1200 grains, and every frame is finite at 88 voices',()=>{
  assert.deepEqual(detailCaps.grains,[6000,4000,2500,1200])
  const s=plate(presets[0]),lanes=plateLanes(s,w,h,R),b=cycleBeats(s)*.3,hits=plateHits(s,0,b)
  for(let level=0;level<4;level++){
    assert.equal(plateFrame(s,b,lanes,hits,level).grains.n,detailCaps.grains[level])
    const {ctx,calls}=recorder()
    drawPlate(ctx,s,b,R,lanes,['#ffffff','#ff0000'],hits,level,1)
    assert.equal(calls.filter(c=>c.key==='rect').length,detailCaps.grains[level],'level '+level)
  }
  for(const base of [presets[0],longArc,recallDiscovery(76,55,5)]){
    const big=plate({...base,...withVoices(base,88),shareRings:true}),calls=frame(big,cycleBeats(big)*.21)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+': finite drawing')
    // Captures draw in full: every grain, and a wheel per voice.
    assert.equal(calls.filter(c=>c.key==='rect').length,detailCaps.grains[0],big.name)
    const lanes=plateLanes(big,w,h,R)
    const wheels=calls.filter(c=>c.key==='arc'&&c.args[3]===0&&c.args[4]===2*Math.PI&&lanes.some(l=>l.cx===c.args[0]&&l.cy===c.args[1]&&l.r===c.args[2]))
    assert.ok(wheels.length>=88,big.name+' '+wheels.length)
    // Links draws nothing on Plate: the sand joins the voices.
    const strokes=x=>x.filter(c=>c.key==='lineTo'||c.key==='moveTo').length
    assert.equal(strokes(frame({...big,links:100},cycleBeats(big)*.21)),strokes(frame({...big,links:0},cycleBeats(big)*.21)),big.name)
  }
  // Nodal lines are traced once per mode and grid, and lie on the plate.
  const lines=plateLines(4,64)
  assert.ok(lines.length>40&&lines.length%4===0&&lines.every(v=>v>=0&&v<=1))
  assert.equal(plateLines(4,64),lines)
})

test('Plate is saved and validated, never drawn by Randomize or Discovery, and Keep look and Keep rhythm from it recall exactly',()=>{
  assert.ok(!geometries.includes('Plate')&&everyView.includes('Plate'))
  const s=plate(recallDiscovery(76,55,5))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Plates'}))
  assert.ok(validRandomRhythm({view:'Plate',bpm:60,cycle:64,turns:[3,4,5],phases:[0,90,180]}))
  const look=lookOf(s)
  assert.ok(validLook(look))
  for(const [version,make] of [[5,(n,o)=>discoveryV5(n,55,o)],[6,(n,o)=>discoveryV6(n,55,o)]]){
    for(const request of [{look},{keepRhythmFrom:s}]){
      const kept=make(4242,request)
      assert.equal(kept.view,'Plate','v'+version)
      const stored=JSON.parse(JSON.stringify(kept))
      assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept),'v'+version)
      assert.equal(JSON.stringify(recallDiscovery(4242,55,version,stored.discoveryOptions)),JSON.stringify(kept),'v'+version)
    }
  }
  // A silent voice (level 0) does not ring the plate.
  const hush=plate({...presets[0],layers:presets[0].layers.map((l,i)=>i===2?{...l,volume:0}:l)})
  assert.ok(plateHits(hush,0,cycleBeats(hush)).every(x=>x.i!==2&&x.force>0))
  assert.ok(plateHits(plate(presets[0]),0,cycleBeats(hush)).some(x=>x.i===2))
  // Notes and strikes do not read the view.
  const o=presets[0],p=plate(o)
  for(let i=0;i<o.count;i++)assert.deepEqual(note(p,i,3,1),note(o,i,3,1))
})
