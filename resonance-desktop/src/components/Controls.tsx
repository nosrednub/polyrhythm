import {withoutChord} from '../engine/chords.ts'
import {Progression,RunOptions,chordClock,spanChoice} from './Progression.tsx'
// Loaded on first use (parts.tsx).
import {Builder,InstrumentSelect,PadSelect,HarmonyWalk,SoundDesigner,TalkRhythm,TalkMusic,TalkVisuals,TalkParts,PenRhythm,PenMusic,PenVisuals,PenParts,PieceRhythm,PieceMusic,PieceVisuals,PieceParts,OrreryOptions,MoireOptions,BilliardsOptions,PartSlowly,MotionOptions,UnfoldOptions,Markers,GeometryTargets,GroupLayers,ViewFigure,ViewOffer,PointPresets,LapPoints,TriggerText,Voicings,SoundsOverview,Pattern,RhythmEditor} from '../parts.tsx'
import {homeCamera,straightPaths} from '../engine/ensemble.ts'
import {Hint,ShapesPlace} from './Hint.tsx'
import {customSeconds} from '../engine/library.ts'
import {Dial,OwnMark,type Own} from './Dial.tsx'
import {Fold} from './Fold.tsx'
import {editLayers,addBass,voiceNotes,type Edit} from '../engine/layers.ts'
import {cycleBeats,figureStart,maxTurns,turns,rate,freeRunning,startPlan,armsReturn} from '../engine/rhythm.ts'
import {useEffect,useState} from 'react'
import {groupStart} from '../engine/stack.ts'
import {shapeLook,type ArtLayer,type ShapeOwnKey} from '../engine/art.ts'
import {instrumentUseText} from '../engine/inherit.ts'
import {swells,swellFades} from '../engine/swell.ts'
import {heardKey,octaveRanges,transposes,transposeName,tunings,chordLeader,bassNotes,bassDynamicsModes,startChoices,pitchLayouts,melodyShapes,voicingName,playbackBpm,clearMix,originalMix,bassPatches,withVoices,maxVoices,keys,chordAt,chordLength,scales,palettes,timeLabel,note,toKey,type Layer,type Score} from '../engine/score.ts'
import {Jump,reveal,section} from './Jump.tsx'
import {voiceCap,detectDevice} from '../engine/audio.ts'
import {hasCopies,speedMatchesPitch} from '../visualizers/lanes.ts'
import {detailModes,detailSetting,writeDetail,type DetailMode} from '../visualizers/detail.ts'

// Choosing View rhythm seeds the once-a-turn figures (absent, they keep the
// plain gate, so scenes saved before them sound as before).
function triggerPatch(s:Score,trigger:Score['trigger']):Partial<Score>{
  return trigger==='View'?{trigger,figure:{...figureStart,...s.figure}}:{trigger}
}
// The shape picked in Layers (App): its own settings over the scene's, its mix, and Reset to scene.
// set's keep marks settings as the shape's own even when their value is the scene's.
export type ShapeView={title:string;content:Score;art:ArtLayer;state:(key:ShapeOwnKey)=>Own
  set:(patch:Partial<Score>,keep?:ShapeOwnKey[])=>void;setArt:(patch:Partial<ArtLayer>)=>void;reset:(keys:readonly ShapeOwnKey[],art?:('pan'|'send'|'transpose')[])=>void}
