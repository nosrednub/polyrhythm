import {pieceWork,pieceHarmony,workScore,type Piece,type PieceScore} from './piece.ts'
import type {Score} from './score.ts'
import {inferChords,readSmf,takeFile} from './smf.ts'
import type {Take} from './perform.ts'
import {validPieceScore} from './library.ts'

// What choosing a piece changes in a scene, for the Pieces editor (Pieces.tsx) and New scene (create.ts).
// A work's key, tempo and chords come with it, so the chord bed and the variation voices follow its harmony.
export function workPatch(p:Piece,id:string):Partial<Score>{
  const w=pieceWork(id)
  if(!w)return {}
  const path=w.path==='Play'?(p.path==='Perform'?p.path:'Play'):p.path==='Play'?undefined:p.path
  const {progression,voicings}=pieceHarmony(workScore(id))
  // The works' own soft pad, and no sustained bass (their bass plays the bass).
  return {piece:{...p,work:id,path},root:w.key,scale:w.scale,bpm:w.bpm,progression,voicings,pad:14,bass:0}
}
// A score plays as written at its own tempo. Its chords, read from its notes a bar at a time,
// become the scene's chord clock, so variation voices (Piece path: Variations) can follow it.
// The score is the harmony: the sustained bass and pad rest (Mix brings them back).
export function scorePatch(p:Piece,read:PieceScore,name:string):Partial<Score>{
  const score=read.chords?.length?read:{...read,chords:inferChords(read)}
  validPieceScore(score)
  // Notes as written are played in phrases; a file or a take keeps the timing and touch it came with. Its own pedal wins.
  p={...p,phrasing:score.fidelity==='as written'?p.phrasing:undefined,pedal:p.pedal==='Off'?'Off':score.pedal?undefined:p.pedal??'Harmony'}
  const bpm=Math.max(12,Math.min(160,Math.round(score.tempo[0][1])))
  return {piece:{...p,work:'file',file:score,fileName:name.slice(0,200),path:p.path==='Perform'?'Perform':'Play'},bpm,...pieceHarmony(score),pad:0,bass:0,
    ...score.key?{root:score.key.root,scale:score.key.scale}:{}}
}
// A take kept as the scene's piece: its MIDI file, opened. It plays as written at Speed 1× and, as
// Transpose never moves the keys you play, with Transpose off, so it sounds as it was played.
export function takePatch(p:Piece,t:Take):Partial<Score>{
  return {...scorePatch({...p,path:'Play'},readSmf(takeFile(t),t.name),t.name),slowdown:1,transpose:undefined}
}
