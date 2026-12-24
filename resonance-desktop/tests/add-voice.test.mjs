// Add (Parts, Individual voices): each click puts a new melody voice on a note
// no melody voice plays yet, the next one up from the highest, within E2–C7,
// and keeps every note already sounding. Duplicate stays an exact copy and
// Add bass voice keeps its own bass. See layers.ts addVoice.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presets,longArc,tidalLoom,note,withVoices,chordAt,ladderTones,scales} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'
import {editLayers,addBass} from '../src/engine/layers.ts'
import {chordSlots} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {turns} from '../src/engine/rhythm.ts'

const apply=(s,r)=>({...s,layers:r.layers,count:r.count,...(r.ladderGroups?{ladderGroups:r.ladderGroups}:{})})
const add=s=>apply(s,editLayers(s,s.count-1,'Add'))
const melodic=(s,i)=>s.layers[i].role!=='Bass'&&s.layers[i].role!=='Drum'
// The home pitches of the shown melody voices (no Chaos, no Melodic motion).
function pitches(s,beat){
  const calm={...s,chaos:0,mode:'Fixed'},out=[]
  for(let i=0;i<s.count;i++)if(melodic(s,i))out.push(note(calm,i,0,beat).midi)
  return out
}
// What one Add changed: was every old note kept, and the notes left over.
function compare(before,after){
  const left=after.slice()
  let kept=true
  for(const x of before){const at=left.indexOf(x);if(at<0)kept=false;else left.splice(at,1)}
  return {kept,left}
}
const shaped=s=>!!s.melodyShape&&s.melodyShape!=='As composed'
const grouped=s=>!!(s.cleanLadder&&s.ladderGroups?.length)
const individual=s=>!s.ensemble&&!s.conversation&&!s.harmonograph&&!s.piece&&!s.stack?.length
const scenes=[...presets,longArc,tidalLoom,
  ...[1,2,3,7,11].flatMap(seed=>[1,2,3,4,5,6,7].map(v=>({...recallDiscovery(seed,55,v),name:'Discovery '+seed+' v'+v})))].filter(individual)
// The new notes an Add could take in E2–C7: on a clean ladder the unused
// notes of the first chord's clean pool, without a ladder each scale degree's
// that stays in range under every chord.
function room(s){
  const used=new Set(pitches(s,0)),out=new Set()
  if(grouped(s)){
    const c=chordAt(s,0),scale=scales[s.scale],root=c.custom?.root??s.root+scale[c.degree%scale.length]
    for(const x of ladderTones(c.pad.map(p=>p%12),c.bass,root,scale.map(x=>(s.root+x)%12),[c.bass,...c.pad]))if(!used.has(x))out.add(x)
  }else if(!s.ladder)for(let degree=0;degree<12;degree++){
    const voice={...withVoices({...s,layers:s.layers.slice(0,s.count)},s.count+1).layers[s.count],degree}
    const layers=s.layers.slice()
    layers[s.count]=voice
    // Only a degree that stays in E2–C7 under every chord.
    const t={...s,count:s.count+1,layers},calm={...t,chaos:0,mode:'Fixed'}
    if(chordSlots(s).some(b=>{const q=note(calm,s.count,0,b).midi;return q<40||q>96}))continue
    for(const x of pitches(t,0))if(!used.has(x))out.add(x)
  }
  return [...out].filter(x=>x>=40&&x<=96)
}

