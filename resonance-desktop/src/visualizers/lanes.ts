import {note,baseVoices,laneGroup,ladderLane,type Score,type Geometry} from '../engine/score.ts'
import {rate,pathCircle,orbitShape,phase,turns} from '../engine/rhythm.ts'
import {outline} from './ensemble.ts'

// Bass voices get their own lane in every individual-voices view: larger,
// drawn behind the melody, away from the melody's strike line. Lanes only
// move drawing. Timing never reads them, so the drawn strike point is
// always lanePoint() of the voice's phase, the same function for the body,
// its target diamonds, countdown rings and impacts.

// A rigid drawing transform: rotate by angle, then move to (x,y).
export interface Frame {x:number;y:number;angle:number}
export interface Lane {
  // 0 for melody voices; a bass voice's weight, .35 to 1, grows as it sits
  // lower under the melody and turns more slowly than it.
  bass:number
  frame?:Frame
  // Orbits: centre and radii.
  cx:number;cy:number;r:number;ry:number
  // Orbits with an Orbit path: the outline its voices walk in place of the ellipse.
  path?:OrbitPath
  // Pendulums: rod length and swing amplitude in radians.
  length:number;swing:number
  // Strings and Cascade: the vertical line, and where Cascade drops land.
  x:number;floor:number
  // Lissajous: size and phase offset, in half turns.
  scale:number;shift:number
  // Ripples: pool centre and size.
  pool:[number,number];poolRadius:number
  // Melody voices: the lane's place, innermost first (copies that share
  // rings share it); -1 for bass lanes.
  slot:number
  // Spokes (spokeLanes): the spoke's angle, the band's outer edge (the rim,
  // where the play point strikes) and its length inward.
  spoke?:number;rim?:number;depth?:number
  // Plate (plateLanes): the voice's mode on the plate (an index into plateModes in
  // plate.ts); the wheel is cx, cy and r, and spoke is the direction from the wheel's
  // centre to where it touches the plate.
  mode?:number
  // Seeds (seedLanes): the voice's run of the one spiral, seeds seedFrom to
  // seedFrom + seedCount − 1, filled over seedTurns turns (its turns a cycle), and the
  // spiral's spacing, a seed's distance from the centre being seedUnit·√(index + ½).
  // seedShift is the voice's starting angle (a share of a turn), so its run restarts at the
  // reunion, not before it.
  seedFrom?:number;seedCount?:number;seedTurns?:number;seedUnit?:number;seedShift?:number
  // Epicycles (epicycles.ts epicycleLanes, built at a beat): the arm's joint is cx, cy (the tip
  // of the arm inside it), its length r; spin 1 turns forward, −1 back; arm, its place in the chain.
  spin?:number;arm?:number
  // Billiards (billiards.ts billiardsLanes): the ball's slope p:q (rhythm.ts slopeOf) on a square table
  // standing on a corner, half a diagonal r. great: an upright table instead, half its width and height (Great table).
  ball?:[number,number];great?:[number,number]
  // Farey and Ringing (fareyLanes, ringLanes, built at a beat): where the voice is at a phase.
  at?:(turn:number)=>[number,number]
}

export type OrbitPath=NonNullable<Score['orbitPath']>
// Orbit path: every voice walks the same outline at its own size, the share of its turn done being the
// share of the way round. So a strike at a share of a turn is drawn there, half a turn is the opposite
// side, and voices at equal shares line up on one ray from the centre, as on circles.
export type Track=Pick<Lane,'cx'|'cy'|'r'|'ry'>&{path:OrbitPath}
export function trackPoint(l:Track,turn:number):[number,number]{
  const [x,y]=outline({path:l.path,sides:4},turn)
  return [l.cx+l.r*x,l.cy+l.ry*y]
}
// The size to draw it: smaller where its side (Rectangle is wider than it is tall) would come nearer
// the stage's edge than a circle does.
export const trackSize=(path:OrbitPath|undefined,w:number,R:number)=>path?Math.min(1,(w/2/R-.14)/outline({path,sides:4},.25)[0]):1
// Where an outline bends: the share of the way round, and the point. Its sides need none.
const trackBends=new Map<OrbitPath,[number,number,number][]>()
function bendsOf(path:OrbitPath){
  let bends=trackBends.get(path)
  if(!bends){
    const n=240,at=(j:number)=>outline({path,sides:4},j/n)
    bends=Array.from({length:n},(_,j)=>j).filter(j=>{
      const [a,b,c]=[at(j-1),at(j),at(j+1)]
      return Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))>1e-9
    }).map(j=>[j/n,...at(j) as [number,number]])
    trackBends.set(path,bends)
  }
  return bends
}
// How far from the centre its corners reach, a circle being 1 (Motion makes room for them).
export const trackCorner=(path:OrbitPath,w:number,R:number)=>trackSize(path,w,R)*Math.max(...bendsOf(path).map(([,x,y])=>Math.hypot(x,y)))
// A stretch of the outline between two turns (its guide, a trail).
export function traceTrack(c:CanvasRenderingContext2D,l:Track,from:number,to:number){
  const bends=bendsOf(l.path)
  c.beginPath();c.moveTo(...trackPoint(l,from))
  for(let lap=Math.floor(from);lap<to;lap++)for(const [u,x,y] of bends)if(lap+u>from&&lap+u<to)c.lineTo(l.cx+l.r*x,l.cy+l.ry*y)
  c.lineTo(...trackPoint(l,to));c.stroke()
}

