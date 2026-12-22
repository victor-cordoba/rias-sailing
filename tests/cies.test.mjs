import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {beachWeights} from '../src/sand-profile.ts'
import {sandWater} from '../src/sand-water.ts'
import {coastField} from '../src/height-field.ts'
import {starts} from '../src/navigation.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const data=await read('cies')
const {height,base,patches}=await coastField(await read('vigo'),(await read('harbours'))+'\n'+data)

test('Cíes · mallas, texturas PNOA y coordenadas de llegada',async()=>{
  const meta=JSON.parse(await readFile(new URL('../public/geodata/cies.json',import.meta.url)))
  const sha=v=>createHash('sha256').update(v).digest('hex')
  assert.equal(sha(data),meta['cies.b64'].sha256)
  for(const name of ['1-3.webp','1-4.webp']){
    assert.equal(sha(await readFile(new URL('../public/geodata/'+name,import.meta.url))),meta[name].sha256)
  }
  const grids=patches.filter(p=>p.x0< -12000)
  assert.equal(grids.length,5)
  for(const p of grids){
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      if(i&&j&&i<p.width-1&&j<p.rows-1)continue
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      assert.equal(p.sample(x,z),base.sample(x,z))
    }
  }
  const site=starts.find(p=>p.name==='Cíes · Rodas')
  assert.equal(height(site.x,site.z),0)
  assert.ok(grids.some(p=>p.contains(site.x,site.z)))
})

test('La franja turquesa de Rodas sigue la playa y no invade el lago ni la cara atlántica',()=>{
  const tint=sandWater(Array.from({length:201},(_,i)=>-14300+i/2))
  assert.equal(tint(-14300,2410),0)
  assert.equal(tint(-15000,2400),0)
  assert.equal(tint(-14250,1890),0)
  assert.equal(tint(-13000,2400),0)
  assert.equal(tint(-14250,2410),1)
  assert.ok(tint(-14210,2410)>tint(-14000,2410))
})

import {grade,groundCover,heath,outcropGrade} from '../src/rodas-cover.ts'
import {lightCies,quayAxis} from '../src/rodas.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'

test('Rodas · el brezal queda tras la laguna y la duna conserva arena al este',()=>{
  const {scrub,rocks}=groundCover(height)
  const grass=scrub.filter(s=>s.x> -14500)
  assert.ok(grass.length>120&&scrub.length-grass.length>300&&rocks.length>30)
  assert.ok(scrub.length<6500&&rocks.length<600)
  for(const p of [...scrub,...rocks]){
    assert.equal(p.y,height(p.x,p.z))
    assert.ok(p.y>=3&&p.w>0)
  }
  for(const p of grass)assert.ok(p.y>=3.9&&height(p.x+14,p.z)>=2.6)
  for(const p of scrub.filter(p=>p.x< -14500)){
    const slope=grade(height,p.x,p.z)
    assert.ok(p.h<1.65&&p.y>5&&slope<.68)
    assert.ok(heath(p.x,p.z,p.y,slope)>.14)
  }
  for(const p of rocks)assert.ok(grade(height,p.x,p.z)<outcropGrade)
  assert.deepEqual(groundCover(()=>0),{rocks:[],scrub:[]})
  assert.deepEqual(groundCover(height),{rocks,scrub})
  console.log('Duna',grass.length,'matorral',scrub.length-grass.length,'granito',rocks.length)
})

test('Rodas · el faro y el peirao comparten posición con sus referencias',()=>{
  const lamp=landmarks.find(t=>t.name==='Faro de Cíes')
  const pier=landmarks.find(t=>t.name==='Peirao de Rodas')
  const eye={...starts.find(t=>t.name==='Cíes · Rodas'),y:2}
  assert.equal(lamp.x,lightCies.x)
  assert.equal(lamp.z,lightCies.z)
  assert.ok(height(lamp.x,lamp.z)>165)
  assert.deepEqual({x:pier.x,z:pier.z},quayAxis(.85))
  const angle=sightline(eye,pier).bearing
  assert.ok(angle>340&&angle<350)
})

test('El faro queda tras la loma desde Rodas y se ve por el oeste',()=>{
  const p=landmarks.find(t=>t.name==='Faro de Cíes')
  const pier=landmarks.find(t=>t.name==='Peirao de Rodas')
  const site=name=>({...starts.find(t=>t.name===name),y:2.1})
  const west=site('Atlántico · Faro de Cíes'),east=site('Cíes · Rodas')
  assert.equal(height(west.x,west.z),0)
  assert.equal(behindLand(east,p,height),true)
  assert.equal(behindLand(east,pier,height),false)
  assert.equal(behindLand(west,p,height),false)
  assert.equal(behindLand(west,west,height),false)
})

