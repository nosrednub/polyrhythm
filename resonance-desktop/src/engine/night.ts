// Night mode (Screen saver, Wind down, Sleep sounds): the pure pieces the Mixer, the Player
// and the Night overlay share. No imports beyond types, so the portable player can bundle it.
// Night is a temporary overlay on playback: the saved scene is never edited. See
// docs/plans/sleep-and-screensaver.md.
import type {Score} from './score.ts'

export const nightPresets=['Screen saver','Wind down','Sleep sounds'] as const
export type NightPreset=typeof nightPresets[number]

// The gentle-sound profile, applied by the Mixer to every strike while Night is on.
export interface NightSound {
  // Attack floor in ms (rendered buffers ramp in over it too).
  attack:number
  // Highest MIDI note; anything above drops by octaves until it fits.
  ceiling:number
  // Coincidence strum: the longest spread of notes that land together, in seconds.
  strum:number
  // Note starts allowed in any one second.
  cap:number
  // Master low-pass (Hz) at the start, and where Wind down's descent takes it.
  lowpass:number
  lowpassEnd?:number
}
export const nightSounds:Record<NightPreset,NightSound>={
  'Screen saver':{attack:80,ceiling:96,strum:.12,cap:10,lowpass:4000},
  'Wind down':{attack:100,ceiling:91,strum:.16,cap:6,lowpass:3500,lowpassEnd:1600},
  'Sleep sounds':{attack:140,ceiling:86,strum:.2,cap:4,lowpass:3000},
}
// The joint fade of picture and sound at the end of the timer, in minutes.
export const nightFadeMinutes:Record<NightPreset,number>={'Screen saver':5,'Wind down':10,'Sleep sounds':20}
// Timer choices in minutes; 0 is "All night (quiet)" (Screen saver and Sleep sounds only).
export const nightMinutes=[15,30,45,60,90,0] as const
export function nightTimerChoices(preset:NightPreset){return nightMinutes.filter(m=>m||preset!=='Wind down')}
// Level that "All night (quiet)" settles at after its fade (about -8 dB), and keeps.
export const nightQuietFloor=.4

// A timer on the audio clock. floor 0: the level reaches silence at `end` and playback stops.
// floor > 0: the level settles at `floor` at `end` and playback continues.
export interface NightTimer {start:number;fadeStart:number;end:number;floor:number}
export function nightTimer(preset:NightPreset,minutes:number,start:number):NightTimer{
  if(!minutes){
    const fade=nightFadeMinutes[preset]*60
    return {start,fadeStart:start,end:start+fade,floor:nightQuietFloor}
  }
  const total=minutes*60,fade=Math.min(nightFadeMinutes[preset]*60,total/2)
  return {start,fadeStart:start+total-fade,end:start+total,floor:0}
}
// Level of picture and sound at audio time t: 1 until the fade, then down to the floor.
// To silence: a cubic (about -18 dB half-way, -60 dB at 90 %), so the last minutes are
// barely there rather than a cliff. To the quiet floor: a raised cosine.
export function nightLevel(timer:NightTimer,t:number){
  if(t<=timer.fadeStart)return 1
  if(t>=timer.end)return timer.floor
  const u=(t-timer.fadeStart)/(timer.end-timer.fadeStart)
  return timer.floor?timer.floor+(1-timer.floor)*(.5+.5*Math.cos(Math.PI*u)):(1-u)**3
}
// The same curve sampled for AudioParam.setValueCurveAtTime over [from, end].
export function nightCurve(timer:NightTimer,from=timer.fadeStart,points=1025){
  return Float32Array.from({length:points},(_,i)=>nightLevel(timer,from+(timer.end-from)*i/(points-1)))
}
// Whether the timer has run out and playback should stop.
export function nightOver(timer:NightTimer,t:number){return !timer.floor&&t>=timer.end}
// The pitch ceiling: very high notes drop by octaves until they fit.
export function nightPitch(midi:number,ceiling=Infinity){
  while(midi>ceiling)midi-=12
  return midi
}

// Peak and coincidence guard. Notes that land within 20 ms of a group's first note join the
// group: the k-th is delayed by strum x (1 - e^(-k/4)) (at least 20 ms after the first), so a
// 30-voice alignment rolls over about the full strum instead of striking at once, and its
// level is scaled by 1/sqrt(k+1), so the sum grows like sqrt(log n) instead of n: ducked, not
// accented. Starts beyond `cap` in any one second (counted at the strummed times) are dropped.
// Deterministic: the same strikes in the same order give the same result.
export class NightGuard {
  group={t:-Infinity,k:0}
  onsets:number[]=[]
  strum:number
  cap:number
  constructor(strum=.12,cap=10){this.strum=strum;this.cap=cap}
  // Where and how loud a strike scheduled at t should play, or undefined to drop it.
  place(t:number):{at:number;gain:number}|undefined{
    const g=this.group
    if(Math.abs(t-g.t)>.02){g.t=t;g.k=0}else g.k++
    const k=g.k,at=k?t+Math.max(.02,this.strum*(1-Math.exp(-k/4))):t
    // Forget onsets that can no longer share a one-second window with this one.
    if(this.onsets.length>4*this.cap)this.onsets=this.onsets.filter(x=>x>at-2)
    const near=this.onsets.filter(x=>x>at-1&&x<at+1)
    // Every one-second window holding this start must keep at most `cap` starts. The fullest
    // such window begins at an earlier start within a second, or at this one.
    if(near.length>=this.cap)for(const x of [...near.filter(x=>x<=at),at]){
      let n=1
      for(const y of near)if(y>=x&&y<x+1)n++
      if(n>this.cap)return undefined
    }
    this.onsets.push(at)
    return {at,gain:1/Math.sqrt(k+1)}
  }
  reset(){this.group={t:-Infinity,k:0};this.onsets=[]}
}
// Strum order: strikes that land together sound low to high, like a slow roll. Sorts in place
// by time; within each cluster (starts within 20 ms of its first) by pitch, then voice.
export function nightOrder<T extends {t:number;midi:number;i:number}>(hits:T[]){
  hits.sort((a,b)=>a.t-b.t||a.i-b.i)
  for(let a=0;a<hits.length;){
    let b=a+1
    while(b<hits.length&&hits[b].t-hits[a].t<=.02)b++
    if(b-a>1){
      const cluster=hits.slice(a,b).sort((x,y)=>x.midi-y.midi||x.i-y.i)
      for(let j=a;j<b;j++)hits[j]=cluster[j-a]
    }
    a=b
  }
  return hits
}

// What the night picture asks of the stage renderer.
export interface NightPicture {flash:number;fps:number;black:boolean}
// A running Night session, as the Player sees it. `derive` turns the scene into what plays at
// audio time t (slower, sparser, quieter); `stage` changes whenever that result would.
export interface NightSession {
  preset:NightPreset
  sound:NightSound
  timer:NightTimer
  picture:NightPicture
  derive(s:Score,t:number):Score
  stage(t:number):number
  // Picture brightness (0-1) at t, before the user's brightness setting.
  light(t:number):number
  ended?:boolean
}
