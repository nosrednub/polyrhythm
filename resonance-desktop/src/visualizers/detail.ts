// Detail (Visuals): how much the stage draws. Full and Light are fixed; Auto starts at Full and
// steps down while frames run long, then probes back up. A device setting, kept on this
// device and never in a scene, so a shared scene looks its best wherever it opens.
export const detailModes=['Auto','Full','Light'] as const
export type DetailMode=typeof detailModes[number]
const detailKey='resonance.detail.v1'
// Levels 0 (Full) to 3 (Light). What each level draws, per index. In Playwright's headless shell
// (software raster) at phone size under a 4x CPU throttle, the pixel ratio and the background
// (currents, waves, stars) each cost about half the frame and the flower almost nothing, so the
// background goes first, then the pixel ratio; the flower only dims sooner. Real phones raster
// on the GPU and may differ.
export const detailLevels=4
export const detailCaps={
  // Bass current filaments and harmony waves (orbits.ts), and the share of stars drawn.
  filaments:[38,19,12,12],waves:[44,22,14,14],stars:[1,.6,.4,.4],
  // Device pixel ratio cap on touch screens.
  touchDpr:[2,2,1.5,1],
  // Conversation: every seed is drawn; the newest `seedKeep` at full strength, the next
  // `seedFade` dimming and shrinking to `seedFloor`, where the oldest stay, so the flower
  // keeps its shape.
  seedKeep:[89,89,55,34],seedFade:[55,55,34,21],seedFloor:[.3,.3,.22,.18],
  // Canon reflections, for the newest notes only.
  reflections:[89,89,55,34],
  // Faint attention threads, and how far back the threads look for them.
  threads:[14,14,8,5],threadReach:[89,89,55,34],
  // Lattice note names and dots.
  latticeNames:[true,true,false,false],latticeDots:[true,true,true,false],
  // Harmonograph: the most points a pen's line is sampled at, a drawing.
  penPoints:[1600,1600,1100,700],
  // Plate: grains of sand, the grid its nodal lines are traced on, and the most struck
  // patterns whose lines glow at once (the newest).
  grains:[6000,4000,2500,1200],plateGrid:[96,80,64,48],plateGlows:[4,3,2,1],
  // Seeds: whether the gold lattice between seeds and the faint sockets of the head are drawn
  // (the seeds themselves always are).
  seedLines:[true,true,false,false],seedSockets:[true,true,true,false],
  // Epicycles: the points the pen's path is sampled at each period, and whether each arm's
  // faint circle is drawn (the arms and the figure always are).
  armPoints:[2400,2000,1400,900],armCircles:[true,true,true,false],
  // Farey: the most circles drawn, the simplest fractions first.
  fareyBeads:[600,420,260,140],
  // Ringing: the points each strand is drawn from between two strikes.
  ringPoints:[10,8,6,4],
  // Seed spirals: the most arms lit at once (the newest strikes) and meetings drawn.
  seedArms:[10,10,5,2],seedMeets:[3,3,2,1]
}
export const detailSetting={mode:readDetail()}
// Alignment glow (the timeline under the stage): a soft ring on the stage as every voice
// meets. A choice of this device, off unless chosen, so every scene looks as before.
const alignGlowKey='resonance.alignGlow'
export const alignGlow={on:readAlignGlow()}
function readAlignGlow(){
  if(typeof document==='undefined')return false
  try{return localStorage.getItem(alignGlowKey)==='1'}catch{return false}
}
export function writeAlignGlow(on:boolean){
  alignGlow.on=on
  try{if(on)localStorage.setItem(alignGlowKey,'1');else localStorage.removeItem(alignGlowKey)}catch{/* storage is optional */}
}
// Hold still (Visuals and the stage): the figure stops turning, on this device, while the music and its
// notes go on. Starts on where the system asks for reduced motion. editing: Edit shapes is open, so the
// figure faces the front under its flat handles.
const stillKey='resonance.holdStill'
export const holdStill={on:readStill(),editing:false}
function readStill(){
  if(typeof document==='undefined')return false
  try{const v=localStorage.getItem(stillKey);if(v)return v==='1'}catch{/* storage is optional */}
  return !!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches
}
// The stage's button and the panel's follow each other.
const stillWatchers=new Set<()=>void>()
export const watchStill=(tell:()=>void)=>{stillWatchers.add(tell);return ()=>{stillWatchers.delete(tell)}}
export function writeStill(on:boolean){
  holdStill.on=on;stillWatchers.forEach(tell=>tell())
  try{localStorage.setItem(stillKey,on?'1':'0')}catch{/* storage is optional */}
}
export function readDetail():DetailMode{
  // Outside a page (the engine tests) there is no device to remember.
  if(typeof document==='undefined')return 'Auto'
  try{const v=localStorage.getItem(detailKey);return detailModes.includes(v as DetailMode)?v as DetailMode:'Auto'}catch{return 'Auto'}
}
export function writeDetail(mode:DetailMode){
  detailSetting.mode=mode
  try{if(mode==='Auto')localStorage.removeItem(detailKey);else localStorage.setItem(detailKey,mode)}catch{/* storage is optional */}
}
// Auto: fed the time between frames (ms). Every `window` frames the median is compared with
// the budget: over it, one step down. While within it, after `probe` ms one step back up;
// if that step goes over again at once, back down, and the next probe waits twice as long
// (up to two minutes). Steps that gain nothing carry on down; if even Light gains nothing (a
// display that runs at 30 Hz, say) it goes back to Full and takes that frame time as the
// display's own. Gaps over 250 ms (a hidden tab, a pause in drawing) are ignored. Pure
// arithmetic on the deltas: no clocks of its own.
export class DetailGovernor {
  level=0
  budget=22
  window=30
  probe=6000
  private deltas:number[]=[]
  private t=0
  private changed=0
  private down?:{from:number}
  private up?:{at:number}
  private floor=0
  mode:()=>DetailMode
  constructor(mode:()=>DetailMode=()=>detailSetting.mode){this.mode=mode}
  current(){const m=this.mode();return m==='Full'?0:m==='Light'?detailLevels-1:this.level}
  feed(dt:number){
    if(!(dt>0&&dt<250))return this.current()
    this.t+=dt
    if(this.mode()!=='Auto')return this.current()
    this.deltas.push(dt)
    if(this.deltas.length<this.window)return this.level
    const sorted=this.deltas.sort((a,b)=>a-b),m=sorted[sorted.length>>1]
    this.deltas=[]
    const over=m>this.budget&&!(this.floor&&m<=this.floor*1.1)
    if(this.down){
      // A window after a step down: did drawing less help at all?
      if(m<this.down.from*.9||!over)this.down=undefined
      else if(this.level>=detailLevels-1){
        this.floor=this.down.from;this.level=0;this.down=undefined;this.changed=this.t
        return this.level
      }
    }
    if(over){
      if(this.up&&this.t-this.up.at<=this.probe/2)this.probe=Math.min(120000,this.probe*2)
      this.up=undefined
      if(this.level<detailLevels-1){this.level++;this.changed=this.t;this.down??={from:m}}
    }else{
      if(this.up&&this.t-this.up.at>this.probe/2)this.up=undefined
      if(this.level>0&&this.t-this.changed>=this.probe){this.level--;this.changed=this.t;this.up={at:this.t}}
    }
    return this.level
  }
}
