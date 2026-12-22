export const instruments = ['Glass', 'Felt', 'Marimba', 'Pad', 'Sine', 'Triangle', 'Square', 'Saw'] as const
export type Instrument = typeof instruments[number]
export const keys = 'C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
export const scales: Record<string,number[]> = {
  Minor:[0,2,3,5,7,8,10], Major:[0,2,4,5,7,9,11], Pentatonic:[0,2,4,7,9],
  'Minor pentatonic':[0,3,5,7,10], Lydian:[0,2,4,6,7,9,11], Dorian:[0,2,3,5,7,9,10],
  Phrygian:[0,1,3,5,7,8,10], 'Harmonic minor':[0,2,3,5,7,8,11],
  'Whole tone':[0,2,4,6,8,10], Blues:[0,3,5,6,7,10]
}
export const palettes: Record<string,string[]> = {
  Aurora:['#92f5d1','#5ae1e5','#82baff','#ab9bf9','#dda5ff','#ffabe1','#ffaf98','#ffd798'],
  Ember:['#fff4b6','#ffd070','#ff9765','#ff6c64','#f998b7','#c992ef'],
  Glacier:['#f7ffff','#a8f5ff','#67d2f9','#819efb','#c3bcff']
}
export interface Layer {
  turns?:number; degree:number; pan:number; volume:number; phase:number; muted:boolean; sound:Instrument|'Inherit'
}
export function makeScore(name:string) {
  const layers:Layer[] = Array.from({length:12},(_,i)=>({
    degree:i,pan:Math.round(Math.sin(i*2.4)*55),volume:80,phase:0,muted:false,sound:'Inherit'
  }))
  return {name,layers,count:8,bpm:72,cycle:64,root:2,scale:'Minor',sound:'Glass' as Instrument,
    octave:3,mode:'Fixed',chaos:8,harmony:85,space:46,delay:18,volume:55,attack:8,release:2300,
    palette:'Aurora',trail:65,glow:72,links:20,ellipse:0,seed:724}
}
export type Score = ReturnType<typeof makeScore> & {seconds?:number}
function preset(name:string, changes:Partial<Score>):Score {return {...makeScore(name),...changes}}
export const presets = [
  makeScore('Celestial Clockwork'),
  preset('Midnight Rain',{count:9,bpm:64,cycle:128,root:9,scale:'Minor pentatonic',sound:'Felt',space:65,palette:'Glacier',mode:'Wander'}),
  preset('The Great Convergence',{count:12,bpm:120,cycle:600,root:0,scale:'Major',harmony:100,chaos:0,links:50}),
  preset('Japanese Garden',{count:6,bpm:56,cycle:32,root:7,scale:'Pentatonic',sound:'Marimba',mode:'Rise',release:1300}),
  preset('Northern Lights',{bpm:52,cycle:128,root:5,scale:'Lydian',sound:'Pad',attack:340,release:4200,ellipse:24,trail:90}),
  preset('Ember Dance',{bpm:104,cycle:32,count:7,scale:'Dorian',palette:'Ember',sound:'Marimba',mode:'Bounce',chaos:28}),
  preset('Deep Space',{count:5,bpm:42,octave:2,cycle:256,root:4,sound:'Sine',space:80,delay:42,release:5000,palette:'Glacier'}),
  preset('Prism',{count:10,bpm:88,scale:'Whole tone',mode:'Wander',ellipse:38,links:80,harmony:40})
]
export function surprise(volume:number):Score {
  const pick=<T>(arr:readonly T[])=>arr[Math.floor(Math.random()*arr.length)]
  const seed=Math.floor(Math.random()*99999)
  return {...structuredClone(pick(presets)),name:'Discovery '+seed,seed,volume,
    root:pick(keys.map((_,i)=>i)),count:5+seed%8,scale:pick(Object.keys(scales)),
    sound:pick(instruments.slice(0,5)),palette:pick(Object.keys(palettes)),mode:pick(['Fixed','Rise','Bounce','Wander'])}
}
export function randomAt(seed:number,n:number) {
  const x=Math.sin(seed*17.13+n*127.17)*43758.5453
  return x-Math.floor(x)
}
export function note(s:Score,i:number,k:number) {
  const d=s.layers[i].degree, scale=scales[s.scale], len=scale.length
  const noise=(j:number)=>randomAt(s.seed,k*139+i*23+j)
  let degree=randomAt(s.seed,i+17)<s.harmony/100? [0,2,4,6,7,9,11,13,14,16,18,20][d]:d
  if(s.mode==='Rise') degree+=k%4
  if(s.mode==='Fall') degree+=3-k%4
  if(s.mode==='Bounce') degree+=Math.abs(k%6-3)
  if(s.mode==='Wander') degree+=Math.floor(noise(1)*5)-2
  if(noise(2)<s.chaos/100) degree+=Math.floor(noise(3)*5)-2
  const rogue=noise(4)<s.chaos*.0014*(1-s.harmony/100)
  const midi=12*(s.octave+1)+s.root+scale[(degree%len+len)%len]+12*Math.floor(degree/len)+Number(rogue)
  return {midi:Math.max(24,Math.min(108,midi)),velocity:.67+noise(5)*(.1+s.chaos*.002),rogue}
}
export function timeLabel(sec:number) {
  const t=Math.max(0,Math.ceil(sec))
  return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
