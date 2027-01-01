// La misma cara del dique desde cubierta, con la marea fijada en metros.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {photograph,rendered} from './rande-imagen.mjs'

const [out,...chosen]=process.argv.slice(2),gpu=process.env.WEBGPU==='1'
assert.ok(out,'Indica la carpeta de salida')
const near={eye:[-4634,2.1,-1568],at:[-4631,3.9,-1606.8],fov:17,light:'afternoon'}
const shots={
  cerca:near,
  traves:{eye:[-4544,2.1,-1450],at:[-4790,4,-1710.4],fov:14,light:'afternoon'},
  morro:{eye:[-4242,2.1,-1849],at:[-4318,4.9,-1801.3],fov:10,light:'noon'},
  'marea-alta':{...near,tide:1.2},
  puerto:{eye:[-4583,4.8,-1934],at:[-4328,.7,-1784],fov:13.69,light:'noon'},
  // Eje aproximado del teleobjetivo de 100 mm. Usar SIZE=816x544 para mantener el 3:2.
  foto:{eye:[-4594,4.8,-1940],at:[-4328,1.04,-1783.41],fov:13.69,light:'noon'},
  // Desde la dársena y desde el pantalán del norte, a petición expresa.
  escalera:{eye:[-4368.57,2.1,-1782.97],at:[-4361.46,2.14,-1760.31],fov:18,light:'noon'},
  norte:{eye:[-4447.24,4.8,-2086.77],at:[-4341.90,1,-1805.88],fov:13.69,light:'noon'}
}
const [width,height]=(process.env.SIZE||'816x459').split('x').map(Number)
const port=+(process.env.RIA_DEV_PORT||5197)
await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,root:process.env.CANGAS_ROOT||process.cwd(),
  optimizeDeps:{entries:['src/scene.ts','src/sim.ts'],include:['three/webgpu','three/tsl']},
  cacheDir:'node_modules/.vite-cangas-escollera-'+port,server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}}),errors=[]
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|Objeto sin pintar/i.test(m.text())){
      console.error(m.text().slice(0,400))
      errors.push(m.text())
    }
  })
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/dique?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><title>Cangas</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'dique?mapa=rias'+(gpu?'':'&motor=webgl'))
  const backend=await page.evaluate(async()=>{
    const [{makeScene},S]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts')])
    const env=await makeScene(),s=S.start('oceanis'),w={...S.defaults(),wind:10}
    env.quality(2)
    let set,current
    env.film(camera=>{
      camera.position.set(...set.eye)
      camera.up.set(0,1,0)
      camera.lookAt(...set.at)
      camera.fov=set.fov
      camera.zoom=1
      camera.near=.4
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
    })
    window.take=(f,save=true)=>{
      set=f
      if(current!==f.light)env.change(current=f.light)
      env.tide.set(f.tide??0)
      const a=Math.atan2(f.at[0]-f.eye[0],f.at[2]-f.eye[2])
      Object.assign(s,{x:f.eye[0]-60*Math.sin(a),z:f.eye[2]-60*Math.cos(a),speed:0,time:.25})
      env.ferry(s.time,true,1,true,w)
      env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,w)
      const pixels=save&&env.backend==='WebGPU'?env.canvas.toDataURL('image/jpeg',.94):undefined
      return {pixels,stats:env.stats(),tide:env.tide.level}
    }
    // El puerto construye una celda del caserío por actualización. Dejar
    // atender las descargas entre tandas y volver a dibujar al terminar.
    window.fillShore=async f=>{
      const cells=()=>env.scene.children.filter(o=>o.name==='Casas · Xunta'&&o.visible).length
      const render=env.renderer.render,first=cells()
      try{
        env.renderer.render=()=>{}
        for(let i=0;i<144;i++){
          window.take(f,false)
          if(i%12===11)await new Promise(done=>requestAnimationFrame(done))
        }
      }finally{env.renderer.render=render}
      return {first,visible:cells(),photos:env.loaded()}
    }
    return env.backend
  })
  console.log(backend,width,height)
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  let first=true
  for(const name of chosen.length?chosen:['cerca','traves','morro','marea-alta','puerto','foto']){
    const shot=shots[name]
    assert.ok(shot,'Toma desconocida '+name)
    if(first){
      await page.evaluate(s=>window.take(s),shot)
      await page.waitForLoadState('networkidle')
      first=false
    }
    // La costa de Vigo al fondo necesita varias pasadas de carga progresiva.
    if(name==='norte'){
      await page.evaluate(s=>window.take(s,false),shot)
      await page.waitForLoadState('networkidle')
      const shore=await page.evaluate(s=>window.fillShore(s),shot)
      console.log('Costa',shore)
      assert.ok(shore.visible&&shore.photos,'El caserío todavía no se ha cargado')
    }
    if(name==='foto')for(let i=0;i<3;i++){
      await page.evaluate(s=>window.take(s),shot)
      await page.waitForLoadState('networkidle')
    }
    const {pixels,stats,tide}=await page.evaluate(s=>window.take(s),shot)
    assert.equal(tide,shot.tide??0)
    const path=join(out,name+'.jpg')
    if(pixels)await rendered(page,path,pixels)
    else await photograph(page,path)
    console.log(name,stats,tide)
    assert.deepEqual(errors,[])
  }
}finally{
  await browser?.close()
  await server.close()
}
