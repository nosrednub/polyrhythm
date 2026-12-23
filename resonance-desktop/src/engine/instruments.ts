// Rendered instruments: each note is synthesised once, offline, into a mono buffer by our own
// additive/modal models, then every strike plays it as one AudioBufferSourceNode and one
// GainNode. The renderer is pure JS (testable in Node); the bank and playNote use Web Audio.
// See docs/instruments.md for the models, the measured costs and the Mixer integration plan.
//
// The Mixer (audio.ts) plays these names through playNote; the legacy oscillator sounds (Glass,
// Felt, Marimba, Pad, Sine, Triangle, Square, Saw) keep their oscillators. Their rendered copies
// (legacyModels) are only Sound designer bases, so a user sound can start from one.

import {isBed,renderBed,type BedSound} from './beds.ts'

// Append only (score.ts instruments, saved scenes). Drawbar Organ to Breath Sub are the sustained bass family.
export const renderedInstruments=['Felt Piano','Glass Bell','Celesta','Wood Marimba','Vibraphone','Harp','Kalimba','Singing Bowl','Soft Pad','Warm Bass','Drawbar Organ','Low Strings','Breath Sub','Grand Piano'] as const
export type RenderedInstrument=typeof renderedInstruments[number]
// Sounds for bass voices: the Sound designer and the instrument previews play them an octave lower.
export const bassInstruments:readonly string[]=['Warm Bass','Drawbar Organ','Low Strings','Breath Sub']
// The original oscillator patches: [ratio, amplitude, length] per oscillator; a wave sound is one
// oscillator of that wave at 0.45. audio.ts builds strikes from these; legacyModels renders them.
export const legacySounds=['Glass','Felt','Marimba','Pad','Sine','Triangle','Square','Saw'] as const
export type LegacySound=typeof legacySounds[number]
export const legacyPartials:Record<string,number[][]>={
  Glass:[[1,1,1],[2.01,.22,.5],[3.98,.095,.25]],
  Felt:[[1,1,1],[2,.28,.47],[3,.11,.19],[4,.04,.12]],
  Marimba:[[1,1,.5],[4,.18,.12],[7.8,.04,.06]],
  Pad:[[1,.8,1],[1.004,.5,.95],[2,.16,.9]]
}
export const legacyWaves:Record<string,OscillatorType>={Triangle:'triangle',Square:'square',Saw:'sawtooth'}
// What a user sound can start from: a rendered instrument or an original patch.
export type SoundBase=RenderedInstrument|LegacySound
// Internal: 'Body' is the Resonance body partials (sub octave and a detuned unison) as one buffer, and
// 'Open Strings' the strings that answer a Grand Piano note while the sustain pedal holds the dampers up.
export type ModelName=RenderedInstrument|'Body'|'Open Strings'
// A user sound (sounds.ts): a base with designed parameters, named base~hash of its canonical
// parameters, registered in designedModels when first used.
export type DesignedName=`${SoundBase}~${string}`
// A chord bed's loop (beds.ts) is cached and played by its name too.
export type SoundModel=ModelName|DesignedName|BedSound

// One decaying sinusoid. Frequencies are in Hz, t60 in seconds (time to fall 60 dB).
// rise > 0 gives a smooth onset (the difference of two decays, about 95% risen after `rise`
// seconds), used for pads and sympathetic strings; the partial then starts at exactly zero.
export interface Partial {freq:number;amp:number;t60:number;phase?:number;rise?:number}
export interface NoiseBurst {level:number;decay:number;low:number;high:number}
// swell (designed sounds): a raised-cosine fade-in of the whole note over that many seconds.
export interface Voicing {partials:Partial[];noise?:NoiseBurst[];tremolo?:{rate:number;depth:number;delay:number};swell?:number}
export interface Model {
  name:SoundModel|LegacySound
  // Designed sounds seed by their base's name, so neutral parameters render the base exactly.
  seed?:string
  // Designed sounds: the built-in model they start from, their level (linear, x the base's
  // trim). Damper length x the scene's Release: sustained instruments hold longer than struck ones,
  // and a designed sound's Tail multiplies its base's.
  base?:SoundBase
  gain?:number
  tail?:number
  // A real damper: the time constant (s) a note falls with once let go, whatever the Release. Infinity: no damper.
  damp?:(midi:number)=>number
  summary:string
  // Longest render in seconds; the tail fades to exact zero before it.
  maxSeconds:number
  // Click-free onset ramp in seconds (1-3 ms).
  fadeIn:number
  // Time from the start to the loudest point, used by tests and the level estimate.
  attack:number
  // Allowed rise in dB between envelope windows after the attack (tremolo, beating).
  ripple:number
  voice(f0:number,midi:number,bright:number,rand:()=>number):Voicing
}

export const velocityLayers=3
// Brightness of each velocity layer: soft, medium, hard.
export const layerBrightness=[.38,.68,1]
export function layerFor(velocity:number){return velocity<.6?0:velocity<.82?1:2}
export const lowestKey=21,highestKey=108
const clampTo=(x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x))
const noteHz=(midi:number)=>440*2**((midi-69)/12)
// Register scaling of decay times: halves every `per` semitones above `ref`.
const register=(midi:number,ref:number,per:number)=>2**(-(midi-ref)/per)

// Dampers stop a mid string in about a third of a second (60 dB), a heavy bass string in about a second; the top octave and a half has none.
const pianoDamp=(midi:number)=>midi>=90?Infinity:.045+.1*clampTo((64-midi)/40,0,1)

