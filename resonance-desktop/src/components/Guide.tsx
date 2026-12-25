import {useState,type ReactNode} from 'react'
import {ShapesPlace} from './Hint.tsx'
// Each step opens its tab and, when it names the scene rail, shows it: both are in guide.ts, which loads first.
// text is for Individual voices; group, talk, pens and piece replace it in Repeating groups, a Conversation, a Harmonograph and Pieces.
// Keep each to one or two short sentences.
type Step={title:string;text:string;group?:string;talk?:string;pens?:string;piece?:string}
const onlyVoices='Individual voices {shapes}'
const steps:Step[]=[
  {title:'Start with sound',text:'Press Play below the stage and pick a shape {shapes}. {drag} to change the whole scene, tap a Mood such as Night, or press Richer to add a layer of notes; Undo steps back.{panels}',
    group:'Press Play and choose a shape {shapes}. {drag} to change the whole scene; Drift spreads the phrases apart. Richer adds copies, notes or groups; Undo steps back.{panels}'},
  {title:'Set the pace',text:'Faster, Slower and the Speed menu above the stage set the pace, as Pace in Feel does. The key under the stage opens Key and pitch, which moves the whole scene up or down. The timeline under the stage goes back to any meeting: drag it, or press ⏮ and ⏭.'},
  {title:'Shuffle or make a scene',text:'Shuffle{tools} builds a calm new scene, steered by {shuffle}, and Randomize draws every setting by chance. New scene walks you through six choices, from motion to colour, and Back returns to the scene you left. The book beside a scene’s name tells its story: why it exists, and changes to try.'},
  {title:'Hear one part',text:'Parts edits one part at a time: choose a numbered voice and press Solo, choose the note it Plays, or press Add voice. Clear solos brings the whole scene back.',
    group:'Choose a group and press Solo, change its Part instrument, or press Add group. Clear solos brings the pattern back.',
    talk:'Choose a Conversation part, such as Voice or Canons, and press Solo or Mute. Part instrument changes its sound.',
    pens:'Choose a Harmonograph part, such as Pen 1 or the Bass pen, and press Solo or Mute. Part instrument changes its sound.',
    piece:'Choose a Piece part, such as Bass or Voice 1, and press Solo or Mute. Part instrument changes its sound.'},
  {title:'See it differently',text:'Under Movement, Motion lets the whole figure sway, turn or tumble, or takes a closer look at its fine lines, and Backdrop draws the background from the scene: its Moon arrives with each new chord. Orbit path makes the orbits square. Choose Plate in View, where sand gathers on the lines of a ringing plate, Seeds, where the voices grow a sunflower head, Epicycles, where a chain of arms draws a figure, Orrery, where planets weave a rose, Moiré, where fine gratings drift into slow flowers, Billiards, where rolling balls play the cushions, Farey, where every fraction of the cycle has a circle that lights, or Ringing, where the voices braid like bells ringing changes. Seed spirals lights the sunflower’s spirals as they play. Chains threads each voice group on one line, and Detail Light helps if the picture stutters.',
    group:'Try Petals under Path, then 3D: drag the stage or turn Camera tilt and Camera turn. Reset camera puts it back.',
    talk:'Each note is a seed on the spiral: Spiral angle turns it, Attention threads link each note to earlier ones and Lattice shows the harmony map behind the iris.',
    pens:'Each pen draws one line you can follow. Line fade sets how long it stays, Symmetry draws rotated copies, and Show rig shows the pendulums at the foot of the stage.',
    piece:'Piece view draws the Lake, where each note is a light coming down to its place on the water, Snowfall, where each note is a snowflake under a star, the Score wheel, where each ground is a ring inside the last, the Ground clock, a Timeline, a Plate of sand or a head of Seeds. Rings shown sets how many grounds stay.'},
  {title:'Place strike points',text:'A diamond marks a strike, and its ring shrinks as the note comes. Points per turn, under Strike points, adds points, and View rhythm in Note trigger gives each view a rhythm of its own. When you pick another view, the stage offers it: Play this view\'s rhythm.',
    group:'Each note plays at its diamond, and a closing ring predicts it. Under Strike points, Points per lap adds points, such as both ends of the Pendulum path, and Rotate points moves them.',
    talk:'The voice sings where rings cross the line together. Agreement sets how many rings must agree, and Rings how many turn.',
    pens:'A pen strikes where it crosses a centre line. Strike at can choose the turns instead, and Ratios which intervals the pendulums swing.',
    piece:'Variation voices sing over the ground, a chord tone each, and Variation rhythm sets how often. They all meet again at each ground’s downbeat.'},
  {title:'Start together or apart',text:'Start, under Cycle & tempo, can begin Together to watch the voices separate, or Apart to watch them come together. Jump to together and Jump to apart go there now. Part slowly sets the voices close in speed, so they separate little by little. Unfold, under Over time, begins with a few low voices, or a third or half of them, and lets the others join, then leave. With several shapes, Shapes join brings them in one after another or together.',
    group:'Unfold begins with a group or two, or a third or half of them, and lets the others join, then leave. Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.',
    pens:'Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.',
    piece:'Start belongs to '+onlyVoices+'. A piece starts at its ground: Piece path chooses Variations, Play as written, or Perform from a MIDI keyboard. Record what I play turns your playing into a piece.'},
  {title:'Build a pattern',text:'Choose Repeating groups {shapes}, change Copies to repeat the phrase, let them drift apart and meet again with Copies part, and compare Lock speeds with Restore drift. Switching sets the other arrangement aside with its edits.'},
  {title:'Follow the chords',text:'Under Chords, turn on Chord progression. Choose a Bass instrument and Bass octave for the sustained bass, and a Pad instrument for the held chord. Change chord can wait until a run of notes comes home, and Chord swell marks each change with a deep note that blooms and fades. ▶ beside Instrument plays each sound before you choose, Every sound in this scene re-voices every part, and Sound designer makes a sound of your own from any of them, the original sounds included.',
    group:'Turn on Chord progression. Advance by sets when it moves (Strike follows the ringed note), and Chord sound picks Resonate, Sustain or Notes only.',
    talk:'The chord moves once a phrase, when every ring agrees. Under Conversation voice, Temperature sets how adventurous the voice is and Canons adds echoes.',
    pens:'The chord moves once a drawing, when the pendulums are swung again. Under Harmonograph sound, Bass pen strikes the chord’s bass and Pen register sets the range.',
    piece:'The chords are the piece’s own, a chord a bar. Under Piece sound, Pedal lets each chord ring until the next, Variation register sets where the voices sing and Your playing whether your keys sound here.'},
  {title:'Add a bass voice',text:'Add bass voice adds a slow bass on each chord’s bass note, and Changes chord lets its strikes move the harmony. Bass dynamics shapes it, and Bass voice octave in Music takes it lower.',
    group:'Bass voices belong to '+onlyVoices+': in Parts, Add bass voice adds a slow bass whose strikes can change the chord.',
    pens:'Bass voices belong to '+onlyVoices+'. Here the Bass pen, in Music, strikes the chord’s bass at each turn of a slow pendulum.',
    piece:'Bass voices belong to '+onlyVoices+'. Here the ground’s own bass leads every chord: its Bass part is in Parts.'},
  {title:'Walk the harmony',text:'Under Chords, open Write progression, type Am G C F or I–IV–V–I and press Apply progression. Or open Harmony walk, choose Hexatonic and press Apply walk to travel the chords one smooth step at a time.'},
  {title:'Bring notes forward',text:'Compare Original and Clear notes while playing, and lower Ambience to soften the sustained sound. Deep resonance adds body and a bloom when the notes align.'},
  {title:'Add space and depth',text:'In Mix, open Echo & space and raise Chorus for width, Reflections for the first echoes of a room and Shimmer for a soft halo; all three start at 0%. On headphones, turn on Headphones there and each note comes from its own place around you. If high notes sound sharp, choose Soft in Softer high notes. Below them, MIDI connects a keyboard or sends the notes to a DAW.'},
  {title:'Let rings talk',text:'Choose Conversation {shapes}, or Between the Words under Open a scene: rings that agree make a voice, and Agreement sets how many. Rosette, under Harmonograph, draws with pens on swinging pendulums instead.',
    talk:'Rings that agree make the voice. Agreement sets how many must line up, Context length how long a conversation lasts, and Temperature in Music how adventurous it is.'},
  {title:'Arrange shapes',text:'Layers {shapes} lists the shape layers, front first; each row has an eye, a speaker and a lock, and Solo with two or more. Edit, in its header, is on: drag the dashed frame, stretch a corner or turn the round handle, and Add shape or Duplicate shape adds a layer. When you are done, a click on a shape on the stage picks it. With a shape picked, Music, Mix and Visuals show its own settings: a gold dot marks what it keeps, and Whole scene goes back.'},
  {title:'Keep and share',text:'Save this scene {shapes} keeps a named copy, first in the list under Open a scene. Favorite keeps a snapshot. Share, at the top, sends a link that opens this scene, edits included, in any browser; the address bar holds the same link. Open discovery # in Library opens a number or link someone sends you.'},
  {title:'Find any tool',text:'Find a tool, at the top, searches every control by name or plain words, such as slower or bass, and opens it.{slash} Guide restarts this tour.'}
]
// Dials drag with a mouse on desktop and with a finger on phones.
function DragWords(){
  return <><span className="wideOnly">Drag a dial in Feel up or down</span><span className="narrowOnly">In Feel, slide a finger up or down on a dial</span></>
}
// Shuffle options sit beside Shuffle on desktop and behind ⋯ on phones.
function ShuffleWords(){
  return <><span className="wideOnly">Shuffle options (▾ beside Shuffle)</span><span className="narrowOnly">Shuffle options (⋯, then Options)</span></>
}
// The side panels hide on desktop only; phones show one panel at a time anyway.
function PanelWords(){
  return <><span className="wideOnly"> The small tabs at the stage edges, or [ and ], hide the side panels for a wider stage.</span>
    <span className="narrowOnly"> Swipe a panel’s top bar down to close it.</span></>
}
const marks:Record<string,()=>ReactNode>={
  '{shapes}':ShapesPlace,'{drag}':DragWords,'{shuffle}':ShuffleWords,'{panels}':PanelWords,
  // Header tools are under ⋯ on phones; / focuses Find a tool from a keyboard.
  '{tools}':()=><span className="narrowOnly"> (under ⋯)</span>,
  '{slash}':()=><span className="wideOnly"> Press / to jump there.</span>
}
function words(text:string){
  const parts=text.split(/(\{[a-z]+\})/)
  return parts.length===1?text:<>{parts.map((part,i)=>{const Mark=marks[part];return Mark?<Mark key={i}/>:part})}</>
}
// On a phone the card folds to one line (its title, Skip, Back and Continue) so the controls a step
// names stay in view; a tap on the title unfolds it. The choice holds for the rest of the tour.
let unfolded=false
// kind: the arrangement the editor shows, so a step speaks of voices, groups or a Conversation.
export function Guide({step,go,kind}:{kind:'voices'|'groups'|'talk'|'pens'|'piece';step:number;go:(n:number)=>void}){
  const [open,setOpen]=useState(unfolded)
  if(step<0)return null
  const s=steps[step]
  const text=kind==='piece'?s.piece??s.text:kind==='pens'?s.pens??s.text:kind==='talk'?s.talk??s.text:kind==='groups'?s.group??s.text:s.text
  return <div className={'guide'+(open?' open':'')} aria-live="polite">
    <button className="guideFold" aria-expanded={open} aria-label={'Guide step '+(step+1)+' of '+steps.length+': '+s.title}
      onClick={()=>{unfolded=!open;setOpen(!open)}}><span>{step+1}/{steps.length} · {s.title}</span><i aria-hidden="true">{open?'▾':'▸'}</i></button>
    <div className="row guideHead"><small>Studio guide　{step+1} / {steps.length}</small>
      <button onClick={()=>go(-1)}>Skip</button></div>
    <strong>{s.title}</strong><p>{words(text)}</p>
    <div className="row guideNav"><button disabled={!step} onClick={()=>go(step-1)}>Back</button>
      <button className="accent" onClick={()=>go(step===steps.length-1?-1:step+1)}>{step===steps.length-1?'Finish':'Continue'}</button></div>
    {/* The keys, once: at the start and the end of the tour. */}
    {(!step||step===steps.length-1)&&<p className="shortcuts">Space · Play / pause　 R · Restart　 M · Mute<br/>← → · Alignments　 Shift+← · Replay<br/>Z · Zen　 F · Fullscreen　 Shift+D · Randomize　 [ ] · Panels　 Esc · Exit</p>}
  </div>
}
