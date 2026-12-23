// Instrument menus: hear a sound before choosing it. The phrase is the scene's current chord,
// rolled upward from its bass note, quiet and short. Each new preview stops the last one, and a
// preview that resolves after a newer one has started is stopped at once. Not in the player.
import {chordAt,scales,type Score} from './score.ts'
import {isSoundRef,sceneSound,type SoundSpec} from './sounds.ts'

// The chord playing at `beat`, as rising MIDI notes: its bass note in octave 3 (octave 2 for a
// bass sound), then each other chord tone above the last, then the bass an octave up. Distinct,
// bass-led and within E2–C7.
export function auditionNotes(s:Score,beat:number,bass=false):number[]{
  const c=chordAt(s,beat),scale=scales[s.scale]??scales.Major
  const pitch=(n:number)=>scale[n%scale.length]+12*Math.floor(n/scale.length)
  const root=((c.custom?c.custom.bass??c.custom.root:s.root+pitch(c.degree))%12+12)%12
  const low=bass?36:48,first=low+(root-low%12+12)%12
  const tones=[...new Set(c.pad.map(m=>(m%12+12)%12))].filter(p=>p!==root).sort((a,b)=>(a-root+12)%12-(b-root+12)%12)
  const notes=[first]
  for(const p of tones)notes.push(notes.at(-1)!+((p-notes.at(-1)!%12+12)%12||12))
  notes.push(first+12)
  return notes.filter(m=>m>=40&&m<=96||bass&&m>=28&&m<=96)
}
// What a menu value plays: a built-in sound by name, a user sound with its spec (the scene's
// copy, as playback uses, then the library's), Inherit as the sound it inherits, nothing for Off or Design a sound….
export function auditionSound(value:string,inherit:string,library:(id:string)=>SoundSpec|undefined,scene?:Record<string,SoundSpec>):{sound:string;spec?:SoundSpec}|undefined{
  const v=value==='Inherit'?inherit:value
  if(v==='Off'||v==='Inherit'||v.endsWith('…'))return
  if(!isSoundRef(v))return {sound:v}
  const spec=sceneSound(v,scene)??library(v.slice(5))
  return spec?{sound:v,spec}:{sound:'Felt Piano'}
}
// Every built-in sound by family (instrument menus), with a few words on how it sounds. Rendered instruments first,
// then the original oscillator sounds.
export const soundFamilies:{name:string;sounds:[string,string][]}[]=[
  {name:'Keys & plucked',sounds:[['Grand Piano','concert grand, rings'],['Felt Piano','warm, soft attack'],['Celesta','sweet, music box'],['Harp','clear pluck'],['Kalimba','thumb piano, short']]},
  {name:'Mallets & bells',sounds:[['Wood Marimba','woody, round'],['Vibraphone','mellow, gentle shimmer'],['Glass Bell','bright, long ring'],['Singing Bowl','deep, slow beating']]},
  {name:'Pads & bass',sounds:[['Soft Pad','slow swell, held'],['Warm Bass','deep, round'],['Drawbar Organ','held, soft organ'],['Low Strings','bowed, warm'],['Breath Sub','deep, breathy swell']]},
  {name:'Original sounds',sounds:[['Glass','light chime'],['Felt','soft, mellow'],['Marimba','short, woody'],['Pad','soft, held'],['Sine','pure tone'],['Triangle','hollow, gentle'],['Square','hollow, buzzy'],['Saw','bright, buzzy']]}
]
export type Held={stop():void}
export type Sampler=(sound:string,notes:number[],spec?:SoundSpec)=>Promise<Held[]>
// One preview at a time. play() stops the last preview; a preview whose notes arrive after a
// newer play() or stop() is stopped as soon as they arrive. heard counts the notes kept.
export class Audition{
  turn=0;held:Held[]=[];heard=0;sampler:Sampler
  constructor(sampler:Sampler){this.sampler=sampler}
  async play(sound:string,notes:number[],spec?:SoundSpec){
    const turn=++this.turn
    this.release()
    const held=await this.sampler(sound,notes,spec)
    if(turn!==this.turn){for(const h of held)h.stop();return 0}
    this.held=held
    this.heard+=held.length
    return held.length
  }
  stop(){this.turn++;this.release()}
  release(){for(const h of this.held)h.stop();this.held=[]}
}
