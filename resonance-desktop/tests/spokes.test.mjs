// Spokes (an Individual-voices view): each voice moves in and out along its
// own spoke, within its own band, and plays at the rim of the band. Copies of
// a voice group are arms evenly round the centre. Timing pins are in
// fixtures/view-spokes.json (scripts/view-spokes-golden.mjs); the older views
// keep theirs in view-rhythms.json and view-figures.json, unchanged.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note} from '../src/engine/score.ts'
import {discoveryV5,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {lookOf,validLook} from '../src/engine/kits.ts'
import {spokeLanes,lanePoint,basePitch,hasCopies,voiceGroup} from '../src/visualizers/lanes.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {spokeKeys} from '../scripts/view-spokes-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-spokes.json',import.meta.url),'utf8'))
const round=(x,d=6)=>Math.round(x*10**d)/10**d+0
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const melody=(s,i)=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
// The second cycle, from an odd fraction past its start (Long Arc glides its offsets over the first).
const cycle=s=>{const c=cycleBeats(s);return crossings(s,1.137*c,2.137*c)}
const within=(s,h)=>{const p=phase(s,h.i,h.at??h.beat);return round(p-Math.floor(p+1e-9))}
const spokes=s=>({...s,view:'Spokes'})
const scenes=()=>[recallDiscovery(76,55,5),recallDiscovery(69739,55,5),discoveryV5(394,55),longArc,presets[0],presets.find(p=>p.name==='Tidal Loom')]

test('Spokes strikes exactly as pinned under every Note trigger',()=>{
  const keys=spokeKeys(),problems=[]
  assert.deepEqual(keys.map(([name])=>name).sort(),Object.keys(golden).sort(),
    'The scenes or triggers changed. Pin new ones with node scripts/view-spokes-golden.mjs pin; never drop a pinned one.')
  for(const [name,s] of keys){
    const got=fingerprint(onsets(s)),want=golden[name]
    if(JSON.stringify(got)!==JSON.stringify(want))problems.push(name+': '+want.count+' strikes pinned, now '+got.count)
  }
  if(problems.length)assert.fail('Spokes strike times moved:\n  '+problems.join('\n  ')+
    '\nFix the engine, or repin for a deliberate change recorded in resonance-desktop/REGRESSION.md.')
})

test('Spokes plays once a turn at the rim, rim and hub under Follow geometry, and keeps the plain gate under View rhythm',()=>{
  for(const base of scenes()){
    const s={...spokes(base),trigger:'Top'},list=cycle(s)
    // Once a turn: every voice strikes its turns once a cycle, at the rim (phase 0).
    // (Step patterns may rest a pass.)
    if(!s.layers.some(l=>l.steps))for(let i=0;i<s.count;i++)assert.equal(list.filter(h=>h.i===i).length,turns(s,i),s.name+' voice '+i)
    assert.ok(list.every(h=>within(s,h)===0),s.name)
    // The same moments as Cascade and Orbits at the play point.
    const times=x=>crossings(x,0,cycleBeats(x)*1.3).map(h=>[h.i,round(h.beat,6)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
    assert.deepEqual(times(s),times({...s,view:'Cascade'}),s.name)
    assert.deepEqual(times(s),times({...s,view:'Orbits'}),s.name)
    // Follow geometry: the rim and the hub end, twice a turn.
    const g={...s,trigger:'Geometry'},both=cycle(g)
    assert.ok(both.every(h=>[0,.5].includes(within(g,h))),s.name)
    // (Each voice may gain or lose one at the window's edges.)
    assert.ok(Math.abs(both.length-2*list.length)<=s.count,s.name)
    // View rhythm has no figure on Spokes yet: the plain gate.
    assert.deepEqual(times({...s,trigger:'View'}),times(s),s.name)
  }
})

test('Spokes lanes: rims rise with pitch along each arm, every strike lands on its rim, the bass sits inside',()=>{
  for(const base of scenes()){
    for(const shareRings of [undefined,true]){
      const s={...spokes(base),shareRings},lanes=spokeLanes(s,w,h,R),where=s.name+(shareRings?' shared':'')
      assert.equal(lanes.length,s.count)
      for(const l of lanes)assert.ok([l.spoke,l.rim,l.depth].every(Number.isFinite)&&l.rim<=R&&l.depth>0&&l.rim-l.depth>0,where)
      // Every strike is drawn at the rim of its band: as far out as the lane reaches.
      for(const hit of crossings(s,0,cycleBeats(s)/4)){
        const [x,y]=lanePoint('Spokes',lanes[hit.i],phase(s,hit.i,hit.beat),w,h,R)
        assert.ok(Math.abs(Math.hypot(x,y)-lanes[hit.i].rim)<1e-6*R,where+' voice '+hit.i)
      }
      // Low inside: within each voice group the rim rises with pitch.
      const groups=new Map()
      for(let i=0;i<s.count;i++)if(!lanes[i].bass)groups.set(voiceGroup(s,i),[...groups.get(voiceGroup(s,i))??[],i])
      for(const list of groups.values()){
        const placed=list.map(i=>({pitch:basePitch(s,i),rim:round(lanes[i].rim,6)})).sort((a,b)=>a.pitch-b.pitch||a.rim-b.rim)
        placed.forEach((v,k)=>assert.ok(!k||v.rim>placed[k-1].rim||v.pitch===placed[k-1].pitch,where+' '+JSON.stringify(placed)))
      }
      // Bass bodies breathe inside the melody's bands.
      const inner=Math.min(...lanes.filter(l=>!l.bass).map(l=>l.rim-l.depth))
      for(const l of lanes.filter(l=>l.bass))assert.ok(l.rim<=inner+1e-9,where)
    }
  }
})

test('Spokes arms: copies sit evenly round the centre and, with Copies share rings, at equal rims',()=>{
  let arms=0
  const voiced=[1,2,3,4,5,6,7,8,9,10].map(k=>discoveryV5(k*389,55)).filter(s=>!s.ensemble)
  for(const base of [recallDiscovery(76,55,5),recallDiscovery(69739,55,5),...voiced]){
    for(const zero of [false,true]){
      const plain=spokes(zero?{...base,layers:base.layers.map(l=>({...l,phase:0}))}:base)
      const s={...plain,shareRings:true},lanes=spokeLanes(s,w,h,R),off=spokeLanes(plain,w,h,R),where=s.name+(zero?' zero':'')
      // Groups that are copies: the same turns, voice for voice.
      const runs=new Map()
      s.ladderGroups.forEach((g,k)=>{
        const from=s.ladderGroups.slice(0,k).reduce((a,x)=>a+x.size,0),voices=Array.from({length:g.size},(_,x)=>from+x).filter(i=>i<s.count&&melody(s,i))
        if(!voices.length)return
        const key=voices.map(i=>turns(s,i)).join();runs.set(key,[...runs.get(key)??[],voices])
      })
      for(const run of runs.values()){
        const G=run.length
        if(G<2)continue
        arms++
        // Copies at one angle share too: each has its own spoke.
        assert.ok(hasCopies(s),where)
        // The arm's middle angle: evenly round the circle, 1/G of a turn apart.
        const centre=run.map(v=>{const a=v.map(i=>lanes[i].spoke);return (Math.min(...a)+Math.max(...a))/2})
        const turn=centre.map(a=>((a/(2*Math.PI))%1+1)%1).sort((a,b)=>a-b)
        turn.forEach((a,j)=>assert.ok(Math.abs(a-turn[0]-j/G)<1e-9,where+' arms '+turn))
        // Shared: the k-th voice of each arm (by pitch) at one rim; off: rims of their own.
        const byPitch=v=>v.slice().sort((a,b)=>basePitch(s,a)-basePitch(s,b)||a-b)
        for(let k=0;k<run[0].length;k++){
          assert.equal(new Set(run.map(v=>round(lanes[byPitch(v)[k]].rim))).size,1,where+' rim '+k)
          assert.equal(new Set(run.map(v=>round(off[byPitch(v)[k]].rim))).size,G,where+' own rim '+k)
        }
      }
      // Drawing only: strikes and notes are the same with the switch on.
      const end=cycleBeats(s)/5
      assert.deepEqual(crossings(s,0,end),crossings(plain,0,end),where)
      for(let i=0;i<s.count;i++)assert.deepEqual(note(s,i,3,1),note(plain,i,3,1))
    }
  }
  assert.ok(arms>=10,String(arms))
})

// One frame through a recording canvas, as many-voices.test.mjs draws.
function frame(s){
  const calls=[]
  const ctx=new Proxy({},{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,alpha:target.globalAlpha});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  const canvas={width:w,height:h,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>cycleBeats(s)/7,recent:[],playing:false,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}

test('Spokes at 88 voices: every voice on its own spoke and band, one finite frame with a ring per band',()=>{
  for(const base of [presets[0],longArc,recallDiscovery(76,55,5)]){
    const s=spokes({...base,...withVoices(base,88),shareRings:true}),lanes=spokeLanes(s,w,h,R)
    assert.equal(lanes.length,88)
    assert.equal(new Set(lanes.map(l=>round(l.spoke,4)+' '+round(l.rim,4))).size,88,s.name+': no two voices share a spoke and a band')
    const calls=frame(s)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),s.name+': finite drawing')
    // A faint ring per band (shared bands once), centred on the stage.
    const rings=calls.filter(c=>c.key==='arc'&&c.args[0]===0&&c.args[1]===0&&c.args[4]===2*Math.PI&&c.alpha<.1).length
    const bands=new Set(lanes.filter(l=>!l.bass).map(l=>l.slot)).size
    assert.ok(rings>=bands&&rings<=bands+8,s.name+' '+rings+' rings for '+bands+' bands')
  }
})

test('Spokes is saved and validated, and Keep look from a Spokes scene builds a scene that recalls exactly',()=>{
  const s=spokes(recallDiscovery(76,55,5))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Spoke'}))
  const look=lookOf(s)
  assert.ok(validLook(look))
  const kept=discoveryV5(4242,55,{look})
  assert.equal(kept.view,'Spokes')
  const stored=JSON.parse(JSON.stringify(kept))
  assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept))
  assert.equal(JSON.stringify(recallDiscovery(4242,55,5,stored.discoveryOptions)),JSON.stringify(kept))
  // A group that is not a copy keeps every voice apart round the circle.
  const lone=spokes(presets[0]),lanes=spokeLanes(lone,w,h,R),voices=Array.from({length:lone.count},(_,i)=>i)
  const a=voices.map(i=>((lanes[i].spoke/(2*Math.PI))%1+1)%1).sort((x,y)=>x-y)
  a.forEach((x,j)=>assert.ok(!j||Math.abs(x-a[j-1]-1/lone.count)<1e-9))
})
