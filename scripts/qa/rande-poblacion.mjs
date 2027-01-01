// Banco de CPU del caserío. Usa las listas de la Xunta ya en memoria,
// sin coste de red ni de dibujo y sin excluir los solares del puerto.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Color,Scene} from 'three/webgpu'
import {marks,station,views} from './rande-poblacion-vistas.mjs'

const [out,...names]=process.argv.slice(2)
assert.ok(out,'Indica un fichero de salida JSON')
const root=resolve(process.env.RANDE_ROOT||process.cwd()),runs=Number(process.env.SERIES||3)
assert.ok(Number.isInteger(runs)&&runs>=1&&runs<=24)
const source=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')))
const {homes}=await source('homes'),{coastField}=await source('height-field')
const {sheets,awayFromTile}=await source('sheets')
const read=name=>readFile(resolve(root,'src',name+'.b64'),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const tiles=sheets.flatMap(s=>s.homes)
const average=(a,f)=>+(a.reduce((n,x)=>n+f(x),0)/a.length).toFixed(3)
const quantile=(a,q)=>+[...a].sort((x,y)=>x-y)[Math.ceil(a.length*q)-1].toFixed(3)
const sha=()=>createHash('sha256')
const thread=process.threadCpuUsage??process.cpuUsage

// Triángulos enviados a dibujo por la celda. La franja lejana usa el
// centro de cada triángulo y el ángulo horizontal, sin resolver oclusión.
function measure(mesh,vista){
  const {dx,dz,half}=station(vista),g=mesh.geometry,indices=g.index.array
  const [x,,z]=vista.ojo,p=g.attributes.position.array,n=mesh.visible?g.drawRange.count:0
  const hash=sha().update(indices)
  for(const attr of Object.values(g.attributes))hash.update(attr.array)
  let nearby=0,across=0
  for(let i=0;i<n;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    const u=(p[a]+p[b]+p[c])/3-x,w=(p[a+2]+p[b+2]+p[c+2])/3-z
    if(u*u+w*w<1500*1500)nearby++
    const front=u*dx+w*dz
    if(front>1800&&Math.abs(u*dz-w*dx)<half*front)across++
  }
  return {nearby,across,triangles:n/3,hash:hash.update(String(n)).digest('hex')}
}

async function sample(view,data){
  const scene=new Scene(),{x,z}=station(view)
  const update=homes(scene,height,new Color(),tiles,[])
  const native=globalThis.fetch
  let files=0
  try{
    globalThis.fetch=async url=>{
      const bytes=data.get(url)
      assert.ok(bytes,'Tesela no prevista '+url)
      files++
      return {ok:true,arrayBuffer:async()=>bytes}
    }
    update(x,z,false)
    await new Promise(done=>setImmediate(done))
  }finally{globalThis.fetch=native}
  assert.equal(files,data.size)
  const frames=[],cost=[],signatures=[],end=[]
  for(let step=1;step<=marks.at(-1);step++){
    const before=thread(),start=performance.now()
    update(x,z,false)
    const wall=performance.now()-start,cpu=thread(before)
    cost.push({wall,cpu:(cpu.user+cpu.system)/1000})
    end.push(scene.children.length)
  }
  // Los edificios quedan fijos en esta prueba. Leer sus índices al
  // final mantiene las sumas de control fuera del intervalo medido.
  let cells=0,nearby=0,across=0,triangles=0,first=0,settled=0,last=0
  for(let step=1;step<=marks.at(-1);step++){
    for(let j=last;j<end[step-1];j++){
      const mesh=scene.children[j]
      if(mesh.name!=='Casas · Xunta')continue
      const m=measure(mesh,view)
      signatures.push(m.hash)
      triangles+=m.triangles
      nearby+=m.nearby
      across+=m.across
      cells+=+mesh.visible
      if(!first&&across)first=step
      settled=step
    }
    last=end[step-1]
    if(marks.includes(step))frames.push({step,cells,nearby,across,triangles})
  }
  assert.ok(settled>0&&settled<marks.at(-1),'No se ha estabilizado el caserío')
  scene.traverse(o=>o.geometry?.dispose())
  return {frames,first,settled,hash:sha().update(signatures.sort().join('')).digest('hex'),cost}
}

const report={}
for(const name of names.length?names:Object.keys(views)){
  const view=views[name]
  assert.ok(view,'Vista desconocida '+name)
  const {x,z}=station(view),data=new Map()
  for(const key of tiles)if(awayFromTile(x,z,key)<5600){
    const file='geodata/casas-'+key+'.bin',b=await readFile(resolve(root,'public',file))
    data.set('./'+file,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
  }
  const results=[]
  // La primera construcción sirve de calentamiento para el motor de JS.
  for(let i=0;i<=runs;i++){
    globalThis.gc?.()
    const result=await sample(view,data)
    if(i)results.push(result)
  }
  const {frames,first,settled,hash}=results[0]
  for(const q of results)assert.equal(q.hash,hash)
  const time={}
  for(const k of ['wall','cpu']){
    const active=results.flatMap(r=>r.cost.slice(0,settled).map(c=>c[k]))
    const steady=results.flatMap(r=>r.cost.slice(settled).map(c=>c[k]))
    const first24=results.map(r=>r.cost.slice(0,24).reduce((n,c)=>n+c[k],0))
    time[k]={mean:average(active,x=>x),p95:quantile(active,.95),peak:quantile(active,1),
      first24:quantile(first24,.5),steady:average(steady,x=>x)}
  }
  const turns=marks.at(-1)
  const medianCpu=Array.from({length:turns},(_,i)=>quantile(results.map(r=>r.cost[i].cpu),.5))
  report[name]={frames,first,settled,hash,time,medianCpu}
  console.log(name,'primera',first,'última',settled,hash.slice(0,12))
  console.table(frames)
  console.log(time)
}
await writeFile(out,JSON.stringify({node:process.version,clock:thread.name,runs,report},null,2)+'\n')
