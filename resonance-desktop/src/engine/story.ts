// What the scene's story shows (Story.tsx): a built-in's own words (stories.ts), a plain account of any
// other scene read from its settings, and for every scene the few settings that make it what it is.
import {artLayers} from './art.ts'
import {phraseDefault} from './iris.ts'
import {pieceWork} from './piece.ts'
import {alignClock,chordLoop,crossings,orbitShape,slopeFamilies,ringMethods,turns} from './rhythm.ts'
import {chordAt,chordLeader,chordLength,keys,octaveRanges,makeScore,playbackBpm,presets,speedLabel,withVoices,type Score} from './score.ts'
import {canonicalJson} from './sceneLink.ts'
import {classicOf} from './classical.ts'
import {same} from './share.ts'
import {sceneSound,isSoundRef} from './sounds.ts'
import {stories,type Try} from './stories.ts'
import {unfolds} from './unfold.ts'

const words='zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
const count=(n:number,one:string,many=one+'s')=>(words[n]??n)+' '+(n===1?one:many)
export const capital=(t:string)=>t.charAt(0).toUpperCase()+t.slice(1)
const list=(v:(string|number)[])=>v.length<2?v.join(''):v.slice(0,-1).join(', ')+' and '+v.at(-1)
// A length of time as it is said: 48 seconds, 4 minutes, 2 minutes 28 seconds, an hour. A part of a second
// counts up, as in the countdowns (timeLabel), so the two never differ.
export function span(sec:number){
  const s=Math.ceil(sec-1e-6),h=Math.floor(s/3600),m=Math.floor(s/60)%60,r=s%60,unit=(n:number,u:string)=>n+' '+u+(n===1?'':'s')
  if(s===3600)return 'an hour'
  if(s<100&&s!==60)return unit(s,'second')
  return [h&&unit(h,'hour'),m&&unit(m,'minute'),r&&unit(r,'second')].filter(Boolean).slice(0,2).join(' ')
}
// Every hour, not every an hour; but every 1 minute 45 seconds.
const every=(t:string)=>t.replace(/\b([Ee]very) (?:an|1) (hour|minute|second)\b(?! \d)/g,'$1 $2')
const seconds=(s:Score,beats:number)=>beats*60/playbackBpm(s)
// Several shapes, or voices of one scene that never line up exactly, have no moment when all meet.
const meeting=(s:Score)=>{const a=alignClock(s,0);return a.exact&&a.all?seconds(s,a.period):0}
const voicesOf=(s:Score)=>s.layers.slice(0,s.count).map((_,i)=>turns(s,i))
const chordsOf=(s:Score)=>s.progression?.length??0
const chordNames=(s:Score)=>{
  const L=chordLength(s),names=Array.from({length:Math.min(9,chordsOf(s))},(_,k)=>chordAt(s,(k+.5)*L).name)
  return names.slice(0,8).join(' ')+(names.length>8?' …':'')
}
// The words in braces, from the scene.
export function fill(text:string,s:Score){
  const said:Record<string,()=>string|number>={voices:()=>s.count,bpm:()=>s.bpm,chords:()=>chordsOf(s),meet:()=>span(meeting(s)),chord:()=>span(seconds(s,chordLength(s))),
    loop:()=>span(seconds(s,chordLoop(s))),journey:()=>span(meeting(s)*(s.unfold?.cycles??1))}
  return every(text.replace(/\{(\w+)\}/g,(_,k)=>String(said[k]())))
}

