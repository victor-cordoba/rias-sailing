import {coveLight,underSpan} from './coruxo-light.ts'
import {bar,barY,shaft,traveller} from './cat-rig.ts'
import {swimmer} from './swimmer.ts'
import {swimPose} from './rescue-view.ts'
import type {Visit} from './arroaces'
import {bowVisitors} from './pod'
import {prepareFinishes} from './j80-finish.ts'
import {prepareLettering} from './hull-names.ts'
import {prepareWeave} from './sailcloth.ts'
import {prepareSole} from './teak.ts'
import {rigLight} from './rig-light'
import {windDial,viewBearing} from './wind-dial'
import {breakers} from './breakers'
import {waterGrid} from './water-grid'
import {samilSurf} from './samil-surf'
import {vaoBeach,coruxoBeach} from './beach-profile'
import {rodeira} from './rodeira'
import {waterOptics} from './water-optics'
import {marketLight} from './market-light'
import {coastLight} from './coast-light'
import {sightline,type Landmark} from './landmarks'
import {woodlands} from './woodland'
import {buildCies} from './cies'
import {atmosphere} from './atmosphere'
import {arrivals} from './arrivals.ts'
import {daylight,shadowReach} from './daylight.ts'
import {makeWake} from './wake'
import {makeGreenWater} from './green-water.ts'
import {playerCrew} from './race-crew.ts'
import {trafficShade} from './traffic-light'
import {buildFerry} from './ferry'
import {raceView} from './rivals.ts'
import {countdown,type Regatta} from './regatta.ts'
import {boatLocker,placeHull,type Cloth} from './player-boat'
import {fleet,wheelDelta,type BoatId} from './fleet'
import {bridgeLight} from './bridge-light'
import {nearbyObstacles,rande} from './navigation'
import {buildRande} from './rande'
import {buildPort,portObstacles} from './port'
import {loadTerrain,splashZone} from './terrain'
import {sailColumns} from './cloth-shape'
import {sailLight} from './sail-light'
import {crestReader,rippleTexture} from './ocean'
import {seaSurface} from './sea-surface.ts'
import {buoy} from './mission'
import * as T from 'three/webgpu'
import {manualTide} from './tide'
import {rad,type State,type Input} from './sim'
import {buildSkipper,type SkipperId} from './skipper.ts'

