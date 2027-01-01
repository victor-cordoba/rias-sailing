import * as T from 'three/webgpu'
import {attribute} from 'three/tsl'
import {bodyFor,crewSolver,type Body} from './crew-body.ts'
import {articulate,fingersFor,type Fingers} from './crew-fingers.ts'
import {cross,minus,dot,plus,unit,type Frame,type V} from './crew-frames.ts'
import type {Role} from './crew-greet.ts'

// Medidas en planeadora.glb, en metros tras el giro de runabout. La columna
// queda unos milímetros por debajo del centro del aro. Solo giran aro y radios.
const centre=new T.Vector3(-.27007,1.46828,1.23201)
const tilt=Math.atan2(.428,.904),cos=Math.cos(tilt),sin=Math.sin(tilt),radius=.1543
// El visor y la zona táctil usan las mismas cotas que los dedos.
export const launchRim={centre:centre as Readonly<T.Vector3>,radius} as const
const mounted=new WeakMap<T.Group,T.Mesh|null>()

// Los tres radios de canto vivo quedaban en medio del agarre. Parejas de
// varillas rematadas bajo la goma y una tapa sobre el eje fijo del mecanismo.
// Agrupar en el propio volante para no multiplicar las llamadas de dibujo.
function steeringWheel(){
  const points:number[]=[],normals:number[]=[],colours:number[]=[],faces:number[]=[],surface:number[]=[]
  const steel=0xd7e1ea,dark=0x171f27
  function add(g:T.BufferGeometry,tint:number,rubber=false){
    const first=points.length/3,c=new T.Color(tint)
    for(let i=0;i<g.attributes.position.count;i++){
      colours.push(c.r,c.g,c.b)
      if(rubber)surface.push(.54,.02)
      else surface.push(.25,.67)
    }
    points.push(...g.attributes.position.array)
    normals.push(...g.attributes.normal.array)
    for(const i of g.index!.array)faces.push(first+i)
  }
  // El casco se duplicó de tamaño. Recuperar el círculo medido y reducir
  // la sección de la empuñadura de 47 a 32 mm para poder cerrar la mano.
  add(new T.TorusGeometry(radius,.016,12,64),0x1a2229,true)
  for(const a of [0,Math.PI,-Math.PI/2]){
    for(const k of [-1,1]){
      const rod=new T.CylinderGeometry(.007,.009,.11,12,1,true)
      rod.scale(1,1,.68).translate(k*.011,.098,.002).rotateZ(a-Math.PI/2)
      add(rod,steel)
      const socket=new T.CylinderGeometry(.009,.008,.014,10)
      add(socket.translate(k*.011,.14,.002).rotateZ(a-Math.PI/2),0x89959d)
    }
  }
  // Perfiles torneados, radio y cota en milímetros.
  function cap(profile:number[][],colour:number){
    const path=profile.map(([r,z])=>new T.Vector2(r/1000,z/1000))
    add(new T.LatheGeometry(path,32).rotateX(Math.PI/2),colour)
  }
  cap([[0,-9],[53,-9],[57,-6],[57,9],[55,12],[40,12],[39,10]],steel)
  add(new T.CylinderGeometry(.036,.039,.004,32).rotateX(Math.PI/2).translate(0,0,.011),dark,true)
  for(let i=0;i<6;i++){
    const bolt=new T.CylinderGeometry(.0025,.0032,.0018,6)
    add(bolt.rotateX(Math.PI/2).translate(.048,0,.0124).rotateZ(Math.PI*i/3),0x535e64)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('finish',new T.Float32BufferAttribute(surface,2))
  g.setIndex(faces)
  const material=new T.MeshStandardNodeMaterial({vertexColors:true})
  const finish=attribute('finish','vec2')
  material.roughnessNode=finish.x
  material.metalnessNode=finish.y
  return new T.Mesh(g,material)
}

function extract(hull:T.Group){
  let shell:T.Mesh|undefined
  hull.traverse(o=>{
    const m=o as T.Mesh
    if(m.isMesh&&!Array.isArray(m.material)&&m.material.name==='Shiny_Black_Metal')shell=m
  })
  if(!shell)return null
  const source=shell.geometry,{position,normal}=source.attributes,index=source.index
  if(!index||!position||!normal)return null

  // El volante comparte primitiva con los fuerabordas, la consola y los
  // interruptores. Separar en el sistema local del eje sin cortar triángulos.
  hull.updateWorldMatrix(true,true)
  const frame=new T.Matrix4().makeRotationX(-tilt).setPosition(centre)
  const local=frame.invert().multiply(hull.matrixWorld.clone().invert()).multiply(shell.matrixWorld)
  const moving=new Uint8Array(position.count),p=new T.Vector3()
  let vertices=0
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(local)
    if(p.z<-.059||p.z>.026)continue
    const r=Math.hypot(p.x,p.y)
    if(r>.182||r<.12&&!(r<.034&&p.z<-.0175))continue
    moving[i]=1
    vertices++
  }
  // Si cambia el modelo, conservar íntegra la copia estática hasta medirla.
  if(vertices!==390)return null
  const fixed:number[]=[]
  for(let t=0;t<index.count;t+=3){
    const a=index.getX(t),b=index.getX(t+1),c=index.getX(t+2)
    if(moving[a]!==moving[b]||moving[a]!==moving[c])return null
    if(!moving[a])fixed.push(a,b,c)
  }
  if(index.count-fixed.length!==672*3)return null

  // model() comparte geometría entre copias. Cambiar exclusivamente el índice
  // del nodo de A Voadora, dejando intactos la caché y Fariña Express.
  const rest=new T.BufferGeometry()
  for(const [key,value] of Object.entries(source.attributes))rest.setAttribute(key,value)
  rest.setIndex(fixed)
  shell.geometry=rest

  const wheel=steeringWheel()
  wheel.name='Volante · A Voadora'
  wheel.position.copy(centre)
  wheel.rotation.x=-tilt
  wheel.castShadow=wheel.receiveShadow=true
  hull.add(wheel)
  return wheel
}

