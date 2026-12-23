// A short tangent blend for stamped or extruded fittings. Each of the
// eight corners has three face normals. Interpolating across the bevel
// carries the highlight around the edge without altering the flat panels.
const sign=(corner:number,axis:number)=>corner&(1<<axis)?1:-1
function topology(){
  const indices:number[]=[]
  function face(a:number,b:number,c:number,d:number,reverse:boolean){
    if(reverse)indices.push(a,c,b,a,d,c)
    else indices.push(a,b,c,a,c,d)
  }
  for(let corner=0;corner<8;corner++){
    const start=3*corner
    const positive=sign(corner,0)*sign(corner,1)*sign(corner,2)>0
    if(positive)indices.push(start,start+1,start+2)
    else indices.push(start,start+2,start+1)
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3,a=1<<i,b=1<<j,c=1<<k
      if(!(corner&(b|c))){
        const p=start+i
        face(p,p+3*b,p+3*(b+c),p+3*c,sign(corner,i)<0)
      }
      if(!(corner&a)){
        face(start+j,start+3*a+j,start+3*a+k,start+k,sign(corner,j)===sign(corner,k))
      }
    }
  }
  return indices
}
const faces=topology()

export function edgeStrip(positions:number[],normals:number[],indices:number[],
  x:number,y:number,z:number,w:number,h:number,d:number){
  const start=positions.length/3
  const r=Math.min(.006,.18*Math.min(w,h,d))
  for(let corner=0;corner<8;corner++){
    const sx=sign(corner,0),sy=sign(corner,1),sz=sign(corner,2)
    const u=x+sx*(w/2-r),v=y+sy*(h/2-r),t=z+sz*(d/2-r)
    positions.push(u+sx*r,v,t,u,v+sy*r,t,u,v,t+sz*r)
    normals.push(sx,0,0,0,sy,0,0,0,sz)
  }
  for(const i of faces)indices.push(start+i)
}
