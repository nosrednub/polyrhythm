// Up to 88 voices (maxVoices), one per key of a piano. Saved scenes keep exactly
// the layers they store; only raising the voice count adds layers (withVoices).
// Past 30 voices Melody shapes and ladders play in groups with distinct notes
// inside each, the stage draws thinner and the voice balance falls as 1/n.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets,makeScore,longArc,tidalLoom,withVoices,growGroups,expandScore,maxVoices,baseVoices,note,chordLength,palettes,scales} from '../src/engine/score.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {recallDiscovery,discoveryV3,discoveryV4} from '../src/engine/discovery.ts'
import {editLayers} from '../src/engine/layers.ts'
import {turns,rate} from '../src/engine/rhythm.ts'
import {layout,chordSlots,analyze} from '../src/engine/musicality.ts'
import {shapeGroup,shapeGroupSize,groupLow,groupHigh} from '../src/engine/shape.ts'
import {voiceBalance,voiceCap,phoneVoices} from '../src/engine/audio.ts'
import {windDownStages,gentleScene,soundingParts,nightDefaults} from '../src/engine/nightScene.ts'
import {crowd,trailSteps,voiceSlots,laneBand} from '../src/visualizers/lanes.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'

const json=s=>JSON.stringify(s)
const grow=(s,n)=>({...s,...withVoices(s,n)})
const seeds=n=>Array.from({length:n},(_,i)=>i*397%100000)

// ------------------------------------------------------------ saved scenes

test('validation accepts 12 to 88 stored layers and pads only those under 30',()=>{
  const base=makeScore('Sizes')
  for(const n of [12,13,20,29,30,31,60,88]){
    const s={...base,layers:Array.from({length:n},(_,i)=>({...base.layers[i%30]}))}
    const v=validateScore(structuredClone(s))
    assert.equal(v.layers.length,Math.max(n,baseVoices),String(n))
    assert.deepEqual(v.layers.slice(0,n),s.layers)
  }
  for(const n of [11,89])assert.throws(()=>validateScore({...base,layers:Array.from({length:n},()=>({...base.layers[0]}))}),String(n))
  // The count never exceeds what a scene stores.
  assert.throws(()=>validateScore({...base,count:31}))
  validateScore(grow(base,88))
  assert.throws(()=>validateScore({...grow(base,88),count:89}))
  // A 12-layer scene still expands to 30 exactly as before, and 30 or more stay as stored.
  const old={...structuredClone(tidalLoom),count:12};old.layers.length=12
  assert.equal(expandScore(old).layers.length,30)
  const big=grow(longArc,60)
  assert.equal(expandScore(big),big)
})

test('presets, discoveries and backups round-trip byte for byte',()=>{
  const frozen=JSON.parse(readFileSync(new URL('./fixtures/presets-0.10.json',import.meta.url),'utf8'))
  const saved=Array.isArray(frozen)?frozen:Object.values(frozen)
  assert.ok(saved.length>=10)
  const scenes=[...presets,...saved,...[1,2,3,4].flatMap(v=>seeds(25).map(seed=>recallDiscovery(seed,55,v)))]
  for(const s of scenes){
    // baseVoices layers, or as many as a larger scene shows (Many Voices, One Breath: 48).
    assert.equal(s.layers.length,Math.max(baseVoices,s.count),s.name)
    assert.equal(json(validateScore(JSON.parse(json(s)))),json(s),s.name)
  }
  const backup={format:'resonance-v1',favorites:scenes.slice(0,8),recent:scenes.slice(8,16),saved:scenes.slice(16,40),current:scenes[3]}
  const back=parseBackup(json(backup))
  for(const key of ['favorites','recent','saved'])assert.equal(json(back[key]),json(backup[key]))
  assert.equal(json(back.current),json(backup.current))
  // A grown scene round-trips too, at its own length.
  for(const n of [31,60,88]){
    const s=grow(longArc,n)
    assert.equal(json(validateScore(JSON.parse(json(s)))),json(s))
  }
})

// ------------------------------------------------------------ growing

test('withVoices: lowering and raising within the stored layers never touch them',()=>{
  const s=presets[0]
  assert.deepEqual(withVoices(s,4),{count:4})
  assert.deepEqual(withVoices(s,30),{count:30})
  assert.deepEqual(withVoices(s,1),{count:2})
  assert.equal(withVoices(s,200).count,maxVoices)
  // A scene shrunk back keeps every grown layer, so raising it again is free.
  const big=grow(s,70),small={...big,...withVoices(big,20)}
  assert.equal(small.layers,big.layers)
  assert.deepEqual(withVoices(small,70),{count:70})
})

