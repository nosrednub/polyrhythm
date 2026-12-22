import {ensembleHits} from './ensemble.ts'
import {playbackBpm,randomAt,audible,playsStep,type Score} from './score.ts'

export function cycleBeats(s:Score){
  if(s.ensemble)return s.ensemble.lap*s.bpm/60
  return s.seconds ? s.seconds*s.bpm/60 : s.cycle
}
export function maxTurns(s:Score){
  // Limit custom voices to three strikes per second.
  return Math.floor(180*cycleBeats(s)/s.bpm + 1e-9)
}
export function turns(s:Score,i:number){
  const base=s.baseRPM===undefined?cycleBeats(s)/4:cycleBeats(s)*s.baseRPM/s.bpm
  const linear=Math.max(1,Math.round(base))+i
  return Math.min(maxTurns(s),s.layers[i].turns??linear)
}
export function freeRunning(l:Score['layers'][number]){
  return (l.multiplier??1)!==1 || !!l.drift
}
export function rate(s:Score,i:number){
  const l=s.layers[i]
  const speed=turns(s,i)/cycleBeats(s)*(l.multiplier??1)*(1+(l.drift??0)/10000)
  return Math.min(speed,180/s.bpm)
}
function gcd(a:number,b:number):number{return b?gcd(b,a%b):a}
export function reunionBeats(s:Score,beat=0){
  // Common factors produce additional meetings at the play point.
  let divisor=0
  for(let i=0;i<s.count;i++){
    if((s.layers[i].phase&&!s.settle)||freeRunning(s.layers[i]))return null
    divisor=gcd(divisor,turns(s,i))
  }
  return s.settle&&beat<cycleBeats(s)?cycleBeats(s):cycleBeats(s)/divisor
}
// Start a fresh cycle at the current angles. Freeze keeps the offsets.
// Glide winds them down linearly to zero over the first cycle.
export function retime(s:Score,beat:number,action:'freeze'|'glide'|'align'):Score{
  const layers=s.layers.map((l,i)=>({
    ...l,drift:0,multiplier:1,
    phase:action==='align'?0:phase(s,i,beat)%1*360
  }))
  return {...s,layers,settle:action==='glide'}
}

function expressive(s:Score,i:number){
  const l=s.layers[i]
  return !!(s.grid||s.swing||l.shift||l.humanize)
}

// Map each numbered strike to a unique time. Cap offsets below half a
// revolution so even opposing shifts cannot reorder adjacent strikes.
export function strikeBeat(s:Score,i:number,k:number){
  const l=s.layers[i], speed=rate(s,i)
  const offset=l.phase/360
  const initial=s.settle&&k<turns(s,i)
  const nominal=initial?(k-offset)/(speed-offset/cycleBeats(s)):(k-(s.settle?0:offset))/speed
  if(!expressive(s,i)||k<=0||(k===1&&offset>0))return nominal
  const period=reunionBeats(s,nominal)
  if(period && k%Math.round(period*speed)===0)return nominal
  const swing=k%2?(s.swing??0)/100/speed:0
  const jitter=l.humanize?(randomAt(s.seed,k*157+i*337)-.5)*2*l.humanize:0
  const grid=s.grid??0
  const snap=grid?Math.round(nominal/grid)*grid-nominal:0
  const delta=snap+swing+((l.shift??0)+jitter)*playbackBpm(s)/60000
  const bound=Math.min(.45/speed,nominal*.9)
  return nominal+Math.max(-bound,Math.min(bound,delta))
}

export function phase(s:Score,i:number,b:number){
  const weight=s.settle?Math.max(0,1-b/cycleBeats(s)):1
  const raw=b*rate(s,i)+s.layers[i].phase/360*weight
  if(!expressive(s,i))return raw
  let k=Math.floor(raw)
  if(strikeBeat(s,i,k)>b)k--
  else if(strikeBeat(s,i,k+1)<=b)k++
  const start=strikeBeat(s,i,k)
  return k+(b-start)/(strikeBeat(s,i,k+1)-start)
}
export interface Crossing {i:number;k:number;beat:number}
export function crossings(s:Score,from:number,to:number) {
  if(s.ensemble)return ensembleHits(s.ensemble,cycleBeats(s),from,to)
  if(s.trigger==="Angle")return angularHits(s,from,to)
  if(retraces(s)||s.trigger==='Geometry'||s.trigger==='Custom')return markerHits(s,from,to)
  if(s.trigger==="Intersection")return pathHits(s,from,to)
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    // Half-open windows ensure a boundary hit belongs to just one window.
    const end=phase(s,i,to)-1e-9
    for(let k=Math.ceil(phase(s,i,from)-1e-9)||0;k<end;k++){
      if(playsStep(s,i,k))hits.push({i,k,beat:strikeBeat(s,i,k)})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat)
}

// The next exact shared top crossing of a proper subset of the voices.
// For a pair completing m and n turns the meeting interval is B/gcd(m,n).
export function nextPartial(s:Score,b:number){
  const full=reunionBeats(s,b)
  if(!full||s.settle&&b<cycleBeats(s)||s.layers.some((_,i)=>i<s.count&&expressive(s,i)))return undefined
  const end=(Math.floor(b/full+1e-9)+1)*full
  let beat=end
  for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
    const period=cycleBeats(s)/gcd(turns(s,i),turns(s,j))
    beat=Math.min(beat,(Math.floor(b/period+1e-9)+1)*period)
  }
  if(end-beat<1e-8)return null
  const voices=[]
  for(let i=0;i<s.count;i++){
    const p=phase(s,i,beat)
    if(Math.abs(p-Math.round(p))<1e-8)voices.push(i+1)
  }
  return {beat,voices}
}

