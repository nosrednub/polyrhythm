import {useEffect,useRef,useState} from 'react'
import {Controls} from './components/Controls.tsx'
import {Player} from './engine/audio.ts'
import {keys,presets,surprise,type Score} from './engine/score.ts'
import {bank} from './engine/storage.ts'
import {mountOrbits} from './visualizers/orbits.ts'

export default function App(){
  const [player]=useState(()=>new Player(presets[0]))
  const [score,set]=useState(player.score)
  const [saved,setSaved]=useState<Score[]>([])
  const [slot,choose]=useState(0)
  const [playing,play]=useState(false),[zen,focus]=useState(false),[mute,silence]=useState(false)
  const [status,say]=useState('Tap Play to begin')
  const sky=useRef<HTMLCanvasElement>(null),timer=useRef<HTMLSpanElement>(null),bar=useRef<HTMLDivElement>(null)
  const all=[...presets,...saved]
  useEffect(()=>{
    const cleanup=mountOrbits(sky.current!,player,timer.current!,bar.current!)
    bank().then(setSaved).catch(()=>say('Preset storage unavailable'))
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')focus(false)}
    window.addEventListener('keydown',onKey)
    return ()=>{cleanup();player.dispose();window.removeEventListener('keydown',onKey)}
  },[player])
  function setScore(s:Score,restart=false){player.update(s,restart);set(s)}
  function load(n:number){
    const next=(n+all.length)%all.length
    choose(next);setScore(all[next],true);say('Loaded '+all[next].name)
  }
  async function toggle(){
    try{
      if(player.playing)player.pause()
      else await player.play()
      play(player.playing);say(player.playing?'Playing':'Paused')
    }catch{say('Audio unavailable. Check browser permissions.')}
  }
  async function save(){
    const name=window.prompt('Name this composition',score.name+' mix')?.trim()
    if(!name)return
    const copy={...score,name}
    try{
      const list=await bank(copy)
      setSaved(list);choose(presets.length+list.length-1);setScore(copy);say('Saved in this browser')
    }catch{say('Save failed. Check browser storage permissions.')}
  }
  return <main className={zen?'zen':''}>
    <header><strong><b>◎</b> Resonance</strong>
      <button onClick={()=>{choose(-1);setScore(surprise(score.volume),true);say('New composition')}}>Shuffle</button>
      <button onClick={()=>focus(true)}>Zen ⛶</button></header>
    <section>
      <div className="heading"><small>Harmonic orbits</small><h1>{score.name}</h1></div>
      <canvas ref={sky} aria-label="Harmonic orbits"/>
      <div className="stats">
        <div>{score.bpm}<small>BPM</small></div>
        <div><span ref={timer}/><small>Next alignment</small></div>
        <div>{keys[score.root]} {score.scale}<small>Tonality</small></div>
      </div>
      <div className="track"><div ref={bar}/></div>
      <footer>
        <button aria-label="Restart" onClick={()=>player.seek()}>↺</button>
        <button aria-label="Previous" onClick={()=>load(slot<0?all.length-1:slot-1)}>‹</button>
        <button className="play" onClick={toggle}>{playing?'Pause':'Play'}</button>
        <button aria-label="Next" onClick={()=>load(slot+1)}>›</button>
        <button onClick={()=>{player.muted=!mute;player.update(score);silence(!mute)}}>{mute?'Unmute':'Mute'}</button>
      </footer>
      <div role="status">{status}</div>
    </section>
    <aside>
      <small>Composition</small>
      <select aria-label="Preset" value={slot} onChange={e=>load(+e.target.value)}>
        {slot<0&&<option value={-1}>{score.name}</option>}
        {all.map((s,i)=><option key={i} value={i}>{i>=presets.length?'★ ':''}{s.name}</option>)}
      </select>
      <Controls score={score} change={patch=>setScore({...score,...patch})}/>
      <div className="row"><button onClick={()=>load(slot<0?0:slot)}>Reset preset</button>
      <button className="accent" onClick={save}>Save as preset</button></div>
    </aside>
    {zen&&<button className="exit" onClick={()=>focus(false)}>Exit Zen</button>}
  </main>
}
