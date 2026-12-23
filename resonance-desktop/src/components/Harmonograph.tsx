import {useEffect,useState} from 'react'
import {keys,type Score} from '../engine/score.ts'
import {drawingPeriods,lineFades,maxPens,penDetunes,penParts,penPartDefaults,penRatios,penSymmetries,ratioSets,strikeModes,type Harmonograph,type PenPart} from '../engine/pendulum.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {InstrumentSelect} from './InstrumentOptions.tsx'
import {section} from './Jump.tsx'

// The Harmonograph arrangement's own controls (pendulum.ts, harmonograph.ts): the
// pendulums in Rhythm, the bass pen and register in Music, the parts in Parts and
// the drawing in Visuals.
type Change=(patch:Partial<Score>)=>void
export const penRegisters:[string,number,number][]=[['Low · E3 to A5',52,81],['Middle · G3 to D6',55,86],['High · C4 to G6',60,91],['Wide · G3 to G6',55,91]]
const name=(m:number)=>keys[m%12]+(Math.floor(m/12)-1)
const turnsName=(d:number)=>d?(d===.5?'½ turn':d%1?Math.floor(d)+'½ turns':d+(d===1?' turn':' turns'))+' a drawing':'None: the figure holds still'
function edit(s:Score,change:Change,patch:Partial<Harmonograph>){change({harmonograph:{...s.harmonograph!,...patch}})}
function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit='',step=1){
  return <label className="slider">{label}<Hint name={label}/><span className="accentText">{value}{unit}</span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>
}
export function PenRhythm({score:s,change}:{score:Score;change:Change}){
  const c=s.harmonograph!,set=ratioSets.find(r=>r.name===c.ratios)??ratioSets[0],turns=c.strike==='Turns'
  return <>
    <strong {...section('Pendulums')}>Pendulums</strong>
    {slider('Pens',c.pens,1,maxPens,pens=>edit(s,change,{pens}))}
    <label>Ratios<Hint name="Ratios"/><select value={set.name} onChange={e=>edit(s,change,{ratios:e.target.value})}>
      {ratioSets.map(r=><option key={r.name} value={r.name}>{r.name} · {r.use.map(j=>penRatios[j].a+':'+penRatios[j].b).join(', ')}</option>)}
    </select></label>
    <p>Each pen's two pendulums swing a musical ratio ({set.use.map(j=>penRatios[j].name.toLowerCase()+' '+penRatios[j].a+':'+penRatios[j].b).join(', ')}), drawn afresh each drawing from a fixed seeded order.</p>
    <label>Figure turn<Hint name="Figure turn"/><select value={c.detune} onChange={e=>edit(s,change,{detune:+e.target.value})}>
      {!(penDetunes as readonly number[]).includes(c.detune)&&<option value={c.detune}>{turnsName(c.detune)}</option>}
      {penDetunes.map(d=><option key={d} value={d}>{turnsName(d)}</option>)}
    </select></label>
    <p>One pendulum a little off its ratio makes the figure turn as it draws; each pen turns its own way. The rhythm drifts with it, and meets again where the figure returns.</p>
    <label>Strike at<Hint name="Strike at"/><select value={c.strike??'Crossings'} onChange={e=>edit(s,change,{strike:e.target.value==='Crossings'?undefined:e.target.value as Harmonograph['strike']})}>
      {strikeModes.map(m=><option key={m}>{m}</option>)}
    </select></label>
    <p>{turns?'A pen strikes where it turns back: x turns at the sides, y turns at the top and bottom.':'A pen strikes where it crosses a centre line: crossing the vertical line rings its x note, the horizontal line its higher y note.'} Strikes stop as the pens settle, near the end of each drawing.</p>
    <hr/><strong {...section('Drawings')}>Drawings</strong>
    <label>Drawing period<Hint name="Drawing period"/><select value={c.period} onChange={e=>edit(s,change,{period:+e.target.value})}>
      {!(drawingPeriods as readonly number[]).includes(c.period)&&<option value={c.period}>{c.period} s</option>}
      {drawingPeriods.map(n=><option key={n} value={n}>{n} s</option>)}
    </select></label>
    <p>The pendulums slow and the drawing shrinks toward the centre; after {c.period} s they are swung again with the next ratios and phases, and the chord moves. The sequence is fixed, so the whole piece can be recalled. The header counts the drawings.</p>
  </>
}
export function PenMusic({score:s,change}:{score:Score;change:Change}){
  const c=s.harmonograph!,register=penRegisters.find(([,lo,hi])=>lo===c.low&&hi===c.high)
  return <>
    <hr/><strong {...section('Harmonograph sound')}>Harmonograph sound</strong>
    <div className="row"><button aria-pressed={c.bass} onClick={()=>edit(s,change,{bass:!c.bass})}>Bass pen</button><Hint name="Bass pen"/></div>
    <p>A slow pendulum that strikes the chord's bass at each of its six turns a drawing, the first with the swing.</p>
    <label>Pen register<Hint name="Pen register"/><select value={register?register[0]:'own'} onChange={e=>{
      const r=penRegisters.find(([n])=>n===e.target.value)
      if(r)edit(s,change,{low:r[1],high:r[2]})
    }}>
      {!register&&<option value="own">{name(c.low)} to {name(c.high)}</option>}
      {penRegisters.map(([n])=><option key={n}>{n}</option>)}
    </select></label>
    <p>Each pen rings two notes a drawing, chord tones spread over this range: its x note below its y note, the inner pens below the outer ones.</p>
  </>
}
export function PenVisuals({score:s,change}:{score:Score;change:Change}){
  const c=s.harmonograph!
  return <>
    <strong {...section('Harmonograph view')}>Harmonograph view</strong>
    <div className="row"><button aria-pressed={c.rig!==false} onClick={()=>edit(s,change,{rig:c.rig===false?undefined:false})}>Show rig</button><Hint name="Show rig"/></div>
    <p>Each pen's two pendulums, faint at the foot of the stage: one swings side to side (x), one up and down (y). The gold one is the bass pen.</p>
    <label>Line fade<Hint name="Line fade"/><select value={c.fade??'Long'} onChange={e=>edit(s,change,{fade:e.target.value==='Long'?undefined:e.target.value as Harmonograph['fade']})}>
      {lineFades.map(f=><option key={f}>{f}</option>)}
    </select></label>
    {slider('Line width',c.width??1.2,.5,3,width=>edit(s,change,{width:width===1.2?undefined:width}),' px',.1)}
    <label>Symmetry<Hint name="Symmetry"/><select value={c.symmetry??1} onChange={e=>edit(s,change,{symmetry:+e.target.value===1?undefined:+e.target.value})}>
      {penSymmetries.map(n=><option key={n} value={n}>{n===1?'Off':n+' copies'}</option>)}
    </select></label>
    <p>Line fade sets how long a line stays (Short, Long, or the Whole drawing, as on paper). Symmetry draws rotated copies of the lines round the centre, a kaleidoscope; only the drawing changes.</p>
  </>
}
export function PenParts({score:s,change,focus,named}:{score:Score;change:Change;focus?:{group:number;n:number};named?:(part:string)=>void}){
  // A pen picked in Layers (scene rail) opens here.
  const [selected,select]=useState(focus?.group??0)
  useEffect(()=>{if(focus)select(focus.group)},[focus?.n])
  const c=s.harmonograph!,i=Math.min(selected,penParts.length-1)
  // Editing (App) names the open pen.
  useEffect(()=>named?.(penParts[i]),[i])
  const own=c.parts?.[i]??{},part={...penPartDefaults[i],...own},solo=c.soloPart===i
  const unused=i<4&&i>=c.pens||i===4&&!c.bass
  function set(values:PenPart,soloPart=c.soloPart){
    edit(s,change,{soloPart,parts:{...c.parts,[i]:{...own,...values}}})
  }
  return <div className="groupLayers">
    <strong {...section('Pens')}>Pens</strong>
    <label>Harmonograph part<Hint name="Harmonograph part"/>
      <select aria-label="Harmonograph part" value={i} onChange={e=>select(+e.target.value)}>
        {penParts.map((p,j)=><option key={p} value={j}>{p}{c.soloPart===j?' · solo':c.parts?.[j]?.muted?' · muted':j<4&&j>=c.pens||j===4&&!c.bass?' · off':''}</option>)}
      </select>
    </label>
    <div className="pair">
      <button aria-pressed={solo} onClick={()=>solo?edit(s,change,{soloPart:undefined}):set({muted:false},i)}>Solo</button>
      <button aria-pressed={!!part.muted} onClick={()=>set({muted:!part.muted},solo?undefined:c.soloPart)}>{part.muted?'Unmute':'Mute'}</button>
      <button disabled={c.soloPart===undefined} onClick={()=>edit(s,change,{soloPart:undefined})}>Clear solos</button>
    </div>
    <label>Part instrument<Hint name="Part instrument"/>
      <InstrumentSelect label="Part instrument" value={part.sound??'Inherit'} first="Inherit" set={v=>set({sound:v as PenPart['sound']})}/>
    </label>
    <div className="dials">
      <Dial label="Volume" min={0} max={100} unit="%" value={part.volume} set={volume=>set({volume})}/>
      <Dial label="Stereo pan" min={-100} max={100} value={part.pan} set={pan=>set({pan})}/>
    </div>
    <button onClick={()=>{
      const parts:Record<number,PenPart>={...c.parts}
      delete parts[i]
      edit(s,change,{parts:Object.keys(parts).length?parts:undefined,soloPart:solo?undefined:c.soloPart})
    }}>Reset pen</button>
    <p>{i<4?'Pen '+(i+1)+': its x crossings ring the lower note, its y crossings the higher one.':i===4?'Bass pen: the chord’s bass at each turn of a slow pendulum.':'Bed: the chord, softly, at each swing.'}
      {unused?i===4?' Turn on Bass pen in Music to hear it.':' Raise Pens in Rhythm to hear it.':''}</p>
  </div>
}
