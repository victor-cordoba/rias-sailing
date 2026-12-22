import * as T from 'three/webgpu'
import {gates,gateX,type Run} from './express.ts'

// Completely separate scene and camera. Reuse the existing WebGPU/WebGL2 device.
export function expressView(renderer:T.WebGPURenderer){
  const sea=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.12,3200)
  sea.background=new T.Color(0x80d5f2)
  sea.fog=new T.FogExp2(0xb1e1ea,.00165)
  const key=new T.DirectionalLight(0xffe2ae,2.3)
  key.position.set(-5,6,-4)
  sea.add(key,new T.HemisphereLight(0xfff6ed,0x84bad3,1.7))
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
  const sun=new T.Mesh(ball,new T.MeshBasicMaterial({color:0xfff6be,fog:false}))
  sun.scale.setScalar(160)
  sea.add(sun)
  const grid=new T.PlaneGeometry(900,1200,104,180).rotateX(-Math.PI/2)
  const water=part(sea,0x037b97,0,0,0,1,1,1,grid)
  water.material.specular.set(0xfff3da)
  const ship=new T.Group(),cars=new T.Group()
  sea.add(ship,cars)
  part(sea,0xf8ce89,0,-6,-4320,540,19,290,ball)
  for(let i=-4;i<=4;i++){
    part(sea,i%2?0x38876e:0x206457,i*57,0,-4390,162,108+62*Math.cos(i*2),138,ball)
    const x=i*23
    part(sea,0xad6942,x,6,-4250,1,14,1).rotation.z=.2
    for(let j=0;j<4;j++)part(sea,0x48893e,x-1,13,-4250,13,1.3,2,ball).rotation.y=j*.8
  }
  for(const k of [-1,1]){
    part(cars,k>0?red:gold,k*4,.95,0,3,1.2,5)
    part(cars,ink,k*4,1.91,-.4,2.6,.92,3)
    for(const l of [-1,1]){
      part(cars,ink,k*4+l*1.2,.55,0,.65,1.1,4.1)
      part(cars,ice,k*4+l,1,2.5,.6,.33,.1)
    }
  }
  for(let i=1;i<=gates;i++){
    const x=gateX(i),z=-600*i
    for(const k of [-1,1]){
      part(sea,gold,x+k*13.6,5,z,1.2,10,1.2)
      part(sea,red,x+k*14,1,z,2,2,2)
    }
    part(sea,ice,x,10,z,28,1.3,1.2)
    for(let k=-2;k<=2;k++)part(sea,ink,x+k*5,10,z+.63,2.5,1.3,.1)
  }
  const hulls=[false,true].map(jet=>{
    const g=new T.Group()
    ship.add(g)
    part(g,ink,0,.29,0,3.4,1.76,10,ball)
    part(g,jet?0x20dfc9:red,0,.67,0,3.5,1.31,10.3,ball)
    part(g,ice,0,.87,-.1,3.28,1.1,10,ball)
    part(g,ink,0,1.36,0,2.05,1,4,ball)
    part(g,0x257591,0,1.82,-1,2,.75,1.5,ball).rotation.x=-.42
    if(jet){
      part(g,red,0,2,.46,1.38,2,1,ball).rotation.x=-.38
      part(g,gold,0,3,-.08,1.18,1.11,1.15,ball)
      g.scale.set(.51,.54,.45)
    }else{
      part(g,ink,0,1.09,3,2.8,.31,2.6)
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.69
        part(g,ink,x,.58,4.4,.64,1.49,1)
        part(g,red,x,.94,4.91,.59,.11,.04)
      }
    }
    return g
  })
  const cargo=Array.from({length:6},()=>{
    const a=part(sea,0xcd8e54,0,0,0,1,1,1)
    part(a,0x5a3930,0,0,0,.14,1.03,1.03)
    return a
  })
  const foam=Array.from({length:48},(_,i)=>part(sea,i%3?ice:0x52e6ea,0,0,0,1,1,1,ball))
  const shock=part(ship,ice,0,0,2,1,1,1,new T.TorusGeometry(1,.022,6,48))
  const drop=new T.Vector3()
  function draw(s:Run){
    const {x,time:t,jet,finish:f,steer}=s,z=-s.distance,v=Math.min(1,s.speed/100)
    const a=innerWidth/innerHeight,b=jet?.52:1
    const pos=grid.attributes.position
    water.position.z=z-500
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),w=pos.getZ(i)+z
      pos.setY(i,.21*Math.sin(u*.33+w*.38-t*2)+.11*Math.cos(u*.42-w*.2+t))
    }
    pos.needsUpdate=true
    grid.computeVertexNormals()
    ship.position.set(x,s.jump+.08*Math.sin(t*4),z)
    ship.rotation.set(.075*v,-steer*.26,-steer*.22)
    ship.updateMatrix()
    hulls[0].visible=!jet
    hulls[1].visible=jet
    shock.visible=s.shock>0
    shock.scale.setScalar(1+(1-s.shock/.6)*10)
    cars.position.set(x,1+Math.abs(Math.sin(f*7))*.42,-4219)
    cargo.forEach((c,i)=>{
      const k=i%2?1:-1,r=Math.max(0,Math.min(1,(f-i*.27)*.84))
      const flying=i===6-s.lost&&s.spill>0
      c.visible=i<6-s.lost||flying
      c.scale.set(.94,.6,.68).multiplyScalar(b)
      c.position.set(k*.56,1.61,1.93+Math.floor(i/2)*.75).multiplyScalar(b).applyMatrix4(ship.matrix)
      c.position.lerp(drop.set(x+k*4,3.7+Math.floor(i/2)*.67,-4219),r)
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
    const select=s.phase==='select',turn=select?1.12:0
    const d=b*(12+Math.max(0,1/a-1)*(turn?11:4))
    cam.position.set(x+d*Math.sin(turn),d*.4+s.jump*.85,z+d*Math.cos(turn))
    cam.lookAt(x,ship.position.y+1,z-(f?8:turn?0:4*b))
    sun.position.set(x-205,126,z-1230)
    renderer.render(sea,cam)
  }
  function dispose(){
    for(const geo of [ball,box,grid,shock.geometry])geo.dispose()
    for(const mat of paint.values())mat.dispose()
    sun.material.dispose()
  }
  return {draw,dispose}
}
