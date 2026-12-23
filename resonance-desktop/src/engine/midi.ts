// MIDI (Web MIDI, Mix → MIDI): play the scene's instruments from a keyboard, record held chords
// into Music, turn knobs to move Feel and Mix, and send every strike to a DAW (Logic, Bitwig,
// Ableton) over a virtual port. Device settings and knob mappings stay in this browser, never in
// scenes. The parts below take their clock and ports as arguments, so the tests drive them with
// a fake MIDIAccess and a virtual clock. Not in the portable player.
import {keys,type Score,type Voicing} from './score.ts'
import {chordOfNotes,degreeOf} from './chords.ts'
import type {StrikeTap,StrikeEvent,BedEvent} from './audio.ts'

// ---------------------------------------------------------------- timing
// An audio-clock time (AudioContext seconds) as a Web MIDI timestamp (performance.now() ms),
// through a pair of readings of both clocks taken together (AudioContext.getOutputTimestamp).
export interface ClockPair {contextTime:number;performanceTime:number}
export function midiTime(audio:number,pair:ClockPair){return pair.performanceTime+(audio-pair.contextTime)*1000}
// The pair for a context: its output timestamp (aligned with what is heard), or both clocks now.
export function clockPair(ctx:{currentTime:number;getOutputTimestamp?:()=>{contextTime?:number;performanceTime?:number}},now:()=>number):ClockPair{
  const o=ctx.getOutputTimestamp?.()
  if(o?.performanceTime&&o.contextTime)return {contextTime:o.contextTime,performanceTime:o.performanceTime}
  return {contextTime:ctx.currentTime,performanceTime:now()}
}
// A strike's loudness (about 0.6–1.35 with accents, times the layer's volume over its usual 80)
// as a note-on velocity, 1–127: 0 would be a note-off.
export function midiVelocity(velocity:number,volume=80){
  return Math.max(1,Math.min(127,Math.round(velocity*Math.min(1.25,volume/80)*100)))
}

// ---------------------------------------------------------------- channels
export const channelModes=['One channel','By role','By group','By voice'] as const
export type ChannelMode=typeof channelModes[number]
// Channel (0–15) of a strike. `base` is the first channel (0–15). By role: melody on the first
// channel, bass on the next and drums on 10 (General MIDI). By group: one per voice group,
// pattern group or Conversation part, or per shape layer in a scene of several. By voice: one
// per voice, wrapping after 16.
export function channelFor(mode:ChannelMode,e:Pick<StrikeEvent,'voice'|'group'|'role'>,base=0){
  const n=mode==='By role'?(e.role==='Drum'?9-base:e.role==='Bass'?1:0):mode==='By group'?e.group:mode==='By voice'?e.voice:0
  return ((base+n)%16+16)%16
}

