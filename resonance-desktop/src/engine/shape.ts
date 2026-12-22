import {scales,chordAt,chordLength,chordWindow,randomAt,baseVoices,sweepRank,chordMode,type Score} from './score.ts'

// Melody shape (Music, individual voices). With a shape chosen, the tuned
// melody voices take one ascending set of pitches in voice order: the first
// melody voice is lowest. The Pitch layout draws low to high from inside out,
// so position and pitch agree. Bass and Drum voices keep their own pitches.
// Each voice gets its own pool note, never shared while the range holds them.
// Melodic motion moves the whole set along the pool together on a shared
// clock, so the order never changes. Chaos, Harmony, scale degree index and
// pattern pitch shifts do not move pitch while a shape is on.

const m12=(n:number)=>((n%12)+12)%12
export const shapeFloor=24,shapeCeiling=108

// Tuned melody voices, in voice order.
export function shapedVoices(s:Score){
  const voices:number[]=[]
  for(let i=0;i<s.count;i++){
    const role=s.layers[i]?.role
    if(role!=='Bass'&&role!=='Drum')voices.push(i)
  }
  return voices
}

// The scale's pentatonic subset: drop the less essential note of each
// semitone pair until none is left (Major → major pentatonic, Minor → minor
// pentatonic). Scales without semitones stay whole.
export function pentatonicOf(scale:number[]){
  const pcs=[...new Set(scale.map(m12))].sort((a,b)=>a-b)
  const major=pcs.includes(4)
  const weight=(pc:number)=>pc===0?10:pc===7?8:pc===4?7:pc===3?(major?6:7):pc===9?(major?5:3):pc===10?(major?3:5):
    pc===2||pc===5?4:pc===11?3:pc===6||pc===8?2:1
  for(;;){
    const paired=pcs.filter((pc,j)=>{
      const next=pcs[(j+1)%pcs.length],prev=pcs[(j-1+pcs.length)%pcs.length]
      return pcs.length>1&&(m12(next-pc)===1||m12(pc-prev)===1)
    })
    if(!paired.length)return pcs
    const drop=paired.reduce((a,b)=>weight(b)<weight(a)||weight(b)===weight(a)&&b>a?b:a)
    pcs.splice(pcs.indexOf(drop),1)
  }
}

function notesOf(pcs:Set<number>){
  const pool:number[]=[]
  for(let n=shapeFloor;n<=shapeCeiling;n++)if(pcs.has(m12(n)))pool.push(n)
  return pool
}
// Chord tones through the range with no two neighbours a semitone apart, no
// whole steps below C3 and nothing closer than a fourth below G2 (loose keeps
// only the semitone rule). Where two notes clash the less essential goes:
// extras, other chord tones, then third, fifth, root.
// Extra notes outside the chord (extras) go first.
export function arpeggioPool(pcs:number[],root:number,extras:number[]=[],loose=false){
  const r=m12(root),chord=new Set(pcs.map(m12)),pool=notesOf(new Set([...chord,...extras.map(m12)]))
  const rank=(n:number)=>{const v=m12(n-r);return !chord.has(m12(n))?0:v===0?4:v===7?3:v===3||v===4?2:1}
  const clash=(lo:number,hi:number)=>hi-lo<2||!loose&&(lo<48&&hi-lo<3||lo<43&&hi-lo<5)
  for(let x=1;x<pool.length;){
    if(!clash(pool[x-1],pool[x])){x++;continue}
    pool.splice(rank(pool[x])>rank(pool[x-1])?x-1:x,1)
    x=Math.max(1,x-1)
  }
  return pool
}

// One step of Melodic motion every quarter of a chord span, shared by all
// voices, in pool steps.
export function motionShift(s:Score,beat:number){
  if(!s.mode||s.mode==='Fixed')return 0
  const q=Math.floor(Math.max(0,beat)/(chordLength(s)/4)+1e-9)
  switch(s.mode){
    case 'Rise':return q%4
    case 'Fall':return 3-q%4
    case 'Bounce':return Math.abs(q%6-3)
    case 'Wander':return Math.floor(randomAt(s.seed,q*131+7)*5)-2
  }
  return 0
}

