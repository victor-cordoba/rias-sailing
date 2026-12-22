export type V=[number,number,number]
export type Frame={p:V,x:V,y:V,z:V}
const sin=Math.sin,cos=Math.cos
const plus=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const minus=(a:V,b:V)=>plus(a,b,-1)
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const length=(a:V)=>Math.hypot(...a)
const unit=(a:V):V=>{const d=length(a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mix=(a:V,b:V,t:number)=>plus(a,minus(b,a),t)
function smooth(a:number,b:number,value:number){
  const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
  return t*t*(3-2*t)
}

// Right, up, aft. All joint positions are in the heeling boat's local metres.
function turn(p:V,yaw=0,bow=0,lean=0):Frame{
  const x:V=[cos(yaw),0,-sin(yaw)],z:V=[sin(yaw)*cos(bow),sin(bow),cos(yaw)*cos(bow)]
  const y=cross(z,x)
  return {p,x:plus([cos(lean)*x[0],0,cos(lean)*x[2]],y,sin(lean)),
    y:plus([cos(lean)*y[0],cos(lean)*y[1],cos(lean)*y[2]],x,-sin(lean)),z}
}
function at(f:Frame,x:number,y:number,z:number){
  return plus(plus(plus(f.p,f.x,x),f.y,y),f.z,z)
}
function link(a:V,b:V):Frame{
  const y=minus(b,a),n=unit(y)
  const z=unit(cross(Math.abs(n[0])<.94?[1,0,0]:[0,0,1],n))
  return {p:a,x:cross(n,z),y,z}
}
// Intersection of two spheres. The pole selects the elbow or knee side.
function hinge(a:V,b:V,pole:V,r:number,s:number):V{
  const ab=minus(b,a),d=length(ab),axis=unit(ab)
  const t=d>r+s||d<Math.abs(r-s)?d*r/(r+s):(d*d+r*r-s*s)/(2*Math.max(.0001,d))
  const offset=plus(pole,axis,-dot(pole,axis))
  return plus(plus(a,axis,t),unit(offset),Math.sqrt(Math.max(.0004,r*r-t*t)))
}

export {dot,plus,minus,cross,length,unit,mix,turn,smooth,at,link,hinge}