const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))

// A crowded stage (more than baseVoices voices, up to 88) draws thinner and
// smaller: line widths, melody bodies, pools, ring and link opacity scale by
// crowd(n) = √(30/n) (0.58 at 88), and trails take fewer segments, so each
// lane stays legible where 88 rings share the radius 30 used to, and the
// frame cost grows slowly. Up to baseVoices voices every factor is 1 and the
// drawing is unchanged. Bass lanes keep their size: there are few of them.
export function crowd(n:number){return n<=baseVoices?1:Math.sqrt(baseVoices/n)}
export function trailSteps(steps:number,n:number){return n<=baseVoices?steps:Math.max(8,Math.round(steps*crowd(n)))}

// Pitch layout (Visuals). Low inside, the default, draws each voice's lane by
// its register: low notes on the inner orbit, the short pendulum, the left
// string, the small figure and the centre pool; High inside reverses that,
// Voice order keeps the voice numbers and Speed order draws by speed. Only
// drawing moves: timing never reads a lane, so every strike is still drawn
// where it sounds.
// A voice's register: its pitch at the start without melodic motion or
// chaos. A drum's is the low pitch it sweeps down to.
export function basePitch(s:Score,i:number){
  const l=s.layers[i]
  if(l.role==='Drum')return 29+l.degree
  return note({...s,mode:'Fixed',chaos:0},i,0,0).midi
}
// A voice's band: with voice groups on a clean ladder each group draws as
// one band of neighbouring lanes, bands in register order (the group's
// floor, then its place: a copy sits beside its wave), so a group's line
// sweeps across its own band instead of hopping between the others' lanes.
// Without groups every voice shares band 0.
export function laneBand(s:Score,i:number){
  const groups=s.cleanLadder&&!s.ensemble?s.ladderGroups:undefined
  if(!groups?.length)return 0
  const g=laneGroup(groups,i).group
  return groups.filter((x,k)=>x.floor<groups[g].floor||x.floor===groups[g].floor&&k<g).length
}
// The voices in lane order, innermost first: by band, then pitch. Ties keep
// voice order. Speed order (Pitch layout) ignores bands: the fastest voice
// takes the inner lane (the shortest rod, as a real pendulum of that length
// swings fastest) and each lane out turns no faster than the one inside it,
// so the voices draw one pendulum wave from top to bottom. Equal speeds sit
// side by side, lower pitch first.
export function laneOrder(s:Score,voices:number[]){
  const layout=s.pitchLayout??'Low inside'
  if(layout==='Voice order')return voices.slice()
  const pitch=new Map(voices.map(i=>[i,basePitch(s,i)]))
  if(layout==='Speed order'){
    const speed=new Map(voices.map(i=>[i,rate(s,i)]))
    return voices.slice().sort((a,b)=>speed.get(b)!-speed.get(a)!||pitch.get(a)!-pitch.get(b)!||a-b)
  }
  const band=new Map(voices.map(i=>[i,laneBand(s,i)]))
  const sorted=voices.slice().sort((a,b)=>band.get(a)!-band.get(b)!||pitch.get(a)!-pitch.get(b)!||a-b)
  return layout==='High inside'?sorted.reverse():sorted
}
// Whether Speed order draws the melody on the same lanes as Low inside: true
// where each lane's voice is both the next lowest and the next fastest (one
// wave, or bands that each turn slower than the band inside them); false
// where speed and pitch order disagree (Discovery's upper bands turn faster
// than its lower band), so drawing by speed mixes the pitches.
export function speedMatchesPitch(s:Score){
  const melody=Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass')
  const fast=laneOrder({...s,pitchLayout:'Speed order'},melody),low=laneOrder({...s,pitchLayout:'Low inside'},melody)
  return fast.every((i,j)=>i===low[j]||rate(s,i)===rate(s,low[j])&&basePitch(s,i)===basePitch(s,low[j]))
}
// Copies share rings (Visuals, optional shareRings): with voice groups on a
// clean ladder, groups that are copies of one another (the same speeds, voice
// for voice in lane order, as Discovery v5's rotated bands are) draw on one
// block of lanes, so their arms sit at equal radii or rod lengths and turn as
// true rotations. The k-th lane of each copy is the k-th lane of the block,
// so pitch still rises along every arm. Ripples keeps a pool per voice (a
// pool shows no phase) and path intersections keep their circles; copies
// that start at the same angle keep their own lanes. Off,
// absent or with no copies each voice keeps its own lane. Drawing only.
// Returns each lane-order position's slot and the number of slots.
export function ringSlots(s:Score,order:number[],view:Geometry=s.view??'Orbits'){
  const at=order.map((_,j)=>j)
  const groups=s.shareRings&&s.cleanLadder&&!s.ensemble&&view!=='Ripples'&&!(view==='Orbits'&&s.trigger==='Intersection')?s.ladderGroups:undefined
  if(!groups?.length)return {at,rings:order.length}
  // Speed order: one ring per speed, shared by every voice at that speed,
  // with an extra ring only where two of them start at the same angle; rings
  // follow the lanes, so they still run from fastest inside to slowest out.
  if(s.pitchLayout==='Speed order'){
    let rings=0,speed=NaN,taken:Set<string>[]=[]
    order.forEach((i,j)=>{
      const v=rate(s,i),angle=(((phase(s,i,0)%1)+1)%1).toFixed(9)
      if(v!==speed){rings+=taken.length;speed=v;taken=[]}
      let k=taken.findIndex(set=>!set.has(angle))
      if(k<0)taken.push(new Set());k=k<0?taken.length-1:k
      taken[k].add(angle);at[j]=rings+k
    })
    return {at,rings:rings+taken.length}
  }
  const members=new Map<number,number[]>()
  order.forEach((i,j)=>{const g=laneGroup(groups,i).group;members.set(g,[...members.get(g)??[],j])})
  // Blocks by speeds; a copy that starts beside one already on a block
  // (the same angle on the same lane) takes a block of its own, so no body
  // ever hides another.
  const blocks=new Map<string,{start:number;angles:string[][]}[]>()
  let rings=0
  for(const list of members.values()){
    const key=list.map(j=>rate(s,order[j])).join(),options=blocks.get(key)??[]
    const angles=list.map(j=>(((phase(s,order[j],0)%1)+1)%1).toFixed(9))
    // On Spokes every copy has its own spoke, so copies at one angle share too; on
    // Plate a shared lane is a shared mode, and each copy keeps its own wheel.
    let block=options.find(b=>view==='Spokes'||view==='Plate'||b.angles.every(a=>a.every((x,k)=>x!==angles[k])))
    if(!block){options.push(block={start:rings,angles:[]});blocks.set(key,options);rings+=list.length}
    block.angles.push(angles)
    const start=block.start
    list.forEach((j,k)=>{at[j]=start+k})
  }
  return {at,rings}
}
// Whether any voice group of a scene is a copy of another at another angle,
// so Copies share rings moves the drawing (asked of Strings, a view where copies always share).
export function hasCopies(s:Score){
  const melody=laneOrder(s,Array.from({length:s.count},(_,i)=>i).filter(i=>s.layers[i].role!=='Bass'))
  return ringSlots({...s,shareRings:true},melody,s.view==='Spokes'||s.view==='Plate'?s.view:'Strings').rings<melody.length
}
// A voice's group for Chains (Visuals): its voice group on a clean ladder,
// its copy of the ladder past baseVoices voices, else 0: without groups the
// melody is one group.
export function voiceGroup(s:Score,i:number){
  const groups=s.cleanLadder?s.ladderGroups:undefined
  return groups?.length?laneGroup(groups,i).group:ladderLane(s,i).group
}
// Each voice's slot, 0 innermost, for scenes drawn without bass lanes.
export function voiceSlots(s:Score){
  const slots:number[]=[],order=laneOrder(s,Array.from({length:s.count},(_,i)=>i)),{at}=ringSlots(s,order)
  order.forEach((i,j)=>{slots[i]=at[j]})
  return slots
}
// Every voice from the inside out: bass voices, heaviest first, then the melody in lane order
// (Epicycles' chain of arms, Farey's depths).
export function laneChain(s:Score):number[]{
  const weights=bassWeights(s)??Array.from({length:s.count},()=>0)
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  const basses=weights.map((_,i)=>i).filter(i=>weights[i]).sort((a,b)=>weights[b]-weights[a]||a-b)
  return [...basses,...melody]
}
function median(values:number[]){
  const v=[...values].sort((a,b)=>a-b)
  return v.length%2?v[v.length>>1]:(v[v.length/2-1]+v[v.length/2])/2
}
// Weights of the voices with the Bass role, or null when a scene has none.
export function bassWeights(s:Score):number[]|null{
  const n=s.count,voices=s.layers.slice(0,n)
  if(!voices.some(l=>l.role==='Bass'))return null
  const melody=voices.map((_,i)=>i).filter(i=>voices[i].role!=='Bass')
  const tuned=melody.filter(i=>voices[i].role!=='Drum')
  const pitch=(i:number)=>note(s,i,0,0).midi
  const top=tuned.length?median(tuned.map(pitch)):undefined
  const pace=melody.length?median(melody.map(i=>rate(s,i))):undefined
  return voices.map((l,i)=>{
    if(l.role!=='Bass')return 0
    const interval=l.bassInterval??(s.octave>1?-12:0)
    const low=clamp(top===undefined?-interval/24:(top-pitch(i))/24)
    const slow=pace?clamp(1-rate(s,i)/pace):0
    return clamp(.35+.45*low+.3*slow,.35,1)
  })
}

