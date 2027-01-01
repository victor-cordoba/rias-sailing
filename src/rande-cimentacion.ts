import * as T from 'three/webgpu'
import type {Sections} from './hull-contact.ts'
import type {Obstacle} from './navigation.ts'
import {bridgeMark,markFinish} from './rande-balizas.ts'
import {dolphinCrown,dolphins} from './rande-balizas-site.ts'
export {dolphinCrown,dolphins}

// Del Pozo Frutos, ROP de octubre de 1978, pp. 730 y 734 (fig. 4).
// El canto de 8,1 m parte de la cabeza del tubo de 7 m. La parte vista
// depende del nivel del agua. La ajustamos al zócalo del juego y las fotos.
const neck=dolphinCrown-8.1

// El contorno de contacto se lee también para tallar el hormigón.
// De la cara del canal a la posterior, con sendos chaflanes de 45°.
function outline(beam:number):Sections{
  const half=beam/2
  return [[-6.5,half-.72,0],[-5.78,half,0],[2.9,half,0],[6.5,half-3.6,0]]
}

type Point=[number,number,number]
type Plan=[number,number]
function geometry(bridge:T.Group,detail:boolean,obstacles?:Obstacle[]){
  const surface:number[]=[]
  let poleX=0,poleZ=0,faceZ=0,scarZ=0
  const positions:number[]=[],colors:number[]=[]
  function triangle(a:Point,b:Point,c:Point,paint:T.Color,coat=0){
    // Centro en el plano del puente. Solo el plano superior recibe la
    // sombra corta de la baliza, nunca el fuste ni los chaflanes.
    const roof=+(a[1]===dolphinCrown&&b[1]===dolphinCrown&&c[1]===dolphinCrown)
    if(detail)for(let i=0;i<3;i++){
      if(coat<0)surface.push(faceZ,scarZ,coat,0)
      else surface.push(poleX,poleZ,coat,roof)
    }
    positions.push(...a,...b,...c)
    for(let j=0;j<3;j++)colors.push(paint.r,paint.g,paint.b)
  }
  const base=new T.Color(0xaaa79d),rimColor=new T.Color(0xc1bcb2)
  const collar=new T.Color(0x72736e)
  const metal=new T.Color(0x66635c)
  for(const {x,z,beam,u,v} of dolphins){
    const direction=x<0?1:-1,sections=outline(beam)
    const centre=bridge.localToWorld(new T.Vector3(x,0,z))
    const fore=new T.Vector3(direction,0,0).transformDirection(bridge.matrixWorld)
    const hull={x:centre.x,z:centre.z,dx:fore.x,dz:fore.z,sections,reach:Math.hypot(6.5,beam/2)}
    obstacles?.push({x:centre.x,z:centre.z,hull,radius:beam/2,top:dolphinCrown})

    const point=(u:number,v:number,y:number):Point=>[x+u*direction,y,z+v*direction]
    faceZ=z
    scarZ=z+(z>0?-.74:.74)*direction
    const axis=point(u,v,dolphinCrown)
    poleX=axis[0]
    poleZ=axis[2]
    const cap:Plan[]=[]
    for(const [aft,w] of sections)cap.push([-aft,-w])
    for(let j=sections.length-1;j>=0;j--)cap.push([-sections[j][0],sections[j][1]])
    function rim(plan:Plan[],y:number,factor=1){return plan.map(([u,v])=>point(u*factor,v*factor,y))}
    function sides(a:Point[],b:Point[],paint:T.Color,front=false){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length
        // Al cerrar el contorno, la última cara mira al vano. La marca
        // de la defensa retirada queda en el grano del propio hormigón.
        const coat=front&&j===0?-1:0
        triangle(a[i],a[j],b[j],paint,coat)
        triangle(a[i],b[j],b[i],paint,coat)
      }
    }
    function cover(ring:Point[],paint:T.Color){
      for(let i=2;i<ring.length;i++)triangle(ring[0],ring[i-1],ring[i],paint)
    }

    const bottom=rim(cap,neck),cornice=rim(cap,dolphinCrown-.125),roof=rim(cap,dolphinCrown,.978)
    sides(bottom,cornice,base,true)
    sides(cornice,roof,rimColor)
    cover(roof,base)
    cover(bottom.reverse(),collar)
    // El fuste continúa sumergido. La longitud bajo el agua es orientativa.
    const tube:Plan[]=Array.from({length:8},(_,i)=>[3.5*Math.cos(i*Math.PI/4),-3.5*Math.sin(i*Math.PI/4)])
    sides(rim(tube,neck-24),rim(tube,neck),collar)

    // La proyección ancha de las fotos de 2014 y 2017 desaparece en los
    // vuelos de 2020 y 2023. Quedan una junta y una mancha sobre la marea.
    const face=(v:number,y:number)=>point(6.515,v,y)
    function patch(a:number,b:number,lo:number,hi:number,paint:T.Color){
      triangle(face(a,lo),face(a,hi),face(b,hi),paint)
      triangle(face(a,lo),face(b,hi),face(b,lo),paint)
    }
    // De cerca la junta se talla en la misma superficie. Sin solapes
    // ni parpadeo de dos planos al mirar de canto con los prismáticos.
    if(!detail)patch(-.032,.032,neck+.5,dolphinCrown-.16,metal)
    bridgeMark(point,triangle,u,v,x<0,detail)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(detail)geometry.setAttribute('randeMark',new T.Float32BufferAttribute(surface,4))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

export function buildDolphins(bridge:T.Group,obstacles:Obstacle[],concrete:T.MeshStandardNodeMaterial,tile:T.DataTexture){
  concrete.vertexColors=true
  const distant=new T.Mesh(geometry(bridge,false,obstacles),concrete)
  // Material compartido con los fustes. En las defensas no hay tablero encima.
  distant.geometry.setAttribute('pierShelter',new T.Float32BufferAttribute(
    new Float32Array(distant.geometry.getAttribute('position').count),1))
  distant.name='Rande · duques de alba'
  const near=new T.Mesh(geometry(bridge,true),markFinish(concrete,tile))
  near.name='Rande · defensas con escalas y ópticas'
  // Una única llamada en los dos niveles. La distancia al centro abarca
  // ambas márgenes y el zoom de los prismáticos devuelve el detalle.
  const level=new T.LOD()
  level.name='Rande · cimentaciones'
  level.addLevel(near,0)
  level.addLevel(distant,660,.09)
  near.visible=false
  bridge.add(level)
  return level
}
