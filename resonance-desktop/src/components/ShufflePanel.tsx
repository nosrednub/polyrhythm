import {useEffect,useRef} from 'react'
import {moods} from '../engine/discovery.ts'
import {maxArtLayers} from '../engine/art.ts'
import {arrangements,customised,fewestNotes,lendsRhythm,mostNotes,shuffleDefaults,type ShuffleSettings} from '../engine/shuffle.ts'
import {keys,maxVoices,type Score} from '../engine/score.ts'
import {Hint} from './Hint.tsx'
import {OpenDiscovery} from './OpenDiscovery.tsx'
import type {Link} from '../engine/share.ts'

// Shuffle options: steer the next Shuffle and keep parts of the open scene.
// Shuffle itself stays one tap; this panel only changes what it builds.
export function ShufflePanel({settings,change,score,layers,shuffle,more,addLayer,openLink,say,close}:{
  settings:ShuffleSettings;change:(s:ShuffleSettings)=>void;score:Score;layers:number
  shuffle:()=>void;more:()=>void;addLayer:()=>void;openLink:(link:Link)=>void;say:(message:string)=>void;close:()=>void
}){
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function away(e:PointerEvent|KeyboardEvent){
      const box=panel.current?.parentElement
      if(e instanceof KeyboardEvent?e.key==='Escape':box&&!box.contains(e.target as Node)&&!(e.target as Element).closest?.('.finder,.results'))close()
    }
    document.addEventListener('pointerdown',away)
    document.addEventListener('keydown',away)
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',away)}
  },[close])
  const set=(patch:Partial<ShuffleSettings>)=>change({...settings,...patch})
  const [low,high]=settings.notes,most=mostNotes()
  const rhythm=lendsRhythm(score)
  const keep=(name:string,on:boolean,patch:(v:boolean)=>Partial<ShuffleSettings>,note:string)=>
    <button className="keep" data-tool={name} aria-label={name} title={note} aria-pressed={on} onClick={()=>set(patch(!on))}>
      <span>{name}</span><small>{note}</small></button>
  return <div className="panel shufflePanel" ref={panel} role="dialog" aria-label="Shuffle options">
    <div className="row"><strong>Shuffle options</strong><button aria-label="Close shuffle options" onClick={close}>×</button></div>
    <p>Shuffle uses these every time, and they are kept in this browser. Each new scene stores them: Library recalls its number with them.</p>
    <OpenDiscovery openLink={openLink} say={say}/>
    <p>Type a number from a Discovery title, or paste a link someone shared. Share, beside Favorite, sends this scene.</p>
    <small>Mood<Hint name="Shuffle mood"/></small>
    <div className="chips shuffleMoods" role="group" aria-label="Mood" data-tool="Shuffle mood">
      {(['Any',...moods] as const).map(m=><button key={m} aria-pressed={settings.mood===m} onClick={()=>set({mood:m})}>{m}</button>)}
    </div>
    <small>Arrangement<Hint name="Arrangement"/></small>
    <div className="chips shuffleArrangement" role="group" aria-label="Arrangement" data-tool="Arrangement">
      {arrangements.map(a=><button key={a} aria-label={a} aria-pressed={settings.arrangement===a} disabled={settings.keepRhythm&&rhythm&&a==='Patterns'}
        onClick={()=>set({arrangement:a})}>{a==='Voices'?'Voices · own speeds':a==='Patterns'?'Patterns · repeated phrase':a}</button>)}
    </div>
    <label className="notesRange" data-tool="Notes range">Notes<Hint name="Notes range"/><output>{low===high?low:low+'–'+high}</output>
      <input type="range" aria-label="Fewest notes" min={fewestNotes} max={most} value={low}
        onChange={e=>{const v=+e.target.value;set({notes:[v,Math.max(v,high)]})}}/>
      <input type="range" aria-label="Most notes" min={fewestNotes} max={most} value={high}
        onChange={e=>{const v=+e.target.value;set({notes:[Math.min(low,v),v]})}}/>
    </label>
    <p className="notesCap">{most<maxVoices?'Up to '+most+' on this phone, where more can stutter.':'Up to '+most+', one per piano key.'} Past 30, voices add slower echoes of the scene’s waves and patterns add groups, so it stays calm.</p>
    <small>Keep from this scene<Hint name="Keep from this scene"/></small>
    <div className="keeps">
      {keep('Keep key',settings.keepKey,v=>({keepKey:v}),'Home note '+keys[score.root]+'; new chords')}
      {keep('Keep sound',settings.keepSound,v=>({keepSound:v}),'Instruments, mix, Resonance')}
      {keep('Keep look',settings.keepLook,v=>({keepLook:v}),'View, palette, light')}
      {keep('Keep rhythm',settings.keepRhythm,v=>({keepRhythm:v}),rhythm?'Speeds and cycle; voices only':'Needs a voices scene timed in seconds')}
    </div>
    <p className="randomNote">Randomize, beside Shuffle, keeps these too. It draws every other setting by chance, from a wider range than Shuffle.</p>
    <div className="row shuffleActions">
      <button className="accent" data-tool="Shuffle now" onClick={shuffle}>Shuffle now</button>
      <button data-tool="More like this" onClick={more}>More like this</button>
    </div>
    <p>More like this keeps this scene’s mood, arrangement, key and size, with a new number. A Conversation or Harmonograph stays one.</p>
    <div className="row shuffleActions">
      <button data-tool="Add as layer" disabled={layers>=maxArtLayers} onClick={addLayer}>Add as layer</button>
      <button disabled={!customised(settings)} onClick={()=>change({...shuffleDefaults,notes:[...shuffleDefaults.notes]})}>Reset options</button>
    </div>
    <p>{layers>=maxArtLayers?'This scene has '+maxArtLayers+' shape layers, the most it can hold.':
      'Add as layer shuffles a lighter scene and stacks it on this one as shape layer '+(layers+1)+' of '+maxArtLayers+': smaller, off-centre, slower and quieter, in this scene’s key and chords so it stays in tune. Undo removes it.'}</p>
  </div>
}
