import test from 'node:test'
import assert from 'node:assert/strict'
import {artOrigin,duplicateArt,artClock,shareScene,soloShapes} from '../src/engine/art.ts'
import {presets,tidalLoom} from '../src/engine/score.ts'
import {Player} from '../src/engine/audio.ts'

const sixfold=presets.find(s=>s.name==='Sixfold')
function stacked(base,edit=c=>c){
  const copy=duplicateArt(base,artOrigin)
  copy.content=edit(copy.content)
  return {...base,stack:[artOrigin,copy]}
}

test('Music edits reach every shape, while instrument and untouched saved shapes keep their own values',()=>{
  const old=stacked({...tidalLoom,overlay:'Glass',attack:8,release:2300},c=>({...c,attack:300,sound:'Marimba',chaos:40}))
  // A saved scene is unchanged until a shared Music control is moved.
  assert.equal(artClock(old,old.stack[1]).score.attack,300)
  const s=shareScene(old,{attack:40,release:5000,blend:70,mode:'Bounce',harmony:20,overlay:undefined})
  const shape=artClock(s,s.stack[1]).score
  assert.deepEqual([shape.attack,shape.release,shape.blend,shape.mode,shape.harmony,shape.overlay],[40,5000,70,'Bounce',20,undefined])
  assert.ok('overlay' in s.stack[1].content)
  assert.equal(s.attack,40)
  assert.deepEqual([shape.sound,shape.chaos],['Marimba',40])
  const sound=shareScene(s,{sound:'Pad',space:10})
  assert.equal(sound.sound,'Pad')
  assert.equal(sound.stack[1].content.sound,'Marimba')
  assert.equal(sound.stack[1].content.space,s.stack[1].content.space)
  assert.equal(shareScene(tidalLoom,{attack:40}).stack,undefined)
})

async function mixer(t,score){
  const param=()=>({events:[],setTargetAtTime(...a){this.events.push(a)},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setValueCurveAtTime(){}})
  const pans=[]
  const node=()=>({connect:n=>n,disconnect(){},gain:param(),delayTime:param(),frequency:param(),Q:param(),pan:{},threshold:{},knee:{},ratio:{},attack:{},release:{},start(){},stop(){}})
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    currentTime=0;state='running';sampleRate=48000
    createGain=node;createConvolver=node;createDelay=node;createBiquadFilter=node;createWaveShaper=node
    createDynamicsCompressor=node;createOscillator=node
    createStereoPanner(){const n=node();pans.push(n.pan);return n}
    createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  }
  const p=new Player(score)
  await p.unlock()
  return {p,m:p.mixer,pans}
}
const bedOn=m=>m.bass.gain.events.at(-1)[0]>0&&m.pad.gain.events.at(-1)[0]>0

test('a solo in any shape silences shapes without one, and voice solos silence the bass and pad',async t=>{
  const solo=c=>({...c,layers:c.layers.map((v,i)=>({...v,solo:i===1}))})
  const heard=s=>{
    const player=new Player(s),art=new Set(),ctx={currentTime:0}
    player.playing=true
    player.mixer={ctx,sustain(){},swell(){},trigger:(_,i,k,t,b,master,layer)=>art.add(layer.id)}
    for(let n=0;n<400;n++){ctx.currentTime=n/20;player.tick()}
    return [...art].sort()
  }
  assert.deepEqual(heard(stacked(tidalLoom)),[0,1])
  assert.deepEqual(heard(stacked(tidalLoom,solo)),[1])
  assert.deepEqual(heard(solo(stacked(tidalLoom))),[0])
  // A muted shape cannot hold the solo for the others.
  const muted=stacked(tidalLoom,solo);muted.stack[1].mute=true
  assert.equal(soloShapes(muted),undefined)
  assert.deepEqual(heard({...muted,stack:[artOrigin,{...muted.stack[1],mute:false}]}),[1])
  const {p,m}=await mixer(t,stacked(tidalLoom))
  assert.ok(bedOn(m))
  p.update(stacked(tidalLoom,solo))
  assert.ok(!bedOn(m))
  // Single-layer scenes keep the original rule.
  p.update(solo(tidalLoom))
  assert.ok(!bedOn(m))
  p.update(tidalLoom)
  assert.ok(bedOn(m))
  // A group solo plays over the accompaniment but still rests the other shapes.
  const group=stacked(sixfold,c=>({...c,ensemble:{...c.ensemble,soloGroup:0}}))
  p.update(group)
  assert.ok(bedOn(m))
  assert.deepEqual([...soloShapes(group)],[1])
  assert.deepEqual(heard(group),[1])
})

test('an unset group pan keeps the automatic spread, and a set pan places the group',async t=>{
  const {m,pans}=await mixer(t,sixfold)
  const auto=i=>Math.round(55*Math.sin(i%sixfold.ensemble.notes*2.4))/100
  const pan=(groupLayers,i)=>{
    const before=pans.length
    m.trigger({...sixfold,ensemble:{...sixfold.ensemble,groupLayers}},i,0,1,0)
    return pans[before].value
  }
  for(const layer of [undefined,{},{pan:undefined},{volume:50}])
    for(const i of [0,1,2,3])assert.equal(pan({0:layer},i),auto(i))
  for(const i of [0,1,2,3])assert.equal(pan({0:{pan:-40}},i),-.4)
})
