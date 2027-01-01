// node scripts/qa/rande-aleman-arcilla.mjs /tmp/aleman.json
// Usa la malla de dibujo y la altura interpolada del juego. El mar, la
// figura de referencia y las ópticas solo se montan en la escena de estudio.
import {readFileSync,writeFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three/webgpu'
import {coastField} from '../../src/height-field.ts'
import {aleman,alemanPoint,alemanLocal} from '../../src/rande-aleman-site.ts'
import {alemanForm} from '../../src/rande-aleman-form.ts'
import {vistas} from './rande-aleman-vistas.mjs'

if(!process.argv[2])throw Error('Falta la ruta de salida de la malla')
const read=k=>readFileSync(new URL('../../src/'+k+'.b64',import.meta.url),'utf8')
const {height}=await coastField(read('vigo'),read('harbours'))
const batches=[]
function mesh(name,points,triangles){
  batches.push({name,points,triangles,metal:false,
    parts:[{matrix:new Matrix4().toArray(),rgb:[.3,.3,.3]}]})
}
const p=alemanForm().getAttribute('position')
mesh('Alemán · restos de hormigón',Array.from({length:p.count},(_,i)=>
  new Vector3().fromBufferAttribute(p,i).toArray()),
  Array.from({length:p.count/3},(_,i)=>[i*3,i*3+1,i*3+2]))

const pts=[],faces=[],stride=97
for(let u=-27;u<=69;u++)for(let i=0;i<stride;i++){
  const v=i-48,{x,z}=alemanPoint(u,v),j=pts.length
  pts.push([v,height(x,z),-u])
  if(i&&u>-27)faces.push([j-stride-1,j-stride,j],[j-stride-1,j,j-1])
}
mesh('Ladera · altura del juego',pts,faces)

function local([x,y,z]){
  const {u,v}=alemanLocal(x,z)
  return [v,y,-u]
}
const shots={costado:{ojo:[62,8,-28],mira:[0,16,-14],fov:28},
  apoyos:{ojo:[-26,12,-49],mira:[0,15,-17],fov:35},
  caseta:{ojo:[11,29,-42],mira:[0,22,-27],fov:32},
  planta:{ojo:[0,69,-14],mira:[0,0,-14.4],fov:47}}
for(const [name,{ojo,mira,fov}] of Object.entries(vistas))
  shots[name]={ojo:local(ojo),mira:local(mira),fov}
writeFileSync(process.argv[2],JSON.stringify({batches,shots,
  reference:[2.1,aleman.deck,-30.55],first:'costado',model:'Cargadero-del-Aleman.blend'}))
console.log(p.count/3,'triángulos de estructura y',faces.length,'del terreno de estudio')
