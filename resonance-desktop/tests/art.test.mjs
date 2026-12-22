import test from 'node:test'
import assert from 'node:assert/strict'
import {artOrigin,duplicateArt,artTransform,artClock} from '../src/engine/art.ts'
import {presets,chordAt,note} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {outline} from '../src/visualizers/ensemble.ts'
import {crossings} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {validateScore} from '../src/engine/library.ts'

// The 0.10 Sixfold (scale-run phrases, 24 s lap) is the fixture here.
const base=frozenPreset('Sixfold')
test('layer copies are independent, repeats use the same strike clock',()=>{
  const copy=duplicateArt(base,artOrigin)
  copy.rate=1.5;copy.repeats=5;copy.dx=.2
  copy.content.ensemble.path='Star'
  assert.equal(base.ensemble.path,'Polygon')
  const s={...base,stack:[artOrigin,copy]}
  assert.equal(artClock(s,copy).ratio,1.5)
  assert.equal(artTransform(copy,2).sx,.8*.85**2)
  assert.equal(artTransform(copy,2).x,copy.x+.4)
  assert.equal(duplicateArt(s,artOrigin).content.stack,undefined)
  const player=new Player(s),heard=[],ctx={currentTime:0}
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(_,i,k,t,b,master,art)=>heard.push({t,art:art.id})}
  for(let n=0;n<1200;n++){ctx.currentTime=n/20;player.tick()}
  const expected=crossings(copy.content,0,(ctx.currentTime+.12)*1.5)
  const played=heard.filter(h=>h.art===1)
  assert.equal(played.length,expected.length)
  played.forEach(({t},i)=>assert.ok(Math.abs(t-expected[i].beat/1.5)<1e-8))
  assert.equal(heard.length-played.length,crossings(base,0,ctx.currentTime+.12).length)
})
test('a custom outline keeps its gate on the first vertex in both directions',()=>{
  const anchors=[[.3,-.4],[1,.2],[.1,1],[-1,0]]
  for(const u of [-1,0,1,2])assert.deepEqual(outline({...base.ensemble,anchors},u),anchors[0])
  assert.deepEqual(outline({...base.ensemble,anchors},-.25),anchors[3])
})
test('bass offsets, chromatic chords, pad, arpeggio and shared bass follow the edited pitches',()=>{
  const s={...base,voicings:{0:{root:1,label:'maj9',tones:[0,4,7,11,14]}}}
  const chord=chordAt(s,0)
  assert.equal(chord.name,'C♯maj9')
  assert.deepEqual(chord.pad,[49,53,56,60,63])
  assert.deepEqual([0,1,2,3,4].map(i=>note(s,i,0,1).midi),chord.pad)
  assert.equal(chordAt({...s,bassOffset:4},0).bass,chord.bass+4)
  assert.equal(chordAt(s,24).name,chordAt(base,24).name)
  const voice={...s,ensemble:undefined,layers:s.layers.map(l=>({...l,role:'Bass',bassInterval:-7}))}
  assert.equal(note(voice,0,0).midi,42)
})
test('backup validation covers layers, vertices, pitch and recursion boundaries',()=>{
  const copy=duplicateArt(base,artOrigin)
  const s={...base,stack:[artOrigin,copy],voicings:{0:{root:6,label:'sus',tones:[0,5,7]}}}
  assert.deepEqual(validateScore(JSON.parse(JSON.stringify(s))),s)
  for(const patch of [{stack:[copy]},{stack:[artOrigin,{...copy,content:s}]},{stack:[artOrigin,{...copy,sx:-1}]},
    {voicings:{0:{root:6,label:'',tones:[]}}},{ensemble:{...s.ensemble,anchors:[[1,1]]}}])
    assert.throws(()=>validateScore({...s,...patch}))
})
test('radial repeats are evenly distributed around the layer center',()=>{
  const layer={...artOrigin,x:.2,y:-.1,repeats:4,radial:true,radius:.5}
  const positions=Array.from({length:4},(_,j)=>artTransform(layer,j))
  for(const v of positions)assert.ok(Math.abs(Math.hypot(v.x-.2,v.y+.1)-.5)<1e-10)
  assert.equal(positions[0].y,-.6)
  assert.equal(positions[1].x,.7)
})
test('a new strike vertex moves both the audible strike and the conductor across travel directions',()=>{
  for(const motion of ['Forward','Reverse','Alternate','Ease']){
    const p={...base.ensemble,anchors:[[0,-1],[1,0],[0,1],[-1,0]],anchorGate:1,motion}
    const s={...base,ensemble:p}
    const expected=motion==='Reverse'||motion==='Alternate'?18:6
    const hit=crossings(s,0,24).find(h=>h.i===47)
    assert.equal(hit.beat,expected)
    assert.equal(chordAt(s,expected-.001).index,0)
    assert.equal(chordAt(s,expected).index,1)
    assert.deepEqual(outline(p,p.anchorGate/p.anchors.length),[1,0])
  }
})