// ---------------------------------------------------------------- note queue
// Notes held in a queue and sent a short lookahead before they are due, each with its exact
// timestamp. Nothing far ahead is ever sent, so a stop can always end what it started: every
// note-on sent gets a note-off timed at or after it. A note struck again on the same channel
// and key ends the one before it (the later note owns the key; the earlier one's pending off is
// dropped), so overlapping strikes never cut each other short.
interface Queued {key:number;channel:number;midi:number;velocity:number;on:number;off:number;sent:boolean;bed:boolean}
export type Send=(data:number[],timestamp:number)=>void
export class MidiOut {
  queue:Queued[]=[]
  owner=new Map<number,Queued>()
  send:Send
  constructor(send:Send){this.send=send}
  note(channel:number,midi:number,velocity:number,on:number,duration:number,bed=false){
    midi=Math.max(0,Math.min(127,Math.round(midi)))
    this.queue.push({key:channel*128+midi,channel,midi,velocity,on,off:on+Math.max(.02,duration),sent:false,bed})
  }
  private noteOn(n:Queued,stamp:(t:number)=>number){
    const before=this.owner.get(n.key)
    // Unison (two voices on one key at one instant): one note, held for the longer of the two.
    if(before&&before.on===n.on){before.off=Math.max(before.off,n.off);this.queue.splice(this.queue.indexOf(n),1);return}
    if(before)this.noteOff(before,stamp(n.on))
    this.send([0x90|n.channel,n.midi,n.velocity],stamp(n.on))
    n.sent=true
    this.owner.set(n.key,n)
  }
  private noteOff(n:Queued,at:number){
    if(this.owner.get(n.key)===n){this.send([0x80|n.channel,n.midi,64],at);this.owner.delete(n.key)}
    const i=this.queue.indexOf(n)
    if(i>=0)this.queue.splice(i,1)
  }
  // Send what falls due before `until` (audio seconds), in time order.
  pump(until:number,stamp:(t:number)=>number){
    const due:[number,number,Queued][]=[]
    for(const n of this.queue){
      if(!n.sent&&n.on<until)due.push([n.on,1,n])
      if(n.off<until)due.push([n.off,0,n])
    }
    // At one instant an off goes first, so a new note on that key is not cut by the old off.
    due.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    for(const [,on,n] of due){
      if(on)this.noteOn(n,stamp)
      else if(n.sent&&this.queue.includes(n))this.noteOff(n,stamp(n.off))
    }
  }
  // Transport stop, seek or a new scene: every sounding note ends now (never before its own
  // note-on), and nothing queued is sent.
  stop(now:number,stamp:(t:number)=>number){
    for(const n of this.owner.values())this.send([0x80|n.channel,n.midi,64],stamp(Math.max(now,n.on)))
    this.owner.clear()
    this.queue=[]
  }
  // A live edit: notes not yet started are dropped, sounding notes ring out as the Mixer's do;
  // the chord bed ends too unless it is kept.
  cancel(now:number,keepBed:boolean,stamp:(t:number)=>number){
    for(const n of [...this.queue]){
      if(!n.sent&&n.on>now)this.queue.splice(this.queue.indexOf(n),1)
      else if(n.bed&&!keepBed&&n.sent)this.noteOff(n,stamp(Math.max(now,n.on)))
    }
  }
  sounding(){return this.owner.size}
}
// Panic: every note this page started ends, then sustain off, All sound off and All notes off
// on all 16 channels.
export function panicMessages(){
  const out:number[][]=[]
  for(let c=0;c<16;c++)out.push([0xB0|c,64,0],[0xB0|c,120,0],[0xB0|c,123,0])
  return out
}

// ---------------------------------------------------------------- clock
// MIDI clock: 24 pulses per quarter note at the scene's playback BPM, after a Start.
export const pulsesPerBeat=24
export class MidiClock {
  running=false
  origin=0
  count=0
  bpm=0
  send:Send
  constructor(send:Send){this.send=send}
  time(k:number){return this.origin+k*60/(this.bpm*pulsesPerBeat)}
  begin(at:number,bpm:number,stamp:(t:number)=>number){
    this.send([0xFA],stamp(at))
    Object.assign(this,{running:true,origin:at,count:0,bpm})
  }
  // Pulses due before `until`; a new tempo continues from the next pulse.
  pump(until:number,bpm:number,stamp:(t:number)=>number){
    if(!this.running||!(bpm>0))return
    if(bpm!==this.bpm){this.origin=this.time(this.count);this.count=0;this.bpm=bpm}
    for(let t=this.time(this.count);t<until;t=this.time(++this.count))this.send([0xF8],stamp(t))
  }
  end(at:number,stamp:(t:number)=>number){
    if(this.running)this.send([0xFC],stamp(at))
    this.running=false
  }
}

