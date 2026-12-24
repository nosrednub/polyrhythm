// Moiré (an Individual-voices view): each melody voice turns a fine grating as it circles, and where
// gratings overlap their interference draws large, slow shapes. Timing is Orbits' own (the Plate pins
// in fixtures/view-plate.json hold for Moiré too). The shape two gratings make depends only on the
// angle between them, so it returns as often as their turns differ, and everything clears when the
// voices meet. Silk and Rosette are its pieces (docs/compositions/moire.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crossings,cycleBeats,phase,rate,turns} from '../src/engine/rhythm.ts'
import {presets,longArc,withVoices,note,playbackBpm} from '../src/engine/score.ts'
import {discoveryV5,discoveryV6,recallDiscovery} from '../src/engine/discovery.ts'
import {validateScore} from '../src/engine/library.ts'
import {analyze} from '../src/engine/musicality.ts'
import {lookOf,validLook,geometries,everyView} from '../src/engine/kits.ts'
import {validRandomRhythm} from '../src/engine/randomize.ts'
import {makeViews} from '../src/engine/create.ts'
import {laneOrder,basePitch} from '../src/visualizers/lanes.ts'
import {moireCaps,moireCells,moireLeans,moireReach,moireVoices,moirePitch,moireState,moireBeats,moireSampler,moireField,drawMoire} from '../src/visualizers/moire.ts'
import {stageViews} from '../src/visualizers/registry.ts'
import {mountOrbits} from '../src/visualizers/orbits.ts'
import {onsets,fingerprint} from '../scripts/view-rhythms-golden.mjs'
import {plateKeys} from '../scripts/view-plate-golden.mjs'

const golden=JSON.parse(readFileSync(new URL('./fixtures/view-plate.json',import.meta.url),'utf8'))
const [w,h]=[1200,800],R=Math.min(w,h)*.436
const moire=(s,grating)=>({...s,view:'Moiré',...grating?{moire:{grating}}:{}})
const silk=presets.find(p=>p.name==='Silk'),rosette=presets.find(p=>p.name==='Rosette')
// Four of Silk's voices, slow and a turn apart: the plainest moiré.
const four={...silk,count:6,layers:silk.layers.map((l,i)=>i>1&&i<6?{...l,turns:13-i}:l)}
const kinds=['Rings','Spokes','Lines']
// Two melody voices alone, at 13 and 8 turns.
const pair=moire({...structuredClone(presets.find(p=>p.name==='Still Water')),count:2})
pair.layers[0].turns=13;pair.layers[1].turns=8
const turnBy=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
const wrap=a=>{const t=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI);return Math.min(t,2*Math.PI-t)}

test('Moiré strikes exactly as Orbits and Plate do under every Note trigger',()=>{
  let n=0
  for(const [name,s] of plateKeys()){
    assert.deepEqual(fingerprint(onsets({...s,view:'Moiré'})),golden[name],name.replace('/Plate/','/Moiré/'))
    n++
  }
  assert.ok(n>=60,String(n))
  const o=presets[0],p=moire(o,'Spokes')
  for(let i=0;i<o.count;i++)assert.deepEqual(note(p,i,3,1),note(o,i,3,1))
  // Grating and Line density are drawing only: strikes never read them.
  const s=moire(recallDiscovery(76,55,5)),C=cycleBeats(s)
  for(const grating of kinds)for(const density of ['Fine','Coarse'])
    assert.deepEqual(crossings({...s,moire:{grating,density}},0,C),crossings(s,0,C))
})

