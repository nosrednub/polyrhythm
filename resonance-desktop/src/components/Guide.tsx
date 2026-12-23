import {useState,type ReactNode} from 'react'
// Each step opens its tab (Design opens Edit shapes) and, when it names the scene rail, shows it.
// text is for Individual voices; group, talk, pens and piece replace it in Repeating groups, a Conversation, a Harmonograph and Pieces.
// Keep each to one or two short sentences.
type Step={tab:string;title:string;text:string;group?:string;talk?:string;pens?:string;piece?:string}
const onlyVoices='Individual voices {shapes}'
const steps:Step[]=[
  {tab:'Feel',title:'Start with sound',text:'Press Play below the stage and pick a shape {shapes}. {drag} to change the whole scene, or tap a Mood such as Night; Undo steps back.{panels}',
    group:'Press Play and choose a shape {shapes}. {drag}: Density rests whole groups and Drift spreads the phrases apart; Undo steps back.{panels}'},
  {tab:'Feel',title:'Set the pace',text:'Faster, Slower and the Speed menu above the stage set the pace, as Pace in Feel does. The timeline under the stage goes back to any meeting: drag it, or press ⏮ and ⏭.'},
  {tab:'Feel',title:'Shuffle or make a scene',text:'Shuffle{tools} builds a calm new scene, steered by {shuffle}, and Randomize draws every setting at random. New scene walks you through six choices, from motion to colour, and Back returns to the scene you left.'},
  {tab:'Parts',title:'Hear one part',text:'Parts edits one part at a time: choose a numbered voice and press Solo, or open Step pattern to shape its turns. Clear solos brings the whole scene back.',
    group:'Choose a group and press Solo, then change its Part instrument. Clear solos brings the pattern back.',
    talk:'Choose a Conversation part, such as Voice or Canons, and press Solo or Mute. Part instrument changes its sound.',
    pens:'Choose a Harmonograph part, such as Pen 1 or the Bass pen, and press Solo or Mute. Part instrument changes its sound.',
    piece:'Choose a Piece part, such as Bass or Voice 1, and press Solo or Mute. Part instrument changes its sound.'},
  {tab:'Visuals',title:'See it differently',text:'Choose Plate in View, where sand gathers on the lines of a ringing plate, Seeds, where the voices grow a sunflower head, Epicycles, where a chain of arms draws a figure, Orrery, where planets weave a rose, Moiré, where fine gratings drift into slow flowers, Billiards, where rolling balls play the cushions, Farey, where every fraction of the cycle has a circle that lights, or Ringing, where the voices braid like bells ringing changes. Seed spirals lights the sunflower’s spirals as they play. Chains threads each voice group on one line, and Detail Light helps if the picture stutters.',
    group:'Try Petals under Path, then 3D: drag the stage or turn Camera tilt and Camera turn. Reset camera puts it back.',
    talk:'Each note is a seed on the spiral: Spiral angle turns it, Attention threads link each note to earlier ones and Lattice shows the harmony map behind the iris.',
    pens:'Each pen draws one line you can follow. Line fade sets how long it stays, Symmetry draws rotated copies, and Show rig shows the pendulums at the foot of the stage.',
    piece:'Piece view draws the Lake, where each note is a light coming down to its place on the water, the Score wheel, where each ground is a ring inside the last, the Ground clock, a Timeline, a Plate of sand or a head of Seeds. Rings shown sets how many grounds stay.'},
  {tab:'Rhythm',title:'Place strike points',text:'A diamond marks a strike, and its ring shrinks as the note comes. Points per turn, under Strike points, adds points, and View rhythm in Note trigger gives each view a rhythm of its own.',
    group:'Each note plays at its diamond, and a closing ring predicts it. Under Strike points, Points per lap adds points, such as both ends of the Pendulum path, and Rotate points moves them.',
    talk:'The voice sings where rings cross the line together. Agreement sets how many rings must agree, and Rings how many turn.',
    pens:'A pen strikes where it crosses a centre line. Strike at can choose the turns instead, and Ratios which intervals the pendulums swing.',
    piece:'Variation voices sing over the ground, a chord tone each, and Variation rhythm sets how often. They all meet again at each ground’s downbeat.'},
  {tab:'Rhythm',title:'Start together or apart',text:'Start, under Cycle & tempo, can begin Together to watch the voices separate, or Apart to watch them come together. Jump to together and Jump to apart go there now. Unfold begins with a few low voices and lets the others join, then leave.',
    group:'Unfold begins with a group or two and lets the others join, then leave. Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.',
    pens:'Start belongs to '+onlyVoices+': in Rhythm it can begin Together to watch the voices separate, or Apart to watch them come together.',
    piece:'Start belongs to '+onlyVoices+'. A piece starts at its ground: Piece path chooses Variations, Play as written, or Perform from a MIDI keyboard. Record what I play turns your playing into a piece.'},
  {tab:'Rhythm',title:'Build a pattern',text:'Choose Repeating groups {shapes}, change Copies to repeat the phrase, let them drift apart and meet again with Copies part, and compare Lock speeds with Restore drift. Each arrangement keeps its own edits.'},
  {tab:'Music',title:'Follow the chords',text:'Turn on Chord progression, choose a Bass instrument and Bass octave for the sustained bass, and a Pad instrument for the held chord. Chord swell marks each change with a deep note that blooms and fades. ▶ beside Instrument plays each sound before you choose, Every sound in this scene re-voices every part, and Sound designer makes a sound of your own from any of them, the original sounds included.',
    group:'Turn on Chord progression. Advance by sets when it moves (Strike follows the ringed note), and Chord sound picks Resonate, Sustain or Notes only.',
    talk:'The chord moves once a phrase, when every ring agrees. Under Conversation voice, Temperature sets how adventurous the voice is and Canons adds echoes.',
    pens:'The chord moves once a drawing, when the pendulums are swung again. Under Harmonograph sound, Bass pen strikes the chord’s bass and Pen register sets the range.',
    piece:'The chords are the piece’s own, a chord a bar. Under Piece sound, Pedal lets each chord ring until the next, Variation register sets where the voices sing and Your playing whether your keys sound here.'},
  {tab:'Parts',title:'Add a bass voice',text:'Add bass voice adds a slow bass on each chord’s bass note, and Changes chord lets its strikes move the harmony. Bass dynamics shapes it, and Bass voice octave in Music takes it lower.',
    group:'Bass voices belong to '+onlyVoices+': in Parts, Add bass voice adds a slow bass whose strikes can change the chord.',
    pens:'Bass voices belong to '+onlyVoices+'. Here the Bass pen, in Music, strikes the chord’s bass at each turn of a slow pendulum.',
    piece:'Bass voices belong to '+onlyVoices+'. Here the ground’s own bass leads every chord: its Bass part is in Parts.'},
  {tab:'Music',title:'Walk the harmony',text:'Open Write progression, type Am G C F or I–IV–V–I and press Apply progression. Or open Harmony walk, choose Hexatonic and press Apply walk to travel the chords one smooth step at a time.'},
  {tab:'Mix',title:'Bring notes forward',text:'Compare Original and Clear notes while playing, and lower Ambience to soften the sustained sound. Deep resonance adds body and a bloom when the notes align.'},
  {tab:'Mix',title:'Add space and depth',text:'Under Space & depth, raise Chorus for width, Reflections for the first echoes of a room and Shimmer for a soft halo; all three start at 0%. Below them, MIDI connects a keyboard or sends the notes to a DAW.'},
  {tab:'Rhythm',title:'Let rings talk',text:'Choose Conversation {shapes}, or Between the Words under Composition: rings that agree make a voice, and Agreement sets how many. Rosette, under Harmonograph, draws with pens on swinging pendulums instead.',
    talk:'Rings that agree make the voice. Agreement sets how many must line up, Context length how long a conversation lasts, and Temperature in Music how adventurous it is.'},
  {tab:'Design',title:'Arrange shapes',text:'Layers {shapes} lists the shape layers, front first; with two or more, each row has an eye, a speaker, Solo and a lock. Edit, in its header, is on: drag the dashed frame, stretch a corner or turn the round handle, and Add shape or Duplicate shape adds a layer. With a shape picked, Music, Mix and Visuals show its own settings: a gold dot marks what it keeps, and Whole scene goes back.'},
  {tab:'Feel',title:'Keep and share',text:'Favorite {shapes} keeps an exact copy, and Share, beside it, copies a link that opens this scene, edits included, in any browser. Open discovery # in Library opens a number or link someone sends you.'},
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
  </div>
}
