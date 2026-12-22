import {artClock,artLayers,soloShapes,voiceSolo,type ArtLayer} from './art.ts'
import {population} from './ensemble.ts'
import {chordWindow,playbackBpm,clearMix,bassPatches,note,chordAt,chordLength,type Layer,type Score} from './score.ts'
import {crossings,retraces,cycleBeats,type Crossing} from './rhythm.ts'

const partials:Record<string,number[][]>={
  Glass:[[1,1,1],[2.01,.22,.5],[3.98,.095,.25]],
  Felt:[[1,1,1],[2,.28,.47],[3,.11,.19],[4,.04,.12]],
  Marimba:[[1,1,.5],[4,.18,.12],[7.8,.04,.06]],
  Pad:[[1,.8,1],[1.004,.5,.95],[2,.16,.9]]
}
const wave:Record<string,OscillatorType>={Triangle:'triangle',Square:'square',Saw:'sawtooth'}
class Mixer {
  ctx=new AudioContext()
  bus=this.ctx.createGain()
  notes=this.ctx.createGain()
  ambience=this.ctx.createGain()
  duck=this.ctx.createGain()
  effects=this.ctx.createGain()
  air=this.ctx.createGain()
  airSource?:AudioBufferSourceNode
  lastDuck=-Infinity
  master=this.ctx.createGain()
  wet=this.ctx.createGain()
  bass=this.ctx.createGain()
  pad=this.ctx.createGain()
  feedback=this.ctx.createGain()
  delay=this.ctx.createDelay(2)
  filter=this.ctx.createBiquadFilter()
  echo=this.ctx.createGain()
  strikes=new Map<StereoPannerNode,OscillatorNode[]>()
  voices=new Map<OscillatorNode,GainNode>()
  // Start time of every voice, and which voices form the sustained bass and pad,
  // so a live edit can keep what is already sounding instead of cutting it.
  starts=new Map<OscillatorNode,number>()
  bed=new Set<OscillatorNode>()
  output=this.ctx.createDynamicsCompressor()
  // Resonance (opt-in): soft saturation before the limiter, a bank of tuned
  // sympathetic resonators and a low bloom when many notes land together.
  // With resonance absent the shaper curve is null, which passes audio unchanged.
  warmth=this.ctx.createWaveShaper()
  resonators?:{send:GainNode;out:GainNode;lines:{delay:DelayNode;loop:GainNode;midi:number}[]}
  resonance=0
  onset={t:-1,count:0,bloomed:false}
  constructor(){
    const a=this.ctx, limiter=this.output, room=a.createConvolver()
    limiter.threshold.value=-17
    limiter.ratio.value=6
    this.bus.connect(this.master).connect(this.warmth).connect(limiter).connect(a.destination)
    this.notes.connect(this.bus)
    this.bass.connect(this.ambience)
    this.pad.connect(this.ambience)
    this.air.gain.value=0
    this.air.connect(this.ambience)
    this.ambience.connect(this.duck).connect(this.bus)
    this.effects.connect(this.master)
    this.notes.gain.value=this.ambience.gain.value=this.effects.gain.value=0
    const ir=a.createBuffer(2,a.sampleRate*7,a.sampleRate)
    let noise=4719
    for(let i=0;i<2;i++){
      const data=ir.getChannelData(i)
      for(let j=0;j<data.length;j++){
        noise=(Math.imul(noise,1664525)+1013904223)>>>0
        data[j]=(noise/2147483648-1)*(1-j/data.length)**2.4
      }
    }
    room.buffer=ir
    this.filter.type='lowpass'
    this.bus.connect(this.filter).connect(room).connect(this.wet).connect(this.effects)
    const delay=this.delay, feedback=this.feedback
    delay.delayTime.value=.375
    feedback.gain.value=.34
    this.filter.connect(delay).connect(this.echo).connect(this.effects)
    delay.connect(feedback).connect(delay)
    this.echo.connect(room)
    this.master.gain.value=0
  }
  breeze(level:number){
    const a=this.ctx
    if(level&&!this.airSource){
      const source=this.airSource=a.createBufferSource()
      const buffer=a.createBuffer(2,12*a.sampleRate,a.sampleRate)
      let seed=2187
      for(let ch=0;ch<2;ch++){
        const data=buffer.getChannelData(ch)
        let low=0,high=0
        for(let j=0;j<data.length;j++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0
          low+=.12*(seed/2147483648-1-low)
          high+=.016*(low-high)
          const u=j/data.length
          data[j]=(low-high)*(.64+.24*Math.sin(4*Math.PI*u+ch)+.12*Math.sin(6*Math.PI*u))*Math.min(1,j/500,(data.length-1-j)/500)
        }
      }
      source.buffer=buffer
      source.loop=true
      source.connect(this.air)
      source.start()
    }
    this.air.gain.setTargetAtTime(level*.002,a.currentTime,.08)
  }
  mix(s:Score,muted:boolean){
    const t=this.ctx.currentTime
    this.notes.gain.setTargetAtTime((s.notesLevel??clearMix.notesLevel)/100,t,.012)
    this.ambience.gain.setTargetAtTime((s.ambienceLevel??clearMix.ambienceLevel)/100,t,.025)
    this.effects.gain.setTargetAtTime((s.effectsLevel??clearMix.effectsLevel)/100,t,.025)
    if(s.duckDepth===0||s.notesLevel===0)this.resetDuck(t)
    const bed=s.progression?.length&&s.ensemble?.texture!=='Notes only'&&!artLayers(s).some(a=>(!a.content||!a.mute&&a.level)&&voiceSolo(a.content??s))
    this.bass.gain.setTargetAtTime(bed?(s.bass??55)/100:0,t,.08)
    this.pad.gain.setTargetAtTime(bed?(s.pad??48)/100:0,t,.08)
    this.feedback.gain.setTargetAtTime((s.feedback??34)/100,t,.1)
    this.delay.delayTime.setTargetAtTime((s.echoTime??375)/1000,t,.12)
    this.filter.frequency.setTargetAtTime(s.tone??5500,t,.06)
    this.master.gain.setTargetAtTime(muted?0:s.volume*.006,t,.018)
    this.resonate(s,t)
    this.wet.gain.setTargetAtTime(s.space*.008,t,.035)
    this.echo.gain.setTargetAtTime(s.delay*.005,t,.035)
  }
  sustain(s:Score,b:number,t:number,duration:number){
    const chord=chordAt(s,b)
    const ring=s.ensemble?.texture==='Resonate'
    if(ring){
      const age=(b-chord.start)*60/playbackBpm(s)
      if(age>.15)return
      duration=Math.min(duration,9)
    }
    // Entering a chord part-way (resume, live edit) fades in quickly rather than over the
    // chord's full crossfade, so the bed doesn't drop out for seconds.
    const late=(b-chord.start)*60/playbackBpm(s)>.2
    const fade=ring?Math.min(.06,duration/3):Math.min(late?.35:2.8,chordLength(s)*30/playbackBpm(s))
    const a=this.ctx
    function hz(midi:number){return 440*2**((midi-69)/12)}
    const tone=(freq:number,gain:number,pan:number,target:GainNode)=>{
      const osc=a.createOscillator(),env=a.createGain(),stereo=a.createStereoPanner()
      osc.frequency.value=freq
      stereo.pan.value=pan
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(gain,t+Math.min(fade,duration))
      if(ring)env.gain.exponentialRampToValueAtTime(.00001,t+duration)
      else if(Number.isFinite(duration))env.gain.linearRampToValueAtTime(gain,t+duration)
      if(Number.isFinite(duration))env.gain.linearRampToValueAtTime(0,t+duration+fade)
      osc.connect(env).connect(stereo).connect(target)
      this.voices.set(osc,env)
      this.starts.set(osc,t)
      this.bed.add(osc)
      osc.onended=()=>{this.voices.delete(osc);this.starts.delete(osc);this.bed.delete(osc);osc.disconnect();env.disconnect();stereo.disconnect()}
      osc.start(t)
      if(Number.isFinite(duration))osc.stop(t+duration+fade+.02)
    }
    const fundamental=hz(chord.bass)
    const patch=s.bassSound??'Pure sine'
    bassPatches[patch].forEach((level,i)=>{
      if(level)tone(fundamental*(i+1),level,0,this.bass)
    })
    if(patch==='Bowed bass'){
      // Gentle beating in the upper harmonics leaves the lowest pitch centered.
      tone(fundamental*2+.37,.046,-.28,this.bass)
      tone(fundamental*3-.24,.036,.28,this.bass)
    }
    const padLevel=Math.min(1,Math.sqrt(4/chord.pad.length))
    chord.pad.forEach((m,j)=>{
      const f=hz(m)
      tone(f,.053*padLevel,j%2?.52:-.52,this.pad)
      tone(f+.11+j*.037,.039*padLevel,j%2?-.6:.6,this.pad)
    })
  }
  resonate(s:Score,t:number){
    const r=Math.max(0,Math.min(100,s.resonance??0))/100,a=this.ctx,limiter=this.output
    this.resonance=r
    // At r=0 these are the original limiter settings and an unmodified signal.
    limiter.threshold.value=-17+4*r
    limiter.ratio.value=6-3*r
    limiter.attack.value=.003+.022*r
    limiter.release.value=.25+.35*r
    if(!r)this.warmth.curve=null
    else{
      // Unity gain below the knee; above it, a tanh shoulder that approaches
      // full scale, so loud coincidences round off without a lowered ceiling.
      const curve=new Float32Array(2049),knee=1-.5*r
      for(let i=0;i<curve.length;i++){
        const x=i/1024-1,m=Math.abs(x)
        curve[i]=m<=knee?x:Math.sign(x)*(knee+(1-knee)*Math.tanh((m-knee)/(1-knee)))
      }
      this.warmth.curve=curve
      this.warmth.oversample='2x'
    }
    if(!r&&!this.resonators)return
    if(!this.resonators){
      const send=a.createGain(),out=a.createGain(),band=a.createBiquadFilter()
      band.type='lowpass';band.frequency.value=900
      send.gain.value=0
      this.notes.connect(send).connect(band)
      out.connect(this.bus)
      // Low strings that ring in sympathy: root and fifth in two low octaves.
      const lines=[0,7,12,19].map(interval=>{
        const delay=a.createDelay(.1),damp=a.createBiquadFilter(),loop=a.createGain()
        damp.type='lowpass';damp.frequency.value=1400
        // Negative Q (dB) removes the filter's resonant peak, so loop gain stays below 1.
        damp.Q.value=-12
        loop.gain.value=.97
        band.connect(delay)
        delay.connect(damp).connect(loop).connect(delay)
        delay.connect(out)
        return {delay,loop,midi:36+interval}
      })
      this.resonators={send,out,lines}
    }
    const {send,out,lines}=this.resonators
    send.gain.setTargetAtTime(.32*r,t,.05)
    out.gain.setTargetAtTime(.55,t,.05)
    for(const line of lines){
      let f=440*2**((line.midi+s.root-69)/12)
      // A feedback delay cannot be shorter than one 128-sample render quantum.
      while(1/f<129/a.sampleRate)f/=2
      line.delay.delayTime.setTargetAtTime(1/f,t,.08)
      // Up to about seven seconds of ring on the lowest string; always below unity.
      line.loop.gain.setTargetAtTime(.965+.02*r,t,.05)
    }
  }
  bloom(s:Score,t:number,share:number){
    const a=this.ctx,r=this.resonance
    const base=440*2**((38+s.root-69)/12)
    for(const [ratio,level,pan] of [[1,1,0],[1.5,.42,-.35],[2,.5,.35],[2.003,.3,-.5]]){
      const o=a.createOscillator(),g=a.createGain(),p=a.createStereoPanner()
      o.frequency.value=base*ratio
      p.pan.value=pan
      const peak=.2*r*level*Math.min(1,Math.sqrt(share))
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(peak,t+.08)
      g.gain.setTargetAtTime(0,t+.08,2.4)
      o.connect(g).connect(p).connect(this.bus)
      this.voices.set(o,g)
      this.starts.set(o,t)
      o.onended=()=>{this.voices.delete(o);this.starts.delete(o);o.disconnect();g.disconnect();p.disconnect()}
      o.start(t);o.stop(t+14)
    }
  }
  countOnset(s:Score,t:number){
    if(!this.resonance)return
    const o=this.onset
    if(Math.abs(t-o.t)>.02){o.t=t;o.count=0;o.bloomed=false}
    o.count++
    const voices=s.ensemble?population(s.ensemble):s.layers.slice(0,s.count).filter(l=>!l.muted).length
    const needed=Math.max(3,Math.ceil(voices/2))
    if(!o.bloomed&&o.count>=needed){
      o.bloomed=true
      this.bloom(s,o.t,voices/12)
    }
  }
  resetDuck(t:number){
    this.duck.gain.cancelScheduledValues(t)
    this.duck.gain.setTargetAtTime(1,t,.035)
    this.lastDuck=-Infinity
  }
  duckForNote(s:Score,t:number){
    const depth=(s.duckDepth??clearMix.duckDepth)*(1-Math.min(100,s.resonance??0)/100)
    if(!depth||!s.progression?.length||s.notesLevel===0||t<=this.lastDuck+1e-6)return
    // One dip per onset, independent of the number of simultaneous voices.
    this.lastDuck=t
    const gain=this.duck.gain
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(10**(-depth/20),t,.016)
    const hold=Math.min(.45,.08+s.attack/1000)
    gain.setTargetAtTime(1,t+hold,(s.duckRecovery??clearMix.duckRecovery)/3000)
  }
  trigger(s:Score,i:number,k:number,t:number,b=0,harmony=s,art?:ArtLayer){
    const p=s.ensemble
    const g=p?.groupLayers?.[Math.floor(i/(p.notes*p.copies))]
    // An unset group pan is the automatic spread.
    const l:Layer=p?{degree:0,volume:64,muted:false,sound:'Inherit',phase:0,...g,pan:g?.pan??Math.round(55*Math.sin(i%p.notes*2.4))}:s.layers[i]
    const a=this.ctx, voice=l.sound==='Inherit'?(l.role==='Drum'?'Sine':s.sound):l.sound
    const hit=note(s,i,k,b,harmony)
    const midi=Math.min(120,Math.max(12,hit.midi+(art?.transpose??0)))
    const velocity=hit.velocity*(art?.level??100)/100,gate=hit.gate
    if(l.muted||!l.volume)return
    this.duckForNote(s,t)
    // Bound oscillator cost in dense, fast coincidence scenes. Retire the
    // oldest strike as a group, preserving the sustained chord underneath.
    const pan=a.createStereoPanner()
    pan.pan.value=l.pan/100
    pan.connect(this.notes)
    const blend=s.overlay&&l.role!=='Drum'?(s.blend??30)/100:0
    const patch=(instrument:typeof voice,level:number)=>
      (partials[instrument]??[[1,wave[instrument]?.45:1,1]]).map(([ratio,amp,length])=>
        ({ratio,amp:amp*level,length,instrument}))
    const parts=patch(voice,1-blend)
    if(s.overlay&&blend)parts.push(...patch(s.overlay,blend))
    const body=Math.min(100,s.resonance??0)/100
    if(body&&l.role!=='Drum'){
      // Lower notes carry more weight, the way larger bodies ring deeper.
      const weight=Math.max(.25,Math.min(1,(84-midi)/36))
      parts.push({ratio:.5,amp:.75*body*weight,length:2.6,instrument:'Sine'},{ratio:1.0035,amp:.3*body,length:1.4,instrument:'Sine'})
    }
    this.countOnset(s,t)
    if(this.strikes.size>=96){
      const oldest=this.strikes.keys().next().value!
      const now=a.currentTime
      for(const osc of this.strikes.get(oldest)!){
        const g=this.voices.get(osc)
        if(g)release(osc,g,now,.012)
      }
      this.strikes.delete(oldest)
    }
    const group:OscillatorNode[]=[]
    this.strikes.set(pan,group)
    let active=parts.length
    const density=s.ensemble?population(s.ensemble)*playbackBpm(s)/s.bpm/s.ensemble.lap:0
    const balance=Math.sqrt(7/(s.ensemble?Math.max(7,3*density):s.count))
    for(const {ratio,amp,length,instrument} of parts){
      const o=a.createOscillator(),g=a.createGain()
      o.type=wave[instrument]??'sine'
      o.frequency.value=Math.min(a.sampleRate*.44,440*2**((midi-69)/12)*ratio)
      const drum=l.role==='Drum'
      if(drum){
        const pitch=44*2**(l.degree/12)
        o.frequency.setValueAtTime(pitch*3*ratio,t)
        o.frequency.exponentialRampToValueAtTime(pitch*ratio,t+.06)
      }
      const peak=t+(drum?.003:s.attack/1000)
      const end=peak+Math.max(.06,(drum?.34:s.release/1000)*length*gate)
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(.0016*l.volume*amp*velocity*balance,peak)
      g.gain.exponentialRampToValueAtTime(.00001,end)
      o.connect(g).connect(pan)
      group.push(o)
      this.voices.set(o,g)
      this.starts.set(o,t)
      o.onended=()=>{
        this.voices.delete(o);this.starts.delete(o);o.disconnect();g.disconnect()
        if(!--active){pan.disconnect();this.strikes.delete(pan)}
      }
      o.start(t);o.stop(end+.03)
    }
  }
  stop(){
    const now=this.ctx.currentTime
    this.onset={t:-1,count:0,bloomed:false}
    this.breeze(0)
    this.resetDuck(now)
    for(const [osc,g] of this.voices)release(osc,g,now,.015)
    this.strikes.clear()
    this.voices.clear()
    this.starts.clear()
    this.bed.clear()
  }
  // A live edit: notes already sounding ring out naturally, notes scheduled for later are
  // cancelled before they start, and the sustained bed stays when its chord is unchanged.
  retime(keepBed:boolean){
    const now=this.ctx.currentTime
    for(const [osc,g] of this.voices){
      if(this.bed.has(osc)){if(!keepBed)release(osc,g,now,.08);continue}
      if((this.starts.get(osc)??0)>now+1e-4)osc.stop(now)
    }
  }
}
// Fade a voice from wherever its envelope is right now. cancelScheduledValues alone
// jumps a ramp in progress back to its previous value, which clicks.
function release(osc:OscillatorNode,g:GainNode,now:number,tc:number){
  const p=g.gain as AudioParam&{cancelAndHoldAtTime?:(t:number)=>AudioParam}
  if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now)
  else{const v=p.value;p.cancelScheduledValues(now);p.setValueAtTime(v,now)}
  p.setTargetAtTime(0,now,tc)
  try{osc.stop(now+tc*8)}catch{}
}
// A name edit has no sound. Keep the current attack and scheduler cursor.
function ensembleAudioChanged(a:Score['ensemble'],b:Score['ensemble']){
  if(!a||!b)return a!==b
  const soundKeys=['anchorGate','groupLayers','soloGroup','noteDrift','spacing','strikePitch','notes','groups','copies','lap','drift','order','motif','clock','interval','group','copy','slot','texture'] as const
  return soundKeys.some(key=>a[key]!==b[key])||
    !!b.anchorGate&&(a.motion!==b.motion||a.anchors?.length!==b.anchors?.length)
}
function voiceChanged(before:Layer,after:Layer){
  if(before===after)return false
  const keys=new Set([...Object.keys(before),...Object.keys(after)] as (keyof Layer)[])
  for(const key of keys)if(key!=='name'&&before[key]!==after[key])return true
  return false
}
export class Player {
  score:Score
  mixer?:Mixer
  playing=false
  muted=false
  elapsedAnchor=0
  anchor=0
  origin=0
  cursor=0
  lastChord=-1
  recent:(Crossing&{art?:number})[]=[]
  timer?:number
  private revision=0
  constructor(s:Score){this.score=s}
  runningSeconds(){
    return this.playing&&this.mixer?Math.max(0,this.mixer.ctx.currentTime-this.origin):0
  }
  elapsed(){return this.elapsedAnchor+this.runningSeconds()}
  beat(){return this.anchor+this.runningSeconds()*playbackBpm(this.score)/60}
  async unlock(){
    this.mixer??=new Mixer()
    if(this.mixer.ctx.state!=='running')await this.mixer.ctx.resume()
    this.mixer.mix(this.score,this.muted)
  }
  async play(){
    if(this.playing)return
    const id=++this.revision
    await this.unlock()
    if(id!==this.revision)return
    this.playing=true
    this.seek(this.anchor,this.elapsedAnchor)
    this.timer=window.setInterval(()=>this.tick(),25)
  }
  pause(){
    this.revision++
    this.elapsedAnchor=this.elapsed()
    this.anchor=this.beat()
    this.playing=false
    clearInterval(this.timer)
    this.mixer?.stop()
  }
  seek(b=0,elapsed=b*60/playbackBpm(this.score)){
    this.elapsedAnchor=elapsed
    this.mixer?.stop()
    this.lastChord=-1
    this.recent=[]
    this.cursor=this.anchor=b
    this.origin=(this.mixer?.ctx.currentTime??0)+.035
    if(this.playing&&this.score.air)this.mixer?.breeze(this.score.air)
    this.tick()
  }
  update(s:Score,restart=false){
    const old=this.score,b=this.beat(),elapsed=this.elapsed()
    this.score=s
    this.mixer?.mix(s,this.muted)
    if(this.playing&&old.air!==s.air)this.mixer?.breeze(s.air??0)
    if(restart)this.seek()
    else if(old.voicings!==s.voicings||old.bassOffset!==s.bassOffset||ensembleAudioChanged(old.ensemble,s.ensemble)||old.slowdown!==s.slowdown||old.bassSound!==s.bassSound||old.bassOctave!==s.bassOctave||old.targets!==s.targets||old.progression!==s.progression||old.chordSpan!==s.chordSpan||
      (!!s.progression&&(old.root!==s.root||old.scale!==s.scale))||cycleBeats(old)!==cycleBeats(s)||old.bpm!==s.bpm||old.count!==s.count||
      old.trigger!==s.trigger||old.markers!==s.markers||old.sweep!==s.sweep||
      (old.view!==s.view&&(s.trigger==='Geometry'||retraces(old)||retraces(s)))||old.grid!==s.grid||old.settle!==s.settle||old.baseRPM!==s.baseRPM||old.swing!==s.swing||
      (old.layers!==s.layers&&old.layers.some((l,i)=>i<s.count&&voiceChanged(l,s.layers[i]))))
      this.retime(s.ensemble?.clock==='Timer'&&old.ensemble?.clock==='Timer'?b:b*cycleBeats(s)/cycleBeats(old),elapsed,old)
  }
  // Like seek, for edits made while playing: keeps sounding notes and an unchanged chord bed.
  private retime(b:number,elapsed:number,old:Score){
    const s=this.score
    if(!this.playing||!this.mixer){this.seek(b,elapsed);return}
    const was=chordWindow(old,b),now=chordWindow(s,b)
    const keep=!!s.progression?.length&&!!old.progression?.length&&s.ensemble?.texture!=='Notes only'&&
      was.index===now.index&&was.start===now.start&&was.end===now.end&&playbackBpm(old)===playbackBpm(s)&&
      ['progression','voicings','root','scale','octave','bassSound','bassOctave','bassOffset'].every(k=>old[k as keyof Score]===s[k as keyof Score])&&
      old.ensemble?.texture===s.ensemble?.texture&&this.lastChord===was.index
    this.mixer.retime(keep)
    this.elapsedAnchor=elapsed
    this.recent=[]
    this.cursor=this.anchor=b
    this.origin=this.mixer.ctx.currentTime+.035
    this.lastChord=keep?now.index:-1
    this.tick()
  }
  tick(){
    if(!this.playing||!this.mixer)return
    const a=this.mixer.ctx,s=this.score,b=this.beat(),bpm=playbackBpm(s)
    const start=Math.max(this.cursor,b-.025*bpm/60),end=b+.12*bpm/60
    if(end<=start)return
    if(s.progression?.length&&s.ensemble?.texture!=='Notes only'){
      for(let at=Math.max(start,b);at<end;){
        const chord=chordWindow(s,at)
        if(chord.index>this.lastChord){
          const t=this.origin+(at-this.anchor)*60/bpm
          const duration=(chord.end-at)*60/bpm
          this.mixer.sustain(s,at,Math.max(a.currentTime,t),duration)
          this.lastChord=chord.index
        }
        at=chord.end
      }
    }
    this.recent=this.recent.filter(h=>h.beat>=b-6*bpm/60)
    const solos=soloShapes(s)
    for(const art of artLayers(s)){
      if(art.mute||!art.level||solos&&!solos.has(art.id))continue
      const {score,ratio}=artClock(s,art)
      for(const hit of crossings(score,start*ratio,end*ratio)){
        const beat=hit.beat/ratio,t=this.origin+(beat-this.anchor)*60/bpm
        this.recent.push(art.id?{...hit,beat,art:art.id}:hit)
        this.mixer.trigger(score,hit.i,hit.k,Math.max(a.currentTime,t),beat,s,art)
      }
    }
    this.cursor=end
  }
  async audition(i:number,id=0){
    await this.unlock()
    const art=artLayers(this.score).find(v=>v.id===id)
    if(!art||art.mute||!art.level)return
    const {score}=artClock(this.score,art)
    if(i<score.count&&!score.ensemble)this.mixer?.trigger(score,i,0,this.mixer.ctx.currentTime,this.beat(),this.score,art)
  }
  dispose(){this.pause();void this.mixer?.ctx.close();this.mixer=undefined}
}
