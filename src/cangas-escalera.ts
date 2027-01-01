import * as T from 'three/webgpu'
import {materialColor,mix,modelViewMatrix,normalView,positionLocal,smoothstep,texture,uniform,vec2,vec3,vec4,vertexColor} from 'three/tsl'
import {alongDike,dikeCangas} from './cangas.ts'
import type {armourCangas} from './cangas-escollera.ts'
import {landTile} from './land-cover.ts'

// Descenso por la cara interior. Posición a lo largo del eje estimada
// sobre los vuelos PNOA de 2014, 2020 y 2023. El talud del juego es más
// estrecho y limita la longitud de la escalera por el lado de la dársena.
export const stairAccess={fromEnd:66.6,half:.84,lampOffset:2.55}
const {c,s,length}=dikeCangas[1]
const centre=alongDike(1,length-stairAccess.fromEnd,0)
const count=16,first=3.26,run=.22,rise=.2,pavement=3.50,half=.83
type Block={matrix:T.Matrix4,color:number}
type Armour=ReturnType<typeof armourCangas>

// Se desplazan solo los bloques que cortan la escalera, a lo largo
// del paseo. Así se conserva la distancia al eje y la cota de cada uno.
function clear(parts:Block[],shape:T.BufferGeometry){
  const pos=shape.getAttribute('position'),p=new T.Vector3()
  for(const {matrix} of parts){
    const m=matrix.elements,dx=m[12]-centre.x,dz=m[14]-centre.z
    const u=dx*c+dz*s,d=dz*c-dx*s
    if(Math.abs(u)>4||d>0||d< -9)continue
    const side=Math.sign(u)||1
    let edge=Infinity
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(matrix)
      edge=Math.min(edge,side*((p.x-centre.x)*c+(p.z-centre.z)*s))
    }
    const move=side*Math.max(0,half-edge)
    m[12]+=move*c
    m[14]+=move*s
  }
}

type Pair=[number,number]

function mesh(){
  const vertices:number[]=[],normals:number[]=[],colours:number[]=[],indices:number[]=[]
  const paint=new T.Color(0xe1dfd6),tread=new T.Color(0x998c7d),edge=new T.Color(0xb7ab96)
  const face=new T.Color(0x746556),side=new T.Color(0x615746)
  function vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,tone:T.Color){
    vertices.push(x,y,z)
    normals.push(nx,ny,nz)
    colours.push(Math.round(255*tone.r),Math.round(255*tone.g),Math.round(255*tone.b),255)
  }
  function quad(a:number,b:number,c:number,d:number){indices.push(a,b,c,a,c,d)}
  // Distancia positiva hacia el agua. Cada huella tiene un bisel de
  // dos centímetros que recoge la luz también al mirar desde la lancha.
  function strip(a:number,h:number,b:number,k:number,tone:T.Color){
    const i=vertices.length/3,len=Math.hypot(b-a,h-k)
    for(const [x,z,y] of [[-half,a,h],[half,a,h],[half,b,k],[-half,b,k]]){
      vertex(x,y,-z,0,(b-a)/len,(k-h)/len,tone)
    }
    quad(i,i+1,i+2,i+3)
    if(a===b)return
    for(const sign of [-1,1]){
      const j=vertices.length/3
      for(const [z,y] of [[a,h],[b,k],[b,-1],[a,-1]])vertex(sign*half,y,-z,sign,0,0,side)
      if(sign<0)quad(j,j+1,j+2,j+3)
      else quad(j+3,j+2,j+1,j)
    }
  }
  strip(3.25,pavement,first,pavement,tread)
  for(let i=0;i<count;i++){
    const a=first+i*run,b=a+run,h=pavement-(i+1)*rise
    strip(a,h+rise-(i ? .018 : 0),a,h,face)
    strip(a,h,b-.022,h,tread)
    strip(b-.022,h,b,h-.018,edge)
  }
  const end=first+count*run
  strip(end,pavement-count*rise-.018,end,-1,face)

  // Tubo de acero pintado, con retornos curvos hacia la piedra.
  // En la fotografía hay dos tramos y el pasamanos queda a un lado.
  function tube(x:number,r:number,path:Pair[]){
    const n=7
    for(let i=0;i<path.length;i++){
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
      const [d,h]=path[i],dy=b[1]-a[1],dz=a[0]-b[0],len=Math.hypot(dy,dz)
      const base=vertices.length/3
      for(let j=0;j<n;j++){
        const angle=j*2*Math.PI/n,nx=Math.cos(angle),t=Math.sin(angle)/len
        const ny=dz*t,nz=-dy*t
        vertex(x+r*nx,h+r*ny,-d+r*nz,nx,ny,nz,paint)
        if(i){
          const k=(j+1)%n
          quad(base-n+j,base-n+k,base+k,base+j)
        }
      }
    }
  }
  const rail=-stairAccess.half
  tube(-rail,.04,[[2.82,pavement-.05],[2.82,pavement+1.08]])
  const grade=(d:number)=>pavement-(d-first)*rise/run
  for(const [a,b] of [[first,4.46],[4.61,6.11]]){
    const top:Pair[]=a===first?
      [[2.82,pavement-.05],[2.82,4.45],[2.85,4.52],[2.93,4.55],[a,4.55]]:
      [[a,grade(a)-.25],[a,grade(a)+.86],[a+.03,grade(a)+.94],[a+.09,grade(a)+.96]]
    top.push([b-.12,grade(b-.12)+1.05],[b-.03,grade(b)+1.03],[b,grade(b)+.95],[b,grade(b)-.25])
    tube(rail,.035,top)
    for(const h of [.25,.57]){
      const line:Pair[]=[[a,grade(a)+h],[b,grade(b)+h]]
      if(a===first)line.unshift([2.82,pavement+h])
      tube(rail,.027,line)
    }
    const middle=(a+b)/2
    tube(rail,.025,[[middle,grade(middle)-.25],[middle,grade(middle)+1.05]])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(colours,4,true))
  g.setIndex(indices)
  return g
}

