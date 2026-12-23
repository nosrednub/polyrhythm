// Shuffle options: what the next shuffle may be (mood, arrangement, notes)
// and what it keeps from the open scene (key, sound, look, rhythm). Every
// choice becomes a Discovery v8 option, stored on the new scene, so its
// number and options rebuild it exactly (recallDiscovery). With the
// defaults a shuffle passes no options at all: a plain v8 number.
import {artLayers,artOrigin,maxArtLayers,type ArtLayer} from './art.ts'
import {discoveryV8,moods,progressionBank,rhythmOf,v4Notes,v7Rings,type DiscoveryRequest,type Mood} from './discovery.ts'
import {maxRings,minRings,ringFamilyOf} from './iris.ts'
import {maxPens,ratioSets} from './pendulum.ts'
import {population} from './ensemble.ts'
import {bandOf,bandSound,lookOf,soundOf,validLook,validSound} from './kits.ts'
import {validateScore} from './library.ts'
import {laneGroup,voicedPitch,type Score,type Voicing} from './score.ts'
import {detectDevice,voiceCap} from './audio.ts'
import {randomV2,validRandomRhythm,type RandomOptions,type RandomRhythm} from './randomize.ts'
import {turns as turnsAt} from './rhythm.ts'
import {maxVoices} from './score.ts'

export const arrangements=['Any','Voices','Patterns'] as const
export interface ShuffleSettings {
  mood:Mood|'Any';arrangement:typeof arrangements[number];notes:[number,number]
  keepKey:boolean;keepSound:boolean;keepLook:boolean;keepRhythm:boolean
}
export const fewestNotes=8
// The most notes a shuffle may ask for: this device's voice cap (audio.ts
// voiceCap), every key of a piano on a computer, 48 on a phone. A scene
// shuffled with more on another device keeps them and recalls exactly.
export const mostNotes=()=>voiceCap(detectDevice())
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
  const most=mostNotes(),clamp=(n:number)=>Math.max(fewestNotes,Math.min(most,n))
  const notes:[number,number]=[clamp(settings.notes[0]),clamp(settings.notes[1])]
  if(notes[0]!==v4Notes[0]||notes[1]!==v4Notes[1])o.notes=notes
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
// Voices, every note of a pattern, a conversation's rings or a harmonograph's pen bells.
export function sizeOf(s:Score){return s.conversation?s.conversation.rings.length:s.harmonograph?2*s.harmonograph.pens:s.ensemble?population(s.ensemble):s.count}
// More like this: the open scene's mood, arrangement and key, about as many
// notes, and whatever Keep sound and Keep look hold. A Conversation gives
// another Conversation (its ring family, about as many rings, a nearby
// agreement and canons); a Harmonograph another Harmonograph (about as many
// pens, the same ratio set).
const likeBand=(n:number,by:number,min:number,max:number):[number,number]=>[Math.max(min,Math.min(max,n-by)),Math.max(min,Math.min(max,n+by))]
export function likeRequest(current:Score,settings:ShuffleSettings):DiscoveryRequest{
  const mood=moodOf(current),n=sizeOf(current)+(current.stack??[]).reduce((n,a)=>n+(a.content?sizeOf(a.content):0),0),talk=current.conversation,pens=current.harmonograph
  const low=Math.max(fewestNotes,Math.min(mostNotes()-2,n-3)),high=Math.min(mostNotes(),Math.max(low+2,n+3))
  const family=talk&&ringFamilyOf(talk.rings)
  const o:DiscoveryRequest=talk?{key:current.root,conversation:{...family&&v7Rings.some(([f])=>f===family)?{family}:{},
    rings:likeBand(talk.rings.length,2,minRings,maxRings),agree:likeBand(talk.agree,1,2,maxRings),canons:likeBand(talk.canons,1,0,4)}}:
    pens?{key:current.root,harmonograph:{pens:likeBand(pens.pens,1,1,maxPens),...ratioSets.some(r=>r.name===pens.ratios)?{ratios:pens.ratios}:{}}}:
    {arrangement:current.ensemble?'Patterns':'Voices',key:current.root,notes:[low,high]}
  if(mood)o.mood=mood
  if(settings.keepSound)o.sound=soundOf(current)
  if(settings.keepLook)o.look=lookOf(current)
  return o
}

