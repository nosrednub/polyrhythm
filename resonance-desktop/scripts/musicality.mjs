#!/usr/bin/env node
// Musicality report for presets and Shuffle discoveries. See docs/musicality.md.
//   node scripts/musicality.mjs preset "Long Arc"
//   node scripts/musicality.mjs discovery 24680 --version 3
//   node scripts/musicality.mjs all [--seeds 40] [--json]
// Options: --seconds N (window length), --cycles N, --json.
import {analyze,summary,calm} from '../src/engine/musicality.ts'
import {presets} from '../src/engine/score.ts'
import {recallDiscovery} from '../src/engine/discovery.ts'

const args=process.argv.slice(2)
const flag=(name,fallback)=>{
  const at=args.indexOf('--'+name)
  if(at<0)return fallback
  const value=args[at+1]
  args.splice(at,2)
  return value
}
const json=args.includes('--json')
if(json)args.splice(args.indexOf('--json'),1)
const seconds=flag('seconds'),cycles=flag('cycles')
const window={...(seconds?{seconds:+seconds}:{}),...(cycles?{cycles:+cycles}:{})}
const version=+flag('version',3)
const sample=+flag('seeds',40)
const [command,target]=args

const pct=x=>x===null||x===undefined?'–':Math.round(x*100)+'%'
const num=(x,d=2)=>x===null||x===undefined||!Number.isFinite(x)?'–':String(Math.round(x*10**d)/10**d)
function usage(){
  console.log('Usage:\n  node scripts/musicality.mjs preset "Long Arc"\n  node scripts/musicality.mjs discovery 24680 --version 3\n  node scripts/musicality.mjs all [--seeds 40] [--json]\nOptions: --seconds N, --cycles N, --json')
  process.exit(1)
}
function detail(r){
  if(json){console.log(JSON.stringify(r,null,1));return}
  const p=r.pitch,h=r.harmony,y=r.rhythm,m=r.melody,c=r.pacing
  console.log(`${r.name}\n  score ${r.score}/100 · ${r.voices} voices · ${r.onsets} strikes in ${r.seconds} s`)
  console.log(`  pitch    ${p.distinctPitches} notes (${p.pitchClasses} pitch classes), MIDI ${p.low}–${p.high}; duplicate voices ${p.duplicateVoices}; shared ${pct(p.sharedPitchVoices)}; ${num(p.pitchesPerVoice)} notes/voice/chord; order ${num(p.order)} (start ${num(p.orderAtStart)}); below C3 ${pct(p.lowShare)}`)
  console.log(`  harmony  ${h.multiClusters} coincidences: semitone ${pct(h.semitoneClusters)}, minor 9th ${pct(h.minorNinthClusters)}, tritone ${pct(h.tritoneClusters)}, mud ${pct(h.mudClusters)}; bed rubs ${pct(h.bedRubClusters)}; roughness mean ${num(h.roughnessMean)} p95 ${num(h.roughnessP95)}; off chord ${pct(h.outsideChord)}, off chord and scale ${pct(h.outsideHarmony)}`)
  console.log(`  rhythm   ${num(y.perSecondMean)}/s (p95 ${y.perSecondP95}, max ${y.perSecondMax}; between alignments p95 ${y.betweenP95}); clusters 1:${pct(y.clusterShares.one)} 2–3:${pct(y.clusterShares.few)} 4–8:${pct(y.clusterShares.several)} 9+:${pct(y.clusterShares.many)}; between: largest ${y.betweenLargest}, sparse ${pct(y.betweenSparse)}; silence ${pct(y.silence)}; ${y.subAlignments} sub-alignments (${num(y.subAlignmentsPerMinute)}/min), ${y.reunions} reunions`)
  console.log(`  melody   ${m.steps} steps: stepwise ${pct(m.stepwise)}, leaps over a fifth ${pct(m.leaps)}, mean ${num(m.meanLeap)} st; neighbour voices ${pct(m.neighbourVoice)}; reversals ${pct(m.reversals)}`)
  console.log(`  pacing   ${c.chords} chords; shortest ${num(c.chordMin,1)} s, median ${num(c.chordMedian,1)} s; ${num(c.changesPerMinute)} changes/min; ${c.chromaticChords} chromatic`)
  console.log(r.flags.length?'  flags\n'+r.flags.map(f=>'   - '+f).join('\n'):'  meets the calm bar')
}
function table(rows){
  if(json){console.log(JSON.stringify(rows,null,1));return}
  const cols=[['source',12],['name',44],['score',5],['voices',6],['dup',4],['shared',6],['order',5],['semi',5],['m9',5],['mud',5],['rough',5],['rate',5],['p95',4],['sparse',6],['silence',7],['chord',6],['fails',0]]
  const cell=(r,k)=>{
    const v=r[k]
    if(k==='fails')return v.join(' ')
    if(['shared','semi','m9','mud','sparse','silence'].includes(k))return pct(v)
    if(typeof v==='number')return num(v)
    if(v===null)return '∞'
    return String(v)
  }
  console.log(cols.map(([k,w])=>k.padEnd(w)).join(' '))
  for(const r of rows)console.log(cols.map(([k,w])=>{const s=cell(r,k);return w?(s.length>w?s.slice(0,w-1)+'…':s).padEnd(w):s}).join(' '))
}
const seeds=n=>Array.from({length:n},(_,i)=>i*197%100000)

if(command==='preset'){
  const s=presets.find(p=>p.name.toLowerCase()===String(target).toLowerCase())
  if(!s){console.error('No preset named '+target+'. Presets: '+presets.map(p=>p.name).join(', '));process.exit(1)}
  detail(analyze(s,window))
}else if(command==='discovery'){
  const seed=Number(target)
  if(![1,2,3].includes(version))usage()
  detail(analyze(recallDiscovery(seed,55,version),window))
}else if(command==='all'){
  const rows=[]
  for(const p of presets)rows.push({source:'preset',...summary(analyze(p,window))})
  for(const v of [1,2,3])for(const seed of seeds(sample))
    rows.push({source:`v${v} ${seed}`,...summary(analyze(recallDiscovery(seed,55,v),window))})
  rows.sort((a,b)=>a.score-b.score||a.name.localeCompare(b.name))
  table(rows)
  if(!json){
    console.log('\nAverage score by source (calm bar in docs/musicality.md):')
    for(const g of ['preset','v1','v2','v3']){
      const sub=rows.filter(r=>r.source.startsWith(g))
      const fails={}
      for(const r of sub)for(const f of r.fails)fails[f]=(fails[f]??0)+1
      const top=Object.entries(fails).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>`${k} ${n}/${sub.length}`).join(', ')
      console.log(`  ${g.padEnd(7)} ${num(sub.reduce((a,r)=>a+r.score,0)/sub.length,1)}  ${top||'no failures'}`)
    }
    console.log('Calm limits: '+Object.entries(calm).map(([k,v])=>k+' '+v).join(', '))
  }
}else usage()
