import {useState} from 'react'
import {chordLength,keys,playbackBpm,timeLabel,type Score} from '../engine/score.ts'
import {parseProgression,progressionExamples,voiceLead} from '../engine/chords.ts'
import {progressionText,applyProgression} from '../engine/progression.ts'
import {Hint} from './Hint.tsx'

// A chord span outside a menu's fractions (a discovery's bass clock, an older
// scene) gets its own selected entry, so the menu never names a wrong span.
export function spanChoice(span:number,listed:number[],unit:string){
  const near=listed.find(v=>Math.abs(v-span)<1e-9)
  if(near!==undefined)return {value:near,extra:false}
  const n=Math.round(1/span),m=Math.round(span)
  const name=Math.abs(1/span-n)<1e-9?'1/'+n+' '+unit:Math.abs(span-m)<1e-9?m+' '+unit+'s':undefined
  return {value:span,extra:true,name}
}

// Change chord, When a run comes home (Score.chordRuns), for voices and repeating groups: the runs that make a chord
// of 40 s to three minutes, one run where it is longer than that, and the scene's own.
const runCounts=[1,2,3,4,6,8,12,16,24,32,48,64]
export function RunOptions({score:s}:{score:Score}){
  const one=chordLength({...s,chordRuns:1})*60/playbackBpm(s),fit=runCounts.filter(n=>n*one>=40-1e-6&&n*one<=180).slice(0,5)
  const list=[...new Set([...fit.length?fit:[one<40?64:1],...s.chordRuns?[s.chordRuns]:[]])].sort((a,b)=>a-b)
  return <optgroup label="When a run comes home">{list.map(n=><option key={n} value={'run'+n}>Every {n>1?n+' runs':'run'} · {timeLabel(n*one)}</option>)}</optgroup>
}
// What a choice of Change chord writes: a number of runs, or a share of the cycle.
export function chordClock(value:string):Partial<Score>{return value.startsWith('run')?{chordRuns:+value.slice(3)}:{chordSpan:+value,chordRuns:undefined}}

export function Progression({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const current=progressionText(s)
  return <details>
    <summary>Write progression</summary>
    <ProgressionForm key={current+s.root+s.scale} score={s} seed={current} change={change}/>
  </details>
}

function ProgressionForm({score:s,seed,change}:{score:Score;seed:string;change:(patch:Partial<Score>)=>void}){
  const [text,edit]=useState(seed),[smooth,setSmooth]=useState(true)
  const {chords,errors}=parseProgression(text,s.root,s.scale)
  const tones=smooth&&chords.length?voiceLead(chords):chords.map(c=>c.tones)
  const valid=!errors.length&&chords.length>0
  return <form className="voicing" onSubmit={e=>{
    e.preventDefault()
    const patch=applyProgression(s,text,smooth)
    if(patch)change(patch)
  }}>
    <label>Progression text<Hint name="Progression text"/><input aria-label="Progression text" type="text" value={text}
      placeholder="I–IV–V–I or Am G C F" maxLength={600} onChange={e=>edit(e.target.value)}/></label>
    <div className="pair">
      <label>Examples<Hint name="Examples"/><select aria-label="Examples" value="" onChange={e=>{if(e.target.value)edit(e.target.value)}}>
        <option value="">Choose…</option>
        {progressionExamples.map(x=><option key={x.text} value={x.text}>{x.name} · {x.text}</option>)}
      </select></label>
      <label>Voice leading<Hint name="Voice leading"/><select aria-label="Voice leading" value={smooth?'Smooth':'As written'}
        onChange={e=>setSmooth(e.target.value==='Smooth')}>
        <option>Smooth</option><option>As written</option>
      </select></label>
    </div>
    <p>Chord names (Dm7, B♭maj7, Csus4, C/E) or numerals in the current key (I, ii7, V7, ♭VII, viiø7). Uppercase numerals are major, lowercase minor. Smooth keeps shared notes in place between chords.</p>
    {valid
      ?<p className="chordPreview">{chords.map((c,i)=>c.name+' ('+tones[i].map(t=>keys[((c.root+t)%12+12)%12]).join(' ')+')').join('　')}</p>
      :<p role="alert">{errors.length?errors.map(e=>e.error).join(' · '):'Enter at least one chord.'}</p>}
    <button disabled={!valid} className="accent">Apply progression</button>
  </form>
}
