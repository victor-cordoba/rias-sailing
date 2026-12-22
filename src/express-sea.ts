import * as T from 'three/webgpu'
import {noise} from './noise.ts'
import {rippleTexture,facetSpan} from './ocean.ts'
import {riaBank} from './express-ria.ts'
import {cargoLamps,freeSide,freighterHull,jumpHeight,type Run} from './express.ts'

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
export function nightSea(scene:T.Scene){
  const nx=128,nz=144,grid=new T.PlaneGeometry(1,1,nx,nz).rotateX(-Math.PI/2)
  const pos=grid.attributes.position,colors=new T.BufferAttribute(new Float32Array(3*pos.count),3)
  const offsets=Float32Array.from({length:nx+1},(_,i)=>{
    const q=(i-nx/2)/(nx/2)
    return 19*q+44*q**3+437*q**9
  })
  const depths=Float32Array.from({length:nz+1},(_,i)=>{
    const q=(i-90)/90
    // Extend the wake to the horizon for the reverse shots.
    return 29*q+117*q**3+878*q**7+859*Math.max(0,(i-126)/18)**3
  })
  for(let row=0;row<=nz;row++)for(let i=0;i<=nx;i++){
    pos.setXYZ(row*(nx+1)+i,offsets[i],0,depths[row])
    grid.attributes.uv.setXY(row*(nx+1)+i,offsets[i]/14,-depths[row]/14)
  }
  grid.setAttribute('color',colors)
  const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x6a8494,shininess:91})
  const {ripples,detail}=rippleTexture()
  material.normalMap=ripples
  material.normalScale.setScalar(.28)
  material.map=detail
  material.color.setScalar(255/191)
  const surface=new T.Mesh(grid,material)
  surface.frustumCulled=false
  scene.add(surface)
  const dome=new T.SphereGeometry(2100,40,24),sky=dome.attributes.position
  const skyColors=new T.BufferAttribute(new Float32Array(sky.count*3),3)
  const tint=new T.Color(),blue=new T.Color(0x0c2042),night=new T.Color(0x02071d)
  for(let i=0;i<sky.count;i++){
    const altitude=Math.max(0,sky.getY(i)/2100)
    tint.setHex(0x77506a).lerp(blue,Math.min(1,altitude*8)).lerp(night,Math.min(1,altitude*1.9))
    skyColors.setXYZ(i,tint.r,tint.g,tint.b)
  }
  dome.setAttribute('color',skyColors)
  const skyMat=new T.MeshBasicMaterial({side:T.BackSide,fog:false,vertexColors:true,depthWrite:false})
  const vault=new T.Mesh(dome,skyMat)
  vault.renderOrder=-2
  scene.add(vault)
  // Wind tears the water into a broken reflection of the moon and lamps.
  function draw(s:Run,t:number,eye?:T.Vector3){
    const centre=eye?.x??s.x,distance=eye?-eye.z:s.distance
    surface.position.set(centre,0,-distance)
    vault.position.copy(surface.position)
    ripples.offset.set((centre+.4*t)/14,(distance+.14*t)/14)
    detail.offset.set((centre-.24*t)/facetSpan.x,(distance+.61*t)/facetSpan.z)
    for(let row=0,k=0;row<=nz;row++){
      const dz=depths[row],z=dz-distance,west=riaBank(-1,-z),east=riaBank(1,-z)
      const clarity=1-T.MathUtils.smoothstep(Math.abs(dz),25,96)
      const lamp=z+16-32*Math.round((z+16)/32)
      const along=z+freighterHull.distance
      const sideFade=1-T.MathUtils.smoothstep(Math.abs(along),29,freighterHull.halfLength)
      const berth=Math.round((along-cargoLamps[0])/(cargoLamps[1]-cargoLamps[0]))
      const dzLamp=along-(cargoLamps[berth]??-120)
      const reach=Math.max(0,14-dz),moon=centre-reach*.166
      const power=1/(1+Math.max(0,reach-80)*.011)
      for(let j=0;j<=nx;j++,k++){
        const x=centre+offsets[j],h=nightWater(x,z,t)
        pos.setY(k,h)
        // Break up repeated highlights, filtering them before the
        // expanding grid can turn them into solid spots in the distance.
        const warp=(noise(x*.61-t*.19,z*.72+t*.22)-.5)*5.8
        const chop=Math.sin(.94*x+z*1.33+t*1.61+warp+4*h)+Math.cos(3.57*x-.91*z-3.2*t-.82*warp+5*h)
        const sparkle=Math.max(0,chop*.58+.28)
        const path=(x-moon+chop*1.27)/(1+reach*.072)
        const lunar=power*power*(.07+(.46+(sparkle**5-.46)*clarity)*.24)/(1+path*path)
        const value=.83+h*.96+.119*chop*clarity
        let r=.012*value+lunar*.59,g=.067*value+lunar*.81,b=.116*value+lunar*1.11
        if(sideFade>0&&x<freeSide+14){
          // The dark ship interrupts the moon path. The moving strips of
          // amber below the rail originate at the seven real deck lights.
          const across=Math.max(0,x-freeSide)
          const fade=sideFade*(1-across/14)
          const occlusion=1-.74*fade*fade
          const spot=(dzLamp+warp*.34+chop*.46)/(.81+across*.18)
          const amber=fade*fade*(.064+sparkle**3*.86)/(1+spot*spot)
          r=r*occlusion+amber
          g=g*occlusion+amber*.47
          b=b*occlusion+amber*.104
        }
        // Broken amber pools line up with the quay lamps, including in
        // the two bays where the shore opens beyond the playable lane.
        const bank=x-west.x<east.x-x?west:east
        const gap=Math.abs(x-bank.x)
        if(bank.lit>=.48&&gap<22){
          const fade=1-gap/22,spot=(lamp+warp*.57+chop*.64)/(1.4+.27*gap)
          const stripe=bank.lit*fade*fade*(.033+.78*sparkle**3)/(1+spot*spot)
          r+=stripe
          g+=stripe*.53
          b+=stripe*.18
        }
        colors.setXYZ(k,r,g,b)
      }
    }
    colors.needsUpdate=pos.needsUpdate=true
    grid.computeVertexNormals()
  }
  return {draw,dispose(){
    scene.remove(surface,vault)
    for(const resource of [grid,material,dome,skyMat,ripples,detail])resource.dispose()
  }}
}