import {sanMartino,place} from '../src/san-martino.ts'
test('San Martiño · el agua clara bordea el arenal y deja la cara exterior en azul',()=>{
  const {edges,tint}=sanMartino(height)
  assert.equal(edges.length,101)
  for(let i=15;i<=85;i++){
    const t=i*4-200,p=place(t,edges[i]),sea=place(t,edges[i]+.5)
    assert.ok(height(p.x,p.z)>0)
    assert.equal(height(sea.x,sea.z),0)
    const inland=place(t,edges[i]-15)
    assert.equal(tint(inland.x,inland.z),0)
    assert.ok(tint(sea.x,sea.z)>.9)
  }
  assert.ok(tint(-14360,4450)>0)
  assert.equal(tint(-15100,4700),0)
  assert.equal(height(-14360,4450),0)
})

import {cliffSites,lagoonSites} from '../src/breakers.ts'
test('Illa do Faro · espuma en el lado del agua y granito sobre tierra',()=>{
  const {coast,rocks}=cliffSites(height)
  assert.ok(coast.length>240&&coast.length<410)
  for(const p of coast){
    assert.equal(height(p.x,p.z),0)
    assert.ok(height(p.x+(p.west?.5:0),p.z-(p.west?0:.5))>0)
  }
  assert.ok(rocks.length>100&&rocks.length<1900)
  // Reject rows of identical offsets tied to the 4 m shore transects.
  assert.ok(rocks.filter(p=>!Number.isInteger(p.x)&&!Number.isInteger(p.z)).length>rocks.length*.9)
  assert.ok(rocks.some(p=>p.y>100)&&rocks.some(p=>p.y<10))
  for(const {x,z,y,r} of rocks){
    assert.ok(y===height(x,z)&&y>r)
    for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r]])assert.ok(height(x+dx,z+dz)>0)
  }
  console.log('Acantilado',coast.length,'perfiles de espuma y',rocks.length,'rocas')
})

import {causeway,causewayPoint} from '../src/rodas.ts'
import {islandSea} from '../src/swell.ts'
import {wave} from '../src/sim.ts'

test('Lago dos Nenos · eje sobre el dique del MDT y visual desde el oeste',()=>{
  const p=starts.find(s=>s.name==='Lago dos Nenos · Oeste')
  assert.equal(height(p.x,p.z),0)
  assert.ok(Math.abs(Math.hypot(causeway.dx,causeway.dz)-154)<1)
  for(let i=0;i<=40;i++){
    const {x,z}=causewayPoint(i/40)
    assert.ok(height(x,z)>0,'Falta relieve en '+x+','+z)
  }
  const ref=landmarks.find(m=>m.name==='Dique do Lago')
  assert.deepEqual(causewayPoint(.5),{x:ref.x,z:ref.z})
  assert.equal(behindLand({...p,y:2.1},ref,height),false)
})

test('Cíes · el relieve abriga del mar de oeste y la misma ola mueve mar y casco',()=>{
  const {exposure,surface}=islandSea(height)
  const shelter=(name)=>{
    const {x,z}=starts.find(p=>p.name===name)
    return exposure(x,z)
  }
  assert.ok(shelter('Atlántico · Faro de Cíes')>.95)
  assert.ok(shelter('Lago dos Nenos · Oeste')>.95)
  assert.ok(shelter('Cíes · Rodas')<.28)
  assert.ok(shelter('San Martiño · Praia')<.28)
  assert.ok(exposure(-14650,3800)>.5)
  for(let t=0;t<10;t+=.5)assert.equal(surface(150,-60,t,1),wave(150,-60,t,1))
  let crest=0
  for(let t=0;t<30;t+=.2){
    const q=surface(-16200,3840,t,0)
    crest=Math.max(crest,Math.abs(q-wave(-16200,3840,t,0)))
    assert.ok(Math.abs(q-surface(-16200.001,3840,t,0))<.003)
  }
  assert.ok(crest>.38&&crest<.5)
})

