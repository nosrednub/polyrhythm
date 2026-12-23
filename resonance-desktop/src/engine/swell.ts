// Chord swell (Music, docs/FEATURES.md CHORD-SWELL): when the chord changes, a deep bass note, the new
// chord blooming around it and a little shimmer above, which all fade away. Between changes the
// steady bass and pad sink, so the scene has room again. Here is when and how far, for the sound
// (Mixer.swell and sustain in audio.ts) and the picture alike.
import {chordAt,heardBed,playbackBpm,type Score} from './score.ts'
import {talkReleaseAt} from './voice.ts'

export const swells=['Soft','Deep'] as const
export const swellFades=[4,8,14] as const
// Seconds the new chord rises before the change, at most.
export const swellLead=1.6
// The steady bass and pad under the swell, and how far they sink between changes.
const swellTop=.75,swellFloor={Soft:.6,Deep:.4}
const swellEdge=1e-3
export function swellOn(s:Score){return !!s.chordSwell&&!!s.progression?.length&&s.ensemble?.texture!=='Notes only'}
// The swell of the change at beat b: seconds of rise and fade, and its size (chords that pass
// quickly swell less). Undefined where nothing changes: at the start, or the same chord again.
export function swellAt(s:Score,b:number){
  if(!swellOn(s)||b<swellEdge)return undefined
  const now=chordAt(s,b+swellEdge),was=chordAt(s,b-swellEdge),chord=heardBed(s,now),old=heardBed(s,was)
  if(now.index===was.index||chord.bass===old.bass&&chord.pad.join()===old.pad.join())return undefined
  const pace=60/playbackBpm(s),length=(now.end-now.start)*pace
  // A Conversation holds its silence up to the change.
  const quiet=s.conversation&&talkReleaseAt(s,b-swellEdge)<b-swellEdge
  return {chord,old,lead:quiet?0:Math.min(swellLead,.2*(was.end-was.start)*pace),fade:swellSpan(s,length),size:Math.sqrt(Math.min(1,length/12))}
}
const swellSpan=(s:Score,length:number)=>Math.min(s.swellFade??8,.8*length)
// The level of the steady bass and pad at beat b, and the beat where they have sunk.
export function swellBed(s:Score,b:number){
  const {start,end}=chordAt(s,b),pace=60/playbackBpm(s),fade=swellSpan(s,(end-start)*pace)/pace
  if(!swellOn(s)||end===Infinity)return {level:1,sunk:Infinity}
  const low=swellFloor[s.chordSwell!]
  return {level:swellAt(s,start)||start<swellEdge?Math.max(low,swellTop-(swellTop-low)*(b-start)/fade):low,sunk:start+fade}
}
// For the picture: how strong the swell is at beat b (level, 0 to 1), and how far it has opened since
// the change (open, 0 to 1). Follows the sound; 0 while the swell is off or silent.
export function swellGlow(s:Score,b:number){
  const none={level:0,open:0}
  if(!swellOn(s)||!(s.bass??55)&&!(s.pad??48)||s.ambienceLevel===0)return none
  const {start,end}=chordAt(s,b),pace=60/playbackBpm(s),x=(b-start)*pace,now=swellAt(s,start)
  if(now&&x<now.fade){
    const from=now.lead?.5:0,up=Math.min(1,x/.4)
    return {level:now.size*(from+(1-from)*up*up*(3-2*up))*(1-x/now.fade)**2,open:x/now.fade}
  }
  const to=(end-b)*pace,next=to<swellLead?swellAt(s,end):undefined
  return next&&to<next.lead?{level:.5*next.size*(1-to/next.lead)**2,open:0}:none
}
