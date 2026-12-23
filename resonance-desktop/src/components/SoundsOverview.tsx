// Sounds in this scene (Music, under Instrument and Second voice): every part's instrument in one
// list, each with the same menu and ▶ list as everywhere else, and S to hear it alone, so the whole
// scene can be re-voiced in one place. Individual voices: a menu per voice group sets every voice in it
// (Same sound for the whole group), with each voice inside. Repeating groups, Conversation, Harmonograph
// and Pieces: a menu per group, part or pen. Then the sustained bass and pad, which are the scene's.
// Several shapes: a heading each, front first as in Layers, the picked one open; a shape's list starts
// with its own Instrument. Each row writes what the menu it mirrors writes, to its own shape only, and
// S is the solo of Parts and Layers.
import {artLayers,editShape,shapeSetting,voiceSolo,type ArtLayer} from '../engine/art.ts'
import {soundsPlayed} from '../engine/inherit.ts'
import {layerGroups,setLayer,soloGroup,soloVoices} from '../engine/stack.ts'
import {talkPartDefaults} from '../engine/iris.ts'
import {penPartDefaults} from '../engine/pendulum.ts'
import {piecePartDefaults} from '../engine/piece.ts'
import {bassPatches,type Layer,type Score} from '../engine/score.ts'
import {useContext} from 'react'
import {InstrumentSelect,PadSelect,SoundsContext,nameOf} from './InstrumentOptions.tsx'
import {Hint} from './Hint.tsx'
import {OwnMark} from './Dial.tsx'

