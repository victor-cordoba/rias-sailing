import type {Shot} from './express-story.ts'
import type {Mouth,Tone} from './speech.ts'
import {pilotSign} from './express-sign.ts'
import {helm,stand,standPose,type PilotId} from './express-crew.ts'
import {deckhand} from './express-watch.ts'
import {bale} from './express-bale.ts'
import {lampBloom,moonRay,nightMoon,nightStudio} from './express-sky.ts'
import {aside,rescueSequence} from './express-rescue.ts'
import {cargoMotion} from './express-haul.ts'
import * as T from 'three/webgpu'
import {atan,positionLocal,sin,smoothstep,uniform} from 'three/tsl'
import {nightSea,nightWater,planing,spray,exhaust} from './express-sea.ts'
import {expressDriver} from './express-driver.ts'
import {expressCraft,landingParty,deckCrane,patrolLaunch,launchDecks,runabout,afloat,berths} from './express-craft.ts'
import {landingBeach} from './express-beach.ts'
import {courseMarks} from './express-marks.ts'
import {expressRia} from './express-ria.ts'
import {followX,freeSide,staged,cargoLamps,freighterHull,goal,fetchLand,pierX,visibleCutter,cutter,flight,type Run} from './express.ts'

// Completely separate scene and camera. Reuse the existing WebGPU/WebGL2 device.
// Screens taller than wide step back to fit the boat.
const tallness=(aspect:number)=>Math.max(0,1/aspect-1)
// The selector turns all the way round the boat, so it waits in open
// water with the freighter behind it, a full orbit clear of her side.
export const orbit=(jet:boolean,aspect:number)=>(jet?.52:1)*(11.74+tallness(aspect)*9)
export const berth=(jet:boolean,aspect:number)=>freeSide+orbit(jet,aspect)+3
export function expressView(renderer:T.WebGPURenderer,rocks?:T.BufferGeometry[]){
  const sea=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.12,3200)
  const channel=expressRia(sea,rocks)
  sea.background=new T.Color(0x091732)
  sea.fog=new T.FogExp2(0x101c2b,.00235)
  // The moon is the only sun of the night. It throws the shadow of the
  // skipper, the engines and the bales across the deck.
  const key=new T.DirectionalLight(0xb9d3f2,2.5),overhead=new T.Vector3(-.42,.74,-.52).normalize()
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.0006;key.shadow.normalBias=.03
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:44})
  sea.add(key,key.target,new T.HemisphereLight(0x8fa8cc,0x1a222b,.5))
  const ball=new T.SphereGeometry(.5,16,10),box=new T.BoxGeometry()
  const ink=0x162239,red=0xff4521,ice=0xd9fffc,gold=0xffb626
  const paint=new Map<number,T.MeshPhongMaterial>()
  function part(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=box){
    if(!paint.has(c))paint.set(c,new T.MeshPhongMaterial({color:c,shininess:65}))
    const a=new T.Mesh(geo,paint.get(c)!)
    a.position.set(x,y,z)
    a.scale.set(w,h,d)
    p.add(a)
    return a
  }
  const moon=nightMoon(),halo=lampBloom()
  const amberMist=new T.SpriteMaterial({map:halo,color:0xffbc69,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending})
  const police=amberMist.clone()
  police.color.set(0x269bff)
  sea.add(moon)
  const water=nightSea(sea),wake=spray(sea)
  const studio=nightStudio(renderer,water.vault)
  sea.environment=studio.texture
  sea.environmentIntensity=1.5
  // Film response. The free sailing scene gets its own back on exit.
  const {toneMapping,toneMappingExposure}=renderer,{enabled:shadows,type:shadowType}=renderer.shadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.5
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const amber=0xffad42,blue=0x429aff,flare=0xff5324
  function lamp(c:number){
    const mat=paint.get(c)!
    mat.emissive.set(c)
    mat.emissiveIntensity=1.4
  }
  const ship=new T.Group(),cars=new T.Group()
  sea.add(ship,cars)
  const beach=landingBeach(sea,rocks)
  landingParty(cars)
  for(const k of [-1,1]){
    for(const l of [-1,1])part(cars,amber,k*4+l*.565,.86,2.2,.2,.2,.05,ball)
  }
  const marks=courseMarks(sea)
  const hats:T.Group[]=[],shades:T.Group[]=[]
  const faces:T.Group[]=[],drawn:T.Object3D[][]=[]
  const hulls=[false,true].map(jet=>{
    const g=new T.Group(),light=0xfff7ba
    ship.add(g)
    if(jet)g.scale.set(.53,.56,.45)
    else g.scale.set(1.42,1.1,1.23)
    function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
      return part(g,c,x,y,z,w,h,d,ball)
    }
    expressCraft(g,jet)
    const {coat,face,hat,visor}=expressDriver(g,jet)
    drawn.push([coat,face])
    faces.push(face);hats.push(hat);shades.push(visor)
    for(const k of [-1,1]){
      oval(light,k*(jet?.78:.64),jet?1.38:1.09,jet?-3.35:-3.96,.42,.13,.48).rotation.y=-k*.36
      oval(k<0?red:0x20ffa7,k*1.32,1.18,-.65,.195,.12,.31)
    }
    if(jet){
      oval(flare,0,.91,3.9,.92,.14,.22)
      oval(0x243646,0,1.99,-1.92,1.76,.55,1).rotation.x=-.46
    }else{
      for(let i=0;i<6;i++)part(g,flare,(i-2.5)*.522,1.319,4.938,.228,.042,.027)
    }
    lamp(light)
    return g
  })
  // The modelled hulls ride in metres beside the drawn ones.
  const real=[false,true].map(jet=>runabout(ship,jet))
  const pack=bale()
  const cargo=Array.from({length:6},()=>pack.clone())
  const lost=pack.clone(),beaconMist=amberMist.clone(),marker=new T.Sprite(beaconMist)
  beaconMist.color.set(0x59ffb4)
  sea.add(...cargo,lost,marker)
  for(const o of [ship,...cargo])o.traverse(m=>{m.castShadow=m.receiveShadow=true})
  const shock=part(ship,ice,0,0,2,1,1,1,new T.RingGeometry(.55,1.25,64,1))
  // Condensation around the hull for an instant, not a solid ring.
  const vapour=new T.MeshBasicNodeMaterial({color:0xbfd6e6,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  const damp=uniform(0),bearing=atan(positionLocal.y,positionLocal.x),rim=positionLocal.xy.length().sub(.95).mul(4.6)
  const torn=sin(bearing.mul(7)).mul(.28).add(sin(bearing.mul(17).add(1.3)).mul(.22)).add(.55)
  vapour.opacityNode=rim.mul(rim).negate().exp().mul(torn).mul(damp).mul(smoothstep(.55,.72,positionLocal.xy.length())).mul(smoothstep(1.1,1.25,positionLocal.xy.length()).oneMinus())
  shock.material=vapour as unknown as T.MeshPhongMaterial
  const freighter=new T.Group()
  sea.add(freighter)
  freighter.position.set(freighterHull.x,0,-freighterHull.distance)
  deckCrane(freighter)
  for(const z of cargoLamps){
    part(freighter,amber,11.6,4.2,z,.21,.3,.9)
    const haze=new T.Sprite(amberMist)
    haze.position.set(11.85,4.22,z)
    haze.scale.set(6.4,4.3,1)
    freighter.add(haze)
  }
  part(freighter,flare,0,21.74,23,.24,.26,.24,ball)
  const trolley=part(sea,0xffbd39,0,16,2,.84,.63,.86)
  const hoist=part(sea,ink,0,12,2,.081,7,.081)
  const pulley=part(sea,0xd09434,0,9,2,.339,.417,.296)
  part(pulley,ink,0,0,0,1.011,.23,1.055)
  const bridle=[-1,1].map(()=>part(sea,gold,0,9,2,.046,1,.046))
  // Nico and Wílmer. The two men on the beach wait in caps and vests.
  const mates=[deckhand(freighter,11,4.78,4,gold,true),deckhand(freighter,11,4.78,6,red,true)]
  const reception=[deckhand(cars,-2,.05,2,blue,false),deckhand(cars,2,.05,2,gold,false)]
  // Modelled people. The skipper rides in metres on the unscaled hull.
  const skipper=helm(ship,drawn)
  const hands=[...mates,...reception].map((g,i)=>
    i<2?stand(g,i?'wilmer':'nico',[...g.children]):stand(g,'gabi-equipo',[...g.children],i<3?0x3f5f7c:0x7c6a45))
  const boats=[0,1].map(i=>{
    const p=new T.Group()
    sea.add(p)
    patrolLaunch(p,!!i)
    const {side,bow,wake}=launchDecks[i],[,deckY,deckZ]=launchDecks[i].mount,[,archY,archZ]=launchDecks[i].arch
    const mount=new T.Group()
    mount.position.set(0,deckY,deckZ);p.add(mount)
    part(mount,ink,0,.12,0,.81,.49,.76)
    part(mount,ink,0,.21,-.89,.167,.168,1.69)
    const deck=part(mount,amber,0,.21,-2.11,.58,.57,1,ball)
    const beacon=part(p,blue,0,archY+.08,archZ,.9,.24,.36)
    const strobe=part(p,blue,0,archY+.14,archZ,.6,.6,.45,ball)
    for(const k of [-1,1]){
      part(p,blue,k*side[0],archY+side[1],archZ,.24,.22,.4)
      part(p,ice,k*bow[0],bow[1],bow[2],.19,.2,.21,ball)
      part(p,0x89dfea,k*wake[0],.07,wake[1],1,.19,7,ball).rotation.y=k*.16
    }
    const haze=new T.Sprite(police)
    haze.position.set(0,archY+.4,archZ)
    haze.scale.set(14,10,1)
    p.add(haze)
    return {p,beacon,deck,strobe,mount,haze}
  })
  const tracers=Array.from({length:3},()=>part(sea,amber,0,0,0,.14,.14,1.8,ball))
  const burst=Array.from({length:16},()=>part(sea,ice,0,0,0,1,1,1,ball))
  const rescue=rescueSequence(sea,wake.map)
  const plume=exhaust(sea)
  for(const color of [blue,flare,amber])lamp(color)
  const gun=new T.PointLight(0xff7c32,0,24)
  const fill=new T.PointLight(0xffc184,44,24)
  sea.add(gun,fill)
  const aim=new T.Vector3()
  sea.add(cam)
  const sign=pilotSign(cam,ship)
  let primed=false,built=false
  function draw(state:Run,garage={angle:.76,swap:1,near:0,shift:{x:0,y:0},room:{width:innerWidth,height:innerHeight,drop:0},since:9},pilot:PilotId='sito',shot:Shot='deck',take=0){
    const s=aside(state.phase==='select'?{...state,x:berth(state.jet,innerWidth/innerHeight)}:state)
    const {x,time:t,jet,finish:f,steer}=s,z=-s.distance,v=Math.min(1,s.speed/100)
    const a=innerWidth/innerHeight,b=jet?.52:1
    const preview=s.phase==='select',loading=s.phase==='loading',u=s.loadTime,close=loading&&shot==='patron'
    const look=Math.min(1,Math.max(0,(u-.35)*1.8))
    for(const cap of hats){
      cap.position.y=look*1.5
      cap.rotation.z=look*4;cap.visible=look<1
    }
    for(const visor of shades){visor.visible=look>.48;visor.position.y=.26+.31*(1-look)}
    for(const face of faces)face.rotation.y=loading?-.25+.07*Math.sin(u*4):-.22*steer
    freighter.visible=s.distance<520
    const talker=!loading?undefined:shot==='nico'?mates[0]:shot==='wilmer'?mates[1]:undefined
    if(talker)fill.position.set(2.4,1.9,shot==='nico'?-.9:.9).add(talker.getWorldPosition(aim))
    else fill.position.set(x+2,5,z+(close?-3:3))
    fill.intensity=talker?13:close?27:loading?62:29
    mates.forEach((m,i)=>m.rotation.x=.06+.053*Math.sin(i+u*4))
    reception.forEach((m,i)=>m.rotation.y=(i?-.64:.64)+.22*Math.sin(f*5+i))
    const active=s.lock!==null&&s.phase==='run'
    boats.forEach(({p,beacon,deck,strobe,mount,haze},i)=>{
      const index=visibleCutter(s,i)
      p.visible=s.phase==='run'&&index>=0
      if(!p.visible)return
      const boat=cutter(index,s.distance)
      p.position.set(boat.x,nightWater(boat.x,-boat.distance,t+u),-boat.distance)
      const aim=active&&s.patrol===index
      mount.rotation.y=Math.atan2(boat.x-(aim?s.aimX:x),(aim?s.aimD:s.distance)-boat.distance)-boat.yaw
      p.rotation.set(.04,boat.yaw,.05*Math.sin(t*3))
      if(s.spy===index){
        // Tonnes of water on the foredeck: she buries the bow, rolls and
        // slews round while the electrics give up.
        const hit=T.MathUtils.smoothstep(s.rescue,3.1,3.5),after=Math.max(0,s.rescue-3.1)
        p.rotation.x-=.17*hit*Math.exp(-after*1.3)*Math.cos(after*5)
        p.rotation.z+=.33*hit*Math.exp(-after*.9)*Math.sin(after*4.6)
        p.rotation.y+=.5*T.MathUtils.smoothstep(s.rescue,3.1,4.6)
        p.position.y-=.5*hit*Math.exp(-after*1.7)
      }
      const drowned=s.spy===index&&s.rescue>3.32&&(s.rescue>3.75||s.rescue*13%1<.6)
      beacon.visible=(t*7%1)<.64&&!drowned
      strobe.visible=(t*7%1)>=.64&&!drowned
      haze.visible=strobe.visible
      deck.visible=index===s.patrol&&active&&s.shot<.12
    })
    gun.intensity=0
    tracers.forEach((a,i)=>{
      const q=(s.shot-i*.03)/flight
      a.visible=active&&q>=0&&q<=1
      if(!a.visible)return
      const px=s.launchX+(s.aimX-s.launchX)*q
      const pz=-s.launchD-(s.aimD-s.launchD)*q
      a.position.set(px,2.5-1.62*q+1.3*q*(1-q),pz)
      a.rotation.y=Math.atan2(s.aimX-s.launchX,s.launchD-s.aimD)
      if(!i&&q<.24){gun.position.set(s.launchX,3,-s.launchD);gun.intensity=320}
    })
    burst.forEach((p,i)=>{
      p.visible=s.burst>0
      if(!p.visible)return
      const q=1-s.burst/.55,a=i*2.4
      const px=s.hit?x:s.splashX,pz=s.hit?z+1:s.splashD*-1
      p.material=paint.get(s.hit?(i%2?flare:amber):ice)!
      p.position.set(px+q*6*Math.cos(a),.6+Math.sin(q*Math.PI)*(1+i%5),pz+q*5*Math.sin(a))
      p.scale.set(.34,1.5,.35).multiplyScalar(1-q)
      if(s.hit&&q<.48){gun.position.set(x,3,z+2);gun.intensity=390*(1-q)}
    })
    plume.draw(s)
    const clock=t+u+s.wait+s.finish
    const hull=planing(s,clock)
    ship.position.set(x,hull.y,z)
    ship.rotation.set(hull.pitch,hull.yaw,hull.yaw+s.rattle*Math.sin(t*42)*.38,'YXZ')
    ship.updateMatrix()
    key.target.position.set(x,1,z)
    key.position.copy(key.target.position).addScaledVector(overhead,20)
    hulls.forEach((g,i)=>{
      g.visible=jet===!!i&&!afloat[i]
      real[i].visible=jet===!!i
    })
    const fit=afloat[jet?1:0]?berths[jet?1:0]:undefined
    skipper.draw(pilot,s,clock)
    hands.forEach((h,i)=>{
      const deck=i<2
      if(deck?freighter.visible:s.distance>goal-420)
        h.pose(()=>standPose(clock+i*2.1,deck?(!loading?.1:mates[i]===talker?.42+.3*Math.sin(clock*5.3):.12):.5+.5*Math.sin(clock*2.2+i)))
    })
    shock.visible=s.shock>0
    shock.scale.setScalar(1+(1-s.shock/.6)*10)
    damp.value=.3*s.shock/.6
    cars.position.set(pierX,1,-goal-19)
    beach.draw(s.distance,clock)
    cargoMotion(s,ship,hulls[jet?1:0].scale,cargo,trolley,hoist,pulley,bridle)
    lost.visible=marker.visible=state.overboard>0&&state.spill<=0&&!staged(state)
    if(lost.visible){
      const {lostX:lx,lostD:ld}=state,h=nightWater(lx,-ld,clock)
      if(fit)lost.scale.set(...fit.bale)
      else lost.scale.set(jet?.438:1.32,jet?.285:.61,jet?.31:.837)
      lost.position.set(lx,h+.08,-ld)
      lost.rotation.set(.14*Math.sin(clock*2.1),.6+.1*clock,.12*Math.cos(clock*2.7))
      marker.position.set(lx,h+.95,-ld)
      marker.scale.setScalar(3+1.3*Math.sin(clock*9))
    }
    wake.draw(s)
    cam.aspect=a
    if(preview)cam.setViewOffset(innerWidth,innerHeight,-garage.shift.x,-garage.shift.y,innerWidth,innerHeight)
    else if(cam.view?.enabled)cam.clearViewOffset()
    cam.fov=53+v*10+Math.max(0,s.speed-120)*.021
    cam.updateProjectionMatrix()
    // The modelled hulls are shorter than the drawn ones: the camera closes in.
    const turn=preview?garage.angle:0,d=(fit?.8:1)*b*((preview?11.74-3*Math.sin(Math.PI*garage.swap):14)+Math.max(0,1/a-1)*(preview?11.5:4))
    cam.position.set(x+d*Math.sin(turn),d*(preview?.27:.4)+s.jump*.85,z+d*Math.cos(turn))
    cam.lookAt(x,ship.position.y+(preview?.1*b:1),z-(f?8:preview?0:4*b))
    if(preview&&garage.near>0){
      // Step up to whoever has just been given the wheel.
      const q=T.MathUtils.smoothstep(garage.near,0,1),mix=T.MathUtils.lerp,arm=(jet?2.35:2.55)+tallness(a)*.6
      const face=ship.position.y+(fit?fit.face:jet?1.72:2.86)
      cam.position.lerp(aim.set(x+arm*Math.sin(turn),face+(jet?.2:.12),z+arm*Math.cos(turn)),q)
      cam.lookAt(x,mix(ship.position.y+.1*b,face-.3,q),z+(jet?.2:.05)*q)
      cam.fov=mix(53,42,q)
      cam.updateProjectionMatrix()
    }
    if(loading){
      if(talker){
        // Over the rail, a little below his eyes and slowly closer.
        const side=shot==='nico'?-1:1
        aim.set(0,1.62,0).applyMatrix4(talker.matrixWorld)
        cam.fov=a<.8?40:32
        cam.updateProjectionMatrix()
        cam.position.set(aim.x+3-.07*Math.min(4,take),aim.y+.1,aim.z+side*.95)
        cam.lookAt(aim.x,aim.y-.1,aim.z)
      }else if(close){
        cam.fov=a<.8?49:44
        cam.updateProjectionMatrix()
        const q=Math.min(3,take)
        cam.position.set((.72-.1*q)*b,(jet?3.19:3.21)*b,(-1.88-.18*q)*b)
        cam.lookAt(0,ship.position.y+(jet?2.77:2.6)*b,.15*b)
      }else{
        const offset=1.31+Math.max(0,1/a-1)*.4
        cam.position.set((8-1.6*Math.sin(.9*u))*offset,7+Math.sin(u*.5)*1.7,14*offset)
        cam.lookAt(-4,5.94,0)
      }
    }else if(s.phase==='countdown'){
      // Sweep from the bow, along the open side, to the seat behind.
      const q=T.MathUtils.smoothstep(3-s.delay,.1,2.35),swing=2.55*(1-q)
      const arm=T.MathUtils.lerp(9.2*b+tallness(a)*3,d,q)
      cam.position.set(x+arm*Math.sin(swing),T.MathUtils.lerp(1.5*b+.5,d*.4,q),z+arm*Math.cos(swing))
      cam.lookAt(x+steer*2.6*q,T.MathUtils.lerp(1.5*b,1.38*b,q),z-6*b*q*q)
    }else if(s.phase==='run'){
      cam.position.x=followX(x+Math.sin(t*69)*s.rattle*.57,s.distance,d)
      cam.position.y+=Math.cos(t*97)*s.rattle*.38+Math.sin(s.landing*21)*s.landing*.58
      cam.lookAt(x+steer*2.6,s.jump*.63+1.38*b,z-6*b)
    }else if(s.phase==='finish'&&s.distance>=goal&&Math.abs(x-pierX)<=11){
      // Frame the line from the stern racks to the cars. At either edge
      // of the beach the delivery can span eleven metres sideways.
      const arm=16+Math.max(0,1/a-1)*6,offset=x-pierX
      const side=(offset<0?-1:1)*Math.min(6,a*3.4)
      cam.position.set(x+offset*(arm-4)/23.4+side,9,z+arm)
      cam.lookAt(pierX+offset*.5,3.5,z-7.7)
    }
    // The haze of her lamps comes after the bands and would shine through.
    amberMist.visible=!preview
    sign.draw(preview?pilot:undefined,garage.since,garage.room)
    rescue.draw(s,cam,cargo[Math.min(5,s.fetch>=fetchLand?s.cargo-1:s.cargo)])
    moon.position.copy(cam.position).addScaledVector(moonRay,1475)
    channel.draw(s.distance,cam)
    marks.draw(s,clock,-cam.position.z)
    water.draw(s,clock,staged(s)?cam.position:undefined)
    if(primed&&(preview||loading)){
      // One frame with everything in it, painted over at once by the real
      // one: textures, buffers and shadow pipelines reach the card here and
      // not when Gaspar jumps.
      primed=false;built=true
      const restore=reveal()
      renderer.render(sea,cam)
      restore()
    }
    renderer.render(sea,cam)
  }
  // Head of whoever is talking, on the picture that has just been drawn.
  function mouth(tone:Tone,jet:boolean):Mouth{
    const mate=tone==='nico'?mates[0]:tone==='wilmer'?mates[1]:undefined
    if(mate)aim.set(0,1.63,0).applyMatrix4(mate.matrixWorld)
    else aim.set(0,jet?1.56:2.66,jet?.06:.12).applyMatrix4(ship.matrixWorld)
    const far=aim.distanceTo(cam.position)
    aim.project(cam)
    return {x:(aim.x+1)*.5*innerWidth,y:(1-aim.y)*.5*innerHeight,
      r:.17/far/Math.tan(cam.fov*Math.PI/360)*.5*innerHeight,seen:aim.z<1&&Math.abs(aim.x)<1&&Math.abs(aim.y)<1}
  }
  // Build every pipeline before the start, including those of the scenes
  // that only appear later. A phone would otherwise stall in mid-race.
  // WebGPU throws if a frame uses a pipeline that compileAsync has not finished,
  // so there the complete frame builds everything by itself.
  const gpu='isWebGPUBackend' in renderer.backend
  let closed=false
  void rescue.ready.then(()=>{if(!closed)warm()})
  function warm(){
    if(gpu){primed=true;return}
    const restore=reveal()
    void renderer.compileAsync(sea,cam).then(()=>{primed=!closed}).catch(()=>{})
    restore()
  }
  function reveal(){
    const hidden:T.Object3D[]=[],culled:T.Object3D[]=[]
    sea.traverse(o=>{
      if(!o.visible){o.visible=true;hidden.push(o)}
      if(o.frustumCulled){o.frustumCulled=false;culled.push(o)}
    })
    return ()=>{
      for(const o of hidden)o.visible=false
      for(const o of culled)o.frustumCulled=true
    }
  }
  function dispose(){
    closed=true
    renderer.toneMapping=toneMapping
    renderer.toneMappingExposure=toneMappingExposure
    renderer.shadowMap.enabled=shadows
    renderer.shadowMap.type=shadowType
    skipper.dispose()
    sign.dispose()
    for(const p of hands)p.dispose()
    studio.dispose();key.dispose();beaconMist.dispose()
    for(const geo of [ball,box,shock.geometry])geo.dispose()
    for(const mat of [...paint.values(),vapour])mat.dispose()
    pack.geometry.dispose();pack.material.dispose()
    for(const hull of [...hulls,cars,freighter,...mates,...reception,...boats.map(o=>o.p)])for(const mesh of hull.children){
      if(mesh instanceof T.Mesh&&mesh.material instanceof T.MeshStandardMaterial){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
    moon.material.dispose()
    amberMist.dispose();police.dispose();halo.dispose()
    rescue.dispose();channel.dispose();marks.dispose();beach.dispose()
    water.dispose();wake.dispose();plume.dispose()
  }
  return {draw,mouth,warm,ready:()=>built,dispose}
}
