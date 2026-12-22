// The user's sounds (Sound designer), kept in this browser like favorites: a list of
// {id, sound} in localStorage. Entries that cannot be read are kept as they are and written
// back with the list, never dropped. Not part of the portable player.
import {readSound,soundLimit,validSoundId,type SoundSpec} from './sounds.ts'

export interface StoredSound {id:string;sound:SoundSpec}
const soundsKey='resonance.sounds.v1'
let stored:StoredSound[]|undefined
let unread:unknown[]=[]
const watchers=new Set<()=>void>()
function load():StoredSound[]{
  const list:StoredSound[]=[]
  unread=[]
  try{
    const raw=JSON.parse(localStorage.getItem(soundsKey)??'[]')
    for(const item of Array.isArray(raw)?raw:[raw]){
      try{
        if(!validSoundId(item?.id))throw Error()
        list.push({id:item.id,sound:readSound(item.sound)})
      }catch{unread.push(item)}
    }
  }catch{/* no storage, or text that is not JSON: start empty and keep nothing to overwrite */}
  return list
}
export function savedSounds():StoredSound[]{return stored??=load()}
export function findSound(id:string){return savedSounds().find(v=>v.id===id)?.sound}
export function soundsFull(){return savedSounds().length>=soundLimit}
// Replace the list. False when the browser refuses to store it (the list still changes in memory).
export function storeSounds(list:StoredSound[]){
  stored=list
  let ok=true
  try{localStorage.setItem(soundsKey,JSON.stringify([...list,...unread]))}catch{ok=false}
  for(const w of watchers)w()
  return ok
}
export function watchSounds(w:()=>void){watchers.add(w);return ()=>{watchers.delete(w)}}
// Add sounds from a backup or a file: an identical sound is skipped, a different one under a
// taken id gets a new id. Returns the ids added.
export function mergeSounds(items:StoredSound[],newId:()=>string){
  const list=[...savedSounds()],added:string[]=[]
  for(const {id,sound} of items){
    const same=list.find(v=>v.id===id)
    if(same&&JSON.stringify(same.sound)===JSON.stringify(sound))continue
    if(list.some(v=>JSON.stringify(v.sound)===JSON.stringify(sound)))continue
    if(list.length>=soundLimit)break
    const free=same?newId():id
    list.push({id:free,sound});added.push(free)
  }
  if(added.length)storeSounds(list)
  return added
}
