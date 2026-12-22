type V={x:number,y:number,z:number}
const sub=(a:V,b:V)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z})
const dot=(a:V,b:V)=>a.x*b.x+a.y*b.y+a.z*b.z
const cross=(a:V,b:V)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x})

// Per-frame plane of the three corners of a sail in the heeling rig.
// Use the same triangle for rays to the sun and reflected rays towards the
// sail. Ignore curvature and transmission through individual cloth panels.
export function sailLight(a:V,b:V,c:V){
  const u=sub(b,a),v=sub(c,a)
  const n=cross(u,v),len2=dot(n,n)
  const left=cross(v,n),right=cross(n,u)
  const inv=1/Math.max(1e-10,len2)
  function sample(x:number,y:number,z:number,ray:V){
    const den=n.x*ray.x+n.y*ray.y+n.z*ray.z
    if(ray.y<=0||Math.abs(den)<.001)return 0
    x-=a.x;y-=a.y;z-=a.z
    const t=-(n.x*x+n.y*y+n.z*z)/den
    if(t<0||t>100)return 0
    x+=ray.x*t;y+=ray.y*t;z+=ray.z*t
    const r=(x*left.x+y*left.y+z*left.z)*inv
    const s=(x*right.x+y*right.y+z*right.z)*inv
    const edge=Math.min(r,s,1-r-s)
    return Math.max(0,Math.min(1,.5+edge*9))*Math.min(1,(100-t)*.04)
  }
  // The deck optics use the same inverse basis as the water.
  return Object.assign(sample,{origin:a,u,v,n,left,right,inv})
}
