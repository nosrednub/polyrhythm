import type {Instrument,Voicing} from './score.ts'
import {silentNightGround,greensleevesGround} from './carols.ts'

// Pieces (docs/plans/pieces.md): a scene kind of its own, like Conversation and
// Harmonograph, for slow, intentional piano music. Three paths:
// - Variations: a repeating ground (a bass and its chords) is the fixed pulse, and
//   up to four voices improvise calm variations over it, one chord tone each per
//   chord, at whole-number counts per ground, so every voice meets the others
//   again at the ground's downbeat.
// - Play: a piece's notes as written (a built-in, or a MIDI file the user opens).
// - Perform: the notes a MIDI keyboard plays drive the stage; the ground can play
//   under them or stay silent.
// This module is data only: the note-score format, the built-in works and the
// scene settings. No imports but types, so score.ts can build presets from it at
// load (the portable player concatenates it before score.ts).

// ---------------------------------------------------------------- note score, version 1
// One pass of a piece. Beats are the score's own (a quarter note is a beat in 4/4);
// tempo is a map of [beat, BPM], baked into steady beats when played (pieceBaked).
// Each note is [beat, length in beats, MIDI note, velocity 1–127, part], part 0 the
// bass, 1 the inner voices, 2 the melody. Each chord is the harmony from its beat on:
// a Voicing (score.ts), tones in semitones over the root as the chord bed plays them.
export type PieceNote=[number,number,number,number,number]
export interface PieceChord {b:number;root:number;tones:number[];label:string;bass?:number}
export interface PieceScore {
  v:1;title:string
  // Who it is after and how faithful it is: 'as written' only for notes checked
  // against a public-domain source; 'after' for anything recalled, generated or reworked.
  after:string;fidelity:'after'|'as written'|'your file'
  meter:[number,number];tempo:[number,number][];length:number
  notes:PieceNote[];chords?:PieceChord[]
  // The sustain pedal as the file has it (controller 64): [down, up] in beats. Notes then last as long as their
  // keys were held, and the pedal keeps them ringing (pieces.ts).
  pedal?:[number,number][]
  // The key of its first key signature, when the file names one.
  key?:{root:number;scale:'Major'|'Minor'}
}
// Caps for an imported file kept in a scene (links are untrusted): notes, beats and tempo changes.
export const pieceNoteCap=20000,pieceBeatCap=20000,pieceTempoCap=512

// ---------------------------------------------------------------- the scene's settings
export const pieceViews=['Score wheel','Ground clock','Timeline','Plate','Seeds','Lake','Snowfall'] as const
// The sustain pedal: lifted and pressed again just after each change of harmony, or as the file has it.
export const piecePedals=['Off','Harmony','Played'] as const
// Variation rhythms: strikes every two bars for voices 1 to 4, the lowest voice fastest.
// Whole numbers, so every voice meets the others again at each ground's downbeat.
export const pieceRhythms:{name:string;per:number[]}[]=[
  {name:'Gentle',per:[4,3,2,1]},{name:'Three against four',per:[3,4,6,2]},
  {name:'Fives',per:[5,4,3,2]},{name:'Long notes',per:[2,3,1,4]}]
export const pieceRegisters:[string,number,number][]=[['Middle · D4 to D6',62,86],['High · G4 to A6',67,93],['Low · G3 to G5',55,79],['Wide · D4 to A6',62,93]]
export interface PiecePart {sound?:Instrument|'Inherit';volume?:number;pan?:number;muted?:boolean}
// Parts, by lane: the bass, the inner voices and the melody of the piece, then the variation voices.
export const pieceParts=['Bass','Inner','Melody','Voice 1','Voice 2','Voice 3','Voice 4'] as const
export const pieceLanes=7,pieceVoiceLane=3,maxPieceVoices=4
export const piecePartDefaults:Required<PiecePart>[]=[
  {sound:'Felt Piano',volume:64,pan:-14,muted:false},
  {sound:'Felt Piano',volume:50,pan:6,muted:false},
  {sound:'Felt Piano',volume:58,pan:12,muted:false},
  {sound:'Glass Bell',volume:44,pan:-34,muted:false},
  {sound:'Celesta',volume:42,pan:30,muted:false},
  {sound:'Harp',volume:42,pan:-18,muted:false},
  {sound:'Vibraphone',volume:38,pan:44,muted:false}
]
export interface Piece {
  // A built-in work's id (pieceWorks), or 'file' for the score kept in file.
  work:string
  // Absent: Variations.
  path?:'Play'|'Perform'
  // Variation voices over the ground (0–4), their rhythm, register and seed.
  voices:number;rhythm:string;low:number;high:number;seed:number
  // Perform: the ground plays under your playing (absent) or rests; your keys sound here (absent) or only in another app.
  accompany?:false;hands?:'Silent'
  // Name held chords on the stage: absent, on in Perform only.
  chordNames?:boolean
  // Drawing only: the view (absent Score wheel) and the turns of rings shown (absent 6).
  view?:typeof pieceViews[number];rings?:number
  // An imported MIDI file (smf.ts), with its name.
  file?:PieceScore;fileName?:string
  parts?:Record<number,PiecePart>;soloPart?:number
  // Absent: Played when the score brings its own pedal, else Off.
  pedal?:typeof piecePedals[number]
  // Phrases swell and ease at their cadences (pieces.ts); absent, steady.
  phrasing?:'Breathing'
  // How the variations grow from round to round (pieces.ts pieceArc); absent, voices come and go by turns.
  rounds?:'Grow and return'
}
export const pieceNames=(p:Piece)=>p.chordNames??p.path==='Perform'
// What a new piece starts with. A scene saved without these fields keeps the sound and look it had (piecePartDefaults, Score wheel, no pedal).
export const pieceDefaults:Piece={work:'ground-g-minor',voices:3,rhythm:'Gentle',low:62,high:86,seed:1,view:'Lake',pedal:'Harmony',phrasing:'Breathing',
  parts:Object.fromEntries(pieceParts.map((_,i)=>[i,{sound:'Grand Piano'}]))}

