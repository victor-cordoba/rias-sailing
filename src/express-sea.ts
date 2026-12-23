import {nightVault} from './express-sky.ts'
import * as T from 'three/webgpu'
import {noise} from './noise.ts'
import {riaBank} from './express-ria.ts'
import {nightOptics} from './express-water.ts'
import {jumpHeight,type Run} from './express.ts'

// Concentrate the mesh on the hull and the two banks. Keep the phase in
// world space when the camera moves, including in the loading cinematic.
export function nightWater(x:number,z:number,t:number){
  return .119*Math.sin(.28*x+.41*z-2*t)+.086*Math.sin(.64*x-.23*z+1.36*t)
    +.041*Math.cos(1.45*x+.83*z-3*t)+.022*Math.sin(x*2.68-z*1.82+4*t)
}
// Filter short waves as the hull starts planing. The airborne pitch
// changes sign at the apex and the stern is the last point to leave.
export function planing(s:Run,clock:number){
  const span=s.jet?1.04:2.87,yaw=-s.steer*.22
  const at=(d:number)=>nightWater(s.x+d*Math.sin(yaw),d*Math.cos(yaw)-s.distance,clock)
  const fore=at(-span),aft=at(span)
  const contact=(1-T.MathUtils.smoothstep(s.jump,.08,.63))/(1+(s.speed/59)**2)
  const heave=(.5*at(0)+.25*(fore+aft))*contact
  const trim=.105*Math.min(1,s.speed/100)
  const arc=.1*Math.sin(2*Math.PI*s.distance/270)*Math.min(1,s.jump/.28)
  return {y:s.jump+heave+span*Math.sin(trim),pitch:trim+arc+contact*Math.atan2(fore-aft,2*span),yaw}
}
// The mesh only carries the swell. Everything with an edge smaller than a
// cell, from the capillaries to the wake, is resolved per pixel in
// express-water. The processor only fills two bank distances per row.
export function nightSea(scene:T.Scene){
  const nx=96,nz=144,grid=new T.PlaneGeometry(1,1,nx,nz).rotateX(-Math.PI/2)
  const pos=grid.attributes.position,shore=new T.BufferAttribute(new Float32Array(4*pos.count),4)
  const depths=Float32Array.from({length:nz+1},(_,i)=>{
    const q=(i-90)/90
    // Extend the wake to the horizon for the reverse shots.
    return 29*q+117*q**3+878*q**7+859*Math.max(0,(i-126)/18)**3
  })
  for(let row=0;row<=nz;row++)for(let i=0;i<=nx;i++){
    const q=(i-nx/2)/(nx/2)
    pos.setXYZ(row*(nx+1)+i,19*q+44*q**3+437*q**9,0,depths[row])
  }
  shore.setUsage(T.DynamicDrawUsage)
  grid.setAttribute('shore',shore)
  const {dome,skyMat}=nightVault()
  const vault=new T.Mesh(dome,skyMat)
  vault.renderOrder=-2
  const optics=nightOptics(skyMat.map!)
  const surface=new T.Mesh(grid,optics.material)
  surface.name='Augacero · agua'
  surface.frustumCulled=false
  scene.add(surface,vault)
  let last=NaN
  function draw(s:Run,t:number,eye?:T.Vector3){
    const centre=eye?.x??s.x,distance=eye?-eye.z:s.distance
    surface.position.set(centre,0,-distance)
    vault.position.copy(surface.position)
    optics.update(s,t,centre,-distance)
    if(distance===last)return
    last=distance
    const data=shore.array as Float32Array
    for(let row=0,k=0;row<=nz;row++){
      const west=riaBank(-1,distance-depths[row]),east=riaBank(1,distance-depths[row])
      for(let i=0;i<=nx;i++,k+=4){
        data[k]=west.x;data[k+1]=east.x
        data[k+2]=west.lit;data[k+3]=east.lit
      }
    }
    shore.needsUpdate=true
  }
  return {draw,vault,dispose(){
    scene.remove(surface,vault)
    for(const resource of [grid,dome,skyMat,optics])resource.dispose()
  }}
}

