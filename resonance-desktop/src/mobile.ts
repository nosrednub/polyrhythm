// Browser and device glue for phones and tablets. Kept out of the engine so the
// portable player and the node tests never load it.
import type {Player} from './engine/audio.ts'
import type {Softness} from './engine/soft.ts'

type SessionNavigator=Navigator&{audioSession?:{type:string}}
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
export const isIOS=()=>ios
let silence:HTMLAudioElement|undefined

// A tiny silent WAV so no audio file ships with the app.
function silentWav(){
  const rate=8000,samples=rate/2,data=new Uint8Array(44+samples),view=new DataView(data.buffer)
  const text=(at:number,s:string)=>[...s].forEach((c,i)=>data[at+i]=c.charCodeAt(0))
  text(0,'RIFF');view.setUint32(4,36+samples,true);text(8,'WAVEfmt ')
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true)
  view.setUint32(24,rate,true);view.setUint32(28,rate,true);view.setUint16(32,1,true);view.setUint16(34,8,true)
  text(36,'data');view.setUint32(40,samples,true);data.fill(128,44)
  return URL.createObjectURL(new Blob([data],{type:'audio/wav'}))
}

// iOS plays Web Audio on the "ambient" channel, which the ring/silent switch mutes.
// Safari 17+ lets a page ask for the playback category directly. Older iOS moves the
// page to playback when an HTML media element is playing, so a silent loop runs while
// the studio plays. Call inside the Play gesture: iOS only starts media from a tap.
export function audioSession(playing:boolean){
  const session=(navigator as SessionNavigator).audioSession
  if(session){
    if(playing)try{session.type='playback'}catch{/* read-only in some builds */}
    return
  }
  if(!ios)return
  if(!playing){silence?.pause();return}
  if(!silence){
    silence=new Audio(silentWav())
    silence.loop=true
    silence.setAttribute('playsinline','')
  }
  void silence.play().catch(()=>{/* the next tap tries again */})
}

export function canFullscreen(){
  return !!document.documentElement.requestFullscreen&&document.fullscreenEnabled!==false
}

// Touch devices freeze background pages and throttle timers, which would starve the
// lookahead scheduler. When the page is hidden there, pause the way the Pause button
// does (sounding notes release over a short envelope), then suspend the context to
// save battery. Desktop keeps playing in background tabs as before.
// A phone call or another app can also interrupt the context (iOS reports the
// non-standard 'interrupted' state); the transport pauses so it does not run ahead.
export function watchLifecycle(player:Player,paused:(message:string)=>void){
  const watched=new WeakSet<AudioContext>()
  // As it was at the last tap too: a tablet stops reporting touch when a mouse connects.
  let timer=0,touch=isTouch()
  function hide(){
    if(!touch&&!isTouch())return
    if(player.playing||player.starting){player.pause();audioSession(false);paused('Paused in the background. Tap Play to continue.')}
    const ctx=player.mixer?.ctx
    clearTimeout(timer)
    timer=window.setTimeout(()=>{if(document.hidden&&ctx?.state==='running'&&!player.playing)void ctx.suspend().catch(()=>{})},400)
  }
  function watch(){
    const ctx=player.mixer?.ctx
    if(!ctx||watched.has(ctx))return
    watched.add(ctx)
    ctx.addEventListener('statechange',()=>{
      // A context replaced after a failed start closes later; only the current one counts.
      if(ctx!==player.mixer?.ctx)return
      if(ctx.state!=='running'&&player.playing&&!document.hidden){
        player.pause();audioSession(false)
        paused('Audio was interrupted. Tap Play to resume.')
      }
    })
  }
  const visibility=()=>{if(document.hidden)hide();else watch()}
  // The mixer is created by the first Play, so start watching it after any tap.
  const tapped=()=>{touch=isTouch();setTimeout(watch,0)}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',hide)
  document.addEventListener('click',tapped,true)
  return ()=>{
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',hide)
    document.removeEventListener('click',tapped,true)
  }
}

// Settings of this device, never of a scene. Storage is optional; '' is the default, and keeps nothing.
function kept(key:string){try{return localStorage.getItem(key)??''}catch{return ''}}
function keep(key:string,v:string){try{if(v)localStorage.setItem(key,v);else localStorage.removeItem(key)}catch{/* storage is optional */}}
// Sound delay (Mix): what this device's speaker adds beyond what the browser reports, in ms.
const delayKey='resonance.soundDelay'
export const longestDelay=600
export function readDelay(){return Math.max(0,Math.min(longestDelay,Math.round(+kept(delayKey))||0))}
export function writeDelay(ms:number){keep(delayKey,ms?String(ms):'')}
// Headphones (Mix): each note from its own direction (engine/headphones.ts). Kept on the device, as it suits headphones and not a car.
const headphonesKey='resonance.headphones'
export function readHeadphones(){return kept(headphonesKey)==='on'}
export function writeHeadphones(on:boolean){keep(headphonesKey,on?'on':'')}
// Softer high notes (Mix): how much of their bite high notes lose (engine/soft.ts); '' is Off.
const softKey='resonance.softHighs'
export function readSoft():Softness|''{const v=kept(softKey);return v==='Soft'||v==='Softest'?v:''}
export function writeSoft(v:Softness|''){keep(softKey,v)}
export const isTouch=()=>matchMedia('(hover:none) and (pointer:coarse)').matches

// Keep the screen on while a phone plays, or Night anywhere (Screen Wake Lock). The browser drops the lock
// whenever the page is hidden and may refuse it, so it is asked for again when the page comes back and on each tap. Reports 'on',
// 'off' (dropped, e.g. while hidden), 'refused' (the browser said no, e.g. low battery) or
// 'unsupported'. Returns a function that releases the lock and stops asking.
export type AwakeStatus='on'|'off'|'refused'|'unsupported'
type Sentinel={released:boolean;release():Promise<void>;addEventListener(type:'release',f:()=>void):void}
export function keepAwake(report:(status:AwakeStatus)=>void){
  const lock=(navigator as Navigator&{wakeLock?:{request(type:'screen'):Promise<Sentinel>}}).wakeLock
  if(!lock){report('unsupported');return ()=>{}}
  let active=true,sentinel:Sentinel|undefined,asking=false
  async function ask(){
    if(!active||asking||document.visibilityState!=='visible'||sentinel&&!sentinel.released)return
    asking=true
    try{
      const s=await lock!.request('screen')
      if(!active){void s.release().catch(()=>{});return}
      sentinel=s
      report('on')
      s.addEventListener('release',()=>{if(active&&sentinel===s)report('off')})
    }catch{if(active)report('refused')}
    finally{asking=false}
  }
  const visible=()=>{if(document.visibilityState==='visible')void ask()}
  document.addEventListener('visibilitychange',visible)
  document.addEventListener('pointerup',visible,true)
  void ask()
  return ()=>{
    active=false
    document.removeEventListener('visibilitychange',visible)
    document.removeEventListener('pointerup',visible,true)
    void sentinel?.release().catch(()=>{})
    sentinel=undefined
  }
}
