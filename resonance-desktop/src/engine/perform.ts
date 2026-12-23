// Perform (Pieces, docs/plans/pieces.md): the notes a MIDI keyboard plays, for the stage
// to draw and to record. App feeds it from the MIDI link's hand notes (midi.ts MidiLink, which
// already holds notes under the sustain pedal and lets them go when it lifts); the Pieces views
// and the Pieces editor read it. Times are page seconds (performance.now() / 1000). Nothing here is saved.
export interface LiveNote {midi:number;velocity:number;on:number;off?:number}
// Notes played lately, oldest first, at most liveCap; a note still held has no off.
export const liveCap=400
export const liveNotes:LiveNote[]=[]
// The keys sounding now (held, or under the pedal), and when they last changed.
export const liveHeld={notes:new Map<number,LiveNote>(),since:0}
// beat: where the transport was, when it was playing.
export function liveOn(midi:number,velocity:number,now:number,beat?:number){
  liveOff(midi,now)
  const n:LiveNote={midi,velocity,on:now}
  liveHeld.notes.set(midi,n);liveHeld.since=now
  liveNotes.push(n)
  if(liveNotes.length>liveCap)liveNotes.splice(0,liveNotes.length-liveCap)
  if(!taking)return
  if(!taking.notes.length)taking.beat=beat
  taking.notes.push(n)
  if(taking.notes.length>=takeNoteCap)stopTake(now,true)
}
export function liveOff(midi:number,now:number){
  const n=liveHeld.notes.get(midi)
  if(!n)return
  n.off=now;liveHeld.notes.delete(midi);liveHeld.since=now
}
export function liveAllOff(now:number){for(const m of [...liveHeld.notes.keys()])liveOff(m,now)}

// Recording what is played: a take keeps every note on its own (liveCap never cuts it), with the
// tempo and meter it was played at; smf.ts turns it into a MIDI file and a piece. Finished takes
// stay here until the page closes, whichever editor is open.
export interface Take {name:string;notes:LiveNote[];bpm:number;meter:[number,number];start:number;end:number;beat?:number;kept?:boolean}
export const takeMinutes=20,takeNoteCap=20000
export const takes:Take[]=[]
let taking:Take|undefined,takeTimer:ReturnType<typeof setTimeout>|undefined,takeText=''
const takeWatchers=new Set<()=>void>()
export function watchTakes(fn:()=>void){takeWatchers.add(fn);return ()=>{takeWatchers.delete(fn)}}
export const takeNow=()=>taking
// What happened last, for the status line and the editor.
export const takeSaid=()=>takeText
// Notes a page close would lose.
export const takeAtRisk=()=>!!taking?.notes.length||takes.some(t=>!t.kept)
function tellTakes(text:string){takeText=text;for(const fn of takeWatchers)fn()}
export function startTake(bpm:number,meter:[number,number],now:number){
  stopTake(now)
  taking={name:'My playing '+(takes.length+1),notes:[],bpm,meter,start:now,end:now}
  takeTimer=setTimeout(()=>stopTake(now+takeMinutes*60,true),takeMinutes*60000)
  tellTakes('Recording what you play')
}
// A take kept as the piece or exported: closing the page loses nothing.
export function takeKept(t:Take,text:string){t.kept=true;tellTakes(text)}
// Keys still held end with the take. A take with no notes is not kept.
export function stopTake(now:number,full=false){
  const t=taking
  if(!t)return
  clearTimeout(takeTimer);taking=undefined
  t.end=now;t.notes=t.notes.filter(n=>n.on<=now).map(n=>({...n,off:Math.min(n.off??now,now)}))
  if(t.notes.length)takes.push(t)
  tellTakes(!t.notes.length?'No keys were played, so nothing was recorded.'+(full?' Recording stopped after '+takeMinutes+' minutes.':'')
    :full?'Recording stopped: a take holds at most '+takeMinutes+' minutes or '+takeNoteCap+' notes. Everything up to there is in '+t.name+'.':'Recorded '+t.name)
}
