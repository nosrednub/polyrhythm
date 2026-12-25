import {Hint} from './Hint.tsx'

// Editing, above every editor tab: what the tab edits, from the scene down to the shape picked in
// Layers, its arrangement (Rhythm and Visuals) and the voice, group or part open in Parts. The shape's name opens its properties (Edit
// shapes); Whole scene goes back to the scene. Long names end in … and show whole on hover.
export function EditScope({scene,shape,locked,scope,part,whole,open}:{scene:string;shape?:string;locked?:boolean;scope?:string
  part?:string;whole?:()=>void;open:()=>void}){
  return <div className="editScope" role="group" aria-label="Editing">
    <small>Editing<Hint name="Editing"/></small>
    <span className="crumbs">
      <span className="crumb" title={scene}>{scene}</span>
      {shape&&<button className="crumb shapeCrumb" title={'Open the properties of '+shape} onClick={open}>{shape}{locked?' · locked':''}</button>}
      {scope&&<span className="crumb kind">{scope}</span>}
      {part&&<span className="crumb" title={part}>{part}</span>}
    </span>
    {whole&&<button className="wholeScene" onClick={whole}>Whole scene</button>}
  </div>
}
