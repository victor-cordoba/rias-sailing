// Une malla y texturas de hornear.py en un GLB para el juego: WebP y meshopt.
//   node scripts/modelos/amarrados/empaquetar.mjs <carpeta de hornear> <destino> [nombre...]
// Mallas L0, L1 y L2; canal rojo de la segunda textura: dónde va la pintura.
import {readdir,stat} from 'node:fs/promises'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions'
import {meshopt,prune,weld} from '@gltf-transform/functions'
import {MeshoptEncoder} from 'meshoptimizer'
import sharp from 'sharp'

const [,,desde,hasta,...pedidos]=process.argv
await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const nombres=pedidos.length?pedidos:(await readdir(desde)).filter(f=>f.endsWith('-crudo.glb')).map(f=>f.slice(0,-10))
for(const nombre of nombres){
  const doc=await io.read(`${desde}/${nombre}-crudo.glb`),root=doc.getRoot()
  doc.createExtension(EXTTextureWebP).setRequired(true)
  const barco=doc.createMaterial('barco').setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(1)
  const textura=async(archivo,lado,quality)=>doc.createTexture(archivo).setMimeType('image/webp')
    .setImage(await sharp(`${desde}/${nombre}-${archivo}.png`).removeAlpha().resize(lado,lado,{fit:'fill'}).webp({quality}).toBuffer())
  const {width}=await sharp(`${desde}/${nombre}-color.png`).metadata()
  barco.setBaseColorTexture(await textura('color',width,80)).setMetallicRoughnessTexture(await textura('orm',width<1024?width/2:width/4,78))
  for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives())p.setMaterial(barco)
  await doc.transform(prune(),weld(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
  await io.write(`${hasta}/${nombre}.glb`,doc)
  console.log(nombre,Math.round((await stat(`${hasta}/${nombre}.glb`)).size/1024)+' KB')
}
