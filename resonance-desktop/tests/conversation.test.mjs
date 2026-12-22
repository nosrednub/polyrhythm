// Conversation (docs/compositions/between-the-words.md): rings that agree make a
// voice, a seeded voice that leads by step, canons that never double, and
// conversations whose boundaries are exact. The built-in piece is Between the Words.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets,chordAt,note,scales} from '../src/engine/score.ts'
import {crossings} from '../src/engine/rhythm.ts'
import {irisPhrase,conversationDefaults,canonVoices,talkParts,ringFamily,ringFamilies,ringFamilyOf} from '../src/engine/iris.ts'
import {talkConversation,talkClockOf,talkHits,talkChordWindow} from '../src/engine/voice.ts'
import {analyze,secondsPerBeat} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {rhythmOf} from '../src/engine/discovery.ts'
import {soundOf,lookOf} from '../src/engine/kits.ts'
import {lendsRhythm} from '../src/engine/shuffle.ts'
import {applyWalk,walkKinds,walkColours} from '../src/engine/walk.ts'

const piece=presets.find(p=>p.name==='Between the Words')
const plain=(over={})=>({...piece,conversation:{...piece.conversation,...over}})
const round=x=>Math.round(x*1e6)/1e6

// An independent count: walk every 1/L of a phrase in order and open a window
// at each crossing that is not already inside one.
function bruteForce(turns,agree,window){
  const lcm=turns.reduce((a,t)=>{let x=a,y=t;while(y)[x,y]=[y,x%y];return a/x*t},1)
  const notes=[],ticks=[]
  let open=null
  const close=()=>{if(open){(open.rings.size>=agree?notes:ticks).push({pos:open.pos,count:open.rings.size});open=null}}
  for(let p=0;p<lcm;p++){
    const here=turns.map((t,j)=>p*t%lcm===0?j:-1).filter(j=>j>=0)
    if(!here.length)continue
    if(open&&(p-open.pos)*window>lcm)close()
    if(!open)open={pos:p,rings:new Set()}
    for(const j of here)open.rings.add(j)
  }
  close()
  return {notes,ticks}
}
test('Conversation: agreement notes equal a brute-force count of coinciding rings',()=>{
  for(const [turns,agree,window] of [[[3,4,5,6,7,8,9,10,11,12,13,14],2,240],[[3,4,5,6,7,8,9,10,11,12,13,14],3,240],[[2,3,5,7,11,13],2,60],
    [[4,6,9,10,15],2,240],[[5,6,7,8,9,10,11,12],2,40],[[3,5,8,13],2,1e6]]){
    const fast=irisPhrase(turns,agree,window),slow=bruteForce(turns,agree,window),label=turns.join(',')+' k'+agree+' w'+window
    assert.deepEqual(fast.notes.map(e=>[e.pos,e.count]),slow.notes.map(e=>[e.pos,e.count]),label)
    assert.deepEqual(fast.ticks.map(e=>[e.pos,e.count]),slow.ticks.map(e=>[e.pos,e.count]),label)
  }
  // 3…14 at two rings: 18 agreements a phrase, a palindrome round its middle.
  const p=irisPhrase(conversationDefaults.rings,2,240)
  assert.equal(p.notes.length,18)
  assert.deepEqual(p.notes.map(e=>e.count),[12,2,2,2,3,2,4,2,2,6,2,2,4,2,3,2,2,2])
  for(const e of p.notes.slice(1))assert.ok(p.notes.some(f=>f.pos===p.L-e.pos),'mirrored '+e.pos)
})

test('Conversation: seeking gives the same strikes and notes as playing through',()=>{
  const s=piece,k=talkClockOf(s),end=k.T*2+37
  const whole=crossings(s,0,end).map(h=>[h.i,h.k,round(h.beat),note(s,h.i,h.k,h.beat).midi])
  // Uneven windows, as the scheduler's 25 ms ticks and a seek give.
  const pieces=[]
  for(let a=0;a<end;){const b=Math.min(end,a+.37+((a*7.3)%5));pieces.push(...crossings({...s},a,b));a=b}
  assert.deepEqual(pieces.map(h=>[h.i,h.k,round(h.beat),note(s,h.i,h.k,h.beat).midi]),whole)
  // A fresh copy of the scene, seeking straight into the second conversation.
  const late=crossings(structuredClone(s),k.T+100,k.T+140).map(h=>[h.i,h.k,round(h.beat)])
  assert.deepEqual(late,whole.filter(h=>h[2]>=k.T+100-1e-9&&h[2]<k.T+140-1e-9).map(h=>h.slice(0,3)))
})