// Shape octave (Music): the shape's transpose in whole octaves.
const octaveShifts=[-24,-12,0,12,24]
// Reset melody to scene: these.
const melodyKeys:ShapeOwnKey[]=['mode','melodyShape','attack','release','blend','harmony']
export function Controls({score:s,scene=s,change,timing,jump,tab,setTab,stacked,focus,shape,main,named}:{
  // The picked layer's name, in a scene of several shapes.
  stacked?:string;focus?:{group:number;n:number};tab:string;setTab:(t:string)=>void;score:Score;scene?:Score;timing:(action:'freeze'|'glide'|'align')=>void;jump?:(to:typeof startChoices[number])=>void;change:(patch:Partial<Score>)=>void
  // The main layer's own fader (Mix), when no other shape is picked.
  main?:{level:number;set:(level:number)=>void}
  shape?:ShapeView;named?:(part:string|undefined)=>void}){
  // A voice group picked in Layers (scene rail) selects its first voice.
  const [selected,select]=useState(()=>focus&&!s.ensemble&&!s.conversation&&!s.harmonograph?groupStart(s,focus.group):0)
  useEffect(()=>{if(focus&&!s.ensemble&&!s.conversation&&!s.harmonograph)select(groupStart(s,focus.group))},[focus?.n])
  // The most voices this device offers (a scene that has more keeps them).
  const [cap]=useState(()=>voiceCap(detectDevice()))
  // Detail is this device's, not the scene's (detail.ts).
  const [detail,setDetail]=useState(detailSetting.mode)
  const i=Math.min(selected,s.count-1),l=s.layers[i]
  // Music, Mix and Visuals with a shape picked: its settings, each the scene's unless it keeps its own.
  const sh=tab==='Music'||tab==='Mix'||tab==='Visuals'?shape:undefined
  const own=<K extends ShapeOwnKey>(key:K):Score[K]=>sh?sh.content[key]:s[key]
  const setOwn=(patch:Partial<Score>)=>sh?sh.set(patch):change(patch)
  const owned=(keys:readonly ShapeOwnKey[])=>!!sh&&keys.some(k=>sh.state(k)!=='scene')
  const whole=sh?' · whole scene':''
  // What a scene-wide edit reaches, said where the main layer is picked in a scene of several shapes.
  const followed=!sh&&s.stack?.some(v=>v.id)&&<p>Every shape follows these settings unless it keeps its own. Pick a shape in Layers to see and change its own.</p>
  // Editing (App) names the part open in Parts: a voice here, a group or part in its own editor.
  const [partName,namePart]=useState<string>()
  const voiceName=l&&(l.name||'Voice '+(i+1))
  useEffect(()=>{named?.(tab!=='Parts'?undefined:s.ensemble||s.conversation||s.harmonograph||s.piece?partName:voiceName)},[tab,partName,voiceName,!!(s.ensemble||s.conversation||s.harmonograph||s.piece)])
  const layer=(patch:Partial<Layer>)=>change({
    ...('drift' in patch||'multiplier' in patch||'phase' in patch?{settle:false}:{}),
    layers:s.layers.map((v,j)=>i===j?{...v,...patch}:v)})
  function slider(label:string,value:number,min:number,max:number,set:(v:number)=>void,unit='%',step=1,own?:Own){
    return <label className="slider">{label}<OwnMark state={own}/><Hint name={label}/><span className="accentText">{value}{unit}</span>
      <input type="range" step={step} min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>
  }
  function range(key:keyof Score,label:string,min=0,max=100,unit='%'){
    return slider(label,Number(s[key]),min,max,v=>change({[key]:v}),unit)
  }
  function field(key:keyof Score,label:string,values:readonly (string|number)[],names?:string[]){
    return <label>{label}{key==='palette'&&<OwnMark state={sh?.state(key)}/>}<Hint name={label}/><select value={String(s[key])} onChange={e=>change({[key]:values[e.target.selectedIndex]})}>
      {values.map((v,j)=><option key={v} value={v}>{names?.[j]??v}</option>)}</select></label>
  }
  function edit(action:Edit,disabled:boolean){
    return <button disabled={disabled} onClick={()=>{
      const result=editLayers(s,i,action)
      if(result){
        change({layers:result.layers,count:result.count,...(result.ladderGroups?{ladderGroups:result.ladderGroups}:{})})
        select(result.index)
      }
    }}>{action==='Add'?'Add voice':action}</button>
  }
  function dial(key:keyof Score,label:string,fallback:number,min=0,max=100,unit='%',step=1,disabled=false){
    return <Dial label={label} value={Number(s[key]??fallback)} min={min} max={max} unit={unit} step={step} disabled={disabled}
      set={v=>change({[key]:v})}/>
  }
  // A dial the picked shape can keep as its own.
  function ownDial(key:'attack'|'release'|'blend'|'harmony'|'trail'|'glow'|'links',label:string,fallback:number,min=0,max=100,unit='%',step=1){
    return <Dial label={label} value={Number(own(key)??fallback)} min={min} max={max} unit={unit} step={step} own={sh?.state(key)}
      set={v=>setOwn({[key]:v})}/>
  }
  const cycles=[16,32,64,128,256,480,512,600,1024]
  const grouped=!!s.ensemble
  // Conversation (Conversation.tsx): the third arrangement, with its own panels.
  const talking=!!s.conversation
  // Whether the voices ride orbits a path or a flattening can reshape.
  const orbiting=(s.view??'Orbits')==='Orbits'&&s.trigger!=='Intersection'
  // Harmonograph (Harmonograph.tsx): the fourth arrangement. special: either of the two.
  const pens=!!s.harmonograph
  // Pieces (Pieces.tsx): the fifth arrangement.
  const piecing=!!s.piece,special=talking||pens||piecing
  const plays=tab==='Parts'&&!grouped&&!special?voiceNotes(s,i):undefined
  const noteName=(n:number)=>l.role==='Drum'?Math.round(44*2**(n/12))+' Hz':keys[n%12]+(Math.floor(n/12)-1)
  const shaped=!grouped&&!!s.melodyShape&&s.melodyShape!=='As composed'
  const layout=s.pitchLayout??'Low inside'
  const span=spanChoice(s.chordSpan??.5,[1/64,1/32,1/16,.125,.25,.5,1],'cycle')
  // The chord changes on each strike of a bass voice (two a turn on swinging views).
  const swings=s.view==='Pendulums'||s.view==='Strings'?2:1
  const bassClock=span.extra&&s.layers.some((v,j)=>j<s.count&&v.role==='Bass'&&!freeRunning(v)&&Math.abs(turns(s,j)*swings*span.value-1)<1e-9)
  // Changes chord (Parts): a Bass voice whose strikes move the chords.
  const leader=chordLeader(s),chordSeconds=chordLength(s)*60/playbackBpm(s)
  // By runs (chordRuns) the slowest melody voice leads instead; bassLeader is the voice that would lead without them.
  const bassLeader=s.chordRuns?chordLeader({...s,chordRuns:undefined}):leader
  const leaders=s.layers.filter((v,j)=>j<s.count&&v.role==='Bass'&&v.changesChord).length
  const leaderText=leader<0?'':s.chordRuns?'A run is over as '+(s.layers[leader].name||'voice '+(leader+1))+', the slowest, comes home: by then every voice has played. The chord changes there, every '+timeLabel(chordSeconds)+'.':(s.layers[leader].name||'Voice '+(leader+1))+' changes the chord on each strike, every '+timeLabel(chordSeconds)+'.'+
    (leaders>1?' It is the slowest of the voices set to Changes chord, so it leads and the others add nothing.':'')+
    (chordSeconds<40?' That is faster than the calm bar likes (40 s or longer): slow it in Parts for calmer harmony.':'')
  const where:Record<string,[string,string]>={
    Orbits:['the inner orbits','the outer orbits'],Pendulums:['the short pendulums at the top','the long outer pendulums'],
    Strings:['the strings on the left','the strings on the right'],Cascade:['the lines on the left','the lines on the right'],
    Lissajous:['the small figures','the large figures'],Ripples:['the pools near the centre','the pools further out'],
    Spokes:['the short spokes near the centre','the long spokes near the edge'],Plate:['the simplest figures','the most intricate figures'],
    Seeds:['the seeds at the centre','the seeds at the rim'],Epicycles:['the long arms near the centre','the short arms at the tip'],
    Billiards:['the small tables inside','the large tables outside']}
  const [inner,outer]=grouped?['the inner lane of each group','its outer lane']:where[s.view??'Orbits']??where.Orbits
  const layoutText=layout==='Voice order'?(grouped?'Note 1 of each phrase takes the inner lane and the last note the outer lane, whatever their pitch.':'Voices keep their numbered lanes: voice 1 is innermost, on the left or smallest.')
    :layout==='Speed order'?(grouped?'The notes of a phrase share one speed, so Speed order draws low notes inside, as Low inside does.':'Fastest voices on '+inner+', slowest on '+outer+': one wave from inside out, like a row of pendulums.')
    :(layout==='Low inside'?'Low notes on ':'High notes on ')+inner+', '+(layout==='Low inside'?'high notes on ':'low notes on ')+outer+'.'
  // Low notes are fastest within each voice group; Discovery's upper bands can turn faster than lower ones.
  const speedText=grouped||special||tab!=='Visuals'?'':speedMatchesPitch(s)?layout==='Speed order'?' Here the fastest voices are also the lowest, so Speed order draws the same lanes as Low inside.':''
    :' In this scene speed and pitch order disagree: the low notes are not all the fastest, so Speed order mixes the pitches.'
  const pitchLayout=<>
    <label>Pitch layout<OwnMark state={sh?.state('pitchLayout')}/><Hint name="Pitch layout"/><select value={layout} onChange={e=>change({pitchLayout:e.target.value as Score['pitchLayout']})}>
      {pitchLayouts.map(v=><option key={v} value={v}>{{'Low inside':'Low inside → high outside','High inside':'High inside → low outside','Voice order':'Voice order','Speed order':'Speed order · fastest inside'}[v]}</option>)}
    </select></label>
    <p>{layoutText}{speedText}{!grouped&&s.trigger==='Intersection'&&(s.view??'Orbits')==='Orbits'?' Path intersections keep voice order on Orbits, because each circle’s place sets when it plays.':''} Only the drawing moves: timing and sound stay the same.</p>
  </>
  // Start (rhythm.ts startPlan): where playback starts. Shapes keep their own clocks.
  const plan=stacked||grouped||special||tab!=='Rhythm'?null:startPlan(s),clock=(b:number)=>timeLabel(b*60/playbackBpm(s))
  const at=plan&&plan.first+plan.together,meet=plan?.line?'meet':'gather'
  const startText=stacked?'With more than one shape each keeps its own clock, so the scene starts as composed.'
    :!plan?'These voices never return exactly (free timing, or offsets with microtiming), so the scene starts as composed.'
    :(!plan.line?'These voices never all meet in one line, so Together is where they gather closest'+(at?', '+clock(at)+' in. ':armsReturn(s)?': the start, each copy in its own line, as when the arms return. ':': the start. ')
      :s.settle&&at?'Together is '+clock(at)+' in, once Glide has brought every voice into one line. '
      :at?'Together is '+clock(at)+' in: every voice in one line. '
      :'Together is the start of the cycle: every voice in one line. ')+
      'Apart is '+clock(plan.lead)+' before they '+meet+', when they are spread most evenly. Restart returns to your choice; only where playback starts changes.'
  // Unfold (Unfold.tsx): the whole scene's, whichever shape is picked; its main shape plays voices or groups.
  const phrased=!!(scene.conversation||scene.harmonograph||scene.piece),unfolding=phrased||tab!=='Rhythm'?null:<Fold main name="Over time" holds="Unfold">{stacked&&<p>For the whole scene, every shape together.</p>}<UnfoldOptions score={scene} change={change}/></Fold>
  // Copies share rings: drawing only, Individual voices.
  const view=s.view??'Orbits',copies=!grouped&&!special&&hasCopies(s)
  const ringsText=!copies?'No voice group here repeats another at a different angle, so each keeps its own rings.'
    :view==='Ripples'?'Ripples keeps a pool for each voice, because a pool shows no phase.'
    :view==='Orbits'&&s.trigger==='Intersection'?'Path intersections keep each voice’s own circle.'
    :view==='Seeds'?'Seeds keeps a run of the spiral for each voice, so every voice drops its own seeds.'
    :view==='Epicycles'?'Epicycles keeps an arm of the chain for each voice, so every voice turns its own arm.'
    :view==='Farey'?'Farey keeps a depth of its own for each voice.'
    :view==='Ringing'?'Ringing keeps a strand for each voice.'
    :view==='Plate'?(s.shareRings?'Voice groups that are copies ring the same pattern on the plate, so their strikes build one figure.':'Turn on to let voice groups that are copies ring the same pattern on the plate.')
    :s.shareRings?'Voice groups that are copies share one set of rings, so their arms turn as true rotations.'
    :'Turn on to draw voice groups that are copies on one set of rings, so their arms sit at equal distances.'
  const sharedRings=<>
    <div className="row"><span><button aria-pressed={!!s.shareRings} onClick={()=>change({shareRings:s.shareRings?undefined:true})}>Copies share rings</button><OwnMark state={sh?.state('shareRings')}/></span></div>
    <p>{ringsText} Only the drawing moves.</p>
  </>
  const shapeText:Record<string,string>={
    'As composed':'Each voice keeps its own scale degree, Harmony, Chaos and pattern pitches, so neighbouring lanes can jump around.',
    'Scale steps':'From the lowest voice up, each voice plays the next note of the scale.',
    'Chord arpeggio':'From the lowest voice up, each voice plays the next tone of the current chord. On a chord change each voice moves to a nearby tone.',
    'Pentatonic':'From the lowest voice up, each voice plays the next note of the scale’s pentatonic set, so no two neighbours are a semitone apart.'}
  const bass=!!s.progression&&s.ensemble?.texture!=='Notes only'
  const basses=grouped||special?0:s.layers.filter((v,j)=>j<s.count&&v.role==='Bass').length
  // Bass voice octave: whether one octave lower would change any Bass voice's first note.
  const lowest=tab==='Music'&&basses>0&&s.layers.every((v,j)=>j>=s.count||v.role!=='Bass'||note({...s,bassVoiceOctave:(s.bassVoiceOctave??0)-1},j,0).midi===note(s,j,0).midi)
  // Each tab's sections in the order they appear.
  const jumps:Record<string,string[]>={
    Music:['Instruments','Key & scale','Chords',...talking?['Conversation voice']:[],...pens?['Harmonograph sound']:[],...piecing?['Piece sound']:[],...bass||!grouped&&!special?['Bass & pad']:[],'Melody'],
    Mix:[...sh?['Shape mix']:[],'Balance','Room for notes','Effect levels','Space & depth','MIDI'],
    Rhythm:talking?['Iris','Conversations']:pens?['Pendulums','Drawings']:piecing?['The piece','Your recording','Variations']:grouped?['Strike points',...phrased?[]:['Over time']]:['Voices','Strike points','Cycle & tempo',...phrased?[]:['Over time'],'Variation'],
    Parts:talking?['Conversation parts']:pens?['Pens']:piecing?['Piece parts']:grouped?[]:['Voice','Sound','Pitch','Timing','Steps'],
    Visuals:[...talking?['Conversation view']:pens?['Harmonograph view']:piecing?['Piece drawing']:[grouped?'Path & motion':'Views','Camera & depth'],'Movement','Color & light','Pitch & cues']}
  return <>
    {!!jumps[tab]?.length&&<Jump sections={jumps[tab]}/>}
    {s.ensemble&&tab==='Parts'&&<GroupLayers pattern={s.ensemble} inherit={s.sound} change={change} focus={focus} named={namePart} rhythm={()=>setTab('Rhythm')}/>}
    {grouped&&(tab==='Rhythm'||tab==='Visuals')&&<Builder tab={tab} score={s} change={change}/>}
    {talking&&tab==='Rhythm'&&<TalkRhythm score={s} change={change}/>}
    {talking&&tab==='Parts'&&<TalkParts score={s} change={change} focus={focus} named={namePart}/>}
    {pens&&tab==='Rhythm'&&<PenRhythm score={s} change={change}/>}
    {pens&&tab==='Parts'&&<PenParts score={s} change={change} focus={focus} named={namePart}/>}
    {piecing&&tab==='Rhythm'&&<PieceRhythm score={s} change={change}/>}
    {piecing&&tab==='Parts'&&<PieceParts score={s} change={change} focus={focus} named={namePart}/>}
    {grouped&&tab==='Rhythm'&&<><Fold main name="Strike points" holds="Points per lap"><LapPoints score={s} change={change}/></Fold>{unfolding}</>}
    {!grouped&&!special&&tab==='Rhythm'&&<>
      <strong {...section('Voices')}>Voices & timing</strong>
      <RhythmEditor key={s.name+'-'+s.layers.slice(0,s.count).map((_,j)=>turns(s,j)).join()} score={s} apply={change} cap={cap}/>
      {slider('Orbital voices',s.count,2,Math.max(cap,s.count),n=>change(withVoices(s,n)),'')}
      {s.count>2&&s.layers[s.count-1].role==='Bass'&&<p>Lowering Orbital voices hides the last voice first, here a Bass voice. Density in Feel keeps it.</p>}
      {cap<maxVoices&&<p>Up to {cap} voices on this device{s.count>cap?' (this scene has more, and keeps them)':''}: more can stutter on a phone.</p>}
      <Fold main name="Strike points" holds="Points per turn, Note trigger">
      <PointPresets score={s} change={change}/>
      <label>Note trigger<Hint name="Note trigger"/><select value={s.trigger??'Top'} onChange={e=>change(triggerPatch(s,e.target.value as Score['trigger']))}>
        <option value="Top">Play point</option><option value="Geometry">Follow geometry</option><option value="Custom">Custom points</option>
        <option value="Angle">Angular coincidence</option>
        <option value="Intersection">Path intersections</option><option value="View">View rhythm</option>
      </select></label>
      <TriggerText score={s}/>
      {s.trigger==='Geometry'&&<GeometryTargets score={s} change={change}/>}
      {s.trigger==='View'&&<ViewFigure score={s} change={change}/>}
      {s.trigger==='Custom'&&<>
        <Markers score={s} update={markers=>change({markers})}/>
        {slider('Point motion',s.sweep??0,0,6,sweep=>change({sweep}),' turns / cycle')}
        {s.layers.some(l=>l.markers)&&<button onClick={()=>change({layers:s.layers.map(l=>({...l,markers:undefined}))})}>Clear voice overrides</button>}
      </>}
      {s.trigger&&s.trigger!=='Top'&&<p>Steps advance per turn. Alignment timers track phase, independently of strikes.</p>}
      </Fold>
      <Fold main name="Cycle & tempo" holds="Cycle length, Start, Freeze">
      {s.seconds&&s.layers.slice(0,s.count).every(l=>l.turns!==undefined)
        ?<p>These voices use fixed turns. Use Speed above the stage to slow down or speed up the whole scene.</p>
        :range('bpm','Master tempo',12,160,' BPM')}
      <label>Cycle length<Hint name="Cycle length"/><select value={s.seconds?'custom':s.cycle} onChange={e=>{
        const value=e.target.value
        change(value==='custom'?{seconds:customSeconds(s.cycle*60/s.bpm)}:{cycle:+value,seconds:undefined})
      }}>
        {cycles.map(n=><option key={n} value={n}>{n} beats · {timeLabel(n*60/playbackBpm(s))}</option>)}
        <option value="custom">Custom duration</option>
      </select></label>
      {s.seconds&&<Duration key={s.seconds} seconds={s.seconds} apply={seconds=>change({seconds})}/>}
      <p>{s.seconds?'Cycle length controls the pace of custom turn counts. Tempo affects automatic counts. Custom durations run from 8 seconds to one hour. ':'Longer cycles slow the drift. '+(s.cycle*60/s.bpm>3600?'Custom duration is limited to one hour, so this cycle would be shortened. ':'')}
        Adjust individual turns in Parts.</p>
      {s.layers.some(v=>v.turns!==undefined)&&<button onClick={()=>change({layers:s.layers.map(v=>({...v,turns:undefined}))})}>Restore automatic speeds</button>}
      <label>Start<Hint name="Start"/><select value={s.start??'As composed'} onChange={e=>change({start:e.target.value==='As composed'?undefined:e.target.value as Score['start']})}>
        <option value="As composed">As composed</option>
        <option value="Together">Together · watch them separate</option>
        <option value="Apart">Apart · watch them come together</option>
      </select></label>
      <p>{startText}</p>
      {plan&&jump&&<div className="row">{startChoices.map(to=><button key={to} onClick={()=>jump(to)}>{'Jump to '+to.toLowerCase()}</button>)}</div>}
      <PartSlowly score={s} change={change} together={stacked?undefined:()=>jump?.('Together')}/>
      {s.layers.slice(0,s.count).some(v=>freeRunning(v)||v.phase!==0)&&<>
        <p>Restart the cycle with drift removed. Freeze keeps the current offsets. Glide returns to alignment over one cycle.</p>
        <div className="row">
          <button onClick={()=>timing('freeze')}>Freeze</button>
          <button onClick={()=>timing('glide')}>Glide</button>
          <button onClick={()=>timing('align')}>Realign</button>
        </div>
      </>}
      <details>
        <summary>Starting positions</summary>
        <p>Space active voices evenly around the circle or align them at the top. Spreading disables the reunion countdown.</p>
        <div className="pair">
          <button onClick={()=>change({settle:false,layers:s.layers.map((v,j)=>({...v,phase:j<s.count?Math.round(j*360/s.count):0}))})}>Spread evenly</button>
          <button onClick={()=>change({settle:false,layers:s.layers.map(v=>({...v,phase:0}))})}>Zero phases</button>
        </div>
      </details>
      <details>
        <summary>Orbit speeds · {(rate(s,0)*playbackBpm(s)).toFixed(2)} RPM on voice 1</summary>
        {slider('Target base speed',s.baseRPM??s.bpm/4,1,60,baseRPM=>change({baseRPM}),' RPM',.25)}
        <p>{s.layers.slice(0,s.count).every(v=>v.turns!==undefined)?'Not used: every voice has a fixed speed. Restore automatic speeds to use it.':'Automatic speeds round to whole turns for exact reunion. Custom counts override the target.'}</p>
        {s.baseRPM!==undefined&&<button onClick={()=>change({baseRPM:undefined})}>Follow tempo</button>}
        <div className="speedGrid">{s.layers.slice(0,s.count).map((v,j)=>
          <button key={j} onClick={()=>{select(j);setTab('Parts')}}>
            <span>{v.name||'Voice '+(j+1)}</span>{(rate(s,j)*playbackBpm(s)).toFixed(2)} RPM
          </button>)}</div>
      </details>
      </Fold>
      {unfolding}
      <Fold name="More rhythm" holds="Quantize, Swing, Chaos" at="Variation">
      <label>Quantize to beat<Hint name="Quantize to beat"/><select value={s.grid??0} onChange={e=>change({grid:+e.target.value})}>
        <option value={0}>Off</option>
        {[2,3,4,5,7,8,11,16].map(n=><option key={n} value={1/n}>1/{n} beat</option>)}
      </select></label>
      {slider('Swing',s.swing??0,0,33,swing=>change({swing}))}
      {!!(s.grid||s.swing)&&<p>{s.trigger==='Angle'?'Meetings snap to the grid and both voices sound together. Swing delays alternate grid steps, so choose a grid to hear it.'
        :s.trigger==='Custom'&&s.sweep?'Moving points keep exact encounters. Quantize and swing shift each turn of the motion, so notes can fall between grid steps.'
        :'Each strike snaps to the grid, then swing delays alternate strikes. Motion follows the notes. Full reunions stay exact on the cycle boundary.'}</p>}
      <div className="dials">{dial('chaos','Chaos',0)}</div>
      {shaped&&<p>Melody shape is {s.melodyShape} (Music): Chaos only varies loudness.</p>}
      </Fold>
    </>}
    {tab==='Mix'&&<>
      {sh&&<>
        <strong {...section('Shape mix')}>{sh.title} · its own mix</strong>
        <div className="dials">
          <Dial label="Shape level" value={sh.art.level} min={0} max={150} unit="%" set={level=>sh.setArt({level})}/>
          <Dial label="Shape pan" value={sh.art.pan??0} min={-100} max={100} own={sh.art.pan?'own':undefined} format={v=>v?(v<0?'L ':'R ')+Math.abs(v):'Centre'}
            set={pan=>sh.setArt({pan:pan||undefined})}/>
          <Dial label="Effects send" value={sh.art.send??100} min={0} max={200} unit="%" own={sh.art.send!==undefined?'own':undefined}
            set={send=>sh.setArt({send:send===100?undefined:send})}/>
        </div>
        <p>Shape level is this shape’s fader against the other shapes. Shape pan moves all its voices left or right. Effects send is how much of it reaches the reverb and echo below: 100% as the rest of the scene, 0% dry (no chorus or reflections either), 200% twice the reverb and echo. Shimmer stays the scene’s.</p>
        <div className="row"><button className="resetOwn" disabled={sh.art.pan===undefined&&sh.art.send===undefined} onClick={()=>sh.reset([],['pan','send'])}>Reset mix to scene</button></div>
        <hr/>
      </>}
      <div className="row" {...section('Balance')}><strong>Mix balance{whole}</strong><Hint name="Mix"/></div>
      <div className="mixChoices">
        <button onClick={()=>change(clearMix)}>Clear notes</button>
        <button onClick={()=>change(originalMix)}>Original</button>
        <button onClick={()=>change({ambienceLevel:0,effectsLevel:0})}>Dry notes</button>
        <button onClick={()=>change({resonance:75,ambienceLevel:80})}>Deep resonance</button>
      </div>
      <div className="dials">
        {dial('notesLevel','Struck notes',clearMix.notesLevel,0,200)}
        {dial('ambienceLevel','Ambience',clearMix.ambienceLevel)}
        {dial('effectsLevel','Effects',clearMix.effectsLevel)}
        {main&&<Dial label="Shape level" value={main.level} min={0} max={150} unit="%" set={main.set}/>}
        {dial('resonance','Resonance',0)}{dial('space','Reverb',46)}
        {!!s.progression?.length&&s.ensemble?.texture!=='Notes only'&&<>{dial('bass','Bass root',55)}{dial('pad','Chord pad',48)}</>}
      </div>
      {!s.progression?.length?<p>Enable Chord progression in Music to hear the sustained bass and pad.</p>:
        s.ensemble?.texture==='Notes only'&&<p>Choose a chord sound in Music to hear bass and pad.</p>}
      <p>Ambience controls bass, chord pad and Air. Effects controls the reverb, echo, chorus, reflections and shimmer returns.{main&&(stacked?' Shape level is '+stacked+'’s own fader.':' Shape level is this shape’s fader, for when you add another.')}</p>
      <Fold name="More levels" holds="Ducking, Recovery, Air" at="Room for notes">
      <div className="dials">
        {dial('duckDepth','Ducking',clearMix.duckDepth,0,15,' dB',1,!s.progression?.length)}
        {dial('duckRecovery','Recovery',clearMix.duckRecovery,100,2500,' ms',25,!s.progression?.length)}
        {dial('air','Air',0)}
      </div>
      <p>{s.progression?.length?'Each strike briefly lowers the ambience. Set Ducking to 0 dB to keep the background steady.':'Ducking works with Chord progression on. Turn it on in Music to make room for each note. Air stays steady without it.'}</p>
      </Fold>
      <Fold name="Echo & space" holds="Delay, Chorus, Reflections, Shimmer">
      <strong {...section('Effect levels')}>Effects levels{whole}</strong>
      <div className="dials">{dial('delay','Delay',18)}{dial('feedback','Feedback',34,0,82)}
        {dial('echoTime','Echo time',375,50,1600,' ms',5)}{dial('tone','Wet filter',5500,300,10000,' Hz',50)}</div>
      <hr/><strong {...section('Space & depth')}>Space & depth{whole}</strong>
      <div className="dials">{dial('chorus','Chorus',0)}
        <Dial label="Chorus rate" value={s.chorusRate??.25} min={.05} max={1} step={.05} unit=" Hz" format={v=>v.toFixed(2)} set={v=>change({chorusRate:Math.round(v*100)/100})}/>
        {dial('reflections','Reflections',0)}{dial('roomSize','Room size',100,50,150)}{dial('shimmer','Shimmer',0)}</div>
      <p>Chorus adds slow, slightly detuned copies of the notes, panned apart, for width. Reflections adds the first echoes of a room before the reverb; Room size spaces them. Shimmer adds a soft halo an octave and a twelfth above each note, heard only in the reverb, so it needs Reverb above 0. All three return through Effects. 0% is the original sound.</p>
      </Fold>
      <p>Drag up or down to adjust. Save this scene keeps your mix with it.</p>
    </>}
    {tab==='Music'&&<>
      {sh?<p className="shapeOwn">{sh.title} plays the scene’s sound unless it keeps its own: a gold dot <OwnMark state="own"/> marks an own setting, and Reset to scene follows the scene again. Key, scale, chords and bass are the whole scene’s, so every shape stays in tune.</p>
        :followed}
      <strong {...section('Instruments')}>Note instruments{sh&&' · '+sh.title}</strong>
      <div className="pair"><label>Instrument<OwnMark state={sh?.state('sound')}/><Hint name="Instrument"/><InstrumentSelect label="Instrument" value={own('sound')} set={v=>setOwn({sound:v as Score['sound']})}/></label>
        <label>Second voice<OwnMark state={sh?.state('overlay')}/><Hint name="Second voice"/><InstrumentSelect label="Second voice" value={own('overlay')??'Off'} first="Off" set={v=>setOwn({overlay:v==='Off'?undefined:v as Score['overlay']})}/></label></div>
      {sh&&<>
        <label>Shape octave<OwnMark state={sh.art.transpose?'own':undefined}/><Hint name="Shape octave"/><select value={sh.art.transpose} onChange={e=>sh.setArt({transpose:+e.target.value})}>
          {[...new Set([...octaveShifts,sh.art.transpose])].sort((a,b)=>a-b).map(v=><option key={v} value={v}>{v%12?(v>0?'+':'')+v+' semitones':v?(v>0?'+':'−')+Math.abs(v/12)+(Math.abs(v)>12?' octaves':' octave'):'Scene’s octave'}</option>)}
        </select></label>
        <div className="row"><button className="resetOwn" disabled={!owned(['sound','overlay'])&&!sh.art.transpose} onClick={()=>sh.reset(['sound','overlay'],['transpose'])}>Reset sound to scene</button></div>
      </>}
      <p className="instrumentUse">{instrumentUseText(sh?.content??s)}</p>
      <Fold name="All sounds" holds="Every part’s own instrument"><SoundsOverview score={s} change={change} picked={sh?.art.id??0}/></Fold>
      <SoundDesigner score={s} change={change} shape={sh}/>
      <hr/><strong {...section('Key & scale')}>Key & scale{whole}</strong>
      <div className="pair"><label>Key<Hint name="Key"/><select value={heardKey(s)} onChange={e=>change(toKey(s,+e.target.value))}>{keys.map((k,j)=><option key={k} value={j}>{k}</option>)}</select></label><label>Transpose<Hint name="Transpose"/><select value={s.transpose??0} onChange={e=>change({transpose:+e.target.value||undefined})}>
        {[...new Set([...transposes,s.transpose??0])].sort((a,b)=>b-a).map(n=><option key={n} value={n}>{transposeName(n)}</option>)}</select></label></div>
      <label>Scale<Hint name="Scale"/><select value={s.scale} onChange={e=>{
        const scale=e.target.value
        change({scale,progression:s.progression?.map(n=>n%scales[scale].length),savedProgression:s.savedProgression?.map(n=>n%scales[scale].length)})
      }}>{Object.keys(scales).map(v=><option key={v}>{v}</option>)}</select></label>
      <Fold name="More pitch" holds={s.piece?'Tuning, Base octave':'Tuning, Base octave, Octave range'}>
      <div className="pair"><label>Tuning<Hint name="Tuning"/><select value={s.tuning??440} onChange={e=>change({tuning:+e.target.value===440?undefined:+e.target.value})}>
          {tunings.map(n=><option key={n} value={n}>{'A = '+n+({440:' · standard',432:' · lower',444:' · higher'})[n]}</option>)}</select></label>
        {field('octave','Base octave',[2,3,4,5])}</div>
      {!s.piece&&<label>Octave range<Hint name="Octave range"/><select value={s.octaveRange??0} onChange={e=>change({octaveRange:(+e.target.value||undefined) as Score['octaveRange']})}>
        {octaveRanges.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>}
      </Fold>
      <Fold main name="Chords" holds="Progression, Change chord">
      <div className="row"><strong>Chord progression{whole}<Hint name="Chord progression"/></strong>
        <button aria-pressed={!!s.progression} onClick={()=>change(s.progression
          ?{savedProgression:s.progression,progression:undefined}
          :{progression:s.savedProgression??(grouped?[0,5,2,6,3,1,4,2]:[0,5,2,6]),savedProgression:undefined})}>{s.progression?'On':'Off'}</button>
      </div>
      {s.progression&&<>
        <div className="chords">{s.progression.map((degree,j)=>
          <select key={j} aria-label={'Chord '+(j+1)} value={s.voicings?.[j]?'custom':degree} onChange={e=>change({voicings:withoutChord(s,j),progression:s.progression!.map((v,n)=>j===n?+e.target.value:v)})}>
            {s.voicings?.[j]&&<option disabled value="custom">{voicingName(s.voicings[j])}</option>}
            {scales[s.scale].map((_,d)=><option key={d} value={d}>{chordAt({...s,voicings:undefined,progression:[d]},0).name}</option>)}
          </select>)}</div>
        <div className="pair">
          <button disabled={s.progression.length>=1024} onClick={()=>change({progression:[...s.progression!,0]})}>Add chord</button>
          <button disabled={s.progression.length<=1} onClick={()=>change({progression:s.progression!.slice(0,-1),voicings:withoutChord(s,s.progression!.length-1)})}>Remove last</button>
        </div>
        <Progression score={s} change={change}/>
        <HarmonyWalk score={s} change={change}/>
        <Voicings score={s} change={change}/>
        {!grouped&&!special&&<><div className="row"><button aria-pressed={!!s.scaleFollowsChord} onClick={()=>change({scaleFollowsChord:s.scaleFollowsChord?undefined:true})}>Scale follows chord</button></div>
          <p>{s.scaleFollowsChord?'Melody voices take each custom chord’s own scale, so they follow chords outside the key (Harmony walk).':'Melody voices keep the key’s scale under custom chords.'}</p></>}
        {talking?<p>The chord moves each time every ring agrees: one chord a phrase, the last held through the release.</p>:pens?<p>The chord moves each time the pendulums are swung again: one chord a drawing.</p>:piecing?<p>The chords are the piece’s own, in its rhythm (a chord a bar): edit them here and the soft pad and the variation voices follow; the written notes stay as written.</p>:s.ensemble?<Builder tab={tab} score={s} change={change}/>:<><label>Change chord <Hint name="Change chord"/><span className="accentText">every {timeLabel(chordSeconds)}</span>
          <select value={s.chordRuns?'run'+s.chordRuns:leader<0?span.value:'leader'} onChange={e=>{const v=e.target.value;change(v==='leader'?{chordRuns:undefined}:{...chordClock(v),...bassLeader<0||v.startsWith('run')?{}:{layers:s.layers.map(v=>v.changesChord?{...v,changesChord:undefined}:v)}})}}>
            {bassLeader>=0&&<option value="leader">On each strike of {s.layers[bassLeader].name||'voice '+(bassLeader+1)}</option>}
            {span.extra&&<option value={span.value}>Every {span.name??timeLabel(chordLength({...s,chordRuns:undefined,layers:s.layers.map(v=>({...v,changesChord:undefined}))})*60/playbackBpm(s))}{bassClock?' · on each bass strike':''}</option>}
            <option value={1/64}>Every 1/64 cycle</option><option value={1/32}>Every 1/32 cycle</option><option value={1/16}>Every 1/16 cycle</option>
            <option value={.125}>Every eighth cycle</option><option value={.25}>Every quarter cycle</option>
            <option value={.5}>Every half cycle</option><option value={1}>Every full cycle</option>
            <RunOptions score={s}/>
          </select></label>{leader>=0&&<p>{leaderText} Choose a span to change chords on the clock again.</p>}</>}
      </>}
      </Fold>
      {talking&&<TalkMusic score={s} change={change}/>}
      {pens&&<PenMusic score={s} change={change}/>}
      {piecing&&<PieceMusic score={s} change={change}/>}
      {(bass||!grouped&&!special)&&<Fold name="Bass & pad" holds={bass?'Instruments, octaves, Chord swell':'Bass voice octave'} at="Bass & pad">
      {!grouped&&!special&&<>
        <label>Bass voice octave<Hint name="Bass voice octave"/><select value={s.bassVoiceOctave??0} onChange={e=>change({bassVoiceOctave:+e.target.value||undefined})}>
          <option value={1}>Upper (+1)</option><option value={0}>Original</option><option value={-1}>Deep (−1)</option><option value={-2}>Deeper (−2)</option>
        </select></label>
        <p>{basses?'Moves the '+(basses>1?basses+' Bass voices':'Bass voice')+' by octaves. Set, no note goes below A0 (27.5 Hz): a lower one folds up an octave, so two bass voices can meet on one note.'+
          (lowest?' Here every Bass voice already sounds in the lowest octave, so a lower setting plays the same notes.':''):'No voice has the Bass role yet. Add bass voice in Parts adds one on the chord’s bass note.'}</p>
      </>}
      {bass&&<>
        <div className="pair">
          <label>Bass instrument<Hint name="Bass instrument"/><select value={s.bassSound??'Pure sine'} onChange={e=>change({bassSound:e.target.value as Score['bassSound']})}>
            {Object.keys(bassPatches).map(v=><option key={v}>{v}</option>)}
          </select></label>
          <label>Bass octave<Hint name="Bass octave"/><select value={s.bassOctave??0} onChange={e=>change({bassOctave:+e.target.value})}>
            <option value={-1}>Deep (−1)</option><option value={0}>Original</option><option value={1}>Upper (+1)</option>
          </select></label>
        </div>
        {slider('Bass tuning',s.bassOffset??0,-12,12,bassOffset=>change({bassOffset}),' st')}
        <p>Deep (−1) already reaches G0 to F♯1, the floor of hearing, so the sustained bass goes no lower. Bass voice octave moves the struck Bass voices.</p>
        <label>Pad instrument<Hint name="Pad instrument"/><PadSelect value={s.padSound} set={padSound=>change({padSound})}/></label>
        <div className="pair">
          <label>Chord swell<Hint name="Chord swell"/><select value={s.chordSwell??'Off'} onChange={e=>change({chordSwell:e.target.value==='Off'?undefined:e.target.value as Score['chordSwell']})}>
            <option>Off</option>{swells.map(v=><option key={v}>{v}</option>)}</select></label>
          {s.chordSwell&&<label>Swell fade<Hint name="Swell fade"/><select value={s.swellFade??8} onChange={e=>change({swellFade:+e.target.value===8?undefined:+e.target.value})}>
            {swellFades.map((n,j)=><option key={n} value={n}>{['Short','Medium','Long'][j]+' · '+n+' s'}</option>)}</select></label>}
        </div></>}
      </Fold>}
      <Fold main name="Melody" holds={'Motion, shape, Attack, Release'+(sh?' · '+sh.title:'')}>
      {(sh?!sh.content.ensemble:!s.ensemble&&!special||s.stack?.some(v=>v.content&&!v.content.ensemble))&&<label>Melodic motion<OwnMark state={sh?.state('mode')}/><Hint name="Melodic motion"/>
        <select value={own('mode')} onChange={e=>setOwn({mode:e.target.value as Score['mode']})}>
          {['Fixed','Rise','Fall','Bounce','Wander'].map(v=><option key={v}>{v}</option>)}</select></label>}
      {(sh?!sh.content.ensemble:!s.ensemble&&!special)&&<>
        <label>Melody shape<OwnMark state={sh?.state('melodyShape')}/><Hint name="Melody shape"/><select value={own('melodyShape')??'As composed'} onChange={e=>setOwn({melodyShape:e.target.value as Score['melodyShape']})}>
          {melodyShapes.map(v=><option key={v}>{v}</option>)}
        </select></label>
        <p>{shapeText[own('melodyShape')??'As composed']}{(own('melodyShape')??'As composed')!=='As composed'&&' Voice 1 is lowest, and each voice gets its own note while the range allows. Melodic motion moves all voices together, keeping their order. Chaos, Harmony, Scale degree index and pattern Pitch shift do not change pitch while a shape is on. Bass and Drum voices keep their own pitches.'}</p>
      </>}
      <div className="dials">{ownDial('attack','Attack',8,3,900,' ms')}{ownDial('release','Release',2300,150,12000,' ms')}{own('overlay')&&ownDial('blend','Blend',30)}
        {(sh?!sh.content.ensemble:!s.ensemble&&!special)&&ownDial('harmony','Harmony',85)}</div>
      {sh&&<div className="row"><button className="resetOwn" disabled={!owned(melodyKeys)} onClick={()=>sh.reset(melodyKeys)}>Reset melody to scene</button></div>}
      </Fold>
    </>}
    {!grouped&&!special&&tab==='Parts'&&<>
      <strong {...section('Voice')}>Edit a voice</strong>
      {/* The buttons that add or remove voices sit in one row above the voice
          grid, so adding voices never moves them; the rest follow the grid. */}
      <div className="layerActions adds">
        {edit('Add',s.count>=cap)}{edit('Duplicate',s.count>=cap)}{edit('Remove',s.count===2)}
        <button disabled={s.count>=cap} onClick={()=>{
          const result=addBass(s)
          if(result){change({layers:result.layers,count:result.count});select(result.index)}
        }}>Add bass voice</button>
      </div>
      <div className="voices">{s.layers.slice(0,s.count).map((v,j)=>
        <button key={j} title={v.name||"Voice "+(j+1)} style={{color:palettes[s.palette][j%palettes[s.palette].length],opacity:v.muted?.5:1}}
          aria-pressed={i===j} onClick={()=>select(j)}>{j+1}{v.solo?' •':''}
          {v.name&&<span>{v.name}</span>}</button>)}</div>
      <div className="layerActions">
        {edit('Inward',i===0)}{edit('Outward',i===s.count-1)}
        <button disabled={!s.layers.some(v=>v.solo)} onClick={()=>change({layers:s.layers.map(v=>({...v,solo:false}))})}>Clear solos</button>
      </div>
      <div className="row"><strong>Voice {i+1}</strong>
        <button aria-pressed={!!l.solo} onClick={()=>layer({solo:!l.solo,muted:false})}>Solo</button>
        <button onClick={()=>layer({muted:!l.muted,solo:false})}>{l.muted?'Unmute':'Mute'}</button></div>
      {plays&&<><label className="voiceNote">Plays<Hint name="Voice note"/><select aria-label="Voice note" disabled={!plays.choices.length} value={plays.now}
        onChange={e=>change({layers:plays.choices.find(c=>c.to===+e.target.value)!.layers})}>
        {[...plays.choices.map(c=>c.to),plays.now].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{noteName(n)}</option>)}</select></label>
        {!plays.choices.length&&<p>Melody shape ({s.melodyShape}) sets every voice’s note. Choose As composed under Melody in Music to pick each one here.</p>}</>}
      <label {...section('Sound')}>Part instrument<Hint name="Part instrument"/><InstrumentSelect label="Part instrument" value={l.sound} first="Inherit" inherit={s.sound} set={v=>layer({sound:v as Layer['sound']})}/></label>
      {slider('Volume',l.volume,0,100,volume=>layer({volume}))}
      {slider('Stereo pan',l.pan,-100,100,pan=>layer({pan}))}
      <Fold name="More voice" holds="Name, Role, Scale degree, Turns" at="Pitch">
      <label>Voice name<Hint name="Voice name"/><input aria-label="Voice name" type="text" maxLength={48} placeholder={'Voice '+(i+1)} value={l.name??''} onChange={e=>layer({name:e.target.value})}/></label>
      <label>Role<Hint name="Role"/><select value={l.role??'Melody'} onChange={e=>layer({role:e.target.value as Layer['role']})}>
        <option>Melody</option><option>Bass</option><option>Drum</option>
      </select></label>
      {l.role==='Bass'&&<>
        <label>Bass note<Hint name="Bass note"/><select value={l.bassNote??'Own pitch'} onChange={e=>layer({bassNote:e.target.value==='Own pitch'?undefined:e.target.value as Layer['bassNote']})}>
          <option>Own pitch</option>{bassNotes.map(v=><option key={v}>{v}</option>)}
        </select></label>
        {slider('Bass interval',l.bassInterval??(l.bassNote?0:-12),-36,24,bassInterval=>layer({bassInterval}),' st')}
        <p>{l.bassNote?'Strikes the sustained bass’s note (Bass octave and Bass tuning in Music) plus this offset: each chord’s root, or the bass of a slash chord. Scale degree, Melodic motion and Chaos leave it in place.':'Set the offset in semitones. −12 drops one octave, −7 drops a fifth and 0 keeps the melody pitch.'}</p>
        <div className="row"><button aria-pressed={!!l.changesChord} onClick={()=>layer({changesChord:l.changesChord?undefined:true})}>Changes chord</button><Hint name="Changes chord"/></div>
        <p>{!s.progression?.length?'Each strike of this voice moves to the next chord. Turn on Chord progression in Music to hear the chords.'
          :!l.changesChord?'Off: chords follow Change chord in Music. On: each strike of this voice moves to the next chord, so a chord lasts from one strike to the next.'
          :s.chordRuns?'Change chord in Music waits for the runs, so this voice moves no chords for now.':leader===i?leaderText:'Another Bass voice is slower, so it leads the chords and this one adds nothing.'}</p>
        <label>Bass dynamics<Hint name="Bass dynamics"/><select value={l.bassDynamics??'Steady'} onChange={e=>layer({bassDynamics:e.target.value==='Steady'?undefined:e.target.value as Layer['bassDynamics']})}>
          <option>Steady</option>{bassDynamicsModes.map(v=><option key={v}>{v}</option>)}
        </select></label>
        <p>{{Steady:'Every strike at the voice’s own level, as before.','Cycle arc':'Softest just after the voices meet, swelling to full as they come back together.',
          Meetings:'Full when the strike lands with the melody voices lined up, softer when it lands alone.'}[l.bassDynamics??'Steady']} Never louder than Steady.</p>
      </>}
      {l.role==='Drum'&&<p>Drum sweeps down to the selected pitch with a short decay. Scale degree sets its tuning.</p>}
      {slider('Scale degree index',l.degree,0,11,degree=>layer({degree}),'')}
      {shaped&&l.role!=='Bass'&&l.role!=='Drum'&&<p>Melody shape ({s.melodyShape}) sets this voice’s pitch from its place among the voices. Scale degree index and Pitch shift apply with As composed.</p>}
      <hr/><strong {...section('Timing')}>Voice timing</strong>
      <label>Turns per cycle <Hint name="Turns per cycle"/><span className="accentText">{(rate(s,i)*playbackBpm(s)).toFixed(2)} RPM</span>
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
      {slider('Start phase',Math.min(359,Math.round(l.phase)),0,359,phase=>layer({phase}),'°')}
      <p>Use zero phase on every voice for exact alignment.</p>
      </Fold>
      <div {...section('Steps')}>
        {s.trigger==='Custom'&&<Markers key={'markers'+i} score={s} voice={i} update={markers=>layer({markers})}/>}
        <Pattern key={i} steps={l.steps} set={steps=>layer({steps})}/>
      </div>
      <details>
        <summary>Free timing · {freeRunning(l)?'On':'Off'}</summary>
        <label>Speed ratio<Hint name="Speed ratio"/><select value={l.multiplier??1} onChange={e=>layer({multiplier:+e.target.value})}>
          {[1/11,1/7,1/5,1/4,1/3,1/2,2/3,1,1.5,2,3,4,5,7,11].map(n=>
            <option key={n} value={n}>{n<1?n===2/3?'2/3×':'1/'+Math.round(1/n)+'×':n+'×'}</option>)}
        </select></label>
        {slider('Fine drift',(l.drift??0)/100,-2,2,drift=>layer({drift:Math.round(drift*100)}),'%',.01)}
        <p>Speed changes move the planet to its new position at the current time. Maximum 180 RPM. Exact reunion is disabled during drift.</p>
        <button onClick={()=>layer({multiplier:1,drift:0,phase:0})}>Reset timing</button>
      </details>
      <details>
        <summary>Microtiming</summary>
        {slider('Shift',l.shift??0,-100,100,shift=>layer({shift}),' ms')}
        {slider('Humanize',l.humanize??0,0,100,humanize=>layer({humanize}),' ms')}
        <p>Shift moves each strike. Humanize adds a repeatable variation. Motion follows the notes and shared downbeats stay fixed in exact mode.</p>
      </details>
    </>}
    {tab==='Visuals'&&<>
      {talking&&<TalkVisuals score={s} change={change}/>}
      {pens&&<PenVisuals score={s} change={change}/>}
      {piecing&&<PieceVisuals score={s} change={change}/>}
      {!grouped&&!special&&<><strong {...section('Views')}>View</strong><label>View<Hint name="View"/><select value={s.view??'Orbits'} onChange={e=>change({view:e.target.value as Score['view']})}>
        <option>Orbits</option><option>Pendulums</option><option>Ripples</option><option>Strings</option><option>Lissajous</option><option>Cascade</option><option>Spokes</option><option>Plate</option><option>Seeds</option><option>Epicycles</option><option>Orrery</option><option>Moiré</option><option>Billiards</option><option>Farey</option><option>Ringing</option>
      </select></label>
      <ViewOffer score={s} change={change}/>
      {orbiting&&<><label>Orbit path<Hint name="Orbit path"/><select value={s.orbitPath??'Circle'} onChange={e=>change({orbitPath:straightPaths.find(p=>p===e.target.value)})}>
        {['Circle',...straightPaths].map(p=><option key={p}>{p}</option>)}
      </select></label><p>The shape every voice travels. Only the drawing changes.</p></>}
      {s.view==='Orrery'&&<OrreryOptions score={s} change={change}/>}
      {s.view==='Moiré'&&<MoireOptions score={s} change={change}/>}
      {s.view==='Billiards'&&<BilliardsOptions score={s} change={change}/>}
      {view==='Epicycles'&&<>
        <label>Arm spin<Hint name="Arm spin"/><select value={s.armSpin??'Forward'} onChange={e=>change({armSpin:e.target.value==='Alternate'?'Alternate':undefined})}>
          <option value="Forward">Forward · every arm one way</option><option value="Alternate">Alternate · every other arm back</option>
        </select></label>
        <label>Arm lengths<Hint name="Arm lengths"/><select value={s.armLengths??'Harmonic'} onChange={e=>change({armLengths:e.target.value==='Golden'?'Golden':undefined})}>
          <option value="Harmonic">Harmonic · 1, 1/2, 1/3…</option><option value="Golden">Golden · each 1/φ of the last</option>
        </select></label>
        <div className="row"><button aria-pressed={!!s.figureAhead} onClick={()=>change({figureAhead:s.figureAhead?undefined:true})}>Whole figure</button></div>
        <p>{s.figureAhead?'The whole figure shows faintly from the start, and the pen traces it.':'Turn on Whole figure to see the coming figure faintly from the start.'} {s.armSpin==='Alternate'?'Every other arm turns backwards, which folds the figure into stars and petals.':'Every arm turns the same way.'} The tip of the last arm draws the figure; it closes as the voices come home together. Trail sets how long the drawing stays bright. Only the drawing moves.</p>
      </>}
      </>}
      {!special&&<Fold name="More view" holds={grouped?'2D and 3D camera':'Seed spirals, Orbit flattening'} at="Camera & depth">
      {/* Seed spirals: drawing only, the Seeds view. */}
      {!grouped&&<>
      <div className="row"><button aria-pressed={!!s.seedSpirals} onClick={()=>change({seedSpirals:s.seedSpirals?undefined:true})}>Seed spirals</button></div>
      <p>{s.view!=='Seeds'?'Seed spirals lights the spirals of the Seeds view. Choose Seeds to see it.'
        :s.seedSpirals?'Each strike lights the spiral through its seed, the bass sends a ring out from the centre, and settled seeds dim, so the newest read clearest. The whole head lights again when the voices meet.'
        :'Turn on to light the spiral through each new seed, send a ring out with each bass note, and dim settled seeds so the newest read clearest.'} Only the drawing changes.</p></>}
      {grouped?<>
        <div className="pair">
          <button aria-pressed={!s.camera} onClick={()=>change({camera:undefined})}>2D</button>
          <button aria-pressed={!!s.camera} onClick={()=>change({camera:s.camera??homeCamera})}>3D</button>
          {s.camera&&<button onClick={()=>change({camera:homeCamera})}>Reset camera</button>}
        </div>
        {s.camera?<>
          <p>Drag the stage, or turn the dials, to orbit the pattern.</p>
          {/* The dials read and write the same camera as a drag on the stage, which can leave turn anywhere in ±360°. */}
          <div className="dials">
            <Dial label="Camera tilt" min={-90} max={90} unit="°" value={Math.round(s.camera.pitch)} set={pitch=>change({camera:{...s.camera!,pitch}})}/>
            <Dial label="Camera turn" min={-180} max={180} unit="°" value={Math.round(((s.camera.yaw%360)+540)%360-180)} set={yaw=>change({camera:{...s.camera!,yaw}})}/>
            <Dial label="Zoom" min={40} max={200} unit="%" value={s.camera.zoom} set={zoom=>change({camera:{...s.camera!,zoom}})}/>
            <Dial label="3D depth" min={0} max={100} value={s.ensemble!.depth} set={depth=>change({ensemble:{...s.ensemble!,depth}})}/>
          </div>
        </>:<p>Switch to 3D to tilt, turn and zoom the camera and give the paths depth.</p>}
      </>:<>
        {orbiting?<>{range('ellipse','Orbit flattening',0,50)}<p>Orbit flattening tilts the rings into ellipses.</p></>
          :<p>{s.trigger==='Intersection'?'Path intersections keep the orbits round, so Orbit path and Orbit flattening are off.':'Choose Orbits to change the rings with Orbit path and Orbit flattening.'}</p>}
        <p>A full 3D camera with tilt, turn and zoom is in Repeating groups (<ShapesPlace/>).</p>
      </>}
      </Fold>}
      <Fold main name="Movement" holds={'Motion, Backdrop'+(sh?' · whole scene':'')}><MotionOptions score={s} change={change}/></Fold>
      <Fold main name="Color & light" holds={'Palette, Trail, Bloom, Links'+(sh?' · '+sh.title:'')}>
      {sh?<p className="shapeOwn">{sh.title} looks like the scene unless it keeps its own: a gold dot <OwnMark state="own"/> marks an own setting, and Reset look to scene gives back all of them, with Pitch layout, Copies share rings and Cue lead further down. Its view, path, camera and strike points are always its own.</p>:followed}
      {field('palette','Palette',Object.keys(palettes))}
      <div className="dials">{ownDial('trail','Trail',65)}{ownDial('glow','Bloom',72)}{ownDial('links','Links',20)}</div>
      {sh&&<div className="row"><button className="resetOwn" disabled={!owned(shapeLook)} onClick={()=>sh.reset(shapeLook)}>Reset look to scene</button></div>}
      </Fold>
      <Fold name="More light" holds="Chains, Star field, Bass currents, Detail">
      <div className="row"><span><button aria-pressed={!!s.chains} onClick={()=>change({chains:s.chains?undefined:true})}>Chains</button><OwnMark state={sh?.state('chains')}/></span></div>
      <p>{talking?'Chains joins the last dozen notes in the order they were said. Links sets how bright the lattice path is.':piecing?'Trail and Chains are not used by a piece. Bloom lights each note as it sounds.':pens?'Chains joins the pen tips, inner to outer. Links joins two pens when they strike together. Trail keeps the strike rings longer and Bloom lights the pen tips.':grouped?'Chains shows each group’s strand, the line Links draws, even with Links at zero.':s.view==='Plate'?'Chains threads each voice group’s wheels round the plate, low notes to high. On Plate the sand joins the voices, so Links draws nothing.':'Chains threads each voice group on one thin line, low notes to high.'}</p>
      {sh&&<><hr/><strong>Background · whole scene</strong></>}
      {slider('Star field',s.stars??100,0,100,stars=>change({stars}))}
      <div className="dials">{dial('currentDepth','Bass currents',50)}{dial('currentPeriod','Pass time',48,12,180,' s')}</div>
      <label>Detail<Hint name="Detail"/><select value={detail} onChange={e=>{const m=e.target.value as DetailMode;writeDetail(m);setDetail(m)}}>
        {detailModes.map(m=><option key={m}>{m}</option>)}
      </select></label>
      <p>How much the stage draws, on this device. Auto draws less while the picture can't keep up and more again when it can. Light draws fewer currents, stars, reflections and threads, dims older seeds sooner and draws the Harmonograph's lines with fewer points.</p>
      </Fold>
      <Fold name="Pitch & cues" holds="Pitch layout, Cue lead" at="Pitch & cues">
      {!special&&<div className="row"><button onClick={()=>{setTab('Rhythm');void reveal('Strike points')}}>Strike points are in Rhythm ›</button></div>}
      {talking?<p>The cloud of the next note’s possible pitches appears Cue lead seconds before it sounds, each as bright as it is likely. Pitch layout puts low candidates nearer the iris (Low inside) or further out (High inside).</p>
      :piecing?<p>The notes still to come in this turn wait faintly ahead of the hand. Pitch layout draws low notes inside (Low inside) or outside (High inside) on the Score wheel.</p>
      :pens?<p>A ring closes on the centre line where each pen will next strike, Cue lead seconds before. Pitch layout draws the low pens inside (Low inside) or outside (High inside); Voice order and Speed order keep the pens in number order, low inside.</p>
      :grouped&&<p>Each note plays when it reaches a diamond. Change the spacing and drift in Rhythm, or choose a chord cue in Music.</p>}
      {special?<label>Pitch layout<Hint name="Pitch layout"/><select value={layout} onChange={e=>change({pitchLayout:e.target.value as Score['pitchLayout']})}>
        {pitchLayouts.map(v=><option key={v} value={v}>{{'Low inside':'Low inside → high outside','High inside':'High inside → low outside','Voice order':'Voice order','Speed order':'Speed order · fastest inside'}[v]}</option>)}
      </select></label>:pitchLayout}
      {!grouped&&!special&&sharedRings}
      {slider('Cue lead',s.cueSeconds??2,0,6,cueSeconds=>change({cueSeconds}),' s',.5,sh?.state('cueSeconds'))}
      <p>{special?'':grouped?s.camera?'Drag the 3D stage to rotate it. ':'':'Click a point to audition its voice. '}Use Zen for an unobstructed view.</p>
      </Fold>
    </>}
  </>
}

function Duration({seconds,apply}:{seconds:number;apply:(n:number)=>void}){
  const [draft,setDraft]=useState(String(seconds))
  return <form onSubmit={e=>{e.preventDefault();apply(customSeconds(Number(draft)))}}>
    <label>Base duration in seconds <Hint name="Duration in seconds"/><span className="accentText">{timeLabel(seconds)}</span>
      <input type="number" required min={8} max={3600} value={draft} onChange={e=>setDraft(e.target.value)}/>
    </label>
    <div className="row">
      {[30,300,600,3600].map(n=><button type="button" key={n} aria-pressed={seconds===n}
        onClick={()=>{setDraft(String(n));apply(n)}}>{n<60?'30s':n/60+'m'}</button>)}
      <button className="accent">Apply</button>
    </div>
  </form>
}
