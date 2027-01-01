import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,mix,normalFlat,normalView,normalWorldGeometry,positionWorld,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {cangasHead,dikeCangas} from './cangas.ts'
import {fractureMap} from './granite.ts'
import {landTile} from './land-cover.ts'
import {noise} from './noise.ts'

type Stone={matrix:T.Matrix4,color:number}

// Los planos de rotura conservan una arista, pero la luz pasa al plano
// vecino por un labio gastado. El bloque sigue teniendo 32 triángulos.
function splitFaces(source:T.BufferGeometry,small:boolean){
  const g=source.clone(),p=g.getAttribute('position'),colour=g.getAttribute('color')
  g.deleteAttribute('uv')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    // El lote de las piezas pequeñas también incluye el arranque seco.
    // Ahí se respeta el volumen original sobre el talud de la orilla.
    if(!small)p.setXYZ(i,x+z*.13,y*.94+z*.12,z)
    const gain=.87+.24*(y+.43)
    colour.setXYZ(i,gain,gain,gain)
  }
  g.computeVertexNormals()
  return g
}

function finish(level=uniform(0)){
  const m=new T.MeshStandardNodeMaterial({vertexColors:true})
  // Las vetas, la pátina y la línea de humedad se miden en metros de
  // mundo. Al rotar un bloque deja de repetirse el dibujo de su vecino.
  const p=positionWorld,n=normalWorldGeometry
  const along=p.x.add(p.z.mul(.61)),down=p.y.add(p.z.mul(.33)).sub(p.x.mul(.22))
  const stone=texture(fractureMap(),vec2(along.div(4.1),down.div(3.6)))
  // Proyección en los tres planos para que el grano no se estire en
  // rayas paralelas sobre un corte oblicuo.
  const t=landTile('roca'),u=p.div(1.54)
  const n2=n.mul(n),w=n2.mul(n2),weight=w.div(w.x.add(w.y).add(w.z).max(.001))
  const x=texture(t,u.zy),y=texture(t,u.xz),z=texture(t,u.xy)
  const grit=x.mul(weight.x).add(y.mul(weight.y)).add(z.mul(weight.z))
  const split=stone.a.sub(.51)
  const water=p.y.sub(level).add(split.mul(.43)).add(grit.b.sub(.5).mul(.67))
  const dry=smoothstep(.56,1.62,water)
  const wet=mix(vec3(.18,.19,.15),vec3(1),dry)
  const scab=smoothstep(2.06,2.82,water).mul(smoothstep(.60,.78,grit.b)).mul(n.y.max(0))
  const patches=mix(wet,vec3(1.41,.87,.35),scab)
  const mineral=stone.r.mul(1.24).add(grit.b.mul(.98)).add(split.mul(.91)).sub(.05).clamp(.25,1.61)
  m.colorNode=materialColor.rgb.mul(patches).mul(mineral)
  m.roughnessNode=mix(.53,.95,dry).add(split.mul(.13))
  const dx=x.rg.sub(.5).mul(weight.x),dy=y.rg.sub(.5).mul(weight.y),dz=z.rg.sub(.5).mul(weight.z)
  const bump=vec3(dy.x.add(dz.x),dx.y.add(dz.y),dx.x.add(dy.y)).mul(.54)
  m.normalNode=mix(normalView,normalFlat,.69).add(cameraViewMatrix.mul(vec4(bump,0)).xyz).normalize()
  return m
}

const palette=[0x948974,0x8d8477,0x827769,0xa29886,0x665e55,0x86796f,0xa69983,0x73695d]
const pick=(v:number)=>palette[Math.floor(v*palette.length)%palette.length]

type Arm=typeof dikeCangas[number]

function distance(x:number,z:number,{a,c,s,length}:Arm){
  const u=T.MathUtils.clamp((x-a.x)*c+(z-a.z)*s,0,length)
  return Math.hypot(x-a.x-c*u,z-a.z-s*u)
}