test('Conversation: the voice is deterministic for each seed, and each conversation takes the next seed',()=>{
  const midis=s=>talkConversation(structuredClone(s),0).voice.map(v=>v.midi)
  assert.deepEqual(midis(piece),midis(piece))
  assert.notDeepEqual(midis(plain({seed:8})),midis(piece))
  const a=talkConversation(piece,0),b=talkConversation(piece,1)
  assert.notEqual(a.seed,b.seed)
  assert.notDeepEqual(a.voice.map(v=>v.midi),b.voice.map(v=>v.midi))
  // Every note is one of its cloud's candidates, within the register.
  for(const v of [...a.voice,...b.voice]){
    assert.ok(v.cands.includes(v.midi))
    assert.ok(v.midi>=piece.conversation.low&&v.midi<=piece.conversation.high)
  }
})

test('Conversation: the voice leads mostly by step and lands full agreements on chord tones',()=>{
  const voice=talkConversation(piece,0).voice
  const steps=voice.slice(1).map((v,j)=>Math.abs(v.midi-voice[j].midi))
  assert.ok(steps.filter(d=>d<=4).length/steps.length>=.75,'mostly steps and small skips: '+steps.join(' '))
  assert.ok(steps.every(d=>d<=7),'no leap wider than a fifth')
  for(const v of voice.filter(v=>v.count===piece.conversation.rings.length)){
    const chord=chordAt(piece,v.beat+1e-6),pcs=new Set([...chord.pad,chord.bass].map(m=>m%12))
    assert.ok(pcs.has(v.midi%12),'full agreement on a chord tone')
  }
})

test('Conversation: Temperature changes how the voice chooses',()=>{
  // How often the voice takes its likeliest candidate.
  const likeliest=t=>{
    let top=0,all=0
    for(const n of [0,1,2]){
      for(const v of talkConversation(plain({temperature:t}),n).voice){
        all++
        if(v.weights[v.cands.indexOf(v.midi)]===Math.max(...v.weights))top++
      }
    }
    return top/all
  }
  const cold=likeliest(0),warm=likeliest(40),hot=likeliest(100)
  assert.ok(cold>warm&&warm>hot,cold+' > '+warm+' > '+hot)
  assert.ok(cold>.8&&hot<.6)
  // The weights themselves flatten as it rises.
  const spread=t=>{const v=talkConversation(plain({temperature:t}),0).voice[5];return Math.min(...v.weights.filter(w=>w>0))/Math.max(...v.weights)}
  assert.ok(spread(100)>spread(0))
})

test('Conversation: boundaries are exact: whole phrases, a release, the bowl, the next chord',()=>{
  const s=piece,k=talkClockOf(s),spb=secondsPerBeat(s)
  assert.deepEqual([k.P*spb,k.N,k.S,k.R*spb,k.T*spb],[40,18,8,8,328])
  for(const n of [0,1,2]){
    const talk=talkConversation(s,n),start=n*k.T,release=start+k.S*k.P
    assert.equal(talk.voice.length,144,'context of 144 notes is eight phrases of 18')
    assert.equal(talk.voice[0].beat,start,'every conversation opens on a full agreement')
    assert.equal(talk.voice[0].count,12)
    assert.ok(talk.events.every(e=>e.beat>=start&&e.beat<=release),'nothing sounds in the held silence but the release bowl')
    const bowls=talk.events.filter(e=>e.i===8).map(e=>e.beat)
    assert.deepEqual(bowls,[start,release],'a bowl at rebirth and at release')
    // One chord a phrase, the last held through the release; the progression walks on.
    for(let q=0;q<k.S;q++){
      const w=talkChordWindow(s,start+q*k.P+1e-6)
      assert.equal(w.index,n*k.S+q)
      assert.equal(w.start,start+q*k.P)
      assert.equal(w.end,q<k.S-1?start+(q+1)*k.P:(n+1)*k.T)
    }
    // Strikes at phrase starts carry the new chord: the root is its bass.
    for(const e of talk.events.filter(e=>e.i===6)){
      const chord=chordAt(s,e.beat)
      assert.equal(e.midi%12,((chord.bass%12)+12)%12)
    }
  }
  // Context lengths that are not a whole number of phrases round up to the next full agreement.
  for(const context of [55,89,233]){
    const c=talkClockOf(plain({context}))
    assert.equal(c.S,Math.ceil(context/18))
    assert.equal(talkConversation(plain({context}),1).voice.length,c.S*18)
  }
})

