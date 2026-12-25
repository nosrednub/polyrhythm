import {useEffect,useRef,useState} from 'react'
import {keys,timeLabel,playbackBpm,type Score} from '../engine/score.ts'
import {pieceWork,pieceRegisters,pieceRhythms,pieceParts,piecePartDefaults,pieceDefaults,pieceViews,maxPieceVoices,pieceNames,type Piece,type PieceScore} from '../engine/piece.ts'
import {pieceBeats,pieceSource,pieceVoices,piecePedalKind} from '../engine/pieces.ts'
import {workPatch,scorePatch,takePatch} from '../engine/pieceScene.ts'
import {takes,takeNow,takeSaid,startTake,stopTake,takeKept,watchTakes} from '../engine/perform.ts'
import {download} from '../engine/capture.ts'
import {readSmf,takeFile,SmfError} from '../engine/smf.ts'
import {libraryScores,libraryEntry,loadLibraryScore,libraryFailed} from '../pieces/index.ts'
import {Hint} from './Hint.tsx'
import {PieceOptions} from './PieceOptions.tsx'
import {slider} from './Slider.tsx'
import {Fold} from './Fold.tsx'
import {section} from './Jump.tsx'
import {PartMixer,type PartFocus} from './PartMixer.tsx'

// The Pieces arrangement's own controls (piece.ts, pieces.ts, docs/plans/pieces.md): the
// piece, its path and the variations in Rhythm, its sound and your playing in Music, the
// parts in Parts and the drawing in Visuals.
type Change=(patch:Partial<Score>)=>void
const noteName=(m:number)=>keys[m%12]+(Math.floor(m/12)-1)
function edit(s:Score,change:Change,patch:Partial<Piece>){change({piece:{...s.piece!,...patch}})}
const pathText:Record<string,string>={
  Variations:'The ground repeats, and the variation voices sing over it: none in the first statement, then one by one and back, a breath.',
  Play:'The piece plays as written, then again. Variation voices rest.',
  Perform:'Play a MIDI keyboard (connect it in Mix → MIDI): the stage draws every key you hold, and the sustain pedal holds notes as on a piano. The ground can play under you.'}
