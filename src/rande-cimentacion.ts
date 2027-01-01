import * as T from 'three/webgpu'
import type {Sections} from './hull-contact.ts'
import type {Obstacle} from './navigation.ts'

// Del Pozo Frutos, ROP de octubre de 1978, pp. 730 y 734 (fig. 4).
// El canto de 8,1 m parte de la cabeza del tubo de 7 m. La parte vista
// depende del nivel del agua. La ajustamos al zócalo del juego y las fotos.
export const dolphinCrown=4.1
const neck=dolphinCrown-8.1

// Centros en el sistema local de Rande, tomados por separado en el PNOA.
// Al oeste el vuelo da unos once metros entre caras, al este trece.
// El eje positivo sigue la calzada hacia Chapela. La cara ancha da al vano.
export const dolphins=[
  {x:-179.37,z:40.58,beam:11.2},
  {x:-181.16,z:-45.3,beam:13},
  {x:205.71,z:40.68,beam:11.2},
  {x:206.29,z:-44.91,beam:13}
] as const

// El contorno de contacto se lee también para tallar el hormigón.
// De la cara del canal a la posterior, con sendos chaflanes de 45°.
function outline(beam:number):Sections{
  const half=beam/2
  return [[-6.5,half-.72,0],[-5.78,half,0],[2.9,half,0],[6.5,half-3.6,0]]
}

type Point=[number,number,number]
type Plan=[number,number]
export function buildDolphins(bridge:T.Group,obstacles:Obstacle[],concrete:T.Material){
  const positions:number[]=[],colors:number[]=[]
  function triangle(a:Point,b:Point,c:Point,paint:T.Color){
    positions.push(...a,...b,...c)
    for(let j=0;j<3;j++)colors.push(paint.r,paint.g,paint.b)
  }
  const base=new T.Color(0xaaa79d),rimColor=new T.Color(0xc1bcb2)
  const collar=new T.Color(0x72736e),rubber=new T.Color(0x333735)
  const metal=new T.Color(0x66635c)
  for(const {x,z,beam} of dolphins){
    const direction=x<0?1:-1,sections=outline(beam)
    const centre=bridge.localToWorld(new T.Vector3(x,0,z))
    const fore=new T.Vector3(direction,0,0).transformDirection(bridge.matrixWorld)
    const hull={x:centre.x,z:centre.z,dx:fore.x,dz:fore.z,sections,reach:Math.hypot(6.5,beam/2)}
    obstacles.push({x:centre.x,z:centre.z,hull,radius:beam/2,top:dolphinCrown})

    const point=(u:number,v:number,y:number):Point=>[x+u*direction,y,z+v*direction]
    const cap:Plan[]=[]
    for(const [aft,w] of sections)cap.push([-aft,-w])
    for(let j=sections.length-1;j>=0;j--)cap.push([-sections[j][0],sections[j][1]])
    function rim(plan:Plan[],y:number,factor=1){return plan.map(([u,v])=>point(u*factor,v*factor,y))}
    function sides(a:Point[],b:Point[],paint:T.Color){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length
        triangle(a[i],a[j],b[j],paint)
        triangle(a[i],b[j],b[i],paint)
      }
    }
    function cover(ring:Point[],paint:T.Color){
      for(let i=2;i<ring.length;i++)triangle(ring[0],ring[i-1],ring[i],paint)
    }

    const bottom=rim(cap,neck),cornice=rim(cap,dolphinCrown-.125),roof=rim(cap,dolphinCrown,.978)
    sides(bottom,cornice,base)
    sides(cornice,roof,rimColor)
    cover(roof,base)
    cover(bottom.reverse(),collar)
    // El fuste continúa sumergido. La longitud bajo el agua es orientativa.
    const tube:Plan[]=Array.from({length:8},(_,i)=>[3.5*Math.cos(i*Math.PI/4),-3.5*Math.sin(i*Math.PI/4)])
    sides(rim(tube,neck-24),rim(tube,neck),collar)

    // La banda oscura de la cara del canal recoge la sombra de
    // los anclajes. Se ve distinta de la línea de pleamar en el árido.
    const face=(v:number,y:number)=>point(6.52,v,y)
    const patch=(a:number,b:number,lo:number,hi:number,paint:T.Color)=>{
      triangle(face(a,lo),face(a,hi),face(b,hi),paint)
      triangle(face(a,lo),face(b,hi),face(b,lo),paint)
    }
    patch(-1.655,1.655,neck+.6,dolphinCrown-.16,rubber)
    for(const side of [-1,1]){
      const v=side*1.72
      patch(v-.065,v+.065,neck+.5,dolphinCrown-.15,metal)
    }
    // Cajetín sobre la coronación y peana de fundición. Sin luces ni
    // señal náutica inventada. El PNOA solo permite distinguir la huella.
    const socket:Plan[]=[[3.95,-.58],[3.95,.58],[5.42,.58],[5.42,-.58]]
    const foot=rim(socket,dolphinCrown+.19)
    sides(rim(socket,dolphinCrown),foot,collar)
    cover(foot,metal)
    const casePlan:Plan[]=[[4.32,-.37],[4.32,.37],[5.12,.37],[5.12,-.37]]
    const lid=rim(casePlan,dolphinCrown+1.42)
    sides(rim(casePlan,dolphinCrown+.19),lid,x<0?new T.Color(0xa45139):metal)
    cover(lid,rimColor)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  concrete.vertexColors=true
  const mesh=new T.Mesh(geometry,concrete)
  mesh.name='Rande · duques de alba'
  bridge.add(mesh)
  return mesh
}
