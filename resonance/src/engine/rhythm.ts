import type {Score} from './score.ts'

export function cycleBeats(s:Score){
  return s.seconds ? s.seconds*s.bpm/60 : s.cycle
}
export function maxTurns(s:Score){
  // Limit custom voices to three strikes per second.
  return Math.floor(180*cycleBeats(s)/s.bpm + 1e-9)
}
export function turns(s:Score,i:number){
  const linear=Math.round(cycleBeats(s)/4)+i
  return Math.min(maxTurns(s),s.layers[i].turns??linear)
}
export function rate(s:Score,i:number){return turns(s,i)/cycleBeats(s)}
function gcd(a:number,b:number):number{return b?gcd(b,a%b):a}
export function reunionBeats(s:Score){
  // Common factors produce additional meetings at the play point.
  let divisor=0
  for(let i=0;i<s.count;i++){
    if(s.layers[i].phase)return null
    divisor=gcd(divisor,turns(s,i))
  }
  return cycleBeats(s)/divisor
}
export function phase(s:Score,i:number,b:number){return b*rate(s,i)+s.layers[i].phase/360}
export interface Crossing {i:number;k:number;beat:number}
export function crossings(s:Score,from:number,to:number) {
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(s.layers[i].muted) continue
    const offset=s.layers[i].phase/360
    // Half-open windows ensure a boundary hit belongs to just one window.
    for(let k=Math.ceil(phase(s,i,from)-1e-9);k<phase(s,i,to)-1e-9;k++)
      hits.push({i,k,beat:(k-offset)/rate(s,i)})
  }
  return hits.sort((a,b)=>a.beat-b.beat)
}
