// Find a tool (header search, /): the field, its ranked results and what a result opens. The index
// it searches is ToolFinder.tsx.
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import type {Score} from '../engine/score.ts'
import {artLayers} from '../engine/art.ts'
import {settled,useModule} from '../lazy.ts'
import {loadFinder} from '../parts.tsx'
import type {Entry} from './ToolFinder.tsx'
import {unfold} from './Fold.tsx'

export function ToolFinder({score,master,editTab,inform,showScene,showTools,showStage,wanted}:{score:Score;master:Score;editTab:(tab:string)=>void
  inform:(message:string,place?:'scene'|'tools'|'header')=>void;showScene?:()=>void
  showTools?:(panel:boolean,tucked:boolean)=>void;showStage?:(name:string)=>void;wanted?:{name:string}}){
  // The index (ToolFinder.tsx) arrives just after the studio draws; a query typed sooner waits for it.
  const data=useModule(loadFinder,true)
  const [query,set]=useState('')
  const [index,select]=useState(0)
  const input=useRef<HTMLInputElement>(null),closing=useRef(0)
  // The search being opened: busy while its panel loads; a newer search, or focus moved meanwhile, wins.
  const latest=useRef(0),[busy,wait]=useState(false)
  // Enter pressed before the index arrived: the first result opens once it is here, if the field still has focus.
  const queued=useRef(false)
  function currentFamily(entry:Entry){
    const source=entry.tab==='Music'?master:score
    return source.piece?'Pieces':source.conversation?'Conversation':source.harmonograph?'Harmonograph':source.ensemble?'Repeating groups':'Individual voices'
  }
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!(e.target as HTMLElement).closest('input,select,textarea,[contenteditable]')){
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const q=query.trim().toLowerCase()
  function rank(e:Entry){
    const name=e.name.toLowerCase()
    // Every word in the name ("add layer" → Add as layer) ranks above a match in the aliases.
    return (e.family&&e.family!==currentFamily(e)?1:0)+(name===q?0:name.startsWith(q)?2:name.includes(q)?4:q.split(/\s+/).every(w=>name.includes(w))?5:6)
  }
  const matches=q&&data?data.entries.filter(e=>q.split(/\s+/).every(word=>/^(an?|the)$/.test(word)||
    [e.name,data.aliases[e.name],e.tab,data.tabWords[e.tab]].join(' ').toLowerCase().includes(word))).sort((a,b)=>rank(a)-rank(b)):[]
  useEffect(()=>{
    if(!data||!queued.current)return
    queued.current=false
    if(matches[0]&&document.activeElement===input.current)open(matches[0])
  },[data])
  // Each branch looks for its control once the panels it opened have drawn, those that load on first use included:
  // as soon as its control is there (a placeholder's does not count), or once scope holds no placeholder.
  async function reach(scope:()=>Element|Document|null|undefined,locate:()=>Element|null|undefined){
    const mine=++latest.current
    wait(true)
    await settled(scope,()=>{const el=locate();return latest.current!==mine||!!el&&!el.closest('[data-loading]')})
    if(latest.current!==mine)return false
    wait(false)
    const a=document.activeElement
    return !a||a===document.body
  }
  function open(entry:Entry){
    // A result is shown only once the index is here.
    const {header,prerequisites,unavailable}=data!
    set('')
    // On phones the Scene panel and the ⋯ tools hide the editor, so their notes show under the header.
    const phone=matchMedia('(max-width:980px)').matches
    // On desktop the ⋯ popover (981 to 1359 px) closes unless the entry is inside it, so it never covers a note.
    if(!phone&&entry.tab!=='Shuffle')showTools?.(false,false)
    if(entry.tab==='Panels'){
      // The tab at the stage corner on desktop; on phones the dock opens the panels instead.
      input.current?.blur()
      const locate=()=>Array.from(document.querySelectorAll<HTMLElement>('[data-tool="'+entry.name+'"]')).find(el=>el.getClientRects().length>0)
      void reach(()=>document,locate).then(go=>{
        if(!go)return
        inform('')
        const target=locate()
        const control=target?.matches('button')?target:target?.querySelector<HTMLElement>('button[aria-pressed=true]:not([data-tool])')??target?.querySelector<HTMLElement>('button:not([data-tool])')
        if(!control)return
        control.focus({preventScroll:true})
        control.scrollIntoView({block:'nearest'})
        control.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    // The transport and Speed, around the stage: a phone's enlarged panel shrinks so they show.
    if(entry.tab==='Stage'){
      showStage?.(entry.name)
      input.current?.blur()
      const locate=()=>document.querySelector<HTMLElement>('[data-tool="'+entry.name+'"]')
      void reach(()=>document,locate).then(go=>{
        if(!go)return
        inform('')
        const target=locate()
        if(!target)return
        // A phone held sideways has no room for the readouts: Music holds the same settings. Drawn at once
        // (flushSync), as after a key press, so reach looks in Music and not in the tab before it.
        if(entry.name==='Key and pitch'&&!target.getClientRects().length)return flushSync(()=>open(data!.entries.find(e=>e.name==='Transpose')!))
        target.focus({preventScroll:true})
        target.scrollIntoView({block:'nearest'})
        target.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    if(entry.tab==='Shuffle'){
      // Header tools out of sight (behind ⋯ on phones, and the extra ones between 981 and 1359 px)
      // open the ⋯ tools; the panel opens for its own controls.
      const panel=!header.has(entry.name),more=!!document.querySelector('.moreTools')?.getClientRects().length
      const tucked=more&&!!document.querySelector(panel?'.shuffleCaret':'[data-tool="'+entry.name+'"]')?.closest(phone?'.headerTools':'.headerExtra')
      showTools?.(panel,tucked)
      input.current?.blur()
      const locate=()=>document.querySelector<HTMLElement>('[data-tool="'+entry.name+'"]')
      void reach(()=>document,locate).then(go=>{
        if(!go)return
        const target=locate()
        inform(target?.matches(':disabled')?entry.name+' · '+(unavailable[entry.name]?.[0]??(entry.name==='Forward'?'Available after going Back.':entry.name==='Back'?'Available after opening another scene.':'Not available in this scene.')):'',
          phone?tucked?'tools':'header':undefined)
        if(!target)return
        const control=target.matches('button')?target:target.querySelector<HTMLElement>('button,input')??target
        control.focus({preventScroll:true})
        target.scrollIntoView({block:'nearest'})
        target.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
      })
      return
    }
    const other=entry.family&&entry.family!==currentFamily(entry)
    // In a scene of several shapes another layer may already be of that family: Layers (scene rail) picks it.
    const owner=other&&entry.tab!=='Music'&&(master.stack?.length??0)>1?artLayers(master).find(a=>{const c=a.content??master;return (c.piece?'Pieces':c.conversation?'Conversation':c.harmonograph?'Harmonograph':c.ensemble?'Repeating groups':'Individual voices')===entry.family}):undefined
    let tab=entry.tab
    if(['Bass root','Chord pad'].includes(entry.name)&&(!master.progression||master.ensemble?.texture==='Notes only'))tab='Music'
    if(['Ducking','Recovery'].includes(entry.name)&&!master.progression?.length)tab='Music'
    // Library and Scene tools sit in the scene rail, outside the editor tabs.
    const library=tab==='Library'||tab==='Scene'
    if(!library)editTab(tab)
    // On phones the scene rail is a panel of its own; open it for library and arrangement choices.
    if(library||other)showScene?.()
    input.current?.blur()
    const where=()=>document.querySelector(tab==='Scene'?'.sceneRail':library?'.library':'aside')
    const look=(panel:Element|null,key:string)=>panel?.querySelector<HTMLElement>('[data-help="'+key+'"],[data-tool="'+key+'"]')??
      Array.from(panel?.querySelectorAll<HTMLElement>('button,summary')??[]).find(v=>v.textContent?.trim()===key)
    void reach(where,()=>look(where(),entry.name)).then(go=>{
      if(!go)return
      const panel=where()!,find=(key:string)=>look(panel,key)
      let target=find(entry.name)
      // A disabled control in the rail is skipped, unless it says what to do first (Delete shape, Send back…).
      if(library&&target?.matches(':disabled')&&!unavailable[entry.name])target=undefined
      let message=''
      if(owner){
        target=document.querySelector<HTMLElement>('.layersPanel [data-layer="'+owner.id+'"] .layerName')??undefined
        message='Choose '+owner.title+' in Layers, then open '+entry.tab+'.'
      }else if(other){
        // The arrangement button of the entry's own family (there are five).
        target=[...document.querySelectorAll<HTMLElement>('.family')].find(b=>b.textContent?.trim()===entry.family)??document.querySelector<HTMLElement>('.family[aria-pressed=false]')!
        message=(entry.tab==='Music'&&master!==score?'Select the main layer in Layers. ':'')+'Choose '+entry.family+(phone?' in the Scene panel':' on the left')+', then open '+entry.tab+'.'
      }else if(target&&(target.matches(':disabled')||!!target.closest('.dial')?.querySelector('[role=slider][aria-disabled=true]'))&&unavailable[entry.name]){
        const [first,later,third]=unavailable[entry.name],n=entry.name
        message=n==='Drift'&&master.piece&&third?third:(n==='Drift'?!!master.conversation:n==='Clear solos'?!score.ensemble:n==='Inward'||n==='Outward'?score.layers.length<2:artLayers(master).length<2)?first:later
      }else if(!target){
        let [key,tip]=prerequisites[entry.name]??['Chord sound','Choose Sustain or Resonate.']
        // What it needs may be out of reach here too: then say why.
        if(!find(key)&&prerequisites[key])[key,tip]=prerequisites[key]
        target=find(key)
        message=tip
        if(!target&&tab==='Music'){
          target=find('Chord progression')
          message='Turn on Chord progression in Music.'
        }
      }
      inform(message?entry.name+' · '+message:'',phone&&(library||other)?'scene':undefined)
      if(!target)return
      unfold(target)
      const block=target.matches('button,summary')?target:target.closest<HTMLElement>('label,.dial,.row')??target
      const control=block.querySelector<HTMLElement>('select,input,button,[role=slider]')??target
      control.focus({preventScroll:true})
      block.scrollIntoView({block:'center'})
      block.animate([{backgroundColor:'#d9c09a44'},{backgroundColor:'transparent'}],{duration:1350})
    })
  }
  // A control asked for by name (a story's settings) opens as its result would, in the scene's own family.
  // A layout effect, so the panel it opens has drawn before reach looks for the control.
  useLayoutEffect(()=>{
    const named=wanted&&data?data.entries.filter(e=>e.name===wanted.name):[],entry=named.find(e=>!e.family||e.family===currentFamily(e))??named[0]
    if(!entry)return
    (document.activeElement as HTMLElement|null)?.blur()
    open(entry)
  },[wanted,data])
  return <div className="finder" aria-busy={busy||undefined}>
    <input type="search" ref={input} aria-label="Find a tool" placeholder="Find a tool" value={query}
      // A tap on a result can blur the field before its click lands, so the list closes a moment later.
      onBlur={()=>{closing.current=window.setTimeout(()=>set(''),150)}} onFocus={()=>clearTimeout(closing.current)}
      onChange={e=>{clearTimeout(closing.current);queued.current=false;set(e.target.value);select(0);e.currentTarget.parentElement?.querySelector('.results')?.scrollTo({top:0})}}
      onKeyDown={e=>{
        if(e.key==='Escape'){e.currentTarget.blur();return}
        if(e.key==='Enter'&&q&&!data){queued.current=true;return}
        if(!q||!matches.length)return
        if(e.key==='Enter'&&q)open(matches[index]??matches[0])
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault()
          const i=(index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
          select(i)
          document.getElementById('result-'+i)?.scrollIntoView({block:'nearest'})
        }
      }}/>
    {!query&&<kbd>/</kbd>}
    {q&&<div className="results">
      {!data?<p>Loading…</p>:!matches.length&&<p>No matching control. Try “drift”, “bass” or “camera”.</p>}
      {matches.map((e,i)=><button id={'result-'+i} key={e.name} className={index===i?'highlight':''}
        onMouseDown={ev=>ev.preventDefault()} onClick={()=>open(e)}>
        {e.name}<span>{e.family&&e.family!==currentFamily(e)?e.family+' · ':''}{e.tab==='Design'?'Shape properties':e.tab==='Shuffle'?(data?.header.has(e.name)?'Header':'Shuffle options'):e.tab==='Stage'?'Transport':e.tab}</span>
      </button>)}
    </div>}
  </div>
}
