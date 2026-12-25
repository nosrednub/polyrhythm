import type {PieceScore} from '../engine/piece.ts'
// Public-domain piano scores (docs/pieces/SOURCES.md): Mutopia Project MIDI files, and CC0 scores read against
// a print or autograph, converted to Resonance note scores (piece.ts, version 1), one JSON file each beside this one.
// The Pieces editor and New scene load a score only when it is chosen, and the scene
// keeps its notes, as it does a MIDI file the user opens. Never in the first download.
export interface LibraryScore {id:string;title:string;composer:string;licence:'Public Domain'|'CC BY 3.0'|'CC0';source:string;maintainer:string;mood:string;edition?:string}
const pdmx='https://huggingface.co/datasets/openmusic/pdmx'
export const libraryScores:LibraryScore[]=[
  {id:'gymnopedie-1',title:'Gymnopédie No. 1',composer:'Satie',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37',maintainer:'Evin Robertson',mood:'a slow waltz rocking between two chords'},
  {id:'gymnopedie-2',title:'Gymnopédie No. 2',composer:'Satie',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=38',maintainer:'Evin Robertson',mood:'the second, gentler still'},
  {id:'gymnopedie-3',title:'Gymnopédie No. 3',composer:'Satie',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=39',maintainer:'Evin Robertson',mood:'grave, in A minor'},
  {id:'bach-prelude-c',title:'Prelude in C, BWV 846',composer:'Bach',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5',maintainer:'Tobias Erbsland',mood:'one broken chord a bar, all 35 bars'},
  {id:'chopin-prelude-4',title:'Prelude in E minor, Op. 28 No. 4',composer:'Chopin',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=468',maintainer:'Magnus Lewis-Smith',mood:'a held melody over chords that move a note at a time'},
  {id:'chopin-prelude-6',title:'Prelude in B minor, Op. 28 No. 6',composer:'Chopin',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=469',maintainer:'Magnus Lewis-Smith',mood:'the melody in the left hand'},
  {id:'chopin-prelude-15',title:'Prelude in D♭, Op. 28 No. 15',composer:'Chopin',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=471',maintainer:'Magnus Lewis-Smith',mood:'“Raindrop”: one repeated note under it all'},
  {id:'chopin-prelude-20',title:'Prelude in C minor, Op. 28 No. 20',composer:'Chopin',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=472',maintainer:'Magnus Lewis-Smith',mood:'thirteen bars of slow chords'},
  {id:'traumerei',title:'Träumerei, Op. 15 No. 7',composer:'Schumann',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504',maintainer:'Ying-Chun Liu',mood:'dreaming, with its own ritardandos'},
  {id:'consolation-3',title:'Consolation No. 3, S. 172',composer:'Liszt',licence:'CC BY 3.0',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1647',maintainer:'Ryan Prince',mood:'a long song over a rippling bass'},
  {id:'pathetique-adagio',title:'Pathétique Sonata: Adagio cantabile',composer:'Beethoven',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=295',maintainer:'Chris Sawer',mood:'a singing line over a murmuring middle voice'},
  {id:'january',title:'The Seasons: January',composer:'Tchaikovsky',licence:'Public Domain',source:'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1171',maintainer:'Till Rettig',mood:'“By the hearth”'},
  {id:'handel-passacaille',title:'Passacaille in G minor, HWV 432',composer:'Handel',licence:'CC0',source:pdmx,maintainer:'a MuseScore contributor',edition:'read against the Kalmus print',mood:'four bars of falling fifths, then fifteen variations'},
  {id:'moonlight',title:'Moonlight Sonata: first movement',composer:'Beethoven',licence:'CC0',source:pdmx,maintainer:'OpenScore',edition:'read against Chris Sawer’s public-domain engraving',mood:'a low song under slow triplets'},
  {id:'chopin-waltz-a-minor',title:'Waltz in A minor, B. 150',composer:'Chopin',licence:'CC0',source:pdmx,maintainer:'a MuseScore contributor',edition:'read against Chopin’s autograph',mood:'a plain, wistful waltz with its repeats'},
  {id:'gnossienne-1',title:'Gnossienne No. 1',composer:'Satie',licence:'CC0',source:pdmx,maintainer:'a MuseScore contributor',edition:'read against the print of 1913',mood:'a bare melody over one swaying chord'}
]
// Where a score's notes come from, as the Piece editor says it.
export const libraryCredit=(x:LibraryScore)=>x.edition?'from a score by '+x.maintainer+', '+x.edition+' (CC0)':
  'from the Mutopia Project edition typeset by '+x.maintainer+' ('+(x.licence==='CC BY 3.0'?'CC BY 3.0':'public domain')+')'
// The score a Piece menu value names ('score:' and its id), and its notes, each file its own chunk.
export const libraryEntry=(value:string)=>libraryScores.find(x=>'score:'+x.id===value)
export async function loadLibraryScore(id:string){
  return (await import.meta.glob<{default:PieceScore}>('./*.json')['./'+id+'.json']()).default
}
export const libraryFailed='This score could not be loaded. Check the connection and try again.'
