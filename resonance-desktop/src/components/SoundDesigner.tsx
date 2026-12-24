// Sound designer (Music): shape a rendered instrument or an original patch into a sound of your own, hear
// it on a keyboard of two octaves, four or all 88 keys, and keep it in this browser, in files and in backups. Saved
// sounds appear in every instrument menu; a scene keeps a copy of each sound it plays.
import {useContext,useEffect,useRef,useState} from 'react'
import {keys,scales,type Score} from '../engine/score.ts'
import {bassInstruments,legacySounds,renderedInstruments,type SoundBase} from '../engine/instruments.ts'
import {cleanSound,isSoundRef,newSoundId,readSound,soundBases,soundDials,soundExciters,soundNameLimit,soundParam,soundRef,sceneSound,type SoundExciter,type SoundSpec} from '../engine/sounds.ts'
import {mergeSounds,savedSounds,soundsFull,storeSounds} from '../engine/soundLibrary.ts'
import {download} from '../engine/capture.ts'
import {Dial} from './Dial.tsx'
import {Hint} from './Hint.tsx'
import {SoundsContext} from './InstrumentOptions.tsx'
import type {ShapeView} from './Controls.tsx'
import {instrumentUse,instrumentUseText,useAsInstrument} from '../engine/inherit.ts'

