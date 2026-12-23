// User sounds (Sound designer): a built-in rendered instrument with designed parameters,
// stored as a small versioned spec. Rendering wraps the base model's voice() and reshapes the
// partials it returns, so a sound is as deterministic as its base and costs the same per strike.
// Neutral parameters render the base exactly. A scene refers to a sound as 'user:<id>' and
// keeps a copy of its spec in userSounds, so it plays the same in any browser.
import {designedModels,legacySounds,modelOf,renderedInstruments,type DesignedName,type Model,type Partial as Overtone,type RenderedInstrument,type SoundBase,type Voicing as Spectrum} from './instruments.ts'
import type {Score} from './score.ts'

export const soundVersion=1
// Every base a sound can start from: the rendered instruments, then the original patches.
export const soundBases:readonly SoundBase[]=[...renderedInstruments,...legacySounds]
export const soundExciters=['Strike','Pluck','Bow'] as const
export type SoundExciter=typeof soundExciters[number]
export interface SoundParams {
  brightness?:number;stretch?:number;partials?:number;decay?:number;decayTilt?:number;attack?:number
  exciter?:SoundExciter;hardness?:number;body?:number;detune?:number;release?:number;velocity?:number;level?:number
}
export interface SoundSpec {version:number;name:string;base:SoundBase;params:SoundParams}
export type SoundRef=`user:${string}`
type NumericParam=Exclude<keyof SoundParams,'exciter'>
// The dials, in panel order. Absent or at its default, a parameter leaves the base unchanged.
export const soundDials:{key:NumericParam;label:string;min:number;max:number;step:number;unit:string;neutral:number}[]=[
  {key:'brightness',label:'Brightness',min:-100,max:100,step:1,unit:'',neutral:0},
  {key:'partials',label:'Overtones',min:1,max:32,step:1,unit:'',neutral:32},
  {key:'stretch',label:'Stretch',min:-100,max:100,step:1,unit:'',neutral:0},
  {key:'decay',label:'Ring time',min:25,max:300,step:5,unit:'%',neutral:100},
  {key:'decayTilt',label:'High fade',min:-100,max:100,step:1,unit:'',neutral:0},
  {key:'attack',label:'Swell',min:0,max:2000,step:10,unit:' ms',neutral:0},
  {key:'hardness',label:'Hardness',min:-100,max:100,step:1,unit:'',neutral:0},
  {key:'body',label:'Body',min:0,max:100,step:1,unit:'%',neutral:0},
  {key:'detune',label:'Detune',min:0,max:100,step:1,unit:'%',neutral:0},
  {key:'release',label:'Tail',min:25,max:400,step:5,unit:'%',neutral:100},
  {key:'velocity',label:'Touch',min:0,max:200,step:5,unit:'%',neutral:100},
  {key:'level',label:'Sound level',min:-12,max:6,step:.5,unit:' dB',neutral:0}
]
const soundDialOf=Object.fromEntries(soundDials.map(d=>[d.key,d])) as Record<NumericParam,typeof soundDials[number]>
export const soundNameLimit=60
export const soundLimit=64
const soundIdPattern=/^[a-z0-9]{4,24}$/
const soundPlain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
export function soundError():Error{return Error('Invalid Resonance sound.')}
export function soundRef(id:string):SoundRef{return `user:${id}`}
export function isSoundRef(v:unknown):v is SoundRef{return typeof v==='string'&&v.startsWith('user:')&&soundIdPattern.test(v.slice(5))}
export function validSoundId(id:unknown):id is string{return typeof id==='string'&&soundIdPattern.test(id)}
export function newSoundId(){
  return (Date.now().toString(36)+Math.floor(Math.random()*36**6).toString(36).padStart(6,'0')).slice(-14)
}
// Read a spec from storage, a file, a backup or a scene. Throws on anything else. A spec from a
// newer version keeps its base and name; `newer:'reject'` (files) refuses it instead.
export function readSound(x:unknown,newer:'keep'|'reject'='keep'):SoundSpec{
  const check=(ok:unknown)=>{if(!ok)throw soundError()}
  check(soundPlain(x))
  const v=x as Record<string,unknown>
  check(Object.keys(v).every(k=>['format','version','name','base','params'].includes(k)))
  check(v.format===undefined||v.format==='resonance-sound')
  check(Number.isInteger(v.version)&&(v.version as number)>=1&&(v.version as number)<=1000)
  check(typeof v.name==='string'&&v.name.trim().length>0&&Array.from(v.name).length<=soundNameLimit)
  check(soundBases.includes(v.base as SoundBase))
  check(soundPlain(v.params))
  const p=v.params as Record<string,unknown>
  if((v.version as number)>soundVersion){
    if(newer==='reject')throw Error('This sound needs a newer version of Resonance.')
    return {version:v.version as number,name:v.name as string,base:v.base as SoundBase,params:{}}
  }
  for(const [k,value] of Object.entries(p)){
    if(k==='exciter'){check((soundExciters as readonly unknown[]).includes(value));continue}
    const d=soundDialOf[k as NumericParam]
    check(d&&typeof value==='number'&&Number.isFinite(value)&&value>=d.min&&value<=d.max)
  }
  return cleanSound({version:soundVersion,name:v.name as string,base:v.base as SoundBase,params:p as SoundParams})
}
// Canonical form: defaults left out, values on their dial steps, keys in panel order.
export function cleanSound(spec:SoundSpec):SoundSpec{
  const params:SoundParams={}
  for(const d of soundDials){
    const raw=spec.params[d.key]
    if(raw===undefined)continue
    const value=Math.round(Math.min(d.max,Math.max(d.min,raw))/d.step)*d.step
    if(Math.abs(value-d.neutral)>1e-9)params[d.key]=Math.round(value*1000)/1000
  }
  if(spec.params.exciter)params.exciter=spec.params.exciter
  return {version:spec.version,name:spec.name,base:spec.base,params}
}
export function soundParam(spec:SoundSpec,key:NumericParam){return spec.params[key]??soundDialOf[key].neutral}
// The bank name of a spec's render: its base and a hash of its canonical parameters (not its name).
export function soundKey(spec:SoundSpec):DesignedName{
  const clean=cleanSound(spec),text='v'+clean.version+'|'+clean.base+'|'+JSON.stringify(clean.params)
  let h=2166136261
  for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0
  return `${clean.base}~${h.toString(16).padStart(8,'0')}`
}
// What a spec plays: its designed model, registered on first use; a newer spec plays its base
// (an original patch as its neutral design, since the legacy names keep their oscillators).
export function soundModel(spec:SoundSpec):DesignedName|RenderedInstrument{
  if(spec.version>soundVersion)return (renderedInstruments as readonly string[]).includes(spec.base)?spec.base as RenderedInstrument:soundModel({...spec,version:soundVersion,params:{}})
  const name=soundKey(spec)
  if(!designedModels.has(name))designedModels.set(name,designModel(cleanSound(spec),name))
  return name
}
// A scene's sound for a strike: user refs resolve through the scene's copies (the main layer's
// first, then a shape's own). A ref with no copy anywhere plays Felt Piano.
export const missingSoundBase:RenderedInstrument='Felt Piano'
export function sceneSound(ref:SoundRef,...maps:(Record<string,SoundSpec>|undefined)[]):SoundSpec|undefined{
  const id=ref.slice(5)
  for(const m of maps)if(m&&Object.hasOwn(m,id))return m[id]
}

