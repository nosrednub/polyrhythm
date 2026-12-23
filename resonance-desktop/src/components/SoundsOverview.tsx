// Sounds in this scene (Music, under Instrument and Second voice): every part's instrument in one
// list, each with the same menu and ▶ list as everywhere else, so the whole scene can be
// re-voiced in one place. Individual voices: a menu per voice group sets every voice in it (Same
// sound for the whole group), with each voice inside. Repeating groups: a menu per group.
// Conversation: a menu per part. Harmonograph: a menu per pen, the bass pen and the bed. Then the sustained bass (its own organ-style patches) and shape layers: each shape's Shape instrument. Each row writes
// exactly what the menu it mirrors writes (Group part, Conversation part, Harmonograph part, Edit shapes).
import {artLayers,editShape,shapeSetting} from '../engine/art.ts'
import {layerGroups} from '../engine/stack.ts'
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
export function SoundsOverview({score:s,change,shape}:{score:Score;change:(patch:Partial<Score>)=>void;shape?:boolean}){
  const hub=useContext(SoundsContext)
  const stack=artLayers(s),main=stack.find(a=>!a.id),locked=!!main?.lock
  const shapes=stack.filter(a=>a.id&&a.content)
  const whole=<Hint name="Same sound for the whole group"/>
  let rows:React.ReactNode
  if(s.piece){
    const c=s.piece
    rows=layerGroups(s).map(g=>{
      const own=c.parts?.[g.index]??{},sound=own.sound??piecePartDefaults[g.index].sound
      return <label key={g.index} className="soundRow"><span>{g.name}</span>
        <InstrumentSelect label={'Sound of '+g.name} value={sound} first="Inherit" disabled={locked}
          set={v=>change({piece:{...c,parts:{...c.parts,[g.index]:{...own,sound:v as typeof own.sound}}}})}/></label>
    })
  }else if(s.harmonograph){
    const c=s.harmonograph
    rows=layerGroups(s).map(g=>{
      const own=c.parts?.[g.index]??{},sound=own.sound??penPartDefaults[g.index].sound
      return <label key={g.index} className="soundRow"><span>{g.name}</span>
        <InstrumentSelect label={'Sound of '+g.name} value={sound} first="Inherit" disabled={locked}
          set={v=>change({harmonograph:{...c,parts:{...c.parts,[g.index]:{...own,sound:v as typeof own.sound}}}})}/></label>
    })
  }else if(s.conversation){
    const c=s.conversation
    rows=layerGroups(s).map(g=>{
      const own=c.parts?.[g.index]??{},sound=own.sound??talkPartDefaults[g.index].sound
      return <label key={g.index} className="soundRow"><span>{g.name}</span>
        <InstrumentSelect label={'Sound of '+g.name} value={sound} first="Inherit" disabled={locked}
          set={v=>change({conversation:{...c,parts:{...c.parts,[g.index]:{...own,sound:v as typeof own.sound}}}})}/></label>
    })
  }else if(s.ensemble){
    const p=s.ensemble
    rows=Array.from({length:p.groups},(_,g)=>{
      const own=p.groupLayers?.[g]??{}
      return <label key={g} className="soundRow"><span>Group {g+1}</span>
        <InstrumentSelect label={'Sound of group '+(g+1)} value={own.sound??'Inherit'} first="Inherit" disabled={locked}
          set={v=>change({ensemble:{...p,groupLayers:{...p.groupLayers,[g]:{...own,sound:v as typeof own.sound}}}})}/></label>
    })
  }else{
    rows=voiceGroups(s).map((g,k)=>{
      const members=g.members
      const sounds=[...new Set(members.map(i=>s.layers[i].sound))],mixed=sounds.length>1
      const setAll=(v:string)=>{if(v!=='Mixed')change({layers:s.layers.map((l,i)=>members.includes(i)?{...l,sound:v as Layer['sound']}:l)})}
      return <div key={g.name+members[0]} className="soundGroup">
        <label className="soundRow"><span>{g.name}{k===0&&whole}</span>
          <InstrumentSelect label={'Same sound for '+g.name} value={mixed?'Mixed':sounds[0]} first={mixed?'Mixed':'Inherit'} disabled={locked} set={setAll}/></label>
        <details className="soundVoices"><summary>{members.length===1?'1 voice':members.length+' voices'}{mixed?' · mixed':''}</summary>
          {members.map(i=>{
            const l=s.layers[i],name=l.name||'Voice '+(i+1)
            return <label key={i} className="soundRow"><span>{name}</span>
              <InstrumentSelect label={'Sound of '+name} value={l.sound} first="Inherit" disabled={locked}
                set={v=>change({layers:s.layers.map((x,j)=>j===i?{...x,sound:v as Layer['sound']}:x)})}/></label>
          })}
          {mixed&&<button disabled={locked} onClick={()=>setAll('Inherit')}>All inherit</button>}
        </details>
      </div>
    })
  }
  return <div className="soundsOverview">
    <div className="row"><strong>Every sound in this scene</strong><Hint name="Sounds overview"/></div>
    {shapes.length>0&&<small className="soundOwner">{main?.title??'Main layer'}{locked?' · locked':''}</small>}
    {rows}
    {!!s.progression&&s.ensemble?.texture!=='Notes only'&&<><label className="soundRow"><span>Sustained bass</span>
      <select aria-label="Sustained bass" value={s.bassSound??'Pure sine'} onChange={e=>change({bassSound:e.target.value as Score['bassSound']})}>
        {Object.keys(bassPatches).map(v=><option key={v}>{v}</option>)}</select></label>
      <label className="soundRow"><span>Sustained pad</span><PadSelect label="Sustained pad" value={s.padSound} set={padSound=>change({padSound})}/></label></>}
    {shapes.map(a=><label key={a.id} className="soundRow"><span>{a.title}{a.lock?' · locked':''}<OwnMark state={shapeSetting(s,a,'sound')}/></span>
      <InstrumentSelect label={'Sound of '+a.title} value={a.content!.sound} disabled={!!a.lock}
        set={v=>change({stack:editShape(s,a.id,{sound:v as Score['sound']}).stack})}/></label>)}
    <p>{locked?'The main layer is locked: unlock it in Layers to change these. ':''}{shape?'Inherit plays the scene’s Instrument ('+nameOf(s.sound,hub)+'), not this shape’s.':'Inherit plays the Instrument above.'} ▶ plays each sound as you move through the list.</p>
  </div>
}
