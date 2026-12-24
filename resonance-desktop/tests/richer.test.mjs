// Richer and Simpler (src/engine/richer.ts): each level is one related layer, inside the calm bar, and comes away clean.
import test from 'node:test'
import assert from 'node:assert/strict'
import {full,maxLevels,richer,simpler} from '../src/engine/richer.ts'
import {analyze} from '../src/engine/musicality.ts'
import {alignClock,crossings,figureReturn,strikeRate} from '../src/engine/rhythm.ts'
import {validateScore} from '../src/engine/library.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {note,presets} from '../src/engine/score.ts'

const preset=name=>presets.find(p=>p.name===name)
const plain=s=>JSON.parse(JSON.stringify(s))
const misses=s=>analyze(s).checks.filter(c=>!c.pass).map(c=>c.id)
const melodic=l=>l.role!=='Bass'&&l.role!=='Drum'
// Every note voice i strikes in a stretch of the scene, as beat and pitch.
const line=(s,i)=>crossings(s,i,0,80).map(c=>c.beat.toFixed(6)+':'+note(s,i,c.k,c.beat).midi)
function climb(start,most=88){
  const all=[start],steps=[]
  for(let step;(step=richer(all.at(-1),most))&&steps.length<20;){all.push({...all.at(-1),...step.patch});steps.push(step)}
  return {all,steps}
}
test('every built-in scene climbs level by level: what plays stays, the calm bar holds, and Simpler walks back down exactly',()=>{
  for(const p of presets){
    const {all,steps}=climb(p),known=misses(p)
    assert.ok(steps.length<=maxLevels+1,p.name)
    if(!steps.length)assert.match(full(p),/\w{4}/,p.name)
    for(let n=1;n<all.length;n++){
      const s=all[n],was=all[n-1],where=p.name+' level '+n+', '+steps[n-1].what
      assert.deepEqual(plain(validateScore(plain(s))),plain(s),where+' saves and loads')
      assert.deepEqual(misses(s).filter(id=>!known.includes(id)),[],where+' stays calm')
      assert.ok(strikeRate(s)<=Math.max(3,strikeRate(p)),where)
      assert.ok(s.count<=88,where)
      if(steps[n-1].patch.layers){
        assert.equal(alignClock(s,0).period,alignClock(was,0).period,where+' comes round as before')
        assert.equal((figureReturn(s,0)??0).toFixed(6),(figureReturn(was,0)??0).toFixed(6),where)
        for(let i=0;i<was.count;i++)assert.deepEqual(line(s,i),line(was,i),where+' leaves voice '+(i+1)+' alone')
        const added=s.layers.slice(was.count,s.count)
        assert.ok(added.length>=2&&added.every(l=>Number.isInteger(l.turns)&&l.turns>0),where+' on whole turns')
        const notes=added.map((_,j)=>note({...s,chaos:0,unfold:undefined},was.count+j,0,0).midi)
        assert.ok(notes.every((m,j)=>!j||m>notes[j-1])&&(!melodic(added[0])||notes[0]>=40&&notes.at(-1)<=96),where+' rises: '+notes)
      }
    }
    for(let n=all.length-1;n>0;n--){
      const back=simpler(all[n])
      assert.deepEqual(plain({...all[n],...back.patch}),plain(all[n-1]),p.name+' level '+n+' comes away')
      assert.equal(JSON.stringify(plain({...all[n],...back.patch})),JSON.stringify(plain(all[n-1])),p.name)
    }
    assert.equal(simpler(p),undefined,p.name)
  }
})
test('discoveries climb too, and phones keep their voice cap',()=>{
  for(const [seed,version] of [[1182,7],[2364,6],[985,6],[3940,7]]){
    const s=recallDiscovery(seed,55,version),{all,steps}=climb(s,48)
    assert.ok(steps.length>0,version+' '+seed)
    assert.ok(all.slice(1).every(v=>v.count<=Math.max(48,s.count)),version+' '+seed)
    assert.deepEqual(plain({...all[1],...simpler(all[1]).patch}),plain(s))
  }
  const s={...preset('Quiet Symmetry')}
  assert.ok(climb(s,s.count+4).all.at(-1).count<=s.count+4)
})
test('Simpler keeps edits made since, and resting voices come back before new ones',()=>{
  const s=preset('Still Water'),step=richer(s),more={...s,...step.patch}
  const edited={...more,bpm:more.bpm+3,layers:more.layers.map((l,i)=>i?l:{...l,volume:31})}
  assert.deepEqual(plain({...edited,...simpler(edited).patch}),plain({...s,bpm:s.bpm+3,layers:s.layers.map((l,i)=>i?l:{...l,volume:31})}))
  const g=preset('Silk'),rested={...g,count:g.count-2},back=richer(rested)
  assert.match(back.what,/two voices that were resting/)
  assert.equal({...rested,...back.patch}.count,g.count)
  assert.deepEqual(plain({...rested,...back.patch,...simpler({...rested,...back.patch}).patch}),plain(rested))
})
test('a full pattern makes room: Three Choirs gains a fourth choir on a lap a third longer, at the same pace',()=>{
  const s=preset('Three Choirs'),step=richer(s,48),next={...s,...step.patch}
  assert.equal(step.what,'one more copy of every note, on a longer lap')
  assert.deepEqual([next.ensemble.copies,next.ensemble.lap],[4,67])
  assert.ok(Math.abs(strikeRate(next)/strikeRate(s)-1)<.05)
  assert.deepEqual(plain({...next,...simpler(next).patch}),plain(s))
})
test('with nothing to add, Richer says why',()=>{
  const s=preset('Low Tide'),one=l=>({...s,layers:s.layers.map((v,i)=>i?v:{...v,...l})})
  assert.equal(richer(one({solo:true})),undefined)
  assert.match(full(one({solo:true})),/Clear solos/)
  assert.match(full({...s,trigger:'Intersection'}),/Parts/)
  assert.match(full(preset('Prelude in C')),/every written note/)
  assert.match(full(climb(preset('Silk')).all.at(-1)),/five levels/)
  assert.equal(richer(preset('Ember Dance')),undefined)
  assert.match(full(preset('Ember Dance')),/Slow it with Pace/)
})
