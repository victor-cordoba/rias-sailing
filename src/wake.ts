import {fleet,type BoatId} from './fleet.ts'
import {foamTexture} from './spindrift.ts'
import * as T from 'three/webgpu'
import {rad,type State} from './sim.ts'

type Sample={x:number,z:number,dx:number,dz:number,time:number,power:number}

// Keep the wake in world space during a turn. The ribbon samples the exact
// displaced triangles of the same near grid as the school buoy.
export function makeWake(scene:T.Scene){
  const trail:Sample[]=[],count=56
  const geometry=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(new Float32Array(count*12),3)
  const color=new T.Float32BufferAttribute(new Float32Array(count*16),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(count*8),2)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',color)
  const faces:number[]=[]
  for(let i=0;i<count-1;i++)for(const side of [0,2]){
    const k=i*4+side
    faces.push(k,k+1,k+4,k+1,k+5,k+4)
  }
  geometry.setIndex(faces)
  const ribbon=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:foamTexture(),transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false
  }))
  ribbon.frustumCulled=false
  scene.add(ribbon)
  let hull:BoatId|undefined
  let last=-1,lastLevel=0
  return (s:State,cx:number,cz:number,surface:(x:number,z:number)=>number|undefined,level=0)=>{
    const dx=Math.sin(s.heading*rad),dz=-Math.cos(s.heading*rad)
    const profile=fleet[s.boat],stern=2.15*(profile.length/8),beam=profile.beam/2.51
    const x=s.x-stern*dx,z=s.z-stern*dz
    if(hull!==s.boat){trail.length=0;hull=s.boat}
    if(last>s.time||(trail.length&&Math.hypot(x-trail[0].x,z-trail[0].z)>8))trail.length=0
    if(last===s.time&&lastLevel===level&&trail.length)return
    lastLevel=level
    last=s.time
    if(!trail.length||s.time-trail[0].time>.16){
      trail.unshift({x,z,dx,dz,time:s.time,power:Math.min(1,s.speed/3.3)})
      if(trail.length>count)trail.pop()
    }
    geometry.setDrawRange(0,Math.max(0,trail.length-1)*12)
    for(let i=0;i<trail.length;i++){
      const p=trail[i],age=s.time-p.time
      const fade=Math.max(0,1-age/8)**2*p.power*Math.min(1,(trail.length-i-1)/6)
      for(let j=0;j<4;j++){
        const sign=j<2?-1:1
        const scallop=Math.sin(p.time*5+sign*.8)+.28*Math.cos(age*9)
        const width=1.04*beam+age*(.32+.39*p.power)+(j%2?1:-1)*((.29+.095*scallop)*beam+age*.115)
        const u=p.x-sign*p.dz*width,v=p.z+sign*p.dx*width
        const index=i*4+j
        pos.setXYZ(index,u,(surface(u-cx,v-cz)??0)+.028,v)
        uv.setXY(index,j%2,p.time*.43+sign*.21)
        color.setXYZW(index,.76,.91,.91,fade*(.67+scallop*.19)*(j%2?.72:1))
      }
    }
    uv.needsUpdate=pos.needsUpdate=color.needsUpdate=true
  }
}
