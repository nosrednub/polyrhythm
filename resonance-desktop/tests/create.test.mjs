// New scene (src/engine/create.ts, Maker.tsx): six steps of choices build one
// scene from Discovery v6's builders, or a Conversation (Iris) or a Harmonograph (Rosette). Valid and deterministic for every
// combination, calm when the choices are calm, and every choice shows in the
// scene. Discovery numbers are untouched (discovery-v6.test.mjs pins them).
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeScene,makeViews,makePaths,makeSymmetries,makePaces,makeSpaces,makeStepKeys,melodyFamilies,bassFamilies,padChoices,spacePresets,plateCalm,
  walkKinds,walkColours,moods,ringFamilies,progressionsFor,arrangementOf,voiceRange,unavailableChoice,unavailableFamily,calmVerdict} from '../src/engine/create.ts'
import {analyze} from '../src/engine/musicality.ts'
import {validateScore} from '../src/engine/library.ts'
import {chordLength,playbackBpm,palettes,laneGroup,chordLeader,presets} from '../src/engine/score.ts'
import {readFileSync} from 'node:fs'
import {pieceWorks} from '../src/engine/piece.ts'
import {harmonographDefaults} from '../src/engine/pendulum.ts'
import {secondsPerBeat} from '../src/engine/musicality.ts'
import {bandOf,everyView,groupBand} from '../src/engine/kits.ts'
import {linkFor} from '../src/engine/share.ts'
import {turnPoints} from '../src/engine/rhythm.ts'
import {v6Arms} from '../src/engine/discovery.ts'

const shapes=[...makeViews,...makePaths,'Iris','Rosette']
// The calm bar over the whole cycle and progression (up to an hour), as for v6;
// patterns over one lap, a Conversation over ten minutes, a Harmonograph over six drawings.
const whole=s=>{
  if(s.ensemble)return {}
  if(s.conversation)return {seconds:600}
  if(s.harmonograph){const t=6*chordLength(s)*secondsPerBeat(s);return {seconds:t,maxSeconds:t}}
  const span=Math.min(3600,Math.max(s.seconds,s.progression.length*chordLength(s)*60/playbackBpm(s)))
  return {seconds:span,maxSeconds:span}
}
// A small seeded stream, so the sample is the same on every run.
function stream(seed){let x=seed>>>0;return ()=>(x=(Math.imul(x,1103515245)+12345)>>>0)/2**32}
function sample(r,over={}){
  const pick=a=>a[Math.floor(r()*a.length)],maybe=v=>r()<.6?v:undefined
  return Object.fromEntries(Object.entries({shape:maybe(pick(shapes)),voices:maybe(6+Math.floor(r()*35)),groups:maybe(1+Math.floor(r()*6)),
    symmetry:maybe(pick(makeSymmetries)),rings:maybe(pick(ringFamilies)),pace:maybe(pick(makePaces)),start:maybe(pick(['Together','Apart'])),
    points:maybe(1+Math.floor(r()*4)),key:maybe(Math.floor(r()*12)),mood:maybe(pick(moods)),walk:r()<.3?pick(walkKinds):undefined,colour:maybe(pick(walkColours)),
    bassLeads:maybe(r()<.5),melody:maybe(pick(Object.keys(melodyFamilies))),bass:maybe(pick(Object.keys(bassFamilies))),pad:maybe(pick(Object.keys(padChoices))),
    space:maybe(pick(makeSpaces)),palette:maybe(pick(Object.keys(palettes))),chains:maybe(r()<.5),shareRings:maybe(r()<.5),camera:maybe(pick(['2D','3D'])),...over})
    .filter(([,v])=>v!==undefined))
}
const plain=s=>JSON.parse(JSON.stringify(s))

