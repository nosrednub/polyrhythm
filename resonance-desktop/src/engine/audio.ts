import {artClock,artLayers,soloShapes,voiceSolo,type ArtLayer} from './art.ts'
import {population,gateCount,copyLead,copiesTogether} from './ensemble.ts'
import {chordWindow,playbackBpm,clearMix,bassPatches,note,chordAt,chordLength,maxVoices,type Layer,type Score,heard,heardBed} from './score.ts'
import {crossings,retraces,cycleBeats,lapBeats,startBeat,rate,type Crossing} from './rhythm.ts'
import {unfoldBed,unfoldBends} from './unfold.ts'
import {swellAt,swellBed,swellLead} from './swell.ts'
import {talkLayer,talkPart,talkReleaseAt} from './voice.ts'
import {penLayer,penPart} from './harmonograph.ts'
import {pieceLayer,piecePart} from './pieces.ts'
import {penPartOf} from './pendulum.ts'
import {InstrumentBank,playNote,hold,playCurve,layerFor,defaultBudgetBytes,renderedInstruments,legacyPartials,legacyWaves,modelOf,type RenderedInstrument,type SoundBase,type SoundModel} from './instruments.ts'
import {isBed,tonesLoudness,type BedSound} from './beds.ts'
import {isSoundRef,missingSoundBase,sceneSound,soundKey,soundModel,type SoundSpec} from './sounds.ts'
import {NightGuard,nightCurve,nightOrder,nightOver,nightPitch,type NightSession,type NightSound,type NightTimer} from './night.ts'
import type {Space} from './headphones.ts'
import type {soften} from './soft.ts'

// Rendered instruments (instruments.ts) play one buffer source per strike instead of oscillators.
// The legacy names (legacyPartials, legacyWaves) keep their oscillator patches, so old scenes sound exactly the same.
const rendered=new Set<string>(renderedInstruments)
export function isRendered(name:string|undefined):name is RenderedInstrument{return !!name&&rendered.has(name)}
// The legacy patch that stands in when a rendered note is not ready (and for drums). A user
// sound made from an original patch falls back to that patch itself.
export const fallbackPatch:Record<SoundBase,string>={'Felt Piano':'Felt','Glass Bell':'Glass',Celesta:'Glass',
  'Wood Marimba':'Marimba',Vibraphone:'Marimba',Kalimba:'Marimba','Soft Pad':'Pad','Singing Bowl':'Pad',Harp:'Felt','Warm Bass':'Sine',
  'Drawbar Organ':'Pad','Low Strings':'Pad','Breath Sub':'Sine','Grand Piano':'Felt',Glass:'Glass',Felt:'Felt',Marimba:'Marimba',Pad:'Pad',Sine:'Sine',Triangle:'Triangle',Square:'Square',Saw:'Saw'}
const legacyOf=(name:string)=>isRendered(name)?fallbackPatch[name]:name
// Loudness trims: the strike gain of a rendered note (peak 0.9) relative to a legacy partial of
// amplitude 1. Measured with `node scripts/mixer.mjs --levels`: an equal-velocity dry strike
// matches the mean RMS of legacy Felt and Glass, averaged over 0-400 ms and 0-1.5 s, MIDI 48-84
// and the three velocity layers (so long-ringing bells and pads are not louder over time).
// The sustained bass family is trimmed to sit about 3 dB under Warm Bass over its first 1.5 s at
// MIDI 33-57, so it holds under a scene without covering it (`--bass`). The original patches as
// designer bases play at their oscillators' own level: the pre-normalisation peak over 0.9 (`--legacy`).
export const trims:Record<SoundBase,number>={'Felt Piano':2.51,'Glass Bell':.93,Celesta:.93,'Wood Marimba':1.68,
  Vibraphone:1.02,Harp:1.51,Kalimba:1.25,'Singing Bowl':.9,'Soft Pad':1.02,'Warm Bass':.98,
  'Drawbar Organ':.4,'Low Strings':.5,'Breath Sub':.44,'Grand Piano':1.65,
  Glass:1.22,Felt:1.23,Marimba:1.3,Pad:1.56,Sine:1.14,Triangle:.52,Square:.57,Saw:.54}