// A scene that would not pass validation is never opened: it would be set
// aside on the next reload. Steering that cannot be stored is dropped, most
// specific first, and named so the status can say so.
export function buildShuffle(seed:number,volume:number,request:DiscoveryRequest){
  const build=(r:DiscoveryRequest)=>{
    try{
      const scene=discoveryV8(seed,volume,r)
      validateScore(JSON.parse(JSON.stringify(scene)))
      return scene
    }catch{return undefined}
  }
  const whole=build(request)
  if(whole)return {scene:whole,dropped:[] as string[]}
  // One part at a time first, then all of them, then a plain number.
  const parts:[string,(keyof DiscoveryRequest)[]][]=[['notes range',['notes']],['rhythm',['keepRhythmFrom']],['sound and look',['sound','look']],['kind',['conversation','harmonograph']]]
  const without=(keys:(keyof DiscoveryRequest)[])=>Object.fromEntries(Object.entries(request).filter(([k])=>!keys.includes(k as keyof DiscoveryRequest))) as DiscoveryRequest
  const present=parts.filter(([,keys])=>keys.some(k=>request[k]!==undefined))
  for(const [name,keys] of present){
    const scene=build(without(keys))
    if(scene)return {scene,dropped:[name]}
  }
  const scene=build(without(present.flatMap(([,keys])=>keys)))
  if(scene)return {scene,dropped:present.map(([name])=>name)}
  return {scene:discoveryV8(seed,volume),dropped:['options']}
}
export const randomSeed=()=>Math.floor(Math.random()*100000)

// Add as layer: a shuffled scene stacked on the open one as a shape layer.
// Shape layers play in the main scene's key, scale and chords (artClock and
// the scheduler's harmony), so the layer stays in tune whatever it was
// shuffled in. It is generated lighter, drawn smaller and off-centre, mixed
// quieter, and runs at half speed, so a v4 scene with two added layers still
// strikes no more than three notes a second (the calm bar's mean).
export const layerNotes:[number,number]=[8,14]
// Voices take their notes from the main scene's ladder. Only a clean ladder
// (Discovery v4) keeps them clear of the pad and in E2–C7, so over any other
// scene the layer is a pattern, whose phrase is fitted to the main chords.
export function cleanVoices(master:Score){return !!master.cleanLadder&&!!master.ladderGroups?.length&&!master.ensemble}
export function layerRequest(master:Score,settings:ShuffleSettings):DiscoveryRequest{
  const clean=cleanVoices(master)
  // Never more voices than the main scene has lanes, so no two share one.
  const lanes=clean?master.ladderGroups!.reduce((a,g)=>a+g.size,0):Infinity
  const most=Math.min(layerNotes[1],lanes),least=Math.min(layerNotes[0],most)
  const o:DiscoveryRequest={key:master.root,notes:[least,most]}
  if(settings.mood!=='Any')o.mood=settings.mood
  if(!clean)o.arrangement='Patterns'
  else if(settings.arrangement!=='Any')o.arrangement=settings.arrangement
  return o
}
// A voices layer sits on the main scene's upper lanes (its lane i plays the
// main lane i + shift, through each voice's degree), so its slow voices take
// the middle and its fast ones the top, as in the main scene, and none
// doubles the main bass. Each voice takes the layer's own instrument for the
// main lane's register; a voice that still lands in the bass rests.
export function seatVoices(shuffled:Score,master:Score):Score{
  if(shuffled.ensemble||!cleanVoices(master))return shuffled
  // A v8 scene has a Melody shape and no ladder: seated, it takes the main one, its slow voices on the lower lanes.
  const {melodyShape,...rest}=shuffled,[first,...voices]=rest.layers.slice(0,rest.count)
  const content:Score=melodyShape?{...rest,ladder:master.ladder,cleanLadder:true,ladderGroups:master.ladderGroups,layers:[first,...voices.reverse(),...rest.layers.slice(rest.count)]}:shuffled
  const groups=master.ladderGroups!,lanes=groups.reduce((a,g)=>a+g.size,0)
  const shift=Math.max(0,Math.min(11,lanes-content.count)),kit=soundOf(content)
  const layers=content.layers.map((l,i)=>{
    if(i>=content.count)return l
    const band=bandOf(groups[laneGroup(groups,i+shift).group])
    if(band==='bass')return {...l,degree:shift,muted:true}
    const {role:_,bassInterval:__,changesChord:_c,bassNote:_n,bassDynamics:_d,...rest}=l
    return {...rest,degree:shift,muted:false,sound:bandSound(kit,band)??l.sound}
  })
  return {...content,layers}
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
    // A v5 to v8 phrase rises from its lowest step; older phrases fall.
    const rising=(content.discoveryVersion??0)>=5
    motif=(rising?picks.slice(0,p.notes):picks.slice(0,p.notes).reverse()).map(k=>k+1)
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
  const {stack:_,...content}=seatVoices(fitPhrase(structuredClone(scene),master),master)
  const round=(n:number)=>Math.round(n*100)/100
  const layer:ArtLayer={...artOrigin,id,title:('Layer · '+(scene.name.split(' · ')[1]??scene.name)).slice(0,40),content,
    x:round(.42*Math.sin(turn)),y:round(-.42*Math.cos(turn)),sx:.55,sy:.55,level:55,rate:.5}
  return {...master,stack:[...stack,layer]}
}