// A new draft from a base: a rendered instrument or an original patch (the same oscillators, rendered).
const fresh=(base:SoundBase):SoundSpec=>({version:1,name:base+' variant',base,params:{}})
const nameOf=(text:string)=>Array.from(text.trim()).slice(0,soundNameLimit).join('').trim()
// Tracker layout: the bottom row plays the lower octave, the top row the upper, i the top C.
const keyMap='zsxdcvgbhnjmq2w3er5t6y7ui'
const black=[1,3,6,8,10]
// Keys shown: octaves around the computer keys' two; 7 stands for the whole piano, A0 to C8.
const spans:[string,number][]=[['Two octaves',2],['Four octaves',4],['All 88 keys',7]]
const kept={open:false,picked:'',span:2,draft:fresh('Glass Bell')}
// shape: the shape picked in Layers, whose instrument Use as instrument sets.
export function SoundDesigner({score:s,change,shape}:{score:Score;change:(patch:Partial<Score>)=>void;shape?:ShapeView}){
  const hub=useContext(SoundsContext),target=shape?.content??s
  // The main layer of a scene of several shapes: its instrument is the scene's.
  const main=!shape&&s.stack?.some(a=>a.id)?s.stack.find(a=>!a.id)?.title:undefined
  const box=useRef<HTMLDetailsElement>(null),file=useRef<HTMLInputElement>(null),strip=useRef<HTMLDivElement>(null)
  // The panel picks up where it was left when Music opens again.
  const [open,setOpen]=useState(kept.open)
  const [picked,pick]=useState(kept.picked)
  const [draft,setDraft]=useState<SoundSpec>(kept.draft)
  const [span,widen]=useState(kept.span)
  useEffect(()=>{Object.assign(kept,{open,picked,draft,span})},[open,picked,draft,span])
  const [status,say]=useState('')
  const [played,count]=useState(0)
  const [down,press]=useState<number[]>([])
  const lastDown=useRef('')
  // Use as instrument asks which parts play it: all of them, or only those set to Inherit.
  const [using,setUsing]=useState(false)
  useEffect(()=>setUsing(false),[picked,shape?.art.id])
  const stored=hub.library.find(v=>v.id===picked)
  const changed=!stored||JSON.stringify(cleanSound({...draft,name:stored.sound.name}))!==JSON.stringify(stored.sound)
  // Design a sound… in any instrument menu: open here, starting from that menu's sound.
  useEffect(()=>{
    if(!hub.request.n)return
    const from=hub.request.from==='Inherit'||hub.request.from==='Off'||hub.request.from==='Scene'||!hub.request.from?target.sound:hub.request.from
    setOpen(true)
    if(isSoundRef(from)){
      const id=from.slice(5),own=hub.library.find(v=>v.id===id)
      const copy=own?.sound??sceneSound(from,hub.scene)
      pick(own?id:'')
      setDraft(copy??fresh('Felt Piano'))
      say(own?'Editing '+own.sound.name:copy?copy.name+' is only in this scene: Save as new sound to keep it.':'That sound is missing: starting from Felt Piano.')
    }else{
      const base=soundBases.includes(from as SoundBase)?from as SoundBase:'Felt Piano'
      pick('');setDraft(fresh(base));say('Starting from '+base+'.')
    }
    requestAnimationFrame(()=>{box.current?.scrollIntoView({block:'start'});box.current?.querySelector('summary')?.focus({preventScroll:true})})
  },[hub.request.n])
  const low=bassInstruments.includes(draft.base)?24:48
  // The keys drawn, as steps from low (a computer key's step), and the white keys before each.
  const first=span===7?21:Math.max(21,low-12*(span/2-1)),last=span===7?108:first+12*span
  const strikes=Array.from({length:last-first+1},(_,j)=>first+j-low),sharpAt=(i:number)=>black.includes((low+i)%12)
  const whites=(i:number)=>strikes.filter(j=>j<i&&!sharpAt(j)).length
  // A wider keyboard scrolls to the computer keys' own octaves.
  useEffect(()=>{
    const el=strip.current,key=el?.querySelector<HTMLElement>('[data-low]')
    if(el&&key)el.scrollLeft=key.offsetLeft-el.offsetLeft
  },[span,low,open])
  function set(patch:Partial<SoundSpec['params']>){setDraft(d=>cleanSound({...d,params:{...d.params,...patch}}))}
  async function play(notes:number[],velocity=.75,spread=0){
    const n=await hub.preview(cleanSound(draft),notes,velocity,spread)
    if(n){count(c=>c+n);say('Playing '+notes.map(m=>keys[m%12]+(Math.floor(m/12)-1)).join(' ')+' · '+(stored&&!changed?stored.sound.name:'unsaved sound'))}
    else say('Audio did not start. Tap a key again.')
  }
  function strike(i:number,e?:{clientY:number;currentTarget:HTMLElement}){
    const r=e?.currentTarget.getBoundingClientRect(),v=e&&r&&r.height?.45+.7*Math.min(1,Math.max(0,(e.clientY-r.top)/r.height)):.75
    void play([low+i],v)
  }
  function chord(){
    // Bass-led, rising: root, fifth, then the third and fifth an octave up, in this scene's key and scale.
    const sc=scales[s.scale]??scales.Major,root=low+s.root
    const third=sc.includes(4)?4:sc.includes(3)?3:sc[Math.min(2,sc.length-1)],fifth=sc.includes(7)?7:sc[Math.min(4,sc.length-1)]
    void play([root,root+fifth,root+12+third,root+12+fifth],.7,.035)
  }
  function save(list:typeof hub.library,message:string){
    if(!storeSounds(list))say(message+' in memory only: this browser refused to store it. Export the sound to keep it.')
    else say(message)
  }
  function saveNew(){
    if(soundsFull()){say('You can keep 64 sounds. Delete one first.');return}
    const typed=window.prompt('Name this sound (up to '+soundNameLimit+' characters)',stored&&!changed?stored.sound.name+' copy':draft.name)
    const name=nameOf(typed??'')
    if(!name)return
    const id=newSoundId(),sound=cleanSound({...draft,name})
    save([...savedSounds(),{id,sound}],'Saved '+name+'. It is in every instrument menu.')
    pick(id);setDraft(sound)
  }
  function update(){
    if(!stored)return
    const sound=cleanSound({...draft,name:stored.sound.name})
    save(savedSounds().map(v=>v.id===picked?{id:picked,sound}:v),'Updated '+sound.name+'.')
    hub.updated(picked,sound)
  }
  function duplicate(){
    if(!stored)return
    if(soundsFull()){say('You can keep 64 sounds. Delete one first.');return}
    const id=newSoundId(),sound={...stored.sound,name:nameOf(stored.sound.name+' copy')}
    save([...savedSounds(),{id,sound}],'Duplicated as '+sound.name+'.')
    pick(id);setDraft(sound)
  }
  function rename(){
    if(!stored)return
    const typed=window.prompt('Rename “'+stored.sound.name+'” (up to '+soundNameLimit+' characters)',stored.sound.name)
    const name=nameOf(typed??'')
    if(!name||name===stored.sound.name)return
    const sound={...stored.sound,name}
    save(savedSounds().map(v=>v.id===picked?{id:picked,sound}:v),'Renamed to '+name+'.')
    setDraft(d=>({...d,name}))
    hub.updated(picked,sound)
  }
  function remove(){
    if(!stored||!window.confirm('Delete the sound “'+stored.sound.name+'”? Scenes that use it keep their own copy.'))return
    save(savedSounds().filter(v=>v.id!==picked),'Deleted '+stored.sound.name+'. Scenes that use it keep their copy.')
    pick('')
  }
  function use(all:boolean){
    if(!stored)return
    const patch=useAsInstrument(target,soundRef(picked),all)
    if(shape)shape.set(patch,['sound'])
    else change(patch)
    setUsing(false)
    if(!shape?.art.lock)say((shape?shape.title+' · ':'')+'Instrument: '+stored.sound.name+'. '+instrumentUseText({...target,...patch}))
  }
  function exportSound(){
    if(!stored)return
    const text=JSON.stringify({format:'resonance-sound',...stored.sound},null,1)
    download(new Blob([text],{type:'application/json'}),(stored.sound.name.replace(/[^\w -]+/g,'').trim()||'Sound')+'.resonance-sound.json')
    say('Exported '+stored.sound.name+'.')
  }
  async function importSound(f:File){
    try{
      if(f.size>100_000)throw Error('That file is too large to be a sound.')
      const sound=readSound(JSON.parse(await f.text()),'reject')
      const [id]=mergeSounds([{id:newSoundId(),sound}],newSoundId)
      const known=savedSounds().find(v=>JSON.stringify(v.sound)===JSON.stringify(sound))
      if(!id&&!known){say('You can keep 64 sounds. Delete one first.');return}
      pick(id??known!.id);setDraft(sound)
      say(id?'Imported '+sound.name+'. It is in every instrument menu.':sound.name+' is already in your sounds.')
    }catch(e){say(e instanceof Error&&/newer|large/.test(e.message)?e.message:'Could not import: that file is not a Resonance sound.')}
  }
  // Computer keys play while the keyboard (or a key) has focus; they never reach the studio's shortcuts.
  function keyDown(e:React.KeyboardEvent){
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const i=keyMap.indexOf(e.key.toLowerCase())
    if(i<0)return
    e.preventDefault();e.stopPropagation()
    if(e.repeat||down.includes(i))return
    press(d=>[...d,i])
    strike(i)
  }
  function keyUp(e:React.KeyboardEvent){
    const i=keyMap.indexOf(e.key.toLowerCase())
    if(i>=0){e.stopPropagation();press(d=>d.filter(v=>v!==i))}
  }
  const exciter=draft.params.exciter??'',inheriting=instrumentUse(target).plays
  return <details className="soundDesigner" ref={box} open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>Sound designer</summary>
    <p>Start from a rendered instrument or an original sound, shape it with the dials and play it below. Saved sounds join every instrument menu.</p>
    <div className="pair">
      <label>Your sounds<Hint name="Your sounds"/><select value={stored?picked:''} onChange={e=>{
        const id=e.target.value,own=hub.library.find(v=>v.id===id)
        pick(id)
        if(own){setDraft(own.sound);say('Editing '+own.sound.name+'.')}
      }}>
        <option value="">{hub.library.length?'New sound':'No saved sounds yet'}</option>
        {hub.library.map(v=><option key={v.id} value={v.id}>{v.sound.name}</option>)}
      </select></label>
      <label>Base sound<Hint name="Base sound"/><select value={draft.base} onChange={e=>setDraft(d=>cleanSound({...d,base:e.target.value as SoundBase}))}>
        <optgroup label="Rendered instruments">{renderedInstruments.map(v=><option key={v}>{v}</option>)}</optgroup>
        <optgroup label="Original sounds">{legacySounds.map(v=><option key={v}>{v}</option>)}</optgroup>
      </select></label>
    </div>
    <div className="dials">{soundDials.map(d=><Dial key={d.key} label={d.label} value={soundParam(draft,d.key)} min={d.min} max={d.max} step={d.step} unit={d.unit}
      format={d.key==='partials'?v=>v>=32?'All':String(v):d.key==='level'?v=>(v>0?'+':'')+v:String} set={v=>set({[d.key]:v})}/>)}</div>
    <label>Exciter<Hint name="Exciter"/><select value={exciter} onChange={e=>set({exciter:(e.target.value||undefined) as SoundExciter|undefined})}>
      <option value="">As built</option>{soundExciters.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <label>Keys shown<Hint name="Keys shown"/><select value={span} onChange={e=>widen(+e.target.value)}>{spans.map(([n,v])=><option key={v} value={v}>{n}</option>)}</select></label>
    {/* One block, so Find a tool's Keyboard lands on the first key. */}
    <div className="row keyBlock">
    <div className="keyRow"><span>Keyboard<Hint name="Keyboard"/></span><small>{keys[0]}{Math.floor(low/12)-1}–{keys[0]}{Math.floor(low/12)+1} · keys Z–M, Q–U</small></div>
    <div className="keyStrip" ref={strip} role="group" aria-label="Keyboard" data-played={played} onKeyDown={keyDown} onKeyUp={keyUp}>
      <div className="keys" style={{'--keys':2*whites(last+1-low)} as React.CSSProperties}>{strikes.map(i=>{
        const sharp=sharpAt(i),white=whites(i),name=keys[(low+i)%12]+(Math.floor((low+i)/12)-1)
        return <button key={i} data-low={i?undefined:''} className={(sharp?'black':'white')+(down.includes(i)?' down':'')} aria-label={name}
          style={{gridColumn:(sharp?2*white:2*white+1)+' / span 2'}}
          onPointerDown={e=>{lastDown.current=e.pointerType;if(e.pointerType!=='touch'){e.preventDefault();e.currentTarget.focus({preventScroll:true});strike(i,e)}}}
          onClick={e=>{if(lastDown.current==='mouse'||lastDown.current==='pen'){lastDown.current='';return}lastDown.current='';strike(i,e.detail?e:undefined)}}>
          {(low+i)%12===0?<small>{name}</small>:null}</button>
      })}</div>
    </div>
    </div>
    <div className="row">
      <button onClick={chord}>Play chord</button>
      <button disabled={!Object.keys(draft.params).length} onClick={()=>{setDraft(d=>({...d,params:{}}));say('Dials reset to '+draft.base+'.')}}>Reset dials</button>
    </div>
    <div className="soundActions">
      <button className="accent" onClick={saveNew}>Save as new sound</button>
      <button disabled={!stored} onClick={update}>Update sound</button>
      <button disabled={!stored} onClick={duplicate}>Duplicate sound</button>
      <button disabled={!stored} onClick={rename}>Rename sound</button>
      <button disabled={!stored} onClick={remove}>Delete sound</button>
      <button className="useIn" data-tool="Use as instrument" disabled={!stored} aria-expanded={using} onClick={()=>setUsing(!using)}>Use as instrument{shape?' · '+shape.title:main?' · whole scene':''}</button>
      <button disabled={!stored} onClick={exportSound}>Export sound</button>
      <button onClick={()=>file.current?.click()}>Import sound</button>
      <input hidden ref={file} type="file" accept=".json,application/json" onChange={e=>{
        const f=e.target.files?.[0];e.target.value=''
        if(f)void importSound(f)
      }}/>
    </div>
    {!stored&&<p className="soundWhy">Update, Duplicate, Rename, Delete, Use as instrument and Export act on a saved sound: Save as new sound, or choose one in Your sounds.</p>}
    {using&&stored&&<div className="row useChoice" role="group" aria-label="Use as instrument in">
      <span>Play {stored.sound.name} in{(shape||main)&&' '+(shape?.title??main)+':'}</span>
      <button className="accent" onClick={()=>use(true)}>All parts</button>
      <button disabled={!inheriting} onClick={()=>use(false)}>Only parts set to Inherit</button>
      {!inheriting&&<small>No part is set to Inherit.</small>}
      {main&&<small>Shapes that follow the scene’s Instrument play it too.</small>}
    </div>}
    <p className="soundStatus" aria-live="polite">{status||(stored?(changed?stored.sound.name+' · changed: Update sound keeps it.':'Editing '+stored.sound.name+'.'):'Unsaved: Save as new sound keeps it.')}</p>
  </details>
}
