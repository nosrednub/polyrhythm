import {useEffect,useRef,useState} from 'react'
import {discoveryVersions,type DiscoveryOptions,type DiscoveryVersion} from '../engine/discovery.ts'
import {latestVersion,prepare,readTyped,shareInfo,versionLabel,type Link,type ShareInfo} from '../engine/share.ts'
import type {Score} from '../engine/score.ts'
import {Hint} from './Hint.tsx'

// The shuffle options the open scene stores, as this version of the generator takes them.
function storedFor(own:DiscoveryOptions|undefined,version:DiscoveryVersion):DiscoveryOptions|undefined{
  // A v5 or newer kept rhythm's starting angles and groups mean nothing to v3 or v4.
  // A Conversation or Harmonograph asked by More like this needs v7 or newer.
  const {conversation:_talk,harmonograph:_pens,...older}=own??{},kept=own&&version<7?older:own
  if(!kept||!Object.keys(kept).length||version<3||version===3&&(kept.sound||kept.look))return undefined
  return kept.rhythm&&version<5?{...kept,rhythm:{view:kept.rhythm.view,bpm:kept.rhythm.bpm,seconds:kept.rhythm.seconds,turns:kept.rhythm.turns}}:kept
}
// Open discovery #: a number (with its version) or a pasted share link. An
// installed app has no address bar, so a link someone sent can be pasted here.
export function OpenDiscovery({score,openLink,say}:{score:Score;openLink:(link:Link)=>void;say:(message:string)=>void}){
  const [text,setText]=useState(''),[version,choose]=useState<DiscoveryVersion>(latestVersion)
  // A steered shuffle stores its options: its number with them rebuilds it exactly.
  const [steered,steer]=useState(false)
  const stored=storedFor(score.discoveryOptions,version)
  return <form className="openDiscovery" data-tool="Open discovery" onSubmit={async e=>{
    e.preventDefault()
    const read=readTyped(text,version)
    if('error' in read){say(read.error);return}
    const {link}=read
    if(link.kind==='classic')await prepare(link.name)
    openLink(steered&&link.kind==='discovery'&&!link.options&&link.version===version&&stored?{...link,options:stored}:link)
  }}>
    <label>Open discovery #<Hint name="Open discovery"/>
      <input type="text" inputMode="numeric" autoComplete="off" spellCheck={false} aria-label="Open discovery number"
        placeholder="Number or link" value={text} onChange={e=>setText(e.target.value)}/></label>
    <div className="openRow">
      <label>Version<Hint name="Discovery version"/><select aria-label="Discovery version" value={version} onChange={e=>choose(Number(e.target.value) as DiscoveryVersion)}>
        {discoveryVersions.map(v=><option key={v} value={v}>{versionLabel(v)}</option>)}
      </select></label>
      <button disabled={!text.trim()}>Open</button>
    </div>
    {stored&&<label>Options<Hint name="Recall options"/><select aria-label="Recall options" value={steered?'scene':'plain'} onChange={e=>steer(e.target.value==='scene')}>
      <option value="plain">Plain number</option>
      <option value="scene">With this scene’s shuffle options</option>
    </select></label>}
  </form>
}

// Share: a link to the open scene, sent with the phone's share sheet or
// copied, and always shown so it can be copied by hand.
const touchShare=()=>typeof navigator.share==='function'&&matchMedia('(pointer:coarse)').matches
async function copy({url,long}:ShareInfo,say:(message:string)=>void){
  try{await navigator.clipboard.writeText(url!);say(long?'Link copied. It is very long: see Share.':'Link copied');return}
  catch{say('Copy the link from the Share panel.')}
}
export function startShare(score:Score,say:(message:string)=>void):ShareInfo{
  const info=shareInfo(score,location.href)
  const url=info.url
  if(!url){say('This scene has no link. Share says how to send it.');return info}
  // Called inside the tap, as the share sheet and the clipboard require.
  if(touchShare())navigator.share({title:'Resonance · '+info.title,url}).then(()=>say('Shared '+info.title),
    (e:unknown)=>{if((e as Error)?.name!=='AbortError')void copy(info,say)})
  else void copy(info,say)
  return info
}
export function SharePanel({info,say,close}:{info:ShareInfo;say:(message:string)=>void;close:()=>void}){
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function away(e:PointerEvent|KeyboardEvent){
      if(e instanceof KeyboardEvent?e.key==='Escape':!panel.current?.parentElement?.contains(e.target as Node))close()
    }
    document.addEventListener('pointerdown',away)
    document.addEventListener('keydown',away)
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',away)}
  },[close])
  const url=info.url
  return <div className="panel sharePanel" data-dismiss="" ref={panel} role="dialog" aria-label="Share">
    <div className="row"><strong>Share · {info.title}</strong><button aria-label="Close share" onClick={close}>×</button></div>
    {url&&<input type="text" readOnly aria-label="Share link" value={url} onFocus={e=>e.currentTarget.select()}/>}
    {url&&<div className="shareActions">
      <button onClick={()=>void copy(info,say)}>Copy link</button>
      {typeof navigator.share==='function'&&<button onClick={()=>navigator.share({title:'Resonance · '+info.title,url}).catch(()=>{})}>Share…</button>}
    </div>}
    <p>{info.note}</p>
  </div>
}
