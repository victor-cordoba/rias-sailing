import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Box3,DoubleSide,Group,Matrix4,Raycaster,Vector3} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {outboardLegs} from '../src/launch-outboards.ts'

function bank(){
  const g=new Group(),drive=outboardLegs(g)
  const [legs,port,starboard]=g.children
  g.updateMatrixWorld(true)
  return {g,drive,legs,port,starboard}
}

function instance(mesh,i){
  const m=new Matrix4()
  mesh.getMatrixAt(i,m)
  return m.premultiply(mesh.matrixWorld)
}
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b)

test('Los ocho soportes tocan el espejo y las cuatro colas cubren la fundición original',async()=>{
  const buffer=await readFile(new URL('../public/modelos/planeadora.glb',import.meta.url))
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'')
  scene.rotation.y=Math.PI
  scene.updateMatrixWorld(true)
  const {legs,port,starboard}=bank(),ray=new Raycaster()
  let transom,shell
  scene.traverse(o=>{
    if(o.material?.name==='Carbon_Fiber')transom=o
    if(o.material?.name==='Shiny_Black_Metal')shell=o
  })
  for(const mesh of [transom,shell,legs])mesh.material.side=DoubleSide
  function depth(mesh,x,y,reverse=false){
    ray.set(new Vector3(x,y,reverse?3.78:5),new Vector3(0,0,reverse?1:-1))
    return ray.intersectObject(mesh,false)[0]?.point.z
  }
  const bounds=new Box3().setFromBufferAttribute(legs.geometry.attributes.position)
  let previous
  for(let i=0;i<4;i++){
    const shaft=new Vector3().setFromMatrixPosition(instance(i<2?port:starboard,i%2))
    const {x}=shaft
    near(x,new Vector3().setFromMatrixPosition(instance(legs,i)).x)
    near(depth(transom,x+.019,shaft.y),4.494,.002)
    if(i)assert.ok(x-previous-(bounds.max.x-bounds.min.x)>.028)
    previous=x
    for(const side of [-1,1])for(const y of [.32,.48,.555]){
      const at=x+side*.126,embed=depth(transom,at,y)-depth(legs,at,y,true)
      assert.ok(embed>0&&embed<.081,'Apoyo de la oreja en el espejo '+embed)
    }
    // En la primera arcilla sobresalía el perfil antiguo a estas alturas.
    for(const y of [.08,.18,.34,.45,.5,.59]){
      const old=depth(shell,x,y)
      assert.ok(old>4.42&&depth(legs,x,y)>old)
    }
  }
})

test('El disco barrido queda bajo la placa, a popa del talón y libre de las demás colas',()=>{
  const {port,starboard}=bank()
  const p=new Vector3()
  for(const pair of [port,starboard])for(const i of [0,1]){
    const m=instance(pair,i),pivot=new Vector3().setFromMatrixPosition(m)
    const points=pair.geometry.attributes.position
    let radius=0
    for(let j=0;j<points.count;j++){
      p.fromBufferAttribute(points,j).applyMatrix4(m)
      const r=Math.hypot(p.x-pivot.x,p.y-pivot.y)
      if(r>.069)assert.ok(p.z>4.397,'La pala atraviesa el talón')
      radius=Math.max(r,radius)
    }
    near(radius,.17)
    near(-.068-(pivot.y+radius),.010)
    assert.ok(radius*2<.569)
  }
})

test('Las dos bandas giran en sentidos opuestos con pasos opuestos',()=>{
  const {port,starboard,drive}=bank()
  const before=[instance(port,0),instance(starboard,0)]
  drive(1/60,1)
  for(const [side,mesh] of [port,starboard].entries()){
    const m=instance(mesh,0),start=before[side]
    const delta=m.elements[1]*start.elements[0]-m.elements[0]*start.elements[1]
    assert.ok(side===0?delta>0:delta<0)
    // Proyectar la velocidad tangencial sobre las normales de las palas.
    // En avante ambas hélices deben impulsar el agua hacia popa (+Z).
    const {position,normal}=mesh.geometry.attributes
    const p=new Vector3(),n=new Vector3()
    let sum=0,count=0
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      if(Math.hypot(p.x,p.y)<.09)continue
      p.transformDirection(m)
      n.fromBufferAttribute(normal,i).transformDirection(m)
      sum+=Math.sign(delta)*(p.x*n.y-p.y*n.x)*n.z
      count++
    }
    assert.ok(sum/count>.1)
  }
})

test('El giro conserva la fase en pausa, invierte con la palanca y se apaga por inercia',()=>{
  function phase(hz,lever){
    const {port,drive}=bank()
    const version=()=>port.instanceMatrix.version
    const a=version()
    drive(1/hz,0)
    assert.equal(version(),a)
    for(let i=0;i<hz/10;i++)drive(1/hz,lever)
    const mat=instance(port,0),b=version()
    drive(0,-lever)
    assert.equal(version(),b)
    drive(1/hz,0)
    assert.ok(version()>b)
    for(let i=0;i<2*hz;i++)drive(1/hz,0)
    const c=version()
    drive(1/hz,0)
    assert.equal(version(),c)
    return Math.atan2(mat.elements[1],mat.elements[0])
  }
  const forward=phase(60,1)
  assert.ok(forward>0)
  near(forward,phase(30,1))
  near(forward,-phase(60,-1))
})

test('El equipo comparte malla de hélices y una única textura en tres llamadas',()=>{
  const {g,legs,port,starboard}=bank()
  assert.equal(g.children.length,3)
  assert.equal(port.geometry,starboard.geometry)
  assert.equal(port.material,starboard.material)
  assert.equal(legs.material,port.material)
  assert.equal(legs.material.roughnessMap,legs.material.metalnessMap)
  assert.equal(legs.material.aoMap.image.data.byteLength,65536)
  assert.ok(g.children.every(m=>m.isInstancedMesh))
  assert.ok(g.children.reduce((total,m)=>total+m.geometry.index.count/3*m.count,0)<16000)
})
