// Puesto de A Voadora, en el sistema de coordenadas de la lancha.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,realpath,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const [out,...shots]=process.argv.slice(2)
assert.ok(out,'Indica una carpeta de capturas')
const root=resolve(process.env.ROOT||'.'),gpu=process.env.WEBGPU==='1'
const inspect=join(root,'src','inspeccion-qa.ts')
const base=process.env.ANTES
if(base)assert.match(base,/^[0-9a-f]{7,40}$/)
const macro=['indice-izq','indice-der','meñique-izq','meñique-der']
let grip
if(shots.some(s=>macro.includes(s))){
  const data=new URL('../../docs/revisiones/voadora-patron/giro.json',import.meta.url)
  const {speed,time,steer}=JSON.parse(await readFile(data,'utf8'))
  let held=steer[0]
  for(const s of steer.slice(1,157))if(Math.abs(s-held)>=.004)held=s
  grip={time:time[156],speed:speed[156],steer:steer[156],held}
}
const server=await createServer({root,configFile:false,cacheDir:resolve(out,'vite'),
  plugins:[{name:'inspeccion',resolveId(id){if(id==='/inspeccion.ts')return inspect},
    load(id){
      if(id===inspect)return 'export * from "three/webgpu"'
      if(base&&id.endsWith('/src/launch-helm.ts'))
        return execFileSync('git',['show',base+':src/launch-helm.ts'],{cwd:root,encoding:'utf8'})
    }}],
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
    '<!doctype html><link rel="icon" href="data:,"><title>Volante · A Voadora</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'estudio')
  const backend=await page.evaluate(async gpu=>{
    const [T,{launchView},{launched},{start},{afloat},{bodyFor},{gasparFor},{photosFor}]=await Promise.all([
      import('/inspeccion.ts'),import('/src/launch-view.ts'),import('/src/launch.ts'),
      import('/src/sim.ts'),import('/src/express-craft.ts'),import('/src/crew-body.ts'),import('/src/gaspar-crew.ts'),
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
    const {fingersFor}=await import('/src/crew-fingers.ts')
    const farina=new T.Group()
    scene.add(farina)
    let original
    const clay=new T.MeshStandardMaterial({color:0x989c9c,roughness:.85})
    const initialTime=state.time
    window.shoot=async({key,grip})=>{
      const id=key==='gabi'||key==='gaspar'?key:'capitan'
      const model=()=>id==='gaspar'?gasparFor():bodyFor(id)
      for(let i=0;i<150&&(!afloat[0]||!model());i++)await new Promise(done=>setTimeout(done,200))
      if(!afloat[0]||!model())throw Error('Falta la lancha o el piloto')
      if(id!=='gaspar'){
        for(let i=0;i<100&&!fingersFor(id);i++)await new Promise(done=>setTimeout(done,100))
        if(!fingersFor(id))throw Error('Faltan las falanges del piloto')
      }
      state.speed=grip?.speed??0
      state.time=grip?.time??initialTime
      if(grip){
        state.launch.steer=grip.held
        view(state,id,true,0,()=>0)
      }
      const steer=grip?grip.steer:key==='centro'||key==='arcilla'||key==='farina'?0:key==='babor'||key==='perfil-b'?-1:1
      state.launch.steer=state.launch.wheel=steer
      view(state,id,key!=='aro',0,()=>0)
      // Cargar la segunda copia después de armar A Voadora. La malla y el
      // piloto de Fariña Express deben seguir tomando los archivos originales.
      farina.visible=key==='farina'
      boat.visible=!farina.visible
      if(farina.visible){
        if(!original){
          const {runabout}=await import('/src/express-craft.ts')
          const {helm}=await import('/src/express-crew.ts')
          const hull=runabout(farina,false)
          for(let i=0;i<80&&!hull.children.length;i++)await new Promise(done=>setTimeout(done,50))
          let faces=0
          hull.traverse(o=>{if(o.material?.name==='Shiny_Black_Metal')faces=o.geometry.index.count/3})
          if(faces!==18168||hull.getObjectByName('Volante · A Voadora'))throw Error('Volante compartido')
          original=helm(farina,[])
        }
        original.draw(id,{jet:false,steer,speed:0,landing:0,phase:'run'},state.time)
        if(farina.getObjectByName('Augacero · '+id)?.geometry!==model().geo)throw Error('Piloto compartido')
      }
      // Posición fija para superponer las tomas sin cabeceo ni mar.
      for(const g of [boat,craft]){
        g.position.set(0,0,0)
        g.rotation.set(0,0,0)
      }
      camera.up.set(0,1,0)
      const profile=key==='perfil-b'?-1:key==='perfil-e'||key==='gaspar'?1:0
      if(profile)camera.position.set(-.27+profile*.88,1.72,1.78)
      else camera.position.set(-.27,1.865,1.54)
      camera.lookAt(-.27,1.47,1.23)
      camera.near=profile?.018:.17
      camera.fov=profile?36:55
      if(grip){
        // Plano tangente a la sección del aro. El recorte empieza
        // pasado el buje, unos centímetros antes de la goma.
        camera.up.set(0,.428,.904)
        if(key==='indice-izq'){
          camera.position.set(-.278,1.470,1.203)
          camera.lookAt(-.3062,1.5971,1.1534)
        }else if(key==='indice-der'){
          camera.position.set(-.248,1.474,1.211)
          camera.lookAt(-.1532,1.5477,1.1764)
        }else if(key==='meñique-izq'){
          camera.position.set(-.454,1.426,1.208)
          camera.lookAt(-.411,1.55,1.180)
        }else{
          camera.position.set(-.111,1.333,1.248)
          camera.lookAt(-.105,1.452,1.219)
        }
        camera.near=.072
        camera.fov=29
      }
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
  const angles=['arcilla','centro','babor','estribor','perfil-b','perfil-e','aro','gabi','gaspar','farina']
  for(const key of shots.length?shots:angles){
    assert.ok(angles.includes(key)||macro.includes(key))
    const {url,triangles,drawCalls}=await page.evaluate(shot=>window.shoot(shot),{key,grip:macro.includes(key)?grip:null})
    const bytes=Buffer.from(url.split(',')[1],'base64')
    assert.ok(bytes.length>16000&&triangles>25000,'Escena incompleta')
    await writeFile(join(out,key+'-'+backend+'.jpg'),bytes)
    console.log(key,backend,triangles,drawCalls)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
