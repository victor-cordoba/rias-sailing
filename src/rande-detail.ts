import * as T from 'three/webgpu'
import {approach} from './approach.ts'
import {roadY as road,roadLength} from './rande-traffic.ts'

// Secciones estimadas a partir de las vistas del canal de MC2 y Audasa.
// Z transversal e Y respecto de la rasante, en metros. Ver las cotas y
// fotos en docs/revisiones/rande-estructura. Sin uso para navegación.
type Section=[number,number][]
type Point=[number,number,number]
const steel=0x89918b,under=0x545e5e,flange=0xb6bbb3,outer=0xc6d0ce

// Caras planas con aristas vivas y valores distintos para el fondo y las
// alas del perfil. Los tramos curvos comparten las esquinas de cada junta.
function panels(){
  const vertices:number[]=[],tints:number[]=[],indices:number[]=[]
  const tint=new T.Color()
  function quad(a:Point,b:Point,c:Point,d:Point,colour:number){
    const i=vertices.length/3
    vertices.push(...a,...b,...c,...d)
    tint.setHex(colour)
    for(let k=0;k<4;k++)tints.push(tint.r,tint.g,tint.b)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function surface(){
    const mesh=new T.BufferGeometry()
    mesh.setIndex(indices)
    mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    mesh.computeVertexNormals()
    return mesh
  }
  return {quad,surface}
}

function girders(anchor:number){
  const shell=panels(),end=roadLength/2
  const north=[-anchor],south=[anchor]
  for(let x=anchor;x<end;x+=18){
    const next=Math.min(end,x+18)
    north.unshift(-next)
    south.push(next)
  }
  // Solo se omite la cara pegada a la losa. Cada sección recorre el
  // intradós desde el borde interior al exterior y se refleja a babor.
  function loft(stations:number[],section:Section,colours:number[]){
    for(const side of [-1,1]){
      let prev:Point[]=[]
      for(const x of stations){
        const rim:Point[]=section.map(([z,y])=>{
          const p=approach(x,z*side)
          return [p.x,road+p.rise+y,p.z]
        })
        if(prev.length)for(let k=0;k+1<rim.length;k++){
          if(side>0)shell.quad(prev[k],rim[k],rim[k+1],prev[k+1],colours[k])
          else shell.quad(rim[k],prev[k],prev[k+1],rim[k+1],colours[k])
        }
        prev=rim
      }
    }
  }
  // En los accesos la losa descansa en dos cajones de sección trapezoidal.
  // En el vano se abre entre cuatro vigas armadas de alma llena.
  for(const access of [north,south])loft(access,
    [[1.2,-.85],[2.04,-3.4],[2.45,-3.64],[7.88,-3.64],[8.32,-3.4],[9.32,-.85]],
    [under,steel,0x858680,0x9c9f99,0x777e7b])
  const span=[-anchor,anchor]
  for(const [z,w] of [[4.62,.54],[10.24,.86]]){
    loft(span,[[z-.12,-.85],[z-.12,-3.45],[z-w,-3.45],[z-w,-3.66],[z+w,-3.66],
      [z+w,-3.45],[z+.12,-3.45],[z+.12,-.85]],[under,under,steel,flange,steel,under,steel])
  }
  for(const z of [1.05,2.33,3.48,5.98,7.46,8.88]){
    loft(span,[[z-.14,-.85],[z-.075,-1.13],[z+.075,-1.13],[z+.14,-.85]],[under,steel,under])
  }
  // Los dos tableros añadidos siguen por fuera de las pilas. Un nervio
  // inferior central, chaflanes y goterones perfilan sus fondos al trasluz.
  loft([...north,...south],
    [[14.89,-.65],[15.5,-1.89],[15.76,-2],[17.66,-2],[17.72,-2.08],[18.28,-2.08],
      [18.34,-2],[20.24,-2],[20.5,-1.89],[21.11,-.65]],
    [steel,flange,0x929b96,under,flange,under,0x929b96,flange,0x778480])
  return shell.surface()
}

// Un diafragma reutilizado a lo largo de los tres vanos. Las diagonales
// cambian de altura para llegar del cordón inferior al alma de la losa.
function diaphragm(){
  const frame=panels()
  function bar(z0:number,y0:number,z1:number,y1:number,width:number,height:number,colour:number){
    const dz=z1-z0,dy=y1-y0,k=.5*height/Math.hypot(dz,dy)
    const z=dy*k,y=-dz*k
    const corners:Section=[[z0-z,y0-y],[z0+z,y0+y],[z1+z,y1+y],[z1-z,y1-y]]
    const edge=(x:number):Point[]=>corners.map(([z,y])=>[x,road+y,z])
    const a=edge(-width/2),b=edge(width/2)
    // Las testas encajan en perfiles o en otro nudo. Quedan las cuatro hojas.
    frame.quad(a[0],a[3],b[3],b[0],colour)
    frame.quad(b[1],b[2],a[2],a[1],colour)
    frame.quad(a[0],a[1],a[2],a[3],colour)
    frame.quad(b[1],b[0],b[3],b[2],colour)
  }
  bar(-10.32,-3.37,10.32,-3.37,.21,.16,flange)
  for(const s of [-1,1]){
    let lower=0
    for(const [apex,next] of [[2.31,4.62],[7.46,10.24]]){
      bar(lower*s,-3.33,apex*s,-1,.16,.16,steel)
      bar(apex*s,-1,next*s,-3.33,.16,.16,steel)
      lower=next
    }
    // Celosías que unen la ampliación al tablero antiguo. La luz entre
    // ambas losas sigue abierta y los vértices entran en las dos almas.
    bar(10.24*s,-1.02,15.5*s,-1.02,.29,.32,outer)
    bar(10.24*s,-3.32,15.61*s,-1.8,.26,.24,outer)
    bar(11.83*s,-1.09,13.05*s,-2.5,.18,.19,outer)
    bar(13.05*s,-2.5,14.54*s,-1.09,.18,.19,outer)
  }
  return frame.surface()
}

export function buildSoffit(bridge:T.Group,tower:number,anchor:number,paint:T.Material){
  const beams=new T.Mesh(girders(anchor),paint)
  beams.name='Rande · vigas y cajones'
  bridge.add(beams)
  // Una sola llamada adicional cerca del canal. A más de 1600 m ya no se
  // distingue el perfil de 16 cm. LOD tiene en cuenta el zoom de prismáticos.
  const sections:number[]=[]
  for(const s of [-1,1]){
    for(let x=2.5;x<tower-4.5;x+=5)sections.push(s*x)
    for(let x=tower+5;x<anchor-2.5;x+=5)sections.push(s*x)
  }
  const frames=new T.InstancedMesh(diaphragm(),paint,sections.length)
  frames.name='Rande · celosías transversales'
  const matrix=new T.Matrix4()
  sections.forEach((x,k)=>frames.setMatrixAt(k,matrix.makeTranslation(x,0,0)))
  frames.computeBoundingSphere()
  const detail=new T.LOD()
  detail.addLevel(frames,0)
  detail.addLevel(new T.Group(),1600,.14)
  bridge.add(detail)
}
