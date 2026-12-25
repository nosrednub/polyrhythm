// Share links: the page address with a discovery's number, version and the
// shuffle options stored on it (?d=12345&v=4&o=…), or a built-in
// composition's name (?p=low-tide). Opening one rebuilds the scene the same
// way Library recalls a number, so a link is short and works in any browser,
// offline too. Any other scene (edited, made in New scene, playing user
// sounds) shares whole in the fragment, #sv=1&s=… (sceneLink.ts); one too long
// for a link goes by Export backup instead. The address bar holds the same
// link (addressFor, src/address.ts), so copying it shares the open scene.
import {discoveryVersions,recallDiscovery,type DiscoveryOptions,type DiscoveryVersion} from './discovery.ts'
import {classical,openClassic,openedClassic} from './classical.ts'
import {validateScore} from './library.ts'
import {canonicalJson,linkScene,packScene,sceneLinkLimit,sceneLinkVersion,scenePayloadLimit,unpackScene} from './sceneLink.ts'
import {presets,type Score} from './score.ts'
import {latestRandom,randomSeeds,randomVersions,recallRandom,validRandomOptions,type RandomOptions,type RandomVersion} from './randomize.ts'

export const latestVersion=Math.max(...discoveryVersions) as DiscoveryVersion
// A link without v (?d=12345) was made when v5 was the newest version and
// keeps opening that scene: links made by this app always carry v.
export const unversionedLink:DiscoveryVersion=5
// The o parameter: base64url JSON. Every option a shuffle can store comes to
// under 1,000 characters; anything much longer is not a link this app made.
export const optionsLimit=2000
// A random scene's options can carry a kept rhythm of 88 voices: allow more.
export const randomOptionsLimit=4000
export const shareParams=['d','v','o','p','r','rv'] as const
// A full-scene link: written in the fragment, read there or in the query.
export const sceneParams=['sv','s'] as const
export type Link={kind:'discovery';seed:number;version:DiscoveryVersion;options?:DiscoveryOptions}|{kind:'preset';name:string}
  // A classical scene (classical.ts), whose notes load on first use: prepare fetches them.
  |{kind:'classic';name:string}
  // Randomize (randomize.ts): ?r=123456&rv=1, with o= for its stored options.
  |{kind:'random';seed:number;version:RandomVersion;options?:RandomOptions}
  // A whole scene (sceneLink.ts), checked when the link is read.
  |{kind:'scene';scene:Score}

export function versionLabel(v:number){
  return v===latestVersion?'v'+v+' · current shuffles':v===1?'v1 · numbers from v0.8–v0.10':v===2?'v2 · earlier shuffles':'v'+v+' · shuffles before v'+(v+1)
}

function encode(text:string){
  let bin=''
  for(const b of new TextEncoder().encode(text))bin+=String.fromCharCode(b)
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
function decode(text:string){
  if(!/^[A-Za-z0-9_-]+$/.test(text))throw Error('not base64url')
  const bin=atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4))
  return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))
}
// A composition's name in an address: small letters and hyphens. Links made before these (?p=Low+Tide)
// read the same. tests/fixtures/scene-names.json pins the names links have used.
export const nameSlug=(name:string)=>name.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const hasOptions=(o:DiscoveryOptions|undefined):o is DiscoveryOptions=>!!o&&Object.keys(o).length>0

