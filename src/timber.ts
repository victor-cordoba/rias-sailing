import * as T from 'three/webgpu'

type V=[number,number,number]
const tau=2*Math.PI
function offset([x,y,z]:V,u:number,v:number,w:number):V{return [x+u,y+v,z+w]}
function cross([x,y,z]:V,[u,v,w]:V):V{return [y*w-z*v,z*u-x*w,x*v-y*u]}
function unit([x,y,z]:V):V{
  const d=Math.hypot(x,y,z)
  return [x/d,y/d,z/d]
}

// A single indexed batch. Shared rings give smooth spars and rounded sails.
// Separate strips keep the arrises of individual boards and rails crisp.
export function timber(detail:boolean,project?:(v:V)=>[number,number]){
  let frame:((v:V)=>V)|undefined
  function place(fn:(v:V)=>V){frame=fn}
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[],uv:number[]=[]
  const add=(p:V,c:number)=>{
    xyz.push(...(frame?frame(p):p))
    if(project)uv.push(...project(p))
    return rgb.push(c)-1
  }
  function join(a:number,b:number,c:number,d:number){
    indices.push(a,b,c,a,c,d)
  }
  function face(a:V,b:V,c:V,d:V,tint:number){
    join(add(a,tint),add(b,tint),add(c,tint),add(d,tint))
  }
  function strip(lo:V[],hi:V[],tint:number){
    let a=add(lo[0],tint),b=add(hi[0],tint)
    for(let j=1;j<lo.length;j++){
      const c=add(hi[j],tint),d=add(lo[j],tint)
      join(a,b,c,d)
      a=d;b=c
    }
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
    const ring=(r:number):V[]=>[[x-w/2,r,z-d/2],[x+w/2,r,z-d/2],[x+w/2,r,z+d/2],[x-w/2,r,z+d/2]]
    const a=ring(y-h/2),b=ring(y+h/2)
    face(a[0],a[1],a[2],a[3],tint)
    face(b[3],b[2],b[1],b[0],tint)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(a[i],b[i],b[j],a[j],tint)
    }
  }
  // Axis shared across a bent stay or yard, so no seam at its lowest point.
  function spar(path:V[],radii:number[],tint:number,n:number,cap=false){
    const first=path[0],last=path[path.length-1]
    const axis=unit([last[0]-first[0],last[1]-first[1],last[2]-first[2]])
    const u=unit(cross(axis,Math.abs(axis[1])<.88?[0,1,0]:[1,0,0]))
    const v=cross(axis,u)
    const base=rgb.length
    for(const [i,p] of path.entries()){
      for(let j=0;j<n;j++){
        const x=Math.cos(tau*j/n)*radii[i],y=Math.sin(tau*j/n)*radii[i]
        const a=add(offset(p,x*u[0]+y*v[0],x*u[1]+y*v[1],x*u[2]+y*v[2]),tint)
        if(i>0){
          const b=j===n-1?a-j:a+1
          join(a-n,b-n,b,a)
        }
      }
    }
    if(cap){
      const end=rgb.length-n,a=add(first,tint),b=add(last,tint)
      for(let j=0;j<n;j++){
        const k=(j+1)%n
        indices.push(a,base+k,base+j,b,end+j,end+k)
      }
    }
  }
  function rod(a:V,b:V,r:number,c:number,t=r){
    spar([a,b],[r,t],c,detail?(r>.12?10:r>.045?6:4):4,r>.115&&detail)
  }
  function finish(){
    const color=new Float32Array(rgb.length*3),shade=new T.Color()
    for(const [j,value] of rgb.entries()){
      shade.setHex(value)
      color[3*j]=shade.r;color[3*j+1]=shade.g;color[3*j+2]=shade.b
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('color',new T.BufferAttribute(color,3))
    if(project)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }
  return {place,face,strip,box,spar,rod,finish}
}