test('Conversation: canons are transposed and delayed exactly, and never double or rub what sounds with them',()=>{
  const s=plain({canons:4})
  for(const n of [0,1]){
    const talk=talkConversation(s,n),k=talk.clock,voice=new Map(talk.voice.map(v=>[v.k,v]))
    const scale=new Set(scales[s.scale].map(x=>(s.root+x)%12))
    talk.canons.forEach((list,j)=>{
      const {semitones,delay}=canonVoices[j]
      assert.ok(list.length>talk.voice.length*.6,'canon '+(j+1)+' keeps most notes: '+list.length)
      for(const c of list){
        const v=voice.get(c.k)
        assert.equal(c.beat,v.beat+delay,'whole beats behind the voice')
        if(semitones%12===0)assert.equal(c.midi,v.midi+semitones)
        else{
          assert.ok(c.midi<=v.midi+semitones&&c.midi>=v.midi+semitones-2,'the scale step at or below the interval')
          assert.ok(scale.has(c.midi%12))
        }
        assert.ok(c.beat<n*k.T+k.S*k.P,'never in the release')
        assert.ok(c.midi>=40&&c.midi<=96)
        // Nothing else sounds the same note, or a semitone or minor ninth from it, at that moment.
        const others=talk.events.filter(e=>e!==c&&Math.abs(e.beat-c.beat)<.02&&e.i!==5)
        for(const o of others){
          const gap=Math.abs(o.midi-c.midi)
          assert.ok(gap!==0&&gap!==1&&gap!==13,'canon '+(j+1)+' against part '+o.i+' at '+c.beat)
        }
      }
    })
  }
  // Fewer canons play the same notes for the canons that remain.
  const four=talkHits(plain({canons:4}),0,600).filter(h=>h.i<=2)
  const two=talkHits(plain({canons:2}),0,600)
  assert.deepEqual(two.filter(h=>h.i<=2),four)
  assert.ok(!two.some(h=>h.i===3||h.i===4))
})

test('Conversation: parts mute, solo and change sound without moving any note',()=>{
  const base=talkHits(piece,0,200)
  const muted=talkHits(plain({parts:{...piece.conversation.parts,2:{muted:true}}}),0,200)
  assert.deepEqual(muted,base.filter(h=>h.i!==2))
  const solo=talkHits(plain({soloPart:0}),0,200)
  assert.deepEqual(solo,base.filter(h=>h.i===0))
  assert.equal(talkParts.length,9)
})

test('Between the Words scores 100 on the calm bar over a whole conversation',()=>{
  const k=talkClockOf(piece),r=analyze(piece,{seconds:k.T*secondsPerBeat(piece)})
  assert.equal(r.score,100,r.flags.join('; '))
  assert.ok(r.rhythm.perSecondMean<=2,'calm density: '+r.rhythm.perSecondMean)
  assert.equal(r.harmony.semitoneClusters,0)
  assert.equal(r.harmony.bedRubClusters,0)
  assert.equal(r.harmony.outsideHarmony,0)
  assert.ok(r.pacing.chordMin>=40)
  // With every canon and pitched ticks, still on the bar.
  const busy=plain({canons:4,parts:{5:{sound:'Kalimba'}}}),rb=analyze(busy,{seconds:k.T*secondsPerBeat(piece)})
  assert.ok(rb.score>=90,rb.flags.join('; '))
})