// ---------------------------------------------------------------- chords in
// Notes held together on the keyboard as a chord: the largest set held unchanged for `hold` ms
// between the first key down and the last key up. Notes played one after another (an
// arpeggio, even a legato one) never stay held together that long, so they make no chord.
export class ChordCapture {
  held=new Set<number>()
  best:number[]=[]
  since=0
  hold:number
  constructor(hold=80){this.hold=hold}
  private settle(t:number){
    if(this.held.size>=2&&t-this.since>=this.hold&&this.held.size>this.best.length)this.best=[...this.held].sort((a,b)=>a-b)
  }
  down(note:number,t:number){this.settle(t);this.held.add(note);this.since=t}
  // The chord, once every key is up.
  up(note:number,t:number){
    if(!this.held.has(note))return undefined
    this.settle(t);this.held.delete(note);this.since=t
    if(this.held.size)return undefined
    const chord=this.best
    this.best=[]
    return chord.length>=2?chord:undefined
  }
  // The keys held now, once they have stayed together for `hold` ms (Play chords into scene).
  steady(t:number){return this.held.size>=2&&t-this.since>=this.hold?[...this.held].sort((a,b)=>a-b):undefined}
  reset(){this.held.clear();this.best=[];this.since=0}
}
// Held notes as a custom chord (Voicing, as Write progression makes): named when the notes
// form a known chord, as a slash chord when its root is not the lowest note, and voiced as
// played over the root at or below the lowest note.
export function heldChord(notes:number[]):Voicing|undefined{
  const sorted=[...new Set(notes.map(n=>Math.round(n)))].sort((a,b)=>a-b)
  if(sorted.length<2)return undefined
  const low=sorted[0],bass=low%12,{root,label}=chordOfNotes(sorted)??{root:bass,label:''}
  const base=low-((low-root)%12+12)%12
  const tones=sorted.map(n=>n-base).filter(t=>t<=48).slice(0,24)
  return root===bass?{root,tones,label}:{root,tones,label:(label+'/'+keys[bass]).slice(0,16),bass}
}
// Write chords into Music's progression, as Write progression does: a scale degree per step
// and a custom voicing for each new step. Append keeps the chords there (or the switched-off
// progression) and their voicings; Replace starts over. At most 1024 chords.
export function writeChords(s:Score,chords:Voicing[],mode:'append'|'replace'):Partial<Score>{
  const before=mode==='append'?s.progression??s.savedProgression??[]:[]
  const room=Math.max(0,1024-before.length),added=chords.slice(0,room)
  const voicings:Record<number,Voicing>=mode==='append'?{...s.voicings}:{}
  added.forEach((v,i)=>{voicings[before.length+i]={...v,tones:[...v.tones]}})
  return {progression:[...before,...added.map(v=>degreeOf(v.root,s.root,s.scale))],voicings:Object.keys(voicings).length?voicings:undefined,savedProgression:undefined}
}
// Play chords into scene: the chord sounding now becomes the held one (or the first chord,
// with the progression off). A normal edit: Undo and Reset preset bring the old chord back.
export function liveChord(s:Score,slot:number,v:Voicing):Partial<Score>{
  const degree=degreeOf(v.root,s.root,s.scale)
  if(!s.progression?.length)return {progression:[degree],voicings:{0:v},savedProgression:undefined}
  const at=slot%s.progression.length
  return {progression:s.progression.map((d,i)=>i===at?degree:d),voicings:{...s.voicings,[at]:v}}
}