// Interpolate within one turn using precisely the same endpoints as phase().
function beatAt(s:Score,i:number,p:number){
  const k=Math.floor(p),a=strikeBeat(s,i,k)
  return a+(p-k)*(strikeBeat(s,i,k+1)-a)
}

export function pathCircle(s:Score,i:number){
  const a=2*Math.PI*i/s.count
  return {x:.34*Math.cos(a),y:.34*Math.sin(a),radius:.62}
}
// Each orbit listens at its two intersections with the next orbit.
export function pathMarkers(s:Score,i:number){
  const a=pathCircle(s,i),b=pathCircle(s,(i+1)%s.count)
  const dx=b.x-a.x,dy=b.y-a.y
  const direction=Math.atan2(dy,dx)+Math.PI/2
  const spread=Math.acos(Math.hypot(dx,dy)/(2*a.radius))
  return [direction-spread,direction+spread].map(t=>(1+t/(2*Math.PI))%1).sort((x,y)=>x-y)
}
function pathHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    const start=phase(s,i,from),end=phase(s,i,to)
    for(const offset of pathMarkers(s,i)){
      for(let k=Math.ceil(start-offset-1e-9);k+offset<end-1e-9;k++){
        if(playsStep(s,i,k))hits.push({i,k,beat:beatAt(s,i,k+offset)})
      }
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}

// Relative phase is linear between successive turn boundaries of either
// voice. Solve for each integer difference, including overtakes mid-turn.
function angularHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  function add(i:number,b:number){
    const k=Math.floor(phase(s,i,b)+1e-9)
    if(audible(s,i)&&playsStep(s,i,k))hits.push({i,k,beat:b})
  }
  for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
    let a=from
    while(a<to){
      const x=phase(s,i,a),y=phase(s,j,a)
      const right=Math.min(to,strikeBeat(s,i,Math.floor(x+1e-9)+1),strikeBeat(s,j,Math.floor(y+1e-9)+1))
      if(right<=a)break
      const d=x-y,delta=phase(s,i,right)-phase(s,j,right)-d
      if(Math.abs(delta)>1e-12){
        const n=delta>0?Math.ceil(d-1e-10):Math.floor(d+1e-10)
        const fraction=(n-d)/delta
        const b=a+fraction*(right-a)
        if(b>=a-1e-9&&b<right-1e-9){
          add(i,Math.max(a,b));add(j,Math.max(a,b))
        }
      }
      a=right
    }
  }
  hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
  const last:number[]=[]
  return hits.filter(h=>{
    if(h.beat-last[h.i]<1e-8)return false
    last[h.i]=h.beat
    return true
  })
}

// Marker positions are percentages of a complete turn. Geometry presets
// use extrema or symmetry axes, independent of the renderer's frame rate.
export function markerPositions(s:Score,i:number):number[]{
  if(s.trigger==='Custom')return s.layers[i].markers??s.markers??[0]
  if(s.trigger==='Geometry'){
    const custom=s.targets?.[s.view??'Orbits']
    if(custom)return custom
    switch(s.view){
      case 'Strings':case 'Pendulums':return [25,75]
      case 'Lissajous':return [0,25,50,75]
      case 'Cascade':return [50]
      case 'Ripples':return [0,50]
      default:return [0,50]
    }
  }
  return [0]
}

export function sweepRate(s:Score){
  return s.trigger==='Custom'?(s.sweep??0)/cycleBeats(s):0
}
export function retraces(s:Score){
  return s.view==='Pendulums'||s.view==='Strings'||s.view==='Cascade'
}
export function targetTurns(s:Score,i:number){
  if(s.trigger==='Angle')return []
  if(s.trigger==='Intersection')return pathMarkers(s,i)
  return markerPositions(s,i).map(v=>v/100)
}
function markerHits(s:Score,from:number,to:number){
  const hits:Crossing[]=[]
  const sweep=sweepRate(s)
  for(let i=0;i<s.count;i++){
    if(!audible(s,i))continue
    const markers=targetTurns(s,i)
    let left=from
    while(left<to){
      const p=phase(s,i,left)
      const k=Math.floor(p+1e-9)
      const right=Math.min(to,strikeBeat(s,i,k+1))
      if(right<=left)break
      if(playsStep(s,i,k)){
        const q=phase(s,i,right)
        const times:number[]=[]
        // A pendulum's position is sin(2πp). It reaches a marker at m
        // on both p=m and p=1/2-m. A moving marker can overtake the bob.
        function solve(offset:number,velocity:number){
          const start=p+velocity*left-offset
          const end=q+velocity*right-offset
          if(Math.abs(end-start)<1e-12)return
          const sign=end>start?1:-1
          for(let n=Math.ceil(sign*start-1e-9);n<sign*end-1e-9;n++){
            const t=left+Math.max(0,(sign*n-start)/(end-start))*(right-left)
            // Both solutions describe the same strike at a reversal.
            if(!times.some(other=>Math.abs(other-t)<1e-8))times.push(t)
          }
        }
        for(const mark of markers){
          solve(mark,sweep)
          if(retraces(s))solve((s.view==='Cascade'?1:.5)-mark,-sweep)
        }
        for(const beat of times)hits.push({i,k,beat})
      }
      left=right
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
