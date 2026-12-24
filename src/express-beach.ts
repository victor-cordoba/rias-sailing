import * as T from 'three/webgpu'
import {batch} from './deck.ts'
import {nightRocks} from './express-rocks.ts'
import {species,stand} from './trees.ts'
import {noise} from './noise.ts'
import {attribute,texture} from 'three/tsl'
import {lampBloom} from './express-sky.ts'
import {flareLight,lampFalloff,sandMap,shoreFinish,wetStone} from './express-scenery.ts'
import {goal,pierX} from './express.ts'

const smooth=T.MathUtils.smoothstep
// Hand flares planted by the reception mark both ends of the landing. Beach
// coordinates: metres along the sand and inland from the finish.
export const beacons=[[-10.4,12.6],[10.4,12.6]] as const

// Invented cove, independent of the terrain and sea level in free sailing.
// Local x runs along the beach, d inland from the end of the race.
export function inletFloor(x:number,d:number){
  const side=smooth(Math.abs(x),19,66),dunes=smooth(d,23,46)
  const bank=side*(15+7*Math.sin(x*.08))
  const stone=noise(x*.046,d*.047),breaks=noise(x*.24,d*.13)
  const rise=Math.max(side,dunes)
  const toe=d-10+bank+rise*(stone-.4)*11
  const base=Math.max(-3,Math.min(1,toe*.165))
  const slope=smooth(toe,2,62)*(.45+.55*dunes)
  const y=base+rise*(slope*(4+22*stone+6*breaks)+.72*breaks-.32)
    +smooth(d,39,131)*(27+16*Math.sin(x*.046)+noise(x*.023,d*.021)*31)
  return y
}

