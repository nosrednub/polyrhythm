// Strikes in [from, to) of an arrangement that runs in passes of T beats (a conversation, a drawing, a
// turn of a piece): every audible lane, from the passes the window touches, in time order. A strike may
// ring on into the next pass, so the pass before counts too. `events` gives a pass's strikes, sorted by beat.
export function passHits(T:number,from:number,to:number,events:(n:number)=>readonly {i:number;k:number;beat:number}[],audible:readonly boolean[]){
  const hits:{i:number;k:number;beat:number}[]=[]
  if(!(to>from)||!(T>0))return hits
  for(let n=Math.max(0,Math.floor(from/T)-1);n*T<to;n++){
    const list=events(n)
    let lo=0,hi=list.length
    while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].beat<from-1e-9)lo=mid+1;else hi=mid}
    for(let x=lo;x<list.length&&list[x].beat<to-1e-9;x++){
      const {i,k,beat}=list[x]
      if(audible[i])hits.push({i,k,beat})
    }
  }
  return hits.sort((a,b)=>a.beat-b.beat||a.i-b.i)
}
