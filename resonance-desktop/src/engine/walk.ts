// Harmony walk (Music): neo-Riemannian moves on major and minor triads. Each
// move keeps two notes and moves one by a step:
// - P (parallel): C ↔ Cm, the third moves a semitone;
// - L (leading-tone exchange): C ↔ Em, the root moves down a semitone (back up from Em);
// - R (relative): C ↔ Am, the fifth moves up a whole tone (back down from Am).
// Each move undoes itself. Pure and deterministic: no audio, no DOM, no score mutation.
import {keys,scales,randomAt,chordLeader,chordLength,chordWindow,playbackBpm,type Score,type Voicing} from './score.ts'
import {voiceLead,invert,degreeOf} from './chords.ts'

export interface Triad {root:number;minor:boolean}
export type WalkMove='P'|'L'|'R'
export const walkKinds=['Hexatonic','Octatonic','Every chord once','Free walk'] as const
export type WalkKind=typeof walkKinds[number]
export const walkColours=['Triads','Sevenths','Ninths'] as const
export type WalkColour=typeof walkColours[number]
// Free walk lengths: every move swaps major and minor, so a closed walk has an
// even length, and the shortest that never undoes a move is six.
export const freeWalkLengths=[6,8,10,12,16,24] as const

const walkPc=(n:number)=>((n%12)+12)%12
const walkId=(t:Triad)=>t.root+(t.minor?12:0)
export const triadName=(t:Triad)=>keys[t.root]+(t.minor?'m':'')
export const triadTones=(t:Triad)=>[0,t.minor?3:4,7]

export function transform(t:Triad,move:WalkMove):Triad{
  const r=t.root
  if(move==='P')return {root:r,minor:!t.minor}
  if(move==='R')return t.minor?{root:walkPc(r+3),minor:false}:{root:walkPc(r+9),minor:true}
  return t.minor?{root:walkPc(r+8),minor:false}:{root:walkPc(r+4),minor:true}
}

// A closed walk of n moves (even, six or more) from start that never undoes
// the previous move, the last move included (it never undoes the first, so the
// walk loops smoothly). Seeded: each step picks among the moves that can
// still close the walk in the moves left, so the search never fails.
function freeMoves(start:Triad,n:number,seed:number):WalkMove[]{
  const all:WalkMove[]=['P','L','R'],home=walkId(start)
  const next=(id:number,m:WalkMove)=>walkId(transform({root:id%12,minor:id>=12},m))
  const pick=(options:WalkMove[],k:number)=>options[Math.floor(randomAt(seed,k*7+3)*options.length)]
  const order=[...all].sort((a,b)=>randomAt(seed,all.indexOf(a)+101)-randomAt(seed,all.indexOf(b)+101))
  for(const first of order){
    // ok[k][id*3+last]: from id, having just made move last, k moves can close the walk.
    const ok:boolean[][]=[Array.from({length:72},(_,x)=>Math.floor(x/3)===home&&all[x%3]!==first)]
    for(let k=1;k<n;k++)ok.push(Array.from({length:72},(_,x)=>all.some(m=>m!==all[x%3]&&ok[k-1][next(Math.floor(x/3),m)*3+all.indexOf(m)])))
    let id=next(home,first)
    if(!ok[n-1][id*3+all.indexOf(first)])continue
    const moves:WalkMove[]=[first]
    for(let k=n-1;k>0;k--){
      const last=moves[moves.length-1]
      const options=all.filter(m=>m!==last&&ok[k-1][next(id,m)*3+all.indexOf(m)])
      const m=pick(options,moves.length)
      moves.push(m);id=next(id,m)
    }
    return moves
  }
  return [...'PLPLPL'.repeat(Math.ceil(n/6))].slice(0,n) as WalkMove[]
}

// The moves of a walk. Hexatonic, Octatonic and Every chord once repeat their
// pattern for as many steps as asked (one lap by default); a Free walk rounds
// an odd length up to the next even one, and never goes below six.
export function walkMoves(kind:WalkKind,start:Triad,steps?:number,seed=0):WalkMove[]{
  const pattern=kind==='Hexatonic'?'PL':kind==='Octatonic'?'RP':'LR'
  const lap=kind==='Hexatonic'?6:kind==='Octatonic'?8:kind==='Every chord once'?24:8
  if(kind==='Free walk'){
    const n=Math.max(6,Math.min(64,Math.round(steps??lap)))
    return freeMoves(start,n+n%2,seed)
  }
  const n=Math.max(1,Math.min(64,Math.round(steps??lap)))
  return Array.from({length:n},(_,i)=>pattern[i%2] as WalkMove)
}

// The chords of a walk, starting with start: one per move, so the move after
// the last chord leads home (for a full lap or a Free walk).
export function walk(kind:WalkKind,start:Triad,steps?:number,seed=0):Triad[]{
  const moves=walkMoves(kind,start,steps,seed),out=[start]
  for(const m of moves.slice(0,-1))out.push(transform(out[out.length-1],m))
  return out
}

// The scene's home chord: the tonic triad of a major or minor mode (a perfect
// fifth and a major or minor third over the key). A scale without a tonic
// triad (Diminished, Whole tone) takes the relative chord: the major triad on
// its minor third, or the minor triad on the sixth under its major third.
export function homeTriad(s:Pick<Score,'root'|'scale'>):Triad{
  const steps=scales[s.scale]??scales.Major,has=(n:number)=>steps.includes(n)
  if(has(7)&&has(4))return {root:s.root,minor:false}
  if(has(7)&&has(3))return {root:s.root,minor:true}
  return has(3)?{root:walkPc(s.root+3),minor:false}:{root:walkPc(s.root+9),minor:true}
}

