import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {build} from 'vite'
import {moods} from '../src/engine/discovery.ts'
import {moodNames} from '../src/engine/moods.ts'

// First load (lazy.ts, parts.tsx): the page's own script and the chunks it imports statically must
// stay under this many bytes, minified. It was 892 KB in one chunk before the split. Raise it only
// for a deliberate reason, after moving what can wait into parts.tsx. Every stage view beyond Orbits'
// own (Conversation, Harmonograph, Pieces, Orrery, Moiré, Billiards, Plate, Seeds, Epicycles, Farey, Ringing) loads on first use
// through visualizers/registry.ts: the studio fills it then, the portable player statically. With
// them out, and the strike-point controls (Markers.tsx) and group parts, it measured 662 KB on 2026-12-23.
const budget=680_000
// Modules that load on first use. None may be pulled into the first download by a static import.
const later=['src/components/KeyPanel.tsx','src/components/InstrumentOptions.tsx','src/components/RhythmEditor.tsx','src/components/Pattern.tsx','src/engine/discovery.ts','src/engine/musicality.ts','src/engine/shuffle.ts','src/engine/richer.ts','src/components/Richer.tsx','src/engine/randomize.ts','src/engine/create.ts','src/engine/share.ts','src/engine/classical.ts',
  'src/engine/sceneLink.ts','src/engine/deflate.ts','src/engine/midi.ts','src/engine/nightScene.ts','src/engine/headphones.ts','src/engine/soft.ts','src/engine/capture.ts',
  'src/components/Guide.tsx','src/components/Story.tsx','src/engine/story.ts','src/engine/stories.ts','src/components/Library.tsx','src/components/OpenDiscovery.tsx','src/components/ShufflePanel.tsx','src/components/Recorder.tsx',
  'src/components/Night.tsx','src/components/Maker.tsx','src/components/Midi.tsx','src/components/ArtEditor.tsx',
  'src/components/SoundDesigner.tsx','src/components/HarmonyWalk.tsx','src/components/Conversation.tsx','src/components/Harmonograph.tsx',
  'src/components/Builder.tsx','src/components/Pieces.tsx','src/engine/partSlowly.ts','src/components/PartSlowly.tsx','src/components/Billiards.tsx','src/engine/smf.ts','src/visualizers/pieces.ts','src/visualizers/lake.ts','src/visualizers/orrery.ts','src/components/Orrery.tsx','src/components/Unfold.tsx','src/components/Points.tsx','src/components/Markers.tsx','src/components/GroupLayers.tsx','src/components/Voicings.tsx','src/components/SoundsOverview.tsx',
  'src/visualizers/billiards.ts','src/visualizers/moire.ts','src/components/Moire.tsx','src/visualizers/conversation.ts','src/visualizers/harmonograph.ts','src/visualizers/plate.ts',
  'src/visualizers/seeds.ts','src/visualizers/epicycles.ts','src/visualizers/farey.ts','src/visualizers/ringing.ts','src/visualizers/lens.ts','src/visualizers/pick.ts','src/visualizers/backdrop.ts','src/components/Motion.tsx','src/components/ZenBar.tsx']
const root=new URL('../',import.meta.url).pathname
let out,dir
before(async()=>{
  dir=mkdtempSync(join(tmpdir(),'resonance-bundle-'))
  out=await build({root,logLevel:'silent',build:{outDir:dir,emptyOutDir:true}})
})
after(()=>dir&&rmSync(dir,{recursive:true,force:true}))
const chunks=()=>(Array.isArray(out)?out[0]:out).output.filter(o=>o.type==='chunk')
// The entry and every chunk it imports statically: what the page runs before it can draw.
function first(){
  const all=new Map(chunks().map(c=>[c.fileName,c])),seen=new Set()
  const visit=name=>{if(seen.has(name))return;seen.add(name);for(const i of all.get(name).imports)visit(i)}
  for(const c of chunks())if(c.isEntry)visit(c.fileName)
  return [...seen].map(n=>all.get(n))
}
test('the first download stays under its budget',()=>{
  const bytes=first().reduce((n,c)=>n+c.code.length,0),gzip=first().reduce((n,c)=>n+gzipSync(c.code).length,0)
  assert.ok(bytes<=budget,'The first download is '+Math.round(bytes/1000)+' KB minified ('+Math.round(gzip/1000)+' KB gzip), over the '+
    Math.round(budget/1000)+' KB budget. Load rarely used panels and engines on first use (src/parts.tsx) instead of importing them statically.')
})
test('panels and engines that load on first use stay out of the first download',()=>{
  const eager=new Set(first().flatMap(c=>Object.keys(c.modules).map(id=>id.startsWith(root)?id.slice(root.length):id)))
  assert.deepEqual(later.filter(m=>eager.has(m)),[],'a static import pulls these into the first download: import them through src/parts.tsx')
  // And each is in a chunk of its own or shared with other parts, so it still ships.
  const shipped=new Set(chunks().flatMap(c=>Object.keys(c.modules).map(id=>id.slice(root.length))))
  assert.deepEqual(later.filter(m=>!shipped.has(m)),[])
})
test('the service worker precaches every chunk, so the app opens offline',()=>{
  const files=JSON.parse(readFileSync(join(dir,'sw.js'),'utf8').match(/files=(\[[^\]]*\])/)[1])
  const assets=(Array.isArray(out)?out[0]:out).output.map(o=>o.fileName)
  assert.ok(chunks().length>10,'the studio is split into chunks')
  assert.deepEqual(assets.filter(f=>!files.includes(f)),[])
})
test('the moods the startup code knows are Discovery’s own',()=>assert.deepEqual([...moodNames],[...moods]))
