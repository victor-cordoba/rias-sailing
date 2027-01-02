import {far,galicia} from './world.ts'
import {underSpan} from './coruxo-light.ts'
import {bar,barY,shaft,traveller} from './cat-rig.ts'
import {swimmer} from './swimmer.ts'
import {inWater} from './capsize.ts'
import {berthView} from './berth-view.ts'
import {anchorView} from './anchor-view.ts'
import {overboardView} from './overboard-view.ts'
import {rightingLine,swimPose} from './rescue-view.ts'
import type {Visit} from './arroaces'
import {bowVisitors} from './pod'
import {orcaPod} from './orcas'
import {castaways,type Adrift} from './castaways.ts'
import {prepareFinishes} from './j80-finish.ts'
import {prepareLettering} from './hull-names.ts'
import {prepareWeave} from './sailcloth.ts'
import {prepareSole} from './teak.ts'
import {rigLight} from './rig-light'
import {windDial,viewBearing} from './wind-dial'
import {breakers} from './breakers'
import {waterGrid} from './water-grid'
import {samilSurf} from './samil-surf'
import {salgueironWater} from './cangas-desagues.ts'
import {vaoBeach,coruxoBeach} from './beach-profile'
import {rodeira} from './rodeira'
import {waterOptics} from './water-optics'
import {marketLight} from './market-light'
import {coastLight} from './coast-light'
import {sightline,type Landmark} from './landmarks'
import {woodlands} from './woodland'
import {buildCies} from './cies'
import {atmosphere} from './atmosphere'
import {bolts,rain,squall,strike} from './storm.ts'
import {arrivals} from './arrivals.ts'
import {daylight,shadowReach} from './daylight.ts'
import {hoist,painted} from './hoist'
import {lump,makeWake} from './wake'
import {hullLap} from './hull-lap'
import {rideOf} from './seaway'
import {waveReport} from './ola-sonido.ts'
import {shipFinder} from './ship-finder'
import {makeGreenWater} from './green-water.ts'
import {playerCrew} from './race-crew.ts'
import {trafficShade} from './traffic-light'
import {buildFerry} from './ferry'
import {raceView} from './rivals.ts'
import {ghostBoat} from './ghost.ts'
import type {GhostPose} from './logbook.ts'
import {countdown,type Regatta} from './regatta.ts'
import {boatLocker,placeHull,type Cloth} from './player-boat'
import {fleet,wheelDelta,type BoatId} from './fleet'
import {lens,pinchRatio} from './lens'
import {randeGaze} from './bajo-rande.ts'
import {randeLighting} from './bajo-rande-luz.ts'
import {bridgeLight} from './bridge-light'
import {nightLights,townLamps} from './night-lights.ts'
import {nightfall,skyShare,sunShare,sunward} from './daylight.ts'
import {nearbyObstacles,rande} from './navigation'
import {buildRande} from './rande'
import {randeResaca} from './rande-resaca.ts'
import {buildPort,portObstacles} from './port'
import {breeze,clock} from './paseo.ts'
import {loadTerrain,splashZone} from './terrain'
import {sailColumns} from './cloth-shape'
import {sailLight} from './sail-light'
import {seaSurface} from './sea-surface.ts'
import {belowWater} from './submarina.ts'
import {portNear} from './submarina-luz.ts'
import {seaOrder} from './dry-well.ts'
import {followSeabed,prepareSeabed} from './seabed.ts'
import {dredge} from './shoals.ts'
import {jolt} from './stranding.ts'
import {sandCloud} from './sand-cloud.ts'
import {buoy} from './mission'
import * as T from 'three/webgpu'
import {manualTide} from './tide'
import {rad,type State,type Input} from './sim'
import {stamped} from './assets.ts'
import {photosFor} from './photo-pack.ts'
import {frameBow,helmMount,wheelEyes,shoulder,steadyEye,wideField,winchMount,winchField} from './cameras.ts'
import {dinghyPortrait} from './retrato-amura.ts'
import type {CinemaLens} from './cinema-lens.ts'
import {guardRenderer,wantsWebGL} from './draw-guard.ts'
import {buildSkipper,mate,type SkipperId} from './skipper.ts'
import {winchZ} from './sheet-route.ts'
import type {launchView} from './launch-view.ts'
import {launchChase,shiftAft} from './launch.ts'

