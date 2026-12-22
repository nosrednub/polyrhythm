import {chordAt,chordMode,scales,ladderTones,roughLimits,lowIntervalLimits,type Score,type Layer} from './score.ts'
import {phraseDefault,talkClock,talkAt,talkHash,talkSeed,canonVoices,talkPartDefaults,talkVoice,talkTicks,talkRoot,talkBed,talkBowl,type TalkClock,type ConversationPart} from './iris.ts'

// The voice of a Conversation scene (iris.ts): which note each agreement
// sings, the canons that echo it, and every other strike of the scene (ticks,
// the bass root, the bed and the bowl), all computed per conversation from the
// beat alone, so a seek hears exactly what playback does.
export interface TalkNote {
  i:number;k:number;beat:number;midi:number;velocity:number;gate:number
  // Voice notes: the agreeing rings, and the cloud the note was drawn from
  // (candidate pitches and their integer weights after Temperature).
  rings?:number[];count?:number;cands?:number[];weights?:number[];index?:number;chord?:number
}
export interface TalkConversation {n:number;seed:number;clock:TalkClock;voice:TalkNote[];canons:TalkNote[][];events:TalkNote[]}

export function phraseBeatsOf(s:Score){return (s.conversation?.phrase??phraseDefault)*s.bpm/60}
// Where the voice falls silent in the conversation at beat b: its release.
export function talkReleaseAt(s:Score,b:number){const k=talkClockOf(s),n=Math.max(0,Math.floor(b/k.T+1e-12));return n*k.T+k.S*k.P}
export function talkClockOf(s:Score){return talkClock(s.conversation!,phraseBeatsOf(s),s.bpm)}
// Chords: one per phrase, the last phrase's chord held through the release.
// Conversation n, phrase q is chord n·S + q of the progression.
export function talkChordWindow(s:Score,b:number){
  const k=talkClockOf(s),{n,q}=talkAt(k,Math.max(0,b)),last=Math.min(q,k.S-1)
  const start=n*k.T+last*k.P,end=last<k.S-1?start+k.P:(n+1)*k.T
  const index=n*k.S+last
  return {index,start,end,position:index+Math.max(0,b-start)/(end-start)}
}
export function talkPart(s:Score,i:number):Required<ConversationPart>{
  const c=s.conversation!,own=c.parts?.[i]
  return {...talkPartDefaults[i]??talkPartDefaults[0],...own}
}
export function talkAudible(s:Score,i:number){
  const c=s.conversation!,p=talkPart(s,i)
  if(i>=1&&i<=4&&i>c.canons)return false
  return !p.muted&&p.volume>0&&(c.soloPart===undefined||c.soloPart===i)
}
// The part as a voice layer for the Mixer (audio.ts strikePlan): its sound,
// level, pan and mute (a solo mutes the others). Ticks without an instrument are
// a Drum strike: a soft woody tock swept down to about F4.
export function talkLayer(s:Score,i:number):Layer{
  const c=s.conversation!,p=talkPart(s,i),tock=i===talkTicks&&p.sound==='Inherit'
  return {degree:tock?36:0,volume:p.volume,pan:p.pan,phase:0,sound:p.sound,
    muted:p.muted||c.soloPart!==undefined&&c.soloPart!==i,...tock?{role:'Drum' as const}:{}}
}
// Ticks are a soft unpitched tock (a Drum strike) unless the part has an instrument.
export function pitchedTicks(s:Score){return talkPart(s,talkTicks).sound!=='Inherit'}

