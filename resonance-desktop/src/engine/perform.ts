// Perform (Pieces, docs/plans/pieces.md): the notes a MIDI keyboard plays, for the stage
// to draw. App feeds it from the MIDI link's hand notes (midi.ts MidiLink, which already
// holds notes under the sustain pedal and lets them go when it lifts); the Pieces views
// read it. Times are page seconds (performance.now() / 1000). Nothing here is saved.
export interface LiveNote {midi:number;velocity:number;on:number;off?:number}
// Notes played lately, oldest first, at most liveCap; a note still held has no off.
export const liveCap=400
export const liveNotes:LiveNote[]=[]
export function liveOn(midi:number,velocity:number,now:number){
  for(const n of liveNotes)if(n.midi===midi&&n.off===undefined)n.off=now
  liveNotes.push({midi,velocity,on:now})
  if(liveNotes.length>liveCap)liveNotes.splice(0,liveNotes.length-liveCap)
}
export function liveOff(midi:number,now:number){
  for(const n of liveNotes)if(n.midi===midi&&n.off===undefined)n.off=now
}
export function liveAllOff(now:number){for(const n of liveNotes)if(n.off===undefined)n.off=now}
export function liveHeld(){return liveNotes.filter(n=>n.off===undefined)}
// The last time anything was played, or -Infinity.
export function liveLast(){return liveNotes.length?liveNotes[liveNotes.length-1].on:-Infinity}