// Lanes for every voice of a scene with Bass voices, or null so a scene
// without them takes the original drawing path unchanged.
export function voiceLanes(s:Score,view:Geometry,w:number,h:number,R:number):Lane[]|null{
  const weights=bassWeights(s)
  if(!weights)return null
  const n=s.count
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  // Heavier voices sit furthest out in the bass band.
  const basses=weights.map((_,i)=>i).filter(i=>weights[i]).sort((a,b)=>weights[a]-weights[b]||a-b)
  const m=melody.length,nb=basses.length
  const aspect=Math.min(1.45,w/h)
  const lanes:Lane[]=[]
  const blank=(bass:number):Lane=>({bass,cx:0,cy:0,r:0,ry:0,length:0,swing:.85,x:0,floor:0,
    scale:0,shift:0,pool:[0,0],poolRadius:R*.064*(bass?1:crowd(n)),slot:-1})
  // Pools keep their own place (j of m); every other lane takes its ring.
  const {at,rings}=ringSlots(s,melody,view)
  melody.forEach((i,j)=>{
    const q=at[j],lane=rings>1?q/(rings-1):.5,l=blank(0)
    const slot=(q+1)/rings
    l.slot=q
    l.r=R*(.12+.66*slot);l.ry=l.r*(1-s.ellipse/100)
    l.length=R*(.36+1.04*slot)
    l.x=(lane-.5)*w*.6
    l.floor=R*(.52+.18*Math.sin(2*Math.PI*lane*1.5)+.1*Math.cos(2*Math.PI*lane*3))
    // Half a turn of shift across the lanes, so the strike points on the
    // line run outward with the lanes (a whole turn folded them back to the
    // centre: the outer lane struck beside the inner one).
    l.scale=.36+.5*lane;l.shift=lane/2
    const angle=j*2.399963+s.seed%37,radius=R*.7*Math.sqrt((j+.5)/m)
    l.pool=[Math.cos(angle)*radius*Math.min(1.75,w/h),Math.sin(angle)*radius]
    lanes[i]=l
  })
  basses.forEach((i,k)=>{
    const weight=weights[i],l=blank(weight)
    // Alternate sides, the first on the left, stepping inward when crowded.
    const side=k%2?1:-1,row=k>>1
    // Orbits: an outer band beyond a gap, striking at the bottom.
    // With no melody to clear, the bass voices share the whole stage.
    const step=nb>1?k/(nb-1):0
    l.r=R*(m?.88+.12*step:.3+.7*step);l.ry=l.r*(1-s.ellipse/100)
    // Angle meetings join voices at equal angles, so the band only widens there.
    if(view==='Orbits'&&s.trigger!=='Angle')l.frame={x:0,y:0,angle:Math.PI}
    // Pendulums: longer strings below the melody's, on the same pivot and axis.
    l.length=R*(m?1.64+.26*step:.9+1*step)
    // Strings and Cascade: heavier lines on the outer flanks.
    l.x=side*w*(.44-.05*row)
    l.floor=R*(.84+.08*weight)
    // Lissajous: the largest figure, behind the others, struck at its sides.
    l.scale=Math.min(.98+.1*weight,Math.min(w/2/(R*aspect),h/2/R)-.14);l.shift=.5+k
    // Ripples: wide pools at the flanks.
    l.pool=[side*Math.max(R*.9,Math.min(w/2-R*.34,R*1.5*aspect)),(row%2?-1:1)*row*R*.55]
    l.poolRadius=R*.064*(1.6+weight)
    lanes[i]=l
  })
  const path=view==='Orbits'?orbitShape(s):undefined,size=trackSize(path,w,R)
  if(path)for(const l of lanes)Object.assign(l,{path,r:l.r*size,ry:l.ry*size})
  // Intersection meetings lie on the original path circles, so those stay.
  if(view==='Orbits'&&s.trigger==='Intersection')for(let i=0;i<n;i++){
    const circle=pathCircle(s,i)
    Object.assign(lanes[i],{cx:circle.x*R,cy:circle.y*R,r:R*circle.radius,ry:R*circle.radius,frame:undefined})
  }
  return lanes
}