test('withVoices: new layers are deterministic, continue the scene and leave the stored ones alone',()=>{
  for(const base of [presets[0],longArc,tidalLoom,recallDiscovery(4,55,4),recallDiscovery(197,55,3)]){
    const s=grow(base,88)
    assert.equal(json(s),json(grow(base,88)),base.name+' deterministic')
    assert.equal(s.layers.length,88)
    assert.deepEqual(s.layers.slice(0,30),base.layers,base.name+' stored layers')
    const top=[...base.layers].reverse().find(l=>l.role!=='Bass'&&l.role!=='Drum')
    for(const l of s.layers.slice(30)){
      assert.ok(Math.abs(l.pan)<=55&&l.volume===top.volume&&l.sound===top.sound,base.name)
      assert.equal(l.role,undefined);assert.equal(l.name,undefined);assert.equal(l.phase,0)
      assert.deepEqual(l.steps,top.steps)
      if(l.steps)assert.notEqual(l.steps,top.steps,'a copy, not shared')
    }
    validateScore(structuredClone(s))
    // Fixed turns continue the stored run: all distinct, new ones beyond every stored one.
    if(base.layers.every(l=>l.turns!==undefined)){
      const stored=Math.max(...base.layers.map(l=>l.turns))
      const fresh=s.layers.slice(30).map(l=>l.turns)
      assert.ok(fresh.every(n=>n>stored),base.name+' turns '+fresh)
      assert.equal(new Set(fresh).size,fresh.length)
    }
  }
  // Long Arc's turns fall from 33 to 4; new voices go faster than the fastest.
  assert.deepEqual(grow(longArc,33).layers.slice(30).map(l=>l.turns),[34,35,36])
  // Automatic speeds stay automatic and keep rising by voice.
  const auto=grow(presets[0],40)
  assert.ok(auto.layers.every(l=>l.turns===undefined))
  for(let i=1;i<40;i++)assert.ok(turns(auto,i)>=turns(auto,i-1))
})

test('a clean ladder grows copies of its melodic waves, so each new voice has a note',()=>{
  const g=growGroups(longArc.ladderGroups,88)
  assert.deepEqual(g.slice(0,5),longArc.ladderGroups)
  assert.equal(g.reduce((a,x)=>a+x.size,0),88)
  assert.ok(g.slice(5).every(x=>x.kind!=='spread'&&x.above===undefined&&x.copy===true))
  assert.ok(g.slice(0,5).every(x=>x.copy===undefined))
  // Copies are rebuilt from the scene's own groups, never copied again.
  assert.deepEqual(growGroups(growGroups(longArc.ladderGroups,31),88),g)
  for(const s of [longArc,tidalLoom,...seeds(12).map(seed=>recallDiscovery(seed,55,4)).filter(s=>!s.ensemble)]){
    const big=grow(s,88)
    assert.ok(big.ladderGroups.every(x=>x.size<=30))
    validateScore(structuredClone(big))
  }
  // Within the groups the scene already has, nothing changes.
  assert.equal(withVoices(longArc,20).ladderGroups,undefined)
})

// However the count rises (one voice at a time by arrow keys, a slow drag or Add, or in jumps),
// the scene that results is the same.
test('growing one voice at a time or in uneven jumps gives the same scene as one jump; Add the same timing',()=>{
  const kept=recallDiscovery(4,55,4)
  const short=discoveryV4(77,55,{rhythm:{view:'Pendulums',bpm:24,seconds:600,turns:[3,7,9,11,13,17,19]}})
  const scenes=[presets[0],longArc,tidalLoom,presets.find(p=>p.name==='Ember Dance'),short,
    ...seeds(8).map(seed=>recallDiscovery(seed,55,4)),...seeds(4).map(seed=>recallDiscovery(seed,55,3)),kept].filter(s=>!s.ensemble)
  for(const base of scenes){
    const jump=grow(base,88)
    let step=base
    for(let n=base.count+1;n<=88;n++)step={...step,...withVoices(step,n)}
    let uneven=base
    for(const n of [33,40,41,60,87,88])uneven={...uneven,...withVoices(uneven,n)}
    let added={...base,...withVoices(base,base.layers.length)}
    while(added.count<88){
      const r=editLayers(added,added.count-1,'Add')
      added={...added,layers:r.layers,count:r.count,...(r.ladderGroups?{ladderGroups:r.ladderGroups}:{})}
    }
    for(const [how,s] of [['one at a time',step],['uneven jumps',uneven]]){
      assert.equal(json({...s,count:88}),json(jump),base.name+' '+how)
    }
    // Add times every voice as the jump does; it picks its own new notes
    // (scale degree, and on a clean ladder voice groups that hold them).
    const timing=s=>json(s.layers.map(({degree,...l})=>l))
    assert.equal(timing(added),timing(jump),base.name+' Add')
    assert.equal(json({...added,layers:undefined,ladderGroups:undefined}),json({...jump,layers:undefined,ladderGroups:undefined}),base.name+' Add')
    if(jump.ladderGroups)assert.equal(added.ladderGroups.reduce((a,g)=>a+g.size,0),88,base.name+' Add groups')
    validateScore(structuredClone(jump))
    validateScore(structuredClone(added))
    assertGroups(jump,base.name+' grown')
    assertGroups(added,base.name+' grown by Add')
  }
})

