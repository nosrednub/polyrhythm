import {useCallback,useEffect,useRef,useState} from 'react'
import {speedLabel,type Score} from '../engine/score.ts'
import {discoveryVersions,recallDiscovery,type DiscoveryVersion} from '../engine/discovery.ts'
import {nameLimit,readBackup,readScenes,sceneName,setAside,uniqueScenes,unreadableScenes,writeScenes} from '../engine/library.ts'
import {download} from '../engine/capture.ts'
import {mergeSounds,savedSounds} from '../engine/soundLibrary.ts'
import {newSoundId} from '../engine/sounds.ts'
import {Hint} from './Hint.tsx'
import {OpenDiscovery,SharePanel,startShare} from './OpenDiscovery.tsx'
import {latestVersion,versionLabel,type Link,type ShareInfo} from '../engine/share.ts'
// What a listed scene is: a Conversation, a Harmonograph, a pattern's path or a view.
const kindName=(v:Score)=>v.piece?'Pieces':v.conversation?'Conversation':v.harmonograph?'Harmonograph':v.ensemble?.path??v.view??'Orbits'

export function Library({score,saved,open,openLink,recent,updateRecent,say,restore,editPreset,retitle}:{
  score:Score;saved:Score[];open:(scene:Score,track?:boolean)=>void;openLink:(link:Link)=>void;recent:Score[];updateRecent:(list:Score[])=>void
  say:(message:string)=>void;restore:(list:Score[])=>Promise<void>
  editPreset:(target:Score,next:Score|null)=>Promise<void>;retitle:(old:Score,next:Score)=>void
}){
  const library=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    function close(e:PointerEvent|KeyboardEvent){
      if(!library.current?.open)return
      if(e instanceof KeyboardEvent?e.key==='Escape':!library.current.contains(e.target as Node))
        library.current.open=false
    }
    document.addEventListener('pointerdown',close)
    document.addEventListener('keydown',close)
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close)}
  },[])
  const [favorites,setFavorites]=useState(()=>readScenes('favorites'))
  const [shared,setShared]=useState<ShareInfo|null>(null)
  const unshare=useCallback(()=>setShared(null),[])
  // A link is for the scene it was made from: another scene closes the panel.
  useEffect(unshare,[score,unshare])
  const [aside,countAside]=useState(()=>unreadableScenes().length)
  const [pick,setPick]=useState('')
  const list=pick[0]==='p'?saved:favorites
  const picked=pick?list.findIndex(v=>JSON.stringify(v)===pick.slice(1)):-1
  const chosen=list[picked]
  const [seed,enter]=useState('')
  const [version,choose]=useState<DiscoveryVersion>(latestVersion)
  // A steered shuffle stores its options: its number with them rebuilds it exactly.
  const [steered,steer]=useState(false)
  const own=score.discoveryOptions
  // A v5, v6 or v7 kept rhythm's starting angles and groups mean nothing to v3 or v4.
  // A Conversation or Harmonograph asked by More like this is v7's alone.
  const {conversation:_talk,harmonograph:_pens,...older}=own??{},kept=own&&version<7?older:own
  const plain=kept?.rhythm&&version<5?{...kept,rhythm:{view:kept.rhythm.view,bpm:kept.rhythm.bpm,seconds:kept.rhythm.seconds,turns:kept.rhythm.turns}}:kept
  const stored=kept&&Object.keys(kept).length>0&&(version===3&&!kept.sound&&!kept.look||version>=4)?plain:undefined
  const file=useRef<HTMLInputElement>(null)
  const index=favorites.findIndex(s=>JSON.stringify(s)===JSON.stringify(score))
  function store(list:Score[]){
    setFavorites(list)
    if(!writeScenes('favorites',list)){say('Favorites are in memory only. Export a backup before closing.');return false}
    say('Favorites updated in this browser')
    return true
  }
  async function rename(){
    if(!chosen)return
    const typed=window.prompt('Rename “'+chosen.name+'” (up to '+nameLimit+' characters)',chosen.name)
    const name=sceneName(typed??'')
    if(!name||name===chosen.name)return
    const next={...chosen,name}
    setPick(pick[0]+JSON.stringify(next))
    if(pick[0]==='p'){await editPreset(chosen,next);return}
    const ok=store(favorites.map(v=>v===chosen?next:v))
    retitle(chosen,next)
    if(ok)say('Renamed favorite '+name+(typed!.trim()===name?'':'. Name shortened to '+nameLimit+' characters.'))
  }
  async function remove(){
    if(!chosen)return
    const preset=pick[0]==='p'
    if(!window.confirm((preset?'Delete the saved preset “':'Remove the favorite “')+chosen.name+'”? This cannot be undone.'))return
    setPick('')
    if(preset)await editPreset(chosen,null)
    else if(store(favorites.filter(v=>v!==chosen)))say('Removed favorite '+chosen.name)
  }
  function backup(){
    const kept=unreadableScenes(),sounds=savedSounds()
    const text=JSON.stringify({format:'resonance-v1',current:score,favorites,saved,recent,...sounds.length?{sounds}:{},...kept.length?{unreadable:kept}:{}})
    download(new Blob([text],{type:'application/json'}),'Resonance-'+new Date().toISOString().slice(0,10)+'.json')
  }
  async function load(f:File){
    try{
      if(f.size>25_000_000)throw Error()
      const data=readBackup(await f.text())
      const kept=setAside(data.unreadable)
      await restore(data.saved)
      store(uniqueScenes([...favorites,...data.favorites]))
      updateRecent(uniqueScenes([...recent,...data.recent]).slice(0,20))
      // Your sounds (Sound designer) join the ones in this browser.
      const added=mergeSounds(data.sounds,newSoundId).length
      if(data.current)open(data.current,false)
      countAside(unreadableScenes().length)
      const n=data.skipped
      if(n)say('Backup restored. '+n+(n>1?' scenes':' scene')+' could not be opened'+
        (kept?' and '+(n>1?'were':'was')+' set aside. Exported backups keep them.':'. Keep the backup file.'))
      else if(data.badSounds)say('Backup restored. '+data.badSounds+(data.badSounds>1?' sounds':' sound')+' could not be opened'+(kept?' and set aside.':'. Keep the backup file.'))
      else if(added)say('Backup restored · '+added+(added>1?' sounds':' sound')+' added to your sounds.')
    }catch{say('Could not restore backup. Check the file and browser storage.')}
  }
  return <div className="library">
    <div className="libraryActions">
      <button className="shareScene" aria-expanded={!!shared} onClick={()=>setShared(startShare(score,say))}>Share</button>
      <button className="star" data-tool="Favorite" aria-label="Favorite" aria-pressed={index>=0}
        onClick={()=>store(index<0?[score,...favorites]:favorites.filter((_,j)=>j!==index))}>{index<0?'☆':'★'} Favorite</button>
    </div>
    {shared&&<SharePanel info={shared} say={say} close={unshare}/>}
    <details ref={library}>
      <summary>Library ({favorites.length})</summary>
      <div className="libraryBody">
      <OpenDiscovery openLink={link=>{library.current!.open=false;openLink(link)}} say={say}/>
      <label>Favorites<Hint name="Favorites"/><select value="" onChange={e=>open(favorites[+e.target.value])}>
        <option disabled value="">Choose a saved favorite</option>
        {favorites.map((v,i)=><option key={i} value={i}>{v.name} · {kindName(v)} · {speedLabel(v.slowdown)} · #{favorites.length-i}</option>)}
      </select></label>
      <label>Recent discoveries<Hint name="Recent discoveries"/><select value="" onChange={e=>open(recent[+e.target.value])}>
        <option disabled value="">Last 20 shuffles</option>
        {recent.map((v,i)=><option key={i} value={i}>{v.name} · {kindName(v)}</option>)}
      </select></label>
      <form onSubmit={e=>{e.preventDefault();open(recallDiscovery(Number(seed),score.volume,version,steered&&stored?stored:undefined))}}>
        <label>Discovery number<Hint name="Discovery number"/><input required type="number" min={0} max={99999} value={seed} onChange={e=>enter(e.target.value)}/></label>
        <label>Version<Hint name="Discovery version"/><select aria-label="Discovery version" value={version} onChange={e=>choose(Number(e.target.value) as DiscoveryVersion)}>
          {discoveryVersions.map(v=><option key={v} value={v}>{versionLabel(v)}</option>)}
        </select></label>
        {stored&&<label>Options<Hint name="Recall options"/><select aria-label="Recall options" value={steered?'scene':'plain'} onChange={e=>steer(e.target.value==='scene')}>
          <option value="plain">Plain number</option>
          <option value="scene">With this scene’s shuffle options</option>
        </select></label>}
        <button>Recall discovery</button>
      </form>
      <p>Shuffle uses v7. Choose v6, v5, v4, v3, v2 or v1 to recall a number from an older version. Favorite the current version to keep edits. This browser remembers your last scene.</p>
      <div className="row">
        <button onClick={backup}>Export backup</button>
        <button onClick={()=>file.current?.click()}>Import backup</button>
        <input hidden ref={file} type="file" accept=".json" onChange={e=>{
          const f=e.target.files?.[0];e.target.value=''
          if(f)void load(f)
        }}/>
      </div>
      <p>Export before clearing browser data. Import merges saved scenes and opens the backed-up scene.</p>
      <label>Saved scenes<Hint name="Saved scenes"/><select value={chosen?pick[0]+picked:''} onChange={e=>{
        const v=e.target.value
        setPick(v[0]+JSON.stringify((v[0]==='p'?saved:favorites)[+v.slice(1)]))
      }}>
        <option disabled value="">Choose a preset or favorite</option>
        {!!saved.length&&<optgroup label="Saved presets">{saved.map((v,i)=><option key={i} value={'p'+i}>{v.name}</option>)}</optgroup>}
        {!!favorites.length&&<optgroup label="Favorites">{favorites.map((v,i)=><option key={i} value={'f'+i}>{v.name} · #{favorites.length-i}</option>)}</optgroup>}
      </select></label>
      <div className="row">
        <button disabled={!chosen} onClick={()=>void rename()}>Rename</button>
        <button disabled={!chosen} onClick={()=>void remove()}>Delete</button>
      </div>
      {!!aside&&<p>{aside} unreadable {aside>1?'scenes are':'scene is'} kept aside in this browser and included in exported backups.</p>}
      </div>
    </details>
  </div>
}
