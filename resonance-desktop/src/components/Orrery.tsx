import {Hint} from './Hint.tsx'
import {orreryWeaves,orreryFades,type Score} from '../engine/score.ts'

// Orrery (Visuals, on the Orrery view): which planets the lines join, and how long they stay.
// Loads on first use (parts.tsx), with the Orrery view itself (visualizers/orrery.ts).
// The defaults (Neighbours, Whole cycle) are stored as absent.
export function OrreryOptions({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const set=(patch:NonNullable<Score['orrery']>)=>{
    const o:NonNullable<Score['orrery']>={...s.orrery,...patch}
    if(o.weave==='Neighbours')delete o.weave
    if(o.fade==='Whole cycle')delete o.fade
    if(!o.marks)delete o.marks
    change({orrery:Object.keys(o).length?o:undefined})
  }
  return <>
    <label>Weave<Hint name="Weave"/><select value={s.orrery?.weave??'Neighbours'} onChange={e=>set({weave:e.target.value as typeof orreryWeaves[number]})}>
      {orreryWeaves.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <label>Weave fade<Hint name="Weave fade"/><select value={s.orrery?.fade??'Whole cycle'} onChange={e=>set({fade:e.target.value as typeof orreryFades[number]})}>
      {orreryFades.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <div className="row"><button aria-pressed={s.orrery?.marks!=='Off'} onClick={()=>set({marks:s.orrery?.marks==='Off'?undefined:'Off'})}>Line-up marks</button><Hint name="Line-up marks"/></div>
    <p>Faint lines join the planets as they move. Two planets weave as many petals as the difference in their turns, divided by any factor the turns share (13 and 8 give five), and the figure closes at the full alignment. {s.orrery?.fade==='Rays only'&&'With Rays only no line stays: each one lights as its planet plays. '}{s.orrery?.fade==='Unravel'&&'With Unravel the pairs take turns: each winds its figure once, then takes it up again from the first line. '}{s.orrery?.marks==='Off'?'':'Conjunctions glow, and a dot stays where each one happened. '}Choose Angular coincidence in Note trigger to make them strike.</p>
  </>
}
