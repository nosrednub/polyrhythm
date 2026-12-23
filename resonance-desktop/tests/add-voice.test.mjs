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
const individual=s=>!s.ensemble&&!s.conversation&&!s.harmonograph&&!s.stack?.length
const scenes=[...presets,longArc,tidalLoom,
  ...[1,2,3,7,11].flatMap(seed=>[1,2,3,4,5,6,7].map(v=>({...recallDiscovery(seed,55,v),name:'Discovery '+seed+' v'+v})))].filter(individual)
// The new notes an Add could take in E2–C7: on a clean ladder the unused
// notes of the first chord's clean pool, without a ladder each scale degree's.
function room(s){
  const used=new Set(pitches(s,0)),out=new Set()
  if(grouped(s)){
    const c=chordAt(s,0),scale=scales[s.scale],root=c.custom?.root??s.root+scale[c.degree%scale.length]
    for(const x of ladderTones(c.pad.map(p=>p%12),c.bass,root,scale.map(x=>(s.root+x)%12),[c.bass,...c.pad]))if(!used.has(x))out.add(x)
  }else if(!s.ladder)for(let degree=0;degree<12;degree++){
    const voice={...withVoices({...s,layers:s.layers.slice(0,s.count)},s.count+1).layers[s.count],degree}
    for(const x of pitches({...s,count:s.count+1,layers:s.layers.map((l,j)=>j===s.count?voice:l)},0))if(!used.has(x))out.add(x)
  }
  return [...out].filter(x=>x>=40&&x<=96)
}

test('Add gives each new voice a note no melody voice plays, the next one up, and keeps every other note',()=>{
  let checked=0,rising=0
  const missed=[]
  for(const base of scenes){
    let s=base,last
    for(let k=1;k<=8&&s.count<(s.ladder&&!grouped(s)?30:88);k++){
      const label=base.name+' Add '+k
      const free=room(s),top=Math.max(...pitches(s,0)),up=free.filter(x=>x>top)
      const next=add(s)
      validateScore(structuredClone(next))
      // Every other stored layer is untouched; the new voice is a melody voice.
      next.layers.forEach((l,j)=>{if(j!==s.count)assert.deepEqual(l,s.layers[j],label+' layer '+j)})
      assert.ok(melodic(next,s.count),label)
      for(const beat of chordSlots(s)){
        const before=pitches(s,beat),after=pitches(next,beat),{kept,left}=compare(before,after)
        // A Melody shape revoices the whole set as the count grows: one more
        // distinct note. Every other path keeps each old note.
        if(shaped(s)){
          if(beat===0&&k<=4)assert.equal(new Set(after).size,new Set(before).size+1,label+' shape gains a note')
          continue
        }
        assert.ok(kept,label+' keeps every note at beat '+beat+': '+before+' → '+after)
        if(beat>0||!free.length)continue
        // While a new note is left in range at the first chord, the new voice
        // takes one there; in a built-in scene the next one up. A discovery
        // scene's chords may favour a note that is new under more chords,
        // so the first chord may rarely hold an old note: never the last
        // Add's, never out of range.
        const [p]=left
        checked++
        assert.ok(p>=40&&p<=96,label+' stays in E2–C7: '+p)
        assert.notEqual(p,last,label+' repeats the last Add’s note '+p)
        if(before.includes(p))missed.push(label+' '+p)
        if(up.length&&presets.includes(base))assert.equal(p,Math.min(...up),label+' takes the next note up from '+top)
        if(p>top)rising++
        last=p
      }
      s=next
    }
  }
  assert.ok(checked>150&&rising>120,checked+' new notes, '+rising+' above the top')
  // Near C7 a few discovery scenes trade the first chord for more chords.
  assert.ok(missed.length<=checked/25,checked+' Adds checked; old notes: '+missed.join(', '))
})

test('Add continues the speed run, so the voices still meet on whole turns',()=>{
  for(const base of [presets.find(p=>p.name==='Singing Sand'),longArc,recallDiscovery(11,55,7)]){
    let s=base
    for(let k=0;k<5;k++){
      const shown={...s,layers:s.layers.slice(0,s.count)}
      const want=withVoices(shown,s.count+1).layers[s.count].turns
      s=add(s)
      assert.equal(s.layers[s.count-1].turns,want,base.name)
      assert.ok(Number.isInteger(want)&&want>Math.max(...s.layers.slice(0,s.count-1).map(l=>l.turns)),base.name+' turns '+want)
    }
  }
})

test('Singing Sand: six Adds climb from its top note in steps, each on its own note',()=>{
  let s=presets.find(p=>p.name==='Singing Sand')
  const start=pitches(s,0),notes=[]
  for(let k=0;k<6;k++){
    const before=pitches(s,0)
    s=add(s)
    notes.push(compare(before,pitches(s,0)).left[0])
  }
  assert.ok(notes.every((n,j)=>n>(j?notes[j-1]:Math.max(...start))&&n<=96),notes.join(' '))
  assert.equal(new Set([...start,...notes]).size,new Set(start).size+6)
  // The new voices sit in one voice group above the others, up to C7.
  const last=s.ladderGroups.at(-1)
  assert.deepEqual({...last,floor:undefined},{size:6,floor:undefined,top:96,kind:'steps',above:true})
})

test('Add after Remove or Add bass voice still finds a new note; Duplicate stays an exact copy',()=>{
  for(const base of [presets.find(p=>p.name==='Singing Sand'),presets.find(p=>p.name==='Northern Lights'),recallDiscovery(11,55,7)]){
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
