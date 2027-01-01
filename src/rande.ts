import * as T from 'three/webgpu'
import {materialColor,positionWorld,smoothstep,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'
import {approach} from './approach.ts'
import {roadTraffic as vehicles,roadLength as length,roadY as road,trafficX} from './rande-traffic.ts'
import {pylonTop as top,portalTop,sidePostTop} from './rande-elevacion.ts'
import {buildSoffit} from './rande-detail.ts'
import {bridgeFinishes,pierSection} from './rande-detail-surface.ts'
import {rande as centre,halfSpan,type Obstacle} from './navigation.ts'

// Reprojected to the same local grid as the PNOA tiles. See GEODATA.md.
// Road elevation, access spans and traffic remain illustrative.
const end=length/2, tower=halfSpan, anchor=tower+147
const rad=Math.PI/180
type Point=[number,number,number]
type Part={matrix:T.Matrix4,color:number}

export function buildRande(scene:T.Scene,obstacles:Obstacle[]){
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
  const boxes:Part[]=[], piers:Part[]=[], stays:Part[]=[], flood:Part[]=[], marked:Part[]=[]
  const tmp=new T.Object3D(), up=new T.Vector3(0,1,0)
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,column=false,parts=boxes){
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
    parts.push({matrix:tmp.matrix.clone(),color})
  }
  function pier(x:number,y:number,z:number,w:number,h:number,d:number,color=concrete,column=false){
    block(x,y,z,w,h,d,color,column,piers)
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

  const finishes=bridgeFinishes()
  buildSoffit(bridge,tower,anchor,finishes.steel)
  block(0,road-.45,0,length,.8,23.46,concrete)
  block(0,road-.05,0,length,.1,19,0x444950)
  block(0,road+.42,0,length,.84,.65,recess)
  for(const side of [-1,1]){
    const outer=side*18
    block(0,road-.35,outer,length,.6,7.1,concrete)
    block(0,road-.05,outer,length,.1,6.35,0x444950)
    for(const z of [9.3,14.65,21.35]){
      const rail=z===21.35?0x275d8b:steel
      block(0,road+.38,z*side,length,.76,.33,z===21.35?rail:edge)
      block(0,road+1.05,z*side,length,.12,.16,rail)
      for(let x=-end+5;x<end;x+=8)block(x,road+.88,z*side,.14,.34,.14,rail)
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
    transform.setPosition(x+2.81,portalTop,0)
    arches.setMatrixAt(sign<0?0:1,transform)
    // Pilonos de hormigón con dintel alto, travesaño inferior y basamento.
    for(const z of [-7,7])support(x,z,13)
    // The two large circles leave the corners of the footing open.
    for(const u of [-9,9])for(const z of [-15,15])support(x+u,z,3.5)
    pier(x,.4,0,23,6.4,35,0xaaa99e)
    pier(x,3.72,0,22.84,.24,34.74,0x8d8d80)
    pier(x,4.37,0,21,1.06,33.2)
    pier(x,road-6.08,0,8,4.84,26)
    pier(x,top-10,0,6.8,5,26.4)
    block(x,top-12.6,0,6,.24,24,recess)
    for(const side of [-1,1]){
      const z=side*11.8
      pier(x,24.45,z,9,39.1,5)
      pier(x,(top+44)/2,z,7.2,top-44,4.4)
      block(x,top-.35,z,7.6,.7,4.8,edge)
      block(x,top+.28,z,.8,.56,.8,0xd6432b)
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
      const y=(road+sidePostTop)/2,height=sidePostTop-road
      block(x,y,z,5.4,height,1.94,porcelain)
      block(x,y,side*14.21,5.22,height,.4,0x4f5659)
      for(const face of [-1,1]){
        block(x+face*4.49,24,side*11.8,.13,38,.36,0x8b8a82)
        for(const station of [4.1,9.7,13.85]){
          block(x+face*11.53,1.06,side*station,.16,5,.21,0x585955)
        }
      }
      for(let h=9;h<42;h+=4.4)pier(x,h,side*11.8,9.03,.076,5.03,0x898a81)
      for(let h=51.2;h<top-3;h+=5.2)pier(x,h,side*11.8,7.23,.08,4.43,0x979990)
      // Baranda de inspección en el borde exterior de la plataforma.
      for(const h of [5.44,5.96])block(x,h,side*16.1,18.2,.08,.08,steel)
      for(let u=-9;u<=9;u+=1.5)block(x+u,5.42,side*16.1,.08,1.08,.08,steel)
    }
    // Diafragma de transición entre el cajón del acceso y las vigas.
    block(sign*anchor,road-2.25,0,.46,2.8,22,steel)
    // The end walls close the space down to the measured terrain.
    block(sign*end,road-11,0,6,19,43,recess)
    block(sign*end,road-1.89,0,7,3.1,43,concrete)
    // Viaductos de acceso. Las separaciones siguen siendo aproximadas.
    for(let i=0;i<=8;i++){
      const px=sign*(anchor+(end-anchor)*i/8)
      const extra=i===0?2.2:0
      pier(px,road-4.78-extra/2,0,4.6,2.28+extra,42)
      for(const side of [-1,1]){
        block(px,road-2.86,side*18,3.2,1.56,4.1,recess)
        pier(px,20-extra/2,side*8.6,4.1,45-extra,4.5,concrete,true)
        support(px,side*8.6,5)
        pier(px,.1,side*8.6,8.4,4.8,9.2,0xa0a193)
      }
    }
  }

  // Lotes compartidos de los accesos, pilonos y tirantes.
  const unit=new T.BoxGeometry()
  const material=new T.MeshStandardMaterial({roughness:.79})
  function batch(geometry:T.BufferGeometry,parts:Part[],finish:T.Material=material){
    const mesh=new T.InstancedMesh(geometry,finish,parts.length)
    parts.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new T.Color(color))
    })
    mesh.computeBoundingSphere()
    bridge.add(mesh)
    return mesh
  }
  batch(pierSection(),piers,finishes.concrete).name='Rande · hormigón de las pilas'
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
      const x=trafficX(start,speed,time)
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
  return Object.assign(animate,{structure:bridge})
}