export const models:Record<ModelName,Model>={
  'Felt Piano':{name:'Felt Piano',maxSeconds:10,fadeIn:.0015,attack:.01,ripple:1.5,
    summary:'Soft felt piano: stretched string partials (stiffness B rises with pitch), soft-hammer rolloff and 1/8 strike-point comb, two-stage decay (prompt + aftersound), delayed sympathetic octave/twelfth shimmer, low hammer thump.',
    voice(f0,midi,bright,rand){
      const B=1.1e-4*2**((midi-21)/19),T=clampTo(10.5*register(midi,21,24),1.1,10),partials:Partial[]=[]
      const tilt=2.7-1.25*bright
      for(let k=1;k<=28;k++){
        const f=f0*k*Math.sqrt((1+B*k*k)/(1+B))
        if(f>9000)break
        const comb=Math.abs(Math.sin(Math.PI*k/8))+.1
        const a=comb/k**tilt,Tk=T/(1+.3*(k-1))/(1+f/7000),phase=k>1?rand()*6.283:0
        partials.push({freq:f,amp:.68*a,t60:Tk*.22,phase},{freq:f,amp:.32*a,t60:Tk,phase})
        if(k<=3)partials.push({freq:f*(1+.00045),amp:.06*a,t60:Tk*1.1,phase:rand()*6.283})
      }
      // Undamped strings an octave and a twelfth up answer slowly and ring on quietly.
      partials.push({freq:f0*2,amp:.025,t60:T*.9,rise:.18,phase:rand()*6.283},{freq:f0*3,amp:.015,t60:T*.7,rise:.25,phase:rand()*6.283})
      return {partials,noise:[{level:.03+.07*bright,decay:.009,low:40,high:(500+2200*bright)*clampTo(f0/262,.6,1.6)}]}
    }},
  'Glass Bell':{name:'Glass Bell',maxSeconds:12,fadeIn:.0015,attack:.006,ripple:2,
    summary:'Glass bell: free-ringing modal partials (1, 2, 2.76, 4.07, 5.4, 6.9, 8.93) with a slightly split 2.76 doublet, upper modes decaying faster, a brief glassy tick; brightness raises the inharmonic modes.',
    voice(f0,midi,bright,rand){
      const T=clampTo(13*register(midi,48,26),2.2,12)
      const modes:[number,number][]=[[1,1],[2,.34],[2.76,.2],[4.07,.12],[5.4,.09],[6.9,.05],[8.93,.035]]
      const partials:Partial[]=[]
      modes.forEach(([r,a],j)=>{
        const amp=a*bright**(j*.55),t60=T/r**.75,phase=j?rand()*6.283:0
        partials.push({freq:f0*r,amp,t60,phase})
        if(r===2.76)partials.push({freq:f0*r+.45,amp:amp*.5,t60,phase:rand()*6.283})
      })
      return {partials,noise:[{level:.015+.05*bright,decay:.003,low:2500,high:9000}]}
    }},
  'Celesta':{name:'Celesta',maxSeconds:7,fadeIn:.0012,attack:.004,ripple:1.5,
    summary:'Celesta: hammered steel plates over tuned resonators: strong fundamental, resonator-reinforced octave, short-lived inharmonic plate modes (5.8, 9.6), felt hammer click.',
    voice(f0,midi,bright,rand){
      const T=clampTo(5.5*register(midi,60,28),1.2,6.5)
      const partials:Partial[]=[
        {freq:f0,amp:1,t60:T},
        {freq:f0*2,amp:.18+.14*bright,t60:T*.55,phase:rand()*6.283},
        {freq:f0*3,amp:.05*bright,t60:T*.3,phase:rand()*6.283},
        {freq:f0*4,amp:.08*bright,t60:T*.2,phase:rand()*6.283},
        {freq:f0*5.8,amp:.1*bright*bright,t60:T*.08,phase:rand()*6.283},
        {freq:f0*9.6,amp:.05*bright*bright,t60:T*.04,phase:rand()*6.283}]
      return {partials,noise:[{level:.02+.06*bright,decay:.003,low:1200,high:7000}]}
    }},
  'Wood Marimba':{name:'Wood Marimba',maxSeconds:4.5,fadeIn:.0018,attack:.004,ripple:1.5,
    summary:'Marimba: rosewood bar modes 1 : 3.93 : 9.2 (tuned bar), tube resonator lengthening the fundamental, fast-decaying upper modes, mallet click whose hardness follows velocity.',
    voice(f0,midi,bright,rand){
      const T=clampTo(2.8*register(midi,45,22),.45,3.6)
      const partials:Partial[]=[
        {freq:f0,amp:1,t60:T},
        {freq:f0*3.93,amp:(.12+.22*bright)*Math.min(1,4000/(f0*3.93)),t60:T/3.2,phase:rand()*6.283},
        {freq:f0*9.2,amp:.07*bright*bright*Math.min(1,6000/(f0*9.2)),t60:T/7,phase:rand()*6.283}]
      return {partials,noise:[{level:.04+.12*bright,decay:.0025,low:250,high:1500+4500*bright},{level:.05,decay:.012,low:30,high:220}]}
    }},
  'Vibraphone':{name:'Vibraphone',maxSeconds:9,fadeIn:.0015,attack:.005,ripple:2.5,
    summary:'Vibraphone: aluminium bar modes 1 : 4 : 10, long resonant fundamental, 5.2 Hz motor tremolo fading in after the strike, soft yarn mallet.',
    voice(f0,midi,bright,rand){
      const T=clampTo(7.5*register(midi,53,30),2,9)
      const partials:Partial[]=[
        {freq:f0,amp:1,t60:T},
        {freq:f0*3.99,amp:.12+.22*bright,t60:T/2.6,phase:rand()*6.283},
        {freq:f0*9.94,amp:.06*bright*bright,t60:T/6,phase:rand()*6.283}]
      return {partials,noise:[{level:.015+.04*bright,decay:.003,low:600,high:4000}],tremolo:{rate:5.2,depth:.28,delay:.06}}
    }},
  'Harp':{name:'Harp',maxSeconds:9,fadeIn:.0012,attack:.004,ripple:1.5,
    summary:'Harp: additive plucked string (pluck point 0.18 shapes the spectrum), per-partial decay rising with frequency, near-harmonic with tiny stiffness, finger noise.',
    voice(f0,midi,bright,rand){
      const T=clampTo(9*register(midi,40,22),1.2,9),B=4e-5,partials:Partial[]=[]
      const tilt=1.55-.6*bright
      for(let k=1;k<=24;k++){
        const f=f0*k*Math.sqrt((1+B*k*k)/(1+B))
        if(f>10000)break
        const a=(Math.abs(Math.sin(Math.PI*k*.18))+.05)/k**tilt
        partials.push({freq:f,amp:a,t60:T/(1+.18*(k-1))/(1+f/5000),phase:k>1?rand()*6.283:0})
      }
      return {partials,noise:[{level:.012+.03*bright,decay:.002,low:800,high:5000}]}
    }},
  'Kalimba':{name:'Kalimba',maxSeconds:5,fadeIn:.0015,attack:.004,ripple:1.5,
    summary:'Kalimba: steel tine (cantilever) with a strong inharmonic overtone near 6.1x and a faint 17.4x mode that die quickly over a warm fundamental, thumb click.',
    voice(f0,midi,bright,rand){
      const T=clampTo(3.8*register(midi,60,30),1,4.6)
      const partials:Partial[]=[
        {freq:f0,amp:1,t60:T},
        {freq:f0*6.12,amp:(.22+.3*bright)*Math.min(1,5000/(f0*6.12)),t60:T/5,phase:rand()*6.283},
        {freq:f0*17.4,amp:.06*bright*Math.min(1,9000/(f0*17.4)),t60:T/12,phase:rand()*6.283},
        {freq:f0*2,amp:.04,t60:T/2,phase:rand()*6.283}]
      return {partials,noise:[{level:.03+.05*bright,decay:.004,low:200,high:2200}]}
    }},
  'Singing Bowl':{name:'Singing Bowl',maxSeconds:12,fadeIn:.002,attack:.008,ripple:3.5,
    summary:'Singing bowl: inharmonic shell modes 1 : 2.71 : 5.15 : 8.43, each a split doublet that beats slowly (0.6-2.4 Hz), very long decay, padded striker.',
    voice(f0,midi,bright,rand){
      const T=clampTo(11.5*register(midi,48,30),4,11.5)
      const modes:[number,number,number][]=[[1,1,.6],[2.71,.42,1.1],[5.15,.2,1.7],[8.43,.09,2.4]]
      const partials:Partial[]=[]
      modes.forEach(([r,a,split],j)=>{
        const amp=a*bright**(j*.5),t60=T/r**.45
        partials.push({freq:f0*r,amp,t60,phase:j?rand()*6.283:0},{freq:f0*r+split,amp:amp*.32,t60,phase:rand()*6.283})
      })
      return {partials,noise:[{level:.012+.02*bright,decay:.005,low:150,high:1800}]}
    }},
  'Soft Pad':{name:'Soft Pad',maxSeconds:10,fadeIn:.003,attack:.6,ripple:3,
    summary:'Pad: slow 0.35 s swell, harmonics each a detuned cluster of three (-5, 0, +7 cents: unequal chorus beats), spectral tilt and low-pass cutoff that open with velocity, slow fade.',
    voice(f0,midi,bright,rand){
      const fc=500+1700*bright,partials:Partial[]=[],T=clampTo(10*register(midi,48,48),6,10)
      for(let k=1;k<=10;k++){
        const f=f0*k
        if(f>8000)break
        // Below about 220 Hz the side voices thin out: their beats would be slow swells there.
        const a=1/k**(2.1-1.1*bright)/(1+(f/fc)**2)
        for(const cents of [-5,0,7])
          partials.push({freq:f*2**(cents/1200),amp:a*(cents?.35*Math.min(1,f/220):.6),t60:T/(1+.06*(k-1)),rise:.35+.03*k,phase:rand()*6.283})
      }
      return {partials}
    }},
  'Warm Bass':{name:'Warm Bass',maxSeconds:7,fadeIn:.003,attack:.02,ripple:1.5,
    summary:'Bass: deep sine fundamental with a 6 ms soft onset and soft 2nd-5th harmonics that fade faster and grow with velocity, faint finger thump; for bass-role voices.',
    voice(f0,midi,bright){
      const T=clampTo(6*register(midi,36,24),2,7)
      const partials:Partial[]=[{freq:f0,amp:1,t60:T,rise:.006}]
      const upper=[.32,.13,.05,.02]
      upper.forEach((a,j)=>{
        const k=j+2
        partials.push({freq:f0*k,amp:a*(.3+.7*bright)**(j+1),t60:T/k**.8,rise:.006})
      })
      return {partials,noise:[{level:.012+.012*bright,decay:.006,low:60,high:500}]}
    }},
  // The sustained bass family: notes that hold under a scene (falling about 1 dB a second or less
  // in the bass, so a held note stays nearly level until the damper, which comes twice as late as
  // a struck note's) and keep their spectrum low, below about 1 kHz, clear of the melody. The
  // 9 s render ends in the usual fade to zero, so a note held longer than that still ends softly.
  'Drawbar Organ':{name:'Drawbar Organ',maxSeconds:9,fadeIn:.003,attack:.03,ripple:1.5,tail:2,
    summary:'Soft drawbar organ: flute drawbars 8\', 4\', 2 2/3\' (a tempered fifth, as tonewheels play it), 2\' and a faint 1 3/5\' and 1\', upper drawbars rising with velocity, rolled off above 1 kHz; a 30 ms soft key, a faint slow chorus on the 4\' and 2\', and a long, nearly flat hold.',
    voice(f0,midi,bright,rand){
      const T=clampTo(80*register(midi,36,24),16,80),partials:Partial[]=[]
      const bars:[number,number,number][]=[[1,1,0],[2,.42,.5],[2**(19/12),.16,1],[4,.13,1.2],[2**(28/12),.035,1.6],[8,.03,1.6]]
      for(const [r,a,lift] of bars){
        const f=f0*r,amp=a*bright**lift/(1+(f/1100)**2)
        partials.push({freq:f,amp,t60:T/r**.25,rise:.03,phase:r>1?rand()*6.283:0})
        if(r===2||r===4)partials.push({freq:f+.31,amp:amp*.18,t60:T/r**.25,rise:.03,phase:rand()*6.283})
      }
      return {partials}
    }},
  'Low Strings':{name:'Low Strings',maxSeconds:9,fadeIn:.003,attack:.14,ripple:2,tail:2,
    summary:'Bowed low strings: a sawtooth-like harmonic series through a wooden body (a broad lift near 230 Hz, rolled off above 0.8-1.6 kHz as velocity opens it), a 120 ms bow onset, a little rosin noise, and a section\'s slow beating on the upper harmonics; long, even sustain.',
    voice(f0,midi,bright,rand){
      const T=clampTo(40*register(midi,36,30),10,40),cut=800+800*bright,partials:Partial[]=[]
      for(let k=1;k<=20;k++){
        const f=f0*k
        if(f>5000)break
        const a=(1+.5*Math.exp(-(Math.log2(f/230)**2)/.5))/k**(1.25-.35*bright)/(1+(f/cut)**2)
        const t60=T/(1+.04*(k-1)),rise=.12+.004*k
        partials.push({freq:f,amp:k>1?a*.75:a,t60,rise,phase:k>1?rand()*6.283:0})
        // A second player a little sharp on the upper harmonics (like the pad, none on the fundamental).
        if(k>1)partials.push({freq:f*2**(3/1200),amp:a*.25,t60,rise,phase:rand()*6.283})
      }
      return {partials,noise:[{level:.006+.008*bright,decay:.05,low:500,high:2500+1500*bright}]}
    }},
  'Breath Sub':{name:'Breath Sub',maxSeconds:9,fadeIn:.003,attack:.45,ripple:1.5,tail:2,
    summary:'Breathy sub: a sine fundamental with a soft 2nd and 3rd harmonic (so it carries on small speakers) and a band of breath noise, all swelling in over 0.45 s; long hold.',
    voice(f0,midi,bright,rand){
      const T=clampTo(60*register(midi,33,36),15,60)
      const partials:Partial[]=[{freq:f0,amp:1,t60:T},{freq:f0*2,amp:.3*(.35+.65*bright),t60:T*.8,phase:rand()*6.283},{freq:f0*3,amp:.08*bright*bright,t60:T*.6,phase:rand()*6.283}]
      return {partials,noise:[{level:.012+.016*bright,decay:.22,low:120,high:(500+900*bright)*clampTo(f0/110,.7,2)}],swell:.45}
    }},
  // The numbers beside their published targets: scripts/piano.mjs, docs/instruments.md.
  'Grand Piano':{name:'Grand Piano',maxSeconds:10,fadeIn:.0015,attack:.012,ripple:3,damp:pianoDamp,
    summary:'Concert grand: stiff-string partials (B by register), one to three strings a note a fraction of a cent apart, fast prompt sound and slow aftersound, losses rising with frequency, a felt hammer that hardens with velocity, strike-point comb, soundboard response, key and felt knock.',
    voice(f0,midi,bright,rand){
      const B=Math.exp(-.0847*midi-5.82)+Math.exp(.0926*midi-13.64),T=clampTo(8*register(midi,60,21),1.4,15),partials:Partial[]=[]
      const strings=midi<31?1:midi<49?2:3,strike=1/(8+8*clampTo((midi-60)/40,0,1)),felt=(190+760*bright**1.4)*(f0/262)**.42
      for(let k=1;k<=56;k++){
        const f=f0*k*Math.sqrt((1+B*k*k)/(1+B))
        // Nothing louder than -60 dB is up there below C6, so those notes keep a quarter of the samples.
        if(f>(midi<84?5500:9500))break
        const oct=Math.log2(f),board=(1+.22*Math.sin(5.3*oct+1.1)+.16*Math.sin(11.7*oct))/(1+(70/f)**2)
        const a=(Math.abs(Math.sin(Math.PI*k*strike))+.05)*board*(.85+.3*rand())/(1+(f/felt)**2)/(1+(f/4500)**2)
        const kHz=f/1000,t60=1/((1+.03*(k-1))/T+.045*kHz+.03*kHz*kHz),phase=k>1?1.6*rand():0
        partials.push({freq:f,amp:a,t60,phase})
        // The strings part company: what they move against each other barely reaches the soundboard and rings on.
        if(k<=12)for(const side of strings>1?[-1,1]:[1])
          partials.push({freq:f*2**(side*(.25+.35*rand())/1200),amp:a*(strings>1?.09:.14),t60:Math.min(30,4.2*t60),phase:phase+2*rand()})
      }
      const scale=1.6/partials.reduce((s,p)=>s+p.amp,0),high=clampTo((midi-66)/30,0,1)
      for(const p of partials)p.amp*=scale
      // The board's own lowest modes, knocked by every key.
      for(const [freq,amp,t60] of [[58,.6,.3],[103,1,.26],[161,.8,.2],[247,.5,.14]])partials.push({freq,amp:amp*(.018+.02*bright)*(1+high),t60,phase:rand()*6.283})
      return {partials,noise:[{level:.02+.035*bright,decay:.012,low:60,high:420},{level:(.006+.03*bright)*(1+high),decay:.0035,low:700,high:2200+4200*bright}]}
    }},
  'Open Strings':{name:'Open Strings',maxSeconds:8,fadeIn:.003,attack:.5,ripple:3,damp:pianoDamp,
    summary:'Sympathetic strings (internal): with the pedal down, the undamped strings that share partials with a Grand Piano note rise softly after it and ring until the pedal lifts.',
    voice(f0,midi,bright,rand){
      const T=clampTo(9*register(midi,60,24),2.5,12),partials:Partial[]=[]
      for(const [ratio,amp] of [[1,.5],[2,1],[3,.75],[4,.4],[5,.22],[6,.15]]){
        const f=f0*ratio
        if(f<3500)for(const cents of [-1.5,1.3])partials.push({freq:f*2**(cents/1200),amp:amp/(1+(f/1100)**2),t60:T/(1+f/2500),rise:.25+.1*rand(),phase:rand()*6.283})
      }
      return {partials}
    }},
  Body:{name:'Body',maxSeconds:8,fadeIn:.003,attack:.01,ripple:1.5,
    summary:'Resonance body (internal): the legacy sub-octave (0.75 x register weight) and detuned unison (0.3, x1.0035) partials as one buffer; pre-normalisation peak exposed as scale.',
    voice(f0,midi){
      // Lower notes carry more weight, the way larger bodies ring deeper (same as audio.ts).
      const weight=Math.max(.25,Math.min(1,(84-midi)/36))
      // Long natural decays in the legacy 2.6 : 1.4 ratio; the Mixer's damper (gateSeconds from
      // the scene's Release) sets the actual length, as release x length did for the oscillators.
      return {partials:[{freq:f0*.5,amp:.75*weight,t60:7},{freq:f0*1.0035,amp:.3,t60:3.8}]}
    }}
}

