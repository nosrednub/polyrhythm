import {defaultLayer,maxVoices,withVoices,playbackBpm,chordLength,type Score} from './score.ts'
import {cycleBeats,turns,maxTurns,turnPoints} from './rhythm.ts'

export type Edit='Add'|'Duplicate'|'Remove'|'Inward'|'Outward'
// Add and Duplicate reach maxVoices: past the stored layers they grow the
// scene the way raising Orbital voices does (withVoices), so a clean ladder's
// voice groups grow with them. Within the stored layers nothing else changes.
export function editLayers(s:Score,i:number,action:Edit){
  let layers=s.layers.slice()
  let count=s.count,index=i,groups:Pick<Score,'ladderGroups'>={}
  if(action==='Add'||action==='Duplicate'){
    if(count>=maxVoices)return
    if(count===layers.length){
      const grown=withVoices(s,count+1)
      layers=grown.layers!.slice()
      if(grown.ladderGroups)groups={ladderGroups:grown.ladderGroups}
    }
    if(action==='Add'){
      index=count
      if(count<s.layers.length)layers[index]=defaultLayer(index)
    }else{
      index=i+1
      const source=layers[i]
      layers.splice(index,0,{...structuredClone(source),name:(source.name||'Voice '+(i+1))+' copy'})
      layers.pop()
    }
    count++
  }else if(action==='Remove'){
    if(count<=2)return
    layers.splice(i,1)
    layers.push(defaultLayer(layers.length))
    index=Math.min(i,--count-1)
  }else{
    index+=action==='Inward'?-1:1
    if(index<0||index>=count)return
    ;[layers[i],layers[index]]=[layers[index],layers[i]]
  }
  return {index,layers,count,...groups}
}
// Add bass voice (Layers): a slow Bass voice after the others, on the chord's
// bass note (Chord root), so any scene of individual voices can have a bass
// line under its melody. Every other voice keeps its timing, lane order and note.
// Its turns make one chord per strike last the scene's chord length, at
// least 40 s (the calm bar), where the cycle allows: at most one turn a
// cycle. A whole multiple of the voices' common turns keeps their reunion.
export function addBass(s:Score){
  const result=editLayers(s,s.count-1,'Add')
  if(!result)return
  const {index}=result,layers=result.layers.slice()
  layers[index]={...defaultLayer(index),name:'Bass',role:'Bass',bassNote:'Chord root',bassInterval:0,sound:'Warm Bass',volume:72,pan:0,degree:0,turns:1}
  const next={...s,...result,layers}
  const spb=60/playbackBpm(s),cycle=cycleBeats(s)*spb
  const chord=s.progression?.length?chordLength(s)*spb:60
  const fit=Math.floor(cycle/(turnPoints(next,index).length*Math.max(40,chord))+1e-9)
  let common=0
  for(let j=0;j<s.count;j++)common=divisor(common,turns(s,j))
  const T=Math.max(1,Math.min(maxTurns(s),common>1&&fit>=common?fit-fit%common:fit))
  layers[index]={...layers[index],turns:T}
  // It takes no rung, so voice groups stay as they are, even where the
  // scene grew to hold it.
  return {index,count:result.count,layers}
}
function divisor(a:number,b:number):number{return b?divisor(b,a%b):a}
