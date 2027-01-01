// Inspección fuera del agua. Para la toma navegando se usa voadora-calado.mjs.
import assert from 'node:assert/strict'
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const [out,...shots]=process.argv.slice(2)
assert.ok(out,'Indica una carpeta de capturas')
const root=resolve(process.env.ROOT||'.'),gpu=process.env.WEBGPU==='1'
const inspect=join(root,'src','inspeccion-qa.ts')
const server=await createServer({root,configFile:false,cacheDir:resolve(out,'vite'),
  plugins:[{name:'inspeccion',resolveId(id){if(id==='/inspeccion.ts')return inspect},
    load(id){if(id===inspect)return 'export * from "three/webgpu"'}}],
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null,
    fs:{allow:[root,await realpath(join(root,'node_modules')),resolve(out)]}}})
let browser
try{
  await mkdir(out,{recursive:true})
  await server.listen()
  const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args})
  const page=await browser.newPage({viewport:{width:1056,height:672}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/estudio',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Motores · A Voadora</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'estudio')
  const backend=await page.evaluate(async gpu=>{
    const [T,{launchView},{launched},{start},{afloat}]=await Promise.all([
      import('/inspeccion.ts'),import('/src/launch-view.ts'),import('/src/launch.ts'),
      import('/src/sim.ts'),import('/src/express-craft.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    renderer.setSize(innerWidth,innerHeight)
    const scene=new T.Scene(),boat=new T.Group(),camera=new T.PerspectiveCamera(28,innerWidth/innerHeight,.03,48)
    scene.background=new T.Color(0xb7c7d0)
    scene.add(boat,new T.HemisphereLight(0xdbeeff,0xa6b2b5,1.5))
    const sun=new T.DirectionalLight(0xffe3c3,3.3)
    sun.position.set(-3,4,2)
    const sky=new T.DirectionalLight(0xbbdeff,1.6)
    sky.position.set(2,1,-.4)
    scene.add(sun,sky)
    const state={...start(),speed:0,launch:launched()},view=launchView(boat,scene)
    for(let i=0;i<120&&!afloat[0];i++)await new Promise(done=>setTimeout(done,200))
    if(!afloat[0])throw Error('No se descargó la planeadora')
    view(state,'capitan',false,0,()=>0)
    const craft=boat.getObjectByName('A Voadora')
    const clay=new T.MeshStandardMaterial({color:0x989c9c,roughness:.85})
    let step=0
    window.shoot=async key=>{
      const near=key==='detalle',aft=key==='popa',turn=key.startsWith('giro-')
      const target=turn?Number(key.slice(5)):0
      if(target<step)throw Error('Pide los fotogramas en orden creciente')
      while(step<target){
        state.time=++step/60
        state.launch.lever=.85
        view(state,'capitan',false,0,()=>0)
      }
      // En el banco de inspección solo interesa el movimiento del eje.
      for(const g of [boat,craft]){
        g.position.set(0,0,0)
        g.rotation.set(0,0,0)
      }
      camera.position.set(...turn?[-2.48,.16,7.63]:near?[2.29,.43,5.04]:aft?[0,.69,8.8]:[-3.75,1.22,8.41])
      camera.lookAt(...turn?[0,.012,4.30]:near?[.78,.35,4.18]:[0,.51,4.13])
      camera.fov=turn?17:near?50:aft?27:26
      camera.updateProjectionMatrix()
      scene.overrideMaterial=key==='arcilla'?clay:null
      await new Promise(requestAnimationFrame)
      renderer.info.reset()
      renderer.render(scene,camera)
      const {triangles,drawCalls}=renderer.info.render
      return {url:renderer.domElement.toDataURL('image/jpeg',.97),triangles,drawCalls}
    }
    return renderer.backend.isWebGPUBackend?'gpu':'gl'
  },gpu)
  assert.equal(backend,gpu?'gpu':'gl')
  for(const key of shots.length?shots:['arcilla','aleta','detalle','popa']){
    assert.ok(['arcilla','aleta','detalle','popa'].includes(key)||/^giro-(0|4|8|12)$/.test(key))
    const {url,triangles,drawCalls}=await page.evaluate(key=>window.shoot(key),key)
    const bytes=Buffer.from(url.split(',')[1],'base64')
    assert.ok(bytes.length>18000&&triangles>30000,'Escena incompleta')
    await writeFile(join(out,key+'-'+backend+'.jpg'),bytes)
    console.log(key,backend,triangles,drawCalls)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