// ---------- Rendering: reshape the base's partials ----------

function designModel(spec:SoundSpec,name:DesignedName):Model{
  const base=modelOf(spec.base)
  const q=(key:NumericParam)=>soundParam(spec,key)
  const decay=q('decay')/100,touch=q('velocity')/100,attack=q('attack')/1000,exciter=spec.params.exciter
  const moving=q('detune')>0||q('body')>0||attack>0||exciter==='Bow'
  return {...base,name,seed:base.name,base:spec.base,gain:10**(q('level')/20),tail:(base.tail??1)*q('release')/100,
    summary:spec.name+' (designed from '+spec.base+')',
    maxSeconds:Math.min(16,base.maxSeconds*Math.max(1,decay*(exciter==='Bow'?1.4:1))),
    attack:Math.max(base.attack,attack,exciter==='Bow'?.1:0),
    ripple:base.ripple+(moving?4:0),
    voice(f0,midi,bright,rand){
      // Touch: how much the velocity layers differ in brightness (100% as built).
      const b=touch===1?bright:Math.min(1.2,Math.max(.05,.68+(bright-.68)*touch))
      return shapeSound(base.voice(f0,midi,b,rand),f0,spec,rand)
    }}
}
// Every change is skipped at its neutral value, so neutral parameters return the base's voicing.
function shapeSound(v:Spectrum,f0:number,spec:SoundSpec,rand:()=>number):Spectrum{
  const q=(key:NumericParam)=>soundParam(spec,key)
  const brightness=q('brightness')/100,stretch=q('stretch')/100,count=q('partials'),decay=q('decay')/100
  const tilt=q('decayTilt')/100,attack=q('attack')/1000,hard=q('hardness')/100,body=q('body')/100,detune=q('detune')/100
  const exciter=spec.params.exciter
  let partials=v.partials,noise=v.noise
  const ratio=(p:Overtone)=>p.freq/f0
  // Overtones: keep partials up to that number (the fundamental always stays).
  if(count<32)partials=partials.filter(p=>ratio(p)<1.5||ratio(p)<=count+.5)
  partials=partials.map(p=>{
    const r=ratio(p),up=Math.max(1,r)
    let {freq,amp,t60,rise}=p
    // Stretch spreads (or squeezes) the overtones; the fundamental stays in tune.
    if(stretch&&r>1)freq=f0*r**(1+.05*stretch)
    if(brightness)amp*=up**(1.2*brightness)
    if(hard)amp*=up**(.4*hard)
    if(exciter==='Pluck')amp*=Math.abs(Math.sin(Math.PI*r*.2))+.08
    if(body)amp*=1+.8*body*Math.exp(-(Math.log2(freq/280)**2)/.5)
    if(decay!==1)t60*=decay
    if(tilt)t60*=up**(-.7*tilt)
    if(exciter==='Bow'){t60*=1.4;rise=Math.max(rise??0,.12-.05*hard)}
    return {...p,freq,amp,t60,rise}
  })
  // Exciter: the base's own transient, a hammer, a fingertip, or none for a bow.
  if(exciter==='Strike')noise=[{level:.06,decay:.003,low:200,high:3000},{level:.03,decay:.01,low:30,high:250}]
  else if(exciter==='Pluck')noise=[{level:.025,decay:.002,low:800,high:5000}]
  else if(exciter==='Bow')noise=[]
  if(noise&&(hard||attack))noise=noise.map(n=>({...n,level:n.level*Math.max(0,1+.6*hard)/(1+attack/.015),high:Math.min(16000,n.high*2**(1.5*hard))}))
  // Body: undamped strings an octave, a twelfth and two octaves up answer slowly.
  if(body){
    const ring=Math.max(...partials.map(p=>p.t60))*.9
    partials=[...partials,...[[2,.1],[3,.06],[4,.035]].map(([r,a])=>({freq:f0*r,amp:a*body,t60:ring,rise:.2,phase:rand()*6.283}))]
  }
  // Detune: the six strongest partials gain a slightly flat and a slightly sharp copy.
  if(detune){
    const cents=18*detune,strongest=[...partials].sort((a,b)=>b.amp-a.amp).slice(0,6)
    partials=[...partials,...strongest.flatMap(p=>[-1,1].map(s=>({...p,freq:p.freq*2**(s*cents/1200),amp:p.amp*.3,phase:rand()*6.283})))]
  }
  // Swell: the whole note fades in, every partial and transient alike.
  return attack?{...v,partials,noise,swell:attack}:{...v,partials,noise}
}