test('Add and Duplicate reach 88 voices; the turns pattern can set them all',()=>{
  let s=makeScore('Grow')
  s={...s,count:30}
  for(let n=31;n<=88;n++){
    const r=editLayers(s,n%3?s.count-1:0,n%2?'Add':'Duplicate')
    s={...s,layers:r.layers,count:r.count}
    assert.equal(s.count,n);assert.equal(s.layers.length,n)
  }
  assert.equal(editLayers(s,0,'Add'),undefined)
  assert.equal(editLayers(s,5,'Duplicate'),undefined)
  const removed=editLayers(s,40,'Remove')
  assert.equal(removed.layers.length,88);assert.equal(removed.count,87)
  validateScore(structuredClone({...s,...removed}))
  // Growing a clean ladder by Add grows its groups as Orbital voices does.
  const a=editLayers({...longArc,...withVoices(longArc,30)},29,'Add')
  assert.equal(a.ladderGroups.reduce((x,g)=>x+g.size,0),31)
})

test('Shuffle steered past 30 voices builds valid scenes and keeps every unsteered number',()=>{
  for(const seed of seeds(30))for(const make of [discoveryV3,discoveryV4]){
    const s=make(seed,55,{notes:[60,88]})
    assert.ok(s.layers.length>=s.count)
    validateScore(structuredClone(s))
  }
  const rhythm={view:'Pendulums',bpm:24,seconds:600,turns:Array.from({length:50},(_,i)=>5+i)}
  for(const make of [discoveryV3,discoveryV4])validateScore(structuredClone(make(11,55,{rhythm})))
})

// ------------------------------------------------------------ pitch