test('Moiré gratings: melody voices that sound, inside out, capped by Detail with the whole register kept',()=>{
  assert.deepEqual(moireCaps,[6,6,5,4])
  assert.deepEqual(moireCells,[176,144,112,80])
  for(const base of [silk,rosette,presets[0],longArc,recallDiscovery(76,55,5)]){
    const s=moire(base),melody=laneOrder(s,[...Array(s.count).keys()].filter(i=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'))
    for(let d=0;d<4;d++){
      const v=moireVoices(s,d)
      assert.ok(v.length===Math.min(moireCaps[d],melody.length),s.name+' '+d)
      assert.ok(v.every(i=>s.layers[i].role!=='Bass'),s.name)
      // Inner lane first and outer lane last, in lane order.
      assert.equal(v[0],melody[0]);assert.equal(v.at(-1),melody.at(-1))
      v.forEach((i,k)=>assert.ok(!k||melody.indexOf(i)>melody.indexOf(v[k-1]),s.name))
    }
  }
  // Silent voices carry no grating.
  const hush=moire({...silk,layers:silk.layers.map((l,i)=>i===2?{...l,volume:0}:l)})
  assert.ok(!moireVoices(hush).includes(2)&&moireVoices(silk).includes(2))
  // Each grating leans toward its voice: Rings and Spokes centred a little way out at the voice's
  // angle, which is its phase; Lines turn about the centre.
  for(const grating of kinds){
    const s=moire(silk,grating),b=cycleBeats(s)*.37
    for(const g of moireState(s,b,R)){
      const a=2*Math.PI*phase(s,g.i,b),e=R*moireLeans[grating]
      assert.ok(Math.abs(g.angle-a)<1e-12)
      assert.ok(Math.abs(g.x-e*Math.sin(a))<1e-9&&Math.abs(g.y+e*Math.cos(a))<1e-9,grating)
    }
  }
  // Spacing never under 4.5 px, so a phone never aliases; finer and coarser by Line density.
  for(const R of [60,170,400])for(const density of [undefined,'Fine','Coarse'])assert.ok(moirePitch({...silk,moire:{density}},R).p>=4.5)
  const [m,f,c]=[undefined,'Fine','Coarse'].map(density=>moirePitch({...silk,moire:{density}},400))
  assert.ok(f.p<m.p&&m.p<c.p&&f.n>m.n&&m.n>c.n)
})

test('the moiré returns as often as two voices’ turns differ, and all of it at the full alignment',()=>{
  const C=cycleBeats(pair)
  // Rings and Spokes: 13 − 8 = 5 times a cycle; Lines twice that, as their lines repeat each half turn.
  assert.equal(moireBeats(pair,0,1),5)
  assert.equal(moireBeats(moire(pair,'Lines'),0,1),10)
  assert.equal(moireBeats(silk,3,4),1)
  for(const grating of kinds){
    const s=moire(pair,grating),d=moireBeats(s,0,1),sample=moireSampler(s,moireState(s,0,R),R,1)
    for(const b of [.031,.2,.47].map(f=>f*C)){
      const now=moireState(s,b,R),later=moireState(s,b+C/d,R)
      // One turn of the whole stage maps every grating onto its later self: a rigid rotation.
      const turn=later[0].angle-now[0].angle
      for(let q=0;q<2;q++){
        const [x,y]=turnBy([now[q].x,now[q].y],turn)
        assert.ok(Math.abs(x-later[q].x)<1e-6*R&&Math.abs(y-later[q].y)<1e-6*R,grating)
        // Lines look the same after half a turn.
        assert.ok(wrap((later[q].angle-now[q].angle-turn)*(grating==='Lines'?2:1))<1e-9,grating)
      }
      // So the glow at every point is the glow at that point turned.
      const a=moireSampler(s,now,R,1),z=moireSampler(s,later,R,1),one=new Float64Array(1)
      for(let k=0;k<40;k++){
        const pt=[R*.9*Math.cos(k*2.4)*Math.sqrt(k/40),R*.9*Math.sin(k*2.4)*Math.sqrt(k/40)],[x,y]=turnBy(pt,turn)
        assert.ok(Math.abs(a(...pt,one)-z(x,y,one))<1e-6,grating+' '+k)
      }
    }
    // And at the reunion every grating is back where it began.
    const end=moireState(s,C,R),start=moireState(s,0,R),one=new Float64Array(1)
    end.forEach((g,q)=>assert.ok(Math.abs(g.x-start[q].x)<1e-6&&Math.abs(g.y-start[q].y)<1e-6&&wrap(g.angle-start[q].angle)<1e-9,grating))
    assert.ok(Math.abs(moireSampler(s,end,R,1)(R*.3,R*.2,one)-sample(R*.3,R*.2,one))<1e-9)
  }
})

test('the moiré clears as the voices meet and blooms between: slow shapes, never finer than its cells',()=>{
  for(const grating of kinds){
    const s=moire(four,grating),C=cycleBeats(s),N=moireCells[0]
    const field=b=>moireField(s,moireState(s,b,R),R,N,Array.from({length:5},()=>[255,255,255]),[1,1,1,1])
    const lit=data=>{let n=0;for(let j=0;j<data.length;j+=4)if(data[j]>24)n++;return n/(N*N)}
    // At the reunion every grating coincides: nothing glows.
    assert.equal(lit(field(0)),0,grating)
    assert.equal(lit(field(C)),0,grating)
    // Between, large shapes light a good part of the stage.
    const between=Math.max(...[.02,.05,.25,.5].map(f=>lit(field(f*C))))
    assert.ok(between>.12,grating+' '+between)
  }
  // Slow: from cell to cell the glow changes gently (no fringe finer than a few cells).
  const s=moire(rosette),N=moireCells[0],data=moireField(s,moireState(s,cycleBeats(s)*.33,R),R,N,Array.from({length:5},()=>[255,255,255]),Array(6).fill(1))
  let jumps=0,steps=0
  for(let row=1;row<N;row++)for(let col=1;col<N;col++){
    const at=(row*N+col)*4
    steps++
    if(Math.abs(data[at]-data[at-4])>90||Math.abs(data[at]-data[at-4*N])>90)jumps++
  }
  assert.ok(jumps/steps<.01,String(jumps/steps))
})

// One frame through a recording canvas: each call with the alpha and stroke style it ran with.
function recorder(){
  const calls=[],state={}
  const ctx=new Proxy(state,{get(target,key){
    if(key in target)return target[key]
    return (...args)=>{calls.push({key,args,alpha:target.globalAlpha,style:target.strokeStyle});return {addColorStop(){}}}
  },set(target,key,value){target[key]=value;return true}})
  return {ctx,calls}
}
function frame(s,b){
  const {ctx,calls}=recorder()
  const canvas={width:w,height:h,getContext:()=>ctx}
  const element=()=>({textContent:'',title:'',style:{}})
  const player={score:s,beat:()=>b,recent:[],playing:true,elapsed:()=>0,audition:async()=>{}}
  const saved=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
  globalThis.ResizeObserver=class{observe(){}disconnect(){}}
  try{mountOrbits(canvas,player,element(),element(),true)()}
  finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.ResizeObserver]=saved}
  return calls
}