test('Add gives each new voice a note no melody voice plays, the next one up, and keeps every other note',()=>{
  let checked=0,first=0,rising=0
  const none=[]
  for(const base of scenes){
    let s=base,last
    for(let k=1;k<=12&&s.count<(s.ladder&&!grouped(s)?30:88);k++){
      const label=base.name+' Add '+k
      const free=room(s),top=Math.max(...pitches(s,0)),up=free.filter(x=>x>top)
      const next=add(s)
      validateScore(structuredClone(next))
      // Every other stored layer is untouched; the new voice is a melody voice.
      next.layers.forEach((l,j)=>{if(j!==s.count)assert.deepEqual(l,s.layers[j],label+' layer '+j)})
      assert.ok(melodic(next,s.count),label)
      if(shaped(s)){
        // A Melody shape revoices the whole set as the count grows: one more
        // distinct note.
        if(k<=4)assert.equal(new Set(pitches(next,0)).size,new Set(pitches(s,0)).size+1,label+' shape gains a note')
        s=next;continue
      }
      // Every other path keeps each old note, under every chord, and keeps
      // the new voice within E2–C7 (or within the scene's own reach, where
      // the scene already goes past it). A voice ladder without voice groups
      // (Discovery v3) already sits above C7: Add climbs its pool to the 108
      // ceiling, as raising Orbital voices does, and may then repeat it.
      const climbs=s.ladder&&!grouped(s),notes=[]
      let fresh=0
      for(const beat of chordSlots(s)){
        const before=pitches(s,beat),{kept,left:[q]}=compare(before,pitches(next,beat))
        assert.ok(kept,label+' keeps every note at beat '+beat)
        if(!climbs)assert.ok(q>=Math.min(40,...before)&&q<=Math.max(96,...before),label+' in range at beat '+beat+': '+q)
        if(!before.includes(q))fresh++
        notes.push(q)
      }
      // Never the last Add's notes again under every chord, even once no new
      // note is left.
      if(!climbs)assert.notDeepEqual(notes,last,label+' repeats the last Add’s notes '+notes)
      last=notes
      if(free.length){
        // A new note is left in range at the first chord: the new voice plays
        // a new note under some chord, nearly always the first. In a built-in
        // scene on one chord it is the next one up.
        const p=notes[0],before=pitches(s,0)
        checked++
        if(!fresh)none.push(label)
        if(!before.includes(p))first++
        if(p>top)rising++
        if(up.length&&presets.includes(base)&&!s.progression?.length)assert.equal(p,Math.min(...up),label+' takes the next note up from '+top)
      }
      s=next
    }
  }
  assert.deepEqual(none,[],checked+' Adds checked')
  assert.ok(checked>200&&first>checked*.8&&rising>checked*.4,checked+' Adds, '+first+' new at the first chord, '+rising+' above the top')
})

test('Add continues the speed run, so the voices still meet on whole turns',()=>{
  // Fixed turns (Singing Sand, Long Arc, Discovery 11 v7) and automatic speeds (Northern Lights).
  for(const base of [presets.find(p=>p.name==='Singing Sand'),longArc,recallDiscovery(11,55,7),presets.find(p=>p.name==='Northern Lights')]){
    let s=base
    for(let k=0;k<5;k++){
      const shown={...s,layers:s.layers.slice(0,s.count)}
      const want=withVoices(shown,s.count+1).layers[s.count].turns
      s=add(s)
      assert.equal(s.layers[s.count-1].turns,want,base.name)
      const all=Array.from({length:s.count},(_,i)=>turns(s,i))
      assert.ok(all.every(Number.isInteger),base.name+' whole turns '+all)
      if(want!==undefined)assert.ok(want>Math.max(...all.slice(0,-1)),base.name+' turns '+want)
    }
  }
})

test('Resonant Chain: five Adds climb from its top note in steps, each on its own note',()=>{
  let s=presets.find(p=>p.name==='Resonant Chain')
  const start=pitches(s,0),notes=[]
  for(let k=0;k<5;k++){
    const before=pitches(s,0)
    s=add(s)
    notes.push(compare(before,pitches(s,0)).left[0])
  }
  assert.ok(notes.every((n,j)=>n>(j?notes[j-1]:Math.max(...start))&&n<=96),notes.join(' '))
  assert.equal(new Set([...start,...notes]).size,new Set(start).size+5)
  // The new voices sit in one voice group above the others, up to C7.
  const last=s.ladderGroups.at(-1)
  assert.deepEqual({...last,floor:undefined},{size:5,floor:undefined,top:96,kind:'steps',above:true})
})

test('Add after Remove or Add bass voice still finds a new note; Duplicate stays an exact copy',()=>{
  for(const base of [presets.find(p=>p.name==='Resonant Chain'),presets.find(p=>p.name==='Northern Lights'),recallDiscovery(11,55,7)]){
    let s=add(base)
    s=apply(s,editLayers(s,3,'Remove'))
    let before=pitches(s,0),next=add(s),{kept,left}=compare(before,pitches(next,0))
    assert.ok(kept&&!before.includes(left[0]),base.name+' after Remove: '+before+' → '+left)
    const bass=addBass(next)
    s={...next,layers:bass.layers,count:bass.count}
    assert.equal(s.layers[s.count-1].role,'Bass')
    before=pitches(s,0);next=add(s);({kept,left}=compare(before,pitches(next,0)))
    assert.ok(kept&&!before.includes(left[0]),base.name+' after Add bass voice: '+before+' → '+left)
    const copy=editLayers(next,2,'Duplicate')
    assert.deepEqual({...copy.layers[3],name:undefined},{...next.layers[2],name:undefined})
  }
})