// ---------------------------------------------------------------- the settings that make a scene
// name is the control's Find a tool name, which the button opens; why says what it does for the scene.
export interface Setting {name:string;value:string;why:string}
const viewWhy:Record<string,string>={
  Orbits:'Each voice circles and plays as it passes the top. The plainest picture of a polyrhythm.',
  Pendulums:'Each voice swings, so the eye reads the pattern as one bending wave.',
  Strings:'Each voice moves along its own string, and neighbours make travelling waves.',
  Ripples:'Each note opens a ring, so you see when voices sound more than where they are.',
  Lissajous:'Each voice moves two ways at once, and together they draw closed curves.',
  Cascade:'Each note falls down its own thread and plays as it lands.',
  Spokes:'Voices run in and out along spokes, so equal speeds make a star.',
  Plate:'Each note rings a figure in sand, and voices that meet add their figures together.',
  Seeds:'Each note drops a seed on a sunflower’s spiral, so the picture grows over the cycle.',
  Epicycles:'Each voice turns an arm fixed to the last one’s tip, and the end of the chain draws a figure.',
  Orrery:'Each voice is a planet, and lines between them weave a star out of the difference in their turns.',
  'Moiré':'Each voice turns a fine pattern, and where two overlap a large, slow one appears.',
  Billiards:'Each voice is a ball on a table, and its bounces show the rhythm.',
  Farey:'Each fraction of the cycle has its own circle, larger the more voices can meet there.',
  Ringing:'Each voice is a bell, and its path shows its place in every row.'}
const watch:Record<string,string>={...viewWhy,Orbits:'The dots leave the top together, bend into a spiral, gather into arms on the way, and line up again.'}
const scaleWhy:Record<string,string>={Lydian:'Major with its fourth note raised: open and floating.','Whole tone':'Equal steps, so no note feels like home.',
  Dorian:'Minor with a brighter sixth note.',Pentatonic:'Five notes with no close neighbours, so any two sound well together.','Minor pentatonic':'Five notes with no close neighbours, so any two sound well together.',
  Major:'Bright and settled.',Minor:'Darker and more inward.'}