// What the address asks for: undefined when it has no share parameters, else
// a link or a reason it cannot be opened. Values are checked again, against
// the score validator, when the scene is built (sceneOf).
export function readLink(search:string,hash=''):{link:Link}|{error:string}|undefined{
  const fragment=new URLSearchParams(hash.replace(/^#/,''))
  if(sceneParams.some(k=>fragment.has(k)))return readScene(fragment)
  const q=new URLSearchParams(search)
  if(sceneParams.some(k=>q.has(k)))return readScene(q)
  if(!shareParams.some(k=>q.has(k)))return
  const p=q.get('p')
  if(p!==null){
    const name=p.trim(),preset=presets.find(s=>nameSlug(s.name)===nameSlug(name))
    if(preset)return {link:{kind:'preset',name:preset.name}}
    const classic=classical.find(x=>nameSlug(x.title)===nameSlug(name))
    return classic?{link:{kind:'classic',name:classic.title}}:
      {error:'Link not opened: no composition '+(name?'“'+name.slice(0,40)+'”':'named')+'.'}
  }
  if(q.has('r')||q.has('rv'))return readRandom(q)
  const d=(q.get('d')??'').trim(),v=(q.get('v')??String(unversionedLink)).trim().replace(/^v/i,''),o=q.get('o')
  if(!/^\d{1,5}$/.test(d))return {error:'Link not opened: no discovery number 0–99999.'}
  const version=Number(v)
  if(!/^\d{1,4}$/.test(v)||!discoveryVersions.includes(version as DiscoveryVersion))return {error:/^\d{1,4}$/.test(v)&&version>latestVersion?
    'Link needs Discovery v'+version+' (this app has v'+latestVersion+'): reload to update, then open it again.':
    'Link not opened: unknown discovery version.'}
  const link:Link={kind:'discovery',seed:Number(d),version:version as DiscoveryVersion}
  if(o===null||o==='')return {link}
  if(o.length>optionsLimit)return {error:'Link not opened: its options are too long.'}
  let options:unknown
  try{options=JSON.parse(decode(o))}catch{return {error:'Link not opened: its options are damaged.'}}
  if(!options||typeof options!=='object'||Array.isArray(options))return {error:'Link not opened: its options are damaged.'}
  return {link:{...link,options:options as DiscoveryOptions}}
}
function readOptions(o:string|null,limit:number):{options?:unknown}|{error:string}{
  if(o===null||o==='')return {}
  if(o.length>limit)return {error:'Link not opened: its options are too long.'}
  let options:unknown
  try{options=JSON.parse(decode(o))}catch{return {error:'Link not opened: its options are damaged.'}}
  if(!options||typeof options!=='object'||Array.isArray(options))return {error:'Link not opened: its options are damaged.'}
  return {options}
}
function readRandom(q:URLSearchParams):{link:Link}|{error:string}{
  const r=(q.get('r')??'').trim(),v=(q.get('rv')??'').trim().replace(/^v/i,'')
  if(!/^\d{1,6}$/.test(r)||+r>=randomSeeds)return {error:'Link not opened: no random scene number 0–'+(randomSeeds-1)+'.'}
  const version=Number(v)
  if(!/^\d{1,4}$/.test(v)||!(randomVersions as readonly number[]).includes(version))return {error:/^\d{1,4}$/.test(v)&&version>latestRandom?
    'Link needs Randomize v'+version+' (this app has v'+latestRandom+'): reload to update, then open it again.':
    'Link not opened: unknown random version.'}
  const read=readOptions(q.get('o'),randomOptionsLimit)
  if('error' in read)return read
  if(read.options!==undefined&&!validRandomOptions(read.options))return {error:'Link not opened: its options are damaged.'}
  const link:Link={kind:'random',seed:Number(r),version:version as RandomVersion}
  return {link:read.options&&Object.keys(read.options).length?{...link,options:read.options as RandomOptions}:link}
}
function readScene(q:URLSearchParams):{link:Link}|{error:string}{
  const v=(q.get('sv')??'').trim(),s=q.get('s')??''
  if(/^\d{1,4}$/.test(v)&&Number(v)>sceneLinkVersion)return {error:'Link needs a newer Resonance: reload to update, then open it again.'}
  if(v!==String(sceneLinkVersion)||!s)return {error:'Link not opened: its scene is damaged or cut short.'}
  if(s.length>scenePayloadLimit)return {error:'Link not opened: its scene is too long.'}
  try{return {link:{kind:'scene',scene:unpackScene(s,0)}}}
  catch{return {error:'Link not opened: its scene is damaged or cut short.'}}
}
// A number or a link typed or pasted into Open discovery: "12345", "12345 v3",
// "#12345 · v4", "Random 12345 r1", a full share address or just its ?query.
export function readTyped(text:string,version:DiscoveryVersion):{link:Link}|{error:string}{
  const typed=text.trim()
  const random=typed.match(/^random\s*#?\s*(\d{1,6})(?:\s*[·,/]?\s*r(\d{1,4}))?$/i)
  if(random)return readLink('?r='+random[1]+'&rv='+(random[2]??latestRandom))!
  const plain=typed.match(/^#?\s*(\d{1,5})(?:\s*[·,/]?\s*v(\d{1,4}))?$/i)
  if(plain)return readLink('?d='+plain[1]+'&v='+(plain[2]??version))!
  let search=typed.startsWith('?')?typed:'',hash=typed.startsWith('#')?typed:''
  try{const url=new URL(typed);search=url.search;hash=url.hash}catch{/* not an address */}
  return readLink(search,hash)??{error:'Type a discovery number (0–99999) or paste a link.'}
}

// Fetches what a link or a scene needs before sceneOf and linkFor can read it: a classical scene's notes.
export async function prepare(name?:string){
  const x=classical.find(c=>c.title===name)
  if(x)await openClassic(x.id).catch(()=>{})
}
// The scene a link opens, at the listener's own volume. Throws if it would not
// pass validation, so nothing unreadable is opened or stored.
export function sceneOf(link:Link,volume:number):Score{
  if(link.kind==='scene')return validateScore(JSON.parse(JSON.stringify({...link.scene,volume})))
  if(link.kind==='preset'){
    const preset=presets.find(s=>s.name===link.name)
    if(!preset)throw Error('Unknown composition')
    return preset
  }
  if(link.kind==='classic'){
    const scene=openedClassic(link.name)
    if(!scene)throw Error('Not loaded')
    return {...scene,volume}
  }
  if(link.kind==='random'){
    const scene=recallRandom(link.seed,volume,link.version,link.options)
    validateScore(JSON.parse(JSON.stringify(scene)))
    return scene
  }
  const {seed,version,options}=link
  const check=(s:Score)=>validateScore(JSON.parse(JSON.stringify(s)))
  // Options are checked by the score validator before any generator sees
  // them: on the plain scene for this number, as a stored shuffle keeps them.
  if(options)check({...recallDiscovery(seed,volume,version),discoveryOptions:options})
  const scene=recallDiscovery(seed,volume,version,hasOptions(options)?options:undefined)
  check(scene)
  return scene
}
// Two scenes are the same for sharing when only the listener's volume differs
// (a stacked shape layer keeps a copy of it, which plays no part).
export function same(a:Score,b:Score){
  const plain=(s:Score)=>canonicalJson(linkScene(s.stack?{...s,stack:s.stack.map(l=>l.content?{...l,content:{...l.content,volume:0}}:l)}:s))
  return plain(a)===plain(b)
}
// Whether a link opens the scene that is already open (a reload, or a link to it).
export const opens=(link:Link,score:Score)=>same(sceneOf(link,score.volume),score)
// The link for the open scene, and whether it rebuilds the scene exactly.
// Edited scenes link to what they came from.
export function linkFor(score:Score):{link?:Link;exact:boolean}{
  if(score.randomVersion!==undefined)return randomLinkFor(score)
  const version=score.discoveryVersion,seed=score.seed
  if(version&&discoveryVersions.includes(version as DiscoveryVersion)&&Number.isInteger(seed)&&seed>=0&&seed<=99999){
    const base:Link={kind:'discovery',seed,version:version as DiscoveryVersion}
    const steered:Link|undefined=hasOptions(score.discoveryOptions)?{...base,options:score.discoveryOptions}:undefined
    for(const link of steered?[steered,base]:[base]){
      try{return {link,exact:same(sceneOf(link,score.volume),score)}}catch{/* try the plain number */}
    }
    return {exact:false}
  }
  const preset=presets.find(s=>s.name===score.name),classic=openedClassic(score.name)
  if(classic&&score.piece?.file)return {link:{kind:'classic',name:classic.name},exact:same(classic,score)}
  return preset?{link:{kind:'preset',name:preset.name},exact:same(preset,score)}:{exact:false}
}
// A random scene links to its seed and version, with its stored options when
// they fit in a link; edited, it links to the scene as first drawn.
function randomLinkFor(score:Score):{link?:Link;exact:boolean}{
  const seed=score.seed
  if(!(randomVersions as readonly number[]).includes(score.randomVersion!)||!Number.isInteger(seed)||seed<0||seed>=randomSeeds)return {exact:false}
  const base:Link={kind:'random',seed,version:score.randomVersion!}
  const o=score.randomOptions,fits=!!o&&Object.keys(o).length>0&&encode(JSON.stringify(o)).length<=randomOptionsLimit
  for(const link of fits?[{...base,options:o},base]:[base]){
    try{return {link,exact:same(sceneOf(link,score.volume),score)}}catch{/* try the plain seed */}
  }
  return {exact:false}
}
// The address of this page with the link's parameters (and no others).
export function urlFor(link:Link,page:string){
  const url=new URL(page)
  url.search='';url.hash=''
  if(link.kind==='scene')url.hash='sv='+sceneLinkVersion+'&s='+packScene(link.scene)
  else if(link.kind==='preset'||link.kind==='classic')url.searchParams.set('p',nameSlug(link.name))
  else if(link.kind==='random'){
    url.searchParams.set('r',String(link.seed))
    url.searchParams.set('rv',String(link.version))
    if(link.options&&Object.keys(link.options).length)url.searchParams.set('o',encode(JSON.stringify(link.options)))
  }else{
    url.searchParams.set('d',String(link.seed))
    url.searchParams.set('v',String(link.version))
    if(hasOptions(link.options))url.searchParams.set('o',encode(JSON.stringify(link.options)))
  }
  return url.href
}
// The address without share parameters: other parameters and fragments stay.
export function cleanAddress(href:string){
  const url=new URL(href)
  for(const k of [...shareParams,...sceneParams])url.searchParams.delete(k)
  const fragment=new URLSearchParams(url.hash.replace(/^#/,''))
  if(sceneParams.some(k=>fragment.has(k)))url.hash=''
  return url.pathname+url.search+url.hash
}
// The page's address for the open scene: its shortest link, beside the page's other parameters.
// A scene with no link leaves the address bare, so a reload opens the last scene.
export function addressFor(score:Score,href:string){
  const {link,exact}=linkFor(score),bare=new URL(cleanAddress(href),href)
  let made:URL|undefined
  try{made=new URL(link&&exact?urlFor(link,href):wholeLink(score,href))}catch{/* no link */}
  if(made){
    for(const [k,v] of made.searchParams)bare.searchParams.set(k,v)
    if(made.hash)bare.hash=made.hash
  }
  return bare.pathname+bare.search+bare.hash
}
export function linkTitle(link:Link){
  return link.kind==='scene'?link.scene.name:link.kind==='preset'||link.kind==='classic'?link.name:link.kind==='random'?'Random #'+link.seed+' · r'+link.version:'Discovery '+link.seed+' · v'+link.version
}

export interface ShareInfo {url?:string;title:string;note:string;whole?:boolean;long?:boolean}
const backupNote='Use Export backup in Library and send the file: Import backup opens it.'
// The short link when it rebuilds the scene exactly; otherwise the whole scene, with a plain
// warning when that is long, or the backup file when it is too long for any link.
export function shareInfo(score:Score,page:string):ShareInfo{
  const {link,exact}=linkFor(score)
  if(!link||!exact)return wholeScene(score,page,link)
  const url=urlFor(link,page),title=linkTitle(link)
  if(link.kind==='preset'||link.kind==='classic')return {url,title,note:'Opens the built-in composition '+link.name+'.'}
  if(link.kind==='random')return {url,title,note:'Opens this exact random scene'+(link.options?', kept parts included':'')+', at the listener’s own volume. '+
    'Anyone can also type Random '+link.seed+' r'+link.version+' into Open discovery'+(link.options?' for the plain draw.':'.')}
  if(link.kind!=='discovery')return wholeScene(score,page)
  const typed='Anyone can also type '+link.seed+' with v'+link.version+' into Open discovery.'
  return {url,title,note:'Opens this exact scene'+(link.options?', shuffle options included':'')+', at the listener’s own volume. '+
    (link.options?'The number alone gives the plain shuffle; the link keeps the options.':typed)}
}
// The whole-scene link. Throws for a scene that would not open again.
function wholeLink(score:Score,page:string){
  const url=urlFor({kind:'scene',scene:validateScore(JSON.parse(JSON.stringify(score)))},page)
  if(url.length-url.indexOf('&s=')-3>scenePayloadLimit)throw Error('too long')
  return url
}
function wholeScene(score:Score,page:string,from?:Link):ShareInfo{
  const title=score.name
  let url:string
  try{url=wholeLink(score,page)}
  catch(e){return {title,note:'This scene '+((e as Error).message==='too long'?'is too long for a link. ':'has no link. ')+backupNote}}
  const n=url.length.toLocaleString('en-US'),long=url.length>sceneLinkLimit
  const plain=from?.kind==='discovery'?' For the scene as first shuffled, type '+from.seed+' with v'+from.version+' into Open discovery.':
    from?.kind==='random'?' For the scene as first drawn, type Random '+from.seed+' r'+from.version+' into Open discovery.':''
  return {url,title,whole:true,long,note:(long?'This link is very long ('+n+' characters), and some apps cut long links. If it does not open: '+backupNote[0].toLowerCase()+backupNote.slice(1)+' ':'')+
    'This link carries the whole scene ('+n+' characters), sounds included, and opens it at the listener’s own volume.'+plain}
}
