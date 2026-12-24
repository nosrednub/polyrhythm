import {artLayers,type ArtLayer} from './art.ts'
import {type LadderGroup,type Score} from './score.ts'
import {talkParts} from './iris.ts'
import {penParts,penBassPart,maxPens} from './pendulum.ts'
import {pieceParts,pieceVoiceLane} from './piece.ts'
import {pieceVoices} from './pieces.ts'

// Layers panel (LayersPanel.tsx): the shape layers of a scene as a list, front first,
// and the voice or pattern groups inside each. Every action returns a new stack or a
// patch for one layer's own score, so each is one Undo step.

// What a layer is: "Orbits · 9 voices", "Pendulum path · 12 notes", "Drawn path · 8 notes".
export function describeLayer(c:Score){
  if(c.conversation)return 'Conversation · '+c.conversation.rings.length+' rings'
  if(c.harmonograph)return 'Harmonograph · '+c.harmonograph.pens+(c.harmonograph.pens===1?' pen':' pens')
  if(c.piece)return 'Pieces · '+c.piece.voices+(c.piece.voices===1?' variation voice':' variation voices')
  const p=c.ensemble
  if(p)return (p.anchors?'Drawn path':p.path+' path')+' · '+p.notes*p.groups+' notes'
  return (c.view??'Orbits')+' · '+c.count+(c.count===1?' voice':' voices')
}
export type LayerGroup={index:number;name:string;solo:boolean;muted:boolean;first:number;size:number}
// Voice groups of a clean ladder (lane order, only the shown voices), the groups of a pattern,
// the parts of a Conversation (canons beyond its count are left out), or the pens of a
// Harmonograph with its bass pen and bed (pens beyond its count, and a bass pen turned off, left out).
export function layerGroups(c:Score):LayerGroup[]{
  // A piece: its bass, inner voices and melody, and the variation voices that sing.
  const piece=c.piece
  if(piece)return pieceParts.map((name,j)=>({index:j,name,solo:piece.soloPart===j,muted:!!piece.parts?.[j]?.muted,first:j,size:1}))
    .filter(g=>g.index<pieceVoiceLane||g.index-pieceVoiceLane<pieceVoices(c))
  const pen=c.harmonograph
  if(pen)return penParts.map((name,j)=>({index:j,name,solo:pen.soloPart===j,muted:!!pen.parts?.[j]?.muted,first:j,size:1}))
    .filter(g=>g.index<penBassPart?g.index<Math.min(maxPens,pen.pens):g.index>penBassPart||pen.bass)
  const talk=c.conversation
  if(talk)return talkParts.map((name,j)=>({index:j,name,solo:talk.soloPart===j,muted:!!talk.parts?.[j]?.muted,first:j,size:1}))
    .filter(g=>g.index<1||g.index>4||g.index<=talk.canons)
  const p=c.ensemble
  if(p)return Array.from({length:p.groups},(_,g)=>({index:g,name:'Group '+(g+1)+' · '+p.notes*p.copies+' notes',
    solo:p.soloGroup===g,muted:!!p.groupLayers?.[g]?.muted,first:g,size:1}))
  if(!c.cleanLadder||!c.ladderGroups?.length)return []
  const out:LayerGroup[]=[],bands=c.ladderGroups.map((g,k)=>bandName(g,c.layers.slice(start(k),start(k)+g.size).every(v=>v.role==='Bass')))
  function start(k:number){return c.ladderGroups!.slice(0,k).reduce((a,x)=>a+x.size,0)}
  let first=0
  c.ladderGroups.forEach((g,index)=>{
    const size=Math.max(0,Math.min(g.size,c.count-first))
    if(size){
      // Bands of the same kind are numbered: High 1, High 2.
      const same=bands.filter(b=>b===bands[index]).length,band=bands[index]+(same>1?' '+(bands.slice(0,index).filter(b=>b===bands[index]).length+1):'')
      const voices=c.layers.slice(first,first+size)
      out.push({index,name:band+' · '+size+(size===1?' voice':' voices'),
        solo:voices.every(v=>v.solo),muted:voices.every(v=>v.muted),first,size})
    }
    first+=g.size
  })
  return out
}
function bandName(g:LadderGroup,bass:boolean){
  return bass?'Bass':g.above?'Low':g.kind==='chord'?'Arpeggio':g.kind==='spread'?'Spread':g.floor>=64?'High':'Middle'
}
// The first voice of a voice group, for Parts to select.
export function groupStart(c:Score,group:number){
  return layerGroups(c).find(g=>g.index===group)?.first??0
}
// Solo or mute a whole group. Voices: every voice in it, as Solo and Mute in Parts do one
// voice (a solo unmutes, a mute clears the solo). Patterns: Solo and Mute in Group part.
export function soloGroup(c:Score,group:number):Partial<Score>{
  const piece=c.piece
  if(piece){
    if(piece.soloPart===group)return {piece:{...piece,soloPart:undefined}}
    return {piece:{...piece,soloPart:group,parts:{...piece.parts,[group]:{...piece.parts?.[group],muted:false}}}}
  }
  const pen=c.harmonograph
  // Harmonograph parts: Solo and Mute in Parts (PenParts).
  if(pen){
    if(pen.soloPart===group)return {harmonograph:{...pen,soloPart:undefined}}
    return {harmonograph:{...pen,soloPart:group,parts:{...pen.parts,[group]:{...pen.parts?.[group],muted:false}}}}
  }
  const talk=c.conversation
  // Conversation parts: Solo and Mute in Parts (TalkParts).
  if(talk){
    if(talk.soloPart===group)return {conversation:{...talk,soloPart:undefined}}
    return {conversation:{...talk,soloPart:group,parts:{...talk.parts,[group]:{...talk.parts?.[group],muted:false}}}}
  }
  const p=c.ensemble
  if(p){
    if(p.soloGroup===group)return {ensemble:{...p,soloGroup:undefined}}
    const own=p.groupLayers?.[group]??{}
    return {ensemble:{...p,soloGroup:group,groupLayers:{...p.groupLayers,[group]:{...own,muted:false}}}}
  }
  const g=layerGroups(c).find(v=>v.index===group)
  return g?soloVoices(c,Array.from({length:g.size},(_,j)=>g.first+j)):{}
}
// Voices heard alone, or no longer: one, or a whole group.
export function soloVoices(c:Score,members:number[]):Partial<Score>{
  const on=!members.every(i=>c.layers[i].solo)
  return {layers:c.layers.map((v,j)=>members.includes(j)?{...v,solo:on,...on?{muted:false}:{}}:v)}
}
export function muteGroup(c:Score,group:number):Partial<Score>{
  const piece=c.piece
  if(piece){
    const own=piece.parts?.[group]??{}
    return {piece:{...piece,soloPart:piece.soloPart===group?undefined:piece.soloPart,parts:{...piece.parts,[group]:{...own,muted:!own.muted}}}}
  }
  const pen=c.harmonograph
  if(pen){
    const own=pen.parts?.[group]??{}
    return {harmonograph:{...pen,soloPart:pen.soloPart===group?undefined:pen.soloPart,parts:{...pen.parts,[group]:{...own,muted:!own.muted}}}}
  }
  const talk=c.conversation
  if(talk){
    const own=talk.parts?.[group]??{}
    return {conversation:{...talk,soloPart:talk.soloPart===group?undefined:talk.soloPart,parts:{...talk.parts,[group]:{...own,muted:!own.muted}}}}
  }
  const p=c.ensemble
  if(p){
    const own=p.groupLayers?.[group]??{}
    return {ensemble:{...p,soloGroup:p.soloGroup===group?undefined:p.soloGroup,groupLayers:{...p.groupLayers,[group]:{...own,muted:!own.muted}}}}
  }
  const g=layerGroups(c).find(v=>v.index===group)
  if(!g)return {}
  const on=!g.muted
  return {layers:c.layers.map((v,j)=>j>=g.first&&j<g.first+g.size?{...v,muted:on,...on?{solo:false}:{}}:v)}
}
// The eye: shown or hidden, the drawing only (Layer visibility). The speaker beside it mutes the
// strikes (Mute layer). Until 2026-12-22 the eye did both, so an older scene's eye-off layer
// is hidden and muted, and the speaker turns its sound back on.
export const layerVisible=(a:ArtLayer)=>!a.hidden
export function setLayer(s:Score,id:number,values:Partial<ArtLayer>):ArtLayer[]{
  return artLayers(s).map(a=>{
    if(a.id!==id)return a
    const next={...a,...values}
    // Solo and lock are stored only while on, so turning one off leaves the scene as it was.
    if(!next.solo)delete next.solo
    if(!next.lock)delete next.lock
    return next
  })
}
export function toggleEye(s:Score,id:number){
  const a=artLayers(s).find(v=>v.id===id)!
  return setLayer(s,id,{hidden:!a.hidden})
}
export function toggleMute(s:Score,id:number){
  const a=artLayers(s).find(v=>v.id===id)!
  return setLayer(s,id,{mute:!a.mute})
}
// Move a layer to another place in the list (0 is the front row). The stack is drawn back to front.
export function moveLayer(s:Score,id:number,row:number){
  const stack=artLayers(s),from=stack.findIndex(a=>a.id===id)
  const to=Math.max(0,Math.min(stack.length-1,stack.length-1-row))
  if(from<0||from===to)return
  const next=stack.slice()
  next.splice(to,0,...next.splice(from,1))
  return next
}
// A locked layer the edit would change or remove, if any. Reordering keeps it as it is.
export function lockedBy(before:ArtLayer[],after:ArtLayer[]){
  for(const a of before){
    if(!a.lock)continue
    const b=after.find(v=>v.id===a.id)
    if(!b||JSON.stringify(a)!==JSON.stringify(b))return a
  }
}
export const lockedText=(a:ArtLayer)=>a.title+' is locked. Unlock it in Layers to edit it.'
