// Graba el paso de una rueda a otra del Oceanis, o deja unos fotogramas.
//   node scripts/qa/caminar.mjs carpeta [vista] [tripulante] [fotogramas] [hacia]
// Vistas: popa, proa, lado, ojos (cámara a bordo) y reposo (de pie, como en el selector).
// CAMINAR_ROOT apunta a otra copia del proyecto para comparar. WEBGPU=1 usa WebGPU.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const [out,view='popa',id='capitan',count='12',towards='1']=process.argv.slice(2)
assert.ok(out,'Indica la carpeta')
const gpu=process.env.WEBGPU==='1',total=Number(process.env.SEGUNDOS||4),[width,height]=(process.env.SIZE||'640x640').split('x').map(Number)
await mkdir(out,{recursive:true})
const server=await createServer({root:process.env.CAMINAR_ROOT||process.cwd(),configFile:false,logLevel:'error',
  optimizeDeps:{include:['three/webgpu','three/tsl','three/addons/loaders/GLTFLoader.js','three/addons/libs/meshopt_decoder.module.js','three/examples/jsm/utils/BufferGeometryUtils.js']},
  cacheDir:'/tmp/vite-caminar-'+(process.env.CAMINAR_ROOT?'otra':'esta')+(gpu?'-gpu':''),server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'tres',resolveId(i){if(i==='/tres.js')return i},load(i){if(i==='/tres.js')return "export * from 'three/webgpu'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error/i.test(m.text()))errors.push(m.text())})
  await page.route('**/caminar?*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'caminar?1')
  const backend=await page.evaluate(async({gpu,id,view,towards})=>{
    const [T,{bodyFor},{handsFor},{fingersFor},{buildSkipper},{buildCruiser},{photosFor},hiking,{rad}]=await Promise.all([import('/tres.js'),import('/src/crew-body.ts'),
      import('/src/crew-stand.ts'),import('/src/crew-fingers.ts'),import('/src/skipper.ts'),import('/src/cruiser.ts'),import('/src/photo-pack.ts'),import('/src/hiking.ts'),import('/src/sim.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    photosFor(renderer)
    renderer.setSize(innerWidth,innerHeight)
    renderer.toneMapping=T.ACESFilmicToneMapping
    document.body.appendChild(renderer.domElement)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,innerWidth/innerHeight,.05,60)
    const boat=new T.Group(),wheel=new T.Group(),boom=new T.Group()
    boat.add(wheel,boom)
    boom.position.set(0,2.62,-1.1)
    const steer=buildCruiser(boat,wheel,boom),skipper=buildSkipper(boat)
    const lamp=new T.DirectionalLight(0xfff3e2,2.6)
    lamp.position.set(3,6,7)
    scene.add(boat,lamp,new T.HemisphereLight(0xe8f2ff,0x8d8a80,1.9))
    scene.background=new T.Color(0x9db8c8)
    for(let i=0;i<400&&!(bodyFor(id)&&handsFor(id)&&fingersFor(id));i++)await new Promise(r=>setTimeout(r,100))
    if(view==='reposo'){
      const {onFeet}=await import('/src/crew-stand.ts')
      const who=onFeet(id,bodyFor(id),handsFor(id))
      who.group.rotation.y=Math.PI
      const ground=new T.Mesh(new T.CircleGeometry(2,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x8d8f8c,roughness:1}))
      boat.visible=false
      scene.add(who.group,ground)
      camera.position.set(.5,1.35,3.7)
      camera.lookAt(0,.92,0)
      window.shot=async t=>{who.pose(-1,t);await renderer.renderAsync(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.92)}
      await window.shot(0)
      await new Promise(r=>setTimeout(r,1500))
      return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
    }
    const eyes={ojos:[[0,2,4],[0,2,0]],popa:[[1.3,2.75,8.6],[0,1.95,4.2]],proa:[[-1.2,2.5,.3],[0,1.95,4.2]],lado:[[4.8,2.3,5.6],[0,1.95,4.2]]}[view]
    camera.position.set(...eyes[0])
    camera.lookAt(...eyes[1])
    // Half a second at the wheel, the boom goes over and he changes side.
    const step=(s,dt)=>hiking.changeWheel?hiking.changeWheel(s,1,dt):s.post=hiking.crossCockpit(s.post,s.boom,1,dt,.85)
    window.shot=async t=>{
      const s={boat:'oceanis',time:27,post:-towards,boom:towards*30,heel:towards*9,rig:{main:1,jib:1}}
      for(let i=0;i<t*60;i++){
        const k=Math.min(1,Math.max(0,(i/60-.1)/1.6)),q=k*k*(3-2*k)
        s.time+=1/60
        s.boom=towards*30*(1-2*q)
        s.heel=towards*9*(1-2*q)
        if(i<30)s.post=-towards
        else step(s,1/60)
      }
      boat.rotation.z=-s.heel*rad*.5
      const helm=towards*.5*Math.sin(Math.PI*Math.min(1,t/3))
      steer(helm,.6,1,0,undefined,s)
      const neck=skipper.update(s,helm,wheel,true,id,undefined,view==='ojos')
      if(view==='ojos'){
        const {wheelEyes}=await import('/src/cameras.ts')
        const lens=wheelEyes(neck.p,camera.aspect,0,-.35,1.61)
        camera.position.set(...lens.eye)
        camera.near=lens.near
        camera.fov=lens.fov
        camera.rotation.set(0,0,s.heel*rad*.5,'ZXY')
        camera.rotateX(lens.pitch-.35)
        camera.updateProjectionMatrix()
      }
      await renderer.renderAsync(scene,camera)
      return renderer.domElement.toDataURL('image/jpeg',.92)
    }
    await window.shot(0)
    await new Promise(r=>setTimeout(r,2500))
    return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
  },{gpu,id,view,towards:Number(towards)})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  const n=Number(count)
  for(let i=0;i<n;i++){
    const t=Number(process.env.DESDE||0)+(total-Number(process.env.DESDE||0))*i/(n-1),data=await page.evaluate(t=>window.shot(t),t)
    await writeFile(join(out,String(i).padStart(4,'0')+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
  }
  assert.deepEqual(errors,[])
  console.log(backend,n)
}finally{
  if(errors.length)console.error(errors.slice(0,5))
  await browser?.close()
  await server.close()
}
