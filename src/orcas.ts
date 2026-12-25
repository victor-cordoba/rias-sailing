import * as T from 'three/webgpu'
import {skyShare} from './daylight.ts'
import {fleet} from './fleet.ts'
import {model} from './models.ts'
import {rad,type State} from './sim.ts'
import type {Visit} from './arroaces.ts'
import {shoves,swim} from './orca-visit.ts'
import {puff,splashes} from './splash.ts'

type Surface=(x:number,z:number)=>number|undefined
const blend=T.MathUtils.smoothstep

// One whale over the shared model: its own vertices, so the tail can beat.
// The model comes nose to +Z; here the nose looks to -Z, like the dolphins.
function whale(source:T.Object3D){
  const body=new T.Group()
  body.name='Orca'
  const parts:{at:T.BufferAttribute,normal:T.BufferAttribute,rest:Float32Array,flat:Float32Array}[]=[]
  const v=new T.Vector3()
  source.updateMatrixWorld(true)
  source.traverse(o=>{
    const mesh=o as T.Mesh
    if(!mesh.isMesh)return
    const from=mesh.geometry,p=from.getAttribute('position'),nrm=from.getAttribute('normal')
    const rest=new Float32Array(p.count*3),flat=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      rest.set([-v.x,v.y,-v.z],3*i)
      v.fromBufferAttribute(nrm,i).transformDirection(mesh.matrixWorld)
      flat.set([-v.x,v.y,-v.z],3*i)
    }
    const geo=new T.BufferGeometry()
    const at=new T.BufferAttribute(rest.slice(),3),normal=new T.BufferAttribute(flat.slice(),3)
    geo.setAttribute('position',at)
    geo.setAttribute('normal',normal)
    geo.setAttribute('uv',from.getAttribute('uv'))
    geo.setIndex(from.getIndex())
    geo.boundingSphere=new T.Sphere(new T.Vector3(),3.9)
    const part=new T.Mesh(geo,mesh.material)
    part.castShadow=true
    body.add(part)
    parts.push({at,normal,rest,flat})
  })
  // The peduncle beats up and down and the flukes take their own angle.
  function flex(phase:number,power:number){
    const a=Math.sin(phase)*.36*power,b=Math.cos(phase)*.3*power
    for(const {at,normal,rest,flat} of parts){
      for(let i=0;i<at.count;i++){
        const k=3*i,z=rest[k+2],w=blend(z,.1,3.05)
        if(!w)continue
        const t=blend(z,2.3,2.8)
        at.setY(i,rest[k+1]+w*a+b*t*(z-2.55))
        const slope=1.9*Math.sqrt(w)*(1-Math.sqrt(w))*a+t*b
        const nx=flat[k],ny=flat[k+1],nz=flat[k+2]-slope*ny
        const length=Math.hypot(nx,ny,nz)||1
        normal.setXYZ(i,nx/length,ny/length,nz/length)
      }
      at.needsUpdate=normal.needsUpdate=true
    }
  }
  return {body,flex}
}

/** Bull, cow and calf. Allocated on the first sighting; the model arrives
    a moment later and until then nothing is drawn. */
export function orcaPod(scene:T.Scene){
  const root=new T.Group()
  root.name='Orcas'
  scene.add(root)
  const pod:ReturnType<typeof whale>[]=[]
  model('orca').then(source=>{
    for(let i=0;i<3;i++){
      const one=whale(source)
      one.body.visible=false
      pod.push(one)
      root.add(one.body)
    }
  }).catch(()=>{})
  const water=splashes(7,'Rompientes de las orcas')
  root.add(water.group)
  const mist=puff(),puffs=5
  const blows=Array.from({length:3},()=>({x:0,z:0,time:-Infinity,
    sprites:Array.from({length:puffs},()=>{
      const sprite=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false,opacity:0}))
      sprite.visible=false
      root.add(sprite)
      return sprite
    })}))
  let last:Visit|undefined
  function draw(s:State,visit:Visit|undefined,cx:number,cz:number,surfaceY:Surface){
    root.visible=!!visit
    if(last!==visit){
      last=visit
      water.clear()
      for(const b of blows)b.time=-Infinity
    }
    if(!visit)return
    const y=(x:number,z:number)=>surfaceY(x-cx,z-cz)??0
    const h=s.heading*rad,sn=Math.sin(h),cs=Math.cos(h)
    const t=s.time-visit.start
    for(let i=0;i<visit.count;i++){
      const v=swim(s,visit,i),one=pod[i]
      const level=y(v.x,v.z)
      if(one){
        one.body.visible=v.depth>-3.4*v.scale
        if(one.body.visible){
          one.body.position.set(v.x,level+v.depth,v.z)
          one.body.rotation.set(v.pitch,v.yaw,v.roll,'YXZ')
          one.body.scale.setScalar(v.scale)
          one.flex(v.phase,v.depth>.3?.5:1)
        }
      }
      // White water where the back comes up and where a breach lands.
      const pace=s.speed+1
      for(let j=0;j<2;j++){
        const age=j?v.down:v.up
        if(age<0||age>.4)continue
        water.burst(2*i+j,v.x-sn*pace*age,v.z+cs*pace*age,s.time-age,v.power*(!j&&v.power>1?.6:1),sn*pace,-cs*pace)
      }
      // The blow hangs where it was breathed out and the boat sails on.
      const b=blows[i]
      if(v.blow>=0&&v.blow<.3&&s.time-b.time>2.6){
        const nose=1.75*v.scale
        b.x=v.x+Math.sin(-v.yaw)*nose
        b.z=v.z-Math.cos(-v.yaw)*nose
        b.time=s.time-v.blow
      }
      const age=s.time-b.time,life=2.3
      for(let k=0;k<puffs;k++){
        const sprite=b.sprites[k],q=(k+1)/puffs
        sprite.visible=age>=0&&age<life
        if(!sprite.visible)continue
        const rise=2.9*v.scale*q*(1-Math.exp(-age*2.6))
        const size=v.scale*(.3+.4*q+(.45+.5*q)*age)
        sprite.position.set(b.x+.25*q*age*Math.sin(k*2.4),y(b.x,b.z)+.25+rise,b.z+.25*q*age*Math.cos(k*2.4))
        sprite.scale.set(size,size*1.2,1)
        const paint=sprite.material
        paint.opacity=.42*Math.min(1,age*7)*(1-age/life)**1.3
        paint.color.setScalar(skyShare.value)
      }
    }
    if(visit.rough){
      // Each shove boils the water under the counter.
      const aft=fleet[s.boat].length/2+.3
      for(const at of shoves){
        const age=t-at
        if(age>=0&&age<.4)water.burst(6,s.x-aft*sn,s.z+aft*cs,s.time-age,1.5,sn*s.speed,-cs*s.speed)
      }
    }
    water.draw(s.time,y)
  }
  return draw
}