// Water thrown off the chines and the propellers. One instanced draw call,
// with smaller airborne beads and a streak of aerated water astern.
export function spray(scene:T.Scene){
  const n=96,rgba=new Uint8Array(n*n*4).fill(255)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/(n-1),v=y/(n-1),r2=4*((u-.5)**2+(v-.5)**2)
    const mix=.41*noise(u*8,v*12)+.35*noise(u*25,v*32)+.24*noise(u*76,v*68)
    const edge=Math.max(0,1-r2)**1.3
    rgba[4*(y*n+x)+3]=255*edge*(.13+.87*T.MathUtils.smoothstep(mix,.31,.67))
  }
  const map=new T.DataTexture(rgba,n,n)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const beads=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }),456)
  beads.frustumCulled=false
  beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(beads)
  const pose=new T.Object3D(),paint=new T.Color(),white=new T.Color(0xd6f6f5),teal=new T.Color(0x2f8397)
  const random=Float32Array.from({length:456*4},(_,i)=>{
    const p=Math.sin(8.576*i+7.372)*27485.423
    return p-Math.floor(p)
  })
  function draw(s:Run){
    beads.visible=s.speed>2
    if(!beads.visible)return
    const scale=s.jet?.53:1,v=Math.min(1,s.speed/132),t=s.time
    const drift=s.steer*.268,boost=T.MathUtils.smoothstep(s.speed,94,360)
    const start=T.MathUtils.smoothstep(s.speed,2,34)
    for(let i=0;i<456;i++){
      const k=i%2?1:-1,q=(random[i]+t*(.89+v*1.2+boost*.74+random[1368+i]*.44))%1
      const flying=i<342,mist=i<206,fan=random[456+i]
      const tail=(flying?.48*scale:s.jet?2.03:6.015)+q*(flying?9+2*boost:24)*(.65+v*.35)
      const radius=flying?scale*1.78+q*(1.37+fan*(mist?2.52:4.16))*v:
        scale*fan*1.57+q*(.37+fan*2.92)
      // The sheet breaks into narrower ballistic drops on its outer edge.
      // Align each spray streak with the tangent of its parabola.
      const arc=(.56+fan*(mist?3.14:5.47)*v+s.landing*5.6)*scale
      const high=flying?q*(1-q)*arc:0
      const px=s.x+k*radius-drift*tail,pz=tail-s.distance
      const previous=jumpHeight(Math.max(0,-pz),s.speed)
      const contact=1-T.MathUtils.smoothstep(previous,.12,s.jet?.52:1.03)
      const size=(.37+.96*random[912+i])*scale*contact*start*(1-q*q)
      pose.position.set(px,nightWater(px,pz,t+s.loadTime+s.wait+s.finish)+.063+high,pz)
      if(flying){
        pose.scale.set(mist?.49:.081,(mist?1.02:.39)*(1+.53*boost),1).multiplyScalar(size)
        pose.rotation.set(-.45,k*.18-drift,-k*Math.atan2(1.37+fan*2.52,arc*(1-2*q)+1.3),'YXZ')
      }else{
        pose.scale.set(.69+.73*q,2.03+2.91*q,1).multiplyScalar(size)
        pose.rotation.set(-Math.PI/2,k*(.041+fan*.11)-drift,0,'YXZ')
      }
      pose.updateMatrix()
      beads.setMatrixAt(i,pose.matrix)
      beads.setColorAt(i,paint.copy(white).lerp(teal,(flying?.22:.44)*q+fan*.27))
    }
    beads.instanceMatrix.needsUpdate=true
    beads.instanceColor!.needsUpdate=true
  }
  return {draw,map,dispose(){
    scene.remove(beads)
    beads.geometry.dispose()
    beads.material.dispose()
    map.dispose()
    beads.dispose()
  }}
}

// Translucent damage plume. It trails the affected engine on the side of
// the picture instead of growing into opaque balls between hull and camera.
export function exhaust(scene:T.Scene){
  const n=64,rgba=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=(x+y*n)*4,u=(x+.5)/n,v=(y+.5)/n
    const edge=Math.min(1,Math.hypot(u-.5,v-.5)*2)
    const grain=.61*noise(u*7,v*7)+.39*noise(u*18,v*18)
    rgba[k]=rgba[k+1]=rgba[k+2]=255
    rgba[k+3]=Math.round(158*(1-edge*edge)**2*(.27+grain))
  }
  const map=new T.DataTexture(rgba,n,n)
  map.magFilter=T.LinearFilter;map.needsUpdate=true
  const plume=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map,color:0x3b4052,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false
  }),12)
  plume.frustumCulled=false
  scene.add(plume)
  const pose=new T.Object3D(),colour=new T.Color()
  function draw(s:Run){
    plume.visible=s.hull<=64
    if(!plume.visible)return
    const scale=s.jet?.52:1,salvo=s.hull<=38
    const t=s.time+s.finish
    for(let i=0;i<plume.count;i++){
      const u=(t*1.13+i/plume.count)%1
      pose.position.set(s.x+scale*(1.45+u*2.19+.37*Math.sin(8*u+i)),
        s.jump+scale*(1.1+3.7*u),-s.distance+scale*(5.32+5.13*u))
      pose.rotation.z=1.34*u+i*2.39
      const size=scale*(.55+u*3.31)
      pose.scale.set(size,size,1)
      pose.updateMatrix()
      plume.setMatrixAt(i,pose.matrix)
      plume.setColorAt(i,colour.setScalar(.77+u*.81))
    }
    plume.material.opacity=salvo?.8:.55
    plume.instanceMatrix.needsUpdate=true
    plume.instanceColor!.needsUpdate=true
  }
  return {draw,dispose(){
    scene.remove(plume)
    plume.geometry.dispose();plume.material.dispose();plume.dispose();map.dispose()
  }}
}
