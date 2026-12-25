import {crossings,cycleBeats,figureDefaults,figureStart} from './rhythm.ts'
import type {Score} from './score.ts'

// The one figure each view reads under View rhythm. A view that is not here has no rhythm of its own.
const figureOf:Partial<Record<NonNullable<Score['view']>,keyof typeof figureStart|keyof typeof figureDefaults>>={
  Orbits:'tilt',Pendulums:'bell',Strings:'bow',Ripples:'wave',Cascade:'terraces',Spokes:'breath',
  Lissajous:'knot',Billiards:'slope',Farey:'share',Ringing:'method'}
const starts:Record<string,number>={...figureDefaults,...figureStart}

// Play this view's rhythm: the edit that plays the scene's view in its own rhythm, or undefined
// where it would move no strike (no figure for the view, or no voices for it to reach).
export function viewRhythm(s:Score):Partial<Score>|undefined{
  const key=figureOf[s.view??'Orbits']
  if(!key||s.trigger==='View'||s.ensemble||s.conversation||s.harmonograph||s.piece)return undefined
  // A figure turned to nothing would play as Play point does, so it starts afresh.
  const patch:Partial<Score>={trigger:'View',figure:{...figureStart,...s.figure,[key]:s.figure?.[key]||starts[key]}}
  const cycle=cycleBeats(s),strikes=(score:Score)=>crossings(score,0,cycle).map(c=>c.i+'@'+c.beat.toFixed(4)).join()
  return strikes({...s,...patch})===strikes(s)?undefined:patch
}