test('New scene: a sampled grid of choices builds valid, deterministic scenes with no discovery number',()=>{
  const r=stream(11)
  const cases=[...shapes.map(shape=>({shape})),{},...Array.from({length:120},()=>sample(r))]
  for(const [n,c] of cases.entries()){
    const seed=1000+n*7,{scene,seed:used,dropped}=makeScene(seed,48,c),where=n+' '+JSON.stringify(c)
    assert.doesNotThrow(()=>validateScore(plain(scene)),where)
    assert.deepEqual(plain(makeScene(seed,48,c).scene),plain(scene),'the same choices give the same scene · '+where)
    assert.ok(used>=seed&&used<seed+4,where)
    assert.equal(scene.volume,48,where)
    // A plain scene: no discovery or random identity, so Share never links to another scene.
    for(const k of ['discoveryVersion','discoveryOptions','randomVersion','randomOptions'])assert.equal(scene[k],undefined,k+' · '+where)
    assert.ok(!/^Discovery \d/.test(scene.name)&&scene.name.length<=60,scene.name)
    assert.equal(linkFor(scene).link,undefined,where)
    assert.deepEqual(dropped,[],where)
    // Each arrangement as chosen.
    const a=arrangementOf(c.shape)
    if(a)assert.equal(scene.conversation?'Conversation':scene.harmonograph?'Harmonograph':scene.ensemble?'Patterns':'Voices',a,where)
    if(a==='Voices')assert.equal(scene.view,c.shape,where)
    if(a==='Patterns')assert.equal(scene.ensemble.path,c.shape,where)
  }
})

test('New scene: calm choices meet the whole calm bar over the whole cycle, for every motion, walk, Conversation and Harmonograph',t=>{
  // Calm: Calm pace (or left open), one strike point, a walk other than Every chord once, at most three canons.
  const r=stream(29),cases=[]
  for(const shape of shapes)for(const extra of [{},{groups:1},{groups:4,symmetry:'Arms'},{groups:2,symmetry:'Mirrored'},{groups:3,symmetry:'Octaves'},
    {voices:36},{start:'Apart',bassLeads:true},{pace:'Long journey'}])cases.push({shape,pace:'Calm',...extra})
  for(const walk of walkKinds.filter(w=>w!=='Every chord once'))for(const colour of walkColours)for(const shape of ['Pendulums','Star','Iris','Rosette'])
    cases.push({shape,walk,colour,pace:'Calm'})
  for(let i=0;i<60;i++){
    const c=sample(r,{pace:r()<.5?'Calm':undefined,points:undefined})
    if(c.walk==='Every chord once')delete c.walk
    if(c.shape==='Iris'&&c.groups>4)c.groups=4
    if(c.pace!=='Calm')c.pace=c.pace==='Long journey'?c.pace:'Calm'
    cases.push(c)
  }
  let lively=0
  for(const [n,c] of cases.entries()){
    const {scene,calm,fails}=makeScene(5000+n*13,55,c),where=n+' '+JSON.stringify(c)+' → '+scene.name
    assert.ok(calm,'badge: '+fails.join(', ')+' · '+where)
    const report=analyze(scene,whole(scene))
    assert.deepEqual(report.checks.filter(x=>!x.pass).map(x=>x.id+' '+x.value),[],where)
    assert.ok(report.pitch.distinctPitches>=2,where)
  }
  // Lively and busy choices are allowed to miss it, and the badge says so.
  for(const c of [{shape:'Orbits',pace:'Lively',points:4,groups:3,symmetry:'Arms'},{shape:'Strings',pace:'Lively',points:3}]){
    const {scene,calm}=makeScene(77,55,c)
    assert.equal(calm,calmVerdict(scene).calm)
    if(!calm)lively++
  }
  t.diagnostic(cases.length+' calm choice sets; '+lively+' of 2 lively ones miss the bar')
  assert.ok(lively>=1)
})

