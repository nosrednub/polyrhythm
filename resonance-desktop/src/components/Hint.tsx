// The ? beside a control: focus or hover shows its tip (Help.tsx, which loads just after the studio).
export function Hint({name}:{name:string}){
  return <span className="hint" tabIndex={0} data-help={name} aria-label={'Help for '+name}
    onClick={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.focus()}}>?</span>
}
// Around a countdown (App): a tap anywhere on it opens its ?.
export const openHint=(e:React.MouseEvent<HTMLElement>)=>e.currentTarget.querySelector<HTMLElement>('.hint')?.focus()