// Bass voices take a pale tint of their palette colour.
export function pale(col:string,amount=.55){
  const v=parseInt(col.slice(1,7),16)
  const mix=(c:number)=>Math.round(c+(255-c)*amount).toString(16).padStart(2,'0')
  return '#'+mix(v>>16&255)+mix(v>>8&255)+mix(v&255)
}
export function applyFrame(f:Frame|undefined,[x,y]:number[]):[number,number]{
  if(!f)return [x,y]
  const co=Math.cos(f.angle),si=Math.sin(f.angle)
  return [f.x+x*co-y*si,f.y+x*si+y*co]
}
// The lane's own point for a phase, before its frame.
export function laneLocal(view:Geometry,l:Lane,turn:number,w:number,h:number,R:number):[number,number]{
  const t=2*Math.PI*turn
  switch(view){
    case 'Strings':return [l.x,R*.83*Math.sin(t)]
    case 'Cascade':{
      const u=turn-Math.floor(turn),distance=Math.abs(2*u-1)
      return [l.x,-R*.86+(l.floor+R*.86)*(1-distance)**2]
    }
    case 'Lissajous':return [R*l.scale*Math.sin(3*t+l.shift*Math.PI)*Math.min(1.45,w/h),R*l.scale*Math.sin(2*t)]
    case 'Ripples':return l.pool
    case 'Farey':case 'Ringing':return l.at!(turn)
    // Round the arm's joint, straight up at whole turns (backwards when it spins back).
    case 'Epicycles':return [l.cx+(l.spin??1)*l.r*Math.sin(t),l.cy-l.r*Math.cos(t)]
    case 'Billiards':{
      // Across and along the table are triangle waves, p against q: from the top corner to the far
      // one in p + q − 1 turns, and home again.
      const [p,q]=l.ball??[1,1],fold=(n:number)=>{const v=n*turn/(p+q-1)/2;return 1-Math.abs(1-2*(v-Math.floor(v)))}
      const u=fold(p),v=fold(q),g=l.great
      // The great table: across its long side p-wise, from its top left corner.
      if(g)return g[0]<g[1]?[(2*v-1)*g[0],(2*u-1)*g[1]]:[(2*u-1)*g[0],(2*v-1)*g[1]]
      return [(u-v)*l.r,(u+v-1)*l.r]
    }
    case 'Plate':{
      // Round a small wheel beside the plate: it touches the plate at the play point.
      const a=(l.spoke??0)+t
      return [l.cx+l.r*Math.cos(a),l.cy+l.r*Math.sin(a)]
    }
    case 'Seeds':{
      // Along the sunflower's spiral: a golden angle round and a little further out each
      // turn, so the play point of turn k is the voice's seed k (seedPoint).
      const N=l.seedTurns??1,{u}=seedRun(l,turn)
      return seedPoint(l,(l.seedFrom??0)+u*(l.seedCount??N)/N)
    }
    case 'Spokes':{
      // In and out along the spoke: the rim at the play point, the inner end half a turn later.
      const r=(l.rim??0)-(l.depth??0)*(1-Math.cos(t))/2,a=l.spoke??0
      return [r*Math.cos(a),r*Math.sin(a)]
    }
    case 'Pendulums':{
      const theta=Math.sin(t)*l.swing
      return [l.length*Math.sin(theta),-R*.97+l.length*Math.cos(theta)]
    }
    default:return l.path?trackPoint(l as Track,turn):[l.cx+l.r*Math.sin(t),l.cy-l.ry*Math.cos(t)]
  }
}
// Where a voice on this lane is drawn at a phase, on the stage.
export function lanePoint(view:Geometry,l:Lane,turn:number,w:number,h:number,R:number){
  return applyFrame(l.frame,laneLocal(view,l,turn,w,h,R))
}