// Melody voices between E2 and C7, bass from E1; within a group no two voices
// share a note and pitch rises with the voice order, at every chord.
// A v3 ladder reaches F7 by its own design (ladderCeiling + 3), and its copies with it.
function assertGroups(s,label){
  const top=s.discoveryVersion===3?103:96
  for(const beat of chordSlots(s)){
    const lay=layout(s,beat),groups=new Map()
    for(const v of lay){
      assert.ok(v.bass?v.midi>=28&&v.midi<=top:v.midi>=40&&v.midi<=top,`${label}: voice ${v.i} on ${v.midi}`)
      if(!groups.has(v.group))groups.set(v.group,[])
      groups.get(v.group).push(v)
    }
    for(const [g,list] of groups){
      const notes=list.map(v=>v.midi)
      assert.equal(new Set(notes).size,notes.length,`${label}: group ${g} shares a note ${notes}`)
      // With a sweep order a group's notes follow speed: the fastest lowest
      // (on a voice ladder only as composed; without one under any shape).
      const melody=list.filter(v=>!v.bass)
      if(s.sweepOrder==='Rising'&&((s.melodyShape??'As composed')==='As composed'||!s.ladder))melody.sort((a,b)=>rate(s,b.i)-rate(s,a.i)||a.i-b.i)
      for(let j=1;j<melody.length;j++)assert.ok(melody[j].midi>melody[j-1].midi,`${label}: group ${g} out of order ${melody.map(v=>v.midi)}`)
    }
  }
}
test('Melody shapes past 30 voices: equal groups, distinct notes in each, E2 to C7',()=>{
  const bases=[presets[0],presets.find(p=>p.name==='Midnight Rain'),longArc,presets.find(p=>p.name==='Ember Dance')]
  for(const n of [31,60,88])for(const melodyShape of ['Scale steps','Pentatonic','Chord arpeggio'])for(const base of bases){
    const s={...grow(base,n),melodyShape,progression:base.progression??[0,5,2,6]}
    const size=shapeGroupSize(s),voices=s.layers.slice(0,n).filter(l=>l.role!=='Bass'&&l.role!=='Drum').length
    if(voices<=30){assert.equal(size,undefined);continue}
    // As many notes as E2–C7 holds: about 33 in a seven-note scale, 23 in a pentatonic one.
    assert.ok(size>=12&&size<=34,`${base.name} ${melodyShape} ${n}: groups of ${size}`)
    // Groups as large as the register allows, and as even as they can be.
    assert.equal(Math.ceil(voices/size),new Set(Array.from({length:n},(_,i)=>shapeGroup(s,i)).filter(Boolean)).size)
    assertGroups(s,`${base.name} ${melodyShape} ${n}`)
    // Melodic motion keeps every group in register.
    for(const mode of ['Rise','Bounce'])for(let q=0;q<6;q++){
      const beat=q*chordLength(s)/4
      for(let i=0;i<n;i++){
        const m=note({...s,mode},i,0,beat).midi
        if(s.layers[i].role!=='Bass')assert.ok(m>=groupLow&&m<=groupHigh,`${base.name} ${mode} ${m}`)
      }
    }
  }
  // Every scale, two keys and two progressions: a chord arpeggio's groups fit
  // the chord with the fewest notes in register, so no chord leaves E2–C7.
  for(const scale of Object.keys(scales))for(const root of [0,9])for(const melodyShape of ['Scale steps','Pentatonic','Chord arpeggio'])
    for(const n of [60,88])for(const progression of [[0,5,2,6],[0,3,4,1,6,2,5]]){
      const b={...presets[0],scale,root,melodyShape,progression}
      assertGroups(grow(b,n),`${scale} ${root} ${melodyShape} ${n}`)
    }
  const prism=presets.find(p=>p.name==='Prism')
  assertGroups({...grow(prism,88),progression:[0,1,2]},'Prism 88')
  // Up to 30 voices a shape is the single run it always was.
  assert.equal(shapeGroupSize({...presets[0],count:30,melodyShape:'Pentatonic'}),undefined)
})

test('clean ladders and plain ladders past 30 voices: groups with their own notes',()=>{
  for(const n of [60,88]){
    assertGroups(grow(longArc,n),'Long Arc '+n)
    assertGroups(grow(tidalLoom,n),'Tidal Loom '+n)
    for(const seed of seeds(10)){
      const v4=recallDiscovery(seed,55,4)
      if(!v4.ensemble)assertGroups(grow(v4,n),`v4 ${seed} ${n}`)
    }
  }
  // A plain (v3) ladder repeats its melody rungs; copies never take its bass rungs.
  const v3=seeds(20).map(seed=>recallDiscovery(seed,55,3)).find(s=>!s.ensemble)
  const big=grow(v3,88),lay=layout(big,0),own=layout(v3,0)
  const bassRungs=new Set(own.filter(v=>v.bass).map(v=>v.midi))
  assert.ok(lay.filter(v=>v.i>=v3.count).every(v=>!bassRungs.has(v.midi)&&own.some(o=>o.midi===v.midi)))
  for(const g of new Set(lay.map(v=>v.group))){
    const notes=lay.filter(v=>v.group===g).map(v=>v.midi)
    assert.equal(new Set(notes).size,notes.length)
  }
})

test('the calm bar at 88 voices: no shared notes within a group, pitch in lane order',()=>{
  for(const s of [grow(longArc,88),{...grow(presets[0],88),melodyShape:'Pentatonic',seconds:600,bpm:60}]){
    const r=analyze(s,{seconds:120})
    assert.equal(r.pitch.duplicateVoices,0,s.name)
    assert.ok(r.pitch.order>=.8,s.name+' order '+r.pitch.order)
    assert.ok(r.pitch.low>=28&&r.pitch.high<=96,s.name)
  }
})

// ------------------------------------------------------------ drawing