const pcOf=(m:number)=>((m%12)+12)%12
// The clean pool of the chord sounding at beat b: chord tones and the scale's
// tensions a whole step clear of them, with nothing that rubs the bed (the
// project's clean ladder, score.ts ladderTones).
// With Scale follows chord (a Harmony walk sets it) a custom chord brings its
// own scale, as the voice ladder's does (score.ts ladderPitch).
const talkPools=new Map<string,{pool:number[];tones:Set<number>;bed:number[];root:number;fifth:number;scale:Set<number>}>()
export function chordPool(s:Score,b:number){
  const chord=chordAt(s,b),scale=scales[s.scale]
  const root=chord.custom?.root??s.root+scale[chord.degree%scale.length]
  const scalePcs=s.scaleFollowsChord&&chord.custom?chordMode(chord.custom).map(x=>(chord.custom!.root+x)%12):scale.map(x=>(s.root+x)%12)
  const key=[chord.bass,...chord.pad].join(' ')+'|'+root+'|'+scalePcs.join(' ')
  let hit=talkPools.get(key)
  if(!hit){
    const bed=[chord.bass,...chord.pad]
    const pool=ladderTones(chord.pad.map(p=>p%12),chord.bass,root,scalePcs,bed)
    const tones=new Set([...chord.pad.map(pcOf),pcOf(chord.bass)])
    const fifth=[7,6,8].map(x=>pcOf(root+x)).find(p=>tones.has(p))??pcOf(root+7)
    hit={pool,tones,bed,root:pcOf(root),fifth,scale:new Set(scalePcs.map(pcOf))}
    if(talkPools.size>256)talkPools.clear()
    talkPools.set(key,hit)
  }
  return {chord,...hit}
}
// Integer weights after Temperature: low sharpens toward the likeliest note,
// high flattens the choice. Quantised to whole numbers so the draw is the
// same on every engine.
function tempered(w:number[],temperature:number){
  const tau=.1+1.9*Math.max(0,Math.min(100,temperature))/100,top=Math.max(...w)
  return w.map(x=>x>0?Math.max(1,Math.round(1000*(x/top)**(1/tau))):0)
}
function draw(weights:number[],h:number){
  const total=weights.reduce((a,b)=>a+b,0)
  let r=Math.floor(h/4294967296*total)
  for(let j=0;j<weights.length;j++){if(r<weights[j])return j;r-=weights[j]}
  return weights.length-1
}
// The weights of each candidate, by voice-leading rules: steps are favoured,
// a leap after a leap is avoided (a step back the other way is welcome), a
// tension resolves by step to a chord tone, strong agreements land on chord
// tones, a full agreement on the root or fifth, and the line keeps to its register.
export function voiceWeights(cands:number[],o:{prev?:number;prevStep:number;prev2?:number;tension:boolean;strength:number;full:boolean;
  tones:Set<number>;root:number;fifth:number;low:number;high:number}){
  const centre=(o.low+o.high)/2,span=Math.max(3,(o.high-o.low)/2)
  return cands.map(m=>{
    const tone=o.tones.has(pcOf(m))
    if(o.full&&!tone)return 0
    let w=1
    if(o.prev!==undefined){
      const d=m-o.prev,a=Math.abs(d)
      w=a===0?.16:a<=2?1:a<=4?.62:a===5?.34:a<=7?.2:.05
      if(Math.abs(o.prevStep)>=5){
        if(a>=5)w*=.15
        else if(a&&a<=2&&Math.sign(d)!==Math.sign(o.prevStep))w*=1.7
      }
      if(o.tension)w*=tone&&a<=2?2.2:.5
      if(o.prev2!==undefined&&m===o.prev2&&a)w*=.75
    }else{
      const x=(m-centre)/span
      w=1/(1+4*x*x)
    }
    w*=tone?1+.6*o.strength:Math.max(.15,1-.85*o.strength)
    if(o.full)w*=pcOf(m)===o.root?2:pcOf(m)===o.fifth?1.4:1
    const x=(m-centre)/span
    return w/(1+1.5*x**4)
  })
}
// Conversations are rebuilt from the beat alone (a few ms each), so only a few are kept:
// least recently used first out. Playback reads the one sounding, the one before (its
// release and late canons) and the one after (look-ahead); a seek adds one. Before this cap a
// long session kept every conversation it had played, about 200 KB each. The shared memo
// holds more: shape layers get a new score object on every call (art.ts artClock), so two
// Conversation layers share it.
export const talkCacheLimit=4,talkMemoLimit=12
const talkMemo=new Map<string,TalkConversation>()
const talkScoreMemo=new WeakMap<Score,Map<number,TalkConversation>>()
export const talkCacheStats={builds:0}
// Insert or refresh key as the newest entry, dropping the oldest past the limit.
function talkKeep<K,V>(map:Map<K,V>,key:K,value:V,limit=talkCacheLimit){
  map.delete(key)
  map.set(key,value)
  while(map.size>limit)map.delete(map.keys().next().value as K)
}
// Entries held now: the shared memo, and the per-score map of one score.
export function talkCacheSize(s?:Score){return {memo:talkMemo.size,score:s?talkScoreMemo.get(s)?.size??0:0}}
function talkKey(s:Score){
  const c=s.conversation!
  return JSON.stringify([c.phrase,c.rings,c.agree,c.window,c.context,c.temperature,c.low,c.high,c.seed,pitchedTicks(s),
    s.root,s.scale,s.bpm,phraseBeatsOf(s),s.progression,s.voicings,s.bassOctave,s.bassOffset,!!s.scaleFollowsChord])
}
// Everything conversation n plays, in time order. Canon j is checked against
// the voice, the root, the bed, the bowl, pitched ticks and canons before it,
// so its notes never depend on later canons, on mutes or on how many canons play.
export function talkConversation(s:Score,n:number):TalkConversation{
  let own=talkScoreMemo.get(s)
  const mine=own?.get(n)
  if(mine){
    // Most recent last, so a long session drops the conversations it has left behind.
    if(own!.size>1){own!.delete(n);own!.set(n,mine)}
    return mine
  }
  const key=talkKey(s)+'|'+n
  let hit=talkMemo.get(key)
  if(!hit){
    hit=buildConversation(s,n)
    talkCacheStats.builds++
  }
  talkKeep(talkMemo,key,hit,talkMemoLimit)
  if(!own)talkScoreMemo.set(s,own=new Map())
  talkKeep(own,n,hit)
  return hit
}
function buildConversation(s:Score,n:number):TalkConversation{
  const c=s.conversation!,clock=talkClockOf(s),{P,S,T,N,M,phrase}=clock,L=phrase.L
  const seed=talkSeed(c,n),rings=c.rings.length,base=n*T
  const events:TalkNote[]=[],voice:TalkNote[]=[]
  // Phrase starts: the bass root (bass-led), the bed, the rebirth bowl.
  for(let q=0;q<S;q++){
    const b=base+q*P,{chord,pool,tones,root}=chordPool(s,b+1e-6)
    let low=chord.bass
    while(low<36)low+=12
    while(low>=48)low-=12
    events.push({i:talkRoot,k:n*S+q,beat:b,midi:low,velocity:.8,gate:1.6})
    pool.filter(p=>p>low&&p>=48&&p<72&&tones.has(p%12)).slice(0,3).forEach((m,j)=>
      events.push({i:talkBed,k:(n*S+q)*3+j,beat:b,midi:m,velocity:.55,gate:2.4}))
    if(!q){
      const bowl=pool.filter(p=>p>=48&&p<72&&p%12===root).sort((a,x)=>Math.abs(a-60)-Math.abs(x-60))[0]??60
      events.push({i:talkBowl,k:n*2,beat:b,midi:bowl,velocity:.62,gate:2})
    }
    // Ticks: rings crossing alone, or fewer than the agreement needs.
    phrase.ticks.forEach((e,m)=>{
      const tb=base+q*P+P*e.pos/L,t=chordPool(s,tb+1e-6)
      const want=e.rings[0]%2?t.fifth:t.root
      const high=t.pool.filter(p=>p<=96&&p>=72&&p%12===want)
      events.push({i:talkTicks,k:(n*S+q)*M+m,beat:tb,midi:high[high.length-1]??84,velocity:.5+.1*(e.count-1),gate:.6,rings:e.rings,count:e.count})
    })
  }
  // The release bowl, on the last chord, as the context fills.
  {
    const b=base+S*P,{pool,root}=chordPool(s,b-1e-6)
    const bowl=pool.filter(p=>p>=48&&p<72&&p%12===root).sort((a,x)=>Math.abs(a-60)-Math.abs(x-60))[0]??60
    events.push({i:talkBowl,k:n*2+1,beat:b,midi:bowl,velocity:.7,gate:2.6})
  }
  // The voice: one note per agreement, each drawn from its cloud.
  let prev:number|undefined,prev2:number|undefined,prevStep=0,tension=false
  for(let q=0;q<S;q++)phrase.notes.forEach((e,j)=>{
    const index=q*N+j,beat=base+q*P+P*e.pos/L
    const {chord,pool,tones,root,fifth}=chordPool(s,beat+1e-6)
    let cands=pool.filter(p=>p>=c.low&&p<=c.high)
    if(!cands.length)cands=pool.slice().sort((a,x)=>Math.abs(a-(c.low+c.high)/2)-Math.abs(x-(c.low+c.high)/2)).slice(0,4).sort((a,x)=>a-x)
    if(prev!==undefined){
      const near=cands.filter(m=>Math.abs(m-prev!)<=7)
      if(near.length)cands=near
    }
    const strength=rings>1?(e.count-1)/(rings-1):1,full=e.count===rings
    let w=voiceWeights(cands,{prev,prevStep,prev2,tension,strength,full,tones,root,fifth,low:c.low,high:c.high})
    if(!w.some(x=>x>0))w=cands.map(()=>1)
    const weights=tempered(w,c.temperature)
    const pick=draw(weights,talkHash(seed,index))
    const midi=cands[pick]
    const note:TalkNote={i:talkVoice,k:n*S*N+index,beat,midi,velocity:.5+.4*Math.sqrt(strength),gate:.8+.9*strength,
      rings:e.rings,count:e.count,cands,weights,index,chord:chord.index}
    voice.push(note);events.push(note)
    if(prev!==undefined)prevStep=midi-prev
    prev2=prev;prev=midi;tension=!tones.has(pcOf(midi))
  })
  // Pitches sounding at each moment, for the canon checks.
  const at=new Map<number,number[]>(),slot=(b:number)=>Math.round(b*64)
  const sounding=(e:TalkNote)=>e.i!==talkTicks||pitchedTicks(s)
  for(const e of events)if(sounding(e)){const key=slot(e.beat);at.set(key,[...at.get(key)??[],e.midi])}
  const near=(b:number)=>[-1,0,1].flatMap(d=>at.get(slot(b)+d)??[])
  const canons=canonVoices.map((v,j)=>{
    const out:TalkNote[]=[]
    for(const src of voice){
      const beat=src.beat+v.delay
      if(beat>=base+S*P-1e-9)continue
      // The fifth and the tenth move along the scale sounding when the canon does.
      const {bed,scale}=chordPool(s,beat+1e-6)
      let m=src.midi+v.semitones
      if(v.semitones%12)for(let d=0;d<3&&!scale.has(pcOf(m));d++)m--
      if(m<40||m>96)continue
      if(bed.some(x=>Math.abs(m-x)===1||Math.abs(m-x)===13))continue
      const clash=near(beat).some(x=>{
        const gap=Math.abs(m-x),lo=Math.min(m,x)
        return gap===0||gap===1||gap===13||gap<12&&(lo<roughLimits[gap]||lo<lowIntervalLimits[gap])
      })
      if(clash)continue
      const note:TalkNote={i:1+j,k:src.k,beat,midi:m,velocity:src.velocity*.85,gate:src.gate,index:src.index}
      out.push(note)
      const key=slot(beat);at.set(key,[...at.get(key)??[],m])
    }
    return out
  })
  for(const list of canons)events.push(...list)
  events.sort((a,b)=>a.beat-b.beat||a.i-b.i||a.k-b.k)
  return {n,seed,clock,voice,canons,events}
}
// Strikes in [from, to): every audible part, from the conversations the window touches.
export function talkHits(s:Score,from:number,to:number){
  const clock=talkClockOf(s),hits:{i:number;k:number;beat:number}[]=[]
  if(!(to>from))return hits
  const audible=Array.from({length:9},(_,i)=>talkAudible(s,i))
  for(let n=Math.max(0,Math.floor(from/clock.T)-1);n*clock.T<to;n++){
    const list=talkConversation(s,n).events
    let lo=0,hi=list.length
    while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].beat<from-1e-9)lo=mid+1;else hi=mid}
    for(let x=lo;x<list.length&&list[x].beat<to-1e-9;x++){
      const e=list[x]
      if(audible[e.i])hits.push({i:e.i,k:e.k,beat:e.beat})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
// The note of strike (i, k). Read from its conversation, decoded from k, so a
// strike sounds the same wherever playback started. A probe that names no
// strike (a skipped canon, a layout check) gets the nearest sensible pitch.
export function talkNote(s:Score,i:number,k:number){
  const clock=talkClockOf(s),{S,N,M}=clock
  const per=i===talkTicks?S*Math.max(1,M):i===talkRoot?S:i===talkBed?S*3:i===talkBowl?2:S*Math.max(1,N)
  const n=Math.max(0,Math.floor(k/per)),talk=talkConversation(s,n)
  const found=talk.events.find(e=>e.i===i&&e.k===k)??(i>=1&&i<=4?talk.events.find(e=>e.i===talkVoice&&e.k===k):undefined)
  if(found)return {midi:found.midi,velocity:found.velocity,gate:found.gate,rogue:false}
  const v=talk.voice[Math.max(0,Math.min(talk.voice.length-1,k-n*per))]
  return {midi:v?.midi??Math.round((s.conversation!.low+s.conversation!.high)/2),velocity:.6,gate:1,rogue:false}
}
// What the stage needs at beat b: the conversation, where it is, and how many
// of its notes have sounded.
export function talkNow(s:Score,b:number){
  const clock=talkClockOf(s),where=talkAt(clock,b),talk=talkConversation(s,where.n)
  let said=0
  while(said<talk.voice.length&&talk.voice[said].beat<=b+1e-9)said++
  return {...where,clock,talk,said}
}
