import type {Instrument} from './score.ts'

// Conversation (docs/compositions/between-the-words.md): a scene kind of its own,
// like Repeating groups. The iris is N rings, each with one bead, turning a whole
// number of times a phrase. A ring crossing the vertical line ticks softly; a note
// of the voice sounds only where k or more rings cross together (an agreement).
// When every ring agrees the phrase ends and the chord moves. A conversation lasts
// whole phrases until it has said at least its context length of notes, then a
// singing bowl releases it, a held silence follows, and the next conversation
// begins from the next seed. This module is the arithmetic only: no imports but
// types, so score.ts can build presets from it at load.
export interface ConversationPart {sound?:Instrument|'Inherit';volume?:number;pan?:number;muted?:boolean}
// Parts are the conversation's sounding layers, by index (Crossing.i).
export const talkParts=['Voice','Canon 1','Canon 2','Canon 3','Canon 4','Ticks','Root','Bed','Bowl'] as const
export const talkVoice=0,talkTicks=5,talkRoot=6,talkBed=7,talkBowl=8
// Context length: Fibonacci numbers of notes, as a sunflower's spirals are.
export const contextLengths=[55,89,144,233] as const
export const threadModes=['Off','Subtle','Full'] as const
// Spiral angle (Visuals): the golden angle by default; the others draw spokes and spirals.
export const goldenAngle=180*(3-Math.sqrt(5))
export const spiralChoices=[goldenAngle,90,120,144,222.5] as const
// Ring turns (Rhythm): families of whole numbers. Counting is the default (3, 4, 5, …).
export const ringFamilies=['Counting','From five','Rich','Primes','Fibonacci'] as const
export const maxRingTurns=24,minRings=3,maxRings=16,phraseDefault=40
// Canons: the voice again, transposed and delayed by whole beats (Fibonacci
// delays), quieter, wider and darker. Octaves move by semitones; the fifth
// and the tenth move along the scale (the target snaps down to the scale), so
// a canon stays in key. A canon note that would land in the release, leave
// E2–C7, double a note sounding with it, rub it (semitone, minor ninth or a
// rough low interval) or rub the chord bed is skipped.
export const canonVoices=[{semitones:12,delay:5},{semitones:7,delay:3},{semitones:-12,delay:8},{semitones:16,delay:13}] as const
export interface Conversation {
  // Turns per phrase of each ring, inside out. Whole numbers 1–24, all different.
  rings:number[]
  // Agreement: how many rings must cross together for the voice to sound.
  agree:number
  // Context length in notes (55, 89, 144 or 233).
  context:number
  // Temperature 0–100: low picks the likeliest note, high flattens the choice.
  temperature:number
  // Canons 0–4.
  canons:number
  // Voice register, MIDI.
  low:number;high:number
  // The first conversation's seed; each later one takes the next in a fixed sequence.
  seed:number
  // Seconds a phrase, from one full agreement to the next (one chord). Its own,
  // so the other arrangements keep their cycle. Absent: 40.
  phrase?:number
  // Tolerance: rings within 1/window of a phrase of the first agree. Absent: 240.
  window?:number
  // Drawing only: spiral angle in degrees (absent: golden), attention threads
  // (absent: Subtle), lattice (false hides it).
  spiral?:number;threads?:typeof threadModes[number];lattice?:boolean
  // Per part sound, level, pan and mute; soloPart plays one part alone.
  parts?:Record<number,ConversationPart>;soloPart?:number
}
export const talkPartDefaults:Required<ConversationPart>[]=[
  {sound:'Felt Piano',volume:74,pan:0,muted:false},
  {sound:'Celesta',volume:40,pan:-68,muted:false},
  {sound:'Glass Bell',volume:34,pan:68,muted:false},
  {sound:'Harp',volume:40,pan:-42,muted:false},
  {sound:'Vibraphone',volume:30,pan:42,muted:false},
  // Ticks: Inherit plays a soft woody tock (an unpitched Drum strike); any
  // instrument makes them pitched notes. Unmuted here, so a saved conversation
  // without parts keeps its ticks; a new one starts with them off
  // (conversationDefaults).
  {sound:'Inherit',volume:22,pan:0,muted:false},
  {sound:'Warm Bass',volume:58,pan:0,muted:false},
  {sound:'Soft Pad',volume:34,pan:0,muted:false},
  {sound:'Singing Bowl',volume:44,pan:0,muted:false}
]
// A new conversation starts with Ticks off: at about one a second, apart from
// the notes, they read as clicking (REGRESSION.md). Rhythm turns them on.
export const conversationDefaults:Conversation={rings:[3,4,5,6,7,8,9,10,11,12,13,14],agree:2,context:144,temperature:40,canons:2,low:55,high:84,seed:1,parts:{[talkTicks]:{muted:true}}}
export function ringFamily(family:typeof ringFamilies[number],n:number){
  const primes=[2,3,5,7,11,13,17,19,23],fib=[1,2,3,5,8,13,21]
  const rich=[2,3,4,6,8,9,10,12,15,16,18,20,24]
  const pick=(list:number[])=>list.slice(0,Math.min(n,list.length))
  switch(family){
    case 'From five':return Array.from({length:Math.min(n,maxRingTurns-4)},(_,i)=>5+i)
    case 'Rich':return pick(rich)
    case 'Primes':return pick(primes)
    case 'Fibonacci':return pick(fib)
    default:return Array.from({length:Math.min(n,maxRingTurns-2)},(_,i)=>3+i)
  }
}
// Which family a ring list is, or undefined for one of the user's own.
export function ringFamilyOf(rings:number[]){
  return ringFamilies.find(f=>{const r=ringFamily(f,rings.length);return r.length===rings.length&&r.every((t,i)=>t===rings[i])})
}

