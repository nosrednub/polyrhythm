// Grand Piano beside published piano facts, measured on its renders (no browser): node scripts/piano.mjs
// Targets and where they come from: docs/instruments.md, "Grand Piano, measured".
import {renderNote} from '../src/engine/instruments.ts'
import {magnitude,peak,centroid} from './spectrum.mjs'

const hz=m=>440*2**((m-69)/12),db=x=>20*Math.log10(x),sr=48000
// A slope in dB/s through the levels of one frequency between two times.
function slope(x,rate,f,from,to){
  const w=.25,at=t=>db(magnitude(x,rate,f,Math.round(t*rate),Math.round(w*rate)))
  let n=0,st=0,sl=0,stt=0,stl=0
  for(let t=from;t<=to;t+=(to-from)/12){const l=at(t);n++;st+=t;sl+=l;stt+=t*t;stl+=t*l}
  return (n*stl-st*sl)/(n*stt-st*st)
}
const rows=[]
for(const midi of [24,36,48,60,63,72,84,96]){
  const [soft,mid,hard]=[0,1,2].map(l=>renderNote('Grand Piano',midi,l,sr)),x=mid.channels[0],rate=mid.sampleRate,f=hz(midi)
  // B from how sharp the highest strong partial sits: f_k = k f1 sqrt((1+Bk²)/(1+B)).
  const k=midi<50?16:midi<70?10:midi<85?6:3,model=Math.exp(-.0847*midi-5.82)+Math.exp(.0926*midi-13.64)
  const guess=k*f*Math.sqrt((1+model*k*k)/(1+model)),r=peak(x,rate,guess,25,Math.round(.02*rate),Math.round(.5*rate))/(k*f),B=(r*r-1)/(k*k-r*r)
  // Time for the whole note to fall 20 dB from its loudest 50 ms.
  const w=Math.round(.05*rate),level=i=>{let s=0;for(let j=i;j<i+w;j++)s+=x[j]*x[j];return 10*Math.log10(s/w)}
  const rms=(at,len)=>{const xs=x.subarray(Math.round(at*rate),Math.round((at+len)*rate));return 10*Math.log10(xs.reduce((s,v)=>s+v*v,0)/xs.length)}
  let top=-99;for(let i=0;i<.3*rate;i+=w)top=Math.max(top,level(i))
  let i=0;while(i+w<x.length&&level(i)>top-20)i+=w
  let best=Infinity;for(let j=0;j<3;j++){const t=performance.now();renderNote('Grand Piano',midi,1,sr);best=Math.min(best,performance.now()-t)}
  const p=j=>db(magnitude(x,rate,f*j*Math.sqrt((1+model*j*j)/(1+model)),Math.round(.02*rate),Math.round(.3*rate)))
  rows.push({midi,Hz:Math.round(f),'B x1e-4':+(B*1e4).toFixed(2),'model B':+(model*1e4).toFixed(2),
    'prompt dB/s':+slope(x,rate,f,.05,midi>80?.6:1.2).toFixed(1),'after dB/s':+(x.length/rate>8.8?(rms(8,1)-rms(4.5,1))/3.5:NaN).toFixed(1),'T20 s':+(i/rate).toFixed(2),
    'p2 dB':+(p(2)-p(1)).toFixed(0),'p4 dB':+(p(4)-p(1)).toFixed(0),'p8 dB':+(p(8)-p(1)).toFixed(0),
    'centroid pp/mf/ff':[soft,mid,hard].map(n=>Math.round(centroid(n,.01))).join(' '),seconds:+(x.length/rate).toFixed(1),MB:+(x.length*4/1e6).toFixed(2),ms:+best.toFixed(0)})
}
console.table(rows)
