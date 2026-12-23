// Rendered chord beds: seamless loops for the sustained pad and bass (Mixer.sustain). Each loop is
// written as a spectrum and turned into sound by one inverse FFT, so every partial, slow drift and
// breath of noise completes a whole number of periods in the loop: the loop point needs no
// crossfade. The fundamental sits on a whole bin and playback is corrected by its rounding (under a
// cent from C3 up), so the note is exactly in tune. See docs/instruments.md.
import type {RenderedNote} from './instruments.ts'

export const bedSounds=['String section','Soft choir','Reed organ','Glass harmonica'] as const
export type BedSound=typeof bedSounds[number]
export function isBed(name:string|undefined):name is BedSound{return bedSounds.includes(name as BedSound)}

// A section: each player's detune (cents), level and seat (-1 to 1). The first is exactly in tune.
// `drift` is a slow swell of each harmonic (depth, its phase by frequency), one or two a loop.
// `breath` is noise: its level against the tone, its lowest and its highest frequency.
interface Bed {
  players:[number,number,number][]
  harmonics:number
  level(k:number,f:number):number
  drift:[number,(f:number)=>number]
  breath?:[number,number,number]
}
const hump=(f:number,centre:number,width:number)=>1/(1+((f-centre)/width)**2)
const beds:Record<BedSound,Bed>={
  // A sawtooth-like bowed series through a wooden body, dark above 2 kHz.
  'String section':{players:[[0,1,0],[-4,.5,-.7],[5,.5,.7],[-8,.3,.45],[9,.3,-.45]],harmonics:26,
    level:(k,f)=>(1+.6*hump(f,240,120)+.4*hump(f,520,200))/k**1.05/(1+(f/1900)**2),
    drift:[.22,f=>f/170],breath:[.012,700,3200]},
  // An "oo" that opens a little toward "ah" and closes again, with breath around it.
  'Soft choir':{players:[[0,1,0],[-6,.5,-.6],[7,.5,.6],[-11,.3,.85],[12,.3,-.85]],harmonics:20,
    level:(k,f)=>(.14+hump(f,360,140)+.4*hump(f,840,170)+.09*hump(f,2600,350))/k**.85,
    drift:[.4,f=>2.2*Math.log2(f/300)],breath:[.035,500,3800]},
  // Two ranks of reeds a few cents apart, breathing together on one bellows.
  'Reed organ':{players:[[0,1,-.2],[3.5,.55,.45]],harmonics:18,
    level:(k,f)=>(k%2?1:.7)/k**.95/(1+(f/1500)**2),drift:[.1,()=>0]},
  // Rubbed glass: nearly pure, each harmonic swelling on its own.
  'Glass harmonica':{players:[[0,1,0],[2.5,.35,-.6],[-3,.3,.6]],harmonics:5,
    level:k=>[1,.24,.11,.05,.025][k-1],drift:[.3,f=>f],breath:[.008,1400,4500]}
}
// The A-weighting curve (how loud the ear finds each frequency, 1 at 1 kHz), and the A-weighted
// RMS of steady sine tones [frequency, amplitude]: what the Mixer matches a loop to.
export function aWeight(f:number){
  const q=f*f
  return 1.2589*12194**2*q*q/((q+20.6**2)*Math.sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2))
}
export const tonesLoudness=(tones:[number,number][])=>Math.sqrt(tones.reduce((sum,[f,a])=>sum+(a*aWeight(f))**2/2,0))

