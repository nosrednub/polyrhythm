// Discovery v2 and v3: curated harmony, intentional rhythm and register.
// A pure function of (seed, volume). Never reorder or edit the tables below:
// every entry, weight and draw order is part of what a discovery number means.
// Add new material only in a new generator version.
import {ensembleDefaults,population,type Ensemble} from './ensemble.ts'
import {discovery,keys,makeScore,defaultLayer,withVoices,maxVoices,baseVoices,lowIntervalLimits,roughLimits,randomAt,voicedPitch,ladderRungs,ladderTones,groupRungs,ladderCeiling,chordAt,note,scales,type LadderGroup,type Geometry,type Instrument,type Layer,type Score,type Step,type Voicing,bassPatches} from './score.ts'
import {parseProgression} from './chords.ts'
import {applyProgression} from './progression.ts'
import {applyLook,applySound,type LookKit,type SoundKit} from './kits.ts'
import {artOrigin,type ArtLayer} from './art.ts'
import {applyWalk,type WalkKind,type WalkColour} from './walk.ts'
import {irisPhrase,ringFamily,ringFamilies,type Conversation,type ConversationPart} from './iris.ts'
import {chordPool} from './voice.ts'
import {ratioSets,type Harmonograph,type PenPart} from './pendulum.ts'

export const moods=['Dawn','Night','Tide','Glass','Ember','Cathedral'] as const
export type Mood=typeof moods[number]
export const v2Scales=['Major','Minor','Dorian','Lydian','Mixolydian','Pentatonic','Minor pentatonic'] as const
type Mode='Major'|'Minor'|'Dorian'|'Lydian'|'Mixolydian'
export interface BankEntry {name:string;mood:Mood;mode:Mode;text:string;chromatic?:boolean}

// Original progressions, all written with a C tonic and transposed to the
// chosen key. Chord names follow chords.ts; slash basses are pedal or line tones.
export const progressionBank:BankEntry[]=[
  // Dawn: bright, opening, rising lines.
  {name:'First Light',mood:'Dawn',mode:'Lydian',text:'Cmaj7 – D/C – Em9 – Bm7 – Am11 – D6/9'},
  {name:'Orchard Morning',mood:'Dawn',mode:'Major',text:'Cadd9 – G/B – Am7 – Fmaj9 – C/E – Fmaj7♯11 – Gsus4 – G'},
  {name:'Paper Kite',mood:'Dawn',mode:'Major',text:'Fmaj9 – C/E – Dm11 – Cadd9 – B♭maj7 – Fmaj7/A – G9sus4 – C6/9'},
  {name:'Rising Sap',mood:'Dawn',mode:'Major',text:'C – Caug – C6 – C7 – Fmaj9 – Fm6 – Cmaj9/G – G13sus4'},
  {name:'Skylark Field',mood:'Dawn',mode:'Lydian',text:'Cadd9 – D/C – Gmaj7/B – Em9 – Am7 – Bm7 – Cmaj9♯11 – D9sus4'},
  {name:'Thaw',mood:'Dawn',mode:'Major',text:'Csus4 – Cadd9 – Gsus4/B – G/B – Asus4 – Am7 – Fsus2 – Fmaj7'},
  // Night: minor and Dorian colour, slow descents, a Phrygian sigh.
  {name:'Night Ferry',mood:'Night',mode:'Minor',text:'Cm9 – A♭maj9 – E♭maj7/G – B♭sus2 – Fm11 – A♭6/9 – B♭9sus4 – Cm(add9)'},
  {name:'Slow Descent',mood:'Night',mode:'Minor',text:'Cm(add9) – Cm(maj7) – Cm7 – Cm6 – A♭maj7 – Fm9 – G7sus4 – G7'},
  {name:'Lamplighter',mood:'Night',mode:'Dorian',text:'Cm11 – F13 – E♭maj9 – Dm7 – Cm9 – B♭6/9 – F9sus4'},
  {name:'Velvet Hour',mood:'Night',mode:'Minor',text:'Cm9 – A♭maj7 – Fm9 – D♭maj7♯11 – E♭6/9 – Gsus4',chromatic:true},
  {name:'Moth Orbit',mood:'Night',mode:'Dorian',text:'Cm9 – Gm7/D – E♭maj9 – F/E♭ – B♭/D – Cm11'},
  {name:'Cold Harbor',mood:'Night',mode:'Minor',text:'Fm9 – Cm/E♭ – A♭maj7 – B♭6 – Gm7 – Cm(add11) – A♭maj9♯11 – B♭sus2'},
  // Tide: oscillating, borrowed chords that pull and release.
  {name:'Lantern Tide',mood:'Tide',mode:'Major',text:'Cmaj9 – Em7 – Fmaj7♯11 – Fm6 – Cmaj7/G – Am9 – Dm11 – G9sus4'},
  {name:'Kelp Forest',mood:'Tide',mode:'Dorian',text:'Cm11 – F13 – Cm9 – F9 – E♭maj7 – B♭6/9 – F9sus4 – F13'},
  {name:'Harbor Lights',mood:'Tide',mode:'Major',text:'Cadd9 – Em7 – A♭maj7 – B♭6/9 – Csus2 – Fmaj9 – A♭maj7♯11 – B♭add9'},
  {name:'Undertow',mood:'Tide',mode:'Minor',text:'Cm9 – B♭add9 – A♭maj9 – Gm7 – Fm11 – E♭maj7 – A♭6/9 – Gsus4'},
  {name:'Brine Swell',mood:'Tide',mode:'Lydian',text:'Cmaj9 – D/C – Cmaj9 – Bm7 – Em9 – Am11 – D9sus4 – D/F♯'},
  {name:'Slack Water',mood:'Tide',mode:'Major',text:'Fmaj9 – G6 – Em7 – Am7 – Dm9 – B♭maj7 – Fmaj7/C – Gsus4'},
  // Glass: clear fifths, suspensions, mediant shifts.
  {name:'Hollow Bell',mood:'Glass',mode:'Lydian',text:'Cmaj9♯11 – Bm7 – Am9 – D6/9'},
  {name:'Frost Lattice',mood:'Glass',mode:'Major',text:'Csus2 – G/C – Fmaj9/C – Cadd9 – Am(add11) – Em7 – Fmaj7sus2 – Gsus2'},
  {name:'Glass Meridian',mood:'Glass',mode:'Major',text:'Cmaj9 – E♭maj9 – A♭maj7♯11 – Fm9 – Cmaj7/G – Dm11 – B♭6/9 – G9sus4',chromatic:true},
  {name:'Clear Water Lens',mood:'Glass',mode:'Lydian',text:'Cadd9 – D/C – Em(add9) – Cmaj9♯11 – Am9 – Bm7 – Em7 – D6/9'},
  {name:'Quartz Garden',mood:'Glass',mode:'Major',text:'Cadd9 – Am(add11) – Fmaj9 – Dm11 – Cadd9/E – Fmaj7♯11 – Dm9 – Gsus2'},
  {name:'Starlit Mirror',mood:'Glass',mode:'Major',text:'Fmaj7♯11 – Em7 – Dm9 – Cmaj9 – B♭maj7♯11 – Am11 – Gsus4 – Fadd9'},
  // Ember: warm Mixolydian and Dorian, soul-tinged extensions, deceptive turns.
  {name:'Ember Road',mood:'Ember',mode:'Mixolydian',text:'C9sus4 – B♭add9 – Fmaj7/A – Gm9 – Dm11 – B♭maj9 – Csus4 – C6/9'},
  {name:'Hearthstone',mood:'Ember',mode:'Dorian',text:'Cm9 – F13 – B♭maj9 – E♭maj7♯11 – Dm7 – Gm9 – Cm11 – F9sus4'},
  {name:'Unfinished Letter',mood:'Ember',mode:'Major',text:'Fmaj9 – G9sus4 – Em7 – Am9 – Dm11 – G13sus4 – A♭maj7 – B♭add9'},
  {name:'Copper Dusk',mood:'Ember',mode:'Mixolydian',text:'C – B♭/C – Fmaj9/C – C9sus4 – Gm7 – B♭6/9 – Fadd9/A – Csus4'},
  {name:'Amber Turn',mood:'Ember',mode:'Major',text:'Cmaj9 – Am9 – Dm9 – G13 – Em7 – A7sus4 – Dm11 – G9sus4'},
  {name:'Low Sun',mood:'Ember',mode:'Minor',text:'Cm(add9) – Fm9 – B♭13 – E♭maj9 – A♭maj7♯11 – Dm7♭5 – G7sus4 – G7'},
  // Cathedral: pedal points and organ space.
  {name:'Cathedral Floor',mood:'Cathedral',mode:'Major',text:'Csus2 – Fmaj7/C – G/C – Fadd9/C – A♭maj7/C – B♭/C – Csus4 – C'},
  {name:'Vaulted Air',mood:'Cathedral',mode:'Minor',text:'Cm(add9) – A♭/C – B♭/C – Cm7 – Fm9/C – D♭maj7/C – B♭/C – Gsus4/C',chromatic:true},
  {name:'Nave Light',mood:'Cathedral',mode:'Lydian',text:'Cmaj9 – D/C – G/B – Em9 – Am11 – D/F♯ – Cmaj7♯11/G – D9sus4'},
  {name:'Choir Loft',mood:'Cathedral',mode:'Major',text:'C – Gsus4/B – G/B – Am7 – Fmaj9 – C/E – Dm11 – G9sus4'},
  {name:'Stone Psalm',mood:'Cathedral',mode:'Minor',text:'Cm – Gm/B♭ – A♭maj7 – E♭/G – Fm9 – Cm/E♭ – D♭maj7♯11 – Gsus4',chromatic:true},
  {name:'Rose Window',mood:'Cathedral',mode:'Major',text:'Cadd9 – Fm6/C – Cmaj9 – A♭maj7/C – B♭6/9/C – Fmaj7♯11/C – Gsus4/C – Csus2'},
]

// Turn counts per voice, slowest first. Every family is coprime (the counts
// share no common factor), so all voices meet only once per cycle; pairs and
// subsets meet at simple fractions of it along the way.
export const rhythmFamilies=['Consecutive','Harmonic','Golden','Silver','Odd ladder'] as const
export type RhythmFamily=typeof rhythmFamilies[number]
export function familyTurns(family:RhythmFamily,count:number,start:number){
  const beatty=(ratio:number,i:number)=>start+Math.floor((i+1)*ratio)
  return Array.from({length:count},(_,i)=>{
    switch(family){
      case 'Harmonic':return start+i // the harmonic series from its first or second partial
      case 'Golden':return beatty((1+Math.sqrt(5))/2,i)
      case 'Silver':return beatty(Math.SQRT2,i)
      case 'Odd ladder':return 2*(start+i)+1
      default:return start+i
    }
  })
}

// Rewrite a C-tonic progression in another key using the app's own note names.
export function transposeProgression(text:string,key:number){
  const {chords,errors}=parseProgression(text,0,'Major')
  if(errors.length)throw Error('Unparsable progression: '+errors.map(e=>e.source).join(' '))
  return chords.map(c=>{
    const quality=c.bass===undefined?c.label:c.label.slice(0,c.label.lastIndexOf('/'))
    return keys[(c.root+key)%12]+quality+(c.bass===undefined?'':'/'+keys[(c.bass+key)%12])
  }).join(' – ')
}

// Seeded generator (mulberry32). Distinct from v1's LCG so the two never share draws.
function generator(seed:number,salt=0x5eed2a17){
  let state=(seed^salt)>>>0
  const next=()=>{
    state=(state+0x6d2b79f5)>>>0
    let t=state
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
  return {
    next,
    pick<T>(choices:readonly T[]):T{return choices[Math.floor(next()*choices.length)]},
    int(min:number,max:number){return min+Math.floor(next()*(max-min+1))}
  }
}

const pitchClass=(n:number)=>((n%12)+12)%12
const sorted=(t:number[])=>[...t].sort((a,b)=>a-b)
const toneLow=-24,toneHigh=40

// Interval classes a pad may rest on, relative to the chord root: the root
// or fifth (or the written bass), else a third or sus tone, but only those
// that sit consonantly over the bass part (a pedal may lie outside the chord).
function footing(v:Voicing){
  const classes=new Set(v.tones.map(pitchClass))
  const under=pitchClass((v.bass??v.root)-v.root)
  const over=(c:number)=>[0,3,4,5,7,8,9].includes(pitchClass(c-under))
  const strict=new Set([0,7,...(v.bass===undefined?[]:[under])].filter(c=>classes.has(c)&&over(c)))
  const loose=new Set([...classes].filter(over))
  return {strict,loose}
}
// A clean pad: no adjacent minor second anywhere, nothing closer than a minor
// third below G3, and a bottom tone that sits consonantly over the bass part.
export function cleanVoicing(v:Voicing,base=48){
  const bad=(t:number[],bottom:Set<number>)=>{
    if(new Set(t).size!==t.length||t[0]<toneLow||t[t.length-1]>toneHigh||t[t.length-1]-t[0]>31)return true
    if(!bottom.has(pitchClass(t[0])))return true
    for(let j=1;j<t.length;j++){
      const gap=t[j]-t[j-1]
      if(gap===1||(base+v.root+t[j-1]<55&&gap<3))return true
    }
    // Moving voices climb the voicing in repeats (see voicedPitch); the top
    // tone must not rub a semitone against the next repeat of the bottom one.
    const span=Math.floor((t[t.length-1]-t[0])/12)+1
    return t[0]+12*span-t[t.length-1]===1
  }
  return {bad,footing:footing(v)}
}
// Search octave moves of each tone for the nearest voicing that passes.
function refine(v:Voicing,base:number):Voicing{
  const original=sorted(v.tones),{bad,footing:f}=cleanVoicing(v,base)
  for(const bottom of [f.strict,f.loose]){
    let best:number[]|undefined,cost=Infinity
    const total=3**original.length
    for(let code=0;code<total;code++){
      let c=code,moved=0
      const t=original.map(x=>{const shift=c%3-1;c=Math.floor(c/3);moved+=Math.abs(shift);return x+12*shift})
      const s=sorted(t)
      if(bad(s,bottom))continue
      // Prefer few moves, then keep the pad near its voice-led height.
      const drift=Math.abs(s.reduce((a,b)=>a+b,0)-original.reduce((a,b)=>a+b,0))/s.length
      const score=moved*100+drift
      if(score<cost){cost=score;best=s}
    }
    if(best)return {...v,tones:best}
  }
  return {...v,tones:original}
}

type MoodStyle={views:Geometry[];palettes:string[];sounds:Instrument[];overlays:Instrument[];bass:(keyof typeof bassPatches)[];resonance:[number,number];air:[number,number]}
// The slow, roomy bed every discovery since v3 starts from. Its draws are part of each number's
// sequence: never add, drop or reorder one.
function calmBed(r:ReturnType<typeof generator>,style:MoodStyle,chromatic?:boolean){
  const [lo,hi]=chromatic?[40,50]:style.resonance
  return {octave:3,bpm:r.pick([20,24,30,36]),slowdown:1,chaos:0,harmony:100,mode:'Fixed' as const,
    bassSound:r.pick(style.bass),bassOctave:-1,
    resonance:r.int(lo,hi),air:r.int(...style.air),
    bass:r.int(52,72),pad:r.int(30,48),
    attack:r.int(20,120),release:r.int(5200,9000),
    space:r.int(62,84),delay:r.int(12,26),echoTime:r.int(5,9)*100,feedback:r.int(26,42),tone:r.int(22,40)*100,
    ambienceLevel:r.int(48,68),effectsLevel:r.int(55,72),
    stars:r.int(8,24),links:r.int(20,45),glow:r.int(36,56),trail:r.int(40,70),ellipse:0,
    currentDepth:r.int(28,58),currentPeriod:r.int(30,64)}
}
const styles:Record<Mood,MoodStyle>={
  Dawn:{views:['Pendulums','Strings','Orbits'],palettes:['Dusk','Aurora'],sounds:['Felt','Glass','Marimba'],overlays:['Glass','Pad'],bass:['Bowed bass'],resonance:[45,62],air:[0,6]},
  Night:{views:['Orbits','Cascade','Pendulums','Ripples'],palettes:['Nebula','Glacier'],sounds:['Felt','Pad','Glass'],overlays:['Pad','Glass'],bass:['Sub bass','Bowed bass'],resonance:[55,75],air:[4,14]},
  Tide:{views:['Ripples','Pendulums','Strings'],palettes:['Liquid','Glacier','Aurora'],sounds:['Glass','Marimba','Pad'],overlays:['Felt','Glass'],bass:['Bowed bass','Sub bass'],resonance:[50,70],air:[6,16]},
  Glass:{views:['Lissajous','Orbits','Strings'],palettes:['Glacier','Liquid','Circuits'],sounds:['Glass','Marimba'],overlays:['Pad','Glass'],bass:['Bowed bass','Sub bass'],resonance:[40,55],air:[0,8]},
  Ember:{views:['Cascade','Orbits','Pendulums'],palettes:['Ember','Dusk'],sounds:['Marimba','Felt','Pad'],overlays:['Felt','Marimba'],bass:['Bowed bass'],resonance:[50,68],air:[0,8]},
  Cathedral:{views:['Pendulums','Lissajous','Ripples'],palettes:['Dusk','Aurora','Nebula'],sounds:['Pad','Glass','Felt'],overlays:['Pad','Glass'],bass:['Pipe organ'],resonance:[60,75],air:[2,10]},
}
const pentatonic:Partial<Record<Mode,Score['scale']>>={Major:'Pentatonic',Lydian:'Pentatonic',Minor:'Minor pentatonic',Dorian:'Minor pentatonic'}
// Degree index → voicing index when Harmony is 100 (see note() in score.ts).
const harmonic=[0,2,4,6,7,9,11,13,14,16,18,20]
const ceiling=100

// Harmony: voice-lead the progression, then settle every pad into a clean
// register around A2–A3 so moving voices index only consonant chord tones.
export function settleHarmony(s:Score,entry:BankEntry,root:number){
  const applied=applyProgression(s,transposeProgression(entry.text,root),true)
  if(!applied)throw Error('Progression failed to parse: '+entry.name)
  s.progression=applied.progression
  const leading=Object.values(applied.voicings!)
  const floor=(list:Voicing[])=>list.reduce((sum,v)=>sum+48+v.root+Math.min(...v.tones),0)/list.length
  const lift=12*Math.round((51-floor(leading))/12)
  let clean=leading.map(v=>refine({...v,tones:v.tones.map(t=>t+lift)},48))
  // Refining can sink or raise a pad;
  // or lift it; move the whole progression back an octave together when that stays clean.
  const shift=(list:Voicing[],by:number)=>list.map(v=>({...v,tones:v.tones.map(t=>t+by)}))
  const passes=(v:Voicing)=>{const {bad,footing:f}=cleanVoicing(v,48);return !bad(sorted(v.tones),f.loose)}
  if(floor(clean)<46&&clean.every(v=>Math.max(...v.tones)+12<=toneHigh))clean=shift(clean,12)
  else if(floor(clean)>57&&shift(clean,-12).every(passes))clean=shift(clean,-12)
  s.voicings=Object.fromEntries(clean.map((v,i)=>[i,v]))
  const chords=clean
  return chords
}

export function discoveryV2(seed:number,volume:number):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const r=generator(seed)
  const entry=r.pick(progressionBank),style=styles[entry.mood]
  const root=r.int(0,11)
  const scale=r.next()<.25&&pentatonic[entry.mode]?pentatonic[entry.mode]!:entry.mode
  const view=r.pick(style.views)
  const grouped=r.next()<.25
  const sound=r.pick(style.sounds)
  const overlays=style.overlays.filter(o=>o!==sound)
  const overlay=r.next()<.55&&overlays.length?r.pick(overlays):undefined
  const [lo,hi]=entry.chromatic?[40,50]:style.resonance
  const base=makeScore('Discovery '+seed+' · '+entry.name)
  const s:Score={...base,
    discoveryVersion:2,seed,volume,root,scale,sound,view,palette:r.pick(style.palettes),
    octave:3,bpm:r.pick([20,24,30,36]),slowdown:1,chaos:0,harmony:100,mode:'Fixed',
    bassSound:r.pick(style.bass),bassOctave:r.pick([-1,-1,0]),
    resonance:r.int(lo,hi),air:r.int(...style.air),
    bass:r.int(58,80),pad:r.int(40,60),
    attack:sound==='Pad'?r.int(150,320):r.int(25,140),release:r.int(5200,9800),
    space:r.int(62,84),delay:r.int(14,30),echoTime:r.int(5,9)*100,feedback:r.int(28,46),tone:r.int(22,40)*100,
    ambienceLevel:r.int(48,68),effectsLevel:r.int(55,72),
    stars:r.int(8,30),links:r.int(0,28),glow:r.int(36,60),trail:r.int(40,74),ellipse:0,
    currentDepth:r.int(28,58),currentPeriod:r.int(30,64)}
  if(overlay){s.overlay=overlay;s.blend=r.int(14,34)}

  const chords=settleHarmony(s,entry,root)
  const pitch=(n:number,octave=s.octave)=>chords.map(v=>voicedPitch(octave,v,n))

  if(grouped)return groupedScene(s,r,chords)

  // Rhythm with intention: a family of turn counts, a long cycle and a chord
  // change on a simple fraction of it so harmony moves at partial alignments.
  const count=r.pick([8,10,12,12,14,16,16,18,20,24])
  const family=r.pick(rhythmFamilies)
  const start=family==='Harmonic'?r.pick([1,2]):family==='Consecutive'?r.int(4,12):family==='Odd ladder'?r.int(2,6):r.int(3,8)
  const turns=familyTurns(family,count,start)
  // Pendulums and Strings strike at both ends of a swing, so every voice also
  // meets halfway through the cycle; give them the longer cycles.
  const swings=view==='Pendulums'||view==='Strings'?2:1
  const strikes=turns.reduce((a,b)=>a+b,0)*swings
  const lengths=[180,240,300,360,420,480,540,600].filter(t=>t/swings>=180)
  const calm=lengths.filter(t=>strikes/t>=.45&&strikes/t<=2.2)
  s.seconds=calm.length?r.pick(calm):lengths[strikes/lengths[lengths.length-1]>2.2?lengths.length-1:0]
  const spans=[1/2,1/4,1/8].filter(f=>s.seconds!*f>=25&&s.seconds!*f<=100)
  const home=spans.find(f=>Math.abs(f*chords.length-1)<1e-9)
  s.chordSpan=home&&r.next()<.5?home:r.pick(spans.length?spans:[1/8])
  s.count=count
  // One source of melodic movement at a time keeps every voice in its register.
  s.mode=r.pick(['Fixed','Fixed','Fixed','Fixed','Rise','Bounce'])
  if(s.mode==='Fixed'&&r.next()<.35)s.chaos=r.int(2,6)
  else s.harmony=r.pick([94,97,100,100])

  // Register = size: the slowest voices sit lowest and the fastest highest,
  // climbing the chord tones of the pad. Without chaos the one or two slowest
  // become bass voices an octave under the pad's root or fifth.
  let motion=r.pick(s.mode==='Fixed'?[0,1,2]:[0,1])
  const plan=()=>{
    const basses=s.chaos?0:count>=16?2:count>=10?1:0
    // Keep downward steps and chaos from wrapping a low voice under the pad.
    const low=Math.max(basses?1:0,(s.chaos?2:0)+(motion===2?1:0))
    // The highest chord-tone index whose upward motion stays under the ceiling.
    const reach=(s.mode==='Fixed'?0:3)+(motion?1:0)+(s.chaos?2:0)
    let high=low
    while(high<21&&Math.max(...pitch(high+1+reach))<=ceiling)high++
    return {basses,low,high,short:high-low<Math.min(count-basses-1,s.mode==='Fixed'?5:3)}
  }
  // A high or wide pad leaves a short ladder of chord tones. Give voices room
  // by removing chaos, then Rise or Bounce, then the downward step, and last
  // by moving the voices down an octave.
  let p=plan()
  if(p.short&&s.chaos){s.chaos=0;s.harmony=100;p=plan()}
  if(p.short&&s.mode!=='Fixed'){s.mode='Fixed';p=plan()}
  if(p.short&&motion===2){motion=1;p=plan()}
  if(p.short&&Math.min(...pitch(p.low,2))>=48){s.octave=2;p=plan()}
  const {basses,low,high}=p
  const melodic=count-basses
  // Patterns shape accents and neighbour tones but never rest, so every
  // reunion sounds with all of its voices.
  const patterns:(Step[]|undefined)[]=[undefined,[{},{velocity:84},{pitch:1,velocity:88},{velocity:80}],[{},{pitch:-1,velocity:82},{},{pitch:1,velocity:90}]]
  s.layers=s.layers.map((l,i):Layer=>{
    const layer:Layer={degree:0,pan:Math.round(62*Math.sin(i*2.39996))||0,volume:58,phase:0,muted:false,sound:'Inherit',turns:turns[i]??4+i}
    if(i>=count)return layer
    if(i<basses){
      // Steps cancel the melodic motion so bass voices stay on the pad's floor.
      const hold=s.mode==='Rise'?[0,-1,-2,-3]:s.mode==='Bounce'?[-3,-2,-1,0,-1,-2]:[]
      return {...layer,degree:0,role:'Bass',bassInterval:s.octave===3?-12:0,volume:72-i*4,pan:i?-14:12,
        sound:sound==='Glass'||sound==='Marimba'?'Pad':'Inherit',...(hold.length?{steps:hold.map(p=>p?{pitch:p}:{})}:{})}
    }
    const j=i-basses,faster=melodic>1?j/(melodic-1):0
    const index=Math.round(low+(Math.max(low,high)-low)*faster)
    // Reach the chosen chord tone through the degree and, where Harmony's
    // mapping skips it, a constant pitch step.
    const mapped=randomAt(s.seed,i+17)<s.harmony/100
    let degree=Math.min(11,index),offset=index-degree
    if(mapped){
      degree=harmonic.reduce((best,e,d)=>Math.abs(index-e)<Math.abs(index-harmonic[best])?d:best,0)
      offset=index-harmonic[degree]
    }
    const pattern=patterns[j%2?motion:Math.max(0,motion-1)]??(offset?[{}]:undefined)
    const steps=pattern?.map(step=>{
      const out:Step={...step}
      const shift=(step.pitch??0)+offset
      if(shift)out.pitch=shift;else delete out.pitch
      return out
    })
    return {...layer,degree,volume:Math.round(66-20*faster)+(j%3)*2,...(steps?{steps}:{})}
  })
  return s
}

