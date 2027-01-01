// A Voadora · oclusión de los herrajes fijos sobre el frente de gelcoat.
// Desde la raíz, con Node 24, Blender 4.3, NumPy y Pillow con WebP en Blender.
// node --experimental-strip-types scripts/qa/voadora-contact.mjs --hornear --vista /tmp/puesto.png
// Sin --hornear contrasta el WebP existente con la geometría. --mapa cambia su ruta.
// 512², 2,1875 mm por texel. +Z mira a popa. En metros, u=.5+x/1.12,
// v=(y-.86)/1.12. Fila 0 = arriba, flipY=true, NoColorSpace, R lineal.
// 247 triángulos receptores. Visera 36, columna 218 e instrumentos 4630.
// 128 rayos por texel próximo, alcance 100 mm. En f727909a a 1/5/10/15 mm,
// R bilineal 144/172/195/211 en la visera y 160/235/246/247 en la placa.
// Fondo 255. Las zonas más oscuras (mínimo 16) quedan detrás de las placas.
// GLB adaptado de Zodiac de DenisGLabrecque, CC BY 4.0, procedencia en ASSETS.md.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {launchHelm} from '../../src/launch-helm.ts'
import {launchPanel} from '../../src/launch-panel.ts'

const {values}=parseArgs({options:{
  hornear:{type:'boolean'},vista:{type:'string'},
  mapa:{type:'string',default:'public/modelos/voadora-contact.webp'},
}})
const raw=await readFile('public/modelos/planeadora.glb')
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
const hull=new T.Group()
scene.rotation.y=Math.PI // mismo giro que runabout
hull.add(scene)
assert.ok(launchPanel(hull))
launchHelm(hull,0,1) // deja fija la columna y separa el aro. No se incluye el aro.
hull.updateMatrixWorld()
assert.ok(hull.getObjectByName('Volante · A Voadora'))
const meshes=[]
scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
const consoleBody=meshes.find(m=>m.material.name==='Carbon_Fiber')
const hardware=meshes.find(m=>m.material.name==='Shiny_Black_Metal')
const panel=hull.getObjectByName('Instrumentos · A Voadora')

// El GLB comparte primitivas con casco y motores. Tomar solo los índices
// vivos después de retirar las teclas originales y el volante de Fariña.
function extract(mesh,expected,inside,tint){
  const {index,attributes:{position,color}}=mesh.geometry
  const p=Array.from({length:position.count},(_,i)=>
    new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld))
  const faces=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),tri=[p[a],p[index.getX(i+1)],p[index.getX(i+2)]]
    if(!tri.some(inside))continue
    assert.ok(tri.every(inside),'La selección corta una pieza del GLB')
    const rgb=tint??new T.Color().fromBufferAttribute(color,a)
    faces.push([tri.map(v=>v.toArray()),rgb.toArray()])
  }
  assert.equal(faces.length,expected)
  return faces
}
const shell=extract(consoleBody,247,({x,y,z})=>
  Math.abs(x)<.54&&y>.34&&y<1.91&&z>.51&&z<1.22,new T.Color(0xe9e4d6))
const hood=extract(hardware,36,({x,y,z})=>
  x>-.412&&x<-.135&&y>1.64&&y<1.87&&z>.83&&z<1.01,new T.Color(0x14191d))
const column=extract(hardware,218,({x,y,z})=>
  x>-.37&&x<-.17&&y>1.26&&y<1.51&&z>1.02&&z<1.26,new T.Color(0x14191d))
const switches=extract(panel,4630,()=>true)

// Proyección independiente con Three. Su profundidad se vuelve a comprobar
// en el BVH de Blender en el centro del mismo texel, sin el volante delante.
const targets=[
  ['cristal',130,107,panel],['pulsador',62,197,panel],
  ['balancín superior',255,234,panel],['balancín inferior',446,280,panel],
  ['tornillo',338,223,panel],['visera',191,109,hardware],
  ['columna',132,272,hardware],['gelcoat',370,150,consoleBody],
].map(([label,i,j,mesh])=>{
  const x=((i+.5)/512-.5)*1.12,y=.86+(1-(j+.5)/512)*1.12
  const ray=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1))
  const [hit]=ray.intersectObjects([consoleBody,hardware,panel],false)
  assert.equal(hit?.object.name,mesh.name,label)
  return [label,i,j,hit.point.z]
})
const result=spawnSync(process.env.BLENDER||'blender',
  ['-b','--factory-startup','-t','2','--python-exit-code','1','-P','scripts/blender/voadora-contact.py'],{
    input:JSON.stringify({...values,shell,fixtures:[...hood,...column,...switches],targets}),
    stdio:['pipe','inherit','inherit'],
  })
if(result.error)throw result.error
assert.equal(result.status,0,'Comprobar el diagnóstico de Blender')
