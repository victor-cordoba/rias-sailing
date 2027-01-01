import * as T from 'three/webgpu'
import {materialColor,mix,modelWorldMatrixInverse,normalLocal,positionLocal,smoothstep,texture,transformNormalToView,uniform,vec2,vec3,vec4} from 'three/tsl'
import {polish} from './j80-finish.ts'
import {wearTexture} from './weather-wear.ts'
import {dropletMap,sprayFilm} from './launch-finish-wet.ts'
import {sunShare,sunward} from './daylight.ts'
import type {State} from './sim.ts'

// La consola pertenece al mismo material que el fondo del casco en el
// original de Fariña. Extraer solo el componente verificado. Medir después
// de deshacer la cuantización del GLB, el giro de runabout y la escora.
export function separateConsole(hull:T.Group){
  let shell:T.Mesh|undefined
  hull.traverse(o=>{
    const m=o as T.Mesh
    if(m.isMesh&&!Array.isArray(m.material)&&m.material.name==='Carbon_Fiber')shell=m
  })
  if(!shell)return
  const g=shell.geometry,index=g.index,{position,normal}=g.attributes
  if(!index||!position||!normal)return
  hull.updateWorldMatrix(true,true)
  const pose=hull.matrixWorld.clone().invert().multiply(shell.matrixWorld)
  const rotate=new T.Matrix3().getNormalMatrix(pose)
  const p=new T.Vector3(),table=new Int32Array(position.count).fill(-1)
  const xyz:number[]=[],normals:number[]=[],take:number[]=[],keep:number[]=[]
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(pose)
    if(Math.abs(p.x)>=.54||p.y<=.34||p.y>=1.91||p.z<=.51||p.z>=1.22)continue
    table[i]=xyz.length/3
    xyz.push(p.x,p.y,p.z)
    p.fromBufferAttribute(normal,i).applyNormalMatrix(rotate)
    normals.push(p.x,p.y,p.z)
  }
  if(xyz.length!==135*3)return
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(table[a]>=0&&table[b]>=0&&table[c]>=0)take.push(table[a],table[b],table[c])
    else if(table[a]<0&&table[b]<0&&table[c]<0)keep.push(a,b,c)
    else return // Otro modelo. No se abre una grieta por forzar el recorte.
  }
  if(take.length!==247*3||!keep.length)return
  // Un índice nuevo. Posiciones, normales y materiales de la original
  // siguen disponibles para Fariña Express, también en la misma sesión.
  const rest=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(g.attributes))rest.setAttribute(key,attr)
  rest.setIndex(keep)
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  surface.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  surface.setIndex(take)
  surface.computeBoundingSphere()
  shell.geometry=rest
  return surface
}

export function consoleFinish(hull:T.Group){
  const geometry=separateConsole(hull)
  if(!geometry)return
  const film=sprayFilm(),liquid=uniform(0),residue=uniform(0),fall=uniform(0)
  const material=new T.MeshPhysicalNodeMaterial({color:0xe9e4d6,roughness:.34})
  const p=positionLocal,n=normalLocal
  // Sobre la cara de popa un metro en el mapa equivale a un metro en
  // la consola. El respaldo y las paredes laterales no reciben esa sombra.
  const screen=vec2(p.x.div(1.12).add(.5),p.y.sub(.86).div(1.12))
  const mask=smoothstep(.45,.84,n.z).mul(smoothstep(.86,1.02,p.y))
  const ambient=uniform(0)
  // Mantener la misma textura incluso si se empieza a dibujar antes
  // de recibir el mapa. Un fallo de red deja la fibra sin oclusión.
  const contact=typeof document==='undefined'?new T.Texture():
    new T.TextureLoader().load('./modelos/voadora-contact.webp',()=>{ambient.value=1},
      undefined,()=>{/* Sin sombra de contacto. */})
  contact.anisotropy=4
  const ao=texture(contact,screen).r.oneMinus().mul(mask).mul(ambient).clamp(0,.96)
  // Las estrías y los depósitos secos quedan fijos en el moldeo. Solo
  // cambia de altura el frente de agua que escurre entre las gotas.
  const plane=vec2(p.x.add(p.z.mul(.43)),p.y.add(p.z.mul(.23)))
  const deposits=texture(wearTexture(),plane.mul(1.17))
  const fired=polish()
  const footprint=vec2(plane.x,p.y.sub(p.z.mul(.41))).div(.21)
  const drop=texture(dropletMap(),footprint)
  const drip=texture(dropletMap(),footprint.add(vec2(0,fall))).a
  const pool=liquid.mul(deposits.b.mul(.52).add(.66)).add(liquid.mul(drip).mul(.47))
  const beads=liquid.mul(2).min(1).mul(drop.b)
  const wet=pool.add(beads).clamp(0,1)
  const salt=deposits.g.mul(.18).add(deposits.r.mul(.08)).mul(residue.add(.2)).mul(wet.oneMinus())
  const shade=deposits.b.sub(.5).mul(.11).add(deposits.r.sub(.5).mul(.08))
  const pigment=materialColor.rgb.mul(shade.add(1)).add(salt.mul(.54))
  // La película de lluvia refleja el entorno. Cada menisco concentra
  // luz en la cara opuesta al sol. La posición de la gota queda anclada
  // a la pieza cuando cambian el rumbo y la dirección de la luz.
  const tilt=drop.rg.sub(128/255).mul(liquid.mul(2.25).min(1))
  const lens=vec3(tilt.x,tilt.y,tilt.x.mul(.43).sub(tilt.y.mul(.41)))
  const tangent=lens.sub(n.mul(lens.dot(n)))
  const sun=modelWorldMatrixInverse.mul(vec4(sunward,0)).xyz.normalize()
  const side=tangent.dot(sun).mul(smoothstep(0,.32,n.dot(sun))).mul(sunShare)
  const rim=tangent.dot(tangent).mul(.88).add(beads.mul(.115))
  const focus=side.mul(-1.55).sub(tilt.y.mul(.32)).sub(rim).clamp(-.68,.72)
  material.colorNode=pigment.mul(wet.mul(-.116).add(1)).mul(ao.mul(-.74).add(1)).mul(focus.add(1))
  const haze=fired?.haze.mul(.19)??0
  material.roughnessNode=mix(deposits.r.mul(.12).add(.285).add(haze).add(salt),.158,wet).clamp(.115,.64)
  material.clearcoatNode=wet.mul(.44).add(.29)
  material.clearcoatRoughnessNode=mix(deposits.b.mul(.12).add(.125).add(salt),.08,wet)
  const resin=fired?n.add(fired.slope):n
  const beadsNormal=resin.add(tangent.mul(1.92))
  material.normalNode=transformNormalToView(resin.add(tangent.mul(.21)).normalize())
  material.clearcoatNormalNode=transformNormalToView(beadsNormal.normalize())
  const consoleMesh=new T.Mesh(geometry,material)
  consoleMesh.name='Gelcoat · A Voadora'
  consoleMesh.castShadow=consoleMesh.receiveShadow=true
  hull.add(consoleMesh)
  const update=(s:State,dt:number,rain:number)=>{
    const l=s.launch
    if(!l)film.reset()
    else film.step(dt,{speed:s.speed,sea:s.chop,rain,sun:sunShare.value,air:l.air,impact:l.blow,sinceImpact:l.slap})
    liquid.value=film.water
    residue.value=film.salt
    fall.value=film.slide
  }
  return {mesh:consoleMesh,film,liquid,update}
}