function groupedScene(s:Score,r:ReturnType<typeof generator>,chords:Voicing[]):Score{
  const notes=r.int(5,8),groups=r.int(3,6),lap=r.pick([30,36,40,48,54,60])
  const motifs=[[1,2,3,4,5,4,3,2],[1,3,2,4,3,5,4,6],[1,2,3,5,4,3,2,1],[2,1,3,2,4,3,5,4],[1,3,5,4,2,3,4,6]]
  const motif=r.pick(motifs).slice(0,notes)
  const top=Math.max(...motif)-1
  let octave=4
  while(octave>2&&Math.max(...chords.map(v=>voicedPitch(octave,v,top)))>ceiling)octave--
  const strike=r.next()<.35
  const ensemble:Ensemble={...ensembleDefaults,notes,groups,copies:1,lap,
    drift:r.int(30,70)*10,noteDrift:r.int(40,80)*10,
    path:r.pick(['Polygon','Circle','Star','Petals','Pendulum'] as const),sides:r.pick([5,6,7,8,9,12]),
    motion:'Forward',twist:r.int(0,30),depth:r.int(40,70),
    order:'Custom',motif,clock:strike?'Strike':'Cycle',interval:12,
    group:groups,copy:1,slot:notes,texture:'Resonate',strikeLine:'Straight'}
  return {...s,octave,ensemble,chordSpan:1,mode:'Fixed',chaos:0,harmony:100}
}

// Discovery v3: many voices, each on its own pitch. One recipe per scene:
// the mood picks the progression, an instrument ensemble in register bands,
// views with a clear strike line and a single-hue palette. Voices are ordered
// by speed and pitch follows (see the voice ladder in score.ts), so the drift
// of nearly consecutive turn counts is heard as rising and falling sweeps that
// resolve into the full chord at every reunion.
// Never reorder or edit these tables: they are part of what a v3 number means.
type Bands={bass:Instrument;low:Instrument;middle:Instrument;high:Instrument}
const ensembles:Record<Mood,Bands[]>={
  Dawn:[{bass:'Felt',low:'Felt',middle:'Marimba',high:'Glass'},{bass:'Pad',low:'Pad',middle:'Felt',high:'Glass'}],
  Night:[{bass:'Pad',low:'Pad',middle:'Felt',high:'Glass'},{bass:'Pad',low:'Felt',middle:'Pad',high:'Triangle'}],
  Tide:[{bass:'Pad',low:'Pad',middle:'Marimba',high:'Glass'},{bass:'Felt',low:'Felt',middle:'Glass',high:'Triangle'}],
  Glass:[{bass:'Felt',low:'Felt',middle:'Glass',high:'Triangle'},{bass:'Pad',low:'Marimba',middle:'Glass',high:'Sine'}],
  Ember:[{bass:'Felt',low:'Pad',middle:'Felt',high:'Marimba'},{bass:'Felt',low:'Felt',middle:'Marimba',high:'Glass'}],
  Cathedral:[{bass:'Pad',low:'Pad',middle:'Sine',high:'Glass'},{bass:'Pad',low:'Felt',middle:'Pad',high:'Glass'}],
}
const v3Palettes:Record<Mood,string[]>={Dawn:['Ember','Dusk'],Night:['Glacier','Liquid'],Tide:['Liquid','Glacier'],Glass:['Glacier','Liquid'],Ember:['Ember'],Cathedral:['Dusk','Glacier']}
// Chord changes land on the cycle's halves, thirds or quarters, where a
// share of the voices strike together; slow moods may hold a chord all cycle.
const v3Spans:Record<Mood,number[]>={Dawn:[2,2,3,4],Night:[1,2,2,3],Tide:[2,3,4,2],Glass:[2,3,3,4],Ember:[2,2,3,4],Cathedral:[1,1,2,3]}
export const v3Families=['Consecutive','Harmonic','Odd ladder'] as const
export const v3Release={life:2.6,cap:88}

// The most strikes alive at once over a cycle: a strike rings for about
// attack + release × the longest partial (the Resonance body).
export function peakStrikes(turns:number[],seconds:number,swings:number,life:number){
  const times=turns.flatMap(n=>Array.from({length:n*swings},(_,j)=>j*seconds/(n*swings))).sort((a,b)=>a-b)
  const all=[...times,...times.map(t=>t+seconds)]
  let peak=0
  for(let a=0,b=0;a<times.length;a++){
    while(b<all.length&&all[b]<all[a]+life-1e-9)b++
    peak=Math.max(peak,b-a)
  }
  return peak
}

// Steering for a Shuffle panel. Without options a number gives the default
// v3 scene; with them the same number and options give the same scene, and
// the score keeps the options so it can be rebuilt.
export interface DiscoveryRhythm {view:Geometry;bpm:number;seconds:number;turns:number[]
  // v5 only: each voice's starting angle in degrees, and the voice groups'
  // sizes in lane order, bass first (see structureOf).
  phases?:number[];groups?:number[]}
// v4 only: sound and look carry another scene's instruments, mix and visuals
// (kits.ts, Keep sound and Keep look). The look's view is an input, since a
// swinging view strikes twice a lap; the rest is laid over the finished scene.
export interface DiscoveryOptions {
  mood?:Mood;arrangement?:'Voices'|'Patterns';notes?:[number,number];key?:number;rhythm?:DiscoveryRhythm
  sound?:SoundKit;look?:LookKit
  // v7 only (More like this): a Conversation or a Harmonograph like another.
  // Bands are [lowest, highest]; the scene's own draws pick within them.
  conversation?:TalkLike;harmonograph?:PensLike
}
export interface TalkLike {family?:typeof ringFamilies[number];rings?:[number,number];agree?:[number,number];canons?:[number,number]}
export interface PensLike {pens?:[number,number];ratios?:string}
export type DiscoveryRequest=DiscoveryOptions&{keepRhythmFrom?:Score}
export function rhythmOf(s:Score):DiscoveryRhythm|undefined{
  // A Conversation lends its rings: voices turning as its rings do, a phrase a cycle.
  if(s.conversation)return {view:'Orbits',bpm:s.bpm,seconds:s.conversation.phrase??40,turns:[...s.conversation.rings]}
  // A Harmonograph's pendulums are not whole-number voices: it lends no rhythm.
  if(s.ensemble||s.harmonograph||!s.seconds)return undefined
  return {view:s.view??'Orbits',bpm:s.bpm,seconds:s.seconds,turns:s.layers.slice(0,s.count).map((l,i)=>l.turns??4+i)}
}
export function discoveryV3(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?rhythmOf(keepRhythmFrom):rest.rhythm
  const options:DiscoveryOptions={...rest,...(kept?{rhythm:{...kept,turns:[...kept.turns].sort((a,b)=>a-b)}}:{})}
  if(!kept)delete options.rhythm
  const steered=Object.keys(options).length>0
  const r=generator(seed,0x3d15c0e3)
  const entry=r.pick(options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank),style=styles[entry.mood]
  const root=options.key??r.int(0,11)
  if(options.key!==undefined)r.int(0,11)
  const scale=entry.mode
  const drawnView=r.pick(style.views.filter(v=>v==='Orbits'||v==='Pendulums'||v==='Strings'))
  const view=options.rhythm?.view??drawnView
  const drawnGrouped=r.next()<.25
  const grouped=options.rhythm?false:options.arrangement?options.arrangement==='Patterns':drawnGrouped
  const bands=r.pick(ensembles[entry.mood])
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:3,seed,volume,root,scale,sound:bands.middle,view,palette:r.pick(v3Palettes[entry.mood]),
    ...calmBed(r,style,entry.chromatic)}
  if(options.rhythm)s.bpm=options.rhythm.bpm
  if(steered)s.discoveryOptions=options
  const chords=settleHarmony(s,entry,root)
  if(grouped)return groupedV3(s,r,chords,bands,options.notes)

  // As many voices as every chord of the progression can give distinct rungs.
  const scalePcs=scales[scale].map(x=>(root+x)%12)
  const sounding=chords.map((_,c)=>{
    const chord=chordAt({...s,chordSpan:1/8,seconds:240},(c+.5)*30*s.bpm/60)
    return [chord.pad.map(p=>p%12),chord.bass,chord.custom!.root] as const
  })
  const top=(n:number)=>Math.max(...sounding.map(([pcs,bass,root])=>Math.max(...ladderRungs(pcs,bass,root,scalePcs,n).rungs)))
  const [fewest,most]=options.rhythm?[options.rhythm.turns.length,options.rhythm.turns.length]:options.notes??[22,30]
  let count=r.int(fewest,most)
  while(count>Math.min(16,fewest)&&top(count)>ladderCeiling+3)count--
  if(options.rhythm)count=fewest
  // Two to four bass voices, as many as every chord's ladder holds below C3.
  const deep=Math.min(...sounding.map(([pcs,bass,root])=>ladderRungs(pcs,bass,root,scalePcs,count).rungs.filter(p=>p<48).length))
  const basses=Math.max(2,Math.min(count>=28?4:count>=24?3:2,deep))
  const family=r.pick(['Consecutive','Consecutive','Consecutive','Consecutive','Harmonic','Odd ladder'] as const)
  const start=family==='Harmonic'?r.pick([1,2]):family==='Odd ladder'?r.int(1,3):r.int(3,8)
  const given=options.rhythm?.turns
  // A request for more than 30 voices (Shuffle steered past the 30 layers a
  // scene stores) gets as many layers; up to 30 nothing here changes.
  const turns=given?[...given,...Array.from({length:Math.max(0,30-given.length)},(_,i)=>given[given.length-1]+1+i)]:familyTurns(family,Math.max(30,count),start),active=turns.slice(0,count)
  const swings=view==='Pendulums'||view==='Strings'?2:1
  // A lively but sparse texture: about one to three strikes a second.
  const sum=active.reduce((a,b)=>a+b,0)
  const lengths=[180,240,300,360,420,480,540,600]
  const lively=lengths.filter(t=>sum/t>=1.2&&sum/t<=3)
  const drawn=lively.length?r.pick(lively):lengths[sum/600>3?lengths.length-1:0]
  const reunion=options.rhythm?options.rhythm.seconds/swings:drawn
  s.seconds=reunion*swings
  // Spans count in reunions: a hold lasts one reunion, at most ten minutes.
  const spans=v3Spans[entry.mood].filter(q=>reunion/q>=40&&active.filter(n=>n%q===0).length>=3)
  const brief=spans.filter(q=>q===1||reunion/q<=240)
  s.chordSpan=1/swings/(brief.length?r.pick(brief):spans.length?Math.max(...spans):1)
  // Keep the strikes still ringing under the oscillator budget.
  while(s.release>2400&&peakStrikes(active,s.seconds,swings,s.attack/1000+s.release/1000*v3Release.life)>v3Release.cap)s.release-=200
  s.count=count
  s.ladder=count
  padLayers(s,count)

  // Register bands: bass voices, then low, middle and high instruments.
  const melodic=count-basses
  const lowEnd=basses+Math.round(melodic*.34),midEnd=basses+Math.round(melodic*.68)
  s.layers=s.layers.map((l,i):Layer=>{
    const layer:Layer={degree:0,pan:Math.round(58*Math.sin(i*2.39996))||0,volume:44,phase:0,muted:false,sound:bands.high,turns:turns[i]}
    if(i<basses)return {...layer,role:'Bass',bassInterval:0,sound:bands.bass,volume:74-i*3,pan:i%2?-10:10}
    if(i>=count)return layer
    const [band,from,to,level]=i<lowEnd?[bands.low,basses,lowEnd,64]:i<midEnd?[bands.middle,lowEnd,midEnd,58]:[bands.high,midEnd,count,50]
    const along=to-from>1?(i-from)/(to-from-1):0
    // Some fast voices skip every third pass; reunions always fall on a sounding pass.
    const breathe=i>=midEnd&&(i-midEnd)%2===1&&turns[i]*swings%3===0
    return {...layer,sound:band,volume:Math.round(level-4*along),...(breathe?{steps:[{},{velocity:86},{rest:true}]}:{})}
  })
  return s
}

const v3Patterns=[[7,3],[8,3],[6,4],[7,4],[5,5],[6,5],[5,6]] as const
function groupedV3(s:Score,r:ReturnType<typeof generator>,chords:Voicing[],bands:Bands,range?:[number,number]):Score{
  // Notes per group × groups; a requested range picks the sizes inside it, or the nearest.
  const within=range?v3Patterns.filter(([n,g])=>n*g>=range[0]&&n*g<=range[1]):[]
  const near=range?[...v3Patterns].sort((a,b)=>Math.min(...range.map(x=>Math.abs(a[0]*a[1]-x)))-Math.min(...range.map(x=>Math.abs(b[0]*b[1]-x)))).slice(0,1):[]
  const chosen=r.pick(range?within.length?within:near:v3Patterns)
  const lap=r.pick([40,48,54,60,66,72])
  // The first note of each phrase is its fastest: it takes the top of a
  // descending chord arpeggio, so pitch rises with speed and never repeats
  // inside a group. Every group plays the same phrase at its own rate.
  // Find a register where the phrase stays under the ceiling and no two of
  // its notes rub (a semitone, or a second below middle C); a wide pad may
  // need a shorter phrase with more groups.
  const fits=(notes:number,octave:number,lift:number)=>chords.every(v=>{
    const p=Array.from({length:notes},(_,n)=>voicedPitch(octave,v,n+lift))
    return p[notes-1]<=ladderCeiling+3&&p.every((x,n)=>!n||x-p[n-1]>1&&!(p[n-1]<60&&x-p[n-1]<3))
  })
  const places=[4,3,2].flatMap(octave=>[0,1,2,3,4].map(lift=>[octave,lift] as const))
  const [least,most]=range??[20,30]
  const shapes:[number,number][]=[[chosen[0],chosen[1]],...([...v3Patterns,[4,5],[4,6],[4,7],[3,7]] as [number,number][])
    .filter(([n,g])=>n<chosen[0]&&n*g>=Math.min(least,20)&&n*g<=Math.max(most,20)).sort((a,b)=>b[0]-a[0]||b[1]-a[1])]
  let [notes,groups]=shapes[0],[octave,lift]=[2,0]
  for(const shape of shapes){
    const place=places.find(([o,l])=>fits(shape[0],o,l))
    if(place){[notes,groups]=shape;[octave,lift]=place;break}
  }
  const motif=Array.from({length:notes},(_,n)=>notes-n+lift)
  const groupLayers=Object.fromEntries(Array.from({length:groups},(_,g)=>{
    const band=g<groups/3?'high':g<2*groups/3?'middle':'low'
    return [g,{sound:bands[band],volume:{high:52,middle:58,low:64}[band]}]
  }))
  const ensemble:Ensemble={...ensembleDefaults,notes,groups,copies:1,lap,
    drift:r.int(30,70)*10,noteDrift:r.int(40,80)*10,
    path:r.pick(['Polygon','Circle','Star','Petals','Pendulum'] as const),sides:r.pick([5,6,7,8,9,12]),
    motion:'Forward',twist:r.int(0,30),depth:r.int(40,70),
    order:'Custom',motif,clock:r.next()<.35?'Strike':'Cycle',interval:12,
    group:groups,copy:1,slot:notes,texture:'Resonate',strikeLine:'Straight',groupLayers}
  return {...s,octave,ensemble,chordSpan:1,mode:'Fixed',chaos:0,harmony:100}
}

// Discovery v4: pendulum waves you can hear, 20 to 30 voices. v3 chose nearly
// consecutive turn counts on cycles of 3–10 minutes, so after the opening the
// voices interleave and successive strikes rarely come from neighbouring
// voices. v4 layers voice groups (score.ladderGroups), each in its own
// rendered instrument: bass, a slow low band, an arpeggio wave on chord
// tones, and middle and high stepwise waves. Each wave's turn counts are
// spaced d apart (d = 2, 3 or 4), so every wave lines up in phase d times a
// cycle (twice as often on swinging views) without striking together, and
// the strikes that follow run voice by voice through its register: a sweep.
// Events are far enough apart that each sweep stays in order for about a
// minute (sweepSeconds), and strikes near them swell gently (score.sweeps,
// see swell() in score.ts). The slow groups pass alone between sweeps. All
// notes come from a clean ladder (score.cleanLadder): clear of the sustained
// pad and bass, with no minor ninths, mud or rough low intervals, melody
// between E2 and C7. One clean ladder holds only 12–18 notes there, so groups
// may share a note with each other, never within one. Never reorder or edit
// the draws below: they are part of what a v4 number means.
export const sweepSeconds=60
// Voice groups, low to high: bass, slow low band, arpeggio wave, middle and
// high stepwise waves (sizes are the most a scene takes).
export const v4Groups:LadderGroup[]=[{size:3,floor:28,top:47,kind:'spread'},{size:3,floor:40,top:63,kind:'spread',above:true},
  {size:12,floor:48,top:96,kind:'chord'},{size:12,floor:55,top:84,kind:'steps'},{size:12,floor:64,top:91,kind:'steps'}]
