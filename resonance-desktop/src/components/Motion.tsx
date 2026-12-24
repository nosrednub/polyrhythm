import {useSyncExternalStore} from 'react'
import {alignClock} from '../engine/rhythm.ts'
import {backdropKinds,motionKinds,playbackBpm,timeLabel,type Score} from '../engine/score.ts'
import {holdStill,watchStill,writeStill} from '../visualizers/detail.ts'
import {motionRound} from '../visualizers/lens.ts'
import {Dial} from './Dial.tsx'
import {Hint} from './Hint.tsx'

// Visuals → Movement & background, and the button on the stage. Loaded on first use (parts.tsx).
type Kind=NonNullable<Score['motion']>['kind']
const motionText:Record<Kind,string>={Sway:'swings gently to each side and faces you as the voices meet',Turn:'leans back and turns once round',Tumble:'leans every way in turn as it rolls','Closer look':'comes nearer, so you can see between its lines, and draws back as the voices meet'}
const backdropText={'Chord light':'A curtain of light for each note of the chord. Notes two chords share stay lit; the others change over with the chord.',
  Echo:'Faint copies of the figure drift out behind it and come home as the voices meet.',
  Tide:'A line of water for each voice. The water rises and the lines close into one as the voices meet.',
  Moon:'A moon goes round the figure and fills the ring behind it as the chord changes, and the light opens from there. Quick chords bring it every few changes; with a single chord it comes as the voices meet.'}
export function HoldStill({stage}:{stage?:boolean}){
  const on=useSyncExternalStore(watchStill,()=>holdStill.on)
  return <button className={stage?'holdStill':undefined} aria-pressed={on} title={stage?'Less movement, same music':undefined} onClick={()=>writeStill(!on)}>Hold still</button>
}
export function MotionOptions({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const m=s.motion,lake=s.piece?.view==='Lake',round=m?motionRound(s,alignClock(s,0))*60/playbackBpm(s):0
  return <>
    <label>Motion<Hint name="Motion"/><select value={m?.kind??'Still'} onChange={e=>{
      const kind=e.target.value as Kind|'Still'
      change({motion:kind==='Still'?undefined:{amount:m?.amount??60,speed:m?.speed??40,kind}})
    }}>
      <option>Still</option>{motionKinds.map(v=><option key={v}>{v}</option>)}
    </select></label>
    {m&&<><div className="dials">
      <Dial label="Lean" min={0} max={100} unit="%" value={m.amount} set={amount=>change({motion:{...m,amount}})}/>
      <Dial label="Motion speed" min={0} max={100} value={m.speed} set={speed=>change({motion:{...m,speed}})}/>
    </div>
    <div className="row"><HoldStill/><Hint name="Hold still"/></div></>}
    <p>{lake?'On the Lake, your place on the shore drifts from side to side, farther with more Lean.':m?'The whole figure '+motionText[m.kind]+'. '+(round?'It comes round every '+timeLabel(round)+', in step with the scene.':m.kind==='Closer look'?'At speed 0 it stays near.':'At speed 0 it rests where it leans.')
      :'Let the whole figure sway, turn or tumble in space, in any view. The music stays the same.'}</p>
    <label>Backdrop<Hint name="Backdrop"/><select value={s.backdrop??'Currents'} onChange={e=>change({backdrop:e.target.value==='Currents'?undefined:e.target.value as Score['backdrop']})}>
      <option>Currents</option>{backdropKinds.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <p>{lake?'The Lake paints its own sky. A backdrop shows in the other views.':s.backdrop?backdropText[s.backdrop]+' Bass currents rest meanwhile.':'Currents drift with the bass. The others are drawn from the chords, the figure or the voices.'}</p>
  </>
}
