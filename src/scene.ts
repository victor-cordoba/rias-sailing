import {breakers} from './breakers'
import {rodeira} from './rodeira'
import {marketLight} from './market-light'
import {coastLight} from './coast-light'
import {sightline,type Landmark} from './landmarks'
import {woodlands} from './woodland'
import {buildCies} from './cies'
import {atmosphere} from './atmosphere'
import {makeWake} from './wake'
import {buildFerry} from './ferry'
import {fitHull} from './hull'
import {buildDeck} from './deck'
import {bridgeLight} from './bridge-light'
import {nearbyObstacles,rande} from './navigation'
import {buildRande} from './rande'
import {buildPort,portObstacles} from './port'
import {loadTerrain} from './terrain'
import {shapeCloth,sailColumns,sailRows} from './cloth-shape'
import {sailcloth} from './sailcloth'
import {sailLight} from './sail-light'
import {facetSpan,rippleTexture} from './ocean'
import {buoy} from './mission'
import * as T from 'three/webgpu'
import {manualTide} from './tide'
import {rad,type State} from './sim'

export async function makeScene(){
  const renderer = new T.WebGPURenderer({antialias:true})
  await renderer.init()
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(51,1,.16,58000), scene=new T.Scene()
  let pixelCap=1.5
  function quality(cap:number){pixelCap=cap;resize()}
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,pixelCap))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    // Leave the starting mark and the rig in frame on portrait screens.
    // A fixed vertical FOV alone gives only 25° horizontally at 390 × 844.
    camera.fov=Math.max(51,2*Math.atan(Math.tan(20*rad)/camera.aspect)/rad)
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  const {sun,bg,glow,sky,change}=atmosphere(scene)
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:number,x=0,y=0,z=0){
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    o.position.set(x,y,z);parent.add(o);return o
  }
  const {height:land,updateTerrain,detailAt,ridge,loaded,atlas,photos}=await loadTerrain(scene)
  const tide=manualTide(land),wave=tide.surface
  const woods=woodlands(scene,atlas,land,detailAt)
  const shore=buildCies(scene,land)
  let surf:ReturnType<typeof breakers>|undefined
  const beach=rodeira(scene,land),beachWater=new T.Color(0x26887f)
  const harbour=buildPort(scene,land)
  const skyline=coastLight(land,harbour.skyline)
  const coastColour=new T.Color(0x334845)
  const bridge=buildRande(scene,portObstacles)
  const fixedCount=portObstacles.length
  const ferry=buildFerry(scene,land,portObstacles,wave)
  const nearby=nearbyObstacles(portObstacles,fixedCount)
  const water=new T.PlaneGeometry(1,1,170,170),pos=water.attributes.position
  const stretch=(v:number)=>v*(85+Math.pow(v,4)*22000)+Math.sign(v)*Math.max(0,(Math.abs(v)-.39)/.11)**3*30000
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,stretch(pos.getX(i)),0,-stretch(pos.getY(i)))
  // The stretched grid is monotonic in X and Z. Interpolate the exact
  // PlaneGeometry triangle beneath a floating object, including distant cells.
  const segments=water.parameters.widthSegments, stride=segments+1
  const spacing=Float32Array.from({length:stride},(_,i)=>
    Math.max(i?pos.getX(i)-pos.getX(i-1):0,i<segments?pos.getX(i+1)-pos.getX(i):0))
  const footprint=Float32Array.from({length:pos.count},(_,i)=>
    Math.max(spacing[i%stride],spacing[Math.floor(i/stride)]))
  function cell(value:number,axis:'x'|'z'){
    let lo=0,hi=segments
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      const coord=axis==='x'?pos.getX(mid):pos.getZ(mid*stride)
      if(coord<=value)lo=mid
      else hi=mid
    }
    return lo
  }
  function surfaceY(x:number,z:number){
    const a=cell(z,'z')*stride+cell(x,'x'), b=a+stride, d=a+1, c=b+1
    const u=(x-pos.getX(a))/(pos.getX(d)-pos.getX(a))
    const v=(z-pos.getZ(a))/(pos.getZ(b)-pos.getZ(a))
    if(u<0 || u>1 || v<0 || v>1)return undefined
    return u+v<=1
      ? (1-u-v)*pos.getY(a)+u*pos.getY(d)+v*pos.getY(b)
      : (u+v-1)*pos.getY(c)+(1-u)*pos.getY(b)+(1-v)*pos.getY(d)
  }
  const sea=new T.Mesh(water,new T.MeshStandardNodeMaterial({side:T.DoubleSide}))
  const market=marketLight(sea.material)
  scene.add(sea)
  const {ripples,detail:facets}=rippleTexture()
  sea.material.map=facets
  sea.material.color.setScalar(255/191)
  sea.material.normalMap=ripples
  for(let i=0;i<pos.count;i++)water.attributes.uv.setXY(i,pos.getX(i)/14,-pos.getZ(i)/14)
  const tint=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
  water.setAttribute('color',tint)
  sea.material.vertexColors=true
  const waterBase=new T.Color(),deep=new T.Color(0x07394c),rodas=new T.Color(0x156471),martino=new T.Color(0x299b95)
  const wake=makeWake(scene)
  const color=new T.Color(),normal=new T.Vector3(),eye=new T.Vector3()
  const marker=new T.Group()
  scene.add(marker)
  mesh(marker,new T.CylinderGeometry(.54,.77,1.15,24),0xff4500,0,.35)
  mesh(marker,new T.CylinderGeometry(.56,.6,.21,24),0xfff4da,0,.72)
  mesh(marker,new T.CylinderGeometry(.065,.065,1.35),0x243748,0,1.55)
  mesh(marker,new T.SphereGeometry(.27),0xffb000,0,2.25)
  let inspect=false
  let tillerInput:(n:number)=>void=()=>{}
  const pointer=new T.Vector2(),ray=new T.Raycaster()
  const inverse=new T.Matrix4(),touch=new T.Vector3()
  const plane=new T.Plane(new T.Vector3(0,1,0),-1.02)
  const focus=new T.Vector3()
  function helmView(active:boolean,steer:(n:number)=>void){
    if(inspect&&drag!==undefined)tillerInput(0)
    drag=undefined
    inspect=active
    tillerInput=steer
  }
  // Unproject the finger onto the handle plane in the heeling boat's frame.
  function touchHelm(e:PointerEvent){
    const rect=canvas.getBoundingClientRect()
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    ray.setFromCamera(pointer,camera)
    ray.ray.applyMatrix4(inverse.copy(boat.matrixWorld).invert())
    if(!ray.ray.intersectPlane(plane,touch))return
    const forward=tiller.position.z-touch.z
    if(drag===undefined&&(forward<.22||forward>1.66||Math.abs(touch.x)>1.35))return
    const angle=Math.atan2(touch.x,Math.max(.19,forward))
    tillerInput(Math.round(100*T.MathUtils.clamp(angle/.76,-1,1)))
    return true
  }
  let orbit=0,pitch=0,drag:number|undefined,lastX=0,lastY=0
  function orient(angle=0,elevation=0){orbit=angle*rad;pitch=elevation*rad;drag=undefined}
  const canvas=renderer.domElement
  let target:Landmark|undefined
  function aim(landmark?:Landmark){target=landmark}
  canvas.onpointerdown=e=>{
    if(drag!==undefined)return
    if(inspect&&!touchHelm(e))return
    if(target){
      target=undefined
      canvas.dispatchEvent(new Event('freeview'))
    }
    drag=e.pointerId
    lastX=e.clientX
    lastY=e.clientY
    canvas.setPointerCapture(drag)
  }
  canvas.onpointermove=e=>{
    if(drag===e.pointerId){
      if(inspect){touchHelm(e);return}
      orbit+=(lastX-e.clientX)*.006/camera.zoom
      pitch=T.MathUtils.clamp(pitch+(e.clientY-lastY)*.004/camera.zoom,-.83,1.46)
      lastY=e.clientY
      lastX=e.clientX
    }
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(drag!==e.pointerId)return
    if(inspect)tillerInput(0)
    drag=undefined
  }
  const boat=new T.Group();scene.add(boat)
  function line(a:number[],b:number[],radius=.014,color=0x364252,parent:T.Object3D=boat){
    const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v)
    const o=mesh(parent,new T.CylinderGeometry(radius,radius,d.length(),8),color)
    o.position.lerpVectors(v,w,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
  }
  fitHull(boat)
  for(const side of [-1,1]){
    line([side*1,.66,.3],[0,8.4,-.65],.009,0x78858a)
  }
  line([0,.6,-.65],[0,10,-.65],.065,0x425562)
  line([0,.85,-3.94],[0,8.25,-.65],.01,0x728086)
  line([0,.68,3.78],[0,9.9,-.65],.007,0x66737b)
  const tiller=new T.Group();boat.add(tiller);tiller.position.set(0,.83,2.93)
  const main=new T.Group(),jib=new T.Group()
  boat.add(main,jib);main.position.set(0,1.66,-.65);jib.position.set(0,.85,-3.84)
  const rig=buildDeck(boat,tiller,main)
  line([0,0,0],[0,0,3.55],.065,0x334350,main)
  function sail(parent:T.Group){
    const g=new T.PlaneGeometry(1,1,sailColumns-1,sailRows-1)
    if(g.attributes.position instanceof T.BufferAttribute)g.attributes.position.setUsage(T.DynamicDrawUsage)
    const cloth=mesh(parent,g,0xfffefa)
    cloth.material.map=sailcloth(parent===jib)
    cloth.material.emissiveMap=cloth.material.map
    cloth.material.emissive.set(0xffebc5)
    cloth.material.emissiveIntensity=0
    cloth.material.roughness=.88
    return cloth
  }
  const mainsail=sail(main),foresail=sail(jib)
  function trim(cloth:typeof mainsail,height:number,length:number,rake:number,s:State,load:number){
    const g=cloth.geometry
    shapeCloth(g.attributes.position,height,length,rake,s.boom,load,s.time)
    g.attributes.position.needsUpdate=true
    g.computeVertexNormals()
  }
  const reflectedCloth=new T.Color(0xd6d9ce)
  const panelNormal=new T.Vector3(),edge=new T.Vector3()
  function planeOf(cloth:typeof mainsail,direct:number){
    const points=cloth.geometry.attributes.position
    cloth.updateWorldMatrix(true,false) // include both the boom and the heel
    const corner=(i:number)=>new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(cloth.matrixWorld)
    const a=corner(0),b=corner(points.count-sailColumns),c=corner(points.count-1)
    panelNormal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize()
    const face=panelNormal.dot(edge.subVectors(camera.position,b).normalize())
    // Approximate light transmitted through woven cloth. Attenuate at a
    // grazing angle, and only lift the opposite side of a sunlit panel.
    const light=Math.max(0,-panelNormal.dot(sun)*Math.sign(face))
    cloth.material.emissiveIntensity=.23*direct*light*Math.min(1,8*Math.abs(face))
    return sailLight(a,b,c)
  }
  // Keep the jib luff attached to its angled forestay.
  const axis=new T.Vector3(0,7.35,3.19).normalize()
  function draw(s:State,helm:number,onboard:boolean,showBuoy:boolean,load:number,magnified:boolean,occlusion=true,closeUp=false){
    updateTerrain(s.x,s.z,tide.level)
    woods.update()
    tide.setWind(s.chopFrom)
    const level=tide.level
    beach.mesh.visible=detailAt(-3750,-2020).step===8
    if(pixelCap>1)skyline.update(s.x,s.z,level)
    bridge(s.time)
    const h=s.heading*rad,dx=Math.sin(h),dz=-Math.cos(h)
    const height=(k:number)=>wave(s.x+k*dx,s.z+k*dz,s.time,s.chop)
    const port=wave(s.x+dz,s.z-dx,s.time,s.chop)
    const starboard=wave(s.x-dz,s.z+dx,s.time,s.chop)
    const roll=Math.atan2(starboard-port,2)
    boat.position.set(s.x,(height(0)+height(-2)+height(2)+port+starboard)/5,s.z)
    boat.rotation.set(Math.atan2(height(2)-height(-2),4),-h,roll-s.heel*rad,'YXZ')
    main.rotation.y=s.boom*rad;jib.quaternion.setFromAxisAngle(axis,s.boom*rad*.74)
    trim(mainsail,8.15,3.48,0,s,load)
    trim(foresail,7.35,2.6,3.19,s,load)
    tiller.rotation.y=-helm*.76
    rig(load)
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    sea.position.set(cx,0,cz)
    const breeze=T.MathUtils.clamp(s.chop,0,1.5)
    sea.material.normalScale.setScalar(.25+.31*breeze)
    sea.material.roughness=.195+.045*breeze
    ripples.offset.set((cx+.4*s.time)/14,(-cz+.14*s.time)/14)
    // Slightly different phase speeds keep the specular peaks moving
    // across the longer ripples. Both layers stay anchored to the world.
    facets.offset.set((cx-.24*s.time)/facetSpan.x,(-cz+.61*s.time)/facetSpan.z)
    for(let i=0;i<pos.count;i++)pos.setY(i,wave(cx+pos.getX(i),cz+pos.getZ(i),s.time,s.chop,footprint[i]))
    pos.needsUpdate=true;water.computeVertexNormals()
    wake(s,cx,cz,surfaceY,level)
    if(beach.mesh.visible)beach.update(level)
    shore.animate(s.x,s.z,s.time,cx,cz,surfaceY,level)
    if(!surf&&Math.hypot(cx+15380,cz-3290)<2850)surf=breakers(scene,land,tide.exposure)
    surf?.(s.time,cx,cz,surfaceY,level)
    const buoyY=showBuoy?surfaceY(buoy.x-cx,buoy.z-cz):undefined
    marker.visible=buoyY!==undefined
    if(buoyY!==undefined)marker.position.set(buoy.x,buoyY,buoy.z)
    // Increase depth precision for the island ridges at 8–16 km. Leave
    // the close clipping plane inside the cockpit only in first person.
    const near=magnified?2:onboard?.16:closeUp?.38:1.4
    const zoom=magnified?3:inspect?.79:1
    if(camera.near!==near||camera.zoom!==zoom){
      camera.near=near
      camera.zoom=zoom
      camera.updateProjectionMatrix()
    }
    const view=h+orbit
    const distance=Math.max(20,12/camera.aspect)
    const offset=onboard?Math.atan2(.76,8.53):Math.atan2(5,distance)
    let angle=view-offset
    boat.visible=!magnified
    camera.up.set(0,1,0)
    if(inspect){
      camera.position.set(.19,2.42,3.27).applyQuaternion(boat.quaternion).add(boat.position)
      focus.set(0,1.02,1.98).applyQuaternion(boat.quaternion).add(boat.position)
      camera.up.applyQuaternion(boat.quaternion)
      camera.lookAt(focus)
    }else if(magnified){
      // Centre the binoculars on the existing azimuth. Give the observer
      // a clear view from near the helm, without drawing the boat in the lens.
      camera.position.set(s.x-2.53*dx-.76*dz,2.1+boat.position.y,s.z-2.53*dz+.76*dx)
      if(target){
        const line=sightline(camera.position,target)
        angle=line.bearing*rad
        orbit=angle+offset-h
        pitch=T.MathUtils.clamp(line.pitch,-.83,1.46)
      }
      camera.lookAt(camera.position.x+Math.sin(angle)*100,
        camera.position.y,camera.position.z-Math.cos(angle)*100)
    }else if(closeUp){
      // Orbit the real hull without changing heading, time, heel or helm.
      // A vertical drag raises the camera, never below the water.
      angle=view
      const radius=Math.max(6.65,4.6/(camera.aspect*Math.tan(camera.fov*rad/2)))
      const elevation=T.MathUtils.clamp(.25+pitch,.015,1.32)
      const reach=radius*Math.cos(elevation),y=boat.position.y+1.22
      camera.position.set(s.x-reach*Math.sin(angle),y+radius*Math.sin(elevation),s.z+reach*Math.cos(angle))
      camera.lookAt(s.x,y,s.z)
    }else if(onboard){
      // Rotate the view around the helmsman's eyes, never around the boat.
      camera.position.set(s.x-2.53*dx-.76*dz,2.1+boat.position.y,s.z-2.53*dz+.76*dx)
      camera.lookAt(camera.position.x+Math.sin(view)*8.53-.76*Math.cos(view),
        2+level+(boat.position.y-level)*.65,camera.position.z-Math.cos(view)*8.53-.76*Math.sin(view))
    }else{
      camera.position.set(s.x-distance*Math.sin(angle),6.8+level,s.z+distance*Math.cos(angle))
      camera.lookAt(s.x,4.05+level,s.z)
    }
    // Tilt about the local right axis without changing the compass bearing.
    if(!inspect&&!closeUp)camera.rotateX(pitch)
    // Use the final eye position, including swell, tide and camera offset.
    harbour.update(s.x,s.z,magnified,level,occlusion?ridge(camera.position):undefined)
    const nearSand=Math.abs(cx+14300)<3600&&Math.abs(cz-3500)<4500
    const range=Math.hypot(cx-rande.x,cz-rande.z)
    const shadow=range<2000?bridgeLight(sun,scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.23:1,level):undefined
    const blend=T.MathUtils.smoothstep(range,1550,2000)
    const direct=scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.15:1
    const mainLight=pixelCap>1?planeOf(mainsail,direct):undefined
    const jibLight=pixelCap>1?planeOf(foresail,direct):undefined
    if(pixelCap<=1)mainsail.material.emissiveIntensity=foresail.material.emissiveIntensity=0
    // Approximate reflected sky in linear colour. The sun also drives the PBR highlight.
    market(s.x,s.z,sun,direct,pixelCap>1)
    for(let i=0;i<pos.count;i++){
      eye.fromBufferAttribute(pos,i).add(sea.position).sub(camera.position).normalize()
      normal.fromBufferAttribute(water.attributes.normal,i)
      const cosine=Math.min(1,Math.abs(eye.dot(normal)))
      const fresnel=.02+.98*(1-cosine)**5
      const warmth=Math.max(0,eye.reflect(normal).dot(sun))**32
      waterBase.copy(deep)
      if(nearSand){
        const mix=shore.tint(cx+pos.getX(i),cz+pos.getZ(i))
        if(mix)waterBase.lerp(cz+pos.getZ(i)<3500?rodas:martino,mix)
      }
      color.copy(waterBase).lerp(sky,.58*fresnel).lerp(glow,.7*warmth*fresnel)
      const x=pos.getX(i)+cx-s.x,z=pos.getZ(i)+cz-s.z
      if(beach.mesh.visible){
        const wash=beach.wash(x+s.x,z+s.z)
        if(wash)color.lerp(beachWater,wash*.64)
      }
      if(pixelCap>1&&fresnel>.08){
        const cover=skyline.cover(eye,x,z)
        if(cover)color.lerp(coastColour,.78*cover*(fresnel-.08))
      }
      if(shadow){
        const shade=shadow(x+s.x,z+s.z,eye,fresnel)
        color.multiplyScalar(shade+(1-shade)*blend)
      }
      if(mainLight&&jibLight&&x*x+z*z<90*90){
        const wx=x+s.x,wz=z+s.z,wy=pos.getY(i)
        const shade=Math.max(mainLight(wx,wy,wz,sun),jibLight(wx,wy,wz,sun))
        if(shade)color.multiplyScalar(1-.37*direct*shade)
        if(eye.y>0&&fresnel>.04){
          const cloth=Math.max(mainLight(wx,wy,wz,eye),jibLight(wx,wy,wz,eye))
          if(cloth)color.lerp(reflectedCloth,.68*fresnel*cloth)
        }
      }
      if(Math.abs(x)<6&&Math.abs(z)<6){
        const r=((x*dx+z*dz)/4.75)**2+((x*dz-z*dx)/1.8)**2
        color.multiplyScalar(1-.75*Math.max(0,1-r))
      }
      tint.setXYZ(i,color.r,color.g,color.b)
    }
    tint.needsUpdate=true
    bg.position.copy(camera.position)
    // Our own RAF (and QA's manual draws) may make multiple renders
    // between the renderer's animation ticks. Report only this view.
    renderer.info.reset()
    renderer.render(scene,camera)
    // Sample before Three's next animation tick can clear the counters.
    triangles=renderer.info.render.triangles
    calls=renderer.info.render.drawCalls
    return (angle/rad%360+360)%360
  }
  let triangles=0,calls=0
  const stats=()=>Math.round(triangles/1000)+'k triángulos · '+calls+' dibujos · '+renderer.info.memory.textures+' texturas'
  return {draw,aim,tide,eyeHeight:()=>2.1+boat.position.y,canvas,helmView,stats,stands:woods.count,change,detailAt,loaded,quality,land,photos,orient,ferry,nearby,obstacles:portObstacles,backend:'isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2'}
}
