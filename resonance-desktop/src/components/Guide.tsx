const steps=[
  ['Feel','Start with sound','Press Play below the stage and pick a shape {shapes}. {drag} to change the whole scene: Pace, Density, Depth, Space, Warmth or Drift. Tap a Mood such as Night or Sleep for a ready-made character. Undo steps back one move. Use Find a tool to jump to a setting.{panels}'],
  ['Rhythm','Set the pace','Click Faster to double the pace, even above 1×. Slower halves it. Use the Speed menu for smaller adjustments like 1.25×. Start, under Cycle & tempo, can begin Together to watch the voices separate, or Apart to watch them come together.'],
  ['Rhythm','Read a strike','A diamond marks a trigger. The ring shrinks as the note approaches, then expands on impact. Try Low Tide under Composition and toggle the left edge, center and right edge. Points per turn adds the other side; Rotate points moves them.'],
  ['Music','Follow the chords','Enable Chord progression in Music. Choose a Bass instrument and try Deep (−1). Instrument at the top changes the melody independently.'],
  ['Mix','Bring notes forward','Compare Original and Clear notes while playing. Lower Ambience to soften the sustained sound. Raise Ducking to make the background recede at each strike.'],
  ['Layers','Hear one part','Choose a numbered voice and press Solo. Open Step pattern to shape individual turns. Clear solos to hear the whole scene again. In Individual voices, Add bass voice strikes each chord’s bass; turn on Changes chord to let its strikes move the harmony.'],
  ['Visuals','See the same music differently','Try Bass currents and Pass time. These large shapes follow the root but travel at their own pace. Try Cascade and Follow geometry for falling lights, Spokes for voices that breathe in and out from the centre, and Chains to thread each voice group on one line.'],
  ['Rhythm','Build a pattern','Choose Repeating groups {shapes}. Compare Lock speeds with Restore drift. Points per lap adds strike points, such as both ends of a pendulum. Switch to Individual voices to return to your original arrangement. Conversation (Iris) is a third way: rings that agree make a voice.'],
  ['Music','Choose when harmony moves','In Repeating groups, enable Chord progression. Strike follows the ringed note. Try Hold, Timer or Cycle on the same path. Notes only removes the extra chord sound.'],
  ['Design','Arrange shapes','Layers {shapes} lists every layer, front first. Choose Add shape and pick a shape, or Duplicate shape. Edit (the pencil in the Layers header) is on: drag the dashed frame, stretch a corner or turn the round handle, and set its size, repeats and sound in the editor. Pick another row and the editor follows it. Send back and Bring forward change the order; so does dragging a thumbnail. For a 2D group, try Edit path points. The eye, Solo and the lock sit on each row, and the arrow opens its groups.'],
  ['Music','Write a chord','Turn on Chord progression. Expand Custom chords, pick a position and root, and enter 0 4 7 11 14. Apply chord saves the notes in that position.'],
  ['Music','Write a progression','Open Write progression under Chord progression. Type Am G C F or I–IV–V–I, or pick an Example, keep Voice leading on Smooth and press Apply progression. Or open Harmony walk, choose Hexatonic and press Apply walk to travel the chords one smooth step at a time.'],
  ['Mix','Go deeper','Press Deep resonance, then wait for the notes to align. Lower notes gain body, low strings ring with the key and full alignments bloom. Turn Resonance to 0% to compare.'],
  ['Rhythm','Keep your scene','Favorite keeps an exact copy. Shuffle never loses work: Back returns to the scene you left, edits included. {shuffle} choose the mood and what to keep, or add a shuffle as a layer. Randomize, beside Shuffle, draws every setting at random, unchecked for calm, and keeps the same choices. Share, beside Favorite {shapes}, copies a link that opens this discovery or random scene in any browser; Open discovery # in Library or Shuffle options opens a number or link someone sends you. Export a backup before clearing browser data. Guide restarts this tour.']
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
export function guideTab(step:number){return steps[step]?.[0]??'Rhythm'}
// Steps that point at the scene rail (shapes, Composition, Favorite) show it if it was hidden.
export function guideNamesScene(step:number){return /\{shapes\}|Composition/.test(steps[step]?.[2]??'')}
const groupTips:Record<number,string>={
  0:'Press Play and choose a shape {shapes}. {drag}: Density rests whole groups and Drift spreads the phrases apart. In Rhythm, change Copies to repeat the phrase. Use Find a tool to locate other settings.{panels}',
  2:'Each note plays at its diamond. A closing ring predicts the strike. Lock speeds to hear the same spacing on every lap.',
  3:'In Music, enable Chord progression. Choose Resonate for a low accent, Sustain for a continuous chord or Notes only for the melody alone.',
  5:'Choose a group and press Solo. Change its Layer instrument, then Clear solos to hear it in the pattern.',
  6:'Try Petals under Path. Switch to 3D, then drag the stage or turn Camera tilt and Camera turn, and press Reset camera. Bass currents control the background.'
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
function words(text:string){
  const parts=text.split(/(\{shapes\}|\{drag\}|\{shuffle\}|\{panels\})/)
  return parts.length===1?text:<>{parts.map((part,i)=>part==='{shapes}'?<ShapesPlace key={i}/>:part==='{drag}'?<DragWords key={i}/>:part==='{shuffle}'?<ShuffleWords key={i}/>:part==='{panels}'?<PanelWords key={i}/>:part)}</>
}
export function Guide({step,go,grouped}:{grouped:boolean;step:number;go:(n:number)=>void}){
  if(step<0)return null
  const [,title,copy]=steps[step]
  return <div className="guide" aria-live="polite">
    <div className="row"><small>Studio guide　{step+1} / {steps.length}</small>
      <button onClick={()=>go(-1)}>Skip</button></div>
    <strong>{title}</strong><p>{words(grouped?groupTips[step]??copy:copy)}</p>
    <div className="row"><button disabled={!step} onClick={()=>go(step-1)}>Back</button>
      <button className="accent" onClick={()=>go(step===steps.length-1?-1:step+1)}>{step===steps.length-1?'Finish':'Continue'}</button></div>
  </div>
}
