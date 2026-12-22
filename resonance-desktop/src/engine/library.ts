import {maxArtLayers} from './art.ts'
import {clocks,motions,orders,paths,pointBudget,population,strikeLines,textures} from './ensemble.ts'
import {maxPlaybackSpeed,bassPatches,expandScore,instruments,palettes,scales,type Score} from './score.ts'

const prefix='resonance.library.v1.'
const valid=(v:unknown,min=0,max=100)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
function check(ok:unknown):asserts ok{
  if(!ok)throw Error('Invalid Resonance backup. No scenes imported.')
}
function markers(v:unknown){
  check(v===undefined||Array.isArray(v)&&v.length<=8&&v.every(n=>valid(n,0,99)))
}
function ranges(data:object,limits:Record<string,number[]>){
  for(const [key,value] of Object.entries(data)){
    if(Object.hasOwn(limits,key)){
      const [min,max]=limits[key]
      check(valid(value,min,max))
    }
  }
}
export function validateScore(s:Score):Score{
  check(s&&typeof s.name==='string'&&s.name.length<=500&&Array.isArray(s.layers)&&[12,30].includes(s.layers.length))
  check(Number.isInteger(s.count)&&valid(s.count,2,s.layers.length)&&valid(s.bpm,12,160)&&valid(s.cycle,8,4096))
  check(s.view===undefined||['Orbits','Pendulums','Ripples','Strings','Lissajous','Cascade'].includes(s.view))
  check(s.trigger===undefined||['Top','Geometry','Custom','Angle','Intersection'].includes(s.trigger))
  check(Object.hasOwn(scales,s.scale)&&Object.hasOwn(palettes,s.palette)&&instruments.includes(s.sound))
  check(s.overlay===undefined||instruments.includes(s.overlay))
  check(s.bassSound===undefined||Object.hasOwn(bassPatches,s.bassSound))
  check(s.discoveryVersion===undefined||s.discoveryVersion===1||s.discoveryVersion===2)
  check(valid(s.seed,0,1e9)&&valid(s.root,0,11)&&valid(s.octave,1,6)&&valid(s.attack,1,5000)&&valid(s.release,1,20000))
  for(const v of [s.volume,s.harmony,s.chaos,s.ellipse,s.trail,s.glow,s.links,s.space,s.delay])check(valid(v))
  if(s.stack!==undefined){
    check(Array.isArray(s.stack)&&s.stack.length>=1&&s.stack.length<=maxArtLayers)
    const ids=new Set<number>()
    for(const a of s.stack){
      check(a&&Number.isSafeInteger(a.id)&&a.id>=0&&!ids.has(a.id)&&typeof a.title==='string'&&a.title.length<=40)
      ids.add(a.id)
      check(valid(a.x,-1.5,1.5)&&valid(a.y,-1.5,1.5)&&valid(a.sx,.08,3)&&valid(a.sy,.08,3)&&valid(a.angle,-360,360))
      check(Number.isInteger(a.repeats)&&valid(a.repeats,1,16)&&valid(a.shrink,30,120)&&valid(a.spin,-360,360))
      check((a.radial===undefined||typeof a.radial==='boolean')&&(a.radius===undefined||valid(a.radius,0,1.5)))
      check(valid(a.dx,-2,2)&&valid(a.dy,-2,2)&&valid(a.rate,.0625,8)&&valid(a.level,0,150)&&valid(a.transpose,-36,36))
      check(typeof a.hidden==='boolean'&&typeof a.mute==='boolean')
      if(!a.id)check(a.content===undefined&&a.rate===1)
      else{
        check(a.content&&a.content.stack===undefined)
        validateScore(a.content)
      }
    }
    check(ids.has(0))
  }
  if(s.voicings!==undefined){
    check(s.voicings&&typeof s.voicings==='object'&&!Array.isArray(s.voicings))
    for(const [key,v] of Object.entries(s.voicings)){
      check(Number.isInteger(+key)&&String(+key)===key&&valid(+key,0,(s.progression??s.savedProgression??[]).length-1))
      check(v&&Number.isInteger(v.root)&&valid(v.root,0,11)&&typeof v.label==='string'&&v.label.length<=16)
      check(v.bass===undefined||Number.isInteger(v.bass)&&valid(v.bass,0,11))
      check(Array.isArray(v.tones)&&v.tones.length>=1&&v.tones.length<=24&&v.tones.every(n=>Number.isInteger(n)&&valid(n,-24,48)))
    }
  }
  if(s.camera!==undefined)check(s.camera&&valid(s.camera.yaw,-360,360)&&valid(s.camera.pitch,-90,90)&&valid(s.camera.zoom,40,200))
  for(const p of [s.ensemble,s.savedEnsemble]){
    if(p===undefined)continue
    check(p&&paths.includes(p.path)&&motions.includes(p.motion)&&orders.includes(p.order)&&clocks.includes(p.clock)&&textures.includes(p.texture))
    const whole=(v:number,max:number,min=1)=>Number.isInteger(v)&&valid(v,min,max)
    check([p.notes,p.groups,p.copies].every(v=>whole(v,pointBudget))&&population(p)<=pointBudget)
    check(whole(p.group,p.groups)&&whole(p.copy,p.copies)&&whole(p.slot,p.notes))
    check(whole(p.sides,24,3)&&whole(p.lap,3600,8)&&whole(p.interval,3600))
    if(p.anchors!==undefined)check(Array.isArray(p.anchors)&&p.anchors.length>=3&&p.anchors.length<=128&&
      p.anchors.every(point=>Array.isArray(point)&&point.length===2&&point.every(n=>valid(n,-1.25,1.25))))
    check(p.anchorGate===undefined||!!p.anchors&&whole(p.anchorGate,p.anchors.length-1,0))
    check(p.soloGroup===undefined||whole(p.soloGroup,p.groups-1,0))
    check(p.strikeLine===undefined||strikeLines.includes(p.strikeLine))
    if(p.unlocked!==undefined)check(p.unlocked&&valid(p.unlocked.drift,0,2500)&&valid(p.unlocked.noteDrift,0,2500))
    if(p.groupLayers!==undefined){
      check(p.groupLayers&&typeof p.groupLayers==='object'&&!Array.isArray(p.groupLayers))
      for(const [key,l] of Object.entries(p.groupLayers)){
        check(String(Number(key))===key&&whole(Number(key),pointBudget-1,0)&&l&&typeof l==='object')
        check(Object.keys(l).every(k=>['sound','muted','pan','volume'].includes(k)))
        check(l.sound===undefined||l.sound==='Inherit'||instruments.includes(l.sound))
        check(l.muted===undefined||typeof l.muted==='boolean')
        ranges(l,{volume:[0,100],pan:[-100,100]})
      }
    }
    check(p.spacing===undefined||valid(p.spacing,10,100))
    check(p.strikePitch===undefined||['Outgoing','Incoming'].includes(p.strikePitch))
    check(p.noteDrift===undefined||valid(p.noteDrift,0,2500))
    check(valid(p.drift,0,2500)&&valid(p.twist,-180,180)&&valid(p.depth))
    check(Array.isArray(p.motif)&&whole(p.motif.length,pointBudget)&&p.motif.every(n=>whole(n,28)))
  }
  ranges(s,{bassOffset:[-12,12],air:[0,100],seconds:[8,3600],slowdown:[1/maxPlaybackSpeed,256],currentPeriod:[12,180],currentDepth:[0,100],chordSpan:[1/64,1],
    bass:[0,100],pad:[0,100],bassOctave:[-1,1],feedback:[0,82],echoTime:[50,1600],tone:[300,10000],
    notesLevel:[0,200],ambienceLevel:[0,100],effectsLevel:[0,100],duckDepth:[0,15],duckRecovery:[100,2500],
    stars:[0,100],resonance:[0,100],sweep:[0,6],cueSeconds:[0,6],swing:[0,33],grid:[0,1],baseRPM:[1,60],blend:[0,100]})
  for(const seq of [s.progression,s.savedProgression])
    check(seq===undefined||Array.isArray(seq)&&seq.length<=1024&&seq.every(d=>Number.isInteger(d)&&valid(d,0,11)))
  markers(s.markers)
  if(s.targets)for(const points of Object.values(s.targets))markers(points)
  for(const l of s.layers){
    check(l&&valid(l.degree,0,11)&&Number.isInteger(l.degree)&&valid(l.phase,0,359.99999999999994)&&valid(l.volume)&&valid(l.pan,-100,100))
    check(l.sound==='Inherit'||instruments.includes(l.sound))
    check(l.name===undefined||typeof l.name==='string')
    ranges(l,{bassInterval:[-36,24],turns:[1,20000],multiplier:[1/11,11],drift:[-200,200],shift:[-100,100],humanize:[0,100]})
    markers(l.markers)
    if(l.steps){
      check(Array.isArray(l.steps)&&l.steps.length<=16)
      for(const step of l.steps){
        check(step&&typeof step==='object')
        ranges(step,{pitch:[-12,12],velocity:[1,125],probability:[0,100],gate:[5,150]})
      }
    }
  }
  return expandScore(s)
}
export function readScenes(key:string):Score[]{
  try{return JSON.parse(localStorage.getItem(prefix+key)??'[]').map(validateScore)}
  catch{return []}
}
export function writeScenes(key:string,list:Score[]){
  try{localStorage.setItem(prefix+key,JSON.stringify(list));return true}
  catch{return false}
}
export function uniqueScenes(list:Score[]){
  return [...new Map(list.map(s=>[JSON.stringify(s),s])).values()]
}
export function parseBackup(text:string){
  const data=JSON.parse(text)
  check(data?.format==='resonance-v1'&&Array.isArray(data.favorites)&&Array.isArray(data.recent)&&Array.isArray(data.saved))
  const favorites:Score[]=data.favorites.map(validateScore)
  const recent:Score[]=data.recent.map(validateScore)
  const saved:Score[]=data.saved.map(validateScore)
  return {favorites,recent,saved,current:validateScore(data.current)}
}
