import {type Score} from '../engine/score.ts'
import {greatBall} from '../visualizers/billiards.ts'
import {Hint} from './Hint.tsx'

// Great table (Visuals, on the Billiards view). Loads on first use (parts.tsx).
export function BilliardsOptions({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const lead=greatBall({...s,greatTable:true})
  return <>
    <div className="row"><button aria-pressed={!!s.greatTable} onClick={()=>change({greatTable:s.greatTable?undefined:true})}>Great table</button><Hint name="Great table"/></div>
    <p>{lead<0?'Great table needs a Bass voice: add one in Parts.':s.greatTable?(s.layers[lead].name||'Voice '+(lead+1))+' rolls round the whole stage and lands as it strikes. Every other ball keeps its own table inside.':'Give the slowest bass a table as large as the stage, so each deep note is a landing at its edge.'}</p>
  </>
}