// ---------------------------------------------------------------- knobs
// Knobs and faders (control change) mapped to Feel dials and Mix levels.
export const knobTargets=['Pace','Density','Depth','Space','Warmth','Drift','Reverb','Shimmer','Chorus','Master volume'] as const
export type KnobTarget=typeof knobTargets[number]
export interface Knob {cc:number;channel:number}
export type KnobMap=Partial<Record<KnobTarget,Knob>>
// Mappings by input device name, in this browser.
export const knobsKey='resonance.midi.knobs.v1'
export function readKnobs(storage:Pick<Storage,'getItem'>|undefined,device:string):KnobMap{
  try{
    const all=JSON.parse(storage?.getItem(knobsKey)??'{}')?.[device]??{}
    const out:KnobMap={}
    for(const t of knobTargets){
      const k=all[t]
      if(k&&Number.isInteger(k.cc)&&k.cc>=0&&k.cc<120&&Number.isInteger(k.channel)&&k.channel>=0&&k.channel<16)out[t]={cc:k.cc,channel:k.channel}
    }
    return out
  }catch{return {}}
}
export function writeKnobs(storage:Pick<Storage,'getItem'|'setItem'>|undefined,device:string,map:KnobMap){
  try{
    const all=JSON.parse(storage?.getItem(knobsKey)??'{}')??{}
    storage?.setItem(knobsKey,JSON.stringify({...all,[device]:map}))
  }catch{/* storage is optional */}
}
// Smooth and rate-limit knob values: each target glides toward its latest value (time
// constant `tc` ms) and is applied at most once per `gap` ms, so a fast sweep makes a few
// edits, not hundreds. A target's first value applies at once; the last one is always reached.
export class KnobSmoother {
  goal=new Map<KnobTarget,number>()
  value=new Map<KnobTarget,number>()
  applied=new Map<KnobTarget,{value:number;at:number}>()
  last=new Map<KnobTarget,number>()
  tc:number
  gap:number
  constructor(tc=40,gap=50){this.tc=tc;this.gap=gap}
  set(target:KnobTarget,value:number,t:number){
    this.goal.set(target,value)
    if(!this.value.has(target)){this.value.set(target,value);this.last.set(target,t)}
  }
  step(t:number){
    const out:{target:KnobTarget;value:number}[]=[]
    for(const [target,goal] of this.goal){
      let v=this.value.get(target)!
      v+=(goal-v)*(1-Math.exp(-Math.max(0,t-(this.last.get(target)??t))/this.tc))
      if(Math.abs(goal-v)<.5)v=goal
      this.value.set(target,v);this.last.set(target,t)
      const was=this.applied.get(target),rounded=Math.round(v)
      if(was&&(was.value===rounded||t-was.at<this.gap))continue
      this.applied.set(target,{value:rounded,at:t})
      out.push({target,value:rounded})
    }
    return out
  }
  idle(){return [...this.goal].every(([k,g])=>this.applied.get(k)?.value===Math.round(g))}
}

// ---------------------------------------------------------------- settings
export const routes=['Internal sounds','MIDI only','Both'] as const
export type Route=typeof routes[number]
export interface MidiSettings {
  input:string;output:string;route:Route;keepBed:boolean;channels:ChannelMode;channel:number
  bedChannel:number;clock:boolean;sound:string
}
// Ports are kept by name: their ids can change between visits. channel and bedChannel are 1–16
// (bedChannel 0 sends no chord bed).
export const midiDefaults:MidiSettings={input:'',output:'',route:'Internal sounds',keepBed:true,channels:'One channel',channel:1,bedChannel:0,clock:false,sound:''}
export const settingsKey='resonance.midi.v1'
export function readMidiSettings(storage:Pick<Storage,'getItem'>|undefined):MidiSettings{
  try{
    const v={...midiDefaults,...JSON.parse(storage?.getItem(settingsKey)??'{}')}
    const ch=(n:unknown,min:number)=>Number.isInteger(n)&&(n as number)>=min&&(n as number)<=16
    if(typeof v.input!=='string'||typeof v.output!=='string'||typeof v.sound!=='string'||!routes.includes(v.route)||!channelModes.includes(v.channels)||
      !ch(v.channel,1)||!ch(v.bedChannel,0)||typeof v.clock!=='boolean'||typeof v.keepBed!=='boolean')return {...midiDefaults}
    return v
  }catch{return {...midiDefaults}}
}

// ---------------------------------------------------------------- the link
// The structural parts of Web MIDI this uses, so tests can pass a fake.
export interface MidiPort {id:string;name?:string|null;state?:string;type?:string
  onmidimessage?:((e:{data:Uint8Array|number[]|null;timeStamp:number})=>void)|null
  send?(data:number[],timestamp?:number):void;open?():Promise<unknown>}
