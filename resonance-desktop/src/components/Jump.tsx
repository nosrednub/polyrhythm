import {Hint} from './Hint.tsx'
import {settled} from '../lazy.ts'
import {unfold} from './Fold.tsx'
import {sidePanels} from '../panels.ts'

// Mark a section heading as a Jump to target. Labels never equal a Find a tool entry or a tab name.
export const section=(label:string)=>({'data-section':label})

// Also Visuals' button to the strike points in Rhythm. The editor scrolls in its own panel on phones and in the page column on desktop: move the
// nearest scrolling box so the section's heading sits at its top.
export async function reveal(label:string){
  const find=()=>document.querySelector<HTMLElement>('aside [data-section="'+label+'"]')
  // A section in a part still loading (MIDI) is shown once it has drawn.
  if(!find())await settled(()=>document.querySelector('aside'),()=>!!find())
  const target=find()
  if(!target)return
  // A phone shows one section at a time: the others in the tab fold again.
  if(!sidePanels())document.querySelectorAll<HTMLDetailsElement>('aside .fold[open]').forEach(d=>{d.open=d.contains(target)})
  unfold(target)
  let box=target.parentElement
  while(box&&!(box.scrollHeight>box.clientHeight+1&&/auto|scroll/.test(getComputedStyle(box).overflowY)))box=box.parentElement
  const top=target.getBoundingClientRect().top
  if(box)box.scrollTop+=top-box.getBoundingClientRect().top-8
  else window.scrollBy(0,top-8)
}

// A row of section links at the top of a long tab.
export function Jump({sections}:{sections:string[]}){
  return <div className="jump" role="group" aria-label="Jump to">
    {sections.map(label=><button key={label} aria-label={'Jump to '+label} onClick={()=>void reveal(label)}>{label}</button>)}
    <Hint name="Jump to"/>
  </div>
}
