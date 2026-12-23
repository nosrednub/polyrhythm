// Pitch layout (Visuals) and Melody shape (Music). Pitch layout only moves
// drawing; Melody shape only changes the pitch of melody voices that opt in.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {presets,note,palettes,scales,chordAt,pitchLayouts,melodyShapes,baseVoices} from '../src/engine/score.ts'
import {turns} from '../src/engine/rhythm.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore,parseBackup} from '../src/engine/library.ts'
import {artOrigin,duplicateArt,artClock,shareScene} from '../src/engine/art.ts'
import {pentatonicOf} from '../src/engine/shape.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {pale,laneBand} from '../src/visualizers/lanes.ts'
import {ensembleLanes,noteSlots} from '../src/visualizers/ensemble.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {crossingKeys,goldenScenes,timing,noteList} from '../scripts/pitch-golden.mjs'

const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const fixture=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'))
const layouts=[undefined,...pitchLayouts],shapes=[undefined,...melodyShapes]
const v3=Array.from({length:100},(_,n)=>recallDiscovery(n*997%100000,55,3))
const voiceScenes=[...presets.filter(p=>!p.ensemble&&!p.conversation&&!p.harmonograph&&!p.piece),...v3.filter(s=>!s.ensemble)]
const groupScenes=[...presets.filter(p=>p.ensemble),...v3.filter(s=>s.ensemble)]
// A voice's register as the listener hears it at the start, without motion.
const register=(s,i)=>note({...s,mode:'Fixed',chaos:0},i,0,0).midi
const melodic=(s,i)=>!['Bass','Drum'].includes(s.layers[i].role)
// Melody voices low to high: voice order, or by speed with a Rising sweep
// order and no voice ladder (the fastest lowest; see sweepRank).
const byPitch=(s,melody)=>s.sweepOrder==='Rising'&&!s.ladder?melody.slice().sort((a,b)=>turns(s,b)-turns(s,a)||a-b):melody

test('crossing times are bit-identical under every Pitch layout and Melody shape',()=>{
  // Captured before either setting existed (scripts/pitch-golden.mjs).
  const golden=fixture('layout-crossings.json'),keys=crossingKeys()
  assert.equal(keys.length,Object.keys(golden).length)
  keys.forEach(([name,s],j)=>{
    const pitchLayout=layouts[j%layouts.length],melodyShape=shapes[(j>>2)%4]
    for(const scene of [s,{...s,pitchLayout,melodyShape}]){
      const list=timing(scene)
      assert.deepEqual({count:list.length,sha256:hash(list)},golden[name],name+' '+pitchLayout+' '+melodyShape)
    }
  })
})
test('saved scenes without the new fields sound identical, and Pitch layout never changes sound',()=>{
  const golden=fixture('composed-notes.json'),scenes=goldenScenes()
  assert.equal(scenes.length,Object.keys(golden).length)
  scenes.forEach(([name,s],j)=>{
    for(const scene of [s,{...s,pitchLayout:pitchLayouts[j%3]},{...s,melodyShape:'As composed'}]){
      const list=noteList(scene)
      assert.deepEqual({count:list.length,sha256:hash(list)},golden[name],name)
    }
  })
  // Repeating groups ignore Melody shape.
  for(const s of groupScenes.slice(0,4))assert.equal(hash(noteList({...s,melodyShape:'Pentatonic'})),hash(noteList(s)))
})