// The arms of Spokes (and the wheels round Plate): each melody voice's angle round the
// centre. Groups in lane order, then families of copies by speeds, in group order: copies
// are arms 1/G of a turn apart, each a narrow fan in lane order; a group with no copies
// spreads its voices evenly round the whole circle (those voices are in spread).
export function armAngles(s:Score,melody:number[]){
  const groups=new Map<number,number[]>()
  melody.forEach(i=>{const g=voiceGroup(s,i),list=groups.get(g);if(list)list.push(i);else groups.set(g,[i])})
  const families=new Map<string,number[]>()
  for(const g of [...groups.keys()].sort((a,b)=>a-b)){
    const key=groups.get(g)!.map(i=>rate(s,i)).join(),list=families.get(key)
    if(list)list.push(g);else families.set(key,[g])
  }
  const angle=new Map<number,number>(),spread=new Set<number>()
  ;[...families.values()].forEach((copies,f)=>{
    const base=-Math.PI/2+f*2.399963,G=copies.length
    copies.forEach((g,c)=>{
      const list=groups.get(g)!,K=list.length
      if(G===1){list.forEach((i,k)=>{angle.set(i,base+2*Math.PI*k/K);if(K>2)spread.add(i)});return}
      const fan=Math.min(.6,.4*2*Math.PI/G)
      list.forEach((i,k)=>angle.set(i,base+2*Math.PI*c/G+(K>1?(k/(K-1)-.5)*fan:0)))
    })
  })
  return {angle,spread}
}
// Spokes: each voice moves in and out along its own spoke, within its own
// band: the rim (the band's outer edge, where the play point strikes) rises
// with the lane, so low notes sit near the centre and high notes near the
// edge. Voice groups that are copies (the same speeds, as ringSlots reads
// them) are arms evenly round the circle, 1/G of a turn apart, each a narrow
// fan of neighbouring spokes in lane order; a group with no copies spreads
// its voices evenly round the whole circle. With Copies share rings the arms
// sit on one block of bands, so the figure has G-fold symmetry. Bass voices
// take large bodies on short spokes round the centre. Drawing only: timing
// never reads a lane, and every scene, with or without bass, takes these lanes.
export function spokeLanes(s:Score,w:number,h:number,R:number):Lane[]{
  const n=s.count,weights=bassWeights(s)??Array.from({length:n},()=>0)
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  const basses=weights.map((_,i)=>i).filter(i=>weights[i]).sort((a,b)=>weights[a]-weights[b]||a-b)
  const m=melody.length,nb=basses.length,{at,rings}=ringSlots(s,melody,'Spokes')
  const lanes:Lane[]=[]
  const blank=(bass:number):Lane=>({bass,cx:0,cy:0,r:0,ry:0,length:0,swing:.85,x:0,floor:0,
    scale:0,shift:0,pool:[0,0],poolRadius:R*.064*(bass?1:crowd(n)),slot:-1})
  const {angle,spread}=armAngles(s,melody)
  // Bands: rims from the hub to the edge, rising with the slot. A group
  // spread round the circle keeps its voices apart by angle, so its bands
  // sit closer (when arms share the stage); each band is a few rims deep
  // (neighbouring spokes keep the voices apart), never reaching into the bass.
  const weight=new Array<number>(rings).fill(0)
  melody.forEach((i,j)=>{weight[at[j]]=Math.max(weight[at[j]],spread.has(i)&&spread.size<m?.45:1)})
  const inner=nb?.36:.14,outer=.97,total=weight.reduce((a,x)=>a+x,0)||1,unit=(outer-inner)/total,floor=R*(nb?.3:.05)
  let sum=0
  const rims=weight.map(x=>R*(inner+unit*(sum+=x)))
  const deep=R*clamp(3*unit,.1,.26)
  melody.forEach((i,j)=>{
    const q=at[j],l=blank(0),rim=rims[q]
    Object.assign(l,{slot:q,spoke:angle.get(i)??0,rim,depth:Math.max(R*.02,Math.min(deep,rim-floor))})
    lanes[i]=l
  })
  basses.forEach((i,k)=>{
    const l=blank(weights[i]),step=nb>1?k/(nb-1):0
    // Opposite sides, the heaviest furthest out; with no melody they share the stage.
    const rim=R*(m?.17+.1*step:.4+.5*step)
    Object.assign(l,{spoke:(k%2?Math.PI:0)+(k>>1)*.5,rim,depth:rim*(m?.62:.7)})
    lanes[i]=l
  })
  return lanes
}

