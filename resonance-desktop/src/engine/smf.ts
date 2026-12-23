import {pieceNoteCap,pieceBeatCap,pieceTempoCap,type PieceScore,type PieceNote,type PieceChord} from './piece.ts'
import {chordQuality} from './chords.ts'
import type {Take} from './perform.ts'

// Standard MIDI files (type 0 and 1) as a piece's note score (piece.ts), read in the
// browser from a file the user chooses: nothing is sent anywhere. Notes keep their
// beats (ticks over the file's division), the tempo map and the first time
// signature. Parts: in a file of two or more note tracks the lowest-sounding track
// is the left hand (its notes below F3 the bass, the rest inner voices) and the others
// the right hand: its highest note at each onset the melody, the rest inner voices. A
// single track: the lowest note at an onset below E3 is the bass, the highest from C4 the melody. Notes
// struck within 50 ms are one onset, as fingers land. The sustain pedal (CC 64)
// is kept beside the notes, which last as long as their keys were held. Not in the portable player.
export class SmfError extends Error {}
const fail=(why:string):never=>{throw new SmfError(why)}
interface Raw {track:number;tick:number;on:number;off:number;midi:number;velocity:number}
export function readSmf(bytes:Uint8Array,title='Your file'):PieceScore{
  let at=0
  const u8=()=>at<bytes.length?bytes[at++]:fail('The file ends early.')
  const u16=()=>(u8()<<8)|u8(),u32=()=>((u16()<<16)>>>0)+u16()
  const tag=()=>String.fromCharCode(u8(),u8(),u8(),u8())
  const vlq=()=>{let v=0;for(let j=0;j<4;j++){const b=u8();v=(v<<7)|(b&127);if(!(b&128))return v}return fail('A length in the file is too long.')}
  if(bytes.length<14||tag()!=='MThd')fail('This is not a MIDI file (.mid).')
  const headLength=u32(),format=u16(),tracks=u16(),division=u16()
  at=8+headLength
  if(format>1)fail('Type 2 MIDI files are not supported. Save it as type 0 or 1.')
  if(division&0x8000)fail('This file counts time in SMPTE frames. Save it with beats (ticks per quarter note).')
  const tpq=division||480
  const notes:Raw[]=[],tempo:[number,number][]=[],meters:[number,number,number][]=[],pedals:[number,number][]=[],keys:[number,number,number][]=[]
  for(let t=0;t<tracks&&at<bytes.length;t++){
    if(tag()!=='MTrk')fail('A track of the file is damaged.')
    const size=u32(),end=at+size
    let tick=0,status=0
    const held=new Map<number,{tick:number;velocity:number}>()
    let down=-1
    const lift=(when:number)=>{if(down>=0&&when>down)pedals.push([down,when]);down=-1}
    const release=(key:number,when:number)=>{
      const n=held.get(key)
      if(!n)return
      held.delete(key)
      notes.push({track:t,tick:n.tick,on:n.tick,off:Math.max(when,n.tick+1),midi:key&127,velocity:n.velocity})
    }
    while(at<end){
      tick+=vlq()
      let b=u8()
      if(b===0xFF){
        const type=u8(),length=vlq(),data=bytes.subarray(at,at+length)
        at+=length
        if(type===0x51&&length===3)tempo.push([tick,60000000/((data[0]<<16)|(data[1]<<8)|data[2])])
        if(type===0x58&&length>=2)meters.push([tick,data[0],2**data[1]])
        // Key signature: sharps (negative: flats) and major (0) or minor (1).
        if(type===0x59&&length===2)keys.push([tick,data[0]>127?data[0]-256:data[0],data[1]])
        if(type===0x2F)break
        continue
      }
      if(b===0xF0||b===0xF7){at+=vlq();continue}
      if(b<0x80){if(!status)fail('A track of the file is damaged.');at--;b=status}else status=b
      const kind=b&0xF0,channel=b&15,d1=u8(),d2=kind===0xC0||kind===0xD0?0:u8()
      const key=channel*128+d1
      if(kind===0x90&&d2>0){release(key,tick);held.set(key,{tick,velocity:d2})}
      else if(kind===0x80||kind===0x90)release(key,tick)
      else if(kind===0xB0&&d1===64){
        if(d2<64)lift(tick)
        else if(down<0)down=tick
      }
    }
    for(const k of held.keys())release(k,tick)
    lift(tick)
    at=end
  }
  if(!notes.length)fail('The file has no notes.')
  if(notes.length>pieceNoteCap)fail('The file has more than '+pieceNoteCap+' notes.')
  const beat=(tick:number)=>Math.round(tick/tpq*1e4)/1e4
  // Parts: the lowest track on average is the left hand.
  const tracksWith=[...new Set(notes.map(n=>n.track))]
  const mean=(t:number)=>{const l=notes.filter(n=>n.track===t);return l.reduce((a,n)=>a+n.midi,0)/l.length}
  const left=tracksWith.length>1?tracksWith.reduce((a,b)=>mean(b)<mean(a)?b:a):-1
  // At each onset the highest note of the right hand is the melody and the rest inner voices,
  // so a chord under a held melody note reads as harmony.
  notes.sort((a,b)=>a.on-b.on||a.midi-b.midi)
  const tops=new Map<number,number>(),lows=new Map<number,number>()
  // Onsets: each note's tick becomes that of the first note struck with it, 50 ms at the first tempo.
  const near=.05*(tempo[0]?.[1]??120)/60*tpq
  let onset=-Infinity
  for(const n of notes){if(n.on-onset>near)onset=n.on;n.tick=onset}
  for(const n of notes){tops.set(n.tick,Math.max(tops.get(n.tick)??0,n.midi));lows.set(n.tick,Math.min(lows.get(n.tick)??127,n.midi))}
  const part=(n:Raw)=>{
    if(left>=0)return n.track===left?(n.midi<53?0:1):n.midi===tops.get(n.tick)?2:1
    return n.midi<52&&n.midi===lows.get(n.tick)?0:n.midi>=60&&n.midi===tops.get(n.tick)?2:1
  }
  const list:PieceNote[]=notes.map(n=>[beat(n.on),Math.max(.01,beat(n.off)-beat(n.on)),n.midi,Math.max(1,Math.min(127,n.velocity)),part(n)])
  const firstMeter=meters.sort((a,b)=>a[0]-b[0])[0]
  const meter:[number,number]=firstMeter&&firstMeter[1]>=1&&firstMeter[1]<=32&&[1,2,4,8,16,32].includes(firstMeter[2])?[firstMeter[1],firstMeter[2]]:[4,4]
  const bar=meter[0]*4/meter[1],last=Math.max(...list.map(n=>n[0]+n[1]))
  const length=Math.max(bar,Math.ceil(last/bar-1e-6)*bar)
  if(length>pieceBeatCap)fail('The file is longer than '+pieceBeatCap+' beats.')
  // The tempo map: the first tempo at beat 0, then each change (rounded to a thousandth of a BPM).
  const map=tempo.sort((a,b)=>a[0]-b[0]).map(([t,bpm]):[number,number]=>[beat(t),Math.round(Math.max(10,Math.min(400,bpm))*1000)/1000])
  // Before the first tempo event a file plays at 120 BPM.
  const steady:[number,number][]=[]
  for(const [b,bpm] of map){
    const last=steady[steady.length-1]
    if(last&&last[0]===b)last[1]=bpm
    else if(!last||last[1]!==bpm)steady.push([b,bpm])
  }
  if(!steady.length||steady[0][0]>0)steady.unshift([0,120])
  // The pedal, from whichever track or channel holds it: one list of spans, none past the end.
  const pedal:[number,number][]=[]
  for(const [a,b] of pedals.sort((x,y)=>x[0]-y[0]).map(p=>p.map(t=>Math.min(length,beat(t))))){
    const last=pedal[pedal.length-1]
    if(last&&a<=last[1])last[1]=Math.max(last[1],b)
    else if(b>a)pedal.push([a,b])
  }
  const firstKey=keys.sort((a,b)=>a[0]-b[0])[0],sharps=firstKey&&Math.max(-7,Math.min(7,firstKey[1]))
  const key=firstKey?{root:(((sharps*7)%12+12)%12+(firstKey[2]?9:0))%12,scale:firstKey[2]?'Minor' as const:'Major' as const}:undefined
  return {v:1,title:title.slice(0,200),after:'your file',fidelity:'your file',meter,tempo:steady.slice(0,pieceTempoCap),length,notes:list,...pedal.length?{pedal}:{},...key?{key}:{}}
}
// A small type 1 file from notes (recordings and tests): [tick, length, key, velocity, track].
export function writeSmf(notes:[number,number,number,number,number][],{tpq=480,bpm=60,meter=[4,4] as [number,number],pedal=[] as [number,number][]}={}){
  const vlq=(v:number)=>{const out=[v&127];while((v>>=7))out.unshift((v&127)|128);return out}
  const track=(events:[number,number[]][])=>{
    const sorted=[...events].sort((a,b)=>a[0]-b[0]),body:number[]=[]
    let last=0
    for(const [t,data] of sorted){body.push(...vlq(t-last),...data);last=t}
    body.push(0,0xFF,0x2F,0)
    return [0x4D,0x54,0x72,0x6B,(body.length>>>24)&255,(body.length>>16)&255,(body.length>>8)&255,body.length&255,...body]
  }
  const us=Math.round(60000000/bpm)
  const head:[number,number[]][]=[[0,[0xFF,0x51,3,(us>>16)&255,(us>>8)&255,us&255]],[0,[0xFF,0x58,4,meter[0],Math.log2(meter[1]),24,8]]]
  const ids=[...new Set(notes.map(n=>n[4]))].sort((a,b)=>a-b)
  for(const [a,b] of pedal)head.push([a,[0xB0,64,127]],[b,[0xB0,64,0]])
  const tracks=ids.map(id=>track(notes.filter(n=>n[4]===id).flatMap(([t,d,k,v]):[number,number[]][]=>[[t,[0x90,k,v]],[t+d,[0x80,k,0]]])))
  return new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,1,0,tracks.length+1,(tpq>>8)&255,tpq&255,...track(head),...tracks.flat()])
}
// A take (perform.ts) as a MIDI file: seconds become beats at its steady tempo, nothing is moved to
// a grid. Beat 0 is its first note, or the start of the bar that note fell in when the piece was playing.
export function takeFile(t:Take){
  const tpq=960,bar=t.meter[0]*4/t.meter[1],lead=(t.beat??0)%bar,first=t.notes[0].on
  const tick=(at:number)=>Math.max(0,Math.round((lead+(at-first)*t.bpm/60)*tpq))
  return writeSmf(t.notes.map(n=>[tick(n.on),Math.max(1,tick(n.up??n.off!)-tick(n.on)),n.midi,Math.max(1,Math.round(n.velocity*127)),1]),{tpq,bpm:t.bpm,meter:t.meter,pedal:(t.pedal??[]).map(([a,b])=>[tick(a),tick(b)])})
}

