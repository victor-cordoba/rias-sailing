// Aligera un GLB ajeno para el juego: quita piezas, reduce texturas a WebP,
// une mallas por material, simplifica y lo deja en metros, apoyado en y=0,
// centrado y con la proa o el morro hacia +Z. Uso:
//   node scripts/modelos/aligerar.mjs <receta> <original.glb> <salida.glb>
// Las recetas están en recetas.mjs. Los originales no entran en Git.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dedup,prune,flatten,join,weld,simplify,textureCompress,metalRough,
  meshopt,getBounds,transformMesh} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
import {recetas} from './recetas.mjs'

const [,,nombre,origen,salida]=process.argv
const receta=recetas[nombre]
if(!receta||!origen||!salida)throw new Error('Uso: aligerar.mjs <'+Object.keys(recetas).join('|')+'> <original.glb> <salida.glb>')
await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const doc=await io.read(origen)
const root=doc.getRoot()
await doc.transform(metalRough())
// Retoque de la malla: quitar rótulos en relieve, repartir pinturas, añadir placas.
await receta.retocar?.(doc,sharp)

// Piezas fuera: insignias, matrículas, bultos.
for(const node of root.listNodes()){
  const mesh=node.getMesh()
  if(mesh&&receta.quitar?.some(r=>r.test(mesh.getName())||r.test(node.getName())))node.setMesh(null)
}
// Las piezas sin material reciben uno propio, de nombre `base`.
let base
for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives())
  if(!prim.getMaterial())prim.setMaterial(base??=doc.createMaterial('base'))
// Retoque por material: color, brillo o quitar mapas que no se aprecian.
for(const mat of root.listMaterials())receta.material?.(mat,doc)
await doc.transform(prune(),dedup())
root.listTextures().forEach((tex,i)=>tex.setName('t'+i).setURI(''))
await receta.extra?.(root,sharp,salida)
// Pintura sobre las texturas antes de reducirlas.
for(const tex of root.listTextures())if(receta.pintar){
  const out=await receta.pintar(tex,sharp,root)
  if(out)tex.setImage(out).setMimeType('image/png')
}
for(const tex of root.listTextures()){
  const lado=receta.lado?receta.lado(tex,root):1024
  // Sin lado, la textura se queda como viene (paletas de color).
  if(!lado)continue
  await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[lado,lado],quality:82,
    pattern:new RegExp('^'+tex.getName()+'$')}))
}
await doc.transform(flatten(),join({keepNamed:false}),weld())
if(receta.reducir<1)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:receta.reducir,error:receta.error??.001}))

// Metros, suelo en y=0, centro en el origen, morro a +Z.
const scene=root.listScenes()[0]
const giro=receta.giro??0,c=Math.cos(giro),s=Math.sin(giro)
const turn=[c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]
const bake=m=>{for(const node of root.listNodes()){const mesh=node.getMesh();if(mesh)transformMesh(mesh,m)}}
await doc.transform(flatten())
for(const node of root.listNodes())if(node.getMesh()){
  // Tras flatten, cada nodo con malla cuelga de la escena: se hornea su matriz.
  transformMesh(node.getMesh(),node.getWorldMatrix())
  node.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
}
bake(turn)
let b=getBounds(scene)
const k=receta.eslora/(b.max[2]-b.min[2])
bake([k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1])
b=getBounds(scene)
const suelo=receta.suelo?.(b)??b.min[1]
bake([1,0,0,0,0,1,0,0,0,0,1,0,-(b.min[0]+b.max[0])/2,-suelo,-(b.min[2]+b.max[2])/2,1])
// Remate sobre el modelo ya en su sitio: bandas de color pegadas al casco.
await receta.rematar?.(doc)
await doc.transform(prune(),dedup(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
root.getAsset().copyright=receta.credito
await io.write(salida,doc)
b=getBounds(scene)
let tris=0
for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives())tris+=p.getIndices().getCount()/3
console.log(nombre,'triángulos',tris,'caja',b.min.map(v=>+v.toFixed(2)),b.max.map(v=>+v.toFixed(2)))