// In-place radix-2 inverse FFT (no scaling) of split real and imaginary parts, resting after each pass.
function* inverseFft(re:Float64Array,im:Float64Array):Generator<void>{
  const n=re.length,cos=new Float64Array(n/2),sin=new Float64Array(n/2)
  for(let i=0;i<n/2;i++){cos[i]=Math.cos(2*Math.PI*i/n);sin[i]=Math.sin(2*Math.PI*i/n)}
  yield
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1
    for(;j&bit;bit>>=1)j^=bit
    j^=bit
    if(i<j){const a=re[i],b=im[i];re[i]=re[j];im[i]=im[j];re[j]=a;im[j]=b}
  }
  for(let half=1,step=n/2;half<n;half*=2,step/=2){
    yield
    for(let i=0;i<n;i+=2*half)for(let k=0;k<half;k++){
      const c=cos[k*step],s=sin[k*step],a=i+k,b=a+half,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c
      re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y
    }
  }
  yield
}
// One stereo loop of 6-12 s. `rms` is its A-weighted level (both sides together), so the Mixer can
// match any other tone; `tune` the playback rate that puts the fundamental exactly at f0.
// It rests (yields) every millisecond or two, so the bank can spread a render over idle slices.
export function* renderBed(name:BedSound,f0:number,sampleRate:number,rand:()=>number):Generator<void,RenderedNote>{
  const bed=beds[name],tones:{f:number;amp:number;pan:number;k:number;cents:number}[]=[]
  // Bass notes are darker, so the lowest partials keep the weight they carry in the oscillators.
  const dark=.4*Math.max(0,Math.min(2,Math.log2(130/f0)))
  for(let k=1;k<=bed.harmonics&&k*f0<5500;k++)for(const [cents,level,seat] of bed.players){
    // Low partials keep to the centre and mostly to one player: their beats would be deep, slow swells.
    const f=k*f0,amp=bed.level(k,f)/k**dark*level*(cents?Math.min(k>1?1:.45,f/260):1)
    tones.push({f,amp,pan:seat*Math.min(1,f/300),k,cents})
  }
  // The lowest rate that keeps every audible partial under a quarter of it (as renderNote does).
  const loudest=Math.max(...tones.map(t=>t.amp)),highest=Math.max(bed.breath?.[2]??0,...tones.filter(t=>t.amp>.001*loudest).map(t=>t.f))
  let sr=sampleRate
  while(sr/2>=8000&&highest<=sr/8)sr/=2
  const n=2**Math.floor(Math.log2(12*sr)),loop=n/sr,root=Math.max(1,Math.round(f0*loop))
  // Left and right are the real and imaginary parts of one transform: bin b of a real signal and its mirror.
  const re=new Float64Array(n),im=new Float64Array(n)
  const add=(b:number,l:number,r:number,phase:number,phaseR=phase)=>{
    if(b<1||b>=n/2)return
    const lc=l*Math.cos(phase)/2,ls=l*Math.sin(phase)/2,rc=r*Math.cos(phaseR)/2,rs=r*Math.sin(phaseR)/2
    re[b]+=lc-rs;im[b]+=ls+rc
    re[n-b]+=lc+rs;im[n-b]+=rc-ls
  }
  const [depth,phaseAt]=bed.drift
  let power=0
  for(const t of tones){
    const b=Math.round(t.k*root*2**(t.cents/1200)),phase=rand()*2*Math.PI,turn=phaseAt(t.f),cycles=t.k%3===2?2:1
    const l=t.amp*Math.cos((t.pan+1)*Math.PI/4),r=t.amp*Math.sin((t.pan+1)*Math.PI/4)
    add(b,l,r,phase)
    // A slow swell is a pair of partials `cycles` bins either side.
    add(b-cycles,l*depth/2,r*depth/2,phase-turn)
    add(b+cycles,l*depth/2,r*depth/2,phase+turn)
    power+=t.amp**2
  }
  if(bed.breath){
    const [level,low,high]=bed.breath,from=Math.round(low*loop),to=Math.round(high*loop),each=level*Math.sqrt(power/(to-from))
    for(let b=from;b<to;b++){const a=each*Math.sin(Math.PI*(b-from)/(to-from));add(b,a,a,rand()*2*Math.PI,rand()*2*Math.PI)}
  }
  yield
  // The loop's exact A-weighted power, from its spectrum.
  let loud=0
  for(let b=1;b<n/2;b++)if(re[b]||im[b]||re[n-b]||im[n-b])loud+=(re[b]**2+im[b]**2+re[n-b]**2+im[n-b]**2)*aWeight(b/loop)**2
  yield* inverseFft(re,im)
  let peak=0
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(re[i]),Math.abs(im[i]))
  yield
  const norm=.9/peak,channels=[re,im].map(x=>{const out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=x[i]*norm;return out})
  return {channels,sampleRate:sr,scale:peak,envelope:new Float32Array([.9]),envelopeRate:1,rms:Math.sqrt(loud)*norm,tune:f0*loop/root}
}
