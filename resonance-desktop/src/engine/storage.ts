import {expandScore,type Score} from './score.ts'

export function openBank():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('resonance',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('scores',{autoIncrement:true})
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
    r.onblocked=()=>reject(Error('Database blocked'))
  })
}
export async function bank(score?:Score|Score[]):Promise<Score[]>{
  const db=await openBank()
  try{
    return await new Promise<Score[]>((resolve,reject)=>{
      const tx=db.transaction('scores',score?'readwrite':'readonly')
      const table=tx.objectStore('scores')
      if(score)for(const item of Array.isArray(score)?score:[score])table.add(item)
      const all=table.getAll()
      tx.oncomplete=()=>resolve(all.result.map(expandScore))
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}
// Rename (next) or delete (null) the stored preset that matches target.
export async function editBank(target:Score,next:Score|null):Promise<Score[]>{
  const db=await openBank()
  try{
    return await new Promise<Score[]>((resolve,reject)=>{
      const tx=db.transaction('scores','readwrite')
      const table=tx.objectStore('scores')
      const keys=table.getAllKeys(),values=table.getAll()
      values.onsuccess=()=>{
        const json=JSON.stringify(target)
        const i=values.result.findIndex(v=>JSON.stringify(expandScore(v))===json)
        if(i<0){tx.abort();return}
        if(next)table.put(next,keys.result[i])
        else table.delete(keys.result[i])
        const all=table.getAll()
        tx.oncomplete=()=>resolve(all.result.map(expandScore))
      }
      tx.onabort=()=>reject(tx.error??Error('Preset not found'))
    })
  }finally{db.close()}
}
