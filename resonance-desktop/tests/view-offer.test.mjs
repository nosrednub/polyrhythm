// Play this view's rhythm: offered only where it changes what plays, and it starts a figure that sounds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {viewRhythm} from '../src/engine/view-offer.ts'
import {presets} from '../src/engine/score.ts'
import {crossings,cycleBeats} from '../src/engine/rhythm.ts'
import {views} from '../scripts/view-rhythms-golden.mjs'

const all=[...new Set([...views,'Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing'])]
const none=['Plate','Seeds','Epicycles','Orrery','Moiré']
const scene=presets.find(p=>p.name==='Still Water')
const strikes=s=>crossings(s,0,cycleBeats(s)).map(c=>c.i+'@'+c.beat.toFixed(4)).join()

test('every view with a rhythm of its own offers it, and the others never do',()=>{
  // Cascade needs voice groups and Ringing voices at one speed, so each view is tried on every scene.
  for(const view of all)assert.equal(presets.some(p=>viewRhythm({...p,view,trigger:undefined,figure:undefined})),!none.includes(view),view)
})

test('the offer is made only where it would move a strike, and never over a pattern or its own rhythm',()=>{
  for(const p of presets)for(const view of all){
    const s={...p,view},patch=viewRhythm(s)
    if(p.ensemble||p.conversation||p.harmonograph||p.piece||p.trigger==='View')assert.equal(patch,undefined,p.name+' on '+view)
    else if(patch)assert.notEqual(strikes({...s,...patch}),strikes(s),p.name+' on '+view)
  }
})

test('a figure turned to nothing starts afresh, and one already chosen is kept',()=>{
  const off={...scene,view:'Orbits',trigger:undefined,figure:{tilt:0}}
  assert.equal(viewRhythm(off)?.figure.tilt,45)
  assert.equal(viewRhythm({...off,figure:{tilt:20}})?.figure.tilt,20)
  assert.equal(viewRhythm({...off,view:'Pendulums',figure:{bell:0}})?.figure.bell,30)
})