const backdropWhy={'Chord light':'A curtain of light for each note of the chord. What two chords share stays lit.',Echo:'Faint copies of the figure drift away and come home at each meeting.',Tide:'A line of water for each voice. They close into one at each meeting.',Moon:'A moon goes round the figure and brings each new chord as it fills the ring.'}
type Row=[number,string,string|number|false|undefined,string]
function voiceRows(s:Score):Row[]{
  const t=voicesOf(s),sorted=[...new Set(t)].sort((a,b)=>a-b),f=s.figure??{},lead=chordLeader(s),still=s.seconds??0
  const seq=sorted.length<=8&&!(sorted.length>4&&sorted.at(-1)!-sorted[0]===sorted.length-1)
  return [
    [10,'Turns pattern',!s.layers.some((l,i)=>i<s.count&&(l.drift||l.multiplier&&l.multiplier!==1))&&(seq?list(sorted):sorted[0]+' to '+sorted.at(-1))+' turns a cycle',
      'These counts are the rhythm. They are whole numbers, so voices drift apart and still meet exactly.'],
    [9,'Orbital voices',capital(count(s.count,'voice')),s.count>16?'Many voices blend into waves. Fewer would let you follow each one.':'Few enough to follow by ear. More would fill the gaps between meetings.'],
    [s.slowdown===undefined&&still?8.5:4,'Duration in seconds',still&&span(still)+' a cycle','A longer cycle spreads the same pattern out, with more space between notes.'],
    [4,'Cycle length',!still&&s.cycle+' beats a cycle','How far the voices travel before they come home. Longer means more wandering between meetings.'],
    [8.8,'View',(s.view??'Orbits')!=='Orbits'&&s.view,viewWhy[s.view??'Orbits']],
    [9.2,'Unfold',s.unfold&&unfolds(s)&&s.unfold.shape+', '+count(s.unfold.cycles,'cycle')+(s.unfold.begins?', begins with '+s.unfold.begins.toLowerCase():''),'Parts join and leave over the journey, so the scene grows without ever changing its rhythm.'],
    [8.6,'Method',s.trigger==='View'&&s.view==='Ringing'&&ringMethods.find(m=>m[0]===(f.method??0))?.[1],'The rule for which bells change places between rows. It decides how long until the first order returns.'],
    [8.6,'Slope',s.trigger==='View'&&s.view==='Billiards'&&slopeFamilies[f.slope??0]?.map(p=>p.join(':')).join(' and '),'The angle the balls roll at. It sets which cross-rhythm the cushions play.'],
    [8.6,'Voices per fraction',s.trigger==='View'&&s.view==='Farey'&&f.share,'How many voices may play where several meet. One keeps every note single.'],
    [6.5,'Note trigger',s.trigger==='Geometry'?'Follow geometry':s.trigger==='Custom'?'Custom points':s.trigger==='View'&&!f.method&&!f.slope&&!f.share&&'View rhythm','Notes sound at points of the drawing, so the picture shapes the rhythm.'],
    [7,'Point motion',s.trigger==='Custom'&&s.sweep,'The strike points travel too, so voices meet them somewhere new each time.'],
    [7,'Weave',s.view==='Orrery'&&(s.orrery?.weave??'Neighbours'),'Which planets are joined by lines. The difference in their turns gives the number of petals.'],
    [7,'Grating',s.view==='Moiré'&&(s.moire?.grating??'Rings'),'The fine pattern each voice carries. Rings make rays, spokes make swirls, lines make waves.'],
    [7,'Arm spin',s.view==='Epicycles'&&(s.armSpin??'Forward'),'Which way the arms turn. Every other arm backwards folds the line into petals.'],
    [5.5,'Arm lengths',s.view==='Epicycles'&&(s.armLengths??'Harmonic'),'How much smaller each arm is than the one before it. It changes the petals, not the timing.'],
    [4.5,'Whole figure',s.view==='Epicycles'&&!!s.figureAhead&&'On','The whole figure waits faintly, and the pen traces it.'],
    [6.8,'Great table',s.view==='Billiards'&&s.greatTable&&'On','The bass that brings the chords rolls round the whole stage and lands as it strikes.'],
    [6.8,'Seed spirals',s.view==='Seeds'&&s.seedSpirals&&'On','Light follows each spiral through the newest seed, so you can see the counting.'],
    [6.6,'Copies share rings',s.shareRings&&'On','Voices with equal speeds share a path, so copies turn as one figure.'],
    [6.4,'Orbit path',orbitShape(s),'The orbits have straight sides and soft corners. The timing is that of circles.'],
    [5,'Chains',s.chains&&'On','A line through each group shows its shape as one thread.'],
    [7.2,'Changes chord',lead>=0&&!s.chordRuns&&(s.layers[lead].name||'Voice '+(lead+1)),'This bass voice brings each new chord as it strikes, so the bass always leads.'],
    [7,'Change chord',(lead<0||s.chordRuns)&&chordsOf(s)>1&&'Every '+span(seconds(s,chordLength(s))),s.chordRuns?'Each chord waits for the slowest voice, so it changes as a run comes home.':'Slow chords give the pattern time to be heard in each one.'],
    [6,'Melody shape',s.melodyShape&&s.melodyShape!=='As composed'&&s.melodyShape,'Every voice keeps a note of its own, in order, so each run climbs.'],
    [3,'Starting positions',s.start&&s.start,'Where in the cycle the music begins.']]
}
function patternRows(s:Score):Row[]{
  const p=s.ensemble!
  return [
    [10,'Groups',capital(count(p.groups,'group'))+(p.copies>1?', '+count(p.copies,'copy','copies')+' each':''),p.parting?'Every note has its copies on top of it, so the phrase sounds as one large chorus.':'Copies of one phrase, spread evenly round the lap.'],
    [9.8,'Copies part',p.parting&&p.parting.lead+', together again after '+p.parting.laps+' laps','The copies start as one, slowly separate, and come back exactly.'],
    [9.5,'Notes',capital(count(p.notes,'note'))+' each','The length of the phrase that every group repeats.'],
    [9,'Path',p.anchors?'Custom path':p.path,'The shape every note runs along.'],
    [8,'Lap seconds',span(p.lap)+' a lap','How long the slowest note takes to go round once.'],
    [8.5,'Group drift',p.drift&&p.drift/100+' %','Early groups run a little ahead of late ones, so the copies slide over each other.'],
    [8.4,'Note drift',p.noteDrift&&(p.parting?Math.round(p.noteDrift/10000*p.parting.laps)+' laps by the reunion':p.noteDrift/100+' %'),'Early notes run a little ahead of late ones, so each phrase slowly opens.'],
    [7,'Note order',p.order,'The order of the notes in the phrase.'],
    [7.5,'Advance by',p.clock==='Strike'?'One note’s strike':p.clock,'What moves the harmony on to the next chord.']]
}
function talkRows(s:Score):Row[]{
  const c=s.conversation!
  return [
    [10,'Agreement',c.agree+' rings','How many rings must line up before the voice speaks. Higher means fewer, weightier notes.'],
    [9.5,'Ring turns',list(c.rings.length>6?[c.rings[0]+' to '+c.rings.at(-1)]:c.rings)+' a phrase','Whole numbers, so the rings agree at exact moments.'],
    [9,'Canons',capital(count(c.canons,'canon')),'Quieter voices that repeat what was said, later and at another pitch.'],
    [8,'Temperature',c.temperature+' %','How freely the voice chooses its next note.'],
    [7.5,'Context length',c.context+' notes','How much is said before the conversation ends and starts again.'],
    [7,'Phrase length',span(c.phrase??phraseDefault),'One phrase is one chord.']]
}
function penRows(s:Score):Row[]{
  const c=s.harmonograph!
  return [
    [10,'Pens',capital(count(c.pens,'pen')),'Each pen draws a line and rings two bells of its own.'],
    [9.5,'Ratios',c.ratios,'The two swings of a pen keep a musical ratio. It gives both the figure and the rhythm.'],
    [9,'Drawing period',span(c.period)+' a drawing','One swing, one drawing, one chord.'],
    [8,'Figure turn',c.detune?count(c.detune,'turn')+' a drawing':'None','A slight mistuning makes the figure turn, so the line never covers itself.'],
    [7,'Strike at',c.strike??'Crossings','Where on its path a pen rings.'],
    [c.symmetry===undefined?0:7.5,'Symmetry',c.symmetry,'Copies of the lines round the centre.']]
}
function pieceRows(s:Score):Row[]{
  const p=s.piece!,sings=p.path===undefined
  return [
    [10,'Piece',p.work==='file'?p.fileName??'Your file':pieceWork(p.work)?.title,'The piece everything else is built on.'],
    [9.5,'Piece path',p.path==='Play'?'Play as written':p.path??'Variations',sings?'The piece repeats as a ground, and new voices improvise above it.':p.path==='Play'?'Only the written notes.':'Your keyboard plays over it.'],
    [9,'Variation voices',sings&&count(p.voices,'voice'),'How many voices improvise. Each always sings a note of the chord.'],
    [8.5,'Variation rhythm',sings&&p.voices>0&&p.rhythm,'How often each voice sings. The counts differ, so the voices make a polyrhythm that ends with the ground.'],
    [8.6,'Rounds',sings&&p.rounds,'The tune begins alone, every part joins, and the tune ends alone, over five rounds.'],
    [8.4,'Pedal',p.pedal&&p.pedal!=='Off'&&(p.pedal==='Played'?'As played':'Follow the harmony'),'Each chord rings until the next one comes, and the two never blur.'],
    [7.6,'Phrasing',p.phrasing,'The notes swell and ease in phrases, as a player would shape them.'],
    [7.5,'Piece tempo',s.bpm+' beats a minute','Slow enough to hear each chord open.'],
    [7,'Piece view',p.view??'Score wheel',p.view==='Lake'?'Each note is a light coming down to a lake, and the hills behind are the bars so far.':p.view==='Snowfall'?'Each note is a snowflake that settles on its beat. The furrows below are the rounds, one under another.':'How the notes are drawn.']]
}
export function settings(s:Score,most=7):Setting[]{
  const plain=makeScore(''),family=s.piece?pieceRows(s):s.conversation?talkRows(s):s.harmonograph?penRows(s):s.ensemble?patternRows(s):voiceRows(s)
  const away=(k:'space'|'attack'|'release',far:number)=>Math.abs((s[k]??0)-plain[k])>=far
  const rows:Row[]=[...family,
    [9.4,'Layers panel',artLayers(s).length>1&&artLayers(s).length+' shapes','Each shape has its own voices and clock.'],
    [8.7,'Speed',(s.slowdown??1)!==1&&speedLabel(s.slowdown),'Everything moves at this pace, chords included.'],
    [7.1,'Chord progression',chordsOf(s)>1&&chordNames(s),'The harmony underneath. It gives the same rhythm a new colour each time.'],
    [s.scale in scaleWhy&&!['Major','Minor'].includes(s.scale)?7.4:5,'Scale',!s.piece&&s.scale+' on '+keys[s.root%12],scaleWhy[s.scale]??'The notes the voices may use.'],
    [8.35,'Chord swell',s.chordSwell,'A deep note and a bloom mark each new chord, then fade to leave room.'],
    [6.5,'Tuning',s.tuning&&'A = '+s.tuning,'Everything a little higher or lower. The notes keep their distances.'],
    [5.6,'Instrument',!s.piece&&(isSoundRef(s.sound)?sceneSound(s.sound,s.userSounds)?.name:s.sound),'The scene’s main sound.'],
    [away('attack',150)?7.3:0,'Attack',s.attack+' ms','A slow start turns a strike into a swell.'],
    [away('release',900)?s.release<plain.release?7.3:3:0,'Release',s.release/1000+' s',s.release<plain.release?'Short notes leave silence between them.':'Long notes overlap and blend.'],
    [away('space',25)?5.2:0,'Reverb',s.space+' %','How large the room sounds.'],
    [s.transpose?6:0,'Transpose',s.transpose&&s.transpose+' semitones','The whole scene, moved up or down.'],
    [s.octaveRange?6:0,'Octave range',s.octaveRange&&octaveRanges[s.octaveRange],'The same notes, spread over more octaves.']]
  // Sound first; how the picture moves and what is behind it always close the list. The Lake paints its own sky.
  const seen:Row[]=[
    [1,'Motion',s.motion?.kind,s.piece?.view==='Lake'?'Your place on the shore drifts slowly from side to side.':s.motion?.kind==='Closer look'?'The view comes nearer so its lines come apart, and draws back as the voices meet.':'The whole figure moves in space, in step with the scene, so each meeting looks the same.'],
    [1,'Backdrop',s.piece?.view!=='Lake'&&s.backdrop,s.backdrop?backdropWhy[s.backdrop]:'']]
  const list=(rows:Row[],most:number)=>rows.filter(([w,,v])=>w>0&&v!==undefined&&v!==false&&v!==''&&v!==0).sort((a,b)=>b[0]-a[0]).slice(0,most).map(([,name,value,why])=>({name,value:capital(every(String(value))),why}))
  return [...list(rows,most),...list(seen,2)]
}

