import {note,type Score} from './score.ts'
import {crossings,cycleBeats} from './rhythm.ts'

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
  master=this.ctx.createGain()
  wet=this.ctx.createGain()
  echo=this.ctx.createGain()
  voices=new Map<OscillatorNode,GainNode>()
  constructor(){
    const a=this.ctx, limiter=a.createDynamicsCompressor(), room=a.createConvolver()
    limiter.threshold.value=-17
    limiter.ratio.value=6
    this.bus.connect(this.master).connect(limiter).connect(a.destination)
    const ir=a.createBuffer(2,a.sampleRate*3,a.sampleRate)
    for(let i=0;i<2;i++){
      const data=ir.getChannelData(i)
      for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*(1-j/data.length)**3
    }
    room.buffer=ir
    this.bus.connect(room).connect(this.wet).connect(this.master)
    const delay=a.createDelay(), feedback=a.createGain()
    delay.delayTime.value=.375
    feedback.gain.value=.34
    this.bus.connect(delay).connect(this.echo).connect(this.master)
    delay.connect(feedback).connect(delay)
    this.master.gain.value=0
  }
  mix(s:Score,muted:boolean){
    const t=this.ctx.currentTime
    this.master.gain.setTargetAtTime(muted?0:s.volume*.006,t,.018)
    this.wet.gain.setTargetAtTime(s.space*.008,t,.035)
    this.echo.gain.setTargetAtTime(s.delay*.005,t,.035)
  }
  trigger(s:Score,i:number,k:number,t:number){
    const l=s.layers[i], a=this.ctx, voice=l.sound==='Inherit'?s.sound:l.sound
    const {midi,velocity}=note(s,i,k)
    if(l.muted||!l.volume)return
    const pan=a.createStereoPanner()
    pan.pan.value=l.pan/100
    pan.connect(this.bus)
    const parts=partials[voice]??[[1,wave[voice] ? .45 : 1,1]]
    let active=parts.length
    for(const [ratio,amp,length] of parts){
      const o=a.createOscillator(),g=a.createGain()
      o.type=wave[voice]??'sine'
      o.frequency.value=Math.min(a.sampleRate*.44,440*2**((midi-69)/12)*ratio)
      const peak=t+s.attack/1000, end=peak+Math.max(.06,s.release*length/1000)
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(.0016*l.volume*amp*velocity*Math.sqrt(7/s.count),peak)
      g.gain.exponentialRampToValueAtTime(.00001,end)
      o.connect(g).connect(pan)
      this.voices.set(o,g)
      o.onended=()=>{
        this.voices.delete(o);o.disconnect();g.disconnect()
        if(!--active)pan.disconnect()
      }
      o.start(t);o.stop(end+.03)
    }
  }
  stop(){
    const now=this.ctx.currentTime
    for(const [osc,g] of this.voices){
      g.gain.cancelScheduledValues(now)
      g.gain.setTargetAtTime(.00001,now,.008)
      osc.stop(now+.04)
    }
    this.voices.clear()
  }
}
export class Player {
  score:Score
  mixer?:Mixer
  playing=false
  muted=false
  anchor=0
  origin=0
  cursor=0
  timer?:number
  private revision=0
  constructor(s:Score){this.score=s}
  beat(){
    return this.anchor+(this.playing&&this.mixer?Math.max(0,this.mixer.ctx.currentTime-this.origin)*this.score.bpm/60:0)
  }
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
    this.seek(this.anchor)
    this.timer=window.setInterval(()=>this.tick(),25)
  }
  pause(){
    this.revision++
    this.anchor=this.beat()
    this.playing=false
    clearInterval(this.timer)
    this.mixer?.stop()
  }
  seek(b=0){
    this.mixer?.stop()
    this.cursor=this.anchor=b
    this.origin=(this.mixer?.ctx.currentTime??0)+.035
    this.tick()
  }
  update(s:Score,restart=false){
    const old=this.score,b=this.beat()
    this.score=s
    this.mixer?.mix(s,this.muted)
    if(restart)this.seek()
    else if(cycleBeats(old)!==cycleBeats(s)||old.bpm!==s.bpm||old.count!==s.count||old.layers!==s.layers)
      this.seek(b*cycleBeats(s)/cycleBeats(old))
  }
  tick(){
    if(!this.playing||!this.mixer)return
    const a=this.mixer.ctx,s=this.score,b=this.beat()
    const start=Math.max(this.cursor,b-.025*s.bpm/60),end=b+.12*s.bpm/60
    if(end<=start)return
    for(const hit of crossings(s,start,end)){
      const t=this.origin+(hit.beat-this.anchor)*60/s.bpm
      this.mixer.trigger(s,hit.i,hit.k,Math.max(a.currentTime,t))
    }
    this.cursor=end
  }
  async audition(i:number){
    await this.unlock()
    if(i<this.score.count)this.mixer?.trigger(this.score,i,0,this.mixer.ctx.currentTime)
  }
  dispose(){this.pause();void this.mixer?.ctx.close();this.mixer=undefined}
}
