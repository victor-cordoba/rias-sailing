import * as T from 'three/webgpu'
import {batch} from './deck.ts'
import {gateX,gates,pickupRadius,rafts,type Run} from './express.ts'
import {nightWater} from './express-sea.ts'
import {weathered} from './express-freighter.ts'
import {float} from 'three/tsl'
import {baleShape} from './express-bale.ts'

// Two batches per model. Clones share all buffers, including the lights.
function floatingMark(name:string,colour:number){
  const group=new T.Group()
  group.name=name
  const body=batch(group,.04,.66),lights=batch(group,.08,.31)
  function finish(){
    body.finish()
    lights.finish()
    // Years in salt water: chalked paint, rust and grey timber.
    const hull=group.children[0] as T.Mesh<T.BufferGeometry,T.Material>
    hull.material.dispose()
    const worn=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.86,metalness:.02})
    weathered(worn,float(0),0)
    hull.material=worn
    const lamp=group.children[1] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    lamp.material.emissive.setHex(colour)
    lamp.material.emissiveIntensity=2.6
    return group
  }
  return {body,lights,finish}
}

function musselRaft(w:number,h:number){
  const {body,lights,finish}=floatingMark('Augacero · batea',0xff6116)
  const timber=0x8a7358,tar=0x1b2026,rope=0x6d6248,weed=0x26301f
  // Two rows of drums support a lattice of eucalyptus trunks. Short
  // lengths of the suspended mussel ropes are visible between the floats.
  for(const s of [-1,1]){
    const x=s*(w-1.3)
    for(const z of [-h+2,0,h-2]){
      for(const [d,r] of [[1.8,.5],[1.72,.66],[1.6,.71]])body.rod([x,.06,z-d],[x,.06,z+d],r,tar)
      for(const k of [-1,1])body.rod([x,.06,z+k*1.14-.05],[x,.06,z+k*1.14+.05],.735,0x7a4a2c)
      body.rod([x,-.28,z-1.7],[x,-.28,z+1.7],.6,weed)
    }
    body.rod([x,.76,-h],[x,.76,h],.24,timber)
    body.rod([x+s*.42,.79,-h+.3],[x+s*.42,.79,h-.2],.17,0x75624c)
    for(const k of [-1,1]){
      const z=k*(h-.55)
      // A post lashed to the corner carries a small lantern in its cage.
      body.rod([x,.9,z],[x+.04,2.38,z],.06,0x9a7a3c)
      body.disc(x+.04,2.36,z,.17,.06,tar)
      lights.disc(x+.04,2.42,z,.125,.26,0xffb84b)
      body.disc(x+.04,2.68,z,.17,.05,tar)
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,u=x+.04+.15*Math.cos(a),v=z+.15*Math.sin(a)
        body.rod([u,2.4,v],[u,2.7,v],.012,0x5b6064)
      }
    }
  }
  for(let i=-5;i<=5;i++){
    const z=i*(h-.55)/5,skew=.07*Math.sin(i*2.7)
    body.rod([.06-w,1.09,z-skew],[w-.06,1.05,z+skew],.15+.025*Math.sin(i*4.1),i%2?0xa08a6b:timber)
    for(let j=-3;j<=3;j++){
      const x=j*1.09+.13*Math.sin(i*5+j*3)
      body.rod([x,1.26,z+.05],[x+.05*Math.sin(j+i),-.7,z+.2],.045,rope)
      body.rod([x,.16,z+.1],[x,-.75,z+.2],.13,weed)
      body.rod([x-.05,1.08,z],[x+.05,1.08,z],.19,0x3b3730)
    }
  }
  // One straight trunk spans the full width.
  body.rod([-w,1.12,.4],[w,1.12,.4],.12,timber)
  for(let i=-4;i<=4;i++){
    const x=i*(w-.5)/4,skew=.06*Math.sin(i*3.3)
    body.rod([x-skew,1.33,.06-h],[x+skew,1.31,h-.06],.085+.02*Math.sin(i*5),i%3?timber:0xa89475)
  }
  return finish()
}

// Lateral buoys of welded steel: a round float with its belt of weed, a
// lattice tower, a radar reflector and a lantern no bigger than a bucket.
function pickup(){
  const {body,lights,finish}=floatingMark('Augacero · recogida',0x24ff9f)
  const green=0x3fcf98,dark=0x2c9a72,steel=0xb4bfbf
  for(const side of [-1,1]){
    const x=side*pickupRadius
    const ring=(y:number,r:number):[number,number,number][]=>Array.from({length:20},(_,i)=>[x+r*Math.cos(i*Math.PI/10),y,-r*Math.sin(i*Math.PI/10)])
    body.loft([[-.55,.3],[-.5,.8],[-.3,.98],[.04,1.02]].map(([y,r])=>ring(y,r)),0x3d4a33)
    body.loft([[.04,1.02],[.24,1.01],[.38,.94],[.47,.78],[.5,.4],[.5,.05]].map(([y,r])=>ring(y,r)),green)
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,b=a+Math.PI/7
      body.rod([x+1.02*Math.cos(a),.2,1.02*Math.sin(a)],[x+1.02*Math.cos(b),.2,1.02*Math.sin(b)],.055,0x16191a)
    }
    const leg=(k:number,y:number):[number,number,number]=>{
      const a=(k+.5)*Math.PI/2,r=.5-(y-.48)*.155
      return [x+r*Math.cos(a),y,r*Math.sin(a)]
    }
    for(let k=0;k<4;k++){
      body.rod(leg(k,.48),leg(k,2.2),.034,green)
      for(const [lo,hi] of [[.52,1.08],[1.08,1.64],[1.64,2.18]]){
        body.rod(leg(k,lo),leg(k+1,hi),.017,dark)
        body.rod(leg(k,hi),leg(k+1,hi),.02,green)
      }
      body.rod([x+.62*Math.cos(k*Math.PI/2),.48,.62*Math.sin(k*Math.PI/2)],[x+.62*Math.cos(k*Math.PI/2),.66,.62*Math.sin(k*Math.PI/2)],.03,steel)
    }
    // Daymark plates and the crossed plates of the reflector.
    for(const s of [-1,1]){
      body.box(x,1.42,s*.3,.46,.5,.014,green)
      body.box(x+s*.3,1.42,0,.014,.5,.46,green)
    }
    body.box(x,1.95,0,.42,.3,.012,steel)
    body.box(x,1.95,0,.012,.3,.42,steel)
    body.disc(x,2.18,0,.3,.035,dark)
    body.disc(x,2.21,0,.13,.12,0x2b3132)
    lights.disc(x,2.33,0,.19,.36,0x35e0ac)
    body.disc(x,2.69,0,.2,.05,0x2b3132)
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,u=x+.23*Math.cos(a),v=.23*Math.sin(a)
      body.rod([u,2.2,v],[u,2.74,v],.01,steel)
    }
  }
  // The bale between them floats low, with a strobe tied to its rope.
  body.solid(baleShape(8),0,.34,0,1.63,1,1.33,0xa8865a)
  lights.disc(.2,.84,.1,.09,.16,0x55ffd3)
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
