// Aplicar una vez tras montar el cuadro y extraer el volante. La máscara
// se aloja en la geometría propia de la lancha. Comparte la película de
// agua con el gelcoat. Solo el revestimiento del aro añade una textura.
import * as T from 'three/webgpu'
import {attribute,float,materialMetalness,materialRoughness,normalLocal,positionLocal,smoothstep,uniform,vec3,vec4} from 'three/tsl'
import {launchGrip} from './launch-finish-grip.ts'

function fittings(hull:T.Group,mesh:T.Mesh){
  const g=mesh.geometry,{position}=g.attributes,index=g.index
  // La primitiva ya solo pertenece a la lancha. Han salido 144 triángulos
  // de teclas antiguas y 672 del volante con tres radios.
  if(!index||index.count!==17352*3||g.getAttribute('launchCast'))return
  hull.updateWorldMatrix(true,true)
  const pose=hull.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const p=new T.Vector3(),mask=new T.Uint8BufferAttribute(new Uint8Array(position.count*4),4,true)
  const live=new Set(index.array),counts=[0,0,0,0]
  for(const i of live){
    const {x,y,z}=p.fromBufferAttribute(position,i).applyMatrix4(pose)
    if(x>-.412&&x<-.135&&y>1.64&&y<1.87&&z>.83&&z<1.01)mask.setZ(i,1)
    else if(x>-.37&&x<-.17&&y>1.26&&y<1.51&&z>1.02&&z<1.26)mask.setW(i,1)
    else if(Math.abs(x)<.645&&y>1.16&&y<2.30&&z>.77&&z<1.26){
      // El marco nunca se aleja más de 35 mm de este plano.
      mask.setX(i,1).setY(i,T.MathUtils.smoothstep(z-.215*y-.535,.055,.115))
    }
  }
  function group(i:number){return mask.getX(i)+2*mask.getZ(i)+3*mask.getW(i)}
  for(let k=0;k<index.count;k+=3){
    const id=group(index.getX(k))
    if(id!==group(index.getX(k+1))||id!==group(index.getX(k+2)))return
    counts[id]++
  }
  if(counts[1]===1303&&counts[2]===36&&counts[3]===218)return mask
}

export function launchFittings(hull:T.Group,liquid=uniform(0)){
  const wheel=hull.getObjectByName('Volante · A Voadora') as T.Mesh|undefined
  const panel=hull.getObjectByName('Instrumentos · A Voadora') as T.Mesh|undefined
  let metal:T.Mesh|undefined
  hull.traverse(o=>{
    const m=o as T.Mesh
    if(m.isMesh&&!Array.isArray(m.material)&&m.material.name==='Shiny_Black_Metal')metal=m
  })
  if(!metal||!wheel||!panel||!(metal.material instanceof T.MeshStandardMaterial)||
    !(panel.material instanceof T.MeshStandardNodeMaterial)||!panel.material.roughnessNode||
    !(wheel.material instanceof T.MeshStandardNodeMaterial))return
  const mask=fittings(hull,metal)
  if(!mask)return
  metal.geometry.setAttribute('launchCast',mask)
  const {name,roughness,metalness,color,side}=metal.material
  const mat=new T.MeshStandardNodeMaterial({name,roughness,metalness,color,side})
  const m=attribute('launchCast','vec4'),w=liquid.clamp(0,1)
  // El lacado de la empuñadura se pule donde apoya la mano. El cubrevisor
  // satinado limita el destello sobre el cristal. Mantener negro el soporte.
  mat.roughnessNode=materialRoughness.add(m.dot(vec4(-.06,-.085,.11,.03)))
    .sub(w.mul(m.dot(vec4(.08,.006,.155,.118))))
  mat.metalnessNode=materialMetalness.sub(m.dot(vec4(.15,.10,.27,.21)))
  metal.material=mat

  // Las caras salientes de goma van más pulidas. El vidrio y los números
  // conservan exactamente el nodo de rugosidad, la emisión y sus UV.
  const f=attribute('panelFinish','vec3')
  const rocker=smoothstep(.005,.02,f.x.sub(.57).abs()).oneMinus()
  const top=smoothstep(.79,.97,normalLocal.dot(vec3(0,.432,.902)))
  const dry=float(panel.material.roughnessNode).sub(rocker.mul(top).mul(.085))
  const water=w.mul(f.z.oneMinus()).mul(smoothstep(.2,.57,f.x).mul(.19).add(.08))
  panel.material.roughnessNode=dry.mul(water.oneMinus())

  // El brillo de los dos apoyos gira con el aro. Los radios brillan más
  // que los casquillos. Se conserva la pintura del buje y de los tornillos.
  const b=attribute('finish','vec2'),r=positionLocal.xy.length()
  const rim=smoothstep(.11,.13,r).mul(smoothstep(.08,.2,b.y).oneMinus())
  const patches=smoothstep(.085,.32,positionLocal.y.div(r.max(.02)).sub(.60).abs()).oneMinus()
  const steel=smoothstep(.54,.665,attribute('color','vec3').r)
  wheel.material.roughnessNode=b.x.sub(steel.mul(.06)).sub(rim.mul(patches).mul(.065))
    .sub(w.mul(rim.mul(.115).add(steel.mul(.04))))
  wheel.material.metalnessNode=b.y.add(steel.mul(.20))
  launchGrip(wheel.geometry,wheel.material,rim,patches,w)
  return mask
}
