import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,note} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {crossings,cycleBeats,lapBeats} from '../src/engine/rhythm.ts'
import {copiesTogether,ensembleRate,orbitTiming,population} from '../src/engine/ensemble.ts'
import {analyze,events} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {packScene,unpackScene} from '../src/engine/sceneLink.ts'
import {outline} from '../src/visualizers/ensemble.ts'

const three=['Three Choirs','Cloister','Fountain'].map(n=>presets.find(p=>p.name===n))
const turnsAt=(s,i,beat)=>{const {period,first}=orbitTiming(s.ensemble,i,lapBeats(s));return (beat-first)/period}
const off=x=>Math.abs(x-Math.round(x))
test('Copies part: copies start as one, part by whole laps and are one again exactly',()=>{
  const base=three[1],scenes=[...three]
  for(const lead of ['Evenly','Low notes first','High notes first'])for(const copies of [2,3,5])
    scenes.push({...base,ensemble:{...base.ensemble,copies,noteDrift:700,drift:333,groups:2,spacing:40,parting:{lead,by:3,laps:14}}})
  for(const s of scenes){
    const p=s.ensemble,cycle=cycleBeats(s),of=i=>i-Math.floor(i/p.notes)%p.copies*p.notes
    assert.equal(cycle,lapBeats(s)*p.parting.laps)
    let widest=0
    for(let i=0;i<population(p);i++){
      const whole=ensembleRate(p,i)*p.parting.laps
      assert.ok(off(whole)<1e-9&&whole>=1,'whole turns: '+whole)
      for(const beat of [0,cycle,cycle*3])assert.ok(off(turnsAt(s,i,beat)-turnsAt(s,of(i),beat))<1e-6,'one at '+beat)
      for(let q=.1;q<1;q+=.1)widest=Math.max(widest,off(turnsAt(s,i,cycle*q)-turnsAt(s,of(i),cycle*q)))
    }
    assert.ok(widest>.3,'parted: '+widest)
    // The same strikes in every reunion, with the same notes a whole progression later.
    const rows=from=>crossings(s,from,from+cycle).map(h=>h.i+' '+Math.round((h.beat-from)*1e4)).sort()
    assert.deepEqual(rows(cycle),rows(0))
  }
  // Low notes first: the lowest note's copies gain the most on it.
  const p=three[0].ensemble,gain=n=>Math.round((ensembleRate(p,n+p.notes)-ensembleRate(p,n))*p.parting.laps)
  assert.deepEqual([gain(0),gain(p.notes-1)],[3,1])
})
test('Copies part: absent, a pattern keeps its strikes; saved, bounded and refused when out of range',()=>{
  const old=frozenPreset('Sixfold')
  assert.equal(validateScore(structuredClone(old)).ensemble.parting,undefined)
  assert.equal(cycleBeats(old),lapBeats(old))
  assert.equal(copiesTogether(old.ensemble,0,24,0,.1),1)
  // Backups and share links keep it.
  for(const s of three)for(const back of [validateScore(structuredClone(s)),unpackScene(packScene(s),s.volume)])assert.deepEqual(back.ensemble,s.ensemble)
  const bad=change=>assert.throws(()=>validateScore({...structuredClone(three[0]),ensemble:{...three[0].ensemble,...change}}))
  bad({parting:{lead:'Sideways',by:1,laps:12}});bad({parting:{lead:'Evenly',by:0,laps:12}});bad({parting:{lead:'Evenly',by:1,laps:1000}})
  // Fast drifts belong to parting alone.
  bad({parting:undefined})
})
test('Copies part: copies struck together share the level of one richer note',()=>{
  const s=three[1],p=s.ensemble,lap=lapBeats(s),level=beat=>copiesTogether(p,0,lap,beat,.12)
  assert.deepEqual([0,4,12].map(n=>Math.round(level(n*lap)*1e6)/1e6),[3,1,3])
  // Fused: the same pitch from copies of one note, never one voice twice or two notes in unison.
  const on=(i,written,midi)=>({i,written,midi})
  assert.equal(events([on(0,0,60),on(20,0,60),on(40,0,60),on(1,1,60),on(2,2,64),on(2,2,64)]).length,4)
})
test('Square, Rectangle and Cross: straight sides, soft corners, one steady pace',()=>{
  for(const path of ['Square','Rectangle','Cross']){
    const at=u=>outline({path,sides:4},u),n=2400,step=Array.from({length:n},(_,j)=>{const a=at(j/n),b=at((j+1)/n);return [b[0]-a[0],b[1]-a[1]]})
    const pace=step.map(v=>Math.hypot(...v)),mean=pace.reduce((a,b)=>a+b)/n
    assert.ok(pace.every(v=>v>mean*.97&&v<mean*1.03),path+' pace')
    const straight=step.filter(v=>Math.min(Math.abs(v[0]),Math.abs(v[1]))<1e-9).length/n
    assert.ok(straight>.6&&straight<.95,path+' straight '+straight)
    // Nowhere a sharp corner, closed, and the same mirrored left to right.
    for(let j=0;j<n;j++){const a=step[j],b=step[(j+1)%n];assert.ok((a[0]*b[0]+a[1]*b[1])/pace[j]/pace[(j+1)%n]>.99)}
    for(const u of [0,.07,.2,.31,.48]){const a=at(u),b=at(1-u);assert.ok(Math.abs(a[0]+b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9)}
  }
})
test('Three Choirs, Cloister and Fountain: sixty notes, one pitch each, calm, and back as one',()=>{
  for(const s of three){
    const p=s.ensemble,r=analyze(s,{seconds:600})
    assert.ok(population(p)>=60,s.name)
    for(let beat=0;beat<cycleBeats(s);beat+=lapBeats(s)){
      const pitches=Array.from({length:p.notes},(_,n)=>note(s,n,0,beat+.01).midi)
      assert.equal(new Set(pitches).size,p.notes,s.name+' at '+beat)
      assert.ok(Math.min(...pitches)>=40&&Math.max(...pitches)<=96,s.name+' range')
    }
    assert.equal(r.score,100,s.name+' '+JSON.stringify(r.flags))
  }
})