// Draw one still frame through a recording canvas and read where each voice's
// own path was drawn: the orbit ellipse, or the pendulum's swing arc.
const colours=Array.from({length:88},(_,i)=>'#'+(0x203040+i*0x020305).toString(16).padStart(6,'0'))
palettes.LayoutTest=colours
function drawn(s,view){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{
      calls.push({key,args,stroke:target.strokeStyle})
      return {addColorStop(){}}
    }
  },set(target,key,value){target[key]=value;return true}})
  const canvas={width:1200,height:800,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  // Copies share rings strokes a shared lane once: read each voice's own lane.
  const player={score:{...s,view,palette:'LayoutTest',shareRings:undefined},beat:()=>0,recent:[],playing:false,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  const size=[]
  for(let i=0;i<s.count;i++){
    const ink=[colours[i],pale(colours[i])]
    const own=calls.find(c=>ink.includes(c.stroke)&&(view==='Orbits'?c.key==='ellipse'&&c.args[6]===2*Math.PI:c.key==='arc'&&c.args[0]===0&&c.args[3]<Math.PI/2))
    assert.ok(own,s.name+' voice '+i+' not drawn')
    size[i]=own.args[2]
  }
  return size
}
// With voice groups each group is one band of neighbouring lanes, bands in
// register order (laneBand), so pitch is ordered within each band.
function assertOrdered(s,size,direction,label){
  const voices=Array.from({length:s.count},(_,i)=>i).filter(i=>melodic(s,i)&&s.layers[i].role!=='Drum')
    .sort((a,b)=>size[a]-size[b])
  const pitch=voices.map(i=>register(s,i)),band=voices.map(i=>laneBand(s,i))
  for(let j=1;j<pitch.length;j++){
    assert.ok(direction*(band[j]-band[j-1])>=0,label+': lane '+j+' leaves its band ('+voices+')')
    if(band[j]===band[j-1])assert.ok(direction*(pitch[j]-pitch[j-1])>=0,label+': lane '+j+' plays '+pitch[j]+' after '+pitch[j-1]+' ('+voices+')')
  }
}
test('Low inside: inner orbits and short pendulums play low, in every preset and 100 v3 scenes',()=>{
  for(const s of voiceScenes)for(const view of ['Orbits','Pendulums']){
    // Path intersections place each orbit by its timing, so they keep voice order.
    if(view==='Orbits'&&s.trigger==='Intersection')continue
    assertOrdered(s,drawn(s,view),1,s.name+' '+view)
  }
})
test('High inside reverses the lanes and Voice order keeps the voice numbers',()=>{
  for(const s of [...presets.filter(p=>!p.ensemble&&!p.conversation&&!p.harmonograph&&!p.piece),...voiceScenes.slice(-12)])for(const view of ['Orbits','Pendulums']){
    if(view==='Orbits'&&s.trigger==='Intersection')continue
    assertOrdered(s,drawn({...s,pitchLayout:'High inside'},view),-1,s.name+' high '+view)
    const size=drawn({...s,pitchLayout:'Voice order'},view)
    const melody=size.map((_,i)=>i).filter(i=>s.layers[i].role!=='Bass')
    for(let j=1;j<melody.length;j++)assert.ok(size[melody[j]]>size[melody[j-1]],s.name+' voice order '+view)
  }
})
test('Prism now draws its lanes in pitch order',()=>{
  // The 0.10 Prism: Harmony 40 and Wander, before it took a Melody shape.
  const s=frozenPreset('Prism')
  const byIndex=Array.from({length:s.count},(_,i)=>register(s,i))
  // Harmony 40 leaves the voice numbers out of pitch order...
  assert.ok(byIndex.some((p,i)=>i&&p<byIndex[i-1]))
  // ...but not the drawing, and Voice order still shows the old jumps.
  for(const view of ['Orbits','Pendulums'])assertOrdered(s,drawn(s,view),1,'Prism '+view)
  assert.throws(()=>assertOrdered(s,drawn({...s,pitchLayout:'Voice order'},'Orbits'),1,'Prism'))
})
test('repeating groups: the lowest note of each phrase rides the inner lane',()=>{
  assert.ok(groupScenes.length>=5)
  for(const s of groupScenes){
    const p=s.ensemble
    for(const [pitchLayout,direction] of [[undefined,1],['High inside',-1]]){
      const scene={...s,pitchLayout},lanes=ensembleLanes(p,undefined,1,noteSlots(scene))
      const radius=lanes.map(l=>Math.hypot(l(0).x,l(0).y))
      const notes=radius.map((_,n)=>n).sort((a,b)=>radius[a]-radius[b])
      for(let j=1;j<notes.length;j++)
        assert.ok(direction*(note(s,notes[j],0,0).midi-note(s,notes[j-1],0,0).midi)>=0,s.name)
    }
    // Voice order keeps note 1 inside, as before.
    assert.deepEqual(noteSlots({...s,pitchLayout:'Voice order'}),Array.from({length:p.notes},(_,n)=>n))
    const old=ensembleLanes(p,undefined,1).map(l=>l(.3)),same=ensembleLanes(p,undefined,1,noteSlots({...s,pitchLayout:'Voice order'})).map(l=>l(.3))
    assert.deepEqual(same,old)
  }
  // v3 phrases descend from their fastest note, which used to sit inside.
  const v3group=groupScenes.find(s=>s.discoveryVersion===3)
  assert.equal(noteSlots(v3group)[0],v3group.ensemble.notes-1)
})

// Melody shapes: ordered, distinct, consonant pitches through chord changes and motion.
function scaleSteps(s,from,to){
  const inScale=n=>scales[s.scale].includes(((n-s.root)%12+12)%12)
  let count=0
  for(let n=Math.min(from,to)+1;n<=Math.max(from,to);n++)if(inScale(n))count++
  return Math.sign(to-from)*count
}
function sounding(s,beat,k=0){return Array.from({length:s.count},(_,i)=>note(s,i,k,beat).midi)}
const beatsOf=s=>{
  const span=(s.seconds?s.seconds*s.bpm/60:s.cycle)*(s.chordSpan??.5)
  return Array.from({length:40},(_,j)=>j*span*.37+.01)
}
// Up to baseVoices voices: past them a Melody shape plays in groups (many-voices.test.mjs).
const shapeScenes=[...presets.filter(p=>!p.ensemble&&!p.conversation&&!p.harmonograph&&!p.piece&&p.count<=baseVoices),...v3.filter(s=>!s.ensemble).slice(0,25)]
test('each Melody shape gives melody voices ascending, distinct pitches in voice order (by speed with a sweep order)',()=>{
  for(const base of shapeScenes)for(const melodyShape of melodyShapes.slice(1))for(const mode of ['Fixed','Rise','Fall','Bounce','Wander']){
    // Chaos, Harmony and pattern pitch shifts must not break the order.
    const s={...base,melodyShape,mode,chaos:70,harmony:20,
      layers:base.layers.map((l,i)=>({...l,steps:[{pitch:i%2?5:-4},{},{pitch:3}]}))}
    const melody=byPitch(s,Array.from({length:s.count},(_,i)=>i).filter(i=>melodic(s,i)))
    for(const beat of beatsOf(s))for(const k of [0,1,2]){
      const all=sounding(s,beat,k),p=melody.map(i=>all[i])
      for(let j=1;j<p.length;j++)assert.ok(p[j]>p[j-1],`${s.name} ${melodyShape} ${mode} beat ${beat}: ${p}`)
      assert.ok(p.every(x=>x>=24&&x<=108))
      if(melodyShape!=='Scale steps')for(let j=1;j<p.length;j++)
        assert.ok(p[j]-p[j-1]>=2,`${s.name} ${melodyShape} semitone ${p[j-1]} ${p[j]}`)
      // The same note at every turn of a voice: pitch follows position, not k.
      if(k)assert.deepEqual(p,melody.map(i=>note(s,i,0,beat).midi))
    }
  }
})
test('shaped pitches stay in the scale, the pentatonic subset or the chord',()=>{
  for(const base of shapeScenes.slice(0,24)){
    const scale=new Set(scales[base.scale].map(x=>(base.root+x)%12))
    const pent=new Set(pentatonicOf(scales[base.scale]).map(x=>(base.root+x)%12))
    for(const beat of beatsOf(base)){
      const melody=Array.from({length:base.count},(_,i)=>i).filter(i=>melodic(base,i))
      const pcs=shape=>melody.map(i=>note({...base,melodyShape:shape},i,0,beat).midi%12)
      if(!base.progression?.length||!base.voicings)assert.ok(pcs('Scale steps').every(pc=>scale.has(pc)),base.name)
      assert.ok(pcs('Pentatonic').every(pc=>pent.has(pc)),base.name)
      const chord=new Set(chordAt(base,beat).pad.map(p=>p%12))
      // With room for every voice, an arpeggio uses chord tones only.
      if(melody.length<=12)assert.ok(pcs('Chord arpeggio').every(pc=>chord.has(pc)),base.name+' '+beat)
    }
  }
  assert.deepEqual(pentatonicOf(scales.Major),[0,2,4,7,9])
  assert.deepEqual(pentatonicOf(scales.Minor),[0,3,5,7,10])
  assert.deepEqual(pentatonicOf(scales.Dorian),[0,3,5,7,10])
  assert.deepEqual(pentatonicOf(scales.Mixolydian),[0,2,4,7,9])
  for(const scale of Object.values(scales)){
    const p=pentatonicOf(scale)
    assert.ok(p.every((pc,j)=>j===0||pc-p[j-1]>1)&&12-p.at(-1)+p[0]>1)
  }
})
test('Chord arpeggio moves each voice to a nearby tone on chord changes',()=>{
  const means=[]
  for(const base of shapeScenes.filter(s=>s.progression?.length)){
    const s={...base,melodyShape:'Chord arpeggio',mode:'Fixed'}
    const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>melodic(s,i))
    let previous
    for(let j=0;j<12;j++){
      const beat=j?chordAt(s,0).end*j+.01:0,now=melody.map(i=>note(s,i,0,beat).midi)
      if(previous){
        const moves=now.map((p,r)=>Math.abs(p-previous[r]))
        // Never a leap of more than a major sixth, even between distant custom chords.
        assert.ok(Math.max(...moves)<=9,s.name+' moves '+moves)
        means.push(moves.reduce((a,b)=>a+b,0)/moves.length)
      }
      previous=now
    }
  }
  assert.ok(means.length>200)
  // On average a voice moves less than a semitone per chord change.
  assert.ok(means.reduce((a,b)=>a+b,0)/means.length<1,String(means.reduce((a,b)=>a+b,0)/means.length))
})
test('melodic motion moves the whole shaped set together',()=>{
  const s={...presets.find(p=>p.name==='Japanese Garden'),melodyShape:'Scale steps',mode:'Rise'}
  const lowest=beatsOf(s).map(b=>sounding(s,b)[0])
  assert.ok(new Set(lowest).size>1)
  for(const b of beatsOf(s)){
    const p=sounding(s,b),q=sounding({...s,mode:'Fixed'},b)
    // Every voice moves the same way, by the same number of scale steps.
    const steps=p.map((x,i)=>scaleSteps(s,q[i],x))
    assert.equal(new Set(steps).size,1,String(steps))
    const up=byPitch(s,p.map((_,i)=>i)).map(i=>p[i])
    assert.ok(up.every((x,i)=>!i||x>up[i-1]),String(up))
  }
})
test('Bass and Drum voices keep their own pitches under a Melody shape',()=>{
  for(const s of v3.filter(s=>!s.ensemble).slice(0,20)){
    const shaped={...s,melodyShape:'Chord arpeggio'}
    for(let i=0;i<s.count;i++)if(!melodic(s,i))
      for(const beat of [0,300,1234])assert.deepEqual(note(shaped,i,3,beat),note(s,i,3,beat))
  }
  const drum=structuredClone(presets[0]);drum.layers[2].role='Drum'
  assert.deepEqual(note({...drum,melodyShape:'Pentatonic'},2,1,9),note(drum,2,1,9))
})
test('both settings validate, survive a backup round trip and reach shape layers',()=>{
  const s={...presets[7],pitchLayout:'High inside',melodyShape:'Chord arpeggio'}
  assert.deepEqual(validateScore(structuredClone(s)),s)
  const text=JSON.stringify({format:'resonance-v1',favorites:[s],recent:[],saved:[],current:s})
  const back=parseBackup(text)
  assert.equal(back.current.pitchLayout,'High inside')
  assert.equal(back.favorites[0].melodyShape,'Chord arpeggio')
  for(const bad of [{pitchLayout:'Sideways'},{melodyShape:'Random'},{pitchLayout:3}])
    assert.throws(()=>validateScore({...structuredClone(presets[7]),...bad}))
  const copy=duplicateArt(presets[7],artOrigin)
  const stacked={...presets[7],stack:[artOrigin,copy]}
  const shared=shareScene(stacked,{melodyShape:'Pentatonic'})
  assert.equal(artClock(shared,shared.stack[1]).score.melodyShape,'Pentatonic')
})
test('musicality checker: shaped busy presets have no duplicate voices and pitch follows position',async()=>{
  const {analyze}=await import('../src/engine/musicality.ts')
  for(const name of ['Long Arc','Tidal Loom','Quiet Symmetry','First Rain','Crossing Light'])
    for(const melodyShape of ['Scale steps','Chord arpeggio','Pentatonic']){
      const r=analyze({...presets.find(p=>p.name===name),melodyShape})
      assert.equal(r.pitch.duplicateVoices,0,name+' '+melodyShape)
      assert.ok(r.pitch.order>=.8,name+' '+melodyShape+' order '+r.pitch.order)
      if(melodyShape!=='Scale steps')assert.equal(r.harmony.semitoneClusters,0,name+' '+melodyShape)
    }
})