test('a strike brightens its voice’s grating for a moment; fast voices and fast playback fade the glow and the lines, never flickering',()=>{
  const s=moire(four,'Lines'),pal=['#ff0000','#00ff00','#0000ff','#ffff00','#00ffff','#ff00ff'],C=cycleBeats(s),spb=playbackBpm(s)/60
  const hit=crossings(s,C*.3,C).find(x=>s.layers[x.i].role!=='Bass'),col=pal[hit.i%pal.length]
  const alpha=(b,hits,score=s)=>{const {ctx,calls}=recorder();drawMoire(ctx,score,b,R,pal,1,hits);return calls.find(c=>c.key==='stroke'&&c.style===col)?.alpha??0}
  const at=hit.beat+.1*spb,rest=alpha(at,[])
  assert.ok(rest>0)
  assert.ok(alpha(at,[{i:hit.i,beat:hit.beat,force:1}])>2*rest)
  assert.ok(alpha(hit.beat+6*spb,[{i:hit.i,beat:hit.beat,force:1}])<1.1*alpha(hit.beat+6*spb,[]))
  // At 32 times the speed the lines would race past: they fade rather than strobe.
  assert.ok(alpha(at,[],{...s,slowdown:1/32})<.5*rest)
  // The glow: from one frame (1/60 s) to the next almost no cell changes by more than an eighth, at
  // any speed, on slow and fast scenes alike; at 8 times the speed it rests.
  const N=moireCells[0],white=Array(8).fill([255,255,255]),ones=Array(8).fill(1)
  const field=(t,b)=>moireField(t,moireState(t,b,R),R,N,white,ones)
  for(const [base,grating] of [[silk],[rosette],[four,'Lines'],[silk,'Spokes'],[rosette,'Rings'],[presets.find(p=>p.name==='The Great Convergence')]]){
    for(const speed of [1,2,8,32]){
      const t=moire({...base,slowdown:1/speed},grating),C=cycleBeats(t),frame=playbackBpm(t)/3600
      let lit=0
      for(const f of [.05,.13,.3,.47,.71]){
        const a=field(t,f*C),z=field(t,f*C+frame)
        let jumps=0
        for(let j=0;j<a.length;j+=4){if(Math.abs(a[j]-z[j])>32)jumps++;if(a[j]>24)lit++}
        assert.ok(jumps<.002*N*N,base.name+' '+(grating??'')+' '+speed+'× '+jumps)
      }
      if(speed>=8)assert.equal(lit,0,base.name+' '+speed+'×')
      if(speed===1&&base!==presets.find(p=>p.name==='The Great Convergence'))assert.ok(lit>.1*5*N*N,base.name+' '+(grating??'')+' glows at 1×')
    }
  }
})

test('Moiré draws its gratings, and every frame is finite at 88 voices',()=>{
  assert.ok(stageViews.moire,'registered on import')
  for(const grating of kinds){
    const {ctx,calls}=recorder()
    drawMoire(ctx,moire(rosette,grating),cycleBeats(rosette)*.4,R,['#ffffff'],1,[])
    assert.ok(calls.filter(c=>c.key==='stroke').length>=moireVoices(rosette).length,grating)
  }
  for(const base of [presets[0],longArc,silk,recallDiscovery(76,55,5)])for(const grating of kinds){
    const big=moire({...base,...withVoices(base,88)},grating)
    const calls=frame(big,cycleBeats(big)*.21)
    assert.ok(calls.some(c=>c.key==='arc'||c.key==='lineTo'),big.name)
    assert.ok(calls.every(c=>c.args.every(a=>typeof a!=='number'||Number.isFinite(a))),big.name+' '+grating+': finite drawing')
  }
})

