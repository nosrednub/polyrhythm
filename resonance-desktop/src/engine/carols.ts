import type {PieceNote,PieceChord,PieceScore} from './piece.ts'

// The tunes behind the Christmas scenes (docs/compositions/christmas.md): data only, like piece.ts, so score.ts can
// build presets from it at load. Sources are all long in the public domain; the arrangements are our own.
// A tune is its notes in order, MIDI note and length in beats (1 when left out), with . for a rest.
type Tune=[beat:number,length:number,midi:number][]
export function readTune(text:string):Tune{
  const out:Tune=[]
  let b=0
  for(const word of text.split(' ')){
    const [n,d='1']=word.split(':')
    if(n!=='.')out.push([b,+d,+n])
    b+=+d
  }
  return out
}
const holy='67:2 67 70:1.5 69:.5 67 65:1.5 67:.5 65 62:3 ',still='65:1.5 67:.5 65 62:3 '
const sleeve='69:2 66 62:1.5 64:.5 66 ',sigh='67:1.5 66:.5 64 63:1.5 61:.5 63 64:',descant='74:3 74:1.5 73:.5 71 '+sleeve
const captive='67 69 65 62 65 67 64 62 60 62:3',bleak='69:1.5 70:.5 72 69 67:2 65:2 ',stone='67 69 67:1.5 65:.5 65:4'
export const tunes={
  // Gruber, 1818: 24 bars of 3/4 in B flat.
  silentNight:still+still+'72:2 72 69:3 70:2 70 65:3 '+holy+holy+'72:2 72 75:1.5 72:.5 69 70:3 74:3 70 65 62 65:1.5 63:.5 60 58:6',
  // England, 1580: 16 bars of 6/8 in E minor, an eighth note a beat.
  greensleeves:'67:2 69 71:1.5 72:.5 71 '+sleeve+'67:2 64 64:1.5 63:.5 64 66:2 63 59:2 64 67:2 69 71:1.5 72:.5 71 '+sleeve+sigh+'6 '+
    descant+'67:2 64 64:1.5 63:.5 64 66:2 63 59:3 '+descant+sigh+'5 64',
  // France, 15th century: plainsong in D minor, 72 even beats.
  veni:'62 65 69 69 69 67 70 69 67 65 '+captive+' 67 67 62 62 64 65:2 64 62 60:3 65 67 69 69 69 67 70 69 67 65:3 72 72:2 . 69 69:2 . 69 67 70 69 67 65 '+captive,
  // Holst, 1906: 16 bars of 4/4 in F.
  cranham:bleak+'67:1.5 69:.5 67 62 67:4 '+bleak+stone+' 70 69 70 72 74:2 69:2 72 69 67 65 67:4 '+bleak+stone
}
// A carol as a ground (Pieces): its tune, its bass and chords, and streams of chord tones at whole-number rates against it.
// chords: how many beats each lasts, then its root, label and notes, the bass first. A stream has n notes every span beats, each run
// moving from one end of its register to the other on notes of its own.
interface SnowStream {span:number;notes:number;from:number;to:number;velocity:number;bars?:[number,number]}
type CarolHarmony=[beats:number,root:number,label:string,notes:number[]][]
function carolGround(title:string,after:string,text:string,meter:[number,number],bar:number,bpm:number,harmony:CarolHarmony,streams:SnowStream[],loud:number):PieceScore{
  const notes:PieceNote[]=readTune(text).map(([b,d,m])=>[b,d,m,loud+(b%bar?0:8),2]),chords:PieceChord[]=[]
  let at=0
  for(const [beats,root,label,[bass,...upper]] of harmony){
    chords.push({b:at,root,tones:upper.map(m=>m-48-root),label,...bass%12===root?{}:{bass:bass%12}})
    for(let b=at;b<at+beats;b+=bar)notes.push([b,bar,(b-at)/bar%2?bass+(bass<43?12:0):bass,64,0])
    at+=beats
  }
  const tones=(b:number)=>{let j=0;while(j+1<chords.length&&chords[j+1].b<=b+1e-6)j++;return new Set([chords[j].root,...chords[j].tones.map(t=>(chords[j].root+t+60)%12)])}
  for(const {span,notes:n,from,to,velocity,bars=[0,Infinity]} of streams)for(let b0=0;b0<at;b0+=span){
    if(b0/bar<bars[0]||b0/bar>=bars[1])continue
    const way=Math.sign(to-from)
    let last=from-way
    for(let j=0;j<n;j++){
      const b=b0+span*j/n,own=tones(b)
      // The chord tone nearest its place on the way, always past the note before it.
      let m=Math.round(from+(to-from)*j/(n-1))
      if((m-last)*way<=0)m=last+way
      while(!own.has(m%12))m+=way
      notes.push([+b.toFixed(6),span/n,last=m,velocity,1])
    }
  }
  return {v:1,title,after,fidelity:'after',meter,tempo:[[0,bpm]],length:at,notes,chords}
}
// Silent Night: five and eight falling notes every four bars, against the three beats of the tune. The harmony is the carol's;
// the second time through its third line the chord is C minor, and its last long note stands on G minor.
export function silentNightGround(){
  const I:[number,string,number[]]=[10,'',[46,53,58,62]],IV:[number,string,number[]]=[3,'',[39,55,58,63]],V:[number,string,number[]]=[5,'7',[41,51,57,60]]
  return carolGround('Silent Night','after Gruber, Stille Nacht (1818)',tunes.silentNight,[3,4],3,34,
    [[12,...I],[6,...V],[6,...I],[6,...IV],[6,...I],[6,0,'m7',[36,51,55,58]],[6,...I],[6,...V],[3,...I],[3,7,'m',[43,58,62]],[3,...I],[3,...V],[6,...I]],
    [{span:12,notes:8,from:87,to:70,velocity:40},{span:12,notes:5,from:82,to:63,velocity:44}],72)
}
// Greensleeves: a harp climbs, four notes to a bar of six at first, five under the refrain.
export function greensleevesGround(){
  const e:[number,string,number[]]=[4,'m',[40,55,59,64]],d:[number,string,number[]]=[2,'',[38,57,62,66]],c:[number,string,number[]]=[0,'',[36,55,60,64]],b:[number,string,number[]]=[11,'',[35,54,59,63]],g:[number,string,number[]]=[7,'',[43,59,62,67]]
  const line:CarolHarmony=[[6,...e],[6,...d],[6,...c],[6,...b],[6,...e],[6,...d],[6,...b],[6,...e]]
  return carolGround('Greensleeves','after the English tune (1580)',tunes.greensleeves,[6,8],6,70,
    [...line,[6,...g],[6,...d],[6,...c],[6,...b],[6,...g],[6,...d],[6,...b],[6,...e]],
    [{span:6,notes:4,from:48,to:66,velocity:52,bars:[0,8]},{span:6,notes:5,from:50,to:74,velocity:50,bars:[8,16]}],74)
}