// Dos esqueletos de mano. Centro en metros hacia la muñeca y fuera de la
// palma, dos pendientes del eje entre nudillos, apertura de índice a meñique.
// El pulgar rodea el aro curvo según la inclinación del antebrazo al virar.
function fit(id:Role){
  if(id==='capitan')return {x:.002,y:.0267,u:-.32,v:.114,curl:[.827,.413,.352,.236],indexLift:.070,thumb:(t:number)=>1.13-.112*t}
  if(id==='nemo')return {x:-.00035,y:.02636,u:-.308,v:.083,curl:[.96,.395,.378,.122],thumb:(t:number)=>1.12-.13*t}
  if(id==='gabi')return {x:.0062,y:.0154,u:-.074,v:-.292,curl:[.65,.728,.43,.59],thumb:(t:number)=>1.428-.37*t}
  return {x:.0061,y:.0148,u:-.094,v:-.258,curl:[.59,.86,.422,.57],thumb:(t:number)=>1.412-.37*t}
}

export function launchHands(id:Role,body:Body,f:Fingers){
  // Dedos y normales en la copia del piloto. Conservar compartidos el
  // atlas, los pesos del esqueleto y el resto de atributos de solo lectura.
  const geo=new T.BufferGeometry(),attrs=body.geo.attributes
  for(const [key,value] of Object.entries(attrs))geo.setAttribute(key,value)
  geo.setIndex(body.geo.index)
  const pos=(attrs.position as T.BufferAttribute).clone()
  const source=(attrs.normal as T.InterleavedBufferAttribute).data
  const facing=new T.InterleavedBuffer(source.array.slice(),source.stride)
  geo.setAttribute('position',pos)
  for(const key of ['normal','weft']){
    const a=attrs[key] as T.InterleavedBufferAttribute
    geo.setAttribute(key,new T.InterleavedBufferAttribute(facing,a.itemSize,a.offset,a.normalized))
  }
  const fingers=articulate(geo,f)
  if(!fingers)return
  // En Three 180 DynamicDrawUsage fuerza el envío en cada dibujo, incluso
  // si hold() no cambia la postura. En estas dos copias basta la versión
  // que avanzan los dedos al girar y el intervalo de manos de abajo.
  pos.setUsage(T.StaticDrawUsage)
  facing.setUsage(T.StaticDrawUsage)
  const joints={...body.header.joints},{x,y,u,v,curl,thumb,indexLift=0}=fit(id)
  for(const side of ['.L','.R']){
    const grip=joints['grip'+side],axis=unit(joints['thumb'+side])
    const wrist=minus(joints['hand'+side],grip)
    const along=unit(plus(wrist,axis,-dot(wrist,axis)))
    const out=side==='.L'?cross(axis,along):cross(along,axis)
    joints['grip'+side]=plus(plus(grip,along,x),out,y)
    joints['thumb'+side]=unit(plus(plus(axis,along,u),out,v))
  }
  const {solve}=crewSolver({bones:body.header.bones,joints})
  let start=Infinity,end=0,last=NaN
  for(const i of f.index){start=Math.min(start,i);end=Math.max(end,i+1)}
  function hold(steer:number){
    if(Math.abs(last-steer)<.004)return
    last=steer
    for(const side of [0,1] as const){
      const t=.5+.5*(side?steer:-steer)
      // Al rotar la muñeca del Capitán también cambia el ángulo del
      // índice. Sin esa compensación la yema se separaba hasta 4,56 mm.
      fingers!.shape(side,'puño','suelta',[thumb(t),curl[0]+indexLift*t,curl[1],curl[2],curl[3]])
    }
    // Solo se sube a la GPU la franja que contiene las dos manos.
    pos.clearUpdateRanges()
    pos.addUpdateRange(3*start,3*(end-start))
    facing.clearUpdateRanges()
    facing.addUpdateRange(facing.stride*start,facing.stride*(end-start))
  }
  return {geo,solve,hold}
}

