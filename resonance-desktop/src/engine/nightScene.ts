// Night sessions: what each preset does to the scene while it plays. Built on the Feel dials
// (macros.ts), so the gentler scene is made of the same fields a user could set by hand, and it
// is never saved: the Player plays it in place of the scene and drops it on exit.
import {applyFeel,readFeel} from './macros.ts'
import {nightLevel,nightSounds,nightTimer,type NightPreset,type NightSession} from './night.ts'
import {clearMix,type Score} from './score.ts'

export interface NightOptions {
  preset:NightPreset
  // Timer in minutes; 0 is All night (quiet).
  minutes:number
  // Master volume while Night plays, at most nightVolumeCeiling.
  volume:number
  // Picture brightness, 5-30 %.
  light:number
  // Warm colours (the Ember palette) and a black background.
  warm:boolean
  black:boolean
  // Screen saver only: play the sound too.
  sound:boolean
  clock:boolean
}
// Sleep sounds keeps the volume low whatever the scene's own volume.
export const nightVolumeCeiling:Record<NightPreset,number>={'Screen saver':100,'Wind down':70,'Sleep sounds':35}
export const nightLight={min:5,max:30}
export function nightDefaults(preset:NightPreset,scene:Score):NightOptions{
  const share={'Screen saver':.6,'Wind down':.6,'Sleep sounds':.45}[preset]
  return {preset,minutes:{'Screen saver':0,'Wind down':30,'Sleep sounds':45}[preset],
    volume:Math.max(1,Math.round(Math.min(nightVolumeCeiling[preset],scene.volume*share))),
    light:{'Screen saver':30,'Wind down':20,'Sleep sounds':8}[preset],
    warm:preset!=='Screen saver',black:preset==='Sleep sounds',sound:true,clock:preset!=='Screen saver'}
}

// Voices (or groups) still sounding. Conversation: the voice and its canons. Harmonograph: the pens.
// These are what Density moves (macros.ts), so Wind down rests one at a time.
export function soundingParts(s:Score){
  if(s.conversation)return 1+s.conversation.canons
  if(s.harmonograph)return s.harmonograph.pens
  // A piece: the ground and its variation voices.
  if(s.piece)return 1+s.piece.voices
  const p=s.ensemble
  if(p)return Array.from({length:p.groups},(_,g)=>p.groupLayers?.[g]).filter(g=>!g?.muted&&g?.volume!==0).length
  return s.layers.slice(0,s.count).filter(l=>!l.muted&&l.volume>0).length
}
// Move a dial only in one direction: down to `most`, or up to `least`.
function atMost(s:Score,dial:'pace'|'density',most:number,base?:Score):Score{
  return readFeel(s,base)[dial]>most?{...s,...applyFeel(s,{[dial]:most},base)}:s
}
function atLeast(s:Score,dial:'warmth',least:number,base?:Score):Score{
  return readFeel(s,base)[dial]<least?{...s,...applyFeel(s,{[dial]:least},base)}:s
}
// The scene with the preset's gentle profile, before any descent. Resonance bloom is off and the
// picture is calmer: capped glow, trails, stars, links and currents, and warm colours if chosen.
export function gentleScene(day:Score,o:NightOptions,base?:Score):Score{
  let s:Score
  if(o.preset==='Screen saver')s=atLeast(atMost(day,'pace',42,base),'warmth',65,base)
  else{
    s={...day,...applyFeel(day,{mood:'Sleep'},base)}
    if(o.preset==='Sleep sounds')s=atMost(atMost(s,'pace',25,base),'density',12,base)
  }
  return {...s,resonance:0,glow:Math.min(s.glow,35),trail:Math.min(s.trail,45),links:Math.min(s.links,10),
    stars:Math.min(s.stars??100,25),currentDepth:Math.min(s.currentDepth??50,35),...(o.warm?{palette:'Ember'}:{}),
    // Shimmer is halved: a quieter halo. Absent stays absent.
    ...(s.shimmer?{shimmer:Math.round(s.shimmer/2)}:{}),...(s.chordSwell?{chordSwell:'Soft' as const}:{})}
}
// Wind down: one voice (or group) fewer at each step, slowing in two steps, then the notes fade
// out over 16 steps while Air comes up (or the pad carries on, with chords). Every scene in the
// list is built from the gentle scene, so the steps never drift from it.
export const windDownEnding=16
export function windDownStages(gentle:Score,base?:Score):Score[]{
  const out=[gentle],from=readFeel(gentle,base)
  for(let d=Math.floor(from.density);d>=0;d--){
    const next={...gentle,...applyFeel(gentle,{density:d},base)}
    if(soundingParts(next)<soundingParts(out.at(-1)!))out.push(next)
  }
  const drops=out.length-1,slowest=Math.max(8,from.pace-15)
  // The pace falls in two steps only: a new speed retimes the chord bed (it fades back in), while
  // a step that only rests a voice keeps the bed ringing.
  for(let k=1;k<=drops;k++){
    const j=Math.min(2,Math.floor(3*k/(drops+1)))
    if(j)out[k]=atMost(out[k],'pace',from.pace-(from.pace-slowest)*j/2,base)
  }
  const last=out[drops],level=last.notesLevel??clearMix.notesLevel,chords=!!last.progression?.length&&last.ensemble?.texture!=='Notes only'
  for(let e=1;e<=windDownEnding;e++)out.push({...last,notesLevel:Math.round(level*(1-e/windDownEnding)**2),
    ...(chords?{}:{air:Math.max(last.air??0,Math.round(14*Math.min(1,e/8)))})})
  return out
}
// Wind down's descent takes the time before the fade, up to 45 minutes; the voices go over its
// first three quarters and the notes fade over the last quarter.
export function windDownStage(stages:number,start:number,fadeStart:number,t:number){
  const drops=stages-1-windDownEnding,span=Math.min(45*60,fadeStart-start)
  const u=span>0?(t-start)/span:1
  if(u<=0)return 0
  if(u<.75)return Math.min(drops,Math.floor(u/.75*(drops+1)))
  return drops+Math.min(windDownEnding,Math.max(1,Math.ceil((u-.75)/.25*windDownEnding)))
}

// A Night session for the Player, its timer starting at `start` on the mixer's clock.
// `options` stays live: change its volume and call player.update(player.score) to apply.
export function nightSession(options:NightOptions,start:number,base?:Score):NightSession&{options:NightOptions}{
  const timer=nightTimer(options.preset,options.minutes,start),sound=nightSounds[options.preset]
  let cache:{day:Score;stages:Score[]}|undefined
  const stages=(day:Score)=>{
    if(cache?.day!==day){
      const gentle=gentleScene(day,options,base)
      cache={day,stages:options.preset==='Wind down'?windDownStages(gentle,base):[gentle]}
    }
    return cache.stages
  }
  let count=0
  const stage=(t:number)=>count>1?windDownStage(count,start,timer.fadeStart,t):0
  return {
    preset:options.preset,sound,timer,options,
    picture:{flash:{'Screen saver':.5,'Wind down':.3,'Sleep sounds':.2}[options.preset],fps:options.preset==='Screen saver'?30:20,black:options.black},
    derive(day,t){
      const list=stages(day)
      count=list.length
      return {...list[Math.min(list.length-1,stage(t))],volume:Math.min(nightVolumeCeiling[options.preset],options.volume)}
    },
    stage(t){return stage(t)},
    light(t){
      const fall=options.preset==='Wind down'?1-.6*Math.min(1,Math.max(0,(t-start)/Math.max(1,Math.min(45*60,timer.fadeStart-start)))):1
      return fall*nightLevel(timer,t)
    }
  }
}
