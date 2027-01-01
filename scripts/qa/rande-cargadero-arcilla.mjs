// node scripts/qa/rande-cargadero-arcilla.mjs /tmp/coto.json
// The first LOD of the live model, in metres, before texturing.
import {readFileSync,writeFileSync} from 'node:fs'
import {Matrix4,Color,Vector3,MeshStandardMaterial} from 'three/webgpu'
import {cargoFrame} from '../../src/rande-cargadero.ts'
import {caissons,shoe,pierLength} from '../../src/rande-cargadero-site.ts'

const shots=JSON.parse(readFileSync(new URL('rande-cargadero-vistas.json',import.meta.url)))
const masonry=new MeshStandardMaterial(),iron=new MeshStandardMaterial()
const lod=cargoFrame({masonry,iron})
lod.updateMatrixWorld(true)
const local=v=>lod.worldToLocal(new Vector3(...v)).toArray()
for(const shot of Object.values(shots)){
  shot.ojo=local(shot.ojo)
  shot.mira=local(shot.mira)
}
const batches=[],matrix=new Matrix4(),tint=new Color()
lod.levels[0].object.traverse(mesh=>{
  if(!mesh.isInstancedMesh)return
  const {geometry:g,count,name}=mesh
  const xyz=g.getAttribute('position'),index=g.getIndex()
  const points=Array.from({length:xyz.count},(_,i)=>[xyz.getX(i),xyz.getY(i),xyz.getZ(i)])
  const vertex=i=>index?index.getX(i):i
  const triangles=Array.from({length:(index?.count??xyz.count)/3},(_,i)=>[vertex(i*3),vertex(i*3+1),vertex(i*3+2)])
  const parts=Array.from({length:count},(_,i)=>{
    mesh.getMatrixAt(i,matrix)
    mesh.getColorAt(i,tint)
    return {matrix:matrix.premultiply(mesh.matrix).toArray(),rgb:tint.toArray()}
  })
  batches.push({name,points,triangles,parts,metal:mesh.material===iron})
})
const reference=[caissons[0]+9-pierLength/2,shoe.top,shoe.w+shoe.width/2-.86]
const path=process.argv[2]
if(!path)throw new Error('Indica un archivo JSON de salida')
writeFileSync(path,JSON.stringify({batches,shots,reference}))
console.log(batches.map(b=>b.name+' '+b.parts.length).join(' · '))
