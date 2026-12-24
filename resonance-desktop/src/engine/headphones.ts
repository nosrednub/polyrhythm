// Headphones (Mix, kept on the device): each strike comes from a direction, by the browser's model of
// how sound reaches two ears (an HRTF PannerNode), where the scene's own pan only shares it between left and
// right. Loaded when first switched on; the Mixer (audio.ts trigger) asks route() for every strike.
//
// Directions are fixed, 15 degrees apart, and shared: a panner costs far more than a strike. They feed one gain
// per destination, which a hard stop shuts for good (cut): a panner sounds about 6 ms late, so its last notes would
// otherwise come out after the fade, as the mix reopens for the next scene.
type Route={into:AudioNode;out:GainNode;at:Map<number,PannerNode>}
const step=15
// A scene's pans reach about 55 of 100: that is most of the way round to the ear.
export const direction=(place:number)=>Math.max(-90,Math.min(90,Math.round(place*1.5/step)*step))
// Notes under C3 carry no direction to speak of, and the model makes them louder: they stay in the middle.
export const lowest=48
// The model also colours a sound: averaged over the arc it lifts C3 to C4 by 3 dB and drops E6 by 4. These undo
// that (fitted to its response, 110 Hz to 6 kHz, within about 1 dB), so a scene keeps its balance and its level.
const flat:[BiquadFilterType,number,number,number][]=[['lowshelf',416,-3.2,1],['peaking',1374,4.75,1.6],['peaking',4947,-4,2.4],['highshelf',3747,6.2,1]]
export class Space{
  on=true
  // A browser reads its table of directions late, and is silent through a panner until then. Strikes stay
  // in plain stereo until a test tone, heard by nobody, comes through. One that never does leaves them there.
  ready=false
  private routes=new Map<AudioNode,Route>()
  private shut:{out:GainNode;at:number}[]=[]
  private hear:()=>boolean
  private ctx:BaseAudioContext
  constructor(ctx:BaseAudioContext){
    this.ctx=ctx
    const tone=ctx.createOscillator(),test=this.panner(0),ear=ctx.createAnalyser(),mute=ctx.createGain(),wave=new Float32Array(ear.fftSize)
    mute.gain.value=0
    tone.connect(test).connect(ear).connect(mute).connect(ctx.destination)
    tone.start()
    this.hear=()=>{
      ear.getFloatTimeDomainData(wave)
      if(!wave.some(v=>Math.abs(v)>.001))return false
      // The panner stays connected, so the browser keeps its table.
      tone.stop()
      return true
    }
  }
  private panner(degrees:number){
    const p=this.ctx.createPanner(),a=degrees*Math.PI/180
    p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0
    p.positionX.value=Math.sin(a);p.positionY.value=0;p.positionZ.value=-Math.cos(a)
    return p
  }
  // Where a strike at `place` (-100 to 100) goes on its way to `to`; undefined leaves it in stereo.
  route(to:AudioNode,place:number,midi:number):AudioNode|undefined{
    if(!this.on||!(this.ready||=this.hear()))return
    if(midi<lowest)return to
    const degrees=direction(place)
    let r=this.routes.get(to)
    if(!r){
      const out=this.ctx.createGain()
      // Half a decibel, so scenes sit evenly about their stereo level.
      out.gain.value=1.06
      out.connect(to)
      const into=flat.reduceRight<AudioNode>((next,[type,hz,db,q])=>{
        const f=this.ctx.createBiquadFilter()
        f.type=type;f.frequency.value=hz;f.gain.value=db;f.Q.value=q
        f.connect(next)
        return f
      },out)
      r={into,out,at:new Map()}
      this.routes.set(to,r)
    }
    let into=r.at.get(degrees)
    if(!into){
      // Strikes arrive in the middle (trigger), so a plain note is the same on both sides; a piano's stereo note keeps its width.
      into=this.panner(degrees)
      into.connect(r.into)
      r.at.set(degrees,into)
    }
    return into
  }
  // A hard stop, silent at `at`: what is still in the panners never comes out, and the next strike gets new ones.
  cut(at:number){
    const now=this.ctx.currentTime
    this.shut=this.shut.filter(s=>s.at>now-.1||(s.out.disconnect(),false))
    for(const {out} of this.routes.values()){out.gain.setValueAtTime(0,at);this.shut.push({out,at})}
    this.routes.clear()
  }
}
// A browser without this kind of panner keeps plain stereo.
export function makeSpace(ctx:BaseAudioContext){try{return new Space(ctx)}catch{return undefined}}