const clampPitch=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
// The window of m pool notes whose lowest sits at or just above the floor,
// lowered when the top would run out of range.
function windowAt(pool:number[],m:number,floor:number){
  const a=pool.findIndex(n=>n>=floor)
  return clampPitch(a<0?pool.length:a,0,Math.max(0,pool.length-m))
}
// Choose m ascending pool notes, each as close as it can be to its target:
// the voice-leading step for a chord change (the same search the voice ladder uses).
export function nearestRun(pool:number[],targets:number[]){
  const m=targets.length,M=pool.length
  let cost=pool.map(p=>Math.abs(p-targets[0]))
  const from:number[][]=[]
  for(let r=1;r<m;r++){
    const next=new Array(M).fill(Infinity),back=new Array(M).fill(-1)
    let best=Infinity,at=-1
    for(let j=0;j<M;j++){
      if(j>0&&cost[j-1]<best){best=cost[j-1];at=j-1}
      if(at>=0){next[j]=best+Math.abs(pool[j]-targets[r]);back[j]=at}
    }
    cost=next;from.push(back)
  }
  let j=0
  for(let x=1;x<M;x++)if(cost[x]<cost[j])j=x
  const picks=[j]
  for(let r=m-2;r>=0;r--){j=from[r][j];picks.unshift(j)}
  return picks
}
type Choice={pool:number[];picks:number[]}
const memo=new Map<string,Choice>()
function remember(key:string,make:()=>Choice){
  let hit=memo.get(key)
  if(!hit){
    if(memo.size>600)memo.clear()
    hit=make()
    memo.set(key,hit)
  }
  return hit
}