export const v4Notes:[number,number]=[20,30]
function commonFactor(a:number,b:number):number{return b?commonFactor(b,a%b):a}
// v4 instruments: the rendered sounds, one per voice group, chosen per mood.
// Never reorder or edit: part of what a v4 number means.
type V4Bands={bass:Instrument;low:Instrument;arp:Instrument;mid:Instrument;high:Instrument}
const v4Ensembles:Record<Mood,V4Bands[]>={
  Dawn:[{bass:'Warm Bass',low:'Felt Piano',arp:'Harp',mid:'Felt Piano',high:'Celesta'},{bass:'Warm Bass',low:'Soft Pad',arp:'Harp',mid:'Kalimba',high:'Celesta'}],
  Night:[{bass:'Warm Bass',low:'Soft Pad',arp:'Felt Piano',mid:'Soft Pad',high:'Glass Bell'},{bass:'Warm Bass',low:'Felt Piano',arp:'Soft Pad',mid:'Felt Piano',high:'Glass Bell'}],
  Tide:[{bass:'Warm Bass',low:'Soft Pad',arp:'Harp',mid:'Vibraphone',high:'Glass Bell'},{bass:'Warm Bass',low:'Harp',arp:'Vibraphone',mid:'Harp',high:'Glass Bell'}],
  Glass:[{bass:'Soft Pad',low:'Vibraphone',arp:'Celesta',mid:'Vibraphone',high:'Glass Bell'},{bass:'Warm Bass',low:'Soft Pad',arp:'Glass Bell',mid:'Vibraphone',high:'Celesta'}],
  Ember:[{bass:'Warm Bass',low:'Felt Piano',arp:'Wood Marimba',mid:'Felt Piano',high:'Kalimba'},{bass:'Warm Bass',low:'Wood Marimba',arp:'Felt Piano',mid:'Wood Marimba',high:'Kalimba'}],
  Cathedral:[{bass:'Warm Bass',low:'Soft Pad',arp:'Singing Bowl',mid:'Soft Pad',high:'Celesta'},{bass:'Soft Pad',low:'Singing Bowl',arp:'Soft Pad',mid:'Singing Bowl',high:'Celesta'}],
}
export function discoveryV4(seed:number,volume:number,request?:DiscoveryRequest):Score{
  const s=composeV4(seed,volume,request),o=s.discoveryOptions
  if(!o?.sound&&!o?.look)return s
  const looked=o.look?applyLook(s,o.look):s
  return o.sound?applySound(looked,o.sound):looked
}
function composeV4(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?rhythmOf(keepRhythmFrom):rest.rhythm
  // A v4 source keeps its lane order (its wave has slow voices above it);
  // any other source is sorted slow to fast, as in v3.
  const ordered=keepRhythmFrom?keepRhythmFrom.discoveryVersion===4:true
  const options:DiscoveryOptions={...rest,...(kept?{rhythm:{...kept,turns:ordered?[...kept.turns]:[...kept.turns].sort((a,b)=>a-b)}}:{})}
  if(!kept)delete options.rhythm
  const steered=Object.keys(options).length>0
  const r=generator(seed,0x4a17e5d9)
  const entry=r.pick(options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank),style=styles[entry.mood]
  const drawnRoot=r.int(0,11),root=options.key??drawnRoot
  const scale=entry.mode
  const drawnView=r.pick(style.views.filter(v=>v==='Orbits'||v==='Pendulums'||v==='Strings'))
  const view=options.rhythm?.view??options.look?.view??drawnView
  const drawnGrouped=r.next()<.2
  const grouped=options.rhythm?false:options.arrangement?options.arrangement==='Patterns':drawnGrouped
  const bands=r.pick(v4Ensembles[entry.mood])
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:4,seed,volume,root,scale,sound:bands.arp,view,palette:r.pick(v3Palettes[entry.mood]),
    ...calmBed(r,style,entry.chromatic),
    // Written out so the scene says how it sounds and draws: one ladder
    // rung per voice, low notes on the inner orbits and short pendulums.
    melodyShape:'As composed',pitchLayout:'Low inside',cleanLadder:true}
  if(options.rhythm)s.bpm=options.rhythm.bpm
  if(steered)s.discoveryOptions=options
  const chords=settleHarmony(s,entry,root)
  if(grouped){
    // With arrangement Any, a pattern that cannot hold the notes asked for
    // musically (out of range, or a phrase too short to repeat that often)
    // gives way to voices, from the generator's next draws.
    const pattern=groupedV4(s,r,chords,bands,options.notes),p=pattern.ensemble!,asked=options.notes
    const n=population(p)
    if(!asked||asked[1]<=patternTable||options.arrangement||n>=asked[0]&&n<=asked[1]&&(n<=patternTable||p.notes>=minGrownPhrase))return pattern
  }

  // Voice groups on the clean ladder, in lanes from low to high: bass (under
  // C3), a slow low band (C3 range, never under E2), an arpeggio wave on
  // chord tones (C3–C7), a stepwise middle wave (G3–C6) and a stepwise high
  // wave (E4–G6). One clean ladder holds only 12–18 notes in that register,
  // so the groups may share notes with each other, never within one.
  const scalePcs=scales[scale].map(x=>(root+x)%12)
  const sounding=chords.map((_,c)=>{
    const chord=chordAt({...s,chordSpan:1/8,seconds:240},(c+.5)*30*s.bpm/60)
    return {pcs:chord.pad.map(p=>p%12),pad:chord.pad,pool:ladderTones(chord.pad.map(p=>p%12),chord.bass,chord.custom!.root,scalePcs,[chord.bass,...chord.pad])}
  })
  const shapes=v4Groups
  // How many notes every chord gives each group (bass and low band together,
  // since the low band starts over the bass).
  const capacity=(sizes:number[])=>Math.min(...sounding.map(({pool,pad})=>{
    const rungs=groupRungs(pool,pad,shapes.map((g,k)=>({...g,size:sizes[k]})))
    return rungs.every((r,k)=>r.length===sizes[k])?1:0
  }))
  const most=(k:number,sizes:number[])=>{let n=0;while(n<12&&capacity(sizes.map((x,j)=>j===k?n+1:x)))n++;return n}
  const [fewest,greatest]=options.rhythm?[options.rhythm.turns.length,options.rhythm.turns.length]:options.notes??v4Notes
  const wanted=r.int(fewest,greatest)
  const drawnHigh=r.int(8,12)
  let left=wanted
  const sizes=[0,0,0,0,0]
  const take=(k:number,want:number)=>{sizes[k]=Math.max(0,Math.min(want,most(k,sizes),left));left-=sizes[k]}
  // A kept v4 rhythm brings its groups: its waves are the runs of turn
  // counts d apart at the top, its slow voices the lanes below them.
  const keptSizes=(()=>{
    const given=options.rhythm?.turns
    if(!given)return
    const runs:number[][]=[]
    for(let i=given.length-1;i>0&&runs.length<3;){
      const step=given[i]-given[i-1]
      if(step<2||step>4||runs.length&&step!==runs[0][2])break
      let j=i
      while(j>0&&given[j]-given[j-1]===step)j--
      runs.unshift([j,i-j+1,step]);i=j-1
    }
    const slow=runs.length?runs[0][0]:0
    if(!runs.length||slow<1||slow>6)return
    // Split the slow lanes between bass and low band as the new chords allow.
    for(let bass=Math.min(3,slow);bass>=1;bass--){
      if(slow-bass>3)break
      const out=[bass,slow-bass,0,0,0]
      runs.forEach(([,size],k)=>{out[5-runs.length+k]=size})
      if(capacity(out))return out
    }
  })()
  if(keptSizes)keptSizes.forEach((n,k)=>{sizes[k]=n})
  else{
    take(0,wanted>=26?3:wanted>=8?2:1)
    take(4,drawnHigh)
    take(1,wanted>=16?3:wanted>=10?2:wanted>=6?1:0)
    take(2,12)
    take(3,12)
    // A middle wave of one or two voices is no wave: give them to the arpeggio.
    if(sizes[3]>0&&sizes[3]<3){
      const spare=sizes[3]
      sizes[3]=0;left+=spare
      for(const k of [2,4,1]){left+=sizes[k];take(k,sizes[k]+left)}
      if(left)take(3,left)
    }
  }
  const groups=shapes.map((g,k)=>({...g,size:sizes[k]})).filter(g=>g.size>0)
  const count=sizes.reduce((a,b)=>a+b,0)
  const lane=(k:number)=>sizes.slice(0,k).reduce((a,b)=>a+b,0)
  const swings=view==='Pendulums'||view==='Strings'?2:1
  // Sweep events: every wave lines up d times a cycle (2d on swinging views),
  // all at once. Each wave stays in order for about (event spacing) ÷
  // (its voices − 1), so space events sweepSeconds × (largest wave − 1) apart,
  // within an hour's cycle.
  const largest=Math.max(2,sizes[2],sizes[3],sizes[4])
  const spacing=Math.ceil(sweepSeconds*(largest-1)/30)*30
  const ds=[2,2,3,4].filter(d=>spacing*d*swings<=3600)
  const d=r.pick(ds.length?ds:[2])
  // Seconds between a voice's strikes: high wave 9–12, middle 13–16, arpeggio 15–20.
  const every=[r.int(9,12),r.int(13,16),r.int(15,20)]
  let turns:number[]
  if(options.rhythm){
    const given=options.rhythm.turns
    turns=[...given,...Array.from({length:Math.max(0,30-given.length)},(_,i)=>given[given.length-1]+1+i)]
    s.seconds=options.rhythm.seconds
    // A v4 rhythm keeps its sweep events (and swell) under new harmony when
    // its high wave lands on the same lanes.
    const high=turns.slice(lane(4),lane(4)+sizes[4]),step=high[1]-high[0]
    if(sizes[4]>=2&&step>=2&&step<=4&&high.every((n,j)=>!j||n-high[j-1]===step)&&commonFactor(high[0],step)===1)s.sweeps=step
  }else{
    const cycle=Math.min(3600,spacing*d*swings)
    s.seconds=cycle
    const used:number[]=[]
    const wave=(size:number,seconds:number)=>{
      let a=Math.max(d+1,Math.round(cycle/swings/seconds-d*(size-1)/2))
      // A wave never continues another one's run, so each reads as its own.
      const clash=(a:number)=>commonFactor(a,d)!==1||Array.from({length:size+2},(_,j)=>a+d*(j-1)).some(n=>used.includes(n))
      while(clash(a))a++
      const out=Array.from({length:size},(_,j)=>a+d*j)
      used.push(...out)
      return out
    }
    const high=wave(sizes[4],every[0]),middle=wave(sizes[3],every[1]),arp=wave(sizes[2],every[2])
    // Slow voices pass alone between sweeps: the bass about every four to two
    // and a half minutes, the low band every two and a half minutes to eighty
    // seconds. The clean ladder keeps any meeting clear.
    const slow=(size:number,from:number,to:number)=>Array.from({length:size},(_,k)=>{
      let b=Math.max(1,Math.round(cycle/swings/(from*(to/from)**(size>1?k/(size-1):0))))
      while(used.includes(b))b++
      used.push(b)
      return b
    })
    const bassTurns=slow(sizes[0],240,150),lowTurns=slow(sizes[1],150,80)
    turns=[...bassTurns,...lowTurns,...arp,...middle,...high]
    turns.push(...Array.from({length:Math.max(0,30-count)},(_,i)=>high[high.length-1]+d*(i+1)))
    s.sweeps=d
  }
  const active=turns.slice(0,count)
  // Chords change on the sweep events or an even share of the gap between
  // them: every 40 s to about 3 minutes.
  const event=s.seconds/((s.sweeps??1)*swings)
  const parts=[1,2,3,4,6,8].filter(m=>event/m>=40&&event/m<=200)
  const calmMood=entry.mood==='Night'||entry.mood==='Cathedral'
  const part=parts.length?r.pick(calmMood?parts.slice(0,2):parts.slice(-3)):Math.max(1,Math.floor(event/40))
  s.chordSpan=Math.max(1/64,1/(s.seconds/event*part))
  while(s.release>2400&&peakStrikes(active,s.seconds,swings,s.attack/1000+s.release/1000*v3Release.life)>v3Release.cap)s.release-=200
  s.count=count
  s.ladder=count
  s.ladderGroups=groups
  padLayers(s,count)

  // One instrument per group; quieter toward the top, where voices strike
  // most often. No rests: every wave voice sounds in every sweep.
  const sound=[bands.bass,bands.low,bands.arp,bands.mid,bands.high],level=[72,64,58,54,50]
  s.layers=s.layers.map((l,i):Layer=>{
    const layer:Layer={degree:0,pan:Math.round(58*Math.sin(i*2.39996))||0,volume:44,phase:0,muted:false,sound:bands.high,turns:turns[i]}
    if(i>=count)return layer
    const k=[0,1,2,3,4].find(k=>i<lane(k)+sizes[k])!,along=sizes[k]>1?(i-lane(k))/(sizes[k]-1):0
    if(k===0)return {...layer,role:'Bass',bassInterval:0,sound:sound[0],volume:level[0]-i*3,pan:i%2?-10:10}
    return {...layer,sound:sound[k],volume:Math.round(level[k]-4*along)}
  })
  // Notes asked past 30 and past what the clean ladder holds: grow the scene
  // to the size drawn in the range, as raising its voice count would.
  const asked=options.rhythm?undefined:options.notes
  if(asked&&asked[1]>baseVoices&&wanted>count)return grownV4(s,Math.min(maxVoices,wanted),swings)
  return s
}

// Repeating groups in v4: each phrase arpeggiates the pad's own voiced notes
// where it can, so a struck note never rubs the pad (a maj7 pad holds a note
// a semitone under its root; the same note an octave away would rub).
function groupedV4(s:Score,r:ReturnType<typeof generator>,chords:Voicing[],bands:V4Bands,range?:[number,number],rising=false):Score{
  const within=range?v3Patterns.filter(([n,g])=>n*g>=range[0]&&n*g<=range[1]):[]
  const near=range?[...v3Patterns].sort((a,b)=>Math.min(...range.map(x=>Math.abs(a[0]*a[1]-x)))-Math.min(...range.map(x=>Math.abs(b[0]*b[1]-x)))).slice(0,1):[]
  const chosen=r.pick(range?within.length?within:near:v3Patterns)
  const lap=r.pick([40,48,54,60,66,72])
  const pads=chords.map(v=>{
    // As chordAt sounds them.
    const pad=v.tones.map(t=>48+v.root+t)
    const bass=31+((v.bass??v.root)+5)%12+12*(s.bassOctave??0)
    return {pad,bass}
  })
  const clear=(octave:number,v:Voicing,n:number,c:number)=>{
    const x=voicedPitch(octave,v,n),{pad,bass}=pads[c]
    return ![bass,...pad].some(b=>Math.abs(x-b)===1||Math.abs(x-b)===13)
  }
  // Voicing steps (ascending) that every chord can sound at this octave:
  // between E2 and C7, clear of the pad and bass (a pad can hold a minor
  // ninth inside itself, so a pad note may still rub), and no semitone or
  // low second against the step below.
  const grown=!!range&&range[1]>patternTable
  const usable=(octave:number)=>{
    const picks:number[]=[]
    for(let k=0;k<28;k++)if(chords.every((v,c)=>{
      const x=voicedPitch(octave,v,k),last=picks[picks.length-1]
      if(x<40||x>96||!clear(octave,v,k,c))return false
      if(last===undefined)return true
      const y=voicedPitch(octave,v,last)
      // A grown pattern sounds many more coincidences: any two of its notes
      // may meet, so every pair is as clean as on a clean ladder (no minor
      // ninth, and no interval under its low limit or rougher than 0.6).
      if(grown&&picks.some(p=>{
        const y=voicedPitch(octave,v,p),gap=x-y
        return gap===1||gap===13||gap<12&&y<Math.max(lowIntervalLimits[gap],roughLimits[gap])
      }))return false
      return x-y>1&&!(y<60&&x-y<3)
    }))picks.push(k)
    return picks
  }
  // A grown pattern tries the highest octave first: the higher, the cleaner its pairs.
  const octaves=(grown?[4,3,2]:[3,4,2]).map(octave=>({octave,picks:usable(octave)}))
  const [least,most]=range??[20,30]
  const shapes:[number,number][]=[[chosen[0],chosen[1]],...([...v3Patterns,[4,5],[4,6],[4,7],[3,7]] as [number,number][])
    .filter(([n,g])=>n<chosen[0]&&n*g>=Math.min(least,20)&&n*g<=Math.max(most,20)).sort((a,b)=>b[0]-a[0]||b[1]-a[1])]
  let [notes,groups]=shapes[shapes.length-1],{octave,picks}=octaves.reduce((a,b)=>b.picks.length>a.picks.length?b:a)
  for(const shape of shapes){
    const place=octaves.find(o=>o.picks.length>=shape[0])
    if(place){[notes,groups]=shape;({octave,picks}=place);break}
  }
  // The first note of each phrase is its fastest and takes the top step.
  // In v5 it takes the bottom step instead, so each phrase rises.
  const motif=(rising?picks.slice(0,notes):picks.slice(0,notes).reverse()).map(k=>k+1)
  if(motif.length<notes)notes=motif.length
  // Notes asked past what the phrase table holds: more groups, or copies of
  // the phrase in each group (a copy is its own line, so notes stay distinct
  // within it), to a size drawn in the range on a stream of its own.
  let copies=1
  if(grown){
    const least=Math.max(range[0],notes*groups),within=patternFits(notes,groups,[least,range[1]])
    // None in range (a size no phrase multiplies to): the largest under it.
    const under=patternFits(notes,groups,[notes*groups,range[1]]),largest=Math.max(0,...under.map(([k,c])=>k*c))
    const fits=within.length?within:under.filter(([k,c])=>k*c===largest)
    if(fits.length){
      const target=generator(s.seed!,0x9c0b1e55).int(least,range[1])
      ;[groups,copies]=fits.reduce((a,b)=>Math.abs(notes*b[0]*b[1]-target)<Math.abs(notes*a[0]*a[1]-target)?b:a)
    }
  }
  const groupLayers=Object.fromEntries(Array.from({length:groups},(_,g)=>{
    const band=g<groups/3?'high':g<2*groups/3?'middle':'low'
    return [g,{sound:{high:bands.high,middle:bands.arp,low:bands.low}[band],volume:{high:52,middle:58,low:64}[band]}]
  }))
  const ensemble:Ensemble={...ensembleDefaults,notes,groups,copies,lap,
    drift:r.int(30,70)*10,noteDrift:r.int(40,80)*10,
    path:r.pick(['Polygon','Circle','Star','Petals','Pendulum'] as const),sides:r.pick([5,6,7,8,9,12]),
    motion:'Forward',twist:r.int(0,30),depth:r.int(40,70),
    order:'Custom',motif,clock:r.next()<.35?'Strike':'Cycle',interval:12,
    group:groups,copy:copies,slot:notes,texture:'Resonate',strikeLine:'Straight',groupLayers}
  const out:Score={...s,octave,ensemble,chordSpan:1,mode:'Fixed',chaos:0,harmony:100}
  delete out.cleanLadder
  return out
}
// The most notes the phrase table gives (v3Patterns), and the shortest phrase
// a grown pattern stays a pattern with arrangement Any: a grown phrase keeps
// only notes that are clean in every pair, often two to four of them, and
// a phrase that short repeated on 10–40 lines says little; voices say more.
const patternTable=Math.max(...v3Patterns.map(([n,g])=>n*g))
export const minGrownPhrase=5
// Groups (up to maxPatternGroups) and copies (up to maxPatternCopies) of a
// phrase of n notes from g groups that land in the range.
export const maxPatternGroups=12,maxPatternCopies=3
export function patternFits(n:number,g:number,[lo,hi]:[number,number]):[number,number][]{
  const out:[number,number][]=[]
  for(let c=1;c<=maxPatternCopies;c++)for(let k=g;k<=maxPatternGroups;k++)if(n*k*c>=lo&&n*k*c<=hi)out.push([k,c])
  return out
}