export async function makeScene(){
  T.DefaultLoadingManager.setURLModifier(url=>stamped(url))
  const renderer = new T.WebGPURenderer({antialias:true,forceWebGL:wantsWebGL()})
  await renderer.init()
  photosFor(renderer)
  hoist(3)
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(51,1,.16,58000), scene=new T.Scene()
  let pixelCap=1.5,share=1,extra=0,revision=0,field=51
  // Late textures count too: trees, rock and cloth finish after the first frame.
  T.DefaultLoadingManager.onProgress=()=>{revision++}
  guardRenderer(renderer,()=>{revision++})
  // The share trims the resolution alone. Materials follow the quality.
  function quality(cap:number,part=1){pixelCap=cap;share=part;resize()}
  /** Half a pixel more for the screens that stop the game to look at the sky
      or at an instrument: nothing moves there and the points are tiny. */
  function finer(on:boolean){
    const more=on?.5:0
    if(more===extra)return
    extra=more
    resize()
  }
  let lensGate:CinemaLens|undefined
  function viewfinder(next?:CinemaLens){
    if(next&&!lensGate)next.match(camera)
    lensGate=next
    resize()
  }
  function resize(){
    revision++
    const area=lensGate?.viewport(innerWidth,innerHeight)
    const width=area?.width??innerWidth,height=area?.height??innerHeight
    const dpi=lensGate?.printing?1:share*Math.min(devicePixelRatio,(pixelCap>2?1.5:pixelCap)+extra)
    renderer.setDrawingBufferSize(width,height,dpi)
    camera.aspect=width/height
    // Leave the starting mark and the rig in frame on portrait screens.
    // A fixed vertical FOV alone gives only 25° horizontally at 390 × 844.
    field=Math.max(51,2*Math.atan(Math.tan(20*rad)/camera.aspect)/rad)
    camera.fov=field
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  const weather=atmosphere(scene),{sun,key,bg,sky,change:setLight,light:sunlight,dome,connect}=weather
  const rainfall=rain(scene),sparks=bolts(scene)
  const day=daylight(renderer,scene,sunlight,dome)
  connect(day.relight)
  function change(name:string){setLight(name);revision++}
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:number,x=0,y=0,z=0){
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    o.position.set(x,y,z);parent.add(o);return o
  }
  let parts=0
  const [{height:land,peak,updateTerrain,detailAt,ridge,loaded,plates,photos}]=await Promise.all([loadTerrain(scene,sky),...[prepareSole(),prepareWeave(),prepareLettering(),prepareFinishes(),prepareSeabed()].map(part=>part.then(()=>{if(++parts===2)hoist(4)}))])
  hoist(5)
  await painted()
  const tide=manualTide(land),wave=tide.surface
  const woods=woodlands(scene,plates,land,detailAt)
  // Away from the Rías nothing of their shores is built.
  const shore=galicia?buildCies(scene,land):undefined
  let surf:ReturnType<typeof breakers>|undefined
  let samil:ReturnType<typeof samilSurf>|undefined,vao:typeof samil,coruxo:typeof samil
  const beach=galicia?rodeira(scene,land):undefined
  const drains=galicia?salgueironWater(scene,land):undefined
  const abroad=far?await import('./far-map.ts'):undefined
  const harbour=far&&abroad?abroad.buildFar(scene,far,land,sky,await abroad.worksOf(),portObstacles):buildPort(scene,land,sky)
  // Chosen by the eye that draws, also when a capture moves the camera last.
  let tideOfFleet=0
  scene.onBeforeRender=(_renderer,_scene,eye)=>{if(eye===camera)harbour.moored.update(camera,tideOfFleet)}
  const wetRock=splashZone(harbour.rock)
  const skyline=coastLight(land,harbour.skyline,peak)
  const lamps=townLamps(plates,harbour.skyline,land)
  const optics=waterOptics(plates,skyline,lamps)
  hoist(6)
  await painted()
  const bridge=galicia?buildRande(scene,portObstacles):undefined
  let roadCasting=false
  function castRoad(on:boolean){
    if(roadCasting===on)return
    roadCasting=on
    bridge?.structure.traverse(part=>{if(part instanceof T.Mesh)part.castShadow=on})
  }
  const fixedCount=portObstacles.length
  dredge(portObstacles)
  const meshSea=waterGrid(),resaca=bridge?randeResaca(meshSea):undefined
  const {water,pos,stride,footprint,cell,surfaceY,raiseWakes,lines}=meshSea,updateSea=tide.grid(lines)
  // The ferry's clock immediately updates the chart and collisions.
  // Commit visual poses and wash once, when this frame's grid is ready.
  // A near analytic wave can diverge from a coarse triangle at 100 m.
  let grid=false,waterX=0,waterZ=0,trafficTime=0,trafficChop=1
  const placeFerries=!galicia?()=>{}:buildFerry(scene,land,portObstacles,(x,z,time,chop)=>
    (grid?surfaceY(x-waterX,z-waterZ):undefined)??wave(x,z,time,chop),true)
  const nearby=nearbyObstacles(portObstacles,fixedCount)
  function ferry(time:number,visual=true,chop=1,free?:boolean,wind?:Input){
    trafficTime=time
    if(visual)trafficChop=chop
    placeFerries(time,false,chop,free,wind)
  }
  const surface=seaSurface(tide.exposure),ships=shipFinder(portObstacles.slice(fixedCount))
  const sea=new T.Mesh(water,surface.material())
  // Lids over cockpits and cabins keep it out of the boats.
  sea.renderOrder=seaOrder
  let dive:ReturnType<typeof belowWater>|undefined
  const waveLog=waveReport()
  let depthBelowWave:number|undefined
  sea.add(optics.target)
  scene.add(sea)
  // Shade of bridges and other vessels. Everything else is solved per pixel.
  const tint=new T.Float32BufferAttribute(new Float32Array(pos.count*3).fill(1),3)
  water.setAttribute('color',tint)
  const shadeTraffic=trafficShade(portObstacles.slice(fixedCount),stride,pos,tint,footprint,cell)
  // A separate material is necessary: a disabled uniform would still
  // schedule the reflector pass. Standard quality renders only once.
  const balanced=sea.material
  type Water={mat:T.MeshPhysicalNodeMaterial,shade:ReturnType<typeof marketLight>}
  const others:Partial<Record<'lean'|'cinematic',Water>>={}
  function otherSea(look:'lean'|'cinematic'){
    let made=others[look]
    if(!made){
      const mat=surface.material(look)
      green.seal(mat)
      made=others[look]={mat,shade:marketLight(mat,optics,look==='cinematic',green.reflection)}
    }
    return made
  }
  let stirred:ReturnType<typeof sandCloud>|undefined
  let visitors:ReturnType<typeof bowVisitors>|undefined,whales:ReturnType<typeof orcaPod>|undefined
  // Friends adrift in a tender: whoever calls `adrift` says where, or nowhere.
  let lost:Adrift|undefined,raft:ReturnType<typeof castaways>|undefined
  let party:Parameters<typeof castaways>[1]
  const adrift=(spot?:Adrift,crew?:typeof party)=>{lost=spot;party??=crew;return !raft||raft.ready()}
  const eye=new T.Vector3()
  const eyes=new URLSearchParams(location.search).get('ojos')
  const eyeHeight=eyes&&+eyes>=1.51&&+eyes<=1.76?+eyes:1.61
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
  const marker=new T.Group()
  scene.add(marker)
  mesh(marker,new T.CylinderGeometry(.54,.77,1.15,24),0xff4500,0,.35)
  mesh(marker,new T.CylinderGeometry(.56,.6,.21,24),0xfff4da,0,.72)
  mesh(marker,new T.CylinderGeometry(.065,.065,1.35),0x243748,0,1.55)
  mesh(marker,new T.SphereGeometry(.27),0xffb000,0,2.25)
  const night=nightLights(scene,lamps,land,portObstacles.slice(fixedCount))
  let inspect=false
  let targetWheel:import('./launch-pilot.ts').WheelTarget|undefined
  let tillerInput:(n:number)=>void=()=>{}
  const pointer=new T.Vector2(),ray=new T.Raycaster()
  const inverse=new T.Matrix4(),touch=new T.Vector3()
  const plane=new T.Plane(new T.Vector3(0,1,0),-1.02)
  const focus=new T.Vector3(),point=new T.Vector3(),steady=new T.Quaternion(),tilted=new T.Euler(),eyeSway=steadyEye()
  let active:BoatId='j80',pivot=2.93,eyeY=2.1
  let wheelSide=1,wheelAngle=0,wheelTurn=0,grab=0,catHelm=0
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
      const x=touch.x-.99*wheelSide,y=touch.y-1.70,radius=Math.hypot(x,y)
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
  let orbit=0,pitch=0,looking=false,drag:number|undefined,lastX=0,lastY=0
  let passing=false
  function lookUnderBridge(){passing=!calm}
  function orient(angle=0,elevation=0){passing=false;orbit=angle*rad;pitch=elevation*rad;drag=undefined}
  const seatOffset=(id:BoatId)=>id==='cat16'?.86:id==='ilca'?.44:id==='oceanis'?.99:.76
  const chaseDistance=(id:BoatId)=>Math.max(20,12/camera.aspect)*(id==='cat16'?.758:id==='ilca'?.6:id==='oceanis'?1.36:1)
  const viewOffset=(id:BoatId,onboard:boolean)=>onboard?0:Math.atan2(5,chaseDistance(id))
  function changeHullView(before:BoatId,after:BoatId,onboard:boolean){
    orbit+=viewOffset(after,onboard)-viewOffset(before,onboard)
  }
  const canvas=renderer.domElement
  let target:Landmark|undefined
  let lesson=false
  const spot=new T.Vector3()
  /** Screen pixels of a point of the boat, or nothing if out of view. */
  function onScreen(p:readonly [number,number,number]){
    spot.set(...p).applyMatrix4(boat.matrixWorld).project(camera)
    if(!boat.visible||spot.z>1||Math.abs(spot.x)>1||Math.abs(spot.y)>1)return
    const r=canvas.getBoundingClientRect()
    return {x:r.left+(spot.x+1)*r.width/2,y:r.top+(1-spot.y)*r.height/2}
  }
  /** Screen pixels of a point of the world, or nothing if out of view. */
  function seen(x:number,y:number,z:number){
    spot.set(x,y,z).project(camera)
    if(spot.z>1||Math.abs(spot.x)>1||Math.abs(spot.y)>1)return
    const r=canvas.getBoundingClientRect()
    return {x:r.left+(spot.x+1)*r.width/2,y:r.top+(1-spot.y)*r.height/2}
  }
  // The sky screen: the camera stands on the water, without the boat, and
  // looks at a fixed point of the sky. Azimuth, altitude and vertical field.
  let gaze:{azimuth:number,altitude:number,field:number}|undefined
  const ray3=new T.Vector3()
  const heavens={
    show(utc:number,lat?:number,lon?:number){weather.show(utc,lat,lon);revision++},
    hide(){weather.hide();revision++},
    clock(utc?:number){if(weather.clock(utc))revision++},
    /** The moment of the real night on show, or nothing for the full moon of the study. */
    dated:weather.dated,
    /** Looks at a point of the sky; without arguments gives the camera back. */
    look(azimuth?:number,altitude=20,wide=70){
      gaze=azimuth===undefined?undefined:{azimuth,altitude:Math.min(89,Math.max(-40,altitude)),field:Math.min(100,Math.max(8,wide))}
      revision++
    },
    /** Pixels of a direction of the sky, or nothing if out of view. */
    spot(v:{x:number,y:number,z:number}){
      ray3.set(v.x,v.y,v.z).multiplyScalar(1000).add(camera.position)
      return seen(ray3.x,ray3.y,ray3.z)
    },
    /** Direction of the sky under a pixel. */
    under(x:number,y:number){
      const r=canvas.getBoundingClientRect()
      ray3.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2,.5).unproject(camera).sub(camera.position).normalize()
      return {x:ray3.x,y:ray3.y,z:ray3.z}
    }
  }
  function aim(landmark?:Landmark){target=landmark;revision++}
  function viewState(){return [revision,arrivals.count,orbit,pitch,inspect,loaded(),tide.level,lens.power,power,tilt]}
  // Binoculars. One finger looks around, two fingers change the power.
  let glassOn=false,tilt=0,spread=0,power=lens.power,turned=0
  const fingers=new Map<number,{x:number,y:number}>()
  const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.addEventListener('wheel',e=>{
    if(!glassOn)return
    e.preventDefault()
    lens.scale(Math.exp(-e.deltaY*.0015))
  },{passive:false})
  canvas.onpointerdown=e=>{
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(drag!==undefined){
      if(glassOn&&fingers.size===2){spread=gap();canvas.setPointerCapture(e.pointerId)}
      return
    }
    // Off the tiller or the wheel, the same finger looks around.
    // In the tacking lesson the tiller is behind the eye.
    passing=false
    looking=!inspect||lesson||!touchHelm(e)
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
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(spread&&fingers.size===2){
      const now=gap()
      lens.scale(pinchRatio(spread,now))
      spread=now
      if(drag===e.pointerId){lastX=e.clientX;lastY=e.clientY}
      return
    }
    if(drag===e.pointerId){
      if(!looking){touchHelm(e);return}
      orbit+=(lastX-e.clientX)*.006/camera.zoom
      // Through the glass the finger drags the picture, up and down too.
      if(glassOn)tilt=T.MathUtils.clamp(tilt+(e.clientY-lastY)*.004/camera.zoom,-.3,.45)
      else pitch=T.MathUtils.clamp(pitch+(e.clientY-lastY)*.004/camera.zoom,-.83,1.46)
      lastY=e.clientY
      lastX=e.clientX
    }
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId)
    spread=0
    if(drag!==e.pointerId)return
    if(!looking)tillerInput(0)
    drag=undefined
  }
  const boat=new T.Group();scene.add(boat)
  let ground:ReturnType<typeof anchorView>|undefined
  let mooring:ReturnType<typeof berthView>|undefined
  let astern:ReturnType<typeof overboardView>|undefined
  let person:ReturnType<typeof swimmer>|undefined,second:ReturnType<typeof swimmer>|undefined
  let righting:ReturnType<typeof rightingLine>|undefined
  const green=makeGreenWater(boat)
  green.seal(balanced)
  const market=marketLight(balanced,optics,false,green.reflection)
  const wake=makeWake(scene,water,false,green.seal),lap=hullLap(scene,green.seal)
  const trimmer=playerCrew(boat)
  const setBoat=boatLocker(boat),finishRig=rigLight(),sailor=buildSkipper(boat)
  // The motor launch comes with its model, only when somebody takes it out.
  let launch:ReturnType<typeof launchView>|undefined,calling=false
  let shade:ReturnType<typeof ghostBoat>|undefined
  let regattaView:ReturnType<typeof raceView>|undefined
  function planeOf(cloth:Cloth,direct:number,shadow:typeof finishRig.main){
    const points=cloth.geometry.attributes.position
    cloth.updateWorldMatrix(true,false) // include both the boom and the heel
    const corner=(i:number)=>new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(cloth.matrixWorld)
    const a=corner(0),b=corner(points.count-sailColumns),c=corner(points.count-1)
    const panel=sailLight(a,b,c)
    shadow.update(panel,key,direct)
    return panel
  }
  // El inicio coloca la cámara por su cuenta mientras está en pantalla.
  let shoot:((camera:T.PerspectiveCamera,s:State,level:number)=>void)|undefined
  const film=(next?:typeof shoot)=>{shoot=next}
  function draw(s:State,helm:number,onboard:boolean,showBuoy:boolean|{x:number,z:number},load:number,magnified:boolean,occlusion=true,closeUp=false,rigView=false,visit?:Visit,railView=false,regatta?:Regatta,
    crew:SkipperId='nemo',portrait=false,wind?:Input,ghost?:GhostPose){
    updateTerrain(s.x,s.z,tide.level)
    followSeabed(s.x,s.z)
    woods.update()
    tide.setWind(s.chopFrom)
    const from=(wind?.from??s.chopFrom)*rad,air=Math.min(1,(wind?.wind??12)/14)
    breeze.value.set(-Math.sin(from)*air,Math.cos(from)*air)
    clock.value=s.time
    const level=tide.level
    wetRock(level)
    if(beach)beach.mesh.visible=detailAt(-3750,-2020).step===8
    const cinematic=pixelCap>2
    const other=cinematic?otherSea('cinematic'):pixelCap>1?undefined:otherSea('lean')
    sea.material=other?.mat??balanced
    bridge?.(s.time)
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    const fleetNear=ships(s,regatta?.rivals),own=fleetNear[0]
    surface.ships.update(fleetNear,cx,cz)
    updateSea(pos.array as Float32Array,s.time,s.chop,cx,cz)
    raiseWakes(cx,cz,surface.ships.height)
    const rise=resaca?.(cx,cz)
    pos.needsUpdate=true
    const local=rise?(x:number,z:number,t:number,chop:number)=>wave(x,z,t,chop)+rise(x,z):wave
    const {h,dx,dz,scale,span,free}=placeHull(boat,s,level,(x,z,time,chop)=>local(x,z,time,chop)+surface.ships.height(x,z,own))
    // The crew stays aboard in every view. Only the binoculars leave the boat out.
    const aboard=!inWater(s)&&!magnified
    const cat=s.boat==='cat16'
    catHelm=helm
    const {mainsail,foresail,tiller,group,face:catEye,hiker}=setBoat(s,helm,load,level,crew,aboard,!magnified&&!(cat&&inWater(s)),wind,local)
    const wheelView=inspect&&!s.launch&&!lensGate?.detached&&s.boat==='oceanis'&&aboard&&!s.deck
    const atWheel=wheelView&&crew!=='gaspar'&&eyes!=='atras'
    const captain=sailor.update(s,helm,tiller,aboard&&!cat&&!s.launch,crew,hiker,atWheel)
    if(s.launch&&!calling){
      calling=true
      import('./launch-view.ts').then(m=>{launch=m.launchView(boat,scene);revision++},()=>{calling=false})
    }
    group.visible=!s.launch
    const motor=launch?.(s,crew,aboard,level,(x,z)=>local(x,z,s.time,s.chop)+level,inspect&&!lensGate?.detached,
      weather.stormy?.5+.5*squall(s.time):0)
    const face=motor?.face??catEye??captain,pilot=motor?.pilot
    trimmer(s,!!regatta&&aboard&&!portrait,regatta)
    active=s.boat
    pivot=tiller.position.z
    const cruiser=active==='oceanis',dinghy=active==='ilca'
    const seat=cat?1.12:dinghy?.94:cruiser?4.24:3.645
    const side=seatOffset(active)
    eyeY=cat?1.32:dinghy?1.11:cruiser?2.54:2.1
    const direct=scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.15:1
    sunward.value.copy(key)
    sunShare.value=direct*skyShare.value
    const mapped=pixelCap>1&&direct>.5&&!magnified
    const cover=bridge?randeLighting(s.x,s.z,level,key):undefined
    const lightReach=cover?.reach??40
    castRoad(mapped&&lightReach>40)
    finishRig.attach(group,sky,s.boat,key,s.time,level,direct,mapped,cover?.ambient,cover?.beam)
    sea.position.set(cx,0,cz)
    const caps=pixelCap>1?T.MathUtils.smoothstep(s.chop,.62,1.3):0
    surface.update(cx,cz,s.rippleX,s.rippleZ,s.chopFrom,s.chop,s.time,sun,direct,level,caps)
    grid=true
    waterX=cx;waterZ=cz
    placeFerries(trafficTime,true,trafficChop,undefined,wind)
    if(regatta&&foresail){
      regattaView??=raceView(scene,regatta.rivals,mainsail.material.map,foresail.material.map,water)
      regattaView.root.visible=true
      regattaView.draw(regatta,cx,cz,(x,z)=>surfaceY(x,z)??wave(x+cx,z+cz,s.time,s.chop),level)
    }else if(regattaView)regattaView.root.visible=false
    if(ghost||shade){
      shade??=ghostBoat(scene)
      shade(ghost,ghost?Math.hypot(ghost.x-s.x,ghost.z-s.z):0,s.time,(x,z)=>surfaceY(x-cx,z-cz)??wave(x,z,s.time,s.chop))
    }
    wake(s.launch?shiftAft(s):s,cx,cz,surfaceY,level,boat)
    const ride=rideOf(boat)
    const riding=inspect&&aboard&&!s.launch&&!s.capsize&&!s.grounded&&!s.aground&&!lensGate?.detached
    waveLog.observe(s.time,riding?ride:undefined)
    if(s.launch)lap.clear()
    else lap.draw(s,cx,cz,surfaceY,level,boat,sea.material,ahead=>lump(ride,s.time-(.46*8*scale-ahead)/Math.max(1,s.speed),.28),ride?.sterns)
    green.update(s,cx,cz,surfaceY,!magnified&&!s.launch&&Math.abs(s.heel)<55)
    if(s.aground)stirred??=sandCloud(scene)
    stirred?.(s,cx,cz,(x,z)=>surfaceY(x,z)??wave(x+cx,z+cz,s.time,s.chop))
    if(s.berth&&!mooring)mooring=berthView(scene)
    mooring?.(s,boat,group,level)
    if(s.anchor&&!ground)ground=anchorView(scene)
    ground?.(s,boat,level)
    if(s.capsize&&!person)person=swimmer(scene)
    const swell=(x:number,z:number)=>surfaceY(x-cx,z-cz)??wave(x,z,s.time,s.chop)
    drains?.(cx,cz,s.time,swell,weather.stormy)
    if(s.overboard&&!astern)astern=overboardView(scene)
    astern?.(s,boat,crew,swell)
    const first=swimPose(s,boat,swell),partner=swimPose(s,boat,swell,true)
    person?.(first,crew)
    if(partner&&!second)second=swimmer(scene)
    second?.(partner,mate(crew))
    if(partner)righting??=rightingLine(scene)
    righting?.(s,boat,[first,partner])
    const orcas=visit?.kind==='orcas'?visit:undefined,bow=orcas?undefined:visit
    if(bow&&!visitors)visitors=bowVisitors(scene)
    visitors?.(s,bow,cx,cz,surfaceY)
    if(orcas&&!whales)whales=orcaPod(scene)
    whales?.(s,orcas,cx,cz,surfaceY)
    if(lost&&!raft)raft=castaways(scene,party)
    raft?.draw(lost,s.time,swell)
    if(beach?.mesh.visible)beach.update(level)
    const margin=Math.min(1680-Math.abs(cx+4110),1950-Math.abs(cz-3776))
    const nearSamil=galicia&&margin>0&&detailAt(-4000,3424).step===8?T.MathUtils.smoothstep(margin,0,480):0
    if(nearSamil&&!samil)samil=samilSurf(scene,land)
    samil?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearSamil)
    const coves=!galicia?0:T.MathUtils.smoothstep(2420-Math.hypot(cx+5370,cz-4820),0,660)
    const vaoRange=Math.min(1390-Math.abs(cx+5328),1240-Math.abs(cz-5060))
    const nearVao=galicia&&vaoRange>0&&detailAt(-5360,5056).step===8?T.MathUtils.smoothstep(vaoRange,0,460):0
    if(nearVao&&!vao)vao=samilSurf(scene,land,vaoBeach)
    vao?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearVao)
    const nearCoruxo=nearVao*T.MathUtils.smoothstep(1200-Math.hypot(cx+4852,cz-4880),0,360)
    if(nearCoruxo&&!coruxo)coruxo=samilSurf(scene,land,coruxoBeach)
    coruxo?.update(cx,cz,s.time,level,s.chopFrom,s.chop,surfaceY,nearCoruxo)
    shore?.animate(s.x,s.z,s.time,cx,cz,surfaceY,level)
    if(galicia&&!surf&&Math.hypot(cx+15380,cz-3290)<2850)surf=breakers(scene,land,tide.exposure)
    surf?.(s.time,cx,cz,surfaceY,level)
    const mark=showBuoy===true?buoy:showBuoy||undefined
    const buoyY=mark?surfaceY(mark.x-cx,mark.z-cz):undefined
    marker.visible=buoyY!==undefined
    if(mark&&buoyY!==undefined)marker.position.set(mark.x,buoyY,mark.z)
    // Increase depth precision for the island ridges at 8–16 km. Leave
    // the close clipping plane inside the cockpit only in first person.
    if(passing){
      const gaze=wheelView&&Math.abs(helm)<.01&&randeGaze(s)
      if(gaze){orbit=gaze.orbit;pitch=gaze.pitch}
      else passing=false
    }
    const wheel=atWheel&&captain
      ?wheelEyes(captain.p,camera.aspect,orbit,pitch,eyeHeight):undefined
    const near=pilot?.075:wheel?.near??(s.capsize ? .12 :portrait?.06:rigView?.035:magnified?2:onboard?(active==='j80'?.16:.07):closeUp?.28:1.4)
    // The ring turns in a blink instead of jumping from mark to mark.
    const tick=performance.now(),part=1-Math.exp(-Math.min(.1,(tick-turned)/1000)*14)
    turned=tick
    if(magnified&&!glassOn)tilt=0
    power=!magnified||!glassOn||Math.abs(lens.power/power-1)<.004?lens.power:power*(lens.power/power)**part
    glassOn=magnified
    const zoom=magnified?power:1,fov=pilot?pilot.field(camera.aspect):wheel?.fov??(inspect?(s.deck?winchField:wideField)(camera.aspect):railView?Math.max(66,field):field+(s.launch&&!magnified&&!closeUp?launchChase(s,camera.aspect).wide:0))
    if(camera.near!==near||camera.zoom!==zoom||camera.fov!==fov){
      camera.fov=fov
      camera.near=near
      camera.zoom=zoom
      camera.updateProjectionMatrix()
    }
    const view=h+orbit
    const distance=chaseDistance(active)
    // Looking over the bow keeps the stem visible on a portrait phone,
    // including after changing sides. Binoculars share this azimuth.
    const offset=viewOffset(active,onboard)
    let angle=view-offset
    boat.visible=!magnified
    camera.up.set(0,1,0)
    // The eye rocks less than the deck in a breeze. Its place stays aboard.
    const sway=eyeSway(ride,s.time,s.chop)
    steady.setFromEuler(tilted.set(boat.rotation.x+free*sway.pitch,boat.rotation.y+free*sway.yaw,boat.rotation.z+free*sway.roll,'YXZ'))
    if(s.capsize){
      const side=s.capsize.side,angle=h+side*1.98+orbit
      const distance=cat?Math.max(8.1,6.8/camera.aspect):Math.max(5.7,6.15/camera.aspect)
      const elevation=T.MathUtils.clamp(.45+pitch,.16,1.25)
      const radius=distance*Math.cos(elevation)
      camera.position.set(s.x-radius*Math.sin(angle),level+distance*Math.sin(elevation),s.z+radius*Math.cos(angle))
      camera.lookAt(s.x,level+(cat?.75:-.28),s.z)
    }else if(pilot){
      // On this boat the pad receives the touch over the actual wheel.
      // Everywhere else on the canvas the same drag turns the head.
      lesson=true
      pilot.place(camera,orbit,pitch)
    }else if(inspect){
      // A wide lens fixed to the hull, so the tiller stays under the finger
      // and the heel shows. The horizon, the sails and the way ahead all fit.
      lesson=!!s.deck
      const {eye,pitch:tilt}=wheel??(lesson?winchMount(camera.aspect):helmMount(active,s.boom))
      if(wheel){
        tilted.z*=calm?0:.50
        tilted.x*=calm?0:.78
        steady.setFromEuler(tilted)
      }
      if(drag===undefined||looking)wheelSide=eye[0]<0?-1:1
      const rise=T.MathUtils.clamp(tilt+pitch,-1.45,1.45)
      camera.position.set(...eye).applyQuaternion(boat.quaternion).add(boat.position)
      focus.set(Math.sin(orbit)*Math.cos(rise),Math.sin(rise),-Math.cos(orbit)*Math.cos(rise)).applyQuaternion(steady).add(camera.position)
      camera.up.applyQuaternion(steady)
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
        // The old 3× frame stays level. A closer view follows the mark up.
        tilt=T.MathUtils.clamp(line.pitch,-.3,.45)*T.MathUtils.smoothstep(camera.zoom,3,5)
      }
      camera.lookAt(camera.position.x+Math.sin(angle)*100,
        camera.position.y+Math.tan(tilt)*100,camera.position.z-Math.cos(angle)*100)
    }else if(portrait&&face){
      // Follow the helmsman through changes of tack. In this view the
      // camera orbits the torso, with the horizon tied to the hull.
      // Aboard the launch, from the side: ahead of the helm there is a console.
      const portraitView=dinghy&&hiker&&!s.launch?dinghyPortrait(orbit,face,hiker,s.boom):undefined
      const yaw=portraitView?.yaw??(orbit+Math.atan2(face.z[0],face.z[2])+(s.launch?1.2:0))
      const elevation=T.MathUtils.clamp((portraitView?.elevation??.19)+pitch,-.04,1.24)
      const reach=(dinghy?1.28:1.48)*Math.cos(elevation)
      focus.set(...face.p)
      focus.y-=.14
      focus.applyQuaternion(boat.quaternion).add(boat.position)
      camera.position.set(-reach*Math.sin(yaw),reach*Math.tan(elevation),-reach*Math.cos(yaw)).applyQuaternion(steady).add(focus)
      camera.up.applyQuaternion(steady)
      camera.lookAt(focus)
    }else if(rigView){
      // Local orbit about the working winch or ratchet. The pivot follows
      // roll, pitch and yaw even while the boat is moving.
      if(cat)focus.set(...traveller(s.boom))
      else if(cruiser)focus.set(1.345,1.88,2.97)
      else if(dinghy)focus.set(0,.35,.1)
      else focus.set(.766,.92,.243)
      const elevation=T.MathUtils.clamp(.64+pitch,.31,1.39)
      const radius=(cat?.50:dinghy?.465:.595)*Math.max(1,1.08/camera.zoom)
      // The J/80 winches stand further aft than that first estimate.
      if(active==='j80')focus.z=winchZ-.017
      const reach=radius*Math.cos(elevation)
      focus.applyQuaternion(boat.quaternion).add(boat.position)
      camera.position.set(-reach*Math.sin(orbit),radius*Math.sin(elevation),reach*Math.cos(orbit)).applyQuaternion(steady).add(focus)
      camera.up.applyQuaternion(steady)
      camera.lookAt(focus)
    }else if(closeUp){
      // Orbit the real hull without changing heading, time, heel or helm.
      // A vertical drag raises the camera, never below the water.
      angle=view
      const radius=Math.max(cat?9.55:cruiser?7.52:dinghy?7.35:6.85,4.65/(camera.aspect*Math.tan(camera.fov*rad/2)))*scale*(s.launch?1.34:1)
      const elevation=T.MathUtils.clamp(.25+pitch,.015,1.32)
      const reach=radius*Math.cos(elevation),y=boat.position.y+(cat?.99:dinghy?.64:cruiser?1.91:1.22)
      camera.position.set(s.x-reach*Math.sin(angle),y+radius*Math.sin(elevation),s.z+reach*Math.cos(angle))
      camera.lookAt(s.x,y,s.z)
    }else if(railView){
      // The horizon stays level. Drag to turn round towards the bow.
      frameBow({s,visit,camera,calm,boat,steady,level,dx,dz,orbit},focus,point,eye)
    }else if(onboard&&face){
      // Over the shoulder, following the sailor across the cockpit or out
      // on the wire. The horizon stays level.
      camera.position.set(...shoulder(face.p)).applyQuaternion(boat.quaternion).add(boat.position)
      camera.lookAt(camera.position.x+Math.sin(view)*10,camera.position.y-1.1,camera.position.z-Math.cos(view)*10)
    }else if(s.launch){
      const {reach,height,aim,lag}=launchChase(s,camera.aspect)
      angle=view-lag
      camera.position.set(s.x-reach*Math.sin(angle),level+height,s.z+reach*Math.cos(angle))
      camera.lookAt(s.x,level+aim,s.z)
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
    if(!calm)camera.position.y+=jolt(s.aground)
    // Tilt about the local right axis without changing the compass bearing.
    if(!inspect&&!closeUp&&!s.capsize)camera.rotateX(pitch)
    shoot?.(camera,s,level)
    if(gaze){
      const a=gaze.azimuth*rad,b=gaze.altitude*rad
      boat.visible=false
      camera.position.set(s.x,Math.max(level,wave(s.x,s.z,s.time,s.chop)+level)+3,s.z)
      camera.up.set(0,1,0)
      camera.lookAt(s.x+Math.sin(a)*Math.cos(b),camera.position.y+Math.sin(b),s.z-Math.cos(a)*Math.cos(b))
      camera.fov=gaze.field
      camera.near=1
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    lensGate?.place(camera,s,level)
    // Use the final eye position, including swell, tide and camera offset.
    harbour.update(s.x,s.z,magnified,level,occlusion?ridge(camera.position):undefined)
    tideOfFleet=level
    const range=Math.hypot(cx-rande.x,cz-rande.z)
    const shadow=galicia&&range<2000?bridgeLight(key,scene.fog instanceof T.FogExp2&&scene.fog.density>.0002?.23:1,level,pixelCap<=1):undefined
    const blend=T.MathUtils.smoothstep(range,1550,2000)
    const mainLight=pixelCap>1&&!s.launch?planeOf(mainsail,direct,finishRig.main):undefined
    const jibLight=pixelCap>1&&!s.launch&&foresail?planeOf(foresail,direct,finishRig.jib):undefined
    // Approximate reflected sky in linear colour. The sun also drives the PBR highlight.
    if(scene.fog instanceof T.FogExp2)optics.update(camera,s.x,s.z,level,scene.fog,pixelCap,s.chop)
    const shadeMarket=other?.shade??market
    shadeMarket(s.x,s.z,sun,direct,pixelCap>1)
    surface.shade.panel(0,mainLight)
    surface.shade.panel(1,jibLight)
    surface.shade.update(boat.position.x,boat.position.z,dx,dz,key,direct,boat.visible,cat?
      {length:3.028,beam:.56,twin:true,roll:boat.rotation.z,rise:boat.position.y-level}:
      {length:4.75*scale,beam:1.8*span,twin:false,roll:0,rise:0})
    tint.array.fill(1)
    if(shadow||coves)for(let i=0;i<pos.count;i++){
      const x=cx+pos.getX(i),z=cz+pos.getZ(i)
      let shade=1-.51*coves*(coves?underSpan(x,z):0)
      if(shadow&&pixelCap>1&&!cinematic){
        const dark=shadow(x,z)
        shade*=dark+(1-dark)*blend
      }else if(shadow){
        eye.fromBufferAttribute(pos,i).add(sea.position).sub(camera.position).normalize()
        const fresnel=.02+.98*(1-Math.min(1,Math.abs(eye.y)))**5
        eye.y=-eye.y
        const dark=shadow(x,z,eye,fresnel)
        shade*=dark+(1-dark)*blend
      }
      tint.setXYZ(i,shade,shade,shade)
    }
    shadeTraffic(cx,cz)
    resaca?.aerate(tint)
    tint.needsUpdate=true
    bg.position.copy(camera.position)
    const hit=weather.stormy?strike(s.time):undefined
    weather.flash(hit?.level??0,sparks.update(weather.stormy,camera,hit))
    rainfall.update(weather.stormy,camera,s.time,wind?.from??s.chopFrom,wind?.wind??12,squall(s.time),(x,z)=>wave(x,z,s.time,s.chop))
    night.update(nightfall.value>0,camera,s,boat,s.time,level,scene.fog instanceof T.FogExp2?scene.fog.density:0,buoyY===undefined?undefined:marker.position)
    // Close views need finer texels on the deck and the faces.
    const reach=portrait||inspect||rigView?4.2:closeUp||onboard?8.5*scale:shadowReach*scale
    day.follow(boat,key,reach,portrait||inspect||rigView?1.2:reach*.55,mapped&&boat.visible,lightReach)
    // Our own RAF (and QA's manual draws) may make multiple renders
    // between the renderer's animation ticks. Report only this view.
    renderer.info.reset()
    const atSea=(lensGate?.detached||shoot)?swell(camera.position.x,camera.position.z):undefined
    const dryNear=camera.near,gap=atSea===undefined?Infinity:camera.position.y-atSea
    if(gap<2){
      const near=portNear(dryNear,gap,camera.projectionMatrix.elements)
      if(near!==dryNear){camera.near=near;camera.updateProjectionMatrix()}
    }
    const emerge=atSea!==undefined&&gap<.10
      ?(dive??=belowWater(scene,sea,surface,sun))({camera,level,height:atSea,time:s.time,swell}):undefined
    // Sample before restoring the camera. In shoal water the eye may
    // have been raised to clear the charted bottom.
    depthBelowWave=atSea===undefined?undefined:atSea-camera.position.y
    const ev=renderer.toneMappingExposure
    if(lensGate)renderer.toneMappingExposure=ev*lensGate.gain
    try{renderer.render(scene,camera)}finally{
      if(lensGate)renderer.toneMappingExposure=ev
      emerge?.()
      if(camera.near!==dryNear){camera.near=dryNear;camera.updateProjectionMatrix()}
    }
    targetWheel=pilot?.target(camera)
    // Sample before Three's next animation tick can clear the counters.
    triangles=renderer.info.render.triangles
    calls=renderer.info.render.drawCalls
    return viewBearing(camera.matrixWorld.elements)
  }
  let triangles=0,calls=0
  const stats=()=>Math.round(triangles/1000)+'k triángulos · '+calls+' dibujos · '+renderer.info.memory.textures+' texturas'
  // Audio tracks the final eye, including a glance, roll and tide. Avoid
  // allocating a fresh listener and copying coordinates on every frame.
  const orientation=[0,0,0,1]
  const listener={get x(){return camera.position.x},get y(){return camera.position.y},
    get rotation(){return camera.quaternion.toArray(orientation)},
    get z(){return camera.position.z},get waterLevel(){return tide.level},
    get depthBelowWave(){return depthBelowWave}}
  return {renderer,scene,pilotControl:()=>targetWheel,listener,waveContact:waveLog.read,lookUnderBridge,viewfinder,seaGrid:{water,surfaceY},draw,onScreen,seen,heavens,film,viewState,aim,tide,changeHullView,windInView:(from:number)=>windDial(from,camera.matrixWorld.elements),eyeHeight:()=>eyeY+boat.position.y,canvas,helmView,stats,stands:woods.count,change,detailAt,loaded,quality,finer,land,photos,orient,ferry,nearby,mist:weather.bank,obstacles:portObstacles,backend:'isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2',adrift}
}
