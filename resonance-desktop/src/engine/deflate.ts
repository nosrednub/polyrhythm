// Raw DEFLATE (RFC 1951), small and synchronous, for full-scene share links
// (sceneLink.ts). Share runs inside the tap, where the share sheet and the
// clipboard need it, so the link cannot wait for CompressionStream; and one
// encoder gives the same link in every browser and in Node. The output is
// standard deflate-raw: DecompressionStream and zlib read it too.
const lengthBase=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]
const lengthExtra=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]
const distBase=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]
const distExtra=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]
const lengthOrder=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]
const codeOf=(base:number[],v:number)=>{let i=base.length-1;while(base[i]>v)i--;return i}

// Huffman code lengths of at most `limit` bits, at least two codes in use.
function huffmanLengths(freq:number[],limit:number):number[]{
  const f=freq.slice()
  let used=f.filter(n=>n>0).length
  for(let i=0;used<2;i++)if(!f[i]){f[i]=1;used++}
  for(;;){
    type Node={w:number;sym?:number;kids?:[Node,Node]}
    let nodes:Node[]=f.flatMap((w,sym)=>w?[{w,sym}]:[])
    while(nodes.length>1){
      nodes.sort((a,b)=>a.w-b.w)
      const [a,b]=nodes
      nodes=[{w:a.w+b.w,kids:[a,b]},...nodes.slice(2)]
    }
    const out=f.map(()=>0)
    let deepest=0
    const walk=(n:Node,d:number)=>{if(n.kids){walk(n.kids[0],d+1);walk(n.kids[1],d+1)}else{out[n.sym!]=d;deepest=Math.max(deepest,d)}}
    walk(nodes[0],0)
    if(deepest<=limit)return out
    for(let i=0;i<f.length;i++)if(f[i])f[i]=(f[i]>>1)|1
  }
}
// Canonical codes, bit-reversed for writing least significant bit first.
function canonical(lengths:number[]){
  const count=new Array(16).fill(0),next=new Array(16).fill(0)
  for(const n of lengths)if(n)count[n]++
  for(let b=1,code=0;b<16;b++){code=(code+count[b-1])<<1;next[b]=code}
  return lengths.map(n=>{
    if(!n)return 0
    let c=next[n]++,r=0
    for(let i=0;i<n;i++){r=(r<<1)|(c&1);c>>=1}
    return r
  })
}

export function deflateRaw(data:Uint8Array):Uint8Array{
  const out:number[]=[]
  let acc=0,bits=0
  const put=(v:number,n:number)=>{acc|=v<<bits;bits+=n;while(bits>=8){out.push(acc&255);acc>>>=8;bits-=8}}
  // LZ77 over a 32 KB window: hash chains on three bytes, one step of lazy matching.
  const head=new Int32Array(1<<15).fill(-1),prev=new Int32Array(32768)
  const hash=(i:number)=>((data[i]<<10)^(data[i+1]<<5)^data[i+2])&32767
  const insert=(i:number)=>{if(i+2<data.length){const h=hash(i);prev[i&32767]=head[h];head[h]=i}}
  const longest=(i:number)=>{
    let best=0,dist=0
    if(i+2>=data.length)return [0,0]
    const max=Math.min(258,data.length-i)
    for(let j=head[hash(i)],chain=256;j>=0&&i-j<=32768&&chain--;j=prev[j&32767]){
      if(data[j+best]!==data[i+best])continue
      let n=0
      while(n<max&&data[j+n]===data[i+n])n++
      if(n>best){best=n;dist=i-j;if(n===max)break}
    }
    return best>=3?[best,dist]:[0,0]
  }
  const symbols:number[]=[]  // literal, or length<<16|distance
  for(let i=0;i<data.length;){
    const [n,d]=longest(i)
    if(n){
      insert(i)
      const [n2]=longest(i+1)
      if(n2>n){symbols.push(data[i]);i++;continue}
      symbols.push(n<<16|d)
      for(let k=1;k<n;k++)insert(i+k)
      i+=n
    }else{insert(i);symbols.push(data[i]);i++}
  }
  const blockSize=16384
  for(let start=0;start===0||start<symbols.length;start+=blockSize){
    const block=symbols.slice(start,start+blockSize),last=start+blockSize>=symbols.length
    const litFreq=new Array(286).fill(0),distFreq=new Array(30).fill(0)
    for(const s of block){
      if(s<256)litFreq[s]++
      else{litFreq[257+codeOf(lengthBase,s>>>16)]++;distFreq[codeOf(distBase,s&65535)]++}
    }
    litFreq[256]=1
    const litLen=huffmanLengths(litFreq,15),distLen=huffmanLengths(distFreq,15)
    let hlit=286;while(hlit>257&&!litLen[hlit-1])hlit--
    let hdist=30;while(hdist>1&&!distLen[hdist-1])hdist--
    // Code lengths, run-length coded (16 repeats the last, 17 and 18 run zeros).
    const all=[...litLen.slice(0,hlit),...distLen.slice(0,hdist)],runs:[number,number,number][]=[]
    for(let i=0;i<all.length;){
      const v=all[i];let n=1
      while(i+n<all.length&&all[i+n]===v)n++
      let left=n
      if(v===0)while(left>=3){const k=Math.min(left,138);runs.push(k>=11?[18,k-11,7]:[17,k-3,3]);left-=k}
      else{
        runs.push([v,0,0]);left--
        while(left>=3){const k=Math.min(left,6);runs.push([16,k-3,2]);left-=k}
      }
      while(left-->0)runs.push([v,0,0])
      i+=n
    }
    const clFreq=new Array(19).fill(0)
    for(const [c] of runs)clFreq[c]++
    const clLen=huffmanLengths(clFreq,7),clCode=canonical(clLen)
    let hclen=19;while(hclen>4&&!clLen[lengthOrder[hclen-1]])hclen--
    put(last?1:0,1);put(2,2)
    put(hlit-257,5);put(hdist-1,5);put(hclen-4,4)
    for(let i=0;i<hclen;i++)put(clLen[lengthOrder[i]],3)
    for(const [c,extra,n] of runs){put(clCode[c],clLen[c]);if(n)put(extra,n)}
    const litCode=canonical(litLen),distCode=canonical(distLen)
    for(const s of block){
      if(s<256){put(litCode[s],litLen[s]);continue}
      const n=s>>>16,d=s&65535,lc=codeOf(lengthBase,n),dc=codeOf(distBase,d)
      put(litCode[257+lc],litLen[257+lc]);if(lengthExtra[lc])put(n-lengthBase[lc],lengthExtra[lc])
      put(distCode[dc],distLen[dc]);if(distExtra[dc])put(d-distBase[dc],distExtra[dc])
    }
    put(litCode[256],litLen[256])
  }
  if(bits)out.push(acc&255)
  return Uint8Array.from(out)
}

