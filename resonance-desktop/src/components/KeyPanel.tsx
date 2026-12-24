import {useEffect,useRef} from 'react'
import {keys,transposeName,type Score} from '../engine/score.ts'

// The key readout under the stage, opened: the home note, and the whole scene up or down in plain steps.
// It writes the same root and transpose as Music, Key & scale.
const steps=[[12,'an octave'],[2,'a whole tone'],[1,'a half tone']] as const
export function KeyPanel({score,change,close}:{score:Score;change:(patch:Partial<Score>)=>void;close:()=>void}){
  const panel=useRef<HTMLDivElement>(null),now=score.transpose??0
  useEffect(()=>{
    function away(e:PointerEvent|KeyboardEvent){
      if(e instanceof KeyboardEvent?e.key==='Escape':!panel.current?.parentElement?.contains(e.target as Node))close()
    }
    document.addEventListener('pointerdown',away)
    document.addEventListener('keydown',away)
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',away)}
  },[close])
  return <div className="panel keyPanel" data-dismiss="" ref={panel} role="dialog" aria-label="Key and pitch">
    <div className="row"><strong>Key and pitch</strong><button aria-label="Close key and pitch" onClick={close}>×</button></div>
    <label>Key<select aria-label="Scene key" value={score.root} onChange={e=>change({root:+e.target.value})}>
      {keys.map((k,i)=><option key={k} value={i}>{k}</option>)}</select></label>
    <div className="row"><span>Transpose</span><output>{transposeName(now)}</output></div>
    {[['Down',-1] as const,['Up',1] as const].map(([way,by])=><div key={way} className="pitchSteps">{steps.map(([n,name])=>
      <button key={n} disabled={Math.abs(now+n*by)>24} onClick={()=>change({transpose:now+n*by||undefined})}>{way} {name}</button>)}</div>)}
    <button disabled={!now} onClick={()=>change({transpose:undefined})}>Back to as written</button>
    <p>Transpose moves every note, the chords and the bass together. Key moves the home note of the scale. Scale, tuning and octaves are in Music.</p>
  </div>
}
