// Ringing (an Individual-voices view, docs/compositions/ringing.md): under View rhythm's Method the
// voices that turn together ring changes, a new order every row, until they come round.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ringBell,bellPlace,bellOf,crossings,cycleBeats,phase,turns,figureReturn,returnLead,alignClock,alignMarks,heardMeeting} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {readLink,sceneOf,shareInfo} from '../src/engine/share.ts'
import {analyze} from '../src/engine/musicality.ts'
import {geometries,everyView} from '../src/engine/kits.ts'
import {makeViews} from '../src/engine/create.ts'
import {lanePoint} from '../src/visualizers/lanes.ts'
import {ringLanes,ringLap,ringEdges,ringTogether,ringDrawn,drawRinging} from '../src/visualizers/ringing.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const evensong=presets.find(p=>p.name==='Evensong')
const ringing=(s,method)=>({...s,view:'Ringing',trigger:method?'View':'Top',figure:method?{method}:undefined})
const melodic=(s,i)=>!['Bass','Drum'].includes(s.layers[i].role)
// Voices in the order they strike, a row a string of voice numbers.
const rowsOf=(s,from,to,below=Infinity)=>{const rows=new Map();for(const x of crossings(s,from,to))if(melodic(s,x.i)&&x.i<below)rows.set(x.k,[...rows.get(x.k)??[],x.i]);return [...rows.values()]}
const scenes=[evensong,longArc,recallDiscovery(76,55,5),presets.find(p=>p.name==='The Great Convergence')]