// More melody voices than baseVoices: no shape holds a note per voice in a
// pleasant register (E2 to C7 is 57 semitones), so the voices split into
// equal groups in voice order, as copies of a pattern: each group plays the
// shape on its own ascending run of notes between E2 and C7, with every note
// distinct inside it, and groups may share notes. Fewer groups is better, so
// a group is as large as that register holds. Up to baseVoices voices a shape
// is unchanged (one run from the octave's floor, over C1–C8).
export const groupLow=40,groupHigh=96
const inRegister=(pool:number[])=>pool.filter(n=>n>=groupLow&&n<=groupHigh)
// Scale follows chord: the sounding custom chord's own scale (chordMode) on
// its root, or its pentatonic subset, when the main scene follows chords;
// otherwise undefined and shapes read the key's scale as before.
function chordScalePcs(harmony:Score,beat:number,pentatonic=false){
  const c=harmony.scaleFollowsChord&&harmony.progression?.length?chordAt(harmony,beat).custom:undefined
  if(!c)return undefined
  const steps=chordMode(c)
  return (pentatonic?pentatonicOf(steps):steps).map(x=>m12(c.root+x))
}
function chordShapePools(s:Score,harmony:Score,beat:number,grouped:boolean){
  const chord=chordAt(harmony,beat),hs=scales[harmony.scale]
  const step=(n:number)=>hs[n%hs.length]+12*Math.floor(n/hs.length)
  const root=chord.custom?.root??harmony.root+step(chord.degree)
  // Triads (a custom chord keeps all its tones): every chord then has about
  // three tones an octave, so voices move only a little between chords.
  const pcs=chord.custom?chord.pad.map(m12):[0,2,4].map(n=>m12(harmony.root+step(chord.degree+n)))
  const scalePcs=hs.map(x=>m12(harmony.root+x)),tonicPcs=[0,2,4].map(n=>m12(harmony.root+step(n)))
  // The chord's tensions come from its own scale when the scale follows the chord.
  const own=chordScalePcs(harmony,beat)
  const clearIn=(from:number[],pc:number[])=>from.filter(x=>!pc.some(c=>m12(x-c)===1||m12(c-x)===1))
  const clear=(pc:number[])=>clearIn(own??scalePcs,pc)
  // Grouped: chord tones and the scale tensions clear of them, in register.
  const rich=(pc:number[],r:number,from:number[])=>inRegister(arpeggioPool(pc,r,clearIn(from,pc)))
  return {pcs,root,scalePcs,tonicPcs,clear,tonic:grouped?rich(tonicPcs,harmony.root,scalePcs):undefined,pool:grouped?rich(pcs,root,own??scalePcs):undefined}
}
// A moment inside each chord of the progression (and the start).
function chordBeats(h:Score){
  const beats=[0]
  if(!h.progression?.length)return beats
  let w=chordWindow(h,0)
  for(let c=0;c<h.progression.length&&Number.isFinite(w.end);c++){beats.push((w.start+w.end)/2);w=chordWindow(h,w.end)}
  return beats
}
const sizes=new Map<string,number>()
// Voices per group past baseVoices melody voices, or undefined. A chord
// arpeggio's groups fit the chord with the fewest notes in register.
export function shapeGroupSize(s:Score,harmony:Score=s){
  const shape=s.melodyShape,m=shapedVoices(s).length
  if(!shape||shape==='As composed'||m<=baseVoices)return undefined
  const key=JSON.stringify([shape,m,s.scale,s.root,harmony.scale,harmony.root,harmony.progression,harmony.voicings,!!harmony.scaleFollowsChord])
  let size=sizes.get(key)
  if(size===undefined){
    const fit=Math.max(1,shape==='Chord arpeggio'?Math.min(chordShapePools(s,harmony,0,true).tonic!.length,
      ...chordBeats(harmony).map(b=>chordShapePools(s,harmony,b,true).pool!.length)):
      Math.min(...chordBeats(harmony).map(b=>inRegister(notesOf(new Set(chordScalePcs(harmony,b,shape==='Pentatonic')??
        (shape==='Pentatonic'?pentatonicOf(scales[s.scale]):scales[s.scale]).map(x=>m12(s.root+x))))).length)))
    size=Math.ceil(m/Math.ceil(m/fit))
    if(sizes.size>200)sizes.clear()
    sizes.set(key,size)
  }
  return size
}
// The group of a shaped melody voice (1, 2, ... in voice order) past
// baseVoices melody voices, or undefined.
export function shapeGroup(s:Score,i:number){
  const size=shapeGroupSize(s),rank=shapedVoices(s).indexOf(i)
  return size&&rank>=0?1+Math.floor(rank/size):undefined
}
function groupedPitch(s:Score,rank:number,beat:number,harmony:Score,size:number){
  const shape=s.melodyShape,floor=12*(s.octave+1)+s.root,index=rank%size
  let choice:Choice
  if(shape==='Chord arpeggio'){
    const {pcs,root,tonicPcs,tonic,pool}=chordShapePools(s,harmony,beat,true)
    const key=['grouped',shape,pcs.slice().sort((a,b)=>a-b),m12(root),tonicPcs,harmony.root,harmony.scale,floor,size].join('|')
    choice=remember(key,()=>{
      // A chord short of notes in register keeps its full pool.
      const notes=pool!.length>=size?pool!:arpeggioPool(pcs,root,chordShapePools(s,harmony,beat,false).clear(pcs))
      const a0=windowAt(tonic!,size,floor)
      return {pool:notes,picks:notes.length<size||tonic!.length<size?[]:nearestRun(notes,tonic!.slice(a0,a0+size))}
    })
  }else{
    const pcs=chordScalePcs(harmony,beat,shape==='Pentatonic')??(shape==='Pentatonic'?pentatonicOf(scales[s.scale]):scales[s.scale]).map(x=>m12(s.root+x))
    const key=['grouped',shape,pcs,floor,size].join('|')
    choice=remember(key,()=>{
      const pool=inRegister(notesOf(new Set(pcs))),start=windowAt(pool,size,floor)
      return {pool,picks:pool.length<size?[]:Array.from({length:size},(_,r)=>start+r)}
    })
  }
  const {pool,picks}=choice
  if(!picks.length)return pool[index%pool.length]
  // Motion slides the group along the pool, within the register.
  const down=pool.findIndex(n=>n>=groupLow)-picks[0],up=pool.filter(n=>n<=groupHigh).length-1-picks[size-1]
  const shift=down<=up?clampPitch(motionShift(s,beat),Math.min(0,down),Math.max(0,up)):0
  return pool[picks[index]+shift]
}