test('New scene: each choice shapes the scene: groups, symmetry, pace, start, points, harmony, bass, sounds, space and look',()=>{
  const seed=4242
  const groupsOf=s=>s.ladderGroups.filter(g=>g.kind!=='spread'||g.above).length
  // Groups and how copies sit.
  for(const G of [1,2,3,4,5,6]){
    const s=makeScene(seed,55,{shape:'Orbits',groups:G,symmetry:G>1?'Arms':undefined,pace:'Calm'}).scene
    assert.equal(groupsOf(s),G,'groups '+G)
  }
  const arms=makeScene(seed,55,{shape:'Orbits',groups:4,symmetry:'Arms'}).scene
  const phases=[...new Set(arms.layers.slice(0,arms.count).filter(l=>l.role!=='Bass').map(l=>Math.round(l.phase)))].sort((a,b)=>a-b)
  assert.deepEqual(phases,v6Arms('Orbits',4,false).map(p=>Math.round(p*360)).sort((a,b)=>a-b),'four arms evenly round')
  const mirror=makeScene(seed,55,{shape:'Pendulums',groups:2,symmetry:'Mirrored'}).scene
  assert.deepEqual([...new Set(mirror.layers.slice(0,mirror.count).filter(l=>l.role!=='Bass').map(l=>l.phase))].sort((a,b)=>a-b),[0,180])
  assert.match(unavailableChoice({shape:'Orbits',groups:2},'Mirrored'),/Pendulums or Strings/)
  const octaves=makeScene(seed,55,{shape:'Strings',groups:3,symmetry:'Octaves'}).scene
  const firsts=octaves.ladderGroups.reduce((a,g)=>({at:a.at+g.size,list:[...a.list,octaves.layers[a.at].turns]}),{at:0,list:[]}).list.slice(1)
  assert.ok(new Set(firsts.map((t,i,all)=>t/Math.min(...all))).size>1,'octave copies run at more than one speed: '+firsts)
  // Voices asked, within reach.
  const built=[8,20,36].map(voices=>makeScene(seed,55,{shape:'Ripples',voices}).scene.count)
  assert.ok(built[0]<built[1]&&built[1]<built[2]&&Math.abs(built[0]-8)<=4&&built[2]>=24,'8, 20 and 36 asked, '+built+' built')
  assert.deepEqual(voiceRange('Conversation'),[3,16])
  const talk=makeScene(seed,55,{shape:'Iris',voices:9,groups:3,rings:'From five',pace:'Long journey'}).scene
  assert.deepEqual(talk.conversation.rings,[5,6,7,8,9,10,11,12,13])
  assert.equal(talk.conversation.canons,2)
  assert.equal(talk.conversation.phrase,60)
  const pattern=makeScene(seed,55,{shape:'Petals',groups:4,voices:20,points:2,camera:'3D'}).scene
  assert.equal(pattern.ensemble.groups,4)
  assert.equal(pattern.ensemble.notes*4<=24&&pattern.ensemble.notes>=2,true)
  assert.equal(pattern.ensemble.gates,2)
  assert.ok(pattern.camera)
  assert.equal(makeScene(seed,55,{shape:'Petals',camera:'2D'}).scene.camera,undefined)
  // How they meet.
  const calm=makeScene(seed,55,{shape:'Cascade',pace:'Calm'}).scene,lively=makeScene(seed,55,{shape:'Cascade',pace:'Lively'}).scene,
    journey=makeScene(seed,55,{shape:'Cascade',pace:'Long journey'}).scene
  assert.equal(lively.slowdown,1/1.5)
  assert.ok(journey.seconds>calm.seconds,'a long journey has a longer cycle')
  const apart=makeScene(seed,55,{shape:'Orbits',start:'Apart',points:2}).scene,one=makeScene(seed,55,{shape:'Orbits'}).scene
  assert.equal(apart.start,'Apart')
  assert.equal(turnPoints(apart,0).length,2*turnPoints(one,0).length)
  assert.equal(apart.seconds*(apart.slowdown??1),2*one.seconds*(one.slowdown??1),'two points: the cycle stretches so the pace holds')
  // Harmony: key, mood, a progression, a walk, a bass that changes the chords.
  const keyed=makeScene(seed,55,{shape:'Orbits',key:9,progression:'Lantern Tide'}).scene
  assert.equal(keyed.root,9)
  assert.ok(keyed.name.startsWith('Lantern Tide'))
  assert.ok(progressionsFor('Night').includes('Night Ferry')&&!progressionsFor('Night').includes('Lantern Tide'))
  const walked=makeScene(seed,55,{shape:'Orbits',walk:'Hexatonic',colour:'Sevenths'}).scene
  assert.equal(walked.progression.length,6)
  assert.equal(walked.scaleFollowsChord,true)
  assert.match(walked.name,/^Hexatonic walk · Orbits$/)
  const led=makeScene(seed,55,{shape:'Orbits',bassLeads:true}).scene
  assert.ok(chordLeader(led)>=0&&led.layers[chordLeader(led)].role==='Bass')
  // Sounds: every voice of a band takes its family's instrument.
  const sounded=makeScene(seed,55,{shape:'Orbits',melody:'Mallets',bass:'Bowed',pad:'Soft pad',space:'Shimmer'}).scene
  assert.equal(sounded.bassSound,'Bowed bass')
  assert.equal(sounded.pad,44)
  for(let i=0;i<sounded.count;i++){
    const band=bandOf(sounded.ladderGroups[laneGroup(sounded.ladderGroups,i).group])
    assert.equal(sounded.layers[i].sound,band==='bass'?'Warm Bass':band==='low'?'Soft Pad':melodyFamilies.Mallets[band])
  }
  for(const [k,v] of Object.entries(spacePresets.Shimmer))assert.equal(sounded[k],v,k)
  const groupsSounded=makeScene(seed,55,{shape:'Star',melody:'Bells'}).scene.ensemble
  for(let g=0;g<groupsSounded.groups;g++)assert.equal(groupsSounded.groupLayers[g].sound,melodyFamilies.Bells[groupBand(g,groupsSounded.groups)])
  const talking=makeScene(seed,55,{shape:'Iris',melody:'Harp',bass:'Organ'}).scene.conversation
  assert.equal(talking.parts[0].sound,'Harp')
  assert.equal(talking.parts[6].sound,'Soft Pad')
  // Colour and light, and a name.
  const look=makeScene(seed,55,{shape:'Strings',palette:'Ember',chains:true,shareRings:true,name:'  My river  '}).scene
  assert.deepEqual([look.palette,look.chains,look.shareRings,look.name],['Ember',true,true,'My river'])
  // A choice that does not apply says why; the step lists cover every choice the UI sets.
  assert.match(unavailableChoice({shape:'Star'},'start'),/Individual voices/)
  assert.match(unavailableChoice({shape:'Orbits'},'camera'),/Repeating groups/)
  assert.equal(makeStepKeys.length,6)
  assert.deepEqual(makeStepKeys.flat().sort(),['bass','bassLeads','camera','chains','colour','groups','key','melody','mood','pace','pad','palette','piece','points','progression','register','rhythm','rings','shape','shareRings','space','start','symmetry','voices','walk','way','motion','backdrop','swell'].sort())
  // Movement, background and swell: as chosen, or drawn from the seed; two seeds differ, and none moves the notes.
  const still=makeScene(seed,55,{shape:'Orbits',motion:'Still',backdrop:'Currents',swell:'Off'}).scene
  assert.deepEqual([still.motion,still.backdrop,still.chordSwell],[undefined,undefined,undefined])
  for(const shape of ['Orbits','Star','Iris','Rosette','Wheel']){
    const s=makeScene(seed,55,{shape,motion:'Closer look',backdrop:'Moon',swell:'Soft'}).scene
    assert.deepEqual([s.motion.kind,s.backdrop,s.chordSwell],['Closer look','Moon','Soft'],shape)
  }
  const drawn=Array.from({length:40},(_,n)=>makeScene(n,55,{shape:'Orbits'}).scene)
  for(const k of ['motion','backdrop','chordSwell'])assert.ok(drawn.some(s=>s[k])&&drawn.some(s=>!s[k]),k+' is drawn, and not always')
  assert.deepEqual(plain(makeScene(seed,55,{shape:'Orbits',motion:'Turn'}).scene.layers),plain(still.layers))
})