// A user sound (sounds.ts) plays at its base's trim times its own level. The damper the scene's
// Release sets is scaled by the model's tail: 2 for the sustained bass family, a user sound's Tail
// times its base's. Other built-in sounds: their trim, and Release as it is.
// A chord bed's loop, heard in a menu, sits level with the other choices.
export function soundTrim(m:SoundModel){if(isBed(m))return trims['Soft Pad'];const d=modelOf(m);return d.base?trims[d.base]*(d.gain??1):trims[m as RenderedInstrument]}
export function soundTail(m:SoundModel){return modelOf(m).tail??1}
const soundBase=(m:SoundModel)=>m.split('~')[0] as SoundBase
// The rendered model a sound plays, if any: a built-in rendered instrument, or a user sound's
// design from the scene's copies (the main layer's, then a shape's own).
function playable(name:string|undefined,s:Score,master:Score):SoundModel|undefined{
  if(isSoundRef(name)){const spec=sceneSound(name,master.userSounds,s.userSounds);return spec?soundModel(spec):missingSoundBase}
  return isRendered(name)?name:undefined
}
// The Body buffer (Resonance body for rendered sounds) plays at the legacy partials' absolute
// level; this trim matches its measured dry energy to the legacy body oscillators (`--body`).
export const bodyTrim=.84
// Body ignores brightness, so one velocity layer serves every strike.
const bodyLayer=1,bodyVelocity=.7
// The strings that answer a piano note under the pedal, far below it.
const openTrim=.13
const under=(m:SoundModel)=>m==='Body'||m==='Open Strings'
// Budget cost of one buffer voice in oscillator units (a source, gain and share of the panner
// measured 1.2-1.4 oscillators; docs/instruments.md).
export const bufferCost=1.5
// One sounding source of a strike, oscillator or rendered buffer: what the budget, retire(),
// stop() and retime() need to treat both alike. stop() and retime() use the source node itself.
export interface Voice {start:number;cost:number;level(t:number):number;release(t:number,tc:number):void}
interface Part {ratio:number;amp:number;length:number;instrument:string}
// A listener for every strike and chord bed the Mixer schedules, on the audio clock (MIDI out,
// midi.ts). Absent, nothing changes. `notes` false silences the strikes it hears (MIDI only),
// `bed` false the sustained bass and pad. stop() follows a hard stop, cancel() a live edit.
export interface StrikeEvent {midi:number;velocity:number;time:number;duration:number;voice:number;group:number;layer:number;role:string;volume:number}
// level: how loud the bed starts, 0 to 1 (Unfold); absent 1.
export interface BedEvent {bass:number;pad:number[];time:number;duration:number;level?:number}
export interface StrikeTap {notes:boolean;bed:boolean;strike(e:StrikeEvent):void;chord(e:BedEvent):void;stop(now:number):void;cancel(now:number,keepBed:boolean):void}
// The voice group of strike i: a pattern group, a Conversation part, a Harmonograph part, or a band of a voices ladder.
export function strikeGroup(s:Score,i:number){
  const p=s.ensemble
  if(p)return Math.floor(i/(p.notes*p.copies))
  if(s.conversation)return i
  if(s.harmonograph)return penPartOf(i)
  if(s.piece)return i
  let first=0,k=0
  for(const g of s.ladderGroups??[]){if(i<first+g.size)return k;first+=g.size;k++}
  return 0
}
// Everything a strike needs to know before it builds nodes; shared with the pre-warm.
// `ceiling` is Night's pitch ceiling: notes above it drop by octaves.
export function strikePlan(s:Score,i:number,k:number,b=0,harmony=s,art?:ArtLayer,ceiling=Infinity){
  const p=s.ensemble
  const g=p?.groupLayers?.[Math.floor(i/(p.notes*p.copies))]
  // An unset group pan is the automatic spread.
  // A Conversation part plays as its own layer (voice.ts talkLayer).
  // A Harmonograph lane plays as its part's layer (harmonograph.ts penLayer).
  // A piece's lane plays as its part's layer (pieces.ts pieceLayer).
  const l:Layer=s.conversation?talkLayer(s,i):s.harmonograph?penLayer(s,i):s.piece?pieceLayer(s,i):p?{degree:0,volume:64,muted:false,sound:'Inherit',phase:0,...g,pan:g?.pan??Math.max(-100,Math.min(100,Math.round(55*Math.sin(i%p.notes*2.4))+(p.parting?30*copyLead(p,i):0)))}:s.layers[i]
  const voice:string=l.sound==='Inherit'?(l.role==='Drum'?'Sine':s.sound):l.sound
  const hit=note(s,i,k,b,harmony)
  const drum=l.role==='Drum',shaped=Math.min(120,Math.max(12,hit.midi+(art?.transpose??0)))
  const midi=nightPitch(drum?shaped:heard(harmony,shaped,l.role==='Bass'),ceiling)
  const blend=s.overlay&&!drum?(s.blend??30)/100:0
  const body=Math.min(100,s.resonance??0)/100
  // Drums keep the oscillator pitch sweep, whatever the instrument.
  const main=!drum?playable(voice,s,harmony):undefined
  const second=blend?playable(s.overlay,s,harmony):undefined
  return {l,voice,hit,midi,velocity:hit.velocity*(art?.level??100)/100,gate:hit.gate,drum,blend,body,main,second}
}
// The rendered notes (model, key, velocity layer) a strike will ask the bank for.
export function strikeNotes(plan:ReturnType<typeof strikePlan>){
  const {l,main,second,body,midi,hit}=plan
  if(l.muted||!l.volume)return []
  const layer=layerFor(hit.velocity),out:{model:SoundModel;midi:number;layer:number}[]=[]
  if(main)out.push({model:main,midi,layer})
  if(second)out.push({model:second,midi,layer})
  if(main&&body)out.push({model:'Body',midi,layer:bodyLayer})
  if(main&&hit.open&&modelOf(main).damp)out.push({model:'Open Strings',midi,layer:bodyLayer})
  return out
}
// Level of each voice by the voice count: √(7/n) up to 30 voices, as always. Past 30 it falls as
// 1/n (continuous at 30): voices grown past 30 share notes with other groups, so an alignment adds
// up nearly in phase, and √ would let 88 voices land about 5 dB louder than 30 (scripts/mixer.mjs
// --voices). With 1/n an 88-voice alignment is within about 1 dB of a 30-voice one, and a single
// strike about 4.6 dB softer than under √, which a scene that dense never misses.
export function voiceBalance(n:number){
  return n<=30?Math.sqrt(7/n):Math.sqrt(7/30)*30/n
}
// Voices that strike seldom play up to twice as loud, so a slow scene is heard as well as a busy one:
// under two strikes a second in all, each half as many adds 3 dB. Scenes of a few voices are strong already. By score, as trigger() reads it for every strike.
const slowMemo=new WeakMap<Score,number>()
export function slowBalance(s:Score){
  let v=slowMemo.get(s)
  if(v===undefined){
    let a=0
    for(let i=0;i<s.count;i++)if(!s.layers[i].muted)a+=rate(s,i)
    slowMemo.set(s,v=Math.max(1,Math.min(2,1.2/voiceBalance(s.count),Math.sqrt(2/Math.max(.1,a*playbackBpm(s)/60)))))
  }
  return v
}
// The slow beating of a sustained bass patch's oscillators: [harmonic, Hz off, level, pan]. Drawbar
// organ has the faint chorus of the struck Drawbar Organ; Low strings a second desk, spread wider.
const bassBeats:Partial<Record<keyof typeof bassPatches,[number,number,number,number][]>>={
  'Bowed bass':[[2,.37,.046,-.28],[3,-.24,.036,.28]],
  'Drawbar organ':[[2,.31,.018,-.2],[4,-.23,.008,.2]],
  'Low strings':[[2,.29,.04,-.32],[3,-.21,.03,.32],[4,.17,.018,-.16]]
}
// Loops have one velocity layer; seconds a loop takes to rise over the oscillators
// standing in for it, which fall more slowly so the level holds.
const bedLayer=1,bedJoin=1
const bedHz=(midi:number)=>440*2**((midi-69)/12)
// The loops (beds.ts) the chord bed at beat b plays: every pad note, and the bass when it has one.
export function bedLoops(s:Score,b:number):{model:BedSound;midi:number}[]{
  const chord=heardBed(s,chordAt(s,b))
  return [...isBed(s.padSound)?chord.pad.map(midi=>({model:s.padSound!,midi})):[],...isBed(s.bassSound)?[{model:s.bassSound,midi:chord.bass}]:[]]
}
export class Mixer {
  ctx=new AudioContext()
  // Set while this context is slower to start than Player.startWait; another Play replaces it.
  slow=false
  bus=this.ctx.createGain()
  notes=this.ctx.createGain()
  ambience=this.ctx.createGain()
  duck=this.ctx.createGain()
  effects=this.ctx.createGain()
  air=this.ctx.createGain()
  airSource?:AudioBufferSourceNode
  lastDuck=-Infinity
  master=this.ctx.createGain()
  wet=this.ctx.createGain()
  bass=this.ctx.createGain()
  pad=this.ctx.createGain()
  feedback=this.ctx.createGain()
  delay=this.ctx.createDelay(2)
  filter=this.ctx.createBiquadFilter()
  echo=this.ctx.createGain()
  // Each strike's sources (oscillators and rendered buffers) by its panner.
  strikes=new Map<StereoPannerNode,AudioScheduledSourceNode[]>()
  voices=new Map<AudioScheduledSourceNode,GainNode>()
  // Level, cost and release of every strike source, so the polyphony budget can retire
  // whichever strike is quietest right now, whatever it is made of.
  sources=new Map<AudioScheduledSourceNode,Voice>()
  // Polyphony budget in oscillators (strikes x partials), estimated from the device and
  // adapted to how well it keeps up: lowered quickly on strain, raised slowly when healthy.
  device=detectDevice(this.ctx.sampleRate)
  budget=devicePolyphony(this.device)
  minBudget=polyphonyFloor
  maxBudget=Math.max(this.budget,polyphonyCeiling(this.device))
  // Rendered notes, cached within the device's memory budget. Phones never render at strike
  // time (a miss plays the nearest cached note or the legacy patch) and keep every 2nd key.
  bank=new InstrumentBank(this.ctx,{budgetBytes:defaultBudgetBytes(this.device),syncRender:!this.device.mobile,stride:this.device.mobile?2:1})
  // Rendered strikes played, and how many fell back to oscillators because a note was not ready.
  renderedStats={strikes:0,fallbacks:0}
  strained=false
  health={lastPulse:-Infinity,lastStrain:-Infinity,lastDrop:-Infinity,lastRaise:-Infinity,late:0,fallbacks:0}
  // Hard stops (pause, seek, scene change) fade these before voices stop. Notes and the
  // ambience pass through separate gates so the resonators hear only the notes, as before.
  transport=this.ctx.createGain()
  transportBed=this.ctx.createGain()
  silent=0
  reopened=0
  // Unity except around switching the Resonance shaper on or off, which the 2x
  // oversampler cannot do mid-stream without a click.
  shaperGate=this.ctx.createGain()
  shaper?:{at:number;r:number;timer?:ReturnType<typeof setTimeout>;tries:number}
  shaperOpen=0
  // Duck between the echo delay and its feedback and return, so a new echo time
  // jumps silently rather than sliding the pitch of the tail.
  echoGate=this.ctx.createGain()
  echoTime=.375
  root=NaN
  retuned=-Infinity
  live=false
  // Start time of every voice, and which voices form the sustained bass and pad,
  // so a live edit can keep what is already sounding instead of cutting it.
  starts=new Map<AudioScheduledSourceNode,number>()
  bed=new Set<AudioScheduledSourceNode>()
  // Parts of the bed playing oscillators until their loops are rendered (sustain, joinLoops), and
  // how many parts have started as loops and as stand-ins.
  bedWaits:{ready():boolean;join(now:number):void}[]=[]
  bedStats={loops:0,fallbacks:0}
  output=this.ctx.createDynamicsCompressor()
  // The listener's Master volume, last (outLevel): the sound and its loudest point are
  // the same at every setting, and 100 is as loud as the app gets.
  makeup=this.ctx.createGain()
  // A static safety ceiling after the limiter: identity below 0.9, a soft shoulder
  // above, so a large coincidence can never exceed full scale.
  ceiling=this.ctx.createWaveShaper()
  // Resonance (opt-in): soft saturation before the limiter, a bank of tuned
  // sympathetic resonators and a low bloom when many notes land together.
  // With resonance absent the shaper curve is null, which passes audio unchanged.
  warmth=this.ctx.createWaveShaper()
  resonators?:{send:GainNode;out:GainNode;lines:{delay:DelayNode;loop:GainNode;midi:number}[]}
  resonance=0
  onset={t:-1,count:0,bloomed:false}
  // Night (night.ts): the gentle-sound profile every strike follows while it is set, the
  // coincidence guard, and the night chain (timer fade and master low-pass) between master and
  // shaperGate. The chain exists only while Night is on or fading out: without it the graph is
  // exactly the original one.
  night?:NightSound
  guard=new NightGuard()
  nightChain?:{fade:GainNode;dry:GainNode;wet:GainNode;filter:BiquadFilterNode;timer?:AudioScheduledSourceNode;on?:boolean;unwire?:ReturnType<typeof setTimeout>;until:number}
  // Space & depth (opt-in, Mix; see depth()). Chorus and Reflections listen to the notes, as the
  // resonators do, and return through Effects; Shimmer sends quiet partials at 2x and 3x of each
  // strike to the reverb alone. Each is built the first time its level is above 0: absent or 0,
  // the graph is exactly the original one. Once built, 0 closes its send.
  room?:ConvolverNode
  chorusFx?:{send:GainNode;lfos:OscillatorNode[];rate:number}
  reflectFx?:{send:GainNode;gate:GainNode;taps:DelayNode[];size:number}
  shimmerFx?:{send:GainNode;gate:GainNode}
  // Effects send per shape (ArtLayer.send, Mix with a shape picked). A shape's notes split into the
  // notes bus (heard dry and through the effects, as every note is), a dry bus that skips the
  // effects and a wet bus that feeds only the echo and reverb. Built the first time a shape sends
  // other than 100 %: until then the graph is exactly the original one.
  sendFx?:{dry:GainNode;dryGate:GainNode;wet:GainNode;wetGate:GainNode;shapes:Map<number,{input:GainNode;main:GainNode;dry:GainNode;wet:GainNode;send:number}>}
  // The scene's Shimmer (0-1), from mix(): shape layers keep their own scores, so strikes read it here.
  shimmer=0
  // Tuning (Music): the A above middle C over 440, from mix(), kept by the bank so rendered notes
  // follow it too. Frequencies and playback rates move, never which note is rendered, so levels hold.
  hz(midi:number){return bedHz(midi)*this.bank.tune}
  // Chord swell (swell()): its bass note, through a soft saturation, and the chord above it, at the
  // levels of Bass root and Chord pad. Past the ducking, so the notes that land with a change leave it whole.
  swellFx?:{drive:WaveShaperNode;low:GainNode;high:GainNode}
  // MIDI out (StrikeTap), and notes played by hand on a MIDI keyboard (hand()).
  tap?:StrikeTap
  hands=new Set<{stop(t:number):void}>()
  constructor(){
    const a=this.ctx, limiter=this.output, room=a.createConvolver()
    limiter.threshold.value=-17
    limiter.ratio.value=6
    limiter.attack.value=.003
    limiter.release.value=.25
    // A null curve is bit-exact even with 2x oversampling (measured), so the oversampler
    // is set once here rather than switched mid-stream.
    this.warmth.curve=null
    this.warmth.oversample='2x'
    this.ceiling.curve=ceilingCurve()
    this.makeup.gain.value=0
    // Peaks the limiter's soft knee lets through (a whole scene landing at once) are held here.
    const guard=a.createDynamicsCompressor()
    guard.threshold.value=-6
    guard.knee.value=0
    guard.ratio.value=20
    guard.attack.value=.001
    guard.release.value=.12
    this.ceiling.oversample='none'
    this.bus.connect(this.master).connect(this.shaperGate).connect(this.warmth).connect(limiter).connect(guard).connect(this.ceiling).connect(this.makeup).connect(a.destination)
    this.notes.connect(this.transport).connect(this.bus)
    // Chrome stops processing a node once every input has ended and skips the gain events that
    // pass meanwhile: after a hard stop the notes gate missed its reopen and stayed shut whenever
    // the next scene's first strike was further off than the look-ahead (Many Voices to Sixfold).
    // A silent source keeps the gate running.
    if(typeof a.createConstantSource==='function'){
      const keep=a.createConstantSource()
      keep.offset.value=0
      keep.connect(this.transport)
      keep.start()
    }
    this.transportBed.connect(this.bus)
    this.bass.connect(this.ambience)
    this.pad.connect(this.ambience)
    this.air.gain.value=0
    this.air.connect(this.ambience)
    this.ambience.connect(this.duck).connect(this.transportBed)
    this.effects.connect(this.master)
    this.notes.gain.value=this.ambience.gain.value=this.effects.gain.value=0
    const ir=a.createBuffer(2,a.sampleRate*7,a.sampleRate)
    let noise=4719
    for(let i=0;i<2;i++){
      const data=ir.getChannelData(i)
      for(let j=0;j<data.length;j++){
        noise=(Math.imul(noise,1664525)+1013904223)>>>0
        data[j]=(noise/2147483648-1)*(1-j/data.length)**2.4
      }
    }
    room.buffer=ir
    this.room=room
    this.filter.type='lowpass'
    this.bus.connect(this.filter).connect(room).connect(this.wet).connect(this.effects)
    const delay=this.delay, feedback=this.feedback
    delay.delayTime.value=.375
    feedback.gain.value=.34
    this.filter.connect(delay).connect(this.echoGate).connect(this.echo).connect(this.effects)
    this.echoGate.connect(feedback).connect(delay)
    this.echo.connect(room)
    this.master.gain.value=0
    // Where the browser reports audio-thread load (experimental in Chrome), treat
    // underruns or a near-full render quantum as strain.
    const capacity=(a as {renderCapacity?:EventTarget&{start?:(o:{updateInterval:number})=>void}}).renderCapacity
    if(capacity?.start){
      capacity.addEventListener('update',e=>{
        const u=e as Event&{peakLoad?:number;underrunRatio?:number}
        if((u.underrunRatio??0)>0||(u.peakLoad??0)>.95)this.adapt(true,a.currentTime)
      })
      capacity.start({updateInterval:1})
    }
  }
  breeze(level:number){
    const a=this.ctx
    if(level&&!this.airSource){
      const source=this.airSource=a.createBufferSource()
      const buffer=a.createBuffer(2,12*a.sampleRate,a.sampleRate)
      let seed=2187
      for(let ch=0;ch<2;ch++){
        const data=buffer.getChannelData(ch)
        // Render past the end and crossfade that overrun into the start (equal power,
        // since the noise is uncorrelated), so the loop point has no gap or step.
        const n=data.length,fade=Math.min(n>>1,Math.round(.08*a.sampleRate)),raw=new Float32Array(n+fade)
        let low=0,high=0
        for(let j=0;j<raw.length;j++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0
          low+=.12*(seed/2147483648-1-low)
          high+=.016*(low-high)
          const u=j/n
          raw[j]=(low-high)*(.64+.24*Math.sin(4*Math.PI*u+ch)+.12*Math.sin(6*Math.PI*u))
        }
        for(let j=0;j<n;j++){
          const w=j<fade?j/fade*Math.PI/2:Math.PI/2
          data[j]=j<fade?raw[j]*Math.sin(w)+raw[n+j]*Math.cos(w):raw[j]
        }
      }
      source.buffer=buffer
      source.loop=true
      source.connect(this.air)
      source.start()
    }
    this.air.gain.setTargetAtTime(level*.002,a.currentTime,.08)
  }
  volume=-1
  mix(s:Score,muted:boolean){
    const t=this.ctx.currentTime
    this.bank.tune=(s.tuning??440)/440
    this.notesLevel=(s.notesLevel??clearMix.notesLevel)/100
    this.notes.gain.setTargetAtTime(this.notesLevel,t,.012)
    if(this.sendFx)for(const g of [this.sendFx.dry,this.sendFx.wet])g.gain.setTargetAtTime(this.notesLevel,t,.012)
    this.ambience.gain.setTargetAtTime((s.ambienceLevel??clearMix.ambienceLevel)/100,t,.025)
    this.effects.gain.setTargetAtTime((s.effectsLevel??clearMix.effectsLevel)/100,t,.025)
    if(s.duckDepth===0||s.notesLevel===0)this.resetDuck(t)
    const bed=s.progression?.length&&s.ensemble?.texture!=='Notes only'&&!artLayers(s).some(a=>(!a.content||!a.mute&&a.level)&&voiceSolo(a.content??s))
    this.bass.gain.setTargetAtTime(bed?(s.bass??55)/100:0,t,.08)
    this.pad.gain.setTargetAtTime(bed?(s.pad??48)/100:0,t,.08)
    if(s.chordSwell&&!this.swellFx){
      const a=this.ctx,drive=a.createWaveShaper(),low=a.createGain(),high=a.createGain()
      drive.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(2.5*(i/512-1))/1.6)
      low.gain.value=high.gain.value=0
      drive.connect(low).connect(this.transportBed)
      high.connect(this.transportBed)
      this.swellFx={drive,low,high}
    }
    // The swell follows its two levels and Ambience, but less and less as they near 100, so it never booms.
    if(this.swellFx)for(const [g,level] of [[this.swellFx.low,s.bass??55],[this.swellFx.high,s.pad??48]] as const){
      const x=bed?level/100*(s.ambienceLevel??clearMix.ambienceLevel)/100:0
      g.gain.setTargetAtTime(x/(.3+2.7*x),t,.08)
    }
    this.feedback.gain.setTargetAtTime((s.feedback??34)/100,t,.1)
    this.echo.gain.setTargetAtTime(s.delay*.005,t,.035)
    this.retimeEcho((s.echoTime??375)/1000,t)
    this.filter.frequency.setTargetAtTime(s.tone??5500,t,.06)
    this.master.gain.setTargetAtTime(muted?0:drive,t,.018)
    if(this.volume!==s.volume){this.volume=s.volume;this.makeup.gain.setTargetAtTime(outLevel(s.volume),t,.018)}
    this.resonate(s,t)
    this.wet.gain.setTargetAtTime(s.space*.008,t,.035)
    this.depth(s,t)
    this.live=true
  }
  // Chorus, Reflections and Shimmer (Mix, Space & depth). Levels move the sends with
  // setTargetAtTime, so the delay lines only ever see a faded signal: no step, even when built
  // mid-note. Nothing is built until a level is above 0.
  depth(s:Score,t:number){
    const a=this.ctx,unit=(v:number|undefined)=>Math.max(0,Math.min(100,v??0))/100
    const chorus=unit(s.chorus),reflect=unit(s.reflections),shimmer=unit(s.shimmer)
    const notes=(s.notesLevel??clearMix.notesLevel)/100,rate=Math.max(.05,Math.min(1,s.chorusRate??.25))
    this.shimmer=shimmer
    if(chorus&&!this.chorusFx){
      // Three slow, detuned doublings (8-25 ms), panned apart: width without a pitch wobble.
      const send=a.createGain(),out=a.createGain(),lfos:OscillatorNode[]=[]
      send.gain.value=0
      this.transport.connect(send)
      out.connect(this.effects)
      for(const [base,swing,speed,pan] of chorusLines){
        const delay=a.createDelay(.05),lfo=a.createOscillator(),depth=a.createGain(),stereo=a.createStereoPanner()
        lfo.frequency.value=rate*speed
        delay.delayTime.value=base
        depth.gain.value=swing
        stereo.pan.value=pan
        lfo.connect(depth).connect(delay.delayTime)
        send.connect(delay).connect(stereo).connect(out)
        lfo.start()
        lfos.push(lfo)
      }
      this.chorusFx={send,lfos,rate}
    }
    const c=this.chorusFx
    if(c){
      c.send.gain.setTargetAtTime(chorus*.8,t,.05)
      if(rate!==c.rate){
        c.rate=rate
        // A new LFO rate keeps its phase, so it glides without a click.
        c.lfos.forEach((o,i)=>o.frequency.setTargetAtTime(rate*chorusLines[i][2],t,.2))
      }
    }
    if(reflect&&!this.reflectFx){
      // Early reflections: eight decaying taps between 7 and 67 ms (at room size 100%),
      // alternately left and right, darkened a little, before the long reverb.
      const send=a.createGain(),dark=a.createBiquadFilter(),gate=a.createGain(),sides=[a.createStereoPanner(),a.createStereoPanner()]
      send.gain.value=0
      dark.type='lowpass';dark.frequency.value=4800;dark.Q.value=-3
      sides[0].pan.value=-.6;sides[1].pan.value=.6
      this.transport.connect(send).connect(dark)
      for(const side of sides)side.connect(gate)
      gate.connect(this.effects)
      const taps=reflectionTaps.map(([,level],i)=>{
        const delay=a.createDelay(.2),g=a.createGain()
        g.gain.value=level
        dark.connect(delay).connect(g).connect(sides[i%2])
        return delay
      })
      this.reflectFx={send,gate,taps,size:NaN}
    }
    const r=this.reflectFx
    if(r){
      r.send.gain.setTargetAtTime(reflect*.9,t,.05)
      const size=Math.max(50,Math.min(150,s.roomSize??100))/100
      if(size!==r.size){
        const first=Number.isNaN(r.size)
        r.size=size
        if(first||!this.live)r.taps.forEach((d,i)=>{d.delayTime.value=reflectionTaps[i][0]*size})
        else{
          // As an echo time change: dip the taps, jump while silent, bring them back.
          const gate=r.gate.gain
          hold(gate,t)
          gate.setTargetAtTime(0,t,.01)
          r.taps.forEach((d,i)=>{d.delayTime.cancelScheduledValues(t);d.delayTime.setValueAtTime(reflectionTaps[i][0]*size,t+.05)})
          gate.setTargetAtTime(1,t+.055,.02)
        }
      }
    }
    if(shimmer&&!this.shimmerFx&&this.room){
      // The partials (halo()) gather here and enter the reverb alone; the gate fades with a hard
      // stop like the transport gates. A silent source keeps it running (see the notes gate).
      const send=a.createGain(),gate=a.createGain()
      send.gain.value=0
      send.connect(gate).connect(this.room)
      if(typeof a.createConstantSource==='function'){
        const keep=a.createConstantSource()
        keep.offset.value=0
        keep.connect(send)
        keep.start()
      }
      this.shimmerFx={send,gate}
    }
    // Follows the notes level, so silent notes leave no halo. At 100 the octave sits about 5 dB
    // under the note's fundamental in the whole mix (studio.browser.mjs). Night halves it (nightScene.ts).
    this.shimmerFx?.send.gain.setTargetAtTime(shimmer*.8*notes,t,.05)
  }
  // Shimmer for one strike: partials an octave and a twelfth up (the note's own 2nd and 3rd
  // harmonics, so always in tune), rising slowly and ringing into the reverb. A strike of its
  // own in the budget, so retire() takes this quiet halo first; skipped rather than retiring a
  // note when the budget is full, and while the device is strained.
  halo(s:Score,l:Layer,midi:number,t:number,level:number,attackMs:number,gate:number,load:number){
    const fx=this.shimmerFx,a=this.ctx
    if(!fx||!this.shimmer||this.strained)return
    const f=this.hz(midi),v=.0016*l.volume*level
    const parts=haloPartials.filter(([ratio,amp])=>f*ratio<Math.min(9000,a.sampleRate*.44)&&v*amp>2e-5)
    if(!parts.length||load+parts.length>this.budget)return
    const pan=a.createStereoPanner(),group:AudioScheduledSourceNode[]=[]
    pan.pan.value=l.pan/100
    pan.connect(fx.send)
    this.strikes.set(pan,group)
    let active=0
    const peak=t+.3+attackMs/1000,end=peak+Math.max(.8,Math.min(8,s.release/1000*gate))
    for(const [ratio,amp] of parts){
      const o=a.createOscillator(),g=a.createGain(),peakLevel=v*amp
      o.frequency.value=f*ratio
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(peakLevel,peak)
      g.gain.exponentialRampToValueAtTime(.00001,end)
      o.connect(g).connect(pan)
      group.push(o)
      active++
      this.voices.set(o,g)
      this.starts.set(o,t)
      const envelope:[number,number,number,number]=[t,peak,peakLevel,end]
      this.sources.set(o,{start:t,cost:1,level:now=>envelopeLevel(envelope,now),release:(now,tc)=>release(o,g,now,tc,t)})
      o.onended=()=>{
        this.voices.delete(o);this.starts.delete(o);this.sources.delete(o)
        const i=group.indexOf(o)
        if(i>=0)group.splice(i,1)
        o.disconnect();g.disconnect()
        if(!--active){pan.disconnect();this.strikes.delete(pan)}
      }
      o.start(t);o.stop(end+.03)
    }
  }
  // A new echo time: duck the delay output (return and feedback), jump the delay while
  // silent, then bring it back. Repeated calls during a drag coalesce into one dip.
  retimeEcho(time:number,t:number){
    if(time===this.echoTime)return
    this.echoTime=time
    const delay=this.delay.delayTime
    if(!this.live){delay.value=time;return}
    const gate=this.echoGate.gain
    hold(gate,t)
    gate.setTargetAtTime(0,t,.01)
    delay.cancelScheduledValues(t)
    delay.setValueAtTime(time,t+.05)
    gate.setTargetAtTime(1,t+.055,.02)
  }
  sustain(s:Score,b:number,t:number,duration:number){
    const chord=heardBed(s,chordAt(s,b))
    const ring=s.ensemble?.texture==='Resonate'
    if(ring){
      const age=(b-chord.start)*60/playbackBpm(s)
      if(age>.15)return
      duration=Math.min(duration,9)
    }
    // Entering a chord part-way (resume, live edit) fades in quickly rather than over the
    // chord's full crossfade, so the bed doesn't drop out for seconds.
    const late=(b-chord.start)*60/playbackBpm(s)>.2
    if(this.tap){
      this.tap.chord({bass:chord.bass,pad:chord.pad,time:t,duration,...s.unfold?{level:unfoldBed(s,b)}:{}})
      if(!this.tap.bed)return
    }
    const fade=ring?Math.min(.06,duration/3):Math.min(late?.35:2.8,chordLength(s)*30/playbackBpm(s))
    const a=this.ctx,whole={from:t,length:duration,rise:fade}
    // Unfold and Chord swell: the level at a time, and the times its straight rises and falls bend during the chord.
    const pace=playbackBpm(s)/60,sunk=s.chordSwell?swellBed(s,b).sunk:Infinity
    const at=(x:number)=>{const beat=b+Math.min(x-t,duration-1e-3)*pace;return (s.unfold?unfoldBed(s,beat):1)*(s.chordSwell?swellBed(s,beat).level:1)}
    const bends=[...s.unfold?unfoldBends(s,b,b+duration*pace):[],...sunk<b+duration*pace?[sunk]:[]].sort((x,y)=>x-y).map(x=>t+(x-b)/pace)
    // One source of the bed under its envelope, straight to the bus or through a panner.
    const play=(source:OscillatorNode|AudioBufferSourceNode,gain:number,target:GainNode,pan:number|undefined,{from,length,rise}=whole)=>{
      const env=a.createGain(),stereo=pan===undefined?undefined:a.createStereoPanner(),end=from+length
      env.gain.setValueAtTime(0,from)
      const up=from+Math.min(rise,length)
      env.gain.linearRampToValueAtTime(gain*at(up),up)
      if(!ring)for(const x of bends)if(x>up&&x<end)env.gain.linearRampToValueAtTime(gain*at(x),x)
      if(ring)env.gain.exponentialRampToValueAtTime(.00001,end)
      else if(Number.isFinite(length))env.gain.linearRampToValueAtTime(gain*at(end),end)
      if(Number.isFinite(length))env.gain.linearRampToValueAtTime(0,end+fade)
      source.connect(env)
      if(stereo){stereo.pan.value=pan!;env.connect(stereo).connect(target)}
      else env.connect(target)
      this.voices.set(source,env)
      this.starts.set(source,from)
      this.bed.add(source)
      source.onended=()=>{this.voices.delete(source);this.starts.delete(source);this.bed.delete(source);source.disconnect();env.disconnect();stereo?.disconnect()}
      // A loop's place follows the audio clock: a note held into the next chord crossfades with
      // itself in phase, at a steady level.
      const loop=source as AudioBufferSourceNode
      if(loop.buffer)loop.start(from,from*loop.playbackRate.value%loop.buffer.duration)
      else source.start(from)
      if(Number.isFinite(length))source.stop(end+fade+.02)
      return source
    }
    // One part of the bed: its rendered loops when it has a bed sound and all are cached, else its
    // oscillators, given as [frequency, level, pan]. Loops not ready are asked for, and take over
    // during the chord (joinLoops). A loop is as loud (A-weighted) as `steady`, the oscillators of
    // one note, would be, matched at the pitch it was rendered at.
    const part=(sound:string|undefined,midis:number[],target:GainNode,steady:(f:number)=>[number,number][],tones:[number,number,number][])=>{
      const oscillators=()=>tones.map(([freq,gain,pan])=>{
        const osc=a.createOscillator()
        osc.frequency.value=freq
        return play(osc,gain,target,pan)
      })
      if(!isBed(sound)){oscillators();return}
      const bank=this.bank,anchors=midis.map(m=>bank.anchor(m)),ready=()=>anchors.every(m=>bank.cache.has(bank.key(sound,m,bedLayer)))
      const loops=(span=whole)=>{
        this.bedStats.loops++
        midis.forEach((midi,j)=>{
          const {buffer,note}=bank.get(sound,anchors[j],bedLayer)!,source=a.createBufferSource()
          source.buffer=buffer
          source.loop=true
          source.playbackRate.value=2**((midi-anchors[j])/12)*note.tune!*bank.tune
          play(source,tonesLoudness(steady(bedHz(anchors[j])))/note.rms,target,undefined,span)
        })
      }
      if(ready()){loops();return}
      this.bedStats.fallbacks++
      for(const m of anchors)bank.request(sound,m,bedLayer)
      const standIns=oscillators()
      if(!ring)this.bedWaits.push({ready,join:now=>{
        const from=Math.max(now,t),length=t+duration-from
        if(length<2*bedJoin)return
        for(const v of standIns){const g=this.voices.get(v);if(g)release(v,g,now,bedJoin*.9,t)}
        loops({from,length,rise:bedJoin})
      }})
    }
    // A part of the last chord still waiting keeps its oscillators to the end.
    this.bedWaits=[]
    const f0=this.hz(chord.bass),patch=s.bassSound??'Pure sine'
    const harmonics=(f:number)=>bassPatches[patch].flatMap((level,i):[number,number][]=>level?[[f*(i+1),level]]:[])
    // Gentle beating in the upper harmonics leaves the lowest pitch centered.
    part(patch,[chord.bass],this.bass,harmonics,[...harmonics(f0).map(([f,level]):[number,number,number]=>[f,level,0]),
      ...(bassBeats[patch]??[]).map(([k,off,level,pan]):[number,number,number]=>[f0*k+off,level,pan])])
    const padLevel=Math.min(1,Math.sqrt(4/chord.pad.length)),pair=[.053*padLevel,.039*padLevel]
    part(s.padSound,chord.pad,this.pad,f=>[[f,pair[0]],[f,pair[1]]],chord.pad.flatMap((m,j):[number,number,number][]=>
      [[this.hz(m),pair[0],j%2?.52:-.52],[this.hz(m)+.11+j*.037,pair[1],j%2?-.6:.6]]))
  }
  // Chord swell: the change at beat b, sounding at t. The new chord rises into it where the change is
  // known in time (notes that would rub against the old chord wait), a deep note lands on it, and a
  // few chord tones open high above. Everything is one of the bed's voices, so a hard stop, an edit
  // and a kept bed treat it alike, and everything has faded by the swell's end.
  swell(s:Score,b:number,t:number){
    const w=swellAt(s,b),fx=this.swellFx,a=this.ctx,night=this.night
    if(!w||!fx||this.tap&&!this.tap.bed)return
    const {chord,old,fade}=w,deep=s.chordSwell==='Deep',now=a.currentTime
    const level=w.size*(s.unfold?unfoldBed(s,b):1)*(night?.3:1),lead=Math.min(w.lead,t-now),floor=(night?.attack??0)/1000
    const voice=(type:OscillatorType,f:number,gain:number,to:AudioNode,from:number,top:number,end:number,side=0)=>{
      const o=a.createOscillator(),env=a.createGain(),pan=a.createStereoPanner(),g=env.gain
      o.type=type;o.frequency.value=f
      g.setValueAtTime(0,from)
      if(from<t-.1){g.linearRampToValueAtTime(.12*gain,from+.6*(t-from));g.linearRampToValueAtTime(.5*gain,t)}
      g.linearRampToValueAtTime(gain,top)
      g.exponentialRampToValueAtTime(.03*gain,end-.6)
      g.linearRampToValueAtTime(0,end)
      pan.pan.value=side
      o.connect(env).connect(pan).connect(to)
      this.voices.set(o,env);this.starts.set(o,from);this.bed.add(o)
      o.onended=()=>{this.voices.delete(o);this.starts.delete(o);this.bed.delete(o);o.disconnect();env.disconnect();pan.disconnect()}
      o.start(from);o.stop(end+.02)
    }
    // The deep note keeps between E1 and E flat 2. The saturation gives it the upper partials small speakers can play.
    const deepNote=this.hz(28+((chord.bass-28)%12+12)%12),hit=(deep?.4:.25)*level,top=t+Math.max(floor,deep?.03:.06)
    swellPartials.forEach(([ratio,amp,length])=>voice('sine',deepNote*ratio,hit*amp,fx.drive,t,top,t+fade*length))
    // The chord: a pair of soft saws a note, through a filter that opens with the swell and closes behind it.
    const warm=a.createBiquadFilter(),bright=night?900:deep?2200:1500,rubs=(m:number)=>[old.bass,...old.pad].some(o=>[1,11].includes(Math.abs(m-o)%12))
    warm.type='lowpass';warm.Q.value=-3
    warm.frequency.setValueAtTime(300,t-lead)
    warm.frequency.exponentialRampToValueAtTime(bright,t+.8)
    warm.frequency.exponentialRampToValueAtTime(300,t+fade)
    warm.connect(fx.high)
    const tones=chord.pad.slice(0,6),each=(deep?.2:.13)*level*Math.sqrt(4/tones.length)
    for(const m of tones)for(const side of [-.5,.5])voice('sawtooth',this.hz(m+side*.08),each,warm,rubs(m)?t:t-lead,t+.8,t+fade,side)
    // The shimmer: up to four chord tones from C6 up, one after another, none a semitone apart.
    if(!this.strained)[...new Set(chord.pad.map(m=>84+m%12))].sort((x,y)=>x-y).filter((m,j,all)=>!j||m-all[j-1]>1).slice(0,4).forEach((m,j)=>{
      const from=t+.15+.14*j
      voice('sine',this.hz(nightPitch(m,night?.ceiling)),(deep?.05:.035)*level*(night?.5:1),fx.high,from,from+.5,t+Math.max(1.6+.14*j,.8*fade))
    })
  }
  // Loops that have finished rendering take over from their stand-ins, once per scheduler tick.
  joinLoops(now=this.ctx.currentTime){
    if(!this.bedWaits.length)return
    this.bedWaits=this.bedWaits.filter(w=>{if(!w.ready())return true;w.join(now);return false})
  }
  resonate(s:Score,t:number){
    const r=Math.max(0,Math.min(100,s.resonance??0))/100,a=this.ctx,limiter=this.output
    // Idempotent: mix() runs on every edit, and only a changed amount or key does anything.
    const tonic=((s.root+(s.transpose??0))%12+12)%12+12*Math.log2(this.bank.tune),retune=!!this.resonators&&tonic!==this.root
    if(r===this.resonance&&!retune)return
    const changed=r!==this.resonance
    this.resonance=r
    if(changed){
      // At r=0 these are the original limiter settings and an unmodified signal.
      const settings:[AudioParam,number][]=[[limiter.threshold,-17+4*r],[limiter.ratio,6-3*r],[limiter.attack,.003+.022*r],[limiter.release,.25+.35*r]]
      for(const [param,value] of settings){
        if(this.live)param.setTargetAtTime(value,t,.017)
        else param.value=value
      }
      if(!this.live)this.shape(r)
      else if(this.shaper)this.shaper.r=r
      else if(!r===!this.warmth.curve)this.shape(r)
      else{
        // Switching the curve on or off restarts the oversampler. Dip the whole mix
        // for a moment, swap while silent, then bring it back (see flushShaper).
        const gate=this.shaperGate.gain
        if(t>=this.shaperOpen){gate.cancelScheduledValues(t);playCurve(gate,fadeCurve,t,.025)}
        else{hold(gate,t);gate.setTargetAtTime(0,t,.004)}
        this.shaper={at:t+.028,r,tries:0}
        this.flushShaper()
      }
    }
    if(!r&&!this.resonators)return
    if(!this.resonators){
      const send=a.createGain(),out=a.createGain(),band=a.createBiquadFilter()
      band.type='lowpass';band.frequency.value=900
      send.gain.value=0
      this.transport.connect(send).connect(band)
      out.connect(this.bus)
      // Low strings that ring in sympathy: root and fifth in two low octaves.
      const lines=[0,7,12,19].map(interval=>{
        const delay=a.createDelay(.1),damp=a.createBiquadFilter(),loop=a.createGain()
        damp.type='lowpass';damp.frequency.value=1400
        // Negative Q (dB) removes the filter's resonant peak, so loop gain stays below 1.
        damp.Q.value=-12
        loop.gain.value=.97
        band.connect(delay)
        delay.connect(damp).connect(loop).connect(delay)
        delay.connect(out)
        return {delay,loop,midi:36+interval}
      })
      this.resonators={send,out,lines}
      this.root=NaN
    }
    const {send,out,lines}=this.resonators
    const loop=.965+.02*r
    send.gain.setTargetAtTime(.32*r,t,.05)
    if(tonic!==this.root){
      // A new key: silence the strings (output and feedback) so their tails don't slide,
      // jump to the new tuning while silent, then let them ring again.
      const first=Number.isNaN(this.root)
      this.root=tonic
      const at=first?t:t+.04
      if(!first){
        for(const param of [out.gain,...lines.map(l=>l.loop.gain)]){hold(param,t);param.setTargetAtTime(0,t,.015)}
        this.retuned=at+.005
      }
      for(const line of lines){
        let f=440*2**((line.midi+tonic-69)/12)
        // A feedback delay cannot be shorter than one 128-sample render quantum.
        while(1/f<129/a.sampleRate)f/=2
        line.delay.delayTime.cancelScheduledValues(t)
        line.delay.delayTime.setValueAtTime(1/f,at)
      }
    }
    // Don't cut short a retune dip that is still under way.
    const from=Math.max(t,this.retuned)
    out.gain.setTargetAtTime(.55,from,.03)
    // Up to about seven seconds of ring on the lowest string; always below unity.
    for(const line of lines)line.loop.gain.setTargetAtTime(loop,from,.05)
  }
  shape(r:number){
    if(!r){this.warmth.curve=null;return}
    // Unity gain below the knee; above it, a tanh shoulder that approaches
    // full scale, so loud coincidences round off without a lowered ceiling.
    const curve=new Float32Array(2049),knee=1-.5*r
    for(let i=0;i<curve.length;i++){
      const x=i/1024-1,m=Math.abs(x)
      curve[i]=m<=knee?x:Math.sign(x)*(knee+(1-knee)*Math.tanh((m-knee)/(1-knee)))
    }
    this.warmth.curve=curve
  }
  // Swap the shaper once the dip has reached silence. Called from every scheduler tick,
  // with a timer as a fallback while stopped; both check the audio clock, not wall time.
  flushShaper(){
    const p=this.shaper
    if(!p)return
    clearTimeout(p.timer)
    const now=this.ctx.currentTime
    if(now<p.at&&p.tries++<40){
      p.timer=setTimeout(()=>this.flushShaper(),Math.max(5,(p.at-now)*1000+5))
      ;(p.timer as {unref?:()=>void}).unref?.()
      return
    }
    this.shaper=undefined
    this.shape(p.r)
    const gate=this.shaperGate.gain,at=Math.max(now,p.at)
    gate.cancelScheduledValues(at)
    gate.setValueAtTime(0,at)
    playCurve(gate,riseCurve,at+.001,.025)
    this.shaperOpen=at+.026
  }
  bloom(s:Score,t:number,share:number){
    const a=this.ctx,r=this.resonance
    const base=this.hz(38+((s.root+(s.transpose??0))%12+12)%12)
    for(const [ratio,level,pan] of [[1,1,0],[1.5,.42,-.35],[2,.5,.35],[2.003,.3,-.5]]){
      const o=a.createOscillator(),g=a.createGain(),p=a.createStereoPanner()
      o.frequency.value=base*ratio
      p.pan.value=pan
      const peak=.2*r*level*Math.min(1,Math.sqrt(share))
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(peak,t+.08)
      g.gain.setTargetAtTime(0,t+.08,2.4)
      o.connect(g).connect(p).connect(this.transportBed)
      this.voices.set(o,g)
      this.starts.set(o,t)
      o.onended=()=>{this.voices.delete(o);this.starts.delete(o);o.disconnect();g.disconnect();p.disconnect()}
      o.start(t);o.stop(t+14)
    }
  }
  countOnset(s:Score,t:number){
    if(!this.resonance||this.night)return
    const o=this.onset
    if(Math.abs(t-o.t)>.02){o.t=t;o.count=0;o.bloomed=false}
    o.count++
    const voices=s.ensemble?population(s.ensemble):s.layers.slice(0,s.count).filter(l=>!l.muted).length
    const needed=Math.max(3,Math.ceil(voices/2))
    if(!o.bloomed&&o.count>=needed){
      o.bloomed=true
      this.bloom(s,o.t,voices/12)
    }
  }
  resetDuck(t:number){
    this.duck.gain.cancelScheduledValues(t)
    this.duck.gain.setTargetAtTime(1,t,.035)
    this.lastDuck=-Infinity
  }
  duckForNote(s:Score,t:number,attack=s.attack){
    const depth=(s.duckDepth??clearMix.duckDepth)*(1-Math.min(100,s.resonance??0)/100)
    if(!depth||!s.progression?.length||s.notesLevel===0||t<=this.lastDuck+1e-6)return
    // One dip per onset, independent of the number of simultaneous voices.
    this.lastDuck=t
    const gain=this.duck.gain
    gain.cancelScheduledValues(t)
    // Slow enough not to thump on low bass at deep settings.
    gain.setTargetAtTime(10**(-depth/20),t,.035)
    const hold=Math.min(.45,.08+attack/1000)
    gain.setTargetAtTime(1,t+hold,(s.duckRecovery??clearMix.duckRecovery)/3000)
  }
  // Where a strike of this shape enters the mix: the notes bus, or its effects send (sendFx).
  shapeRoute(art?:ArtLayer):AudioNode{
    const send=art?.send
    if(send===undefined||send===100||!art)return this.notes
    const a=this.ctx,t=a.currentTime
    let fx=this.sendFx
    if(!fx){
      const dry=a.createGain(),dryGate=a.createGain(),wet=a.createGain(),wetGate=a.createGain()
      dry.gain.value=wet.gain.value=this.notesLevel
      dry.connect(dryGate).connect(this.master)
      wet.connect(wetGate).connect(this.filter)
      fx=this.sendFx={dry,dryGate,wet,wetGate,shapes:new Map()}
    }
    const f=Math.max(0,Math.min(200,send))/100
    let route=fx.shapes.get(art.id)
    if(!route){
      const input=a.createGain(),main=a.createGain(),dry=a.createGain(),wet=a.createGain()
      main.gain.value=Math.min(1,f);dry.gain.value=Math.max(0,1-f);wet.gain.value=Math.max(0,f-1)
      input.connect(main).connect(this.notes)
      input.connect(dry).connect(fx.dry)
      input.connect(wet).connect(fx.wet)
      route={input,main,dry,wet,send}
      fx.shapes.set(art.id,route)
    }else if(route.send!==send){
      route.main.gain.setTargetAtTime(Math.min(1,f),t,.02)
      route.dry.gain.setTargetAtTime(Math.max(0,1-f),t,.02)
      route.wet.gain.setTargetAtTime(Math.max(0,f-1),t,.02)
      route.send=send
    }
    return route.input
  }
  // Headphones (headphones.ts), once switched on: where each strike comes from.
  space?:Space
  // Softer high notes (soft.ts), once switched on: a high strike's own low-pass and shortest attack.
  soft?:ReturnType<typeof soften>
  // The notes level of the scene (mix()), which the effects sends follow.
  notesLevel=0
  trigger(s:Score,i:number,k:number,t:number,b=0,harmony=s,art?:ArtLayer){
    const night=this.night
    const plan=strikePlan(s,i,k,b,harmony,art,night?.ceiling)
    const {l,voice,midi,gate,drum,blend,body,main,second}=plan
    let velocity=plan.velocity
    const a=this.ctx
    if(l.muted||!l.volume)return
    // Night: strum and duck notes that land together, and drop starts beyond the cap.
    if(night){
      const placed=this.guard.place(t)
      if(!placed)return
      t=placed.at
      velocity*=placed.gain
    }
    // Night's attack floor softens every start, drums included.
    const attackMs=night?Math.max(s.attack,night.attack):s.attack
    if(this.tap){
      this.tap.strike({midi,velocity,time:t,duration:drum?.1:Math.min(8,attackMs/1000+.5*Math.max(.06,s.release/1000*gate)),
        voice:i,group:(harmony.stack?.length??0)>1?Math.max(0,artLayers(harmony).findIndex(a=>a.id===(art?.id??0))):strikeGroup(s,i),layer:art?.id??0,role:l.role??'Melody',volume:l.volume})
      if(!this.tap.notes)return
    }
    this.duckForNote(s,t,attackMs)
    const pan=a.createStereoPanner()
    // A shape's pan moves every voice in it (ArtLayer.pan); absent, each voice's own pan.
    // A piano's keys sit left to right across the stage, low to high.
    const piano=!!main&&!!modelOf(main).damp,place=l.pan+(art?.pan??0)+(piano?midi-62:0)
    const out=this.shapeRoute(art),spaced=this.space?.route(out,place,midi)
    pan.pan.value=spaced?0:Math.max(-1,Math.min(1,place/100))
    // MIDI out and the duck keep the scene's attack.
    const soft=drum?undefined:this.soft?.(a,midi),rise=Math.max(attackMs,soft?.attack??0)
    ;(soft?pan.connect(soft.node):pan).connect(spaced??out)
    const patch=(instrument:string,level:number):Part[]=>
      (legacyPartials[instrument]??[[1,legacyWaves[instrument]?.45:1,1]]).map(([ratio,amp,length])=>
        ({ratio,amp:amp*level,length,instrument}))
    // Resonance body: a sub octave and a detuned unison. Lower notes carry more weight, the
    // way larger bodies ring deeper.
    const weight=Math.max(.25,Math.min(1,(84-midi)/36))
    const bodyParts:Part[]=[{ratio:.5,amp:.75*body*weight,length:2.6,instrument:'Sine'},{ratio:1.0035,amp:.3*body,length:1.4,instrument:'Sine'}]
    // Oscillator partials for the legacy sounds; rendered sounds become one buffer each.
    const parts=main?[]:patch(legacyOf(voice),1-blend)
    if(s.overlay&&blend&&!second)parts.push(...patch(s.overlay,blend))
    if(body&&!drum&&!main)parts.push(...bodyParts)
    const buffers:{model:SoundModel;share:number;length:number;absolute?:boolean;fallback:Part[]}[]=[]
    if(main)buffers.push({model:main,share:(1-blend)*soundTrim(main),length:soundTail(main),fallback:patch(fallbackPatch[soundBase(main)],1-blend)})
    if(second)buffers.push({model:second,share:blend*soundTrim(second),length:soundTail(second),fallback:patch(fallbackPatch[soundBase(second)],blend)})
    if(main&&body)buffers.push({model:'Body',share:body*bodyTrim,length:2.6,absolute:true,fallback:bodyParts})
    if(piano&&plan.hit.open)buffers.push({model:'Open Strings',share:openTrim,length:1,fallback:[]})
    this.countOnset(s,t)
    // Bound the cost in dense, fast coincidence scenes: retire the quietest sounding strikes
    // as groups, preserving the sustained chord underneath. Costs are in oscillator units.
    let load=parts.length+buffers.length*bufferCost
    for(const g of this.strikes.values())load+=this.cost(g)
    while(load>this.budget){
      const freed=this.retire()
      if(!freed)break
      load-=freed
    }
    const group:AudioScheduledSourceNode[]=[]
    this.strikes.set(pan,group)
    let active=0
    const ended=(o:AudioScheduledSourceNode)=>{
      this.voices.delete(o);this.starts.delete(o);this.sources.delete(o)
      const i=group.indexOf(o)
      if(i>=0)group.splice(i,1)
      if(!--active){pan.disconnect();soft?.node.disconnect();this.strikes.delete(pan)}
    }
    const density=s.ensemble?population(s.ensemble)*gateCount(s.ensemble)*playbackBpm(s)/s.bpm/s.ensemble.lap:0
    // A Conversation's level never depends on the voices it keeps for another arrangement.
    const balance=s.ensemble?Math.sqrt(7/Math.max(7,3*density)/copiesTogether(s.ensemble,i,lapBeats(s),b,.12*playbackBpm(s)/60)):s.conversation||s.harmonograph||s.piece?voiceBalance(8):voiceBalance(s.count)*slowBalance(s)
    const oscillator=({ratio,amp,length,instrument}:Part)=>{
      const o=a.createOscillator(),g=a.createGain()
      o.type=legacyWaves[instrument]??'sine'
      o.frequency.value=Math.min(a.sampleRate*.44,this.hz(midi)*ratio)
      if(drum){
        const pitch=44*2**(l.degree/12)*this.bank.tune
        o.frequency.setValueAtTime(pitch*3*ratio,t)
        o.frequency.exponentialRampToValueAtTime(pitch*ratio,t+.06)
      }
      const peak=t+(drum&&!night?.003:rise/1000)
      const end=peak+Math.max(.06,(drum?.34:s.release/1000)*length*gate)
      const level=.0016*l.volume*amp*velocity*balance
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(level,peak)
      g.gain.exponentialRampToValueAtTime(.00001,end)
      o.connect(g).connect(pan)
      group.push(o)
      active++
      this.voices.set(o,g)
      this.starts.set(o,t)
      const envelope:[number,number,number,number]=[t,peak,level,end]
      this.sources.set(o,{start:t,cost:1,level:now=>envelopeLevel(envelope,now),release:(now,tc)=>release(o,g,now,tc,t)})
      o.onended=()=>{ended(o);o.disconnect();g.disconnect()}
      o.start(t);o.stop(end+.03)
    }
    parts.forEach(oscillator)
    for(const {model,share,length,absolute,fallback} of buffers){
      // The legacy partial of this length would end after release x length; the note rings
      // naturally for half of that, then falls with the legacy decay's time constant, so a long
      // Release never stretches a short instrument.
      const attack=rise/1000,R=Math.max(.06,s.release/1000*length*gate)
      let source:AudioBufferSourceNode|undefined
      const h=playNote(a,this.bank,{instrument:model,midi,velocity:under(model)?bodyVelocity:plan.hit.velocity,gain:.0016*l.volume*velocity*balance*share,absolute,when:t,
        attackSeconds:attack,gateSeconds:attack+.5*R,releaseSeconds:modelOf(model).damp?.(midi)??plan.hit.damp??R/11.5,onended:()=>{if(source)ended(source)}},pan)
      if(!under(model))this.renderedStats.strikes++
      if(!h){
        // Not rendered yet and nothing close is cached: the legacy patch plays this strike, and
        // the note is queued for rendering in idle time.
        if(!under(model))this.renderedStats.fallbacks++
        fallback.forEach(oscillator)
        continue
      }
      source=h.source
      group.push(source)
      active++
      this.voices.set(source,h.gain)
      this.starts.set(source,t)
      this.sources.set(source,{start:t,cost:bufferCost,level:now=>h.level(now),release:(now,tc)=>h.release(now,tc)})
    }
    if(this.shimmer&&!drum)this.halo(s,l,midi,t,velocity*balance*(soft?.glow??1),attackMs,gate,load)
  }
  // Sound designer: play one note of a sound at `when` through the notes bus, with the scene's
  // Release (x the sound's Tail). It is rendered first when not cached, phones included. The
  // last draft's notes are dropped when another draft plays, unless the scene uses it.
  previewModel?:SoundModel
  previews=0
  preview(spec:SoundSpec,midi:number,velocity:number,s:Score,when=this.ctx.currentTime){
    const model=soundModel(spec),bank=this.bank,key=bank.anchor(midi),layer=layerFor(velocity)
    const used=(m:SoundModel)=>[s,...(s.stack??[]).map(a=>a.content)].some(c=>Object.values(c?.userSounds??{}).some(v=>soundKey(v)===m))
    if(this.previewModel&&this.previewModel!==model&&this.previewModel.includes('~')&&!used(this.previewModel))bank.drop(this.previewModel)
    this.previewModel=model
    if(!bank.get(model,key,layer))bank.render(model,key,layer)
    const R=Math.max(.06,s.release/1000*soundTail(model))
    const h=playNote(this.ctx,bank,{instrument:model,midi,velocity,gain:.0016*75*velocity*soundTrim(model),pan:0,when,gateSeconds:.5*R,releaseSeconds:R/11.5},this.notes)
    if(h)this.previews++
    return h
  }
  // Instrument menus: one quiet note of any sound (built-in, original or a user sound's spec)
  // at `when`, held `gate` seconds, then faded. A rendered note is rendered first when not
  // cached; a user sound's draft is kept like the Sound designer's. stop(at) cuts it with a
  // quick fade, and a hard stop ends it like a hand note.
  sample(s:Score,sound:string,midi:number,velocity:number,when:number,gate:number,spec?:SoundSpec){
    const a=this.ctx,bank=this.bank,level=.0016*60*velocity
    const model:SoundModel|undefined=spec?soundModel(spec):isRendered(sound)||isBed(sound)?sound:undefined
    const pan=a.createStereoPanner()
    pan.connect(this.notes)
    let cut=(_at:number)=>{}
    const handle={stop:(at:number)=>cut(at)}
    const ended=()=>{this.hands.delete(handle);pan.disconnect()}
    // A bed's loop has one layer.
    if(isBed(sound))velocity=bodyVelocity
    const key=bank.anchor(midi),layer=layerFor(velocity)
    if(model&&!bank.get(model,key,layer))bank.render(model,key,layer)
    const h=model&&playNote(a,bank,{instrument:model,midi,velocity,gain:level*soundTrim(model),when,gateSeconds:gate,releaseSeconds:.3,attackSeconds:isBed(model)?.25:0,onended:ended},pan)
    if(h)cut=at=>h.release(Math.max(at,a.currentTime),.03)
    else{
      const legacy=model?fallbackPatch[soundBase(model)]:legacyOf(sound)
      const peak=when+.006,end=peak+gate+.9
      const voices=(legacyPartials[legacy]??[[1,legacyWaves[legacy]?.45:1,1]]).map(([ratio,amp,length])=>{
        const o=a.createOscillator(),g=a.createGain(),stop=peak+Math.max(.3,(gate+.9)*length)
        o.type=legacyWaves[legacy]??'sine'
        o.frequency.value=Math.min(a.sampleRate*.44,this.hz(midi)*ratio)
        g.gain.setValueAtTime(.00001,when)
        g.gain.linearRampToValueAtTime(level*amp,peak)
        g.gain.exponentialRampToValueAtTime(.00001,Math.min(end,stop))
        o.connect(g).connect(pan)
        o.start(when);o.stop(Math.min(end,stop)+.03)
        return {o,g}
      })
      let left=voices.length
      for(const {o,g} of voices)o.onended=()=>{o.disconnect();g.disconnect();if(!--left)ended()}
      cut=at=>{for(const {o,g} of voices){at=Math.max(at,a.currentTime);g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,.03);try{o.stop(at+.25)}catch{/* ended */}}}
    }
    this.hands.add(handle)
    return handle
  }
  // Cost of a strike's sources in oscillator units.
  cost(group:AudioScheduledSourceNode[]){
    let n=0
    for(const o of group)n+=this.sources.get(o)?.cost??1
    return n
  }
  // Release the quietest strike that has already started, from its held level. A strike
  // still waiting to start is never chosen: it is the newest music, and silent only so far.
  // Returns the cost freed.
  retire(){
    const now=this.ctx.currentTime
    let quietest:StereoPannerNode|undefined,least=Infinity
    for(const [pan,group] of this.strikes){
      let sum=0
      for(const o of group){
        const v=this.sources.get(o)
        if(!v||v.start>now){sum=Infinity;break}
        sum+=v.level(now)
      }
      if(group.length&&sum<least){least=sum;quietest=pan}
    }
    if(!quietest)return 0
    const group=this.strikes.get(quietest)!
    const freed=this.cost(group)
    for(const o of group)this.sources.get(o)?.release(now,.025)
    this.strikes.delete(quietest)
    return freed
  }
  // A hard stop: fade the transport gates to silence, stop every voice at the bottom of
  // the fade (voices not yet started never play), then reopen the gates before the next
  // scene's first note, which the player schedules 35 ms out.
  stop(){
    const now=this.ctx.currentTime
    // Fully open: fade now. Still fading from an earlier stop: let that fade finish (its
    // voices stop at its end). Reopening, with nothing started yet: close quickly.
    const open=now>=this.reopened,fading=now<this.silent
    this.tap?.stop(now)
    const end=open?now+fadeOut-.001:fading?this.silent:now+.012
    this.onset={t:-1,count:0,bloomed:false}
    this.guard.reset()
    this.breeze(0)
    this.resetDuck(now)
    // The main-thread clock can trail the audio thread by up to one output buffer (always
    // just after a context starts). Chrome then moves a curve given for `now` later, onto
    // the zero after it, which throws. Start the fade that far ahead; it still ends at `end`.
    const quantum=128/this.ctx.sampleRate
    const lead=Math.min(.012,quantum+Math.max(quantum,(this.ctx as {baseLatency?:number}).baseLatency||0))
    const sends=this.sendFx?[this.sendFx.dryGate,this.sendFx.wetGate]:[]
    for(const gate of [this.transport,this.transportBed,...this.shimmerFx?[this.shimmerFx.gate]:[],...sends]){
      const p=gate.gain
      try{
        // From fully open, a raised-cosine fade has no corner at either end. Mid-fade
        // (a second stop within 35 ms), hold the current level and fall exponentially.
        if(open){p.cancelScheduledValues(now);playCurve(p,fadeCurve,now+lead,end-now-lead)}
        else if(fading)p.cancelScheduledValues(end+.0005)
        else{hold(p,now);p.setTargetAtTime(0,now,.002)}
        p.setValueAtTime(0,end+.001)
        // Notes reopen at once for the next scene's first strike; the ambience (air, the
        // bed's slow fade-in) reopens over 30 ms so continuous noise doesn't puff back.
        if(gate===this.transport||sends.includes(gate))p.linearRampToValueAtTime(1,end+.005)
        else playCurve(p,riseCurve,end+.002,.03)
      }catch{
        // A clock lag beyond the lead: drop what was scheduled and fall and reopen
        // exponentially, so the stop still completes.
        p.cancelScheduledValues(now)
        p.setTargetAtTime(0,now,.004)
        p.setTargetAtTime(1,end+.002,.004)
      }
    }
    this.space?.cut(end)
    this.silent=end
    this.reopened=end+.032
    for(const h of this.hands)h.stop(end)
    this.hands.clear()
    for(const osc of this.voices.keys()){
      const start=this.starts.get(osc)??0
      try{osc.stop(start>now?now:end)}catch{}
    }
    this.strikes.clear()
    this.voices.clear()
    this.starts.clear()
    this.sources.clear()
    this.bed.clear()
    this.bedWaits=[]
    this.health.lastPulse=-Infinity
  }
  // A live edit: notes already sounding ring out naturally, notes scheduled for later are
  // cancelled before they start, and the sustained bed stays when its chord is unchanged.
  retime(keepBed:boolean){
    const now=this.ctx.currentTime
    this.tap?.cancel(now,keepBed)
    if(!keepBed)this.bedWaits=[]
    // Strikes cancelled below no longer count against Night's onset cap.
    this.guard.onsets=this.guard.onsets.filter(x=>x<=now)
    this.guard.group={t:-Infinity,k:0}
    for(const [osc,g] of this.voices){
      if(this.bed.has(osc)){if(!keepBed)release(osc,g,now,.08,this.starts.get(osc));continue}
      if((this.starts.get(osc)??0)>now+1e-4)osc.stop(now)
    }
  }
  // Called once per scheduler tick with the number of notes that were already late.
  // Strain (late notes, a stalled scheduler, audio underruns) lowers the budget quickly;
  // a healthy stretch while the budget is actually in use raises it slowly.
  pulse(late=0){
    const now=this.ctx.currentTime,h=this.health
    const gap=now-h.lastPulse
    h.lastPulse=now
    this.flushShaper()
    this.joinLoops(now)
    const hidden=typeof document!=='undefined'&&document.visibilityState==='hidden'
    // A background tab throttles timers to about once a second: that is not strain.
    let strain=!hidden&&gap<.8&&(late>0||gap>.09)
    const stats=(this.ctx as {playoutStats?:{fallbackFramesEvents?:number}}).playoutStats
    if(stats?.fallbackFramesEvents!==undefined){
      if(stats.fallbackFramesEvents>h.fallbacks&&Number.isFinite(gap))strain=true
      h.fallbacks=stats.fallbackFramesEvents
    }
    if(late)h.late+=late
    this.adapt(strain,now)
  }
  adapt(strain:boolean,now:number){
    const h=this.health,before=this.budget
    if(strain){
      h.lastStrain=now
      this.strained=true
      if(now-h.lastDrop>.5){this.budget=Math.max(this.minBudget,Math.round(this.budget*.75));h.lastDrop=now}
    }else{
      if(now-h.lastStrain>4)this.strained=false
      let load=0
      for(const g of this.strikes.values())load+=this.cost(g)
      if(!this.strained&&now-h.lastRaise>2&&now-h.lastStrain>6&&load>=.85*this.budget){
        this.budget=Math.min(this.maxBudget,Math.round(this.budget*1.1+8))
        h.lastRaise=now
      }
    }
    if(this.budget!==before&&devMode())console.info('# polyphony',this.summary())
  }
  summary(){
    let load=0
    for(const g of this.strikes.values())load+=this.cost(g)
    return {budget:this.budget,load,strained:this.strained,minBudget:this.minBudget,maxBudget:this.maxBudget,late:this.health.late,device:this.device}
  }
  // Night on (a profile, a timer to fade by, or both) or off (neither). On: build the night
  // chain if needed, crossfade from the dry signal to the low-passed one (a profile), and schedule the
  // timer's fade on the audio clock (nightLevel, the same curve the picture follows); `over`
  // runs when a stopping timer reaches silence. Off: crossfade back to exactly the dry signal
  // at unity, then restore the original connection.
  setNight(sound?:NightSound,timer?:NightTimer,over?:()=>void){
    const a=this.ctx,t=a.currentTime
    this.night=sound
    this.guard.reset()
    let n=this.nightChain
    if(n?.timer){n.timer.onended=null;try{n.timer.stop(t)}catch{/* not started */}n.timer=undefined}
    if(!sound&&(!timer||timer.floor)){
      if(!n)return
      n.on=false
      // Unity and zero exactly once settled: the snap after eight time constants is below 1e-3.
      for(const [p,v] of [[n.dry.gain,1],[n.wet.gain,0],[n.fade.gain,1]] as const){hold(p,t);p.setTargetAtTime(v,t,.25);p.setValueAtTime(v,t+2)}
      n.until=t+2.05
      clearTimeout(n.unwire)
      n.unwire=setTimeout(()=>this.unwireNight(),2100)
      ;(n.unwire as {unref?:()=>void}).unref?.()
      return
    }
    if(sound){
      this.guard.strum=sound.strum
      this.guard.cap=sound.cap
    }
    if(!n){
      const fade=a.createGain(),dry=a.createGain(),wet=a.createGain(),filter=a.createBiquadFilter()
      filter.type='lowpass'
      // -3 dB of Q (in dB for a low-pass) is a Butterworth response: no peak at the corner.
      filter.Q.value=-3
      fade.gain.value=dry.gain.value=1
      wet.gain.value=0
      // At unity and zero this sums to the dry signal sample for sample, so the swap is silent.
      this.master.disconnect(this.shaperGate)
      this.master.connect(fade)
      fade.connect(dry).connect(this.shaperGate)
      fade.connect(filter).connect(wet).connect(this.shaperGate)
      n=this.nightChain={fade,dry,wet,filter,until:t}
    }
    n.on=true
    clearTimeout(n.unwire)
    n.unwire=undefined
    for(const [p,v] of [[n.dry.gain,sound?0:1],[n.wet.gain,sound?1:0]] as const){hold(p,t);p.setTargetAtTime(v,t,.5);p.setValueAtTime(v,t+4)}
    const f=n.filter.frequency
    f.cancelScheduledValues(t)
    if(sound)f.setValueAtTime(sound.lowpass,t)
    if(timer&&sound?.lowpassEnd&&timer.fadeStart>t+1)f.exponentialRampToValueAtTime(sound.lowpassEnd,timer.fadeStart)
    const p=n.fade.gain
    hold(p,t)
    p.setTargetAtTime(1,t,.05)
    if(timer&&timer.end>t+.4){
      // A curve may not share its span with another event, so it starts just after the hold.
      const from=Math.max(timer.fadeStart,t+.3)
      playCurve(p,nightCurve(timer,from),from,timer.end-from)
    }
    if(timer&&!timer.floor&&over&&typeof a.createConstantSource==='function'){
      // An event on the audio clock at the end of the timer (timers on the page throttle in the
      // background). Its offset is 0, so the sum it joins is unchanged.
      const c=a.createConstantSource()
      c.offset.value=0
      c.connect(n.fade)
      c.onended=()=>{c.disconnect();if(n.timer===c){n.timer=undefined;over()}}
      c.start(t)
      c.stop(Math.max(t,timer.end))
      n.timer=c
    }
  }
  // Remove the night chain once its crossfade back has settled (checked on the audio clock).
  unwireNight(){
    const n=this.nightChain
    if(!n||n.on)return
    const now=this.ctx.currentTime
    if(now<n.until){
      n.unwire=setTimeout(()=>this.unwireNight(),Math.max(5,(n.until-now)*1000+5))
      ;(n.unwire as {unref?:()=>void}).unref?.()
      return
    }
    this.master.disconnect(n.fade)
    this.master.connect(this.shaperGate)
    for(const node of [n.fade,n.dry,n.wet,n.filter])node.disconnect()
    this.nightChain=undefined
  }
  // Fade everything, including reverb and resonator tails, before closing the context.
  // A note played by hand on a MIDI keyboard (midi.ts): the instrument at a strike's level,
  // through the notes like a strike, until release(at). A hard stop ends it. A user sound comes
  // with its spec and is rendered first when not cached, as sample() does. handModel names the
  // last one played (the diagnostics readout).
  handModel=''
  hand(s:Score,sound:string,midi:number,velocity:number,spec?:SoundSpec){
    const a=this.ctx,t=a.currentTime,pan=a.createStereoPanner(),level=.0016*80*velocity
    midi=Math.max(12,Math.min(120,Math.round(midi)))
    pan.connect(this.notes)
    let left=0,done=false
    const handle={release:(_at:number)=>{},stop:(_at:number)=>{}}
    const ended=()=>{if(--left<=0){done=true;this.hands.delete(handle);pan.disconnect()}}
    const model:SoundModel|undefined=spec?soundModel(spec):isRendered(sound)?sound:undefined
    const key=this.bank.anchor(midi),layer=layerFor(velocity)
    if(model&&!this.bank.get(model,key,layer))this.bank.render(model,key,layer)
    this.handModel=model??sound
    left++
    const h=model&&playNote(a,this.bank,{instrument:model,midi,velocity,gain:level*soundTrim(model),when:t,attackSeconds:s.attack/1000,onended:ended},pan)
    if(h){
      handle.release=at=>{if(!done)h.release(at,.12)}
      handle.stop=at=>{if(!done)h.stop(at);done=true}
    }else{
      left--
      const legacy=model?fallbackPatch[soundBase(model)]:legacyOf(sound)
      const voices=(legacyPartials[legacy]??[[1,legacyWaves[legacy]?.45:1,1]]).map(([ratio,amp,length])=>{
        const o=a.createOscillator(),g=a.createGain(),peak=t+s.attack/1000,end=peak+Math.max(.06,s.release/1000*length)
        o.type=legacyWaves[legacy]??'sine'
        o.frequency.value=Math.min(a.sampleRate*.44,this.hz(midi)*ratio)
        g.gain.setValueAtTime(.00001,t)
        g.gain.linearRampToValueAtTime(level*amp,peak)
        g.gain.exponentialRampToValueAtTime(.00001,end)
        o.connect(g).connect(pan)
        left++
        o.onended=()=>{o.disconnect();g.disconnect();ended()}
        o.start(t);o.stop(end+.03)
        return {o,g,end,peak,top:level*amp}
      })
      // Once released or stopped, a note is left alone: it fades and ends by itself.
      handle.release=at=>{
        if(done)return
        done=true
        // From the envelope's own level at `at`, without cancelAndHoldAtTime.
        for(const {o,g,end,peak,top} of voices)if(at<end){
          const v=at<=t?.00001:at<peak?top*(at-t)/(peak-t):top*(.00001/top)**((at-peak)/(end-peak))
          g.gain.cancelScheduledValues(at);g.gain.setValueAtTime(Math.max(.00001,v),at);g.gain.setTargetAtTime(0,at,.08)
          try{o.stop(Math.min(at+.6,end+.03))}catch{/* ended */}
        }
      }
      handle.stop=at=>{if(!done)for(const {o} of voices)try{o.stop(at)}catch{/* ended */};done=true}
    }
    this.hands.add(handle)
    return handle
  }
  close(){
    const now=this.ctx.currentTime,ctx=this.ctx
    hold(this.master.gain,now)
    this.master.gain.setTargetAtTime(0,now,.02)
    setTimeout(()=>void ctx.close(),160)
  }
}
// Fade a voice from wherever its envelope is right now. cancelScheduledValues alone
// jumps a ramp in progress back to its previous value, which clicks.
// A voice that has not started yet is simply cancelled: holding its gain at `now` would
// hold the parameter's default of 1, so it would start loud with no attack.
function release(osc:AudioScheduledSourceNode,g:GainNode,now:number,tc:number,start=0){
  if(start>now){try{osc.stop(now)}catch{}return}
  const p=g.gain
  hold(p,now)
  p.setTargetAtTime(0,now,tc)
  try{osc.stop(now+tc*8)}catch{}
}
// hold() (instruments.ts) holds a parameter at its current value. Follow it with
// setTargetAtTime, never a linear ramp: in Chrome, a ramp after cancelAndHoldAtTime with nothing
// to cancel starts from the previous event (possibly at time 0), which steps the level.
// Hard-stop fade: the gates reach silence as voices stop (29 ms) and reopen before the
// next scene's first note, which the player schedules 35 ms out.
const fadeOut=.03
// Chorus delay lines: [delay s, LFO swing s, rate multiple, pan]. 9-25 ms, about 8 cents at 0.25 Hz.
const chorusLines=[[.011,.002,1,-.7],[.016,.0025,1.31,.7],[.022,.003,.77,0]] as const
// Early reflections at room size 100%: [delay s, level], alternately left and right.
const reflectionTaps=[[.007,.5],[.0113,.45],[.0167,.4],[.0233,.34],[.0311,.29],[.0409,.24],[.0527,.19],[.0671,.15]] as const
// The swell's deep note: [ratio, level, share of the fade].
const swellPartials=[[1,1,1],[2,.65,1],[3,.55,.85],[4,.35,.7],[5,.3,.6],[6,.2,.5],[8,.1,.4]] as const
// Shimmer partials: [ratio, level] an octave and a twelfth above the strike.
const haloPartials=[[2,.5],[3,.3]] as const
const fadeCurve=Float32Array.from({length:1025},(_,i)=>.5+.5*Math.cos(Math.PI*i/1024))
const riseCurve=fadeCurve.slice().reverse()
// Level of a strike partial at `now` from its stored envelope: its peak until it gets
// there (a note in its attack is about to be loud), then the exponential decay to 1e-5.
function envelopeLevel([,peak,level,end]:[number,number,number,number],now:number){
  if(now<peak)return level
  if(now>=end||level<=1e-5)return 0
  return level*(1e-5/level)**((now-peak)/(end-peak))
}
// The mix meets the limiter at one level (drive), and Master volume (0-100) follows it.
const drive=2.4
export function outLevel(volume:number){return .85*(volume/100)**.75}
function ceilingCurve(){
  const curve=new Float32Array(4097)
  for(let i=0;i<curve.length;i++){
    const x=i/2048-1,m=Math.abs(x)
    curve[i]=m<=.9?x:Math.sign(x)*(.9+.09*Math.tanh((m-.9)/.09))
  }
  return curve
}
export interface Device {cores?:number;memory?:number;mobile?:boolean;sampleRate?:number}
// Enough for one full 30-voice alignment with Resonance body partials.
export const polyphonyFloor=160
export function detectDevice(sampleRate=48000):Device{
  const nav=typeof navigator==='undefined'?undefined:navigator as Navigator&{deviceMemory?:number;userAgentData?:{mobile?:boolean}}
  const agent=nav?.userAgent??''
  const mobile=nav?.userAgentData?.mobile??(/Android|iPhone|iPad|iPod|Mobile/i.test(agent)||/Macintosh/.test(agent)&&(nav?.maxTouchPoints??0)>1)
  return {cores:nav?.hardwareConcurrency,memory:nav?.deviceMemory,mobile,sampleRate}
}
// Starting budget in oscillators. The old cap of 96 strikes came to about 500-850
// oscillators; offline renders on a fast laptop kept up with 2,000 but not 4,000 (rough,
// measured under load). Start near the old cap, scaled by the cores and memory the
// browser reports, somewhat lower on phones, and let measured strain lower it further.
export function devicePolyphony(d:Device){
  const cores=Math.min(16,Math.max(2,d.cores||4))
  let n=(d.mobile?480:720)*Math.sqrt(cores/8)
  if(d.memory&&d.memory<4)n*=.7
  n*=Math.min(1,48000/(d.sampleRate||48000))
  return Math.max(polyphonyFloor,Math.round(n))
}
export function polyphonyCeiling(d:Device){return d.mobile?900:1600}
// The most voices the editor offers on a device (Orbital voices, Add, the
// turns pattern): every key of a piano on a computer, fewer on a phone, where
// the polyphony budget runs out first: a full alignment of 48 legacy voices with Resonance is
// about 420 oscillator units, a typical phone's starting budget (scripts/mixer.mjs --voices);
// drawing 88 voices still kept 60 fps at 4x CPU throttling (scripts/frames.mjs). A scene with
// more voices keeps them and still plays.
export const phoneVoices=48
export function voiceCap(d:Device){return d.mobile?phoneVoices:maxVoices}
function devMode(){
  return typeof location!=='undefined'&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
}
// A name edit has no sound. Keep the current attack and scheduler cursor.
function ensembleAudioChanged(a:Score['ensemble'],b:Score['ensemble']){
  if(!a||!b)return a!==b
  if(a.groupLayers!==b.groupLayers){
    const groups=new Set([...Object.keys(a.groupLayers??{}),...Object.keys(b.groupLayers??{})])
    for(const g of groups)if(voiceChanged(a.groupLayers?.[+g]??{},b.groupLayers?.[+g]??{}))return true
  }
  const soundKeys=['anchorGate','gates','gateRotate','soloGroup','noteDrift','parting','spacing','strikePitch','notes','groups','copies','lap','drift','order','motif','clock','interval','group','copy','slot','texture'] as const
  return soundKeys.some(key=>a[key]!==b[key])||
    (!!b.anchorGate||!!b.gateRotate)&&(a.motion!==b.motion||a.anchors?.length!==b.anchors?.length)
}
// Level, pan and sound are read as each note is scheduled, so a drag reaches the next
// notes within the lookahead without cancelling any. Volume 0 silences a voice like a
// mute, so crossing it still reschedules.
const perNote=new Set(['name','volume','pan','sound'])
function voiceChanged(before:Partial<Layer>,after:Partial<Layer>){
  if(before===after)return false
  if((before.volume===0)!==(after.volume===0))return true
  const keys=new Set([...Object.keys(before),...Object.keys(after)] as (keyof Layer)[])
  for(const key of keys)if(!perNote.has(key)&&before[key]!==after[key])return true
  return false
}
// Safari can leave resume() pending indefinitely: outside a tap, while another app or
// tab holds the audio session, or when the output will not start. A start that has not
// finished after `wait` calls `slow`, so the caller can say so and offer another tap,
// but keeps waiting: a busy machine can take seconds to open its audio device.
export class AudioStartError extends Error {
  reason:string
  constructor(reason:string){super('Audio did not start ('+reason+')');this.reason=reason}
}
type Startable={state:string;resume():Promise<void>}
export async function startContext(ctx:Startable,wait=2500,slow?:()=>void){
  if(ctx.state==='running')return
  const timer=setTimeout(()=>slow?.(),wait)
  try{await ctx.resume()}
  catch(e){throw new AudioStartError(e instanceof Error?e.name:'refused')}
  finally{clearTimeout(timer)}
  if(ctx.state!=='running')throw new AudioStartError(ctx.state)
}
// Whether any voice of the scene (or of its shapes) can play a rendered instrument.
export function usesRendered(s:Score):boolean{
  const renders=(name:string|undefined)=>isRendered(name)||isSoundRef(name)
  if(renders(s.sound)||renders(s.overlay)||isBed(s.padSound)||isBed(s.bassSound))return true
  if(s.ensemble?Object.values(s.ensemble.groupLayers??{}).some(g=>renders(g?.sound)):s.layers.some((l,i)=>i<s.count&&renders(l.sound)))return true
  if(s.conversation&&Array.from({length:9},(_,i)=>talkPart(s,i).sound).some(renders))return true
  if(s.harmonograph&&Array.from({length:6},(_,i)=>penPart(s,i).sound).some(renders))return true
  if(s.piece&&Array.from({length:7},(_,i)=>piecePart(s,i).sound).some(renders))return true
  return !!s.stack?.some(a=>a.content&&usesRendered(a.content))
}
// Pre-warm window: render the notes of the next 30 s of playback ahead of time, refreshed
// 10 s before it runs out, sampling at most this many strikes per window.
const warmSeconds=30,warmLead=10,warmLimit=4000
// How many opening notes Play waits for on a phone, and the longest it waits (ms).
const startNotes=12,startHold=700
// Edits that change which rendered notes sound (sounds, voices, pitch) without always rescheduling.
const warmKeys=['sound','transpose','octaveRange','padSound','bassSound','overlay','blend','resonance','layers','ensemble','stack','count','octave','root','scale','mode','harmony','chaos',
  'melodyShape','seed','ladder','sweepOrder','progression','voicings','bassOffset','bassVoiceOctave','scaleFollowsChord','conversation','harmonograph','piece','unfold','unfoldStack','userSounds'] as const
