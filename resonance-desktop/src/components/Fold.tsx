import {useState,type ReactNode} from 'react'
import {section} from './Jump.tsx'
import {sidePanels} from '../panels.ts'

// The less used settings of a tab, folded under one line that names what is inside. A fold stays as a
// person leaves it, in this browser; one that Find a tool or Jump to opens closes again with its tab.
const key='resonance.folds.v1'
const kept=():string[]=>{try{const v=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(v)?v:[]}catch{return []}}
// at: the fold is itself a Jump to section. main: a whole section, one line on a phone and open on
// desktop until it is closed there (kept as "-name"). of: the shape it is for, or the whole scene.
export function Fold({name,holds,at,main,of,children}:{name:string;holds:string;at?:string;main?:boolean;of?:string;children:ReactNode}){
  const shut='-'+name
  const [open]=useState(()=>{const v=kept();return v.includes(name)||!!main&&sidePanels()&&!v.includes(shut)})
  return <details className={main?'fold main':'fold'} open={open}>
    <summary {...main||at?section(at??name):{}} onClick={e=>{
      const others=kept().filter(v=>v!==name&&v!==shut),closing=(e.currentTarget.parentElement as HTMLDetailsElement).open
      try{localStorage.setItem(key,JSON.stringify(!closing?[...others,name]:main&&sidePanels()?[...others,shut]:others))}catch{/* storage is optional */}
    }}><span>{name}{of&&' · '+of}</span> <small>{holds}</small></summary>
    {children}
  </details>
}
// Open every fold around a control, so it can be shown.
export function unfold(el:Element){for(let d=el.closest('details');d;d=d.parentElement?.closest('details')??null)d.open=true}
