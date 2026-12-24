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
  origin:Point,mpp:number,zoom:number,w:number,h:number,limit=5){
  const delta=Math.round(Math.log2(end.span/start.span))
  const level=Math.max(-2,Math.min(limit,zoom+delta))
  const scale=mpp*2**(zoom-level)
  return {zoom:level,center:{
    x:origin.x+start.x*mpp+(w/2-end.x)*scale,
    z:origin.z+start.y*mpp+(h/2-end.y)*scale
  }}
}

// Fit every point clear of the compass, the wind dial and the scale bar.
// Never magnify a tight group beyond a view that is `least` metres across.
export function fitView(points:readonly Point[],w:number,h:number,limit:number,least=90){
  const side=44,top=64,bottom=50
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
  const left=Math.min(...xs),right=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs)
  const mpp=Math.max((right-left)/Math.max(40,w-2*side),(south-north)/Math.max(40,h-top-bottom),least/Math.min(w,h))
  const zoom=Math.max(-2,Math.min(limit,Math.log2(18520/(Math.min(w,h)*mpp))))
  const scale=18520/(Math.min(w,h)*2**zoom)
  return {zoom,center:{x:(left+right)/2,z:(north+south)/2+(bottom-top)/2*scale}}
}
/** Round length, 1, 2 or 5 times a power of ten, for the scale bar. */
export function roundLength(metres:number){
  const unit=10**Math.floor(Math.log10(metres)),n=metres/unit
  return unit*(n<1.5?1:n<3.5?2:n<7.5?5:10)
}