// ---------------------------------------------------------------- any other scene, in plain words
// The parts Shuffle (v8) and Randomize (r2) set beside the main one, by the layer titles they give them.
function beside(s:Score){
  const parts=(s.discoveryVersion===8||s.randomVersion===2?s.stack??[]:[]).filter(a=>a.content),of=(t:string)=>parts.find(a=>a.title===t)
  const notes=(t:string)=>count(of(t)?.content?.ensemble?.notes??0,'note'),low=of('Low wave'),high=of('High wave')
  return of('Canon')?'Three sets of voices run the same figure, each higher and slower than the last.':
    of('Response')?'A higher set of voices starts on the other side, and lines up half a cycle later.':
    of('Duet')||of('Upper line')?'A higher set of voices turns beside them at a pace of its own.':
    of('Halo')?'A phrase of '+notes('Halo')+' above them goes slowly round.':
    of('Rounds')?'A second phrase, of '+notes('Rounds')+' above the first, goes round at another pace.':
    of('Wave')||of('Line inside')?'A small set of higher voices turns inside it.':
    low||high?capital([low&&'a low set of voices',high&&'a high set'].filter(Boolean).join(' and '))+(low&&high?' turn with it.':' turns with it.'):''
}
// One phrase, once: no group or copy to compare it with.
const lone=(s:Score)=>s.ensemble!.groups*s.ensemble!.copies===1
function structure(s:Score){
  const n=artLayers(s).length,meet=meeting(s),part=beside(s),on=part?' '+part:n>1?' It is the main one of '+n+' shapes.':''
  if(s.piece)return capital(pieceWork(s.piece.work)?.after.replace(/^after /,'')??'a piece of your own')+(s.piece.path?', played on the stage.':', repeated as a ground with '+count(s.piece.voices,'voice')+' improvising above it.')
  if(s.conversation)return capital(count(s.conversation.rings.length,'ring'))+' turn at their own pace, and a voice sings when '+count(s.conversation.agree,'ring')+' or more line up.'+on
  if(s.harmonograph)return capital(count(s.harmonograph.pens,'pen'))+(s.harmonograph.pens===1?' draws':' draw')+' on swinging pendulums, a new drawing every '+span(s.harmonograph.period)+'.'+on
  if(s.ensemble?.parting&&s.ensemble.groups===1)return 'A phrase of '+count(s.ensemble.notes,'note')+' runs round one path, '+count(s.ensemble.copies,'copy','copies')+' of each note. The copies part, and are one again after '+s.ensemble.parting.laps+' laps of '+span(s.ensemble.lap)+' at normal speed.'+on
  if(s.ensemble)return capital(count(s.ensemble.groups,'group'))+' of '+count(s.ensemble.notes,'note')+' '+(s.ensemble.groups===1?'runs':'run')+' round one path, a lap every '+span(s.ensemble.lap)+' at normal speed.'+on
  const t=voicesOf(s),lo=Math.min(...t),hi=Math.max(...t),whole=t.every(Number.isInteger)
  return capital(count(s.count,'voice'))+' '+(whole&&lo<hi?(s.count===1?'turns ':'turn ')+lo+' to '+hi+' times a cycle':'keep their own speeds')+' on '+(s.view??'Orbits')+(meet?', and all come together every '+span(meet)+'.':'. They come close, but have no single moment when all meet.')+on
}
function harmony(s:Score){
  const n=chordsOf(s)
  return n>1?'The harmony has '+count(n,'chord')+', '+(s.ensemble?.clock==='Hold'?'and holds the first.':'one every '+span(seconds(s,chordLength(s)))+(n<=8?': '+chordNames(s)+'.':'.')):'It stays on one harmony, '+keys[s.root%12]+' '+s.scale+', the whole time.'
}
function origin(s:Score){
  return s.randomVersion===2?'Randomize drew the settings of this scene by chance, from a wide range. Its rules: every voice looks for a note of its own, chords take their time, and the strikes leave room.':
    s.discoveryVersion===8&&!s.ladder&&!s.conversation&&!s.harmonograph?'Shuffle built this scene from the number '+s.seed+'. Its rules give each voice a note of its own, keep the strikes calm, and let the bass lead the chords.':
    s.randomVersion?'Randomize drew every setting of this scene by chance. Nobody checked it, so enjoy what works and change the rest.':
    s.discoveryVersion?'Shuffle built this scene from the number '+s.seed+'. Its rules choose voices that are related, notes that rise from the inside out, and chords led by the bass.':
    'This scene is your own, so its reason is yours too. Here is what the settings say about it.'
}
function halfway(s:Score){
  if(s.conversation)return 'Each note is chosen from the ones that fit the chord and what was just sung.'
  if(s.harmonograph)return 'Each pen rings a low bell and a high one, loud as it swings out and softer as it settles.'
  if(s.piece)return 'Learn the bass first. It is the part that comes back.'
  if(s.ensemble?.parting&&s.ensemble.groups===1)return 'At a reunion every note sounds as one. Then follow a single note, and hear its copies move apart.'
  if(s.ensemble&&lone(s))return 'Follow one note round its path, then hear how the phrase '+(s.ensemble.noteDrift?'slowly opens and closes':'moves')+' around it.'
  if(s.ensemble)return 'Follow the phrase through one group, then listen for the others repeating it.'
  // Counted from the strikes themselves: some views strike twice a turn, and steps, phases and Start move them.
  const period=meeting(s)&&alignClock(s,0).period,mid=period*1.5,quiet=s.layers.some((l,i)=>i<s.count&&(l.muted||l.solo))
  const met=period&&!quiet&&!s.unfold?new Set(crossings(s,mid-.001,mid+.001).map(h=>h.i)).size:0
  return met>1&&met<s.count?
    'After all the voices meet they spread into runs. Halfway to the next meeting, '+(words[met]??met)+' of them strike together.':'Pick the lowest voice and count it, then let the others in one at a time.'
}
function suggestions(s:Score):Try[]{
  const slow=(s.slowdown??1)>=2
  const pace:Try=slow?{label:'Play it at normal speed',then:'The whole pattern is easier to catch when it comes round sooner.',tool:'Speed',set:()=>({slowdown:1})}:
    {label:'Play it four times faster',then:'The whole pattern is easier to catch when it comes round sooner.',tool:'Speed',set:()=>({slowdown:.25})}
  const room:Try={label:s.space>40?'Bring it into a small room':'Give it a larger room',then:'Less echo or more: the same notes sound nearer or further away.',tool:'Reverb',set:()=>({space:s.space>40?15:75})}
  if(s.conversation||s.harmonograph||s.piece||s.ensemble)return [pace,room]
  const few=s.count>4?Math.max(3,Math.round(s.count/3)):s.count+1,orbits=(s.view??'Orbits')==='Orbits'
  return [{label:few<s.count?'Keep only '+count(few,'voice'):'Add a voice',then:few<s.count?'With fewer voices you can follow each one.':'Hear what one more count does to the pattern.',tool:'Orbital voices',set:x=>withVoices(x,few)},
    {label:orbits?'See it as pendulums':'See it on plain rings',then:'The same voices and speeds, drawn another way.',tool:'View',set:()=>({view:orbits?'Pendulums':'Orbits'})},pace]
}

