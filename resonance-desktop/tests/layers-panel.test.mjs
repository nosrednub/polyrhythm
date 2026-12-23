// Layers panel (LayersPanel.tsx, engine/stack.ts): the eye, layer solo and lock of shape
// layers, and solo and mute of the groups inside a layer, as the scheduler hears them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {artLayers,duplicateArt,soloShapes} from '../src/engine/art.ts'
import {fresh} from '../src/engine/rhythm.ts'
import {Player} from '../src/engine/audio.ts'
import {validateScore} from '../src/engine/library.ts'
import {presets} from '../src/engine/score.ts'
import {layerGroups,soloGroup,muteGroup,setLayer,toggleEye,toggleMute,layerVisible,moveLayer,lockedBy,groupStart,describeLayer} from '../src/engine/stack.ts'

// Discovery 14184 v6: Main (Orbits, voice groups) and Halo (a Pendulum path pattern) in front.
const base=fresh(recallDiscovery(14184,50,6))
// Strikes the scheduler sends in the first `seconds`, counted per shape layer id, on a virtual clock.
function heard(s,seconds=240){
  const player=new Player(s),out={},ctx={currentTime:0}
  player.playing=true
  player.mixer={ctx,sustain(){},trigger:(_,i,k,t,b,master,art)=>{out[art.id]=(out[art.id]??0)+1}}
  for(let n=0;n<seconds*10;n++){ctx.currentTime=n/10;player.tick()}
  return out
}
test('the eye hides a shape layer and its speaker silences it; the scheduler plays only soloed layers',()=>{
  assert.deepEqual(artLayers(base).map(a=>a.id),[0,1])
  const all=heard(base)
  assert.ok(all[0]>0&&all[1]>0,JSON.stringify(all))
  // Eye off on Halo: hidden only, so it still plays exactly as before.
  const hidden={...base,stack:toggleEye(base,1)}
  assert.deepEqual([hidden.stack[1].hidden,hidden.stack[1].mute],[true,false])
  assert.equal(layerVisible(hidden.stack[1]),false)
  assert.deepEqual(heard(hidden),all)
  // Eye on again restores the scene.
  assert.deepEqual({...hidden,stack:toggleEye(hidden,1)},base)
  // The speaker: muted and silent but still shown; Main plays exactly as before. Again restores it.
  const muted={...base,stack:toggleMute(base,1)}
  assert.deepEqual([muted.stack[1].hidden,muted.stack[1].mute],[false,true])
  assert.equal(layerVisible(muted.stack[1]),true)
  assert.deepEqual(heard(muted),{0:all[0]})
  assert.deepEqual({...muted,stack:toggleMute(muted,1)},base)
  // An older scene whose eye hid and muted at once: the eye shows it, the speaker brings the sound back.
  const old={...base,stack:setLayer(base,1,{hidden:true,mute:true})}
  const shown={...old,stack:toggleEye(old,1)}
  assert.deepEqual([shown.stack[1].hidden,shown.stack[1].mute],[false,true])
  assert.deepEqual({...shown,stack:toggleMute(shown,1)},base)
  // Solo Halo: only Halo plays. Solo both: both play.
  const solo={...base,stack:setLayer(base,1,{solo:true})}
  assert.deepEqual([...soloShapes(solo)],[1])
  assert.deepEqual(heard(solo),{1:all[1]})
  assert.deepEqual(heard({...solo,stack:setLayer(solo,0,{solo:true})}),all)
  // A voice solo inside Main counts as a solo too, as before.
  const voice={...solo,layers:solo.layers.map((v,i)=>i===2?{...v,solo:true}:v)}
  assert.deepEqual([...soloShapes(voice)].sort(),[0,1])
  // A soloed layer that is muted is silent, and the rest play; one that is only hidden still plays alone.
  assert.deepEqual(heard({...solo,stack:toggleMute(solo,1)}),{0:all[0]})
  assert.deepEqual(heard({...solo,stack:toggleEye(solo,1)}),{1:all[1]})
})
test('absent solo and lock leave a scene unchanged; on, they are stored, validated and dropped by copies',()=>{
  assert.equal(soloShapes(base),undefined)
  assert.ok(artLayers(base).every(a=>!('solo' in a)&&!('lock' in a)))
  // On, then off: the stored scene is byte-identical, so presets and links still match.
  const on={...base,stack:setLayer(base,1,{solo:true,lock:true})}
  assert.deepEqual([on.stack[1].solo,on.stack[1].lock],[true,true])
  assert.equal(JSON.stringify({...on,stack:setLayer(on,1,{solo:false,lock:false})}),JSON.stringify(base))
  // Validated like the other layer fields; a backup with them round-trips.
  const json=JSON.parse(JSON.stringify(on))
  assert.deepEqual(validateScore(json),json)
  assert.throws(()=>validateScore({...json,stack:[json.stack[0],{...json.stack[1],lock:'yes'}]}))
  assert.throws(()=>validateScore({...json,stack:[json.stack[0],{...json.stack[1],solo:1}]}))
  // Lock changes nothing heard; a copy starts unlocked and without a solo.
  const locked={...base,stack:setLayer(base,1,{lock:true})}
  assert.deepEqual(heard(locked,120),heard(base,120))
  const copy=duplicateArt(on,on.stack[1])
  assert.ok(!('solo' in copy)&&!('lock' in copy))
  // An edit that changes or removes a locked layer is refused; reordering is not an edit.
  assert.equal(lockedBy(locked.stack,locked.stack.map(a=>a.id===1?{...a,x:.1}:a))?.id,1)
  assert.equal(lockedBy(locked.stack,[locked.stack[0]])?.id,1)
  assert.equal(lockedBy(locked.stack,[...locked.stack].reverse()),undefined)
  assert.equal(lockedBy(base.stack,base.stack.map(a=>({...a,x:.1}))),undefined)
})
test('voice groups, pattern groups and conversation parts solo and mute as a whole, and rows move front and back',()=>{
  assert.equal(describeLayer(base),'Orbits · 13 voices')
  const halo=base.stack[1].content
  assert.equal(describeLayer(halo),'Pendulum path · 12 notes')
  // Voice groups of Main: the bass, then two high bands, numbered.
  const groups=layerGroups(base)
  assert.deepEqual(groups.map(g=>g.name),['Bass · 1 voice','High 1 · 6 voices','High 2 · 6 voices'])
  assert.equal(groupStart(base,2),7)
  const solo={...base,...soloGroup(base,1)}
  assert.deepEqual(solo.layers.slice(0,13).map(v=>!!v.solo),[false,true,true,true,true,true,true,false,false,false,false,false,false])
  assert.equal(layerGroups(solo)[1].solo,true)
  // The same press again clears it: the voices are as they were.
  assert.deepEqual({...solo,...soloGroup(solo,1)}.layers.map(v=>!!v.solo),base.layers.map(v=>!!v.solo))
  const muted={...base,...muteGroup(base,2)}
  assert.ok(layerGroups(muted)[2].muted&&!layerGroups(muted)[1].muted)
  const heardMuted=heard(muted,120),heardBase=heard(base,120)
  assert.ok(heardMuted[0]<heardBase[0]&&heardMuted[1]===heardBase[1],JSON.stringify([heardMuted,heardBase]))
  // Pattern groups: Solo sets the pattern's solo group, Mute its group layer.
  assert.deepEqual(layerGroups(halo).map(g=>g.name),['Group 1 · 4 notes','Group 2 · 4 notes','Group 3 · 4 notes'])
  const p={...halo,...soloGroup(halo,2)}
  assert.equal(p.ensemble.soloGroup,2)
  assert.equal({...p,...soloGroup(p,2)}.ensemble.soloGroup,undefined)
  const m={...p,...muteGroup(p,2)}
  assert.deepEqual([m.ensemble.soloGroup,m.ensemble.groupLayers[2].muted],[undefined,true])
  // A Conversation's parts are its groups (canons past its count left out); Solo and Mute act on the part.
  const talk=presets.find(p=>p.name==='Between the Words')
  assert.match(describeLayer(talk),/^Conversation · \d+ rings$/)
  const parts=layerGroups(talk).map(g=>g.name)
  assert.deepEqual(parts,['Voice',...['Canon 1','Canon 2','Canon 3','Canon 4'].slice(0,talk.conversation.canons),'Ticks','Root','Bed','Bowl'])
  const quiet={...talk,...muteGroup(talk,6)}
  assert.equal(quiet.conversation.parts[6].muted,true)
  const alone={...quiet,...soloGroup(quiet,6)}
  assert.deepEqual([alone.conversation.soloPart,alone.conversation.parts[6].muted],[6,false])
  assert.equal({...alone,...soloGroup(alone,6)}.conversation.soloPart,undefined)
  // Ticks start muted (off by default); M turns them on.
  assert.equal(layerGroups(talk)[talk.conversation.canons+1].muted,true)
  assert.equal({...talk,...muteGroup(talk,5)}.conversation.parts[5].muted,false)
  // Rows are front first: row 0 is the end of the stack, drawn last.
  assert.deepEqual(moveLayer(base,0,0).map(a=>a.id),[1,0])
  assert.deepEqual(moveLayer(base,1,1).map(a=>a.id),[1,0])
  assert.equal(moveLayer(base,1,0),undefined)
})