test('Silk and Rosette: Moiré pieces that meet the calm bar and save as they are',()=>{
  assert.ok(silk&&rosette,'the presets exist')
  // After the Orrery pieces (pieces.test.mjs pins the whole order).
  const names=presets.map(p=>p.name)
  assert.deepEqual(names.slice(names.indexOf('Resonant Chain'),names.indexOf('Resonant Chain')+3),['Resonant Chain','Silk','Rosette'])
  for(const s of [silk,rosette]){
    assert.equal(s.view,'Moiré')
    assert.equal(cycleBeats(s)*60/playbackBpm(s),240,'a 4-minute cycle')
    assert.ok(s.layers[0].role==='Bass'&&s.layers[0].changesChord&&s.layers[1].role==='Bass')
    const r=analyze(s)
    assert.equal(r.score,100,s.name+' '+JSON.stringify(r.flags))
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
    // Low notes inside: the melody's notes rise lane by lane outward, under every chord.
    const out=laneOrder(s,[...Array(s.count).keys()].filter(i=>s.layers[i].role!=='Bass'))
    for(const f of [.01,.3,.5,.7,.9]){
      const midi=out.map(i=>note(s,i,1,cycleBeats(s)*f).midi)
      midi.forEach((m,k)=>assert.ok(!k||m>midi[k-1],s.name+' '+f+' '+midi))
    }
    // The gratings, inner to outer: neighbours' turns differ a little, so their shapes move slowly.
    const v=moireVoices(s)
    assert.equal(v.length,6)
    assert.ok(v.slice(1).every((i,k)=>moireBeats(s,v[k],i)>=1&&moireBeats(s,v[k],i)<=5),s.name)
  }
  // Silk: thirteen voices on 20 down to 8 turns over a Drawbar Organ conductor, each a turn from the next.
  assert.equal(silk.count,15)
  assert.deepEqual(silk.layers.slice(0,15).map(l=>l.turns),[4,12,...Array.from({length:13},(_,k)=>20-k)])
  assert.deepEqual([...new Set(silk.layers.slice(0,15).map(l=>l.sound))],['Drawbar Organ','Low Strings','Harp','Vibraphone','Glass Bell'])
  assert.equal(silk.moire,undefined)
  // Rosette: one wave of twelve over three instruments, 26 down to 9, on Spokes.
  assert.equal(rosette.count,14)
  assert.deepEqual(rosette.layers.slice(2,14).map(l=>l.turns),[26,25,23,22,20,19,16,15,13,12,10,9])
  assert.deepEqual(rosette.moire,{grating:'Spokes'})
  assert.ok(basePitch(rosette,2)<basePitch(rosette,13))
})

test('Moiré is saved and validated, never drawn by Randomize, Discovery or New scene, and Keep look and Keep rhythm from it recall exactly',()=>{
  assert.ok(!geometries.includes('Moiré')&&everyView.includes('Moiré')&&!makeViews.includes('Moiré'))
  const s=moire(recallDiscovery(76,55,5))
  assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(s)))),JSON.stringify(s))
  for(const options of [{grating:'Spokes'},{density:'Fine'},{grating:'Lines',density:'Coarse'},{}]){
    const t={...s,moire:options}
    assert.equal(JSON.stringify(validateScore(JSON.parse(JSON.stringify(t)))),JSON.stringify(t))
  }
  for(const bad of [{grating:'Dots'},{density:'Dense'},{grating:'Rings',extra:1},[],'Rings'])
    assert.throws(()=>validateScore({...structuredClone(s),moire:bad}),JSON.stringify(bad))
  // Orrery's options are checked as before.
  assert.throws(()=>validateScore({...structuredClone(s),orrery:{weave:'Everything'}}))
  assert.doesNotThrow(()=>validateScore({...structuredClone(s),orrery:{weave:'All pairs',fade:'Short'}}))
  assert.throws(()=>validateScore({...structuredClone(s),view:'Moire'}))
  assert.ok(validRandomRhythm({view:'Moiré',bpm:60,cycle:64,turns:[3,5,8],phases:[0,0,0]}))
  const look=lookOf(s)
  assert.ok(validLook(look))
  for(const [version,make] of [[5,(n,o)=>discoveryV5(n,55,o)],[6,(n,o)=>discoveryV6(n,55,o)]]){
    for(const request of [{look},{keepRhythmFrom:s}]){
      const kept=make(4242,request)
      assert.equal(kept.view,'Moiré','v'+version)
      const stored=JSON.parse(JSON.stringify(kept))
      assert.equal(JSON.stringify(validateScore(stored)),JSON.stringify(kept),'v'+version)
      assert.equal(JSON.stringify(recallDiscovery(4242,55,version,stored.discoveryOptions)),JSON.stringify(kept),'v'+version)
    }
  }
  assert.ok(rate(s,0)>0&&turns(s,0)>0)
})