// ---------------------------------------------------------------- built-in works
// Chord progressions and figures are not copyrightable, and every composer here
// died long ago. Nothing below is copied from an edition or a MIDI file: each work
// is the harmony as commonly taught, labelled 'after', and docs/plans/pieces.md
// lists exactly what is encoded and what needs checking against a public-domain
// source before it can be called 'as written'.
export interface PieceWork {id:string;title:string;after:string;note:string;key:number;scale:string;bpm:number;path:'Variations'|'Play';score:()=>PieceScore;phrases?:number[];season?:'Christmas'}
// season: New scene draws a seasonal work only when it is asked for.
// phrases: the bar each phrase starts at, for Phrasing; absent, every four bars.
// A chord over its bass from the actual notes: the bed plays the upper notes (pad
// = 48 + root + tone), the bass is the lowest note's pitch class when it is not the root.
function chordOf(b:number,root:number,label:string,midis:number[]):PieceChord{
  const [low,...upper]=midis,tones=upper.map(m=>m-48-root)
  return low%12===root%12?{b,root,tones,label}:{b,root,tones,label,bass:low%12}
}
// Ground in G minor, after the ground of Handel's Passacaglia (Suite in G minor,
// HWV 432; Halvorsen's duo is built on it): the descending-fifths progression
// G minor, C minor, F, B♭, E♭, C minor, D, slowed to a chord a bar, the dominant
// held a second bar as D7 so each statement returns to G minor on its downbeat.
// The left hand: the root on beats 1 and 3, the chord's third and fifth on 2 and 4.
const groundBars:[number,string,number,number[]][]=[
  [7,'m',43,[55,58,62]],[0,'m',48,[55,60,63]],[5,'',41,[57,60,65]],[10,'',46,[58,62,65]],
  [3,'',39,[55,58,63]],[0,'m',48,[55,60,63]],[2,'',38,[57,62,66]],[2,'7',38,[57,60,66]]]
function groundInGMinor():PieceScore{
  const notes:PieceNote[]=[],chords:PieceChord[]=[]
  groundBars.forEach(([root,label,bass,upper],bar)=>{
    const b=4*bar
    chords.push(chordOf(b,root,label,[bass,...upper]))
    notes.push([b,2,bass,76,0],[b+2,2,bass,62,0])
    for(const at of [1,3])for(const m of upper.slice(1))notes.push([b+at,1,m,at===1?54:48,1])
  })
  return {v:1,title:'Ground in G minor',after:'after Handel, Passacaglia in G minor (HWV 432)',fidelity:'after',meter:[4,4],tempo:[[0,46]],length:32,notes,chords}
}
// Broken chords, after Bach's Prelude in C major (BWV 846): each bar is one chord of
// five notes, broken as 1-2-3-4-5-3-4-5 twice a bar; the lowest note is held half a
// bar and the second just under it. Bars as recalled, lowest note first. Bars 1–8
// are the ground of Broken Chords in C; bars 1–19 are Prelude in C (to its first
// cadence on C). Recalled, then checked note for note against the Mutopia Project's
// public-domain edition (tests/pieces.test.mjs); slowed, so still labelled 'after'.
const preludeBars:[number,string,number[]][]=[
  [0,'',[60,64,67,72,76]],[2,'m7/C',[60,62,69,74,77]],[7,'7/B',[59,62,67,74,77]],[0,'',[60,64,67,72,76]],
  [9,'m/C',[60,64,69,76,81]],[2,'7/C',[60,62,66,69,74]],[7,'/B',[59,62,67,74,79]],[0,'maj7/B',[59,60,64,67,72]],
  [9,'m7',[57,60,64,67,72]],[2,'7',[50,57,62,66,72]],[7,'',[55,59,62,67,71]],[1,'dim7/G',[55,58,64,67,73]],
  [2,'m/F',[53,57,62,69,74]],[11,'dim7/F',[53,56,62,65,71]],[0,'/E',[52,55,60,67,72]],[5,'maj7/E',[52,53,57,60,65]],
  [2,'m7',[50,53,57,60,65]],[7,'7',[43,50,55,59,65]],[0,'',[48,52,55,60,64]]]
