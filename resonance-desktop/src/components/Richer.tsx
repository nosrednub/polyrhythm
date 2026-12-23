import {useEffect,useRef,useState} from 'react'
import {Hint} from './Hint.tsx'
import {detectDevice,voiceCap} from '../engine/audio.ts'
import {full,richerSearch,simpler,type Step} from '../engine/richer.ts'
import type {Score} from '../engine/score.ts'

// Richer and Simpler, at the top of Feel: one level of complexity a press, one undo step each. The next
// level is worked out while the scene rests, a moment at a time, so a drag, the sound and the picture run on.
export function Richer({score,apply,say}:{score:Score;apply:(from:Score,patch:Partial<Score>)=>void;say:(message:string)=>void}){
  const [cap]=useState(()=>voiceCap(detectDevice()))
  const [plan,setPlan]=useState<{score:Score;step?:Step}>(),search=useRef<{score:Score;run:ReturnType<typeof richerSearch>}>(undefined)
  useEffect(()=>{
    const run=richerSearch(score,cap)
    search.current={score,run}
    let timer=setTimeout(look,200)
    function look(){
      const at=run.next()
      if(at.done)setPlan({score,step:at.value})
      else timer=setTimeout(look,16)
    }
    return ()=>clearTimeout(timer)
  },[score,cap])
  const ready=plan?.score===score,back=simpler(score)
  function add(){
    let step=plan?.step
    if(!ready){
      // Pressed before the search is done: finish it now.
      const run=search.current!.score===score?search.current!.run:richerSearch(score,cap)
      let at=run.next()
      while(!at.done)at=run.next()
      step=at.value
      if(!step)setPlan({score})
    }
    if(!step){say('Richer · '+full(score));return}
    apply(score,step.patch)
    say('Richer · added '+step.what)
  }
  return <div className="richer" aria-busy={!ready}>
    <div>
      <button data-tool="Simpler" disabled={!back} onClick={()=>{if(back){apply(score,back.patch);say('Simpler · took away '+back.what)}}}>− Simpler</button><Hint name="Simpler"/>
      <button data-tool="Richer" disabled={ready&&!plan.step} onClick={add}>+ Richer</button><Hint name="Richer"/>
    </div>
    <p>{!plan?'Finding the next level…':plan.step?'Next: '+plan.step.what+'.':full(score)}</p>
  </div>
}