test('New scene: every view is offered, set as its built-in scene sets it, and strike points take the place of View rhythm',()=>{
  assert.deepEqual(makeViews,everyView)
  for(const [shape,trigger,figure] of [['Billiards','View',{slope:5}],['Farey','View',{share:1}],['Ringing','View',{method:1}],['Seeds'],['Epicycles'],['Orrery'],['Moiré']]){
    const s=makeScene(4242,55,{shape}).scene
    assert.equal(s.view,shape);assert.equal(s.links,0,shape)
    if(trigger){assert.equal(s.trigger,trigger,shape);assert.deepEqual(s.figure,figure,shape)}
    const p=makeScene(4242,55,{shape,points:3}).scene
    assert.equal(p.trigger,'Custom',shape);assert.equal(turnPoints(p,0).length,3,shape);assert.equal(p.figure,undefined,shape)
  }
  assert.equal(makeScene(4242,55,{shape:'Orrery'}).scene.orrery.fade,'Rays only')
})

test('New scene: a later choice never moves an earlier one; a skipped step is drawn from the seed',()=>{
  const seed=9090,base={shape:'Pendulums',voices:24,groups:3,symmetry:'Arms',pace:'Calm',key:2,mood:'Tide'}
  const s=makeScene(seed,55,base).scene
  const t=makeScene(seed,55,{...base,melody:'Harp',palette:'Glacier',chains:true}).scene
  const structure=x=>JSON.stringify({count:x.count,seconds:x.seconds,turns:x.layers.map(l=>[l.turns,l.phase]),progression:x.progression,voicings:x.voicings,root:x.root})
  assert.equal(structure(t),structure(s))
  // Left open, two seeds draw two scenes.
  assert.notEqual(JSON.stringify(makeScene(1,55,{}).scene),JSON.stringify(makeScene(2,55,{}).scene))
})