export interface MidiAccess {inputs:{values():Iterable<MidiPort>};outputs:{values():Iterable<MidiPort>}
  onstatechange?:((e:{port:MidiPort|null})=>void)|null}
export type MidiState='off'|'asking'|'on'|'denied'|'unsupported'
// What the studio does with what arrives: App plays hand notes through the Mixer, writes
// chords and moves dials.
export interface MidiHooks {
  // t: when the key moved, in performance.now() time.
  noteOn(midi:number,velocity:number,t:number):void;noteOff(midi:number,t:number):void;allOff():void
  // The sustain pedal, and a key let go while it holds the note on.
  pedal?(down:boolean,t:number):void;keyUp?(midi:number,t:number):void
  live(v:Voicing):void;knob(target:KnobTarget,value:number):void;change():void
}
// The audio clock and transport the link follows: the open Mixer's context and the Player.
export interface MidiTransport {clock():{now:number;pair:ClockPair}|undefined;playing():boolean;bpm():number;origin():number}

// Lookahead for sending queued notes; the scheduler and this link's ticker both run every 25 ms.
export const sendAhead=.06
export class MidiLink {
  settings:MidiSettings
  state:MidiState
  access?:MidiAccess
  note=''
  // Chords: record held chords into a list, or play them into the scene as they are held.
  recording=false
  live=false
  captured:Voicing[]=[]
  capture=new ChordCapture()
  lastLive=''
  // Knobs: the target waiting for a knob (Learn), the current input's map, and their smoothing.
  learning?:KnobTarget
  knobs:KnobMap={}
  smoother=new KnobSmoother()
  // Hand notes: keys down, and keys the sustain pedal holds after they were let go.
  down=new Set<number>()
  pedal=false
  sustained=new Set<number>()
  out:MidiOut
  clock:MidiClock
  hooks?:MidiHooks
  private port?:MidiPort
  private listening:MidiPort[]=[]
  private wasPlaying=false
  env:{request?:(o:{sysex:boolean})=>Promise<MidiAccess>;storage?:Pick<Storage,'getItem'|'setItem'>;now:()=>number;transport:MidiTransport}
  constructor(env:MidiLink['env']){
    this.env=env
    this.settings=readMidiSettings(env.storage)
    this.state=env.request?'off':'unsupported'
    const send:Send=(data,t)=>{try{this.port?.send?.(data,t)}catch{/* a port that went away */}}
    this.out=new MidiOut(send)
    this.clock=new MidiClock(send)
  }
  private watchers=new Set<()=>void>()
  // Panels re-render on every change; hooks.change keeps App's routing in step.
  watch(fn:()=>void){this.watchers.add(fn);return ()=>{this.watchers.delete(fn)}}
  private changed(){this.hooks?.change();for(const fn of this.watchers)fn()}
  inputs(){return this.access?[...this.access.inputs.values()].filter(p=>p.state!=='disconnected'):[]}
  outputs(){return this.access?[...this.access.outputs.values()].filter(p=>p.state!=='disconnected'):[]}
  async connect(){
    if(!this.env.request){this.state='unsupported';this.changed();return}
    this.state='asking';this.changed()
    try{this.access=await this.env.request({sysex:false})}
    catch{this.state='denied';this.note='The browser did not allow MIDI. Allow it in the site settings, then press Connect MIDI again.';this.changed();return}
    this.state='on'
    this.access.onstatechange=e=>this.portChanged(e.port)
    this.listen()
    this.choose()
    this.note=''
    this.changed()
  }
  set(patch:Partial<MidiSettings>){
    const before=this.settings
    this.settings={...before,...patch}
    try{this.env.storage?.setItem(settingsKey,JSON.stringify(this.settings))}catch{/* optional */}
    if('input' in patch&&patch.input!==before.input){this.release();this.listen()}
    if('output' in patch&&patch.output!==before.output){this.choose();this.listen()}
    if(patch.clock===false&&this.wasPlaying){const c=this.env.transport.clock();this.clock.end(c?.now??0,this.stamp());this.wasPlaying=false}
    if(patch.route==='Internal sounds')this.stopSending()
    this.changed()
  }
  // Notes go out when an output is chosen and the route sends MIDI.
  sending(){return this.state==='on'&&!!this.port&&this.settings.route!=='Internal sounds'}
  private choose(){
    const before=this.port
    if(before)this.stopSending()
    this.port=this.outputs().find(p=>p.name===this.settings.output)
    this.port?.open?.().catch(()=>{})
    this.wasPlaying=false
  }
  private listen(){
    for(const p of this.listening)p.onmidimessage=null
    const all=this.inputs(),wanted=this.settings.input
    // All inputs leaves out the port notes go out on (an IAC bus is both), so sent notes do not come back as played ones.
    this.listening=wanted?all.filter(p=>p.name===wanted):all.filter(p=>!this.settings.output||p.name!==this.settings.output)
    for(const p of this.listening)p.onmidimessage=e=>{if(e.data)this.receive([...e.data],e.timeStamp)}
    this.knobs=readKnobs(this.env.storage,this.device())
  }
  device(){return this.settings.input||'All inputs'}
  private portChanged(port:MidiPort|null){
    if(!port)return
    if(port.type!=='output'&&port.state==='disconnected'&&this.listening.includes(port))this.release()
    if(port.type!=='input'&&port===this.port&&port.state==='disconnected'){this.stopSending();this.port=undefined}
    if(port.type!=='input'&&!this.port&&port.state==='connected'&&port.name===this.settings.output)this.choose()
    if(port.type!=='output')this.listen()
    this.changed()
  }
  // Let go of everything held by hand: on disconnect, a new input, or All notes off from the keyboard.
  release(){
    this.down.clear();this.sustained.clear();this.pedal=false;this.capture.reset()
    this.hooks?.allOff()
  }
  // One incoming message (status, data…), at a performance.now() time.
  receive(data:number[],t:number){
    const [status,a=0,b=0]=data,kind=status&0xF0,channel=status&0x0F
    if(kind===0x90&&b>0){
      if(this.sustained.delete(a))this.hooks?.noteOff(a,t)
      this.down.add(a)
      this.capture.down(a,t)
      this.hooks?.noteOn(a,b/127,t)
    }else if(kind===0x80||kind===0x90){
      if(!this.down.delete(a))return
      if(this.pedal){this.sustained.add(a);this.hooks?.keyUp?.(a,t)}
      else this.hooks?.noteOff(a,t)
      const chord=this.capture.up(a,t)
      if(chord&&this.recording){
        const v=heldChord(chord)
        if(v){this.captured=[...this.captured,v];this.changed()}
      }
    }else if(kind===0xB0){
      if(a===64){
        if(this.pedal!==b>=64)this.hooks?.pedal?.(b>=64,t)
        this.pedal=b>=64
        if(!this.pedal){for(const n of this.sustained)this.hooks?.noteOff(n,t);this.sustained.clear()}
      }else if(a===120||a===123)this.release()
      else this.knob(a,channel,b,t)
    }
  }
  // Play chords into scene: called a moment after each key down.
  steady(t:number){
    if(!this.live)return
    const notes=this.capture.steady(t)
    const v=notes&&heldChord(notes)
    const id=v&&JSON.stringify(v)
    if(!v||id===this.lastLive)return
    this.lastLive=id!
    this.hooks?.live(v)
  }
  record(on:boolean){this.recording=on;this.capture.reset();this.changed()}
  playInto(on:boolean){this.live=on;this.lastLive='';this.capture.reset();this.changed()}
  undoChord(){this.captured=this.captured.slice(0,-1);this.changed()}
  clearChords(){this.captured=[];this.changed()}
  learn(target:KnobTarget|undefined){this.learning=target;this.changed()}
  forget(target:KnobTarget){
    const next={...this.knobs};delete next[target]
    this.knobs=next;writeKnobs(this.env.storage,this.device(),next);this.changed()
  }
  private knob(cc:number,channel:number,value:number,t:number){
    if(this.learning){
      const next:KnobMap={}
      // One knob moves one target.
      for(const [k,v] of Object.entries(this.knobs) as [KnobTarget,Knob][])if(v.cc!==cc||v.channel!==channel)next[k]=v
      next[this.learning]={cc,channel}
      this.knobs=next;writeKnobs(this.env.storage,this.device(),next)
      this.learning=undefined;this.changed()
      return
    }
    for(const [target,k] of Object.entries(this.knobs) as [KnobTarget,Knob][])
      if(k.cc===cc&&k.channel===channel)this.smoother.set(target,value*100/127,t)
    this.applyKnobs(t)
  }
  private applyKnobs(t:number){for(const {target,value} of this.smoother.step(t))this.hooks?.knob(target,value)}
  // The listener the Mixer calls for each strike and chord bed while notes go out (audio.ts StrikeTap).
  tap:StrikeTap={notes:true,bed:true,
    strike:e=>this.strike(e),chord:e=>this.bed(e),
    stop:now=>this.out.stop(now,this.stamp()),cancel:(now,keepBed)=>this.out.cancel(now,keepBed,this.stamp())}
  // How strikes reach the Mixer's own sound: MIDI only silences the notes, and the bed unless kept.
  routing(){
    const only=this.settings.route==='MIDI only'
    this.tap.notes=!only
    this.tap.bed=!only||this.settings.keepBed
    return this.tap
  }
  private stamp(){
    const c=this.env.transport.clock()
    return c?(t:number)=>midiTime(t,c.pair):()=>this.env.now()
  }
  private strike(e:StrikeEvent){
    const s=this.settings
    this.out.note(channelFor(s.channels,e,s.channel-1),e.midi,midiVelocity(e.velocity,e.volume),e.time,e.duration)
    this.pump()
  }
  private bed(e:BedEvent){
    const ch=this.settings.bedChannel-1
    if(ch<0)return
    for(const m of [e.bass,...e.pad])this.out.note(ch,m,Math.round(72*(e.level??1)),e.time,e.duration,true)
    this.pump()
  }
  // Send what is due, the clock's pulses, and knob values. Runs every 25 ms while connected.
  pump(){
    const c=this.env.transport.clock()
    if(c&&this.port){
      const stamp=(t:number)=>midiTime(t,c.pair),until=c.now+sendAhead
      this.out.pump(until,stamp)
      const playing=this.sending()&&this.settings.clock&&this.env.transport.playing()
      if(playing&&!this.wasPlaying)this.clock.begin(Math.max(c.now,this.env.transport.origin()),this.env.transport.bpm(),stamp)
      if(!playing&&this.wasPlaying)this.clock.end(c.now,stamp)
      this.wasPlaying=playing
      this.clock.pump(until,this.env.transport.bpm(),stamp)
    }
  }
  tick(){
    this.pump()
    if(this.live)this.steady(this.env.now())
    if(!this.smoother.idle())this.applyKnobs(this.env.now())
  }
  // The page is going away, or notes should stop leaving: end what was sent.
  hush(){this.stopSending()}
  private stopSending(){
    const c=this.env.transport.clock(),stamp=this.stamp()
    this.out.stop(c?.now??0,stamp)
    if(this.wasPlaying)this.clock.end(c?.now??0,stamp)
    this.wasPlaying=false
  }
  // Panic: end every note this page sent, then sustain off, All sound off and All notes off on every channel.
  panic(){
    const c=this.env.transport.clock(),stamp=this.stamp()
    this.out.stop(c?.now??0,stamp)
    const at=this.env.now()
    for(const m of panicMessages())try{this.port?.send?.(m,at)}catch{/* gone */}
    this.release()
  }
}
