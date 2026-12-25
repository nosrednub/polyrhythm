// The story of each scene (src/engine/stories.ts, story.ts): every built-in has one, and what it says is so.
import test from 'node:test'
import assert from 'node:assert/strict'
import {alignClock,chordLoop,crossings,turns} from '../src/engine/rhythm.ts'
import {chordLength,playbackBpm,presets} from '../src/engine/score.ts'
import {shareScene} from '../src/engine/art.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {partingTurns} from '../src/engine/ensemble.ts'
import {pieceVariation} from '../src/engine/pieces.ts'
import {recallRandom} from '../src/engine/randomize.ts'
import {validateScore} from '../src/engine/library.ts'
import {before,settings,span,storyOf,tried} from '../src/engine/story.ts'
import {stories} from '../src/engine/stories.ts'
import {classical,classicalScene} from '../src/engine/classical.ts'
import {readFileSync} from 'node:fs'
import {toolFinder} from './feature-registry.mjs'

// The classical scenes load on first use; their stories stand beside the built-ins'.
const classics=classical.map(x=>classicalScene(x.id,JSON.parse(readFileSync(new URL('../src/pieces/'+x.id+'.json',import.meta.url),'utf8'))))
const told=[...presets,...classics]
const preset=name=>told.find(p=>p.name===name)
const {entries}=toolFinder()
const family=s=>s.piece?'Pieces':s.conversation?'Conversation':s.harmonograph?'Harmonograph':s.ensemble?'Repeating groups':'Individual voices'
const reachable=(name,s)=>entries.some(e=>e.name===name&&(!e.family||e.family===family(s)))
const texts=t=>[t.reason,t.why,t.listen,t.watch,...t.tries.flatMap(x=>[x.label,x.then])]
const values='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty twenty-four'.split(' ')
const number=w=>/^\d/.test(w)?Number(w):({thirty:30,forty:40,fifty:50,sixty:60,'twenty-four':24})[w]??values.indexOf(w)
// Every number a scene can be said to hold: its counts and their differences, and its lengths of time.
function numbers(s){
  const out=new Set(),add=(...v)=>v.flat().forEach(n=>typeof n==='number'&&out.add(Math.round(n*100)/100)),sec=b=>b*60/playbackBpm(s)
  const time=t=>add(t,Math.round(t),t/60)
  const t=s.layers.slice(0,s.count).map((l,i)=>turns(s,i)),bass=s.layers.slice(0,s.count).filter(l=>l.role==='Bass').length
  add(s.count,s.count-bass,s.count-bass-1,bass,t,t.flatMap(a=>t.map(b=>Math.abs(a-b))),s.progression?.length??0)
  for(const l of [2,3,4])add(t.filter(n=>n%l===0).length,t.filter(n=>n%l).length)
  for(const g of s.ladderGroups??[])add(g.size)
  if(!s.layers.some((l,i)=>i<s.count&&l.turns===undefined))for(const n of t)time((s.seconds??0)/n)
  time(sec(alignClock(s,0).period));time(sec(chordLength(s)));time(sec(chordLoop(s)));add(sec(alignClock(s,0).period)/(sec(chordLoop(s))||1))
  if(s.ensemble){const {groups,notes,copies,sides,parting:p}=s.ensemble;add(groups,notes,copies,copies-1,sides,groups*notes*copies);if(p)add(p.laps,p.by,p.laps/copies)}
  if(s.conversation)add(s.conversation.rings.length,s.conversation.agree,s.conversation.canons)
  if(s.harmonograph)add(s.harmonograph.pens,s.harmonograph.symmetry)
  if(s.piece)add(s.piece.voices,8)
  add(s.slowdown??1,1/(s.slowdown??1))
  return out
}
test('every built-in scene has a story, and no story is left over',()=>{
  const names=told.map(p=>p.name)
  assert.equal(new Set(names).size,names.length)
  for(const name of names){
    assert.ok(stories[name],name+' has no story. Add one entry to src/engine/stories.ts: why it exists, what to listen and watch for, and two or three things to try.')
    const {reason,why,listen,watch,tries}=stories[name]
    for(const t of [reason,why,listen,watch])assert.ok(t.length>30,name+': '+t)
    assert.ok(tries.length>1&&tries.length<4,name+' needs two or three things to try')
    // The header shows the reason beside the name.
    assert.ok(reason.length<=190,name+': its reason is '+reason.length+' characters; keep it to a sentence or two')
  }
  for(const name of Object.keys(stories))assert.ok(names.includes(name),'The story of “'+name+'” has no scene. If it was renamed, rename its entry in src/engine/stories.ts.')
})
test('stories say only what their scene holds: numbers, notes, and no claims',()=>{
  for(const [name,story] of Object.entries(stories)){
    const s=preset(name),known=numbers(s)
    for(const text of texts(story)){
      assert.doesNotMatch(text,/—|–|--/,name+' has a dash: '+text)
      assert.doesNotMatch(text,/\b(heal|cure|therap|sleep|anxi|stress|insomnia|medit|health|brain)/i,name+' makes a claim about wellbeing: '+text)
      for(const k of text.match(/\{\w+\}/g)??[])assert.match(k,/^\{(voices|bpm|chords|meet|chord|loop|journey)\}$/,name+': '+k)
    }
    // A try may name what it changes the scene to.
    const allowed=[known,...story.tries.map(x=>numbers(shareScene(s,x.set(s))))]
    const say=[story.reason,story.why,story.listen,story.watch].map(t=>[t,[known]]).concat(story.tries.flatMap(x=>[[x.label,allowed],[x.then,allowed]]))
    const outside=new Set()
    for(const [text,sets] of say)for(const w of text.replace(/\{\w+\}/g,'').toLowerCase().match(/\b\d+(?:\.\d+)?\b|\btwenty-four\b|\b[a-z]+\b/g)??[]){
      const n=number(w)
      if(n<2)continue
      if(sets.some(v=>v.has(n)))continue
      outside.add(n)
      assert.ok(story.facts?.includes(n),name+' says '+w+', which is not in the scene. Correct the text, use a {placeholder}, or list it in facts if it comes from elsewhere: '+text)
    }
    assert.deepEqual((story.facts??[]).filter(n=>!outside.has(n)),[],name+' lists facts its scene already holds')
    const shown=storyOf(s)
    assert.equal(shown.kind,'built-in',name)
    assert.doesNotMatch([shown.line,...shown.why,shown.listen,shown.watch].join(' '),/[{}]|NaN|undefined|every (an|1) |\b0 seconds/,name)
  }
})
test('what the stories claim beyond numbers holds in the score',()=>{
  // At halfway, the even counts strike and the odd ones are opposite.
  const even=name=>{const s=preset(name);return s.layers.slice(0,s.count).filter((_,i)=>turns(s,i)%2===0).length}
  assert.deepEqual(['Celestial Clockwork','Ember Dance','Japanese Garden','Still Water','Sunflower'].map(even),[6,5,5,4,3])
  // Five, seven and eleven: no strike is shared before the end.
  const lone=preset('Five · Seven · Eleven'),end=alignClock(lone,0).period,hits=crossings(lone,.01,end-.01).map(c=>c.beat)
  assert.ok(hits.every((b,i)=>!i||b-hits[i-1]>.01))
  // Long Arc's voices enter one after another, each gap longer than the last, until all thirty are in.
  const arc=preset('Long Arc'),in30=Array.from({length:30},(_,i)=>crossings(arc,0,120*arc.bpm/60).find(c=>c.i===i).beat*60/arc.bpm)
  const gaps=in30.slice(1).map((t,i)=>t-in30[i])
  assert.ok(gaps.every((g,i)=>g>1&&(!i||g>gaps[i-1])),gaps.join())
  // Evensong: a hundred and twelve rows of eight bells, no two alike.
  const bells=preset('Evensong'),T=alignClock(bells,0).period,strikes=crossings(bells,0,T-.001)
  for(const [from,to,n] of [[2,10,112]]){
    const rows=new Map()
    for(const c of strikes)if(c.i>=from&&c.i<to){const r=Math.floor(c.beat/(T/n)+1e-6);rows.set(r,[...rows.get(r)??[],c.i])}
    assert.equal(rows.size,n);assert.equal(new Set([...rows.values()].map(r=>r.join())).size,n)
    assert.deepEqual(rows.get(0),rows.get(0).toSorted((a,b)=>a-b),'the first row climbs')
  }
  // Copies that part: Cloister's stand a third apart after four laps and two pass at halfway; Fountain's stand a quarter apart.
  const spread=(name,laps)=>{const e=preset(name).ensemble,t=partingTurns(e);return Array.from({length:e.copies},(_,c)=>((t[c*e.notes]*laps/e.parting.laps%1+1)%1).toFixed(3)).sort()}
  assert.deepEqual(spread('Cloister',4),['0.000','0.333','0.667']);assert.deepEqual(spread('Cloister',6),['0.000','0.500','0.500'])
  assert.deepEqual(spread('Fountain',4),['0.000','0.250','0.500','0.750'])
  // Voices join a ground one by one and leave again.
  const sung=name=>[0,1,2,3,4,5].map(n=>pieceVariation(preset(name),n).active)
  assert.deepEqual(sung('Ground in G Minor'),[0,1,2,3,2,1]);assert.deepEqual(sung('Broken Chords in C').slice(0,3),[0,1,2])
  // Every chord sequence said to fit its cycle does.
  for(const name of ['Quiet Symmetry','Mandala','Venus Rose'])assert.ok(Math.abs(alignClock(preset(name),0).period/chordLoop(preset(name))-1)<1e-9,name)
})
test('every setting and suggestion in a story opens a real control, and each suggestion can be tried and put back',()=>{
  const made=[1,2,3,40,500,14184].map(n=>recallDiscovery(n,50,7)).concat([69739,86].map(n=>recallDiscovery(n,50,6)),[1,12,20,2411].map(n=>recallRandom(n,50,1)),
    told.map(p=>({...p,name:'Mine'})),{...preset('Still Water'),count:2,slowdown:4,transpose:-5,start:'Apart'})
  for(const s of [...told,...made]){
    const list=settings(s),story=storyOf(s)
    assert.ok(list.length>3,s.name)
    assert.equal(new Set(list.map(x=>x.name)).size,list.length,s.name)
    for(const x of list){
      assert.ok(reachable(x.name,s),s.name+': “'+x.name+'” is not in Find a tool for this scene')
      assert.ok(x.value&&!/undefined|NaN|null|\[object/.test(x.value),s.name+': '+x.name+' = '+x.value)
    }
    for(const x of story.tries){
      const at=s.name+' · '+x.label,patch=x.set(s)
      assert.ok(reachable(x.tool,s),at+': “'+x.tool+'” is not in Find a tool for this scene')
      assert.ok(!tried(s,patch),at+' changes nothing')
      const next=shareScene(s,patch)
      validateScore(JSON.parse(JSON.stringify(next)))
      assert.ok(tried(next,x.set(next)),at+' does not show as done')
      const back=JSON.parse(JSON.stringify(shareScene(next,before(s,patch))))
      assert.deepEqual(back,JSON.parse(JSON.stringify(s)),at+' cannot be put back')
    }
  }
})
test('an edited built-in keeps its story and says it is yours; other scenes are described from their settings',()=>{
  const s=preset('Low Tide'),mine=storyOf({...s,bpm:30})
  assert.equal(storyOf({...s,volume:12}).kind,'built-in','the volume is the listener’s')
  assert.equal(mine.kind,'changed')
  assert.match(mine.line,/^Your version\. Ten voices turn 2 to 11 times a cycle on Pendulums, and all come together every 64 seconds\.$/)
  assert.equal(mine.why[0],stories['Low Tide'].reason)
  const own=storyOf({...s,name:'Evening'})
  assert.equal(own.kind,'made')
  const waltz=preset('Waltz in A minor, B. 150')
  assert.equal(storyOf({...waltz,bpm:80}).kind,'changed','a classical scene knows its own story too')
  assert.equal(storyOf({...waltz,piece:{...waltz.piece,fileName:'Mine.mid'}}).kind,'made','another file under its name does not')
  assert.match(own.why.join(' '),/your own[\s\S]*eight chords, one every 64 seconds: Dm B♭ F C Dm Gm B♭ Am/)
  assert.match(storyOf(recallDiscovery(2,50,7)).why[0],/^Shuffle built this scene from the number 2/)
  assert.match(storyOf(recallRandom(12,50,1)).line,/no single moment when all meet/)
  assert.deepEqual([48,60,64,148,240,3600,5400].map(span),['48 seconds','1 minute','64 seconds','2 minutes 28 seconds','4 minutes','an hour','1 hour 30 minutes'])
})
