import * as T from 'three/webgpu'
import {materialColor,positionWorld,smoothstep,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'
import {approach} from './approach.ts'
import {rande as centre,halfSpan,type Obstacle} from './navigation.ts'

// Reprojected to the same local grid as the PNOA tiles. See GEODATA.md.
// Nominal dimensions from https://es.wikipedia.org/wiki/Puente_de_Rande
// Geometry, heights, access spans and traffic remain illustrative.
const length=1558, top=118.6
const road=48.4, end=length/2, tower=halfSpan, anchor=tower+147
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
  const boxes:Part[]=[], stays:Part[]=[], flood:Part[]=[], marked:Part[]=[]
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
  function member(a:Point,b:Point,radius:number,color:number,list=stays){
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
    list.push({matrix:tmp.matrix.clone(),color})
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
  // In the oblique view from shore the pale widening portal frames a
  // second, lower concrete lintel. Its soffit is a curve, not a staircase.
  // Shape in local Z/Y, extruded along the road and shared by both towers.
  const porcelain=0xf4f4ee
  const cap=new T.Shape()
  cap.moveTo(-16.37,0)
  cap.lineTo(16.37,0)
  cap.lineTo(16.37,-6.84)
  cap.quadraticCurveTo(0,1.38,-16.37,-6.84)
  cap.closePath()
  const portalGeometry=new T.ExtrudeGeometry(cap,{depth:5.62,bevelEnabled:false,curveSegments:24})
  // After dark the deck projectors wash the new stays and the pale portals.
  // The four outermost stays are the brightest. Source noted in GEODATA.md.
  function washed(power:number,reach:number){
    const m=new T.MeshStandardNodeMaterial({color:porcelain,roughness:.66})
    const fade=smoothstep(road-6,road+reach,positionWorld.y).oneMinus().mul(.85).add(.15)
    m.emissiveNode=materialColor.rgb.mul(vec3(.9,.95,1)).mul(fade).mul(power).mul(nightfall)
    return m
  }
  const finish=washed(.1,90)
  const arches=new T.InstancedMesh(portalGeometry,finish,2)
  arches.name='Rande · pórticos de ampliación'
  bridge.add(arches)
  for(const sign of [-1,1]){
    const x=tower*sign
    const transform=new T.Matrix4().makeRotationY(-Math.PI/2)
    transform.setPosition(x+2.81,top+.32,0)
    arches.setMatrixAt(sign<0?0:1,transform)
    // Pilonos de hormigón con dintel alto, travesaño inferior y basamento.
    for(const z of [-7,7])support(x,z,13)
    // The two large circles leave the corners of the footing open.
    for(const u of [-9,9])for(const z of [-15,15])support(x+u,z,3.5)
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
          member([x+direction*3.5,head,z],[foot,road,side*10.7],.15,0x53606a)
          const upper:Point=[x+direction*2.6,head,side*15.4]
          const lower:Point=[foot,road,side*20.9]
          member(upper,lower,.157,porcelain,i===10?marked:flood)
          // Short ferrule aligned with the stay rather than vertical.
          const t=3.45/Math.hypot(upper[0]-foot,head-road,upper[2]-lower[2])
          member(lower,[foot+(upper[0]-foot)*t,road+(head-road)*t,
            lower[2]+(upper[2]-lower[2])*t],.286,0x4d5960)
          block(foot,road+.4,side*20.9,1.9,.8,.58,steel)
        }
      }
    }
    // Pale expansion portals above the original transverse lintel.
    for(const side of [-1,1]){
      const z=side*15.4
      block(x,road+32.5,z,5.4,65,1.94,porcelain)
      block(x,road+32.5,side*14.21,5.22,65,.4,0x4f5659)
      for(const face of [-1,1]){
        for(let h=51.2;h<top-3;h+=5.2)block(x+face*3.61,h,side*11.8,.08,.11,4.4,0x898e89)
        block(x+face*4.49,24,side*11.8,.13,38,.52,0x92978e)
        if(side>0)block(x+face*11.62,1.26,0,.43,1.24,33,0x535b50)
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

  // Cuatro lotes de instancias incluyendo los dos pórticos y el tráfico.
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
  const strand=new T.CylinderGeometry(1,1,1,6,1,true)
  batch(strand,stays)
  for(const [parts,light] of [[flood,washed(.22,60)],[marked,washed(.9,110)]] as const){
    const mesh=new T.InstancedMesh(strand,light,parts.length)
    parts.forEach(({matrix},i)=>mesh.setMatrixAt(i,matrix))
    mesh.computeBoundingSphere()
    bridge.add(mesh)
  }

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