// Water thrown off the chines and the propellers. One instanced draw call,
// with smaller airborne beads and a streak of aerated water astern.
export function spray(scene:T.Scene){
  const n=96,rgba=new Uint8Array(n*n*4).fill(255)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/(n-1),v=y/(n-1),r2=4*((u-.5)**2+(v-.5)**2)
    const mix=.65*noise(u*8,v*12)+.35*noise(u*25,v*32)
    rgba[4*(y*n+x)+3]=255*Math.max(0,1-r2)**1.6*T.MathUtils.smoothstep(mix,.24,.68)
  }
  const map=new T.DataTexture(rgba,n,n)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const beads=new T.InstancedMesh(new T.PlaneGeometry(),
    new T.MeshBasicMaterial({map,transparent:true,opacity:.86,depthWrite:false}),456)
  beads.frustumCulled=false
  scene.add(beads)
  const pose=new T.Object3D(),paint=new T.Color(),white=new T.Color(0xd6f6f5),teal=new T.Color(0x2f8397)
  const random=Float32Array.from({length:456*4},(_,i)=>{
    const p=Math.sin(8.576*i+7.372)*27485.423
    return p-Math.floor(p)
  })
  function draw(s:Run){
    beads.visible=s.speed>2
    if(!beads.visible)return
    const scale=s.jet?.53:1,v=Math.min(1,s.speed/132),lift=Math.min(1,s.jump),t=s.time
    const drift=s.steer*.328
    for(let i=0;i<456;i++){
      const k=i%2?1:-1,q=(random[i]+t*(.89+v*1.2+random[1368+i]*.44))%1
      const fine=i<272,fan=random[456+i],size=(.33+.87*random[912+i])*scale
      const tail=(fine?.6*scale:s.jet?2.03:6.015)+q*(fine?9:27)*(.7+v*.3)
      const radius=fine?scale*1.86+q*(1.3+5*fan)*v:scale*fan*1.79+q*(.57+fan*3.91)
      const high=fine?(1-lift)*q*(1-q)*(.83+fan*6.2*v+s.landing*6):0
      const px=s.x+k*radius-drift*tail,pz=tail-s.distance
      const previous=fine?s.jump:jumpHeight(Math.max(0,-pz),s.speed)
      const contact=1-T.MathUtils.smoothstep(previous,.12,s.jet?.52:1.03)
      pose.position.set(px,nightWater(px,pz,t+s.loadTime+s.finish)+.063+high,pz)
      if(fine)pose.scale.set(.154,.324,1).multiplyScalar(size*contact)
      else pose.scale.set(.85+1.17*q,2.42+3.3*q,1).multiplyScalar(size*(1-.79*q)*contact)
      pose.rotation.set(fine?-.26:-Math.PI/2,k*(.092+fan*.19)-drift,fine?.22*k:0,'YXZ')
      pose.updateMatrix()
      beads.setMatrixAt(i,pose.matrix)
      beads.setColorAt(i,paint.copy(white).lerp(teal,(fine?.17:.44)*q+fan*.27))
    }
    beads.instanceMatrix.needsUpdate=true
    beads.instanceColor!.needsUpdate=true
  }
  return {draw,dispose(){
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
