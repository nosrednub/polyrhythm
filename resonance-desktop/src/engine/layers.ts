import {defaultLayer,maxVoices,withVoices,type Score} from './score.ts'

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