// El contorno de contacto de cada brazo tiene 6,85 m a cada lado y el
// morro mide 5,98 × 5,98. Se encaja la piedra entera mediante traslación.
function settle(matrix:T.Matrix4,shape:T.BufferGeometry,arm?:Arm){
  const {a,c,s,length}=arm??{a:cangasHead,c:1,s:0,length:2.98}
  const half=arm?6.84:2.98
  const p=shape.getAttribute('position'),v=new T.Vector3()
  let lo=Infinity,hi=-Infinity,near=Infinity,far=-Infinity,top=-Infinity
  for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(matrix)
    const x=v.x-a.x,z=v.z-a.z
    const u=x*c+z*s,d=z*c-x*s
    lo=Math.min(lo,u);hi=Math.max(hi,u)
    near=Math.min(near,d);far=Math.max(far,d)
    top=Math.max(top,v.y)
  }
  const du=Math.max(0,(arm?0:-half)-lo)-Math.max(0,hi-length)
  const dd=Math.max(0,-half-near)-Math.max(0,far-half)
  const m=matrix.elements
  m[12]+=du*c-dd*s
  m[14]+=du*s+dd*c
  m[13]-=Math.max(0,top-3.31)
}

// La obra y sus contactos ya están construidos. Se aprovechan las
// instancias existentes sin consumir números de la secuencia del puerto.
export function armourCangas(blocks:Stone[],chips:Stone[],source:T.BufferGeometry,level=uniform(0)){
  let next=blocks.length
  const shapes={rock:splitFaces(source,false),rubble:splitFaces(source,true)}
  const firstChip=chips.length,own=new WeakSet<Stone>()
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler()
  function place(part:Stone,small:boolean){
    own.add(part)
    part.matrix.decompose(p,q,s)
    const u=noise(p.x*3.1,p.z*1.23),v=noise(p.z*2.2,p.y*8.14),w=noise(p.z*5.12,p.x*1.32)
    const [a,b]=dikeCangas,leg=distance(p.x,p.z,a)<distance(p.x,p.z,b)?a:b
    const dy=(p.z-leg.a.z)*leg.c-(p.x-leg.a.x)*leg.s
    const shift=(.5-v)*.97,across=(w-.5)*.43
    p.x+=leg.c*shift-leg.s*across
    p.z+=leg.s*shift+leg.c*across
    p.y+=.4*(u-.5)
    s.x*=.93+.28*v
    s.y*=.88+.25*w
    s.z*=1.13-.19*u
    e.set((u-.5)*1.51,w*Math.PI*2,(v-.5)*1.56,'YXZ')
    q.setFromEuler(e)
    // Las piezas del pie sobresalen menos y las altas quedan bajo la
    // coronación del paseo. El tono húmedo lo gobierna la marea.
    if(Math.abs(dy)>5.5)s.multiplyScalar(.93)
    part.matrix.compose(p,q,s)
    settle(part.matrix,small?shapes.rubble:shapes.rock,leg)
    part.color=pick(small?w:u)
  }
  let material:T.MeshStandardNodeMaterial|undefined
  return {
    arms(){
      for(;next<blocks.length;next++)place(blocks[next],false)
      for(let i=firstChip;i<chips.length;i++)place(chips[i],true)
    },
    head(){
      const count=blocks.length
      for(;next<count;next++){
        const part=blocks[next]
        own.add(part)
        part.matrix.decompose(p,q,s)
        const u=noise(next,7),v=noise(71,next),w=noise(next,29)
        const a=Math.atan2(p.x-cangasHead.x,p.z-cangasHead.z)
        const r=2.17+.22*(v-.5)
        p.set(cangasHead.x+r*Math.sin(a),.52+.30*u,cangasHead.z+r*Math.cos(a))
        s.set(2.31+.38*v,2.68+.19*w,1.91+.34*u)
        q.setFromEuler(e.set((u-.5)*.98,a,(w-.5)*1.09,'YXZ'))
        part.matrix.compose(p,q,s)
        settle(part.matrix,shapes.rock)
        part.color=pick(v)
        // Sobre el pie anegado se apoya una segunda hilada, a matajunta.
        p.set(cangasHead.x+2.17*Math.sin(a+.23),2.09+.34*v,cangasHead.z+2.17*Math.cos(a+.23))
        s.set(2.13+.43*w,2.04+.32*u,1.61+.52*v)
        q.setFromEuler(e.set((v-.5)*1.2,a+.23,(u-.5)*1.21,'YXZ'))
        const cap={...part,matrix:new T.Matrix4().compose(p,q,s),color:pick(u)}
        settle(cap.matrix,shapes.rock)
        own.add(cap)
        blocks.push(cap)
      }
    },
    batch(kind:'rock'|'rubble',parts:Stone[]){
      if(!parts.some(p=>own.has(p)))return
      material??=finish(level)
      return {geometry:shapes[kind],material}
    }
  }
}