// The original patches as Sound designer bases: the same oscillators (a wave sound as its
// band-limited harmonics, the way the browser builds the wave), all starting at zero phase, each
// ringing for its patch length x legacyRing. The oscillators fall to silence over Release x
// length; at the default Release (2.3 s) that is a t60 of about 1.8 s x length, which the
// Mixer's damper then shortens the way it does for every rendered sound. No velocity layers: the
// originals have none. Never played for the legacy names themselves, which keep their oscillators.
export const legacyRing=1.8
function legacyWave(wave:OscillatorType,f0:number):Partial[]{
  const top=Math.min(128,Math.floor(18000/f0)),coef:[number,number][]=[]
  for(let k=1;k<=top;k++){
    const b=wave==='sawtooth'?2/(Math.PI*k)*(k%2?1:-1):k%2?(wave==='square'?4/(Math.PI*k):8/(Math.PI*k)**2*(k%4===1?1:-1)):0
    if(b)coef.push([k,b])
  }
  // The browser normalises its waves to a peak of 1; so does this sum, measured over one period.
  let peak=0
  for(let i=0;i<512;i++){let v=0;for(const [k,b] of coef)v+=b*Math.sin(2*Math.PI*k*i/512);peak=Math.max(peak,Math.abs(v))}
  return coef.map(([k,b])=>({freq:f0*k,amp:.45*Math.abs(b)/peak,t60:legacyRing,phase:b<0?Math.PI:0}))
}
export const legacyModels=Object.fromEntries(legacySounds.map((name):[LegacySound,Model]=>[name,{name,maxSeconds:6,fadeIn:.002,attack:.004,ripple:name==='Pad'?13:1.5,
  summary:'The original '+name+' patch as a Sound designer base: '+(legacyWaves[name]?'a '+legacyWaves[name]+' wave as its harmonics':'its oscillators')+', ringing about '+legacyRing+' s.',
  voice(f0:number):Voicing{
    const wave=legacyWaves[name]
    return {partials:wave?legacyWave(wave,f0):(legacyPartials[name]??[[1,1,1]]).map(([r,amp,length])=>({freq:f0*r,amp,t60:legacyRing*length}))}
  }}])) as Record<LegacySound,Model>
