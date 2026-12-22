// Shuffle options: what the next shuffle may be (mood, arrangement, notes)
// and what it keeps from the open scene (key, sound, look, rhythm). Every
// choice becomes a Discovery v4 option, stored on the new scene, so its
// number and options rebuild it exactly (recallDiscovery). With the
// defaults a shuffle passes no options at all: a plain v4 number.
import {artLayers,artOrigin,maxArtLayers,type ArtLayer} from './art.ts'
import {discoveryV4,moods,progressionBank,rhythmOf,v4Notes,type DiscoveryRequest,type Mood} from './discovery.ts'
import {population} from './ensemble.ts'
import {lookOf,soundOf} from './kits.ts'
import {validateScore} from './library.ts'
import {maxVoices,voicedPitch,type Score,type Voicing} from './score.ts'

export const arrangements=['Any','Voices','Patterns'] as const
export interface ShuffleSettings {
  mood:Mood|'Any';arrangement:typeof arrangements[number];notes:[number,number]
  keepKey:boolean;keepSound:boolean;keepLook:boolean;keepRhythm:boolean
}
export const fewestNotes=8
// The most notes a shuffle may ask for: the engine's voice ceiling.
export const mostNotes=()=>maxVoices
export const shuffleDefaults:ShuffleSettings={mood:'Any',arrangement:'Any',notes:[...v4Notes],keepKey:false,keepSound:false,keepLook:false,keepRhythm:false}
const settingsKey='resonance.shuffle.v1'

export function cleanSettings(raw:unknown):ShuffleSettings{
  const v=raw&&typeof raw==='object'?raw as Partial<Record<keyof ShuffleSettings,unknown>>:{}
  const flag=(x:unknown)=>x===true
  const whole=(x:unknown,fallback:number)=>Number.isInteger(x)?Math.max(fewestNotes,Math.min(mostNotes(),x as number)):fallback
  const range=Array.isArray(v.notes)?v.notes:[]
  const low=whole(range[0],v4Notes[0]),high=whole(range[1],v4Notes[1])
  return {
    mood:moods.includes(v.mood as Mood)?v.mood as Mood:'Any',
    arrangement:arrangements.includes(v.arrangement as ShuffleSettings['arrangement'])?v.arrangement as ShuffleSettings['arrangement']:'Any',
    notes:[Math.min(low,high),Math.max(low,high)],
    keepKey:flag(v.keepKey),keepSound:flag(v.keepSound),keepLook:flag(v.keepLook),keepRhythm:flag(v.keepRhythm)
  }
}
export function readShuffleSettings():ShuffleSettings{
  try{return cleanSettings(JSON.parse(localStorage.getItem(settingsKey)??'null'))}
  catch{return {...shuffleDefaults,notes:[...v4Notes]}}
}
export function writeShuffleSettings(s:ShuffleSettings){
  try{localStorage.setItem(settingsKey,JSON.stringify(s));return true}catch{return false}
}
export function customised(s:ShuffleSettings){
  return JSON.stringify(cleanSettings(s))!==JSON.stringify(shuffleDefaults)
}

// The rhythm a scene can lend (Keep rhythm): individual voices on a cycle in
// seconds, whole turn counts, within what a stored option accepts.
export function lendsRhythm(s:Score){
  const r=rhythmOf(s)
  return !!r&&r.turns.length>=2&&r.turns.length<=30&&r.turns.every(n=>Number.isInteger(n)&&n>=1&&n<=20000)&&
    r.seconds>=8&&r.seconds<=3600&&r.bpm>=12&&r.bpm<=160
}
export function shuffleRequest(settings:ShuffleSettings,current:Score):DiscoveryRequest{
  const o:DiscoveryRequest={}
  if(settings.mood!=='Any')o.mood=settings.mood
  if(settings.arrangement!=='Any')o.arrangement=settings.arrangement
  if(settings.notes[0]!==v4Notes[0]||settings.notes[1]!==v4Notes[1])o.notes=[...settings.notes]
  if(settings.keepKey)o.key=current.root
  if(settings.keepSound)o.sound=soundOf(current)
  if(settings.keepLook)o.look=lookOf(current)
  if(settings.keepRhythm&&lendsRhythm(current))o.keepRhythmFrom=current
  return o
}

// The mood a scene was shuffled in: its options, or its progression's name.
export function moodOf(s:Score):Mood|undefined{
  if(s.discoveryOptions?.mood)return s.discoveryOptions.mood
  if(!s.discoveryVersion||s.discoveryVersion<2)return
  const title=s.name.split(' · ')[1]
  return progressionBank.find(p=>p.name===title)?.mood
}
// Voices, or every note of a pattern.
export function sizeOf(s:Score){return s.ensemble?population(s.ensemble):s.count}
// More like this: the open scene's mood, arrangement and key, about as many
// notes, and whatever Keep sound and Keep look hold.
export function likeRequest(current:Score,settings:ShuffleSettings):DiscoveryRequest{
  const mood=moodOf(current),n=sizeOf(current)
  const low=Math.max(fewestNotes,Math.min(mostNotes()-2,n-3)),high=Math.min(mostNotes(),Math.max(low+2,n+3))
  const o:DiscoveryRequest={arrangement:current.ensemble?'Patterns':'Voices',key:current.root,notes:[low,high]}
  if(mood)o.mood=mood
  if(settings.keepSound)o.sound=soundOf(current)
  if(settings.keepLook)o.look=lookOf(current)
  return o
}

