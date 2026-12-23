import {withVoices,type Score} from './score.ts'
import type {Ensemble} from './ensemble.ts'

// The story of each built-in scene: the one place to write or edit one. The panel and the line
// beside the name (story.ts, Story.tsx) load this on first use.
// - reason: one or two sentences on why the scene exists, shown beside its name. why, listen and
//   watch: the longer story. tries: two or three changes to make by ear, each one step of Undo.
// - Write no number the scene can tell you. {voices} {bpm} {chords} and the times {meet} (from one full
//   alignment to the next), {chord} (a chord's length), {loop} (once through the chords) and
//   {journey} (Unfold's length) are filled in from the scene, so they follow it when it changes.
// - tests/stories.test.mjs checks every other number against the scene. facts lists the ones that
//   come from elsewhere (Venus's year, not the scene's). The settings under a story are worked out from the scene.
export interface Try {
  // The button, what then happens, the control it moves (a Find a tool name) and the change.
  label:string;then:string;tool:string;set:(s:Score)=>Partial<Score>
}
export interface Story {reason:string;why:string;listen:string;watch:string;tries:Try[];facts?:number[]}

const speed=(times:number,label:string,then:string):Try=>({label,then,tool:'Speed',set:()=>({slowdown:1/times})})
const voices=(n:number,label:string,then:string):Try=>({label,then,tool:'Orbital voices',set:s=>withVoices(s,n)})
const put=(tool:string,patch:Partial<Score>,label:string,then:string):Try=>({label,then,tool,set:()=>patch})
const figure=(tool:string,patch:Score['figure'],label:string,then:string):Try=>({label,then,tool,set:s=>({figure:{...s.figure,...patch}})})
const turned=(turns:number[],label:string,then:string):Try=>({label,then,tool:'Turns pattern',
  set:s=>({count:turns.length,layers:s.layers.map((l,i)=>i<turns.length?{...l,turns:turns[i]}:l)})})
const pattern=(tool:string,patch:Partial<Ensemble>,label:string,then:string):Try=>({label,then,tool,set:s=>({ensemble:{...s.ensemble!,...patch}})})
const talk=(tool:string,patch:Partial<NonNullable<Score['conversation']>>,label:string,then:string):Try=>({label,then,tool,set:s=>({conversation:{...s.conversation!,...patch}})})
const pens=(tool:string,patch:Partial<NonNullable<Score['harmonograph']>>,label:string,then:string):Try=>({label,then,tool,set:s=>({harmonograph:{...s.harmonograph!,...patch}})})
const piece=(tool:string,patch:Partial<NonNullable<Score['piece']>>,label:string,then:string):Try=>({label,then,tool,set:s=>({piece:{...s.piece!,...patch}})})

