import type {Score} from '../engine/score.ts'

// Stage views that load on first use in the studio (App imports their module when a scene
// needs it, so they stay out of the first download) and are bundled statically in the
// portable player (scripts/player.mjs). Each registers its drawer here when its module runs;
// until then the stage draws its background alone.
export type StageView=(c:CanvasRenderingContext2D,s:Score,b:number,R:number,w:number,h:number,detail:number)=>void
export const stageViews:{pieces?:StageView}={}
