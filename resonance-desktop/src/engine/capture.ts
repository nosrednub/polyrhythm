import type {Player} from './audio.ts'
import {mountOrbits} from '../visualizers/orbits.ts'
import {viewsReady} from '../visualizers/registry.ts'

type SaveWindow = Window & {
  showSaveFilePicker?:(options:{suggestedName:string})=>Promise<FileSystemFileHandle>
}
export const directSave=typeof (window as SaveWindow).showSaveFilePicker==='function'
export function codec(video:boolean){
  const choices=video?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus']:['audio/webm;codecs=opus']
  return choices.find(type=>window.MediaRecorder?.isTypeSupported(type))
}
export interface CaptureOptions {
  height:number
  fps:number
  seconds:number
  disk:boolean
}
export interface Session {stop:()=>void}
export function download(blob:Blob,name:string){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
export async function capture(player:Player,options:CaptureOptions,
  progress:(elapsed:number,bytes:number)=>void,done:(message:string)=>void):Promise<Session>{
  const {height,fps,disk,seconds}=options
  const mimeType=codec(!!height)
  if(!mimeType)throw Error('WebM recording unavailable. Try desktop Chrome.')
  const name='Resonance-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm'
  const handle=disk?await (window as SaveWindow).showSaveFilePicker!({suggestedName:name}):undefined
  await player.unlock()
  const mixer=player.mixer!
  const tap=mixer.ctx.createMediaStreamDestination()
  // Record the final output through a gain that fades in and out, so the file
  // starts and ends without a click.
  const level=mixer.ctx.createGain()
  level.gain.value=0
  mixer.ceiling.connect(level).connect(tap)
  const stream=tap.stream
  let disposeView=()=>{}
  let writer:FileSystemWritableFileStream|undefined
  let interval=0
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
  function cleanup(){
    clearInterval(interval)
    disposeView()
    stream.getTracks().forEach(track=>track.stop())
    mixer.ceiling.disconnect(level)
    level.disconnect()
  }
  try{
    if(height){
      // The video opens on the scene's own view, even if its module is still on its way (registry.ts).
      await viewsReady(player.played??player.score)
      const canvas=document.createElement('canvas')
      canvas.height=height;canvas.width=height*16/9
      disposeView=mountOrbits(canvas,player,document.createElement('span'),document.createElement('div'),true)
      stream.addTrack(canvas.captureStream(fps).getVideoTracks()[0])
    }
    const recorder=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:192000,
      ...(height?{videoBitsPerSecond:(height===1080?8000000:4000000)*fps/30}:{})})
    writer=await handle?.createWritable()
    const chunks:Blob[]=[]
    let bytes=0,queued=0,failed=false,reason=''
    let pending=Promise.resolve()
    const stop=()=>{
      if(recorder.state!=='inactive')recorder.stop()
      clearInterval(interval)
    }
    // A user or time-limit stop fades the tap out first; failures stop at once.
    let ending=false
    const finish=()=>{
      if(ending)return
      ending=true
      clearInterval(interval)
      const now=mixer.ctx.currentTime
      level.gain.cancelScheduledValues(now)
      level.gain.setValueAtTime(level.gain.value,now)
      level.gain.linearRampToValueAtTime(0,now+.03)
      setTimeout(stop,80)
    }
    recorder.ondataavailable=({data})=>{
      if(!data.size||failed)return
      bytes+=data.size
      if(writer){
        queued+=data.size
        pending=pending.then(async()=>{
          if(!failed)await writer!.write(data)
          queued-=data.size
        }).catch(()=>{failed=true;stop()})
      }else chunks.push(data)
      if(queued>64000000||(!writer&&bytes>=256000000)){
        reason=writer?'Disk too slow. ':'Download size limit reached. '
        stop()
      }
    }
    recorder.onerror=()=>{reason='Encoder interrupted. ';stop()}
    recorder.onstop=async()=>{
      cleanup()
      await pending
      let message=''
      try{
        if(!bytes||failed)throw Error()
        if(writer)await writer.close()
        else download(new Blob(chunks,{type:mimeType}),name)
        message=reason+(writer?'Saved ':'Download requested for ')+(handle?.name??name)
      }catch{
        await writer?.abort().catch(()=>{})
        message='Recording could not be saved. Check disk space and permissions.'
      }finally{
        window.removeEventListener('beforeunload',warn)
        done(message)
      }
    }
    recorder.start(1000)
    const now=mixer.ctx.currentTime
    level.gain.setValueAtTime(0,now)
    level.gain.linearRampToValueAtTime(1,now+.03)
    window.addEventListener('beforeunload',warn)
    const start=performance.now()
    interval=window.setInterval(()=>{
      const elapsed=(performance.now()-start)/1000
      progress(elapsed,bytes)
      if(seconds&&elapsed>=seconds)finish()
    },250)
    return {stop:finish}
  }catch(error){
    cleanup()
    await writer?.abort().catch(()=>{})
    throw error
  }
}
