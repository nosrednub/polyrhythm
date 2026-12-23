import {useEffect,useRef,useState} from 'react'
import {keys,timeLabel,playbackBpm,type Score} from '../engine/score.ts'
import {pieceWorks,pieceWork,pieceHarmony,pieceRegisters,pieceRhythms,pieceParts,piecePartDefaults,pieceViews,maxPieceVoices,workScore,type Piece,type PiecePart,type PieceScore} from '../engine/piece.ts'
import {pieceBeats,pieceVoices} from '../engine/pieces.ts'
import {readSmf,inferChords,SmfError} from '../engine/smf.ts'
import {validPieceScore} from '../engine/library.ts'
import {libraryScores} from '../pieces/index.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {InstrumentSelect} from './InstrumentOptions.tsx'
import {section} from './Jump.tsx'

// The Pieces arrangement's own controls (piece.ts, pieces.ts, docs/plans/pieces.md): the
// piece, its path and the variations in Rhythm, its sound and your playing in Music, the
// parts in Parts and the drawing in Visuals.
type Change=(patch:Partial<Score>)=>void
const noteName=(m:number)=>keys[m%12]+(Math.floor(m/12)-1)
function edit(s:Score,change:Change,patch:Partial<Piece>){change({piece:{...s.piece!,...patch}})}
function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit='',step=1){
  return <label className="slider">{label}<Hint name={label}/><span className="accentText">{value}{unit}</span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>
}
const pathText:Record<string,string>={
  Variations:'The ground repeats, and the variation voices sing over it: none in the first statement, then one by one and back, a breath.',
  Play:'The piece plays as written, then again. Variation voices rest.',
  Perform:'Play a MIDI keyboard (connect it in Mix → MIDI): the stage draws every key you hold, and the sustain pedal holds notes as on a piano. The ground can play under you.'}