export function landingBeach(scene:T.Scene,pieces?:T.BufferGeometry[]){
  const group=new T.Group()
  group.name='Praia do Rechupe · ficción'
  group.position.set(pierX,0,-goal)
  scene.add(group)
  const nx=176,ny=77,bed=new T.PlaneGeometry(1,1,nx,ny).rotateX(-Math.PI/2)
  const pos=bed.attributes.position,colour=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const grey=new T.Color(0x736857),sand=new T.Color(0xd4ab78),foam=new T.Color(0xc4d9d9)
  const turf=new T.Color(0x375645),c=new T.Color()
  const headlights=new T.BufferAttribute(new Float32Array(pos.count),1)
  const signal=new T.BufferAttribute(new Float32Array(pos.count),1)
  for(let j=0,k=0;j<=ny;j++){
    const v=1-j/ny
    for(let i=0;i<=nx;i++,k++){
      const u=i*2/nx-1,x=45*u+231*u**5,d=-13+61*v+197*v**5
      const y=inletFloor(x,d),grain=noise(x*1.17,d*.67)
      pos.setXYZ(k,x,y,-d)
      bed.attributes.uv.setXY(k,x/5.4,(d+.49*y)/4.6)
      c.copy(grey).lerp(sand,smooth(y,-.04,.68)).lerp(turf,smooth(y+grain,1.63,4.62))
      c.multiplyScalar(.65+.4*grain).lerp(foam,.28*(1-smooth(Math.abs(y),.04,.32)))
      // Static tyre ruts, contact shadows and four overlapping beams.
      // Car lamps in express-view sit 2.591 m ahead of the rack centre.
      const lateral=Math.abs(x)-4,rut=Math.abs(Math.abs(lateral)-1.03)
      const shadow=(1-smooth(Math.abs(lateral),.63,1.94))*(1-smooth(Math.abs(d-19),2.1,3.16))
      c.multiplyScalar((1-.79*shadow)*(1-.31*(1-smooth(rut,.08,.35))*smooth(d,17,19)))
      const reach=19-2.591-d
      if(reach>0&&reach<9){
        const spread=.46+reach*.246
        const beam=(r:number)=>1-smooth(Math.abs(r),0,spread)
        headlights.setX(k,(beam(lateral-1.032)+beam(lateral+1.032))*smooth(reach,0,1.9)*(1-smooth(reach,2.5,9)))
      }
      colour.setXYZ(k,c.r,c.g,c.b)
      let red=0
      for(const [fx,fd] of beacons)red+=1/(1+.34*((x-fx)**2+(d-fd)**2))**1.35
      signal.setX(k,red*smooth(y,-.35,.05))
    }
  }
  bed.setAttribute('color',colour)
  bed.setAttribute('headlights',headlights)
  bed.setAttribute('signal',signal)
  bed.computeVertexNormals()
  const grit=sandMap()
  const ground=new T.Mesh(bed,shoreFinish(grit))
  group.add(ground)
  const pose=new T.Object3D()
  const rocks=nightRocks(pieces),stone=rocks.material??wetStone(),each=240/rocks.large.length
  const reef=rocks.large.map(r=>new T.InstancedMesh(r.shape,stone,each))
  let seed=281712
  const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  for(let i=0;i<240;i++){
    const sign=i%2?1:-1,x=sign*(20+100*rnd()),d=-1+27*rnd()
    const scale=1.2+5.1*rnd()
    pose.position.set(x,inletFloor(x,d)+.03,d*-1)
    pose.rotation.set(.37*rnd(),i*2.44,.5*rnd())
    pose.scale.set(scale*1.44,scale*.9,scale)
    pose.updateMatrix()
    reef[i%reef.length].setMatrixAt(Math.floor(i/reef.length),pose.matrix)
    reef[i%reef.length].setColorAt(Math.floor(i/reef.length),c.setHex(i%3?0x75756c:0x898079))
  }
  const sites:{x:number,z:number,y:number,w:number,h:number}[]=[]
  for(let i=0;i<480;i++){
    const x=270*(rnd()-.5),d=29+rnd()*66
    if(Math.abs(x+38)<6&&d<43)continue
    const w=4.6+rnd()*8,h=w*(.95+rnd()*.3)
    sites.push({x,z:-d,y:inletFloor(x,d)-.05*h,w,h})
  }
  const grove=stand(),woods=new T.InstancedMesh(species(grove.geometry,sites.map(s=>({x:s.x+pierX,z:s.z-goal})),s=>Math.floor(3.999*noise(s.x/23,s.z/19))),grove.material,sites.length)
  grove.geometry.dispose()
  pose.rotation.set(0,0,0)
  sites.forEach((s,i)=>{
    pose.position.set(s.x,s.y,s.z)
    pose.scale.set(s.w,s.h,s.w)
    pose.updateMatrix()
    woods.setMatrixAt(i,pose.matrix)
    woods.setColorAt(i,c.setHex(i%3?0x8ca69c:0xb4b8a8))
  })
  group.add(...reef,woods)
  const masonry=batch(group,.025,.84)
  const lightX=-38,lightZ=-32,y=inletFloor(lightX,-lightZ)
  masonry.disc(lightX,y-.65,lightZ,1.96,12.92,0xf1ecdb)
  masonry.disc(lightX,y+8.9,lightZ,2,1.88,0x9f4435)
  masonry.disc(lightX,y+12,lightZ,2.44,.54,0x384556)
  masonry.disc(lightX,y+14.3,lightZ,1.64,.51,0x803b2d)
  masonry.disc(lightX,y+14.81,lightZ,.16,1.43,0x273647)
  masonry.disc(lightX,y-.5,lightZ,2.21,1.43,0x655f58)
  for(let j=0;j<3;j++){
    masonry.box(lightX,y+2.48+j*2.53,lightZ+1.93,.62,1.24,.12,0x20283a)
    masonry.box(lightX,y+1.83+j*2.53,lightZ+1.95,.81,.13,.36,0x9b9080)
  }
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9
    masonry.disc(lightX+1.23*Math.sin(a),y+12.5,lightZ+1.23*Math.cos(a),.084,1.83,0x30465a)
    const b=(i+1)*Math.PI*2/9
    const px=lightX+2.21*Math.sin(a),pz=lightZ+2.21*Math.cos(a)
    masonry.disc(px,y+12.5,pz,.046,.78,0x243949)
    masonry.rod([px,y+13.28,pz],[lightX+2.21*Math.sin(b),y+13.28,lightZ+2.21*Math.cos(b)],.046,0x243949)
  }
  masonry.finish()
  const lantern=new T.Mesh(new T.CylinderGeometry(1.16,1.16,1.89,14),new T.MeshBasicMaterial({color:0xffda8f}))
  lantern.position.set(lightX,y+13.41,lightZ)
  group.add(lantern)
  // One transparent batch with depth testing. Only the first two
  // instances pulse, the cars keep their position and intensity.
  const falloff=lampFalloff()
  const flare=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:falloff,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),6)
  flare.name='Rechupe · luz de llegada'
  pose.rotation.set(0,0,0)
  let index=0
  function glow(x:number,h:number,z:number,w:number,b:number){
    pose.position.set(x,h,z)
    pose.scale.set(w,b,1)
    pose.updateMatrix()
    flare.setMatrixAt(index,pose.matrix)
    flare.setColorAt(index++,c.setHex(0xffc27b))
  }
  glow(lightX,y+13.41,lightZ+1.43,21,18)
  glow(lightX,y+13.41,lightZ+1.44,8,6)
  for(const sign of [-1,1])for(const offset of [-1,1]){
    glow(sign*4+offset*1.032,2.075,-16.31,4.62,3.44)
  }
  group.add(flare)
  // Two burning sticks, the heart of the flame and its red smoke. The smoke
  // drifts to leeward and is lit from below, visible from the last bend.
  const sticks=batch(group,.1,.7)
  const feet=beacons.map(([x,d])=>[x,inletFloor(x,d),-d] as const)
  for(const [x,h,z] of feet)sticks.rod([x,h-.1,z],[x+.07,h+.86,z+.05],.028,0x7c1f1a)
  sticks.finish()
  const bloom=lampBloom(),puffs=26
  const smokeShape=new T.PlaneGeometry(),density=new T.InstancedBufferAttribute(new Float32Array(2*puffs),1)
  smokeShape.setAttribute('density',density)
  const smokeSkin=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false})
  smokeSkin.opacityNode=texture(falloff).a.mul(attribute('density','float'))
  const smoke=new T.InstancedMesh(smokeShape,smokeSkin,2*puffs)
  smoke.name='Rechupe · humo de bengala'
  smoke.frustumCulled=false
  const fire=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:bloom,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}),4)
  fire.name='Rechupe · bengalas'
  fire.frustumCulled=false
  group.add(smoke,fire)
  function burn(distance:number,t:number){
    // Keep the flame legible at half a mile without a marker on the screen.
    const away=Math.max(0,goal-distance),far=smooth(away,60,700)
    let level=0
    feet.forEach(([x,h,z],i)=>{
      const pulse=.82+.12*Math.sin(t*23+i*2)+.1*Math.sin(t*41+i*5)*Math.sin(t*7+i)
      level+=pulse*.5
      for(let j=0;j<2;j++){
        pose.position.set(x+.07,h+.98,z+.06+j*.02)
        pose.rotation.set(0,0,.13*Math.sin(t*31+i))
        const w=(j?1.35:5.6)*pulse*(1+far*(j?4.6:5.4))
        pose.scale.set(w,w,1)
        pose.updateMatrix()
        fire.setMatrixAt(2*i+j,pose.matrix)
        fire.setColorAt(2*i+j,c.setRGB(...(j?[7,3.3,2.5]:[2.9,.31,.12]) as [number,number,number]).multiplyScalar(pulse))
      }
      for(let j=0;j<puffs;j++){
        const u=(t*.075+j/puffs)%1,k=i*puffs+j,s=.7+u*7.8
        const wind=u*u*9+.6*Math.sin(j*2.4+u*5)*u*3
        pose.position.set(x+.07+wind,h+1.1+u*15-u*u*4,z-.12-.05*j/puffs)
        pose.rotation.set(0,0,j*2.4+u*1.7)
        pose.scale.set(s,s*1.1,1)
        pose.updateMatrix()
        smoke.setMatrixAt(k,pose.matrix)
        const glow=(1-u)**3
        smoke.setColorAt(k,c.setRGB(.055+1.15*glow*pulse,.032+.13*glow,.034+.07*glow))
        density.setX(k,.72*smooth(u,0,.05)*(1-u)**1.2)
      }
    })
    flareLight.value=level
    for(const mesh of [smoke,fire]){
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor!.needsUpdate=true
    }
    density.needsUpdate=true
  }
  function draw(distance:number,t:number){
    group.visible=goal-distance<920
    if(!group.visible)return
    burn(distance,t)
    const pulse=Math.max(0,Math.cos(2.1*t))**16
    lantern.material.color.setHex(0xffdb9a).multiplyScalar(.52+2.27*pulse)
    flare.setColorAt(0,c.setHex(0xffc97a).multiplyScalar(.43+1.17*pulse))
    flare.setColorAt(1,c.setHex(0xffedc1).multiplyScalar(.68+1.45*pulse))
    flare.instanceColor!.needsUpdate=true
  }
  function dispose(){
    scene.remove(group)
    for(const mesh of group.children){
      if(mesh instanceof T.Mesh){
        mesh.geometry.dispose()
        if(mesh!==woods)for(const m of [mesh.material].flat())m.dispose()
      }
    }
    smoke.dispose();fire.dispose();bloom.dispose()
    grit.dispose()
    falloff.dispose()
    flare.dispose()
    woods.dispose()
    for(const mesh of reef)mesh.dispose()
  }
  return {draw,dispose}
}
