// A note on the move, the same in every view: a tight halo in its colour, a dark edge that lifts it off
// the lines and trails it crosses, its colour, and a pale heart. A strike swells and lights it (hot, 1 at
// the strike to 0); glow is the Bloom setting, 0 to 1; on, how much of it is here (Unfold, muted voices).
export function drawBody(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string,glow:number,hot=0,on=1,heart='#fff6e2'){
  const disc=(size:number,fill:string|CanvasGradient,alpha:number)=>{
    if(alpha<.004)return
    c.globalAlpha=Math.min(1,alpha);c.fillStyle=fill;c.beginPath();c.arc(x,y,size,0,2*Math.PI);c.fill()
  }
  const lit=on*(.85*glow+.45*hot)
  if(lit>.01){
    const size=r*(6+3*hot),g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,col);g.addColorStop(.3,col+'66');g.addColorStop(1,col+'00')
    disc(size,g,lit)
  }
  r*=1+.45*hot
  disc(r+Math.max(1.2,r*.4),'#05080d',.62*on)
  disc(r,col,on>0?.3+.7*on:.25)
  disc(r*(.34+.36*hot),heart,on>0?.3+.7*on:.25)
  c.globalAlpha=1
}
