// Start (Rhythm): Together and Apart move where playback starts, never what
// plays at a beat (rhythm.ts startPlan). Together is a return: every voice in
// one line, or each rotated copy in its own line (Arms return). Apart is the
// moment of each return period when the melody voices are spread most evenly
// (the widest empty arc is smallest), the latest of equal moments.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,longArc} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {startPlan,startBeat,nextStart,phase,cycleBeats,returnBeats,crossings,armsReturn} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'

const lowTide=presets.find(p=>p.name==='Low Tide')
const v76=recallDiscovery(76,55,5),v69739=recallDiscovery(69739,55,5)
const named=[['Low Tide',lowTide],['Long Arc',longArc],['v5 76',v76],['v5 69739',v69739]]
const frac=x=>((x%1)+1)%1
const round=(x,d)=>Math.round(x*10**d)/10**d+0
// Distance round the turn, 0 when two phases are one angle.
const apart=(a,b)=>{const d=frac(a-b);return Math.min(d,1-d)}
const melody=s=>Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass')
function widest(s,b){
  const v=melody(s).map(i=>frac(phase(s,i,b))).sort((x,y)=>x-y)
  let gap=v[0]+1-v.at(-1)
  for(let j=1;j<v.length;j++)gap=Math.max(gap,v[j]-v[j-1])
  return gap
}
// Voices of each ladder group (the bass first), or one group without them.
const groupsOf=s=>s.ladderGroups?s.ladderGroups.map((g,k)=>{const from=s.ladderGroups.slice(0,k).reduce((a,x)=>a+x.size,0);return Array.from({length:g.size},(_,x)=>from+x).filter(i=>i<s.count)}):[Array.from({length:s.count},(_,i)=>i)]

test('Together is where the voices gather closest: one line, each rotated copy in its own line, or later for offsets of your own',()=>{
  // Low Tide starts together; Long Arc's Glide sheds its offsets over the first hour.
  assert.equal(nextStart(lowTide,0,'Together'),0)
  assert.equal(nextStart(longArc,0,'Together'),cycleBeats(longArc))
  for(const [name,s] of named){
    const b=nextStart(s,0,'Together'),plan=startPlan(s)
    assert.ok(plan,name)
    assert.equal(plan.period,returnBeats(s,b),name+' one return period, as the countdown reads')
    if(!armsReturn(s)){
      // One line: every voice at one angle, on the strike line.
      assert.equal(plan.line,true,name)
      for(let i=0;i<s.count;i++)assert.ok(apart(phase(s,i,b),0)<1e-9,name+' voice '+i)
    }else{
      // Rotated copies never all meet: Together is the return, each group one line at its own starting angle.
      assert.deepEqual([plan.line,plan.together,b],[false,0,0],name)
      for(const group of groupsOf(s))for(const i of group){
        assert.ok(apart(phase(s,i,b),phase(s,group[0],b))<1e-9,name+' voice '+i)
        assert.ok(apart(phase(s,i,b),s.layers[i].phase/360)<1e-9,name+' back at its start')
      }
      assert.ok(new Set(groupsOf(s).slice(1).map(g=>Math.round(frac(phase(s,g[0],b))*360))).size>1,name+' copies at different angles')
    }
    // No moment of the period gathers them closer.
    for(let m=1;m<2000;m++)assert.ok(widest(s,b)>=widest(s,b+m*plan.period/2000)-1e-9,name+' at '+m/2000)
    // The next one is a period later; at or after one, that one.
    assert.ok(Math.abs(nextStart(s,b+.01,'Together')-b-plan.period)<1e-9,name)
    assert.equal(nextStart(s,b,'Together'),b)
  }
  // Spread evenly (Starting positions) puts Low Tide's voices 36° apart: they start spread
  // and meet in one line, four fifths round, 9/10 of the way through the cycle.
  const spread={...lowTide,layers:lowTide.layers.map((l,i)=>i<lowTide.count?{...l,phase:i*36}:l)},plan=startPlan(spread)
  const b=nextStart(spread,0,'Together')
  assert.equal(plan.line,true)
  assert.ok(Math.abs(b-cycleBeats(spread)*9/10)<1e-6,String(b))
  for(let i=0;i<spread.count;i++)assert.ok(apart(phase(spread,i,b),.8)<1e-6,'voice '+i)
  // Apart is 1/10 of the cycle before that meeting.
  assert.ok(Math.abs(nextStart(spread,0,'Apart')-cycleBeats(spread)*8/10)<1e-6)
  assert.ok(Math.abs(plan.lead-cycleBeats(spread)/10)<1e-6)
})

