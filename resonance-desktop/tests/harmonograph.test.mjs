// Harmonograph (docs/compositions/pendulum-garden.md): damped pendulums draw with
// pens, and a pen strikes where it crosses a centre line (or turns). Strike times
// are found exactly per drawing, so a seek hears what playback does. The built-in
// piece is Pendulum Garden.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets,chordAt,chordWindow,note} from '../src/engine/score.ts'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {harmonographDefaults,penDrawing,penSeed,penParts,penStride,penBassLane,penBedLane,penQuiet,ratioSets,penRatios} from '../src/engine/pendulum.ts'
import {penScene,penHits,penBeats,penPoint,penCacheSize,penChordWindow} from '../src/engine/harmonograph.ts'
import {analyze,secondsPerBeat} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {rhythmOf} from '../src/engine/discovery.ts'
import {soundOf,lookOf} from '../src/engine/kits.ts'
import {lendsRhythm} from '../src/engine/shuffle.ts'
import {applyWalk,walkKinds} from '../src/engine/walk.ts'
import {describeLayer,layerGroups,soloGroup,muteGroup} from '../src/engine/stack.ts'
import {duplicateArt,artOrigin} from '../src/engine/art.ts'
import {earlierScene} from './presets-0.10.mjs'

const piece=presets.find(p=>p.name==='Pendulum Garden')
const plain=(over={})=>({...piece,harmonograph:{...piece.harmonograph,...over}})
const round=x=>Math.round(x*1e6)/1e6
const seconds=s=>penBeats(s)*secondsPerBeat(s)