// Reads stored, fixed and dynamic blocks. Throws on damaged data, or when the
// output would pass `limit` bytes.
export function inflateRaw(data:Uint8Array,limit:number):Uint8Array{
  let pos=0,acc=0,bits=0
  const fail=():never=>{throw Error('Damaged data')}
  const need=(n:number)=>{while(bits<n){if(pos>=data.length)fail();acc|=data[pos++]<<bits;bits+=8}}
  const take=(n:number)=>{need(n);const v=acc&((1<<n)-1);acc>>>=n;bits-=n;return v}
  let out=new Uint8Array(Math.min(limit,Math.max(1024,data.length*8))),size=0
  const room=(n:number)=>{
    if(size+n>limit)fail()
    if(size+n>out.length){const grown=new Uint8Array(Math.min(limit,Math.max(out.length*2,size+n)));grown.set(out.subarray(0,size));out=grown}
  }
  type Table={count:number[];symbol:number[]}
  const table=(lengths:number[]):Table=>{
    const count=new Array(16).fill(0),offs=new Array(16).fill(0),symbol:number[]=[]
    for(const n of lengths)count[n]++
    count[0]=0
    let left=1
    for(let b=1;b<16;b++){left=(left<<1)-count[b];if(left<0)fail()}
    for(let b=1;b<15;b++)offs[b+1]=offs[b]+count[b]
    lengths.forEach((n,s)=>{if(n)symbol[offs[n]++]=s})
    return {count,symbol}
  }
  const decode=(t:Table)=>{
    let code=0,first=0,index=0
    for(let b=1;b<16;b++){
      code|=take(1)
      const n=t.count[b]
      if(code-n<first)return t.symbol[index+(code-first)]
      index+=n;first=(first+n)<<1;code<<=1
    }
    return fail()
  }
  let fixed:[Table,Table]|undefined
  for(let last=0;!last;){
    last=take(1)
    const type=take(2)
    if(type===0){
      acc=0;bits=0
      if(pos+4>data.length)fail()
      const n=data[pos]|data[pos+1]<<8
      if((n^(data[pos+2]|data[pos+3]<<8))!==65535)fail()
      pos+=4
      if(pos+n>data.length)fail()
      room(n);out.set(data.subarray(pos,pos+n),size);size+=n;pos+=n
      continue
    }
    let lit:Table,dist:Table
    if(type===1){
      fixed??=[table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8)),table(new Array(30).fill(5))]
      ;[lit,dist]=fixed
    }else if(type===2){
      const hlit=take(5)+257,hdist=take(5)+1,hclen=take(4)+4
      if(hlit>286||hdist>30)fail()
      const cl=new Array(19).fill(0)
      for(let i=0;i<hclen;i++)cl[lengthOrder[i]]=take(3)
      const clTable=table(cl),lengths:number[]=[]
      while(lengths.length<hlit+hdist){
        const c=decode(clTable)
        if(c<16){lengths.push(c);continue}
        let v=0,n:number
        if(c===16){if(!lengths.length)fail();v=lengths[lengths.length-1];n=3+take(2)}
        else n=c===17?3+take(3):11+take(7)
        if(lengths.length+n>hlit+hdist)fail()
        for(let i=0;i<n;i++)lengths.push(v)
      }
      if(!lengths[256])fail()
      lit=table(lengths.slice(0,hlit));dist=table(lengths.slice(hlit))
    }else return fail()
    for(;;){
      const s=decode(lit)
      if(s<256){room(1);out[size++]=s;continue}
      if(s===256)break
      const lc=s-257
      if(lc>=29)fail()
      const n=lengthBase[lc]+take(lengthExtra[lc]),dc=decode(dist)
      if(dc>=30)fail()
      const d=distBase[dc]+take(distExtra[dc])
      if(d>size)fail()
      room(n)
      for(let i=0;i<n;i++,size++)out[size]=out[size-d]
    }
  }
  return out.slice(0,size)
}