export function stepsCangas(armour:Armour,rock:Block[],rubble:Block[],level=uniform(0)){
  clear(rock,armour.batch('rock',rock)!.geometry)
  clear(rubble,armour.batch('rubble',rubble)!.geometry)
  const m=new T.MeshStandardNodeMaterial({vertexColors:true})
  const p=positionLocal,rockTile=landTile('roca')
  const grain=texture(rockTile,vec2(p.x.add(p.z.mul(.31)),p.z.add(p.y)).div(1.46))
  const stain=texture(rockTile,vec2(p.x.mul(.28),p.z.sub(p.y.mul(.45)).mul(.21))).b
  const wet=smoothstep(.34,1.48,p.y.sub(level).add(stain.sub(.5).mul(.84))).oneMinus()
  // Three multiplica el color de vértice después de colorNode. Solo
  // el tubo blanco supera este umbral en el canal rojo lineal.
  const metal=smoothstep(.52,.69,vertexColor().r)
  const granite=mix(vec3(1),vec3(.23,.27,.19),wet).mul(grain.b.mul(1.45).add(stain.mul(.74)).sub(.14).max(.21))
  const enamel=mix(vec3(1),vec3(.55,.39,.26),smoothstep(.58,.80,grain.b).mul(.42))
  m.colorNode=materialColor.rgb.mul(mix(granite,enamel,metal))
  m.roughnessNode=mix(mix(.90,.56,wet),.47,metal)
  m.metalnessNode=metal.mul(.12)
  const slope=grain.rg.sub(.5).mul(metal.oneMinus().mul(.57))
  m.normalNode=normalView.add(modelViewMatrix.mul(vec4(slope.x,slope.y,slope.y,0)).xyz).normalize()
  const stairs=new T.LOD()
  stairs.name='Cangas · escalera de la dársena'
  stairs.position.set(centre.x,0,centre.z)
  stairs.rotation.y=Math.atan2(-s,c)
  stairs.addLevel(new T.Mesh(mesh(),m),0)
  stairs.addLevel(new T.Group(),1150,.09)
  return stairs
}