function brokenChords(bars:number,title:string,bpm:number):PieceScore{
  const notes:PieceNote[]=[],chords:PieceChord[]=[]
  preludeBars.slice(0,bars).forEach(([root,label,m],bar)=>{
    const b=4*bar
    chords.push(chordOf(b,root,label,m))
    for(const half of [0,2]){
      const h=b+half
      notes.push([h,2,m[0],64,0],[h+.25,1.75,m[1],56,1])
      ;[2,3,4,2,3,4].forEach((j,q)=>notes.push([h+.5+.25*q,.25,m[j],q%3===0?60:52,2]))
    }
  })
  return {v:1,title,after:'after Bach, Prelude in C major (BWV 846)',fidelity:'after',meter:[4,4],tempo:[[0,bpm]],length:4*bars,notes,chords}
}
// Slow waltz in D, after Satie's Gymnopédie No. 1: a low bass on the first beat and
// a soft chord on the second, held through the third, rocking between G major 7 and
// D major 7. Each chord holds two bars here (Satie changes every bar), so the
// variation voices sing a slow modal line over it.
const waltzBars:[number,string,number[]][]=[[7,'maj7',[43,59,62,66]],[7,'maj7',[43,59,62,66]],[2,'maj7',[38,57,61,66]],[2,'maj7',[38,57,61,66]]]
function slowWaltz():PieceScore{
  const notes:PieceNote[]=[],chords:PieceChord[]=[]
  waltzBars.forEach(([root,label,[bass,...upper]],bar)=>{
    const b=3*bar
    if(bar%2===0)chords.push(chordOf(b,root,label,[bass,...upper]))
    notes.push([b,3,bass,bar%2?50:62,0])
    for(const m of upper)notes.push([b+1,2,m,bar%2?40:46,1])
  })
  return {v:1,title:'Slow Waltz in D',after:'after Satie, Gymnopédie No. 1',fidelity:'after',meter:[3,4],tempo:[[0,60]],length:12,notes,chords}
}
export const pieceWorks:PieceWork[]=[
  {id:'ground-g-minor',title:'Ground in G minor',after:'after Handel’s Passacaglia',note:'Eight bars, a chord a bar, descending in fifths: G minor, C minor, F, B♭, E♭, C minor, D, D7.',
    key:7,scale:'Minor',bpm:46,path:'Variations',score:groundInGMinor},
  {id:'broken-chords-c',title:'Broken Chords in C',after:'after Bach’s Prelude in C (BWV 846)',note:'Its first eight bars as a ground, each chord broken 1-2-3-4-5-3-4-5 twice a bar.',
    key:0,scale:'Major',bpm:40,path:'Variations',score:()=>brokenChords(8,'Broken Chords in C',40)},
  {id:'slow-waltz-d',title:'Slow Waltz in D',after:'after Satie’s Gymnopédie No. 1',note:'G major 7 and D major 7 in 3/4: bass on one, a soft chord on two.',
    key:2,scale:'Major',bpm:60,path:'Variations',score:slowWaltz},
  {id:'prelude-c',title:'Prelude in C',after:'after Bach’s Prelude in C (BWV 846), bars 1–19',note:'Bars 1–19, to the first cadence on C, in Bach’s figure and notes (checked against a public-domain edition), slowed to 44 BPM, then again.',
    key:0,scale:'Major',bpm:44,path:'Play',score:()=>brokenChords(19,'Prelude in C',44),phrases:[0,4,11,15]},
  {id:'silent-night',title:'Silent Night',after:'after Gruber (1818)',note:'The carol in B♭, very slow, with five and eight falling notes every four bars.',
    key:10,scale:'Major',bpm:34,path:'Variations',score:silentNightGround,season:'Christmas'},
  {id:'greensleeves',title:'Greensleeves',after:'after the English tune (1580)',note:'What Child Is This, in E minor: the tune over its old ground, a chord a bar.',
    key:4,scale:'Minor',bpm:70,path:'Variations',score:greensleevesGround,season:'Christmas'}
]
const workMemo=new Map<string,PieceScore>()
export function pieceWork(id:string){return pieceWorks.find(w=>w.id===id)}
export function workScore(id:string):PieceScore{
  let hit=workMemo.get(id)
  if(!hit){hit=(pieceWork(id)??pieceWorks[0]).score();workMemo.set(id,hit)}
  return hit
}
// The scene's progression and chords for a score: one slot a chord, each a custom voicing.
export function pieceHarmony(score:PieceScore):{progression?:number[];voicings?:Record<number,Voicing>}{
  const list=score.chords??[]
  if(!list.length)return {}
  const voicings:Record<number,Voicing>={}
  list.forEach((c,j)=>{voicings[j]=c.bass===undefined?{root:c.root,tones:[...c.tones],label:c.label}:{root:c.root,tones:[...c.tones],label:c.label,bass:c.bass}})
  return {progression:list.map(()=>0),voicings}
}
