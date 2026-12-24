import {useState} from 'react'
import {chordLeader,timeLabel,type Score} from '../engine/score.ts'
import {applyWalk,walkChordSeconds,walkSpanSeconds,walk,walkMoves,homeTriad,triadName,walkKinds,walkColours,freeWalkLengths,type WalkKind,type WalkColour} from '../engine/walk.ts'
import {Hint} from './Hint.tsx'

const kindText:Record<WalkKind,string>={
  Hexatonic:'Hexatonic · P L, 6 chords','Octatonic':'Octatonic · R P, 8 chords',
  'Every chord once':'Every chord once · L R, 24 chords','Free walk':'Free walk · P, L or R'
}

// Harmony walk (Music): neo-Riemannian walks written into the progression,
// the same data Write progression writes (engine/walk.ts).
export function HarmonyWalk({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const [kind,setKind]=useState<WalkKind>('Hexatonic'),[colour,setColour]=useState<WalkColour>('Triads')
  const [length,setLength]=useState(8),[seed,setSeed]=useState(s.seed),[fit,setFit]=useState(false)
  const free=kind==='Free walk',steps=free?length:undefined
  const home=homeTriad(s),chords=walk(kind,home,steps,seed),moves=walkMoves(kind,home,steps,seed)
  // Walk timing belongs to Individual voices: a Conversation moves the chord once a phrase and a
  // Harmonograph once a drawing, and Repeating groups follow Advance by.
  const lead=chordLeader(s),clock=!s.ensemble&&!s.conversation&&!s.harmonograph
  // Chord length on the clock, or fitted: the whole walk in one cycle. The whole walk is
  // measured window by window, as playback moves the chords.
  const fitted=fit&&clock,seconds=walkChordSeconds(s,chords.length,fitted)
  const whole=fitted?seconds*chords.length:walkSpanSeconds(s,chords.length),held=!Number.isFinite(whole)
  const each='each lasts '+timeLabel(seconds)+', the whole walk '+timeLabel(whole)+'.'
  const timing=(s.conversation?'One chord a phrase: '+each+' The last chord of each conversation holds through its release.':
    s.harmonograph?'One chord a drawing: '+each:
    s.ensemble?'Chords follow Advance by, below: '+(held?'Hold keeps the first chord.':each):
    fitted?'All '+chords.length+' chords fit one cycle: each lasts '+timeLabel(seconds)+'.'+(chordLeader({...s,chordRuns:undefined})>=0?' Fitting turns Changes chord off, so the clock leads again.':'')
      :s.chordRuns?'Chords change as the runs come home, every '+timeLabel(seconds)+'.':lead>=0?'Chords change on each strike of '+(s.layers[lead].name||'voice '+(lead+1))+', every '+timeLabel(seconds)+'.'
      :'Chords follow Change chord: '+each)+
    (seconds<40&&!held?' That is shorter than the 40 s the calm bar likes.':'')
  return <details>
    <summary>Harmony walk</summary>
    <form className="voicing" onSubmit={e=>{
      e.preventDefault()
      change(applyWalk(s,kind,colour,steps,seed,fitted))
    }}>
      <div className="pair">
        <label>Walk<Hint name="Walk"/><select aria-label="Walk" value={kind} onChange={e=>setKind(e.target.value as WalkKind)}>
          {walkKinds.map(k=><option key={k} value={k}>{kindText[k]}</option>)}
        </select></label>
        <label>Add colour<Hint name="Add colour"/><select aria-label="Add colour" value={colour} onChange={e=>setColour(e.target.value as WalkColour)}>
          {walkColours.map(c=><option key={c}>{c}</option>)}
        </select></label>
      </div>
      {free&&<div className="pair">
        <label>Walk length<Hint name="Walk length"/><select aria-label="Walk length" value={length} onChange={e=>setLength(+e.target.value)}>
          {freeWalkLengths.map(n=><option key={n} value={n}>{n} chords</option>)}
        </select></label>
        <button type="button" onClick={()=>setSeed(seed+1)}>New walk</button>
      </div>}
      {clock&&<label>Walk timing<Hint name="Walk timing"/><select aria-label="Walk timing" value={fit?'fit':'clock'} onChange={e=>setFit(e.target.value==='fit')}>
        <option value="clock">Keep Change chord</option><option value="fit">Fit to one cycle</option>
      </select></label>}
      <p>Each step flips the chord across one edge: P (C ↔ Cm), L (C ↔ Em) or R (C ↔ Am). Two notes stay and one moves by a step, and the bass plays each root. The walk starts on {triadName(home)}, the home chord of the key, and returns to it.</p>
      <p className="chordPreview">{chords.map((c,i)=>triadName(c)+' '+moves[i]+'→ ').join('')+triadName(home)}</p>
      <p>{timing}</p>
      {!s.ensemble&&<p>Melody voices follow each chord: Apply walk turns on Scale follows chord.</p>}
      <button className="accent">Apply walk</button>
    </form>
  </details>
}
