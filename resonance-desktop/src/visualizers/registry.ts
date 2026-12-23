import type {Score} from '../engine/score.ts'
import type {Lane} from './lanes.ts'
import type {conversationDrawn} from './conversation.ts'
import type {plateDrawn} from './plate.ts'
import type {seedsDrawn} from './seeds.ts'
import type {epicyclesDrawn} from './epicycles.ts'
import type {billiardsDrawn,billiardsNotes} from './billiards.ts'
import type {fareyDrawn} from './farey.ts'
import type {ringDrawn,ringNotes} from './ringing.ts'
import type {Lens,Pose} from './lens.ts'
import type {AlignClock} from '../engine/rhythm.ts'

// Stage views that load on first use in the studio and are bundled statically in the portable
// player (scripts/player.mjs, which lists this module before them). In the studio the stage
// (orbits.ts) asks for a view with stageView() the first frame a scene or shape needs it, through
// the loaders parts.tsx sets in viewLoads, so the views stay out of the first download and also
// arrive at idle. Each registers its drawer here when its module runs; until then the stage draws
// its background alone, or plain orbits.
export type StageView=(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,detail:number)=>void
// A view drawn under the voices on their lanes (Plate, Seeds, Epicycles): kept is what it returned
// last frame for this shape on this canvas (its window of strikes and its paths), source the score playing.
export interface LaneView<D> {
  draw:(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,detail:number,kept:unknown,source:unknown)=>unknown
  drawn:D
}
// Orrery (orrery.ts): its Kepler lanes, its drawing under the planets, and what it drew last frame.
export interface OrreryView {
  lanes:(s:Score,w:number,h:number,R:number)=>Lane[]
  draw:(c:CanvasRenderingContext2D,s:Score,b:number,R:number,lanes:Lane[],pal:string[],flash:number,detail:number,art:number,source:unknown)=>void
  notes:{view:string;plain:string;angle:string}
  drawn:{lines:number;pairs:number;conjunctions:number;frames:number;ms:number}
}
// Moiré (moire.ts): its gratings and their interference under the Orbits rings and markers, and what it drew last frame.
export interface MoireView {
  draw:(c:CanvasRenderingContext2D,s:Score,b:number,R:number,pal:string[],flash:number,detail:number,art:number,source:unknown)=>void
  notes:{view:string;plain:string}
  drawn:{gratings:number;lines:number;cells:number;frames:number;ms:number}
}
// Motion (lens.ts): the pose of the figure at a beat, and the context that draws it in that pose.
export interface LensView {
  pose:(s:Score,clock:AlignClock,b:number)=>Pose
  blend:(a:Pose,b:Pose,u:number)=>Pose
  isFlat:(p:Pose)=>boolean
  flat:Pose
  share:(s:Score,clock:AlignClock,b:number)=>number
  make:(c:CanvasRenderingContext2D,s:Score,w:number,h:number,pose:Pose,fine:boolean)=>Lens
}
// Backdrop (backdrop.ts): the background drawn from the scene, in place of the currents and chord lights.
export type BackdropView=(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,clock:AlignClock,seconds:number,detail:number,figure?:HTMLCanvasElement)=>void
interface BeatLanes {lanes:(s:Score,w:number,h:number,R:number,b:number)=>Lane[]}
export const stageViews:{
  lens?:LensView
  backdrop?:BackdropView
  pieces?:StageView
  conversation?:{draw:StageView;drawn:typeof conversationDrawn}
  harmonograph?:StageView
  orrery?:OrreryView
  moire?:MoireView
  plate?:LaneView<typeof plateDrawn>
  billiards?:LaneView<typeof billiardsDrawn>&{lanes:(s:Score,w:number,h:number,R:number)=>Lane[];notes:typeof billiardsNotes}
  seeds?:LaneView<typeof seedsDrawn>
  // Epicycles' arms are its lanes, and Farey's and Ringing's voices ride the hand: all are built at a beat.
  epicycles?:LaneView<typeof epicyclesDrawn>&BeatLanes
  farey?:LaneView<typeof fareyDrawn>&BeatLanes&{notes:{view:string;plain:string}}
  ringing?:LaneView<typeof ringDrawn>&BeatLanes&{notes:typeof ringNotes;together:(s:Score)=>Partial<Score>}
}={}
export type ViewName=keyof typeof stageViews
// The views a scene and its shapes draw.
export function viewsOf(s:Score):ViewName[]{
  const names=new Set<ViewName>()
  if(s.motion)names.add('lens')
  if(s.backdrop)names.add('backdrop')
  for(const v of [s,...(s.stack??[]).map(a=>a.content)]){
    if(!v)continue
    if(v.conversation)names.add('conversation')
    else if(v.harmonograph)names.add('harmonograph')
    else if(v.piece)names.add('pieces')
    else if(!v.ensemble&&(v.view==='Plate'||v.view==='Seeds'||v.view==='Epicycles'||v.view==='Orrery'||v.view==='Billiards'||v.view==='Farey'||v.view==='Ringing'))names.add(v.view.toLowerCase() as ViewName)
    else if(!v.ensemble&&v.view==='Moiré')names.add('moire')
  }
  return [...names]
}
// The studio's loaders for these views (parts.tsx); the player bundles every view, so it sets none.
export const viewLoads:{[K in ViewName]?:()=>Promise<unknown>}={}
const viewAsked=new Map<ViewName,number>()
// A view's drawer, or undefined until its module arrives. Asking starts loading it; a load that
// failed (offline before it was cached) is asked for again every few seconds.
export function stageView<K extends ViewName>(name:K):(typeof stageViews)[K]{
  const v=stageViews[name],load=viewLoads[name]
  if(!v&&load&&!(Date.now()-(viewAsked.get(name)??-Infinity)<3000)){viewAsked.set(name,Date.now());load().catch(()=>{})}
  return v
}
// Resolves once every view a scene draws has arrived (or failed to): a capture waits for it.
export function viewsReady(s:Score){
  return Promise.all(viewsOf(s).map(n=>stageViews[n]?undefined:viewLoads[n]?.())).then(()=>{},()=>{})
}