test('New scene: Rosette builds a Harmonograph with calm defaults: the pens asked, a drawing a chord, the pace sets its length',()=>{
  const garden=presets.find(p=>p.name==='Pendulum Garden')
  assert.equal(arrangementOf('Rosette'),'Harmonograph')
  assert.deepEqual(voiceRange('Harmonograph'),[1,4])
  for(const [pace,period] of [['Calm',96],[undefined,96],['Lively',72],['Long journey',150]]){
    const {scene,calm,dropped}=makeScene(321,55,{shape:'Rosette',pace})
    const c=scene.harmonograph,where=String(pace)
    assert.deepEqual(dropped,[],where)
    assert.ok(!scene.conversation&&!scene.ensemble,where)
    // Pendulum Garden's figure: three pens on fifths and fourths, each turning once a drawing, the bass pen on.
    assert.deepEqual({...c,seed:0,period:0},{...harmonographDefaults,seed:0,period:0},where)
    assert.equal(c.period,period,where)
    assert.equal(scene.seconds,period,where)
    assert.equal(chordLength(scene)*secondsPerBeat(scene),period*(scene.slowdown??1),where)
    if(pace!=='Lively')assert.ok(calm,where)
    assert.match(scene.name,/ · Rosette$/)
    assert.equal(scene.chorus,garden.chorus,'Space & depth as Pendulum Garden')
  }
  // Pens 1–4 as asked, clamped; a key, a mood and a walk; sounds by family.
  for(const voices of [1,2,4,9])assert.equal(makeScene(5,55,{shape:'Rosette',voices}).scene.harmonograph.pens,Math.min(4,voices))
  const keyed=makeScene(5,55,{shape:'Rosette',key:4,mood:'Night'}).scene
  assert.equal(keyed.root,4)
  assert.ok(progressionsFor('Night').includes(keyed.name.split(' · ')[0]))
  const walked=makeScene(5,55,{shape:'Rosette',walk:'Octatonic',colour:'Triads'}).scene
  assert.equal(walked.progression.length,8)
  assert.equal(walked.scaleFollowsChord,true)
  const sounded=makeScene(5,55,{shape:'Rosette',melody:'Bells',bass:'Organ',pad:'Singing bowl'}).scene.harmonograph.parts
  assert.deepEqual([0,1,2,3,4,5].map(k=>sounded[k]?.sound),['Celesta','Glass Bell','Glass Bell','Singing Bowl','Soft Pad','Singing Bowl'])
  // What a Harmonograph does not use says why.
  assert.match(unavailableChoice({shape:'Rosette'},'points'),/pen strikes where it crosses/)
  for(const what of ['symmetry','start','bassLeads','shareRings','camera','rings'])assert.ok(unavailableChoice({shape:'Rosette'},what),what)
  assert.equal(calmVerdict(makeScene(5,55,{shape:'Rosette'}).scene).calm,true)
})