// ---------- Scenes: which sounds a scene uses, and its copies of them ----------

// Every user sound a scene (and its shapes) refers to, including arrangements kept aside.
export function soundRefs(s:Score,out=new Set<string>()):Set<string>{
  const add=(v:unknown)=>{if(isSoundRef(v))out.add(v.slice(5))}
  add(s.sound);add(s.overlay)
  for(const l of s.layers)add(l.sound)
  for(const e of [s.ensemble,s.savedEnsemble])for(const g of Object.values(e?.groupLayers??{}))add(g?.sound)
  for(const c of [s.conversation,s.savedConversation])for(const p of Object.values(c?.parts??{}))add(p?.sound)
  for(const c of [s.harmonograph,s.savedHarmonograph])for(const p of Object.values(c?.parts??{}))add(p?.sound)
  for(const c of [s.piece,s.savedPiece])for(const p of Object.values(c?.parts??{}))add(p?.sound)
  for(const a of s.stack??[])if(a.content)soundRefs(a.content,out)
  return out
}
// Keep a copy of every sound the scene uses (its own copy first, then a shape's, then the
// library's) and drop copies it no longer uses. Returns the same scene when nothing changes.
export function embedSounds(s:Score,library:(id:string)=>SoundSpec|undefined):Score{
  const refs=soundRefs(s),have=s.userSounds??{}
  const next:Record<string,SoundSpec>={}
  const shapes=(s.stack??[]).map(a=>a.content?.userSounds)
  for(const id of [...refs].sort()){
    const spec=sceneSound(soundRef(id),have,...shapes)??library(id)
    if(spec)next[id]=spec
  }
  const same=Object.keys(next).length===Object.keys(have).length&&Object.entries(next).every(([id,spec])=>have[id]===spec)
  if(same)return s
  const {userSounds:_,...rest}=s
  return Object.keys(next).length?{...rest,userSounds:next}:rest as Score
}
// A scene's copies, checked like everything else a scene stores (library.ts validateScore).
export function validSoundCopies(v:unknown){
  if(!soundPlain(v)||Object.keys(v).length>soundLimit)return false
  try{
    for(const [id,spec] of Object.entries(v)){
      if(!validSoundId(id))return false
      readSound(spec)
    }
  }catch{return false}
  return true
}