// Notes asked past what one clean ladder holds (Discovery v4 with options):
// the scene grows as raising its voice count does (withVoices: copies of its
// melodic waves, distinct notes within each group), then each copy is timed
// as a slower canon of the wave it copies: the same notes, at least twice as
// slow (three times for a wave's second copy) and slower still to share the
// strikes left under grownStrikes, on its own run of turns d apart, so it
// lines up at the same sweep events. A copy plays its wave's instrument, a
// little quieter. Draws nothing: the size was drawn in range.
export const canonQuieter=6
// Strikes a second a grown scene aims at: under the calm bar's mean (3).
export const grownStrikes=2.5
const maxRests=15
function grownV4(s:Score,n:number,swings:number):Score{
  const own=s.count,out:Score={...s,...withVoices(s,n)},d=s.sweeps??1
  const groups=out.ladderGroups!,first=(g:number)=>groups.slice(0,g).reduce((a,x)=>a+x.size,0)
  const owned=groups.map((g,k)=>k).filter(k=>!groups[k].copy)
  const waves=owned.filter(k=>groups[k].kind!=='spread'),sources=waves.length?waves:owned.slice(-1)
  const used=out.layers.slice(0,own).map(l=>l.turns!)
  const layers=out.layers.slice()
  // Strikes a second: each voice strikes turns × swings times a cycle.
  const rate=(turns:number[])=>turns.reduce((a,x)=>a+x,0)*swings/out.seconds!
  const spare=Math.max(0,grownStrikes-rate(used)),added=n-own
  let struck=rate(used),left=added
  const passes:number[]=[]
  groups.forEach((g,k)=>{
    if(!g.copy)return
    const j=k-owned.length,source=sources[j%sources.length]
    const from=first(source),wave=layers.slice(from,from+groups[source].size)
    const mean=wave.reduce((a,l)=>a+l.turns!,0)/wave.length
    // Its share of the spare strikes, and never faster than half its wave.
    const f=Math.max(Math.floor(j/sources.length)+2,mean/Math.max(1e-9,spare/added*out.seconds!/swings))
    const want=Math.max(d+1,Math.round(mean/f-d*(g.size-1)/2))
    const clash=(a:number)=>a<=d||commonFactor(a,d)!==1||Array.from({length:g.size+2},(_,x)=>a+d*(x-1)).some(n=>used.includes(n))
    // The free run nearest below (slower), else the nearest above.
    let a=want
    while(a>d&&clash(a))a--
    if(clash(a)){a=want;while(clash(a))a++}
    // Where no run that slow is free, a fixed rest pattern thins it: each
    // voice strikes once in every m of its passes.
    const run=Array.from({length:g.size},(_,x)=>a+d*x)
    const allowance=Math.max(0,grownStrikes-struck)*g.size/left
    // Never so many rests that a voice goes a whole cycle unheard.
    const m=Math.min(maxRests+1,a*swings,Math.max(1,Math.ceil(rate(run)/allowance-1e-9)))
    struck+=rate(run)/m;left-=g.size
    run.forEach((_,x)=>{passes[first(k)+x]=m})
    for(let x=0;x<g.size;x++){
      const l=wave[Math.min(x,wave.length-1)],{steps:_,...lane}=layers[first(k)+x]
      layers[first(k)+x]={...lane,turns:run[x],sound:l.sound,volume:Math.max(1,l.volume-canonQuieter),
        ...(m>1?{steps:[{},...Array.from({length:m-1},()=>({rest:true}))]}:{})}
      used.push(run[x])
    }
  })
  out.layers=layers
  // Still busier than that (the own waves were dense, or no slow run was
  // free): the whole cycle slows, every voice in proportion, within an hour.
  if(struck>grownStrikes)out.seconds=Math.min(3600,Math.ceil(out.seconds!*struck/grownStrikes))
  // Strikes, not passes: a rested pass rings nothing.
  const active=layers.slice(0,n).map((l,i)=>Math.max(1,Math.round(l.turns!/(passes[i]??1))))
  while(out.release>2400&&peakStrikes(active,out.seconds!,swings,out.attack/1000+out.release/1000*v3Release.life)>v3Release.cap)out.release-=200
  return out
}
// Steered past 30 voices, a scene stores a layer per voice.
function padLayers(s:Score,count:number){
  if(count>s.layers.length)s.layers=[...s.layers,...Array.from({length:count-s.layers.length},(_,j)=>defaultLayer(s.layers.length+j))]
}
// Discovery v5: one structure, related groups, the bass on the chord clock.
// v4 drew each wave's turns on its own, so its groups turned at unrelated
// rates: after the opening the arms drifted apart unevenly and the slow bass
// struck between chord changes. v5 derives every timing from one run of
// consecutive turn counts, N, N+1, …, N+k−1 (the pendulum wave: the voices
// leave a line, form 2, 3, … arms at simple fractions of the cycle, and come
// back to the line at its end), and lays the melody out as G bands of k
// voices, low register inside to high outside:
// - Rotations (Night, Tide, Cathedral): every band plays the run, band g
//   starting g/G of a strike apart, so the bands sweep in turn as evenly
//   spaced arms and the figure keeps its G-fold symmetry for ever.
// - Octaves (Dawn, Glass, Ember): the lower bands play the run, the upper
//   bands twice as fast (2N, 2N+2, …: a rhythmic octave, which lines up again
//   at each half cycle); bands of the same speed are rotations of each other.
// The fastest voice of a band strikes first after it lines up and takes its
// lowest note (sweepOrder Rising), so every sweep climbs through the band.
// The slowest bass voice conducts: it strikes P×q times a cycle (P chords in
// the progression), and the chord changes on each of its strikes, so the
// progression runs whole cycles and the deep note is heard as the change. A
// second bass strikes twice as often: on each change and half way. The
// cycle is long (each band stays in order for two to four minutes after it
// lines up) and the strike rate is held near v5Strikes, so larger scenes get
// slower voices, not busier ones. Notes stay on the clean ladder of v4.
// Never reorder or edit the draws below: they are part of what a v5 number means.
export const v5Notes:[number,number]=[20,30]
export type V5Relation='Rotations'|'Octaves'
export const v5Relations:Record<Mood,V5Relation>={Dawn:'Octaves',Glass:'Octaves',Ember:'Octaves',Night:'Rotations',Tide:'Rotations',Cathedral:'Rotations'}
// Melodic registers, low to high: an arpeggio on chord tones from C3, steps
// from G3 and steps from E4; with more bands than registers neighbouring
// bands share one, as copies of a wave do.
export const v5Registers:LadderGroup[]=[{size:1,floor:48,top:96,kind:'chord'},{size:1,floor:55,top:84,kind:'steps'},{size:1,floor:64,top:91,kind:'steps'}]
export const v5Bass:LadderGroup={size:1,floor:28,top:47,kind:'spread'}
// Strikes a second a scene aims at (the calm bar's mean is 3), the most
// voices in a band, and the shortest seconds between one voice's strikes.
export const v5Strikes=1.8,v5Wave:[number,number]=[4,12],v5Interval=8
export function v5Register(g:number,G:number){return G===1?0:G===2?2*g:Math.min(2,Math.floor(g*3/G))}
// Each band's speed (1 or 2 times the run) and starting phase in turns.
// Bands of one speed strike 1/c of a strike apart (c of them). On Orbits
// that spaces them evenly round the circle; on swinging views (two strikes
// a turn) the offsets are centred on zero, so the bands start mirrored about
// the strike line, as many to one side as to the other.
export function v5Bands(relation:V5Relation,G:number,swings:number){
  const speed=Array.from({length:G},(_,g)=>relation==='Octaves'&&G>1&&g>=Math.floor(G/2)?2:1)
  return speed.map((m,g)=>{
    const same=speed.filter(x=>x===m).length,j=speed.slice(0,g).filter(x=>x===m).length
    const offset=swings>1?(j-(same-1)/2)/(same*swings):j/same
    return {speed:m,phase:offset-Math.floor(offset)}
  })
}
// The structure a v5 scene can lend (Keep rhythm): its turns, its starting
// angles and its group sizes.
export function structureOf(s:Score):DiscoveryRhythm|undefined{
  const r=rhythmOf(s)
  // A v7 voices scene lends its structure as a v6 one does.
  const v=s.discoveryVersion,later=v===6||v===7
  if(!r||v!==5&&!later||!s.ladderGroups?.length||later&&s.stack)return r
  // A v6 structure is v5's when its bands are one size on v5's registers.
  if(later&&(s.ladderGroups.slice(1).some(g=>g.size!==s.ladderGroups![1].size||g.above)))return r
  return {...r,phases:s.layers.slice(0,s.count).map(l=>l.phase),groups:s.ladderGroups.map(g=>g.size)}
}
export function discoveryV5(seed:number,volume:number,request?:DiscoveryRequest):Score{
  const s=composeV5(seed,volume,request),o=s.discoveryOptions
  if(!o?.sound&&!o?.look)return s
  const looked=o.look?applyLook(s,o.look):s
  return o.sound?applySound(looked,o.sound):looked
}
function composeV5(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?structureOf(keepRhythmFrom):rest.rhythm
  // A rhythm without a v5 structure (an older scene or a preset) is kept
  // the way v4 keeps it, in v4's groups; its sweeps still rise.
  if(kept&&!kept.groups){
    const v4=composeV4(seed,volume,request)
    return {...v4,discoveryVersion:5,...(v4.ensemble?{}:{sweepOrder:'Rising' as const})}
  }
  const options:DiscoveryOptions={...rest,...(kept?{rhythm:kept}:{})}
  if(!kept)delete options.rhythm
  const steered=Object.keys(options).length>0
  const r=generator(seed,0x5b3c71e9)
  const entry=r.pick(options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank),style=styles[entry.mood]
  const drawnRoot=r.int(0,11),root=options.key??drawnRoot
  const scale=entry.mode
  const drawnView=r.pick(style.views.filter(v=>v==='Orbits'||v==='Pendulums'||v==='Strings'))
  const view=options.rhythm?.view??options.look?.view??drawnView
  const drawnGrouped=r.next()<.2
  const grouped=options.rhythm?false:options.arrangement?options.arrangement==='Patterns':drawnGrouped
  const bands=r.pick(v4Ensembles[entry.mood])
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:5,seed,volume,root,scale,sound:bands.arp,view,palette:r.pick(v3Palettes[entry.mood]),
    ...calmBed(r,style,entry.chromatic),
    melodyShape:'As composed',pitchLayout:'Low inside',cleanLadder:true,sweepOrder:'Rising'}
  if(options.rhythm)s.bpm=options.rhythm.bpm
  if(steered)s.discoveryOptions=options
  const chords=settleHarmony(s,entry,root)
  // Draws for the structure, taken whether or not they are used.
  const slowness=r.pick([2,3,4]),chordTarget=r.int(60,120),wantedDraw=r.int(0,1e6)
  if(grouped){
    const pattern=groupedV4(s,r,chords,bands,options.notes,true),p=pattern.ensemble!,asked=options.notes
    const n=population(p)
    if(!asked||asked[1]<=patternTable||options.arrangement||n>=asked[0]&&n<=asked[1]&&(n<=patternTable||p.notes>=minGrownPhrase)){
      delete pattern.sweepOrder
      return pattern
    }
  }
  const scalePcs=scales[scale].map(x=>(root+x)%12)
  const sounding=chords.map((_,c)=>{
    const chord=chordAt({...s,chordSpan:1/8,seconds:240},(c+.5)*30*s.bpm/60)
    return {pad:chord.pad,pool:ladderTones(chord.pad.map(p=>p%12),chord.bass,chord.custom!.root,scalePcs,[chord.bass,...chord.pad])}
  })
  // Every chord gives each group all its notes.
  const fills=(groups:LadderGroup[])=>sounding.every(({pool,pad})=>groupRungs(pool,pad,groups).every((x,k)=>x.length===groups[k].size))
  const swings=view==='Pendulums'||view==='Strings'?2:1
  const relation=v5Relations[entry.mood]
  let bassN:number,G:number,k:number
  const sizes=options.rhythm?.groups
  if(sizes){
    bassN=sizes[0];G=sizes.length-1;k=sizes[1]??0
  }else{
    const [fewest,greatest]=options.notes??v5Notes
    const wanted=fewest+wantedDraw%(greatest-fewest+1)
    // A second bass where every chord gives the bass two notes (a pedal bass
    // may give one).
    bassN=wanted>=16&&fills([{...v5Bass,size:2}])?2:1
    const melody=wanted-bassN
    const most=(reg:number)=>{let n=v5Wave[0]-1;while(n<v5Wave[1]&&fills([{...v5Bass,size:bassN},{...v5Registers[reg],size:n+1}]))n++;return n}
    const cap=v5Registers.map((_,reg)=>most(reg))
    // G bands of k voices: as near the voices drawn as the registers allow
    // (within the range), bands of eight or more where it can, then more
    // bands (more arms).
    const cost=(g:number,size:number)=>{
      const n=bassN+g*size
      return (n<fewest?100:0)+Math.abs(melody-g*size)+2*Math.max(0,8-size)+(g===1?3:0)
    }
    let best:[number,number]=[1,Math.max(1,Math.min(cap[0],melody))]
    for(let g=1;g<=Math.ceil((greatest-bassN)/v5Wave[0]);g++){
      const room=Math.min(...Array.from({length:g},(_,x)=>cap[v5Register(x,g)]))
      for(let size=Math.min(room,Math.floor((greatest-bassN)/g));size>=v5Wave[0];size--){
        const c=cost(g,size),was=cost(...best)
        if(c<was||c===was&&g>best[0])best=[g,size]
      }
    }
    ;[G,k]=best
  }
  const plan=v5Bands(relation,G,swings),fastest=Math.max(...plan.map(b=>b.speed))
  const groups:LadderGroup[]=[{...v5Bass,size:bassN},...Array.from({length:G},(_,g)=>({...v5Registers[v5Register(g,G)],size:k}))]
  const count=bassN+G*k
  let turns:number[],phases:number[]
  if(options.rhythm){
    const given=options.rhythm
    turns=given.turns.slice(0,count);phases=(given.phases??[]).slice(0,count)
    s.seconds=given.seconds
  }else{
    // The run's mean interval keeps the scene near v5Strikes; the cycle lets
    // each band stay in order slowness minutes or so after it lines up.
    const weight=plan.reduce((a,b)=>a+b.speed,0)
    const interval=Math.max(k*weight/v5Strikes,v5Interval*fastest,12)
    let cycle=Math.min(3600,Math.ceil(sweepSeconds*Math.max(1,k-1)*fastest*slowness/30)*30)
    // The run starts at N ≥ k, so a doubled band never shares a turn count with it.
    const runStart=(c:number)=>Math.round(c/(interval*swings)-(k-1)/2)
    while(runStart(cycle)<k&&cycle<3600)cycle=Math.min(3600,cycle+30)
    const N=Math.max(k,runStart(cycle))
    s.seconds=cycle
    // The conductor: E chord changes a cycle, a whole number of progressions,
    // each change one of its strikes, chords about chordTarget seconds.
    const P=chords.length
    let E=0
    for(let q=1;q<=64;q++){
      const e=P*q
      if(e%swings||cycle/e<40)continue
      if(!E||Math.abs(cycle/e-chordTarget)<Math.abs(cycle/E-chordTarget))E=e
    }
    if(!E)E=swings*Math.max(1,Math.floor(cycle/40/swings))
    const conductor=E/swings
    const bass=[conductor,...(bassN>1?[2*conductor]:[])]
    turns=[...bass];phases=bass.map(()=>0)
    plan.forEach(b=>{
      for(let x=0;x<k;x++){turns.push(b.speed*(N+k-1-x));phases.push(Math.round(b.phase*360*1e6)/1e6)}
    })
  }
  // A kept structure under new chords that cannot give every group its
  // notes is kept the way v4 keeps a rhythm.
  if(options.rhythm&&!fills(groups)){
    const v4=composeV4(seed,volume,{...request,...(keepRhythmFrom?{}:{rhythm:{view:kept!.view,bpm:kept!.bpm,seconds:kept!.seconds,turns:kept!.turns}})})
    return {...v4,discoveryVersion:5,sweepOrder:'Rising'}
  }
  const conductor=turns[0]
  s.chordSpan=1/(conductor*swings)
  while(s.release>2400&&peakStrikes(turns,s.seconds!,swings,s.attack/1000+s.release/1000*v3Release.life)>v3Release.cap)s.release-=200
  s.count=count
  s.ladder=count
  s.ladderGroups=groups
  padLayers(s,count)
  const level={bass:72,arp:58,mid:54,high:50},sound={bass:bands.bass,arp:bands.arp,mid:bands.mid,high:bands.high}
  const registerBand=['arp','mid','high'] as const
  s.layers=s.layers.map((l,i):Layer=>{
    const layer:Layer={degree:0,pan:Math.round(58*Math.sin(i*2.39996))||0,volume:44,phase:0,muted:false,sound:bands.high,turns:turns[i]??turns[turns.length-1]+1+i}
    if(i>=count)return layer
    if(i<bassN)return {...layer,role:'Bass',bassInterval:0,sound:sound.bass,volume:level.bass-i*3,pan:i%2?-10:10}
    const g=Math.floor((i-bassN)/k),x=(i-bassN)%k,band=registerBand[v5Register(g,G)]
    return {...layer,phase:phases[i]??0,sound:sound[band],volume:Math.round(level[band]-4*(k>1?x/(k-1):0))}
  })
  return s
}
// Discovery v6: many structures, every view. v5 built every voices scene
// from one run of consecutive turns on Orbits, Pendulums or Strings, so most
// shuffles looked and sounded alike. v6 draws a family of structure first,
// then a view or path for it, from its own tables, so no view and no family
// dominates. Every family is a whole-number design: each voice completes
// whole turns a cycle (patterns: whole laps a super-cycle), so the scene
// starts legible (one line, evenly spaced arms or a mirrored fan) and returns
// to that start exactly. Within every band the fastest voice takes the
// lowest note and the innermost lane (sweepOrder Rising, Low inside), so the
// drawing reads as one wave; bands sit low register inside to high outside.
// The deepest bass conducts as in v5: the chord changes on its strikes.
// - Rotations: G = 2–6 bands play one run N…N+k−1, as copies set out as arms.
// - Octaves: bands play the run at 1, 2, 3 or 4 times its speed (a rhythmic
//   harmonic series: a band of speed m lines up m times a cycle).
// - Drone: two or three low voices strike on the chord clock at 2:3, 3:4 or
//   3:4:5 of the conductor, under one or two waves.
// - Nested: an inner wave spaced d = 2 or 3 apart lines up d times a cycle
//   inside an outer wave that lines up once.
// - Canon (stacked): the main scene's waves at twice the speed of a shape
//   layer playing the same notes on another view.
// - Response (stacked): a layer on an odd run starts opposite the main
//   scene's line and lines up half a cycle later, where the main scene is
//   spread out: call at the top, answer at the half cycle.
// - Patterns: Repeating groups whose path has a corner count divisible by its
//   phrases, straight strike lines, a 3D camera on half of them, and drifts
//   chosen so every note completes whole laps in a super-cycle of 40–80 laps.
// - Halo (stacked): a voices scene drawn small inside a slow pattern layer
//   whose phrase uses only notes of the scene's clean ladder.
// A notes range wholly outside v6Size, and Keep rhythm, are built as v5
// builds them (as v5 gives way to v4), and stored as v6.
// Never reorder or edit the tables and draws below: they are part of what a
// v6 number means.
export const v6Families=['Rotations','Octaves','Drone','Nested','Canon','Response','Patterns','Halo'] as const
export type V6Family=typeof v6Families[number]
export const v6Stacked:readonly V6Family[]=['Canon','Response','Halo']
export const v6Notes:[number,number]=[20,30]
export const v6Size:[number,number]=[12,40]
const v6FamilyWeights:[V6Family,number][]=[['Rotations',16],['Octaves',13],['Drone',11],['Nested',11],['Canon',8],['Response',7],['Patterns',26],['Halo',12]]
type V6Voices=Exclude<V6Family,'Patterns'>
export const v6Views:Record<V6Voices,[Geometry,number][]>={
  Rotations:[['Orbits',3],['Pendulums',3],['Strings',3],['Cascade',2],['Ripples',2]],
  Octaves:[['Orbits',3],['Pendulums',3],['Strings',2],['Cascade',2],['Ripples',2]],
  Drone:[['Pendulums',3],['Strings',2],['Orbits',2],['Ripples',2],['Cascade',1],['Lissajous',2]],
  Nested:[['Orbits',3],['Pendulums',3],['Strings',2],['Cascade',2],['Lissajous',2],['Ripples',1]],
  Canon:[['Orbits',2],['Pendulums',2],['Strings',2],['Cascade',1],['Ripples',1]],
  Response:[['Orbits',2],['Cascade',2],['Ripples',2]],
  Halo:[['Pendulums',3],['Orbits',2],['Strings',2],['Ripples',2],['Cascade',1]],
}
const v6Paths:[Ensemble['path'],number][]=[['Polygon',5],['Star',5],['Petals',4],['Circle',3],['Pendulum',4]]
// Speeds of the Octaves bands, low register to high.
export const v6Octaves=[[1,2],[1,3],[1,2,4],[1,2,3],[1,1,2],[1,2,3,4],[1,1,2,2]]
// Drone voices' strikes a cycle, in conductor strikes, fastest first.
const v6Drones=[[3,2],[4,3],[4,3,2],[5,4,3]]
// Instruments: v4's two ensembles per mood and a third of v6's own.
const v6Ensembles:Record<Mood,V4Bands[]>={
  Dawn:[...v4Ensembles.Dawn,{bass:'Warm Bass',low:'Kalimba',arp:'Celesta',mid:'Harp',high:'Glass Bell'}],
  Night:[...v4Ensembles.Night,{bass:'Soft Pad',low:'Singing Bowl',arp:'Felt Piano',mid:'Vibraphone',high:'Celesta'}],
  Tide:[...v4Ensembles.Tide,{bass:'Warm Bass',low:'Felt Piano',arp:'Harp',mid:'Kalimba',high:'Celesta'}],
  Glass:[...v4Ensembles.Glass,{bass:'Warm Bass',low:'Harp',arp:'Vibraphone',mid:'Glass Bell',high:'Celesta'}],
  Ember:[...v4Ensembles.Ember,{bass:'Warm Bass',low:'Soft Pad',arp:'Harp',mid:'Wood Marimba',high:'Vibraphone'}],
  Cathedral:[...v4Ensembles.Cathedral,{bass:'Warm Bass',low:'Soft Pad',arp:'Celesta',mid:'Singing Bowl',high:'Glass Bell'}],
}
const v6Palettes:Record<Mood,string[]>={Dawn:['Dusk','Aurora','Ember'],Night:['Nebula','Glacier','Liquid'],Tide:['Liquid','Glacier','Aurora'],
  Glass:['Glacier','Circuits','Liquid'],Ember:['Ember','Dusk','Nebula'],Cathedral:['Dusk','Nebula','Aurora']}
// 3D camera poses for patterns (yaw, pitch, zoom).
const v6Poses=[{yaw:-24,pitch:32,zoom:100},{yaw:18,pitch:26,zoom:96},{yaw:-10,pitch:40,zoom:92},{yaw:28,pitch:22,zoom:100}]
// The low drone register: v4's slow low band.
export const v6Drone:LadderGroup={size:1,floor:40,top:63,kind:'spread',above:true}
// Swinging views: arms fan out to this share of the swing.
export const v6Fan=.8
export function v6Weighted<T>(x:number,list:readonly (readonly [T,number])[]):T{
  let at=x*list.reduce((a,[,w])=>a+w,0)
  for(const [v,w] of list){if(at<w)return v;at-=w}
  return list[list.length-1][0]
}
// Starting phases, in turns, of G bands drawn as arms. Rotary views: evenly
// round the centre. Cascade (height reads |2u−1|, so u and 1−u look alike):
// terraces down from the top. Swinging views (position sin 2πu): a fan of
// evenly spaced angles about the strike line, each arm on one side half a
// turn from its twin on the other (sin 2π(u+½) = −sin 2πu), so the pairs stay
// mirror images all cycle and strike together; or two bands half a turn
// apart, which start on one line and stay mirror images.
export function v6Arms(view:Geometry,G:number,mirror:boolean){
  return Array.from({length:G},(_,g)=>{
    if(G<2)return 0
    if(view==='Pendulums'||view==='Strings'){
      if(G===2&&mirror)return g/2
      const side=2*g/(G-1)-1,a=Math.asin(v6Fan*Math.abs(side))/(2*Math.PI)
      return side<-1e-9?a+.5:a
    }
    return view==='Cascade'?g/(2*G):g/G
  })
}
// Corners for a path that carries this many phrases: a multiple of them, near eight.
function v6Sides(phrases:number){
  const fits=Array.from({length:24},(_,j)=>j+1).filter(n=>n>=3&&n%phrases===0)
  return fits.length?fits.reduce((a,b)=>Math.abs(b-8)<Math.abs(a-8)?b:a):Math.max(3,Math.min(24,phrases))
}
// Whole laps: rates 1 + ((G−1−g) + (n−1−j))/M, so over M laps (M = 10000/unit)
// note j of group g completes M + (G−1−g) + (n−1−j) of them.
function v6Drifts(p:Ensemble,unit:number){
  return {drift:(p.groups-1)*unit,noteDrift:(p.notes-1)*unit}
}
// A band of voices: speed·(N + base + step·(size−1−x)) turns for its x-th
// (fastest first) voice, on a view that strikes swings times a turn.
interface V6Band {reg:LadderGroup;size:number;speed:number;step:number;base:number;swings:number;phase:number;layer:number}
export const v6Swings=(view:Geometry)=>view==='Pendulums'||view==='Strings'?2:1
function v6Run(b:V6Band,N:number){return Array.from({length:b.size},(_,x)=>b.speed*(N+b.base+b.step*(b.size-1-x)))}
// The family a v6 scene was built as, read from its structure.
export function v6Family(s:Score):V6Family|undefined{
  if(s.discoveryVersion!==6)return
  return structureFamily(s)
}
function structureFamily(s:Score):V6Family|undefined{
  if(s.ensemble)return 'Patterns'
  const layer=s.stack?.find(a=>a.content)?.content
  if(layer){
    if(layer.ensemble)return 'Halo'
    const voices=layer.layers.slice(0,layer.count).filter(l=>l.role!=='Bass')
    return voices.every(l=>l.turns!%2===1&&Math.abs(l.phase-180)<1e-6)?'Response':'Canon'
  }
  const groups=s.ladderGroups??[]
  if(groups.some(g=>g.above))return 'Drone'
  let from=0
  const bands=groups.map(g=>{const t=s.layers.slice(from,from+g.size).map(l=>l.turns!);from+=g.size;return t}).slice(1)
  if(bands.some(t=>t.length>1&&t[0]-t[1]!==t[t.length-2]-t[t.length-1]))return
  // Nested: the inner wave is spaced wider than the outer ones (Octaves'
  // faster bands lie outside, spaced by their speed).
  const step=(t:number[])=>t.length>1?t[0]-t[1]:1
  if(step(bands[0])>step(bands[bands.length-1]))return 'Nested'
  return bands.every(t=>t.join()===bands[0].join())?'Rotations':'Octaves'
}
export function discoveryV6(seed:number,volume:number,request?:DiscoveryRequest):Score{
  const s=composeV6(seed,volume,request),o=s.discoveryOptions
  if(!o?.sound&&!o?.look)return s
  const looked=o.look?applyLook(s,o.look):s
  return o.sound?applySound(looked,o.sound):looked
}
function composeV6(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?structureOf(keepRhythmFrom):rest.rhythm
  const asked=rest.notes
  if(kept||asked&&(asked[1]<v6Size[0]||asked[0]>v6Size[1])){
    const v5=composeV5(seed,volume,request)
    return {...v5,discoveryVersion:6}
  }
  const options:DiscoveryOptions={...rest}
  const steered=Object.keys(options).length>0
  const r=generator(seed,0x6a3d9e41)
  const entry=r.pick(options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank),mood=entry.mood,style=styles[mood]
  const drawnRoot=r.int(0,11),root=options.key??drawnRoot
  // Draws for the structure, all taken in this order whether or not they are used.
  const x={family:r.next(),view:r.next(),path:r.next(),second:r.next(),bands:r.next(),speeds:r.next(),step:r.next(),drone:r.next(),
    mirror:r.next(),figure:r.next(),angle:r.next(),share:r.next(),chains:r.next(),camera:r.next(),pose:r.next(),unit:r.next(),place:r.next(),
    wanted:r.int(0,1e6),slowness:r.pick([2,3,4]),chordTarget:r.int(60,120)}
  const bands=r.pick(v6Ensembles[mood])
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:6,seed,volume,root,scale:entry.mode,sound:bands.arp,view:'Orbits',palette:r.pick(v6Palettes[mood]),
    ...calmBed(r,style,entry.chromatic),
    melodyShape:'As composed',pitchLayout:'Low inside',cleanLadder:true,sweepOrder:'Rising'}
  if(steered)s.discoveryOptions=options
  const chords=settleHarmony(s,entry,root)
  const notes=asked??v6Notes
  const span:[number,number]=[Math.max(notes[0],v6Size[0]),Math.min(notes[1],v6Size[1])]
  const wanted=span[0]+x.wanted%(span[1]-span[0]+1)
  const look=options.look?.view
  const allowed=v6FamilyWeights.filter(([f])=>(options.arrangement==='Patterns'?f==='Patterns':options.arrangement==='Voices'?f!=='Patterns'&&f!=='Halo':true)&&
    // Kits (Keep sound, Keep look) dress the main scene: no second layer under them, nor under a notes range.
    (!asked&&!options.sound&&!options.look||!v6Stacked.includes(f))&&(!look||f==='Patterns'||v6Views[f].some(([v])=>v===look)))
  const family=v6Weighted(x.family,allowed)
  // A family that cannot hold the scene gives way to the next that can, in this order.
  const order=[family,...(['Rotations','Octaves','Drone','Nested'] as const).filter(f=>f!==family&&allowed.some(([a])=>a===f))]
  for(const f of order){
    const out=f==='Patterns'?patternsV6(s,r,chords,bands,options,x):voicesV6(f,s,chords,bands,{wanted,notes,look,x})
    if(out)return out
  }
  const v5=composeV5(seed,volume,request)
  return {...v5,discoveryVersion:6}
}
type V6Draws={family:number;view:number;path:number;second:number;bands:number;speeds:number;step:number;drone:number;mirror:number;figure:number;angle:number;
  share:number;chains:number;camera:number;pose:number;unit:number;place:number;wanted:number;slowness:number;chordTarget:number}
