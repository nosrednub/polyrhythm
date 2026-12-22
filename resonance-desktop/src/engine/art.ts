import {effectiveSpeed,type Score} from './score.ts'

// The original score remains the conductor. Other layers own a snapshot
// of the shape, voices and rhythm, never a nested document.
export interface ArtLayer {
  id:number; title:string; content?:Score
  x:number;y:number;sx:number;sy:number;angle:number
  radial?:boolean;radius?:number;repeats:number;shrink:number;spin:number;dx:number;dy:number
  rate:number;level:number;transpose:number;hidden:boolean;mute:boolean
}
export const artOrigin:ArtLayer={id:0,title:'Main',x:0,y:0,sx:1,sy:1,angle:0,
  repeats:1,shrink:85,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false}
export const maxArtLayers=12
export function artLayers(s:Score){return s.stack??[artOrigin]}
export function duplicateArt(s:Score,layer:ArtLayer):ArtLayer{
  const {stack,...content}=layer.content??s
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
