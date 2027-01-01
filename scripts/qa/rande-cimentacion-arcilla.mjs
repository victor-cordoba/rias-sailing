// node scripts/qa/rande-cimentacion-arcilla.mjs /tmp/duques.json
// Se exportan los lotes originales en el sistema local del puente. Las
// matrices de los coches no se incluyen en la comprobación de obra civil.
import {writeFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {buildRande} from '../../src/rande.ts'
import {dolphinCrown,dolphins} from '../../src/rande-cimentacion.ts'
import {cameras} from './rande-cimentacion.mjs'

const output=process.argv[2]
if(!output)throw Error('Indica el nombre del archivo JSON de salida')
const bridge=buildRande(new T.Scene(),[]).structure
bridge.updateMatrixWorld(true)
// Primer plano de las ópticas. No exportar también la silueta de lejos.
const foot=bridge.getObjectByName('Rande · cimentaciones')
if(foot?.isLOD)foot.levels.forEach(({object},i)=>{object.visible=i===0})
const relative=bridge.matrixWorld.clone().invert()
const batches=[],instance=new T.Matrix4()
bridge.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.instanceMatrix?.usage===T.DynamicDrawUsage)return
  const {geometry:g}=mesh
  const xyz=g.getAttribute('position'),index=g.getIndex()
  const points=Array.from({length:xyz.count},(_,i)=>[xyz.getX(i),xyz.getY(i),xyz.getZ(i)])
  const vertex=i=>index?index.getX(i):i
  const triangles=Array.from({length:(index?.count??xyz.count)/3},
    (_,i)=>[vertex(3*i),vertex(3*i+1),vertex(3*i+2)])
  const pose=relative.clone().multiply(mesh.matrixWorld)
  const parts=Array.from({length:mesh.isInstancedMesh?mesh.count:1},(_,i)=>{
    instance.identity()
    if(mesh.isInstancedMesh)mesh.getMatrixAt(i,instance)
    return {matrix:instance.premultiply(pose).toArray(),rgb:[.3,.3,.3]}
  })
  const name=mesh.name||(g.type==='CylinderGeometry'?'Tirantes':'Tablero y pretiles')
  batches.push({name,points,triangles,parts,metal:false})
})
const {x,z}=dolphins[0]
// El testigo de escala, de 1,75 m, tiene ambos pies sobre el hormigón.
const reference=[x+2.8,dolphinCrown,z+2.1]
writeFileSync(output,JSON.stringify({batches,shots:cameras,reference,
  first:'esquina',model:'Duques-de-alba-Rande.blend'}))
console.log(batches.map(b=>b.name+' '+b.parts.length).join(' · '))
