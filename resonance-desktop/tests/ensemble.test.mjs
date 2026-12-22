import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,chordAt,note,effectiveSpeed} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {crossings} from '../src/engine/rhythm.ts'
import {conductor,population,orbitTiming,homeCamera,paths,ensembleDefaults} from '../src/engine/ensemble.ts'
import {Player} from '../src/engine/audio.ts'
import {parseBackup,validateScore} from '../src/engine/library.ts'

// The 0.10 Sixfold (scale-run phrases, 24 s lap) is the fixture here.
const demo=frozenPreset('Sixfold')
const scene=changes=>({...demo,ensemble:{...demo.ensemble,...changes}})
test('Sixfold finishes its outgoing phrase before the next chord',()=>{
  const s=scene({drift:0,noteDrift:0})
  assert.equal(chordAt(s,23.99).name,'Dm')
  assert.equal(chordAt(s,24).name,'B♭')
  assert.deepEqual(crossings(s,24,24.1),[{i:47,k:0,beat:24}])
  assert.equal(note(s,47,0,24).midi,note(s,7,0,4).midi)
  assert.equal(note(s,0,1,24.5).midi,note(s,0,0,.5).midi+8)
  assert.equal(chordAt(s,192).name,'Dm')
})
test('selected group, copy and slot drive harmony for a virtual hour despite drift',()=>{
  const s=scene({group:2,copy:2,slot:3,copies:3,drift:375})
  const i=conductor(s.ensemble)
  assert.equal(i,34)
  const hits=crossings(s,0,3600).filter(h=>h.i===i)
  assert.ok(hits.length>150)
  for(const [j,h] of hits.entries()){
    assert.equal(chordAt(s,h.beat-.001).index,j)
    assert.equal(chordAt(s,h.beat).index,j+1)
  }
  const scheduled=[],heard=[],ctx={currentTime:0},player=new Player(s)
  player.playing=true
  player.mixer={ctx,sustain:(_,b)=>scheduled.push(b),trigger:(_,id,k,t)=>{if(id===i)heard.push(t)}}
  for(let n=0;n<36000;n++){ctx.currentTime=n/10;player.tick()}
  assert.equal(heard.length,hits.length)
  heard.forEach((t,i)=>assert.ok(Math.abs(t-hits[i].beat)<1e-8))
  assert.equal(scheduled.length,heard.length+1)
  assert.equal(scheduled[0],0)
  heard.forEach((t,i)=>assert.ok(Math.abs(t-scheduled[i+1])<1e-8))
})
test('path and camera edits leave music and sound tails intact',()=>{
  const player=new Player(demo)
  player.playing=true
  player.mixer={ctx:{currentTime:2},stop:()=>assert.fail('audio interrupted'),mix(){}}
  for(const path of paths){
    const s={...scene({path,twist:57,depth:22,motion:'Reverse'}),camera:homeCamera}
    player.update(s)
    assert.deepEqual(crossings(s,0,25),crossings(demo,0,25))
  }
})
test('hold, interval, lap and silent chord changes are independent',()=>{
  const s=scene({clock:'Timer',interval:7})
  assert.equal(chordAt(s,14).index,2)
  assert.equal(chordAt(scene({clock:'Hold'}),36000).index,0)
  assert.equal(chordAt({...scene({clock:'Cycle'}),chordSpan:.25},12).index,2)
  const p=new Player(s)
  p.seek(18)
  p.update(scene({clock:'Timer',interval:7,lap:120}))
  assert.equal(p.beat(),18)
  const silent=scene({texture:'Notes only'})
  let heard=0
  const player=new Player(silent)
  player.playing=true
  player.mixer={ctx:{currentTime:24},sustain:()=>assert.fail('unwanted chord'),trigger(){heard++}}
  player.tick()
  assert.equal(heard,1)
  assert.equal(chordAt(silent,24).index,1)
})
test('custom degrees, descending scale, repeated copies and large populations',()=>{
  const s=scene({notes:64,copies:4,order:'Custom',motif:[1,3,5]})
  assert.equal(population(s.ensemble),1536)
  assert.deepEqual([0,1,2,3,64,256].map(i=>note(s,i,0).midi),[50,53,57,50,50,50])
  const down=scene({order:'Descending'})
  assert.ok(note(down,0,0).midi>note(down,1,0).midi)
  const speed=effectiveSpeed({...s,slowdown:1/32})
  assert.ok(population(s.ensemble)*speed/orbitTiming(s.ensemble,0,24).period<=96.00001)
  const saved={...s,camera:homeCamera}
  const backup={format:'resonance-v1',favorites:[saved],current:saved,recent:[],saved:[]}
  assert.deepEqual(parseBackup(JSON.stringify(backup)).favorites[0],saved)
  for(const bad of [{copies:1000},{group:7},{motif:[]},{interval:0},{clock:'unexpected'}])
    assert.throws(()=>validateScore(scene(bad)))
})
test('spacing leaves room between copies and the strike can open the new chord',()=>{
  const s=scene({spacing:50,drift:0,noteDrift:0,strikePitch:'Incoming'})
  const hits=crossings(s,0,25)
  assert.equal(hits[1].beat-hits[0].beat,.25)
  assert.equal(hits[8].beat-hits[7].beat,2.25)
  assert.equal(hits[47].beat,24)
  assert.equal(note(s,47,0,24).midi,note(s,47,0,23).midi+8)
})
test('Sixfold notes fan apart within a group and groups visibly drift in one lap',()=>{
  const p=demo.ensemble
  const turns=i=>p.lap/orbitTiming(p,i,p.lap).period
  const spread=360*Math.abs(turns(0)-turns(p.notes-1))
  const shift=360*Math.abs(turns(0)-turns(population(p)-p.notes))
  assert.ok(spread>=10&&shift>=10,`note spread ${spread}°, group shift ${shift}°`)
})
test('note drift and group drift can be used separately, copies repeat the same rates',()=>{
  const period=(patch,i)=>orbitTiming(scene({copies:2,...patch}).ensemble,i,24).period
  assert.equal(period({drift:0},0),period({drift:0},16))
  assert.equal(period({},0),period({},8))
  assert.ok(period({drift:0},0)<period({drift:0},7))
  assert.equal(period({noteDrift:0},0),period({noteDrift:0},7))
  assert.ok(period({noteDrift:0},0)<period({noteDrift:0},16))
  assert.equal(period({drift:0,noteDrift:0},0),24)
  assert.equal(period({},95),24)
})
test('the default pattern returns to its starting spacing after 100 laps',()=>{
  const p=demo.ensemble
  for(let i=0;i<population(p);i++){
    const {period,first}=orbitTiming(p,i,p.lap)
    const phase=b=>(b-first)/period
    const turns=phase(100*p.lap)-phase(0)
    assert.ok(Math.abs(turns-Math.round(turns))<1e-8)
  }
})
test('legacy templates retain the original group timing and new drift survives backup',()=>{
  const legacy=scene({drift:40})
  delete legacy.ensemble.noteDrift
  validateScore(legacy)
  for(let i=0;i<8;i++)assert.equal(orbitTiming(legacy.ensemble,i,24).period,24/1.004)
  assert.throws(()=>validateScore(scene({noteDrift:-1})))
  assert.throws(()=>validateScore(scene({drift:2501})))
  const current=scene({noteDrift:1600,drift:2100})
  assert.deepEqual(parseBackup(JSON.stringify({format:'resonance-v1',current,favorites:[],recent:[],saved:[]})).current,current)
})
test('group mute, volume and solo affect all copies without retiming the strike clock',()=>{
  const s=scene({copies:2,groupLayers:{0:{muted:true},1:{volume:0},3:{sound:'Glass',volume:72,pan:-50}}})
  const group=h=>Math.floor(h.i/16)
  const hits=crossings(s,0,24.001)
  assert.deepEqual([...new Set(hits.map(group))].sort(),[2,3,4,5])
  const solo=scene({...s.ensemble,soloGroup:3})
  assert.deepEqual(crossings(solo,0,24.001),hits.filter(h=>group(h)===3))
  assert.equal(chordAt(solo,24).index,1)
  assert.deepEqual(validateScore(solo),solo)
  for(const patch of [{soloGroup:6},{groupLayers:{0:{volume:101}}},{groupLayers:{1:{sound:'oops'}}},{groupLayers:{1:{role:'Drum'}}}]){
    assert.throws(()=>validateScore(scene(patch)))
  }
})

