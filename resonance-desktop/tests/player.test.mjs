import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('portable build initializes, animates and schedules using browser doubles',async()=>{
 const html=readFileSync('Resonance-Player.html','utf8')
 const js=html.split('<script>')[1].split('</script>')[0]
 const elements=new Map()
 let frame,strokes=0,starts=0
 const noop=()=>{}
 const graphics=new Proxy({stroke(){strokes++},createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
 const element=()=>({style:{},classList:{toggle:()=>true},clientWidth:390,clientHeight:380,append:noop,replaceChildren:noop,add:noop,getContext:()=>graphics})
 const querySelector=q=>{
   if(!elements.has(q))elements.set(q,element())
   return elements.get(q)
 }
 const param={setTargetAtTime:noop,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,cancelScheduledValues:noop,setValueCurveAtTime:noop}
 const node=()=>({connect:x=>x,disconnect:noop,gain:{...param},ratio:{...param},threshold:{...param},knee:{...param},attack:{...param},release:{...param},pan:{},delayTime:{...param},frequency:{...param},Q:{...param},playbackRate:{...param},start(){starts++},stop:noop})
 class AudioContext{
   currentTime=0;state='running';sampleRate=8000
   createBiquadFilter=node;createGain=node;createConvolver=node;createDelay=node;createStereoPanner=node;createDynamicsCompressor=node;createWaveShaper=node;createOscillator=node;createBufferSource=node
   // Rendered instruments (Discovery v4 shuffles) copy samples into buffers.
  createBuffer(channels,length,rate){return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:()=>new Float32Array(24000),copyToChannel:noop}}
 }
 const env={AudioContext,document:{querySelector,createElement:element},window:{setInterval:()=>1},clearInterval:noop,setTimeout:()=>1,clearTimeout:noop,
   devicePixelRatio:2,requestAnimationFrame:f=>{frame=f},Option:class{},structuredClone,
   ResizeObserver:class{constructor(cb){this.observe=cb}}}
 runInNewContext(js+';globalThis.player=p',env)
 assert.ok(strokes>0)
 await querySelector('#play').onclick()
 assert.ok(env.player.playing&&starts>0)
 for(let i=0;i<8;i++){
   env.player.mixer.ctx.currentTime+=.1
   frame()
   querySelector('#next').onclick()
 }
 querySelector('#shuffle').onclick()
 querySelector('#mute').onclick()
 assert.ok(env.player.muted)
 await querySelector('#play').onclick()
 assert.equal(env.player.playing,false)
})
