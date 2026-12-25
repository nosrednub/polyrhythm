// A Web Audio context that only records what is built: the nodes, their connections and their level events.
export function fakeAudio(t){
  const created=[],clock={now:10,heard:false}
  const param=value=>({value,events:[],ramps:[],setTargetAtTime(v,at){this.events.push([v,at])},setValueAtTime(v,at){this.events.push([v,at])},
    linearRampToValueAtTime(v,at){this.ramps.push([v,at])},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setValueCurveAtTime(){}})
  const node=kind=>()=>{
    const n={kind,out:[],connect(x){n.out.push(x);return x},disconnect(){n.out=[];n.gone=true},start(){},stop(){n.stopped=true},fftSize:32,
      getFloatTimeDomainData(w){w.fill(clock.heard?.1:0)}}
    for(const k of ['gain','delayTime','frequency','offset','playbackRate','Q','pan','threshold','knee','ratio','attack','release','positionX','positionY','positionZ'])n[k]=param(0)
    created.push(n)
    return n
  }
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class{
    state='running';sampleRate=48000;destination={}
    get currentTime(){return clock.now}
    createBuffer(channels,length,sampleRate){return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:()=>new Float32Array(length)}}
    close(){}
  }
  for(const [name,kind] of Object.entries({Gain:'gain',Convolver:'convolver',Delay:'delay',BiquadFilter:'filter',WaveShaper:'shaper',DynamicsCompressor:'compressor',
    StereoPanner:'pan',Oscillator:'osc',BufferSource:'buffer',ConstantSource:'constant',Panner:'panner',Analyser:'analyser'}))
    AudioContext.prototype['create'+name]=node(kind)
  return {created,clock}
}
