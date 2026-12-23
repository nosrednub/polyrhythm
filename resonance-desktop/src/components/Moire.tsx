import {Hint} from './Hint.tsx'
import {moireGratings,moireDensities,type Score} from '../engine/score.ts'

// Moiré (Visuals, on the Moiré view): each voice's grating, and how fine it is.
// Loads on first use (parts.tsx), with the Moiré view itself (visualizers/moire.ts).
// The defaults (Rings, Medium) are stored as absent.
export function MoireOptions({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const set=(patch:NonNullable<Score['moire']>)=>{
    const o:NonNullable<Score['moire']>={...s.moire,...patch}
    if(o.grating==='Rings')delete o.grating
    if(o.density==='Medium')delete o.density
    change({moire:Object.keys(o).length?o:undefined})
  }
  return <>
    <label>Grating<Hint name="Grating"/><select value={s.moire?.grating??'Rings'} onChange={e=>set({grating:e.target.value as typeof moireGratings[number]})}>
      {moireGratings.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <label>Line density<Hint name="Line density"/><select value={s.moire?.density??'Medium'} onChange={e=>set({density:e.target.value as typeof moireDensities[number]})}>
      {moireDensities.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <p>Each voice is a fine grating that turns with it. Where two overlap, their interference draws large, slow shapes that change as often as the voices’ turns differ, so two fast voices close in speed make a slow beat. Everything clears as the voices meet.</p>
  </>
}