// kind: a built-in as made, a built-in you have changed (its own story, with the header line saying so), or any other scene.
export interface SceneStory {kind:'built-in'|'changed'|'made';line:string;why:string[];listen:string;watch:string;tries:Try[];original?:Score}
export function storyOf(s:Score):SceneStory{
  const told=stories[s.name],original=told&&(presets.find(p=>p.name===s.name)??classicOf(s))
  if(told&&original){
    const kept=same(original,s),say=(t:string)=>fill(t,original)
    return {kind:kept?'built-in':'changed',line:kept?say(told.reason):'Your version. '+every(structure(s)),
      why:[...kept?[]:[say(told.reason)],say(told.why)],listen:say(told.listen),watch:say(told.watch),tries:told.tries,original}
  }
  return {kind:'made',line:every(structure(s)),why:[origin(s),every(harmony(s))],listen:halfway(s),
    watch:s.piece?'Every note of the piece leaves its mark as it plays.':s.conversation?'Each note adds a seed to the flower round the rings.':s.harmonograph?'The lines draw in toward the centre as the swing dies away.':
      s.ensemble?.parting&&s.ensemble.groups===1?'The copies start on top of one another, spread along the path, and close up again.':
      s.ensemble&&lone(s)?'Every note runs its path'+(s.ensemble.noteDrift?', each a little ahead of the next':'')+'.':
      s.ensemble?'Each group keeps the shape of its phrase while the copies slide past each other.':watch[s.view??'Orbits'],tries:suggestions(s)}
}
// Whether the scene already has a try's change, and the settings to put back when it goes.
export const tried=(s:Score,patch:Partial<Score>)=>(Object.keys(patch) as (keyof Score)[]).every(k=>canonicalJson(s[k]??null)===canonicalJson(patch[k]??null))
export const before=(s:Score,patch:Partial<Score>):Partial<Score>=>Object.fromEntries((Object.keys(patch) as (keyof Score)[]).map(k=>[k,s[k]]))
