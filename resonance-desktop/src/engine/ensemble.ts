import type {Instrument} from './score.ts'

export interface GroupLayer {
  sound?:Instrument|'Inherit';volume?:number;pan?:number;muted?:boolean
}
// Straight sides, soft corners and one steady pace: a group's path, or a voice's orbit (Score.orbitPath).
export const straightPaths=['Square','Rectangle','Cross'] as const
// Append only: Randomize v1 draws from the first five.
export const paths=['Circle','Polygon','Star','Petals','Pendulum',...straightPaths] as const
export const motions=['Forward','Reverse','Alternate','Ease'] as const
export const orders=['Ascending','Descending','Up and down','Broken chord','Custom'] as const
export const clocks=['Cycle','Timer','Strike','Hold'] as const
export const textures=['Sustain','Resonate','Notes only'] as const
// Curved keeps each lane's twist at the strike point; Straight lines every strike up on one ray.
export const strikeLines=['Curved','Straight'] as const
// Copies part (parting): which notes' copies gain the most on each other.
export const partingLeads=['Evenly','Low notes first','High notes first'] as const
export const driftLimit=(p:Pick<Ensemble,'parting'>)=>p.parting?25000:2500
export const pointBudget=2048
export const homeCamera={yaw:-24,pitch:32,zoom:100}
export interface Ensemble {
  anchors?:[number,number][];anchorGate?:number
  groupLayers?:Record<number,GroupLayer>;soloGroup?:number
  unlocked?:{drift:number;noteDrift:number}
  noteDrift?:number;spacing?:number;strikePitch?:"Outgoing"|"Incoming"
  strikeLine?:typeof strikeLines[number]
  // Strike points per lap (2–24, evenly spaced in lap time) and Rotate points (degrees of a lap). Absent: one gate.
  gates?:number;gateRotate?:number
  // Parting: a note's copies start on top of it, part, and meet again after `laps` base laps. Every
  // note makes a whole number of turns in that time, so the reunion is exact. `by` is how many laps
  // the first pair of copies gains and loses on its note. Absent: copies follow each other round the lap.
  parting?:{lead:typeof partingLeads[number];by:number;laps:number}
  notes:number;groups:number;copies:number;lap:number;drift:number
  path:typeof paths[number];sides:number;motion:typeof motions[number];twist:number
  order:typeof orders[number];motif:number[]
  clock:typeof clocks[number];interval:number;group:number;copy:number;slot:number
  texture:typeof textures[number];depth:number
}
export const ensembleDefaults:Ensemble={
  notes:8,groups:6,copies:1,lap:24,drift:500,noteDrift:700,
  path:'Polygon',sides:8,motion:'Forward',twist:20,depth:55,
  // Custom order starts from a phrase with no repeated note: up the minor
  // arpeggio over two octaves, then down through the seventh and fourth.
  // Saved patterns and every discovery version store their own motif.
  order:'Ascending',motif:[1,3,5,8,10,12,7,4],
  clock:'Cycle',interval:12,group:6,copy:1,slot:8,texture:'Resonate',
  // New patterns line strikes up; saved patterns without the field stay Curved.
  strikeLine:'Straight'
}
export function population(p:Ensemble){return p.notes*p.groups*p.copies}
export function conductor(p:Ensemble){
  return ((p.group-1)*p.copies+p.copy-1)*p.notes+p.slot-1
}
// Spread rates across groups and independently across the notes in a motif.
// Missing noteDrift preserves the rigid phrases in saved 0.9.0 scores.
// The final note of the final group always keeps the base lap.
export function ensembleRate(p:Ensemble,i:number){
  return p.parting?partingTurns(p)[i]/p.parting.laps:driftRate(p,i)
}
function driftRate(p:Ensemble,i:number){
  const group=Math.floor(i/(p.notes*p.copies))
  const groupLead=(p.groups-1-group)/Math.max(1,p.groups-1)*p.drift
  const noteLead=(p.notes-1-i%p.notes)/Math.max(1,p.notes-1)*(p.noteDrift??0)
  return 1+(groupLead+noteLead)/10000
}
// Copy 1 stays with its note, copies 2 and 3 run a little ahead and behind, 4 and 5 twice as far, and so on.
export function copyLead(p:Ensemble,i:number){const copy=Math.floor(i/p.notes)%p.copies;return Math.ceil(copy/2)*(copy%2?1:-1)}
// Turns each note makes between reunions: the drifts rounded to whole laps, and its copy's lead.
const turnsMemo=new WeakMap<Ensemble,number[]>()
export function partingTurns(p:Ensemble){
  const kept=turnsMemo.get(p)
  if(kept)return kept
  const {lead,by,laps}=p.parting!,degree=Array.from({length:p.notes},(_,n)=>motifDegree(p,n,7))
  const lo=Math.min(...degree),span=Math.max(...degree)-lo||1
  const turns=Array.from({length:population(p)},(_,i)=>{
    const up=(degree[i%p.notes]-lo)/span
    const own=lead==='Evenly'?by:1+Math.round((by-1)*(lead==='Low notes first'?1-up:up))
    return Math.max(1,Math.round(laps*driftRate(p,i))+copyLead(p,i)*own)
  })
  turnsMemo.set(p,turns)
  return turns
}
// Base laps until everything is back: one, or the reunion under Parting.
export const cycleLaps=(p:Ensemble)=>p.parting?.laps??1
// Rotate points moves the strike point along the path, as a drawn path's strike vertex does.
export function pathGate(p:Ensemble){
  const base=p.anchors?(p.anchorGate??0)/p.anchors.length:0
  return p.gateRotate?(base+p.gateRotate/360)%1:base
}
// Points per lap: Two points on the Pendulum path are both ends of the swing.
export const lapPointCounts=[1,2,3,4] as const
export function gateCount(p:Ensemble){return p.gates&&p.gates>1?p.gates:1}
// The lap fractions at which each note strikes, from its strike point: whole
// divisions of the lap, so every note still returns once a lap.
export function gateTurns(p:Ensemble){
  const n=gateCount(p)
  return Array.from({length:n},(_,m)=>m/n)
}
export function travelSign(p:Ensemble,group:number){
  return p.motion==='Reverse'||(p.motion==='Alternate'&&group%2)?-1:1
}
export function orbitTiming(p:Ensemble,i:number,lap:number){
  const group=Math.floor(i/(p.notes*p.copies))
  const period=lap/ensembleRate(p,i)
  // Parting: the copies of a note start at its place in the phrase, one on another; the first note starts on the strike point.
  if(p.parting)return {group,period,first:period*(group*p.notes+i%p.notes*(p.spacing??100)/100)/(p.notes*p.groups)}
  // Compress each phrase toward its final strike, leaving room between copies.
  const remaining=p.notes-1-i%p.notes
  const offset=i+1+remaining*(1-(p.spacing??100)/100)
  const gate=pathGate(p)
  if(!gate)return {group,period,first:period*offset/population(p)}
  // A shifted gate changes crossing time without resetting the path origin.
  const turn=offset/population(p)+travelSign(p,group)*gate
  return {group,period,first:period*(turn-Math.ceil(turn-1e-12)+1)}
}
// How many copies of note i strike with it at this beat: 1 alone, up to every copy, and between
// the two as they part (window beats). Sound alike and struck at once, copies add up in step, so
// the Mixer plays each by the root of this and a reunion is richer but never a jump in level.
export function copiesTogether(p:Ensemble,i:number,lap:number,beat:number,window:number){
  if(!p.parting)return 1
  const from=i-Math.floor(i/p.notes)%p.copies*p.notes
  let sum=0
  for(let c=0;c<p.copies;c++){
    const {period,first}=orbitTiming(p,from+c*p.notes,lap),x=(beat-first)/period
    sum+=Math.max(0,1-Math.abs(x-Math.round(x))*period/window)
  }
  return Math.max(1,sum)
}
export function groupAudible(p:Ensemble,group:number){
  const layer=p.groupLayers?.[group]
  return (p.soloGroup===undefined||p.soloGroup===group)&&!layer?.muted&&layer?.volume!==0
}
export function ensembleHits(p:Ensemble,lap:number,from:number,to:number){
  const hits=[],n=gateCount(p)
  for(let i=0;i<population(p);i++){
    const {period,first,group}=orbitTiming(p,i,lap)
    if(!groupAudible(p,group))continue
    if(n>1){
      // Strike m of lap q at first+(q+m/n)·period. A note strikes the points it
      // passes before its first lap too, after the start; k counts its strikes.
      for(let j=Math.max(1-n,Math.ceil((from-first)*n/period-1e-9));;j++){
        const q=Math.floor(j/n),m=j-q*n,beat=first+period*(q+m/n)
        if(beat>=to-1e-9)break
        if(beat>=from-1e-9&&(beat>1e-9||p.parting&&beat>-1e-9))hits.push({i,k:j+n-1,beat})
      }
      continue
    }
    for(let k=Math.max(0,Math.ceil((from-first)/period-1e-9));;k++){
      const beat=first+k*period
      if(beat>=to-1e-9)break
      if(beat>=from-1e-9)hits.push({i,k,beat})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
export function motifDegree(p:Ensemble,i:number,len:number){
  // Parting stacks whole chords of the phrase, so its runs climb on without repeating a note.
  const n=i%p.notes,run=p.parting?28:2*len
  switch(p.order){
    case 'Custom':return p.motif[n%p.motif.length]-1
    case 'Broken chord':return [0,2,4,6,len,len+2,len+4,len+6][n%8]
    case 'Descending':return (p.notes-1-n)%run
    case 'Up and down':return len-Math.abs(len-n%(2*len))
    default:return n%run
  }
}
