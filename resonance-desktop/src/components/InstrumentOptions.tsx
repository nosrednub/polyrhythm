import {createContext,useContext,useEffect,useId,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {soundFamilies} from '../engine/audition.ts'
import {bedSounds,type BedSound} from '../engine/beds.ts'
import {isSoundRef,missingSoundBase,type SoundSpec} from '../engine/sounds.ts'
import type {StoredSound} from '../engine/soundLibrary.ts'

// Options for every instrument menu, by family. `first` adds a leading choice such as Inherit or Off,
// shown as `firstLabel` when given.
export function InstrumentOptions({first,firstLabel}:{first?:string;firstLabel?:string}){
  return <>
    {first&&<option value={first}>{firstLabel??first}</option>}
    {soundFamilies.map(f=><optgroup key={f.name} label={f.name}>{f.sounds.map(([v])=><option key={v} value={v}>{v}</option>)}</optgroup>)}
  </>
}
// The user's sounds (Sound designer) for every instrument menu, and the designer's hooks.
export interface SoundHub {
  library:StoredSound[]
  // The open scene's copies (userSounds), so a sound deleted from the library still shows.
  scene?:Record<string,SoundSpec>
  // Open the Sound designer in Music, starting from this instrument; n counts the requests.
  design:(from?:string)=>void
  request:{n:number;from?:string}
  preview:(spec:SoundSpec,notes:number[],velocity?:number,spread?:number)=>Promise<number>
  // A saved sound changed (or was deleted): the open scene's copy follows an update.
  updated:(id:string,sound:SoundSpec)=>void
  // Instrument menus: the scene's Instrument (what Inherit plays), and a preview of a menu
  // value as the current chord, rolled; it stops the last one. Returns the notes played.
  main?:string
  listen?:(value:string,inherit?:string)=>Promise<number>
  hush?:()=>void
}
export const SoundsContext=createContext<SoundHub>({library:[],design(){},request:{n:0},preview:async()=>0,updated(){}})
export const designChoice='Design a sound…'
// `as` is the value a row previews when it differs from its own (the MIDI keyboard's Scene instrument).
type Choice={value:string;name:string;note?:string;quiet?:boolean;as?:string}
// An instrument menu with the user's sounds and a last choice, Design a sound…, which opens the
// Sound designer instead of changing the instrument. Beside it, ▶ opens the same choices as a
// list that plays each sound as you move through it (the current chord, rolled), so you can
// hear a sound before choosing it. `inherit` is the sound Inherit plays (the scene's Instrument).
// `firstLabel` names the first choice; with `firstPlays` it plays what Inherit plays, as the MIDI
// keyboard's Scene instrument does.
export function InstrumentSelect({value,set,first,firstLabel,firstPlays,label,inherit,disabled}:{value:string;set:(v:string)=>void;first?:string
  firstLabel?:string;firstPlays?:boolean;label?:string;inherit?:string;disabled?:boolean}){
  const hub=useContext(SoundsContext)
  const yours=hub.library.map(({id,sound})=>({id,name:sound.name}))
  const kept=Object.entries(hub.scene??{}).filter(([id])=>!hub.library.some(v=>v.id===id)).map(([id,sound])=>({id,name:sound.name+' (this scene only)'}))
  const missing=isSoundRef(value)&&![...yours,...kept].some(v=>'user:'+v.id===value)
  function pick(v:string){
    if(v===designChoice)hub.design(value)
    else set(v)
  }
  const inherits=inherit??hub.main
  const groups:{name:string;choices:Choice[]}[]=[
    ...first?[{name:'',choices:[{value:first,name:firstLabel??first,note:first==='Inherit'?inherits&&'plays '+(nameOf(inherits,hub)):first==='Off'?'no second sound':undefined,
      quiet:first!=='Inherit'&&!firstPlays,as:firstPlays?'Inherit':undefined}]}]:[],
    ...soundFamilies.map(f=>({name:f.name,choices:f.sounds.map(([v,note])=>({value:v,name:v,note}))})),
    ...yours.length||kept.length||missing?[{name:'Your sounds',choices:[...[...yours,...kept].map(v=>({value:'user:'+v.id,name:v.name})),
      ...missing?[{value,name:'Missing sound',note:'plays '+missingSoundBase}]:[]]}]:[],
    {name:'',choices:[{value:designChoice,name:designChoice,note:'opens the Sound designer',quiet:true}]}
  ]
  return <Listen label={label??'Instrument'} value={value} groups={groups} inherit={inherits} disabled={disabled} pick={pick}>
    <select aria-label={label} value={value} disabled={disabled} onChange={e=>pick(e.target.value)}>
      <InstrumentOptions first={first} firstLabel={firstLabel}/>
      {(yours.length>0||kept.length>0||missing)&&<optgroup label="Your sounds">
        {[...yours,...kept].map(v=><option key={v.id} value={'user:'+v.id}>{v.name}</option>)}
        {missing&&<option value={value}>Missing sound (plays {missingSoundBase})</option>}
      </optgroup>}
      <option value={designChoice}>{designChoice}</option>
    </select>
  </Listen>
}
// Pad instrument (Music): the chord pad's pure tones, or a rendered loop (beds.ts). Pure tones is the absent value.
const padChoices:Choice[]=[{value:'Pure tones',name:'Pure tones',note:'soft, plain',as:'Sine'},
  ...bedSounds.map((v,i)=>({value:v,name:v,note:['bowed, warm','breathy, a slow vowel','soft harmonium','clear, rubbed glass'][i]}))]
export function PadSelect({value,set,label='Pad instrument'}:{value?:BedSound;set:(v?:BedSound)=>void;label?:string}){
  const now=value??'Pure tones',pick=(v:string)=>set(bedSounds.find(x=>x===v))
  return <Listen label={label} value={now} groups={[{name:'',choices:padChoices}]} pick={pick}>
    <select aria-label={label} value={now} onChange={e=>pick(e.target.value)}>{padChoices.map(c=><option key={c.value}>{c.value}</option>)}</select>
  </Listen>
}
// A sound menu with ▶ beside it: the list that plays each choice.
function Listen({label,value,groups,inherit,disabled,pick,children}:{label:string;value:string;groups:{name:string;choices:Choice[]}[]
  inherit?:string;disabled?:boolean;pick:(v:string)=>void;children:React.ReactNode}){
  const hub=useContext(SoundsContext)
  const [open,setOpen]=useState(false)
  const button=useRef<HTMLButtonElement>(null)
  return <span className="instrumentPick">
    {children}
    <button type="button" ref={button} className="listen" data-tool="Listen to sounds" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
      aria-label={'Listen and choose · '+label} title="Listen and choose"
      onClick={()=>setOpen(!open)}>▶</button>
    {open&&createPortal(<SoundList anchor={button} label={label} value={value} groups={groups} inherit={inherit}
      choose={v=>{setOpen(false);pick(v);button.current?.focus({preventScroll:true})}}
      close={focus=>{setOpen(false);hub.hush?.();if(focus)button.current?.focus({preventScroll:true})}}/>,document.body)}
  </span>
}
// A sound's name for menus: a user sound by its name, never its id.
export function nameOf(v:string,hub:SoundHub){
  if(!isSoundRef(v))return v
  const id=v.slice(5)
  return hub.library.find(s=>s.id===id)?.sound.name??hub.scene?.[id]?.name??'a missing sound'
}
// Where the list opens: under ▶ (above it when there is more room there), a sheet on narrow screens.
function placeBy(anchor:HTMLElement|null):React.CSSProperties{
  const r=anchor?.getBoundingClientRect()
  if(!r||innerWidth<600)return {left:8,right:8,bottom:8,maxHeight:Math.min(innerHeight*.7,520)}
  const below=innerHeight-r.bottom-12,above=r.top-12,width=300,left=Math.max(8,Math.min(r.right-width,innerWidth-width-8))
  return below>=280||below>=above?{left,width,top:r.bottom+6,maxHeight:Math.max(160,below)}:{left,width,bottom:innerHeight-r.top+6,maxHeight:Math.max(160,above)}
}
// The list: a listbox that previews the option you move to (arrow keys, Home, End, Page keys,
// typing a name, or resting the mouse on it). ▶ on a row plays it without choosing it; the name
// chooses it. Enter or Space chooses, Escape or Tab closes.
function SoundList({anchor,label,value,groups,inherit,choose,close}:{anchor:React.RefObject<HTMLButtonElement|null>;label:string;value:string
  groups:{name:string;choices:Choice[]}[];inherit?:string;choose:(v:string)=>void;close:(focus:boolean)=>void}){
  const hub=useContext(SoundsContext)
  const id=useId(),list=useRef<HTMLDivElement>(null),box=useRef<HTMLDivElement>(null)
  const all=groups.flatMap(g=>g.choices)
  const [active,setActive]=useState(()=>Math.max(0,all.findIndex(c=>c.value===value)))
  const [heard,setHeard]=useState(0)
  const [place,setPlace]=useState(()=>placeBy(anchor.current))
  const timer=useRef(0),typed=useRef({text:'',at:0})
  async function hear(i:number){
    clearTimeout(timer.current)
    const c=all[i]
    if(!c||c.quiet){hub.hush?.();return}
    const n=await hub.listen?.(c.as??c.value,inherit)
    if(n)setHeard(h=>h+n)
  }
  // Moving with keys or the mouse waits a moment, so a quick run through the list plays only where it stops.
  function move(i:number,soon=true){
    const next=Math.max(0,Math.min(all.length-1,i))
    setActive(next)
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>void hear(next),soon?140:0)
  }
  useEffect(()=>{
    const measure=()=>setPlace(placeBy(anchor.current))
    addEventListener('resize',measure)
    return ()=>removeEventListener('resize',measure)
  },[])
  useEffect(()=>{
    // Opening plays the current sound.
    list.current?.focus({preventScroll:true})
    void hear(active)
    const outside=(e:PointerEvent)=>{const t=e.target as Node;if(!box.current?.contains(t)&&!anchor.current?.contains(t))close(false)}
    addEventListener('pointerdown',outside,true)
    return ()=>{removeEventListener('pointerdown',outside,true);clearTimeout(timer.current)}
  },[])
  useEffect(()=>{list.current?.querySelector('#'+CSS.escape(id+'-'+active))?.scrollIntoView({block:'nearest'})},[active])
  function key(e:React.KeyboardEvent){
    const k=e.key
    // Keys stay in the list: none reaches the studio's shortcuts.
    if(k!=='Tab')e.stopPropagation()
    if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();move(active+(k==='ArrowDown'?1:-1))}
    else if(k==='Home'||k==='End'){e.preventDefault();move(k==='Home'?0:all.length-1)}
    else if(k==='PageDown'||k==='PageUp'){e.preventDefault();move(active+(k==='PageDown'?8:-8))}
    else if(k==='Enter'||k===' '&&!typed.current.text){e.preventDefault();choose(all[active].value)}
    else if(k==='Escape'){e.preventDefault();close(true)}
    else if(k==='Tab')close(false)
    else if(k.length===1&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
      // Type-ahead: the next name that starts with what was typed in the last half second.
      e.preventDefault()
      const now=performance.now(),t=typed.current
      t.text=(now-t.at<600?t.text:'')+k.toLowerCase();t.at=now
      const order=[...all.keys()].map(j=>(j+(t.text.length>1?active:active+1))%all.length)
      const hit=order.find(j=>all[j].name.toLowerCase().startsWith(t.text))
      if(hit!==undefined)move(hit)
    }
  }
  let n=-1
  return <div className="soundList" ref={box} style={{position:'fixed',...place}}>
    <div className="soundListHead"><strong>{label}</strong><small>Move to hear · Enter chooses</small></div>
    <div role="listbox" ref={list} tabIndex={0} aria-label={label} aria-activedescendant={id+'-'+active} data-heard={heard}
      onKeyDown={key} onBlur={e=>{const to=e.relatedTarget as Node|null;if(!box.current?.contains(to)&&!anchor.current?.contains(to))close(false)}}>
      {groups.map((g,k)=><div key={k} role="group" aria-label={g.name||undefined}>
        {g.name&&<div className="soundFamily" aria-hidden="true">{g.name}</div>}
        {g.choices.map(c=>{
          const i=++n
          return <div key={c.value} id={id+'-'+i} role="option" aria-selected={c.value===value} className={'soundOption'+(i===active?' active':'')}
            onPointerEnter={e=>{if(e.pointerType==='mouse'&&i!==active)move(i)}}
            onClick={()=>choose(c.value)}>
            {c.quiet?<span className="hear" aria-hidden="true"/>:<span className="hear" aria-hidden="true"
              onClick={e=>{e.stopPropagation();setActive(i);list.current?.focus({preventScroll:true});void hear(i)}}>▶</span>}
            <span className="soundName">{c.name}</span>{c.note&&<small>{c.note}</small>}
          </div>})}
      </div>)}
    </div>
  </div>
}
