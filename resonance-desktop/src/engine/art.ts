import {effectiveSpeed,type Score} from './score.ts'

// The original score remains the conductor. Other layers own a snapshot
// of the shape, voices and rhythm, never a nested document.
export interface ArtLayer {
  id:number; title:string; content?:Score
  x:number;y:number;sx:number;sy:number;angle:number
  radial?:boolean;radius?:number;repeats:number;shrink:number;spin:number;dx:number;dy:number
  rate:number;level:number;transpose:number;hidden:boolean;mute:boolean
  // Layers panel, stored only while on (absent: as before). solo: any solo silences the shapes
  // without one. lock: Rhythm, Parts, Visuals, Edit shapes and the stage leave the layer alone.
  solo?:boolean;lock?:boolean
}
export const artOrigin:ArtLayer={id:0,title:'Main',x:0,y:0,sx:1,sy:1,angle:0,
  repeats:1,shrink:85,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false}
export const maxArtLayers=12
export function artLayers(s:Score){return s.stack??[artOrigin]}
export function duplicateArt(s:Score,from:ArtLayer):ArtLayer{
  // A shape layer holds voices or a pattern: a Conversation or a Harmonograph copies as its voices,
  // the conversation or harmonograph kept. Solo and lock (Layers) stay with the original.
  const {stack,conversation,harmonograph,piece,...content}=from.content??s,{solo:_solo,lock:_lock,...layer}=from
  if(conversation)content.savedConversation=conversation
  if(harmonograph)content.savedHarmonograph=harmonograph
  if(piece)content.savedPiece=piece
  const id=Math.max(...artLayers(s).map(v=>v.id))+1
  return {...layer,id,title:'Shape '+(id+1),content:structuredClone(content),
    x:Math.min(1.5,layer.x+.22),y:Math.min(1.5,layer.y+.12),hidden:false,
    sx:Math.max(.08,layer.sx*.8),sy:Math.max(.08,layer.sy*.8),level:Math.round(layer.level*.65)}
}
export function artTransform(layer:ArtLayer,j:number){
  const scale=(layer.shrink/100)**j
  const turn=j*2*Math.PI/layer.repeats,r=layer.repeats===1?0:layer.radius??.4
  const x=layer.x+(layer.radial?r*Math.sin(turn):j*layer.dx)
  const y=layer.y+(layer.radial?-r*Math.cos(turn):j*layer.dy)
  return {x,y,sx:layer.sx*scale,sy:layer.sy*scale,
    angle:(layer.angle+j*layer.spin)*Math.PI/180}
}
export function artClock(master:Score,layer:ArtLayer){
  if(!layer.content)return {score:master,ratio:1}
  const source=layer.content
  const score={...source,slowdown:1/(effectiveSpeed(master)*layer.rate),
    scale:master.scale,root:master.root,octave:master.octave,progression:master.progression,
    duckDepth:master.duckDepth,duckRecovery:master.duckRecovery,
    notesLevel:master.notesLevel,resonance:master.resonance}
  return {score,ratio:score.bpm*effectiveSpeed(score)/(master.bpm*effectiveSpeed(master))}
}
// Music settings the shapes follow. A Music edit copies them into every shape, so old scenes keep their sound until edited. Instrument stays per shape; Harmony set in Rhythm stays per shape.
export const sharedMusic=['overlay','blend','attack','release','mode','harmony','melodyShape'] as const
export function shareMusic(s:Score,patch:Partial<Score>):Score{
  const keys=sharedMusic.filter(k=>k in patch),next={...s,...patch}
  return keys.length&&s.stack?{...next,stack:s.stack.map(a=>a.content?{...a,content:{...a.content,...Object.fromEntries(keys.map(k=>[k,patch[k]]))}}:a)}:next
}
// Individual-voice solos silence the bass and pad. Any solo, shape, voice or group, silences shapes without one.
export function voiceSolo(s:Score){return !s.ensemble&&s.layers.some((v,i)=>v.solo&&i<s.count)}
export function soloShapes(master:Score){
  const on=artLayers(master).filter(a=>{const c=a.content??master;return !a.mute&&a.level&&(a.solo||voiceSolo(c)||c.ensemble?.soloGroup!==undefined)})
  return on.length?new Set(on.map(a=>a.id)):undefined
}
