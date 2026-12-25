// Keep sound and Keep look (Shuffle options): what a scene carries into the
// next shuffle. A kit is plain data stored in the new scene's
// discoveryOptions, so its number and options rebuild it exactly (see
// discoveryV4). Only fields that change no pitch or timing travel: never the
// octave, bass octave, harmony, mode, melody shape or envelope, which the
// clean ladder and the strike budget are built on. The view does change the
// timing (pendulums strike twice a lap), so discoveryV4 takes it as an input.
import {backdropKinds,bassPatches,instruments,laneGroup,motionKinds,palettes,pitchLayouts,type BuiltInInstrument,type Geometry,type Instrument,type LadderGroup,type Score} from './score.ts'
import {straightPaths} from './ensemble.ts'
import {isBed} from './beds.ts'
import {swells,swellFades} from './swell.ts'
import {isSoundRef,missingSoundBase,sceneSound} from './sounds.ts'
import {talkPartDefaults,talkVoice,talkRoot} from './iris.ts'
import {penPartDefaults,penBassPart} from './pendulum.ts'
import {piecePartDefaults} from './piece.ts'

// Register bands, low to high, as in a v4 scene (v4Groups in discovery.ts).
export const bands=['bass','low','arp','mid','high'] as const
export type Band=typeof bands[number]
export const soundFields=['sound','overlay','blend','bassSound','padSound','resonance','air','bass','pad','space','delay','echoTime','feedback','tone',
  'notesLevel','ambienceLevel','effectsLevel','duckDepth','duckRecovery','chorus','chorusRate','reflections','roomSize','shimmer','chordSwell','swellFade'] as const
export const lookFields=['palette','trail','glow','links','stars','ellipse','currentDepth','currentPeriod','pitchLayout','cueSeconds','shareRings','orbitPath','chains','armSpin','armLengths','figureAhead','seedSpirals','greatTable','motion','backdrop'] as const
type SoundField=typeof soundFields[number]
type LookField=typeof lookFields[number]
export interface SoundKit {bands:Partial<Record<Band,Instrument>>;mix:Partial<Pick<Score,SoundField>>}
export interface LookKit {view:Geometry;fields:Partial<Pick<Score,LookField>>}
export const geometries:Geometry[]=['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade','Spokes']
// Every view a saved scene, a kit or a kept rhythm may name. Randomize and Discovery draw from
// geometries above, which stays as it is so every number recalls the same scene; Plate is chosen
// by hand (and kept by Keep look or Keep rhythm), never drawn; so are Seeds, Epicycles, Orrery, Moiré, Billiards, Farey and Ringing.
export const everyView:Geometry[]=[...geometries,'Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing']

// A voice group's band from its register and kind (score.ts names them the same way).
export function bandOf(g:LadderGroup):Band{
  return g.kind==='chord'?'arp':g.kind==='steps'?(g.floor>=64?'high':'mid'):g.above||g.floor>=40?'low':'bass'
}
// Pattern groups in a v4 scene run from high (first third) to low (last third).
export function groupBand(g:number,groups:number):Band{
  return g<groups/3?'high':g<2*groups/3?'arp':'low'
}
// The nearest band that has an instrument. The bass only ever takes a bass.
const kitNearest:Record<Band,Band[]>={bass:['bass'],low:['low','arp','mid'],arp:['arp','mid','low','high'],mid:['mid','arp','high','low'],high:['high','mid','arp']}
function kitPick(kit:SoundKit,band:Band){
  for(const b of kitNearest[band])if(kit.bands[b])return kit.bands[b]
}
export function bandSound(kit:SoundKit,band:Band){return kitPick(kit,band)}
// A user sound (sounds.ts) travels as its base: links and kits carry built-in names only.
const kitBuiltIn=(s:Score,x:Instrument):Instrument=>isSoundRef(x)?sceneSound(x,s.userSounds)?.base??missingSoundBase:x
const kitOwn=(s:Score,x:Instrument|'Inherit'|undefined)=>kitBuiltIn(s,!x||x==='Inherit'?s.sound:x)

