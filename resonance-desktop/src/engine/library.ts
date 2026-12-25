import {isBed} from './beds.ts'
import {maxArtLayers,shapeKeys} from './art.ts'
import {moodNames as moods} from './moods.ts'
import {everyView,validLook,validMotion,validSound} from './kits.ts'
import {isSoundRef,readSound,validSoundCopies,validSoundId,type SoundSpec} from './sounds.ts'
import {randomVersions,validRandomOptions} from './randomOptions.ts'
import {clocks,motions,orders,paths,partingLeads,driftLimit,pointBudget,population,straightPaths,strikeLines,textures} from './ensemble.ts'
import {contextLengths,threadModes,talkParts,minRings,maxRings,maxRingTurns,ringFamilies} from './iris.ts'
import {penParts,maxPens,ratioSets,strikeModes,lineFades,penSymmetries} from './pendulum.ts'
import {pieceWorks,pieceParts,pieceViews,pieceRhythms,maxPieceVoices,piecePedals,pieceNoteCap,pieceBeatCap,pieceTempoCap,type PieceScore} from './piece.ts'
import {slopeFamilies} from './rhythm.ts'
import {swells,swellFades} from './swell.ts'
import {backdropKinds,maxPlaybackSpeed,maxVoices,bassPatches,expandScore,instruments,palettes,scales,pitchLayouts,melodyShapes,startChoices,orreryWeaves,orreryFades,tunings,moireGratings,moireDensities,ladderGroupKinds,bassNotes,bassDynamicsModes,type BuiltInInstrument,type Score} from './score.ts'
import {unfoldLengths,unfoldOrders,unfoldShapes,unfoldStarts} from './unfold.ts'