// Patterns: v5's rising phrase, on a path whose corners its phrases divide, in whole laps.
function patternsV6(s:Score,r:ReturnType<typeof generator>,chords:Voicing[],bands:V4Bands,options:DiscoveryOptions,x:V6Draws):Score|undefined{
  const pattern=groupedV4(s,r,chords,bands,options.notes,true),p=pattern.ensemble!,asked=options.notes
  const n=population(p)
  if(asked&&asked[1]>patternTable&&!options.arrangement&&!(n>=asked[0]&&n<=asked[1]&&(n<=patternTable||p.notes>=minGrownPhrase)))return
  delete pattern.sweepOrder
  const path=v6Weighted(x.path,v6Paths),phrases=p.groups*p.copies<=24?p.groups*p.copies:p.groups
  const units=[250,200,125].filter(u=>u*Math.max(p.groups-1,p.notes-1)<=2500)
  const unit=units[Math.floor(x.unit*units.length)]??125
  pattern.ensemble={...p,path,sides:v6Sides(phrases),twist:path==='Circle'||path==='Pendulum'?p.twist:0,strikeLine:'Straight',...v6Drifts(p,unit)}
  pattern.view=options.look?.view??'Orbits'
  if(x.camera<.5)pattern.camera={...v6Poses[Math.floor(x.pose*v6Poses.length)]}
  if(x.chains<.4)pattern.chains=true
  return pattern
}
// force (New scene only, steeredV6): the band count Rotations and Octaves must use. Absent: as drawn.
// tables (v7): the views each family draws from. Absent: v6's.
function voicesV6(family:V6Voices,s:Score,chords:Voicing[],bands:V4Bands,{wanted,notes,look,x,force,tables=v6Views}:{wanted:number;notes:[number,number];look?:Geometry;x:V6Draws;force?:{groups?:number};tables?:Record<V6Voices,[Geometry,number][]>}):Score|undefined{
  const scalePcs=scales[s.scale].map(n=>(s.root+n)%12)
  const sounding=chords.map((_,c)=>{
    const chord=chordAt({...s,chordSpan:1/8,seconds:240},(c+.5)*30*s.bpm/60)
    return {pad:chord.pad,bass:chord.bass,pool:ladderTones(chord.pad.map(p=>p%12),chord.bass,chord.custom!.root,scalePcs,[chord.bass,...chord.pad])}
  })
  const fills=(groups:LadderGroup[])=>sounding.every(({pool,pad})=>groupRungs(pool,pad,groups).every((g,k)=>g.length===groups[k].size))
  // A second bass where every chord gives the bass two notes, and a drone still fits over them.
  // A stacked layer draws its bass lane (silent) and its bands on the main
  // scene's first lanes, so its notes are the main scene's: one bass.
  let bassN=wanted>=16&&!v6Stacked.includes(family)&&fills([{...v5Bass,size:2}])?2:1
  if(family==='Drone'&&bassN===2&&!fills([{...v5Bass,size:2},{...v6Drone,size:2}]))bassN=1
  const bass:LadderGroup={...v5Bass,size:bassN}
  const room=(reg:LadderGroup,before:LadderGroup[]=[])=>{let n=0;while(n<v5Wave[1]&&fills([bass,...before,{...reg,size:n+1}]))n++;return n}
  const caps=v5Registers.map(reg=>room(reg))
  const reg=(g:number,G:number)=>v5Registers[v5Register(g,G)]
  const views=tables[family]
  const view=look??v6Weighted(x.view,views)
  // Another view for a stacked layer: rotary for a response, else any but the main one.
  const others=(family==='Response'?views:tables.Canon).filter(([v])=>v!==view)
  const second=v6Weighted(x.second,others.length?others:views)
  const sw=v6Swings(view),sw2=v6Swings(second)
  const inRange=(n:number)=>n>=notes[0]&&n<=notes[1]
  // The sizes nearest the voices wanted that every chord can give their notes.
  let plan:V6Band[]|undefined,drone:LadderGroup|undefined,droneTurns:number[]=[],pattern:{groups:number;notes:number}|undefined
  const band=(g:LadderGroup,size:number,speed:number,step:number,base:number,swings:number,layer:number):V6Band=>({reg:g,size,speed,step,base,swings,phase:0,layer})
  const best=<T>(list:{cost:number;value:T}[])=>list.filter(c=>c.cost<100).sort((a,b)=>a.cost-b.cost)[0]?.value
  const sizes=Array.from({length:v5Wave[1]-v5Wave[0]+1},(_,j)=>v5Wave[0]+j)
  if(family==='Rotations'){
    const drawn=2+Math.floor(x.bands*5)
    const pick=best((force?.groups?[force.groups]:[2,3,4,5,6]).flatMap(G=>sizes.filter(k=>Array.from({length:G},(_,g)=>caps[v5Register(g,G)]).every(c=>c>=k)).map(k=>{
      const n=bassN+G*k
      return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+3*Math.abs(G-drawn)+2*Math.max(0,6-k),value:[G,k]}
    })))
    if(pick){const [G,k]=pick;plan=Array.from({length:G},(_,g)=>band(reg(g,G),k,1,1,0,sw,0))}
  }else if(family==='Octaves'){
    const drawn=Math.floor(x.speeds*v6Octaves.length)
    const pick=best(v6Octaves.flatMap((speeds,j)=>force?.groups&&speeds.length!==force.groups?[]:sizes.filter(k=>speeds.every((_,g)=>caps[v5Register(g,speeds.length)]>=k)).map(k=>{
      const n=bassN+speeds.length*k
      return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+(j===drawn?0:4)+2*Math.max(0,6-k),value:[j,k]}
    })))
    if(pick){const speeds=v6Octaves[pick[0]],G=speeds.length;plan=speeds.map((m,g)=>band(reg(g,G),pick[1],m,1,0,sw,0))}
  }else if(family==='Drone'){
    // Two or three drone voices (two where the chords give three no room)
    // under one to three waves, as many as the voices wanted need.
    const D=x.drone<.5||!fills([bass,{...v6Drone,size:3}])?2:3
    drone={...v6Drone,size:D}
    const drawn=x.bands<.5?1:2,waveSpeeds=(W:number)=>x.speeds<.5||W===1?Array(W).fill(1):[...Array(W-1).fill(1),2]
    if(fills([bass,drone])){
      const pick=best([1,2,3].flatMap(W=>sizes.filter(k=>waveSpeeds(W).every((_,g)=>room(reg(g,W),[drone!])>=k)).map(k=>{
        const n=bassN+D+W*k
        return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+3*Math.abs(W-drawn)+2*Math.max(0,6-k),value:[W,k]}
      })))
      if(pick)plan=waveSpeeds(pick[0]).map((m,g)=>band(reg(g,pick[0]),pick[1],m,1,0,sw,0))
      droneTurns=v6Drones.filter(m=>m.length===D)[x.step<.5?0:1]
    }
  }else if(family==='Nested'){
    // The inner wave (chord tones from C3) spaced d apart; one or two outer
    // waves (steps from G3, from E4) that line up once a cycle.
    const d=x.step<.5?2:3
    const pick=best([1,2].flatMap(O=>sizes.filter(a=>caps[0]>=a).flatMap(a=>sizes.filter(b=>(O===1?[x.speeds<.5?1:2]:[1,2]).every(j=>caps[j]>=b)).map(b=>{
      const n=bassN+a+O*b
      return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+Math.abs(a-b)/2+(O===1?0:2),value:[O,a,b]}
    }))))
    // The outer waves (step 1) set the run; the inner one starts past them.
    // Two outer waves continue one run: the second starts where the first ends.
    if(pick){
      const [O,a,b]=pick
      plan=[band(v5Registers[0],a,1,d,O*b+1,sw,0),...(O===1?[x.speeds<.5?1:2]:[1,2]).map((j,o)=>band(v5Registers[j],b,1,1,o*b,sw,0))]
    }
  }else if(family==='Canon'){
    // One or two waves (the other count where the drawn one cannot reach the size).
    const drawn=x.bands<.5?1:2
    const pick=best([1,2].flatMap(B=>sizes.filter(k=>Array.from({length:B},(_,g)=>caps[v5Register(g,B)]).every(c=>c>=k)).map(k=>{
      const n=bassN+2*B*k
      return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+(B===drawn?0:4)+2*Math.max(0,6-k),value:[B,k]}
    })))
    if(pick){const [B,k]=pick;plan=[...Array.from({length:B},(_,g)=>band(reg(g,B),k,2,1,0,sw,0)),...Array.from({length:B},(_,g)=>band(reg(g,B),k,1,1,0,sw2,1))]}
  }else if(family==='Response'){
    const drawn=x.bands<.5?1:2
    const pick=best([1,2].flatMap(B=>sizes.filter(k=>Array.from({length:B},(_,g)=>caps[v5Register(g,B)]).every(c=>c>=k)).map(k=>{
      const n=bassN+(B+1)*k
      return {cost:(inRange(n)?0:100)+Math.abs(n-wanted)+(B===drawn?0:4)+2*Math.max(0,6-k),value:[B,k]}
    })))
    // The call: one run, a second band at twice its speed. The answer: an odd
    // run (step 2) on the first band's notes, placed past the call below.
    if(pick){const [B,k]=pick;plan=[...Array.from({length:B},(_,g)=>band(reg(g,B),k,g+1,1,0,sw,0)),band(reg(0,B),k,1,2,k+1,sw2,1)]}
  }else{
    // Halo: the voices take about three fifths of the notes, the pattern the rest.
    const B=x.bands<.5?1:2,n=4+Math.floor(x.speeds*3)
    const pick=best(sizes.filter(k=>caps[2]>=k).map(k=>({cost:Math.abs(bassN+B*k-Math.round(.6*wanted))+2*Math.max(0,5-k),value:k})))
    pattern={groups:Math.max(3,Math.min(6,Math.round((wanted-bassN-B*(pick??0))/n))),notes:n}
    // The voices take the high register, leaving the pad's own octave to the halo.
    if(pick)plan=Array.from({length:B},()=>band(v5Registers[2],pick,1,1,0,sw,0))
  }
  if(!plan)return
  const main=plan.filter(b=>b.layer===0)
  // A Halo pattern's phrase: steps of the pad, rising from C3, that never
  // rub the pad, the bass or any note the voices hold under any chord (no
  // semitone, minor ninth, mud or rough low interval), nor each other.
  let motif:number[]=[]
  if(pattern){
    const groups=[bass,...(drone?[drone]:[]),...main.map(b=>({...b.reg,size:b.size}))]
    const held=sounding.map(({pool,pad})=>groupRungs(pool,pad,groups).flat())
    const rubs=(a:number,b:number)=>{const lo=Math.min(a,b),gap=Math.abs(a-b);return gap===1||gap===13||gap>0&&gap<12&&lo<Math.max(lowIntervalLimits[gap],roughLimits[gap])}
    const picks:number[]=[]
    for(let k=0;k<28&&picks.length<pattern.notes;k++)if(chords.every((v,c)=>{
      const m=voicedPitch(s.octave,v,k)
      return m>=48&&m<=96&&![sounding[c].bass,...sounding[c].pad].some(h=>Math.abs(m-h)===1||Math.abs(m-h)===13)&&!held[c].some(h=>rubs(m,h))&&picks.every(j=>{const y=voicedPitch(s.octave,v,j);return m-y>1&&!rubs(m,y)})
    }))picks.push(k)
    if(picks.length<3)return
    motif=picks.map(k=>k+1)
    pattern.notes=motif.length
  }
  // The cycle lets the main wave stay in order slowness minutes or so after
  // it lines up; the run start N holds the scene near v5Strikes (a stacked
  // layer shares them), each voice striking no more than every 8 s (12 s
  // for the run's own speed).
  const waves=main.filter(b=>b.step===1),K=Math.max(...waves.map(b=>b.size)),fastest=Math.max(...plan.map(b=>b.speed))
  const patternRate=pattern?pattern.groups*pattern.notes/60:0
  // Copies that strike together (a canon's octave) leave a little less room.
  const target=Math.max(.8,v5Strikes-patternRate-(drone?.size??0)*.1-(family==='Canon'?.2:0))
  const solve=(cycle:number)=>{
    const A=plan!.reduce((a,b)=>a+b.swings*b.speed*b.size,0),B=plan!.reduce((a,b)=>a+b.swings*b.speed*b.size*(b.base+b.step*(b.size-1)/2),0)
    let N=(target*cycle-B)/A
    for(const b of plan!)N=Math.min(N,cycle/(Math.max(v5Interval,12/b.speed)*b.swings*b.speed)-b.base-b.step*(b.size-1)/2)
    return Math.round(N)
  }
  // A halo needs 20 minutes or more, so its laps (36–96 s) can divide the cycle 20 times or more.
  let cycle=Math.min(3600,Math.max(pattern?1200:0,Math.ceil(sweepSeconds*Math.max(1,K-1)*fastest*x.slowness/30)*30))
  const least=Math.max(...plan.map(b=>b.size))
  while(solve(cycle)<least&&cycle<3600)cycle=Math.min(3600,cycle+30)
  // Halo: a pattern lap that divides the cycle, 36–96 s.
  let lap=0,laps=0
  if(pattern){
    const fits=Array.from({length:81},(_,j)=>j+20).filter(M=>cycle%M===0&&cycle/M>=36&&cycle/M<=96)
    if(!fits.length)return
    laps=fits.reduce((a,b)=>Math.abs(b-50)<Math.abs(a-50)?b:a);lap=cycle/laps
  }
  let N=Math.max(least,solve(cycle))
  // Distinct turns between bands that are not copies of each other (and the
  // answer's run odd and past the call's).
  const runs=()=>plan!.map(b=>v6Run(b,N))
  const answer=plan.find(b=>b.step===2&&b.layer===1)
  for(let tries=0;tries<200;tries++){
    if(answer){const top=Math.max(...main.flatMap(b=>v6Run(b,N)));answer.base=top+1-N+((top+1)%2===0?1:0)}
    const t=runs(),clash=t.some((a,i)=>t.some((b,j)=>j<i&&a.join()!==b.join()&&a.some(n=>b.includes(n))))
    if(!clash)break
    N++
  }
  s.seconds=cycle
  // The conductor, as v5: E chord changes a cycle, a whole number of
  // progressions, each change one of its strikes, chords about chordTarget s.
  const P=chords.length
  let E=0
  for(let q=1;q<=64;q++){
    const e=P*q
    if(e%sw||cycle/e<40)continue
    if(!E||Math.abs(cycle/e-x.chordTarget)<Math.abs(cycle/E-x.chordTarget))E=e
  }
  if(!E)E=sw*Math.max(1,Math.floor(cycle/40/sw))
  const conductor=E/sw
  const bassTurns=[conductor,...(bassN>1?[2*conductor]:[])]
  const droneRun=drone?droneTurns.map(m=>m*conductor):[]
  // Arms: the bands of one layer start at v6Arms (a drone's voices on the
  // line); a nested scene's waves and the call start on one line, the answer
  // half a turn round.
  const arms=family!=='Nested'&&family!=='Response'
  for(const layer of [0,1]){
    const own=plan.filter(b=>b.layer===layer&&b.step===1),v=layer?second:view
    const at=arms?v6Arms(v,own.length,x.mirror<.5):own.map(()=>0)
    own.forEach((b,g)=>{b.phase=at[g]})
  }
  if(answer)answer.phase=.5
  const degrees=(t:number)=>Math.round((t-Math.floor(t))*360*1e6)/1e6
  const level={bass:72,low:64,arp:58,mid:54,high:50},sound={bass:bands.bass,low:bands.low,arp:bands.arp,mid:bands.mid,high:bands.high}
  const kind=(g:LadderGroup)=>g.above?'low':g.kind==='chord'?'arp':g.floor>=64?'high':'mid'
  // One layer's voices: its bass (sounding in the main scene, silent in a
  // stacked one, which keeps its lanes), its drone, then its bands.
  const voicesOf=(layer:number)=>{
    const own=plan!.filter(b=>b.layer===layer)
    const groups:LadderGroup[]=[layer?{...v5Bass,size:1}:bass,...(layer===0&&drone?[drone]:[]),...own.map(b=>({...b.reg,size:b.size}))]
    const out:Layer[]=[]
    bassTurns.slice(0,layer?1:bassN).forEach((t,i)=>out.push({degree:0,pan:i%2?-10:10,volume:level.bass-i*3,phase:0,muted:layer>0,sound:sound.bass,turns:t,role:'Bass',bassInterval:0}))
    droneRun.forEach((t,j)=>{if(!layer)out.push({degree:0,pan:Math.round(58*Math.sin(out.length*2.39996))||0,volume:level.low-2*j,phase:0,muted:false,sound:sound.low,turns:t})})
    for(const b of own){
      const band=kind(b.reg),run=v6Run(b,N),lane=out.length
      run.forEach((t,j)=>out.push({degree:0,pan:Math.round(58*Math.sin((lane+j)*2.39996))||0,
        volume:Math.round(level[band]-4*(b.size>1?j/(b.size-1):0)),phase:degrees(b.phase),muted:false,sound:sound[band],turns:t}))
    }
    return {groups,layers:out}
  }
  const own=voicesOf(0)
  const count=own.layers.length
  s.view=view
  s.count=count
  s.ladder=count
  s.ladderGroups=own.groups
  s.chordSpan=1/(conductor*sw)
  s.layers=[...own.layers,...Array.from({length:Math.max(0,baseVoices-count)},(_,j)=>({...defaultLayer(count+j),volume:44,sound:bands.high,turns:own.layers[count-1].turns!+1+j}))]
  const struck=[...own.layers.map(l=>l.turns!),...plan.filter(b=>b.layer===1).flatMap(b=>v6Run(b,N).map(t=>t*v6Swings(second)/sw))]
  while(s.release>2400&&peakStrikes(struck,cycle,sw,s.attack/1000+s.release/1000*v3Release.life)>v3Release.cap)s.release-=200
  // View rhythm: Bell anywhere on Pendulums; Bow (a mark per voice, slanting
  // with its speed) only where every band is one run starting on the line or
  // its mirror (no drone, no wide-spaced wave), so each band's first strikes
  // still climb.
  const level0=!drone&&family!=='Nested'&&plan.filter(b=>b.layer===0).every(b=>b.phase===0||b.phase===.5)
  if((view==='Pendulums'||view==='Strings'&&level0)&&x.figure<.4){
    s.trigger='View'
    s.figure=view==='Pendulums'?{bell:[20,30,40,50][Math.floor(x.angle*4)]}:{bow:[45,60,75][Math.floor(x.angle*3)]}
  }
  const copies=family==='Rotations'||family==='Octaves'&&new Set(plan.map(b=>b.speed)).size<plan.length
  if(copies&&x.share<.5)s.shareRings=true
  if(x.chains<.45)s.chains=true
  // Stacked: the main scene and one shape layer, placed side by side, the
  // layer inside, or the scene inside a pattern halo.
  if(family==='Canon'||family==='Response'||family==='Halo'){
    const {stack:_,discoveryOptions:__,discoveryVersion:___,...harmony}=s
    let content:Score
    if(pattern){
      const G=pattern.groups,n=pattern.notes,units=10000/laps
      const p:Ensemble={...ensembleDefaults,notes:n,groups:G,copies:1,lap,drift:0,noteDrift:0,path:v6Weighted(x.path,v6Paths),sides:v6Sides(G),
        motion:'Forward',twist:0,depth:55,order:'Custom',motif,clock:'Cycle',interval:12,group:G,copy:1,slot:n,texture:'Resonate',strikeLine:'Straight',
        groupLayers:Object.fromEntries(Array.from({length:G},(_,g)=>[g,{sound:g%2?bands.mid:bands.high,volume:g%2?50:46}]))}
      Object.assign(p,v6Drifts(p,units))
      const {cleanLadder:_c,ladderGroups:_l,sweepOrder:_o,trigger:_t,figure:_f,shareRings:_r,...plain}=harmony
      content={...plain,name:'Halo',ensemble:p,chordSpan:1}
    }else{
      const layer=voicesOf(1),n=layer.layers.length
      const {trigger:_t,figure:_f,...plain}=harmony
      content={...plain,name:family==='Canon'?'Canon':'Response',view:second,count:n,ladder:n,ladderGroups:layer.groups,
        layers:[...layer.layers,...Array.from({length:Math.max(0,baseVoices-n)},(_,j)=>({...defaultLayer(n+j),volume:44,turns:layer.layers[n-1].turns!+1+j}))]}
      if(!(copies&&x.share<.5))delete content.shareRings
    }
    const side=x.place<.5
    const [mainAt,layerAt]=family==='Halo'?[{sx:.55,sy:.55},{sx:1,sy:1}]:
      family==='Canon'?side?[{x:-.5,sx:.5,sy:.5},{x:.5,sx:.5,sy:.5}]:[{},{sx:.42,sy:.42}]:
      side?[{x:-.52,sx:.48,sy:.48},{x:.52,sx:.48,sy:.48}]:[{y:-.5,sx:.48,sy:.48},{y:.5,sx:.48,sy:.48}]
    s.stack=[{...artOrigin,...mainAt},{...artOrigin,...layerAt,id:1,title:family,content,level:80}]
  }
  return s
}
// New scene (create.ts): a v6 structure from choices instead of draws. Not a
// discovery: it stores no version or options, and draws on a stream of its own
// (another salt), so it shares no number with Shuffle. Every draw is taken in
// the same order whatever is chosen, so a later choice (a sound, a colour)
// never moves an earlier one. Undefined when the chords cannot hold the
// structure asked for; the caller asks again with less.
export type SteerFamily='Rotations'|'Octaves'|'Drone'|'Nested'|'Patterns'
export interface V6Steer {family?:SteerFamily;arrangement?:'Voices'|'Patterns';view?:Geometry;path?:Ensemble['path'];wanted?:number;groups?:number;mirror?:boolean
  slowness?:number;mood?:Mood;entry?:string;key?:number;harmony?:(s:Score)=>{progression:number[];voicings:Voicing[]}}
