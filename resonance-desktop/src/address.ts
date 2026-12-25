// The address bar holds the open scene (share.ts addressFor), so copying it shares what is on screen
// and a reload or a new tab opens the same scene. It is rewritten in place: the browser's history
// gains nothing, and the app's own Back and Forward are apart from it.
import {useCallback,useEffect,useRef} from 'react'
import {loadShare} from './parts.tsx'
import type {Link} from './engine/share.ts'
import type {Score} from './engine/score.ts'

// history.state.scene marks an address this page wrote: 'here' holds the open scene, 'behind' an edit
// it has not caught up with yet. After a reload, 'behind' means the last scene stored is the newer one.
// at is the address the mark was made for: a reload that crosses a rewrite can pair the new mark with
// the old address, and that counts as 'behind' too.
type Mark='here'|'behind'
const address=()=>location.pathname+location.search+location.hash
function marked():Mark|undefined{
  const state=history.state as {scene?:Mark;at?:string}|null
  return state?.scene==='here'&&state.at!==address()?'behind':state?.scene
}
// A reload that crosses a rewrite can also come back at the old address with no mark at all. This tab
// remembers that it wrote its address, so that reload keeps the stored scene, as 'behind' does.
const wrote='resonance.address.v1'
function ownReload(){
  try{return !!sessionStorage.getItem(wrote)&&(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined)?.type==='reload'}catch{return false}
}
function put(scene:Mark,url?:string){
  if(marked()===scene&&(url===undefined||url===address()))return
  // Safari refuses more than 100 changes in 30 seconds; the next change writes it.
  try{history.replaceState({...history.state,scene,at:url??address()},'',url);sessionStorage.setItem(wrote,'1')}catch{/* keep the address as it is */}
}
// open(link) opens a scene over the last one, which stays on Back; false if it cannot be built.
export function useAddress(score:Score,open:(link:Link)=>boolean,say:(message:string|((old:string)=>string))=>void){
  const now=useRef({score,open});now.current={score,open}
  // Nothing is written until the link this page was opened with has been read.
  const ready=useRef(false),name=useRef(score.name),timer=useRef(0)
  const write=useCallback(()=>void loadShare().then(async({addressFor,prepare})=>{
    await prepare(now.current.score.name)
    if(ready.current)put('here',addressFor(now.current.score,location.href))
  },()=>{}),[])
  useEffect(()=>{
    function land(search:string,hash:string){
      const done=()=>{ready.current=true;write()}
      if(search.length<2&&hash.length<2||!ready.current&&(marked()??(ownReload()?'behind':undefined))==='behind')return done()
      // Whether the link is the scene already open is asked of the scene it arrived on: one chosen
      // while the link is still being read stays.
      const visitor=!marked(),was=now.current.score
      // A link still being read is not this tab's own: a reload before it opens reads it again.
      if(visitor)try{sessionStorage.removeItem(wrote)}catch{/* no storage here */}
      if(visitor&&!loadShare.now())say('Opening link…')
      void loadShare().then(async({readLink,opens,prepare})=>{
        const read=readLink(search,hash)
        if(read&&'link' in read)await prepare((read.link as {name?:string}).name)
        const quiet=()=>say(v=>v==='Opening link…'?'Tap Play to begin':v)
        let same=false
        try{same=!!read&&'link' in read&&opens(read.link,was)}catch{/* open says why */}
        if(!read||same)quiet()
        else if('error' in read)say(read.error+' Showing your last scene.')
        else if(!now.current.open(read.link))say('This link could not be opened. Showing your last scene.')
        done()
      },()=>{ready.current=true;say('This link could not be opened. Showing your last scene.')})
    }
    land(location.search,location.hash)
    // A whole-scene link opened in a tab already showing the app changes only the fragment.
    const onHash=()=>land('',location.hash)
    addEventListener('hashchange',onHash)
    return ()=>removeEventListener('hashchange',onHash)
  },[write,say])
  // Another scene shows at once; edits a moment after the last one.
  useEffect(()=>{
    if(!ready.current)return
    clearTimeout(timer.current)
    if(name.current!==score.name){name.current=score.name;write();return}
    put('behind')
    timer.current=window.setTimeout(write,500)
    return ()=>clearTimeout(timer.current)
  },[score,write])
}
