// Many Voices, One Breath (docs/compositions/many-voices-one-breath.md): a
// built-in composition on Spokes. A breath at the centre conducts the chords,
// six arms of one pendulum wave start and end as one six-pointed star, each
// strike rolling round the arms, and slow starlight glimmers on the outer bands.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,chordAt,chordLength,note} from '../src/engine/score.ts'
import {crossings,cycleBeats,turns,phase,armsReturn,returnBeats,nextMeeting,startPlan,nextStart} from '../src/engine/rhythm.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze,secondsPerBeat} from '../src/engine/musicality.ts'
import {phoneVoices} from '../src/engine/audio.ts'
import {spokeLanes,hasCopies,lanePoint} from '../src/visualizers/lanes.ts'

const s=presets.find(p=>p.name==='Many Voices, One Breath')
const seconds=b=>b*secondsPerBeat(s)
const arms=Array.from({length:6},(_,g)=>Array.from({length:6},(_,k)=>2+6*g+k))
const stars=Array.from({length:10},(_,k)=>38+k)

test('Many Voices, One Breath: a Spokes preset of 48 voices that fits a phone and saves as it is',()=>{
  assert.ok(s,'the preset exists')
  // Appended after the older presets; Between the Words came after it.
  assert.equal(presets.indexOf(s),presets.findIndex(p=>p.name==='Between the Words')-1,'appended after the older presets')
  // The pieces added since, in order (newer ones follow; each test pins its own place).
  const at=presets.indexOf(s)
  assert.deepEqual(presets.slice(at,at+5).map(p=>p.name),['Many Voices, One Breath','Between the Words','Pendulum Garden','Singing Sand','Sunflower'])
  // Venus Rose and Resonant Chain (Orrery) come after the Epicycles pieces.
  const later=['Sunflower','Rose Window','Mandala','Venus Rose','Resonant Chain'].map(n=>presets.findIndex(p=>p.name===n))
  assert.ok(later.every((x,k)=>x>=0&&(!k||x>later[k-1])),String(later))
  assert.equal(s.view,'Spokes')
  assert.equal(s.count,48)
  assert.ok(s.count<=phoneVoices)
  assert.equal(seconds(cycleBeats(s)),720,'a 12-minute cycle')
  // Chains draws each arm; Links stays off, so no lines cross between arms.
  assert.ok(s.shareRings&&s.chains)
  assert.equal(s.links,0)
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
})

test('Many Voices, One Breath: the breath conducts, a chord every ninth breath',()=>{
  const [conductor,breath]=[0,1]
  assert.deepEqual([s.layers[0].role,s.layers[1].role],['Bass','Bass'])
  assert.equal(seconds(cycleBeats(s)/turns(s,breath)),10,'one breath every 10 s')
  assert.equal(seconds(chordLength(s)),90,'chords of 90 s')
  const list=crossings(s,0,cycleBeats(s)*2-1e-6)
  const at=i=>list.filter(h=>h.i===i).map(h=>h.beat)
  // Every chord change is a strike of the conductor and of the breath, and the strike plays the new chord.
  const changes=Array.from({length:15},(_,j)=>(j+1)*chordLength(s))
  for(const b of changes){
    for(const i of [conductor,breath])assert.ok(at(i).some(x=>Math.abs(x-b)<1e-6),'voice '+i+' strikes at '+seconds(b)+' s')
    assert.equal(chordAt(s,b+1e-6).index,Math.round(b/chordLength(s)))
  }
  assert.equal(at(conductor).length,16,'once per chord over two cycles')
  assert.equal(at(breath).length,144)
  // The conductor is the deepest note at every chord.
  for(let c=0;c<8;c++){
    const b=(c+.5)*chordLength(s),low=note(s,conductor,0,b).midi
    for(let i=1;i<s.count;i++)assert.ok(note(s,i,0,b).midi>low,'chord '+c+' voice '+i)
  }
})

