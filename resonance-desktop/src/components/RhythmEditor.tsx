import {Hint} from './Hint.tsx'
import {useState} from 'react'
import {maxVoices,withVoices,type Score} from '../engine/score.ts'
import {cycleBeats,maxTurns,turns} from '../engine/rhythm.ts'

export function RhythmEditor({score:s,apply,cap=maxVoices}:{score:Score;apply:(patch:Partial<Score>)=>void;cap?:number}){
  const current=Array.from({length:s.count},(_,i)=>turns(s,i)).join(' : ')
  const [draft,set]=useState(current)
  const values=draft.trim().split(/[\s,:]+/).map(Number)
  const most=Math.max(cap,s.count),valid=values.length>=2&&values.length<=most&&values.every(n=>Number.isInteger(n)&&n>0&&n<=maxTurns(s))
  function generate(){
    const seconds=cycleBeats(s)*60/s.bpm
    const pool=Array.from({length:Math.max(s.count,Math.round(seconds/7))},(_,i)=>i+1)
    const result=Array.from({length:s.count},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
    set(result.sort((a,b)=>a-b).join(' : '))
  }
  return <details>
    <summary>Rhythm · {s.count>6?s.count+' voices':current}</summary>
    <p>Enter turns per cycle for 2–{most} voices, separated by spaces or colons. Apply sets the voice count and resets drift and offsets.</p>
    <label>Turns pattern<Hint name="Turns pattern"/><input type="text" aria-label="Turns pattern" value={draft} onChange={e=>set(e.target.value)}/></label>
    {!valid&&<p>Use 2–{most} whole numbers from 1 to {maxTurns(s)}.</p>}
    <div className="row">
      <button onClick={generate}>Randomize</button>
      <button disabled={!valid} className="accent" onClick={()=>{
        // More turns than stored layers adds voices, as raising Orbital voices does.
        const grown=withVoices(s,values.length)
        apply({...grown,settle:false,
          layers:(grown.layers??s.layers).map((l,i)=>({...l,turns:values[i],phase:0,drift:0,multiplier:1,solo:false}))})
      }}>Apply rhythm</button>
    </div>
  </details>
}
