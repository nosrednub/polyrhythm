import {useEffect,useRef,useState} from 'react'
import {Glyph} from './ShapePalette.tsx'
import {Hint} from './Hint.tsx'
import {keys,palettes,type Instrument,type Score} from '../engine/score.ts'
import {PieceOptions} from './PieceOptions.tsx'
import {libraryEntry,loadLibraryScore,libraryFailed} from '../pieces/index.ts'
import {pieceRegisters,pieceRhythms} from '../engine/piece.ts'
import {arrangementOf,voiceRange,unavailableChoice,unavailableFamily,progressionsFor,makeViews,makePaths,makeSymmetries,makePaces,makeSpaces,makeMotions,makeBackdrops,makeSwells,makeSteps,makeWays,
  melodyFamilies,bassFamilies,padChoices,moods,walkKinds,walkColours,ringFamilies,type MakeChoices,type MakeShape} from '../engine/create.ts'

// New scene: six steps that each change the open scene at once (App builds it
// with makeScene). Every step can be skipped: what is left open is drawn.
export interface Making {seed:number;choices:MakeChoices;step:number;calm:boolean;fails:string[];dropped:string[]}
const titles=['How it moves','Voices and symmetry','How they meet','Harmony','Sounds','Colour and light']
const notes=['Pick an arrangement and a view or path. The stage changes as you choose.',
  'How many voices, how many groups, and how the copies sit.',
  'Calm, lively or a long journey: the cycle and the speed. Start and strike points too.',
  'Key, mood and the chords: a progression or a Harmony walk.',
  'Instrument families for the melody, bass and pad, and the space around them.',
  'Palette, movement, background and lines. Name the scene, then Finish: everything stays editable in the tabs.']