export function soundOf(s:Score):SoundKit{
  const found:Partial<Record<Band,Instrument>>={}
  const put=(band:Band,x:Instrument)=>{if(!found[band])found[band]=x}
  if(s.conversation){
    // A Conversation's parts: the root is the bass, the voice the arpeggio,
    // the canons above it (an octave up, a fifth up) and below (an octave down).
    const part=(i:number)=>kitOwn(s,s.conversation!.parts?.[i]?.sound??talkPartDefaults[i].sound)
    put('bass',part(talkRoot));put('arp',part(talkVoice));put('high',part(1));put('mid',part(2));put('low',part(3))
  }else if(s.piece){
    // A piece: its bass, melody and inner voices, then the variation voices.
    const part=(i:number)=>kitOwn(s,s.piece!.parts?.[i]?.sound??piecePartDefaults[i].sound)
    put('bass',part(0));put('arp',part(2));put('mid',part(1));put('high',part(3));put('low',part(4))
  }else if(s.harmonograph){
    // A Harmonograph's pens, low to high, and its bass pen.
    const part=(i:number)=>kitOwn(s,s.harmonograph!.parts?.[i]?.sound??penPartDefaults[i].sound)
    put('bass',part(penBassPart));put('arp',part(0));put('high',part(1));put('mid',part(2));put('low',part(3))
  }else if(s.ensemble){
    const n=s.ensemble.groups
    for(let g=0;g<n;g++)put(groupBand(g,n),kitOwn(s,s.ensemble.groupLayers?.[g]?.sound))
  }else if(s.ladderGroups?.length){
    let from=0
    for(const g of s.ladderGroups){if(from<s.count)put(bandOf(g),kitOwn(s,s.layers[from].sound));from+=g.size}
  }else{
    const live=s.layers.slice(0,s.count).map((l,i)=>({l,i}))
    const bass=live.find(v=>v.l.role==='Bass')
    if(bass)put('bass',kitOwn(s,bass.l.sound))
    const melody=live.filter(v=>v.l.role!=='Bass')
    const third=(k:number)=>melody[Math.min(melody.length-1,Math.floor(k*melody.length/3))]
    if(melody.length){
      put('low',kitOwn(s,third(0).l.sound))
      put('arp',kitOwn(s,third(1).l.sound));put('mid',kitOwn(s,third(1).l.sound))
      put('high',kitOwn(s,melody[melody.length-1].l.sound))
    }
  }
  const mix:Partial<Record<SoundField,unknown>>={}
  for(const k of soundFields)if(s[k]!==undefined)mix[k]=k==='sound'||k==='overlay'?kitBuiltIn(s,s[k] as Instrument):s[k]
  return {bands:found,mix:mix as SoundKit['mix']}
}
export function lookOf(s:Score):LookKit{
  const fields:Partial<Record<LookField,unknown>>={}
  for(const k of lookFields)if(s[k]!==undefined)fields[k]=s[k]
  return {view:s.view??'Orbits',fields:fields as LookKit['fields']}
}
// Copy a kit's fields onto a scene: absent in the kit means absent (the
// default) in the scene too, so the result sounds or looks the same.
function kitCopy<K extends string>(s:Score,keys:readonly K[],from:Partial<Record<K,unknown>>){
  const out=s as unknown as Record<string,unknown>
  for(const k of keys){if(k in from)out[k]=from[k];else delete out[k]}
}
export function applySound(s:Score,kit:SoundKit):Score{
  const out:Score={...s}
  kitCopy(out,soundFields,kit.mix)
  if(out.ensemble){
    const n=out.ensemble.groups,layers={...out.ensemble.groupLayers}
    for(let g=0;g<n;g++){const x=kitPick(kit,groupBand(g,n));if(x)layers[g]={...layers[g],sound:x}}
    out.ensemble={...out.ensemble,groupLayers:layers}
  }else if(out.ladderGroups?.length){
    const groups=out.ladderGroups
    out.layers=out.layers.map((l,i)=>{
      if(i>=out.count)return l
      const x=kitPick(kit,bandOf(groups[laneGroup(groups,i).group]))
      return x?{...l,sound:x}:l
    })
  }else soundVoices(out,kit)
  return out
}
// Voices without voice groups take a kit by register, in voice order: the bass only a bass, the rest in quarters, low to high.
export function soundVoices(s:Score,kit:SoundKit){
  const melody=s.layers.slice(0,s.count).map((l,i)=>({l,i})).filter(v=>v.l.role!=='Bass')
  const order:Band[]=['low','arp','mid','high']
  s.layers=s.layers.map((l,i)=>{
    if(i>=s.count)return l
    const band:Band=l.role==='Bass'?'bass':order[Math.min(3,Math.floor(melody.findIndex(v=>v.i===i)*4/Math.max(1,melody.length)))]
    const x=kitPick(kit,band)
    return x?{...l,sound:x}:l
  })
}
export function applyLook(s:Score,kit:LookKit):Score{
  // The view is already in place: discoveryV4 takes it as an input.
  const out:Score={...s}
  kitCopy(out,lookFields,kit.fields)
  return out
}