export const steerNotes:[number,number]=[6,40]
export function steeredV6(seed:number,volume:number,o:V6Steer):Score|undefined{
  const r=generator(seed,0x2b7c6d13)
  const pool=progressionBank.filter(p=>o.entry?p.name===o.entry:!o.mood||p.mood===o.mood)
  const entry=r.pick(pool.length?pool:progressionBank),mood=entry.mood,style=styles[mood]
  const drawnRoot=r.int(0,11),root=o.key??drawnRoot
  const x={family:r.next(),view:r.next(),path:r.next(),second:r.next(),bands:r.next(),speeds:r.next(),step:r.next(),drone:r.next(),
    mirror:r.next(),figure:r.next(),angle:r.next(),share:r.next(),chains:r.next(),camera:r.next(),pose:r.next(),unit:r.next(),place:r.next(),
    wanted:r.int(0,1e6),slowness:r.pick([2,3,4]),chordTarget:r.int(60,120)}
  if(o.mirror!==undefined)x.mirror=o.mirror?0:1
  if(o.slowness)x.slowness=o.slowness
  const bands=r.pick(v6Ensembles[mood])
  const s:Score={...makeScore(entry.name),seed,volume,root,scale:entry.mode,sound:bands.arp,view:'Orbits',palette:r.pick(v6Palettes[mood]),
    ...calmBed(r,style,entry.chromatic),
    melodyShape:'As composed',pitchLayout:'Low inside',cleanLadder:true,sweepOrder:'Rising'}
  let chords:Voicing[]
  // A harmony of the caller's own (a Harmony walk), read from the scene's key and mode.
  const own=o.harmony?.(s)
  if(own){
    s.progression=[...own.progression];s.voicings=Object.fromEntries(own.voicings.map((v,i)=>[i,v]));chords=own.voicings
  }else chords=settleHarmony(s,entry,root)
  const lean=Math.max(steerNotes[0],Math.min(steerNotes[1],o.wanted??v6Notes[0]+x.wanted%(v6Notes[1]-v6Notes[0]+1)))
  const patterns=o.family==='Patterns'||!o.family&&o.arrangement==='Patterns'
  if(patterns){
    const out=patternsV6(s,r,chords,bands,o.wanted?{notes:[Math.max(8,lean-4),Math.min(patternTable,lean+4)]}:{},x)
    if(!out)return
    const p=out.ensemble!,G=Math.max(1,Math.min(6,o.groups??p.groups)),n=Math.max(2,Math.min(p.notes,o.wanted?Math.round(lean/G):p.notes))
    const path=o.path??p.path,units=[250,200,125].filter(u=>u*Math.max(G-1,n-1)<=2500)
    const band=(g:number)=>g<G/3?'high':g<2*G/3?'middle':'low'
    const q:Ensemble={...p,path,groups:G,group:G,notes:n,slot:n,copies:1,copy:1,motif:p.motif.slice(0,n),sides:v6Sides(G),
      twist:path===p.path?p.twist:0,
      groupLayers:Object.fromEntries(Array.from({length:G},(_,g)=>[g,{sound:{high:bands.high,middle:bands.arp,low:bands.low}[band(g)],volume:{high:52,middle:58,low:64}[band(g)]}]))}
    Object.assign(q,v6Drifts(q,units[Math.floor(x.unit*units.length)]??125))
    out.ensemble=q
    if(o.view)out.view=o.view
    return out
  }
  const asked=o.family&&o.family!=='Patterns'?o.family:v6Weighted(x.family,v6FamilyWeights.filter(([f])=>f!=='Patterns'&&!v6Stacked.includes(f))) as V6Voices
  const order=[asked,...(['Rotations','Octaves','Drone','Nested'] as const).filter(f=>f!==asked)]
  for(const f of order){
    const out=voicesV6(f,s,chords,bands,{wanted:lean,notes:steerNotes,look:o.view,x,force:f===asked&&o.groups?{groups:o.groups}:undefined})
    if(out)return out
  }
}
// Discovery v7: everything the app can play. v6 drew every scene from eight
// structures on six views and five paths; v7 keeps those builders and adds:
// - Conversation scenes (iris.ts): rings of whole turns a phrase, a voice that
//   sings only where rings agree, the agreement chosen for a calm density.
// - Harmonograph scenes (pendulum.ts): damped pens on musical ratios, one chord a drawing.
// - Spokes as a view for every voices family.
// - Harmony walks (walk.ts): Hexatonic or Octatonic, on about one scene in six,
//   built into the structure (the clean ladder and the conductor fit the walk).
// - A bass that changes the chord, with Cycle arc or Meetings dynamics.
// - Space & depth (chorus, reflections, room size, shimmer) by mood.
// - Start Together on rotations, sometimes.
// - Two points · both sides on Pendulums and Strings (the chord follows the
//   bass to the ends of its swing). Not on the Pendulum path: two points a
//   lap there bring rough coincidences into some phrases.
// Mood, key and kits steer as in v6. A request for an arrangement, a notes
// range, a kit or a kept rhythm asks for voices or patterns, so it never
// draws a Conversation or a Harmonograph.
// Never reorder or edit the tables and draws below: they are part of what a
// v7 number means.
export const v7Families=[...v6Families,'Conversation','Harmonograph'] as const
export type V7Family=typeof v7Families[number]
const v7FamilyWeights:[V7Family,number][]=[['Rotations',12],['Octaves',11],['Drone',9],['Nested',9],['Canon',8],['Response',7],['Patterns',20],['Halo',9],
  ['Conversation',11],['Harmonograph',11]]
// v6's views with Spokes in every voices family (Response's layer stays rotary).
export const v7Views:Record<V6Voices,[Geometry,number][]>={
  Rotations:[['Orbits',3],['Pendulums',3],['Strings',3],['Cascade',2],['Ripples',2],['Spokes',3]],
  Octaves:[['Orbits',3],['Pendulums',3],['Strings',2],['Cascade',2],['Ripples',2],['Spokes',2]],
  Drone:[['Pendulums',3],['Strings',2],['Orbits',2],['Ripples',2],['Cascade',1],['Lissajous',2],['Spokes',2]],
  Nested:[['Orbits',3],['Pendulums',3],['Strings',2],['Cascade',2],['Lissajous',2],['Ripples',1],['Spokes',2]],
  Canon:[['Orbits',2],['Pendulums',2],['Strings',2],['Cascade',1],['Ripples',1],['Spokes',2]],
  Response:[['Orbits',2],['Cascade',2],['Ripples',2],['Spokes',2]],
  Halo:[['Pendulums',3],['Orbits',2],['Strings',2],['Ripples',2],['Cascade',1],['Spokes',2]],
}
// Space & depth by mood: chorus, chorus rate (hundredths of a hertz), reflections, room size and shimmer.
type V7Space={chorus:[number,number];rate:[number,number];reflections:[number,number];room:[number,number];shimmer:[number,number]}
const v7Space:Record<Mood,V7Space>={
  Dawn:{chorus:[6,14],rate:[20,35],reflections:[24,40],room:[85,110],shimmer:[0,12]},
  Night:{chorus:[12,22],rate:[10,20],reflections:[14,26],room:[110,135],shimmer:[8,22]},
  Tide:{chorus:[14,26],rate:[8,18],reflections:[16,30],room:[100,125],shimmer:[4,16]},
  Glass:{chorus:[4,12],rate:[25,45],reflections:[20,34],room:[95,120],shimmer:[14,30]},
  Ember:{chorus:[8,16],rate:[18,30],reflections:[30,46],room:[70,95],shimmer:[0,8]},
  Cathedral:{chorus:[6,14],rate:[10,18],reflections:[10,22],room:[130,150],shimmer:[18,36]},
}
// Conversation rings: a ring family and how many rings (6–14, as the family holds).
// Primes (and Fibonacci under seven rings) almost never agree: a phrase of one or two notes.
export const v7Rings:[Parameters<typeof ringFamily>[0],number,number,number][]=[['Counting',6,14,4],['From five',6,14,3],['Rich',6,13,3],['Fibonacci',7,7,1]]
// Voice notes a phrase an agreement aims for, the phrases a conversation may last, canons by weight.
export const v7TalkNotes:[number,number]=[10,22],v7TalkSeconds:[number,number]=[180,720]
const v7Phrases=[40,48,60],v7Canons:[number,number][]=[[0,2],[1,3],[2,4],[3,2]]
// v7's own copies of the editors' choices (iris.ts contextLengths; pendulum.ts penDetunes,
// drawingPeriods, lineFades), so a choice added there never moves a v7 number.
export const v7Contexts=[55,89,144,233],v7Detunes=[0,.5,1,1.5,2,3],v7Periods=[60,72,90,96,120,150,180],v7Fades=['Short','Long','Whole drawing'] as const
// Harmonograph: pens, ratio sets, strike modes and symmetry by weight.
const v7Pens:[number,number][]=[[1,1],[2,3],[3,4],[4,1]]
const v7Ratios:[string,number][]=[['Fifths and fourths',3],['Perfect',3],['Thirds',2],['Every ratio',1],['Octaves',1],['Fifths',2]]
const v7Symmetry:[number,number][]=[[1,4],[2,2],[3,2],[6,1]]
// Shares of drawn options: a harmony walk, a bass that changes the chord, Start Together, two points.
export const v7Shares={walk:.22,lead:.45,start:.4,points:.3}
const v7Kinds:[WalkKind,WalkKind]=['Hexatonic','Octatonic'],v7Colours:WalkColour[]=['Triads','Sevenths','Ninths']
// The family a v7 scene was built as, read from its structure.
export function v7Family(s:Score):V7Family|undefined{
  if(s.discoveryVersion!==7)return
  if(s.conversation)return 'Conversation'
  if(s.harmonograph)return 'Harmonograph'
  return structureFamily(s)
}
export function discoveryV7(seed:number,volume:number,request?:DiscoveryRequest):Score{
  const s=composeV7(seed,volume,request),o=s.discoveryOptions
  if(!o?.sound&&!o?.look)return s
  const looked=o.look?applyLook(s,o.look):s
  return o.sound?applySound(looked,o.sound):looked
}
function composeV7(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?structureOf(keepRhythmFrom):rest.rhythm
  const asked=rest.notes
  // Keep rhythm and ranges outside v6's sizes: as v6 (and v5) build them.
  if(kept||asked&&(asked[1]<v6Size[0]||asked[0]>v6Size[1])){
    const v5=composeV5(seed,volume,request)
    return {...v5,discoveryVersion:7}
  }
  const options:DiscoveryOptions={...rest}
  const steered=Object.keys(options).length>0
  const r=generator(seed,0x7c41b2d5)
  const entry=r.pick(options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank),mood=entry.mood,style=styles[mood]
  const drawnRoot=r.int(0,11),root=options.key??drawnRoot
  // Draws for the structure (v6's), then v7's own, all taken in this order whether or not they are used.
  const x={family:r.next(),view:r.next(),path:r.next(),second:r.next(),bands:r.next(),speeds:r.next(),step:r.next(),drone:r.next(),
    mirror:r.next(),figure:r.next(),angle:r.next(),share:r.next(),chains:r.next(),camera:r.next(),pose:r.next(),unit:r.next(),place:r.next(),
    wanted:r.int(0,1e6),slowness:r.pick([2,3,4]),chordTarget:r.int(60,120)}
  const y={walk:r.next(),walkKind:r.next(),colour:r.next(),lead:r.next(),dynamics:r.next(),start:r.next(),points:r.next(),
    rings:r.next(),ringCount:r.next(),agree:r.next(),context:r.next(),canons:r.next(),spiral:r.next(),phrase:r.next(),register:r.next(),temperature:r.int(20,70),talkSeed:r.int(1,99999),
    pens:r.next(),ratios:r.next(),detune:r.next(),period:r.next(),strike:r.next(),bassPen:r.next(),symmetry:r.next(),fade:r.next(),penSeed:r.int(1,99999)}
  const bands=r.pick(v6Ensembles[mood])
  const space=v7Space[mood]
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:7,seed,volume,root,scale:entry.mode,sound:bands.arp,view:'Orbits',palette:r.pick(v6Palettes[mood]),
    ...calmBed(r,style,entry.chromatic),
    chorus:r.int(...space.chorus),chorusRate:r.int(...space.rate)/100,reflections:r.int(...space.reflections),roomSize:r.int(...space.room),shimmer:r.int(...space.shimmer),
    melodyShape:'As composed',pitchLayout:'Low inside',cleanLadder:true,sweepOrder:'Rising'}
  if(steered)s.discoveryOptions=options
  // Harmony: a progression from the bank, or a walk from the key's home chord.
  const notes=asked??v6Notes
  const span:[number,number]=[Math.max(notes[0],v6Size[0]),Math.min(notes[1],v6Size[1])]
  const wanted=span[0]+x.wanted%(span[1]-span[0]+1)
  const look=options.look?.view
  // Kits, a notes range, an arrangement: voices or patterns only.
  const plain=!asked&&!options.sound&&!options.look&&!options.arrangement
  const allowed=v7FamilyWeights.filter(([f])=>(f==='Conversation'||f==='Harmonograph')?plain:
    (options.arrangement==='Patterns'?f==='Patterns':options.arrangement==='Voices'?f!=='Patterns'&&f!=='Halo':true)&&
    (!asked&&!options.sound&&!options.look||!v6Stacked.includes(f as V6Family))&&(!look||f==='Patterns'||v7Views[f as V6Voices].some(([v])=>v===look)))
  // More like this from a Conversation or a Harmonograph asks for that kind (no draw is added or moved).
  const family=options.conversation?'Conversation':options.harmonograph?'Harmonograph':v6Weighted(x.family,allowed)
  // A walk's chords leave the key: a pattern's phrase, one line of chord steps, would rub; voices and the new kinds follow each chord's own scale.
  const walked=y.walk<v7Shares.walk&&family!=='Patterns'
  let chords:Voicing[]
  if(walked){
    const kind=v7Kinds[y.walkKind<.5?0:1],w=applyWalk(s,kind,v7Colours[Math.floor(y.colour*v7Colours.length)],undefined,seed)
    s.progression=w.progression;s.voicings=w.voicings;chords=Object.values(w.voicings!)
    s.name+=' · '+kind+' walk'
    // Melody voices, canons and pens follow each chord's own scale.
    s.scaleFollowsChord=true
  }else chords=settleHarmony(s,entry,root)
  if(family==='Conversation')return conversationV7(s,bands,y,options.conversation)
  if(family==='Harmonograph')return harmonographV7(s,bands,y,options.harmonograph)
  const order=[family,...(['Rotations','Octaves','Drone','Nested'] as const).filter(f=>f!==family&&allowed.some(([a])=>a===f))]
  let out:Score|undefined
  for(const f of order){
    out=f==='Patterns'?patternsV6(s,r,chords,bands,options,x):voicesV6(f as V6Voices,s,chords,bands,{wanted,notes,look,x,tables:v7Views})
    if(out)break
  }
  if(!out){
    const v5=composeV5(seed,volume,request)
    return {...v5,discoveryVersion:7}
  }
  return dressV7(out,y)
}
type V7Draws={walk:number;walkKind:number;colour:number;lead:number;dynamics:number;start:number;points:number
  rings:number;ringCount:number;agree:number;context:number;canons:number;spiral:number;phrase:number;register:number;temperature:number;talkSeed:number
  pens:number;ratios:number;detune:number;period:number;strike:number;bassPen:number;symmetry:number;fade:number;penSeed:number}