// Chords read from a score's notes, one a bar (consecutive equal bars merged), so the variation
// voices and the chord bed can follow a piece that brings none (a MIDI file, a public-domain
// score). Each bar's pitch classes are weighted by how often and how long they sound; the four
// strongest and the bass (the lowest note sounding at the bar's start, else its lowest) make the chord,
// named from the chord table on the root that makes the plainest chord (a third and a fifth).
export function inferChords(score:PieceScore):PieceChord[]{
  const bar=score.meter[0]*4/score.meter[1],out:PieceChord[]=[]
  for(let b=0;b<score.length-1e-9;b+=bar){
    const end=b+bar,weight=new Array(12).fill(0)
    let low=128,first=128
    for(const [at,d,m,v] of score.notes){
      const over=Math.min(end,at+d)-Math.max(b,at)
      if(over<=0)continue
      weight[m%12]+=(1+over)*(1+v/127)
      low=Math.min(low,m)
      if(at<=b+1e-6)first=Math.min(first,m)
    }
    if(low>127){if(out.length)continue;else{out.push({b,root:0,tones:[12,16,19],label:''});continue}}
    const bass=(first<128?first:low)%12
    const strong=weight.map((w,pc)=>[w,pc]).filter(([w])=>w>0).sort((x,y)=>y[0]-x[0]).slice(0,4).map(([,pc])=>pc)
    const set=[...new Set([bass,...strong])]
    // The root that makes the plainest chord: a third and a fifth over it count most, the bass next.
    const named=(pcs:number[])=>{
      let best:{root:number;label:string}|undefined,top=-1
      for(const r of pcs){
        const rel=pcs.map(pc=>(pc-r+12)%12),label=chordQuality(rel)
        if(label===undefined)continue
        const fit=(rel.includes(7)?2:0)+(rel.includes(3)||rel.includes(4)?2:0)+(r===bass?1:0)
        if(fit>top){top=fit;best={root:r,label}}
      }
      return best
    }
    const hit=named(set)??named([bass,...strong.slice(0,3)].filter((x,i,a)=>a.indexOf(x)===i))??{root:bass,label:''}
    const tones=set.map(pc=>12+(pc-hit.root+12)%12).sort((x,y)=>x-y)
    const chord:PieceChord=hit.root===bass?{b,root:hit.root,tones,label:hit.label}:{b,root:hit.root,tones,label:hit.label+'/'+'C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')[bass],bass}
    const last=out[out.length-1]
    if(last&&last.root===chord.root&&last.bass===chord.bass&&last.tones.join()===chord.tones.join())continue
    out.push(chord)
  }
  return out
}
