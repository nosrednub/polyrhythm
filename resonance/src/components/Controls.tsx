import {cycleBeats,maxTurns,turns,rate} from '../engine/rhythm.ts'
import {useState} from 'react'
import {keys,scales,instruments,palettes,timeLabel,note,type Layer,type Score} from '../engine/score.ts'

export function Controls({score:s,change}:{score:Score;change:(patch:Partial<Score>)=>void}){
  const [tab,setTab]=useState('Orbits')
  const [selected,select]=useState(0)
  const i=Math.min(selected,s.count-1),l=s.layers[i]
  const layer=(patch:Partial<Layer>)=>change({layers:s.layers.map((v,j)=>i===j?{...v,...patch}:v)})
  function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit='%'){
    return <label className="slider">{label}<span className="accentText">{value}{unit}</span>
      <input type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>
  }
  function range(key:keyof Score,label:string,min=0,max=100,unit='%'){
    return slider(label,Number(s[key]),min,max,v=>change({[key]:v}),unit)
  }
  function field(key:keyof Score,label:string,values:readonly (string|number)[],names?:string[]){
    return <label>{label}<select value={String(s[key])} onChange={e=>change({[key]:values[e.target.selectedIndex]})}>
      {values.map((v,j)=><option key={v} value={v}>{names?.[j]??v}</option>)}</select></label>
  }
  const cycles=[16,32,64,128,256,480,512,600,1024]
  const midi=note(s,i,0).midi
  return <>
    <nav>{['Orbits','Music','Layers','Visuals'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {tab==='Orbits'&&<>
      {range('bpm','Master tempo',40,160,' BPM')}{range('count','Orbital voices',2,12,'')}
      <label>Cycle length<select value={s.seconds?'custom':s.cycle} onChange={e=>{
        const value=e.target.value
        change(value==='custom'?{seconds:Math.max(8,Math.round(s.cycle*60/s.bpm))}:{cycle:+value,seconds:undefined})
      }}>
        {cycles.map(n=><option key={n} value={n}>{n} beats · {timeLabel(n*60/s.bpm)}</option>)}
        <option value="custom">Custom duration</option>
      </select></label>
      {s.seconds&&<Duration key={s.seconds} seconds={s.seconds} apply={seconds=>change({seconds})}/>}
      <p>{s.seconds?'Tempo sets the automatic turn count while duration stays fixed. ':'Longer cycles slow the drift. '}
        Adjust individual turns in Layers.</p>
      {s.layers.some(v=>v.turns!==undefined)&&<button onClick={()=>change({layers:s.layers.map(v=>({...v,turns:undefined}))})}>Restore automatic speeds</button>}
      {range('chaos','Chaos')}{range('harmony','Harmony')}
    </>}
    {tab==='Music'&&<>
      <div className="pair">{field('root','Key',keys.map((_,j)=>j),keys)}{field('octave','Base octave',[2,3,4])}</div>
      {field('scale','Scale',Object.keys(scales))}{field('sound','Instrument',instruments)}
      {field('mode','Melodic motion',['Fixed','Rise','Fall','Bounce','Wander'])}
      {range('attack','Attack',3,900,' ms')}{range('release','Release',150,6000,' ms')}
      {range('space','Reverb')}{range('delay','Delay')}
    </>}
    {tab==='Layers'&&<>
      <div className="voices">{s.layers.slice(0,s.count).map((v,j)=>
        <button key={j} style={{color:palettes[s.palette][j%palettes[s.palette].length],opacity:v.muted?.5:1}}
          aria-pressed={i===j} onClick={()=>select(j)}>{j+1}</button>)}</div>
      <div className="row"><strong>Voice {i+1} · {keys[midi%12]}{Math.floor(midi/12)-1}</strong>
        <button onClick={()=>layer({muted:!l.muted})}>{l.muted?'Unmute':'Mute'}</button></div>
      <label>Instrument<select value={l.sound} onChange={e=>layer({sound:e.target.value as Layer['sound']})}>
        {['Inherit',...instruments].map(v=><option key={v}>{v}</option>)}</select></label>
      {slider('Volume',l.volume,0,100,volume=>layer({volume}))}
      {slider('Scale degree index',l.degree,0,11,degree=>layer({degree}),'')}
      {slider('Stereo pan',l.pan,-100,100,pan=>layer({pan}))}
      <label>Turns per cycle <span className="accentText">{(rate(s,i)*s.bpm).toFixed(2)} RPM</span>
        <input type="number" min={1} max={maxTurns(s)} key={i+'-'+turns(s,i)+'-'+cycleBeats(s)}
          defaultValue={turns(s,i)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
          onBlur={e=>{
            const input=e.currentTarget
            if(input.value && input.validity.valid && input.valueAsNumber!==turns(s,i))layer({turns:input.valueAsNumber})
            else input.value=String(turns(s,i))
          }}/>
      </label>
      {l.turns===undefined?<p>Automatic · one extra turn per successive orbit</p>:
        <button onClick={()=>layer({turns:undefined})}>Use automatic speed</button>}
      {l.turns && l.turns>maxTurns(s)?<p>Limited to 180 RPM for this cycle. Saved turns: {l.turns}.</p>:null}
      {slider('Start phase',l.phase,0,359,phase=>layer({phase}),'°')}
      <p>Use zero phase on every layer for exact alignment. Harmony favors stacked thirds.</p>
    </>}
    {tab==='Visuals'&&<>
      {field('palette','Palette',Object.keys(palettes))}{range('ellipse','Orbit flattening',0,50)}
      {range('trail','Light trails')}{range('glow','Bloom')}{range('links','Constellation lines')}
      <p>Tap a planet to hear its starting note. Use Zen for an unobstructed view.</p>
    </>}
    <hr/>{range('volume','Master volume')}
  </>
}

function Duration({seconds,apply}:{seconds:number;apply:(n:number)=>void}){
  const [draft,setDraft]=useState(String(seconds))
  return <form onSubmit={e=>{e.preventDefault();apply(Number(draft))}}>
    <label>Duration in seconds <span className="accentText">{timeLabel(seconds)}</span>
      <input type="number" required min={8} max={3600} value={draft} onChange={e=>setDraft(e.target.value)}/>
    </label>
    <div className="row">
      {[30,300,600,3600].map(n=><button type="button" key={n} aria-pressed={seconds===n}
        onClick={()=>{setDraft(String(n));apply(n)}}>{n<60?'30s':n/60+'m'}</button>)}
      <button className="accent">Apply</button>
    </div>
  </form>
}
