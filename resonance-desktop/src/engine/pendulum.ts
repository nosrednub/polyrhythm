import type {Instrument} from './score.ts'
import {talkHash} from './iris.ts'

// Harmonograph (docs/compositions/pendulum-garden.md): a scene kind of its own,
// like Conversation. A Victorian harmonograph draws with damped pendulums. Each
// pen's x and y are each a sum of two damped sinusoids: a lateral pendulum on
// its own axis and a rotary pendulum that moves both axes in a circle,
//   x(t) = e^(−d·t)·sin(wx·t + px) + r·e^(−dr·t)·sin(wr·t + pr)
//   y(t) = e^(−d·t)·sin(wy·t + py) ± r·e^(−dr·t)·cos(wr·t + pr).
// The lateral swings are a musical ratio a:b (octave, fifth, fourth, thirds);
// a detune of whole or half turns of the figure a drawing makes it rotate.
// The pen strikes where x or y crosses zero (or turns), found exactly per
// drawing: the lateral term dominates (r is small), so one root lies between
// each pair of its extremes, and a fixed number of bisections finds it. Every
// drawing then fades toward the centre and the pendulums are swung again with
// the next ratios and phases of a fixed seeded sequence. This module is the
// arithmetic only: no imports but types and iris.ts's hash, so score.ts can
// build presets from it at load.
export interface PenPart {sound?:Instrument|'Inherit';volume?:number;pan?:number;muted?:boolean}
// Parts, by index: four pens, the bass pen and the bed.
export const penParts=['Pen 1','Pen 2','Pen 3','Pen 4','Bass pen','Bed'] as const
export const maxPens=4,penBassPart=4,penBedPart=5
// Strike lanes: lane 2p is pen p's x (low), 2p+1 its y (high); then the bass pen and the bed.
export const penBassLane=8,penBedLane=9,penLanes=10
export const penPartOf=(lane:number)=>lane<penBassLane?lane>>1:lane-4
// Strikes of one lane in one drawing are numbered from n·penStride (k), so a
// strike decodes its drawing from k alone.
export const penStride=4096
// The ratio table: the lateral pendulums of a pen swing a:b times.
export const penRatios=[{a:1,b:2,name:'Octave'},{a:2,b:3,name:'Fifth'},{a:3,b:4,name:'Fourth'},{a:4,b:5,name:'Major third'},{a:5,b:6,name:'Minor third'}] as const
// Ratios (Rhythm): which entries of the table the pens draw from.
export const ratioSets:{name:string;use:number[]}[]=[
  {name:'Fifths and fourths',use:[1,2]},{name:'Perfect',use:[0,1,2]},{name:'Thirds',use:[3,4]},
  {name:'Every ratio',use:[0,1,2,3,4]},{name:'Octaves',use:[0]},{name:'Fifths',use:[1]}]
export const strikeModes=['Crossings','Turns'] as const
export const lineFades=['Short','Long','Whole drawing'] as const
export const penSymmetries=[1,2,3,6] as const
export const drawingPeriods=[60,72,90,96,120,150,180] as const
export const penDetunes=[0,.5,1,1.5,2,3] as const
export interface Harmonograph {
  // Pens drawing at once (1–4).
  pens:number
  // Ratios: a ratioSets name.
  ratios:string
  // Turns of each figure a drawing (0, ½, 1, 1½, 2 or 3); each pen turns its own way.
  detune:number
  // Seconds a drawing, from one swing to the next (one chord).
  period:number
  // Strike at crossings of the centre lines (absent) or at the turns.
  strike?:typeof strikeModes[number]
  // The bass pen: a slow pendulum striking the chord's bass at each turn.
  bass:boolean
  // Pen register, MIDI.
  low:number;high:number
  // The first drawing's seed; each later one takes the next in a fixed sequence.
  seed:number
  // Drawing only: the rig (absent shows it), line fade (absent Long), line width
  // (px, absent 1.2) and symmetry (copies round the centre, absent 1).
  rig?:boolean;fade?:typeof lineFades[number];width?:number;symmetry?:number
  // Per part sound, level, pan and mute; soloPart plays one part alone.
  parts?:Record<number,PenPart>;soloPart?:number
}
export const penPartDefaults:Required<PenPart>[]=[
  {sound:'Vibraphone',volume:56,pan:-38,muted:false},
  {sound:'Singing Bowl',volume:50,pan:32,muted:false},
  {sound:'Vibraphone',volume:46,pan:-12,muted:false},
  {sound:'Singing Bowl',volume:42,pan:56,muted:false},
  {sound:'Warm Bass',volume:60,pan:0,muted:false},
  {sound:'Soft Pad',volume:32,pan:0,muted:false}
]
export const harmonographDefaults:Harmonograph={pens:3,ratios:'Fifths and fourths',detune:1,period:96,bass:true,low:55,high:86,seed:1}

