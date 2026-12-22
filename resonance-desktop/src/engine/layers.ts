import {makeScore,type Score} from './score.ts'

export type Edit='Add'|'Duplicate'|'Remove'|'Inward'|'Outward'
export function editLayers(s:Score,i:number,action:Edit){
  const layers=s.layers.slice()
  let count=s.count,index=i
  if(action==='Add'||action==='Duplicate'){
    if(count===layers.length)return
    if(action==='Add'){
      index=count
      layers[index]=makeScore('').layers[index]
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
    layers.push(makeScore('').layers[layers.length])
    index=Math.min(i,--count-1)
  }else{
    index+=action==='Inward'?-1:1
    if(index<0||index>=count)return
    ;[layers[i],layers[index]]=[layers[index],layers[i]]
  }
  return {index,layers,count}
}
