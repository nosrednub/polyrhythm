// The Christmas scenes (docs/compositions/christmas.md): each tune is really played, and each idea really happens.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chordAt,note,presets,scales} from '../src/engine/score.ts'
import {alignClock,crossings,cycleBeats,turns} from '../src/engine/rhythm.ts'
import {readTune,tunes} from '../src/engine/carols.ts'
import {analyze} from '../src/engine/musicality.ts'
import {pieceSource} from '../src/engine/pieces.ts'
import {validateScore} from '../src/engine/library.ts'

const names=['Silent Night','Shchedryk','Veni Emmanuel','Greensleeves','In the Bleak Midwinter','Star over Bethlehem']
const scene=name=>presets.find(p=>p.name===name)
// What the chosen voices play over [from, to), as [share of the span, MIDI note], in time order.
const line=(s,voices,from,to)=>crossings(s,from-1e-6,to-1e-6).filter(h=>voices(h.i)&&!s.layers[h.i].steps?.[h.k%s.layers[h.i].steps.length]?.rest)
  .map(h=>[(h.beat-from)/(to-from),note(s,h.i,h.k,h.beat).midi]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
const table=(text,move=x=>x)=>{const t=readTune(text),end=t.at(-1)[0]+t.at(-1)[1];return t.map(([b,,m])=>[b/end,move(m)])}
const same=(got,want,at)=>{
  assert.deepEqual(got.map(x=>x[1]),want.map(x=>x[1]),at+': the notes')
  got.forEach(([t],j)=>assert.ok(Math.abs(t-want[j][0])<1e-4,at+': note '+j+' at '+t+', not '+want[j][0]))
}

test('Christmas scenes: six, last in the list, valid, twelve or more notes each, and only the pieces’ chord pace misses the calm bar',()=>{
  assert.deepEqual(presets.slice(-6).map(p=>p.name),names)
  for(const name of names){
    const s=scene(name)
    validateScore(JSON.parse(JSON.stringify(s)))
    assert.ok(new Set(crossings(s,0,cycleBeats(s)).map(h=>note(s,h.i,h.k,h.beat).midi)).size>=12,name)
    assert.deepEqual(analyze(s).checks.filter(c=>!c.pass).map(c=>c.id),s.piece?['chordMin']:[],name)
  }
})
test('the tunes begin as people sing them',()=>{
  // Scale steps above the keynote, written out here from how the opening line is sung, not from carols.ts.
  const opening={silentNight:[7,9,7,4,7,9,7,4],greensleeves:[3,5,7,8,7,5,2],veni:[0,3,7,7,7,5,8,7,5,3],cranham:[4,5,7,4,2,0]}
  const key={silentNight:58,greensleeves:64,veni:62,cranham:65}
  for(const [name,want] of Object.entries(opening))assert.deepEqual(readTune(tunes[name]).slice(0,want.length).map(([,,m])=>m-key[name]),want,name)
})
test('Veni Emmanuel: two choirs sing the whole tune, 8 times against 7, parting and meeting once a cycle',()=>{
  const s=scene('Veni Emmanuel'),B=cycleBeats(s),choir=n=>i=>s.layers[i].written&&turns(s,i)===n
  for(const v of [0,3,7])same(line(s,choir(8),v*B/8,(v+1)*B/8),table(tunes.veni,m=>m-12),'low choir, verse '+(v+1))
  for(const v of [0,3,6])same(line(s,choir(7),v*B/7,(v+1)*B/7),table(tunes.veni),'high choir, verse '+(v+1))
  assert.ok(Math.abs(alignClock(s,0).period-B)<1e-6)
})
test('In the Bleak Midwinter: the tune plays alone, then in sixths, and rests between',()=>{
  const s=scene('In the Bleak Midwinter'),B=cycleBeats(s),scale=scales.Major,tune=i=>s.layers[i].written
  const lower=m=>{const n=m-65,d=scale.indexOf((n%12+12)%12)+7*Math.floor(n/12)-5;return 65+scale[(d%7+7)%7]+12*Math.floor(d/7)}
  for(const turn of [0,1,2,3,4]){
    const got=line(s,tune,turn*B/5,(turn+1)*B/5)
    if(turn===0)same(got,table(tunes.cranham),'first time')
    else if(turn===3)same(got,[...table(tunes.cranham),...table(tunes.cranham,lower)].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),'in sixths')
    else assert.deepEqual(got,[],'turn '+turn+' rests')
  }
})
test('Shchedryk: every set of three rings the four-note figure, two against three',()=>{
  const s=scene('Shchedryk'),B=cycleBeats(s),sets=[...new Set(s.layers.slice(1,s.count).map(l=>l.turns))]
  assert.deepEqual(sets,[12,9,64,15,28])
  for(const n of sets){
    const bar=line(s,i=>i&&turns(s,i)===n,B/n*3,B/n*4),top=Math.max(...bar.map(x=>x[1]))
    assert.deepEqual(bar.map(([t,m])=>[Math.round(t*6)+0,m-top]),[[0,0],[2,-1],[3,0],[4,-3]],n+' turns')
  }
})
test('Star over Bethlehem: the chord changes as the star reaches each of six stations, and nowhere else',()=>{
  const s=scene('Star over Bethlehem'),B=cycleBeats(s),star=s.layers.findIndex((l,i)=>i&&l.turns===1)
  const at=crossings(s,0,B-1e-6).filter(h=>h.i===star).map(h=>h.beat)
  assert.equal(at.length,6)
  const root=b=>chordAt(s,b).degree
  at.forEach((b,j)=>{assert.notEqual(root(b+.01),root((b||B)-.01));assert.equal(root(b+.01),root((at[j+1]??B)-.01))})
})
test('the two grounds carry their whole tune in the melody part',()=>{
  for(const [name,tune] of [['Silent Night','silentNight'],['Greensleeves','greensleeves']]){
    const p=pieceSource(scene(name).piece)
    same(p.notes.filter(n=>n[4]===2).map(n=>[n[0]/p.length,n[2]]).sort((a,b)=>a[0]-b[0]),table(tunes[tune]),name)
  }
})
