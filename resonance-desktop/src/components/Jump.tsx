import {Hint} from './Hint.tsx'

// Mark a section heading as a Jump to target. Labels never equal a Find a tool entry or a tab name.
export const section=(label:string)=>({'data-section':label})

// The editor scrolls in its own panel on phones and in the page column on desktop: move the
// nearest scrolling box so the section's heading sits at its top.
function reveal(label:string){
  const target=document.querySelector<HTMLElement>('aside [data-section="'+label+'"]')
  if(!target)return
  let box=target.parentElement
  while(box&&!(box.scrollHeight>box.clientHeight+1&&/auto|scroll/.test(getComputedStyle(box).overflowY)))box=box.parentElement
  const top=target.getBoundingClientRect().top
  if(box)box.scrollTop+=top-box.getBoundingClientRect().top-8
  else window.scrollBy(0,top-8)
}

// A row of section links at the top of a long tab, led by what the tab edits.
export function Jump({scope,sections}:{scope:string;sections:string[]}){
  return <div className="jump" role="group" aria-label="Jump to">
    <small>{scope}</small>
    {sections.map(label=><button key={label} aria-label={'Jump to '+label} onClick={()=>reveal(label)}>{label}</button>)}
    <Hint name="Jump to"/>
  </div>
}