// Plate: the square plate's half side, as a share of the stage radius R.
export const plateSide=.78
// Plate's modes (plate.ts plateModes): the bass and melody share them out in order, and past
// that many places neighbouring places share a mode, so complexity still rises with pitch.
const plateModeCount=36
// Plate (plate.ts draws the sand): each voice is a small wheel just outside the plate's edge
// and plays as it touches the plate at the play point, so timing is Orbits' own. The wheels go
// evenly round the plate, clockwise from the top, in the order Spokes gives its arms (copies of
// a voice group evenly round it), clear of the corners. Each voice rings a mode of the plate:
// the bass the simplest (the heaviest first), then the melody in lane order, so with Low
// inside low notes draw simple figures and high notes intricate ones, and Pitch layout
// reorders them. With Copies share rings copies share a mode (ringSlots). Bass wheels sit
// at the corners, larger. Drawing only.
export function plateLanes(s:Score,w:number,h:number,R:number):Lane[]{
  const n=s.count,weights=bassWeights(s)??Array.from({length:n},()=>0)
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  const basses=weights.map((_,i)=>i).filter(i=>weights[i]).sort((a,b)=>weights[b]-weights[a]||a-b)
  const m=melody.length,nb=basses.length,{at,rings}=ringSlots(s,melody,'Plate'),{angle}=armAngles(s,melody)
  const places=nb+rings,mode=(q:number)=>places>plateModeCount?Math.floor(q*plateModeCount/places):q
  const H=R*plateSide,gap=R*.03,edge=H*.88,lanes:Lane[]=[]
  const blank=(bass:number):Lane=>({bass,cx:0,cy:0,r:0,ry:0,length:0,swing:.85,x:0,floor:0,
    scale:0,shift:0,pool:[0,0],poolRadius:R*.064*(bass?1:crowd(n)),slot:-1})
  // Places round the plate in the arms' order, from the top: a quarter of the way round is a
  // quarter turn of the square, so copies a quarter or half apart sit at its symmetries.
  const turn=(a:number)=>((a+Math.PI/2)/(2*Math.PI)%1+1)%1
  const rank=melody.map((i,j)=>j).sort((x,y)=>turn(angle.get(melody[x])??0)-turn(angle.get(melody[y])??0)||x-y)
  const place=new Array<number>(m)
  rank.forEach((j,k)=>{place[j]=k/m})
  const r=clamp(.38*8*edge/Math.max(1,m),R*.012,R*.05)
  melody.forEach((i,j)=>{
    const u=(place[j]+.125)%1,side=Math.floor(u*4),along=(u*4-side)*2-1,l=blank(0)
    // Top left to right, right top to bottom, bottom right to left, left bottom to top.
    const [x,y,nx,ny]=[[along*edge,-H,0,-1],[H,along*edge,1,0],[-along*edge,H,0,1],[-H,-along*edge,-1,0]][side]
    Object.assign(l,{slot:at[j],mode:mode(nb+at[j]),r,ry:r,cx:x+nx*(gap+r),cy:y+ny*(gap+r),spoke:Math.atan2(-ny,-nx)})
    lanes[i]=l
  })
  basses.forEach((i,k)=>{
    const l=blank(weights[i]),big=R*(.045+.025*weights[i])
    // Corners in turn: lower left, upper right, lower right, upper left, then a little further out.
    const sx=[-1,1,1,-1][k%4],sy=[1,-1,1,-1][k%4],out=gap+big+(k>>2)*big*1.2
    Object.assign(l,{mode:mode(k),r:big,ry:big,cx:sx*(H+out/Math.SQRT2),cy:sy*(H+out/Math.SQRT2),spoke:Math.atan2(-sy,-sx)})
    lanes[i]=l
  })
  return lanes
}

