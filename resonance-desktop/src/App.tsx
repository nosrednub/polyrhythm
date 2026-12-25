import {ToolFinder} from './components/Finder.tsx'
import {withStack} from './engine/unfold.ts'
import {artLayers,shareScene,editShape,resetShape,shapeSetting,shapeApart,type ArtLayer} from './engine/art.ts'
import {ShapePalette} from './components/ShapePalette.tsx'
import {readScenes,writeScenes,uniqueScenes,sceneName,nameLimit,skippedScenes} from './engine/library.ts'
import {Hint,openHint} from './components/Hint.tsx'
import {guideTab,guideNamesScene,remember,readGuide} from './guide.ts'
import {cycleBeats,retime,fresh,armsReturn,nextStart} from './engine/rhythm.ts'
import {Projector} from './components/Projector.tsx'
import {Timeline,timelineTools} from './components/Timeline.tsx'
import {useCallback,useEffect,useRef,useState,useSyncExternalStore,type PointerEvent as Press,type ReactNode} from 'react'
import {Controls,type ShapeView} from './components/Controls.tsx'
import {EditScope} from './components/EditScope.tsx'
import {Feel,editorTabs,savedTab,rememberTab} from './components/Feel.tsx'
import {Player,AudioStartError} from './engine/audio.ts'
import {heardKey,speedLabel,maxPlaybackSpeed,firstScene,playbackBpm,timeLabel,keys,presets,christmasFrom,chordWindow,voicingName,transposeName,type Score} from './engine/score.ts'
import type {ShuffleSettings} from './engine/shuffle.ts'
import {canGo,go as travelTrail,keptScenes,leave,restoreTrail,type Visit} from './engine/history.ts'
import type {DiscoveryRequest} from './engine/discovery.ts'
import {bank} from './engine/storage.ts'
import {mountOrbits} from './visualizers/orbits.ts'
import {editBank} from './engine/storage.ts'
import {audioSession,watchLifecycle,canFullscreen,isTouch,keepAwake,longestDelay,readDelay,readHeadphones,readSoft,writeDelay,writeHeadphones,writeSoft} from './mobile.ts'
import {mountDebug,note} from './debug.ts'
import {useAddress} from './address.ts'
import type {Link,ShareInfo} from './engine/share.ts'
import {readPanels,writePanels,sidePanels,type Panel} from './panels.ts'
import {newRandomSeed} from './engine/randomOptions.ts'
import {LayersPanel} from './components/LayersPanel.tsx'
import {lockedBy,lockedText} from './engine/stack.ts'
import type {Making} from './components/Maker.tsx'
import type {MakeChoices} from './engine/create.ts'
import {scales,type Instrument} from './engine/score.ts'
import {soundVersion} from './engine/sounds.ts'
import {isBed} from './engine/beds.ts'
import {bassInstruments,type SoundBase} from './engine/instruments.ts'
import {SoundsContext,type SoundHub} from './components/soundHub.ts'
import {Audition,auditionNotes,auditionSound} from './engine/audition.ts'
import {embedSounds} from './engine/sounds.ts'
import {findSound,savedSounds,watchSounds} from './engine/soundLibrary.ts'
import type {KnobTarget,MidiAccess,MidiLink} from './engine/midi.ts'
import {applyFeel,feelStatus,type FeelDial} from './engine/macros.ts'
import {liveOn,liveOff,liveUp,livePedal,liveAllOff,watchTakes,takeSaid,takeAtRisk,stopTake} from './engine/perform.ts'
import {stageView,viewsOf} from './visualizers/registry.ts'
// Loaded on first use, then kept (parts.tsx, lazy.ts).
import {ArtEditor,Guide,Handles,HoldStill,KeyPanel,Library,Maker,Midi,Night,Pen,Recorder,SharePanel,ShufflePanel,StoryLine,StoryPanel,Tooltips,ViewOffer,ZenBar,loadClassical,loadCreate,loadHeadphones,loadMidi,loadPick,loadShare,loadSharing,loadShuffle,loadSoft} from './parts.tsx'
import {Loading,Pending,useModule} from './lazy.ts'

