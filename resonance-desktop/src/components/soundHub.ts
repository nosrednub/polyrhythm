import {createContext} from 'react'
import {isSoundRef,type SoundSpec} from '../engine/sounds.ts'
import type {StoredSound} from '../engine/soundLibrary.ts'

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
// A sound's name for menus: a user sound by its name, never its id.
export function nameOf(v:string,hub:SoundHub){
  if(!isSoundRef(v))return v
  const id=v.slice(5)
  return hub.library.find(s=>s.id===id)?.sound.name??hub.scene?.[id]?.name??'a missing sound'
}