export const stories:Record<string,Story>={
  'Celestial Clockwork':{
    reason:'The plainest idea in Resonance: twelve glass voices, each turning once more a cycle than the last, drift apart and click back together.',
    why:'Everything else here grew from this pattern. The slowest voice turns 16 times a cycle and the fastest 27, with one more turn for each voice between. One is the smallest difference there is, so neighbours part slowly and evenly, and all of them meet only as the cycle ends, every {meet}.',
    listen:'They strike as one, then run upward, the lowest and fastest first. At halfway the voices split into two groups of six that answer each other. Then the run closes up again.',
    watch:'The line of dots bends into a curl, then a spiral, then two arms at halfway, and folds back into one line.',
    tries:[voices(3,'Keep only three voices','The same spiral, with room to count each voice.'),
      put('Melody shape',{melodyShape:'Chord arpeggio'},'Give it the notes of one chord','The five-note scale becomes a D minor chord: less like bells, more like a harp.'),
      speed(1/4,'Play it at a quarter speed','The runs open until you can follow every step.')]},
  'Midnight Rain':{
    reason:'Steady rain at night: nine soft notes on a five-note scale fall a little out of step and gather again.',
    why:'Rain has no beat, but it has a pace. Nine voices turn 32 to 40 times in {meet}, close enough to sound like one shower and never quite together. No two notes of the scale sit side by side, so any two drops can land together without a clash.',
    listen:'After each meeting the drops come in quick runs, then scatter. A third of the way through they gather in threes for a moment.',
    watch:'The spiral folds into three arms at a third of the cycle and two at half.',
    tries:[put('Scale',{scale:'Pentatonic'},'Rain in daylight','The same shapes on the major five-note scale.'),
      put('Reverb',{space:15},'Bring the rain indoors','Less reverb: the drops sound close and dry.'),
      speed(1/2,'Slow it to half speed','A shower becomes a drip.')]},
  'The Great Convergence':{
    reason:'One long wait and one arrival: twelve voices leave a C major chord together and need {meet} to find it again.',
    why:'Some meetings are worth waiting for. The voices turn 60 to 71 times a cycle, so each is only a little faster than the next and needs the whole cycle to come home. Every note belongs to one chord, so however scattered they are, it is always that chord you hear.',
    listen:'Runs loosen into a shimmer. On the way the voices gather in four groups, then three, then two at halfway, and back the same way.',
    watch:'The dots fold into that many arms each time, then open again.',
    tries:[speed(4,'Play it four times faster','The whole journey in a quarter of the time.'),
      put('Links',{links:100},'Brighten the links','Lines join voices as they come near each other, so each gathering shows as a web.'),
      voices(4,'Keep only four voices','The gatherings thin out, and the last meeting stands alone.')]},
  'Japanese Garden':{
    reason:'A small garden with a few well placed sounds: ten wooden notes, short and dry, with silence raked between them.',
    why:'Most scenes let their notes ring into each other. This one keeps them short, so the spaces matter as much as the strikes. Ten voices on a five-note scale return every {meet}, often enough to learn the pattern by ear.',
    listen:'Ten notes run up at each meeting, low to high. At halfway they fall into two groups of five that answer each other.',
    watch:'Dots placed like stones: a line, then a scatter, then two fives on opposite sides, then a line.',
    tries:[put('Release',{release:6000},'Let the notes ring','The silence fills in, and the garden turns into a pond.'),
      put('Instrument',{sound:'Harp'},'Change wood for strings','The same pattern plucked on a harp.'),
      voices(3,'Keep only three stones','Even more space.')]},
  'Northern Lights':{
    reason:'Curtains of light: ten slow notes that swell instead of strike, on a scale with one raised note that keeps it floating.',
    why:'An aurora has no edges, so nothing here starts sharply. Each note opens gently and overlaps the next. The scale is F Lydian, a major scale with its fourth note raised, which takes away the pull to come to rest.',
    listen:'You hear waves more than notes. They draw together into one long swell every {meet}.',
    watch:'The circles are flattened, so the voices sweep past like a curtain seen from below, trailing light.',
    tries:[put('Attack',{attack:10},'Sharpen the edges','Each note now begins at once, and the hidden rhythm comes forward.'),
      put('Scale',{scale:'Major'},'Lower the raised note','Plain major: the same shapes, but they want to settle.'),
      put('Orbit flattening',{ellipse:0},'Open the curtain','Full circles, and the pattern underneath shows.')]},
  'Ember Dance':{
    reason:'The lively one: ten marimba voices at a dancing pace, together again every {meet}.',
    why:'Resonance is mostly slow, and a collection needs one fire. The voices turn 5 to 14 times a cycle, so the low wood runs while the high notes only call out over it, and the meeting comes round often enough to wait for.',
    listen:'At halfway five voices answer the other five, right between two meetings.',
    watch:'The line whips into a spiral and back before the last trail has faded.',
    tries:[speed(1/4,'Play it at a quarter speed','The dance becomes slow weaving, and you can hear how it is made.'),
      voices(3,'Keep only three voices','A small, clear figure that turns over and over.'),
      put('Instrument',{sound:'Felt Piano'},'Soften the hammers','Felt piano in place of wood: the same fire, seen from further away.')]},
  'Deep Space':{
    reason:'Ten pure tones at almost the same speed, spread far apart in pitch, lined up only once every {meet}.',
    why:'Space here means room between notes, in pitch and in time. Two low voices hold E and B, an open sound with nothing between them. Eight more rise well above them, and a pure tone has no overtones to fill the gaps.',
    listen:'The ten begin as a slow roll. The roll opens until it fills the whole turn, then closes again.',
    watch:'The line of dots fans out so slowly that you only notice it has moved.',
    tries:[speed(4,'Pass time four times faster','The fan opens and closes while you watch.'),
      put('Instrument',{sound:'Singing Bowl'},'Swap pure tones for bowls','Overtones fill the space between the notes.'),
      put('Reverb',{space:15},'Take away the echo','The same ten notes in a small, still room.')]},
  'Prism':{
    reason:'One beam split into six colours: a scale of equal steps, where no note is home.',
    why:'The whole tone scale divides the octave into six equal steps, so nothing leans toward a home note and the harmony hangs like light through glass. The voices take every other step, a chord that looks the same from any side, over three octaves.',
    listen:'The runs climb without arriving anywhere. Ten voices meet every {meet}, and even the meeting sounds like a question.',
    watch:'Bright links join voices as they pass, on orbits squeezed into ellipses.',
    tries:[put('Scale',{scale:'Major'},'Give it a home','In major the same runs suddenly have somewhere to go.'),
      put('Links',{links:0},'Put out the links','Only the ten voices, without the web between them.'),
      put('View',{view:'Ripples'},'See it as ripples','Each note opens a ring, as light does on water.')]},
  'Still Water':{
    reason:'The way in: eight soft notes turn from two to nine times in {meet}, slow enough to follow any one of them.',
    why:'To see how Resonance works, begin here. These are the smallest counts that make a rich pattern, and the chord changes only when everyone is home. In about a minute you hear the whole idea: together, apart, together.',
    listen:'Pick one note and count it. The lowest sounds nine times a cycle and the highest two. At halfway, four of them meet by themselves.',
    watch:'Eight rings, low notes inside. Every voice plays as it passes the top.',
    tries:[voices(4,'Keep only four voices','Two, three, four and five turns: the smallest counts, easy to follow all at once.'),
      turned([2,3,4,6,8,12],'Use only numbers that share factors','Six voices now, and they meet often along the way.'),
      put('Change chord',{chordSpan:.25},'Change chord four times as often','The harmony stops waiting for the voices, and the meeting matters less.')]},
  'Five · Seven · Eleven':{
    reason:'Numbers that share nothing: five, seven, eleven and the next five primes. No two voices meet before all {voices} do.',
    why:'Numbers with a common factor meet early: two and four meet halfway. Primes never do. The voices turn 5, 7, 11, 13, 17, 19, 23 and 29 times, so every strike between meetings stands alone, and the meeting stands out.',
    listen:'Near misses: two notes almost together, then not. Nothing lands together until {meet} have passed.',
    watch:'Two dots approach the top as if to touch it at once, and one always gets there first.',
    tries:[turned([4,6,12],'Give them a common factor','Three voices on four, six and twelve turns: now they all meet twice as often, and pairs meet between.'),
      speed(2,'Play it twice as fast','The near misses come closer together and start to swing.'),
      voices(3,'Keep five, seven and eleven','Only the three numbers in the name: slow, bare and easy to count.')]},
  'Three against Two':{
    reason:'The seed of everything here: one voice turns three times while the other turns twice.',
    why:'This is the simplest polyrhythm there is. Spread over {meet} you can hear its shape as a melody, not a beat. The same ratio sped up until it is pitch makes a perfect fifth, and that is the interval these two notes play.',
    listen:'Together, low, high, low, together. That is the whole piece, and the chord changes each time it comes round.',
    watch:'The two dots leave the top together and are opposite each other just as the slower one is half way round.',
    tries:[turned([4,3],'Make it four against three','One more turn each, and the shape is harder to hold in your head.'),
      speed(16,'Play it sixteen times faster','The melody turns back into a drum pattern.'),
      turned([3,2,4],'Add a third voice','A new voice joins with four turns of its own.')]},
  'Tidal Loom':{
    reason:'A loom the size of a tide: twenty-four strings swing side to side, each a turn faster than its neighbour, and weave waves across the stage.',
    why:'Give neighbours turns that differ by one and their motion adds up to a travelling wave. The lowest strings carry the bass and the others sit in layers above it, so a wave you see is also a wave of pitch.',
    listen:'A long climb at each meeting, then shorter and shorter waves. The bass moves every {chord}.',
    watch:'At the start all the strings lean together. Then the lean runs along them, folds, and by {meet} is one lean again.',
    tries:[speed(4,'Bring the tide in faster','Four times the speed, and the waves are plain to see.'),
      put('Chains',{chains:true},'Draw the thread','A thin line joins the strings of each layer, so every wave has an outline.'),
      voices(8,'Keep eight strings','Fewer threads, and each one can be followed.')]},
  'Quiet Symmetry':{
    reason:'Balance, taken slowly: thirty voices draw mirrored curves and need {meet} to line up, just as the eight chords come round.',
    why:'Everything here comes in balanced pairs. The curves mirror themselves, the cycle holds the whole chord sequence exactly once, and the voices cross in the same order backwards after halfway.',
    listen:'A long opening, a middle where the notes are spread evenly, and a closing that retraces the way out. Each chord change breathes in and fades.',
    watch:'Wait for halfway: the figure gathers into a clear shape, then unwinds as it came.',
    tries:[speed(8,'See the whole balance quickly','Ten minutes in little more than one.'),
      put('View',{view:'Orbits'},'Lay it out in circles','The same thirty voices on plain rings.'),
      put('Unfold',{unfold:{shape:'Grow and settle',cycles:1}},'Let it grow and settle','It begins with a few low voices and returns to them, a balance you can hear.')]},
  'First Rain':{
    reason:'The first drops after a dry day: sixteen threads let go of their notes one by one, over a deep bowed bass.',
    why:'On Cascade notes fall. Here each voice plays at points of the drawing itself, so you hear a drop as you see it land. A short cycle of {meet} keeps the shower light, and the chord changes twice in it.',
    listen:'A quick run down the threads at each meeting, then separate drops. The chord changes on a soft swell.',
    watch:'Follow one thread. Its drop falls at its own steady pace, whatever the others do.',
    tries:[put('Reverb',{space:20},'Shelter from it','Less reverb: rain on a window, not across a valley.'),
      put('Instrument',{sound:'Glass Bell'},'Make the drops glass','Clear bells on the voices that follow the scene’s instrument.'),
      speed(1/2,'Let it drizzle','Half the speed, twice the space.')]},
  'Crossing Light':{
    reason:'Eighteen strings and a line of light: each string sings as it crosses the line, over the deep voice of a pipe organ.',
    why:'Here the place where a string plays moves too. It goes up and down the strings twice in a cycle, so the crossings keep changing place and the pattern never quite repeats itself until all are home, every {meet}.',
    listen:'Listen for the order: a run that climbs, then one that seems to turn round as the line overtakes the strings.',
    watch:'The marks slide along the strings. A string plays where they meet, not at one fixed spot.',
    tries:[put('Point motion',{sweep:0},'Hold the line still','Only the strings move, and the rhythm becomes regular.'),
      put('Point motion',{sweep:6},'Move the line faster','More crossings, and more changes of direction.'),
      put('Bass instrument',{bassSound:'Bowed bass'},'Change the organ for a bow','A softer, darker floor.')]},
  'Low Tide':{
    reason:'The sea breathing out: ten pendulums swing over one chord, and the harmony moves only when they are all home.',
    why:'Each pendulum plays at the middle and at the edge of its swing, as a wave sounds on its way in and on its way out. Each pendulum has a note of its own, over a deep bowed bass. One chord lasts {chord}, and all eight chords take {loop}.',
    listen:'A wave runs up at each return, breaks into smaller ones, and draws back together. Then the bass moves.',
    watch:'The pendulums start in a line. The line bends into a wave, breaks, and is a line again.',
    tries:[put('Bass root',{bass:0},'Take away the deep water','Without the bowed bass the pendulums float.'),
      put('View',{view:'Strings'},'Turn the pendulums into strings','The same wave, seen from the side.'),
      speed(2,'Turn the tide sooner','Twice the speed, and the wave shape is easier to catch.')]},
  'Long Arc':{
    reason:'One hour, one arc: thirty voices open from a single point and all come together only once, at the very end.',
    why:'What does one slow gesture feel like when it lasts an hour? The voices enter one after another, like a hand opening: quickly at first, then further and further apart, until all thirty are in. After that each keeps its own pace, 4 to 33 turns in the hour, and nothing is in a hurry.',
    listen:'A slow opening run, then soft clusters with room between them, and a bass that walks through eight chords, {chord} each. A deep note marks every change and leaves room again. The chords go round eight times in the hour.',
    watch:'The voices begin on small curves and spread to their full paths. Look away for five minutes and the figure is a different one.',
    tries:[speed(32,'Hear the hour in two minutes','The slow clusters turn into waves, and you can see the arc.'),
      put('Duration in seconds',{seconds:600},'Make it ten minutes long','The same arc, six times shorter.'),
      put('View',{view:'Orbits'},'See it on plain rings','Thirty circles, and the voices strung out along them like beads.')]},
  Sixfold:{
    reason:'One phrase, six ways at once: the same eight notes run round six turning octagons, each at a slightly different pace.',
    why:'Most scenes give every voice its own speed. This one repeats a group: a broken chord of eight notes, copied six times and turned a little each time. The first groups run slightly ahead of the last, so the copies slide over each other like patterned glass.',
    listen:'One phrase at a time, then echoes of it, close and then closer. A lap takes {meet}, and the last note of the last group brings the next chord on a soft swell.',
    watch:'Each octagon keeps its shape while the notes on it stretch and bunch. The straight line is where they play.',
    tries:[pattern('Group drift',{drift:0},'Keep the groups in step','The copies follow each other exactly, evenly spaced.'),
      pattern('Path',{path:'Petals'},'Change the octagon for petals','The same notes and timing on a flower.'),
      pattern('Note order',{order:'Ascending'},'Make the phrase climb','A plain rising run in place of the broken chord.')]},
  'Many Voices, One Breath':{
    reason:'A portrait of one voice made from many: six arms carry the same idea round a slow breath, and fold back into a star.',
    why:'It begins as one thought, a six-pointed star struck as a chord rolled round the circle. Then each arm opens into its own wave, so one idea is heard from six sides. The breath at the centre comes every ten seconds, and every ninth one brings a new chord. After {meet} the arms fold back into the star.',
    listen:'Every note travels round the six arms in turn. Under them the breath, nine to a chord, and above them ten quiet bells like starlight.',
    watch:'The arms bend and come apart, but the figure keeps its six sides the whole way.',
    tries:[voices(8,'Hear one arm alone','The breath and a single arm of six: the idea before it is shared.'),
      put('Copies share rings',{shareRings:undefined},'Give every voice its own ring','The six arms spread out over the stage and stop matching.'),
      speed(4,'Breathe faster','Four times the speed: you see the star open and close.')]},
  'Between the Words':{
    reason:'A conversation between numbers: twelve rings turn at their own pace, and a piano sings only when two or more agree.',
    why:'An AI wrote this as its answer to the question: what would represent you? Nothing plays because it is time to. A note is spoken only where rings line up, chosen from what the harmony allows and what was just said. Three quieter voices repeat it later, like other conversations in other rooms.',
    listen:'Each phrase lasts {chord}, and its rhythm is the same backwards. At full agreement the chord changes. After eight phrases a bowl sounds, there is a held silence, and a new conversation begins.',
    watch:'The rings at the centre are the listening. Every note adds a seed to the flower round them, and threads reach back to what it answers.',
    tries:[talk('Agreement',{agree:3},'Ask for more agreement','Three rings must line up before the voice speaks, so it says less.'),
      talk('Canons',{canons:0},'Quiet the other rooms','One voice alone, without its echoes.'),
      talk('Ring turns',{rings:[2,3,5,7,11,13,17,19,23]},'Turn the rings by primes','Numbers that share nothing rarely agree. Long silences.')]},
  'Pendulum Garden':{
    reason:'Four pens on swinging pendulums draw one line each, and ring a bell whenever they cross the middle of the page.',
    why:'A harmonograph is a table of pendulums that draws by itself. Each pen here swings to a musical ratio, a fifth or a fourth, so the picture and the rhythm are the same thing. The swing dies away, the notes soften with it, and every {meet} a new drawing starts on a new chord.',
    listen:'Each pen has a low bell and a high one. In a fifth you hear two of one against three of the other, loud at first and then fading.',
    watch:'The lines shrink toward the centre as the swing is spent. Each drawing turns a little as it goes, so no line covers another.',
    tries:[pens('Pens',{pens:1},'Watch one pen','A single line and its two bells: the clearest way to see how it works.'),
      pens('Ratios',{ratios:'Octaves'},'Swing in octaves','One against two, the simplest figure.'),
      pens('Symmetry',{symmetry:6},'Fold the paper','Six copies of the drawing, like a snowflake.')]},
  'Singing Sand':{
    reason:'Sand on a ringing metal plate gathers where the plate is still, so every note draws its own figure.',
    why:'Bow a plate dusted with sand and the sand shows you the sound. Here each voice is a wheel at the plate’s edge. When it touches, the plate rings in that voice’s pattern: simple for low notes, intricate for high ones. Fifteen voices turn 13 to 27 times in {meet}, so mostly one voice leads and the sand has time to follow.',
    listen:'A climb of fifteen notes after each meeting: vibraphone, then harp, then bells. The deepest voice strikes every {chord} and brings the chord with it, on a deep swell.',
    watch:'The sand flows from one figure to the next. When voices meet, their figures add up into one rich pattern, always mirrored across both diagonals.',
    tries:[voices(4,'Keep two wheels and the bass','Far fewer figures, and each stays long enough to study.'),
      put('Speed',{slowdown:2},'Slow it to half speed','The sand settles fully before the next note.'),
      put('Release',{release:900},'Shorten the ring','The plate goes quiet sooner, and each figure lets go of its sand.')]},
  Sunflower:{
    reason:'A flower that grows by counting: each voice drops seeds a golden angle apart, and the head is whole when all {voices} meet.',
    why:'A sunflower packs its seeds by one rule, and the spirals you see in it nearly always count Fibonacci numbers. So eight voices turn 3, 5, 8, 13, 21, 34, 55 and 89 times in {meet}. Four more turn 11, 18, 29 and 47 times, the counts a few real sunflowers show instead. Neighbours never keep time with each other, yet every count is whole, so they still all meet.',
    listen:'A harp in the middle, bells round it and a celesta at the rim, mostly one note at a time. At halfway three of them strike together.',
    watch:'Light runs along a spiral with each note. By the end the head is full. It blooms, breathes out, and a new one begins.',
    tries:[put('Seed spirals',{seedSpirals:undefined},'Still the light','Only the seeds, without the light along the spirals.'),
      speed(4,'Grow it four times faster','A whole flower in a minute.'),
      voices(5,'Keep the inner flower','Without the bells and the celesta the head stays small and slow.')]},
  'Rose Window':{
    reason:'Nine turning arms, each fixed to the tip of the last, draw a six-sided rose window once every {meet}.',
    why:'Any closed curve can be drawn by circles riding on circles. The trick is in the numbers: the arms turn 1, 7, 11, 13, 17, 19, 23, 25 and 29 times, alternating direction, chosen so that the figure looks the same after every sixth of a turn. The picture is finished exactly as the voices meet.',
    listen:'A slow bass, harp in the middle, then bells, and a celesta at the tips. The chord changes only when the window is complete.',
    watch:'The whole window waits faintly, and the pen traces it in gold, one side after another. Every arm points straight up as the last line is drawn.',
    tries:[put('Arm spin',{armSpin:undefined},'Turn every arm the same way','The six sides are gone: the direction of the arms was holding them.'),
      put('Arm lengths',{armLengths:'Golden'},'Change the arm lengths','The same symmetry, with bolder petals.'),
      put('Speed',{slowdown:4},'Draw it slowly','A quarter of the speed, to follow the pen round.')]},
  Mandala:{
    reason:'Twelve arms draw one long line for {meet}. It traces an eight-sided mandala, and closes it only at the very end.',
    why:'This is the patient sister of Rose Window. More arms and higher counts give a finer line, and golden proportions make each arm a little over half the one before. Seven chords go by while it is drawn, and the last one leads home as the line closes.',
    listen:'Vibraphone inside, singing bowls further out and a celesta at the tips, one long note after another. The lowest voice sounds just once, at the meeting.',
    watch:'The whole figure waits faintly from the start. Pick any corner and wait: the same corner will be drawn seven more times.',
    tries:[speed(4,'Draw it four times faster','See the eight sides arrive.'),
      put('Trail',{trail:10},'Let the ink fade','Only the newest part of the line stays bright.'),
      put('Arm lengths',{armLengths:undefined},'Even out the arms','Longer outer arms give a denser, spikier figure.')]},
  'Venus Rose':{
    reason:'Eight years of the real sky in {meet}: Venus circles the Sun 13 times while Earth circles 8, and the line between them draws a five-petal rose.',
    why:'This one is astronomy more than invention. The two planets keep that ratio almost exactly, and the difference of thirteen and eight is why the rose has five petals. The bass strikes each time Venus passes between us and the Sun, five times in all, and brings a new chord each time.',
    listen:'Mercury is a celesta, 33 turns, and Venus and Earth are the two singing bowls at the top. The other nine voices are not planets. Their turns are chosen so that each of them draws five petals too, and together they climb from low to high.',
    watch:'Lines join Earth to every other voice and are left hanging in the air, a rose inside a rose. Give it a full {meet} and all of them close.',
    tries:[put('Weave',{orrery:{weave:'All pairs'}},'Weave every pair','Every voice is joined to every other, a much finer lace.'),
      speed(8,'Run the years faster','A year in under four seconds: the rose draws itself.'),
      turned([5,10,63,58,53,48,43,38,33,28,23,18,12,8],'Move Venus a little','Twelve turns in place of thirteen. Its line to Earth falls into three against two, out of step with the petals round it.')]},
  'Resonant Chain':{
    reason:'Seven planets of a distant star keep simple musical ratios with their neighbours, and so do these ten voices.',
    why:'The planets of TRAPPIST-1 hold each other in a chain of near-perfect ratios: 8 to 5, 5 to 3, 3 to 2, 3 to 2, 4 to 3 and 3 to 2. Made exact, they become 24, 15, 9, 6, 4, 3 and 2 turns. Three more voices, on 36, 60 and 96, begin the same chain again further in, and all of it meets every {meet}.',
    listen:'Each planet against the next is a rhythm you know: three against two, four against three. The fastest and nearest plays lowest, on vibraphone, then harp, then bells.',
    watch:'Lines join neighbours only, so you see a chain and not a tangle. Each link weaves its own small star.',
    tries:[put('Weave',{orrery:{weave:'All pairs'}},'Join them all','Every planet to every other: far richer, far less clear.'),
      voices(5,'Keep the three inner voices','Fewer links, and each rhythm stands out.'),
      speed(4,'Speed up the orbits','The ratios become a groove.')]},
  Silk:{
    reason:'Fine rings laid over fine rings make huge slow petals that neither has: the shimmer of watered silk.',
    why:'Thirteen voices turn from 8 to 20 times in {meet}, and some of them, spread from low to high, each carry a set of thin circles. Where two sets overlap, a far larger shape appears, and it moves only as fast as the difference between them. That difference is two or three turns, so the petals open and close slowly.',
    listen:'Harp, vibraphone and bells over an organ that changes chord every {chord}. They begin as one long climb, slide apart, and end as one.',
    watch:'Do not follow the lines. Let your eye rest and watch the big rays fan open, then clear as the voices meet.',
    tries:[put('Grating',{moire:{grating:'Spokes'}},'Change rings for spokes','Swirls in place of rays, as in Rosette.'),
      put('Line density',{moire:{density:'Fine'}},'Use a finer thread','More rays, thinner and quicker to form.'),
      voices(4,'Overlay only two','One pair, one pattern: the plainest view of how it works.')]},
  Rosette:{
    reason:'Wheels of fine spokes turn over each other, and where they cross, swirls open and close.',
    why:'Silk’s idea with rays in place of rings. Twelve voices turn from 9 to 26 times in {meet}, and some of them carry a wheel. Those neighbours differ by three turns or five, so the swirls open and close at their own pace, and the whole figure clears only when all the voices meet.',
    listen:'One wave of twelve notes, harp first and celesta last, then the same notes sliding apart.',
    watch:'Arcs and swirls that seem to breathe. The centre is calmest, and the edge tells you first that a meeting is near.',
    tries:[put('Grating',{moire:{grating:'Rings'}},'Change spokes for rings','Straight rays now, as in Silk.'),
      put('Line density',{moire:{grating:'Spokes',density:'Coarse'}},'Open the weave','Fewer spokes: bigger, bolder swirls.'),
      speed(4,'Turn the wheels faster','The swirls visibly open and close.')]},
  'Corner to Corner':{
    reason:'Ten balls roll on ten tables, and every bounce is a note: two against three, played at ten speeds.',
    why:'A ball rolling at this angle meets one pair of cushions twice while it meets the other pair three times. So plain geometry plays the polyrhythm by itself. The balls make 1 to 10 trips each and are all back in their corners every {meet}.',
    listen:'An uneven, rocking rhythm: long, short, short, long. Find it in one ball, then hear it at other speeds around it. All ten bounce together as each new chord comes in on a deep swell.',
    watch:'A corner is two cushions at once and counts as one note. Every ball starts in a corner and must return to it.',
    tries:[voices(3,'Leave one ball on the table','The rocking rhythm alone, over the bass.'),
      figure('Slope',{slope:7},'Change the angle','Three against four and two against five. The balls need longer to come home.'),
      put('Note trigger',{trigger:undefined},'Stop listening to the cushions','Each ball plays once a turn, evenly, and the rocking is gone.')]},
  Carom:{
    reason:'Two games at once: some balls bounce three against four, others two against five, and all return together.',
    why:'The slower, wider partner of Corner to Corner. Both kinds of ball turn the same number of times on a trip, so two different cross-rhythms stay in step. Eight balls make 1 to 9 trips in {meet} over a chord from an organ every {chord}.',
    listen:'Harp on the four lower balls, then vibraphone, then celesta on the highest. Neighbours play different rhythms that end together. Each new chord wells up from below and slowly fades.',
    watch:'Steep and shallow paths side by side. Every ball leaves from a corner, and a trip is over when it is back there.',
    tries:[figure('Slope',{slope:5},'Give them all one angle','Two against three for every ball, simpler and rounder.'),
      voices(6,'Keep four balls','Two of each kind, easier to compare.'),
      speed(2,'Roll faster','Twice the speed, and it begins to dance.')]},
  Mediant:{
    reason:'Twenty-two voices share out the fractions of a circle, and each fraction is played once, by one voice.',
    why:'Voices turning 2 to 23 times would often strike together: at a half, a third, a quarter. Here only the slowest one plays, so nothing is ever doubled and the voices take turns. The chord changes on the quarters, {chord} each.',
    listen:'Three rising lines, one after another: celesta, then vibraphone, then harp and bells, slower as the fractions get simpler. After halfway it all plays in reverse.',
    watch:'Every fraction has its own circle on the rim, and simple fractions have the largest. Circles that touch are neighbours in the count.',
    tries:[figure('Voices per fraction',{share:3},'Let more voices answer','Up to three voices play where they meet, so simple fractions sound fuller.'),
      put('Note trigger',{trigger:undefined},'Let everyone play','Every voice at every fraction it reaches: the plain polyrhythm underneath.'),
      voices(6,'Keep four voices','A short count, easy to learn by ear.')]},
  Evensong:{
    reason:'Eight bells ring every order their old rule allows, 112 rows and none twice, until they come round.',
    why:'English bell ringers cannot play tunes, because a heavy bell can only move one place at a time. So they ring changes: neighbours swap, row after row. This is a method called Plain Bob. It takes {meet} here, and no order is heard twice.',
    listen:'The first row climbs, one to eight. Follow the singing bowl: it walks from the front of the row to the back and home again. Each time it leads, the chord changes on a deep swell.',
    watch:'The eight paths braid round a ring. Where two cross, two bells have changed places, and the braid closes when the bells come round.',
    tries:[figure('Method',{method:1},'Ring the simpler rule','Plain hunt: every bell only walks out and back, and they come round after sixteen rows.'),
      speed(2,'Ring at twice the pace','Closer to the speed of a real tower.'),
      voices(5,'Ring three bells','Six orders in all, then home.')],facts:[16]},
  Daybreak:{
    reason:'A sunrise: piano and harp over a deep bass, then glass, then the highest bells, until all {voices} voices shine and fade again. {journey} in all.',
    why:'Light does not arrive all at once. Four groups of four all turn in the same proportion, 5 to 4 to 3 to 2, and differ only in speed: the piano is the fastest and the celesta the slowest. So every group fits the ones before it exactly. The first two are there from the start, and each of the others arrives with a new chord.',
    listen:'Felt piano and harp first. The glass joins after {chord}, the celesta one chord later. They leave one group at a time, and it ends as softly as it began.',
    watch:'The lines between the voices thicken with the sound and thin out again. Voices still waiting are drawn faint.',
    tries:[put('Unfold',{unfold:undefined},'Let the sun be up already','All {voices} voices from the first note.'),
      put('Unfold',{unfold:{shape:'One by one',cycles:4}},'Bring them in one at a time','A slower dawn, voice by voice.'),
      speed(2,'Rise twice as fast','The whole arc in half the time.')]},
  'Three Choirs':{
    reason:'Sixty harp notes begin as one great chord, slowly become three choirs, and are one again after {meet}.',
    why:'A choir singing one line is larger than any single voice, because small differences spread the sound. Here every note has two more on top of it. One copy runs a little ahead and one a little behind, by whole laps, so they part slowly and still come back exactly.',
    listen:'At first each strike is three harps as one. The low notes part soonest, then the high ones follow, until each phrase is answered twice. Every new chord arrives on a soft swell.',
    watch:'Single dots split into threes from the inside out. The chord opens into a long climbing wave, then folds up again.',
    tries:[pattern('Copies part',{parting:{lead:'Evenly',by:1,laps:12}},'Part every note alike','Low notes no longer lead. All three choirs open at the same slow pace.'),
      pattern('Copies',{copies:2},'Send one choir home','Two choirs: one keeps the time and one runs ahead of it.'),
      speed(4,'Play it four times faster','See the whole parting and reunion in a quarter of the time.')]},
  'Cloister':{
    reason:'Twenty notes walk round a square court at one pace, three abreast. The three slowly part, and meet again after {meet}.',
    why:'Three Choirs lets every note go its own way. This one keeps them all in step, so the climb never breaks and the only thing that changes is the distance between the copies. It shows Copies part at its plainest.',
    listen:'One felt piano climbing evenly. After a few laps each step has an echo before it and another after it. They move further off, then close in again. Each new chord comes with a soft swell.',
    watch:'Each walker becomes three on its own square. Four laps in they stand a third of the way round from each other. At halfway two of them pass, on the far side from the first.',
    tries:[pattern('Copies part',{parting:{lead:'High notes first',by:3,laps:12}},'Let the high notes part first','The top of the climb opens before the bottom, and the walkers fall out of step.'),
      pattern('Path',{path:'Circle'},'Round off the court','The same walk on a circle.'),
      put('Chord swell',{chordSwell:'Deep'},'Deepen the chord changes','A fuller low note under each new chord.')]},
  'Fountain':{
    reason:'Notes spill from the middle and fall outward. One fall becomes four, then gathers into one again after {meet}.',
    why:'Most scenes here put low notes inside and climb. Water falls, so this one turns that round: the highest notes are in the middle and each phrase runs down and out. Four celestas share every note, and part by one lap at a time.',
    listen:'A bright run downward, then a rest before the next. Later the rests fill with the other copies, until the water never stops. The chord changes every {chord}, with a soft swell under it.',
    watch:'After four laps the copies stand a quarter of the circle apart, and the picture looks the same from four sides.',
    tries:[pattern('Copies',{copies:1},'Leave one jet','A single fall and its silence, the pattern everything else is made of.'),
      put('Pitch layout',{pitchLayout:'Low inside'},'Turn the pitch the usual way round','The same notes at the same moments, now running inward.'),
      put('Instrument',{sound:'Harp'},'Change bells for strings','A rounder, darker water.')]},
  'Ground in G Minor':{
    reason:'Eight piano chords go round unchanged while voices join one by one and leave again: variety over something constant.',
    why:'Composers of Handel’s day would repeat a bass line, a ground, and invent above it. The chords here follow his Passacaglia in G minor. One round takes {meet}. Because the bass never surprises you, each small change above it can be heard.',
    listen:'The first round is the piano alone. One voice joins, then two, then three, and they leave the same way. Each always lands on a note of the chord. The pedal lets every chord ring until the next.',
    watch:'Each note comes down as a light onto a night lake. The hills behind are the bars played so far, and the sky changes colour with the harmony.',
    tries:[piece('Variation voices',{voices:0},'Hear the ground alone','Just the piano and its eight chords.'),
      piece('Pedal',{pedal:'Off'},'Lift the pedal','Each note stops when its key would. The chords come apart, and you hear what the pedal was doing.'),
      piece('Piece view',{view:'Ground clock'},'See the bass as a clock','The hand steps from chord to chord round the circle of fifths.')]},
  'Broken Chords in C':{
    reason:'The first eight bars of Bach’s Prelude in C become a cradle that rocks under two slow, high voices.',
    why:'The prelude has no tune of its own, only chords opened one note at a time, so it leaves room above. Here its opening goes round every {meet} and two voices sing long notes in that room.',
    listen:'The rolling piano is the harmony. The long notes above are improvised from the same chords, so they always agree. The first time round there are none, then one voice, then both.',
    watch:'The piano’s lights fall close together in the middle of the lake. The voices come down on the right, one at a time.',
    tries:[piece('Variation voices',{voices:1},'Keep one singer','A single line over the rolling chords.'),
      piece('Variation register',{low:55,high:79},'Lower the voices','They come down among the piano’s own notes.'),
      piece('Piece view',{view:'Seeds'},'Plant the notes','Each note drops a seed on a sunflower.')]},
  'Prelude in C':{
    reason:'One broken chord figure that never changes, so the harmony alone tells the story. The opening of Bach’s Prelude in C, slowed down.',
    why:'These are the first nineteen bars, up to where the music first comes home, in Bach’s own notes at {bpm} beats a minute. With no tune to follow, each new chord is an event. It takes {meet}, then begins again.',
    listen:'The pedal lets each bar ring as one chord and lifts just after the next begins. The playing leans a little on the chords with sevenths, the ones that want to move on, and eases at the end of each phrase.',
    watch:'The same pattern of lights comes down on the lake in every bar, so what changes is the harmony. The sky shifts with it.',
    tries:[piece('Phrasing',{phrasing:undefined},'Play it in strict time','Every note even and equally loud. The harmony has to do all the work.'),
      piece('Piece path',{path:undefined,voices:3},'Let voices join in','From the second time round, variations sing over the piece from its own chords.'),
      piece('Piece view',{view:'Score wheel'},'Put it on a wheel','Each bar is one turn, and the shape shifts by a note at a time.')]}
}
