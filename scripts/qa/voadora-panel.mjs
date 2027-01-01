// Panel de instrumentos de A Voadora, en el sistema de coordenadas de la lancha.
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
  const page=await browser.newPage({viewport:{width:1194,height:834}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  // Se comprueban los textos del mando, que queda fuera del lienzo. Su
  // hoja de estilo inyectaría el cliente de recarga de Vite en este estudio.
  await page.route('**/src/launch.css*',r=>r.fulfill({contentType:'text/javascript',body:'export {}'}))
  await page.route('**/estudio',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Instrumentos · A Voadora</title><body><footer hidden></footer></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'estudio')
  const backend=await page.evaluate(async ({gpu,before})=>{
    const [T,{launchView},{launched,gears},{start,knot,defaults},{afloat},{bodyFor},{photosFor}]=await Promise.all([
      import('/inspeccion.ts'),import('/src/launch-view.ts'),import('/src/launch.ts'),
      import('/src/sim.ts'),import('/src/express-craft.ts'),import('/src/crew-body.ts'),
      import('/src/photo-pack.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    photosFor(renderer)
    renderer.setSize(innerWidth,innerHeight)
    const scene=new T.Scene(),boat=new T.Group(),camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.018,24)
    scene.background=new T.Color(0xb7c7d0)
    scene.add(boat,new T.HemisphereLight(0xdbeeff,0xcac5b7,1.35))
    const sun=new T.DirectionalLight(0xffebcd,2.3)
    sun.position.set(-3,4,2)
    const sky=new T.DirectionalLight(0xbbdeff,1.5)
    sky.position.set(2,1,2)
    scene.add(sun,sky)
    const state={...start(),speed:0,launch:launched()},view=launchView(boat,scene)
    const craft=boat.getObjectByName('A Voadora')
    const {launchPad}=await import('/src/launch-pad.ts')
    const {instruments}=await import('/src/dashboard.ts')
    const pad=launchPad(state,()=>false,()=>{})
    function confirm(){
      pad.show()
      const mesh=craft.getObjectByName('Instrumentos · A Voadora')
      if(before&&!mesh)return 'antes'
      if(!mesh)throw Error('No se montó el instrumento')
      const {uv}=mesh.geometry.attributes
      const glyphs=Array.from({length:10},(_,i)=>{
        const offset=uv.count-40+4*i,x=512*uv.getX(offset),y=512*uv.getY(offset)
        if(i===9)return gears[x/168].label
        return y===3?' ':String(x/50)
      })
      const value=i=>glyphs.slice(i,i+3).join('').trim()
      const top=glyphs[9]==='∞'?'∞':glyphs[9]+' kn'
      const read=id=>document.querySelector('#launch-'+id).textContent
      if(value(0)!==read('speed')||value(3)+' km/h'!==read('kmh')||
        value(6)!==instruments(state,defaults()).course||top!==read('limit-value'))throw Error('No coincide con los mandos')
      return [value(0),value(3),value(6),top]
    }
    const {nightLevel}=await import('/src/daylight.ts')
    const {fingersFor}=await import('/src/crew-fingers.ts')
    const clay=new T.MeshStandardMaterial({color:0x989c9c,roughness:.85})
    const ambient=scene.children.find(o=>o.isHemisphereLight)
    renderer.shadowMap.enabled=true
    sun.castShadow=true
    sun.position.set(2.25,4.6,2.65)
    sun.target.position.set(-.17,1.65,1.08)
    scene.add(sun.target)
    Object.assign(sun.shadow.camera,{left:-1.2,right:1.2,bottom:-1.2,top:1.2,near:.25,far:12})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.bias=-.0002
    sun.shadow.normalBias=.001
    window.shoot=async key=>{
      const id='capitan'
      for(let i=0;i<150&&(!afloat[0]||!bodyFor(id)||!fingersFor(id));i++)await new Promise(done=>setTimeout(done,200))
      if(!afloat[0]||!bodyFor(id)||!fingersFor(id))throw Error('Falta el barco o el Capitán')
      const eyes=key==='ojos'||key==='ocaso'
      const night=key==='noche'||key==='ocaso'
      const big=key==='volando'
      const slow=key==='paseo'||key==='frenada'
      const gear=big?2:slow?0:1
      const heading=big?359.6:slow?7.3:285.2
      const speed=big?382.7:key==='frenada'?12.1:slow?12.2:eyes?21.6:64.8
      const steer=eyes?-.65:0
      Object.assign(state,{speed:speed*knot,heading})
      Object.assign(state.launch,{gear,lever:.86,steer,wheel:steer})
      nightLevel(night,night?.06:1)
      ambient.intensity=night?.15:1.35
      sun.intensity=night?.1:2.3
      sky.intensity=night?.09:1.5
      scene.background.set(night?0x13283e:0xb7c7d0)
      const {face}=view(state,id,eyes,0,()=>0)
      const reading=confirm()
      const head=new T.Vector3(...face.p).applyMatrix4(craft.matrix.clone().invert())
      // Estudio a nivel. El piloto conserva la postura de navegación.
      for(const g of [boat,craft]){
        g.position.set(0,0,0)
        g.rotation.set(0,0,0)
      }
      camera.near=.018
      if(eyes){
        camera.position.copy(head).add(new T.Vector3(0,.085,-.165))
        camera.lookAt(-.16,1.57,1.07)
        camera.fov=59
        camera.near=.14
      }else if(key==='arcilla'||key==='consola'){
        camera.position.set(.16,2.02,2.1)
        camera.lookAt(-.015,1.58,1.10)
        camera.fov=48
      }else if(key==='placa'){
        camera.position.set(.43,1.72,1.64)
        camera.lookAt(.21,1.41,1.08)
        camera.fov=34
      }else{
        camera.position.set(-.274,1.9,1.37)
        camera.lookAt(-.274,1.7425,.967)
        camera.fov=26
      }
      camera.updateProjectionMatrix()
      scene.overrideMaterial=key==='arcilla'?clay:null
      await new Promise(requestAnimationFrame)
      renderer.info.reset()
      renderer.render(scene,camera)
      const {triangles,drawCalls}=renderer.info.render
      return {reading,eye:camera.position.toArray().map(x=>+x.toFixed(3)),url:renderer.domElement.toDataURL('image/jpeg',.97),triangles,drawCalls}
    }
    return renderer.backend.isWebGPUBackend?'gpu':'gl'
  },{gpu,before:process.env.ANTES==='1'})
  assert.equal(backend,gpu?'gpu':'gl')
  const angles=['arcilla','consola','ojos','placa','paseo','frenada','fondo','volando','ocaso','noche']
  for(const key of shots.length?shots:angles){
    assert.ok(angles.includes(key))
    const {reading,eye,url,triangles,drawCalls}=await page.evaluate(key=>window.shoot(key),key)
    const bytes=Buffer.from(url.split(',')[1],'base64')
    assert.ok(bytes.length>16000&&triangles>25000,'Escena incompleta')
    await writeFile(join(out,key+'-'+backend+'.jpg'),bytes)
    console.log(key,backend,triangles,drawCalls,eye,reading)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