// Kits arrive from storage and backups: check every value before use.
const kitWithin=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const kitPlain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const soundRanges:Partial<Record<SoundField,[number,number]>>={blend:[0,100],resonance:[0,100],air:[0,100],bass:[0,100],pad:[0,100],
  space:[0,100],delay:[0,100],echoTime:[50,1600],feedback:[0,82],tone:[300,10000],notesLevel:[0,200],ambienceLevel:[0,100],
  effectsLevel:[0,100],duckDepth:[0,15],duckRecovery:[100,2500],chorus:[0,100],chorusRate:[.05,1],reflections:[0,100],roomSize:[50,150],shimmer:[0,100]}
const lookRanges:Partial<Record<LookField,[number,number]>>={trail:[0,100],glow:[0,100],links:[0,100],stars:[0,100],ellipse:[0,100],
  currentDepth:[0,100],currentPeriod:[12,180],cueSeconds:[0,6]}
const kitInstrument=(v:unknown)=>instruments.includes(v as BuiltInInstrument)
export function validSound(k:unknown){
  if(!kitPlain(k)||!kitPlain(k.bands)||!kitPlain(k.mix)||Object.keys(k).length!==2)return false
  if(!Object.entries(k.bands).every(([b,x])=>bands.includes(b as Band)&&kitInstrument(x)))return false
  return Object.entries(k.mix).every(([f,v])=>{
    if(f==='sound'||f==='overlay')return kitInstrument(v)
    if(f==='padSound')return typeof v==='string'&&isBed(v)
    if(f==='chordSwell')return swells.includes(v as typeof swells[number])
    if(f==='swellFade')return (swellFades as readonly unknown[]).includes(v)
    if(f==='bassSound')return typeof v==='string'&&Object.hasOwn(bassPatches,v)
    const r=soundRanges[f as SoundField]
    return !!r&&kitWithin(v,...r)
  })&&kitInstrument(k.mix.sound)
}
export function validMotion(v:unknown){
  return kitPlain(v)&&Object.keys(v).length===3&&motionKinds.includes(v.kind as typeof motionKinds[number])&&kitWithin(v.amount,0,100)&&kitWithin(v.speed,0,100)
}
export function validLook(k:unknown){
  if(!kitPlain(k)||!kitPlain(k.fields)||Object.keys(k).length!==2||!everyView.includes(k.view as Geometry))return false
  return Object.entries(k.fields).every(([f,v])=>{
    if(f==='palette')return typeof v==='string'&&Object.hasOwn(palettes,v)
    if(f==='pitchLayout')return pitchLayouts.includes(v as typeof pitchLayouts[number])
    if(f==='shareRings'||f==='chains'||f==='seedSpirals'||f==='greatTable'||f==='figureAhead')return typeof v==='boolean'
    if(f==='motion')return validMotion(v)
    if(f==='backdrop')return backdropKinds.includes(v as typeof backdropKinds[number])
    if(f==='orbitPath')return straightPaths.includes(v as typeof straightPaths[number])
    if(f==='armSpin')return v==='Alternate'
    if(f==='armLengths')return v==='Golden'
    const r=lookRanges[f as LookField]
    return !!r&&kitWithin(v,...r)
  })
}
