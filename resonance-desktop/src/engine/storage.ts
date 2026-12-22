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
