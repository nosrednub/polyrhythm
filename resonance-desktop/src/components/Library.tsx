import {useEffect,useRef,useState} from 'react'
import {speedLabel,type Score} from '../engine/score.ts'
import {recallDiscovery} from '../engine/discovery.ts'
import {parseBackup,readScenes,uniqueScenes,writeScenes} from '../engine/library.ts'
import {download} from '../engine/capture.ts'
import {Hint} from './Help.tsx'

export function Library({score,saved,open,recent,updateRecent,say,restore}:{
  score:Score;saved:Score[];open:(scene:Score,track?:boolean)=>void;recent:Score[];updateRecent:(list:Score[])=>void
  say:(message:string)=>void;restore:(list:Score[])=>Promise<void>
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
  const [seed,enter]=useState('')
  const [version,choose]=useState<1|2>(2)
  const file=useRef<HTMLInputElement>(null)
  const index=favorites.findIndex(s=>JSON.stringify(s)===JSON.stringify(score))
  function store(list:Score[]){
    setFavorites(list)
    if(!writeScenes('favorites',list))say('Favorites are in memory only. Export a backup before closing.')
    else say('Favorites updated in this browser')
  }
  function backup(){
    const text=JSON.stringify({format:'resonance-v1',current:score,favorites,saved,recent})
    download(new Blob([text],{type:'application/json'}),'Resonance-'+new Date().toISOString().slice(0,10)+'.json')
  }
  async function load(f:File){
    try{
      if(f.size>25_000_000)throw Error()
      const data=parseBackup(await f.text())
      await restore(data.saved)
      store(uniqueScenes([...favorites,...data.favorites]))
      updateRecent(uniqueScenes([...recent,...data.recent]).slice(0,20))
      open(data.current,false)
    }catch{say('Could not restore backup. Check the file and browser storage.')}
  }
  return <div className="library">
    <button className="star" aria-label="Favorite" aria-pressed={index>=0}
      onClick={()=>store(index<0?[score,...favorites]:favorites.filter((_,j)=>j!==index))}>{index<0?'☆':'★'} Favorite</button>
    <details ref={library}>
      <summary>Library ({favorites.length})</summary>
      <div className="libraryBody">
      <label>Favorites<Hint name="Favorites"/><select value="" onChange={e=>open(favorites[+e.target.value])}>
        <option disabled value="">Choose a saved favorite</option>
        {favorites.map((v,i)=><option key={i} value={i}>{v.name} · {v.ensemble?.path??v.view??'Orbits'} · {speedLabel(v.slowdown)} · #{favorites.length-i}</option>)}
      </select></label>
      <label>Recent discoveries<Hint name="Recent discoveries"/><select value="" onChange={e=>open(recent[+e.target.value])}>
        <option disabled value="">Last 20 shuffles</option>
        {recent.map((v,i)=><option key={i} value={i}>{v.name} · {v.view}</option>)}
      </select></label>
      <form onSubmit={e=>{e.preventDefault();open(recallDiscovery(Number(seed),score.volume,version))}}>
        <label>Discovery number<Hint name="Discovery number"/><input required type="number" min={0} max={99999} value={seed} onChange={e=>enter(e.target.value)}/></label>
        <label>Version<Hint name="Discovery version"/><select aria-label="Discovery version" value={version} onChange={e=>choose(Number(e.target.value) as 1|2)}>
          <option value={2}>v2 · current shuffles</option>
          <option value={1}>v1 · numbers from v0.8–v0.10</option>
        </select></label>
        <button>Recall discovery</button>
      </form>
      <p>Shuffle uses v2. Choose v1 to recall a number from an older version. Favorite the current version to keep edits. This browser remembers your last scene.</p>
      <div className="row">
        <button onClick={backup}>Export backup</button>
        <button onClick={()=>file.current?.click()}>Import backup</button>
        <input hidden ref={file} type="file" accept=".json" onChange={e=>{
          const f=e.target.files?.[0];e.target.value=''
          if(f)void load(f)
        }}/>
      </div>
      <p>Export before clearing browser data. Import merges saved scenes and opens the backed-up scene.</p>
      </div>
    </details>
  </div>
}