// A scene that would not pass validation is never opened: it would be set
// aside on the next reload. Steering that cannot be stored is dropped, most
// specific first, and named so the status can say so.
export function buildShuffle(seed:number,volume:number,request:DiscoveryRequest){
  const dropped:string[]=[]
  const attempts:[string,(r:DiscoveryRequest)=>DiscoveryRequest][]=[
    ['',r=>r],
    ['rhythm',({keepRhythmFrom:_,...r})=>r],
    ['sound and look',({sound:_,look:__,...r})=>r],
    ['options',()=>({})]
  ]
  let req=request
  for(const [what,strip] of attempts){
    req=strip(req)
    if(what)dropped.push(what)
    try{
      const scene=discoveryV4(seed,volume,req)
      validateScore(JSON.parse(JSON.stringify(scene)))
      return {scene,dropped}
    }catch{/* try with less steering */}
  }
  return {scene:discoveryV4(seed,volume),dropped:['options']}
}
export const randomSeed=()=>Math.floor(Math.random()*100000)

// Add as layer: a shuffled scene stacked on the open one as a shape layer.
// Shape layers play in the main scene's key, scale and chords (artClock and
// the scheduler's harmony), so the layer stays in tune whatever it was
// shuffled in. It is generated lighter, drawn smaller and off-centre, and
// mixed quieter; its own bass voices rest when the main scene has a bass.
export const layerNotes:[number,number]=[8,14]
export function layerRequest(master:Score,settings:ShuffleSettings):DiscoveryRequest{
  // A voices layer takes the main scene's lanes from the bottom: never more
  // voices than it has, so no two of the layer's voices share a lane.
  const lanes=master.ladder&&!master.ensemble?master.ladder:Infinity
  const most=Math.min(layerNotes[1],lanes),least=Math.min(layerNotes[0],most)
  const o:DiscoveryRequest={key:master.root,notes:[least,most]}
  if(settings.mood!=='Any')o.mood=settings.mood
  if(settings.arrangement!=='Any')o.arrangement=settings.arrangement
  return o
}
// A pattern's phrase is a list of steps through the voiced chord, which mean
// different notes over different chords. A pattern layer plays over the main
// scene's chords at its octave, so its phrase is re-fitted to them, as
// discoveryV4 fits its own: the steps every main chord sounds between E2 and
// C7, clear of its pad and bass, with no semitone or low second between
// neighbours. Over plain scale chords, a phrase falling through the scale.
export function fitPhrase(content:Score,master:Score):Score{
  const p=content.ensemble
  if(!p)return content
  const seq=master.progression?.length?master.progression:[]
  const chords=seq.map((_,slot)=>master.voicings?.[slot])
  let motif:number[]
  if(seq.length&&chords.every(Boolean)){
    const voiced=chords as Voicing[],octave=master.octave
    const beds=voiced.map(v=>[31+((v.bass??v.root)+5)%12+12*(master.bassOctave??0)+(master.bassOffset??0),...v.tones.map(t=>48+v.root+t)])
    const picks:number[]=[]
    for(let k=0;k<28;k++)if(voiced.every((v,c)=>{
      const x=voicedPitch(octave,v,k),last=picks[picks.length-1]
      if(x<40||x>96||beds[c].some(b=>Math.abs(x-b)===1||Math.abs(x-b)===13))return false
      if(last===undefined)return true
      const y=voicedPitch(octave,v,last)
      return x-y>1&&!(y<60&&x-y<3)
    }))picks.push(k)
    motif=picks.slice(0,p.notes).reverse().map(k=>k+1)
  }else motif=Array.from({length:Math.min(p.notes,8)},(_,n)=>Math.min(p.notes,8)-n)
  if(!motif.length)motif=[1]
  const notes=motif.length
  return {...content,ensemble:{...p,notes,slot:Math.min(p.slot,notes),order:'Custom',motif}}
}
export function canAddLayer(master:Score){return artLayers(master).length<maxArtLayers}
export function addAsLayer(master:Score,scene:Score):Score{
  const stack=artLayers(master)
  if(stack.length>=maxArtLayers)return master
  const id=Math.max(...stack.map(v=>v.id))+1,k=stack.length,turn=k*2.39996
  const {stack:_,...content}=fitPhrase(structuredClone(scene),master)
  const main=stack.find(v=>!v.id)?.content??master
  if(!main.ensemble&&main.layers.slice(0,main.count).some(l=>l.role==='Bass'))
    content.layers=content.layers.map((l,i)=>l.role==='Bass'&&i<content.count?{...l,muted:true}:l)
  const round=(n:number)=>Math.round(n*100)/100
  const layer:ArtLayer={...artOrigin,id,title:('Layer · '+(scene.name.split(' · ')[1]??scene.name)).slice(0,40),content,
    x:round(.42*Math.sin(turn)),y:round(-.42*Math.cos(turn)),sx:.55,sy:.55,level:55}
  return {...master,stack:[...stack,layer]}
}