const prefix='resonance.library.v1.'
const valid=(v:unknown,min=0,max=100)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const whole=(v:unknown,min:number,max:number)=>Number.isInteger(v)&&valid(v,min,max)
function check(ok:unknown):asserts ok{
  if(!ok)throw Error('Invalid Resonance backup. No scenes imported.')
}
// Percent of a turn, below a whole turn: rotated points (Rotate points) can sit past 99.
function markers(v:unknown){
  check(v===undefined||Array.isArray(v)&&v.length<=8&&v.every(n=>valid(n,0,100)&&n<100))
}
// A built-in sound, or a user sound by id (its spec travels in the scene's userSounds).
const validInstrument=(v:unknown)=>instruments.includes(v as BuiltInInstrument)||isSoundRef(v)
function ranges(data:object,limits:Record<string,number[]>){
  for(const [key,value] of Object.entries(data)){
    if(Object.hasOwn(limits,key)){
      const [min,max]=limits[key]
      check(valid(value,min,max))
    }
  }
}
// The sound, mute, pan and volume of an arrangement's parts, keyed by part index below n.
function partMixes(parts:unknown,n:number){
  check(parts&&typeof parts==='object'&&!Array.isArray(parts))
  for(const [key,l] of Object.entries(parts)){
    check(String(Number(key))===key&&whole(Number(key),0,n-1)&&l&&typeof l==='object')
    check(Object.keys(l).every(k=>['sound','muted','pan','volume'].includes(k)))
    check(l.sound===undefined||l.sound==='Inherit'||validInstrument(l.sound))
    check(l.muted===undefined||typeof l.muted==='boolean')
    ranges(l,{volume:[0,100],pan:[-100,100]})
  }
}
// An optional object of named choices: absent, or each key known and each value one of its choices.
const choices=(o:unknown,t:Record<string,readonly unknown[]>)=>o===undefined||!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>Object.hasOwn(t,k)&&t[k].includes(v))
const figureRanges:Record<string,[number,number]>={bell:[0,80],bow:[0,80],tilt:[0,90],wave:[0,90],terraces:[0,90],breath:[0,180],knot:[2,5],slope:[5,9],share:[1,3],method:[1,2]}
export function validateScore(s:Score):Score{
  check(s&&typeof s.name==='string'&&s.name.length<=500&&Array.isArray(s.layers)&&Number.isInteger(s.layers.length)&&valid(s.layers.length,12,maxVoices))
  check(Number.isInteger(s.count)&&valid(s.count,2,s.layers.length)&&valid(s.bpm,12,160)&&valid(s.cycle,8,4096))
  check(s.view===undefined||everyView.includes(s.view))
  check(s.trigger===undefined||['Top','Geometry','Custom','Angle','Intersection','View'].includes(s.trigger))
  // View rhythm figures (rhythm.ts viewMarkers): degrees of a turn, short of the
  // edge or the hub; knot is the figure ratio's a, a whole number 2 to 5;
  // slope one of Billiards' families; share is Farey's Voices per fraction, 1 to 3; method one of Ringing's (ringMethods).
  check(s.figure===undefined||s.figure&&typeof s.figure==='object'&&!Array.isArray(s.figure)&&
    Object.entries(s.figure).every(([k,v])=>Object.hasOwn(figureRanges,k)&&valid(v,...figureRanges[k])&&(k!=='knot'&&k!=='share'&&k!=='method'||Number.isInteger(v))&&(k!=='slope'||Object.hasOwn(slopeFamilies,v))))
  check(s.epoch===undefined||valid(s.epoch,0,1e9))
  check(s.userSounds===undefined||validSoundCopies(s.userSounds))
  check(Object.hasOwn(scales,s.scale)&&Object.hasOwn(palettes,s.palette)&&validInstrument(s.sound))
  check(s.overlay===undefined||validInstrument(s.overlay))
  check(s.bassSound===undefined||Object.hasOwn(bassPatches,s.bassSound))
  check(s.padSound===undefined||isBed(s.padSound))
  check(s.pitchLayout===undefined||pitchLayouts.includes(s.pitchLayout))
  check(s.shareRings===undefined||typeof s.shareRings==='boolean')
  check(s.scaleFollowsChord===undefined||typeof s.scaleFollowsChord==='boolean')
  check(s.start===undefined||startChoices.includes(s.start))
  check(choices(s.unfold,{shape:unfoldShapes,cycles:unfoldLengths,begins:unfoldStarts})&&(s.unfold===undefined||s.unfold.shape!==undefined&&s.unfold.cycles!==undefined))
  check(s.unfoldStack===undefined||unfoldOrders.includes(s.unfoldStack))
  check(s.orbitPath===undefined||straightPaths.includes(s.orbitPath))
  check(s.chains===undefined||typeof s.chains==='boolean')
  check(s.motion===undefined||validMotion(s.motion))
  check(s.backdrop===undefined||backdropKinds.includes(s.backdrop))
  // Orrery's Weave and Weave fade, and Moiré's Grating and Density: each key known, each value one of its choices.
  check(choices(s.orrery,{weave:orreryWeaves,fade:orreryFades,marks:['Off']}))
  check(choices(s.moire,{grating:moireGratings,density:moireDensities}))
  check(s.armSpin===undefined||s.armSpin==='Alternate')
  check(s.armLengths===undefined||s.armLengths==='Golden')
  check(s.figureAhead===undefined||typeof s.figureAhead==='boolean')
  check([s.seedSpirals,s.greatTable].every(v=>v===undefined||typeof v==='boolean'))
  check(s.melodyShape===undefined||melodyShapes.includes(s.melodyShape))
  check(s.discoveryVersion===undefined||[1,2,3,4,5,6,7,8].includes(s.discoveryVersion))
  check(s.cleanLadder===undefined||typeof s.cleanLadder==='boolean')
  // Randomize (randomize.ts): its version and stored options, which reach the generator from links.
  check(s.randomVersion===undefined||(randomVersions as readonly number[]).includes(s.randomVersion))
  check(s.randomOptions===undefined||s.randomVersion!==undefined&&validRandomOptions(s.randomOptions))
  check(s.sweepOrder===undefined||s.sweepOrder==='Rising'||s.sweepOrder==='Falling')
  check(s.sweeps===undefined||Number.isInteger(s.sweeps)&&valid(s.sweeps,1,8))
  check(s.ladderGroups===undefined||Array.isArray(s.ladderGroups)&&s.ladderGroups.length>=1&&s.ladderGroups.length<=maxVoices&&s.ladderGroups.every(g=>
    g&&typeof g==='object'&&Number.isInteger(g.size)&&valid(g.size,1,30)&&valid(g.floor,0,127)&&valid(g.top,g.floor,127)&&
    ladderGroupKinds.includes(g.kind)&&(g.above===undefined||typeof g.above==='boolean')&&(g.copy===undefined||g.copy===true)&&(g.level===undefined||whole(g.level,1,99))&&
    Object.keys(g).every(k=>['size','floor','top','kind','above','copy','level'].includes(k))))
  check(s.levels===undefined||Array.isArray(s.levels)&&s.levels.length<=32&&s.levels.every(l=>l&&typeof l==='object'&&['voices','ensemble','conversation','harmonograph','piece'].includes(l.of)&&
    typeof l.what==='string'&&l.what.length<=80&&(l.id===undefined||whole(l.id,1,99))&&(l.was===undefined||!!l.was&&typeof l.was==='object')))
  check(s.ladder===undefined||Number.isInteger(s.ladder)&&valid(s.ladder,2,maxVoices))
  const o=s.discoveryOptions,version=s.discoveryVersion??0,int=(n:unknown,min:number,max:number)=>Number.isInteger(n)&&valid(n,min,max)
  if(o!==undefined){
    check(o&&typeof o==='object'&&version>=3&&Object.keys(o).every(k=>['mood','arrangement','notes','key','rhythm','sound','look','conversation','harmonograph'].includes(k)))
    check(o.mood===undefined||moods.includes(o.mood))
    check(o.arrangement===undefined||['Voices','Patterns'].includes(o.arrangement))
    check(o.notes===undefined||Array.isArray(o.notes)&&o.notes.length===2&&int(o.notes[0],2,maxVoices)&&int(o.notes[1],o.notes[0],maxVoices))
    check(o.key===undefined||int(o.key,0,11))
    // More like this from a Conversation or a Harmonograph (from v7): bands of whole numbers, low to high.
    const band=(b:unknown,min:number,max:number)=>b===undefined||Array.isArray(b)&&b.length===2&&int(b[0],min,max)&&int(b[1],b[0],max)
    const like=(v:unknown,fields:string[])=>!!v&&typeof v==='object'&&!Array.isArray(v)&&version>=7&&Object.keys(v).every(k=>fields.includes(k))
    const talk=o.conversation,pens=o.harmonograph
    check(talk===undefined||like(talk,['family','rings','agree','canons'])&&pens===undefined&&(talk.family===undefined||ringFamilies.includes(talk.family))&&
      band(talk.rings,minRings,maxRings)&&band(talk.agree,2,maxRings)&&band(talk.canons,0,4))
    check(pens===undefined||like(pens,['pens','ratios'])&&band(pens.pens,1,maxPens)&&(pens.ratios===undefined||ratioSets.some(r=>r.name===pens.ratios)))
    const r=o.rhythm
    // From v5 a rhythm may also carry its starting angles and group sizes (structureOf).
    const structured=version>=5&&r&&typeof r==='object'&&('phases' in r||'groups' in r)
    if(structured)check(Object.keys(r).length===6&&Array.isArray(r.phases)&&r.phases.length===r.turns?.length&&r.phases.every(p=>valid(p,0,360))&&
      Array.isArray(r.groups)&&r.groups.length>=2&&r.groups.every(n=>int(n,1,30))&&r.groups.reduce((a,n)=>a+n,0)===r.turns.length)
    check(r===undefined||r&&typeof r==='object'&&Object.keys(r).length===(structured?6:4)&&everyView.includes(r.view)&&
      valid(r.bpm,12,160)&&valid(r.seconds,8,3600)&&Array.isArray(r.turns)&&r.turns.length>=2&&r.turns.length<=maxVoices&&r.turns.every(n=>int(n,1,20000)))
  }
  check(valid(s.seed,0,1e9)&&valid(s.root,0,11)&&valid(s.octave,1,6)&&valid(s.attack,1,5000)&&valid(s.release,1,20000))
  for(const v of [s.volume,s.harmony,s.chaos,s.ellipse,s.trail,s.glow,s.links,s.space,s.delay])check(valid(v))
  // Keep sound and Keep look kits (kits.ts): from v4.
  if(o?.sound!==undefined||o?.look!==undefined)check(version>=4&&(o.sound===undefined||validSound(o.sound))&&(o.look===undefined||validLook(o.look)))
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
      check((a.solo===undefined||typeof a.solo==='boolean')&&(a.lock===undefined||typeof a.lock==='boolean'))
      // Per-shape sound and mix (art.ts): optional, and only on a shape.
      check((a.pan===undefined||valid(a.pan,-100,100))&&(a.send===undefined||valid(a.send,0,200)))
      check(a.own===undefined||Array.isArray(a.own)&&a.own.length>0&&a.own.every((k,j)=>shapeKeys.includes(k)&&a.own!.indexOf(k)===j))
      if(!a.id)check(a.own===undefined&&a.pan===undefined&&a.send===undefined)
      if(!a.id)check(a.content===undefined&&a.rate===1)
      else{
        // A shape layer holds individual voices or a pattern, never a Conversation, a Harmonograph or a piece. Unfold is the scene's.
        check(a.content&&a.content.stack===undefined&&a.content.conversation===undefined&&a.content.harmonograph===undefined&&a.content.piece===undefined&&a.content.unfold===undefined&&a.content.unfoldStack===undefined)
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
    check(p.gates===undefined||whole(p.gates,24,1))
    check(p.gateRotate===undefined||valid(p.gateRotate,0,359.999999))
    if(p.unlocked!==undefined)check(p.unlocked&&valid(p.unlocked.drift,0,driftLimit(p))&&valid(p.unlocked.noteDrift,0,driftLimit(p)))
    if(p.groupLayers!==undefined)partMixes(p.groupLayers,pointBudget)
    if(p.parting!==undefined)check(p.parting&&partingLeads.includes(p.parting.lead)&&whole(p.parting.by,12)&&whole(p.parting.laps,120,2))
    check(p.spacing===undefined||valid(p.spacing,p.parting?0:10,100))
    check(p.strikePitch===undefined||['Outgoing','Incoming'].includes(p.strikePitch))
    check(p.noteDrift===undefined||valid(p.noteDrift,0,driftLimit(p)))
    check(valid(p.drift,0,driftLimit(p))&&valid(p.twist,-180,180)&&valid(p.depth))
    check(Array.isArray(p.motif)&&whole(p.motif.length,pointBudget)&&p.motif.every(n=>whole(n,28)))
  }
  // One arrangement plays at a time.
  check(!(s.conversation&&s.harmonograph))
  check(!(s.piece&&(s.conversation||s.harmonograph||s.ensemble)))
  // Pieces (piece.ts), playing or kept while another arrangement plays; an imported file within its caps.
  for(const c of [s.piece,s.savedPiece]){
    if(c===undefined)continue
    check(c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).every(k=>['work','path','voices','rhythm','low','high','seed','accompany','hands','chordNames','view','rings','file','fileName','parts','soloPart','pedal','phrasing','rounds'].includes(k)))
    check((c.work==='file'||pieceWorks.some(w=>w.id===c.work))&&(c.path===undefined||(c.path==='Play'||c.path==='Perform')))
    check(whole(c.voices,0,maxPieceVoices)&&pieceRhythms.some(r=>r.name===c.rhythm)&&whole(c.low,40,96)&&whole(c.high,c.low+7,96)&&whole(c.seed,0,1e9))
    check((c.accompany===undefined||c.accompany===false)&&(c.hands===undefined||c.hands==='Silent')&&(c.chordNames===undefined||typeof c.chordNames==='boolean'))
    check((c.view===undefined||pieceViews.includes(c.view))&&(c.rings===undefined||whole(c.rings,1,12)))
    check((c.pedal===undefined||piecePedals.includes(c.pedal))&&(c.phrasing===undefined||c.phrasing==='Breathing')&&(c.rounds===undefined||c.rounds==='Grow and return'))
    check(c.fileName===undefined||typeof c.fileName==='string'&&c.fileName.length<=200)
    if(c.file!==undefined)validPieceScore(c.file)
    check(c.soloPart===undefined||whole(c.soloPart,0,pieceParts.length-1))
    if(c.parts!==undefined)partMixes(c.parts,pieceParts.length)
  }
  // Harmonograph (pendulum.ts), playing or kept while another arrangement plays.
  for(const c of [s.harmonograph,s.savedHarmonograph]){
    if(c===undefined)continue
    check(c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).every(k=>['pens','ratios','detune','period','strike','bass','low','high','seed','rig','fade','width','symmetry','parts','soloPart'].includes(k)))
    check(whole(c.pens,1,maxPens)&&ratioSets.some(r=>r.name===c.ratios)&&valid(c.detune,0,6)&&Number.isInteger(c.detune*2)&&valid(c.period,40,600))
    check((c.strike===undefined||strikeModes.includes(c.strike))&&typeof c.bass==='boolean')
    check(whole(c.low,40,96)&&whole(c.high,c.low+7,96)&&whole(c.seed,0,1e9))
    check((c.rig===undefined||typeof c.rig==='boolean')&&(c.fade===undefined||lineFades.includes(c.fade)))
    check((c.width===undefined||valid(c.width,.5,4))&&(c.symmetry===undefined||(penSymmetries as readonly number[]).includes(c.symmetry)))
    check(c.soloPart===undefined||whole(c.soloPart,0,penParts.length-1))
    if(c.parts!==undefined)partMixes(c.parts,penParts.length)
  }
  // Conversation (iris.ts), playing or kept while another arrangement plays.
  for(const c of [s.conversation,s.savedConversation]){
    if(c===undefined)continue
    check(c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).every(k=>['rings','agree','context','temperature','canons','low','high','seed','phrase','window','spiral','threads','lattice','parts','soloPart'].includes(k)))
    check(Array.isArray(c.rings)&&c.rings.length>=minRings&&c.rings.length<=maxRings&&c.rings.every(t=>whole(t,1,maxRingTurns))&&new Set(c.rings).size===c.rings.length)
    check(whole(c.agree,2,c.rings.length)&&(contextLengths as readonly number[]).includes(c.context)&&valid(c.temperature)&&whole(c.canons,0,4))
    check(whole(c.low,40,96)&&whole(c.high,c.low+7,96)&&whole(c.seed,0,1e9))
    check(c.window===undefined||valid(c.window,8,1e6))
    check(c.phrase===undefined||valid(c.phrase,8,600))
    check(c.spiral===undefined||valid(c.spiral,1,359))
    check(c.threads===undefined||threadModes.includes(c.threads))
    check(c.lattice===undefined||typeof c.lattice==='boolean')
    check(c.soloPart===undefined||whole(c.soloPart,0,talkParts.length-1))
    if(c.parts!==undefined)partMixes(c.parts,talkParts.length)
  }
  ranges(s,{bassOffset:[-12,12],transpose:[-24,24],air:[0,100],seconds:[8,3600],slowdown:[1/maxPlaybackSpeed,256],currentPeriod:[12,180],currentDepth:[0,100],chordSpan:[1/64,1],chordRuns:[1,64],
    bass:[0,100],pad:[0,100],bassOctave:[-1,1],bassVoiceOctave:[-2,1],feedback:[0,82],echoTime:[50,1600],tone:[300,10000],
    notesLevel:[0,200],ambienceLevel:[0,100],effectsLevel:[0,100],duckDepth:[0,15],duckRecovery:[100,2500],
    stars:[0,100],resonance:[0,100],chorus:[0,100],chorusRate:[.05,1],reflections:[0,100],roomSize:[50,150],shimmer:[0,100],sweep:[0,6],cueSeconds:[0,6],swing:[0,33],grid:[0,1],baseRPM:[1,60],blend:[0,100]})
  check(s.tuning===undefined||(tunings as readonly number[]).includes(s.tuning))
  check((s.chordSwell===undefined||swells.includes(s.chordSwell))&&(s.swellFade===undefined||(swellFades as readonly number[]).includes(s.swellFade)))
  check(s.octaveRange===undefined||[1,2].includes(s.octaveRange))
  check([s.bassVoiceOctave,s.transpose,s.chordRuns].every(n=>n===undefined||Number.isInteger(n)))
  for(const seq of [s.progression,s.savedProgression])
    check(seq===undefined||Array.isArray(seq)&&seq.length<=1024&&seq.every(d=>Number.isInteger(d)&&valid(d,0,11)))
  markers(s.markers)
  if(s.targets)for(const points of Object.values(s.targets))markers(points)
  for(const l of s.layers){
    check(l&&valid(l.degree,0,11)&&Number.isInteger(l.degree)&&valid(l.phase,0,359.99999999999994)&&valid(l.volume)&&valid(l.pan,-100,100))
    check(l.sound==='Inherit'||validInstrument(l.sound))
    check(l.name===undefined||typeof l.name==='string')
    check(l.changesChord===undefined||typeof l.changesChord==='boolean')
    check(l.written===undefined||l.written===true)
    check(l.bassNote===undefined||bassNotes.includes(l.bassNote))
    check(l.bassDynamics===undefined||bassDynamicsModes.includes(l.bassDynamics))
    ranges(l,{level:[1,99],bassInterval:[-36,24],turns:[1,20000],multiplier:[1/11,11],drift:[-200,200],shift:[-100,100],humanize:[0,100]})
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
// A piece's note score (piece.ts), version 1: its fields, and every number within the caps.
export function validPieceScore(f:PieceScore){
  const text=(v:unknown,n:number)=>typeof v==='string'&&v.length<=n
  check(f&&typeof f==='object'&&!Array.isArray(f)&&Object.keys(f).every(k=>['v','title','after','fidelity','meter','tempo','length','notes','chords','key','pedal'].includes(k)))
  check(f.v===1&&text(f.title,200)&&text(f.after,300)&&['after','as written','your file'].includes(f.fidelity))
  check(Array.isArray(f.meter)&&f.meter.length===2&&whole(f.meter[0],1,32)&&[1,2,4,8,16,32].includes(f.meter[1]))
  check(valid(f.length,1,pieceBeatCap))
  check(f.key===undefined||f.key&&typeof f.key==='object'&&Object.keys(f.key).every(k=>k==='root'||k==='scale')&&whole(f.key.root,0,11)&&(f.key.scale==='Major'||f.key.scale==='Minor'))
  check(Array.isArray(f.tempo)&&f.tempo.length>=1&&f.tempo.length<=pieceTempoCap&&f.tempo.every(t=>Array.isArray(t)&&t.length===2&&valid(t[0],0,pieceBeatCap)&&valid(t[1],10,400)))
  check(Array.isArray(f.notes)&&f.notes.length<=pieceNoteCap&&f.notes.every(n=>Array.isArray(n)&&n.length===5&&valid(n[0],0,f.length)&&valid(n[1],0,pieceBeatCap)&&whole(n[2],0,127)&&whole(n[3],1,127)&&whole(n[4],0,2)))
  check(f.pedal===undefined||Array.isArray(f.pedal)&&f.pedal.length<=pieceNoteCap&&f.pedal.every(p=>Array.isArray(p)&&p.length===2&&valid(p[0],0,f.length)&&valid(p[1],p[0],pieceBeatCap)))
  check(f.chords===undefined||Array.isArray(f.chords)&&f.chords.length<=4096&&f.chords.every(c=>c&&typeof c==='object'&&Object.keys(c).every(k=>['b','root','tones','label','bass'].includes(k))&&
    valid(c.b,0,f.length)&&whole(c.root,0,11)&&Array.isArray(c.tones)&&c.tones.length>=1&&c.tones.length<=12&&c.tones.every(t=>whole(t,-48,60))&&text(c.label,24)&&(c.bass===undefined||whole(c.bass,0,11))))
}
// Scenes that fail validation are never deleted. They are copied, raw, to a
// separate key before their list can be rewritten, and travel in backups.
const aside=prefix+'unreadable'
const held=new Map<string,Unreadable[]>()
const skips=new Map<string,number>()
export type Unreadable={source:string;data:unknown}
export const nameLimit=80
// Saved scenes accept 8–3600 seconds, so a longer beat cycle becomes one hour.
export const customSeconds=(n:number)=>Math.min(3600,Math.max(8,Math.round(n)||8))
export function sceneName(text:string){
  return Array.from(text.trim()).slice(0,nameLimit).join('').trim()
}
export function sortScenes(list:unknown[]){
  const scenes:Score[]=[],bad:unknown[]=[]
  for(const item of list){
    try{scenes.push(validateScore(item as Score))}
    catch{bad.push(item)}
  }
  return {scenes,bad}
}
function readAside():Unreadable[]{
  try{
    const text=localStorage.getItem(aside)
    if(text===null)return []
    try{
      const list=JSON.parse(text)
      if(Array.isArray(list))return list
    }catch{}
    return [{source:'unreadable',data:text}]
  }catch{return []}
}
export function unreadableScenes():Unreadable[]{
  return uniqueRaw([...readAside(),...[...held.values()].flat()])
}
function uniqueRaw(list:Unreadable[]){
  return [...new Map(list.map(v=>[JSON.stringify(v),v])).values()]
}
export function setAside(items:Unreadable[]){
  if(!items.length)return true
  try{localStorage.setItem(aside,JSON.stringify(uniqueRaw([...readAside(),...items])));return true}
  catch{return false}
}
export function skippedScenes(){
  return [...skips.values()].reduce((a,b)=>a+b,0)
}
export function readScenes(key:string):Score[]{
  let text:string|null
  try{text=localStorage.getItem(prefix+key)}
  catch{return []}
  let list:unknown
  try{list=JSON.parse(text??'[]')}
  catch{list=undefined}
  const {scenes,bad}=Array.isArray(list)?sortScenes(list):{scenes:[],bad:[text]}
  skips.set(key,bad.length)
  if(bad.length){
    const items=bad.map(data=>({source:key,data}))
    // Rewrite the list only after its unreadable entries are safely stored.
    if(setAside(items))writeScenes(key,scenes)
    else held.set(key,items)
  }
  return scenes
}
export function writeScenes(key:string,list:Score[]){
  if(held.has(key))return false
  try{localStorage.setItem(prefix+key,JSON.stringify(list));return true}
  catch{return false}
}
export function uniqueScenes(list:Score[]){
  return [...new Map(list.map(s=>[JSON.stringify(s),s])).values()]
}
// Reads every valid scene in a backup and returns the rest raw.
export function readBackup(text:string){
  const data=JSON.parse(text)
  check(data?.format==='resonance-v1'&&Array.isArray(data.favorites)&&Array.isArray(data.recent)&&Array.isArray(data.saved))
  check(data.unreadable===undefined||Array.isArray(data.unreadable))
  const unreadable:Unreadable[]=(data.unreadable??[]).map((v:Unreadable)=>
    v&&typeof v==='object'&&typeof v.source==='string'&&'data' in v?v:{source:'backup',data:v})
  let skipped=0
  function part(source:string,list:unknown[]){
    const {scenes,bad}=sortScenes(list)
    skipped+=bad.length
    unreadable.push(...bad.map(data=>({source:'backup '+source,data})))
    return scenes
  }
  const favorites=part('favorites',data.favorites),recent=part('recent',data.recent),saved=part('saved',data.saved)
  const [current]=part('current',[data.current]) as (Score|undefined)[]
  // The user's sounds (Sound designer), optional: each is checked like a scene, and one that
  // cannot be read is kept with the unreadable scenes rather than lost.
  check(data.sounds===undefined||Array.isArray(data.sounds))
  const sounds:{id:string;sound:SoundSpec}[]=[]
  let badSounds=0
  for(const item of data.sounds??[]){
    try{
      if(!item||typeof item!=='object'||!validSoundId(item.id)||Object.keys(item).some(k=>k!=='id'&&k!=='sound'))throw Error()
      sounds.push({id:item.id,sound:readSound(item.sound)})
    }catch{badSounds++;unreadable.push({source:'backup sounds',data:item})}
  }
  return {favorites,recent,saved,current,skipped,unreadable,sounds,badSounds}
}
export function parseBackup(text:string){
  const {skipped,current,...rest}=readBackup(text)
  check(!skipped&&current)
  return {...rest,current}
}