export function PieceRhythm({score:s,change,say}:{score:Score;change:Change;say?:(text:string)=>void}){
  const p=s.piece!,work=p.work==='file'?undefined:pieceWork(p.work),file=useRef<HTMLInputElement>(null)
  const voices=pieceVoices(s),chords=p.work==='file'?!!p.file?.chords?.length:true
  const [problem,setProblem]=useState('')
  function play(read:PieceScore,name:string){
    change(scorePatch(p,read,name))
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
    const entry=libraryEntry(value)
    if(value==='file'){play(p.file!,p.fileName??'Your file');return}
    if(!entry){change(workPatch(p,value));return}
    try{play(await loadLibraryScore(entry.id),entry.title)}catch{setProblem(libraryFailed)}
  }
  const shown=p.work==='file'?libraryScores.find(x=>x.title===p.fileName&&p.file?.fidelity==='as written'):undefined
  const seconds=pieceBeats(s)*60/playbackBpm(s)
  return <>
    <strong {...section('The piece')}>The piece</strong>
    <label>Piece<Hint name="Piece"/><select value={shown?'score:'+shown.id:p.work} onChange={e=>void choose(e.target.value)}>
      <PieceOptions/>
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
    <TakeRecorder score={s} change={change}/>
    <div className="row"><button onClick={()=>file.current?.click()}>Open MIDI file</button><Hint name="Open MIDI file"/>
      <input ref={file} type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void open(f)}}/></div>
    <p role={problem?'alert':undefined}>{problem||'A standard MIDI file (.mid) of a piece you own or a public-domain one, read on this device; nothing is uploaded. It plays as written (the left hand is the lower track), and its chords, read a bar at a time, let Variations sing over it.'}</p>
    {slider('Piece tempo',s.bpm,12,160,bpm=>change({bpm}),' BPM')}
    <Fold main name="Variations" holds="Voices, rhythm, Rounds">
    {slider('Variation voices',p.voices,0,maxPieceVoices,v=>edit(s,change,{voices:v}))}
    <label>Variation rhythm<Hint name="Variation rhythm"/><select value={p.rhythm} onChange={e=>edit(s,change,{rhythm:e.target.value})}>
      {pieceRhythms.map(r=><option key={r.name} value={r.name}>{r.name} · {r.per.join(', ')} every two bars</option>)}
    </select></label>
    <label>Rounds<Hint name="Rounds"/><select value={p.rounds??''} disabled={p.path!==undefined} onChange={e=>edit(s,change,{rounds:e.target.value?'Grow and return':undefined})}>
      <option value="">Voices take turns</option>
      <option>Grow and return</option>
    </select></label>
    {p.rounds&&<p>Over five rounds the tune begins alone. The bass, the inner notes and the voices join one by one, and the middle round is the fullest. Then they leave again, until the tune is alone.</p>}
    <div className="row"><button onClick={()=>edit(s,change,{seed:(p.seed+1)%1e9})}>New variations</button><Hint name="New variations"/></div>
    <p>{!chords?'Variation voices need chords, and this score has none.':p.path==='Play'?'Variation voices rest while the piece plays as written.':voices
      ?'Each voice sings one chord tone per chord, the lowest voice fastest, a whole number of notes a ground, so they all meet again at its downbeat. New variations changes which tones and which variations run twice as fast; the ground never changes.'
      :'Raise Variation voices to let voices sing over the ground.'}</p>
    </Fold>
  </>
}
// Record what I play (perform.ts keeps the takes, so they outlast this panel).
function TakeRecorder({score:s,change}:{score:Score;change:Change}){
  const [,render]=useState(0),[picked,pick]=useState(-1),taking=takeNow()
  useEffect(()=>watchTakes(()=>{if(takeNow())pick(-1);render(n=>n+1)}),[])
  useEffect(()=>{
    if(!taking)return
    const id=setInterval(()=>render(n=>n+1),250)
    return ()=>clearInterval(id)
  },[taking])
  const now=()=>performance.now()/1000,t=takes[picked]??takes[takes.length-1]
  const about=(notes:number,seconds:number)=>timeLabel(seconds)+' · '+notes+(notes===1?' note':' notes')
  return <>
    <Fold main name="Your recording" holds="Record, Keep as piece, Export">
    <p>Your timing is kept exactly, never moved to a grid: beats are counted at the tempo you hear, from your first key, or in the piece’s bars if it is playing.</p>
    <div className="row"><button className={taking?'live':''} aria-pressed={!!taking} onClick={()=>taking?stopTake(now())
      :startTake(Math.max(12,Math.min(160,Math.round(playbackBpm(s)))),pieceSource(s.piece!).meter,now())}>{taking?'Stop recording':'Record what I play'}</button><Hint name="Record what I play"/></div>
    {(taking||takeSaid())&&<p>{taking?about(taking.notes.length,now()-taking.start)+(taking.notes.length?'':'. Play a key on your MIDI keyboard (connect it in Mix → MIDI).')
      :takeSaid()}</p>}
    <label>Take<Hint name="Take"/><select value={t?takes.indexOf(t):''} onChange={e=>pick(+e.target.value)}>
      {!takes.length&&<option value="">No takes yet</option>}
      {takes.map((x,j)=><option key={j} value={j}>{x.name} · {about(x.notes.length,x.end-x.notes[0].on)}</option>)}
    </select></label>
    <div className="row"><button data-tool="Keep as piece" disabled={!t} onClick={()=>{change(takePatch(s.piece!,t));takeKept(t,t.name+' is now the piece. Press Play to hear it.')}}>Keep as piece</button><Hint name="Keep as piece"/></div>
    <div className="row"><button data-tool="Export MIDI file" disabled={!t} onClick={()=>{
      download(new Blob([takeFile(t)],{type:'audio/midi'}),'Resonance-'+t.name.replace(/ /g,'-')+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.mid')
      takeKept(t,'Exported '+t.name)
    }}>Export MIDI file</button><Hint name="Export MIDI file"/></div>
    <p>Keep as piece replaces the scene’s piece, and Undo brings it back. Takes stay here until you close the page.</p>
    </Fold>
  </>
}
export function PieceMusic({score:s,change}:{score:Score;change:Change}){
  const p=s.piece!,register=pieceRegisters.find(([,lo,hi])=>lo===p.low&&hi===p.high),pedal=piecePedalKind(p),own=p.work==='file'&&!!p.file?.pedal?.length
  return <Fold main name="Piece sound" holds="Register, Pedal, Phrasing">
    <label>Variation register<Hint name="Variation register"/><select value={register?register[0]:'own'} onChange={e=>{
      const r=pieceRegisters.find(([n])=>n===e.target.value)
      if(r)edit(s,change,{low:r[1],high:r[2]})
    }}>
      {!register&&<option value="own">{noteName(p.low)} to {noteName(p.high)}</option>}
      {pieceRegisters.map(([n])=><option key={n}>{n}</option>)}
    </select></label>
    <p>The variation voices take chord tones spread over this range, voice 1 lowest.</p>
    <label>Pedal<Hint name="Pedal"/><select value={pedal} onChange={e=>edit(s,change,{pedal:e.target.value as Piece['pedal']})}>
      <option value="Off">Off</option>
      <option value="Harmony">Follow the harmony</option>
      {own&&<option value="Played">As played</option>}
    </select></label>
    <p>{pedal==='Off'?'Each note stops at its written length.':pedal==='Played'?'The pedal is down where the file has it down.':'The pedal holds each chord’s notes ringing and lifts just after the next chord comes, as a pianist’s foot does.'}</p>
    <div className="row"><button aria-pressed={!!p.phrasing} onClick={()=>edit(s,change,{phrasing:p.phrasing?undefined:'Breathing'})}>Phrasing</button><Hint name="Phrasing"/></div>
    <p>{p.phrasing?'Each phrase swells, falls away and eases a little at its end.':'The notes keep strict time and the loudness they were given.'}</p>
    <div className="row"><button disabled={p.path!=='Perform'} aria-pressed={p.accompany!==false} onClick={()=>edit(s,change,{accompany:p.accompany===false?undefined:false})}>Accompaniment</button><Hint name="Accompaniment"/></div>
    <p>{p.path!=='Perform'?'In Perform (Piece path, in Rhythm), the ground can play under your keys or rest.':p.accompany===false?'The ground rests: press Play and only your keys sound.':'The ground (and its variation voices) plays under your keys while the transport plays.'}</p>
    <label>Your playing<Hint name="Your playing"/><select value={p.hands??'Here'} onChange={e=>edit(s,change,{hands:e.target.value==='Silent'?'Silent':undefined})}>
      <option value="Here">Sounds here</option>
      <option value="Silent">Silent · another app plays it</option>
    </select></label>
    <p>{p.hands==='Silent'?'Your keys make no sound here; the stage still draws them. Let Pianoteq or a DAW listen to the same keyboard for the sound, and send this scene’s notes there with MIDI output (Mix → MIDI).':'Keys played on a connected MIDI keyboard sound with the Keyboard sound in Mix → MIDI.'}</p>
  </Fold>
}
const viewText:Record<typeof pieceViews[number],string>={
  Lake:'Lights come down out of the night to their places on the water and land on their beats. The hills across the lake are the bars played so far, and the sky takes the colour of the harmony.',
  Snowfall:'Every note is a snowflake that settles on its beat, the tune in gold. The star over them grows as more parts sing. The furrows below are five rounds of the piece, one under the other: the tune makes the same marks in each, so you can see what changes.',
  'Score wheel':'A turn is one ground (or one bar of a piece played as written). Pitch is the radius, low inside; each note lights as it sounds and sinks slowly inward, so the repetitions stack like tree rings.',
  'Ground clock':'The twelve keys round a circle of fifths. The gold hand is the bass, stepping chord to chord; each variation voice is a ring whose dot goes round once a ground, so all meet at the top.',
  Timeline:'A piano roll moving past a gold playhead: low notes at the bottom, each ground’s downbeat a gold line.',
  Plate:'Every note rings a pattern of a square plate, low notes the simple ones, and sand gathers on its still lines. Notes that sound together make one figure.',
  Seeds:'Every note drops the next seed of a golden spiral, in its part’s colour. The head is whole as a piece played as written comes round, or as the variation voices have entered and thinned out again.'}
export function PieceVisuals({score:s,change}:{score:Score;change:Change}){
  const p=s.piece!,view=p.view??'Score wheel'
  return <>
    <strong {...section('Piece drawing')}>Piece drawing</strong>
    <label>Piece view<Hint name="Piece view"/><select value={view} onChange={e=>edit(s,change,{view:e.target.value==='Score wheel'?undefined:e.target.value as Piece['view']})}>
      {pieceViews.map(v=><option key={v}>{v}</option>)}
    </select></label>
    <p>{viewText[view]} {view==='Seeds'?'Keys you play open as white petals round the rim.':'Keys you play are drawn in white.'}</p>
    <div className="row"><button aria-pressed={pieceNames(p)} onClick={()=>edit(s,change,{chordNames:!pieceNames(p)})}>Name held chords</button><Hint name="Name held chords"/></div>
    <p>Shows the chord you are holding, such as Dm7/F, quietly on the stage. Notes that make no known chord show nothing. On in Perform unless you switch it off.</p>
    {slider('Rings shown',p.rings??6,1,12,rings=>edit(s,change,{rings:rings===6?undefined:rings}))}
    <p>How many past turns stay on the Score wheel.</p>
  </>
}
export function PieceParts({score:s,change,focus,named}:{score:Score;change:Change;focus?:PartFocus;named?:(part:string)=>void}){
  const p=s.piece!,voices=pieceVoices(s),off=(i:number)=>i>=3&&i-3>=voices
  return <PartMixer title="Piece parts" label="Piece part" names={pieceParts} parts={p.parts} solo={p.soloPart} defaults={piecePartDefaults}
    fresh={Object.values(p.parts??{}).some(x=>x.sound==='Grand Piano')?pieceDefaults.parts:undefined}
    off={off} reset="Reset piece part" edit={patch=>edit(s,change,patch)} focus={focus} named={named}
    note={i=><>{i===0?'Bass: the lowest written notes, leading every chord.':i===1?'Inner: the notes between the bass and the melody (the left hand’s chords).':i===2?'Melody: the highest written notes (the right hand).':'Voice '+(i-2)+': a variation voice over the ground.'}
      {off(i)?' Raise Variation voices in Rhythm to hear it.':''}</>}/>
}
