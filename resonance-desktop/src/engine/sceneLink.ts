// Full-scene share links (share.ts): the whole scene, edits and user sounds
// included, in the address fragment, #sv=1&s=<payload>. The fragment never
// reaches a server, so the scene stays between the people who share it and no
// server limit on addresses applies. The payload is the scene as canonical
// JSON (keys sorted, without the master volume, which stays the listener's,
// or a retimed cycle's start, which a scene drops when it opens), compressed
// with raw DEFLATE (deflate.ts) and written as base64url.
// sv=1 is this format. A change to it is a new version, and every older
// version must keep opening the same scene: tests/fixtures/scene-link-v1.json.
import {deflateRaw,inflateRaw} from './deflate.ts'
import {validateScore} from './library.ts'
import {fresh} from './rhythm.ts'
import type {Score} from './score.ts'

export const sceneLinkVersion=1
// Links longer than this (the whole address) go by backup file instead: many
// chat apps and browsers handle about 8,000 characters comfortably.
export const sceneLinkLimit=7000
// What a link may carry when opened: a newer app may allow longer links, but
// nothing near this. The scene, unpacked, stays under a few hundred kilobytes.
export const scenePayloadLimit=100000
const sceneBytesLimit=2000000

function canonicalJson(v:unknown):string{
  if(Array.isArray(v))return '['+v.map(x=>x===undefined?'null':canonicalJson(x)).join(',')+']'
  if(v&&typeof v==='object')return '{'+Object.keys(v).sort().flatMap(k=>{
    const x=(v as Record<string,unknown>)[k]
    return x===undefined?[]:[JSON.stringify(k)+':'+canonicalJson(x)]
  }).join(',')+'}'
  return JSON.stringify(v)
}
function base64url(bytes:Uint8Array){
  let bin=''
  for(const b of bytes)bin+=String.fromCharCode(b)
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
function unbase64url(text:string){
  if(!/^[A-Za-z0-9_-]+$/.test(text)||text.length%4===1)throw Error('not base64url')
  return Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4)),c=>c.charCodeAt(0))
}
// The scene as a link payload.
export function packScene(score:Score):string{
  const {volume:_,...rest}=fresh(score)
  return base64url(deflateRaw(new TextEncoder().encode(canonicalJson(rest))))
}
// The scene a payload carries, at the listener's volume, checked by the score
// validator. Throws on anything damaged, cut short or invalid.
export function unpackScene(payload:string,volume:number):Score{
  if(payload.length>scenePayloadLimit)throw Error('too long')
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inflateRaw(unbase64url(payload),sceneBytesLimit)))
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('not a scene')
  return validateScore({...data,volume})
}