// Draw one still frame through a recording canvas (as layout.test.mjs does).
const colours=Array.from({length:88},(_,i)=>'#'+(0x102030+i*0x020305).toString(16).padStart(6,'0'))
palettes.ManyVoicesTest=colours
function frame(s,view){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,stroke:target.strokeStyle,fill:target.fillStyle,width:target.lineWidth,alpha:target.globalAlpha});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  const canvas={width:1200,height:800,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:{...s,view,palette:'ManyVoicesTest',links:40},beat:()=>3,recent:[],playing:false,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}
test('the stage at 88 voices: every lane drawn in pitch order, thinner and smaller than at 30',()=>{
  assert.equal(crowd(30),1);assert.equal(crowd(12),1)
  assert.ok(Math.abs(crowd(88)-Math.sqrt(30/88))<1e-12)
  assert.equal(trailSteps(24,30),24);assert.equal(trailSteps(24,88),14);assert.equal(trailSteps(36,88),21)
  for(const base of [{...presets[0],melodyShape:'Pentatonic'},longArc]){
    const s=grow(base,88)
    const calls=frame(s,'Orbits')
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),'finite drawing')
    const rings=Array.from({length:88},(_,i)=>calls.find(c=>c.key==='ellipse'&&c.args[6]===2*Math.PI&&c.stroke===colours[i]))
    const melody=rings.map((c,i)=>i).filter(i=>s.layers[i].role!=='Bass')
    for(const i of melody){
      assert.ok(rings[i],base.name+' ring '+i)
      assert.ok(rings[i].width<1&&rings[i].alpha<.32,'thinner, fainter rings')
    }
    // Low inside: rings grow with pitch (ties keep voice order), within
    // each voice group's band of rings, bands in register order.
    const pitch=i=>note({...s,mode:'Fixed',chaos:0},i,0,0).midi
    const byRing=[...melody].sort((a,b)=>rings[a].args[2]-rings[b].args[2])
    for(let j=1;j<byRing.length;j++){
      const [a,b]=[byRing[j-1],byRing[j]]
      assert.ok(laneBand(s,b)>laneBand(s,a)||laneBand(s,b)===laneBand(s,a)&&pitch(b)>=pitch(a),base.name+' lane '+j)
    }
    assert.equal(new Set(melody.map(i=>rings[i].args[2])).size,melody.length,'every melody ring its own radius')
    // Bodies shrink with the crowd.
    const body=(c,i)=>c.filter(x=>x.key==='arc'&&x.fill===colours[i]).map(x=>x.args[2])
    const few=frame(base,'Orbits'),i=melody[0]
    assert.ok(Math.max(...body(calls,i))<Math.max(...body(few,i))*.7,'smaller bodies')
    // Pendulums: every melody voice has its own swing arc.
    const arcs=frame(s,'Pendulums').filter(c=>c.key==='arc'&&c.args[0]===0&&c.args[3]<Math.PI/2)
    assert.ok(melody.every(i=>arcs.some(c=>c.stroke===colours[i])))
  }
  // Links are drawn as a few batched paths, not a stroke per pair.
  const linked=frame({...grow(presets[0],88)},'Orbits').filter(c=>c.key==='stroke').length
  assert.ok(linked<88*30,String(linked))
  assert.deepEqual(voiceSlots(grow(presets[0],88)).slice().sort((a,b)=>a-b),Array.from({length:88},(_,i)=>i))
})

// ------------------------------------------------------------ sound

test('voice balance: unchanged to 30 voices, then 1/n, so 88 voices are no louder',()=>{
  for(let n=1;n<=30;n++)assert.equal(voiceBalance(n),Math.sqrt(7/n))
  assert.ok(Math.abs(voiceBalance(31)/voiceBalance(30)-30/31)<1e-12)
  assert.ok(Math.abs(voiceBalance(88)-Math.sqrt(7/30)*30/88)<1e-12)
  // Every voice sounding at once: the sum of levels grows no faster than √n past 30.
  assert.ok(88*voiceBalance(88)<=30*voiceBalance(30)*Math.sqrt(88/30)+1e-9)
  assert.equal(voiceCap({mobile:false}),maxVoices)
  assert.equal(voiceCap({mobile:true}),phoneVoices)
  assert.ok(phoneVoices>30&&phoneVoices<maxVoices)
})

test('Night with 88 voices: the Sleep mood thins them, then Wind down rests one voice a step',()=>{
  const s=grow(longArc,88)
  const stages=windDownStages(gentleScene(s,{...nightDefaults('Wind down',s)}),s)
  const parts=stages.map(soundingParts)
  // The Sleep mood thins 88 voices as it thins 30 (to about a quarter), then one rests per step.
  assert.ok(parts[0]>=12&&parts[0]<=40,String(parts))
  for(let j=1;j<parts.length;j++)assert.ok(parts[j]<=parts[j-1]&&parts[j-1]-parts[j]<=1,String(parts))
  assert.ok(parts.at(-1)<=4,String(parts))
  for(const stage of stages)validateScore(structuredClone(stage))
  const sleep=gentleScene(s,{...nightDefaults('Sleep sounds',s)},s)
  assert.ok(soundingParts(sleep)<88)
})