export function shapedPitch(s:Score,i:number,beat:number,harmony:Score=s):number|undefined{
  const shape=s.melodyShape
  const voices=shapedVoices(s)
  if(!shape||shape==='As composed'||!voices.includes(i))return undefined
  const m=voices.length,floor=12*(s.octave+1)+s.root
  const grouped=m>baseVoices?shapeGroupSize(s,harmony):undefined
  // A sweep order (no voice ladder) gives each voice its place by speed.
  const rank=sweepRank(s,voices,i,grouped)
  if(grouped)return groupedPitch(s,rank,beat,harmony,grouped)
  const scale=scales[s.scale]
  let choice:Choice
  if(shape==='Chord arpeggio'){
    const chord=chordAt(harmony,beat),hs=scales[harmony.scale]
    const step=(n:number)=>hs[n%hs.length]+12*Math.floor(n/hs.length)
    const root=chord.custom?.root??harmony.root+step(chord.degree)
    // Triads (a custom chord keeps all its tones): every chord then has about
    // three tones an octave, so voices move only a little between chords.
    const pcs=chord.custom?chord.pad.map(m12):[0,2,4].map(n=>m12(harmony.root+step(chord.degree+n)))
    const scalePcs=hs.map(x=>m12(harmony.root+x)),tonicPcs=[0,2,4].map(n=>m12(harmony.root+step(n)))
    // Past fourteen voices a triad would span the whole keyboard, so every
    // chord adds the scale notes that sit clear of it (no semitone rubs).
    const rich=m>14
    const own=chordScalePcs(harmony,beat)
    const key=[shape,pcs.slice().sort((a,b)=>a-b),m12(root),tonicPcs,harmony.root,scalePcs,floor,m,own?.join(' ')??''].join('|')
    choice=remember(key,()=>{
      // Too few chord tones for every voice: fold in the scale's tensions
      // that sit clear of the chord, then the rest of the scale, still with
      // no semitone neighbours, before any voice has to share a note.
      const full=(pc:number[],r:number,from:number[])=>{
        const clear=from.filter(x=>!pc.some(c=>m12(x-c)===1||m12(c-x)===1))
        let p=arpeggioPool(pc,r,rich?clear:[])
        if(p.length<m)p=arpeggioPool(pc,r,clear)
        if(p.length<m)p=arpeggioPool(pc,r,from)
        if(p.length<m)p=arpeggioPool(pc,r,from,true)
        return p
      }
      const pool=full(pcs,root,own??scalePcs),tonic=full(tonicPcs,harmony.root,scalePcs)
      if(pool.length<m||tonic.length<m)return {pool,picks:[]}
      // Voice leading: each voice takes the chord tone nearest its place in
      // the home chord, keeping the order. On the home chord that is the
      // run of consecutive tones from the floor up.
      const a0=windowAt(tonic,m,floor)
      return {pool,picks:nearestRun(pool,tonic.slice(a0,a0+m))}
    })
  }else{
    const pcs=chordScalePcs(harmony,beat,shape==='Pentatonic')??(shape==='Pentatonic'?pentatonicOf(scale):scale).map(x=>m12(s.root+x))
    const key=[shape,pcs,floor,m].join('|')
    choice=remember(key,()=>{
      const pool=notesOf(new Set(pcs)),start=windowAt(pool,m,floor)
      return {pool,picks:pool.length<m?[]:Array.from({length:m},(_,r)=>start+r)}
    })
  }
  const {pool,picks}=choice
  // More voices than notes in range: the only case where voices share a note.
  if(pool.length<m)return pool[rank%pool.length]
  // Motion slides every voice the same number of pool steps, within range.
  const shift=clampPitch(motionShift(s,beat),-picks[0],pool.length-1-picks[m-1])
  return pool[picks[rank]+shift]
}
