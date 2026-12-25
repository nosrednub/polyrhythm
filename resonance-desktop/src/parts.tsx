// The parts of the studio that load on first use (lazy.ts). The stage, transport, Feel, the editor
// tabs, Layers and Find a tool stay in the first download; tests/bundle.test.mjs checks
// that the modules below do not.
import {once,part,Loading,Pending} from './lazy.ts'
import {viewLoads} from './visualizers/registry.ts'

// Engines: share links (and the full-scene codec), Shuffle and Randomize (with every Discovery
// version), New scene, MIDI.
export const loadShare=once(()=>import('./engine/share.ts'))
export const loadShuffle=once(()=>import('./engine/shuffle.ts'))
export const loadCreate=once(()=>import('./engine/create.ts'))
// The classical scenes in the main menu.
export const loadClassical=once(()=>import('./engine/classical.ts'))
export const loadHeadphones=once(()=>import('./engine/headphones.ts'))
export const loadSoft=once(()=>import('./engine/soft.ts'))
export const loadMidi=once(()=>import('./engine/midi.ts'))

// Which shape a click on the stage touches.
export const loadPick=once(()=>import('./visualizers/pick.ts'))

// Find a tool's index (the field is in the first download, Finder.tsx).
export const loadFinder=once(()=>import('./components/ToolFinder.tsx'))
// Tips for every control (the table of tips is large): they start loading as the studio first draws.
export const Tooltips=part(once(()=>import('./components/Help.tsx')),m=>m.Tooltips,()=>null)
// Panels.
export const Guide=part(once(()=>import('./components/Guide.tsx')),m=>m.Guide,()=><Loading label="Guide"/>)
export const Library=part(once(()=>import('./components/Library.tsx')),m=>m.Library,()=><div className="library" data-loading="">
  <div className="libraryActions"><button className="star" aria-label="Favorite" disabled>☆ Favorite</button></div>
  <Loading label="Library"/></div>)