// Randomize (randomize.ts) follows the Keep toggles of Shuffle options: the
// key, sound, look and rhythm of the open scene. Mood, arrangement and notes
// range steer Shuffle only. The device's voice cap is stored too, so the
// scene rebuilds the same on a computer.
// Starting angles to a hundredth of a degree, so a kept rhythm fits in a link.
export function rhythmKit(s:Score):RandomRhythm|undefined{
  if(s.ensemble||s.count>maxVoices)return
  const shown=s.layers.slice(0,s.count)
  const kit:RandomRhythm={view:s.view??'Orbits',bpm:s.bpm,...s.seconds?{seconds:s.seconds}:{cycle:s.cycle},
    turns:shown.map((_,i)=>turnsAt(s,i)),phases:shown.map(l=>Math.round(l.phase*100)/100%360)}
  return validRandomRhythm(kit)?kit:undefined
}
export function randomRequest(settings:ShuffleSettings,current:Score,most=mostNotes()):{options:RandomOptions;lost:string[]}{
  const o:RandomOptions={},lost:string[]=[]
  if(most<maxVoices)o.most=Math.max(fewestNotes,most)
  if(settings.keepKey)o.key=current.root
  const sound=settings.keepSound?soundOf(current):undefined,look=settings.keepLook?lookOf(current):undefined
  if(sound&&validSound(sound))o.sound=sound;else if(sound)lost.push('sound not kept')
  if(look&&validLook(look))o.look=look;else if(look)lost.push('look not kept')
  if(settings.keepRhythm){
    const rhythm=rhythmKit(current)
    if(rhythm&&rhythm.turns.length>most)lost.push('rhythm not kept: more voices than this device plays')
    else if(rhythm)o.rhythm=rhythm;else lost.push('rhythm not kept: it needs a voices scene')
  }
  return {options:o,lost}
}
// The scene, checked as Library will read it. Options that would not store
// are dropped one at a time and named.
export function buildRandom(seed:number,volume:number,options:RandomOptions){
  const build=(o:RandomOptions)=>{
    try{
      const scene=randomV2(seed,volume,o)
      validateScore(JSON.parse(JSON.stringify(scene)))
      return scene
    }catch{return undefined}
  }
  const whole=build(options)
  if(whole)return {scene:whole,dropped:[] as string[]}
  const dropped:string[]=[]
  let rest={...options}
  for(const k of ['rhythm','look','sound','key'] as const){
    if(rest[k]===undefined)continue
    const {[k]:_,...without}=rest
    rest=without;dropped.push(k)
    const scene=build(rest)
    if(scene)return {scene,dropped}
  }
  return {scene:randomV2(seed,volume,options.most?{most:options.most}:{}),dropped}
}