type Group={name:string;members:number[]}
// Voice groups of a clean ladder; otherwise the voices by role.
function voiceGroups(s:Score):Group[]{
  const bands=layerGroups(s)
  if(bands.length)return bands.map(g=>({name:g.name.split(' · ')[0],members:Array.from({length:g.size},(_,j)=>g.first+j)}))
  const roles=s.layers.slice(0,s.count).map(l=>l.role??'Melody')
  return (['Melody','Bass','Drum'] as const).map(role=>({name:role+' voices',members:[...roles.keys()].filter(i=>roles[i]===role)})).filter(g=>g.members.length)
}
// A Conversation's, a Harmonograph's or a piece's parts, stored alike: a part's sound, and the patch that changes it.
function partSound(c:Score,i:number):{sound:string;set:(v:string)=>Partial<Score>}{
  type Parts={parts?:Record<number,{sound?:string}>}
  const [key,defaults]=c.piece?['piece',piecePartDefaults] as const:c.harmonograph?['harmonograph',penPartDefaults] as const:['conversation',talkPartDefaults] as const
  const from=c[key] as Parts,own=from.parts?.[i]
  return {sound:own?.sound??defaults[i].sound,set:sound=>({[key]:{...from,parts:{...from.parts,[i]:{...own,sound}}}})}
}
// picked: the shape picked in Layers (0, the main layer).
export function SoundsOverview({score:s,change,picked}:{score:Score;change:(patch:Partial<Score>)=>void;picked:number}){
  const hub=useContext(SoundsContext),stack=artLayers(s),several=stack.length>1
  function rows(a:ArtLayer){
    const c=a.content??s,locked=!!a.lock,where=several?' in '+a.title:''
    // To this shape only: a shape's edit goes to its content, the main layer's to the scene.
    const write=(patch:Partial<Score>)=>change(a.content?{stack:editShape(s,a.id,patch).stack}:patch)
    // A solo sounds a muted shape again, as Solo in Layers does.
    const solo=(patch:Partial<Score>,on:boolean)=>{
      if(on||!a.mute)write(patch)
      else change(a.content?{stack:setLayer(s,a.id,{mute:false,content:{...a.content,...patch}})}:{...patch,stack:setLayer(s,a.id,{mute:false})})
    }
    const row=(name:React.ReactNode,label:string,value:string,set:(v:string)=>void,first?:string,alone?:{name:string;on:boolean;press:()=>void})=>
      <div className="soundLine"><label className="soundRow"><span>{name}</span>
        <InstrumentSelect label={label} value={value} first={first} inherit={c.sound} disabled={locked} set={set}/></label>
        {alone&&<button className="soundSolo" aria-pressed={alone.on} aria-label={'Solo '+alone.name+where} onClick={alone.press}>S</button>}</div>
    if(!c.piece&&!c.harmonograph&&!c.conversation&&!c.ensemble)return voiceGroups(c).map((g,k)=>{
      const members=g.members
      const sounds=[...new Set(members.map(i=>c.layers[i].sound))],mixed=sounds.length>1
      const setAll=(v:string)=>{if(v!=='Mixed')write({layers:c.layers.map((l,i)=>members.includes(i)?{...l,sound:v as Layer['sound']}:l)})}
      const alone=(name:string,of:number[])=>{const on=of.every(i=>c.layers[i].solo);return {name,on,press:()=>solo(soloVoices(c,of),on)}}
      return <div key={g.name+members[0]} className="soundGroup">
        {row(<>{g.name}{k===0&&a.id===picked&&<Hint name="Same sound for the whole group"/>}</>,'Same sound for '+g.name+where,mixed?'Mixed':sounds[0],setAll,mixed?'Mixed':'Inherit',alone(g.name,members))}
        <details className="soundVoices"><summary>{members.length===1?'1 voice':members.length+' voices'}{mixed?' · mixed':''}</summary>
          {members.map(i=>{
            const l=c.layers[i],name=l.name||'Voice '+(i+1)
            return <div key={i}>{row(name,'Sound of '+name+where,l.sound,v=>write({layers:c.layers.map((x,j)=>j===i?{...x,sound:v as Layer['sound']}:x)}),'Inherit',alone(name,[i]))}</div>
          })}
          {mixed&&<button disabled={locked} onClick={()=>setAll('Inherit')}>All inherit</button>}
        </details>
      </div>
    })
    return layerGroups(c).map(g=>{
      const p=c.ensemble,own=p?.groupLayers?.[g.index],name=g.name.split(' · ')[0]
      const part=p?{sound:own?.sound??'Inherit',set:(v:string):Partial<Score>=>({ensemble:{...p,groupLayers:{...p.groupLayers,[g.index]:{...own,sound:v as Layer['sound']}}}})}:partSound(c,g.index)
      return <div key={g.index}>{row(name,'Sound of '+(p?name.toLowerCase():name)+where,part.sound,v=>write(part.set(v)),'Inherit',{name,on:g.solo,press:()=>solo(soloGroup(c,g.index),g.solo)})}</div>
    })
  }
  // A heading names its sounds, and a solo inside it, which rests the other shapes.
  const soloed=(a:ArtLayer)=>{const c=a.content??s;return a.solo||layerGroups(c).some(g=>g.solo)||voiceSolo(c)}
  const main=stack.find(a=>!a.id)
  return <div className="soundsOverview">
    <div className="row"><strong>Every sound in this scene</strong><Hint name="Sounds overview"/></div>
    {several?[...stack].reverse().map(a=><details key={a.id} className="soundShape" open={a.id===picked}>
      <summary aria-current={a.id===picked||undefined}><span>{a.title}</span><small>{soloed(a)?'solo · ':''}{a.mute?'muted · ':''}{a.lock?'locked · ':''}{soundsPlayed(a.content??s).map(v=>nameOf(v,hub)).join(', ')}</small></summary>
      {a.content&&<div className="soundLine"><label className="soundRow"><span>Instrument<OwnMark state={shapeSetting(s,a,'sound')}/></span>
        <InstrumentSelect label={'Sound of '+a.title} value={a.content.sound} disabled={!!a.lock}
          set={v=>change({stack:editShape(s,a.id,{sound:v as Score['sound']}).stack})}/></label></div>}
      {rows(a)}
    </details>):main&&rows(main)}
    {!!s.progression&&s.ensemble?.texture!=='Notes only'&&<>{several&&<small className="soundOwner">Whole scene</small>}
      <div className="soundLine"><label className="soundRow"><span>Sustained bass</span>
        <select aria-label="Sustained bass" value={s.bassSound??'Pure sine'} onChange={e=>change({bassSound:e.target.value as Score['bassSound']})}>
          {Object.keys(bassPatches).map(v=><option key={v}>{v}</option>)}</select></label></div>
      <div className="soundLine"><label className="soundRow"><span>Sustained pad</span><PadSelect label="Sustained pad" value={s.padSound} set={padSound=>change({padSound})}/></label></div></>}
    <p>{several?(stack.some(a=>a.lock)?'A locked shape keeps its sounds: unlock it in Layers to change them. ':'')+'Inherit plays the shape’s Instrument; in '+main?.title+', the scene’s ('+nameOf(s.sound,hub)+').'
      :(main?.lock?'The main layer is locked: unlock it in Layers to change these. ':'')+'Inherit plays the Instrument above.'} ▶ plays each sound as you move through the list. S plays that part alone.</p>
  </div>
}
