// Vite en BASE. El tiempo T se cuenta desde que empieza la visita.
// OUT=/tmp/antes SIZE=844x390 node scripts/qa/amura-salto.mjs
// OUT=/tmp/ahora BOAT=oceanis T=8.65 SIZE=390x844 WEBGPU=1 node scripts/qa/amura-salto.mjs
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

const {BASE='http://127.0.0.1:5173/',CHROME_PATH='/usr/bin/chromium',WEBGPU='0',
  BOAT:boat='ilca',T='8.43',SIZE='960x540',OUT=join(tmpdir(),'amura-'+process.pid)}=process.env
const gpu=WEBGPU==='1',t=Number(T.replace(',','.'))
const [width,height]=SIZE.split(/[x×]/).map(Number)
assert.ok(['ilca','j80','cat16','oceanis'].includes(boat),'BOAT debe ser ilca, j80, cat16 u oceanis')
assert.ok(Number.isFinite(t)&&t>=0&&T.trim(),'T debe ser un instante de la visita en segundos')
assert.ok(['0','1'].includes(WEBGPU),'WEBGPU debe ser 0 o 1')
assert.ok(/^[1-9]\d*[x×][1-9]\d*$/.test(SIZE),'SIZE debe ser ancho x alto en píxeles, por ejemplo 844x390')
const cap=boat==='oceanis'?1.5:3,light=boat==='oceanis'?'noon':boat==='j80'?'afternoon':'sunset'
const backend=gpu?'WebGPU':'WebGL 2'
const name=join(OUT,'gaspar-'+boat+'-'+t+'-'+width+'x'+height+'-'+(gpu?'webgpu':'webgl2'))

// Un directorio de salida por versión para conservar las dos capturas.
// La escritura con wx también protege de otra ejecución simultánea.
assert.ok(!existsSync(name+'.png')&&!existsSync(name+'.json'),'La toma ya existe. Cambia OUT')
await mkdir(OUT,{recursive:true})

const errors=[]
const browser=await chromium.launch({executablePath:CHROME_PATH,args:[
  '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
  ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']
]})
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(0,500))
  })
  const url=new URL('/travesia',BASE).href
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto(url)
  const {image,...shot}=await page.evaluate(async({backend,boat,t,cap,light})=>{
    const [{makeScene},{start,defaults,step,loadRatio},{watches,leap,duration},{starts},{gasparModel}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/arroaces.ts'),
      import('/src/navigation.ts'),import('/src/gaspar-model.ts')])
    if(t>=duration)throw Error('La visita de Gaspar dura '+duration+' s')
    const env=await makeScene()
    if(env.backend!==backend)throw Error('Motor esperado '+backend+', obtenido '+env.backend)
    env.canvas.addEventListener('webglcontextlost',()=>console.error('Contexto gráfico perdido'))

    // scripts/voyage.mjs, railStudy. El primer paso también cuenta.
    const {x,z}=starts[5],sail={...start(boat),x,z},wind=defaults()
    env.aim()
    env.orient(180)
    env.change(light)
    env.quality(cap)
    env.tide.set(cap===3?.8:0)
    env.ferry(0,true,1,true)
    const pod=watches(env.land,env.obstacles,()=>.37)
    pod.reset('gaspar')
    let visit
    for(let i=0;i<=Math.round(60*t);i++){
      step(sail,wind,1/60)
      visit=pod.update(sail,true)
    }
    if(visit?.kind!=='gaspar')throw Error('No apareció Gaspar en el instante solicitado')
    env.ferry(sail.time,true,sail.chop,true)
    const jump=leap(sail,visit,0)
    if(jump.depth<=0)throw Error('Gaspar está bajo el agua. Prueba T=3.03, 8.43, 8.65 u 8.87')
    const before=JSON.stringify({sail,wind,visit})
    const draw=()=>env.draw(sail,0,true,false,loadRatio(sail,wind),false,true,false,false,visit,true)

    // La primera visita crea la malla provisional y solicita el modelo.
    // Una vez instalado, repetir la pose sin adelantar el reloj ni la cámara.
    draw()
    const model=await gasparModel()
    const body=env.scene.getObjectByName('Arroaces a proa')?.getObjectByName('Gaspar')
    if(!model?.swimming||!body?.visible||body.material.name!=='Gaspar'||
      body.geometry.index!==model.geo.index||body.geometry.drawRange.count!==model.header.body)
      throw Error('Faltan la malla o el material de Gaspar')
    const bearing=draw()
    // Capturar antes de presentar el lienzo. WebGPU puede vaciarlo después.
    const image=env.canvas.toDataURL('image/png')
    const stats=env.stats()
    if(JSON.stringify({sail,wind,visit})!==before)throw Error('La toma ha cambiado el estado')
    if(backend==='WebGPU')await env.renderer.backend.device.queue.onSubmittedWorkDone()

    const photo=new Image()
    photo.src=image
    await photo.decode()
    const sample=document.createElement('canvas')
    sample.width=64
    sample.height=36
    const g=sample.getContext('2d')
    g.drawImage(photo,0,0,64,36)
    const pixels=g.getImageData(0,0,64,36).data,colours=new Set()
    for(let i=0;i<pixels.length;i+=4)
      colours.add((pixels[i]>>3)<<10|(pixels[i+1]>>3)<<5|(pixels[i+2]>>3))
    if(colours.size<12)throw Error('Lienzo vacío o uniforme')
    const {listener}=env
    return {image,backend:env.backend,width:photo.naturalWidth,height:photo.naturalHeight,boat,t,
      ticks:Math.round(60*t)+1,time:sail.time,visit,light,cap,tide:env.tide.level,
      x:sail.x,z:sail.z,heading:sail.heading,boom:sail.boom,heel:sail.heel,speed:sail.speed,
      orbit:env.viewState()[2]*180/Math.PI,eye:[listener.x,listener.y,listener.z],bearing,jump,
      centre:body.position.toArray(),indices:model.header.body,stats,colours:colours.size}
  },{backend,boat,t,cap,light})
  assert.deepEqual(errors,[])
  assert.equal(shot.width,width)
  assert.equal(shot.height,height)
  assert.equal(shot.orbit,180)
  await writeFile(name+'.png',Buffer.from(image.split(',')[1],'base64'),{flag:'wx'})
  await writeFile(name+'.json',JSON.stringify({...shot,chromium:browser.version()},null,2)+'\n',{flag:'wx'})
  console.log(name+'.png',JSON.stringify(shot))
}finally{
  await browser.close()
}
