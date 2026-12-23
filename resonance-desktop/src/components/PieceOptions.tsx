import {pieceWorks} from '../engine/piece.ts'
import {libraryScores} from '../pieces/index.ts'

// The Piece menu's own choices, in the Pieces editor (Pieces.tsx) and in New scene (Maker.tsx),
// apart so that New scene does not wait for the editor.
export function PieceOptions(){
  return <>
    <optgroup label="Grounds and figures">
      {pieceWorks.map(w=><option key={w.id} value={w.id}>{w.title} · {w.after}</option>)}
    </optgroup>
    <optgroup label="Public-domain scores, as written">
      {libraryScores.map(x=><option key={x.id} value={'score:'+x.id}>{x.composer}: {x.title}</option>)}
    </optgroup>
  </>
}