// v7's options on a voices or patterns scene.
function dressV7(s:Score,y:V7Draws):Score{
  if(s.ensemble)return s
  const swinging=s.view==='Pendulums'||s.view==='Strings',stacked=!!s.stack
  // Two points · both sides: the strikes move to the ends of the swing; the
  // bass changes the chord, so the chords follow it there.
  const points=swinging&&!stacked&&s.trigger!=='View'&&y.points<v7Shares.points
  const bassN=s.ladderGroups![0].size
  if(points||y.lead<v7Shares.lead){
    const dynamics=y.dynamics<.5?'Cycle arc' as const:'Meetings' as const
    s.layers=s.layers.map((l,i)=>i>=bassN?l:{...l,...(i===0?{changesChord:true}:{}),bassDynamics:dynamics})
  }
  if(points){s.trigger='Custom';s.markers=[25,75]}
  // Start Together on rotations: copies at even angles gather closest at the
  // return, so playback starts as composed and Restart comes back to it. (On
  // octaves Together falls a moment before the return, arms not yet formed.)
  if(!stacked&&structureFamily(s)==='Rotations'&&y.start<v7Shares.start)s.start='Together'
  return s
}
const v7Pick=<T>(x:number,list:readonly (readonly [T,number])[])=>v6Weighted(x,list)
// What each chord gives a Conversation or a Harmonograph at its phrase or
// drawing start (voice.ts, harmonograph.ts build them the same way), read on
// a score whose phrase or drawing q plays chord q: a root for the bowl
// between C3 and B4, and a bass (C2–B2) clear of mud and roughness under the bed.
function v7Chords(s:Score,beats:number){
  const read:Score=s.conversation?{...s,conversation:{...s.conversation,context:1e6}}:s
  return (s.progression??[0]).map((_,q)=>{
    const {chord,pool,tones,root}=chordPool(read,q*beats+1e-6)
    let low=chord.bass
    while(low<36)low+=12
    while(low>=48)low-=12
    const bed=pool.filter(p=>p>low&&p>=48&&p<72&&tones.has(p%12)).slice(0,3)
    // The bowl's note as voice.ts picks it, with its fallback (C4): a chord tone that rubs nothing.
    const ring=pool.filter(p=>p>=48&&p<72&&p%12===root).sort((a,x)=>Math.abs(a-60)-Math.abs(x-60))[0]??60
    return {bowl:tones.has(ring%12)&&![chord.bass,...chord.pad].some(b=>Math.abs(ring-b)===1||Math.abs(ring-b)===13),bass:!bed.some(p=>p-low<12&&low<Math.max(lowIntervalLimits[p-low],roughLimits[p-low]))}
  })
}
// Conversation: rings of a family, the agreement nearest a calm count of notes a phrase.
// More like this (like): the other's ring family, if v7 draws it, and a ring
// count, agreement and canons within its bands, where the calm guards allow.
function conversationV7(s:Score,bands:V4Bands,y:V7Draws,like?:TalkLike):Score{
  const drawn=v7Rings.map(([f,a,b,w])=>[[f,a,b] as const,w] as const),own=like?.family?drawn.find(([[f]])=>f===like.family):undefined
  const [kind,first,last]=own?own[0]:v7Pick(y.rings,drawn),band=like?.rings
  const fewest=band?Math.max(first,Math.min(last,band[0])):first,most=band?Math.max(fewest,Math.min(last,band[1])):last
  const rings=ringFamily(kind,fewest+Math.floor(y.ringCount*(most-fewest+1)))
  const target=v7TalkNotes[0]+y.agree*(v7TalkNotes[1]-v7TalkNotes[0])
  const every=Array.from({length:Math.min(5,rings.length)-1},(_,j)=>({agree:j+2,notes:irisPhrase(rings,j+2).notes.length})).filter(c=>c.notes>=6)
  const near=like?.agree?every.filter(c=>c.agree>=like.agree![0]&&c.agree<=like.agree![1]):every,counts=near.length?near:every
  const agree=(counts.length?counts.reduce((a,b)=>Math.abs(b.notes-target)<Math.abs(a.notes-target)?b:a):{agree:2,notes:irisPhrase(rings,2).notes.length})
  const phrase=v7Phrases[Math.floor(y.phrase*v7Phrases.length)]
  // Fewer canons where the voice says a lot.
  const drawnCanons=v7Pick(y.canons,v7Canons),canonBand=like?.canons
  const canons=Math.min(canonBand?Math.max(canonBand[0],Math.min(canonBand[1],drawnCanons)):drawnCanons,agree.notes>18?2:3)
  const low=53+2*Math.floor(y.register*3)
  // Ticks off, as in every new conversation.
  const parts:Record<number,ConversationPart>={5:{muted:true},0:{sound:bands.arp},1:{sound:bands.high},2:{sound:bands.mid},
    3:{sound:bands.low==='Soft Pad'?'Harp':bands.low},6:{sound:bands.bass==='Soft Pad'?'Warm Bass':bands.bass}}
  const c:Conversation={rings,agree:agree.agree,context:v7Contexts[0],temperature:y.temperature,canons,low,high:low+29,seed:y.talkSeed,phrase,parts}
  if(y.spiral>=.7)c.spiral=y.spiral<.85?120:144
  const {cleanLadder:_c,sweepOrder:_o,melodyShape:_m,pitchLayout:_p,...rest}=s
  const out:Score={...rest,bpm:60,seconds:phrase,chordSpan:1,sound:bands.arp,conversation:c}
  // The bowl rings the root between C3 and B4 on the first and last chord of
  // each conversation (chords n·S and n·S + S − 1, S phrases a conversation).
  // A Context length of three to twelve minutes, one whose bowl chords all
  // have a clean root where one does; else the bowl rests (voice.ts would
  // ring a stray C4). A bed that would sound rough over the root rests too
  // (the pad still holds the chord).
  const clear=v7Chords(out,phrase),P=clear.length
  const bowlClean=(context:number)=>{const S=Math.ceil(context/agree.notes);return Array.from({length:P},(_,n)=>[(n*S)%P,(n*S+S-1)%P]).flat().every(q=>clear[q].bowl)}
  const lengths=v7Contexts.filter(x=>{const t=Math.ceil(x/agree.notes)*phrase;return t>=v7TalkSeconds[0]&&t<=v7TalkSeconds[1]})
  const fits=lengths.filter(bowlClean),from=fits.length?fits:lengths.length?lengths:[v7Contexts[0]]
  c.context=from[Math.floor(y.context*from.length)]
  if(!bowlClean(c.context))parts[8]={muted:true}
  if(!clear.every(q=>q.bass))parts[7]={muted:true}
  return out
}
// Harmonograph: pens on a ratio set, one chord a drawing.
// More like this (like): a pen count within its band and the same ratio set.
function harmonographV7(s:Score,bands:V4Bands,y:V7Draws,like?:PensLike):Score{
  const penBand=like?.pens,nearPens=penBand?v7Pens.filter(([p])=>p>=penBand[0]&&p<=penBand[1]):[]
  const pens=v7Pick(y.pens,nearPens.length?nearPens:v7Pens),low=52+Math.floor(y.register*6)
  const parts:Record<number,PenPart>={0:{sound:bands.arp},1:{sound:bands.high},2:{sound:bands.mid},3:{sound:bands.low==='Soft Pad'?'Singing Bowl':bands.low},
    4:{sound:bands.bass==='Soft Pad'?'Warm Bass':bands.bass}}
  const ratios=like?.ratios&&ratioSets.some(r=>r.name===like.ratios)?like.ratios:v7Pick(y.ratios,v7Ratios)
  const c:Harmonograph={pens,ratios,detune:v7Detunes[Math.floor(y.detune*v7Detunes.length)],
    period:v7Periods[Math.floor(y.period*v7Periods.length)],bass:y.bassPen<.8,low,high:low+31,seed:y.penSeed,parts}
  if(y.strike<.3)c.strike='Turns'
  const symmetry=v7Pick(y.symmetry,v7Symmetry)
  if(symmetry>1)c.symmetry=symmetry
  const fade=v7Fades[Math.floor(y.fade*v7Fades.length)]
  if(fade!=='Long')c.fade=fade
  const {cleanLadder:_c,sweepOrder:_o,melodyShape:_m,pitchLayout:_p,...rest}=s
  const out:Score={...rest,bpm:60,seconds:c.period,chordSpan:1,sound:bands.arp,harmonograph:c}
  // A bed that would sound rough over the bass pen of some chord rests (the pad still holds the chord).
  if(c.bass&&!v7Chords(out,c.period).every(q=>q.bass))c.parts={...parts,5:{muted:true}}
  return out
}
// Discovery v8: a note of its own for every voice. v4 to v7 filled their scenes with waves that
// shared one short ladder, so the same notes came round again in the next wave. In v8 no voice
// repeats another's note under any chord, across the whole scene; only the copies of a Choir do,
// and those start as one note and part on purpose (Copies part). Families:
// One set of voices, low to high (voicesV8):
// - Wave: one run of turns (or every other turn), the fastest lowest, so each sweep after a reunion climbs once.
// - Arms: the same run cut into two to five bands, set out as arms.
// - Two paces: the lower voices run half as fast again as the upper ones.
// - Octaves: two or three bands on one run at 1, 2, 3 or 4 times its speed, each in its own register.
// - Nested: a low wave spaced two or three turns apart, which lines up that many times a cycle, under a close one.
// - Drone: two or three slow low voices on the bass's own polyrhythm, under a wave.
// Two parts that share out one row of notes, the second above the first (pairV8, roundsV8, choirV8):
// - Duet: a low wave and, on another view, a high one at another pace.
// - Canon: three parts run one figure at 3:2:1 or 4:2:1, the lowest fastest, each in its own register.
// - Response: the second starts across the figure and lines up half a cycle later.
// - Halo: a slow phrase of upper notes goes round a small wave.
// - Rounds: two phrases, one inside the other, at two paces, each note drifting a whole lap by the return.
// - Choir and wave: a choir's walk round a small wave.
// And Choir: one phrase of eight to twenty notes, each with two to four copies that part and meet again.
// Conversation and Harmonograph as v7 draws them, over a low wave of their own notes (talkV8).
// Voices take a Chord arpeggio (shape.ts); v8Fit picks how many, and where they sit, from the notes
// themselves: distinct, melody within E2-C7, few pairs that would rub. It reads whole numbers only, so
// every device makes the same choice. The bass conducts as before.
// Motion, Backdrop and Chord swell are part of the draw. Never reorder or edit the tables and draws
// below: they are part of what a v8 number means.
export const v8Families=['Wave','Arms','Two paces','Octaves','Nested','Drone','Duet','Canon','Response','Halo','Rounds','Choir','Choir and wave','Conversation','Harmonograph'] as const
export type V8Family=typeof v8Families[number]
type V8Run=typeof v8Runs[number]
type V8Pair=typeof v8Pairs[number]
const v8Runs=['Wave','Arms','Two paces','Octaves','Nested','Drone'] as const,v8Pairs=['Duet','Canon','Response','Halo'] as const
const v8FamilyWeights:[V8Family,number][]=[['Wave',8],['Arms',9],['Two paces',10],['Octaves',10],['Nested',9],['Drone',13],['Duet',4],['Canon',6],['Response',5],['Halo',6],['Rounds',6],['Choir',11],['Choir and wave',9],['Conversation',17],['Harmonograph',11]]
// Where a key or a progression holds too few clear notes for a family, one of these takes its place: two parts need the fewest.
const v8Instead:V8Family[]=['Canon','Rounds','Response','Halo','Duet']
// Melody voices of one wave, notes of a choir's phrase, and notes in all of a choir as drawn and as asked.
export const v8Voices:[number,number]=[12,26],v8Phrase:[number,number]=[8,20],v8Choir:[number,number]=[24,48]
const v8Views:[Geometry,number][]=[['Orbits',4],['Pendulums',4],['Strings',3],['Cascade',2],['Ripples',2],['Spokes',3],['Lissajous',2],['Plate',1],['Seeds',2],['Orrery',2],['Moiré',1],['Farey',1]]
const v8Seconds=[480,600,720,900,1200],v8Laps=[8,10,12,15,16,18,20,24]
export const v8Paths:[Ensemble['path'],number][]=[['Square',4],['Rectangle',4],['Cross',4],['Circle',3],['Polygon',3],['Star',3],['Petals',3],['Pendulum',2]]
const v8Motions:[NonNullable<Score['motion']>['kind']|undefined,number][]=[['Sway',7],['Turn',6],['Tumble',3],[undefined,4]]
// Echo redraws the whole figure several times, so it is drawn only for one small pattern (absent is Currents).
export const v8Backdrops=(small:boolean):[Score['backdrop'],number][]=>[[undefined,40],['Chord light',32],['Tide',26],['Echo',small?110:0]]
const v8Swells:[Score['chordSwell'],number][]=[['Soft',8],['Deep',3],[undefined,9]]
// v6's instruments and one more a mood, with Grand Piano.
const v8Ensembles:Record<Mood,V4Bands[]>={
  Dawn:[...v6Ensembles.Dawn,{bass:'Warm Bass',low:'Grand Piano',arp:'Grand Piano',mid:'Harp',high:'Celesta'}],
  Night:[...v6Ensembles.Night,{bass:'Warm Bass',low:'Grand Piano',arp:'Grand Piano',mid:'Felt Piano',high:'Glass Bell'}],
  Tide:[...v6Ensembles.Tide,{bass:'Warm Bass',low:'Grand Piano',arp:'Harp',mid:'Grand Piano',high:'Vibraphone'}],
  Glass:[...v6Ensembles.Glass,{bass:'Soft Pad',low:'Grand Piano',arp:'Vibraphone',mid:'Grand Piano',high:'Glass Bell'}],
  Ember:[...v6Ensembles.Ember,{bass:'Warm Bass',low:'Grand Piano',arp:'Grand Piano',mid:'Wood Marimba',high:'Kalimba'}],
  Cathedral:[...v6Ensembles.Cathedral,{bass:'Soft Pad',low:'Grand Piano',arp:'Grand Piano',mid:'Singing Bowl',high:'Celesta'}],
}
// The family a v8 scene was built as, read from its structure.
export function v8Family(s:Score):V8Family|undefined{
  if(s.discoveryVersion!==8)return
  if(s.conversation)return 'Conversation'
  if(s.harmonograph)return 'Harmonograph'
  const other=s.stack?.find(a=>a.content)?.title
  if(s.ensemble)return other==='Rounds'?'Rounds':other?'Choir and wave':'Choir'
  if(other)return v8Pairs.find(f=>f===other)??'Duet'
  const voices=s.layers.slice(0,s.count).filter(l=>l.role!=='Bass'),t=voices.map(l=>l.turns!),n=t.length
  if(new Set(voices.map(l=>l.phase)).size>1)return 'Arms'
  if([2,3].some(G=>{
    const k=n/G,low=Math.min(...t.filter((_,i)=>i%k===0))
    return Number.isInteger(k)&&t.every((m,i)=>{const lead=t[i-i%k]/low;return Number.isInteger(lead)&&m===lead*(low-i%k)})
  }))return 'Octaves'
  if(t.some((m,i)=>i&&m>t[i-1]))return 'Drone'
  const first=t[0]-t[1],last=t[n-2]-t[n-1]
  return first>last?'Nested':t.some((m,i)=>i&&t[i-1]-m>2)?'Two paces':'Wave'
}
// One Bass voice on the chord's root and n melody voices, the fastest first (and so lowest).
export const v8Bass:Layer={degree:0,pan:0,volume:70,phase:0,muted:false,sound:'Warm Bass',role:'Bass',bassNote:'Chord root',bassInterval:12}
export const v8Voice=(turns:number,degree=0):Layer=>({degree,pan:0,volume:50,phase:0,muted:false,sound:'Inherit',turns})
export interface V8Chord {bed:number[];notes:number[]}
// What n voices play under each chord, and the chord's own bass and pad.
export function* v8Heard(s:Score,n:number,octave:number):Generator<V8Chord>{
  const P=s.progression!.length,probe:Score={...s,octave,bpm:60,seconds:60*P,chordSpan:1/P,count:n+1,layers:[{...v8Bass,turns:1},...Array.from({length:n},(_,i)=>v8Voice(n+1-i))]}
  for(let c=0;c<P;c++){
    const beat=60*c+30,chord=chordAt(probe,beat)
    yield {bed:[chord.bass,...chord.pad],notes:probe.layers.map((_,i)=>note(probe,i,0,beat).midi)}
  }
}
const v8Rub=(a:number,b:number)=>{const lo=Math.min(a,b),gap=Math.abs(a-b);return gap===1||gap===13||gap>0&&gap<12&&lo<Math.max(lowIntervalLimits[gap],roughLimits[gap])}
const v8BedRub=(n:number,bed:number[])=>bed.some(b=>Math.abs(n-b)===1||Math.abs(n-b)===13)
// Distinct notes, the bass from E1 and the melody within E2-C7 under every chord; at most 3 % of all pairs rub
// (a whole step below F#3 at one chord in five, never the home chord), and 7 % of notes the pad.
export function v8Clean(chords:Iterable<V8Chord>){
  let pairs=0,rubs=0,near=0,notes=0,bed=0,count=0
  for(const c of chords){
    const n=c.notes
    if(count++===1&&near)return false
    if(new Set(n).size<n.length||n[0]<28||n.slice(1).some(m=>m<40||m>96))return false
    n.forEach((m,i)=>{notes++;if(v8BedRub(m,c.bed))bed++;for(let j=0;j<i;j++){pairs++;if(v8Rub(m,n[j])){rubs++;if(m-n[j]<3&&n[j]<54)near++}}})
  }
  return rubs*32<=pairs&&near*5<=count&&bed*100<=notes*7
}
// The most voices up to wanted (never under least) with clean notes, and their octave.
function v8Fit(s:Score,wanted:number,least:number,fits=(_:number)=>true){
  for(let n=wanted;n>=least;n--)if(fits(n))for(const octave of [2,3])if(v8Clean(v8Heard(s,n,octave)))return {n,octave}
}
// How many times the shared run's speed each band of Octaves goes, low to high.
const v8Speeds=[[1,2],[2,1],[1,3],[1,2,4],[4,2,1],[1,1,2],[2,1,1]]
// Slow voices under a wave: strikes for each of the bass's.
const v8Drones=[[[3,2],[4,3]],[[4,3,2],[5,4,3]]]
type V8Draws={family:number;view:number;second:number;arms:number;mirror:number;step:number;pace:number;rate:number;seconds:number;wanted:number;copies:number;path:number;lead:number;by:number;laps:number;walk:number
  spacing:number;down:number;camera:number;pose:number;chains:number;figure:number;angle:number;dynamics:number;motion:number;amount:number;speed:number;backdrop:number;swell:number;fade:number;chord:number;walked:number;walkKind:number;colour:number;points:number}