// Designed models by name (sounds.ts registers them); built-in models are in `models` and `legacyModels`.
export const designedModels=new Map<string,Model>()
export function modelOf(name:SoundModel|LegacySound):Model{
  const m=(models as Record<string,Model>)[name]??(legacyModels as Record<string,Model>)[name]??designedModels.get(name)
  if(!m)throw Error('Unknown instrument '+name)
  return m
}

export interface RenderedNote {
  channels:Float32Array<ArrayBuffer>[]
  sampleRate:number
  // Peak amplitude before normalisation, relative to a unit partial.
  scale:number
  // Peak level of each block of `envelopeRate` Hz, for level estimates during playback.
  envelope:Float32Array<ArrayBuffer>
  envelopeRate:number
  // RMS of the first 300 ms after the onset, for loudness matching.
  // A bed's loop: its A-weighted level over the whole loop.
  rms:number
  // A bed's loop: the playback rate that puts it exactly in tune.
  tune?:number
}
export const normalPeak=.9
const envelopeRate=50

function seed(name:string,midi:number){
  let h=2166136261
  for(const c of `${name}|${midi}`)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0
  return h||1
}
function lcg(s:number){
  let x=s>>>0
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}

// Render one note. Deterministic: the same arguments give the same samples.
export interface RenderOptions {
  // Allow a lower buffer rate (1/2 or 1/4 of sampleRate) when every significant partial
  // (above -60 dB of the sum) lies below a quarter of that rate, so playback resampling images
  // stay above 0.75 of the reduced rate and far down. Halves or quarters the
  // memory of low and mellow notes. Default true.
  reduceRate?:boolean
  // Notes end where the slowest partial is this many dB below the sum of amplitudes.
  floorDb?:number
}
export function renderNote(model:Model|SoundModel,midi:number,layer:number,sampleRate:number,o:RenderOptions={}):RenderedNote{
  const m=typeof model==='string'?modelOf(model):model
  // Seeded by model and pitch only: the layers share phases and noise and differ in brightness.
  const f0=noteHz(midi),rand=lcg(seed(m.seed??m.name,midi))
  const v=m.voice(f0,midi,layerBrightness[clampTo(Math.round(layer),0,velocityLayers-1)],rand)
  const all=v.partials.filter(p=>p.freq<.45*sampleRate&&p.amp>1e-5&&p.t60>0)
  const total=all.reduce((s,p)=>s+p.amp,0)
  let sr=sampleRate
  if(o.reduceRate??true){
    let top=0
    for(const p of all)if(p.amp>1e-3*total)top=Math.max(top,p.freq)
    // Noise bursts last a few ms; above the reduced Nyquist they are simply band-limited.
    // Never below 8 kHz, the lowest rate createBuffer must support.
    while(sr/2>=8000&&top<=.25*(sr/2))sr/=2
  }
  const nyquist=.45*sr
  const parts=all.filter(p=>p.freq<nyquist)
  // Length: until the slowest partial is floorDb below the sum of the amplitudes.
  const floor=total*10**(-(o.floorDb??70)/20)
  let seconds=.25
  for(const p of parts)seconds=Math.max(seconds,p.t60*Math.log(p.amp/floor)/Math.log(1000)+(p.rise??0))
  for(const b of v.noise??[])seconds=Math.max(seconds,b.decay*9)
  if(v.swell)seconds=Math.max(seconds,v.swell+.25)
  seconds=Math.min(m.maxSeconds,seconds)
  const n=Math.ceil(seconds*sr)
  const acc=new Float64Array(n)
  const cut=Math.log(1e-5)
  for(const p of parts){
    // Two-pole resonator: y[n] = 2 r cos(w) y[n-1] - r^2 y[n-2] gives a r^n sin(w n + phase).
    const w=2*Math.PI*p.freq/sr,phase=p.phase??0
    const add=(amp:number,t60:number)=>{
      const r=Math.exp(-6.907755/(t60*sr)),c1=2*r*Math.cos(w),c2=r*r
      const end=Math.min(n,Math.ceil(cut/Math.log(r)))
      let y2=amp*Math.sin(phase-w)/r,y1=amp*Math.sin(phase)
      if(end>0)acc[0]+=y1
      for(let i=1;i<end;i++){const y=c1*y1-c2*y2;acc[i]+=y;y2=y1;y1=y}
    }
    add(p.amp,p.t60)
    // A rise is the same partial minus a faster-decaying copy, so it starts from zero.
    if(p.rise)add(-p.amp,6.907755/(6.907755/p.t60+3/p.rise))
  }
  for(const b of v.noise??[]){
    const end=Math.min(n,Math.ceil(b.decay*9*sr)),k=Math.exp(-1/(b.decay*sr))
    const lp=1-Math.exp(-2*Math.PI*Math.min(b.high,nyquist)/sr),hp=Math.exp(-2*Math.PI*b.low/sr)
    let env=b.level,low=0,prev=0,high=0
    for(let i=0;i<end;i++){
      const x=rand()*2-1
      low+=lp*(x-low)
      high=hp*(high+low-prev);prev=low
      acc[i]+=high*env*3
      env*=k
    }
  }
  if(v.tremolo){
    const {rate,depth,delay}=v.tremolo,dw=2*Math.PI*rate/sr,ramp=1/(.25*sr)
    let d=0
    const start=Math.round(delay*sr)
    for(let i=start;i<n;i++){
      d=Math.min(1,d+ramp)
      acc[i]*=1-depth*d*(.5-.5*Math.cos(dw*(i-start)))
    }
  }
  if(v.swell){
    const k=Math.min(n,Math.round(v.swell*sr))
    for(let i=0;i<k;i++)acc[i]*=.5-.5*Math.cos(Math.PI*i/k)
  }
  // DC blocker (one-pole high-pass near 8 Hz), then onset and tail windows.
  const R=1-2*Math.PI*8/sr
  let x1=0,y1=0
  for(let i=0;i<n;i++){const y=acc[i]-x1+R*y1;x1=acc[i];y1=y;acc[i]=y}
  const fade=Math.max(1,Math.round(m.fadeIn*sr))
  for(let i=0;i<Math.min(fade,n);i++)acc[i]*=.5-.5*Math.cos(Math.PI*i/fade)
  // Tail: an exponential window that reaches exactly zero at the last sample.
  const tail=Math.min(Math.round(n*.3),Math.round(.6*sr)),kk=5,ek=Math.exp(-kk)
  for(let j=0;j<tail;j++){
    const x=(j+1)/tail
    acc[n-tail+j]*=(Math.exp(-kk*x)-ek)/(1-ek)
  }
  acc[n-1]=0
  let peak=0
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(acc[i]))
  const norm=peak>0?normalPeak/peak:1
  const out=new Float32Array(n)
  for(let i=0;i<n;i++)out[i]=acc[i]*norm
  const block=Math.round(sr/envelopeRate),env=new Float32Array(Math.ceil(n/block))
  for(let b=0;b<env.length;b++){
    let p=0
    for(let i=b*block,e=Math.min(n,i+block);i<e;i++)p=Math.max(p,Math.abs(out[i]))
    env[b]=p
  }
  let s=0
  const r=Math.min(n,Math.round(.3*sr))
  for(let i=0;i<r;i++)s+=out[i]*out[i]
  return {channels:[out],sampleRate:sr,scale:peak,envelope:env,envelopeRate,rms:Math.sqrt(s/r)}
}