// Public-domain scores (docs/pieces/SOURCES.md), each its own chunk, loaded when chosen.
const libraryFiles=import.meta.glob<{default:PieceScore}>('../pieces/*.json')
// A work's key, tempo and chords come with it, so the chord bed and the variation voices follow its harmony.
export function chooseWork(s:Score,id:string):Partial<Score>{
  const w=pieceWork(id)
  if(!w)return {}
  const p=s.piece!,path=w.path==='Play'?(p.path==='Perform'?p.path:'Play'):p.path==='Play'?undefined:p.path
  const {progression,voicings}=pieceHarmony(workScore(id))
  // The works' own soft pad, and no sustained bass (their bass plays the bass).
  return {piece:{...p,work:id,path},root:w.key,scale:w.scale,bpm:w.bpm,progression,voicings,pad:14,bass:0}
}
export function PieceRhythm({score:s,change,say}:{score:Score;change:Change;say?:(text:string)=>void}){
  const p=s.piece!,work=p.work==='file'?undefined:pieceWork(p.work),file=useRef<HTMLInputElement>(null)
  const voices=pieceVoices(s),chords=p.work==='file'?!!p.file?.chords?.length:true
  const [problem,setProblem]=useState('')
  // A score plays as written at its own tempo. Its chords, read from its notes a bar at a time,
  // become the scene's chord clock, so variation voices (Piece path: Variations) can follow it.
  // The score is the harmony: the sustained bass and pad rest (Mix brings them back).
  function play(read:PieceScore,name:string){
    const score=read.chords?.length?read:{...read,chords:inferChords(read)}
    validPieceScore(score)
    const bpm=Math.max(12,Math.min(160,Math.round(score.tempo[0][1])))
    change({piece:{...p,work:'file',file:score,fileName:name.slice(0,200),path:p.path==='Perform'?'Perform':'Play'},bpm,...pieceHarmony(score),pad:0,bass:0,
      ...score.key?{root:score.key.root,scale:score.key.scale}:{}})
    setProblem('')
  }
  async function open(f:File){
    try{
      const score=readSmf(new Uint8Array(await f.arrayBuffer()),f.name.replace(/\.midi?$/i,''))
      play(score,f.name)
      say?.('Opened '+f.name+' · '+score.notes.length+' notes')
    }catch(e){setProblem(e instanceof SmfError?e.message:'This file could not be read as a MIDI file.')}
  }
  async function choose(value:string){
    if(!value.startsWith('score:')){change(chooseWork(s,value));return}
    const entry=libraryScores.find(x=>'score:'+x.id===value),load=entry&&libraryFiles['../pieces/'+entry.id+'.json']
    if(!entry||!load)return
    try{play((await load()).default,entry.title)}catch{setProblem('This score could not be loaded. Check the connection and try again.')}
  }
  const shown=p.work==='file'?libraryScores.find(x=>x.title===p.fileName&&p.file?.fidelity==='as written'):undefined
  const seconds=pieceBeats(s)*60/playbackBpm(s)
  return <>
    <strong {...section('The piece')}>The piece</strong>
    <label>Piece<Hint name="Piece"/><select value={shown?'score:'+shown.id:p.work} onChange={e=>void choose(e.target.value)}>
      <optgroup label="Grounds and figures">
        {pieceWorks.map(w=><option key={w.id} value={w.id}>{w.title} · {w.after}</option>)}
      </optgroup>
      <optgroup label="Public-domain scores, as written">
        {libraryScores.map(x=><option key={x.id} value={'score:'+x.id}>{x.composer}: {x.title}</option>)}
      </optgroup>
      {p.file&&!shown&&<option value="file">{p.fileName??'Your file'}</option>}
    </select></label>
    <p>{work?work.note+' Its chords are as commonly taught, so it is labelled “after”.':shown?shown.title+', '+shown.mood+'. As written, from the Mutopia Project edition typeset by '+shown.maintainer+' ('+(shown.licence==='Public Domain'?'public domain':'CC BY 3.0')+').'
      :(p.fileName??'Your file')+': '+(p.file?.notes.length??0)+' notes, played from this device.'} One pass lasts {timeLabel(seconds)}.</p>
    <label>Piece path<Hint name="Piece path"/><select value={p.path??'Variations'} onChange={e=>edit(s,change,{path:e.target.value==='Variations'?undefined:e.target.value as Piece['path']})}>
      <option value="Variations">Variations · voices over the ground</option>
      <option value="Play">Play as written</option>
      <option value="Perform">Perform · your keyboard</option>
    </select></label>
    <p>{pathText[p.path??'Variations']}</p>
    <div className="row"><button onClick={()=>file.current?.click()}>Open MIDI file</button><Hint name="Open MIDI file"/>
      <input ref={file} type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void open(f)}}/></div>
    <p role={problem?'alert':undefined}>{problem||'A standard MIDI file (.mid) of a piece you own or a public-domain one, read on this device; nothing is uploaded. It plays as written (the left hand is the lower track), and its chords, read a bar at a time, let Variations sing over it.'}</p>
    {slider('Piece tempo',s.bpm,12,160,bpm=>change({bpm}),' BPM')}
    <hr/><strong {...section('Variations')}>Variations</strong>
    {slider('Variation voices',p.voices,0,maxPieceVoices,v=>edit(s,change,{voices:v}))}
    <label>Variation rhythm<Hint name="Variation rhythm"/><select value={p.rhythm} onChange={e=>edit(s,change,{rhythm:e.target.value})}>
      {pieceRhythms.map(r=><option key={r.name} value={r.name}>{r.name} · {r.per.join(', ')} every two bars</option>)}
    </select></label>
    <div className="row"><button onClick={()=>edit(s,change,{seed:(p.seed+1)%1e9})}>New variations</button><Hint name="New variations"/></div>
    <p>{!chords?'Variation voices need chords, and this score has none.':p.path==='Play'?'Variation voices rest while the piece plays as written.':voices
      ?'Each voice sings one chord tone per chord, the lowest voice fastest, a whole number of notes a ground, so they all meet again at its downbeat. New variations changes which tones and which variations run twice as fast; the ground never changes.'
      :'Raise Variation voices to let voices sing over the ground.'}</p>
  </>
}
export function PieceMusic({score:s,change}:{score:Score;change:Change}){
  const p=s.piece!,register=pieceRegisters.find(([,lo,hi])=>lo===p.low&&hi===p.high)
  return <>
    <hr/><strong {...section('Piece sound')}>Piece sound</strong>
    <label>Variation register<Hint name="Variation register"/><select value={register?register[0]:'own'} onChange={e=>{
      const r=pieceRegisters.find(([n])=>n===e.target.value)
      if(r)edit(s,change,{low:r[1],high:r[2]})
    }}>
      {!register&&<option value="own">{noteName(p.low)} to {noteName(p.high)}</option>}
      {pieceRegisters.map(([n])=><option key={n}>{n}</option>)}
    </select></label>
    <p>The variation voices take chord tones spread over this range, voice 1 lowest.</p>
    <div className="row"><button disabled={p.path!=='Perform'} aria-pressed={p.accompany!==false} onClick={()=>edit(s,change,{accompany:p.accompany===false?undefined:false})}>Accompaniment</button><Hint name="Accompaniment"/></div>
    <p>{p.path!=='Perform'?'In Perform (Piece path, in Rhythm), the ground can play under your keys or rest.':p.accompany===false?'The ground rests: press Play and only your keys sound.':'The ground (and its variation voices) plays under your keys while the transport plays.'}</p>
    <label>Your playing<Hint name="Your playing"/><select value={p.hands??'Here'} onChange={e=>edit(s,change,{hands:e.target.value==='Silent'?'Silent':undefined})}>
      <option value="Here">Sounds here</option>
      <option value="Silent">Silent · another app plays it</option>
    </select></label>
    <p>{p.hands==='Silent'?'Your keys make no sound here; the stage still draws them. Let Pianoteq or a DAW listen to the same keyboard for the sound, and send this scene’s notes there with MIDI output (Mix → MIDI).':'Keys played on a connected MIDI keyboard sound with the Keyboard sound in Mix → MIDI.'}</p>
  </>
}
export function PieceVisuals({score:s,change}:{score:Score;change:Change}){
  const p=s.piece!,view=p.view??'Score wheel'
  return <>
    <strong {...section('Piece drawing')}>Piece drawing</strong>
    <label>Piece view<Hint name="Piece view"/><select value={view} onChange={e=>edit(s,change,{view:e.target.value==='Score wheel'?undefined:e.target.value as Piece['view']})}>
      {pieceViews.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <p>{view==='Score wheel'?'A turn is one ground (or one bar of a piece played as written). Pitch is the radius, low inside; each note lights as it sounds and sinks slowly inward, so the repetitions stack like tree rings.'
      :view==='Ground clock'?'The twelve keys round a circle of fifths. The gold hand is the bass, stepping chord to chord; each variation voice is a ring whose dot goes round once a ground, so all meet at the top.'
      :'A piano roll moving past a gold playhead: low notes at the bottom, each ground’s downbeat a gold line.'} Keys you play are drawn in white.</p>
    {slider('Rings shown',p.rings??6,1,12,rings=>edit(s,change,{rings:rings===6?undefined:rings}))}
    <p>How many past turns stay on the Score wheel.</p>
  </>
}
export function PieceParts({score:s,change,focus,named}:{score:Score;change:Change;focus?:{group:number;n:number};named?:(part:string)=>void}){
  const [selected,select]=useState(focus?.group??0)
  useEffect(()=>{if(focus)select(focus.group)},[focus?.n])
  const p=s.piece!,i=Math.min(selected,pieceParts.length-1),voices=pieceVoices(s)
  // The Editing line names the part open here.
  useEffect(()=>named?.(pieceParts[i]),[i])
  const own=p.parts?.[i]??{},part={...piecePartDefaults[i],...own},solo=p.soloPart===i
  const unused=i>=3&&i-3>=voices
  function set(values:PiecePart,soloPart=p.soloPart){
    edit(s,change,{soloPart,parts:{...p.parts,[i]:{...own,...values}}})
  }
  return <div className="groupLayers">
    <strong {...section('Piece parts')}>Piece parts</strong>
    <label>Piece part<Hint name="Piece part"/>
      <select aria-label="Piece part" value={i} onChange={e=>select(+e.target.value)}>
        {pieceParts.map((n,j)=><option key={n} value={j}>{n}{p.soloPart===j?' · solo':p.parts?.[j]?.muted?' · muted':j>=3&&j-3>=voices?' · off':''}</option>)}
      </select>
    </label>
    <div className="pair">
      <button aria-pressed={solo} onClick={()=>solo?edit(s,change,{soloPart:undefined}):set({muted:false},i)}>Solo</button>
      <button aria-pressed={!!part.muted} onClick={()=>set({muted:!part.muted},solo?undefined:p.soloPart)}>{part.muted?'Unmute':'Mute'}</button>
      <button disabled={p.soloPart===undefined} onClick={()=>edit(s,change,{soloPart:undefined})}>Clear solos</button>
    </div>
    <label>Part instrument<Hint name="Part instrument"/>
      <InstrumentSelect label="Part instrument" value={part.sound??'Inherit'} first="Inherit" set={v=>set({sound:v as PiecePart['sound']})}/>
    </label>
    <div className="dials">
      <Dial label="Volume" min={0} max={100} unit="%" value={part.volume} set={volume=>set({volume})}/>
      <Dial label="Stereo pan" min={-100} max={100} value={part.pan} set={pan=>set({pan})}/>
    </div>
    <button onClick={()=>{
      const parts:Record<number,PiecePart>={...p.parts}
      delete parts[i]
      edit(s,change,{parts:Object.keys(parts).length?parts:undefined,soloPart:solo?undefined:p.soloPart})
    }}>Reset piece part</button>
    <p>{i===0?'Bass: the lowest written notes, leading every chord.':i===1?'Inner: the notes between the bass and the melody (the left hand’s chords).':i===2?'Melody: the highest written notes (the right hand).':'Voice '+(i-2)+': a variation voice over the ground.'}
      {unused?' Raise Variation voices in Rhythm to hear it.':''}</p>
  </div>
}