test('New scene: Plate builds Individual voices on Plate with Singing Sand\'s calm defaults, and later steps lay over them',()=>{
  // The grid above and the calm cases sweep Plate too (shapes is every tile).
  assert.ok(makeViews.includes('Plate')&&shapes.includes('Plate'))
  assert.equal(arrangementOf('Plate'),'Voices')
  const sand=presets.find(p=>p.name==='Singing Sand')
  for(const [n,c] of [{},{pace:'Calm'},{pace:'Long journey'},{groups:3,symmetry:'Arms'},{groups:3,symmetry:'Octaves'},{voices:36},{walk:'Hexatonic'},{bassLeads:true,start:'Apart'}].entries()){
    const {scene,calm,dropped}=makeScene(7000+n*31,55,{shape:'Plate',...c}),where=JSON.stringify(c)
    assert.deepEqual(dropped,[],where)
    assert.equal(scene.view,'Plate',where)
    assert.ok(!scene.ensemble&&!scene.conversation&&!scene.harmonograph,where)
    assert.match(scene.name,/ · Plate$/)
    for(const k of Object.keys(plateCalm))assert.equal(scene[k],sand[k],k+' as Singing Sand · '+where)
    assert.ok(calm,where)
    assert.deepEqual(analyze(scene,whole(scene)).checks.filter(x=>!x.pass).map(x=>x.id),[],where)
  }
  // Steps 2–6 apply as on other views: sounds, space and palette lay over the defaults.
  const s=makeScene(7100,55,{shape:'Plate',groups:4,symmetry:'Arms',melody:'Mallets',space:'Hall',palette:'Glacier',chains:true}).scene
  assert.equal(s.ladderGroups.filter(g=>g.kind!=='spread'||g.above).length,4)
  assert.equal(s.shimmer,spacePresets.Hall.shimmer)
  assert.equal(s.roomSize,spacePresets.Hall.roomSize)
  assert.equal(s.palette,'Glacier')
  assert.equal(s.chains,true)
  assert.ok(s.layers.slice(0,s.count).some(l=>['Wood Marimba','Vibraphone','Kalimba'].includes(l.sound)))
  // Any motion never draws Plate (as Shuffle and Randomize never do).
  for(let seed=0;seed<40;seed++)assert.notEqual(makeScene(seed,55,{}).scene.view,'Plate')
})