// The same scene, whatever Master volume it is heard at.
const sameScene=(a:Score,b:Score)=>JSON.stringify({...a,volume:0})===JSON.stringify({...b,volume:0})
export default function App(){
  // Find a tool's note: in the editor, or under the header while a phone shows the Scene panel or ⋯ tools instead.
  const [tip,setTip]=useState<{text:string;place?:'scene'|'tools'|'header'}>({text:''})
  // Desktop side panels hidden for a wider stage. Whatever needs a hidden panel opens it again.
  const [hidden,setHidden]=useState(readPanels)
  useEffect(()=>writePanels(hidden),[hidden])
  const showPanel=useCallback((p:Panel)=>{if(sidePanels())setHidden(h=>h[p]?{...h,[p]:false}:h)},[])
  const togglePanel=(p:Panel)=>setHidden(h=>({...h,[p]:!h[p]}))
  // A note without a place shows in the editor, so the editor opens for it.
  const inform=useCallback((text:string,place?:'scene'|'tools'|'header')=>{setTip({text,place});if(text&&!place)showPanel('editor')},[showPanel])
  const inspector=useRef<HTMLDivElement>(null)
  const [step,setStep]=useState(readGuide)
  // The guide opens its step's tab; otherwise the last tab used, and Feel for someone new.
  const [tab,setTab]=useState(()=>step<0?savedTab():guideTab(step)==='Design'?'Visuals':guideTab(step))
  useEffect(()=>rememberTab(tab),[tab])
  // Phones and narrow tablets show one panel at a time above a tab dock. Desktop ignores these.
  const [sheet,openSheet]=useState<''|'scene'|'editor'>(()=>step>=0?'editor':'')
  // The scene's story (Story.tsx). On a phone it is one more panel, so opening another closes it.
  const [story,setStory]=useState(false),storyButton=useRef<HTMLButtonElement>(null)
  useEffect(()=>{if(sheet&&!sidePanels())setStory(false)},[sheet])
  const wide=useSyncExternalStore(watchWidth,sidePanels)
  // A control by its Find a tool name, opened as a search result is (Finder.tsx).
  const [wanted,want]=useState<{name:string}>()
  const [tall,expand]=useState(false),[tools,showTools]=useState(false)
  // Between 981 and 1359 px the extra header tools are a popover under ⋯: a press outside the header closes it.
  const head=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!tools)return
    const away=(e:PointerEvent)=>{if(sidePanels()&&!head.current?.contains(e.target as Node))showTools(false)}
    document.addEventListener('pointerdown',away)
    return ()=>document.removeEventListener('pointerdown',away)
  },[tools])
  const [pointTool,setPointTool]=useState<'move'|'remove'|'gate'>('move')
  const taps=useRef({t:0,x:0,y:0,toggled:0})
  // Night: its sheet, or the night picture covering the studio (keys then belong to Night).
  const [night,setNight]=useState<''|'sheet'|'on'>(''),nightOn=useRef(false),zenBefore=useRef(false)
  // A note under the header goes with the panel it was shown for.
  useEffect(()=>{if(tip.place==='scene'&&sheet!=='scene'||tip.place==='tools'&&!tools)inform('')},[tip.place,sheet,tools,inform])
  function editTab(name:string,reveal=true){
    // Any editor tab ends New scene, keeping the scene as made.
    if(makingNow.current)settleMaker()
    if(name==='Library'){openSheet('scene');showPanel('scene');return}
    if(reveal){openSheet('editor');showPanel('editor')}
    inform('')
    draw(false)
    showDesign(name==='Design')
    // Shape properties edit the layer picked in Layers, so the rail shows beside them.
    if(name==='Design')showPanel('scene')
    setTab(name==='Design'?'Visuals':name)
    inspector.current?.scrollTo({top:0})
  }
  function go(n:number){
    remember(n);setStep(n)
    if(n>=0){
      if(guideNamesScene(n))showPanel('scene')
      editTab(guideTab(n))
      window.scrollTo({top:0})
    }
  }
  const [initial]=useState(()=>readScenes('last'))
  const [recent,rememberRecent]=useState(()=>readScenes('recent'))
  // Scene history (Back and Forward): the last few scenes behind this one survive a reload.
  const [initialTrail]=useState(()=>restoreTrail(readScenes('trail')))
  const trail=useRef(initialTrail)
  // Shuffle options: read once Shuffle's engine has loaded (parts.tsx).
  const [shuffling,setShuffling]=useState(()=>loadShuffle.now()?.readShuffleSettings()),[options,showOptions]=useState(false)
  const [player]=useState(()=>new Player(fresh(initial[0]??firstScene)))
  const baseline=useRef(initial[1]??player.score)
  const [score,set]=useState(player.score)
  // Stage views beyond Orbits load when a scene first shows them (registry.ts), not with the studio:
  // ask as soon as the scene is set (a share link, a saved scene, a preset), before the stage's next frame.
  useEffect(()=>{for(const n of viewsOf(score))stageView(n)},[score])
  const [selected,select]=useState(0)
  // A group picked in Layers (scene rail): the editor's Parts tab selects it. n makes each pick new.
  const [groupFocus,focusGroup]=useState<{group:number;n:number}>()
  const [drawing,draw]=useState(false)
  const [design,showDesign]=useState(()=>guideTab(step)==='Design')
  // Undo steps. A press on a draggable control (dial, slider, stage, shape handle) opens a
  // gesture: its first edit takes one step and the rest of the drag joins it, until that same
  // pointer lifts. A key or a second finger mid-drag does not split it.
  const history=useRef<{past:Score[];future:Score[];gesture:{id:number;taken:boolean}|null}>({past:[],future:[],gesture:null})
  // New scene: its choices and step while open, and the choices behind each scene it built (for Undo).
  const [making,setMaking]=useState<Making|null>(null)
  const makingNow=useRef(making);makingNow.current=making
  const building=useRef(false),makerSteps=useRef(new WeakMap<Score,Making>())
  const layer=artLayers(score).find(v=>v.id===selected)??artLayers(score).find(v=>!v.id)!
  const active=layer.content??score
  // A locked layer (Layers) refuses edits from the editor, Edit shapes and the stage, with a note.
  function update(stack:ArtLayer[]){
    const locked=lockedBy(artLayers(score),stack)
    if(locked){inform(lockedText(locked));return}
    setScore(withStack(score,stack))
  }
  function change(patch:Partial<Score>){
    if(layer.lock){inform(lockedText(layer));return}
    if(patch.view)offer(layer.id+patch.view)
    // The main layer is the scene: its look (Visuals) reaches the shapes that follow it.
    if(!layer.content){setScore(shareScene(score,patch,shapeApart));return}
    const shared:Partial<Score>={}
    // Start belongs to the transport, so the whole scene keeps it.
    for(const key of ['stars','currentPeriod','currentDepth','motion','backdrop','start'] as const)
      if(key in patch)(shared as Record<string,unknown>)[key]=patch[key]
    // Unfold is the scene's alone: a shape never stores one.
    if('unfold' in patch||'unfoldStack' in patch){setScore({...score,...patch});return}
    // A shared setting changed here (Harmony, Instrument) becomes the shape's own.
    setScore({...editShape(score,layer.id,patch),...shared})
  }
  const setArt=(patch:Partial<ArtLayer>)=>update(artLayers(score).map(v=>{
    if(v.id!==layer.id)return v
    const next={...v,...patch}
    for(const k of ['pan','send'] as const)if(next[k]===undefined)delete next[k]
    return next
  }))
  // The picked shape's own sound, mix and look (Music, Mix, Visuals, and its marks elsewhere); the main layer is the scene.
  const shape:ShapeView|undefined=layer.content&&{title:layer.title,content:layer.content,art:layer,state:key=>shapeSetting(score,layer,key),
    set:(patch,keep)=>{if(layer.lock)inform(lockedText(layer));else setScore(editShape(score,layer.id,patch,keep))},
    setArt,
    reset:(keys,art)=>{if(layer.lock)inform(lockedText(layer));else{setScore(resetShape(score,layer.id,keys,art));say(layer.title+' follows the scene again · Undo restores its own')}}}
  // Editing (above every tab): the scene, the picked shape and the part open in Parts.
  const [part,namePart]=useState<string>()
  const artProps={score,layer,select,update,change,pointTool,setPointTool}
  // The view last picked, and for which shape: the stage offers its own rhythm (ViewOffer).
  const [picked,offer]=useState('')
  const globalTab=tab==='Music'||tab==='Mix'||tab==='Feel'
  // What the first countdown counts to, where it has a tip.
  const returns=score.conversation||score.harmonograph||score.ensemble||score.piece?undefined:armsReturn(score)?'Arms return':'Full alignment'
  const editorScore=globalTab?score:layer.content?{...active,stars:score.stars,currentDepth:score.currentDepth,
    currentPeriod:score.currentPeriod,motion:score.motion,backdrop:score.backdrop,slowdown:(score.slowdown??1)/layer.rate}:score
  function travel(back:boolean){
    const h=history.current,from=back?h.past:h.future,to=back?h.future:h.past
    const target=from.pop()
    if(!target)return
    to.push(player.score)
    if(h.gesture)h.gesture.taken=false
    player.update(target);set(target)
    // New scene: Undo and Redo step through its choices too.
    const made=makerSteps.current.get(target)
    if(made&&makingNow.current)setMaking({...made,step:makingNow.current.step})
    if(!artLayers(target).some(l=>l.id===selected))select(0)
    writeScenes('last',[target,baseline.current])
    say(back?'Undone':'Redone')
  }
  const drag=useRef({x:0,y:0,yaw:0,pitch:0})
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(nightOn.current||!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z'||(e.target as HTMLElement).closest('input,textarea'))return
      e.preventDefault()
      travel(!e.shiftKey)
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[player,selected])
  const [saved,setSaved]=useState<Score[]>([])
  const [slot,choose]=useState(()=>presets.findIndex(v=>sameScene(v,baseline.current)))
  const [soundDelay,setSoundDelay]=useState(readDelay),[headphones,setHeadphones]=useState(readHeadphones),[soft,setSoft]=useState(readSoft)
  const [playing,play]=useState(false),[zen,focus]=useState(false),[mute,silence]=useState(false)
  const editing=design&&!zen
  const zenNow=useRef(zen);zenNow.current=zen
  const drawingNow=useRef(drawing);drawingNow.current=drawing
  const [status,say]=useState('Tap Play to begin')
  const chord=useRef<HTMLSpanElement>(null)
  const partial=useRef<HTMLSpanElement>(null),every=useRef<HTMLElement>(null),meet=useRef<HTMLElement>(null)
  const sky=useRef<HTMLCanvasElement>(null),timer=useRef<HTMLSpanElement>(null),bar=useRef<HTMLDivElement>(null)
  const all:Score[]=[...presets,...saved]
  const speed=score.slowdown??1
  const factors=[...new Set([speed,256,128,64,32,16,8,4,2,1,.8,1/1.5,.5,1/3,.25,.125,.0625,1/maxPlaybackSpeed])].sort((a,b)=>b-a)
  function delaySound(ms:number){setSoundDelay(ms);writeDelay(ms);player.trim=ms/1000}
  useEffect(()=>{
    writeHeadphones(headphones)
    if(!headphones)return player.setHeadphones()
    let on=true
    loadHeadphones().then(m=>{if(on)player.setHeadphones(m.makeSpace)},()=>say('Headphones could not load. Check the connection and switch it on again.'))
    return ()=>{on=false}
  },[headphones,player])
  useEffect(()=>{
    writeSoft(soft)
    if(!soft)return player.setSoft()
    let on=true
    loadSoft().then(m=>{if(on)player.setSoft(m.soften(soft))},()=>say('Softer high notes could not load. Check the connection and choose it again.'))
    return ()=>{on=false}
  },[soft,player])
  // A phone stays awake while it plays (Night asks for itself), since its sound stops with its screen.
  useEffect(()=>playing&&night!=='on'&&isTouch()?keepAwake(status=>note('awake '+status)):undefined,[playing,night])
  function setSpeed(slowdown:number){
    setScore({...score,slowdown})
    say('Speed '+speedLabel(slowdown)+' · cycle '+timeLabel(cycleBeats(score)*60/playbackBpm({...score,slowdown})))
  }
  useEffect(()=>{
    player.trim=readDelay()/1000
    const cleanup=mountOrbits(sky.current!,player,timer.current!,bar.current!,false,partial.current!,chord.current!,{every:every.current!,meet:meet.current!},(...click)=>touched.current(...click))
    const lifecycle=watchLifecycle(player,message=>{note('lifecycle '+message);play(false);say(message)})
    const debug=mountDebug(player,sky.current!)
    bank().then(setSaved).catch(()=>say('Preset storage unavailable'))
    // Favorites are checked here too (Library reads them again when it loads), so one note counts every list.
    readScenes('favorites')
    const skipped=skippedScenes()
    if(skipped)say(skipped+(skipped>1?' saved scenes':' saved scene')+' could not be opened and were set aside. Export a backup to keep them.')
    const onKey=(e:KeyboardEvent)=>{
      if(nightOn.current)return
      const typing=e.target instanceof HTMLElement&&!!e.target.closest('input,select,textarea,[contenteditable]')
      // Escape leaves one thing at a time: drawing or Zen, then whatever is open on top (a tip, Shuffle options,
      // the recorder, the Library; each closes itself), then New scene (as Cancel, with the scene before it back),
      // then the ⋯ tools. Not while typing: Escape there belongs to the field (Find a tool, a name).
      if(e.key==='Escape'){
        if(drawingNow.current||zenNow.current){draw(false);focus(false);return}
        if(typing||above)return
        if(makingNow.current){canceller.current();return}
        // New scene still waiting for its engine: nothing is made when it arrives.
        if(waiting.current.delete('openMaker')){say('New scene cancelled');return}
        showTools(false);return
      }
      if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return
      if(typing)return
      switch(e.key.toLowerCase()){
        case ' ':
          if(e.target instanceof HTMLElement&&e.target.closest('button,summary'))return
          e.preventDefault();void toggle();break
        case 'z':focus(v=>!v);break
        case 'r':restart();break
        case 'm':toggleMute();break
        case 'f':void fullscreen();break
        // [ and ] hide or show the scene rail and the editor beside the stage (desktop only).
        case '[':case ']':if(sidePanels()&&!zenNow.current)togglePanel(e.key==='['?'scene':'editor');break
        // Shift+D, so one stray key never replaces the scene (Back restores it either way).
        case 'd':if(e.shiftKey)randomizer.current();break
      }
    }
    // What was open when Escape went down: those close in their own listeners before onKey runs.
    let above=false
    const look=(e:KeyboardEvent)=>{if(e.key==='Escape')above=!!document.querySelector('[role=tooltip],.shufflePanel,.recorder .panel,.library details[open],[data-dismiss]')}
    window.addEventListener('keydown',look,true)
    const onFull=()=>focus(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',onFull)
    window.addEventListener('keydown',onKey)
    return ()=>{document.removeEventListener('fullscreenchange',onFull);lifecycle();debug();cleanup();player.dispose();window.removeEventListener('keydown',onKey);window.removeEventListener('keydown',look,true)}
  },[player])
  // The latest openLink, so a link read later sees the current scene and slot.
  const opener=useRef(openLink)
  opener.current=openLink
  // The address bar holds the open scene; a link it arrives with opens over the last one (address.ts).
  useAddress(score,link=>opener.current(link,true),say)
  // The open scene as it is now, to come back to.
  function here():Visit{
    const h=history.current
    return {score:player.score,baseline:baseline.current,slot,past:[...h.past],future:[...h.future]}
  }
  function keepTrail(){writeScenes('trail',keptScenes(trail.current))}
  function setScore(s:Score,restart=false){
    inform('')
    // The scene keeps a copy of every user sound it plays (Sound designer), and only those.
    s=embedSounds(s,findSound)
    if(restart)s=fresh(s)
    const h=history.current
    // Opening another scene: the one left, with its edits and undo steps, goes on Back.
    if(restart){trail.current=leave(trail.current,here(),s);keepTrail()}
    // Another scene opened from outside (Shuffle, a preset, a link) ends New scene.
    if(restart&&makingNow.current&&!building.current)setMaking(null)
    if(restart){h.past=[];h.future=[];select(0);offer('');focusGroup(undefined);draw(false);showDesign(false)}
    else if(!h.gesture?.taken){
      if(h.gesture)h.gesture.taken=true
      h.past.push(player.score)
      if(h.past.length>50)h.past.shift()
      h.future=[]
    }
    player.update(s,restart);set(s)
    if(restart){baseline.current=s;inspector.current?.scrollTo({top:0})}
    if(!writeScenes('last',[s,baseline.current]))say('Recovery unavailable. Export a backup before closing.')
  }
  // Layers retimed mid-play start their fresh cycle with the transport.
  function restart(){
    const s=fresh(player.score)
    if(s!==player.score){player.update(s);set(s);writeScenes('last',[s,baseline.current])}
    player.seek()
  }
  function updateRecent(list:Score[]){
    rememberRecent(list)
    if(!writeScenes('recent',list))say('History unavailable. Export a backup before closing.')
  }
  // Back (-1) and Forward (1) between opened scenes. Each comes back as it was
  // left: edits, Revert target, preset and undo steps.
  function revisit(by:-1|1){
    if(nightOn.current)return
    const {trail:next,target}=travelTrail(trail.current,here(),by)
    if(!target)return
    trail.current=next;keepTrail()
    setMaking(null)
    inform('');select(0);focusGroup(undefined);draw(false);showDesign(false)
    history.current={past:[...target.past],future:[...target.future],gesture:null}
    baseline.current=target.baseline
    choose(target.slot>=0&&all[target.slot]&&sameScene(all[target.slot],target.baseline)?target.slot:-1)
    const s=fresh(target.score)
    player.update(s,true);set(s)
    inspector.current?.scrollTo({top:0})
    if(!writeScenes('last',[s,target.baseline]))say('Recovery unavailable. Export a backup before closing.')
    else say((by<0?'Back to ':'Forward to ')+s.name)
  }
  // Shuffle, Randomize, Shuffled shape and New scene need engines that load on first use (parts.tsx).
  // Until one arrives the action waits for it, then runs as it would have (the latest version of it).
  // A second press while it waits does not queue a second run.
  const waiting=useRef(new Set<string>())
  function later(load:()=>Promise<unknown>,action:keyof typeof actions.current){
    if(waiting.current.has(action))return
    waiting.current.add(action)
    say('Loading…')
    // Escape may have cancelled it meanwhile (New scene): then it does not run.
    void load().then(()=>{if(waiting.current.delete(action))actions.current[action]()},
      ()=>{if(waiting.current.delete(action))say('Could not load this tool. Check the connection and try again.')})
  }
  // Shuffle options as stored, once Shuffle's engine is here.
  const shuffleKit=useModule(loadShuffle,options),classics=useModule(loadClassical,true)
  const settings=(m:NonNullable<typeof shuffleKit>)=>shuffling??m.readShuffleSettings()
  // New scene (Maker.tsx, engine/create.ts): the first build opens a scene (one Back
  // entry); each choice after is one undo step on it. Cancel goes Back. Its engine has loaded
  // before New scene opens.
  const maker=()=>loadCreate.now()!
  function buildMaker(m:Making,first=false,seek=false){
    // The name is given at Finish, so typing it changes nothing on the way.
    const {name:_,...choices}=m.choices,r=maker().makeScene(m.seed,player.score.volume,choices)
    const next:Making={...m,seed:r.seed,calm:r.calm,fails:r.fails,dropped:r.dropped}
    building.current=true
    try{
      if(first){choose(-1);setScore(r.scene,true)}
      else{setScore(fresh(r.scene));if(seek)player.seek()}
    }finally{building.current=false}
    makerSteps.current.set(player.score,next)
    setMaking(next)
    say((first?'New scene · ':'')+r.scene.name+' · '+(r.calm?'calm':'lively')+(r.dropped.length?' · could not keep '+r.dropped.join(', '):''))
  }
  function showMaker(){
    inform('');draw(false);showDesign(false);showTools(false);showOptions(false)
    openSheet('editor');showPanel('editor')
  }
  function openMaker(){
    showMaker()
    if(making)return
    const kit=loadShuffle.now()
    if(!kit||!loadCreate.now())return later(()=>Promise.all([loadShuffle(),loadCreate()]),'openMaker')
    // From a view Shuffle never draws, Plate to Ringing, New scene starts on it.
    const s=player.score,own=!s.ensemble&&!s.conversation&&!s.harmonograph&&!s.piece&&s.view&&s.view in maker().viewCalm?s.view:undefined
    buildMaker({seed:kit.randomSeed(),choices:own?{shape:own}:{},step:0,calm:true,fails:[],dropped:[]},true)
  }
  function makeChoice<K extends keyof MakeChoices>(key:K,value:MakeChoices[K]){
    const m=makingNow.current
    if(!m)return
    const c:MakeChoices={...m.choices,[key]:value}
    if(value===undefined)delete c[key]
    if(key==='name'){setMaking({...m,choices:c});return}
    if(key==='walk'&&value)delete c.progression
    const {progressionsFor,voiceRange,arrangementOf,makeStepKeys}=maker()
    if(key==='mood'&&c.progression&&!progressionsFor(c.mood).includes(c.progression))delete c.progression
    // Another arrangement asks a size in its own range.
    if(key==='shape'&&c.voices!==undefined){const [lo,hi]=voiceRange(arrangementOf(c.shape));c.voices=Math.max(lo,Math.min(hi,c.voices))}
    const step=makeStepKeys.findIndex(k=>k.includes(key))
    buildMaker({...m,choices:c},false,step>=0&&step<4)
  }
  function makeStep(step:number){
    const m=makingNow.current
    if(m)setMaking({...m,step:Math.max(0,Math.min(5,step))})
  }
  // Skip: this step's choices are drawn, then the next step.
  function skipStep(){
    const m=makingNow.current
    if(!m)return
    const keys=maker().makeStepKeys[m.step],c={...m.choices}
    if(keys.some(k=>c[k]!==undefined)){for(const k of keys)delete c[k];buildMaker({...m,choices:c,step:m.step+1},false,m.step<4)}
    else makeStep(m.step+1)
  }
  // Finish (or any editor tab): the scene as made is what Reset preset returns to.
  function settleMaker(){
    baseline.current=player.score
    writeScenes('last',[player.score,baseline.current])
    setMaking(null)
  }
  function finishMaker(){
    const name=sceneName(makingNow.current?.choices.name??'')
    if(name&&name!==player.score.name)setScore({...player.score,name})
    settleMaker()
    editTab('Feel')
    say('Made '+player.score.name+'. Everything stays editable in the tabs; Favorite or Save this scene keeps it.')
  }
  function cancelMaker(){
    setMaking(null)
    if(canGo(trail.current,-1))revisit(-1)
    say('New scene cancelled · back to '+player.score.name)
  }
  // A quick listen: four notes of the scene's key in this instrument, rendered as the
  // Sound designer previews (a neutral spec is the instrument itself), even while paused.
  function listen(sound:Instrument,low:boolean){
    const {root,scale}=player.score,steps=scales[scale]??scales.Major,base=12*(low?3:5)+root
    const notes=[0,2,4,7].map(d=>base+steps[d%steps.length]+12*Math.floor(d/steps.length))
    player.preview({version:soundVersion,name:sound,base:sound as SoundBase,params:{}},notes,.7,.3)
      .then(()=>say('Listening · '+sound),()=>say('Audio unavailable. Check browser permissions.'))
  }
  function steer(next:ShuffleSettings){setShuffling(next);loadShuffle.now()?.writeShuffleSettings(next)}
  function shuffleWith(kit:NonNullable<typeof shuffleKit>,request:DiscoveryRequest,notes:string[]=[]){
    const {scene,dropped}=kit.buildShuffle(kit.randomSeed(),score.volume,request)
    openScene(scene)
    const mood=kit.moodOf(scene)
    say('Loaded '+scene.name+(mood?' · '+mood:'')+[...notes,...dropped.map(d=>'could not keep '+d)].map(n=>' · '+n).join(''))
  }
  function shuffle(){
    const kit=loadShuffle.now()
    if(!kit)return later(loadShuffle,'shuffle')
    const lost=settings(kit).keepRhythm&&!kit.lendsRhythm(score)?['rhythm not kept: it needs a voices scene timed in seconds']:[]
    shuffleWith(kit,kit.shuffleRequest(settings(kit),score),lost)
  }
  function moreLikeThis(){
    const kit=loadShuffle.now()
    if(!kit)return later(loadShuffle,'moreLikeThis')
    shuffleWith(kit,kit.likeRequest(score,settings(kit)))
  }
  // Randomize: a scene drawn from a wide range of every setting, with Shuffle options' Keep toggles.
  function randomize(){
    const kit=loadShuffle.now()
    if(!kit)return later(loadShuffle,'randomize')
    const {options,lost}=kit.randomRequest(settings(kit),score)
    const {scene,dropped}=kit.buildRandom(newRandomSeed(),score.volume,options)
    openScene(scene)
    say('Loaded '+scene.name+' · Random: drawn by chance'+[...lost,...dropped.map(d=>'could not keep '+d)].map(n=>' · '+n).join(''))
  }
  const randomizer=useRef(randomize)
  randomizer.current=randomize
  const actions=useRef({shuffle,moreLikeThis,randomize,addLayer,openMaker,share})
  actions.current={shuffle,moreLikeThis,randomize,addLayer,openMaker,share}
  const canceller=useRef(cancelMaker)
  canceller.current=cancelMaker
  // MIDI (Mix → MIDI, engine/midi.ts): one link for the session, whichever tab is open. Hand
  // notes play through the Mixer; MIDI out listens to its strikes; knobs and chords are edits.
  // Its engine loads when Mix first opens (parts.tsx), and the link is made then.
  // A piece (Perform) listens to the keyboard as soon as it opens.
  const midiKit=useModule(loadMidi,tab==='Mix'||!!score.piece),midiLink=useRef<MidiLink>(undefined)
  if(midiKit&&!midiLink.current)midiLink.current=new midiKit.MidiLink({
    request:typeof navigator!=='undefined'&&typeof navigator.requestMIDIAccess==='function'?o=>navigator.requestMIDIAccess(o) as unknown as Promise<MidiAccess>:undefined,
    storage:(()=>{try{return localStorage}catch{return undefined}})(),now:()=>performance.now(),
    transport:{clock:()=>{const c=player.mixer?.ctx;return c?{now:c.currentTime,pair:midiKit.clockPair(c,()=>performance.now())}:undefined},
      playing:()=>player.playing,bpm:()=>playbackBpm(player.played),origin:()=>player.origin}})
  const midi=midiLink.current
  const hands=useRef(new Map<number,{release(t:number):void}>())
  // A knob sweep is one Undo step; each Feel dial moves from the scene as the sweep began, as Feel's dials do.
  const knobs=useRef<{from:Partial<Record<KnobTarget,Score>>;touched:Set<keyof Score>;timer?:number}|undefined>(undefined)
  const ticker=useRef<{stop():void}|undefined>(undefined)
  const mixField:Partial<Record<KnobTarget,keyof Score>>={Reverb:'space',Shimmer:'shimmer',Chorus:'chorus','Master volume':'volume'}
  function knob(target:KnobTarget,value:number){
    const h=history.current
    if(!knobs.current){knobs.current={from:{},touched:new Set()};h.gesture={id:-7,taken:false}}
    const burst=knobs.current
    clearTimeout(burst.timer)
    burst.timer=window.setTimeout(()=>{knobs.current=undefined;if(h.gesture?.id===-7)h.gesture=null},700)
    const field=mixField[target]
    if(field){setScore(shareScene(player.score,{[field]:value}));say(target+' '+value+'%');return}
    const dial=target.toLowerCase() as FeelDial,from=burst.from[target]??=player.score
    if(!feelStatus(from,baseline.current)[dial].available)return
    // A field this sweep moved and the dial now leaves alone goes back to where the sweep began.
    const patch:Partial<Score>=applyFeel(from,{[dial]:value},baseline.current)
    for(const k of burst.touched)if(!(k in patch))(patch as Record<string,unknown>)[k]=from[k]
    for(const k of Object.keys(patch) as (keyof Score)[])burst.touched.add(k)
    setScore(shareScene(player.score,patch))
    say(target+' '+value)
  }
  if(midiKit&&midi)midi.hooks={
    noteOn:(n,velocity,t)=>{
      // Pieces draw and record the keys played (perform.ts); Your playing: Silent leaves the sound to another app (Pianoteq).
      liveOn(n,velocity,t/1000,player.playing?player.beat()-(performance.now()-t)/60000*playbackBpm(player.played):undefined)
      const m=player.mixer
      if(!m||player.played.piece?.hands==='Silent')return
      hands.current.get(n)?.release(m.ctx.currentTime)
      // Keyboard sound, or the scene's Instrument: a user sound plays its own design (the scene's copy, then the library's).
      const heard=auditionSound(midi.settings.sound||'Inherit',player.played.sound,findSound,player.played.userSounds)??{sound:player.played.sound}
      hands.current.set(n,m.hand(player.played,heard.sound,n,velocity,heard.spec))
    },
    noteOff:(n,t)=>{liveOff(n,t/1000);hands.current.get(n)?.release(player.mixer?.ctx.currentTime??0);hands.current.delete(n)},
    pedal:(down,t)=>livePedal(down,t/1000),keyUp:(n,t)=>liveUp(n,t/1000),
    allOff:()=>{liveAllOff(performance.now()/1000);for(const h of hands.current.values())h.release(player.mixer?.ctx.currentTime??0);hands.current.clear()},
    live:v=>{
      const s=player.score
      setScore(shareScene(s,midiKit.liveChord(s,chordWindow(player.played,player.beat()).index,v)))
      say('Chord · '+voicingName(v))
    },
    knob,
    change:()=>{
      player.setTap(midi.sending()?midi.routing():undefined)
      // A worker's clock keeps notes and knobs going while this tab is in the background.
      if(midi.state==='on'&&!ticker.current){
        const run=()=>{midi.tick();if(midi.sending()&&player.playing)player.tick()}
        try{
          const url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'],{type:'text/javascript'}))
          const w=new Worker(url)
          w.onmessage=run
          ticker.current={stop:()=>{w.terminate();URL.revokeObjectURL(url)}}
        }catch{
          const id=window.setInterval(run,25)
          ticker.current={stop:()=>clearInterval(id)}
        }
      }
    }
  }
  useEffect(()=>{
    if(!midi)return
    const away=()=>midi.hush()
    window.addEventListener('pagehide',away)
    return ()=>{window.removeEventListener('pagehide',away);ticker.current?.stop();ticker.current=undefined;midi.hush()}
  },[midi])
  // A take (Pieces, Record what I play) goes on whichever editor is open, and ends when the scene is no longer a piece.
  useEffect(()=>watchTakes(()=>say(takeSaid())),[])
  useEffect(()=>{if(!score.piece)stopTake(performance.now()/1000)},[!score.piece])
  useEffect(()=>{
    const warn=(e:BeforeUnloadEvent)=>{if(takeAtRisk())e.preventDefault()}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[])
  // The MIDI panel shows once the link is made, so both have it.
  async function connectMidi(link:MidiLink){
    // Inside the click: the audio starts here, so the first key played sounds.
    try{await player.unlock()}catch{/* Play reports audio problems */}
    await link.connect()
    if(link.state==='on')say('MIDI connected')
  }
  function writeMidiChords(link:MidiLink,mode:'append'|'replace'){
    const n=link.captured.length
    setScore(shareScene(player.score,midiKit!.writeChords(player.score,link.captured,mode)))
    link.clearChords()
    say((mode==='append'?'Added ':'Replaced the progression with ')+n+(n===1?' chord':' chords')+' · Undo restores it')
  }
  // Layers: a row makes the editor edit that layer (Edit shapes follows it); a group row also
  // opens Parts on that group. On a phone the Scene panel stays open.
  // quiet: just select (after Duplicate layer or Delete layer, whose status stays).
  function pickLayer(id:number,group?:number,quiet=false){
    select(id)
    if(quiet)return
    const next=artLayers(score).find(a=>a.id===id)
    if(!next)return
    inform('')
    focusGroup(group===undefined?undefined:{group,n:(groupFocus?.n??0)+1})
    if(group!==undefined)editTab('Parts',sidePanels())
    // Music and Mix show the picked shape's own settings; Feel is the whole scene's.
    else if(!design&&tab==='Feel')editTab('Rhythm',sidePanels())
    else showPanel('editor')
    say('Editing '+next.title+(next.lock?' · locked':''))
  }
  // Edit shapes (Layers header): the selected layer's frame on the stage and its properties in the editor.
  // A click on the stage no voice took picks the shape it touches, as its row in Layers does.
  const touched=useRef<NonNullable<Parameters<typeof mountOrbits>[8]>>(()=>{})
  touched.current=(e,x,y,paint)=>{
    if(!score.stack?.[1]||editing||zen||nightOn.current||makingNow.current)return
    void loadPick().then(m=>m.clicked(sky.current!,e,taps.current,paint,x,y,artLayers(player.score),shape=>{
      if(shape.lock)say(shape.title+' is locked. Pick it in Layers.')
      else if(shape.id===layer.id)return
      // A panel hidden for a wider stage stays hidden.
      else if(sidePanels()&&hidden.editor){pickLayer(shape.id,undefined,true);say('Editing '+shape.title)}
      else pickLayer(shape.id)
    }))
  }
  function edit(on:boolean){
    if(on&&makingNow.current)settleMaker()
    draw(false);showDesign(on)
    if(on){openSheet('editor');showPanel('editor');showPanel('scene')}
    inspector.current?.scrollTo({top:0})
  }
  // A phone: closing the panel ends Edit shapes, so a stage drag never moves a shape out of sight
  // of the Edit toggle. The Scene panel (← Layers) keeps it on, with Edit lit there.
  useEffect(()=>{if(!sheet&&!sidePanels()){draw(false);showDesign(false)}},[sheet])
  // Editing, but the properties are out of sight (a phone on the Scene panel, a hidden editor): Edit shows them again.
  const propertiesShown=()=>sidePanels()?!hidden.editor:sheet==='editor'
  // Draw path (Layers → Add shape): the pen covers the stage, and the editor says how to draw.
  function startDrawing(){
    edit(true);draw(true)
  }
  // Shape properties → Layers: the list, with the selected row focused (the Scene panel on phones).
  function toLayers(){
    openSheet('scene');showPanel('scene')
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.layersPanel .layerName[aria-pressed=true],.layersPanel .layersEdit')?.focus({preventScroll:true}))
  }
  function addLayer(){
    const kit=loadShuffle.now()
    if(!kit)return later(loadShuffle,'addLayer')
    if(!kit.canAddLayer(score)){say('This scene already holds 12 shape layers.');return}
    const {scene}=kit.buildShuffle(kit.randomSeed(),score.volume,kit.layerRequest(score,settings(kit)))
    const next=withStack(score,kit.addAsLayer(score,scene).stack!)
    setScore(next)
    say('Added '+next.stack!.at(-1)!.title+' as shape layer '+next.stack!.length+' · in this scene’s key and chords. Undo removes it.')
  }
  // Opening a scene never moves the listener's Master volume.
  function ownVolume(s:Score){return {...s,volume:player.score.volume}}
  function openScene(scene:Score,track=true){
    choose(-1)
    say('Loaded '+scene.name)
    setScore(ownVolume(scene),true)
    if(track&&(scene.discoveryVersion||scene.randomVersion))updateRecent(uniqueScenes([scene,...recent]).slice(0,20))
  }
  // A share link, a typed number or a pasted link. False if it cannot be built. Whatever read the
  // link has loaded the share engine; until this render sees it, the link opens a moment later.
  function openLink(link:Link,shared=false){
    const share=loadShare.now()
    if(!share){void loadShare().then(()=>opener.current(link,shared));return true}
    let scene:Score
    try{scene=share.sceneOf(link,player.score.volume)}catch{
      if(!shared)say('Could not open '+(link.kind==='discovery'?'Discovery '+link.seed+' v'+link.version:share.linkTitle(link))+'.')
      return false
    }
    if(link.kind==='preset'){
      choose(presets.indexOf(scene));setScore(ownVolume(scene),true)
    // A whole scene is an edited or made one, not a discovery to list in Recent.
    }else openScene(scene,link.kind!=='scene')
    say((shared?'Opened shared link · ':'Loaded ')+scene.name+(link.kind==='discovery'?' · v'+link.version:''))
    return true
  }
  // Share: the share sheet or a copied link, and the panel that shows it (OpenDiscovery.tsx). Its link is
  // for the scene it was made from: another scene closes it.
  const [shared,setShared]=useState<ShareInfo|null>(null)
  const [pitch,setPitch]=useState(false),closePitch=useCallback(()=>setPitch(false),[])
  const unshare=useCallback(()=>setShared(null),[])
  useEffect(unshare,[score,unshare])
  function share(){
    const kit=loadSharing.now()
    if(!kit)return later(loadSharing,'share')
    setShared(kit.startShare(score,say))
  }
  async function restore(list:Score[]){
    const existing=new Set(saved.map(s=>JSON.stringify(s)))
    const additions=uniqueScenes(list).filter(s=>!existing.has(JSON.stringify(s)))
    if(additions.length)setSaved(await bank(additions))
  }
  function load(n:number){
    const next=(n+all.length)%all.length
    choose(next);setScore(ownVolume(all[next]),true);say('Loaded '+all[next].name)
  }
  function toggleMute(){
    player.muted=!player.muted
    player.update(player.score)
    silence(player.muted)
  }
  async function fullscreen(){
    if(!canFullscreen()){focus(true);say('Fullscreen is not available in this browser. Showing Zen instead.');return}
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{say('Fullscreen unavailable. Use Zen instead.')}
  }
  async function toggle(){
    note('toggle playing='+player.playing)
    if(player.playing){player.pause();audioSession(false);play(false);say('Paused');return}
    // The session category is set inside the tap, before the context is created.
    audioSession(true)
    say('Starting audio…')
    // If the start stalls, say so and keep the button ready: another tap starts afresh.
    try{await player.play(()=>{note('start slow');say(startProblem('slow'))})}
    catch(e){
      note('start failed '+String(e))
      audioSession(false);play(false)
      say(e instanceof AudioStartError?startProblem(e.reason):'Audio unavailable. Check browser permissions.')
      return
    }
    note('after playing='+player.playing+' ctx='+player.mixer?.ctx.state)
    // A pause or a newer Play that superseded this one has already set the status.
    if(player.playing){play(true);say('Playing')}
  }
  async function save(){
    const typed=window.prompt('Name this composition (up to '+nameLimit+' characters)',sceneName(score.name+' mix'))
    const name=sceneName(typed??'')
    if(!name)return
    const copy={...score,name}
    try{
      const list=await bank(copy)
      setSaved(list);choose(presets.length+list.length-1);baseline.current=copy;setScore(copy)
      say(typed!.trim()===name?'Saved in this browser':'Saved in this browser. Name shortened to '+nameLimit+' characters.')
    }catch{say('Save failed. Check browser storage permissions.')}
  }
  // Keep the open scene and Reset preset in step with a renamed saved copy.
  function retitle(old:Score,next:Score,preset=false){
    if(preset&&sameScene(baseline.current,old))baseline.current=ownVolume(next)
    if(sameScene(player.score,old))setScore(ownVolume(next))
  }
  async function editPreset(target:Score,next:Score|null){
    const json=JSON.stringify(target),picked=slot<0?undefined:JSON.stringify(all[slot])
    try{
      const list=await editBank(target,next)
      setSaved(list)
      if(next)retitle(target,next,true)
      const keep=picked===json?next&&JSON.stringify(next):picked
      choose(keep?[...presets,...list].findIndex(v=>JSON.stringify(v)===keep):-1)
      say(next?'Renamed '+next.name:'Deleted '+target.name)
    }catch{say('Could not change the preset. Reload and try again.')}
  }
  function press(e:React.PointerEvent){
    const h=history.current,target=e.target as HTMLElement
    if(target.closest('.handles,canvas,.dial,input[type=range]')&&!target.closest('.night'))h.gesture={id:e.pointerId,taken:false}
    // A new press elsewhere ends the gesture; a second finger during a touch drag does not.
    else if(e.isPrimary||h.gesture?.id===e.pointerId)h.gesture=null
  }
  // A mouse that moves with no button held has lifted somewhere the page did not see.
  function lift(e:React.PointerEvent){if(history.current.gesture?.id===e.pointerId&&(e.type!=='pointermove'||e.pointerType==='mouse'&&!e.buttons))history.current.gesture=null}
  function tellStory(on:boolean){
    if(on){inform('');showTools(false);if(!sidePanels())openSheet('')}
    setStory(on)
  }
  function endStory(back=false){setStory(false);if(back)storyButton.current?.focus({preventScroll:true})}
  const closeOptions=useCallback(()=>showOptions(false),[])
  // Sound designer: the user's sounds for every instrument menu, and Design a sound… from any of them.
  const library=useSyncExternalStore(watchSounds,savedSounds)
  const [designing,requestDesign]=useState<SoundHub['request']>({n:0})
  const [audition]=useState(()=>new Audition((sound,notes,spec)=>player.sample(sound,notes,spec,isBed(sound)?{gate:2.5}:undefined)))
  const sounds:SoundHub={library,scene:score.userSounds,request:designing,
    design(from){editTab('Music');requestDesign(r=>({n:r.n+1,from}))},
    preview:(spec,notes,velocity,spread)=>player.preview(spec,notes,velocity,spread),
    // Instrument menus: a sound as the chord playing now, rolled; each preview stops the last.
    main:score.sound,
    listen(value,inherit){
      const heard=auditionSound(value,inherit??player.score.sound,findSound,player.score.userSounds)
      if(!heard){audition.stop();return Promise.resolve(0)}
      const bass=bassInstruments.includes(heard.spec?.base??heard.sound)
      return audition.play(heard.sound,auditionNotes(player.played,player.beat(),bass),heard.spec)
    },
    hush:()=>audition.stop(),
    updated(id,sound){
      const s=player.score
      if(s.userSounds?.[id])setScore({...s,userSounds:{...s.userSounds,[id]:sound}})
    }}
  // What the open tab edits: above the tab on desktop, in the sheet's top bar on phones.
  const scope=!design&&<EditScope scene={score.name} shape={!score.stack?undefined:tab==='Feel'||!layer.content&&globalTab?undefined:layer.title} locked={!!layer.lock}
    whole={tab!=='Feel'&&!!layer.content?()=>{select(0);focusGroup(undefined);inform('');say('Editing the whole scene')}:undefined}
    scope={tab==='Feel'||globalTab&&!layer.content?'whole scene':globalTab||tab==='Parts'?undefined:arrangementOf(active)} part={tab==='Parts'?part:undefined} open={()=>edit(true)}/>
  return <SoundsContext.Provider value={sounds}><main onPointerDownCapture={press} onPointerMoveCapture={lift} onPointerUpCapture={lift} onPointerCancelCapture={lift} className={(zen?'workspace zen':'workspace')+(sheet||story?' sheet-'+(sheet||'story')+(tall?' sheet-full':''):'')+(tools?' tools-open':'')+(night==='on'?' nightMode':'')+(hidden.scene?' rail-hidden':'')+(hidden.editor?' editor-hidden':'')}>
    <Tooltips/>
    <header ref={head}><strong><b>◎</b> Resonance</strong>
      <button data-tool="Undo" aria-label="Undo" title="Undo" disabled={!history.current.past.length} onClick={()=>travel(true)}>↶</button>
      <button data-tool="Redo" aria-label="Redo" title="Redo" disabled={!history.current.future.length} onClick={()=>travel(false)}>↷</button>
      <ToolFinder score={active} master={score} editTab={editTab} inform={inform} showScene={()=>{setStory(false);openSheet('scene');showPanel('scene')}} wanted={wanted}
        showTools={(panel,tucked)=>{showTools(tucked);if(panel)showOptions(true)}} showStage={name=>{expand(false);if(timelineTools.includes(name)&&!document.querySelector('[data-tool="'+name+'"]')?.getClientRects().length){openSheet('');setStory(false)}}}/>
      {/* Phones keep every header tool behind ⋯; between 981 and 1359 px only the extra tools are (CSS order keeps the wide row's order). */}
      <div className="headerTools">
      <button data-tool="Guide" onClick={()=>go(0)}>Guide</button>
      <button className="sceneStep" data-tool="Back" aria-label="Back to previous scene" disabled={!canGo(trail.current,-1)} onClick={()=>revisit(-1)}><span aria-hidden="true">←</span><span className="stepWord"> Back</span></button>
      <button data-tool="Shuffle" onClick={shuffle}>Shuffle</button>
      <div className="shuffleOptions">
        {/* A double click opens Shuffle options and Night mode once: its second press never closes them (perhaps still loading). */}
        <button className="shuffleCaret" data-tool="Shuffle options" aria-label="Shuffle options" aria-expanded={options} onClick={e=>{if(e.detail<2)showOptions(!options)}}>
          <span aria-hidden="true">▾</span><span className="stepWord"> Options</span></button>
        {options&&(shuffleKit?<ShufflePanel settings={settings(shuffleKit)} change={steer} score={score}
          shuffle={shuffle} more={moreLikeThis} close={closeOptions}/>:
          <Pending className="panel shufflePanel" label="Shuffle options" close={closeOptions} outside/>)}
      </div>
      <button className="sceneStep" data-tool="Forward" aria-label="Forward to next scene" disabled={!canGo(trail.current,1)} onClick={()=>revisit(1)}><span className="stepWord">Forward </span><span aria-hidden="true">→</span></button>
      <div className="headerExtra">
      <button className="newScene" data-tool="New scene" aria-expanded={!!making} onClick={openMaker}>New scene</button>
      <button className="randomize" data-tool="Randomize scene" aria-label="Randomize scene" onClick={randomize}>Randomize</button>
      <Projector player={player} say={say}/>
      <Recorder player={player} started={()=>{play(true);say('Playing')}}/>
      <button data-tool="Night mode" onClick={e=>{if(e.detail>1)return;showTools(false);setNight(night==='sheet'?'':'sheet')}} aria-expanded={night==='sheet'} title="Screen saver, wind down and sleep sounds">Night mode</button>
      <button data-tool="Zen" onClick={()=>focus(true)} title="Zen (Z)">Zen</button>
      <button data-tool="Fullscreen" aria-label="Fullscreen" onClick={fullscreen} title="Fullscreen (F)">⛶</button></div></div>
      {/* Always in the row, never behind ⋯: a word on desktop, the share sign on phones. */}
      <div className="shareBox"><button className="shareScene" data-tool="Share" aria-label="Share" aria-expanded={!!shared} onClick={share}>
        <svg className="narrowOnly" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5 12 3.5l4 4M6 11.5v8h12v-8"/></svg><span className="wideOnly">Share</span></button>
        {shared&&<SharePanel info={shared} say={say} close={unshare}/>}</div>
      <button className="moreTools" aria-label="More tools" aria-expanded={tools} onClick={()=>showTools(!tools)}>⋯</button>
      {tip.text&&tip.place&&<div className="finderTip" role="note">{tip.text}</div>}</header>
    <div className="sceneRail">
      <SheetBar title="Scene" tall={tall} expand={expand} close={()=>openSheet('')}/>
      <div className="scenePicker">
      <label className="composition"><small>Open a scene<Hint name="Composition"/></small>
      <select aria-label="Preset" value={slot} onChange={e=>{const v=e.target.value;+v+1?load(+v):classics!.openClassic(v).then(openScene,()=>say('This score could not be loaded.'))}}>
        {slot<0&&<option value={-1}>{score.name}</option>}
        {/* Your own first; the values stay places in the whole list. */}
        {!!saved.length&&<optgroup label="Your saved scenes">{saved.map((s,i)=><option key={i} value={presets.length+i}>★ {s.name}</option>)}</optgroup>}
        <optgroup label="Built-in scenes">{presets.slice(0,christmasFrom).map((s,i)=><option key={i} value={i}>{s.name}</option>)}</optgroup>
        {classics&&<optgroup label="Classical piano">{classics.classical.map(x=><option key={x.id} value={x.id}>{x.composer} · {x.title}</option>)}</optgroup>}
        <optgroup label="Christmas">{presets.slice(christmasFrom).map((s,i)=><option key={i} value={christmasFrom+i}>{s.name}</option>)}</optgroup>
      </select></label>
      <div className="row saveActions"><button className="accent" data-tool="Save as preset" onClick={save}>Save this scene</button>
        <button onClick={()=>setScore(baseline.current,true)}>Reset preset</button></div>
      <Library score={score} saved={saved} open={openScene} openLink={openLink} recent={recent} updateRecent={updateRecent} restore={restore} say={say} editPreset={editPreset} retitle={retitle}/>
      </div>
      <div className="artRail">
        <LayersPanel score={score} selected={layer.id} pick={pickLayer} editing={design}
          commit={(next,message)=>{setScore(next);say(message)}} edit={on=>edit(on||design&&!propertiesShown())} draw={startDrawing} shuffled={addLayer}/>
        <ShapePalette score={active} change={change} talk={!layer.content} inspect={()=>{if(!design)editTab('Visuals',false)}}/>
      </div>
    </div>
    <section>
      <div className="heading row">
        <div><small>{score.stack&&score.stack.length>1?score.stack.length+' shapes':score.conversation?'Conversation':score.harmonograph?'Harmonograph':score.piece?'Pieces':score.ensemble?.anchors?'Custom':score.ensemble?.path??score.view??'Orbits'}　<span ref={chord}/></small><div className="titleLine"><h1>{score.discoveryVersion&&/^Discovery \d+ · ./.test(score.name)?<>
          <span className="titleNumber">{score.name.slice(0,score.name.indexOf(' · ')+3)}</span>{score.name.slice(score.name.indexOf(' · ')+3)}</>:score.name}</h1>{!!score.discoveryVersion&&<span className="versionTag"
          title={'Discovery '+score.seed+', version '+score.discoveryVersion+'. To open it elsewhere, type the number with v'+score.discoveryVersion+' or use Share.'}>
          <span className="narrowOnly">#{score.seed} · </span>v{score.discoveryVersion}</span>}
          <button className="storyButton" data-tool="About this scene" aria-label="About this scene" aria-expanded={story} ref={storyButton} onClick={()=>tellStory(!story)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5v13.6"/></svg></button>
          <div className="storyLine">{wide&&<StoryLine score={score} open={()=>tellStory(true)}/>}</div></div></div>
        <div className="pace">
          <small>Speed <Hint name="Speed"/>　Cycle {timeLabel(cycleBeats(score)*60/playbackBpm(score))}</small>
          <div>
            <button disabled={speed>=256} onClick={()=>setSpeed(Math.min(256,speed*2))}>Slower</button>
            <select data-tool="Speed" aria-label="Speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>
              {factors.map(n=><option key={n} value={n}>{speedLabel(n)}</option>)}
            </select>
            <button disabled={speed<=1/maxPlaybackSpeed} onClick={()=>setSpeed(Math.max(1/maxPlaybackSpeed,speed/2))}>Faster</button>
          </div>
        </div>
      </div>
      <div className="artboard">
      <canvas className={active.ensemble&&active.camera?'spatial':''}
        onPointerDown={e=>{
          Object.assign(taps.current,{x:e.clientX,y:e.clientY})
          if(!active.ensemble||!active.camera||editing)return
          drag.current={x:e.clientX,y:e.clientY,...active.camera}
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e=>{
          if(!active.camera||!e.currentTarget.hasPointerCapture(e.pointerId))return
          const d=drag.current
          change({camera:{...active.camera,yaw:(d.yaw+(e.clientX-d.x)*.45)%360,
            pitch:Math.max(-90,Math.min(90,d.pitch-(e.clientY-d.y)*.45))}})
        }}
        onPointerUp={e=>{
          // Touch has no reliable dblclick, so two still taps toggle Zen. The dblclick that may follow is ignored.
          const p=taps.current
          if(e.pointerType==='mouse'||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)return
          if(e.timeStamp-p.t<350){p.t=0;p.toggled=e.timeStamp;focus(v=>!v)}else p.t=e.timeStamp
        }}
        onDoubleClick={e=>{if(e.timeStamp-taps.current.toggled>700)focus(v=>!v)}} ref={sky} aria-label="Harmonic orbits"/>
      {editing&&(drawing?<Pen {...artProps} close={()=>draw(false)}/>:!layer.lock&&<Handles {...artProps}/>)}
      {score.motion&&!editing&&!zen&&<HoldStill stage/>}
      {picked===layer.id+(active.view??'')&&!editing&&!zen&&<ViewOffer score={active} change={change} dismiss={()=>offer('')}/>}
      {/* Phones: while Edit shapes is on, a chip on the stage ends it (the Edit toggle may be out of sight). */}
      {editing&&!drawing&&<button className="doneEditing" onClick={()=>{edit(false);say('Done editing '+layer.title)}}>Done editing</button>}
      {/* Desktop: hide or show each side panel. A hidden panel leaves a labelled handle here. */}
      <button className="panelToggle scene" data-tool="Scene panel" aria-label="Scene panel" aria-expanded={!hidden.scene} onClick={()=>togglePanel('scene')}>
        <span aria-hidden="true">{hidden.scene?'›':'‹'}</span>{hidden.scene&&<small aria-hidden="true">Scene</small>}</button>
      <button className="panelToggle editor" data-tool="Editor panel" aria-label="Editor panel" aria-expanded={!hidden.editor} onClick={()=>togglePanel('editor')}>
        <span aria-hidden="true">{hidden.editor?'‹':'›'}</span>{hidden.editor&&<small aria-hidden="true">Editor</small>}</button>
      </div>
      <div className="stats">
        <div>{Number(playbackBpm(score).toFixed(4))}<small>Playback BPM</small></div>
        {/* Countdowns, and under them how often the full alignment comes round and who meets next (orbits.ts). */}
        <div data-help={returns} onClick={openHint}><span ref={timer}/>{returns&&<Hint name={returns}/>}
          <small>{score.piece?(score.piece.path==='Play'?'Starts again':'Next ground'):score.conversation?'Conversation ends':score.harmonograph?'Next swing':score.ensemble?score.ensemble.parting?'Copies reunite':'Base lap':armsReturn(score)?'Arms return':'Full alignment'}</small><em ref={every}/></div>
        <div data-help={returns&&'Partial alignment'} onClick={openHint}><span ref={partial}/>{returns&&<Hint name="Partial alignment"/>}
          <small>{score.piece?(score.piece.path==='Play'?'Time through':'Variation'):score.conversation?'Notes said':score.harmonograph?'Drawing':score.ensemble?(score.stack?.length&&score.stack.length>1?'Main notes':'Moving notes'):'Partial alignment'}</small><em ref={meet}/></div>
        <div className="keyBox"><button className="keyButton" data-tool="Key and pitch" aria-haspopup="dialog" aria-expanded={pitch} title="Change the key, or move the whole scene up or down" onClick={e=>{if(e.detail<2)setPitch(!pitch)}}>
          {keys[heardKey(score)]} {score.scale} <span aria-hidden="true">▾</span><small>Tonality{score.transpose?' · '+transposeName(score.transpose).toLowerCase():''}</small></button>
          {pitch&&<KeyPanel score={score} change={patch=>setScore(shareScene(score,patch))} close={closePitch}/>}</div>
      </div>
      <Timeline player={player} score={score} bar={bar} say={say} blocked={()=>nightOn.current}/>
      <footer>
        <button data-tool="Restart" aria-label="Restart" onClick={restart}>↺</button>
        <button data-tool="Previous composition" aria-label="Previous" onClick={()=>load(slot<0?all.length-1:slot-1)}>‹</button>
        <button className="play" data-tool="Play" onClick={toggle}>{playing?'Pause':'Play'}</button>
        <button data-tool="Next composition" aria-label="Next" onClick={()=>load(slot+1)}>›</button>
        <button data-tool="Mute all" onClick={toggleMute}>{mute?'Unmute':'Mute'}</button>
      </footer>
      <div role="status">{status}</div>
    </section>
    {story&&!zen&&<StoryPanel score={score} base={baseline.current} commit={(s,message)=>{setScore(s);say(message)}} show={name=>want({name})}
      close={endStory} bar={<SheetBar title={score.name} tall={tall} expand={expand} close={()=>endStory(true)}/>}/>}
    <aside aria-label="Editor" className={making?'making':undefined}>
      <SheetBar title={making?'New scene':design?(drawing?'Draw a new shape':'Shape · '+layer.title):tab} tall={tall} expand={expand} close={()=>openSheet('')}>{!wide&&!making&&scope}</SheetBar>
      {making?<Maker making={making} score={score} set={makeChoice} go={makeStep} skip={skipStep}
        finish={finishMaker} cancel={cancelMaker} listen={listen}/>:<>
      <nav aria-label="Editing tools">{editorTabs.map(t=>
        <button key={t} aria-pressed={!design&&tab===t} onClick={()=>editTab(t)}>{t}</button>)}</nav>
      <div className="editorBody">
      {wide&&scope}
      {tip.text&&!tip.place&&<div className="finderTip" role="note">{tip.text}</div>}
      <div className="inspector" ref={inspector}>
      {design&&guideTab(step)==='Design'&&<Guide kind={active.piece?'piece':active.conversation?'talk':active.harmonograph?'pens':active.ensemble?'groups':'voices'} step={step} go={go}/>}
      {design&&drawing?<><strong>Draw a new shape</strong>
        <p>Click the stage to place a gold strike point. Add at least two more points, then click the first point or Close path.</p>
        <p>The new layer uses repeating groups. Change its notes and speed in Rhythm after drawing. Press Escape to cancel.</p></>:design?<ArtEditor {...artProps} back={toLayers}/>:<>
      {layer.lock&&tab!=='Feel'&&(!globalTab||!!layer.content)&&<p className="lockedLayer">{layer.title} is locked, so its settings stay as they are. Unlock it in Layers to edit it. {layer.content?'Feel and scene-wide edits still reach what it does not keep as its own.':'Feel, Music and Mix still reach it.'}</p>}
      {step>=0&&<Guide kind={editorScore.piece?'piece':editorScore.conversation?'talk':editorScore.harmonograph?'pens':editorScore.ensemble?'groups':'voices'} step={step} go={go}/>}
      {tab==='Feel'&&<Feel score={score} base={baseline.current} say={say} apply={(from,patch)=>setScore(shareScene(from,patch))}/>}
      <Controls key={layer.id} focus={groupFocus} shape={shape} main={layer.content?undefined:{level:layer.level,set:level=>setArt({level})}} named={namePart} tab={tab} setTab={editTab} score={editorScore} scene={score} stacked={score.stack&&score.stack.length>1?layer.title:undefined} timing={action=>{
        // Restart only this layer's cycle. The transport, chords and other shapes keep their place.
        if(layer.lock){inform(lockedText(layer));return}
        const beat=player.beat()*active.bpm/score.bpm*layer.rate,grid=active.grid
        const timed=retime(active,grid?Math.floor(beat/grid+1e-9)*grid:beat,action,true)
        change({layers:timed.layers,settle:timed.settle,epoch:timed.epoch})
        say(action==='align'?'Aligned':action==='freeze'?'Drift frozen at current positions':'Returning over one cycle')
      }} jump={to=>{
        // The next Together or Apart at or after the playhead; the scene's music is unchanged.
        const s=player.played,b=nextStart(s,player.beat()-1e-6,to)
        if(b===null)return
        player.seek(b)
        say(to+' · '+timeLabel(b*60/playbackBpm(s))+' into the scene')
      }} change={globalTab?patch=>setScore(shareScene(score,patch)):change}/>
      {tab==='Mix'&&<><hr/><div className="row"><button aria-pressed={headphones} onClick={()=>setHeadphones(!headphones)}>Headphones</button><Hint name="Headphones"/></div>
        <p>Each note comes from its own place around your head. Turn it off for speakers and the car.</p>
        <label>Softer high notes<Hint name="Softer high notes"/><select aria-label="Softer high notes" value={soft} onChange={e=>setSoft(e.target.value as typeof soft)}>
          <option value="">Off</option><option>Soft</option><option>Softest</option></select></label>
        <label className="slider">Sound delay<Hint name="Sound delay"/><span className="accentText">{soundDelay} ms</span>
        <input type="range" aria-label="Sound delay" min={0} max={longestDelay} step={10} value={soundDelay} onChange={e=>delaySound(+e.target.value)}/></label>
        <p>Hear notes after they strike, as in a car or on a Bluetooth speaker? Raise this until they meet.</p></>}
      {tab==='Mix'&&(midi?<Midi link={midi} score={score} connect={()=>void connectMidi(midi)} write={mode=>writeMidiChords(midi,mode)} say={say}/>:<><hr/><Loading label="MIDI"/></>)}
      </>}
      </div>
      </div></>}
      <label className="master">Master volume<Hint name="Master volume"/><output>{score.volume}%</output>
        <input type="range" aria-label="Master volume" min={0} max={100} value={score.volume} onChange={e=>setScore({...score,volume:+e.target.value})}/>
      </label>
    </aside>
    <div className="dock" role="toolbar" aria-label="Panels" data-tool="Editor panel">
      <button data-tool="Scene panel" aria-pressed={sheet==='scene'} onClick={()=>openSheet(sheet==='scene'?'':'scene')}>Scene</button>
      {editorTabs.map(t=><button key={t} aria-pressed={sheet==='editor'&&!design&&!making&&tab===t}
        onClick={()=>{if(sheet==='editor'&&!design&&!making&&tab===t)openSheet('');else editTab(t)}}>{t}</button>)}
    </div>
    {night&&<Night player={player} base={()=>baseline.current} running={night==='on'} say={say}
      setRunning={on=>{nightOn.current=on;if(on){zenBefore.current=zen;focus(true);setNight('on')}else focus(zenBefore.current)}}
      close={()=>{nightOn.current=false;setNight('')}} start={async()=>{if(!player.playing)await toggle()}}
      stopped={()=>{play(false);say('Night timer ended')}}/>}
    {zen&&night!=='on'&&<ZenBar name={score.name} playing={playing} toggle={toggle} exit={()=>{if(document.fullscreenElement)void fullscreen();else focus(false)}}
      open={side=>{focus(false);showPanel(side)}}/>}
  </main></SoundsContext.Provider>
}
// Rhythm and Visuals edit one arrangement: the Editing line names it.
const arrangementOf=(s:Score)=>s.piece?'Pieces':s.conversation?'Conversation':s.harmonograph?'Harmonograph':s.ensemble?'Repeating groups':'Individual voices'
function watchWidth(tell:()=>void){
  const m=matchMedia('(min-width:981px)')
  m.addEventListener('change',tell)
  return ()=>m.removeEventListener('change',tell)
}
// iOS reports 'interrupted' while a call, another app or another tab holds audio.
// The status is one line on phones, so keep these short.
function startProblem(reason:string){
  return reason==='interrupted'?'Another app is using audio. Tap Play to retry.':
    reason==='slow'?'Audio has not started yet. Tap Play again.':'Audio did not start. Tap Play again.'
}
// A finger on the bar moves the sheet with it: down a step (closed, or back to its usual height), up to enlarge.
function SheetBar({title,tall,expand,close,children}:{title:string;tall:boolean;expand:(v:boolean)=>void;close:()=>void;children?:ReactNode}){
  // The panel's height under the finger: --pull asks for it, and mobile.css keeps it in its limits.
  const from=useRef(NaN),bar=useRef<HTMLDivElement>(null)
  // Chrome takes a quick swipe here for a scroll still gliding, and spends the next tap on stopping it.
  // Claiming the swipe keeps that tap. A finger that hardly moves stays a tap on the bar's own buttons.
  useEffect(()=>{
    const el=bar.current!
    let y=0
    const down=(e:TouchEvent)=>{y=e.touches[0].clientY}
    const move=(e:TouchEvent)=>{if(e.cancelable&&Math.abs(e.touches[0].clientY-y)>10)e.preventDefault()}
    el.addEventListener('touchstart',down,{passive:true});el.addEventListener('touchmove',move,{passive:false})
    return ()=>{el.removeEventListener('touchstart',down);el.removeEventListener('touchmove',move)}
  },[])
  const slide=(e:Press,done?:boolean)=>{
    const want=from.current-e.clientY,panel=e.currentTarget.parentElement!
    if(isNaN(want))return
    if(!tall)panel.parentElement!.style.setProperty('--pull',want+'px')
    const over=want-panel.offsetHeight
    panel.style.translate=done?'':'0 '+Math.max(0,-over)+'px'
    if(!done)return
    from.current=NaN
    if(e.type!=='pointerup')return
    if(over<-40)tall?expand(false):close()
    else if(over>40)expand(true)
  }
  return <div ref={bar} className="sheetBar" onPointerDown={e=>{if(e.pointerType!=='mouse'&&e.isPrimary)from.current=e.clientY+e.currentTarget.parentElement!.offsetHeight}}
    onPointerMove={e=>slide(e)} onPointerUp={e=>slide(e,true)} onPointerCancel={e=>slide(e,true)}>
    <button className="grip" aria-label={tall?'Shrink panel':'Enlarge panel'} aria-expanded={tall} onClick={()=>expand(!tall)}><i/></button>
    <strong>{title}</strong>
    {children}
    <button aria-label="Close panel" onClick={close}>×</button>
  </div>
}
