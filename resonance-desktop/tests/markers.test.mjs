import test from 'node:test'
import assert from 'node:assert/strict'
import {makeScore,presets} from '../src/engine/score.ts'
import {frozenPreset} from './presets-0.10.mjs'
import {crossings,cycleBeats,phase,markerPositions,sweepRate} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'

function scene(){
  const s={...makeScore('Gates'),count:2,bpm:60,seconds:24,trigger:'Custom',markers:[0,25,75]}
  s.layers[0].turns=2;s.layers[1].turns=3
  return s
}
test('shared points, voice overrides, rests and disabled tracks',()=>{
  const s=scene()
  s.layers[1].markers=[50]
  assert.deepEqual(crossings(s,0,24).map(e=>Math.round(e.beat)),[0,3,4,9,12,12,15,20,21])
  s.layers[0].markers=[]
  s.layers[1].steps=[{}, {rest:true}]
  assert.deepEqual(crossings(s,0,24).map(e=>e.beat),[4,20])
  s.layers[1].muted=true
  assert.equal(crossings(s,0,24).length,0)
})
test('the moving gate meets each point at the exact phase in each window',()=>{
  const s=scene()
  s.sweep=2;s.swing=22;s.grid=.25
  s.layers[1].humanize=78
  const events=crossings(s,0,24)
  assert.equal(events.length,(2+2+3+2)*3)
  for(const e of events){
    const relative=phase(s,e.i,e.beat)+e.beat*sweepRate(s)
    assert.ok(s.markers.some(m=>Math.abs(relative-m/100-Math.round(relative-m/100))<1e-8))
  }
})
test('geometry uses reversals on strings, symmetry axes on curves and landings in Cascade',()=>{
  const s={...scene(),trigger:'Geometry'}
  for(const [view,points] of Object.entries({Strings:[25,75],Pendulums:[25,75],Lissajous:[0,25,50,75],Cascade:[50],Orbits:[0,50],Ripples:[0,50]})){
    s.view=view
    assert.deepEqual(markerPositions(s,0),points)
    assert.equal(crossings(s,0,24).length,5*points.length)
  }
  s.trigger='Top'
  assert.equal(crossings(s,0,24).length,5)
})
for(const name of ['First Rain','Crossing Light'])test(name+' audio matches visual forecasts across two virtual cycles',()=>{
  const s=presets.find(p=>p.name===name)
  const p=new Player(s),ctx={currentTime:0},heard=[]
  p.playing=true;p.mixer={ctx,trigger:(_,i,k,t)=>heard.push([i,k,t]),sustain(){}}
  const expected=crossings(s,0,cycleBeats(s)*2).map(h=>[h.i,h.k,h.beat*60/s.bpm])
  for(let j=0;j<80*s.seconds;j++){ctx.currentTime=j/40;p.tick()}
  const order=(a,b)=>a[0]-b[0]||a[2]-b[2]
  const actual=heard.filter(h=>h[2]<2*s.seconds-1e-8).sort(order)
  expected.sort(order)
  assert.equal(actual.length,expected.length)
  for(let j=0;j<actual.length;j++){
    const [i,k,t]=actual[j]
    assert.equal(i,expected[j][0]);assert.equal(k,expected[j][1])
    assert.ok(Math.abs(t-expected[j][2])<1e-7)
  }
})

test('pendulum center sounds on both passes and edges only on reversal',()=>{
  const s={...scene(),view:'Pendulums',trigger:'Top'}
  s.layers[1].muted=true
  const times=()=>crossings(s,0,12).map(h=>Math.round(h.beat*100)/100)
  assert.deepEqual(times(),[0,6])
  s.trigger='Geometry'
  s.targets={Pendulums:[0,25,50,75]}
  assert.deepEqual(times(),[0,3,6,9])
  s.targets.Pendulums=[75]
  assert.deepEqual(times(),[9])
  s.targets.Pendulums=[]
  assert.deepEqual(times(),[])
  s.trigger='Custom'
  s.markers=[10,40]
  assert.deepEqual(times(),[1.2,4.8])
  assert.equal(crossings(s,0,1.2).length,0)
  assert.equal(crossings(s,1.2,4.8).length,1)
})
test('moving diamonds sound on actual encounters in both directions',()=>{
  const s={...scene(),view:'Pendulums',markers:[5],sweep:4}
  s.layers[1].muted=true
  const hits=crossings(s,0,24)
  assert.equal(hits.length,8)
  const windows=[]
  for(let n=0;n<960;n++)windows.push(...crossings(s,n/40,(n+1)/40))
  assert.equal(windows.length,hits.length)
  windows.forEach(({beat},j)=>{
    assert.ok(Math.abs(beat-hits[j].beat)<1e-8)
    const angle=Math.sin(2*Math.PI*phase(s,0,beat))
    const marker=Math.sin(2*Math.PI*(.05-sweepRate(s)*beat))
    assert.ok(Math.abs(angle-marker)<1e-8)
  })
})
test('Low Tide sounds on every visible center and edge through a full cycle',()=>{
  // The 0.10 Low Tide, with four targets per swing.
  const s=frozenPreset('Low Tide')
  const hits=crossings(s,0,cycleBeats(s))
  for(let i=0;i<s.count;i++){
    const voice=hits.filter(h=>h.i===i)
    assert.equal(voice.length,(4+i)*4)
    voice.forEach(({beat},j)=>assert.ok(Math.abs(phase(s,i,beat)-j/4)<1e-8))
  }
})
