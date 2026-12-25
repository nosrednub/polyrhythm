import {useContext,useEffect,useState} from 'react'
import {Hint} from './Hint.tsx'
import {Fold} from './Fold.tsx'
import {InstrumentSelect} from './InstrumentOptions.tsx'
import {SoundsContext,nameOf} from './soundHub.ts'
import {voicingName,type Score} from '../engine/score.ts'
import {channelModes,knobTargets,routes,type ChannelMode,type MidiLink,type Route} from '../engine/midi.ts'

// Mix → MIDI: a keyboard or controller in (play, record chords, knobs) and notes out to a DAW.
// The link lives in App for the whole session; this panel only shows and changes it.
export function Midi({link,score,connect,write,say}:{link:MidiLink;score:Score;connect:()=>void
  write:(mode:'append'|'replace')=>void;say:(message:string)=>void}){
  const [,render]=useState(0)
  const hub=useContext(SoundsContext)
  useEffect(()=>link.watch(()=>render(n=>n+1)),[link])
  const s=link.settings,on=link.state==='on'
  const inputs=link.inputs(),outputs=link.outputs()
  const channels=Array.from({length:16},(_,i)=>i+1)
  const status={off:'Not connected.',asking:'Waiting for the browser to allow MIDI…',on:'Connected · '+inputs.length+(inputs.length===1?' input · ':' inputs · ')+outputs.length+(outputs.length===1?' output':' outputs'),
    denied:link.note,unsupported:'This browser has no Web MIDI. Use Chrome, Edge or Firefox on a computer.'}[link.state]
  return <Fold main name="MIDI" holds="Keyboard, Pianoteq, DAW">
    <p>Play the scene’s sounds from a MIDI keyboard, record chords into Music, turn knobs to move Feel and Mix, or send every note to a DAW. Settings stay in this browser, not in the scene.</p>
    <div className="row"><button className={on?'':'accent'} onClick={connect}>Connect MIDI</button><Hint name="Connect MIDI"/></div>
    <p className="midiStatus">{status}</p>
    {on&&<>
      <small>Keyboard in</small>
      <label>MIDI input<Hint name="MIDI input"/><select value={s.input} onChange={e=>link.set({input:e.target.value})}>
        <option value="">All inputs</option>
        {s.input&&!inputs.some(p=>p.name===s.input)&&<option value={s.input}>{s.input} · not found</option>}
        {inputs.map(p=><option key={p.id} value={p.name??''}>{p.name}</option>)}
      </select></label>
      {/* Your sounds and ▶ as in every instrument menu; Scene instrument plays what Inherit plays. */}
      <label>Keyboard sound<Hint name="Keyboard sound"/><InstrumentSelect label="Keyboard sound" value={s.sound||'Scene'} first="Scene"
        firstLabel={'Scene instrument · '+nameOf(score.sound,hub)} firstPlays inherit={score.sound} set={v=>link.set({sound:v==='Scene'?'':v})}/></label>
      <p>Play over the scene. Velocity and the sustain pedal work. Press Play first to hear the scene too.</p>
      <div className="row">
        <button aria-pressed={link.recording} onClick={()=>{link.record(!link.recording);say(link.recording?'Recording chords: hold each chord, then let go':'Chord recording off')}}>Record chords</button>
        <button aria-pressed={link.live} onClick={()=>{link.playInto(!link.live);say(link.live?'Hold a chord to make it the chord playing now':'Chords into the scene off')}}>Play chords into scene</button>
      </div>
      <p>{link.live?'Each chord you hold replaces the chord playing now. It is an edit: Undo or Reset preset brings the old one back.':
        'Record chords lists each chord you hold and let go. Notes played one at a time are left out.'}</p>
      {(link.recording||link.captured.length>0)&&<p className="chordPreview midiChords">{link.captured.length?link.captured.map(voicingName).join('　'):'No chords yet'}</p>}
      <div className="row midiActions">
        <button disabled={!link.captured.length} onClick={()=>write('append')}>Add to progression</button>
        <button disabled={!link.captured.length} onClick={()=>write('replace')}>Replace progression</button>
        <button disabled={!link.captured.length} onClick={()=>link.undoChord()}>Undo chord</button>
      </div>
      <details className="midiKnobs">
        <summary>Knobs and faders</summary>
        <p>Press Learn, then move a knob or fader. Each keyboard keeps its own map in this browser. A knob sweep is one Undo step.</p>
        {knobTargets.map(t=>{
          const k=link.knobs[t],learning=link.learning===t
          return <div className="row knob" key={t}><span>{t}</span><small>{learning?'Move a knob…':k?'CC '+k.cc+' · ch '+(k.channel+1):'Not mapped'}</small>
            <button aria-label={'Learn '+t} aria-pressed={learning} onClick={()=>link.learn(learning?undefined:t)}>Learn</button>
            <button aria-label={'Forget '+t} disabled={!k} onClick={()=>link.forget(t)}>×</button></div>
        })}
      </details>
      <hr/><small>Notes out to a DAW</small>
      <label>MIDI output<Hint name="MIDI output"/><select value={s.output} onChange={e=>link.set({output:e.target.value})}>
        <option value="">None</option>
        {s.output&&!outputs.some(p=>p.name===s.output)&&<option value={s.output}>{s.output} · not found</option>}
        {outputs.map(p=><option key={p.id} value={p.name??''}>{p.name}</option>)}
      </select></label>
      {!!s.output&&s.output===s.input&&<p role="alert">Input and output are the same port, so notes loop back. Choose another input.</p>}
      <label>Note routing<Hint name="Note routing"/><select value={s.route} onChange={e=>link.set({route:e.target.value as Route})}>
        {routes.map(r=><option key={r}>{r}</option>)}
      </select></label>
      <div className="row"><button aria-pressed={s.keepBed} onClick={()=>link.set({keepBed:!s.keepBed})}>Keep chord bed</button>
        <button aria-pressed={s.clock} onClick={()=>link.set({clock:!s.clock})}>MIDI clock</button></div>
      <div className="pair">
        <label>MIDI channels<Hint name="MIDI channels"/><select value={s.channels} onChange={e=>link.set({channels:e.target.value as ChannelMode})}>
          {channelModes.map(m=><option key={m}>{m}</option>)}
        </select></label>
        <label>First channel<Hint name="First channel"/><select value={s.channel} onChange={e=>link.set({channel:+e.target.value})}>
          {channels.map(n=><option key={n} value={n}>{n}</option>)}
        </select></label>
      </div>
      <label>Chord bed channel<Hint name="Chord bed channel"/><select value={s.bedChannel} onChange={e=>link.set({bedChannel:+e.target.value})}>
        <option value={0}>Off</option>{channels.map(n=><option key={n} value={n}>{n}</option>)}
      </select></label>
      <p>{!s.output?'Choose an output, such as the IAC Driver on a Mac, to send notes.':s.route==='Internal sounds'?'Notes stay here. Choose MIDI only or Both to send them.':
        (s.route==='MIDI only'?'Only the DAW plays the notes'+(s.keepBed?'; the chord bed still sounds here. ':'. '):'Notes play here and in the DAW. ')+
        'By role puts melody on the first channel, bass on the next and drums on 10.'}</p>
      <div className="row"><button onClick={()=>{link.panic();say('Panic · all notes off')}}>Panic</button></div>
    </>}
    <details className="dawHelp">
      <summary>DAW setup</summary>
      <p><span className="dawName">Mac:</span> open Audio MIDI Setup, choose Window → Show MIDI Studio, double-click IAC Driver and turn on Device is online. Then choose IAC Driver Bus 1 as MIDI output here.</p>
      <p><span className="dawName">Pianoteq:</span> open it on its own, and in its Devices settings turn on IAC Driver Bus 1 as a MIDI input. Choose MIDI only here, so only the piano sounds. Turn Keep chord bed off for the piano alone. In a piece, set Your playing (Music) to Silent and let Pianoteq hear your keyboard too. Inside a DAW, load it as the instrument of a track and follow that DAW’s step.</p>
      <p><span className="dawName">Logic Pro:</span> make a Software Instrument track with the plug-in you want, and turn on its record button or input monitoring. Logic hears every MIDI input, IAC included.</p>
      <p><span className="dawName">Bitwig:</span> in Settings → Controllers add a Generic MIDI Keyboard with IAC Driver Bus 1 as input, or set a track’s input to that port and arm it.</p>
      <p><span className="dawName">Ableton Live:</span> in Settings → Link, Tempo & MIDI turn on Track for the IAC input. Set a MIDI track’s input to it and Monitor to In.</p>
      <p><span className="dawName">Windows:</span> install loopMIDI, add a port, and choose it here and in the DAW.</p>
      <p>Choose MIDI only to hear only the DAW. MIDI clock lets a DAW set to follow external clock keep the scene’s tempo. Panic stops any note left ringing.</p>
    </details>
  </Fold>
}