// Seeds: a sunflower head (phyllotaxis, Vogel's model). Seed n of the head sits n golden
// angles round from the top (137.508°, a turn divided in the golden ratio) at √(n + ½)
// spacings from the centre, so every seed takes an equal share of the head and its
// neighbours lie along spirals that count Fibonacci numbers. The head is one spiral shared out
// in lane order: the bass first (the heaviest innermost), then the melody (laneOrder), each
// voice a run of as many seeds as it has turns a cycle, so low notes sit inside and high
// notes outside, and each voice steps one golden angle round with each turn and drops a
// seed where it plays. The head holds at most seedCap seeds; past that, each voice's run
// shrinks in proportion (at least one seed) and a voice takes more than a turn a seed.
// Drawing only: timing never reads a lane.
export const seedAngle=Math.PI*(3-Math.sqrt(5)),seedCap=3000,seedHead=.9
export function seedPoint(l:Lane,index:number):[number,number]{
  const r=(l.seedUnit??0)*Math.sqrt(Math.max(0,index)+.5),a=index*seedAngle-Math.PI/2
  return [r*Math.cos(a),r*Math.sin(a)]
}
// Where a turn falls in the voice's runs: run m (its cycle), u turns into it, so that the strike
// that ends turn k of the run (Play point) is at u = k, and the run restarts as the cycle does.
// A voice that starts part of a turn round strikes first after the cycle begins: its u runs
// from a little below 0 to a little below N, so the head is whole at the reunion.
export function seedRun(l:Lane,turn:number){
  const N=l.seedTurns??1,o=l.seedShift??0,d=o>1e-9?1:0,m=Math.floor((turn-o)/N+1e-9)
  return {m,u:turn-d-m*N,d}
}
export function seedLanes(s:Score,w:number,h:number,R:number):Lane[]{
  const n=s.count,weights=bassWeights(s)??Array.from({length:n},()=>0)
  const melody=laneOrder(s,weights.map((_,i)=>i).filter(i=>!weights[i]))
  const basses=weights.map((_,i)=>i).filter(i=>weights[i]).sort((a,b)=>weights[b]-weights[a]||a-b)
  const order=[...basses,...melody],per=order.map(i=>Math.max(1,turns(s,i)))
  const total=per.reduce((a,x)=>a+x,0),shrink=total>seedCap?seedCap/total:1
  const runs=per.map(x=>Math.max(1,Math.min(x,Math.round(x*shrink))))
  const unit=R*seedHead/Math.sqrt(runs.reduce((a,x)=>a+x,0)),lanes:Lane[]=[]
  let from=0
  order.forEach((i,j)=>{
    lanes[i]={bass:weights[i],cx:0,cy:0,r:0,ry:0,length:0,swing:.85,x:0,floor:0,scale:0,shift:0,pool:[0,0],
      poolRadius:R*.064*(weights[i]?1:crowd(n)),slot:weights[i]?-1:j-basses.length,
      seedFrom:from,seedCount:runs[j],seedTurns:per[j],seedUnit:unit,
      seedShift:s.settle?0:((s.layers[i].phase/360)%1+1)%1}
    from+=runs[j]
  })
  return lanes
}