function irisGcd(a:number,b:number):number{return b?irisGcd(b,a%b):a}
// One phrase of the iris, exactly. Positions are whole numbers of 1/L of a
// phrase, L the least common multiple of the turns (at most lcm(1…24) ≈ 5.4e9,
// so every product below stays an exact integer in a double). A crossing of
// ring j at its m-th turn sits at m·L/t_j. Crossings join the agreement that
// starts at the first of them while they lie within L/window of it, so the
// grouping is fixed by the turns alone, never by frame timing. Each group of
// at least `agree` rings is a note; each smaller group is one tick.
export interface IrisEvent {pos:number;rings:number[];count:number}
export interface IrisPhrase {L:number;notes:IrisEvent[];ticks:IrisEvent[]}
const irisMemo=new Map<string,IrisPhrase>()
export function irisPhrase(rings:number[],agree:number,window=240):IrisPhrase{
  const key=rings.join(' ')+'|'+agree+'|'+window
  const hit=irisMemo.get(key)
  if(hit)return hit
  const L=rings.reduce((a,t)=>a/irisGcd(a,t)*t,1)
  const marks:{pos:number;ring:number}[]=[]
  rings.forEach((t,ring)=>{for(let m=0;m<t;m++)marks.push({pos:m*(L/t),ring})})
  marks.sort((a,b)=>a.pos-b.pos||a.ring-b.ring)
  const notes:IrisEvent[]=[],ticks:IrisEvent[]=[]
  for(let x=0;x<marks.length;){
    const anchor=marks[x].pos,members:number[]=[]
    // Within the window of the anchor: (pos − anchor)·window ≤ L, in integers.
    while(x<marks.length&&(marks[x].pos-anchor)*window<=L){members.push(marks[x].ring);x++}
    const ringsHere=[...new Set(members)].sort((a,b)=>a-b)
    const event={pos:anchor,rings:ringsHere,count:ringsHere.length}
    ;(ringsHere.length>=agree?notes:ticks).push(event)
  }
  const result={L,notes,ticks}
  if(irisMemo.size>64)irisMemo.clear()
  irisMemo.set(key,result)
  return result
}
// The conversation's timeline in beats: P beats a phrase, S speaking phrases
// (whole phrases until at least `context` notes), then R beats of release.
// Every conversation has the same length T = S·P + R, so the conversation at
// any beat is floor(beat / T), computable from the beat alone.
export interface TalkClock {P:number;S:number;R:number;T:number;N:number;M:number;phrase:IrisPhrase}
export function talkClock(c:Conversation,phraseBeats:number,bpm:number):TalkClock{
  const phrase=irisPhrase(c.rings,c.agree,c.window)
  const N=phrase.notes.length,M=phrase.ticks.length
  const S=N?Math.max(1,Math.ceil(c.context/N)):1
  // A held breath of about eight seconds, in whole beats of the score's tempo.
  const R=Math.max(1,Math.round(8*bpm/60))
  return {P:phraseBeats,S,R,T:S*phraseBeats+R,N,M,phrase}
}
// Where a beat falls: conversation n, its local beat, phrase q (S during the release).
export function talkAt(k:TalkClock,b:number){
  const n=Math.max(0,Math.floor(b/k.T+1e-12)),local=b-n*k.T
  const q=local>=k.S*k.P-1e-9?k.S:Math.floor(local/k.P+1e-12)
  return {n,local,q,release:q>=k.S}
}
// A 32-bit integer hash for the seeded draws: the same on every engine.
export function talkHash(...xs:number[]){
  let h=0x9e3779b9
  for(const x of xs){
    h=Math.imul(h^(x>>>0),0x85ebca6b)>>>0
    h=Math.imul(h^(h>>>13),0xc2b2ae35)>>>0
    h=(h^(h>>>16))>>>0
  }
  return h
}
// The seed of conversation n: the next in a fixed sequence from the scene's seed.
export function talkSeed(c:Conversation,n:number){return talkHash(c.seed,n)%100000}
