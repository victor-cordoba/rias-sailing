// node scripts/qa/cabo-home-arcilla.mjs /tmp/home.json
// blender -b -t 1 -P scripts/blender/rande-cargadero.py -- /tmp/home.json /tmp/home frente galeria perfil
// Unidades y ejes del juego, sin trasladar Y. La suave pasada de arcilla
// comprueba proporciones y apoyos. El material del juego se revisa aparte.
import {readFile,writeFile} from 'node:fs/promises'
import {coastField} from '../../src/height-field.ts'
import {caboHomeForm} from '../../src/cabo-home-form.ts'
import {caboHome as site,homePoint} from '../../src/cabo-home-site.ts'

const out=process.argv[2]
if(!out)throw Error('Indica una ruta de salida para el JSON de Cabo Home')
const load=name=>readFile(new URL('../../src/'+name+'.b64',import.meta.url),'utf8')
const [relief,...patches]=await Promise.all(['vigo','harbours','cies','alcabre','toralla','baiona','cabos'].map(load))
const field=await coastField(relief,patches.join('\n'))
const g=caboHomeForm(field.height,true)
const {position:p,color:c,acabado:s}=g.attributes
const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const batches=[],byCoat=new Map()
const round=v=>Math.round(v*1e5)/1e5
// El lector de Blender recibe un material por lote. Reagrupar solo aquí,
// sin alterar índices, forma ni número de dibujos dentro del simulador.
for(let i=0;i<g.index.count;i+=3){
  const k=g.index.getX(i),rgb=[c.getX(k),c.getY(k),c.getZ(k)],tag=rgb.join('-')
  if(!byCoat.has(tag)){
    const b={name:'Cabo Home · acabado '+(batches.length+1),metal:s.getY(k)>.4,points:[],triangles:[],parts:[{matrix,rgb}]}
    batches.push(b)
    byCoat.set(tag,{b,seen:new Map()})
  }
  const {b,seen}=byCoat.get(tag)
  const triangle=[i,i+1,i+2].map(j=>{
    const t=g.index.getX(j)
    if(!seen.has(t)){
      seen.set(t,b.points.length)
      b.points.push([p.getX(t),p.getY(t),p.getZ(t)].map(round))
    }
    return seen.get(t)
  })
  b.triangles.push(triangle)
}

// El mismo recorte de relieve de 8 m y la misma diagonal que harbourSurface.
// Solo aparece en el archivo de trabajo, nunca se añade otra costa al juego.
const a=field.patches.find(p=>p.contains(site.x,site.z))
if(a?.step!==8)throw Error('Falta el parche de Cabo Home')
const points=[],triangles=[],w=21
for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const x=a.x0+8*(Math.floor((site.x-a.x0)/8)+i-10)
  const z=a.z0+8*(Math.floor((site.z-a.z0)/8)+j-10)
  const k=points.length
  points.push([x-site.x,a.sample(x,z),z-site.z].map(round))
  if(i<w-1&&j<w-1)triangles.push([k,k+w,k+1],[k+1,k+w,k+w+1])
}
batches.push({name:'Terreno de control · cabos.b64',points,triangles,metal:false,parts:[{matrix,rgb:[.19,.17,.14]}]})
const local=(x,y,z)=>[x-site.x,y,z-site.z]
function path(u,y,v){
  const {x,z}=homePoint(u,v)
  return local(x,y,z)
}
const shots={
  frente:{ojo:path(1.1,24.6,31),mira:[0,30,0],fov:38},
  galeria:{ojo:path(2.95,40.25,6.9),mira:[0,37.68,0],fov:26},
  acceso:{ojo:path(-6.7,25.4,10.8),mira:path(0,23.45,1.5),fov:31},
  perfil:{ojo:local(-11275.62,87.11,-1835.72),mira:local(-11957.70,19.01,-1028.91),fov:4.39},
  agua:{ojo:local(-11886.57,2.42,-1112.82),mira:[0,24,0],fov:35}
}
const reference=path(-.66,site.deck,2.25)
await writeFile(out,JSON.stringify({batches,shots,reference,first:'frente',model:'Faro-Cabo-Home.blend'}))
console.log(g.name,g.index.count/3,'triángulos de torre y',triangles.length,'de apoyo')
