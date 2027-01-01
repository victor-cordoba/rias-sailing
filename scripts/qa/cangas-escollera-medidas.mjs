// Compara dos copias del puerto aun cuando una sea anterior al nuevo material.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Matrix4,Scene,Vector3} from 'three/webgpu'

const root=resolve(process.env.CANGAS_ROOT||process.cwd(),'src')
const source=name=>import(pathToFileURL(resolve(root,name+'.ts')))
const read=name=>readFile(resolve(root,name+'.b64'),'utf8')
const {coastField}=await source('height-field')
const {buildPort,portObstacles}=await source('port')
const {dikeCangas}=await source('cangas')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const scene=new Scene(),harbour=buildPort(scene,height)
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const others=[],batches=[]
scene.traverse(o=>{
  if(!o.isInstancedMesh)return
  const centre=o.boundingSphere?.center
  if(/^Puerto · (rock|rubble)$/.test(o.name)&&centre&&Math.hypot(centre.x+4544,centre.z+1700)<500){
    batches.push(o)
    return
  }
  others.push([o.name,o.count,hash([...o.instanceMatrix.array]),o.instanceColor?hash([...o.instanceColor.array]):null])
})
assert.equal(batches.length,2)
for(const [label,items] of [['Obstáculos',portObstacles],['Siluetas',harbour.skyline],['Otras instancias agrupadas',others]]){
  console.log(label,items.length,hash(items))
}

// Solo el lote grande. La piedra menuda incluye el encuentro con tierra.
const blocks=batches.find(m=>m.name==='Puerto · rock')
const pos=blocks.geometry.getAttribute('position'),p=new Vector3(),matrix=new Matrix4()
let maxY=-Infinity,maxD=0,outside=0,core=0,walk=0
for(let i=0;i<blocks.count;i++){
  blocks.getMatrixAt(i,matrix)
  let crossed=false,aboveCore=false,onPath=false
  for(let j=0;j<pos.count;j++){
    p.fromBufferAttribute(pos,j).applyMatrix4(matrix)
    const d=Math.min(...dikeCangas.map(({a,c,s,length})=>{
      const x=p.x-a.x,z=p.z-a.z,u=Math.max(0,Math.min(length,x*c+z*s))
      return Math.hypot(x-u*c,z-u*s)
    }))
    maxY=Math.max(maxY,p.y)
    maxD=Math.max(maxD,d)
    if(d>6.85)crossed=true
    // Sobre el núcleo de 6,20 m hay una losa de 6,50 m y 18 cm de canto.
    if(d<3.10&&p.y>3.32)aboveCore=true
    if(d<3.25&&p.y>3.50)onPath=true
  }
  if(crossed)outside++
  if(aboveCore)core++
  if(onPath)walk++
}
console.table({bloques:blocks.count,triangulosPorBloque:blocks.geometry.index.count/3,
  cotaMaxima:maxY,distanciaMaximaAlEje:maxD,salientes:outside,sobreNucleo:core,invasionesPaseo:walk})