// A damped sinusoid a·e^(−d·t)·sin(w·t+p), t in seconds from the swing.
export interface Swing {a:number;w:number;p:number;d:number}
export function swingAt(s:Swing,t:number){return s.a*Math.exp(-s.d*t)*Math.sin(s.w*t+s.p)}
// Its slope is a damped sinusoid too: a·√(w²+d²)·e^(−d·t)·sin(w·t+p+φ), φ=atan2(w,−d).
export function swingSlope(s:Swing):Swing{return {a:s.a*Math.hypot(s.w,s.d),w:s.w,p:s.p+Math.atan2(s.w,-s.d),d:s.d}}
const sumAt=(terms:Swing[],t:number)=>{let v=0;for(const s of terms)v+=swingAt(s,t);return v}
// The zeros of terms[0]+terms[1]+… in [t0, t1), in order. terms[0] dominates:
// at each extreme of terms[0] the others are smaller (penSwing keeps r small),
// so each stretch between two of its extremes holds one sign change, and a
// fixed 60 bisections place it to a few ulps. Extremes of a·e^(−dt)·sin(θ) sit
// at θ = atan(w/d) + mπ.
export function penRoots(terms:Swing[],t0:number,t1:number):number[]{
  const lead=terms[0],out:number[]=[]
  const first=Math.atan(lead.w/lead.d)
  const theta0=lead.w*t0+lead.p,theta1=lead.w*t1+lead.p
  const edges=[t0]
  for(let m=Math.ceil((theta0-first)/Math.PI);first+m*Math.PI<theta1;m++){
    const t=(first+m*Math.PI-lead.p)/lead.w
    if(t>t0)edges.push(t)
  }
  edges.push(t1)
  let lo=edges[0],flo=sumAt(terms,lo)
  for(let j=1;j<edges.length;j++){
    const hi=edges[j],fhi=sumAt(terms,hi)
    if(flo===0){if(lo<t1)out.push(lo)}
    else if(fhi!==0&&(flo<0)!==(fhi<0)){
      let a=lo,b=hi,fa=flo
      for(let it=0;it<60;it++){
        const mid=(a+b)/2,fm=sumAt(terms,mid)
        if(fm===0){a=b=mid;break}
        if((fm<0)===(fa<0)){a=mid;fa=fm}else b=mid
      }
      const root=(a+b)/2
      if(root<t1)out.push(root)
    }
    lo=hi;flo=fhi
  }
  return out
}

// One pen in one drawing: its ratio, its swings and its cycles a drawing.
export interface PenSwing {ratio:number;fx:number;fy:number;fr:number;x:Swing[];y:Swing[];env:number}
// One drawing: the pens, the bass pendulum, the length D and the quiet time
// (seconds from the swing after which the pendulums are too low to strike).
export interface PenDrawing {n:number;seed:number;D:number;quiet:number;pens:PenSwing[];bass:Swing}
// Strike floor: a pen stops striking once its swing falls to this share of the
// first; the drawing reaches it at 90% of its length, then shrinks quietly.
export const penFloor=.2,penQuiet=.9
// About a quarter of a cycle a second for each pen (its x and y together), so
// three pens strike about 1.3 times a second, calmer as they fade.
const penPace=.3,penRotary=.18
const penUnit=(h:number,j:number)=>talkHash(h,j)/4294967296
export function penSeed(c:Harmonograph,n:number){return talkHash(c.seed,n,0x5eed)%100000}
export function ratioSetOf(c:Harmonograph){return (ratioSets.find(r=>r.name===c.ratios)??ratioSets[0]).use}
export function penDrawing(c:Harmonograph,n:number):PenDrawing{
  const D=c.period,seed=penSeed(c,n),quiet=penQuiet*D
  const d=Math.log(1/penFloor)/quiet,use=ratioSetOf(c),cycles=Math.max(4,Math.round(penPace*D))
  // Ratios: a seeded order of the allowed set, so the pens differ when they can.
  const order=use.map((r,j)=>({r,key:talkHash(seed,j,7)})).sort((a,b)=>a.key-b.key||a.r-b.r).map(o=>o.r)
  // A phase a sixth to a third of a turn past a quarter, so no axis starts on its
  // centre line or at a turn: every strike sits well inside its drawing.
  const phase=(j:number)=>Math.PI/6+Math.PI/6*penUnit(seed,j)+Math.PI/2*(talkHash(seed,j,3)%4)
  const pens=Array.from({length:Math.max(1,Math.min(maxPens,c.pens))},(_,p):PenSwing=>{
    const ratio=order[p%order.length],{a,b}=penRatios[ratio]
    const u=Math.max(1,Math.round(cycles/(a+b))),spin=talkHash(seed,p,11)%2?1:-1
    // The faster axis alternates, so pens differ in shape as well as ratio.
    const swap=talkHash(seed,p,13)%2===1
    const fx=(swap?b:a)*u,fy=(swap?a:b)*u+spin*c.detune,fr=(fx+fy)/2
    const w=(f:number)=>2*Math.PI*f/D,pr=phase(10*p+3),turn=talkHash(seed,p,17)%2?1:-1
    return {ratio,fx,fy,fr,env:d,
      x:[{a:1,w:w(fx),p:phase(10*p),d},{a:penRotary,w:w(fr),p:pr,d:1.6*d}],
      y:[{a:1,w:w(fy),p:phase(10*p+1),d},{a:penRotary,w:w(fr),p:pr+turn*Math.PI/2,d:1.6*d}]}
  })
  // The bass pendulum: three swings a drawing, starting at a turn, so it turns
  // at exactly every sixth of the drawing (phase −atan(d/w) puts its extremes
  // at w·t = mπ).
  const wb=2*Math.PI*3/D
  return {n,seed,D,quiet,pens,bass:{a:1,w:wb,p:Math.PI/2-Math.atan(d/wb),d}}
}