// How far ahead strikes are handed to the audio clock on a phone, so a busy moment there (a new scene,
// a slow frame) makes no note late. Edits still take effect at once: retime cancels what has not started.
const phoneAhead=.3
// Seconds between a sound leaving the graph and reaching the ear, as far as the browser knows.
export function outputDelay(ctx:{currentTime:number;baseLatency?:number;outputLatency?:number;getOutputTimestamp?:()=>{contextTime?:number;performanceTime?:number}}){
  let late=ctx.outputLatency
  if(late===undefined){
    const o=ctx.getOutputTimestamp?.()
    if(o?.performanceTime&&o.contextTime)late=ctx.currentTime-o.contextTime-(clockMs()-o.performanceTime)/1000
  }
  return late!==undefined&&late>0&&late<2?late:0
}
const clockMs=()=>typeof performance!=='undefined'?performance.now():Date.now()
// The strikes of every playing shape in the six seconds before beat b (Player.travel): what
// recent holds after playing up to b. Never before 0, where playback starts.
function strikesBefore(s:Score,b:number){
  const out:(Crossing&{art?:number})[]=[],from=Math.max(0,b-6*playbackBpm(s)/60),solos=soloShapes(s)
  if(from>=b)return out
  for(const art of artLayers(s)){
    if(art.mute||!art.level||solos&&!solos.has(art.id))continue
    const {score,ratio}=artClock(s,art)
    for(const hit of crossings(score,from*ratio,b*ratio)){const beat=hit.beat/ratio;out.push(art.id?{...hit,beat,art:art.id}:{...hit,beat})}
  }
  return out.sort((x,y)=>x.beat-y.beat)
}
export class Player {
  // The scene as the user has it (what App saves), and what actually plays: the same object,
  // unless Night is on, when it is Night's gentler version of the scene. Never saved.
  // Assigning `score` directly (tests, tools) also sets what plays while Night is off.
  private scene:Score
  get score(){return this.scene}
  set score(s:Score){this.scene=s;if(!this.night)this.played=s}
  played:Score
  night?:NightSession
  private nightStage=NaN
  // Runs once when a Night timer reaches silence and playback stops.
  onNightEnd?:()=>void
  mixer?:Mixer
  // Beat up to which the rendered notes have been requested from the bank.
  warmedTo=-Infinity
  private warmTimer?:ReturnType<typeof setTimeout>
  playing=false
  // A start on its way: the context or the opening notes are not ready yet. A pause ends it.
  starting=false
  muted=false
  elapsedAnchor=0
  anchor=0
  origin=0
  cursor=0
  lastChord=-1
  // The last chord whose swell has been scheduled (Mixer.swell).
  lastSwell=-1
  recent:(Crossing&{art?:number})[]=[]
  timer?:number
  private revision=0
  // MIDI out (midi.ts): the listener every Mixer of this player reports its strikes to.
  tap?:StrikeTap
  setTap(tap?:StrikeTap){this.tap=tap;if(this.mixer)this.mixer.tap=tap}
  // Headphones: what makes a Space for this player's Mixer, or undefined for stereo. Strikes already sounding keep their place.
  headphones?:(ctx:BaseAudioContext)=>Space|undefined
  setHeadphones(make?:(ctx:BaseAudioContext)=>Space|undefined){this.headphones=make;this.place()}
  // Softer high notes: how each high strike is softened, or undefined to leave them. It starts with the next strike.
  soft?:Mixer['soft']
  setSoft(soft?:Mixer['soft']){this.soft=soft;if(this.mixer)this.mixer.soft=soft}
  private place(){
    const m=this.mixer
    if(!m)return
    if(this.headphones)m.space??=this.headphones(m.ctx)
    if(m.space)m.space.on=!!this.headphones
  }
  // The transport waits at the scene's Start (rhythm.ts startBeat; 0 unless Start is set).
  constructor(s:Score){this.scene=this.played=s;this.cursor=this.anchor=startBeat(s);this.elapsedAnchor=this.anchor*60/playbackBpm(s)}
  runningSeconds(){
    return this.playing&&this.mixer&&!this.scrubbing?Math.max(0,this.mixer.ctx.currentTime-this.origin):0
  }
  elapsed(){return this.elapsedAnchor+this.runningSeconds()}
  beat(){return this.anchor+this.runningSeconds()*playbackBpm(this.played)/60}
  // What is being heard now: the speaker (above all a car's or a Bluetooth one) sounds the clock's
  // notes late, so the stage follows this rather than beat(). trim is the listener's own addition, in
  // seconds. After a seek it waits at the new place until the first sound gets there.
  trim=0
  private lag=0
  private floor=-Infinity
  heardBeat(){
    if(!this.playing||!this.mixer||this.scrubbing)return this.beat()
    const now=outputDelay(this.mixer.ctx)
    this.lag=Math.abs(now-this.lag)>.08?now:this.lag+(now-this.lag)*.02
    const bps=playbackBpm(this.played)/60
    return Math.max(this.floor,this.anchor+(this.mixer.ctx.currentTime-this.lag-this.trim-this.origin)*bps)
  }
  // How long a start may take before the caller hears that it is slow.
  startWait=2500
  async unlock(slow?:()=>void){
    // A context that was slow to start and still is not running is replaced, so another
    // tap starts from scratch.
    if(this.mixer?.slow&&this.mixer.ctx.state!=='running'){this.mixer.close();this.mixer=undefined}
    if(!this.mixer){
      this.mixer=new Mixer()
      this.mixer.tap=this.tap
      this.mixer.soft=this.soft
      this.place()
      if(this.night)this.mixer.setNight(this.night.sound,this.night.timer,()=>this.endNight())
    }
    const mixer=this.mixer
    await startContext(mixer.ctx,this.startWait,()=>{mixer.slow=true;slow?.()})
    mixer.slow=false
    if(this.mixer===mixer)mixer.mix(this.played,this.muted)
  }
  // `slow` runs if audio has not started after startWait; the start keeps waiting.
  async play(slow?:()=>void){
    if(this.playing)return
    const id=++this.revision
    this.starting=true
    try{await this.begin(id,slow)}finally{if(id===this.revision)this.starting=false}
  }
  private async begin(id:number,slow?:()=>void){
    // A newer play or a pause supersedes this start, including its failure.
    try{await this.unlock(()=>{if(id===this.revision)slow?.()})}catch(e){if(id===this.revision)throw e;return}
    if(id!==this.revision||!this.mixer||this.mixer.ctx.state!=='running')return
    // A device that never renders on a strike (a phone) has the opening notes first, for a moment at most.
    const bank=this.mixer.bank,bps=playbackBpm(this.played)/60
    if(!bank.syncRender&&usesRendered(this.played)){
      this.warm(this.anchor,this.anchor+warmSeconds*bps,.3*bps,true)
      await Promise.race([bank.ahead(startNotes),new Promise(r=>setTimeout(r,startHold))])
      if(id!==this.revision)return
    }
    this.playing=true
    this.seek(this.anchor,this.elapsedAnchor)
    this.timer=window.setInterval(()=>this.tick(),25)
  }
  pause(){
    this.revision++
    // A pause mid-drag keeps the place held (read before the hold ends).
    this.elapsedAnchor=this.elapsed()
    this.anchor=this.beat()
    this.scrubbing=false
    this.playing=this.starting=false
    clearInterval(this.timer)
    this.mixer?.stop()
  }
  // With no beat, the scene's Start: Restart, a new scene and a new Start choice go there.
  seek(b=startBeat(this.played),elapsed=b*60/playbackBpm(this.played)){
    this.scrubbing=false
    this.elapsedAnchor=elapsed
    this.mixer?.stop()
    this.lastChord=this.lastSwell=-1
    this.recent=[]
    this.cursor=this.anchor=this.floor=b
    this.origin=(this.mixer?.ctx.currentTime??0)+.035
    if(this.playing&&this.played.air)this.mixer?.breeze(this.played.air)
    // Render the first strikes now (at most 25 ms), the rest of the window in idle time.
    if(this.playing)this.warm(b,b+warmSeconds*playbackBpm(this.played)/60,.3*playbackBpm(this.played)/60,true)
    this.tick()
  }
  // The timeline (time travel). travel jumps to beat b as seek does, and gives the stage the
  // strikes of the six seconds before b, as playing through them would have left them, so
  // impacts and shaking strings look the same after a jump back. Strikes before 0 never sounded.
  // scrub holds the transport at b while a finger or pointer drags: sounding notes fade once,
  // nothing is scheduled while it holds, and the stage follows at once. release plays on from
  // the last place held, with no burst of the strikes passed over.
  scrubbing=false
  travel(b:number){
    this.seek(b)
    this.recent=[...strikesBefore(this.played,b),...this.recent]
  }
  scrub(b:number){
    if(!this.playing){this.travel(b);return}
    if(!this.scrubbing){this.scrubbing=true;this.mixer?.stop();this.lastChord=-1}
    this.elapsedAnchor=b*60/playbackBpm(this.played)
    this.cursor=this.anchor=b
    this.origin=this.mixer?.ctx.currentTime??0
    this.recent=strikesBefore(this.played,b)
  }
  release(){if(this.scrubbing)this.travel(this.anchor)}
  update(s:Score,restart=false){
    this.scene=s
    this.perform(this.night?this.night.derive(s,this.clock()):s,restart)
  }
  private clock(){return this.mixer?.ctx.currentTime??0}
  // Night on: from now on `played` is the session's version of the scene, and the Mixer
  // follows its gentle profile and timer. The session's timer must be on this mixer's clock.
  startNight(session:NightSession){
    this.night=session
    const now=this.clock()
    this.mixer?.setNight(session.sound,session.timer,()=>this.endNight())
    this.perform(session.derive(this.score,now))
    this.nightStage=session.stage(now)
  }
  // Night off: the scene plays exactly as it is again, and the Mixer drops the night chain.
  stopNight(){
    if(!this.night)return
    this.night=undefined
    this.nightStage=NaN
    this.mixer?.setNight()
    this.perform(this.score)
  }
  // The timer reached silence: stop playback (the gates fade what little is left).
  private endNight(){
    const n=this.night
    if(!n||n.ended)return
    n.ended=true
    if(this.playing)this.pause()
    this.onNightEnd?.()
  }
  private perform(s:Score,restart=false){
    const old=this.played,b=this.beat(),elapsed=this.elapsed()
    this.played=s
    this.mixer?.mix(s,this.muted)
    if(this.playing&&old.air!==s.air)this.mixer?.breeze(s.air??0)
    // A new sound, overlay or Resonance does not reschedule: warm its notes once edits settle.
    if(this.mixer&&usesRendered(s)&&(restart||warmKeys.some(k=>old[k]!==s[k]))){
      clearTimeout(this.warmTimer)
      this.warmTimer=setTimeout(()=>{const b=this.beat();this.warm(b,b+warmSeconds*playbackBpm(this.played)/60,0,true)},120)
      ;(this.warmTimer as {unref?:()=>void}).unref?.()
    }
    if(restart||old.start!==s.start)this.seek()
    else if(old.conversation!==s.conversation||old.harmonograph!==s.harmonograph||old.piece!==s.piece||old.voicings!==s.voicings||old.bassOffset!==s.bassOffset||ensembleAudioChanged(old.ensemble,s.ensemble)||old.slowdown!==s.slowdown||old.bassSound!==s.bassSound||old.padSound!==s.padSound||old.transpose!==s.transpose||old.tuning!==s.tuning||old.chordSwell!==s.chordSwell||old.swellFade!==s.swellFade||old.bassOctave!==s.bassOctave||old.targets!==s.targets||old.progression!==s.progression||old.chordSpan!==s.chordSpan||old.chordRuns!==s.chordRuns||
      (!!s.progression&&(old.root!==s.root||old.scale!==s.scale))||cycleBeats(old)!==cycleBeats(s)||old.bpm!==s.bpm||old.count!==s.count||
      old.trigger!==s.trigger||old.markers!==s.markers||old.sweep!==s.sweep||old.figure!==s.figure||
      (old.view!==s.view&&(s.trigger==='Geometry'||s.trigger==='View'||retraces(old)||retraces(s)))||(s.trigger==='View'&&old.ladderGroups!==s.ladderGroups)||old.grid!==s.grid||old.settle!==s.settle||old.unfold!==s.unfold||old.unfoldStack!==s.unfoldStack||old.baseRPM!==s.baseRPM||old.swing!==s.swing||
      (old.layers!==s.layers&&old.layers.some((l,i)=>i<s.count&&voiceChanged(l,s.layers[i]))))
      this.retime(s.ensemble?.clock==='Timer'&&old.ensemble?.clock==='Timer'?b:b*lapBeats(s)/lapBeats(old),elapsed,old)
  }
  // Like seek, for edits made while playing: keeps sounding notes and an unchanged chord bed.
  private retime(b:number,elapsed:number,old:Score){
    const s=this.played
    if(!this.playing||!this.mixer){this.seek(b,elapsed);return}
    const was=chordWindow(old,b),now=chordWindow(s,b)
    const keep=!!s.progression?.length&&!!old.progression?.length&&s.ensemble?.texture!=='Notes only'&&
      was.index===now.index&&was.start===now.start&&was.end===now.end&&playbackBpm(old)===playbackBpm(s)&&
      ['progression','voicings','root','scale','octave','bassSound','padSound','transpose','tuning','chordSwell','swellFade','bassOctave','bassOffset','unfold','unfoldStack'].every(k=>old[k as keyof Score]===s[k as keyof Score])&&
      old.ensemble?.texture===s.ensemble?.texture&&this.lastChord===was.index
    this.mixer.retime(keep)
    this.elapsedAnchor=elapsed
    this.recent=[]
    this.cursor=this.anchor=b
    this.floor=-Infinity
    this.origin=this.mixer.ctx.currentTime+.035
    this.lastChord=keep?now.index:-1
    if(!keep)this.lastSwell=-1
    this.warm(b,b+warmSeconds*playbackBpm(s)/60,0,true)
    this.tick()
  }
  // Ask the bank for every rendered note the strikes in [from, to) beats will play (sampling at
  // most warmLimit strikes), earliest first, rendered in idle slices. Strikes before
  // from + head are rendered at once, within 25 ms, so the first notes after Play are ready.
  // `fresh` (a seek, retime or edit) drops notes still queued for what was playing before.
  // Returns the number of distinct notes requested or rendered. Legacy-only scenes cost nothing.
  warm(from:number,to:number,head=0,fresh=false){
    this.warmedTo=to
    const s=this.played,bank=this.mixer?.bank,ceiling=this.mixer?.night?.ceiling
    if(!bank||!usesRendered(s))return 0
    if(fresh)bank.pending.clear()
    const solos=soloShapes(s),seen=new Set<string>()
    let hits=0,spent=0
    // The chord bed's loops first: a chord they miss starts on its oscillators.
    if(s.progression?.length&&s.ensemble?.texture!=='Notes only')for(let at=from;at<to;at=chordWindow(s,at).end)for(const {model,midi} of bedLoops(s,at)){
      seen.add(bank.key(model,bank.anchor(midi),bedLayer))
      bank.request(model,bank.anchor(midi),bedLayer)
    }
    for(const art of artLayers(s)){
      if(art.mute||!art.level||solos&&!solos.has(art.id))continue
      const {score,ratio}=artClock(s,art)
      for(const hit of crossings(score,from*ratio,to*ratio)){
        if(++hits>warmLimit)break
        const beat=hit.beat/ratio
        for(const n of strikeNotes(strikePlan(score,hit.i,hit.k,beat,s,art,ceiling))){
          const midi=bank.anchor(n.midi),key=bank.key(n.model,midi,n.layer)
          if(seen.has(key))continue
          seen.add(key)
          if(beat<from+head&&spent<25){const t=clockMs();bank.render(n.model,midi,n.layer);spent+=clockMs()-t}
          else if(!bank.cache.has(key))bank.request(n.model,midi,n.layer)
        }
      }
    }
    return seen.size
  }
  tick(){
    if(!this.playing||!this.mixer||this.scrubbing)return
    const night=this.night
    if(night){
      // Night's timer, checked on the audio clock; and its next stage (Wind down's descent).
      const now=this.mixer.ctx.currentTime
      if(nightOver(night.timer,now)){this.endNight();return}
      const stage=night.stage(now)
      if(stage!==this.nightStage){this.nightStage=stage;this.perform(night.derive(this.score,now))}
      if(!this.playing||!this.mixer)return
    }
    const a=this.mixer.ctx,s=this.played,b=this.beat(),bpm=playbackBpm(s)
    const start=Math.max(this.cursor,b-.025*bpm/60),end=b+(this.mixer.device?.mobile?phoneAhead:.12)*bpm/60
    if(end<=start)return
    if(s.progression?.length&&s.ensemble?.texture!=='Notes only'){
      for(let at=Math.max(start,b);at<end;){
        const chord=chordWindow(s,at)
        if(chord.index>this.lastChord){
          const t=this.origin+(at-this.anchor)*60/bpm
          // A Conversation's bed stops at its release, so the held silence is silent.
          const stop=s.conversation?Math.min(chord.end,talkReleaseAt(s,at)):chord.end
          const duration=(stop-at)*60/bpm
          if(duration>0)this.mixer.sustain(s,at,Math.max(a.currentTime,t),duration)
          this.lastChord=chord.index
        }
        at=chord.end
      }
      // The swell of the change ahead, in time for its rise; or of one landing right now (a seek).
      if(s.chordSwell){
        const w=chordWindow(s,b),near=(x:number)=>(x-b)*60/bpm
        for(const [beat,index] of [[w.start,w.index],[w.end,w.index+1]])if(index>this.lastSwell&&near(beat)>-.05&&near(beat)<swellLead+.12){
          this.lastSwell=index
          this.mixer.swell(s,beat,Math.max(a.currentTime,this.origin+(beat-this.anchor)*60/bpm))
        }
      }
    }
    this.recent=this.recent.filter(h=>h.beat>=b-6*bpm/60)
    const solos=soloShapes(s)
    let late=0
    // Every strike of every shape layer in this window, in layer order. Night strums notes that
    // land together from low to high, across layers too.
    const strikes:{score:Score;art:ArtLayer;hit:Crossing;beat:number;t:number;i:number;midi:number}[]=[]
    const ceiling=this.mixer.night?.ceiling
    for(const art of artLayers(s)){
      if(art.mute||!art.level||solos&&!solos.has(art.id))continue
      const {score,ratio}=artClock(s,art)
      for(const hit of crossings(score,start*ratio,end*ratio)){
        const beat=hit.beat/ratio,t=this.origin+(beat-this.anchor)*60/bpm
        strikes.push({score,art,hit,beat,t,i:hit.i,midi:ceiling===undefined?0:strikePlan(score,hit.i,hit.k,beat,s,art,ceiling).midi})
      }
    }
    if(ceiling!==undefined)nightOrder(strikes)
    for(const {score,art,hit,beat,t} of strikes){
      this.recent.push(art.id?{...hit,beat,art:art.id}:hit)
      if(t<a.currentTime-.003)late++
      this.mixer.trigger(score,hit.i,hit.k,Math.max(a.currentTime,t),beat,s,art)
    }
    this.cursor=end
    if(end>this.warmedTo-warmLead*bpm/60)this.warm(Math.max(end,this.warmedTo),end+warmSeconds*bpm/60)
    this.mixer.pulse?.(late)
  }
  async audition(i:number,id=0){
    await this.unlock()
    const art=artLayers(this.played).find(v=>v.id===id)
    if(!art||art.mute||!art.level)return
    const {score}=artClock(this.played,art)
    if(i<score.count&&!score.ensemble)this.mixer?.trigger(score,i,0,this.mixer.ctx.currentTime,this.beat(),this.played,art)
  }
  // Sound designer: hear a sound, one note or a chord (`spread` seconds between its notes),
  // even while paused. Returns how many notes were scheduled.
  async preview(spec:SoundSpec,notes:number[],velocity=.75,spread=0){
    await this.unlock()
    const m=this.mixer
    if(!m)return 0
    const t=m.ctx.currentTime+.01
    return notes.filter((midi,i)=>m.preview(spec,midi,velocity,this.played,t+i*spread)).length
  }
  // Instrument menus: hear a sound as rolled notes (`spread` seconds apart), each held `gate`
  // seconds, even while paused. Returns the notes' handles; stop() cuts them short.
  samples=0
  async sample(sound:string,notes:number[],spec?:SoundSpec,{velocity=.55,spread=.09,gate=.9}={}){
    await this.unlock()
    const m=this.mixer
    if(!m)return []
    // A bed's loops take longer to render: in idle slices, before the first note and ahead of the scene's own.
    if(isBed(sound))await m.bank.soon(sound,notes,bedLayer)
    const t=m.ctx.currentTime+.02
    const held=notes.map((midi,i)=>m.sample(this.played,sound,midi,velocity,t+i*spread,gate+(notes.length-1-i)*spread,spec))
    this.samples+=held.length
    return held.map(h=>({stop:()=>h.stop(m.ctx.currentTime)}))
  }
  dispose(){clearTimeout(this.warmTimer);this.pause();this.mixer?.close();this.mixer=undefined}
}
