import * as T from 'three/webgpu'
import {town} from './express-town'
import {delivered,gates,gateX,goal,pierX,patrols,patrolX,flight,type Run} from './express.ts'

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
  const grid=new T.PlaneGeometry(900,1200,104,180).rotateX(-Math.PI/2)
  const water=part(sea,0x053854,0,0,0,1,1,1,grid)
  water.material.specular.set(0xc6deff)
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
    part(sea,0xad6942,x,6,-4250,1,14,1).rotation.z=.2
    for(let j=0;j<4;j++)part(sea,0x48893e,x-1,13,-4250,13,1.3,2,ball).rotation.y=j*.8
  }
  // A fixed target, independent of the player's horizontal movement.
  part(cars,cyan,0,11,.3,.42,21,.42)
  for(const k of [-1,1]){
    part(cars,cyan,k*1.3,16,0,.5,4,.5).rotation.z=-k*.77
    part(cars,k>0?red:gold,k*4,.95,0,3,1.2,5)
    part(cars,ink,k*4,1.91,-.4,2.6,.92,3)
    for(const l of [-1,1]){
      for(const w of [-1,1])part(cars,ink,k*4+l*1.33,.54,w*1.56,.79,1.13,1.14,ball)
      part(cars,amber,k*4+l,1,2.5,.6,.33,.1)
    }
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
  const hats:T.Object3D[]=[],shades:T.Object3D[]=[]
  const hulls=[false,true].map(jet=>{
    const g=new T.Group(),chrome=0xa2c3d6,light=0xfff7ba
    const trim=jet?0x00d4bc:red
    ship.add(g)
    if(jet)g.scale.set(.53,.56,.45)
    else g.scale.set(1.42,1.1,1.23)
    function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
      return part(g,c,x,y,z,w,h,d,ball)
    }
    oval(ink,0,.27,0,3.32,1.82,10.25)
    oval(trim,0,.65,-.12,3.5,1.25,10.5)
    oval(ice,0,.87,-.2,3.25,1,9.8)
    part(g,ink,0,1.12,2.66,2.42,.36,2.55)
    oval(ink,0,1.37,0,jet?1.22:2.1,.75,3.52)
    oval(0x195369,0,1.86,-1.15,jet?1.42:2.28,.91,1.13).rotation.x=-.49
    part(g,chrome,0,2,-.72,1.92,.12,.14)
    for(const k of [-1,1]){
      oval(jet?trim:ink,k*1.33,.85,.26,.72,.68,8.34)
      oval(chrome,k*1.6,.94,.4,.15,.14,6.5)
      oval(light,k*.53,1.1,-3.23,.47,.28,1).rotation.y=-k*.36
      oval(k<0?red:0x20ffa7,k*1.34,1.2,-.65,.22,.16,.33)
      oval(gold,k*.6,2.04,-.12,.32,.39,1.46).rotation.x=.12
    }
    // Original skipper. The cap flips away and the dark visor drops.
    oval(trim,0,2,.36,1.13,1.38,1.11)
    oval(0xcf895f,0,2.8,.12,.94,1.12,.93)
    oval(0x321f25,0,2.57,.15,1,.81,1)
    oval(0xde9369,0,2.71,-.36,.21,.26,.25)
    for(const k of [-1,1])oval(ink,k*.18,2.93,-.328,.09,.11,.07)
    hats.push(oval(ice,0,3.23,.12,1.17,.54,1.23))
    shades.push(oval(ink,0,3.13,-.13,1,.36,.92))
    oval(ink,0,3.12,.14,1.03,.61,1.05)
    if(jet){
      oval(chrome,0,.55,4.29,.97,.91,1.15)
      oval(ink,0,.55,4.68,.73,.71,.56)
      oval(flare,0,1,4,.97,.15,.46)
    }else{
      for(let i=0;i<6;i++){
        const x=(i-2.5)*.53
        part(g,chrome,x,.36,4.27,.34,1.22,.5)
        part(g,ink,x,1,4.44,.49,1.07,.95)
        oval(ink,x,1.48,4.44,.49,.33,.96)
        part(g,flare,x,1.16,4.93,.46,.07,.04)
        oval(chrome,x,.74,4.92,.26,.26,.13)
      }
    }
    paint.get(chrome)!.specular.set(0xffffff)
    lamp(light)
    return g
  })
  const cargo=Array.from({length:6},()=>{
    const a=part(sea,0xcd8e54,0,0,0,1,1,1)
    part(a,0x5a3930,0,0,0,.14,1.03,1.03)
    return a
  })
  const foam=Array.from({length:48},(_,i)=>part(sea,i%3?ice:0x52e6ea,0,0,0,1,1,1,ball))
  const shock=part(ship,ice,0,0,2,1,1,1,new T.TorusGeometry(1,.022,6,48))
  const freighter=new T.Group()
  sea.add(freighter)
  freighter.position.set(-19,0,-6)
  part(freighter,0x22354c,0,.25,0,23,9,88)
  part(freighter,0xa42c1a,0,.23,0,23.2,1.3,88)
  part(freighter,ice,0,8.5,26,18,9,12)
  part(freighter,ink,0,11.2,26,18.2,1.6,12.2)
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    part(freighter,[0x9f4631,0x215964,0xa3803a][(i+j)%3],-1,6.1+2.7*j,-33+8*i,14,2.55,7.88)
    part(freighter,amber,11.6,4.2,-29+10*i,.21,.3,.9)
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
    return {p,beacon,deck}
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
      cap.position.y=3.23+look*1.5
      cap.rotation.z=look*4;cap.visible=look<1
    }
    for(const visor of shades)visor.position.y=3.16-.27*look
    freighter.visible=s.distance<520
    fill.position.set(x+2,5,z+3)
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
    boats.forEach(({p,beacon,deck},i)=>{
      const index=s.patrol
      const remain=patrols[index]-s.distance
      p.visible=s.phase==='run'&&i===index%2&&remain<710
      if(!p.visible)return
      const at=active?s.launchD:patrols[index]-271
      p.position.set(patrolX(index,at),.21*Math.sin(t*4),-at)
      p.rotation.y=i?.35:-.35
      beacon.visible=(t*7%1)<.64
      deck.visible=active&&s.shot<.12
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
    const pos=grid.attributes.position
    water.position.z=z-500
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),w=pos.getZ(i)+z
      pos.setY(i,.21*Math.sin(u*.33+w*.38-t*2)+.11*Math.cos(u*.42-w*.2+t))
    }
    pos.needsUpdate=true
    grid.computeVertexNormals()
    ship.position.set(x,s.jump+.08*Math.sin(t*4),z)
    ship.rotation.set(.105*v+.12*Math.sin(t*5)*Math.min(1,s.jump),-steer*.22,-steer*.22+s.rattle*Math.sin(t*42)*.38)
    ship.updateMatrix()
    hulls[0].visible=!jet
    hulls[1].visible=jet
    shock.visible=s.shock>0
    shock.scale.setScalar(1+(1-s.shock/.6)*10)
    cars.position.set(pierX,1+Math.abs(Math.sin(f*7))*.42,-4219)
    cargo.forEach((c,i)=>{
      const k=i%2?1:-1,r=Math.max(0,Math.min(1,((delivered(s)?f:0)-i*.27)*.84))
      const flying=i===s.cargo&&s.spill>0
      c.visible=i<(preview?6:s.cargo)||flying
      c.scale.set(.94,.6,.68).multiplyScalar(b)
      c.position.set(k*.56,1.68,1.93+Math.floor(i/2)*.75).multiply(hulls[jet?1:0].scale).applyMatrix4(ship.matrix)
      c.position.lerp(drop.set(pierX+k*4,3.7+Math.floor(i/2)*.67,-4219),r)
      c.position.y+=Math.sin(r*Math.PI)*9
      c.rotation.x=r*Math.PI*6
      if(flying){
        const u=1-s.spill/.78
        c.position.x+=k*u*6;c.position.y+=Math.sin(Math.PI*u)*4;c.rotation.x=u*16
      }
    })
    foam.forEach((p,i)=>{
      const k=i%2?1:-1,r=(i/48+t*(.7+v))%1
      p.visible=s.speed>1
      p.position.set(x+k*(1.26*b+r*(2+6*v)),-.2+r*(1-r)*(1+4*v),z+2*b+r*(8+20*v))
      p.scale.set(.6+3*r,.41+v*.6,2+5*v)
    })
    cam.aspect=a
    cam.fov=53+v*14
    cam.updateProjectionMatrix()
    const turn=preview?1.08:0,d=b*(14+Math.max(0,1/a-1)*(turn?12:4))
    cam.position.set(x+d*Math.sin(turn),d*.4+s.jump*.85,z+d*Math.cos(turn))
    cam.lookAt(x,ship.position.y+1,z-(f?8:turn?0:4*b))
    moon.position.set(x-205,126,z-1230)
    if(loading){
      if(u<1.5){
        cam.position.set(1.12*b,3.6*b,-3.25*b)
        cam.lookAt(0,2.88*b,0)
      }else{
        const offset=1+Math.max(0,1/a-1)*.55
        cam.position.set(8*offset,7+Math.sin(u*.5)*1.7,14*offset)
        cam.lookAt(-4,4,0)
      }
    }else if(s.phase==='run'){
      cam.position.x+=Math.sin(t*69)*s.rattle*.57
      cam.position.y+=Math.cos(t*97)*s.rattle*.38
      cam.lookAt(x+steer*2.6,s.jump*.63+1.38*b,z-6*b)
    }else if(s.phase==='finish'&&s.distance>=goal){
      cam.position.set(x+7,8,z+11)
      cam.lookAt(pierX,3,z-10)
    }
    renderer.render(sea,cam)
  }
  function dispose(){
    for(const geo of [ball,box,grid,shock.geometry])geo.dispose()
    for(const mat of paint.values())mat.dispose()
    moon.material.dispose()
    stars.dispose()
    points.material.dispose()
    clearTown()
  }
  return {draw,dispose}
}