type Actor={mesh:T.Object3D,solve:(frames:Frame[],shafts:(V|undefined)[])=>void}
const gloves=new WeakMap<T.Object3D,(steer:number)=>void>()
function gripFor(actor:Actor,id:Role,steer:number){
  const mesh=actor.mesh as T.SkinnedMesh,known=gloves.get(mesh)
  if(known)return known(steer)
  const body=bodyFor(id),f=fingersFor(id)
  if(!body||!f||!mesh.isSkinnedMesh)return
  const grip=launchHands(id,body,f)
  if(!grip)return
  mesh.geometry=grip.geo
  actor.solve=(frames,shafts)=>mesh.skeleton.boneMatrices!.set(grip.solve(frames,shafts))
  gloves.set(mesh,grip.hold)
  grip.hold(steer)
}

type Pose={frames:Frame[],shafts:(V|undefined)[]}
export function launchHelm(hull:T.Group,steer:number,size:number,pose?:Pose,id?:Role|'gaspar',actor?:Actor){
  let wheel=mounted.get(hull)
  if(wheel===undefined){
    wheel=extract(hull)
    mounted.set(hull,wheel)
  }
  if(!wheel)return

  // El recorrido de las manos de pilotPose es de 24° a cada banda. Tomar
  // la dirección filtrada de la lancha, también al soltar el dedo y en pausa.
  wheel.rotation.z=-.42*steer
  if(!pose||id==='gaspar')return
  if(id&&actor)gripFor(actor,id,steer)
  for(let i=0;i<2;i++){
    // Agarre por encima de los dos radios laterales para dejar paso al
    // pulgar. Cada mano conserva su punto material durante todo el giro.
    const hand=pose.frames[4+6*i].p
    const a=Math.PI/2+(i?-.93:.93)+wheel.rotation.z
    const u=Math.cos(a),v=Math.sin(a)
    hand[0]=(centre.x+radius*u)/size
    hand[1]=(centre.y+radius*v*cos)/size
    hand[2]=(centre.z-radius*v*sin)/size
    pose.shafts[i]=[-v,u*cos,-u*sin]
  }
}
