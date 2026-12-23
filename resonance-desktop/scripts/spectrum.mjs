// Measuring rendered notes: tests/instruments.test.mjs and scripts/piano.mjs.
// Hann-windowed DFT magnitude at one frequency (Goertzel).
export function magnitude(x,rate,freq,from=0,len=Math.min(x.length-from,Math.round(rate*.5))){
  const w=2*Math.PI*freq/rate,c=2*Math.cos(w)
  let s1=0,s2=0
  for(let i=0;i<len;i++){
    const s=x[from+i]*(.5-.5*Math.cos(2*Math.PI*i/(len-1)))+c*s1-s2
    s2=s1;s1=s
  }
  return Math.sqrt(s1*s1+s2*s2-c*s1*s2)
}
// Frequency of the strongest peak within +-cents of `freq`, in 0.25-cent steps.
export function peak(x,rate,freq,cents=40,from=0,len){
  let best=0,at=freq
  for(let c=-cents;c<=cents;c+=.25){
    const f=freq*2**(c/1200),m=magnitude(x,rate,f,from,len)
    if(m>best){best=m;at=f}
  }
  return at
}
function fft(re,im){
  const n=re.length
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1
    for(;j&bit;bit>>=1)j^=bit
    j^=bit
    if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
  }
  for(let len=2;len<=n;len<<=1){
    const a=-2*Math.PI/len
    for(let i=0;i<n;i+=len)for(let j=0;j<len/2;j++){
      const wr=Math.cos(a*j),wi=Math.sin(a*j),k=i+j+len/2
      const tr=re[k]*wr-im[k]*wi,ti=re[k]*wi+im[k]*wr
      re[k]=re[i+j]-tr;im[k]=im[i+j]-ti;re[i+j]+=tr;im[i+j]+=ti
    }
  }
}
// Spectral centroid (Hz) of an 8192-sample Hann window starting at `from` seconds.
export function centroid(note,from){
  const x=note.channels[0],rate=note.sampleRate,n=8192,start=Math.round(from*rate)
  const re=new Float64Array(n),im=new Float64Array(n)
  for(let i=0;i<n&&start+i<x.length;i++)re[i]=x[start+i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))
  fft(re,im)
  let num=0,den=0
  for(let k=1;k<n/2;k++){const m=Math.hypot(re[k],im[k]);num+=m*k*rate/n;den+=m}
  return num/den
}
export function windows(x,rate,seconds){
  const w=Math.round(rate*seconds),out=[]
  for(let i=0;i+w<=x.length;i+=w){let s=0;for(let j=i;j<i+w;j++)s+=x[j]*x[j];out.push(Math.sqrt(s/w))}
  return out
}
