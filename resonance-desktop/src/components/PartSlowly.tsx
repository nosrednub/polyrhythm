import {partSlowly} from '../engine/partSlowly.ts'
import {alignClock} from '../engine/rhythm.ts'
import {playbackBpm,timeLabel,type Score} from '../engine/score.ts'
import {Hint} from './Hint.tsx'

// Rhythm → Cycle & tempo, beside Start: Part slowly (engine/partSlowly.ts). Loaded on first use (parts.tsx).
export function PartSlowly({score:s,change,together}:{score:Score;change:(patch:Partial<Score>)=>void;together?:()=>void}){
  const p=partSlowly(s)
  if(!p)return <><div className="row"><button disabled>Part slowly</button><Hint name="Part slowly"/></div><p>Needs two or more voices besides the bass.</p></>
  const next={...s,...p.patch},meet=timeLabel(alignClock(next,0).period*60/playbackBpm(next))
  return <>
    <div className="row"><button disabled={!p.patch} onClick={()=>{change(p.patch!);together?.()}}>Part slowly</button><Hint name="Part slowly"/></div>
    <p>{p.patch?'Leave together as one line and part slowly':'These voices already part slowly'}: {p.low} to {p.high} turns each cycle, a new wave every {timeLabel(p.wave)}. The voices meet again after {meet}.{p.patch&&' The pace, notes and chords stay close to what they are. Undo goes back.'}</p>
  </>
}
