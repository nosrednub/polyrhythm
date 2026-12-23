// On-device diagnostics for phones without a remote inspector. Only runs with ?debug in
// the address, so normal visits never load the readout.
import type {Player} from './engine/audio.ts'
import {talkCacheSize,talkCacheStats} from './engine/voice.ts'
import {conversationDrawn} from './visualizers/conversation.ts'
import {detailSetting} from './visualizers/detail.ts'
import {plateDrawn} from './visualizers/plate.ts'
import {seedsDrawn} from './visualizers/seeds.ts'
import {orreryDrawn} from './visualizers/orrery.ts'
import {epicyclesDrawn} from './visualizers/epicycles.ts'

export const debugging=typeof location!=='undefined'&&/[?&]debug\b/.test(location.search)
const log:string[]=[]
export function note(line:string){
  if(!debugging)return
  log.push(new Date().toISOString().slice(17,23)+' '+line)
  if(log.length>8)log.shift()
}
if(debugging){
  addEventListener('error',e=>note('error '+e.message))
  addEventListener('unhandledrejection',e=>note('reject '+String((e as PromiseRejectionEvent).reason)))
}
// What long sessions must keep bounded: the Mixer's voice maps, the rendered-note bank, recent
// strikes, the conversation caches and what the Conversation view drew in its last frame.
export function counters(player:Player){
  const m=player.mixer,s=player.played
  return {strikes:m?.strikes.size??0,voices:m?.voices.size??0,sources:m?.sources.size??0,starts:m?.starts.size??0,bed:m?.bed.size??0,
    cursor:player.cursor,beat:player.beat(),playing:player.playing,bank:m?.bank.cache.size??0,bankBytes:m?.bank.bytes??0,pending:m?.bank.pending.size??0,recent:player.recent.length,
    talk:s.conversation?talkCacheSize(s):talkCacheSize(),builds:talkCacheStats.builds,drawn:{...conversationDrawn},plate:{...plateDrawn},seeds:{...seedsDrawn},epicycles:{...epicyclesDrawn},orrery:{...orreryDrawn},detail:detailSetting.mode,
    // The model of the last note played on a MIDI keyboard (a user sound's carries its hash).
    hand:m?.handModel??''}
}
export function mountDebug(player:Player,canvas:HTMLCanvasElement){
  if(!debugging)return ()=>{}
  // Tests read the same counters as the readout.
  const hook=window as unknown as {__resonance?:{counters:()=>ReturnType<typeof counters>}}
  hook.__resonance={counters:()=>counters(player)}
  const box=document.createElement('pre')
  box.setAttribute('aria-label','Debug')
  box.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99;margin:0;padding:4px;font:10px/1.25 ui-monospace,monospace;'+
    'background:#000c;color:#8f8;pointer-events:none;white-space:pre-wrap'
  document.body.append(box)
  const timer=setInterval(()=>{
    const ctx=player.mixer?.ctx,vv=visualViewport,d=devicePixelRatio,m=canvas.getContext('2d')?.getTransform()
    box.textContent=[
      // The transport's beat: where Start, Restart and Jump to together or apart put the playhead.
      'beat '+player.beat().toFixed(3)+' ctx '+(ctx?ctx.state+' t='+ctx.currentTime.toFixed(2):'none')+' playing '+player.playing+' session '+
        ((navigator as Navigator&{audioSession?:{type:string}}).audioSession?.type??'-'),
      'canvas '+canvas.width+'x'+canvas.height+' css '+canvas.clientWidth+'x'+canvas.clientHeight+' dpr '+d+' xf '+m?.a+
        ' win '+innerWidth+'x'+innerHeight+(vv?' vv '+Math.round(vv.width)+'x'+Math.round(vv.height)+' s'+vv.scale.toFixed(2):''),
      'voices '+(player.mixer?.voices.size??0)+' strikes '+(player.mixer?.strikes.size??0)+' recent '+player.recent.length+
        ' talk '+talkCacheSize().memo+' drawn '+conversationDrawn.seeds+'/'+conversationDrawn.reflections+'/'+conversationDrawn.threads+' detail '+detailSetting.mode+' '+conversationDrawn.detail,
      ...plateDrawn.frames?['plate '+plateDrawn.grains+' grains '+plateDrawn.active+' modes '+plateDrawn.ms.toFixed(1)+' ms']:[],
      ...epicyclesDrawn.frames?['epicycles '+epicyclesDrawn.arms+' arms '+epicyclesDrawn.points+' points flashing '+epicyclesDrawn.flashing+' '+epicyclesDrawn.ms.toFixed(1)+' ms']:[],
      ...seedsDrawn.frames?['seeds '+seedsDrawn.placed+'/'+seedsDrawn.seeds+' glowing '+seedsDrawn.glowing+' '+seedsDrawn.ms.toFixed(1)+' ms']:[],
      ...orreryDrawn.frames?['orrery '+orreryDrawn.lines+' lines '+orreryDrawn.pairs+' pairs '+orreryDrawn.conjunctions+' line-ups '+orreryDrawn.ms.toFixed(1)+' ms']:[],
      ...log].join('\n')
  },250)
  return ()=>{clearInterval(timer);box.remove();delete hook.__resonance}
}
