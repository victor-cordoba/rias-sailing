import {fleet,type BoatId} from './fleet.ts'
import {foamTexture} from './spindrift.ts'
import * as T from 'three/webgpu'
import {rad,type State} from './sim.ts'

type Sample={x:number,z:number,dx:number,dz:number,time:number,power:number,turn:number}

// Keep the wake in world space during a turn. The ribbon samples the exact
// displaced triangles of the same near grid as the school buoy.
export function makeWake(scene:T.Scene){
  const trail:Sample[]=[],count=56
  const cuts=16,bow=(cuts+1)*4,points=bow+count*6
  const geometry=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(new Float32Array(points*3),3)
  const color=new T.Float32BufferAttribute(new Float32Array(points*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(points*2),2)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',color)
  const faces:number[]=[]
  function strip(k:number,n:number){
    faces.push(k,k+1,k+n,k+1,k+n+1,k+n)
  }
  for(let i=0;i<cuts;i++)for(const j of [0,2])strip(i*4+j,4)
  const bowIndices=faces.length
  for(let i=0;i<count-1;i++)for(const j of [0,2,4])strip(bow+i*6+j,6)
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
      trail.unshift({x,z,dx,dz,time:s.time,power:T.MathUtils.clamp(s.speed/3.3,0,1),turn:Math.tanh(s.yaw*.065)})
      if(trail.length>count)trail.pop()
    }
    geometry.setDrawRange(0,bowIndices+Math.max(0,trail.length-1)*18)
    // Attached bow wash. Approximate waterline sections in hull space,
    // with more foam on the immersed shoulder. Height comes from the mesh.
    const speed=T.MathUtils.clamp(s.speed/3.6,0,1),lean=Math.sin(s.heel*rad)
    for(let i=0;i<=cuts;i++){
      const t=i/cuts,along=profile.length*(.485-.77*t)
      const shape=1-Math.max(0,1-1.34*t)**(s.boat==='oceanis'?2.25:1.73)
      const width=beam*(.035+shape),strength=speed**1.5*Math.min(1,t*8)*(1-t)
      for(let j=0;j<4;j++){
        const side=j<2?-1:1,flow=t*3.3-s.time*1.14+side*.24
        const froth=.11+(.09+.32*speed)*Math.sin(Math.PI*t)*(.9+.16*Math.sin(flow*9))
        const offset=side*(width+(j%2?froth:-.13)*beam)
        const u=s.x+along*dx-offset*dz,v=s.z+along*dz+offset*dx,k=i*4+j
        pos.setXYZ(k,u,(surface(u-cx,v-cz)??level)+.022,v)
        uv.setXY(k,j%2,flow)
        color.setXYZW(k,.83,.95,.97,strength*(.73+.46*side*lean))
      }
    }
    for(let i=0;i<trail.length;i++){
      const p=trail[i],age=s.time-p.time
      const fade=Math.max(0,1-age/8)**2*p.power*Math.min(1,(trail.length-i-1)/6)
      for(let j=0;j<4;j++){
        const sign=j<2?-1:1
        const scallop=Math.sin(p.time*5+sign*.8)+.28*Math.cos(age*9)
        const width=1.04*beam+age*(.32+.39*p.power)+(j%2?1:-1)*((.29+.095*scallop)*beam+age*.115)
        const u=p.x-sign*p.dz*width,v=p.z+sign*p.dx*width
        const index=bow+i*6+j
        pos.setXYZ(index,u,(surface(u-cx,v-cz)??level)+.028,v)
        uv.setXY(index,j%2,p.time*.43+sign*.21)
        color.setXYZW(index,.76,.91,.91,fade*(.67+scallop*.19)*(j%2?.72:1))
      }
      // Each packet keeps the turning rate at emission.
      const aft=profile.length*.21
      const drift=beam*(.08*Math.sin(p.time*4.1)+p.turn*.19*age)
      for(let j=0;j<2;j++){
        const lateral=drift+(2*j-1)*(.34*beam+.17*age)
        const u=p.x-aft*p.dx-lateral*p.dz,v=p.z-aft*p.dz+lateral*p.dx
        const k=bow+i*6+4+j
        pos.setXYZ(k,u,(surface(u-cx,v-cz)??level)+.021,v)
        uv.setXY(k,j,p.time*.69)
        color.setXYZW(k,.52,.81,.86,fade*p.power*(.52+.14*Math.sin(p.time*3.8)))
      }
    }
    uv.needsUpdate=pos.needsUpdate=color.needsUpdate=true
  }
}
