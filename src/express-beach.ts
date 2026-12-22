import * as T from 'three/webgpu'
import {batch} from './deck.ts'
import {outcrop} from './granite.ts'
import {noise} from './noise.ts'
import {lampFalloff,pineMap,sandMap,shoreFinish,wetStone} from './express-scenery.ts'
import {goal,pierX} from './express.ts'

const smooth=T.MathUtils.smoothstep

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

export function landingBeach(scene:T.Scene){
  const group=new T.Group()
  group.name='Praia do Rechupe · ficción'
  group.position.set(pierX,0,-goal)
  scene.add(group)
  const nx=176,ny=77,bed=new T.PlaneGeometry(1,1,nx,ny).rotateX(-Math.PI/2)
  const pos=bed.attributes.position,colour=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const grey=new T.Color(0x736857),sand=new T.Color(0xd4ab78),foam=new T.Color(0xc4d9d9)
  const turf=new T.Color(0x375645),c=new T.Color()
  const headlights=new T.BufferAttribute(new Float32Array(pos.count),1)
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
    }
  }
  bed.setAttribute('color',colour)
  bed.setAttribute('headlights',headlights)
  bed.computeVertexNormals()
  const grit=sandMap(),pine=pineMap()
  const ground=new T.Mesh(bed,shoreFinish(grit))
  group.add(ground)
  const pose=new T.Object3D()
  const reef=new T.InstancedMesh(outcrop(),wetStone(),240)
  const scrub=new T.InstancedMesh(new T.PlaneGeometry(),
    new T.MeshLambertMaterial({map:pine,side:T.DoubleSide,alphaTest:.29}),960)
  scrub.count=0
  let seed=281712
  const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  for(let i=0;i<reef.count;i++){
    const sign=i%2?1:-1,x=sign*(20+100*rnd()),d=-1+27*rnd()
    const scale=1.2+5.1*rnd()
    pose.position.set(x,inletFloor(x,d)+.03,d*-1)
    pose.rotation.set(.37*rnd(),i*2.44,.5*rnd())
    pose.scale.set(scale*1.44,scale*.9,scale)
    pose.updateMatrix()
    reef.setMatrixAt(i,pose.matrix)
    reef.setColorAt(i,c.setHex(i%3?0x75756c:0x898079))
  }
  for(let i=0;i<480;i++){
    const x=270*(rnd()-.5),d=29+rnd()*66
    if(Math.abs(x+38)<6&&d<43)continue
    const w=3.2+rnd()*7,h=w*(1.17+rnd()*.62)
    pose.position.set(x,inletFloor(x,d)+.38*h,-d)
    for(let j=0;j<2;j++){
      pose.rotation.set(0,i*2.39+j*1.57,0)
      pose.scale.set(w,h,1)
      pose.updateMatrix()
      scrub.setColorAt(scrub.count,c.setHex(i%3?0xacc4ad:0xd9d7b6))
      scrub.setMatrixAt(scrub.count++,pose.matrix)
    }
  }
  group.add(reef,scrub)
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
  function draw(distance:number,t:number){
    group.visible=goal-distance<920
    if(!group.visible)return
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
        mesh.material.dispose()
      }
    }
    pine.dispose()
    grit.dispose()
    falloff.dispose()
    flare.dispose()
    scrub.dispose()
    reef.dispose()
  }
  return {draw,dispose}
}