test('Oeste del Lago · espuma al oeste del dique y rocas solo en la ladera',()=>{
  const {coast,rocks}=lagoonSites(height)
  assert.equal(coast.length,280)
  for(const {x,z} of coast){
    assert.equal(height(x,z),0)
    assert.ok(height(x+.5,z)>0)
    for(let i=0;i<=16;i++){
      const p=causewayPoint(i/16)
      assert.ok(Math.hypot(p.x-x,p.z-z)>25)
    }
  }
  assert.ok(rocks.length>70&&rocks.length<1800)
  for(const {x,z,y,r} of rocks){
    assert.equal(height(x,z),y)
    assert.ok(grade(height,x,z)>=outcropGrade)
    for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]])assert.ok(height(x+a,z+b)>0)
  }
  const p=starts.find(s=>s.name==='Cantil · Oeste do Lago')
  const ref=landmarks.find(m=>m.name==='Cantil do Lago')
  assert.equal(height(p.x,p.z),0)
  const line=sightline({...p,y:2.1},ref)
  assert.ok(Math.abs(line.bearing-p.look)<1&&line.range>180&&line.range<190)
  console.log('Cantil del Lago',coast.length,'perfiles y',rocks.length,'rocas')
})

import {nosaSenora,coveCover,pierPoint,carracido} from '../src/nosa.ts'
test('Nosa Señora · la arena se adapta a la cala y conserva los salientes',()=>{
  const {line,tint}=nosaSenora(height)
  assert.equal(line.length,35)
  for(const {x,z,fade} of line){
    assert.ok(z>3090&&z<3130)
    assert.ok(height(x,z)>0&&height(x,z+.5)===0)
    assert.equal(tint(x,z-2),0)
    if(fade===1&&Math.abs(x+14340)<36)assert.ok(tint(x,z+1)>.98)
  }
  assert.equal(tint(-14608,3360),0)
  assert.equal(tint(-14300,3376),0)
  const {scrub,rocks}=coveCover(height)
  assert.ok(rocks.length>25&&scrub.length>45)
  for(const p of [...scrub,...rocks]){
    assert.ok(p.y===height(p.x,p.z)&&p.y>1.35)
    assert.ok(p.x<=-14410||p.x>=-14270||p.z<=3068)
  }
  console.log('Nosa Señora',line.length,'cortes',rocks.length,'rocas',scrub.length,'matas')
})

test('Carracido · la visual, el eje de colisión y el embarcadero coinciden',()=>{
  const eye={...starts.find(p=>p.name==='Nosa Señora · Cala'),y:2.1}
  assert.equal(height(eye.x,eye.z),0)
  assert.ok(Math.abs(Math.hypot(carracido.dx,carracido.dz)-61.74)<.1)
  const beach=landmarks.find(p=>p.name==='Praia de Nosa Señora')
  const pier=landmarks.find(p=>p.name==='Peirao de Carracido')
  assert.deepEqual({x:pier.x,z:pier.z},pierPoint(1))
  for(const [p,angle] of [[beach,354],[pier,273]]){
    assert.ok(Math.abs(sightline(eye,p).bearing-angle)<1)
    assert.equal(behindLand(eye,p,height),false)
  }
})

import {mineral,stoneMap,fracture,fractureMap,outcrop} from '../src/granite.ts'
test('Granito · el microdetalle es repetible y comparte textura entre instancias',()=>{
  let light=0,dark=1
  for(let i=0;i<80;i++)for(let j=0;j<80;j++){
    const v=mineral(i/80,j/80)
    assert.ok(v>=0&&v<=1)
    light=Math.max(light,v)
    dark=Math.min(dark,v)
  }
  assert.ok(light-dark>.45)
  assert.equal(stoneMap(),stoneMap())
  assert.equal(stoneMap().channel,0)
})

import {rodasEdge,swimCentre,swimBuoys} from '../src/rodas.ts'

test('Rodas · las boyas de baño siguen el arenal y dejan libre el acceso al Freu',()=>{
  const markers=swimBuoys(height)
  assert.equal(markers.length,15)
  assert.deepEqual(markers[7],swimCentre)
  const target=landmarks.find(p=>p.name==='Boyas de baño · Rodas')
  assert.equal(target.x,swimCentre.x)
  assert.equal(target.z,swimCentre.z)
  const start=starts.find(p=>p.name==='Cíes · Rodas')
  for(const [i,p] of markers.entries()){
    assert.equal(height(p.x,p.z),0)
    assert.equal(p.x-rodasEdge(height,p.z),100)
    assert.ok(height(p.x-100.5,p.z)>0)
    assert.ok(p.x<start.x-70)
    if(i)assert.equal(p.z-markers[i-1].z,34)
  }
})

test('Oeste del Lago · el brezal deja libres el cantil y el pie húmedo',()=>{
  assert.ok(Math.abs(grade((x,z)=>.6*x+.8*z,-14912,2368)-1)<1e-9)
  for(let x=-14960;x< -14640;x+=8){
    assert.equal(heath(x,2368,5,.05),0)
    assert.equal(heath(x,2368,28,.69),0)
    assert.ok(heath(x,2368,19,.19)>=heath(x,2368,19,.53))
  }
})