// An independent count: sample the pen's position finely and mark each change of
// sign (crossings) or of direction (turns), before the strike floor.
function bruteForce(pen,quiet,axis,turns,steps=60000){
  const at=t=>penPoint(pen,t)[axis],out=[],dt=quiet/steps
  let prev=at(0),slope=at(dt)-prev
  for(let j=1;j<=steps;j++){
    const t=j*dt,v=at(t)
    if(turns){const d=v-prev;if(j>1&&(d<0)!==(slope<0))out.push(t-dt);slope=d}
    else if((v<0)!==(prev<0))out.push(t-dt/2)
    prev=v
  }
  return out
}
test('Harmonograph: strike times equal brute-force sampled crossings and turns',()=>{
  const configs=[{},{detune:0},{detune:3,ratios:'Every ratio',pens:4},{ratios:'Octaves',period:60},{ratios:'Thirds',period:150,detune:.5}]
  for(const over of configs)for(const strike of [undefined,'Turns'])for(const n of [0,1,5]){
    const s=plain({...over,strike}),scene=penScene(s,n),{pens,quiet}=scene.drawing
    const dt=quiet/60000
    pens.forEach((pen,p)=>[0,1].forEach(axis=>{
      const lane=2*p+axis,mine=scene.strikes.filter(e=>e.i===lane).map(e=>e.t),brute=bruteForce(pen,quiet,axis,!!strike)
      const where=JSON.stringify({over,strike,n,lane})
      assert.equal(mine.length,brute.length,where)
      mine.forEach((t,j)=>assert.ok(Math.abs(t-brute[j])<=dt,where+' strike '+j+': '+t+' vs '+brute[j]))
      // Exact: the pen is on its centre line at a crossing.
      if(!strike)for(const t of mine)assert.ok(Math.abs(penPoint(pen,t)[axis])<1e-9,where)
    }))
  }
})
test('Harmonograph: seeking gives the same strikes and notes as playing through',()=>{
  const s=piece,D=penBeats(s),end=3.5*D
  const whole=crossings(s,0,end)
  const pieces=[]
  for(let b=0;b<end;b+=.37)pieces.push(...crossings(s,b,Math.min(end,b+.37)))
  assert.deepEqual(pieces,whole)
  // A fresh seek into drawing 2 hears the same notes.
  const from=2.4*D,seek=crossings({...s},from,from+30)
  assert.deepEqual(seek,whole.filter(h=>h.beat>=from-1e-9&&h.beat<from+30-1e-9))
  for(const h of seek)assert.deepEqual(note({...s},h.i,h.k,h.beat),note(s,h.i,h.k,h.beat))
})
test('Harmonograph: drawing boundaries are exact: one chord a drawing, strikes before the quiet, bass and bed at each swing',()=>{
  for(const s of [piece,plain({period:60}),plain({period:150,pens:1})]){
    const D=penBeats(s),bps=s.bpm/60
    assert.equal(cycleBeats(s),D)
    assert.equal(D,s.harmonograph.period*s.bpm/60)
    for(let n=0;n<4;n++){
      const w=chordWindow(s,n*D)
      assert.deepEqual([w.index,w.start,w.end],[n,n*D,(n+1)*D])
      assert.equal(chordWindow(s,(n+1)*D-1e-6).index,n)
      assert.equal(chordAt(s,n*D+1e-6).index,n)
      const scene=penScene(s,n)
      for(const e of scene.strikes){
        assert.ok(e.beat>=n*D&&e.beat<n*D+penQuiet*s.harmonograph.period*bps+1e-9)
        assert.equal(Math.floor(e.k/penStride),n,'k names its drawing')
      }
      // The bass pen turns at every sixth of the drawing; the bed sounds at the swing.
      const bass=scene.strikes.filter(e=>e.i===penBassLane).map(e=>round(e.beat))
      assert.deepEqual(bass,[0,1,2,3,4,5].map(m=>round(n*D+m*D/6)))
      assert.ok(scene.strikes.filter(e=>e.i===penBedLane).every(e=>e.beat===n*D))
    }
    assert.deepEqual(penChordWindow(s,D*2.5),chordWindow(s,D*2.5))
  }
})
test('Harmonograph: deterministic for each seed, and each drawing takes the next seed and its ratios',()=>{
  const a=penScene(plain({seed:4}),3).strikes,b=penScene(plain({seed:4}),3).strikes
  assert.deepEqual(a,b)
  assert.notDeepEqual(penScene(plain({seed:5}),3).strikes.map(e=>round(e.t)),a.map(e=>round(e.t)))
  const c=plain({seed:4}).harmonograph
  const seeds=Array.from({length:8},(_,n)=>penSeed(c,n))
  assert.equal(new Set(seeds).size,8,'a fixed sequence of seeds')
  for(let n=0;n<8;n++){
    const d=penDrawing(c,n)
    assert.equal(d.seed,seeds[n])
    const use=ratioSets.find(r=>r.name===c.ratios).use
    for(const pen of d.pens){
      assert.ok(use.includes(pen.ratio))
      const {a,b}=penRatios[pen.ratio],lo=Math.min(pen.fx,Math.round(pen.fy-c.detune)),hi=Math.max(pen.fx,pen.fy)
      // The lateral swings are a:b, one of them moved by the detune.
      assert.ok([pen.fx*b/a,pen.fx*a/b].some(f=>Math.abs(Math.abs(pen.fy-f)-c.detune)<1e-9),JSON.stringify(pen))
      assert.ok(lo>0&&hi>lo)
    }
  }
})
test('Harmonograph: velocity follows the swing left: each drawing starts strong and decays to quiet',()=>{
  for(const s of [piece,plain({strike:'Turns'}),plain({period:60})]){
    const scene=penScene(s,1)
    for(let lane=0;lane<penBassLane+1;lane++){
      const v=scene.strikes.filter(e=>e.i===lane).map(e=>e.velocity-(e.align?.08:0))
      for(let j=1;j<v.length;j++)assert.ok(v[j]<=v[j-1]+1e-12,'lane '+lane)
      if(v.length>2)assert.ok(v[0]>.75&&v.at(-1)<.45,'lane '+lane+': '+v[0]+' to '+v.at(-1))
    }
  }
})
test('Harmonograph: one note a lane a drawing, rising from x to y and from the inner pen out, from the clean pool',()=>{
  for(let n=0;n<6;n++){
    const scene=penScene(piece,n),pens=piece.harmonograph.pens,lanes=scene.lanes.slice(0,2*pens)
    for(let j=1;j<lanes.length;j++)assert.ok(lanes[j]>lanes[j-1],'drawing '+n+': '+lanes)
    assert.ok(lanes.every(m=>m>=piece.harmonograph.low&&m<=piece.harmonograph.high))
    assert.ok(scene.lanes[penBassLane]>=36&&scene.lanes[penBassLane]<48)
    for(const e of scene.strikes)if(e.i<penBedLane)assert.equal(e.midi,scene.lanes[e.i])
  }
})
test('Pendulum Garden scores 100 on the calm bar over six drawings, under two and a half strikes a second',()=>{
  for(const s of [piece,plain({strike:'Turns'})]){
    const r=analyze(s,{seconds:6*seconds(s),maxSeconds:6*seconds(s)})
    assert.equal(r.score,100,r.flags.join('; '))
    assert.ok(r.rhythm.perSecondMean<=2.4,'calm density: '+r.rhythm.perSecondMean)
    assert.equal(r.harmony.semitoneClusters,0)
    assert.equal(r.harmony.bedRubClusters,0)
    assert.equal(r.harmony.outsideHarmony,0)
    assert.equal(r.pacing.chordMin,96)
  }
  // Four pens on every ratio and the widest detune stay on the bar.
  const busy=plain({pens:4,ratios:'Every ratio',detune:3}),rb=analyze(busy,{seconds:3*seconds(busy),maxSeconds:3*seconds(busy)})
  assert.ok(rb.score>=95,rb.flags.join('; '))
})
// The three pens it had before it opened with four: saved copies keep them.
test('Pendulum Garden is pinned: its first drawing never changes',()=>{
  const fixture=JSON.parse(readFileSync(new URL('./fixtures/pendulum-garden.json',import.meta.url),'utf8'))
  const pinned=s=>crossings(s,0,penBeats(s)).map(h=>[h.i,h.k,round(h.beat),note(s,h.i,h.k,h.beat).midi])
  assert.deepEqual(pinned(earlierScene('Pendulum Garden')),fixture)
  // Today's fourth pen joins them: the ratios and swings of the first three are the same.
  const now=penDrawing({...piece.harmonograph},0),was=penDrawing({...earlierScene('Pendulum Garden').harmonograph},0)
  assert.deepEqual(now.pens.slice(0,3),was.pens.slice(0,3))
  assert.equal(now.pens.length,4)
})
test('Harmonograph: the drawing cache is bounded',()=>{
  for(let n=0;n<200;n++)penScene(piece,n)
  assert.ok(penCacheSize()<=16,'cache holds '+penCacheSize())
  // A drawing far away is rebuilt the same.
  assert.deepEqual(penScene({...piece},3).strikes,penScene(piece,3).strikes)
})
test('Harmonograph: parts mute, solo and change sound without moving any note; pens past the count and the bass pen off are silent',()=>{
  const D=penBeats(piece),base=penHits(piece,0,2*D)
  const muted=penHits(plain({parts:{1:{muted:true}}}),0,2*D)
  assert.deepEqual(muted,base.filter(h=>h.i>>1!==1||h.i>=penBassLane))
  const solo=penHits(plain({soloPart:4}),0,2*D)
  assert.deepEqual(solo,base.filter(h=>h.i===penBassLane))
  assert.deepEqual(penHits(plain({parts:{0:{sound:'Kalimba'}}}),0,2*D),base)
  assert.deepEqual(penHits(plain({bass:false}),0,2*D),base.filter(h=>h.i!==penBassLane))
  assert.ok(!penHits(plain({pens:1}),0,2*D).some(h=>h.i>=2&&h.i<penBassLane))
  assert.equal(penParts.length,6)
})
test('Harmonograph scenes validate, round-trip through a backup and keep their own voices',()=>{
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(piece)))),JSON.stringify(piece))
  const away={...piece,harmonograph:undefined,savedHarmonograph:piece.harmonograph}
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(away)))),JSON.stringify(away))
  const full=plain({strike:'Turns',rig:false,fade:'Whole drawing',width:2,symmetry:6,parts:{0:{volume:20,sound:'Harp'}},soloPart:4})
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(full)))),JSON.stringify(full))
  const bad=[{pens:0},{pens:5},{ratios:'Sevenths'},{detune:.3},{detune:9},{period:10},{strike:'Wobble'},{bass:'yes'},{low:90,high:60},
    {fade:'Forever'},{width:9},{symmetry:5},{parts:{6:{}}},{parts:{0:{volume:200}}},{soloPart:7},{extra:1}]
  for(const over of bad)assert.throws(()=>validateScore(JSON.parse(JSON.stringify(plain(over)))),JSON.stringify(over))
  // One arrangement at a time; a shape layer cannot hold a harmonograph.
  const both={...piece,conversation:presets.find(p=>p.name==='Between the Words').conversation}
  assert.throws(()=>validateScore(JSON.parse(JSON.stringify(both))))
  const stacked={...piece,stack:[{...artOrigin},{...artOrigin,id:1,title:'Copy',content:{...piece,stack:undefined}}]}
  assert.throws(()=>validateScore(JSON.parse(JSON.stringify(stacked))))
  // Duplicating it as a shape plays its voices, the harmonograph kept.
  const copy=duplicateArt(piece,artOrigin)
  assert.equal(copy.content.harmonograph,undefined)
  assert.deepEqual(copy.content.savedHarmonograph,piece.harmonograph)
})
test('Harmonograph in Layers: one row, its pens as child rows with solo and mute',()=>{
  assert.equal(describeLayer(piece),'Harmonograph · 4 pens')
  assert.deepEqual(layerGroups(piece).map(g=>g.name),['Pen 1','Pen 2','Pen 3','Pen 4','Bass pen','Bed'])
  assert.deepEqual(layerGroups(plain({pens:1,bass:false})).map(g=>g.name),['Pen 1','Bed'])
  const soloed={...piece,...soloGroup(piece,1)}
  assert.equal(soloed.harmonograph.soloPart,1)
  assert.ok(layerGroups(soloed).find(g=>g.index===1).solo)
  const muted={...piece,...muteGroup(piece,2)}
  assert.equal(muted.harmonograph.parts[2].muted,true)
  assert.equal({...muted,...muteGroup(muted,2)}.harmonograph.parts[2].muted,false)
})
test('Shuffle options read a Harmonograph: it lends no rhythm, and Keep sound and Keep look still work',()=>{
  assert.equal(rhythmOf(piece),undefined)
  assert.ok(!lendsRhythm(piece))
  assert.equal(soundOf(piece).mix.sound,'Vibraphone')
  assert.equal(lookOf(piece).fields.palette,'Dusk')
})
test('Harmonograph: every harmony walk plays in its own chords and keeps the calm bar',()=>{
  for(const kind of walkKinds){
    const s={...piece,...applyWalk(piece,kind,'Sevenths')},D=penBeats(s)
    const r=analyze(s,{seconds:3*seconds(s),maxSeconds:3*seconds(s)})
    assert.equal(r.score,100,kind+': '+r.flags.join('; '))
    for(let n=0;n<3;n++)assert.equal(chordAt(s,n*D+1e-6).index,n)
  }
})
test('Harmonograph: Symmetry’s sheet is drawn over the frames before it shows, and a seek draws the same one',async()=>{
  const {sceneOf}=await import('../src/engine/share.ts'),s=sceneOf({kind:'discovery',seed:133,version:8},55)
  assert.equal(s.harmonograph.symmetry,6)
  // A canvas that keeps the strokes drawn since its size was last set; drawn counts every stroke on a sheet.
  let drawn=0
  const canvas=sheet=>{
    const ink=[],ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='getTransform'?()=>({a:2,b:0}):(...a)=>{
      if(k==='stroke'){ink.push([t.at,t.lineWidth,t.strokeStyle,t.globalAlpha].join());if(sheet)drawn++}
      if(k==='moveTo')t.at=a.join()
      if(k==='drawImage')t.sheet=[...a[0].ink]
      return {addColorStop(){}}
    },set:(t,k,v)=>{t[k]=v;return true}})
    return {ink,getContext:()=>ctx,set width(_){ink.length=0},height:0}
  }
  const before=globalThis.document
  globalThis.document={createElement:canvas}
  try{
    const stage=canvas('').getContext('2d'),frame=(draw,seconds,detail=0)=>{draw(stage,s,seconds*s.bpm/60,300,800,700,detail);return stage.sheet}
    const {drawHarmonograph:play}=await import('../src/visualizers/harmonograph.ts?play'),{drawHarmonograph:seek}=await import('../src/visualizers/harmonograph.ts?seek')
    // A minute in, thirty frames a second: each frame draws a small part of the 6 copies' sheet.
    let most=0,shown
    frame(play,60)
    for(let j=1;j<=75;j++){
      const was=drawn
      shown=frame(play,60+j/30)
      most=Math.max(most,drawn-was)
    }
    assert.ok(shown.length>100&&most>0&&most<shown.length/10,most+' of '+shown.length)
    assert.deepEqual(shown,frame(seek,62.5))
    // Detail stepping down keeps the sheets already drawn or begun; those after have fewer points.
    assert.deepEqual(frame(play,62.6,3),shown)
    frame(play,63.1,3)
    assert.ok(frame(play,64.1,3).length<shown.length)
  }finally{globalThis.document=before}
})
