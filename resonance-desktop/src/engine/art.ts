import {effectiveSpeed,type Score} from './score.ts'
import {shapeUnfold} from './unfold.ts'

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
  // Per-shape sound, mix and look (Music, Mix and Visuals with the shape picked), each absent until set.
  // own: the settings this shape keeps when the scene's change (shapeOwnKeys). pan: added to every
  // voice's pan. send: % of its notes sent to the effects (reverb, echo, chorus, reflections); 100
  // is the scene's, 0 dry, 200 twice as wet.
  own?:ShapeOwnKey[];pan?:number;send?:number
}
export const artOrigin:ArtLayer={id:0,title:'Main',x:0,y:0,sx:1,sy:1,angle:0,
  repeats:1,shrink:85,spin:0,dx:0,dy:0,rate:1,level:100,transpose:0,hidden:false,mute:false}
export const maxArtLayers=12
export function artLayers(s:Score){return s.stack??[artOrigin]}
export function duplicateArt(s:Score,from:ArtLayer):ArtLayer{
  // A shape layer holds voices or a pattern: a Conversation or a Harmonograph copies as its voices,
  // the conversation or harmonograph kept. Solo and lock (Layers) stay with the original.
  const {stack,conversation,harmonograph,piece,unfold:_unfold,unfoldStack:_order,...content}=from.content??s,{solo:_solo,lock:_lock,...layer}=from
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
  const source=layer.content,unfold=shapeUnfold(master,layer.id)
  const score:Score={...source,...unfold?{unfold}:{},slowdown:1/(effectiveSpeed(master)*layer.rate),
    scale:master.scale,root:master.root,octave:master.octave,progression:master.progression,
    duckDepth:master.duckDepth,duckRecovery:master.duckRecovery,
    notesLevel:master.notesLevel,resonance:master.resonance}
  return {score,ratio:score.bpm*effectiveSpeed(score)/(master.bpm*effectiveSpeed(master))}
}
// Settings a shape follows from the scene unless it keeps its own (ArtLayer.own). A scene-wide edit
// copies them into every shape that does not. Harmony set with the shape picked is its own.
export const sharedMusic=['overlay','blend','attack','release','mode','harmony','melodyShape'] as const
// The instrument and the look were each shape's before they were shared, so one that differs from the
// scene's is the shape's own, listed or not (older scenes, also those that already list Music settings).
export const shapeLook=['palette','trail','glow','links','chains','pitchLayout','shareRings','cueSeconds'] as const
export const shapeApart=['sound',...shapeLook] as const
export const shapeKeys=['sound',...sharedMusic,...shapeLook] as const
export type ShapeOwnKey=typeof shapeApart[number]|typeof sharedMusic[number]
// An absent look setting draws as its default, so the two count as the same.
const lookDefaults:Partial<Score>={pitchLayout:'Low inside',cueSeconds:2}
const sameSetting=(master:Score,content:Score,k:ShapeOwnKey)=>(content[k]??lookDefaults[k]??null)===(master[k]??lookDefaults[k]??null)
// What a shape keeps for itself.
export function shapeOwnKeys(master:Score,a:ArtLayer):ShapeOwnKey[]{
  const c=a.content
  if(!c)return []
  return shapeKeys.filter(k=>a.own?.includes(k)||(shapeApart as readonly string[]).includes(k)&&!sameSetting(master,c,k))
}
// A shape's own list after a change: absent when empty, so an untouched scene stays byte for byte as it was.
function withOwn(a:ArtLayer,own:ShapeOwnKey[]):ArtLayer{
  const {own:_own,...rest}=a
  return own.length?{...rest,own:shapeKeys.filter(k=>own.includes(k))}:rest
}
// A scene-wide edit. keys: which of its settings reach the shapes.
export function shareScene(s:Score,patch:Partial<Score>,shared:readonly ShapeOwnKey[]=shapeKeys):Score{
  const keys=shared.filter(k=>k in patch),next={...s,...patch}
  if(!keys.length||!s.stack)return next
  // A shape keeps what it owns; the first shared edit writes that list down, so the scene
  // reaching the same value later never makes a kept setting follow it again.
  return {...next,stack:s.stack.map(a=>{
    if(!a.content)return a
    const own=shapeOwnKeys(s,a),take=keys.filter(k=>!own.includes(k))
    const content=take.length?{...a.content,...Object.fromEntries(take.map(k=>[k,patch[k]]))}:a.content
    const kept=own.length===(a.own?.length??0)?a:withOwn(a,own)
    return content===a.content?kept:{...kept,content}
  })}
}
// An edit to one shape: the shared settings it changes, and those in keep, become its own.
export function editShape(s:Score,id:number,patch:Partial<Score>,keep:readonly ShapeOwnKey[]=[]):Score{
  return {...s,stack:artLayers(s).map(a=>{
    if(a.id!==id||!a.content)return a
    const changed=shapeKeys.filter(k=>keep.includes(k)||k in patch&&patch[k]!==a.content![k]),own=shapeOwnKeys(s,a)
    const next={...a,content:{...a.content,...patch}}
    return changed.length?withOwn(next,[...own,...changed]):next
  })}
}
// Reset to scene: the shape follows the scene's settings again, and its pan and effects send.
export function resetShape(s:Score,id:number,keys:readonly ShapeOwnKey[],art:readonly ('pan'|'send'|'transpose')[]=[]):Score{
  return {...s,stack:artLayers(s).map(a=>{
    if(a.id!==id||!a.content)return a
    const next:ArtLayer={...a,content:{...a.content,...Object.fromEntries(keys.map(k=>[k,s[k]]))}}
    for(const k of art)if(k==='transpose')next.transpose=0;else delete next[k]
    return withOwn(next,shapeOwnKeys(s,a).filter(k=>!keys.includes(k)))
  })}
}
// How a shape's setting relates to the scene's: its own, the scene's, or (Music in an older scene,
// not yet edited) a different value the next scene-wide edit will replace.
export function shapeSetting(master:Score,a:ArtLayer,key:ShapeOwnKey):'own'|'scene'|'differs'{
  if(!a.content)return 'scene'
  return shapeOwnKeys(master,a).includes(key)?'own':sameSetting(master,a.content,key)?'scene':'differs'
}
// Individual-voice solos silence the bass and pad. Any solo, shape, voice, group or part, silences shapes without one.
export function voiceSolo(s:Score){return !s.ensemble&&s.layers.some((v,i)=>v.solo&&i<s.count)}
export function soloShapes(master:Score){
  const on=artLayers(master).filter(a=>{const c=a.content??master;return !a.mute&&a.level&&(a.solo||voiceSolo(c)||(c.ensemble?.soloGroup??(c.conversation??c.harmonograph??c.piece)?.soloPart)!==undefined)})
  return on.length?new Set(on.map(a=>a.id)):undefined
}
