// On-device diagnostics for phones without a remote inspector. Only runs with ?debug in
// the address, so normal visits never load the readout.
import type {Player} from './engine/audio.ts'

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
export function mountDebug(player:Player,canvas:HTMLCanvasElement){
  if(!debugging)return ()=>{}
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
      ...log].join('\n')
  },250)
  return ()=>{clearInterval(timer);box.remove()}
}
