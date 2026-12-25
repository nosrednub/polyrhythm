// Which shape a click on the stage touches (App.tsx loads this on the first such click). Each shape
// is drawn again on its own into a small sheet round the click, front to back, so whatever a view
// draws can be picked: any view or path, repeats, a camera, Motion.
import type {ArtLayer} from '../engine/art.ts'

export type PaintShape=(to:CanvasRenderingContext2D,id:number)=>void
const half=30
let sheet:HTMLCanvasElement|undefined

// How far a line stands out from the glow round it, within r px of the click: an alpha of 0 to 255.
export function standsOut(alpha:ArrayLike<number>,width:number,r:number){
  const c=(width-1)/2,rest:number[]=[]
  let top=0
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const a=alpha[y*width+x]
    rest.push(a)
    if(Math.hypot(x-c,y-c)<=r)top=Math.max(top,a)
  }
  return top-rest.sort((a,b)=>a-b)[rest.length>>2]
}
// A click the stage passes on: pick runs with the shape it touched, unless a second click comes (Zen) or
// it ends a drag. A locked shape lets the click through to one behind it, and is named when it is alone.
let waiting=0
export function clicked(stage:HTMLCanvasElement,e:MouseEvent,from:{x:number;y:number},paint:PaintShape,x:number,y:number,layers:ArtLayer[],pick:(shape:ArtLayer)=>void){
  if(waiting){clearTimeout(waiting);waiting=0;return}
  if(Math.hypot(e.clientX-from.x,e.clientY-from.y)>6)return
  const seen=layers.filter(l=>!l.hidden).reverse(),reach=(e as PointerEvent).pointerType==='mouse'?12:20
  const at=(list:ArtLayer[])=>shapeAt(paint,list.map(l=>l.id),x,y,reach,stage.width/stage.clientWidth),id=at(seen.filter(l=>!l.lock))??at(seen.filter(l=>l.lock))
  const shape=seen.find(l=>l.id===id)
  waiting=window.setTimeout(()=>{waiting=0;if(shape)pick(shape)},350)
}
// The nearest shape within reach of the point, the front one where they are as near. ids run front to back;
// x and y count from the middle of the stage.
// The sheet has the stage's own scale (pixels to a CSS pixel), which some views keep their lines at.
export function shapeAt(paint:PaintShape,ids:number[],x:number,y:number,reach:number,scale:number){
  const size=Math.round(half*2*scale)|1
  sheet??=document.createElement('canvas')
  sheet.width=sheet.height=size
  const c=sheet.getContext('2d',{willReadFrequently:true})!
  const drawn=ids.map(id=>{
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,size,size)
    c.save();c.setTransform(scale,0,0,scale,size/2-x*scale,size/2-y*scale);paint(c,id);c.restore()
    return c.getImageData(0,0,size,size).data.filter((_,k)=>k%4===3)
  })
  for(let r=4;r<=reach;r+=4){
    const k=drawn.findIndex(alpha=>standsOut(alpha,size,r*scale)>=26)
    if(k>=0)return ids[k]
  }
}
