type Point={x:number,z:number}
type Finger={x:number,y:number}
export type Photo=Point & {image:HTMLImageElement,width:number,depth:number}

// Pure map math, north up and local metres. Do not invert the vertical
// axis a second time when moving the terrain texture into a canvas.
export function photoRect(p:Point & {width:number,depth:number},o:Point,w:number,h:number,mpp:number){
  const x=(p.x-o.x)/mpp,y=(p.z-o.z)/mpp
  const width=p.width/mpp,height=p.depth/mpp
  if(x>=w||y>=h||x+width<=0||y+height<=0)return
  return {x,y,width,height}
}
export function fingers(a:Finger,b:Finger){
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
}
export function pinchView(start:ReturnType<typeof fingers>,end:ReturnType<typeof fingers>,
  origin:Point,mpp:number,zoom:number,w:number,h:number){
  const delta=Math.round(Math.log2(end.span/start.span))
  const level=Math.max(-2,Math.min(5,zoom+delta))
  const scale=mpp*2**(zoom-level)
  return {zoom:level,center:{
    x:origin.x+start.x*mpp+(w/2-end.x)*scale,
    z:origin.z+start.y*mpp+(h/2-end.y)*scale
  }}
}