export async function makeScene(){
  const renderer = new T.WebGPURenderer({antialias:true})
  await renderer.init()
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(51,1,.16,58000), scene=new T.Scene()
  let pixelCap=1.5,revision=0
  // Late textures count too: trees, rock and cloth finish after the first frame.
  T.DefaultLoadingManager.onProgress=()=>{revision++}
  function quality(cap:number){pixelCap=cap;resize()}
  function resize(){
    revision++
    renderer.setPixelRatio(Math.min(devicePixelRatio,pixelCap>2?1.5:pixelCap))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    // Leave the starting mark and the rig in frame on portrait screens.
    // A fixed vertical FOV alone gives only 25° horizontally at 390 × 844.
    camera.fov=Math.max(51,2*Math.atan(Math.tan(20*rad)/camera.aspect)/rad)
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  const {sun,bg,sky,change:setLight,light:sunlight,dome,connect}=atmosphere(scene)
  const day=daylight(renderer,scene,sunlight,dome)
  connect(day.relight)
  function change(name:string){setLight(name);revision++}
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:number,x=0,y=0,z=0){
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    o.position.set(x,y,z);parent.add(o);return o
  }
  const [{height:land,peak,updateTerrain,detailAt,ridge,loaded,atlas,photos}]=await Promise.all([loadTerrain(scene),prepareSole(),prepareWeave(),prepareLettering(),prepareFinishes()])
  const tide=manualTide(land),wave=tide.surface
  const woods=woodlands(scene,atlas,land,detailAt)
  const shore=buildCies(scene,land)
  let surf:ReturnType<typeof breakers>|undefined
  let samil:ReturnType<typeof samilSurf>|undefined,vao:typeof samil,coruxo:typeof samil
  const seaGlass=new T.Color(0x45b4b0)
  const beach=rodeira(scene,land),beachWater=new T.Color(0x26887f)
  const harbour=buildPort(scene,land,sky)
  const wetRock=splashZone(harbour.rock)
  const skyline=coastLight(land,harbour.skyline,peak)
  const optics=waterOptics(atlas,skyline)
  const bridge=buildRande(scene,portObstacles)
  const fixedCount=portObstacles.length
  const {water,pos,stride,footprint,cell,surfaceY,update:updateSea}=waterGrid()
  const crest=crestReader(Float32Array.from({length:stride},(_,i)=>pos.getX(i)))
  const thinWater=new T.Color(0x268b8a)
  // The ferry's clock immediately updates the chart and collisions.
  // Commit visual poses and wash once, when this frame's grid is ready.
  // A near analytic wave can diverge from a coarse triangle at 100 m.
  let grid=false,waterX=0,waterZ=0,trafficTime=0,trafficChop=1
  const placeFerries=buildFerry(scene,land,portObstacles,(x,z,time,chop)=>
    (grid?surfaceY(x-waterX,z-waterZ):undefined)??wave(x,z,time,chop),true)
  const nearby=nearbyObstacles(portObstacles,fixedCount)
  function ferry(time:number,visual=true,chop=1,free?:boolean,wind?:Input){
    trafficTime=time
    if(visual)trafficChop=chop
    placeFerries(time,false,chop,free,wind)
  }
  const {ripples}=rippleTexture()
  const surface=seaSurface(ripples)
  const sea=new T.Mesh(water,surface.material())
  sea.add(optics.target)
  scene.add(sea)
  for(let i=0;i<pos.count;i++)water.attributes.uv.setXY(i,pos.getX(i)/14,-pos.getZ(i)/14)
  const tint=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
  water.setAttribute('color',tint)
  const foam=new T.Float32BufferAttribute(new Float32Array(pos.count),1)
  water.setAttribute('foam',foam)
  const shadeTraffic=trafficShade(portObstacles.slice(fixedCount),stride,pos,tint,footprint,cell)
  // A separate material is necessary: a disabled uniform would still
  // schedule the reflector pass. Standard quality renders only once.
  const balanced=sea.material
  let cinema:{mat:T.MeshPhysicalNodeMaterial,shade:ReturnType<typeof marketLight>}|undefined
  function cine(){
    if(!cinema){
      const mat=surface.material()
      green.seal(mat)
      cinema={mat,shade:marketLight(mat,optics,true,green.reflection)}
    }
    return cinema
  }
  const waterBase=new T.Color(),deep=new T.Color(0x082d35),rodas=new T.Color(0x156471),martino=new T.Color(0x299b95)
  let visitors:ReturnType<typeof bowVisitors>|undefined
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
  let active:BoatId='j80',pivot=2.93,eyeY=2.1
  let wheelAngle=0,wheelTurn=0,grab=0,catHelm=0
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
    if(active==='oceanis'){
      plane.normal.set(0,0,1);plane.constant=-3.82
      if(!ray.ray.intersectPlane(plane,touch))return
      const x=touch.x-.99,y=touch.y-1.70,radius=Math.hypot(x,y)
      if(radius<.055||drag===undefined&&radius>.56)return
      const angle=Math.atan2(y,x)
      if(drag===undefined)wheelTurn=0
      else wheelTurn=T.MathUtils.clamp(wheelTurn+wheelDelta(wheelAngle,angle),-2.36,2.36)
      wheelAngle=angle
      tillerInput(Math.round(100*wheelTurn/2.36))
      return true
    }
    if(active==='cat16'){
      plane.normal.set(0,1,0);plane.constant=-barY
      if(!ray.ray.intersectPlane(plane,touch))return
      if(drag===undefined){
        const cross=bar(catHelm)
        if(Math.abs(touch.x-cross[0])>1.12||Math.abs(touch.z-cross[2])>.19)return
        grab=touch.x-cross[0]
      }
      const f=T.MathUtils.clamp((touch.x-grab)/shaft,-Math.sin(.66),Math.sin(.66))
      tillerInput(Math.round(100*Math.asin(f)/.66))
      return true
    }
    const dinghy=active==='ilca'
    plane.normal.set(0,1,0);plane.constant=dinghy?-.30:-1.02
    if(!ray.ray.intersectPlane(plane,touch))return
    const forward=pivot-touch.z
    if(drag===undefined&&(forward<.12||forward>(dinghy?1.2:1.66)||Math.abs(touch.x)>(dinghy?.8:1.35)))return
    const angle=Math.atan2(touch.x,Math.max(.19,forward))
    tillerInput(Math.round(100*T.MathUtils.clamp(angle/.76,-1,1)))
    return true
  }
  let orbit=0,pitch=0,drag:number|undefined,lastX=0,lastY=0
  function orient(angle=0,elevation=0){orbit=angle*rad;pitch=elevation*rad;drag=undefined}
  const seatOffset=(id:BoatId)=>id==='cat16'?.86:id==='ilca'?.44:id==='oceanis'?.99:.76
  const chaseDistance=(id:BoatId)=>Math.max(20,12/camera.aspect)*(id==='cat16'?.758:id==='ilca'?.6:id==='oceanis'?1.36:1)
  let dinghyOffset=0
  const viewOffset=(id:BoatId,onboard:boolean)=>onboard?
    id==='ilca'?dinghyOffset:Math.atan2(seatOffset(id),8.53*(fleet[id].length/8)):Math.atan2(5,chaseDistance(id))
  function changeHullView(before:BoatId,after:BoatId,onboard:boolean){
    orbit+=viewOffset(after,onboard)-viewOffset(before,onboard)
  }
  const canvas=renderer.domElement
  let target:Landmark|undefined
  function aim(landmark?:Landmark){target=landmark;revision++}
  function viewState(){return [revision,arrivals.count,orbit,pitch,inspect,loaded(),tide.level]}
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
  let person:ReturnType<typeof swimmer>|undefined
  const green=makeGreenWater(boat)
  green.seal(balanced)
  const market=marketLight(balanced,optics,false,green.reflection)
  const wake=makeWake(scene,water,false,green.seal)
  const trimmer=playerCrew(boat)
  const setBoat=boatLocker(boat),finishRig=rigLight(),sailor=buildSkipper(boat)
  let regattaView:ReturnType<typeof raceView>|undefined
  const reflectedCloth=new T.Color(0xd6d9ce)
  const panelNormal=new T.Vector3(),edge=new T.Vector3()
  function planeOf(cloth:Cloth,direct:number,shadow:typeof finishRig.main){
    const points=cloth.geometry.attributes.position
    cloth.updateWorldMatrix(true,false) // include both the boom and the heel
    const corner=(i:number)=>new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(cloth.matrixWorld)
    const a=corner(0),b=corner(points.count-sailColumns),c=corner(points.count-1)
    panelNormal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize()
    const face=panelNormal.dot(edge.subVectors(camera.position,b).normalize())
    // Approximate light transmitted through woven cloth. Attenuate at a
    // grazing angle, and only lift the opposite side of a sunlit panel.
    const light=Math.max(0,-panelNormal.dot(sun)*Math.sign(face))
    cloth.material.emissiveIntensity=.6*direct*light*Math.min(1,8*Math.abs(face))
    const panel=sailLight(a,b,c)
    shadow.update(panel,sun,direct)
    return panel
  }
  function draw(s:State,helm:number,onboard:boolean,showBuoy:boolean,load:number,magnified:boolean,occlusion=true,closeUp=false,rigView=false,visit?:Visit,railView=false,regatta?:Regatta,
    crew:SkipperId='nemo',portrait=false,wind?:Input){
    updateTerrain(s.x,s.z,tide.level)
    woods.update()
    tide.setWind(s.chopFrom)
    const level=tide.level
    wetRock(level)
    beach.mesh.visible=detailAt(-3750,-2020).step===8
    const cinematic=pixelCap>2
    sea.material=cinematic?cine().mat:balanced
    bridge(s.time)
    const {h,dx,dz,scale,span}=placeHull(boat,s,level,wave)
    const outside=!s.capsize&&!magnified&&!inspect&&!rigView&&!railView&&!onboard
    const cat=s.boat==='cat16'
    catHelm=helm
    const {mainsail,foresail,tiller,group,face:catEye,hiker}=setBoat(s,helm,load,level,crew,outside,!magnified&&!inspect,wind)
    const captain=sailor.update(s,helm,tiller,outside&&!cat,crew,hiker)
    const seatHead=catEye??hiker?.frames[1]
    const face=catEye??captain
    trimmer(s,!!regatta&&outside&&!portrait)
    active=s.boat
    pivot=tiller.position.z
    const cruiser=active==='oceanis',dinghy=active==='ilca'
    const seat=cat?1.12:dinghy?1.22:cruiser?4.24:2.53
    const side=seatOffset(active)
    eyeY=cat?1.32:dinghy?1.11:cruiser?2.54:2.1
    const direct=scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.15:1
    finishRig.attach(group,sky,s.boat,sun,s.time,level,direct,pixelCap>1&&direct>.5)
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    sea.position.set(cx,0,cz)
    const breeze=T.MathUtils.clamp(s.chop,0,1.5)
    surface.update(cx,cz,s.rippleX,s.rippleZ,breeze,sun,direct,level)
    updateSea(wave,cx,cz,s.time,s.chop)
    grid=true
    waterX=cx;waterZ=cz
    placeFerries(trafficTime,true,trafficChop,undefined,wind)
    if(regatta&&foresail){
      regattaView??=raceView(scene,regatta.rivals,mainsail.material.map,foresail.material.map,water)
      regattaView.root.visible=true
      regattaView.draw(regatta,cx,cz,(x,z)=>surfaceY(x,z)??wave(x+cx,z+cz,s.time,s.chop),level)
    }else if(regattaView)regattaView.root.visible=false
    wake(s,cx,cz,surfaceY,level,boat)
    green.update(s,cx,cz,surfaceY,!magnified&&Math.abs(s.heel)<55)
    if(s.capsize&&!person)person=swimmer(scene)
    person?.(swimPose(s,boat,(x,z)=>surfaceY(x-cx,z-cz)??wave(x,z,s.time,s.chop)),crew)
    if(visit&&!visitors)visitors=bowVisitors(scene)
    visitors?.(s,visit,cx,cz,surfaceY)
    if(beach.mesh.visible)beach.update(level)
    const margin=Math.min(1680-Math.abs(cx+4110),1950-Math.abs(cz-3776))
    const nearSamil=margin>0&&detailAt(-4000,3424).step===8?T.MathUtils.smoothstep(margin,0,480):0
    if(nearSamil&&!samil)samil=samilSurf(scene,land)
    samil?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearSamil)
    const coves=T.MathUtils.smoothstep(2420-Math.hypot(cx+5370,cz-4820),0,660)
    const vaoRange=Math.min(1390-Math.abs(cx+5328),1240-Math.abs(cz-5060))
    const nearVao=vaoRange>0&&detailAt(-5360,5056).step===8?T.MathUtils.smoothstep(vaoRange,0,460):0
    if(nearVao&&!vao)vao=samilSurf(scene,land,vaoBeach)
    vao?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearVao)
    const nearCoruxo=nearVao*T.MathUtils.smoothstep(1200-Math.hypot(cx+4852,cz-4880),0,360)
    if(nearCoruxo&&!coruxo)coruxo=samilSurf(scene,land,coruxoBeach)
    coruxo?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearCoruxo)
    shore.animate(s.x,s.z,s.time,cx,cz,surfaceY,level)
    if(!surf&&Math.hypot(cx+15380,cz-3290)<2850)surf=breakers(scene,land,tide.exposure)
    surf?.(s.time,cx,cz,surfaceY,level)
    const buoyY=showBuoy?surfaceY(buoy.x-cx,buoy.z-cz):undefined
    marker.visible=buoyY!==undefined
    if(buoyY!==undefined)marker.position.set(buoy.x,buoyY,buoy.z)
    // Increase depth precision for the island ridges at 8–16 km. Leave
    // the close clipping plane inside the cockpit only in first person.
    const near=s.capsize ? .12 :portrait?.06:rigView?.035:magnified?2:onboard?(active==='j80'?.16:.07):closeUp?.28:1.4
    const zoom=magnified?3:inspect?.79:railView?.85:1
    if(camera.near!==near||camera.zoom!==zoom){
      camera.near=near
      camera.zoom=zoom
      camera.updateProjectionMatrix()
    }
    const view=h+orbit
    const distance=chaseDistance(active)
    // Looking over the bow keeps the stem visible on a portrait phone,
    // including after changing sides. Binoculars share this azimuth.
    if(hiker)dinghyOffset=Math.atan2(hiker.frames[1].p[0],3.18)
    const offset=viewOffset(active,onboard)
    let angle=view-offset
    boat.visible=!magnified
    camera.up.set(0,1,0)
    if(s.capsize){
      const side=s.capsize.side,angle=h+side*1.98+orbit
      const distance=Math.max(5.7,6.15/camera.aspect)
      const elevation=T.MathUtils.clamp(.45+pitch,.16,1.25)
      const radius=distance*Math.cos(elevation)
      camera.position.set(s.x-radius*Math.sin(angle),level+distance*Math.sin(elevation),s.z+radius*Math.cos(angle))
      camera.lookAt(s.x,level-.28,s.z)
    }else if(inspect){
      if(cat){
        camera.position.set(0,1.57,3.52)
        focus.set(0,barY,2.036)
      }else if(cruiser){
        camera.position.set(.99,2.06,4.88)
        focus.set(.99,1.7,3.82)
      }else if(dinghy){
        camera.position.set(.1,1.42,2.86)
        focus.set(0,.22,1.34)
      }else{
        camera.position.set(.19,2.42,3.27)
        focus.set(0,1.02,1.98)
      }
      camera.position.applyQuaternion(boat.quaternion).add(boat.position)
      focus.applyQuaternion(boat.quaternion).add(boat.position)
      camera.up.applyQuaternion(boat.quaternion)
      camera.lookAt(focus)
    }else if(magnified){
      // Centre the binoculars on the existing azimuth. Give the observer
      // a clear view from near the helm, without drawing the boat in the lens.
      camera.position.set(s.x-seat*dx-side*dz,eyeY+boat.position.y,s.z-seat*dz+side*dx)
      if(target){
        const line=sightline(camera.position,target)
        angle=line.bearing*rad
        orbit=angle+offset-h
        pitch=T.MathUtils.clamp(line.pitch,-.83,1.46)
      }
      camera.lookAt(camera.position.x+Math.sin(angle)*100,
        camera.position.y,camera.position.z-Math.cos(angle)*100)
    }else if(portrait&&face){
      // Follow the helmsman through changes of tack. In this view the
      // camera orbits the torso, with the horizon tied to the hull.
      const yaw=orbit+Math.atan2(face.z[0],face.z[2])
      const elevation=T.MathUtils.clamp(.19+pitch,-.04,1.24)
      const reach=(dinghy?1.28:1.48)*Math.cos(elevation)
      focus.set(...face.p)
      focus.y-=.14
      camera.position.set(-reach*Math.sin(yaw),reach*Math.tan(elevation),-reach*Math.cos(yaw)).add(focus)
      camera.position.applyQuaternion(boat.quaternion).add(boat.position)
      focus.applyQuaternion(boat.quaternion).add(boat.position)
      camera.up.applyQuaternion(boat.quaternion)
      camera.lookAt(focus)
    }else if(rigView){
      // Local orbit about the working winch or ratchet. The pivot follows
      // roll, pitch and yaw even while the boat is moving.
      if(cat)focus.set(...traveller(s.boom))
      else if(cruiser)focus.set(1.345,1.88,2.97)
      else if(dinghy)focus.set(0,.198,.29)
      else focus.set(.766,.92,.243)
      const elevation=T.MathUtils.clamp(.64+pitch,.31,1.39)
      const radius=(cat?.50:dinghy?.465:.595)*Math.max(1,1.08/camera.zoom)
      const reach=radius*Math.cos(elevation)
      camera.position.set(-reach*Math.sin(orbit),radius*Math.sin(elevation),reach*Math.cos(orbit)).add(focus)
      camera.position.applyQuaternion(boat.quaternion).add(boat.position)
      focus.applyQuaternion(boat.quaternion).add(boat.position)
      camera.up.applyQuaternion(boat.quaternion)
      camera.lookAt(focus)
    }else if(closeUp){
      // Orbit the real hull without changing heading, time, heel or helm.
      // A vertical drag raises the camera, never below the water.
      angle=view
      const radius=Math.max(cat?9.55:cruiser?7.52:dinghy?7.35:6.85,4.65/(camera.aspect*Math.tan(camera.fov*rad/2)))*scale
      const elevation=T.MathUtils.clamp(.25+pitch,.015,1.32)
      const reach=radius*Math.cos(elevation),y=boat.position.y+(cat?.99:dinghy?.64:cruiser?1.91:1.22)
      camera.position.set(s.x-reach*Math.sin(angle),y+radius*Math.sin(elevation),s.z+reach*Math.cos(angle))
      camera.lookAt(s.x,y,s.z)
    }else if(railView){
      // Standing watch on the starboard side deck. The horizon stays
      // level and the player can still look around or handle the tiller.
      const fore=dinghy?-.97:-.05
      const rail=dinghy?.65:cruiser?1.49:1.09
      camera.position.set(s.x+dx*fore-dz*rail,eyeY+boat.position.y,s.z+dz*fore+dx*rail)
      camera.lookAt(camera.position.x+Math.sin(view)*10,eyeY+level-.55,camera.position.z-Math.cos(view)*10)
    }else if(onboard&&seatHead){
      // Follow the sailor across the trampoline or under the ILCA boom.
      // Move the eyes with the hull, while stabilising the horizon.
      camera.position.set(...seatHead.p).addScaledVector(focus.set(...seatHead.y),.123)
        .addScaledVector(focus.set(...seatHead.z),-.095)
        .applyQuaternion(boat.quaternion).add(boat.position)
      eyeY=camera.position.y-boat.position.y
      const range=Math.hypot(8.53*scale,side)
      camera.lookAt(camera.position.x+Math.sin(angle)*range,
        camera.position.y-.37,camera.position.z-Math.cos(angle)*range)
    }else if(onboard){
      // Rotate the view around the helmsman's eyes, never around the boat.
      camera.position.set(s.x-seat*dx-side*dz,eyeY+boat.position.y,s.z-seat*dz+side*dx)
      camera.lookAt(camera.position.x+Math.sin(view)*8.53*scale-side*Math.cos(view),
        eyeY-.1+level+(boat.position.y-level)*.65,camera.position.z-Math.cos(view)*8.53*scale-side*Math.sin(view))
    }else{
      // Open on the whole fleet and both pins, then ease back to the
      // normal chase view. Onboard and binocular controls remain immediate.
      const wide=regatta?1-T.MathUtils.smoothstep(s.time,countdown-.5,countdown+6.5):0
      const back=Math.max(55,43/(camera.aspect*Math.tan(camera.fov*rad*.5)))
      const reach=T.MathUtils.lerp(distance,back,wide)
      const height=T.MathUtils.lerp(cat?4.14:cruiser?8.9:dinghy?3.95:6.8,back*.54,wide)
      camera.position.set(s.x-reach*Math.sin(angle),level+height,s.z+reach*Math.cos(angle))
      camera.lookAt(s.x+dx*wide*15,T.MathUtils.lerp(cat?3.79:cruiser?5.7:dinghy?2.25:4.05,2,wide)+level,s.z+dz*wide*15)
    }
    // Tilt about the local right axis without changing the compass bearing.
    if(!inspect&&!closeUp&&!s.capsize)camera.rotateX(pitch)
    // Use the final eye position, including swell, tide and camera offset.
    harbour.update(s.x,s.z,magnified,level,occlusion?ridge(camera.position):undefined)
    const nearSand=Math.abs(cx+14300)<3600&&Math.abs(cz-3500)<4500
    const range=Math.hypot(cx-rande.x,cz-rande.z)
    const shadow=range<2000?bridgeLight(sun,scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.23:1,level):undefined
    const blend=T.MathUtils.smoothstep(range,1550,2000)
    const mainLight=pixelCap>1?planeOf(mainsail,direct,finishRig.main):undefined
    const jibLight=pixelCap>1&&foresail?planeOf(foresail,direct,finishRig.jib):undefined
    if(pixelCap<=1){
      mainsail.material.emissiveIntensity=0
      if(foresail)foresail.material.emissiveIntensity=0
    }
    // Approximate reflected sky in linear colour. The sun also drives the PBR highlight.
    if(scene.fog instanceof T.FogExp2)optics.update(camera,s.x,s.z,level,scene.fog,pixelCap)
    const shadeMarket=cinematic?cine().shade:market
    shadeMarket(s.x,s.z,sun,direct,pixelCap>1)
    const whitecaps=pixelCap>1?T.MathUtils.smoothstep(s.chop,.62,1.16):0
    const threshold=.186+.06*Math.max(0,Math.min(2.1,s.chop)-1)
    for(let i=0;i<pos.count;i++){
      eye.fromBufferAttribute(pos,i).add(sea.position).sub(camera.position).normalize()
      normal.fromBufferAttribute(water.attributes.normal,i)
      const cosine=Math.min(1,Math.abs(eye.dot(normal)))
      const fresnel=.02+.98*(1-cosine)**5
      eye.reflect(normal)
      waterBase.copy(deep)
      if(nearSand){
        const mix=shore.tint(cx+pos.getX(i),cz+pos.getZ(i))
        if(mix)waterBase.lerp(cz+pos.getZ(i)<3500?rodas:martino,mix)
      }
      if(nearSamil&&samil){
        const amount=samil.tint(cx+pos.getX(i),cz+pos.getZ(i))
        if(amount)waterBase.lerp(beachWater,amount*nearSamil*.81)
      }
      if(nearVao&&vao){
        const amount=vao.tint(cx+pos.getX(i),cz+pos.getZ(i))
        if(amount)waterBase.lerp(beachWater,amount*nearVao*.84)
      }
      if(nearCoruxo&&coruxo){
        const amount=coruxo.tint(cx+pos.getX(i),cz+pos.getZ(i))
        if(amount)waterBase.lerp(beachWater,amount*nearCoruxo*.7)
      }
      if(coves){
        const u=cx+pos.getX(i),v=cz+pos.getZ(i)
        const amount=coveLight(u,v)
        const clear=amount*coves
        if(clear)waterBase.lerp(seaGlass,clear*.91)
      }
      color.copy(waterBase)
      let white=0
      if(coves)color.multiplyScalar(1-.51*coves*underSpan(cx+pos.getX(i),cz+pos.getZ(i)))
      const x=pos.getX(i)+cx-s.x,z=pos.getZ(i)+cz-s.z
      if(beach.mesh.visible){
        const wash=beach.wash(x+s.x,z+s.z)
        if(wash)color.lerp(beachWater,wash*.64)
      }
      if(whitecaps>0&&footprint[i]<1.6){
        // Backlit crests scatter green before the short white break.
        // Fade before the far grid could stretch it into a white polygon.
        const bend=crest(pos.array,i)
        if(bend>.08){
          const weight=whitecaps*(1-T.MathUtils.smoothstep(footprint[i],.74,1.6))
          const backlit=direct*Math.max(0,eye.dot(sun))**4
          color.lerp(thinWater,.24*weight*backlit*T.MathUtils.smoothstep(bend,.08,.21))
          const froth=T.MathUtils.smoothstep(bend,threshold,threshold+.14)
          white=weight*froth
        }
      }
      if(shadow){
        const shade=shadow(x+s.x,z+s.z,eye,fresnel)
        color.multiplyScalar(shade+(1-shade)*blend)
      }
      if(mainLight&&x*x+z*z<90*90){
        const wx=x+s.x,wz=z+s.z,wy=pos.getY(i)
        const shade=Math.max(mainLight(wx,wy,wz,sun),jibLight?.(wx,wy,wz,sun)??0)
        if(shade)color.multiplyScalar(1-.37*direct*shade)
        if(!cinematic&&boat.visible&&eye.y>0&&fresnel>.04){
          const cloth=Math.max(mainLight(wx,wy,wz,eye),jibLight?.(wx,wy,wz,eye)??0)
          if(cloth)color.lerp(reflectedCloth,.68*fresnel*cloth)
        }
      }
      if(Math.abs(x)<7&&Math.abs(z)<7){
        const side=z*dx-x*dz
        if(cat){
          const angle=boat.rotation.z
          const r=((x*dx+z*dz)/3.028)**2+((Math.abs(side)-Math.cos(angle))/.56)**2
          const gap=Math.max(0,boat.position.y-level+Math.sign(side)*Math.sin(angle))
          color.multiplyScalar(1-.62*Math.max(0,1-r)/(1+gap*5))
        }else{
          const r=((x*dx+z*dz)/(4.75*scale))**2+(side/(1.8*span))**2
          color.multiplyScalar(1-.75*Math.max(0,1-r))
        }
      }
      foam.setX(i,white)
      tint.setXYZ(i,color.r,color.g,color.b)
    }
    shadeTraffic(cx,cz)
    foam.needsUpdate=tint.needsUpdate=true
    bg.position.copy(camera.position)
    // Close views need finer texels on the deck and the faces.
    const reach=portrait||inspect||rigView||onboard?4.2:closeUp?8.5*scale:shadowReach*scale
    day.follow(boat,sun,reach,portrait||inspect||rigView||onboard?1.2:reach*.55,pixelCap>1&&direct>.5&&boat.visible)
    // Our own RAF (and QA's manual draws) may make multiple renders
    // between the renderer's animation ticks. Report only this view.
    renderer.info.reset()
    renderer.render(scene,camera)
    // Sample before Three's next animation tick can clear the counters.
    triangles=renderer.info.render.triangles
    calls=renderer.info.render.drawCalls
    return viewBearing(camera.matrixWorld.elements)
  }
  let triangles=0,calls=0
  const stats=()=>Math.round(triangles/1000)+'k triángulos · '+calls+' dibujos · '+renderer.info.memory.textures+' texturas'
  return {renderer,scene,draw,viewState,aim,tide,changeHullView,windInView:(from:number)=>windDial(from,camera.matrixWorld.elements),eyeHeight:()=>eyeY+boat.position.y,canvas,helmView,stats,stands:woods.count,change,detailAt,loaded,quality,land,photos,orient,ferry,nearby,obstacles:portObstacles,backend:'isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2'}
}
