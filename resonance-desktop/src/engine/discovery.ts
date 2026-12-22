// Discovery v2 and v3: curated harmony, intentional rhythm and register.
// A pure function of (seed, volume). Never reorder or edit the tables below:
// every entry, weight and draw order is part of what a discovery number means.
// Add new material only in a new generator version.
import {ensembleDefaults,population,type Ensemble} from './ensemble.ts'
import {discovery,keys,makeScore,defaultLayer,withVoices,maxVoices,baseVoices,lowIntervalLimits,roughLimits,randomAt,voicedPitch,ladderRungs,ladderTones,groupRungs,ladderCeiling,chordAt,scales,type LadderGroup,type Geometry,type Instrument,type Layer,type Score,type Step,type Voicing,bassPatches} from './score.ts'
import {parseProgression} from './chords.ts'
import {applyProgression} from './progression.ts'
import {applyLook,applySound,type LookKit,type SoundKit} from './kits.ts'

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
}
export type DiscoveryRequest=DiscoveryOptions&{keepRhythmFrom?:Score}
export function rhythmOf(s:Score):DiscoveryRhythm|undefined{
  if(s.ensemble||!s.seconds)return undefined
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
  const [lo,hi]=entry.chromatic?[40,50]:style.resonance
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:3,seed,volume,root,scale,sound:bands.middle,view,palette:r.pick(v3Palettes[entry.mood]),
    octave:3,bpm:r.pick([20,24,30,36]),slowdown:1,chaos:0,harmony:100,mode:'Fixed',
    bassSound:r.pick(style.bass),bassOctave:-1,
    resonance:r.int(lo,hi),air:r.int(...style.air),
    bass:r.int(52,72),pad:r.int(30,48),
    attack:r.int(20,120),release:r.int(5200,9000),
    space:r.int(62,84),delay:r.int(12,26),echoTime:r.int(5,9)*100,feedback:r.int(26,42),tone:r.int(22,40)*100,
    ambienceLevel:r.int(48,68),effectsLevel:r.int(55,72),
    stars:r.int(8,24),links:r.int(20,45),glow:r.int(36,56),trail:r.int(40,70),ellipse:0,
    currentDepth:r.int(28,58),currentPeriod:r.int(30,64)}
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
  const [lo,hi]=entry.chromatic?[40,50]:style.resonance
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:4,seed,volume,root,scale,sound:bands.arp,view,palette:r.pick(v3Palettes[entry.mood]),
    octave:3,bpm:r.pick([20,24,30,36]),slowdown:1,chaos:0,harmony:100,mode:'Fixed',
    bassSound:r.pick(style.bass),bassOctave:-1,
    resonance:r.int(lo,hi),air:r.int(...style.air),
    bass:r.int(52,72),pad:r.int(30,48),
    attack:r.int(20,120),release:r.int(5200,9000),
    space:r.int(62,84),delay:r.int(12,26),echoTime:r.int(5,9)*100,feedback:r.int(26,42),tone:r.int(22,40)*100,
    ambienceLevel:r.int(48,68),effectsLevel:r.int(55,72),
    stars:r.int(8,24),links:r.int(20,45),glow:r.int(36,56),trail:r.int(40,70),ellipse:0,
    currentDepth:r.int(28,58),currentPeriod:r.int(30,64),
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
  const basses=sizes[0]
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
  if(!r||s.discoveryVersion!==5||!s.ladderGroups?.length)return r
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
  const [lo,hi]=entry.chromatic?[40,50]:style.resonance
  const s:Score={...makeScore('Discovery '+seed+' · '+entry.name),
    discoveryVersion:5,seed,volume,root,scale,sound:bands.arp,view,palette:r.pick(v3Palettes[entry.mood]),
    octave:3,bpm:r.pick([20,24,30,36]),slowdown:1,chaos:0,harmony:100,mode:'Fixed',
    bassSound:r.pick(style.bass),bassOctave:-1,
    resonance:r.int(lo,hi),air:r.int(...style.air),
    bass:r.int(52,72),pad:r.int(30,48),
    attack:r.int(20,120),release:r.int(5200,9000),
    space:r.int(62,84),delay:r.int(12,26),echoTime:r.int(5,9)*100,feedback:r.int(26,42),tone:r.int(22,40)*100,
    ambienceLevel:r.int(48,68),effectsLevel:r.int(55,72),
    stars:r.int(8,24),links:r.int(20,45),glow:r.int(36,56),trail:r.int(40,70),ellipse:0,
    currentDepth:r.int(28,58),currentPeriod:r.int(30,64),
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
export const discoveryVersions=[5,4,3,2,1] as const
export type DiscoveryVersion=typeof discoveryVersions[number]
export function recallDiscovery(seed:number,volume:number,version:DiscoveryVersion=5,options?:DiscoveryOptions):Score{
  return version===1?discovery(seed,volume):version===2?discoveryV2(seed,volume):version===3?discoveryV3(seed,volume,options):version===4?discoveryV4(seed,volume,options):discoveryV5(seed,volume,options)
}
export function surprise(volume:number):Score{
  return discoveryV5(Math.floor(Math.random()*100000),volume)
}
