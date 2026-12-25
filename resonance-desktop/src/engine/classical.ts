import {libraryScores,loadLibraryScore,type LibraryScore} from '../pieces/index.ts'
import type {Piece,PieceScore} from './piece.ts'
import {scorePatch} from './pieceScene.ts'
import {pieceSetting,type Score} from './score.ts'

// Classical piano in the main scene menu (docs/compositions/classical.md): each public-domain score
// (src/pieces) as a finished scene, played as written on the Grand Piano. The scenes are not presets,
// so New scene, Shuffle, Randomize and the order of the built-ins never see them. This list loads
// after the first drawing, and a score's notes when its scene opens.
// level: how loud its three parts are, so the pieces match one another whatever loudness their files give.
type Look=[view:NonNullable<Piece['view']>,palette:string,bpm:number,level:number,piece?:Partial<Piece>,changes?:Partial<Score>]
// Scores whose file has one loudness throughout breathe by phrases instead.
const breathe:Partial<Piece>={phrasing:'Breathing'}
const looks:Record<string,Look>={
  'bach-prelude-c':['Seeds','Ember',58,.76,breathe],
  'handel-passacaille':['Ground clock','Ember',76,.84],
  // The Lake's own colours are strong: a low glow keeps them quiet.
  'moonlight':['Lake','Dusk',52,.94,undefined,{glow:14}],
  'pathetique-adagio':['Score wheel','Liquid',34,.76,breathe],
  'chopin-waltz-a-minor':['Score wheel','Dusk',108,.82,breathe],
  'chopin-prelude-4':['Ground clock','Dusk',52,.78,breathe],
  'chopin-prelude-6':['Score wheel','Ember',44,.84],
  'chopin-prelude-15':['Snowfall','Glacier',68,.74,breathe],
  'chopin-prelude-20':['Plate','Ember',40,.84,breathe],
  'traumerei':['Seeds','Dusk',58,.78,breathe],
  'consolation-3':['Seeds','Liquid',58,.82],
  'january':['Snowfall','Dusk',66,.7,breathe],
  'gymnopedie-1':['Seeds','Glacier',60,1.1],
  'gymnopedie-2':['Score wheel','Glacier',58,1.1],
  'gymnopedie-3':['Snowfall','Dusk',58,1.1],
  'gnossienne-1':['Plate','Dusk',62,1.06]
}
// In the menu's order: by composer, roughly in order of time.
export const classical:LibraryScore[]=Object.keys(looks).map(id=>libraryScores.find(x=>x.id===id)!)
export function classicalScene(id:string,notes:PieceScore):Score{
  const [view,palette,bpm,level,piece,changes]=looks[id],{title}=classical.find(x=>x.id===id)!
  // The melody a little forward of the bass and the inner voices.
  const parts=Object.fromEntries([60,44,63].map((v,i)=>[i,{sound:'Grand Piano' as const,volume:Math.round(v*level)}]))
  const s=pieceSetting(title,'prelude-c',{voices:0,seed:1,view},{palette,...changes}),patch=scorePatch(s.piece!,notes,title)
  return {...s,...patch,bpm,piece:{...patch.piece!,parts,...piece}}
}
const opened=new Map<string,Score>()
export const openedClassic=(title:string)=>opened.get(title)
export async function openClassic(id:string){
  const scene=classicalScene(id,await loadLibraryScore(id))
  opened.set(scene.name,scene)
  return scene
}
// The scene a story compares with: rebuilt from the notes a stored scene carries.
export function classicOf(s:Score){
  const x=classical.find(x=>x.title===s.name),file=s.piece?.file
  return x&&file&&s.piece!.fileName===x.title?classicalScene(x.id,file):undefined
}