// ---------- Bank: lazy rendering, caching and pre-warming of AudioBuffers ----------

// The samples live only in the AudioBuffer; the entry keeps the note's metadata.
export type NoteInfo=Omit<RenderedNote,'channels'>
export interface BankEntry {key:string;model:SoundModel;midi:number;layer:number;buffer:AudioBuffer;note:NoteInfo;bytes:number}
export interface BankOptions {
  // Memory ceiling for cached sample data (least recently used notes are dropped first).
  budgetBytes?:number
  // 1 renders every key; 2 or 3 renders every 2nd/3rd key and repitches neighbours.
  stride?:number
  // Render a missing note synchronously at strike time (about 1-25 ms each; see docs), at most
  // syncBudgetMs of rendering per 100 ms so a cold dense chord cannot stall the scheduler.
  syncRender?:boolean
  syncBudgetMs?:number
  // Store band-limited notes at 1/2 or 1/4 rate (see renderNote). Default true.
  reduceRate?:boolean
}
type BufferFactory={sampleRate:number;createBuffer(channels:number,length:number,sampleRate:number):AudioBuffer}
// Default ceiling: phones and low-memory devices keep less.
export function defaultBudgetBytes(d:{mobile?:boolean;memory?:number}={}){
  return (d.mobile||(d.memory??8)<4?96:256)*2**20
}
export class InstrumentBank {
  ctx:BufferFactory
  budgetBytes:number
  stride:number
  syncRender:boolean
  syncBudgetMs:number
  reduceRate:boolean
  private sync={from:-Infinity,spent:0}
  bytes=0
  renders=0
  renderMs=0
  cache=new Map<string,BankEntry>()
  pending=new Map<string,{model:SoundModel;midi:number;layer:number}>()
  private draining=false
  constructor(ctx:BufferFactory,o:BankOptions={}){
    this.ctx=ctx
    this.budgetBytes=o.budgetBytes??defaultBudgetBytes()
    this.stride=Math.max(1,Math.round(o.stride??1))
    this.syncRender=o.syncRender??true
    this.syncBudgetMs=o.syncBudgetMs??16
    this.reduceRate=o.reduceRate??true
  }
  // The rendered key that stands for a (possibly fractional, out-of-range) pitch.
  anchor(midi:number){
    const s=this.stride,base=lowestKey
    return clampTo(base+Math.round((midi-base)/s)*s,lowestKey,highestKey)
  }
  key(model:SoundModel,midi:number,layer:number){return `${model}|${midi}|${layer}|${this.ctx.sampleRate}`}
  get(model:SoundModel,midi:number,layer:number){
    const k=this.key(model,midi,layer),e=this.cache.get(k)
    if(e){this.cache.delete(k);this.cache.set(k,e)}
    return e
  }
  render(model:SoundModel,midi:number,layer:number):BankEntry{
    const hit=this.get(model,midi,layer)
    if(hit)return hit
    const t0=now()
    if(isBed(model)){
      const job=this.bedJob(model,midi)
      for(;;){const step=job.next();if(step.done)return this.store(model,midi,layer,step.value,now()-t0)}
    }
    const note=renderNote(model,midi,layer,this.ctx.sampleRate,{reduceRate:this.reduceRate})
    return this.store(model,midi,layer,note,now()-t0)
  }
  private bedJob(model:BedSound,midi:number){return renderBed(model,noteHz(midi),this.ctx.sampleRate,lcg(seed(model,midi)))}
  private store(model:SoundModel,midi:number,layer:number,{channels,...note}:RenderedNote,ms:number):BankEntry{
    // The buffer keeps the note's own rate; playback resamples reduced-rate notes.
    const buffer=this.ctx.createBuffer(channels.length,channels[0].length,note.sampleRate)
    channels.forEach((c,i)=>buffer.copyToChannel(c,i))
    const key=this.key(model,midi,layer),bytes=channels.length*channels[0].length*4
    const e:BankEntry={key,model,midi,layer,buffer,note,bytes}
    this.cache.set(key,e)
    this.pending.delete(key)
    this.bytes+=bytes
    this.renders++
    this.renderMs+=ms
    this.evict(key)
    return e
  }
  // Forget every note of one sound (a superseded draft in the Sound designer), queued ones too.
  drop(model:SoundModel){
    for(const [k,e] of this.cache)if(e.model===model){this.cache.delete(k);this.bytes-=e.bytes}
    for(const [k,p] of this.pending)if(p.model===model)this.pending.delete(k)
  }
  // Drop least recently used notes until within budget (never the one just made).
  evict(keep?:string){
    for(const [k,e] of this.cache){
      if(this.bytes<=this.budgetBytes)break
      if(k===keep)continue
      this.cache.delete(k)
      this.bytes-=e.bytes
    }
  }
  // Buffer and playback rate for a strike. Order: the anchor key at the wanted layer; a
  // synchronous render (if allowed and within the sync budget); otherwise the note is queued
  // and any cached layer of the anchor or a cached neighbour within two semitones stands in,
  // repitched. Undefined when nothing is cached: the caller falls back to oscillators.
  resolve(model:SoundModel,midi:number,velocity:number):{entry:BankEntry;rate:number}|undefined{
    const layer=layerFor(velocity),a=this.anchor(midi)
    const at=(key:number)=>{
      const e=this.get(model,key,layer)??this.get(model,key,1)??this.get(model,key,2)??this.get(model,key,0)
      return e&&{entry:e,rate:2**((midi-key)/12)}
    }
    const exact=at(a)
    if(exact&&exact.entry.layer===layer)return exact
    if(this.syncRender){
      const t=now()
      if(t-this.sync.from>100)this.sync={from:t,spent:0}
      if(this.sync.spent<this.syncBudgetMs){
        const entry=this.render(model,a,layer)
        this.sync.spent+=now()-t
        return {entry,rate:2**((midi-a)/12)}
      }
    }
    this.request(model,a,layer)
    if(exact)return exact
    for(const d of [1,-1,2,-2]){const n=at(a+d);if(n)return n}
    return undefined
  }
  request(model:SoundModel,midi:number,layer:number){
    const k=this.key(model,midi,layer)
    if(!this.cache.has(k)&&!this.pending.has(k)&&this.job?.key!==k)this.pending.set(k,{model,midi,layer})
    void this.drain()
  }
  // Render a scene's pitch set ahead of time in idle slices, so the UI never stalls.
  prewarm(notes:{model:SoundModel;midi:number}[],layers:number[]=[0,1,2]){
    for(const {model,midi} of notes)for(const l of layers)this.request(model,this.anchor(midi),l)
    return this.drain()
  }
  // A listener is waiting for these notes: render them ahead of the queue, without waiting for the page to be idle
  // (a busy page gives one short slice every 250 ms). Resolves once they are done, whatever else is queued.
  soon(model:SoundModel,notes:number[],layer:number):Promise<void>{
    const keys=notes.map(midi=>{const a=this.anchor(midi);this.request(model,a,layer);return this.key(model,a,layer)})
    return this.first(keys)
  }
  // The same for the first n struck notes already queued.
  ahead(n:number){return this.first([...this.pending].filter(([,p])=>!isBed(p.model)).slice(0,n).map(([k])=>k))}
  private first(keys:string[]):Promise<void>{
    const first=keys.flatMap(k=>{const p=this.pending.get(k);return p?[[k,p] as const]:[]})
    this.pending=new Map([...first,...this.pending])
    if(!keys.some(k=>this.waiting(k)))return Promise.resolve()
    return new Promise(done=>this.soonWaiters.push({keys,done}))
  }
  private waiting(key:string){return this.pending.has(key)||this.job?.key===key}
  private soonWaiters:{keys:string[];done:()=>void}[]=[]
  private idleWaiters:(()=>void)[]=[]
  // A bed's loop being rendered: it takes 5-15 ms on a laptop and several times that on a phone, so it runs over several idle slices.
  private job?:{key:string;model:BedSound;midi:number;layer:number;run:Generator<void,RenderedNote>;ms:number}
  drain():Promise<void>{
    const done=new Promise<void>(r=>this.idleWaiters.push(r))
    if(this.draining)return done
    this.draining=true
    const step=(deadline?:{timeRemaining():number})=>{
      const until=now()+Math.max(this.soonWaiters.length?16:4,Math.min(12,deadline?.timeRemaining()??8))
      do{
        const job=this.job
        if(job){
          const t=now(),step=job.run.next()
          job.ms+=now()-t
          if(step.done){this.job=undefined;if(!this.cache.has(job.key))this.store(job.model,job.midi,job.layer,step.value,job.ms)}
          continue
        }
        const next=this.pending.entries().next()
        if(next.done)break
        const [k,{model,midi,layer}]=next.value
        this.pending.delete(k)
        if(isBed(model))this.job={key:k,model,midi,layer,run:this.bedJob(model,midi),ms:0}
        else this.render(model,midi,layer)
      }while(now()<until)
      this.soonWaiters=this.soonWaiters.filter(w=>w.keys.some(k=>this.waiting(k))||void w.done())
      if(this.soonWaiters.length)setTimeout(step,0)
      else if(this.pending.size||this.job)idle(step)
      else{this.draining=false;for(const r of this.idleWaiters.splice(0))r()}
    }
    idle(step)
    return done
  }
}
function now(){return typeof performance!=='undefined'?performance.now():Date.now()}
function idle(fn:(d?:{timeRemaining():number})=>void){
  const g=globalThis as {requestIdleCallback?:(cb:(d:{timeRemaining():number})=>void,o?:{timeout:number})=>number}
  if(g.requestIdleCallback)g.requestIdleCallback(fn,{timeout:250})
  else setTimeout(()=>fn(),0)
}

