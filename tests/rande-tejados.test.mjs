import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Matrix4,Scene} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {homesGeometry,readHomes} from '../src/homes.ts'
import {buildPort} from '../src/port.ts'
import {bridgePoint} from '../src/rafts.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const barrios=[bridgePoint(493,657),bridgePoint(590,566),bridgePoint(121,332)]
const patches=await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))
const {height}=await coastField(await read('vigo'),patches.join('\n'))

test('Rande · los tres barrios conservan la silueta del agua sin dibujar tejados sueltos',()=>{
  const scene=new Scene(),{skyline}=buildPort(scene,height)
  // Las dos alturas del caserío aproximado siguen sirviendo para sombrear el mar.
  const casas=barrios.flatMap(({x,z})=>{
    const grupo=skyline.filter(p=>Math.hypot(p.x-x,p.z-z)<250&&
      [6.5,9.5].some(h=>Math.abs(p.top-height(p.x,p.z)-h)<.001))
    assert.ok(grupo.length>0,'Falta la silueta del barrio de '+Math.round(x))
    return grupo
  })
  // Las casas de la Xunta llevan las paredes y el tejado en la misma malla.
  // Buscar faldones inclinados que se hayan colado en las cajas del puerto.
  const matrix=new Matrix4()
  let cajas=0,sueltos=0
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh||mesh.name!=='Puerto · box')return
    cajas+=mesh.count
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const m=matrix.elements
      // Desnivel de un extremo al otro en el eje local Z de la pieza.
      if(Math.abs(m[9])<.1)continue
      if(casas.some(p=>Math.hypot(p.x-m[12],p.z-m[14])<4&&m[13]>p.top&&m[13]<p.top+2.5))sueltos++
    }
  })
  assert.ok(cajas>0,'No se encontraron las piezas del puerto')
  assert.equal(sueltos,0,'Faldones suspendidos sobre la ladera')
})

test('Rande · las fachadas de la tesela 6-2 se apoyan en la pendiente de las dos márgenes',async()=>{
  const b=await readFile(new URL('../public/geodata/casas-6-2.bin',import.meta.url))
  const casas=readHomes(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'6-2')
  for(const {x,z} of barrios){
    const {geometry}=homesGeometry(casas.filter(p=>Math.hypot(p.x-x,p.z-z)<250),height)
    assert.ok(geometry,'Faltan las casas del barrio de '+Math.round(x))
    const {position,tint,uv}=geometry.attributes
    let bases=0
    for(let i=0;i<position.count;i++){
      // En las paredes de vivienda, V negativa identifica el pie del muro.
      if(tint.getW(i)<.99||uv.getY(i)>=0)continue
      bases++
      const a=position.getX(i),b=position.getZ(i)
      assert.ok(position.getY(i)<=height(a,b)+.01,'Muro en el aire en '+a+', '+b)
    }
    assert.ok(bases>0,'Sin apoyos en el barrio de '+Math.round(x))
  }
})
