import type {Obstacle} from './navigation.ts'
import type {BufferAttribute} from 'three/webgpu'

// Attenuate incident light under the hulls on the existing water grid.
// Walk only the rectangle around each vessel. A super-sized, distant cell
// would turn a 7 m launch into a dark triangle hundreds of metres wide.
export function trafficShade(moving:Obstacle[],stride:number,pos:Pick<BufferAttribute,'getX'|'getZ'>,
  tint:BufferAttribute,footprint:Float32Array,cell:(v:number,axis:'x'|'z')=>number){
  return (cx:number,cz:number)=>{
    for(let n=1;n<moving.length;n+=3){
      const {x,z,radius}=moving[n]
      const u=x-cx,v=z-cz
      if(Math.abs(u)>210||Math.abs(v)>210)continue
      const stem=moving[n+1]
      const arm=Math.hypot(stem.x-x,stem.z-z)
      if(!(arm>0))continue
      const dx=(stem.x-x)/arm,dz=(stem.z-z)/arm
      const reach=arm+radius*1.54,beam=radius*1.74
      const left=cell(u-reach,'x'),right=cell(u+reach,'x')+1
      const near=cell(v-reach,'z'),far=cell(v+reach,'z')+1
      for(let i=near;i<=far;i++)for(let j=left;j<=right;j++){
        const k=i*stride+j
        const grip=Math.min(1,2-footprint[k]/beam)
        if(grip<=0)continue
        const rx=pos.getX(k)-u,rz=pos.getZ(k)-v
        const along=rx*dx+rz*dz,across=rx*dz-rz*dx
        const r=(across/beam)**2+(along/reach)**4
        if(r>=1)continue
        const a=1-.68*grip*(1-r)**1.3
        tint.setXYZ(k,tint.getX(k)*a,tint.getY(k)*a,tint.getZ(k)*a)
      }
    }
  }
}
