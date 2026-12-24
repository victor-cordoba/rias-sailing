import * as T from 'three/webgpu'
import {attribute,bumpMap,float,mix,positionGeometry,smoothstep,texture as sample,vec2,vec3} from 'three/tsl'
import {landTile} from './land-cover.ts'
import {noise} from './noise.ts'

// A sack of burlap packed tight and roped twice, in a unit box. The cloth
// bulges between the ropes and gathers under them. The ropes coincide with
// the two lifting slings.
const ropes=[-.295,.295]
export function baleShape(cuts=14){
  const shape=new T.BoxGeometry(1,1,1,cuts,cuts,cuts),p=shape.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*2,y=p.getY(i)*2,z=p.getZ(i)*2
    // Between a box and a pillow.
    const r=(Math.abs(x)**5+Math.abs(y)**5+Math.abs(z)**5)**(1/5)
    const pinch=ropes.reduce((n,at)=>n+Math.exp(-(((x/r*.5-at)/.045)**2)),0)
    const lump=(noise(x*2.3+7+z,y*2.1+z*1.7)-.5)*.09+(noise(x*6+z*5,y*6+3)-.5)*.03
    const k=.5/r*(.985-.055*pinch-Math.max(0,.045+lump)*(1-pinch*.6))
    p.setXYZ(i,x*k,y*k,z*k)
  }
  shape.computeVertexNormals()
  // The six faces share their edges in shade as well as in place.
  const n=shape.attributes.normal,sums=new Map<string,T.Vector3>(),v=new T.Vector3()
  const key=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*2e3)).join()
  for(let i=0;i<p.count;i++){
    const k=key(i)
    sums.set(k,(sums.get(k)??new T.Vector3()).add(v.fromBufferAttribute(n,i)))
  }
  for(let i=0;i<p.count;i++){
    v.copy(sums.get(key(i))!).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
  }
  return shape
}

export function bale(){
  const shape=baleShape(),mat=new T.MeshStandardNodeMaterial({roughness:.94,metalness:0})
  const p=positionGeometry,n=attribute('normal','vec3').abs()
  // Threads run along each face; one texture projected from three sides.
  const metres=p.mul(vec3(1.32,.61,.84)),top=n.y.greaterThan(n.x.max(n.z)),flank=n.x.greaterThan(n.z)
  const at=top.select(metres.xz,flank.select(metres.zy,metres.xy)) as unknown as ReturnType<typeof vec2>
  const warp=at.x.mul(2*Math.PI/.017).sin(),weft=at.y.mul(2*Math.PI/.017).sin()
  const weave=warp.mul(weft).mul(.5).add(.5)
  const slub=sample(landTile('roca'),at.div(.31)).b,stain=sample(landTile('roca'),at.div(1.9)).b
  const near=(x:number)=>smoothstep(.017,.027,p.x.sub(x).abs()).oneMinus()
  const rope=near(ropes[0]).add(near(ropes[1])).min(1)
  const lay=p.x.mul(180).add(at.y.mul(150)).add(at.x.mul(60)).sin().mul(.5).add(.5)
  const cloth=mix(vec3(.17,.105,.05),vec3(.4,.285,.155),slub.mul(.7).add(weave.mul(.3)))
    .mul(stain.mul(.7).add(.5)).mul(smoothstep(.0,.075,p.x.abs().sub(.295).abs()).mul(.6).add(.4))
  mat.colorNode=mix(cloth,vec3(.62,.55,.42).mul(lay.mul(.6).add(.4)),rope)
  mat.normalNode=bumpMap(weave.mul(.0016).add(slub.mul(.012)).add(rope.mul(lay.mul(.004).add(.012))),float(1))
  mat.name='Fardo'
  return new T.Mesh(shape,mat)
}