// A piece's own words for the steps that differ.
const pieceNotes:Record<number,string>={1:'Which piece, whether voices vary it, and how many.',2:'The rhythm of the variation voices. They all meet again at each ground’s downbeat.',3:'How high the variation voices sing. The key and chords are the piece’s own.'}
type Set=<K extends keyof MakeChoices>(key:K,value:MakeChoices[K])=>void
export function Maker({making:m,score,set,go,skip,finish,cancel,listen}:{making:Making;score:Score;set:Set;go:(step:number)=>void;skip:()=>void
  finish:()=>void;cancel:()=>void;listen:(sound:Instrument,low:boolean)=>void}){
  const c=m.choices,a=arrangementOf(c.shape)??(score.conversation?'Conversation':score.harmonograph?'Harmonograph':score.piece?'Pieces':score.ensemble?'Patterns':'Voices')
  // What applies is judged on the motion chosen, or the one drawn when it is left open.
  const shown={...c,shape:c.shape??(score.conversation?'Iris' as const:score.harmonograph?'Rosette' as const:score.piece?'Wheel' as const:score.ensemble?score.ensemble.path:score.view??'Orbits'),
    way:c.way??(score.piece?.path==='Play'?'As written' as const:undefined)}
  const why=(what:Parameters<typeof unavailableChoice>[1])=>unavailableChoice(shown,what)
  const whyNot=(family:string)=>unavailableFamily(shown,family)
  // A choice row: Any (drawn) and each option; a reason disables an option.
  const chips=<K extends keyof MakeChoices>(key:K,options:readonly {value:MakeChoices[K];label:string;why?:string}[],any=true)=>
    <div className="choices">{any&&<button aria-pressed={c[key]===undefined} onClick={()=>set(key,undefined)}>Any</button>}
      {options.map(o=><button key={o.label} aria-pressed={c[key]===o.value} disabled={!!o.why} title={o.why} onClick={()=>set(key,o.value)}>{o.label}</button>)}
      {/* Touch shows no title: the reason is a line of its own. */}
      {[...new Set(options.map(o=>o.why).filter(Boolean))].map(w=><p key={w} className="makeWhy">{w}</p>)}</div>
  const tile=(shape:MakeShape)=><button key={shape} aria-label={'Motion '+shape} aria-pressed={c.shape===shape} onClick={()=>set('shape',shape)}><Glyph name={shape}/>{shape}</button>
  const [lo,hi]=voiceRange(a)
  const voices=score.conversation?score.conversation.rings.length:score.harmonograph?score.harmonograph.pens:score.piece?score.piece.voices:score.ensemble?score.ensemble.notes*score.ensemble.groups:score.count
  const groups=score.conversation?score.conversation.canons+1:score.ensemble?score.ensemble.groups:Math.max(1,score.ladderGroups?.filter(g=>g.kind!=='spread'||g.above).length??1)
  const slider=(key:'voices'|'groups',label:string,min:number,max:number,now:number)=>
    <MakeSlider key={key+label} label={label} min={min} max={max} now={now} value={c[key]} why={key==='voices'?why('voices'):undefined} commit={v=>set(key,v)}/>
  const listenTo=(sound:Instrument|undefined,low:boolean,label:string)=>sound&&<button className="listen" aria-label={'Listen to '+label} onClick={()=>listen(sound,low)}>▶</button>
  const family=(map:Record<string,unknown>,key:'melody'|'bass'|'pad',sound:(name:string)=>Instrument|undefined,low=false)=><div className="choices families">
    <button aria-pressed={c[key]===undefined} onClick={()=>set(key,undefined)}>Any</button>
    {Object.keys(map).map(name=><span key={name} className="famChoice">
      <button aria-pressed={c[key]===name} disabled={!!whyNot(name)} title={whyNot(name)} onClick={()=>set(key,name)}>{name}</button>{!whyNot(name)&&listenTo(sound(name),low,name)}</span>)}
    {[...new Set(Object.keys(map).map(whyNot).filter(Boolean))].map(w=><p key={w} className="makeWhy">{w}</p>)}</div>
  // A public-domain score's notes load first; choosing again, another motion or leaving New scene drops a late one.
  const [loading,load]=useState(''),[problem,setProblem]=useState(''),asked=useRef(0),shape=useRef(c.shape);shape.current=c.shape
  useEffect(()=>()=>{asked.current++},[])
  async function choosePiece(value:string){
    const ask=++asked.current,entry=libraryEntry(value)
    setProblem('');load(entry?value:'')
    if(!entry){set('piece',value?{id:value}:undefined);return}
    try{
      const read=await loadLibraryScore(entry.id)
      if(ask===asked.current&&shape.current==='Wheel')set('piece',{id:value,title:entry.title,score:read})
    }catch{if(ask===asked.current)setProblem(libraryFailed)}
    if(ask===asked.current)load('')
  }
  const step=m.step
  return <><div className="maker makerTop" data-step={makeSteps[step]}>
    <div className="makeHead">
      <strong><span className="makeTitle">New scene</span><Hint name="New scene"/></strong>
      <span className={'calmBadge '+(m.calm?'calm':'lively')} aria-live="polite" data-help="Calm badge"
        title={m.calm?'Meets the calm bar':'Livelier than the calm bar: '+m.fails.join(', ')}>{m.calm?'Calm':'Lively'}</span>
    </div>
    <div className="makeSteps" role="group" aria-label="New scene steps">{makeSteps.map((name,i)=>
      <button key={name} aria-label={'Step '+(i+1)+' · '+titles[i]} aria-current={i===step?'step':undefined} onClick={()=>go(i)}>{i+1}</button>)}</div>
  </div>
  <div className="editorBody maker makerBody" data-step={makeSteps[step]}>
    <h2>{step+1} · {titles[step]}</h2>
    <p>{a==='Pieces'&&pieceNotes[step]||notes[step]}</p>
    {m.dropped.length>0&&<p className="makeNote" role="note">Could not keep: {m.dropped.join(', ')}.</p>}
    <div className="makeBody">
    {step===0&&<>
      <small>Individual voices</small><div className="shapes makeTiles">{makeViews.map(tile)}</div>
      <small>Repeating groups</small><div className="shapes makeTiles">{makePaths.map(tile)}</div>
      <small>Conversation</small><div className="shapes makeTiles">{tile('Iris')}</div>
      <small>Harmonograph</small><div className="shapes makeTiles">{tile('Rosette')}</div>
      <small>Pieces</small><div className="shapes makeTiles">{tile('Wheel')}</div>
      <button className="makeAny" aria-pressed={!c.shape} onClick={()=>set('shape',undefined)}>Any motion</button>
    </>}
    {step===1&&a==='Harmonograph'&&<>
      {slider('voices','Pens',lo,hi,voices)}
      <p className="makeSummary">Now: {voices} {voices>1?'pens':'pen'}, each drawing its own figure. Symmetry and more are in Visuals.</p>
    </>}
    {step===1&&a==='Pieces'&&<>
      <label className="makeField"><span>Piece</span><select aria-label="New scene piece" value={loading||(c.piece?.id??'')} aria-busy={!!loading} onChange={e=>void choosePiece(e.target.value)}>
        <option value="">Any ground or figure</option><PieceOptions/></select></label>
      <p className="makeWhy" role="status">{problem||(loading?'Loading the score…':'')}</p>
      <small>How it plays</small>{chips('way',makeWays.map(v=>({value:v,label:v})))}
      {slider('voices','Variation voices',lo,hi,voices)}
      <p className="makeSummary">Now: {score.name.split(' · ')[0]}, {score.piece?.path==='Play'?'as written':voices+(voices===1?' voice':' voices')+' over it'}. Any plays a ground with variations and a score as written.</p>
    </>}
    {step===1&&a!=='Harmonograph'&&a!=='Pieces'&&<>
      {slider('voices',a==='Conversation'?'Rings':a==='Patterns'?'Notes':'Voices',lo,hi,voices)}
      {slider('groups',a==='Conversation'?'Voice and canons':'Groups',1,a==='Conversation'?5:6,groups)}
      {a==='Conversation'?<><small>Ring family</small>{chips('rings',ringFamilies.map(r=>({value:r,label:r})))}</>:<>
        <small>How copies sit</small>
        {chips('symmetry',makeSymmetries.map(v=>({value:v,label:v==='Octaves'?'Octave copies':v,why:why(v==='Arms'?'symmetry':v)})))}
      </>}
      <p className="makeSummary">Now: {voices} {a==='Conversation'?'rings':a==='Patterns'?'notes':'voices'} in {groups} {a==='Conversation'?(groups>1?'parts':'part'):groups>1?'groups':'group'}.</p>
    </>}
    {step===2&&<>
      {a==='Pieces'&&<><small>Variation rhythm</small>{chips('rhythm',pieceRhythms.map(r=>({value:r.name,label:r.name,why:why('voices')})))}</>}
      <small>Pace</small>{chips('pace',makePaces.map(v=>({value:v,label:v,why:why('pace')})))}
      <small>Start</small>{chips('start',(['Together','Apart'] as const).map(v=>({value:v,label:v,why:why('start')})))}
      <small>{a==='Patterns'?'Points per lap':'Points per turn'}</small>{chips('points',[1,2,3,4].map(v=>({value:v,label:String(v),why:why('points')})))}
      <p className="makeSummary">{a==='Pieces'?'The badge follows the piece as written: chords that change quickly read as Lively.':'Calm keeps the calm bar. Lively plays faster; more strike points can be livelier.'}</p>
    </>}
    {step===3&&a==='Pieces'&&<>
      <small>Variation register</small>{chips('register',pieceRegisters.map(([name])=>({value:name,label:name,why:why('voices')})))}
      <p className="makeWhy">Key, mood, progression and Harmony walk do not apply: the piece brings its own key and chords.</p>
    </>}
    {step===3&&a!=='Pieces'&&<>
      <label className="makeField"><span>Key</span><select aria-label="New scene key" value={c.key??-1} onChange={e=>set('key',+e.target.value<0?undefined:+e.target.value)}>
        <option value={-1}>Any</option>{keys.map((k,i)=><option key={k} value={i}>{k}</option>)}</select></label>
      <small>Mood</small>{chips('mood',moods.map(v=>({value:v,label:v})))}
      <label className="makeField"><span>Progression</span><select aria-label="New scene progression" value={c.walk?'':c.progression??''}
        onChange={e=>{set('progression',e.target.value||undefined)}} disabled={!!c.walk}>
        <option value="">Any</option>{progressionsFor(c.mood).map(p=><option key={p}>{p}</option>)}</select></label>
      <small>Or a Harmony walk</small>{chips('walk',walkKinds.map(v=>({value:v,label:v})))}
      {c.walk&&<>{chips('colour',walkColours.map(v=>({value:v,label:v})))}</>}
      <label className="makeCheck"><input type="checkbox" checked={!!c.bassLeads} disabled={!!why('bassLeads')}
        onChange={e=>set('bassLeads',e.target.checked||undefined)}/>Bass changes the chords</label>
    </>}
    {step===4&&<>
      <small>Melody</small>{family(melodyFamilies,'melody',n=>melodyFamilies[n].arp)}
      <small>Bass</small>{family(bassFamilies,'bass',n=>bassFamilies[n].voice,true)}
      <small>Pad</small>{family(padChoices,'pad',n=>padChoices[n].low,true)}
      <small>Space & depth</small>{chips('space',makeSpaces.map(v=>({value:v,label:v})))}
      <small>Chord swell</small>{chips('swell',makeSwells.map(v=>({value:v,label:v==='Off'?'No swell':v})))}
    </>}
    {step===5&&<>
      <small>Palette</small>
      <div className="choices swatches">{Object.entries(palettes).map(([name,colours])=>
        <button key={name} aria-label={'Palette '+name} aria-pressed={c.palette===name} onClick={()=>set('palette',name)}>
          <i style={{background:'linear-gradient(90deg,'+colours.join(',')+')'}}/>{name}</button>)}</div>
      <small>Movement</small>{chips('motion',makeMotions.map(v=>({value:v,label:v})))}
      <small>Backdrop</small>{chips('backdrop',makeBackdrops.map(v=>({value:v,label:v})))}
      <small>Lines</small>{chips('chains',[{value:true,label:'Chains'},{value:false,label:'No chains'}].map(o=>({...o,why:why('chains')})))}
      <small>Copies share rings</small>{chips('shareRings',[{value:true,label:'Share rings'},{value:false,label:'Own rings'}].map(o=>({...o,why:why('shareRings')})))}
      <small>Camera</small>{chips('camera',(['2D','3D'] as const).map(v=>({value:v,label:v,why:why('camera')})))}
      <label className="makeField"><span>Name</span><input aria-label="Scene name" maxLength={60} placeholder={score.name} value={c.name??''}
        onChange={e=>set('name',e.target.value||undefined)}/></label>
    </>}
    </div>
    <div className="makeFoot">
      <button onClick={cancel}>Cancel</button>
      <button aria-label="Previous step" disabled={!step} onClick={()=>go(step-1)}>Back</button>
      {step<5&&<button aria-label="Skip step" onClick={skip}>Skip</button>}
      {step<5?<button className="accent" aria-label="Next step" onClick={()=>go(step+1)}>Next</button>:
        <button className="accent" onClick={finish}>Finish</button>}
    </div>
  </div></>
}

// A slider that rebuilds the scene once, when it is let go (the native change event), not on every step of a drag.
function MakeSlider({label,min,max,now,value,why,commit}:{label:string;min:number;max:number;now:number;value?:number;why?:string;commit:(v:number)=>void}){
  const [held,hold]=useState<number>()
  const input=useRef<HTMLInputElement>(null),done=useRef(commit);done.current=commit
  useEffect(()=>{
    const el=input.current!,end=()=>{done.current(+el.value);hold(undefined)}
    el.addEventListener('change',end)
    return ()=>el.removeEventListener('change',end)
  },[])
  return <label className="makeSlider"><span>{label}</span><output>{why?'Off':<>{held??value??'Any'} · now {now}</>}</output>
    <input ref={input} type="range" aria-label={label} min={min} max={max} value={Math.max(min,Math.min(max,held??value??now))} disabled={!!why} onChange={e=>hold(+e.target.value)}/>{why&&<p className="makeWhy">{why}</p>}</label>
}