test('Many Voices, One Breath: six arms of one run start and end as one star, each strike rolling round the arms',()=>{
  for(const [g,arm] of arms.entries()){
    assert.deepEqual(arm.map(i=>turns(s,i)),[31,30,29,28,27,26],'arm '+g)
    assert.ok(arm.every(i=>s.layers[i].phase===(360-7.5*g)%360),'arm '+g+' strikes '+g+'/48 of a turn after arm 0')
  }
  assert.deepEqual(stars.map(i=>turns(s,i)),[15,14,13,12,11,10,9,8,7,6])
  // Copies never strike as one: one voice's six copies sound round the circle
  // in turn, at least 0.45 s apart, so a strike is never a six-voice unison.
  const list=crossings(s,0,cycleBeats(s))
  for(let k=0;k<6;k++){
    const times=list.filter(h=>h.i>=2&&h.i<38&&(h.i-2)%6===k).map(h=>seconds(h.beat)).sort((a,b)=>a-b)
    for(let j=1;j<times.length;j++)assert.ok(times[j]-times[j-1]>.45,'voice '+k+' copies at '+times[j].toFixed(2)+' s')
  }
  // The opening: arm 0 strikes at 0, then each arm in turn round the circle, all within 3 s.
  const first=arms.map(arm=>Math.max(...arm.map(i=>seconds(list.find(h=>h.i===i).beat))))
  first.forEach((t,g)=>assert.ok(t<3&&(!g||t>first[g-1]),'arm '+g+' first strikes at '+t))
  // Spokes: six arms 60° apart, sharing one set of bands.
  const lanes=spokeLanes(s,1200,800,349)
  assert.ok(hasCopies(s))
  const centre=arm=>{const a=arm.map(i=>lanes[i].spoke);return (Math.min(...a)+Math.max(...a))/2}
  arms.forEach((arm,g)=>assert.ok(Math.abs(centre(arm)-centre(arms[0])-g*Math.PI/3)<1e-9,'arm '+g))
  for(let k=0;k<6;k++)assert.equal(new Set(arms.map(arm=>lanes[arm[k]].rim.toFixed(6))).size,1,'band '+k)
  // The star: at the start and at the end of the cycle every arm is the same
  // straight line, each voice within 2 % of the radius of its copies.
  for(const b of [0,cycleBeats(s)]){
    for(const [g,arm] of arms.entries())for(const i of arm){const d=phase(s,i,b)+g/48;assert.ok(Math.abs(d-Math.round(d))<1e-9,'voice '+i+' at '+b)}
    for(let k=0;k<6;k++){
      const reach=arms.map(arm=>Math.hypot(...lanePoint('Spokes',lanes[arm[k]],phase(s,arm[k],b),1200,800,349)))
      assert.ok(Math.max(...reach)-Math.min(...reach)<.02*349,'band '+k+' at '+b)
    }
  }
  // Start Together is the star: the start of every cycle.
  assert.equal(startPlan(s).together,0)
  assert.equal(nextStart(s,1,'Together'),cycleBeats(s))
  // The readouts treat the offsets as arms: the figure returns once a cycle, with meetings on the way.
  assert.ok(armsReturn(s))
  assert.equal(returnBeats(s,0),cycleBeats(s))
  const next=nextMeeting(s,cycleBeats(s)*.1)
  assert.ok(next&&next.beat>cycleBeats(s)*.1&&next.beat<=cycleBeats(s)&&next.voices.length>=2)
  // Starlight sits outside the arms.
  assert.ok(Math.min(...stars.map(i=>lanes[i].rim))>Math.max(...arms.flat().map(i=>lanes[i].rim)))
})

test('Many Voices, One Breath scores 100 on the calm bar over its whole cycle',()=>{
  const r=analyze(s,{cycles:1,maxSeconds:720})
  assert.equal(r.seconds,720)
  assert.equal(r.score,100,r.flags.join('; '))
  assert.equal(r.pitch.duplicateVoices,0)
  assert.ok(r.pitch.low>=28&&r.pitch.high<=96,'melody within E2–C7, bass from E1')
  assert.ok(r.rhythm.perSecondMean<2,String(r.rhythm.perSecondMean))
})