// Colour notes over the triad, in semitones from the root, and their labels.
const colourTones:Record<WalkColour,{major:number[];minor:number[];labels:[string,string]}>={
  Triads:{major:[],minor:[],labels:['','m']},
  Sevenths:{major:[11],minor:[10],labels:['maj7','m7']},
  Ninths:{major:[11,14],minor:[10,14],labels:['maj9','m9']}
}

// Voice the walk with Write progression's voice leading (voiceLead): the
// triads move by common tones, two notes held and one moving by a step. The
// first chord takes the inversion that keeps the whole walk nearest the home
// chord's register, so walks that climb (Octatonic) or sink (Every chord
// once) stay centred instead of drifting out of range. Colour notes go over
// the triad, each nearest its place in the chord before, never a semitone or
// minor ninth from a triad note, so the triad's step motion is unchanged.
export function walkVoicings(chords:Triad[],colour:WalkColour='Triads'):Voicing[]{
  if(!chords.length)return []
  const base=chords.map(t=>({root:t.root,tones:triadTones(t)}))
  const centre=(tones:number[],root:number)=>tones.reduce((a,t)=>a+root+t,0)/tones.length
  const home=centre(base[0].tones,base[0].root)
  let best:number[][]=[],score=Infinity
  for(const k of [0,1,2,-1,-2,3,-3]){
    const first=invert(base[0].tones,k)
    if(first[0]<-12||first[first.length-1]>24)continue
    const led=voiceLead([{root:base[0].root,tones:first},...base.slice(1)])
    const worst=Math.max(...led.map((tones,i)=>Math.abs(centre(tones,base[i].root)-home)))
    if(worst<score-1e-9){score=worst;best=led}
  }
  const extra=colourTones[colour]
  let previous:number[]=[]
  return chords.map((t,i)=>{
    const tones=[...best[i]],add=t.minor?extra.minor:extra.major
    const triad=best[i]
    const top=Math.max(...triad),low=Math.min(...triad)
    const placed=add.map((c,j)=>{
      const options:number[]=[]
      for(let x=low+1;x<=top+15;x++)
        if(walkPc(x)===walkPc(c)&&!triad.some(y=>Math.abs(x-y)===1||Math.abs(x-y)===13))options.push(x)
      const want=previous[j]===undefined?top+walkPc(c-top):previous[j]-t.root
      return options.sort((a,b)=>Math.abs(a-want)-Math.abs(b-want)||a-b)[0]??top+walkPc(c-top)
    })
    // Two colour notes never sit a semitone apart or on one note.
    if(placed.length===2&&Math.abs(placed[0]-placed[1])<2)placed[1]+=12
    previous=placed.map(x=>x+t.root)
    return {root:t.root,tones:[...tones,...placed].sort((a,b)=>a-b),label:extra.labels[t.minor?1:0]}
  })
}

// The score patch for a walk: one scale degree per chord (the nearest degree
// at or below its root, as Write progression stores) and a voicing for every
// chord, so the readout, pad, bass, chord clock, Melody shape and saving all
// follow the same paths as a written progression. The bass plays each root.
// With fit (Individual voices: Repeating groups keep Advance by), the whole
// walk takes one cycle (chordSpan 1/n, at least 1/64) and any Changes chord
// bass hands the chords back to the clock, as choosing a span in Music does.
export function applyWalk(s:Score,kind:WalkKind,colour:WalkColour='Triads',steps?:number,seed=s.seed,fit=false):Partial<Score>{
  const chords=walk(kind,homeTriad(s),steps,seed),tones=walkVoicings(chords,colour)
  const voicings:Record<number,Voicing>={}
  tones.forEach((v,i)=>{voicings[i]=v})
  // Melody voices follow the walk's chords (Scale follows chord); Repeating
  // groups already play each custom chord's own tones.
  const patch:Partial<Score>={progression:chords.map(t=>degreeOf(t.root,s.root,s.scale)),voicings,savedProgression:undefined,...s.ensemble?{}:{scaleFollowsChord:true}}
  if(!fit||s.ensemble)return patch
  return {...patch,chordSpan:Math.max(1/64,1/chords.length),chordRuns:undefined,...chordLeader({...s,chordRuns:undefined})>=0?{layers:clockLayers(s)}:{}}
}
const clockLayers=(s:Score)=>s.layers.map(v=>v.changesChord?{...v,changesChord:undefined}:v)
// Seconds each chord of an n-chord walk lasts: on the scene's own clock (or
// its Changes chord bass), or fitted into one cycle.
export function walkChordSeconds(s:Score,n:number,fit=false){
  if(!fit||s.ensemble)return chordLength(s)*60/playbackBpm(s)
  return chordLength({...s,chordRuns:undefined,layers:clockLayers(s),chordSpan:Math.max(1/64,1/n)})*60/playbackBpm(s)
}
// Seconds the first n chords take from the start, window by window, as playback moves them: a
// Conversation holds the last chord of each conversation through its release, and Repeating
// groups follow Advance by. Infinity when the chord holds (Advance by Hold).
export function walkSpanSeconds(s:Score,n:number){
  let b=0
  for(let i=0;i<n;i++){
    const w=chordWindow(s,b)
    if(!Number.isFinite(w.end))return Infinity
    b=Math.max(w.end,b+1e-9)
  }
  return b*60/playbackBpm(s)
}
