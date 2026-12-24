import {moonlit} from './daylight.ts'
import * as T from 'three/webgpu'
import {type State} from './sim.ts'
import {leap,type Visit} from './arroaces.ts'
import {foamSheet,foamTexture} from './spindrift.ts'
import {dolphin} from './dolphin.ts'

type Surface=(x:number,z:number)=>number|undefined

// Allocated only on first sighting. Six short-lived rings follow the exact
// water triangles while their centres remain at the point of contact.
export function bowVisitors(scene:T.Scene){
  const root=new T.Group()
  root.name='Arroaces a proa'
  scene.add(root)
  const pod=[dolphin(),dolphin(),dolphin(),dolphin(true)]
  for(const {body} of pod)root.add(body)
  const droplets=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),
    moonlit(new T.MeshBasicMaterial({color:0xd6eeee,transparent:true,opacity:.76,depthWrite:false})),6*26)
  droplets.frustumCulled=false
  const foam=new T.BufferGeometry(),n=32
  const coords=new T.BufferAttribute(new Float32Array(6*n*4),2)
  foam.setAttribute('uv',coords)
  const pos=new T.BufferAttribute(new Float32Array(6*n*6),3)
  const tint=new T.BufferAttribute(new Float32Array(6*n*8),4)
  foam.setAttribute('position',pos)
  foam.setAttribute('color',tint)
  const idx:number[]=[]
  for(let i=0;i<6*n;i++){
    const a=2*i,b=2*(i%n===n-1?i-n+1:i+1)
    idx.push(a,b,a+1,b,b+1,a+1)
  }
  foam.setIndex(idx)
  foamSheet(foam)
  const rings=new T.Mesh(foam,moonlit(new T.MeshBasicMaterial({
    map:foamTexture(),vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
  })))
  rings.name='Espuma de los arroaces'
  rings.frustumCulled=false
  root.add(rings,droplets)
  const centre=Array.from({length:6},()=>({x:0,z:0,time:-Infinity}))
  const dummy=new T.Object3D()
  let last:Visit|undefined
  function draw(s:State,visit:Visit|undefined,cx:number,cz:number,surfaceY:Surface){
    root.visible=!!visit
    if(last!==visit){
      last=visit
      for(const p of centre)p.time=-Infinity
    }
    if(!visit)return
    droplets.count=0
    for(const {body} of pod)body.visible=false
    const y=(x:number,z:number)=>surfaceY(x-cx,z-cz)??0
    let arcs=0
    for(let i=0;i<visit.count;i++){
      const {body,flex,gesture}=pod[visit.kind==='gaspar'?3:i]
      const v=leap(s,visit,i)
      body.visible=v.depth> -1.58
      if(body.visible){
        body.position.set(v.x,y(v.x,v.z)+v.depth,v.z)
        body.rotation.set(v.pitch,v.yaw,v.roll,'YXZ')
        body.scale.setScalar(v.scale)
        flex(v.phase,v.depth<.1?1:.45)
        gesture(0,v.depth>0?.5+.2*Math.sin(3*v.phase):.12)
      }
      for(let j=0;j<2;j++){
        const age=j?v.down:v.up
        if(age<0||age>1.51)continue
        const p=centre[i*2+j]
        if(Math.abs(s.time-age-p.time)>.01){
          p.time=s.time-age
          const velocity=v.cross?Math.hypot(4.62,s.speed):s.speed+1.21
          p.x=v.x+Math.sin(v.yaw)*velocity*age
          p.z=v.z+Math.cos(v.yaw)*velocity*age
        }
        const power=(v.cross?1.42:1)*(j?1:.72)*v.scale,fade=1-age/1.51
        for(let k=0;k<n;k++){
          const a=k*Math.PI*2/n
          const grain=.49+.28*Math.sin(12.3*k+7*a+age*3)+.23*Math.cos(5*a+i*9-age)
          const dx=Math.cos(a),dz=Math.sin(a)
          for(let edge=0;edge<2;edge++){
            const r=(.079+1.39*age+.19*grain+edge*(.14+.33*grain))*power
            const x=p.x+r*dx,z=p.z+r*dz
            const l=arcs*2*n+2*k+edge
            pos.setXYZ(l,x,y(x,z)+.032,z)
            coords.setXY(l,edge?.87:.18,.12*Math.sin(a*3)+.62*grain+age*.4)
            tint.setXYZW(l,.78,.92,.93,fade*grain*(edge?.44:1))
          }
        }
        arcs++
        if(age>.84)continue
        for(let k=0;k<26;k++){
          const a=2.399*k+i,r=(.2+age*(.8+k%5*.39))*power
          const x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
          const h=.06+age*((1.09+(k%9)*.29)*power-4.905*age)
          if(h<=0)continue
          dummy.position.set(x,y(x,z)+h,z)
          const size=fade*(.035+.009*(k%6))*power
          dummy.scale.set(size,size*1.92,size)
          dummy.rotation.set(.36*Math.sin(a),0,-.36*Math.cos(a))
          dummy.updateMatrix()
          droplets.setMatrixAt(droplets.count++,dummy.matrix)
        }
      }
    }
    rings.visible=arcs>0
    if(arcs){
      pos.needsUpdate=tint.needsUpdate=coords.needsUpdate=true
      foam.setDrawRange(0,arcs*6*n)
    }
    droplets.visible=droplets.count>0
    if(droplets.visible)droplets.instanceMatrix.needsUpdate=true
  }
  return draw
}
