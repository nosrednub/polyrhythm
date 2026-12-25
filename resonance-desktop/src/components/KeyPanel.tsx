import {useEffect,useRef} from 'react'
import {heardKey,keys,toKey,transposeName,type Score} from '../engine/score.ts'

// The key readout under the stage, opened: the home note, and the whole scene up or down in plain steps.
// It writes the same key (toKey) and transpose as Music, Key & scale.
// By size, in half tones: transposeName names each button (Down a 3rd).
const steps=[[1,'Half tone'],[2,'Whole tone'],[4,'3rd'],[7,'5th'],[12,'Octave']] as const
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
    <label>Key<select aria-label="Scene key" value={heardKey(score)} onChange={e=>change(toKey(score,+e.target.value))}>
      {keys.map((k,i)=><option key={k} value={i}>{k}</option>)}</select></label>
    <div className="row"><span>Transpose</span><output>{transposeName(now)}</output></div>
    {([['Down',-1],['Up',1]] as const).map(([way,sign])=><div className="pitchSteps" role="group" aria-label={way} key={way}><span>{way}</span>{steps.map(([size,name])=>{
      const n=sign*size
      return <button key={n} aria-label={transposeName(n)} disabled={Math.abs(now+n)>24} onClick={()=>change({transpose:now+n||undefined})}>{name}</button>
    })}</div>)}
    <button disabled={!now} onClick={()=>change({transpose:undefined})}>Back to as written</button>
    <p>Each press moves every note, chord and bass together, and the scale stays the same. In piano keys, black and white: a half tone is 1, a whole tone 2, a 3rd 4, a 5th 7 and an octave 12. Scale, tuning and octaves are in Music.</p>
  </div>
}
