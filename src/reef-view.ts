import * as T from 'three/webgpu'
import {sailColumns,sailRows} from './cloth-shape.ts'
import type {Cloth} from './player-boat.ts'

const ring=14,stations=44
// A flaked sail lies in uneven folds held by ties. One closed tube, fixed
// topology: only its size changes while the sail comes down.
function flaked(length:number){
  const g=new T.BufferGeometry(),count=(stations+1)*(ring+1)
  const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const rgb=new Float32Array(3*count),faces:number[]=[]
  const tie=(i:number)=>i%9===5
  for(let i=0;i<=stations;i++)for(let j=0;j<=ring;j++){
    const n=i*(ring+1)+j,fold=.5+.5*Math.sin(j*2.7+i*.31)
    const c=tie(i)?[.05,.09,.14]:[.7+.16*fold,.72+.15*fold,.7+.15*fold]
    rgb.set(c,3*n)
    if(i&&j)faces.push(n-ring-2,n-ring-1,n-1,n-1,n-ring-1,n)
  }
  g.setAttribute('position',xyz)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setIndex(faces)
  let last=-1
  function pack(share:number){
    if(Math.abs(last-share)<.002)return
    last=share
    const size=Math.sqrt(share)
    for(let i=0;i<=stations;i++){
      const t=i/stations,end=Math.min(1,t*14,(1-t)*14)
      // The headboard and battens make the forward end fuller.
      const r=size*(tie(i)?.72:1)*Math.sqrt(end)*(1-.38*t)*(1+.06*Math.sin(i*1.7))
      for(let j=0;j<=ring;j++){
        const a=j%ring*2*Math.PI/ring,crease=1+.09*Math.sin(j%ring*2.7+i*.31)
        xyz.setXYZ(i*(ring+1)+j,.115*r*crease*Math.cos(a)+.012*size*Math.sin(i*.9),
          .05+.15*r*(1+crease*Math.sin(a)),.2+t*length)
      }
    }
    xyz.needsUpdate=true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
  return {g,pack}
}

/** Everything that shows how much sail is stowed: bundle, roll and printed cloth. */
export function stowage(boom:T.Group,hull:T.Group,main:readonly number[],jib:readonly number[]){
  const bundle=flaked(main[3]*.93-.2)
  const flakes=new T.Mesh(bundle.g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide}))
  flakes.name='Mayor plegada'
  boom.add(flakes)
  const from=new T.Vector3(0,jib[0],jib[1]),axis=new T.Vector3(0,jib[2],jib[4])
  const roll=new T.Mesh(new T.CylinderGeometry(.3,1,1,14,1),new T.MeshStandardMaterial({color:0xdfe2df,roughness:.88}))
  roll.name='Foque enrollado'
  roll.position.copy(from).addScaledVector(axis,.5)
  roll.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize())
  hull.add(roll)
  const printed=[1,1]
  // Follow the cloth, not the sail outline: the print sinks into the bundle
  // with the foot, and winds onto the stay with the luff.
  function print(sail:Cloth,row:number,k:number){
    if(Math.abs(printed[row]-k)<.0005)return
    printed[row]=k
    const uv=sail.geometry.attributes.uv
    for(let j=0;j<sailRows;j++)for(let i=0;i<sailColumns;i++){
      const u=i/(sailColumns-1),v=1-j/(sailRows-1)
      uv.setXY(j*sailColumns+i,row?1-k+k*u:u,row?v:1-k+k*v)
    }
    uv.needsUpdate=true
  }
  return (mainsail:Cloth,foresail:Cloth|undefined,up:number,out:number)=>{
    const shown={main:up>.06,jib:out>.06}
    mainsail.visible=shown.main
    print(mainsail,0,Math.max(.05,up))
    flakes.visible=up<.995
    if(flakes.visible)bundle.pack(1-up)
    if(foresail){
      foresail.visible=shown.jib
      print(foresail,1,Math.max(.05,out))
    }
    roll.visible=out<.995
    const r=.018+.052*Math.sqrt(1-out)
    roll.scale.set(r,axis.length()*.97,r)
    return shown
  }
}
