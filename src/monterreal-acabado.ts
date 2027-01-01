import type {Mason} from './club-walls.ts'

type Point=[number,number,number]
export type Stone=(...args:[...Parameters<Mason['quad']>,tone?:number])=>void

// The two lookouts above the breakwater. Dimensions estimated from the
// walkers in JCNazza's photographs of the battery, not survey points.
export function lookout(quad:Stone,x:number,z:number,y:number){
  const half=Math.PI/8,radius=1.03,span=2*radius*Math.sin(half)
  for(let k=0;k<8;k++){
    const angle=k*2*half,c=Math.cos(angle),s=Math.sin(angle)
    // Local width on this facet, elevation and depth behind the reveal.
    function at(u:number,v:number,d=0,r=radius):Point{
      const f=r*Math.cos(half)-d,t=(.5-u)*r*2*Math.sin(half)
      return [x+c*f-s*t,y+v,z+s*f+c*t]
    }
    // Corbel, drip moulding, cornice and eight facets of the stone roof.
    function ring(low:number,r:number,top:number,q:number,tone:number){
      quad(at(0,low,0,r),at(1,low,0,r),at(1,top,0,q),at(0,top,0,q),
        k*span,y+low,span,Math.hypot(top-low,q-r),tone)
    }
    ring(-2.6,.18,-2.04,.42,.55)
    ring(-2.04,.42,-1.7,.89,.68)
    ring(-1.7,.89,-1.63,1.11,.46)
    ring(-1.63,1.11,-1.51,1.11,.95)
    ring(-1.51,1.11,-1.46,radius,1.13)
    ring(1.33,radius,1.37,1.12,.47)
    ring(1.37,1.12,1.5,1.12,.93)
    ring(1.5,1.12,1.54,radius,1.15)
    ring(1.54,radius,3.01,.05,1.02)
    ring(3.01,.05,3.04,0,1.15)
    const field=(a:number,b:number,low:number,top:number,d=0,tone=1)=>
      quad(at(a,low,d),at(b,low,d),at(b,top,d),at(a,top,d),(k+a)*span,y+low,(b-a)*span,top-low,tone)
    if(k%2)field(0,1,-1.46,1.33)
    else{
      // Four deeply recessed sights. Reveal and sill stay in the stone
      // mesh so their apparent width changes when sailing round the point.
      const a=.355,b=1-a,low=.16,top=.78,depth=.34
      field(0,1,-1.46,low);field(0,1,top,1.33)
      field(0,a,low,top);field(b,1,low,top)
      for(const u of [a,b])quad(at(u,low),at(u,low,depth),at(u,top,depth),at(u,top),0,low,depth,top-low,.32)
      for(const v of [low,top])quad(at(a,v),at(b,v),at(b,v,depth),at(a,v,depth),0,0,(b-a)*span,depth,v===low?.72:.25)
      field(a,b,low,top,depth,.035)
    }
  }
}

// Section of the cap and its row of projecting stones at the terrace.
// The same mitred edge and grade as the wall below, even at the corners.
export function coping(quad:Stone,a:number[],b:number[],la:number[],lb:number[],ya:number,yb:number,run:number,width:number,corbels:boolean){
  function at(u:number,r:number,h:number):Point{
    const t=u/width
    const point=(i:number)=>a[i]+(b[i]-a[i])*t+((a[i]-la[i])*(1-t)+(b[i]-lb[i])*t)*r/.6
    return [point(0),ya+(yb-ya)*t+h,point(1)]
  }
  const section=[[-.02,-.165],[.1,-.165],[.1,-.06],[.045,.025],[-.27,.093],[-.61,.02],[-.61,-.04],[-.57,-.04]]
  for(let j=1;j<section.length;j++){
    const [r,h]=section[j-1],[s,k]=section[j]
    quad(at(width,r,h),at(0,r,h),at(0,s,k),at(width,s,k),-run-width,ya+h,width,Math.hypot(s-r,k-h),j===1?.54:1.22)
  }
  if(!corbels)return
  const count=Math.round(width/1.24)
  for(let i=0;i<count;i++){
    const u=(i+.5)*width/count,l=u-.117,h=u+.117
    // The tip slopes away from the wall.
    const tip=(x:number,y:number)=>at(x,.28,y-.07),back=(x:number,y:number)=>at(x,-.026,y)
    const low=-.77,high=-.6
    quad(tip(h,low),tip(l,low),tip(l,high),tip(h,high),run+u,0,h-l,high-low,.8)
    for(const x of [l,h])quad(back(x,low),tip(x,low),tip(x,high),back(x,high),run+u,0,.31,high-low,.84)
    for(const y of [low,high])quad(back(h,y),back(l,y),tip(l,y),tip(h,y),run+u,0,h-l,.31,y===low?.44:1.15)
  }
}
