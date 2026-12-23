import {useEffect,useState} from 'react'
import {timeLabel,keys,type Score} from '../engine/score.ts'
import {contextLengths,conversationDefaults,goldenAngle,maxRings,minRings,maxRingTurns,ringFamilies,ringFamily,ringFamilyOf,spiralChoices,talkParts,talkPartDefaults,talkTicks,threadModes,type Conversation,type ConversationPart} from '../engine/iris.ts'
import {talkClockOf,talkPart} from '../engine/voice.ts'
import {Hint} from './Hint.tsx'
import {Dial} from './Dial.tsx'
import {InstrumentSelect} from './InstrumentOptions.tsx'
import {section} from './Jump.tsx'

// The Conversation arrangement's own controls (iris.ts, voice.ts): the rings in
// Rhythm, the voice in Music, the parts in Parts and the view in Visuals.
type Change=(patch:Partial<Score>)=>void
const phraseChoices=[40,48,60,72,90,120]
export const voiceRegisters:[string,number,number][]=[['Low · C3 to G5',48,79],['Middle · G3 to C6',55,84],['High · C4 to G6',60,91]]
const name=(m:number)=>keys[m%12]+(Math.floor(m/12)-1)
function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit=''){
  return <label className="slider">{label}<Hint name={label}/><span className="accentText">{value}{unit}</span>
    <input type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>
}
function edit(s:Score,change:Change,patch:Partial<Conversation>){change({conversation:{...s.conversation!,...patch}})}
// Rings for a new count: the family's own run, or the user's turns cut or extended by one more each.
function ringsFor(c:Conversation,n:number){
  const family=ringFamilyOf(c.rings)
  if(family)return ringFamily(family,n)
  const out=c.rings.slice(0,n)
  for(let t=Math.max(...out)+1;out.length<n&&t<=maxRingTurns;t++)if(!out.includes(t))out.push(t)
  return out
}
export function TalkRhythm({score:s,change}:{score:Score;change:Change}){
  const c=s.conversation!,clock=talkClockOf(s),spb=60/s.bpm,family=ringFamilyOf(c.rings)
  const most=family?ringFamily(family,maxRings).length:maxRings
  const phrase=Math.round(clock.P*spb)
  // Ticks are the Ticks part (Parts): on is unmuted, the level its volume.
  const ticks=talkPart(s,talkTicks)
  const tick=(values:ConversationPart)=>edit(s,change,{parts:{...c.parts,[talkTicks]:{...c.parts?.[talkTicks],...values}}})
  return <>
    <strong {...section('Iris')}>Iris</strong>
    {slider('Rings',c.rings.length,minRings,Math.max(most,c.rings.length),n=>{const rings=ringsFor(c,n);edit(s,change,{rings,agree:Math.min(c.agree,rings.length)})})}
    <label>Ring turns<Hint name="Ring turns"/><select value={family??'Own'} onChange={e=>{
      const rings=ringFamily(e.target.value as typeof ringFamilies[number],c.rings.length)
      edit(s,change,{rings,agree:Math.min(c.agree,rings.length)})
    }}>
      {!family&&<option value="Own">Your own</option>}
      {ringFamilies.map(f=><option key={f}>{f}</option>)}
    </select></label>
    <p>Turns a phrase, inside out: {c.rings.join(' ')}.</p>
    {slider('Agreement',c.agree,2,c.rings.length,agree=>edit(s,change,{agree}),' rings')}
    <p>A note sounds where {c.agree} or more rings cross the line together: {clock.N} {clock.N===1?'note':'notes'} a phrase. Every ring meeting at once ends the phrase and moves the chord.</p>
    <div className="row"><button aria-pressed={!ticks.muted} onClick={()=>tick({muted:!ticks.muted})}>Ticks</button><Hint name="Ticks"/></div>
    {slider('Tick level',ticks.volume,0,100,volume=>tick({volume}),'%')}
    <p>Ticks: a soft tap when a ring crosses the line on its own. Off by default.</p>
    <hr/><strong {...section('Conversations')}>Conversations</strong>
    <label>Context length<Hint name="Context length"/><select value={c.context} onChange={e=>edit(s,change,{context:+e.target.value})}>
      {contextLengths.map(n=><option key={n} value={n}>{n} notes</option>)}
    </select></label>
    <label>Phrase length<Hint name="Phrase length"/><select value={phraseChoices.includes(phrase)?phrase:'own'} onChange={e=>{if(e.target.value!=='own')edit(s,change,{phrase:+e.target.value===40?undefined:+e.target.value})}}>
      {!phraseChoices.includes(phrase)&&<option value="own">{timeLabel(clock.P*spb)}</option>}
      {phraseChoices.map(n=><option key={n} value={n}>{n} s</option>)}
    </select></label>
    <p>A conversation is {clock.S} {clock.S===1?'phrase':'phrases'} ({clock.S*clock.N} notes), then a singing bowl and about 8 s of held silence: {timeLabel(clock.T*spb)} in all. The next one begins from the next seed, so the whole piece can be recalled. One chord a phrase{phrase<40?'; the calm bar likes 40 s or longer.':'.'}</p>
  </>
}
export function TalkMusic({score:s,change}:{score:Score;change:Change}){
  const c=s.conversation!,register=voiceRegisters.find(([,lo,hi])=>lo===c.low&&hi===c.high)
  return <>
    <hr/><strong {...section('Conversation voice')}>Conversation voice</strong>
    {slider('Temperature',c.temperature,0,100,temperature=>edit(s,change,{temperature}))}
    <p>Each note is drawn from a cloud of chord tones and nearby notes, weighed by voice leading: steps, no leap after a leap, tension resolving. Low Temperature takes the likeliest; high lets unlikely notes through.</p>
    {slider('Canons',c.canons,0,4,canons=>edit(s,change,{canons}))}
    <p>The voice again, quieter and wider: an octave up 5 beats later, a fifth up after 3, an octave down after 8, a tenth up after 13. A canon note that would double or rub what sounds with it stays silent.</p>
    <label>Voice register<Hint name="Voice register"/><select value={register?register[0]:'own'} onChange={e=>{
      const r=voiceRegisters.find(([n])=>n===e.target.value)
      if(r)edit(s,change,{low:r[1],high:r[2]})
    }}>
      {!register&&<option value="own">{name(c.low)} to {name(c.high)}</option>}
      {voiceRegisters.map(([n])=><option key={n}>{n}</option>)}
    </select></label>
  </>
}
export function TalkVisuals({score:s,change}:{score:Score;change:Change}){
  const c=s.conversation!,spiral=c.spiral??goldenAngle
  return <>
    <strong {...section('Conversation view')}>Conversation view</strong>
    <label>Spiral angle<Hint name="Spiral angle"/><select value={spiralChoices.find(a=>Math.abs(a-spiral)<1e-6)??'own'} onChange={e=>{
      const a=+e.target.value
      edit(s,change,{spiral:Math.abs(a-goldenAngle)<1e-9?undefined:a})
    }}>
      {!spiralChoices.some(a=>Math.abs(a-spiral)<1e-6)&&<option value="own">{spiral}°</option>}
      {spiralChoices.map(a=><option key={a} value={a}>{Math.abs(a-goldenAngle)<1e-9?'Golden · 137.5°':a+'°'}</option>)}
    </select></label>
    <p>Each note becomes a seed round the iris, the next one this far round: the golden angle packs them as a sunflower does; the others draw spokes and spirals.</p>
    <label>Attention threads<Hint name="Attention threads"/><select value={c.threads??'Subtle'} onChange={e=>edit(s,change,{threads:e.target.value==='Subtle'?undefined:e.target.value as Conversation['threads']})}>
      {threadModes.map(m=><option key={m}>{m}</option>)}
    </select></label>
    <p>When a note sounds, threads reach back to earlier notes: gold to the bass note, teal to the notes just before, violet to the last time this pitch was heard. Trail sets how long they stay.</p>
    <div className="row"><button aria-pressed={c.lattice!==false} onClick={()=>edit(s,change,{lattice:c.lattice===false?undefined:false})}>Lattice</button><Hint name="Lattice"/></div>
    <p>A faint map of harmony behind the iris: fifths across, thirds on the slants, every major or minor chord a triangle. The current chord's triangle glows and the field drifts to keep it behind the iris; the gold line is the path walked.</p>
  </>
}
export function TalkParts({score:s,change,focus,named}:{score:Score;change:Change;focus?:{group:number;n:number};named?:(part:string)=>void}){
  // A part picked in Layers (scene rail) opens here.
  const [selected,select]=useState(focus?.group??0)
  useEffect(()=>{if(focus)select(focus.group)},[focus?.n])
  const c=s.conversation!,i=Math.min(selected,talkParts.length-1)
  // Editing (App) names the open part.
  useEffect(()=>named?.(talkParts[i]),[i])
  const own=c.parts?.[i]??{},part={...talkPartDefaults[i],...own},solo=c.soloPart===i
  const unused=i>=1&&i<=4&&i>c.canons
  function set(values:ConversationPart,soloPart=c.soloPart){
    edit(s,change,{soloPart,parts:{...c.parts,[i]:{...own,...values}}})
  }
  return <div className="groupLayers">
    <strong {...section('Conversation parts')}>Conversation parts</strong>
    <label>Conversation part<Hint name="Conversation part"/>
      <select aria-label="Conversation part" value={i} onChange={e=>select(+e.target.value)}>
        {talkParts.map((p,j)=><option key={p} value={j}>{p}{c.soloPart===j?' · solo':c.parts?.[j]?.muted?' · muted':j>=1&&j<=4&&j>c.canons?' · off':''}</option>)}
      </select>
    </label>
    <div className="pair">
      <button aria-pressed={solo} onClick={()=>solo?edit(s,change,{soloPart:undefined}):set({muted:false},i)}>Solo</button>
      <button aria-pressed={!!part.muted} onClick={()=>set({muted:!part.muted},solo?undefined:c.soloPart)}>{part.muted?'Unmute':'Mute'}</button>
      <button disabled={c.soloPart===undefined} onClick={()=>edit(s,change,{soloPart:undefined})}>Clear solos</button>
    </div>
    <label>Part instrument<Hint name="Part instrument"/>
      <InstrumentSelect label="Part instrument" value={part.sound??'Inherit'} first="Inherit" inherit={s.sound} set={v=>set({sound:v as ConversationPart['sound']})}/>
    </label>
    <div className="dials">
      <Dial label="Volume" min={0} max={100} unit="%" value={part.volume} set={volume=>set({volume})}/>
      <Dial label="Stereo pan" min={-100} max={100} value={part.pan} set={pan=>set({pan})}/>
    </div>
    <button onClick={()=>{
      // Back to how a new conversation has it: Ticks off.
      const parts:Record<number,ConversationPart>={...c.parts},fresh=conversationDefaults.parts?.[i]
      if(fresh)parts[i]={...fresh};else delete parts[i]
      edit(s,change,{parts:Object.keys(parts).length?parts:undefined,soloPart:solo?undefined:c.soloPart})
    }}>Reset part</button>
    <p>{[
      'The voice: one note wherever enough rings agree.',
      'Canon 1: the voice an octave up, 5 beats later.','Canon 2: a fifth up, 3 beats later.','Canon 3: an octave down, 8 beats later.','Canon 4: a tenth up, 13 beats later.',
      'Ticks: a soft tap when a ring crosses the line on its own. Off by default; turn them on in Rhythm. Inherit plays a soft woody tock; choose an instrument to hear it as a note.',
      'Root: the chord’s bass note at the start of every phrase, leading each change.','Bed: an open chord at the start of every phrase.','Bowl: a singing bowl at each release and rebirth.'][i]}
      {unused?' Raise Canons in Music to hear it.':''}</p>
  </div>
}
