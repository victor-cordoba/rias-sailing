import * as T from 'three/webgpu'
import {nightSea,nightWater,spray} from './express-sea.ts'
import {expressCraft,landingParty,deckCrane} from './express-craft.ts'
import {town} from './express-town'
import {delivered,gates,gateX,goal,pierX,patrols,cutter,flight,type Run} from './express.ts'

// Completely separate scene and camera. Reuse the existing WebGPU/WebGL2 device.
export function expressView(renderer:T.WebGPURenderer){
  const sea=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.12,3200)
  const clearTown=town(sea)
  sea.background=new T.Color(0x091732)
  sea.fog=new T.FogExp2(0x112544,.0034)
  const key=new T.DirectionalLight(0x8bc8ff,1.65)
  key.position.set(-5,6,-4)
  sea.add(key,new T.HemisphereLight(0xbacaff,0x8275aa,1.21))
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
  const moon=new T.Mesh(ball,new T.MeshBasicMaterial({color:0xd6ecff,fog:false}))
  moon.scale.setScalar(94)
  sea.add(moon)
  const water=nightSea(sea),wake=spray(sea)
  const amber=0xffad42,blue=0x429aff,flare=0xff5324,cyan=0x44ffcd
  function lamp(c:number){
    const mat=paint.get(c)!
    mat.emissive.set(c)
    mat.emissiveIntensity=1.4
  }
  const ship=new T.Group(),cars=new T.Group()
  sea.add(ship,cars)
  part(sea,0xf8ce89,0,-6,-4320,540,19,290,ball)
  for(let i=-4;i<=4;i++){
    part(sea,i%2?0x38876e:0x206457,i*57,0,-4390,162,108+62*Math.cos(i*2),138,ball)
    const x=i*23
    const top=10+3*Math.sin(37*i),lean=.17*Math.cos(26*i)
    part(sea,0x675443,x,top/2,-4250,.54,top,.57).rotation.z=lean
    for(let j=0;j<8;j++){
      const angle=j*.785+i*2.34,len=2.55+.72*Math.cos(18*i+j)
      const palm=part(sea,j%2?0x508455:0x2f604f,x-top*.5*Math.sin(lean)+len*Math.cos(angle),
        top-.33,-4250-len*Math.sin(angle),len*2.6,.56,1.2,ball)
      palm.rotation.set(0,angle,-.19+.125*Math.sin(j),'YXZ')
    }
  }
  // A fixed target, independent of the player's horizontal movement.
  const mark=new T.Group()
  cars.add(mark)
  part(mark,cyan,0,11,.3,.42,21,.42)
  landingParty(cars)
  for(const k of [-1,1]){
    part(mark,cyan,k*1.3,16,0,.5,4,.5).rotation.z=-k*.77
    for(const l of [-1,1])part(cars,amber,k*4+l*1.032,1.075,2.591,.4,.4,.061,ball)
  }
  for(let i=1;i<=gates;i++){
    const x=gateX(i),z=-600*i
    for(const k of [-1,1]){
      part(sea,gold,x+k*13.6,5,z,1.2,10,1.2)
      part(sea,red,x+k*14,1,z,2,2,2)
    }
    part(sea,cyan,x,10,z,28,1.3,1.2)
    for(let k=-2;k<=2;k++)part(sea,ink,x+k*5,10,z+.63,2.5,1.3,.1)
  }
  const hats:T.Group[]=[],shades:T.Group[]=[]
  const faces:T.Group[]=[]
  const hulls=[false,true].map(jet=>{
    const g=new T.Group(),chrome=0xa2c3d6,light=0xfff7ba
    const trim=jet?0x00d4bc:red
    ship.add(g)
    if(jet)g.scale.set(.53,.56,.45)
    else g.scale.set(1.42,1.1,1.23)
    function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
      return part(g,c,x,y,z,w,h,d,ball)
    }
    expressCraft(g,jet)
    const face=new T.Group(),hat=new T.Group(),visor=new T.Group()
    g.add(face)
    face.add(hat,visor)
    face.position.set(0,2.4,-.012)
    faces.push(face);hats.push(hat);shades.push(visor)
    const skin=0xcf895f,hair=0x3b2422
    function head(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
      return part(face,c,x,y,z,w,h,d,ball)
    }
    oval(ink,0,1.82,.35,1.11,1.31,.84).rotation.x=-.31
    oval(trim,0,1.88,.37,1.16,.95,.85).rotation.x=-.28
    oval(gold,0,2.18,.16,1.12,.21,.94)
    for(const k of [-1,1]){
      oval(ink,k*(jet?.7:.31),1.31,.14,.39,.35,1.15).rotation.x=.17
      const x=jet?.68:.36,z=jet?-.39:-.24
      oval(trim,k*.54,2.02,.33,.35,.64,.39).rotation.x=-.54
      oval(ink,k*(jet?.632:.45),1.88,.024,.26,.32,jet?.94:.65).rotation.x=.18
      oval(skin,k*x,jet?2:1.89,z,.228,.25,.319)
      oval(light,k*(jet?.78:.64),jet?1.38:1.09,jet?-3.35:-3.96,.42,.13,.48).rotation.y=-k*.36
      oval(k<0?red:0x20ffa7,k*1.32,1.18,-.65,.195,.12,.31)
    }
    head(hair,0,.29,.11,.91,.94,.84)
    head(skin,0,.31,-.058,.86,.92,.8)
    head(hair,0,.632,-.024,.89,.38,.87)
    for(let i=-2;i<=2;i++)head(0x4d2b22,i*.146,.74-i*i*.021,-.072,.207,.217,.77).rotation.x=-.12
    head(skin,0,.238,-.46,.191,.201,.213)
    head(hair,0,-.026,-.16,.669,.275,.53)
    head(0x593027,0,.068,-.435,.224,.052,.045)
    for(const k of [-1,1]){
      head(skin,k*.417,.284,-.019,.14,.222,.132)
      head(ink,k*.167,.384,-.432,.079,.099,.042)
      head(hair,k*.19,.491,-.406,.246,.05,.054).rotation.z=.116*k
      head(hair,k*.124,.148,-.47,.311,.111,.117).rotation.z=-.255*k
      part(visor,ink,k*.191,0,-.444,.38,.24,.133,ball)
      part(visor,chrome,k*.174,.041,-.51,.17,.017,.019).rotation.z=.31
      part(visor,0xd5ac63,k*.385,.047,-.221,.038,.033,.449)
    }
    part(visor,0xd5ac63,0,.042,-.481,.17,.029,.031)
    part(hat,ice,0,.777,.036,1.09,.37,.98,ball)
    part(hat,ink,0,.634,.037,.925,.196,.867,ball)
    part(hat,ink,0,.592,-.377,.81,.069,.61,ball)
    part(hat,gold,0,.742,-.448,.124,.124,.048,ball)
    part(hat,gold,0,.661,-.407,.64,.025,.039)
    if(jet){
      oval(flare,0,.91,3.9,.92,.14,.22)
      oval(0x243646,0,1.99,-1.92,1.76,.55,1).rotation.x=-.46
    }else{
      for(let i=0;i<6;i++)part(g,flare,(i-2.5)*.522,1.319,4.938,.228,.042,.027)
    }
    paint.get(chrome)!.specular.set(0xffffff)
    lamp(light)
    return g
  })
  const cargo=Array.from({length:6},()=>{
    const a=part(sea,0xddb176,0,0,0,.986,.999,.978)
    for(const k of [-1,1])part(a,0x613837,k*.295,0,0,.087,1.03,1.03)
    part(a,0xae4e25,0,.504,0,.321,.024,.334)
    return a
  })
  const shock=part(ship,ice,0,0,2,1,1,1,new T.TorusGeometry(1,.022,6,48))
  const freighter=new T.Group()
  sea.add(freighter)
  freighter.position.set(-19,0,-6)
  deckCrane(freighter)
  part(freighter,0x22354c,0,.25,0,23,9,88)
  part(freighter,0xa42c1a,0,.23,0,23.2,1.3,88)
  part(freighter,ice,0,8.5,26,18,9,12)
  part(freighter,ink,0,11.2,26,18.2,1.6,12.2)
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    part(freighter,[0x9f4631,0x215964,0xa3803a][(i+j)%3],-1,6.1+2.7*j,-33+8*i,14,2.55,7.88)
    if(!j)part(freighter,amber,11.6,4.2,-29+10*i,.21,.3,.9)
  }
  part(freighter,gold,8,10,8,1,12,1)
  part(freighter,gold,15,16,8,16,.67,.67)
  const hoist=part(freighter,ink,19,12,8,.11,7,.11)
  const sack=part(freighter,0xc28e52,19,9,8,1.1,.69,1.2)
  part(sack,0x664537,0,0,0,.2,1.05,1.04)
  function crew(parent:T.Object3D,x:number,y:number,z:number,c:number){
    const g=new T.Group()
    g.position.set(x,y,z);parent.add(g)
    part(g,c,0,1.11,0,.68,.87,.51,ball)
    part(g,0xd99b74,0,1.72,0,.43,.47,.42,ball)
    part(g,ink,0,1.92,0,.52,.19,.48,ball)
    for(const k of [-1,1]){
      part(g,ink,k*.14,.45,0,.21,.93,.25)
      part(g,c,k*.39,1.26,0,.19,.79,.21).rotation.z=k*.58
    }
    return g
  }
  const mates=[crew(freighter,11,4.78,4,gold),crew(freighter,11,4.78,6,red)]
  const reception=[crew(cars,-2,.05,2,blue),crew(cars,2,.05,2,gold)]
  const boats=[0,1].map(i=>{
    const p=new T.Group()
    sea.add(p)
    const trim=i?0x23836d:0x1845a1
    part(p,ink,0,.38,0,4.1,1.95,13,ball)
    part(p,ice,0,1,0,4.2,1.85,13,ball)
    part(p,trim,0,1,0,4.35,.93,13.1,ball)
    part(p,ice,0,2,1,2.9,2,4)
    part(p,ink,0,2.76,1,2.94,.73,4.15)
    part(p,trim,0,3.2,1,3.15,.24,4.33)
    part(p,ink,0,4,1,.15,2.3,.15)
    part(p,ink,0,2,-2,.75,.7,.91)
    part(p,ink,0,2.37,-3,.23,.23,2.4)
    const beacon=part(p,blue,0,3.62,1,1.3,.51,.71)
    const deck=part(p,amber,0,1.6,-4.9,.64,.36,.38)
    for(const k of [-1,1]){
      part(p,trim,k*1.475,2.43,.45,.079,.91,.25)
      part(p,trim,k*1.475,2.43,1.97,.079,.91,.25)
      part(p,ice,k*1.52,1.72,-2.78,.08,.08,3.61)
      part(p,ice,k*1.52,1.42,-3.6,.08,.62,.08)
      part(p,blue,k*1.2,3.46,1,.42,.33,.67)
      part(p,0x89dfea,k*1.42,.07,7,1,.19,7,ball).rotation.y=k*.16
    }
    part(p,ice,0,4.9,.94,1.7,.21,.4)
    const strobe=part(p,blue,0,3.65,1,1,1,1,ball)
    return {p,beacon,deck,strobe}
  })
  const tracers=Array.from({length:3},()=>part(sea,amber,0,0,0,.14,.14,1.8,ball))
  const burst=Array.from({length:16},()=>part(sea,ice,0,0,0,1,1,1,ball))
  const smoke=Array.from({length:8},()=>part(sea,0x40465b,0,0,0,1,1,1,ball))
  for(const color of [blue,flare,amber,cyan])lamp(color)
  const gun=new T.PointLight(0xff7c32,0,24)
  const fill=new T.PointLight(0xffc184,44,24)
  sea.add(gun,fill)
  const stars=new T.BufferGeometry()
  const sky=new Float32Array(900*3)
  for(let i=0;i<900;i++){
    const angle=i*2.39996,h=.02+.97*(i*.618%1),r=1200*Math.sqrt(1-h*h)
    sky.set([Math.sin(angle)*r,h*1200,Math.cos(angle)*r],3*i)
  }
  stars.setAttribute('position',new T.BufferAttribute(sky,3))
  const points=new T.Points(stars,new T.PointsMaterial({color:0xc1dbff,size:1.4,sizeAttenuation:false,fog:false}))
  sea.add(points)
  const drop=new T.Vector3()
  function draw(s:Run){
    const {x,time:t,jet,finish:f,steer}=s,z=-s.distance,v=Math.min(1,s.speed/100)
    const a=innerWidth/innerHeight,b=jet?.52:1
    const preview=s.phase==='select',loading=s.phase==='loading',u=s.loadTime
    const look=Math.min(1,Math.max(0,(u-.35)*1.8))
    for(const cap of hats){
      cap.position.y=look*1.5
      cap.rotation.z=look*4;cap.visible=look<1
    }
    for(const visor of shades){visor.visible=look>.48;visor.position.y=.38+.48*(1-look)}
    for(const face of faces)face.rotation.y=loading?-.25+.07*Math.sin(u*4):-.22*steer
    freighter.visible=s.distance<520
    fill.position.set(x+2,5,z+(loading&&u<1.5?-3:3))
    points.position.z=z
    const stage=u<1.5?0:((u-1.5)/2)%1
    sack.visible=loading&&u>1.5&&u<7.5
    sack.position.set(11+8*Math.min(1,stage*2),7+Math.sin(stage*Math.PI)*5-stage*5.5,8)
    hoist.position.set(sack.position.x,(sack.position.y+16)/2,8)
    hoist.scale.y=16-sack.position.y
    hoist.visible=sack.visible
    mates.forEach((m,i)=>m.rotation.z=.12*Math.sin(i+u*4))
    reception.forEach((m,i)=>m.position.y=.05+Math.abs(Math.sin(f*5+i))*.41)
    const active=s.lock!==null&&s.phase==='run'
    boats.forEach(({p,beacon,deck,strobe},i)=>{
      const index=patrols.findIndex((d,j)=>j%2===i&&d-s.distance>205&&d-s.distance<1120)
      p.visible=s.phase==='run'&&index>=0
      if(!p.visible)return
      const boat=cutter(index,s.distance)
      p.position.set(boat.x,.21*Math.sin(t*4+i),-boat.distance)
      p.rotation.set(.04,boat.yaw,.05*Math.sin(t*3))
      beacon.visible=(t*7%1)<.64
      strobe.visible=!beacon.visible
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
    smoke.forEach((m,i)=>{
      m.visible=s.hull<=64
      if(!m.visible)return
      const q=(i/8+t*.72)%1
      m.position.set(x+b+q*.4,s.jump+1+4*q,z+4*b+6*q)
      m.scale.setScalar(.37+1.12*q)
    })
    const clock=t+u+s.finish
    water.draw(s,clock)
    ship.position.set(x,s.jump+.64*nightWater(x,z,clock),z)
    ship.rotation.set(.105*v+.12*Math.sin(t*5)*Math.min(1,s.jump),-steer*.22,-steer*.22+s.rattle*Math.sin(t*42)*.38)
    ship.updateMatrix()
    hulls[0].visible=!jet
    hulls[1].visible=jet
    shock.visible=s.shock>0
    shock.scale.setScalar(1+(1-s.shock/.6)*10)
    mark.visible=s.phase!=='finish'
    cars.position.set(pierX,1,-4219)
    cargo.forEach((c,i)=>{
      const k=i%2?1:-1,r=Math.max(0,Math.min(1,((delivered(s)?f:0)-i*.27)*.84))
      const flying=i===s.cargo&&s.spill>0
      c.visible=i<(preview?6:s.cargo)||flying
      c.scale.set(jet?.438:1.32,jet?.285:.61,jet?.31:.837)
      c.position.set(k*(jet?.53:.55),jet?1.23:1.292,(jet?2.25:1.885)+Math.floor(i/2)*.742).multiply(hulls[jet?1:0].scale).applyMatrix4(ship.matrix)
      c.position.lerp(drop.set(pierX+k*4,3.62+c.scale.y*.5,-4219.4+(Math.floor(i/2)-1)*.93),r)
      c.position.y+=Math.sin(r*Math.PI)*9
      c.rotation.x=r*Math.PI*6
      if(flying){
        const u=1-s.spill/.78
        c.position.x+=k*u*6;c.position.y+=Math.sin(Math.PI*u)*4;c.rotation.x=u*16
      }
    })
    wake.draw(s)
    cam.aspect=a
    cam.fov=53+v*10+Math.max(0,s.speed-120)*.021
    cam.updateProjectionMatrix()
    const turn=preview?.76:0,d=b*((preview?11.74:14)+Math.max(0,1/a-1)*(turn?10:4))
    cam.position.set(x+d*Math.sin(turn),d*.4+s.jump*.85,z+d*Math.cos(turn))
    cam.lookAt(x,ship.position.y+1,z-(f?8:turn?0:4*b))
    moon.position.set(x-205,143,z-1230)
    if(loading){
      if(u<1.5){
        cam.position.set(1.08*b,(jet?3.42:3.64)*b,-3.23*b)
        cam.lookAt(0,(jet?2.81:2.98)*b,0)
      }else{
        const offset=1+Math.max(0,1/a-1)*.55
        const blend=T.MathUtils.smoothstep(u,7.1,9)
        cam.position.set((8-1.6*Math.sin(.9*u))*offset,7+Math.sin(u*.5)*1.7,14*offset)
        cam.position.lerp(drop.set(0,d*.4,d),blend)
        cam.lookAt(-4*(1-blend),5.11-4*blend,-4*b*blend)
      }
    }else if(s.phase==='run'){
      cam.position.x+=Math.sin(t*69)*s.rattle*.57
      cam.position.y+=Math.cos(t*97)*s.rattle*.38+Math.sin(s.landing*21)*s.landing*.58
      cam.lookAt(x+steer*2.6,s.jump*.63+1.38*b,z-6*b)
    }else if(s.phase==='finish'&&s.distance>=goal){
      cam.position.set(x+7,8,z+11)
      cam.lookAt(pierX,3,z-10)
    }
    renderer.render(sea,cam)
  }
  function dispose(){
    for(const geo of [ball,box,shock.geometry])geo.dispose()
    for(const mat of paint.values())mat.dispose()
    for(const hull of [...hulls,cars,freighter])for(const mesh of hull.children){
      if(mesh instanceof T.Mesh&&mesh.material instanceof T.MeshStandardMaterial){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
    moon.material.dispose()
    stars.dispose()
    points.material.dispose()
    clearTown()
    water.dispose();wake.dispose()
  }
  return {draw,dispose}
}