test('Apart is the most even spread before the voices meet: 1/n of the return before it for a pendulum wave',()=>{
  // n voices one turn apart spread evenly at k/n of the period; Apart is the last, (n−1)/n.
  for(const [name,s,n] of [['Low Tide',lowTide,10],['Long Arc',longArc,28],['v5 76',v76,27]]){
    const plan=startPlan(s),b=nextStart(s,0,'Apart'),t=nextStart(s,0,'Together')
    assert.equal(melody(s).length,n,name)
    assert.ok(Math.abs(plan.apart/plan.period-(n-1)/n)<1e-6,name+' '+plan.apart/plan.period)
    assert.ok(Math.abs(plan.lead-plan.period/n)<1e-6,name)
    assert.ok(Math.abs(b-t-plan.apart)<1e-9,name)
    // Evenly round the turn: every gap 1/n.
    const v=melody(s).map(i=>frac(phase(s,i,b))).sort((x,y)=>x-y)
    v.forEach((x,j)=>assert.ok(Math.abs(apart(x,v[0]+j/n))<1e-5,name+' voice '+j))
    // They meet 1/n of the period later.
    assert.ok(Math.abs(nextStart(s,b,'Together')-b-plan.period/n)<1e-6,name)
  }
  // Low Tide: 6.4 s before its 64 s return; Long Arc about two minutes before the hour.
  const seconds=(s,b)=>b*60/(s.bpm/(s.slowdown??1))
  assert.equal(Math.round(seconds(lowTide,nextStart(lowTide,0,'Apart'))*10),576)
  assert.equal(Math.round(seconds(longArc,startPlan(longArc).lead)),129)
  // Elsewhere no moment between one Together and the next is spread more evenly.
  for(const [name,s] of [...named,['v5 13207',recallDiscovery(13207,55,5)],...presets.filter(p=>!p.ensemble).map(p=>[p.name,p])]){
    const plan=startPlan(s),b=nextStart(s,0,'Apart'),t=nextStart(s,b,'Together')-plan.period,best=widest(s,b)
    assert.ok(Math.abs(nextStart(s,b,'Together')-b-plan.lead)<1e-6,name+' lead')
    for(let m=1;m<4000;m++)assert.ok(best<=widest(s,t+m*plan.period/4000)+1e-6,name+' at '+m/4000)
  }
})

test('Start is optional: absent starts at 0, and only the transport moves, never a strike',()=>{
  for(const s of [...presets,v76,v69739])assert.equal(startBeat(s),0,s.name)
  for(const [name,s] of named)for(const start of ['Together','Apart']){
    const on={...s,start},b=startBeat(on)
    assert.equal(b,nextStart(s,0,start),name+' '+start)
    const end=b+cycleBeats(s)/8
    assert.deepEqual(crossings(on,b,end),crossings(s,b,end),name+' '+start)
  }
  // No exact return, repeating groups and several shapes: as composed.
  const free={...lowTide,start:'Together',layers:lowTide.layers.map((l,i)=>i?l:{...l,multiplier:1.5})}
  assert.equal(startPlan(free),null)
  assert.equal(startBeat(free),0)
  const grouped=presets.find(p=>p.ensemble)
  assert.equal(startPlan(grouped),null)
  assert.equal(startBeat({...grouped,start:'Apart'}),0)
  const stacked={...lowTide,start:'Apart',stack:[{id:0},{id:1,content:lowTide}]}
  assert.equal(startBeat(stacked),0)
  // Glide's first cycle is not a return: Together waits for its end.
  assert.ok(nextStart(longArc,0,'Apart')>cycleBeats(longArc))
})

test('the Player waits at Start, Restart returns there, a new Start moves the playhead, and no stale note sounds',()=>{
  const s={...lowTide,start:'Apart'},p=new Player(s),heard=[],ctx={currentTime:0}
  const apartBeat=nextStart(lowTide,0,'Apart')
  // Stopped, the stage already shows the Apart moment.
  assert.ok(Math.abs(p.beat()-apartBeat)<1e-12)
  p.mixer={ctx,trigger:(_,i,k,t,b)=>heard.push({i,k,t,b}),sustain(){},stop(){},mix(){},retime(){},breeze(){}}
  p.playing=true
  p.seek(p.anchor)
  for(let j=0;j<=400;j++){ctx.currentTime=j/40;p.tick()}
  // Ten seconds from Apart: exactly the score's strikes in that window, none before it.
  const bpm=lowTide.bpm,end=apartBeat+10*bpm/60
  const expected=crossings(lowTide,apartBeat,end).filter(h=>h.beat<p.cursor)
  assert.ok(expected.length>=4)
  const key=h=>[round(h.b??h.beat,9),h.i,h.k],order=(a,b)=>a[0]-b[0]||a[1]-b[1]
  assert.deepEqual(heard.map(key).sort(order),expected.map(key).sort(order))
  assert.ok(heard.every(h=>h.b>=apartBeat))
  // Restart returns to Apart.
  ctx.currentTime=20;p.seek()
  assert.ok(Math.abs(p.beat()-apartBeat)<1e-9)
  // Choosing Together moves the playhead to it at once; As composed goes back to 0.
  p.update({...s,start:'Together'})
  assert.ok(Math.abs(p.beat())<1e-9)
  // Only the strikes from Together on (all eight voices strike there); nothing from Apart.
  assert.deepEqual(p.recent.map(h=>h.beat),Array(lowTide.count).fill(0))
  p.update({...lowTide,start:'Apart'})
  assert.ok(Math.abs(p.beat()-apartBeat)<1e-9)
  p.update({...lowTide})
  assert.ok(Math.abs(p.beat())<1e-9)
  // Long Arc at Together waits an hour into the scene.
  assert.equal(new Player({...longArc,start:'Together'}).beat(),cycleBeats(longArc))
  assert.equal(new Player(longArc).beat(),0)
})