test('Between the Words is pinned: its first conversation never changes',()=>{
  const fixture=JSON.parse(readFileSync(new URL('./fixtures/between-the-words.json',import.meta.url),'utf8'))
  const k=talkClockOf(piece)
  const pinned=s=>crossings(s,0,k.T+1).map(h=>[h.i,h.k,round(h.beat),note(s,h.i,h.k,h.beat).midi])
  // The fixture holds the ticks (part 5) too; the piece plays them only when Ticks is on.
  assert.deepEqual(pinned(plain({parts:{5:{muted:false}}})),fixture)
  assert.deepEqual(pinned(piece),fixture.filter(([i])=>i!==5))
})
// Ticks are off by default: at about one a second, apart from the notes, they read as clicking.
test('Between the Words: ticks are off by default, and turning them on brings back every lone crossing',()=>{
  const k=talkClockOf(piece),T=k.T
  assert.equal(piece.conversation.parts[5].muted,true)
  assert.equal(conversationDefaults.parts[5].muted,true,'a new conversation starts with them off too')
  assert.ok(!talkHits(piece,0,T).some(h=>h.i===5),'no tick sounds')
  const on=plain({parts:{5:{muted:false}}}),hits=talkHits(on,0,T)
  // Every lone crossing of every phrase ticks, and nothing else moves.
  assert.equal(hits.filter(h=>h.i===5).length,k.M*k.S)
  assert.deepEqual(hits.filter(h=>h.i!==5),talkHits(piece,0,T))
  // A saved conversation without parts keeps its ticks, as before.
  const saved=plain({parts:undefined})
  assert.equal(talkHits(saved,0,T).filter(h=>h.i===5).length,k.M*k.S)
  // Uncounted Drum strikes: the calm bar is the same either way.
  assert.equal(analyze(on,{seconds:T*secondsPerBeat(on)}).score,100)
})

test('Conversation keeps its own phrase: the voices keep their cycle',()=>{
  const arc=presets.find(p=>p.name==='Long Arc'),talking={...arc,conversation:conversationDefaults}
  assert.equal(talkClockOf(talking).P*secondsPerBeat(talking),40,'a 40 s phrase, not the hour-long cycle')
  assert.equal(talking.seconds,arc.seconds)
  const longer=plain({phrase:60}),k=talkClockOf(longer)
  assert.equal(k.P*secondsPerBeat(longer),60)
  assert.equal(longer.seconds,piece.seconds)
  assert.throws(()=>validateScore(JSON.parse(JSON.stringify(plain({phrase:2})))))
})
test('Conversation scenes validate, round-trip through a backup and keep their own voices',()=>{
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(piece)))),JSON.stringify(piece))
  const away={...piece,conversation:undefined,savedConversation:piece.conversation}
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(away)))),JSON.stringify(away))
  const bad=[{rings:[3,3,4]},{rings:[3,40]},{agree:1},{agree:13},{context:100},{temperature:120},{canons:5},{low:90,high:60},{spiral:400},{threads:'Loud'},{parts:{9:{}}},{parts:{0:{volume:200}}},{soloPart:12},{window:0}]
  for(const over of bad)assert.throws(()=>validateScore(JSON.parse(JSON.stringify(plain(over)))),JSON.stringify(over))
  // A shape layer cannot hold a conversation.
  const stacked={...piece,stack:[{id:0,title:'Main',x:0,y:0,sx:1,sy:1,angle:0,repeats:1,shrink:100,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false},
    {id:1,title:'Copy',x:0,y:0,sx:1,sy:1,angle:0,repeats:1,shrink:100,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false,content:{...piece,stack:undefined}}]}
  assert.throws(()=>validateScore(JSON.parse(JSON.stringify(stacked))))
  // Ring families.
  for(const f of ringFamilies){const r=ringFamily(f,12);assert.equal(ringFamilyOf(r),f);assert.ok(r.every(t=>t>=1&&t<=24))}
})
test('Shuffle options read a Conversation: Keep rhythm lends its rings, Keep sound and Keep look still work',()=>{
  assert.ok(lendsRhythm(piece))
  assert.deepEqual(rhythmOf(piece),{view:'Orbits',bpm:60,seconds:40,turns:[3,4,5,6,7,8,9,10,11,12,13,14]})
  assert.equal(soundOf(piece).mix.sound,'Felt Piano')
  assert.equal(lookOf(piece).fields.palette,'Dusk')
})
test('Conversation: every harmony walk plays in its own chords and keeps the calm bar',()=>{
  for(const kind of walkKinds)for(const colour of walkColours){
    const s={...piece,...applyWalk(piece,kind,colour)},k=talkClockOf(s)
    const r=analyze(s,{seconds:k.T*secondsPerBeat(s)})
    assert.equal(r.score,100,kind+' '+colour+': '+r.flags.join('; '))
    // One chord a phrase, read through chordAt: the walk's chords in order.
    for(let q=0;q<k.S;q++)assert.equal(chordAt(s,q*k.P+1e-6).index,q)
  }
})
