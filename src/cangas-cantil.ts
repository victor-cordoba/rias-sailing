import * as T from 'three/webgpu'
import {attribute,cameraViewMatrix,materialColor,mix,normalViewGeometry,normalWorldGeometry,
  positionView,positionWorld,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {peirao} from './cangas-salgueiron-site.ts'
import {salgueironMouths} from './cangas-salgueiron.ts'

// El frente de la galería también usa piedra. Se conserva su material
// original. Solo entran los paños construidos por debajo del paseo.
type Section={matrix:T.Matrix4,color:number}
export const belowPromenade=({matrix}:Section)=>matrix.elements[13]<peirao.floor

// Una copia de 512 px de los mapas CC0 de Monterreal. La luminancia
// conserva las juntas y las dos diferencias de color dan la normal.
function plasteredStone(map:T.Texture,level=uniform(0)){
  const material=new T.MeshStandardNodeMaterial()
  material.name='Cangas · fábrica del cantil'
  const {x,z,angle}=peirao,c=Math.cos(angle),s=Math.sin(angle)
  const p=positionWorld.sub(vec3(x,0,z)),n=normalWorldGeometry,y=p.y
  const u=p.x.mul(c).sub(p.z.mul(s)),v=p.x.mul(s).add(p.z.mul(c))
  const top=n.y.abs(),edge=smoothstep(.72,.82,n.z.abs())
  const along=mix(v.negate(),u,edge)
  const face=vec2(along,mix(y,u,top))
  const role=attribute('quayCover','vec4')
  const luma=vec3(.299,.587,.114)
  // La hilada se mide en metros y continúa donde cambia el ancho de
  // la instancia. Las manchas tienen una escala mayor que las juntas.
  const broad=texture(map,face.div(vec2(27,16))).rgb.dot(luma).sub(.5)
  const streak=texture(map,face.div(vec2(5.2,17))).rgb.dot(luma).sub(.5)
  const course=face.add(vec2(along.mul(.285).sin().mul(.43),along.mul(.35).sin().mul(.055)))
  const block=texture(map,course.div(vec2(9.2,6.1))).rgb
  const grey=block.dot(luma),grain=grey.sub(.5)
  const depth=smoothstep(95,510,positionView.length()).oneMinus()
  const relief=vec2(block.r,block.b).sub(grey).mul(depth)

  // El hormigón de coronación se ha perdido a distintas alturas.
  // Los restos rojizos se concentran sobre el arranque de la rampa.
  const worn=y.add(broad.mul(1.31)).add(grain.mul(.68))
  const concrete=smoothstep(3.51,3.66,worn).max(role.r)
  const patch=smoothstep(5,9,v.sub(37.5).abs()).oneMinus().mul(smoothstep(2.44,2.96,worn))
  const repair=patch.mul(smoothstep(-.13,.13,grain.add(broad)))
  const pattern=grain.mul(4.7).add(broad.mul(1.12)).add(1).clamp(.28,1.65)
  const granite=materialColor.rgb.mul(vec3(.306,.329,.349)).mul(pattern)
  const rust=mix(granite,granite.mul(vec3(1.75,1.03,1.05)),repair)
    .mul(vec3(1).add(vec3(.24,.25,.29).mul(patch)))
  // El friso conserva el tinte cálido de las instancias originales y
  // la losa uno gris azulado. Compensarlos sólo al pintar el hormigón.
  const greyCoat=mix(vec3(.55,.68,.91),vec3(.63,.62,.62),role.r)
  const cement=greyCoat.mul(grain.mul(.79).add(broad.mul(1.02))
    .add(streak.mul(.68)).add(1).clamp(.54,1.38))
  const faceColour=mix(rust,cement,concrete)

  // El saliente da sombra al caño sur. Las dos manchas de escorrentía
  // siguen los umbrales del muro, incluso al mirar desde el otro lado.
  const [north,south]=salgueironMouths().map(q=>(q.x-x)*s+(q.z-z)*c)
  // Cercos oscuros en las tres juntas que se ven en el frente de
  // hormigón. Se deshacen al pie de la losa, sobre la piedra.
  const offset=v.sub(south)
  const seam=offset.abs().min(offset.add(3.8).abs()).min(offset.sub(3.1).abs())
  const marks=smoothstep(.03,.24,seam.add(streak.mul(.44))).oneMinus()
    .mul(smoothstep(2.65,2.91,worn).oneMinus()).mul(role.r)
  const cap=smoothstep(4.31,4.68,worn).mul(top.oneMinus())
  const apron=smoothstep(1.6,3.72,v.sub(south+.5).abs()).oneMinus()
  const shadow=apron.mul(smoothstep(.28,2.06,y)).mul(smoothstep(2.29,2.34,y).oneMinus())
  const outlet=v.sub(south).abs().min(v.sub(north).abs())
  const stain=smoothstep(.29,1.18,outlet.add(streak.mul(1.24))).oneMinus()
    .mul(smoothstep(1.68,2.18,worn).oneMinus())
  const damp=y.sub(level).add(broad.mul(.83)).add(grain.mul(.84))
  const wet=smoothstep(.61,1.57,damp).oneMinus().max(stain.mul(.88))
  const algae=mix(vec3(1),vec3(.20,.23,.27),wet)
  const runoff=smoothstep(.02,.19,streak.negate()).mul(.18)
  const shade=mix(vec3(1),vec3(.081,.134,.24),shadow).mul(runoff.oneMinus())
  // El tinte de cada bloque no debe dibujar rectángulos en medio de
  // una misma hilada. Conservar el oscurecimiento de las zonas mojadas.
  const blend=smoothstep(2.34,3.08,y).oneMinus().mul(concrete.oneMinus())
    .mul(shadow.mul(.8).oneMinus()).mul(wet.mul(.75).oneMinus())
  const correction=mix(vec3(1),role.gba.mul(255/128),blend)
  const occlusion=marks.mul(.56).max(cap.mul(.48)).oneMinus()
  material.colorNode=faceColour.mul(algae).mul(shade).mul(correction).mul(occlusion)
  material.roughnessNode=wet.mul(-.49).add(.93).add(grain.mul(.21)).sub(marks.mul(.08)).clamp(.36,.99)

  const tangent=vec3(n.z,0,n.x.negate())
  const slope=tangent.mul(relief.x).add(vec3(0,relief.y,0))
    .mul(mix(1.82,.23,concrete)).mul(top.oneMinus())
  material.normalNode=normalViewGeometry.add(cameraViewMatrix.mul(vec4(slope,0)).xyz).normalize()
  return material
}

export function dressCantil(mesh:T.InstancedMesh,parts:Section[],level=uniform(0)){
  mesh.name='Peirao de Salgueirón · cantil'
  // El primer byte distingue la losa y los umbrales. Los tres restantes
  // corrigen el tinte y mantienen la alineación de WebGPU.
  const flags=new Uint8Array(4*parts.length)
  const tint=new T.Color()
  parts.forEach(({matrix,color},i)=>{
    if(matrix.elements[5]<1)flags[4*i]=255
    const channels=tint.setHex(color).toArray()
    for(const [j,target] of [.36,.33,.28].entries()){
      const factor=.2+.8*target/Math.max(.01,channels[j])
      flags[4*i+j+1]=Math.min(255,Math.round(factor*128))
    }
  })
  mesh.geometry.setAttribute('quayCover',new T.InstancedBufferAttribute(flags,4,true))
  if(typeof document==='undefined')return
  let retry=0
  const load:typeof mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    if(globalThis.navigator?.onLine===false||retry&&performance.now()<retry)return
    const e=camera.matrixWorld.elements
    const zoom=camera instanceof T.PerspectiveCamera?Math.min(2.5,Math.max(1,camera.projectionMatrix.elements[5]/2)):1
    if((e[12]-peirao.x)**2+(e[14]-peirao.z)**2>(780*zoom)**2)return
    mesh.onBeforeRender=T.Object3D.prototype.onBeforeRender
    new T.TextureLoader().load('./geodata/cangas-cantil.webp',map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      mesh.material=plasteredStone(map,level)
    },undefined,()=>{
      // Un solo reintento si se vuelve a dibujar el muelle. Sin reloj
      // de fondo y sin retirar el acabado común al perder la conexión.
      if(retry)return
      retry=performance.now()+1000
      mesh.onBeforeRender=load
    })
  }
  mesh.onBeforeRender=load
}
