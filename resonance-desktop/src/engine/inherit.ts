// Instrument (Music) is what Inherit plays. Which parts of the main layer play it, read by the
// same rule as the Mixer (audio.ts): a part plays Instrument when its sound is Inherit, except a
// Drum (an inheriting Drum voice plays Sine, and Ticks that inherit are a woody tock).
// Not in the player.
import {layerGroups} from './stack.ts'
import {talkPart} from './voice.ts'
import {penPart} from './harmonograph.ts'
import {piecePart} from './pieces.ts'
import {pieceParts,type PiecePart} from './piece.ts'
import {talkParts,talkTicks,type ConversationPart} from './iris.ts'
import {penParts,type PenPart} from './pendulum.ts'
import type {Layer,Score} from './score.ts'

export interface InheritUse {plays:number;of:number;noun:string}
// Shown parts only: the voices in play, the groups, a Conversation's parts (canons beyond
// its count left out) or a Harmonograph's (pens beyond its count and an unused bass pen left out).
function shownParts(s:Score){
  let parts:{sound:string;drum?:boolean}[],noun='parts'
  if(s.conversation)parts=layerGroups(s).map(g=>({sound:talkPart(s,g.index).sound,drum:g.index===talkTicks}))
  else if(s.harmonograph)parts=layerGroups(s).map(g=>({sound:penPart(s,g.index).sound}))
  else if(s.piece)parts=layerGroups(s).map(g=>({sound:piecePart(s,g.index).sound}))
  else if(s.ensemble){const p=s.ensemble;noun='groups';parts=Array.from({length:p.groups},(_,g)=>({sound:p.groupLayers?.[g]?.sound??'Inherit'}))}
  else{noun='voices';parts=s.layers.slice(0,s.count).map(l=>({sound:l.sound,drum:l.role==='Drum'}))}
  return {parts,noun}
}
export function instrumentUse(s:Score):InheritUse{
  const {parts,noun}=shownParts(s)
  return {plays:parts.filter(p=>p.sound==='Inherit'&&!p.drum).length,of:parts.length,noun}
}
// The sounds the parts play, each once, in order.
export function soundsPlayed(s:Score){
  return [...new Set(shownParts(s).parts.filter(p=>p.sound!=='Inherit'||!p.drum).map(p=>p.sound==='Inherit'?s.sound:p.sound))]
}
// The line under Instrument.
export function instrumentUseText(s:Score){
  const {plays,of,noun}=instrumentUse(s),one=noun.slice(0,-1)
  if(!plays)return 'No part plays this; each has its own sound. Change them in Every sound in this scene.'
  return 'Plays in '+(of===1?'the only '+one:plays===of?'all '+of+' '+noun:plays+' of '+of+' '+noun)+'.'
}
// Use as instrument (Sound designer): the sound becomes Instrument. With all, every part is set to
// Inherit too, so the whole main layer plays it; Drum voices and Ticks keep their own, as they
// never play Instrument. One patch, so one Undo step.
export function useAsInstrument(s:Score,sound:Score['sound'],all:boolean):Partial<Score>{
  if(!all)return {sound}
  if(s.conversation){
    const c=s.conversation,parts:Record<number,ConversationPart>={...c.parts}
    talkParts.forEach((_,i)=>{if(i!==talkTicks)parts[i]={...parts[i],sound:'Inherit'}})
    return {sound,conversation:{...c,parts}}
  }
  if(s.piece){
    const c=s.piece,parts:Record<number,PiecePart>={...c.parts}
    pieceParts.forEach((_,i)=>{parts[i]={...parts[i],sound:'Inherit'}})
    return {sound,piece:{...c,parts}}
  }
  if(s.harmonograph){
    const c=s.harmonograph,parts:Record<number,PenPart>={...c.parts}
    penParts.forEach((_,i)=>{parts[i]={...parts[i],sound:'Inherit'}})
    return {sound,harmonograph:{...c,parts}}
  }
  if(s.ensemble){
    const p=s.ensemble,groupLayers:NonNullable<typeof p.groupLayers>={}
    for(const [g,own] of Object.entries(p.groupLayers??{})){
      const {sound:_,...rest}=own
      if(Object.keys(rest).length)groupLayers[+g]=rest
    }
    const {groupLayers:_,...others}=p
    return {sound,ensemble:Object.keys(groupLayers).length?{...others,groupLayers}:others}
  }
  return {sound,layers:s.layers.map((l):Layer=>l.role==='Drum'||l.sound==='Inherit'?l:{...l,sound:'Inherit'})}
}
