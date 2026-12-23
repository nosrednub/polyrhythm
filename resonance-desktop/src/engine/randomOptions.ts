// Randomize's versions, seeds and stored options, and their checks: what the
// score validator (library.ts) and share links need without the generator
// itself (randomize.ts), so the studio loads the generator only when used.
import {everyView,validLook,validSound,type LookKit,type SoundKit} from './kits.ts'
import {maxVoices,type Geometry} from './score.ts'

export const randomVersions=[2,1] as const
export type RandomVersion=typeof randomVersions[number]
export const latestRandom:RandomVersion=2
// Seeds 0–999999: six digits, so a random scene's name and link stay short.
export const randomSeeds=1000000
export const newRandomSeed=()=>Math.floor(Math.random()*randomSeeds)
// The rhythm a scene lends to Randomize (Keep rhythm): its view, tempo, cycle
// (seconds or beats), every shown voice's turns and starting angle.
export interface RandomRhythm {view:Geometry;bpm:number;seconds?:number;cycle?:number;turns:number[];phases:number[]}
// Stored on the scene (randomOptions) and carried in its link. most: the voice
// cap of the device it was drawn on, when below 88 (48 on a phone).
export interface RandomOptions {most?:number;key?:number;sound?:SoundKit;look?:LookKit;rhythm?:RandomRhythm}
export const randomOptionKeys=['most','key','sound','look','rhythm'] as const
const randomWithin=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const randomWhole=(v:unknown,min:number,max:number)=>Number.isInteger(v)&&randomWithin(v,min,max)
export function validRandomRhythm(r:unknown){
  if(!r||typeof r!=='object'||Array.isArray(r))return false
  const v=r as Record<string,unknown>
  if(!Object.keys(v).every(k=>['view','bpm','seconds','cycle','turns','phases'].includes(k)))return false
  if(!everyView.includes(v.view as Geometry)||!randomWithin(v.bpm,12,160))return false
  if((v.seconds===undefined)===(v.cycle===undefined))return false
  if(v.seconds!==undefined&&!randomWithin(v.seconds,8,3600)||v.cycle!==undefined&&!randomWithin(v.cycle,8,4096))return false
  const turns=v.turns,phases=v.phases
  return Array.isArray(turns)&&turns.length>=2&&turns.length<=maxVoices&&turns.every(n=>randomWhole(n,1,20000))&&
    Array.isArray(phases)&&phases.length===turns.length&&phases.every(p=>randomWithin(p,0,359.99999999999994))
}
// Options arrive from links and backups: check every value before use.
export function validRandomOptions(o:unknown){
  if(!o||typeof o!=='object'||Array.isArray(o))return false
  const v=o as Record<string,unknown>
  if(!Object.keys(v).every(k=>(randomOptionKeys as readonly string[]).includes(k)))return false
  return (v.most===undefined||randomWhole(v.most,8,maxVoices))&&(v.key===undefined||randomWhole(v.key,0,11))&&
    (v.sound===undefined||validSound(v.sound))&&(v.look===undefined||validLook(v.look))&&(v.rhythm===undefined||validRandomRhythm(v.rhythm))
}