// Share, in the header.
export const loadSharing=once(()=>import('./components/OpenDiscovery.tsx'))
export const SharePanel=part(loadSharing,m=>m.SharePanel,()=>null)
// Zen's glows and pill. Exit Zen shows at once, whatever is still loading.
export const ZenBar=part(once(()=>import('./components/ZenBar.tsx')),m=>m.ZenBar,p=><div className="zenBar awake"><div className="zenPill"><button className="exit" onClick={p.exit}>Exit Zen</button></div></div>)
// Key and pitch, from the key readout under the stage.
export const KeyPanel=part(once(()=>import('./components/KeyPanel.tsx')),m=>m.KeyPanel,p=><Pending className="panel keyPanel" label="Key and pitch" dialog="Key and pitch" close={p.close} outside/>)
// The scene's story: the line beside its name, and the panel.
const story=once(()=>import('./components/Story.tsx'))
export const StoryLine=part(story,m=>m.StoryLine,()=>null)
export const StoryPanel=part(story,m=>m.StoryPanel,p=><Pending className="story" label="About this scene" dialog="About this scene" close={()=>p.close(true)}/>)
// Placeholders of panels that open on top close on Escape (and a press outside) as the panels do.
export const ShufflePanel=part(once(()=>import('./components/ShufflePanel.tsx')),m=>m.ShufflePanel,p=><Pending className="panel shufflePanel" label="Shuffle options" close={p.close} outside/>)
export const Recorder=part(once(()=>import('./components/Recorder.tsx')),m=>m.Recorder,()=><div className="recorder" data-loading=""><button data-tool="Record" disabled>● Record</button></div>)
export const Night=part(once(()=>import('./components/Night.tsx')),m=>m.Night,p=><Pending className="nightSheet" dialog="Night mode" label="Night mode" close={p.close}/>)
export const Maker=part(once(()=>import('./components/Maker.tsx')),m=>m.Maker,()=><Loading label="New scene"/>)
export const Midi=part(once(()=>import('./components/Midi.tsx')),m=>m.Midi,()=><><hr/><Loading label="MIDI"/></>)
const art=once(()=>import('./components/ArtEditor.tsx'))
export const ArtEditor=part(art,m=>m.ArtEditor,()=><Loading label="Shape"/>)
export const Handles=part(art,m=>m.Handles,()=>null)
export const Pen=part(art,m=>m.Pen,()=>null)
export const SoundDesigner=part(once(()=>import('./components/SoundDesigner.tsx')),m=>m.SoundDesigner,()=><Loading label="Sound designer"/>)
export const HarmonyWalk=part(once(()=>import('./components/HarmonyWalk.tsx')),m=>m.HarmonyWalk,()=><Loading label="Harmony walk"/>)
// Instrument menus and the ▶ list beside them (Music, Parts, Sound).
const instruments=once(()=>import('./components/InstrumentOptions.tsx')),menu=()=><Loading label="Sounds" inline/>
export const InstrumentSelect=part(instruments,m=>m.InstrumentSelect,menu),PadSelect=part(instruments,m=>m.PadSelect,menu)
// Repeating groups: the pattern's Rhythm, chord cues, paths and camera.
export const Builder=part(once(()=>import('./components/Builder.tsx')),m=>m.Builder)
// Conversation and Harmonograph scenes' own editors.
const talk=once(()=>import('./components/Conversation.tsx'))
export const TalkRhythm=part(talk,m=>m.TalkRhythm),TalkMusic=part(talk,m=>m.TalkMusic),TalkVisuals=part(talk,m=>m.TalkVisuals),TalkParts=part(talk,m=>m.TalkParts)
const pens=once(()=>import('./components/Harmonograph.tsx'))
export const PenRhythm=part(pens,m=>m.PenRhythm),PenMusic=part(pens,m=>m.PenMusic),PenVisuals=part(pens,m=>m.PenVisuals),PenParts=part(pens,m=>m.PenParts)
// Pieces scenes' own editor (it reads MIDI files, so it loads only when a piece opens).
const pieces=once(()=>import('./components/Pieces.tsx'))
export const PieceRhythm=part(pieces,m=>m.PieceRhythm),PieceMusic=part(pieces,m=>m.PieceMusic),PieceVisuals=part(pieces,m=>m.PieceVisuals),PieceParts=part(pieces,m=>m.PieceParts)
// Orrery's Weave and Weave fade, shown on the Orrery view only.
export const OrreryOptions=part(once(()=>import('./components/Orrery.tsx')),m=>m.OrreryOptions)
// Moiré's Grating and Density, shown on the Moiré view only.
export const MoireOptions=part(once(()=>import('./components/Moire.tsx')),m=>m.MoireOptions)
// Billiards' Great table, shown on the Billiards view only.
export const BilliardsOptions=part(once(()=>import('./components/Billiards.tsx')),m=>m.BilliardsOptions)
// Part slowly, beside Start (Rhythm).
export const PartSlowly=part(once(()=>import('./components/PartSlowly.tsx')),m=>m.PartSlowly)
// Richer and Simpler, at the top of Feel.
export const Richer=part(once(()=>import('./components/Richer.tsx')),m=>m.Richer,()=><Loading label="Richer"/>)
// Every sound in this scene, in Sound.
export const SoundsOverview=part(once(()=>import('./components/SoundsOverview.tsx')),m=>m.SoundsOverview)
// Custom chords, under Chord progression.
export const Voicings=part(once(()=>import('./components/Voicings.tsx')),m=>m.Voicings)
// Custom points and Follow geometry's targets, by Note trigger.
const points=once(()=>import('./components/Points.tsx'))
export const Markers=part(points,m=>m.Markers),GeometryTargets=part(points,m=>m.GeometryTargets)
// Points per turn and per lap, View rhythm's dial and what each Note trigger does (Strike points).
const strikes=once(()=>import('./components/Markers.tsx'))
export const PointPresets=part(strikes,m=>m.PointPresets),LapPoints=part(strikes,m=>m.LapPoints),ViewFigure=part(strikes,m=>m.ViewFigure),TriggerText=part(strikes,m=>m.TriggerText),ViewOffer=part(strikes,m=>m.ViewOffer,()=>null)
// Turns pattern (Rhythm) and Step pattern (Parts), each in its own fold.
export const RhythmEditor=part(once(()=>import('./components/RhythmEditor.tsx')),m=>m.RhythmEditor)
export const Pattern=part(once(()=>import('./components/Pattern.tsx')),m=>m.Pattern)
// Repeating groups' own parts (Parts).
export const GroupLayers=part(once(()=>import('./components/GroupLayers.tsx')),m=>m.GroupLayers)
// Unfold and its length (Rhythm, Over time).
export const UnfoldOptions=part(once(()=>import('./components/Unfold.tsx')),m=>m.UnfoldOptions)
// Motion, its Hold still button on the stage, and Backdrop (Visuals, Movement & background).
const moving=once(()=>import('./components/Motion.tsx'))
export const MotionOptions=part(moving,m=>m.MotionOptions),HoldStill=part(moving,m=>m.HoldStill,()=>null)
// Stage views beyond Orbits (registry.ts): the stage asks for one the first frame a scene or shape shows it.
Object.assign(viewLoads,{
  conversation:once(()=>import('./visualizers/conversation.ts')),harmonograph:once(()=>import('./visualizers/harmonograph.ts')),
  pieces:once(()=>import('./visualizers/pieces.ts')),orrery:once(()=>import('./visualizers/orrery.ts')),
  plate:once(()=>import('./visualizers/plate.ts')),seeds:once(()=>import('./visualizers/seeds.ts')),
  epicycles:once(()=>import('./visualizers/epicycles.ts')),moire:once(()=>import('./visualizers/moire.ts')),
  billiards:once(()=>import('./visualizers/billiards.ts')),farey:once(()=>import('./visualizers/farey.ts')),
  ringing:once(()=>import('./visualizers/ringing.ts')),lens:once(()=>import('./visualizers/lens.ts')),backdrop:once(()=>import('./visualizers/backdrop.ts'))})