test('New scene: Wheel plays a piece: the one chosen or one drawn, with its own key, chords and pace, and every choice that applies',()=>{
  const make=(c,seed=60)=>{
    const r=makeScene(seed,48,{shape:'Wheel',...c})
    assert.deepEqual(r.dropped,[],JSON.stringify(c))
    assert.doesNotThrow(()=>validateScore(plain(r.scene)))
    assert.deepEqual(plain(makeScene(seed,48,{shape:'Wheel',...c}).scene),plain(r.scene),'pure')
    return r
  }
  assert.deepEqual([arrangementOf('Wheel'),voiceRange('Pieces')],['Pieces',[0,4]])
  // Left open: every ground and figure comes up, one to three voices above the written bass, and over seven minutes only the works' own quick chords miss the calm bar.
  const drawn=Array.from({length:40},(_,seed)=>make({},seed))
  assert.deepEqual(new Set(drawn.map(r=>r.scene.piece.work)),new Set(pieceWorks.filter(w=>!w.season).map(w=>w.id)))
  for(const {scene,fails} of drawn){
    const w=pieceWorks.find(w=>w.id===scene.piece.work)
    assert.deepEqual([scene.root,scene.scale,scene.bpm,scene.piece.path??'Variations',scene.volume],[w.key,w.scale,w.bpm,w.path,48])
    assert.ok(scene.piece.voices>=1&&scene.piece.voices<=3&&scene.piece.low>=62)
    if(w.path==='Variations')assert.deepEqual(fails.filter(f=>f!=='seconds, shortest chord'),[],scene.name+JSON.stringify(scene.piece))
  }
  // The badge hears the variation voices, which rest through the first pass.
  assert.ok(make({piece:{id:'slow-waltz-d'},voices:4,rhythm:'Fives'}).fails.includes('strikes per second on average'))
  // Each choice that applies; choices kept from another motion change nothing.
  const own={piece:{id:'broken-chords-c'},voices:1,rhythm:'Fives',register:'High · G4 to A6'}
  const s=make({...own,melody:'Harp',bass:'Low strings',pad:'Soft pad',space:'Hall',palette:'Ember'}).scene,p=s.piece
  assert.deepEqual([p.work,p.path,p.voices,p.rhythm,p.low,p.high,s.name],['broken-chords-c',undefined,1,'Fives',67,93,'Broken Chords in C · Wheel'])
  assert.deepEqual([0,1,2,3,4].map(k=>p.parts[k].sound),['Low Strings','Harp','Harp','Harp','Celesta'])
  assert.deepEqual([s.space,s.palette,s.pad,s.bass],[spacePresets.Hall.space,'Ember',15,0])
  assert.deepEqual(plain(make({...own,pace:'Lively',points:3,key:5,walk:'Hexatonic',groups:4,start:'Apart',chains:undefined}).scene),plain(make(own).scene))
  assert.equal(make({...own,way:'As written'}).scene.piece.path,'Play')
  // A public-domain score, its notes in the choice: as written, or varied.
  const score=JSON.parse(readFileSync(new URL('../src/pieces/gymnopedie-1.json',import.meta.url),'utf8')),piece={id:'score:gymnopedie-1',title:'Gymnopédie No. 1',score}
  const written=make({piece}).scene
  assert.deepEqual([written.piece.path,written.piece.fileName,written.root,written.bpm,written.pad],['Play','Gymnopédie No. 1',11,60,0])
  assert.equal(make({piece,way:'Variations'}).scene.piece.path,undefined)
  // What does not apply says why, and Any motion never draws a piece.
  for(const what of ['symmetry','start','points','bassLeads','shareRings','camera','rings','pace','chains'])assert.ok(unavailableChoice({shape:'Wheel'},what),what)
  assert.match(unavailableChoice({shape:'Wheel',way:'As written'},'voices'),/rest while the piece plays/)
  assert.equal(unavailableChoice({shape:'Wheel'},'voices'),undefined)
  // Every instrument family is offered everywhere, but the beds a piece does not play.
  const families=[melodyFamilies,bassFamilies,padChoices].flatMap(Object.keys)
  for(const shape of shapes)assert.ok(!families.some(name=>unavailableFamily({shape},name)),shape)
  assert.deepEqual(families.filter(name=>unavailableFamily({shape:'Wheel'},name)),['Bowed','Organ','Pure sine','Singing bowl','Felt'])
  for(let seed=0;seed<20;seed++)assert.equal(makeScene(seed,55,{}).scene.piece,undefined)
})
