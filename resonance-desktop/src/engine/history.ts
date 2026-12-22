// Scene history: Back and Forward between the scenes opened in this session
// (shuffles, presets, recalls, favorites), like a browser's. Each visit keeps
// the scene as it was left, with its edits, what Revert returns to, the
// preset it came from and its own undo steps, so moving back and forth loses
// nothing. Opening a scene drops the Forward list. Pure: App keeps it in a ref.
import type {Score} from './score.ts'

export interface Visit {score:Score;baseline:Score;slot:number;past:Score[];future:Score[]}
export interface Trail {back:Visit[];ahead:Visit[]}
export const trailLimit=30
// Kept in this browser between visits (scenes only, through library.ts).
export const keptVisits=5

export const emptyTrail=():Trail=>({back:[],ahead:[]})
const same=(a:Score,b:Score)=>JSON.stringify(a)===JSON.stringify(b)
// Leaving `current` for a newly opened scene. Reopening the scene that is
// already open, unchanged, adds nothing.
export function leave(t:Trail,current:Visit,next:Score):Trail{
  if(same(current.score,next))return t
  return {back:[...t.back,current].slice(-(trailLimit-1)),ahead:[]}
}
export function canGo(t:Trail,by:-1|1){return by<0?t.back.length>0:t.ahead.length>0}
// One step back (-1) or forward (1). The open scene, as it is now, takes its
// place on the other side.
export function go(t:Trail,current:Visit,by:-1|1):{trail:Trail;target?:Visit}{
  if(by<0){
    const target=t.back.at(-1)
    if(!target)return {trail:t}
    return {trail:{back:t.back.slice(0,-1),ahead:[current,...t.ahead]},target}
  }
  const target=t.ahead[0]
  if(!target)return {trail:t}
  return {trail:{back:[...t.back,current],ahead:t.ahead.slice(1)},target}
}
// What survives a reload: the last few scenes behind the open one, oldest
// first, within a share of browser storage so the open scene's own recovery
// copy always has room (stacked scenes can be large).
export const keptBudget=400_000
export function keptScenes(t:Trail){
  const out=[]
  let size=0
  for(const v of t.back.slice(-keptVisits).reverse()){
    size+=JSON.stringify(v.score).length
    if(size>keptBudget)break
    out.unshift(v.score)
  }
  return out
}
export function restoreTrail(scenes:Score[]):Trail{
  return {back:scenes.slice(-keptVisits).map(score=>({score,baseline:score,slot:-1,past:[],future:[]})),ahead:[]}
}
