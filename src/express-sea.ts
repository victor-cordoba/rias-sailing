import {nightVault} from './express-sky.ts'
import * as T from 'three/webgpu'
import {noise} from './noise.ts'
import {rippleTexture,facetSpan} from './ocean.ts'
import {riaBank} from './express-ria.ts'
import {nightOptics} from './express-foam.ts'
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
  const wash=new T.BufferAttribute(new Float32Array(3*pos.count),3)
  for(const attr of [wash,colors,pos,grid.attributes.normal]){
    if(attr instanceof T.BufferAttribute)attr.setUsage(T.DynamicDrawUsage)
  }
  grid.setAttribute('wash',wash)
  const material=new T.MeshPhongNodeMaterial({vertexColors:true,specular:0x597885,shininess:105})
  const optics=nightOptics(material)
  const {ripples,detail}=rippleTexture()
  material.normalMap=ripples
  material.normalScale.setScalar(.36)
  material.map=detail
  material.color.setScalar(255/191)
  const surface=new T.Mesh(grid,material)
  surface.frustumCulled=false
  scene.add(surface)
  const {dome,skyMat}=nightVault()
  const vault=new T.Mesh(dome,skyMat)
  vault.renderOrder=-2
  scene.add(vault)
  // Wind tears the water into a broken reflection of the moon and lamps.
  function draw(s:Run,t:number,eye?:T.Vector3){
    const centre=eye?.x??s.x,distance=eye?-eye.z:s.distance
    optics.clock.value=t
    const smooth=T.MathUtils.smoothstep
    const scale=s.jet?.53:1,stern=s.jet?2.03:6.015
    const speed=smooth(s.speed,2,68),turbo=smooth(s.speed,94,360)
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
      // A wake at a fixed world position remembers whether the chine or
      // propeller touched down there. Leave the airborne interval clear.
      const tail=z+s.distance
      const contact=tail>0&&tail<58&&speed>0?
        speed*(1-smooth(jumpHeight(Math.max(0,-z),s.speed),.12,s.jet?.52:1.03)):0
      const axis=s.x-s.steer*tail*.268
      const rim=1.78*scale+tail*(.305-.083*turbo)
      const edge=contact*smooth(tail,.08,1.24)*(1-smooth(tail,5,29+8*turbo))
      const prop=contact*smooth(tail,stern-.36,stern+.62)*(1-smooth(tail,stern+3,42+16*turbo))
      const spread=scale*1.51+Math.max(0,tail-stern)*.092
      // The more distant slopes have a broad, dark reflection compared
      // with the low lit quay. Use the same ridge noise as the two banks.
      const westHill=1-.37*west.lit+.42*noise(2.52,(-z-3500)/367)
      const eastHill=1-.37*east.lit+.42*noise(2.52,(-z+3500)/367)
      for(let j=0;j<=nx;j++,k++){
        const x=centre+offsets[j],h=nightWater(x,z,t)
        pos.setY(k,h)
        // Break up repeated highlights, filtering them before the
        // expanding grid can turn them into solid spots in the distance.
        const warp=(noise(x*.61-t*.19,z*.72+t*.22)-.5)*5.8
        const chop=Math.sin(.94*x+z*1.33+t*1.61+warp+4*h)+Math.cos(3.57*x-.91*z-3.2*t-.82*warp+5*h)
        const sparkle=Math.max(0,chop*.58+.28)
        const left=x-west.x<east.x-x,bank=left?west:east
        const gap=Math.abs(x-bank.x)
        const hill=left?westHill:eastHill
        const shore=(1-smooth(gap+warp*.96+chop*1.41,0,18*hill))*hill
        const value=(.86+h*1.04+.138*chop*clarity)*(1-.41*shore)
        let r=.014*value,g=.073*value,b=.139*value
        let mirror=1-.58*shore,glow=0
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
          mirror*=occlusion
          glow=amber
        }
        // Broken amber pools line up with the quay lamps, including in
        // the two bays where the shore opens beyond the playable lane.
        if(bank.lit>=.48&&gap<28){
          const fade=1-gap/28,spot=(lamp+warp*.57+chop*.64)/(1.4+.24*gap)
          const stripe=bank.lit*fade*fade*(.064+1.06*sparkle**3)/(1+spot*spot)
          r+=stripe
          g+=stripe*.56
          b+=stripe*.20
          glow+=stripe
        }
        // Whitecaps only form on positive peaks. Filter both stretched
        // grid axes. Broken waves also feather the foot of the rocks.
        const focus=clarity*(1-smooth(Math.abs(offsets[j]),13,42))
        let foam=focus*(smooth(h+.026*chop,.167,.267)*.49+
          (1-smooth(gap,0,2.2))*(1-bank.lit)*smooth(h,-.13,.156)*.57)
        if(contact&&Math.abs(x-axis)<rim+4){
          const lateral=Math.abs(x-axis+.117*warp+.08*chop)
          const lip=1-smooth(Math.abs(lateral-rim),.09,.84*scale+.047*tail)
          const washout=1-smooth(lateral,.24*spread,1.36*spread)
          const jet=smooth(Math.abs(lateral-.57*spread),0,.53*spread)
          foam+=edge*lip*(.91+.35*s.landing)+prop*washout*(1.35-.39*jet+.08*chop)
        }
        colors.setXYZ(k,r,g,b)
        wash.setXYZ(k,foam,mirror,Math.min(.72,glow))
      }
    }
    wash.needsUpdate=colors.needsUpdate=pos.needsUpdate=true
    grid.computeVertexNormals()
  }
  return {draw,dispose(){
    scene.remove(surface,vault)
    for(const resource of [grid,material,dome,skyMat,ripples,detail,optics.map])resource.dispose()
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
      pose.position.set(px,nightWater(px,pz,t+s.loadTime+s.finish)+.063+high,pz)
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