test('Cantil · granito detallado sin aumentar el coste en triángulos por bloque',()=>{
  const block=outcrop(),indices=block.index.array
  assert.equal(indices.length,32*3)
  const edges=new Map()
  for(let i=0;i<indices.length;i++){
    const from=indices[i],to=indices[i%3===2?i-2:i+1]
    const key=Math.min(from,to)+'/'+Math.max(from,to)
    edges.set(key,(edges.get(key)??0)+Math.sign(from-to))
  }
  assert.equal(edges.size,48)
  assert.ok([...edges.values()].every(v=>v===0))
  assert.ok(block.attributes.normal.array.every(Number.isFinite))
  assert.equal(fractureMap(),fractureMap())
  assert.equal(stoneMap().channel,0)
  let min=1,max=0
  for(let i=0;i<100;i++)for(let j=0;j<100;j++){
    const v=fracture(i/100,j/100)
    min=Math.min(v,min)
    max=Math.max(v,max)
  }
  assert.ok(min>0&&max<=1&&max-min>.72)
})

test('Granito · no reaparecen las dos líneas regulares del primer material',()=>{
  // Measure the two periodic joint families visible at 074° on fbbc82d.
  const n=96
  for(const [x,y] of [[10,3.4],[-2.2,5.3]]){
    let cosine=0,sine=0
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=i/n,v=j/n,phase=2*Math.PI*(x*u+y*v)
      const value=fracture(u,v)-.43
      cosine+=value*Math.cos(phase)
      sine+=value*Math.sin(phase)
    }
    const peak=2*Math.hypot(cosine,sine)/(n*n)
    assert.ok(peak<.02,'Aparece una trama regular en el granito')
    console.log('Granito · amplitud',x,y,peak.toFixed(4))
  }
})

import {ridgeScreen} from '../src/ridge.ts'

test('Desde el cantil del Lago se oculta Vigo pero queda libre la visual a poniente',()=>{
  const site=starts.find(s=>s.name==='Cantil · Oeste do Lago')
  const grid=patches.find(p=>p.contains(site.x,site.z))
  const vigo={min:{x:-500,y:-5,z:-500},max:{x:600,y:140,z:480}}
  for(const y of [1.7,2.1,3.3,4.1]){
    const hidden=ridgeScreen(grid,{...site,y})
    assert.equal(hidden(vigo,1.2),true)
    assert.equal(hidden({min:{x:-20500,y:0,z:2500},max:{x:-20050,y:50,z:2550}},0),false)
  }
})

test('Cantil · las fracturas grandes forman lajas alargadas en la misma textura',()=>{
  const {width,height,data}=fractureMap().image
  const tone=(i,j)=>data[4*(j*width+i)+3]/255
  let sum=0,count=0,across=0,along=0,dark=0
  // Compare changes at the same texel offset along and across the grain.
  for(let j=0;j<height-6;j+=2)for(let i=0;i<width-6;i+=2){
    const a=tone(i,j)
    if(a<.2)dark++
    sum+=a
    count++
    across+=Math.abs(a-tone(i+6,j))
    along+=Math.abs(a-tone(i,j+6))
  }
  assert.ok(sum/count>.49&&sum/count<.56)
  // Closed polygon outlines covered 5.65% of this sample in fc59e79.
  console.log('Lajas · fracción de muestras oscuras',(dark/count).toFixed(4))
  assert.ok(dark/count>.03&&dark/count<.045)
  assert.ok(across>along*1.2)
})

test('Rodas, Nosa Señora y San Martiño · la arena comparte el MDT y se desvanece antes de la unión',()=>{
  const grid=patches.find(g=>g.x0===-15872)
  const weights=beachWeights(grid)
  const counts=[0,0,0]
  for(let j=0;j<grid.rows;j++)for(let i=0;i<grid.width;i++){
    const k=i+j*grid.width,value=weights[k]
    assert.ok(value>=0&&value<=1)
    if(!value)continue
    const border=grid.step*Math.min(i,j,grid.width-i-1,grid.rows-j-1)
    assert.ok(border>=64)
    assert.ok(grid.surface[k]<6)
    const z=grid.z0+j*grid.step
    if(grid.surface[k]>0&&value>.52)counts[z<3000?0:z<3500?1:2]++
  }
  assert.ok(counts.every(n=>n>=8),counts.join(','))
})
