// The ? beside a control: focus or hover shows its tip (Help.tsx, which loads just after the studio).
export function Hint({name}:{name:string}){
  return <span className="hint" tabIndex={0} data-help={name} aria-label={'Help for '+name}
    onClick={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.focus()}}>?</span>
}
// Around a countdown (App): a tap anywhere on it opens its ?.
export const openHint=(e:React.MouseEvent<HTMLElement>)=>e.currentTarget.querySelector<HTMLElement>('.hint')?.focus()
// Shapes and the voices/groups choice sit in the left rail on desktop and in the Scene
// panel on phones, where the rail becomes a panel of the dock. CSS shows the matching words.
export function ShapesPlace(){
  return <><span className="wideOnly">on the left</span><span className="narrowOnly">in the Scene panel</span></>
}