// ---------- Playback: one buffer source and one gain per strike ----------

export interface NoteRequest {
  instrument:SoundModel
  midi:number
  // 0..~1.2: picks the velocity layer (timbre). Loudness comes from `gain`.
  velocity:number
  // Linear peak gain of the strike.
  gain:number
  // Multiply gain by the note's pre-normalisation peak (scale / normalPeak), restoring the
  // model's absolute level: used for Body, whose register weight is baked in.
  absolute?:boolean
  // -1..1; omit to connect straight to the destination (the Mixer's per-strike panner).
  pan?:number
  when:number
  // Optional extra onset ramp (s.attack); the buffer already has its own 1-3 ms fade-in.
  attackSeconds?:number
  // Damper: from when+gateSeconds the note falls with time constant releaseSeconds.
  gateSeconds?:number
  releaseSeconds?:number
  onended?:()=>void
}
export interface VoiceHandle {
  source:AudioBufferSourceNode
  gain:GainNode
  start:number
  end:number
  entry:BankEntry
  // Estimated amplitude at time t (buffer envelope x gain x damper), for choosing what to retire.
  level(t:number):number
  // Fade from the current level without a click; a voice that has not started just stops.
  release(t:number,tc?:number):void
  stop(t:number):void
}
type PlayContext={currentTime:number;createBufferSource():AudioBufferSourceNode;createGain():GainNode;createStereoPanner():StereoPannerNode}
export function playNote(ctx:PlayContext,bank:InstrumentBank,r:NoteRequest,destination:AudioNode):VoiceHandle|undefined{
  const found=bank.resolve(r.instrument,r.midi,r.velocity)
  if(!found)return undefined
  const {entry,rate}=found
  const source=ctx.createBufferSource(),g=ctx.createGain()
  source.buffer=entry.buffer
  if(rate!==1)source.playbackRate.value=rate
  const when=r.when,attack=r.attackSeconds??0,gain=r.gain*(r.absolute?entry.note.scale/normalPeak:1)
  const p=g.gain
  if(attack>.004){p.setValueAtTime(0,when);p.linearRampToValueAtTime(gain,when+attack)}
  else p.setValueAtTime(gain,when)
  const natural=when+entry.buffer.duration/rate
  let end=natural
  const tc=Math.max(.01,r.releaseSeconds??.12),gate=r.gateSeconds
  if(gate!==undefined&&Number.isFinite(gate)&&when+gate+tc*7<natural){
    p.setTargetAtTime(0,when+Math.max(attack,gate),tc)
    end=when+Math.max(attack,gate)+tc*7
  }
  let tail:AudioNode=g
  let pan:StereoPannerNode|undefined
  if(r.pan!==undefined){pan=ctx.createStereoPanner();pan.pan.value=r.pan;tail.connect(pan);tail=pan}
  source.connect(g)
  tail.connect(destination)
  source.onended=()=>{source.disconnect();g.disconnect();pan?.disconnect();r.onended?.()}
  source.start(when)
  source.stop(end)
  let released:{at:number;from:number;tc:number}|undefined
  const handle:VoiceHandle={source,gain:g,start:when,end,entry,
    level(t){
      if(t<when)return gain
      if(t>=handle.end)return 0
      const env=entry.note.envelope,i=Math.min(env.length-1,Math.floor((t-when)*rate*entry.note.envelopeRate))
      let lvl=gain*(env[i]/normalPeak)
      if(gate!==undefined&&t>when+gate)lvl*=Math.exp(-(t-when-gate)/tc)
      if(released)lvl=Math.min(lvl,released.from*Math.exp(-(t-released.at)/released.tc))
      return lvl
    },
    release(t,rtc=.025){
      if(when>t){try{source.stop(t)}catch{/* already stopped */}handle.end=t;return}
      released={at:t,from:handle.level(t),tc:rtc}
      hold(p,t)
      p.setTargetAtTime(0,t,rtc)
      handle.end=Math.min(handle.end,t+rtc*8)
      try{source.stop(handle.end)}catch{/* already stopped */}
    },
    stop(t){try{source.stop(t)}catch{/* already stopped */}handle.end=Math.min(handle.end,t)}
  }
  return handle
}
// A curve on a parameter, remembered so hold() can stop inside it.
const playingCurves=new WeakMap<AudioParam,{values:Float32Array;start:number;length:number}>()
export function playCurve(p:AudioParam,values:Float32Array<ArrayBuffer>,start:number,length:number){
  p.setValueCurveAtTime(values,start,length)
  playingCurves.set(p,{values,start,length})
}
// Hold a parameter at its current value; follow it only with setTargetAtTime (shared with audio.ts).
// Chrome's cancelAndHoldAtTime inside a curve already playing can crash the page (a failed check on its
// audio thread), so there the curve is cancelled and its level at t set instead.
export function hold(p:AudioParam,t:number){
  const c=playingCurves.get(p)
  playingCurves.delete(p)
  if(c&&t>=c.start&&t<c.start+c.length){
    const x=(t-c.start)/c.length*(c.values.length-1),i=Math.floor(x),from=c.values[i]
    p.cancelScheduledValues(t)
    p.setValueAtTime(from+((c.values[i+1]??from)-from)*(x-i),t)
    return
  }
  const q=p as AudioParam&{cancelAndHoldAtTime?:(t:number)=>AudioParam}
  if(q.cancelAndHoldAtTime)q.cancelAndHoldAtTime(t)
  else{const v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t)}
}
