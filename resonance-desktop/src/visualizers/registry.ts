import type {Score} from '../engine/score.ts'
import type {Lane} from './lanes.ts'

// Stage views that load on first use in the studio (App imports their module when a scene
// needs it, so they stay out of the first download) and are bundled statically in the
// portable player (scripts/player.mjs). Each registers its drawer here when its module runs;
// until then the stage draws its background alone.
export type StageView=(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,detail:number)=>void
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
export const stageViews:{pieces?:StageView;orrery?:OrreryView;moire?:MoireView}={}
