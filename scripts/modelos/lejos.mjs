// Versión de lejos de un modelo de public/modelos: la misma forma con muchos
// menos triángulos y sin texturas, porque usa los materiales del modelo
// entero. `error` es lo que puede moverse la superficie, en metros. Uso:
//   node scripts/modelos/lejos.mjs <modelo> <error en metros>
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dedup,prune,flatten,join,weld,simplify,meshopt,dequantize,getBounds,transformMesh} from '@gltf-transform/functions'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'

const [,,nombre,metros]=process.argv,carpeta='public/modelos/'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const doc=await io.read(carpeta+nombre+'.glb'),root=doc.getRoot()
const cuenta=()=>root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0)
const antes=cuenta(),{min,max}=getBounds(root.listScenes()[0])
await doc.transform(dequantize(),flatten())
// El modelo ya está en metros, pero empaquetado: se hornea la matriz.
for(const node of root.listNodes())if(node.getMesh()){
  transformMesh(node.getMesh(),node.getWorldMatrix())
  node.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
}
// Las normales partidas en cada arista no dejan simplificar: las pone el juego, una por cara.
for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){p.setAttribute('NORMAL',null);p.setAttribute('TANGENT',null)}
await doc.transform(join({keepNamed:false}),weld())
// `simplify` mide el error en partes del lado mayor de cada pieza.
const lado=Math.max(...max.map((v,i)=>v-min[i]))
await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:0,error:+metros/lado}))
for(const tex of root.listTextures())tex.dispose()
await doc.transform(prune({keepAttributes:true}),dedup({propertyTypes:['Accessor']}),meshopt({encoder:MeshoptEncoder,level:'medium'}))
await io.write(carpeta+nombre+'-lejos.glb',doc)
console.log(nombre,antes,'→',cuenta(),'triángulos, piezas',root.listMeshes().flatMap(m=>m.listPrimitives()).length,root.listMaterials().length,'materiales')
