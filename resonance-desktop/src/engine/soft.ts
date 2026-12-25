// Softer high notes (Mix, kept on the device): each strike from A5 up starts more slowly and passes a low-pass of its
// own, more so the higher it is. Loaded when first switched on; the Mixer (audio.ts trigger) asks for every strike.
//
// Measured dry (window.highs in scripts/mixer.html): around C6 what bites in 2.5-6 kHz is a note's 3rd and 4th partials,
// strongest in the harps and pianos. Towards C7 it is the note itself, near 2 kHz and heard about 3 dB louder than one
// two octaves down on the original sounds, so there the low-pass leans on the note too. Everything up to G#5 is left alone.
export type Softness='Soft'|'Softest'
// The low-pass from D6 up, Hz, how near a still higher note may come to it, and the shortest attack at C7, ms.
// The attack grows from nothing below A5, quickly at first: half of it by C6.
const depths={Soft:[2200,1.2,24],Softest:[1500,.9,34]}
const from=81
export type Softened={node:BiquadFilterNode;attack:number;glow:number}
export function soften(much:Softness){
  const [low,near,slowest]=depths[much]
  return (ctx:BaseAudioContext,midi:number):Softened|undefined=>{
    if(midi<from)return
    const hz=440*2**((midi-69)/12),cut=Math.max(low*2**(1.5*Math.max(0,86-midi)/5),near*hz),node=ctx.createBiquadFilter()
    node.type='lowpass';node.frequency.value=Math.min(cut,ctx.sampleRate*.44)
    // In dB for a low-pass: no peak at the corner.
    node.Q.value=-3
    // glow: what the same low-pass leaves of the note's octave, for its Shimmer.
    return {node,attack:slowest*Math.sqrt(Math.min(1,(midi-80)/16)),glow:1/Math.hypot(1,(2*hz/cut)**2)}
  }
}