// The bass's turns: chord changes near the target length, whole progressions a cycle, each on a strike. Lengthens a cycle that would hurry them.
export function v8Conduct(s:Score,sw:number,target:number){
  const P=s.progression!.length,least=P%sw?P*sw:P
  s.seconds=Math.max(s.seconds!,least*42)
  let E=least
  for(let e=least;s.seconds/e>=42;e+=least)if(Math.abs(s.seconds/e-target)<Math.abs(s.seconds/E-target))E=e
  s.chordSpan=1/E
  return E/sw
}
function v8Paint(turns:number[],phases:number[],bands:V4Bands,degrees?:number[]):Layer[]{
  const n=turns.length,sound=[bands.low,bands.arp,bands.mid,bands.high]
  return turns.map((t,i)=>({...v8Voice(t,degrees?.[i]),phase:phases[i],pan:Math.round(58*Math.sin((i+1)*2.39996))||0,volume:Math.round(58-10*i/Math.max(1,n-1)),sound:sound[Math.min(3,Math.floor(i*4/n))]}))
}
export const v8Pad=(layers:Layer[])=>[...layers,...Array.from({length:Math.max(0,baseVoices-layers.length)},(_,j)=>defaultLayer(layers.length+j))]
// A run of size voices round a mean turn count, the fastest first; every other turn when step is 2 (an odd run).
export function v8Run(size:number,mean:number,step=1){
  let a=Math.max(2,Math.round(mean-step*(size-1)/2))
  if(step===2&&a%2===0)a++
  return Array.from({length:size},(_,i)=>a+step*(size-1-i))
}
// Shorter tails where strikes would pile up.
export function v8Release(s:Score,struck:number[],sw:number){
  while(s.release>2400&&peakStrikes(struck,s.seconds!,sw,s.attack/1000+s.release/1000*v3Release.life)>v3Release.cap)s.release-=200
}
// Strikes two voices share in a cycle.
const v8Common=(a:number,b:number):number=>b?v8Common(b,a%b):a
function voicesV8(family:V8Run,s:Score,bands:V4Bands,x:V8Draws,notes:[number,number],look?:Geometry,rubs=false):Score|undefined{
  const view=look??v6Weighted(x.view,v8Views),sw=v6Swings(view)
  // Voices beside the bass.
  const most=Math.min(v8Voices[1],notes[1]-1),least=Math.max(6,Math.min(most,notes[0]-1)),wanted=Math.max(least,most-Math.floor(x.wanted*Math.min(11,most-least+1)))
  const speeds=v8Speeds[Math.floor(x.arms*v8Speeds.length)],fit=v8Fit(s,wanted,least,family==='Octaves'?n=>n%speeds.length===0:undefined)
  if(!fit)return
  const {n,octave}=fit
  s.octave=octave;s.view=view;s.seconds=v6Weighted(x.seconds,v8Seconds.map(t=>[t,1] as const))
  const conductor=v8Conduct(s,sw,60+x.chord*45),cycle=s.seconds
  // Strikes a second: more voices, a little busier; when few are asked for (an added layer, say) they strike less.
  const rate=(1.5+.5*x.rate+n/50)*Math.min(1,notes[1]/22)
  let turns:number[]=[],phases=Array(n).fill(0)
  const heard=[...v8Heard(s,n,octave)],strikes=(family==='Octaves'?.84:1)*rate*cycle/sw,from=(sum:number,each:number)=>Math.max(2,Math.round((strikes-sum)/each))
  if(family==='Two paces'){
    const low=Math.ceil(n/2),pace=1.5,mean=rate*cycle/sw/(low*pace+n-low),high=v8Run(n-low,mean)
    turns=[...v8Run(low,Math.max(mean*pace,high[0]+3+(low-1)/2)),...high]
  }else if(family==='Octaves'){
    const k=n/speeds.length,all=k*speeds.reduce((a,b)=>a+b,0),N=from(all*(k-1)/2,all)
    turns=speeds.flatMap(m=>Array.from({length:k},(_,j)=>m*(N+k-1-j)))
  }else if(family==='Nested'){
    const low=Math.ceil(n/2),high=n-low,gap=x.step<.5?2:3,N=from(high*(high-1)/2+low*(high-1)+gap*low*(low+1)/2,n)
    turns=[...Array.from({length:low},(_,j)=>N+high-1+gap*(low-j)),...Array.from({length:high},(_,j)=>N+high-1-j)]
  }else if(family==='Drone'){
    const slow=v8Drones[x.mirror<.5?0:1][x.step<.5?0:1].map(m=>m*conductor)
    // They strike with the bass, so each sits a fifth or more over the last, the first an octave over the bass.
    const at=[0]
    for(let i=1;i<=n&&at.length<=slow.length;i++)if(heard.every(c=>c.notes[i]-c.notes[at[at.length-1]]>=(at.length>1?7:12)))at.push(i)
    // Of the nearby runs, the one whose voices least often strike with a drone two or three semitones away.
    const mean=Math.max(slow[0]+n/2,(strikes-slow.reduce((a,b)=>a+b,0))/(n-slow.length))
    const near=(i:number,j:number)=>heard.filter(c=>Math.abs(c.notes[i+1]-c.notes[j+1])<4).length
    let least=Infinity
    for(let shift=0;shift<24;shift++){
      const wave=v8Run(n-slow.length,mean+shift),set=Array.from({length:n},(_,i)=>at.includes(i+1)?slow[at.indexOf(i+1)-1]:wave.shift()!)
      let cost=0
      for(let i=0;i<n;i++)for(let j=0;j<i;j++)cost+=near(i,j)*v8Common(set[i],set[j])
      if(cost<least){least=cost;turns=set}
    }
    if(least>16*heard.length)return
  }else turns=v8Run(n,rate*cycle/sw/n,family==='Wave'&&x.step<.4?2:1)
  // Fast voices that rub the pad are heard often: at most one strike in twenty.
  if(!rubs&&20*heard.reduce((a,c)=>a+turns.reduce((n,t,i)=>n+(v8BedRub(c.notes[i+1],c.bed)?t:0),0),0)>heard.length*turns.reduce((a,b)=>a+b,0))return
  // Voices follow their speed (Rising); bands and drones set their own order.
  if(family==='Octaves'||family==='Drone')delete s.sweepOrder
  if(family==='Arms'){
    const G=Math.min(Math.floor(n/3),2+Math.floor(x.arms*4)),arm=v6Arms(view,G,x.mirror<.5)
    phases=turns.map((_,i)=>Math.round((arm[Math.floor(i*G/n)]%1)*360*1e6)/1e6)
  }
  const dynamics=v6Weighted(x.dynamics,[['Cycle arc',1],['Meetings',1],[undefined,1]] as const)
  s.count=n+1
  s.layers=v8Pad([{...v8Bass,sound:bands.bass,turns:conductor,changesChord:true,...dynamics?{bassDynamics:dynamics}:{}},...v8Paint(turns,phases,bands)])
  // Two points: the strikes, the bass's too, move to both ends of the swing.
  if(sw===2&&x.points<.25){s.trigger='Custom';s.markers=[25,75]}
  else if(view==='Pendulums'&&family==='Wave'&&x.figure<.35){s.trigger='View';s.figure={bell:[20,30,40][Math.floor(x.angle*3)]}}
  if(x.chains<.4)s.chains=true
  v8Release(s,[conductor,...turns],sw)
  return s
}
// A choir's chords: five notes with no semitone between them (a pentatonic set) over the chord's own bass, so every octave
// is alike and a long phrase climbs evenly. The set that holds the most of the chord and of the key wins.
export function v8Chorus(v:Voicing,scalePcs:number[]):Voicing{
  const own=new Set(v.tones.map(p=>pitchClass(v.root+p))),bass=v.bass??v.root
  let best:number[]=[],most=-Infinity
  for(let tonic=0;tonic<12;tonic++){
    const set=[0,2,4,7,9].map(n=>(tonic+n)%12)
    const score=set.reduce((a,p)=>a+(own.has(p)?p===v.root%12?4:3:0)+(scalePcs.includes(p)?1:-3)-(pitchClass(p-bass)===1?6:0),0)
    if(score>most){most=score;best=set}
  }
  return {...v,tones:best.map(p=>4+(p+8)%12-v.root).sort((a,b)=>a-b)}
}
// One row of notes for two parts to share: the steps of every chord that are clear under all of them, wide apart below and
// neighbours above, from E2 up (and clear of a bass voice). Sets the scene's chords. A step is a chord tone, so voices name it by degree.
export function v8Row(s:Score,chords:Voicing[],bass=false){
  const scalePcs=scales[s.scale].map(n=>(s.root+n)%12),sung=chords.map(v=>v8Chorus(v,scalePcs))
  s.voicings=Object.fromEntries(sung.map((v,i)=>[i,v]));s.octave=2;s.harmony=0
  delete s.scaleFollowsChord;delete s.melodyShape;delete s.sweepOrder
  const heard=Array.from(v8Heard(s,1,2)),picks:number[]=[]
  for(let k=0;k<28;k++)if(sung.every((v,c)=>{
    const m=voicedPitch(2,v,k),lo=picks.length?voicedPitch(2,v,picks[picks.length-1]):m-12
    return m>=40&&m<=96&&!v8BedRub(m,heard[c].bed)&&!v8Rub(m,lo)&&(!bass||m-heard[c].notes[0]>=5&&!v8Rub(m,heard[c].notes[0]))
  }))picks.push(k)
  return picks
}
// A part's own copy of the Master volume is never heard: one value, so the listener's volume changes nothing else.
const v8PartVolume={volume:55}
// A line of voices from the row on a view of its own: whole octaves of the row (five steps) move into the transposition.
export function v8Line(s:Score,title:string,row:number[],view:Geometry,turns:number[],bands:V4Bands,at:{x?:number;y?:number;sx:number;sy:number},phase=0):ArtLayer{
  const up=Math.min(2,Math.floor(row[0]/5)),{ensemble:_e,stack:_s,camera:_k,pitchLayout:_l,discoveryOptions:_o,discoveryVersion:_v,trigger:_t,figure:_f,conversation:_c,harmonograph:_h,...plain}=s
  const content:Score={...plain,...v8PartVolume,name:title,view,sound:bands.high,count:row.length,
    layers:v8Pad(v8Paint(turns,turns.map(()=>phase),{...bands,low:bands.mid,arp:bands.mid,mid:bands.high},row.map(k=>k-5*up)))}
  return {...artOrigin,...at,id:1,title,content,transpose:12*up,level:75}
}
// The part of a row a line can name: twelve steps from its lowest whole octave (two at most).
export const v8Reach=(row:number[])=>row.filter(k=>k-5*Math.min(2,Math.floor(row[0]/5))<=11)
const v8Inner=v8Views.filter(([v])=>v!=='Farey'&&v!=='Moiré')
// Behind a second part, a few drops or falling notes leave the stage nearly bare.
const v8Under=v8Inner.filter(([v])=>v!=='Ripples'&&v!=='Cascade')
// Side by side the two figures overlap, so together they fill the stage.
export const v8Beside=[{x:-.34,sx:.8,sy:.8},{x:.34,sx:.8,sy:.8}] as const
function pairV8(family:V8Pair,s:Score,chords:Voicing[],bands:V4Bands,x:V8Draws):Score|undefined{
  const picks=v8Row(s,chords,true),under=picks.filter(k=>k<=11)
  // A canon is three parts of one size; the others are as uneven as the row allows.
  const each=Math.min(under.length,Math.floor(picks.length/3)),low=under.slice(0,family==='Canon'?each:4+Math.floor(x.wanted*4))
  const rest=picks.slice(low.length),high=(family==='Halo'?rest:v8Reach(rest)).slice(0,family==='Canon'?each:9+Math.floor(x.copies*5)),third=family==='Canon'?v8Reach(rest.slice(each)).slice(0,each):[]
  if(low.length<4||low.length+high.length+third.length<11||family==='Canon'&&third.length<each)return
  const views=family==='Response'?v8Inner.filter(([v])=>v8Round.includes(v)):v8Under
  const view=v6Weighted(x.view,views),sw=v6Swings(view),others=views.filter(([v])=>v!==view&&(family!=='Canon'||v6Swings(v)===sw)),other=v6Weighted(x.second,others),sw2=v6Swings(other)
  s.view=view;s.seconds=v6Weighted(x.seconds,v8Seconds.map(t=>[t,1] as const))
  const conductor=v8Conduct(s,sw,60+x.chord*45),cycle=s.seconds,rate=.85+.25*x.rate,k=low.length
  // The parts of a canon go at three paces, the lowest first.
  const lead=x.pace<.5?[3,2]:[4,2]
  let turns=v8Run(k,rate*cycle/sw/k),upper=v8Run(high.length,rate*cycle/sw2/high.length*(x.pace<.5?1.2:.8))
  if(family==='Canon'){
    upper=v8Run(k,1.8*rate*cycle/sw/(lead[0]+lead[1]+1)/k)
    turns=upper.map(t=>lead[0]*t)
  // An odd run half a turn away meets its own line half a cycle later.
  }else if(family==='Response')upper=v8Run(high.length,rate*cycle/sw2/high.length,2)
  const dynamics=v6Weighted(x.dynamics,[['Cycle arc',1],['Meetings',1],[undefined,1]] as const)
  s.count=k+1
  s.layers=v8Pad([{...v8Bass,sound:bands.bass,turns:conductor,changesChord:true,...dynamics?{bassDynamics:dynamics}:{}},...v8Paint(turns,turns.map(()=>0),bands,low)])
  if(x.chains<.4)s.chains=true
  if(family==='Halo'){
    // Laps that go whole into the cycle, enough for each note to drift a lap on the next.
    const fits=[40,50,80].filter(l=>cycle%l===0&&cycle/l>=12),laps=fits[Math.floor(x.lead*fits.length)]
    if(!laps)return
    s.stack=[{...artOrigin,sx:.6,sy:.6},v8Orbit(s,'Halo',high.slice(0,laps/4+1),{lap:cycle/laps,laps,path:v6Weighted(x.path,v8Paths),sides:[3,5,6,8][Math.floor(x.second*4)],sound:bands.high},{sx:1,sy:1})]
  }else{
    const [here,there]=family==='Response'&&x.mirror<.5?[{y:-.22,sx:.84,sy:.84},{y:.22,sx:.84,sy:.84}] as const:x.mirror<.5?v8Beside:[{},{sx:.7,sy:.7}] as const
    s.stack=[{...artOrigin,...here},v8Line(s,family,high,other,family==='Canon'?upper.map(t=>lead[1]*t):upper,bands,there,family==='Response'?180:0)]
    if(third.length)s.stack=[{...artOrigin},{...s.stack[1],x:0,sx:.68,sy:.68},{...v8Line(s,'Second answer',third,view,upper,bands,{sx:.4,sy:.4}),id:2}]
  }
  v8Release(s,[conductor,...turns,...family==='Halo'?[]:upper.map(t=>Math.round(t*sw2/sw))],sw)
  return s
}
const v8Round:Geometry[]=['Orbits','Spokes','Seeds','Orrery','Ripples']
interface V8Lap {lap:number;laps:number;path:Ensemble['path'];sides:number;sound:Instrument;down?:boolean}
// One phrase of the row's notes, a note to a place, the first a lap further on than the next by the return.
export function v8Path(row:number[],o:V8Lap):Ensemble{
  const n=row.length,motif=row.map(k=>k+1)
  if(o.down)motif.reverse()
  return {...ensembleDefaults,notes:n,groups:1,copies:1,lap:o.lap,drift:0,noteDrift:(n-1)*10000/o.laps,path:o.path,sides:o.path==='Star'?Math.max(5,o.sides):o.sides,motion:'Forward',twist:0,depth:55,order:'Custom',motif,
    clock:'Timer',interval:o.lap*Math.ceil(42/o.lap),group:1,copy:1,slot:n,texture:'Resonate',strikeLine:'Straight',spacing:100,groupLayers:{0:{sound:o.sound,volume:62}}}
}
export function v8Orbit(s:Score,title:string,row:number[],o:V8Lap,at:{sx:number;sy:number}):ArtLayer{
  const {ensemble:_e,stack:_s,camera:_k,pitchLayout:_l,discoveryOptions:_o,discoveryVersion:_v,trigger:_t,figure:_f,markers:_m,...plain}=s
  return {...artOrigin,...at,id:1,title,content:{...plain,...v8PartVolume,name:title,view:'Orbits',sound:o.sound,ensemble:v8Path(row,o)},level:80}
}
// Laps in one return for the inner and the outer phrase, and the seconds both laps are multiples of.
export const v8Laps2=[[50,40,4,5],[80,50,5,8],[80,40,1,2],[100,80,4,5]] as const
// Two phrases, the low one inside: share out the row and the laps so both come home together.
export function v8Rounds(s:Score,row:number[],inner:number,outer:number,o:{pair:number;lap:number;paths:[Ensemble['path'],Ensemble['path']];sides:number;sounds:[Instrument,Instrument];down:boolean;chord:number}):Score|undefined{
  // Each note drifts a lap on the next, at most a quarter as many as there are laps.
  const [a,b,u,v]=v8Laps2[Math.floor(o.pair*v8Laps2.length)],low=row.slice(0,Math.min(inner,a/4+1)),high=row.slice(low.length).slice(0,Math.min(outer,b/4+1))
  if(low.length<6||high.length<6)return
  const unit=Math.max(1,Math.round(o.lap/u)),part=(laps:number,m:number,j:0|1)=>({lap:unit*m,laps,path:o.paths[j],sides:o.sides,sound:o.sounds[j],down:o.down})
  const main=v8Path(low,part(a,u,0))
  s.ensemble={...main,interval:main.lap*Math.max(Math.ceil(42/main.lap),Math.round(o.chord/main.lap))}
  s.bpm=60;s.seconds=main.lap*a;s.view='Orbits'
  s.stack=[{...artOrigin,sx:.56,sy:.56},v8Orbit(s,'Rounds',high,part(b,v,1),{sx:1,sy:1})]
  return s
}
function roundsV8(s:Score,chords:Voicing[],bands:V4Bands,x:V8Draws):Score|undefined{
  const row=v8Row(s,chords),inner=Math.min(6+Math.floor(x.wanted*4),row.length-6),path=v6Weighted(x.path,v8Paths)
  const out=v8Rounds(s,row,inner,8+Math.floor(x.copies*5),{pair:x.laps,lap:9+5*x.rate,paths:[path,v6Weighted(x.view,v8Paths.filter(([p])=>p!==path))],sides:[3,5,6,8][Math.floor(x.second*4)],sounds:[bands.arp,bands.high],down:x.down<.25,chord:50+x.chord*30})
  if(out&&x.chains<.6)out.chains=out.stack![1].content!.chains=true
  return out
}
// A Conversation or a Harmonograph sings above middle C, over a low wave on the row's notes below it; a high wave
// joins a Conversation, whose figure is small, and pens that come to fewer than twelve notes.
function talkV8(s:Score,chords:Voicing[],make:(s:Score)=>Score,bands:V4Bands,x:V8Draws,alone=false):Score|undefined{
  const row=v8Row(s,chords),sung=chords.map((_,c)=>s.voicings![c]),at=(k:number)=>sung.map(v=>voicedPitch(2,v,k))
  const out=make(s),c=out.conversation??out.harmonograph!
  const low=62,top=out.conversation?84:out.harmonograph!.pens===1?76:81
  const under=v8Reach(row.filter(k=>Math.max(...at(k))<low)).slice(0,9),over=v8Reach(row.filter(k=>Math.min(...at(k))>top)).slice(0,8)
  const own=out.conversation?out.conversation.rings.length:2*out.harmonograph!.pens
  const lines=(out.conversation||own+under.length<12?[under,over]:[under]).filter(l=>l.length>3)
  // Asked for by kind (More like this), it comes as v7 draws it where no wave fits.
  if(!lines.length||own+lines.flat().length<12)return alone?out:undefined
  // The wave stands in for the bed and the struck root; the sustained bass still holds the root.
  if(out.conversation)c.parts={...c.parts,6:{muted:true},7:{muted:true}}
  else{c.parts={...c.parts,5:{muted:true}};out.harmonograph!.bass=false}
  c.low=low;c.high=top
  const period=out.seconds!,seconds=period*Math.ceil(600/period),views=v8Inner.filter(([v])=>out.conversation?v8Round.indexOf(v)>=0&&v8Round.indexOf(v)<3:v8Round.includes(v))
  if(out.conversation)out.chains=true
  out.stack=[{...artOrigin,...out.conversation?{sx:1.3,sy:1.3}:{}},...lines.map((line,j)=>{
    const view=v6Weighted(j?x.second:x.view,views),a=v8Line(out,line===over?'High wave':'Low wave',line,view,v8Run(line.length,(out.conversation?.4+.15*x.rate:.25+.1*x.rate)*seconds/line.length),{...bands,mid:j?bands.high:bands.low,high:j?bands.high:bands.arp},out.conversation?{sx:j?.72:1.05,sy:j?.72:1.05}:{sx:j?.45:1,sy:j?.45:1})
    a.content!.seconds=seconds
    return {...a,id:j+1,level:j?60:75}
  })]
  return out
}
function choirV8(s:Score,chords:Voicing[],bands:V4Bands,x:V8Draws,notes:[number,number],wave:boolean):Score|undefined{
  const row=v8Row(s,chords),picks=wave?row.slice(0,Math.min(9,row.length-6)):row,least=wave?5:Math.min(v8Phrase[0],Math.floor(notes[1]/2))
  if(picks.length<least)return
  // Copies and phrase: the pair nearest the notes wanted.
  const [lo,hi]=notes,want=lo+Math.floor(x.wanted*(hi-lo+1)),drawn=2+Math.floor(x.copies*3)
  let n=0,copies=0,cost=Infinity
  for(const C of [2,3,4])for(let k=least;k<=Math.min(v8Phrase[1],picks.length);k++){
    const total=k*C,c=(total<lo||total>hi?100:0)+Math.abs(total-want)+4*Math.abs(C-drawn)+(k<10?2:0)
    if(c<cost){cost=c;n=k;copies=C}
  }
  if(!n||cost>=100&&!wave)return
  const down=x.down<.25,motif=picks.slice(0,n).map(k=>k+1)
  if(down)motif.reverse()
  // Walking: every note at one pace. Otherwise each note makes a turn less than the one before it between reunions.
  const laps=v8Laps[Math.floor(x.laps*v8Laps.length)],walking=x.walk<.45,lead=walking?0:Math.min(25000,Math.round((n-1)/laps*10000)),mean=1+lead/20000
  const lap=Math.max(24,Math.min(75,Math.round(n*copies*mean/(1.3+.7*x.rate)/Math.min(1,(hi+8)/32))))
  const path=v6Weighted(x.path,v8Paths),chordLaps=Math.max(1,Math.round((50+x.chord*30)/lap))
  s.ensemble={...ensembleDefaults,notes:n,groups:1,copies,lap,drift:0,noteDrift:lead,path,sides:path==='Star'?[5,6,7,8][Math.floor(x.second*4)]:[3,5,6,8][Math.floor(x.second*4)],
    motion:'Forward',twist:0,depth:55,order:'Custom',motif,clock:'Timer',interval:lap*Math.max(chordLaps,Math.ceil(42/lap)),group:1,copy:1,slot:n,texture:'Resonate',strikeLine:'Straight',spacing:walking?100:[30,50,75,100][Math.floor(x.spacing*4)],
    parting:{lead:walking?'Evenly':(['Evenly','Low notes first','High notes first'] as const)[Math.floor(x.lead*3)],by:1+Math.floor(x.by*2),laps},
    groupLayers:{0:{sound:bands.arp,volume:62}}}
  s.bpm=60;s.seconds=lap*laps;s.view='Orbits'
  if(down)s.pitchLayout='High inside'
  if(x.camera<.5&&!wave)s.camera={...v6Poses[Math.floor(x.pose*v6Poses.length)]}
  if(x.chains<.6)s.chains=true
  if(!wave){s.overlay=bands.high===bands.arp?bands.mid:bands.high;s.blend=18+Math.floor(x.angle*16);return s}
  // The wave inside takes the row's next notes up.
  const high=v8Reach(row.slice(n)).slice(0,6+Math.floor(x.arms*5))
  if(high.length<6)return
  const view=v6Weighted(x.view,v8Inner),sw=v6Swings(view)
  s.stack=[{...artOrigin},v8Line(s,'Wave',high,view,v8Run(high.length,.9*s.seconds/sw/high.length),bands,{sx:.5,sy:.5})]
  return s
}
// Voices, or notes and copies, of every layer.
const partsOf=(s:Score)=>(s.ensemble?population(s.ensemble):s.count)+(s.stack?.reduce((n,a)=>n+(a.content?.ensemble?population(a.content.ensemble):a.content?.count??0),0)??0)
// How it moves, what is behind it, and a swell on slow chords.
export function dressV8(s:Score,x:Pick<V8Draws,'motion'|'amount'|'speed'|'backdrop'|'swell'|'fade'>):Score{
  // Six lines or more, pens by symmetry, stay flat: turning them redraws every line on every frame.
  const lines=(s.harmonograph?.pens??0)*(s.harmonograph?.symmetry??1),kind=lines<6?v6Weighted(x.motion,v8Motions):undefined,size=partsOf(s)
  if(kind)s.motion={kind,amount:40+Math.floor(x.amount*21),speed:30+Math.floor(x.speed*16)}
  const backdrop=v6Weighted(x.backdrop,v8Backdrops(!!s.ensemble&&!s.stack&&size<=32))
  if(backdrop)s.backdrop=backdrop
  const swell=v6Weighted(x.swell,v8Swells)
  if(swell){s.chordSwell=swell;s.swellFade=x.fade<.5?8:14}
  return s
}
export function discoveryV8(seed:number,volume:number,request?:DiscoveryRequest):Score{
  const s=composeV8(seed,volume,request),o=s.discoveryOptions
  if(!o?.sound&&!o?.look)return s
  const looked=o.look?applyLook(s,o.look):s
  return o.sound?applySound(looked,o.sound):looked
}
function composeV8(seed:number,volume:number,request?:DiscoveryRequest):Score{
  if(!Number.isInteger(seed)||seed<0||seed>99999)throw Error('Use a whole number from 0 to 99999.')
  const {keepRhythmFrom,...rest}=request??{}
  const kept=keepRhythmFrom?structureOf(keepRhythmFrom):rest.rhythm,asked=rest.notes
  const options:DiscoveryOptions={...rest,...(kept?{rhythm:kept}:{})}
  const r=generator(seed,0x8e19f4b3)
  const pool=options.mood?progressionBank.filter(p=>p.mood===options.mood):progressionBank,first=Math.floor(r.next()*pool.length)
  const drawnRoot=r.int(0,11),drawn=options.key??drawnRoot
  // Every draw, in this order, whether or not it is used.
  const d=()=>r.next(),x:V8Draws={family:d(),view:d(),second:d(),arms:d(),mirror:d(),step:d(),pace:d(),rate:d(),seconds:d(),wanted:d(),copies:d(),path:d(),lead:d(),by:d(),laps:d(),walk:d(),
    spacing:d(),down:d(),camera:d(),pose:d(),chains:d(),figure:d(),angle:d(),dynamics:d(),motion:d(),amount:d(),speed:d(),backdrop:d(),swell:d(),fade:d(),chord:d(),walked:d(),walkKind:d(),colour:d(),points:d()}
  const y:V7Draws={walk:d(),walkKind:d(),colour:d(),lead:d(),dynamics:d(),start:d(),points:d(),rings:d(),ringCount:d(),agree:d(),context:d(),canons:d(),spiral:d(),phrase:d(),register:d(),temperature:r.int(20,70),talkSeed:r.int(1,99999),
    pens:d(),ratios:d(),detune:d(),period:d(),strike:d(),bassPen:d(),symmetry:d(),fade:d(),penSeed:r.int(1,99999)}
  const bandDraw=d(),paletteDraw=d(),bedSeed=r.int(0,1e9)
  // Kits, a notes range, an arrangement: voices or patterns only.
  const own=!asked&&!options.sound&&!options.look&&!kept,plain=own&&!options.arrangement
  const run=(f:V8Family):f is V8Run=>v8Runs.some(r=>r===f)
  const holds=(f:V8Family)=>f==='Conversation'||f==='Harmonograph'?plain:options.arrangement==='Patterns'?f==='Choir'||f==='Rounds'&&!asked:
    run(f)?!asked||asked[0]<=v8Voices[1]+1:
    options.arrangement==='Voices'?own&&(f==='Duet'||f==='Canon'||f==='Response'):(plain||f==='Choir')&&(!asked||asked[1]>=6)
  // In two parts a range of notes is met by luck, so they only stand in, when they land in it; never for an added layer (8 to 14).
  const ranged=(f:V8Family)=>!!asked&&asked[0]>=v8Voices[0]&&!options.sound&&!options.look&&!kept&&v8Instead.includes(f)&&(options.arrangement==='Patterns'?f==='Rounds':options.arrangement!=='Voices'||f!=='Rounds'&&f!=='Halo')
  const allowed=v8FamilyWeights.filter(([f])=>holds(f))
  const family=options.conversation?'Conversation':options.harmonograph?'Harmonograph':allowed.length?v6Weighted(x.family,allowed):'Wave'
  // A progression that cannot give the voices their own notes gives way to the next of its mood, and after ten (three for two parts) to another family.
  const turn=Math.floor(x.second*v8Instead.length),asks=!!(options.conversation||options.harmonograph),order:V8Family[]=[family,...asks?[]:[...v8Instead.slice(turn),...v8Instead.slice(0,turn),'Wave' as const,'Choir' as const].filter(f=>f!==family&&(holds(f)||ranged(f)))]
  // Asked for one mood, or for voices alone, all of that can fail: then other keys, if the key is free, and last a little rub with the pad.
  const keysToo=run(family)&&!kept&&!(asked&&asked[0]>v8Voices[0]+1)?[...options.key===undefined?Array.from({length:11},(_,i)=>i+1):[],0]:[],plan=[...order.map(f=>[f,drawn,false] as const),...asks?[[family,drawn,true] as const]:[],...keysToo.map(k=>['Wave' as V8Family,(drawn+k)%12,!k] as const)]
  for(const [f,root,last] of plan)for(let q=0;q<(f===order[order.length-1]&&(root===drawn||last)?pool.length:run(f)?10:3);q++){
    const entry=pool[(first+q)%pool.length],mood=entry.mood,style=styles[mood],space=v7Space[mood]
    const ensembles=v8Ensembles[mood],colours=v6Palettes[mood],bands=ensembles[Math.floor(bandDraw*ensembles.length)]
    const make=(walk:boolean)=>{
      const g=generator(bedSeed,0x51c3)
      const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),discoveryVersion:8,seed,volume,root,scale:entry.mode,sound:bands.arp,view:'Orbits',palette:colours[Math.floor(paletteDraw*colours.length)],
        ...calmBed(g,style,entry.chromatic),
        chorus:g.int(...space.chorus),chorusRate:g.int(...space.rate)/100,reflections:g.int(...space.reflections),roomSize:g.int(...space.room),shimmer:g.int(...space.shimmer),
        melodyShape:'Chord arpeggio',pitchLayout:'Low inside',sweepOrder:'Rising'}
      if(Object.keys(options).length)s.discoveryOptions=options
      if(!walk)return {s,chords:settleHarmony(s,entry,root)}
      const kind=v7Kinds[x.walkKind<.5?0:1],w=applyWalk(s,kind,v7Colours[Math.floor(x.colour*v7Colours.length)],undefined,seed)
      s.progression=w.progression;s.voicings=w.voicings;s.name+=' · '+kind+' walk';s.scaleFollowsChord=true
      return {s,chords:Object.values(w.voicings!)}
    }
    const walk=x.walked<.16&&!kept
    if(kept){const out=keptV8(make(false).s,kept,bands);if(out)return dressV8(out,x);continue}
    for(const w of walk&&run(f)?[true,false]:[false]){
      const {s,chords}=make(w)
      const out=run(f)?voicesV8(f,s,bands,x,asked??[v8Voices[0]+1,v8Voices[1]+1],options.look?.view,last):f==='Choir'||f==='Choir and wave'?choirV8(s,chords,bands,x,asked??v8Choir,f!=='Choir'):
        f==='Rounds'?roundsV8(s,chords,bands,x):f==='Conversation'?talkV8(s,chords,s=>conversationV7(s,bands,y,options.conversation),bands,x,last):f==='Harmonograph'?talkV8(s,chords,s=>harmonographV7(s,bands,y,options.harmonograph),bands,x,last):pairV8(f,s,chords,bands,x)
      if(out&&asked&&ranged(f)&&(partsOf(out)<asked[0]||partsOf(out)>asked[1]))continue
      if(out?.ensemble&&options.look)out.view=options.look.view
      if(out)return dressV8(out,x)
    }
  }
  // Voices that asked for a few more notes than can all differ get as many as can; past that, v5 to v7's copies of a wave.
  if(!kept&&asked&&asked[0]>v8Voices[0]+1&&asked[0]<=v8Voices[1]+1)return {...composeV8(seed,volume,{...options,notes:[v8Voices[0]+1,asked[1]]}),discoveryOptions:options}
  return {...composeV5(seed,volume,request),discoveryVersion:8}
}
// Keep rhythm: the other scene's turns and starting angles, its slowest voice the bass, each voice a note of its own.
function keptV8(s:Score,kept:DiscoveryRhythm,bands:V4Bands):Score|undefined{
  const voices=kept.turns.map((t,i)=>({t,phase:kept.phases?.[i]??0})).sort((a,b)=>b.t-a.t),low=voices.pop(),n=voices.length
  if(!low||n<1||n>v8Voices[1])return
  const fit=v8Fit(s,n,n)
  if(!fit)return
  s.octave=fit.octave;s.view=kept.view;s.bpm=kept.bpm;s.seconds=kept.seconds;s.count=n+1
  const P=s.progression!.length,E=Math.max(1,Math.floor(kept.seconds/60))
  s.chordSpan=Math.max(1/64,1/(E>=P?E-E%P:E))
  s.layers=v8Pad([{...v8Bass,sound:bands.bass,turns:low.t,phase:low.phase},...v8Paint(voices.map(v=>v.t),voices.map(v=>v.phase),bands)])
  v8Release(s,kept.turns,v6Swings(s.view))
  return s
}
export const discoveryVersions=[8,7,6,5,4,3,2,1] as const
export type DiscoveryVersion=typeof discoveryVersions[number]
export function recallDiscovery(seed:number,volume:number,version:DiscoveryVersion=8,options?:DiscoveryOptions):Score{
  return version===1?discovery(seed,volume):version===2?discoveryV2(seed,volume):version===3?discoveryV3(seed,volume,options):version===4?discoveryV4(seed,volume,options):version===5?discoveryV5(seed,volume,options):version===6?discoveryV6(seed,volume,options):version===7?discoveryV7(seed,volume,options):discoveryV8(seed,volume,options)
}
export function surprise(volume:number):Score{
  return discoveryV8(Math.floor(Math.random()*100000),volume)
}
