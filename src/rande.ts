import * as T from 'three/webgpu'
import {approach} from './approach.ts'
import {rande as centre,type Obstacle} from './navigation.ts'

// Reprojected to the same local grid as the PNOA tiles. See GEODATA.md.
// Nominal dimensions from https://es.wikipedia.org/wiki/Puente_de_Rande
// Geometry, heights, access spans and traffic remain illustrative.
const length=1558, mainSpan=400, top=118.6
const road=48.4, end=length/2, tower=mainSpan/2, anchor=tower+147
const rad=Math.PI/180
type Point=[number,number,number]
type Part={matrix:T.Matrix4,color:number}

export function buildRande(scene:T.Scene,obstacles:Obstacle[]):(time:number)=>void{
  const bridge=new T.Group()
  bridge.name='Rande · recreación aproximada'
  bridge.position.set(centre.x,0,centre.z)
  // X local sigue el tablero hacia el SSO. Z positivo apunta al oeste.
  bridge.rotation.y=(90-centre.bearing)*rad
  scene.add(bridge)
  function support(x:number,z:number,radius:number){
    const station=approach(x,z)
    const foot=bridge.localToWorld(new T.Vector3(station.x,0,station.z))
    obstacles.push({x:foot.x,z:foot.z,radius})
  }

  const concrete=0xb6b5ab, recess=0x7c817f, steel=0x66727a, edge=0xd1d4cd
  const boxes:Part[]=[], stays:Part[]=[]
  const tmp=new T.Object3D(), up=new T.Vector3(0,1,0)
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,column=false){
    if(w===length){
      // Divide each long rail and girder at common stations. The extension
      // on the inside of each bend keeps the joints closed at both edges.
      function strip(start:number,finish:number){
        const a=approach(start,z),b=approach(finish,z)
        const dx=b.x-a.x,dz=b.z-a.z,dy=b.rise-a.rise
        tmp.position.set((a.x+b.x)/2,y+(a.rise+b.rise)/2,(a.z+b.z)/2)
        tmp.rotation.set(0,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)),'YXZ')
        tmp.scale.set(Math.hypot(dx,dy,dz)+.06+d*.5*Math.abs(a.yaw-b.yaw),h,d)
        tmp.updateMatrix()
        boxes.push({matrix:tmp.matrix.clone(),color})
      }
      strip(-anchor,anchor)
      for(let a=anchor;a<end;a+=18){
        strip(-a-18,-a)
        strip(a,a+18)
      }
      return
    }
    const q=approach(x,z)
    // Shift the tops of the approach columns with the cap, leaving the
    // bases fixed. Keep transverse members and vehicle lanes in register.
    const lift=column?q.rise/2:y>3?q.rise:0
    tmp.position.set(q.x,y+lift,q.z)
    tmp.rotation.set(0,q.yaw,0)
    tmp.scale.set(w,column?h+q.rise:h,d)
    tmp.updateMatrix()
    boxes.push({matrix:tmp.matrix.clone(),color})
  }
  function member(a:Point,b:Point,radius:number,color:number){
    const point=([x,y,z]:Point)=>{
      const s=approach(x,z)
      return new T.Vector3(s.x,y+s.rise,s.z)
    }
    const start=point(a),finish=point(b)
    const direction=finish.clone().sub(start)
    tmp.position.lerpVectors(start,finish,.5)
    tmp.scale.set(radius,direction.length(),radius)
    tmp.quaternion.setFromUnitVectors(up,direction.normalize())
    tmp.updateMatrix()
    stays.push({matrix:tmp.matrix.clone(),color})
  }

  // Cajón central y plataformas laterales independientes. Las ménsulas y
  // travesaños se ven especialmente desde la bañera al cruzar el vano.
  block(0,road-1.85,0,length,3,15.6,steel)
  block(0,road-.45,0,length,.8,23.46,concrete)
  block(0,road-.05,0,length,.1,19,0x444950)
  block(0,road+.42,0,length,.84,.65,recess)
  for(const side of [-1,1]){
    const outer=side*18
    block(0,road-1.1,outer,length,1.8,5.2,steel)
    block(0,road-.35,outer,length,.6,7.1,concrete)
    block(0,road-.05,outer,length,.1,6.35,0x444950)
    for(const z of [9.3,14.65,21.35]){
      block(0,road+.38,z*side,length,.76,.33,edge)
      block(0,road+1.05,z*side,length,.12,.16,steel)
    }
    for(let x=-end+5;x<end;x+=12){
      block(x,road-1.15,side*11.6,.58,.72,8.4,steel)
      member([x,road-3,side*7.6],[x,road-1.3,side*15.8],.24,recess)
      block(x,road+.89,side*21.35,.15,.55,.15,steel)
    }
  }

  // Cross frames visible from underneath the main span.
  for(let x=-anchor;x<anchor;x+=6){
    block(x,road-3.45,0,.37,.47,16.2,recess)
    for(const sign of [-1,1]){
      member([x,road-3.5,0],[x+6,road-3.5,sign*7.6],.16,edge)
      member([x,road-3.5,sign*7.6],[x+6,road-3.5,0],.16,steel)
    }
  }
  for(const sign of [-1,1]){
    const x=tower*sign
    // Pilonos de hormigón con dintel alto, travesaño inferior y basamento.
    for(const z of [-7,7])support(x,z,13)
    block(x,.4,0,23,6.4,35,recess)
    block(x,4,0,19,1.8,32,concrete)
    block(x,road-5.9,0,8,5.2,26,concrete)
    block(x,top-10,0,6.8,5,26.4,concrete)
    block(x,top-12.6,0,6,.24,24,recess)
    for(const side of [-1,1]){
      const z=side*11.8
      block(x,24,z,9,40,5,concrete)
      block(x,(top+43)/2,z,7.2,top-43,4.4,concrete)
      block(x,top-.35,z,7.6,.7,4.8,edge)
      block(x,top+.28,z,.8,.56,.8,0xd6432b)
      block(x,road-3.8,side*17,5.4,3.6,10,concrete)
      member([x,road-13,z],[x,road-5.2,side*20],1.15,concrete)
      // Dos planos de tirantes por costado. El segundo sostiene la ampliación.
      for(const direction of [-1,1]){
        const reach=direction===sign?143:195
        for(let i=1;i<=10;i++){
          const u=i/10, foot=x+direction*reach*u
          const head=top-26+23*u
          member([x+direction*3.5,head,z],[foot,road,side*10.7],.15,0x919ca2)
          member([x+direction*3.5,head,side*13.85],[foot,road,side*20.9],.135,edge)
          block(foot,road+.4,side*20.9,1.9,.8,.58,steel)
        }
      }
    }
    // Pale expansion portals above the original transverse lintel.
    for(const side of [-1,1]){
      const z=side*15.4
      block(x,road+35,z,5.4,70,1.94,edge)
      if(side===1)block(x,top-1.1,0,3.8,2.2,32.7,edge)
      for(let n=0;n<8;n++){
        const h=1.1+2.8*(n/7)**2
        block(x,top-2.1-h/2,side*(1+2*n),3.65,h,2.04,edge)
      }
      for(let h=9;h<42;h+=4.4)block(x,h,side*11.8,9.04,.11,5.04,0x959991)
      block(x,1.42,side*12,23.28,1.7,9,0x4c5450)
    }
    // The end walls close the space down to the measured terrain.
    block(sign*end,road-11,0,6,19,43,recess)
    block(sign*end,road-1.89,0,7,3.1,43,concrete)
    // Viaductos de acceso. Las separaciones siguen siendo aproximadas.
    for(let i=0;i<=8;i++){
      const px=sign*(anchor+(end-anchor)*i/8)
      block(px,road-4.65,0,4.6,2.6,42,concrete)
      for(const side of [-1,1]){
        block(px,road-2.67,side*18,3.2,1.36,4.1,recess)
        block(px,20,side*8.6,4.1,45,4.5,concrete,true)
        support(px,side*8.6,5)
        block(px,.1,side*8.6,8.4,4.8,9.2,recess)
      }
    }
  }

  // Tres lotes de instancias para todo el puente, incluido el tráfico.
  const unit=new T.BoxGeometry()
  const material=new T.MeshStandardMaterial({roughness:.79})
  function batch(geometry:T.BufferGeometry,parts:Part[]){
    const mesh=new T.InstancedMesh(geometry,material,parts.length)
    parts.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new T.Color(color))
    })
    mesh.computeBoundingSphere()
    bridge.add(mesh)
  }
  batch(unit,boxes)
  batch(new T.CylinderGeometry(1,1,1,6,1,true),stays)

  // Simulación determinista. Una velocidad por carril evita adelantamientos
  // dentro del mismo carril. Cada vehículo consta de dos cajas.
  const vehicles:{start:number,z:number,speed:number,truck:boolean}[]=[]
  for(const sign of [-1,1]){
    for(const [lane,z] of [2.65,6.55,18].entries()){
      const count=[8,10,7][lane]
      for(let i=0;i<count;i++){
        vehicles.push({
          start:length*(i+.1+.17*lane+.3*Math.sin(i*7+lane+sign))/count,
          z:sign*z,speed:sign*[25,21,18][lane],truck:lane!==0 && i%4===1
        })
      }
    }
  }
  const traffic=new T.InstancedMesh(unit,material,vehicles.length*2)
  traffic.instanceMatrix.setUsage(T.DynamicDrawUsage)
  traffic.boundingSphere=new T.Sphere(new T.Vector3(0,road,0),end+12)
  const paints=[0x334860,0xedece5,0x993e36,0x414348,0xc2c4be,0xd6a653]
  vehicles.forEach(({truck},i)=>{
    traffic.setColorAt(i*2,new T.Color(paints[i%paints.length]))
    traffic.setColorAt(i*2+1,new T.Color(truck?0xe1e2db:0x34434b))
  })
  bridge.add(traffic)
  const vehicle=new T.Object3D()
  let lastTime=NaN
  function animate(time:number){
    if(time===lastTime)return
    lastTime=time
    vehicles.forEach(({start,z,speed,truck},i)=>{
      const x=T.MathUtils.euclideanModulo(start+time*speed,length)-end
      const dir=Math.sign(speed)
      const q=approach(x,z)
      vehicle.rotation.set(0,q.yaw,q.pitch,'YXZ')
      vehicle.scale.set(truck?10:4.5,truck?1.35:.85,truck?2.5:1.8)
      vehicle.position.set(q.x,road+q.rise+(truck ? .85 : .56),q.z)
      vehicle.updateMatrix()
      traffic.setMatrixAt(i*2,vehicle.matrix)
      vehicle.scale.set(truck?7.8:2.7,truck?2.3:.57,truck?2.5:1.65)
      vehicle.position.y=road+q.rise+(truck?2.67:1.27)
      vehicle.translateX(-dir*(truck?1:.2))
      vehicle.updateMatrix()
      traffic.setMatrixAt(i*2+1,vehicle.matrix)
    })
    traffic.instanceMatrix.needsUpdate=true
  }
  animate(0)
  return animate
}
