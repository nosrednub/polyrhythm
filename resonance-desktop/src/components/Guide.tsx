import {useState,type ReactNode} from 'react'
// Each step opens its tab (Design opens Edit shapes) and, when it names the scene rail, shows it.
// text is for Individual voices; group, talk and pens replace it in Repeating groups, a Conversation and a Harmonograph.
type Step={tab:string;title:string;text:string;group?:string;talk?:string;pens?:string}
const onlyVoices='Individual voices {shapes}'
const steps:Step[]=[
  {tab:'Feel',title:'Start with sound',text:'Press Play below the stage and pick a shape {shapes}. {drag} to change the whole scene, or tap a Mood such as Night. Undo steps back one move.{panels}',
    group:'Press Play and choose a shape {shapes}. {drag}: Density rests whole groups and Drift spreads the phrases apart. Undo steps back one move.{panels}'},
  {tab:'Feel',title:'Set the pace',text:'Faster, above the stage, doubles the pace and Slower halves it; the Speed menu has the steps between, such as 1.25×. Pace in Feel is the same setting.'},
  {tab:'Feel',title:'Shuffle or Randomize',text:'Shuffle{tools} builds a calm new scene: {shuffle} choose its mood, size and what to keep. Randomize, beside it, draws every setting at random, rough ones included. New scene walks you through six choices, from motion to colour. Back returns to the scene you left, edits and all.'},
  {tab:'Parts',title:'Hear one part',text:'Choose a numbered voice and press Solo. Open Step pattern to shape its turns, then Clear solos to hear the whole scene again.',
    group:'Choose a group and press Solo. Change its Part instrument, then Clear solos to hear it in the pattern.',
    talk:'Choose a Conversation part, such as Voice or Canons, and press Solo or Mute. Change its Part instrument, then Clear solos.',
    pens:'Choose a Harmonograph part, such as Pen 1 or the Bass pen, and press Solo or Mute. Change its Part instrument, then Clear solos.'},
  {tab:'Visuals',title:'See it differently',text:'Choose Plate in View, where sand gathers on the lines of a ringing plate, or Spokes, where each voice breathes in and out from the centre. Chains threads each voice group on one line, and Bass currents move the large shapes behind. If the picture stutters, set Detail to Light.',
    group:'Try Petals under Path. Switch to 3D, then drag the stage or turn Camera tilt and Camera turn, and press Reset camera. Bass currents move the large shapes behind.',
    talk:'Each note is a seed on the spiral: Spiral angle turns it, Attention threads link each note to earlier ones and Lattice shows the harmony map behind the iris.',
    pens:'Each pen draws one line you can follow. Line fade sets how long it stays, Symmetry draws rotated copies, and Show rig shows the pendulums at the foot of the stage.'},
  {tab:'Rhythm',title:'Place strike points',text:'A diamond marks a strike, and its ring shrinks as the note comes. Under Strike points, Points per turn adds points, such as the other side of each path, and Rotate points moves them.',
    group:'Each note plays at its diamond, and a closing ring predicts it. Under Strike points, Points per lap adds points, such as both ends of the Pendulum path, and Rotate points moves them.',
    talk:'The voice sings where rings cross the line together. Agreement sets how many rings must agree, and Rings how many turn.',
    pens:'A pen strikes where it crosses a centre line. Strike at can choose the turns instead, and Ratios which intervals the pendulums swing.'},
  {tab:'Rhythm',title:'Start together or apart',text:'Start, under Cycle & tempo, can begin Together to watch the voices separate, or Apart to watch them come together. Jump to together and Jump to apart go there now.',
    group:'Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.',
    pens:'Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.'},
  {tab:'Rhythm',title:'Build a pattern',text:'Choose Repeating groups {shapes}. Compare Lock speeds with Restore drift, and change Copies to repeat the phrase. Each arrangement keeps its own edits, so you can switch back at any time.'},
  {tab:'Music',title:'Follow the chords',text:'Turn on Chord progression. Choose a Bass instrument and Bass octave for the sustained bass; Instrument at the top plays in every part set to Inherit, and the line under it says how many (▶ beside any instrument menu plays each sound first), Every sound in this scene re-voices every part, and Sound designer makes a sound of your own.',
    group:'Turn on Chord progression. Advance by sets when it moves (Strike follows the ringed note), and Chord sound picks Resonate, Sustain or Notes only.',
    talk:'The chord moves once a phrase, when every ring agrees. Under Conversation voice, Temperature sets how adventurous the voice is and Canons adds echoes.',
    pens:'The chord moves once a drawing, when the pendulums are swung again. Under Harmonograph sound, Bass pen strikes the chord’s bass and Pen register sets the range.'},
  {tab:'Parts',title:'Add a bass voice',text:'Add bass voice adds a slow bass on each chord’s bass note. Turn on Changes chord so its strikes move the harmony, choose Bass dynamics, and take it lower with Bass voice octave in Music.',
    group:'Bass voices belong to '+onlyVoices+': in Parts, Add bass voice adds a slow bass whose strikes can change the chord.',
    pens:'Bass voices belong to '+onlyVoices+'. Here the Bass pen, in Music, strikes the chord’s bass at each turn of a slow pendulum.'},
  {tab:'Music',title:'Walk the harmony',text:'Open Write progression, type Am G C F or I–IV–V–I and press Apply progression. Or open Harmony walk, choose Hexatonic and press Apply walk to travel the chords one smooth step at a time.'},
  {tab:'Mix',title:'Bring notes forward',text:'Compare Original and Clear notes while playing, and lower Ambience to soften the sustained sound. Deep resonance adds body and a bloom when the notes align.'},
  {tab:'Mix',title:'Add space and depth',text:'Under Space & depth, raise Chorus for width, Reflections for the first echoes of a room and Shimmer for a soft halo above each note. All three are off at 0%. Below them, MIDI connects a keyboard or sends the notes to a DAW.'},
  {tab:'Rhythm',title:'Let rings talk',text:'Choose Conversation {shapes}, or Between the Words under Composition: rings that agree make a voice. In Rhythm, Agreement sets how many rings must line up for each note.',
    talk:'Rings that agree make the voice. Agreement sets how many must line up, Context length how long a conversation lasts, and Temperature in Music how adventurous it is.'},
  {tab:'Design',title:'Arrange shapes',text:'Layers {shapes} lists every layer, front first. Choose Add shape and pick a shape, or Duplicate shape. Edit (the pencil in the Layers header) is on: drag the dashed frame, stretch a corner or turn the round handle, and set its size, repeats and sound in the editor. Pick another row and the editor follows it. Send back and Bring forward change the order; so does dragging a thumbnail. For a 2D group, try Edit path points. The eye shows or hides a shape, the speaker mutes it, and Solo and the lock sit beside them on each row; the arrow opens its groups.'},
  {tab:'Feel',title:'Keep and share',text:'Favorite {shapes} keeps an exact copy, and Share, beside it, copies a link that opens this scene in any browser, edits included. Open discovery # in Library opens a number or link someone sends you. Export a backup before clearing browser data.'},
  {tab:'Feel',title:'Find any tool',text:'Find a tool, at the top, searches every control by name or plain words, such as slower or bass, and opens it.{slash} Guide restarts this tour.'}
]
const key='resonance.guide.v1'
export function readGuide(){
  try{
    const step=Number(localStorage.getItem(key))
    return Number.isInteger(step)&&step>=-1&&step<steps.length?step:0
  }catch{return 0}
}
export function remember(step:number){
  try{localStorage.setItem(key,String(step))}catch{/* storage is optional */}
}
export function guideTab(step:number){return steps[step]?.tab??'Rhythm'}
// Steps that point at the scene rail (shapes, Layers, Composition, Favorite) show it if it was hidden.
export function guideNamesScene(step:number){
  const s=steps[step]
  return !!s&&[s.text,s.group,s.talk].some(t=>t&&/\{shapes\}|Composition/.test(t))
}
// Shapes and the voices/groups choice sit in the left rail on desktop and in the Scene
// panel on phones, where the rail becomes a panel of the dock. CSS shows the matching words.
export function ShapesPlace(){
  return <><span className="wideOnly">on the left</span><span className="narrowOnly">in the Scene panel</span></>
}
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
  return <span className="wideOnly"> The small tabs at the stage edges, or [ and ], hide the side panels for a wider stage.</span>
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
export function Guide({step,go,kind}:{kind:'voices'|'groups'|'talk'|'pens';step:number;go:(n:number)=>void}){
  const [open,setOpen]=useState(unfolded)
  if(step<0)return null
  const s=steps[step]
  const text=kind==='pens'?s.pens??s.text:kind==='talk'?s.talk??s.text:kind==='groups'?s.group??s.text:s.text
  return <div className={'guide'+(open?' open':'')} aria-live="polite">
    <button className="guideFold" aria-expanded={open} aria-label={'Guide step '+(step+1)+' of '+steps.length+': '+s.title}
      onClick={()=>{unfolded=!open;setOpen(!open)}}><span>{step+1}/{steps.length} · {s.title}</span><i aria-hidden="true">{open?'▾':'▸'}</i></button>
    <div className="row guideHead"><small>Studio guide　{step+1} / {steps.length}</small>
      <button onClick={()=>go(-1)}>Skip</button></div>
    <strong>{s.title}</strong><p>{words(text)}</p>
    <div className="row guideNav"><button disabled={!step} onClick={()=>go(step-1)}>Back</button>
      <button className="accent" onClick={()=>go(step===steps.length-1?-1:step+1)}>{step===steps.length-1?'Finish':'Continue'}</button></div>
  </div>
}
