import * as T from 'three/webgpu'
import {batch} from './deck.ts'
import {gateX,gates,pickupRadius,rafts,type Run} from './express.ts'
import {nightWater} from './express-sea.ts'

// Two batches per model. Clones share all buffers, including the lights.
function floatingMark(name:string,colour:number){
  const group=new T.Group()
  group.name=name
  const body=batch(group,.04,.66),lights=batch(group,.08,.31)
  function finish(){
    body.finish()
    lights.finish()
    const lamp=group.children[1] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    lamp.material.emissive.setHex(colour)
    lamp.material.emissiveIntensity=1.8
    return group
  }
  return {body,lights,finish}
}

function musselRaft(w:number,h:number){
  const {body,lights,finish}=floatingMark('Augacero · batea',0xff6116)
  const timber=0x9c663c,tar=0x172334,rope=0xc5a579
  // Two rows of drums support a lattice of eucalyptus timbers. Short
  // lengths of the suspended mussel ropes are visible between the floats.
  for(const s of [-1,1]){
    const x=s*(w-1.3)
    for(const z of [-h+2,0,h-2]){
      body.rod([x,.06,z-1.8],[x,.06,z+1.8],.71,tar)
      for(const k of [-1,1]){
        const a=z+k*1.14
        body.rod([x,.06,a-.11],[x,.06,a+.11],.728,0xd66b28)
      }
    }
    body.box(x,.76,0,.57,.37,h*2,timber)
    for(const k of [-1,1]){
      const z=k*(h-.55)
      body.disc(x,1.23,z,.128,1.18,0xe29226)
      body.disc(x,1.6,z,.14,.32,0xe5e2c4)
      lights.disc(x,2.41,z,.32,.57,0xffb84b)
    }
  }
  for(let i=-5;i<=5;i++){
    const z=i*(h-.55)/5
    body.box(0,1.09,z,w*2,.31,.37,i%2?0xd79556:timber)
    for(let j=-3;j<=3;j++){
      const x=j*1.09
      body.box(x,.29,z+.235,.085,2.01,.085,rope)
      body.box(x,1.12,z,.088,.34,.49,tar)
    }
  }
  for(let i=-4;i<=4;i++)body.box(i*(w-.5)/4,1.34,0,.18,.19,h*2,timber)
  return finish()
}

function pickup(){
  const {body,lights,finish}=floatingMark('Augacero · recogida',0x24ff9f)
  for(const side of [-1,1]){
    const x=side*pickupRadius
    body.disc(x,-.36,0,.94,1.25,0x029472)
    body.disc(x,.57,0,.96,.19,0xf4efd3)
    body.disc(x,.89,0,.28,1.42,0x0aa78b)
    lights.disc(x,2.31,0,.49,.92,0x55ffd3)
    body.disc(x,3.23,0,.53,.13,0x16483c)
  }
  // A single wrapped parcel between the two green pickup buoys.
  body.box(0,.46,0,1.63,1.21,1.33,0xe9bc78)
  for(const s of [-1,1])body.box(s*.5,.46,0,.135,1.27,1.38,0x572f1f)
  lights.box(0,1.11,0,.47,.11,.47,0x55ffd3)
  return finish()
}

export function courseMarks(scene:T.Scene){
  const {halfWidth,halfLength}=rafts[0]
  const frame=musselRaft(halfWidth,halfLength),buoys=pickup()
  const rows=rafts.map(r=>{
    const g=frame.clone()
    g.position.set(r.x,0,-r.distance)
    g.scale.set(r.halfWidth/halfWidth,1,r.halfLength/halfLength)
    return g
  })
  const stops=Array.from({length:gates},(_,i)=>{
    const g=buoys.clone()
    g.position.set(gateX(i+1),0,-600*(i+1))
    return g
  })
  scene.add(...rows,...stops)
  function draw(s:Run,t:number,eye:number){
    for(const g of rows){
      const {x,z}=g.position
      g.visible=Math.abs(z+eye)<770
      if(g.visible)g.position.y=.44*nightWater(x,z,t)
    }
    for(let i=0;i<stops.length;i++){
      const g=stops[i],{x,z}=g.position
      g.visible=i+1>=s.gate&&Math.abs(z+eye)<770
      if(g.visible)g.position.y=nightWater(x,z,t)
    }
  }
  return {draw,dispose(){
    scene.remove(...rows,...stops)
    for(const group of [frame,buoys])for(const mesh of group.children){
      if(mesh instanceof T.Mesh){mesh.geometry.dispose();mesh.material.dispose()}
    }
  }}
}