test('a straight strike line puts every lane\'s strike on one ray without changing timing',async()=>{
  const {ensembleLanes}=await import('../src/visualizers/ensemble.ts')
  const {ensembleDefaults,orbitTiming,homeCamera}=await import('../src/engine/ensemble.ts')
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
  for(const camera of [undefined,homeCamera])for(const path of ['Polygon','Circle','Star','Petals']){
    // A saved pattern from before strike lines has no field and must stay curved.
    const curved={...ensembleDefaults,path,twist:40,strikeLine:undefined}
    const straight={...curved,strikeLine:'Straight'}
    const gates=p=>ensembleLanes(p,camera,100).map(l=>l(0))
    const g=gates(straight),c=gates(curved)
    const bend=p=>Math.max(...p.slice(1,-1).map(v=>Math.abs(cross(p[0],p.at(-1),v))))
    assert.ok(bend(g)<1e-6,`${path} ${camera?'3D':'2D'} strike points are collinear`)
    assert.ok(bend(c)>1,`${path} curved twist still bends the strike line`)
    // Away from the strike point the twist is unchanged.
    const half=p=>ensembleLanes(p,camera,100).map(l=>l(.5))
    assert.deepEqual(half(straight),half(curved))
    for(let i=0;i<16;i++)assert.deepEqual(orbitTiming(straight,i,96),orbitTiming(curved,i,96))
  }
})

test('new patterns start with a straight strike line, older saved patterns keep the curve',async()=>{
  const {ensembleDefaults}=await import('../src/engine/ensemble.ts')
  assert.equal(ensembleDefaults.strikeLine,'Straight')
  assert.equal(demo.ensemble.strikeLine,'Straight')
  const old=JSON.parse(JSON.stringify(demo))
  delete old.ensemble.strikeLine
  assert.equal(validateScore(old).ensemble.strikeLine,undefined)
})

test('the default Custom phrase for new patterns repeats no note',()=>{
  const motif=ensembleDefaults.motif
  assert.equal(new Set(motif).size,motif.length,String(motif))
  assert.equal(motif.length,ensembleDefaults.notes)
})