test('every row is a permutation, no row repeats before the bells come round, and no bell moves more than a place a row',()=>{
  for(const method of [1,2])for(const n of [2,3,4,5,6,7,8,11,12,17,24,88]){
    if(method===2&&n===88)continue
    const bells=Array.from({length:n},(_,b)=>ringBell(b,n,method)),{rows}=bells[0],seen=new Set(),at=method+' on '+n
    assert.equal(rows,n<3?2:method===2&&n>3?2*n*(n-1):2*n)
    let last
    for(let k=0;k<rows;k++){
      const row=bells.map(b=>bellPlace(b,k))
      assert.deepEqual([...row].sort((a,b)=>a-b),bells.map((_,j)=>j),at+' row '+k)
      assert.ok(!seen.has(row.join()),at+' repeats at row '+k);seen.add(row.join())
      if(last)assert.ok(row.every((p,b)=>Math.abs(p-last[b])<2),at+' row '+k)
      last=row
    }
    assert.deepEqual(bells.map(b=>bellPlace(b,rows)),bells.map((_,j)=>j),at+' comes round')
    assert.ok(last.every((p,b)=>Math.abs(p-b)<2),at+' into rounds')
  }
  // Plain Bob on six, as ringers write its first lead and the head of the next.
  const six=Array.from({length:6},(_,b)=>ringBell(b,6,2))
  assert.equal(Array.from({length:13},(_,k)=>six.map((b,j)=>[bellPlace(b,k),j+1]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')).join(' '),
    '123456 214365 241635 426153 462513 645231 654321 563412 536142 351624 315264 132546 135264')
})

test('Ringing strikes exactly as Orbits under every Note trigger, with Method off, and where no two voices turn together',()=>{
  for(const [name,s] of plateKeys())assert.deepEqual(fingerprint(onsets({...s,view:'Ringing'})),golden[name],name)
  for(const s of scenes)assert.deepEqual(onsets({...ringing(s),trigger:'View',figure:{share:1,knot:3}}),onsets(ringing(s)),s.name)
  assert.deepEqual(onsets(ringing(longArc,2)),onsets(ringing(longArc)))
  // It only reorders: each voice still strikes once a turn, and bass voices keep theirs.
  const C=cycleBeats(evensong),off=crossings({...evensong,figure:{}},0,C),on=crossings(evensong,0,C)
  const count=(l,i)=>l.filter(x=>x.i===i).length
  for(let i=0;i<evensong.count;i++)assert.equal(count(on,i),count(off,i))
  assert.deepEqual(on.filter(x=>!melodic(evensong,x.i)),off.filter(x=>!melodic(evensong,x.i)))
})

test('Evensong: sixty rows of its six bells, one strike at a time, no row twice, through quantize and swing, round exactly with the cycle',()=>{
  const C=cycleBeats(evensong)
  for(const patch of [{},{grid:.25},{swing:30},{grid:.25,swing:30}]){
    const s={...evensong,...patch},rows=rowsOf(s,0,C-1e-6,8),order=rows.map(r=>r.join())
    assert.equal(rows.length,60);assert.equal(new Set(order).size,60)
    rows.forEach((row,k)=>assert.deepEqual(row,[2,3,4,5,6,7].sort((a,b)=>bellPlace(bellOf(s,a),k)-bellPlace(bellOf(s,b),k)),JSON.stringify(patch)+' row '+k))
    assert.equal(rowsOf(s,C,2*C-1e-6,8).map(r=>r.join()).join(' '),order.join(' '))
  }
  const beats=crossings(evensong,0,C).filter(x=>melodic(evensong,x.i)&&x.i<8).map(x=>x.beat)
  assert.ok(beats.every((b,j)=>!j||b-beats[j-1]>C/420-1e-6))
  // Coming round is the full alignment; the ticks before it are where the first bell leads and the chord changes.
  assert.equal(figureReturn(evensong),C);assert.equal(returnLead(evensong),0)
  assert.ok(Math.abs(alignClock(evensong,C-1).lap-(C-1))<1e-9)
  const six={...evensong,count:8}
  assert.deepEqual(alignMarks(six,0,C).map(m=>[+(m.beat/C*5).toFixed(6),m.full]),[[0,true],[1,false],[2,false],[3,false],[4,false],[5,true]])
  assert.ok(Math.abs(heardMeeting(six,1).beat-C/5)<1e-9)
  assert.equal(analyze(evensong).score,100)
  // Rounds climb, within the melody's range.
  for(let j=0;j<5;j++){
    const pitch=[2,3,4,5,6,7].map(i=>note(evensong,i,0,(j+.1)*C/5).midi)
    assert.ok(pitch.every((m,k)=>m>=40&&m<=96&&(!k||m>pitch[k-1])),String(pitch))
  }
})

test('Ring together makes any scene one band, coming round when Full alignment says and not before',()=>{
  for(const base of scenes)for(const method of [1,2]){
    const s0=ringing(base,method),s={...s0,settle:undefined,...ringTogether(s0)},P=figureReturn(s),i=[...Array(s.count).keys()].find(i=>bellOf(s,i))
    const {n,rows}=bellOf(s,i),all=[...Array(s.count).keys()].filter(j=>melodic(s,j)),turn=turns(s,i)*P/cycleBeats(s)
    assert.equal(n,all.length)
    assert.ok(Math.abs(turn%rows)<1e-6,s.name+' '+turn)
    validateScore(structuredClone(s))
    // Without a bass clock of its own the return is the first time every bell is home.
    const bare={...s,layers:s.layers.map((l,j)=>melodic(s,j)?l:{...l,turns:turns(s,i)})}
    assert.ok(Math.abs(turns(s,i)*figureReturn(bare)/cycleBeats(s)-rows)<1e-6)
  }
})

test('each bell is drawn at its place in the row as it strikes, the ring closes at the coming round, and other voices touch their edge',()=>{
  const C=cycleBeats(evensong),wide=ringEdges.outer-ringEdges.inner
  assert.equal(ringLap(evensong,0),C)
  for(const s of [{...evensong,count:8},ringing(longArc),ringing(scenes[2])]){
    const from=cycleBeats(s),lap=ringLap(s,from)
    for(const x of crossings(s,from,from+cycleBeats(s)*.2).slice(0,80)){
      if(!melodic(s,x.i))continue
      const [px,py]=lanePoint('Ringing',ringLanes(s,w,h,R,x.beat)[x.i],phase(s,x.i,x.beat),w,h,R),bell=bellOf(s,x.i)
      const r=R*(bell?ringEdges.inner+wide*(bellPlace(bell,x.k)+.5)/bell.n:ringEdges.outer),a=2*Math.PI*x.beat/lap
      assert.ok(Math.hypot(px-r*Math.sin(a),py+r*Math.cos(a))<1e-3*R,s.name+' voice '+x.i)
    }
  }
})

test('Ringing draws a finite frame at 88 voices at every Detail level, and shows the part round the hand of a long course',()=>{
  const seen=[]
  const ctx=new Proxy({},{get:(t,key)=>key in t?t[key]:(...a)=>{seen.push(...a);return {addColorStop(){}}},set:(t,key,v)=>{t[key]=v;return true}})
  const crowd=ringing({...longArc,settle:undefined,...withVoices(longArc,88)},2),band={...crowd,...ringTogether(crowd)}
  for(const s of [evensong,crowd,band]){
    let last=Infinity
    for(let d=0;d<4;d++){
      drawRinging(ctx,s,1.31*cycleBeats(s),R,['#88aacc'],1,[],d)
      assert.ok(ringDrawn.points>0&&ringDrawn.points<=last&&ringDrawn.points<45000);last=ringDrawn.points
    }
    assert.equal(ringDrawn.closed,s===evensong)
  }
  assert.ok(seen.every(v=>typeof v!=='number'||Number.isFinite(v)))
})

test('Method is saved, validated and shared, and Ringing is never drawn by Randomize, Discovery or New scene',()=>{
  assert.deepEqual(validateScore(structuredClone(evensong)),evensong)
  for(const method of [0,3,1.5,'1'])assert.throws(()=>validateScore({...structuredClone(evensong),figure:{method}}),String(method))
  const at=new URL(shareInfo(evensong,'https://example.com/').url)
  assert.deepEqual(sceneOf(readLink(at.search,at.hash).link,55).figure,{method:2})
  assert.ok(everyView.includes('Ringing')&&!geometries.includes('Ringing')&&!makeViews.includes('Ringing'))
})
