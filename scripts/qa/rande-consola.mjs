// The two steering stations in isolation. Use CONSOLA_ROOT to compare a
// clean checkout of the boat in the same light, with the same lenses.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const shots={
  // Eye, target and vertical field. Hull coordinates in metres.
  estribor:[[.99,2.72,4.08],[.99,1.94,3.61],35],
  babor:[[-1.19,2.51,4.04],[-.99,1.94,3.61],32],
  rosa:[[1.035,2.255,3.72],[.99,1.902,3.58],32],
  brazola:[[.96,2.18,3.41],[1.3,1.752,3.159],46],
  costura:[[.95,2.37,4.02],[.99,2.13,3.82],29],
  puesto:[[.77,2.12,4.74],[.99,1.83,3.61],43],
  patron:[[.99,2.72,4.08],[.99,1.94,3.61],98]
}
const [out,look='arcilla',...views]=process.argv.slice(2)
assert.ok(out&&['arcilla','afternoon','sunset','night'].includes(look),
  'Indica destino y arcilla, afternoon, sunset o night')
const gpu=process.env.WEBGPU==='1',width=1152,height=648
await mkdir(out,{recursive:true})
const server=await createServer({root:process.env.CONSOLA_ROOT||process.cwd(),
  cacheDir:'node_modules/.vite-rande-consola',configFile:false,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'consola-three',resolveId(id){if(id==='/consola-three.js')return id},
    load(id){if(id==='/consola-three.js')return "export * from 'three/webgpu'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...gpu?['--enable-unsafe-webgpu',
      '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/consola',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Oceanis</title><style>body{margin:0}</style>'}))
  await page.goto(server.resolvedUrls.local[0]+'consola')
  const info=await page.evaluate(async({gpu,width,height,look})=>{
    const [T,{buildCruiser},{start,knot}]=await Promise.all([
      import('/consola-three.js'),import('/src/cruiser.ts'),import('/src/sim.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,width/height,.023,50000)
    const boat=new T.Group(),wheel=new T.Group(),boom=new T.Group()
    boat.add(wheel,boom)
    scene.add(boat)
    boom.position.set(0,2.62,-1.1)
    const steer=buildCruiser(boat,wheel,boom),s=start('oceanis')
    steer(0,.6,1,0,undefined,s)
    let align=()=>{}
    if(look==='arcilla'){
      const clay=new T.MeshStandardMaterial({color:0xbcbcbc,roughness:.9})
      boat.traverse(o=>{
        if(!o.isMesh)return
        o.material=clay
        if(o.isInstancedMesh)o.instanceColor=null
        o.castShadow=o.receiveShadow=true
      })
      scene.background=new T.Color(0xe0e0e0)
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFSoftShadowMap
      const sun=new T.DirectionalLight(0xffffff,2.9)
      sun.castShadow=true
      sun.shadow.mapSize.set(2048,2048)
      sun.shadow.normalBias=.002
      sun.target.position.set(0,1.9,3.62)
      sun.position.set(-6,12,10)
      Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7,near:1,far:35})
      sun.shadow.camera.updateProjectionMatrix()
      scene.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x999999,1.8))
    }else{
      const [{atmosphere},{daylight,sunward},{rigLight}]=await Promise.all([
        import('/src/atmosphere.ts'),import('/src/daylight.ts'),import('/src/rig-light.ts')])
      const sky=atmosphere(scene)
      const day=daylight(renderer,scene,sky.light,sky.dome)
      sky.connect(day.relight,look)
      sunward.value.copy(sky.key)
      rigLight().attach(boat,sky.sky,'oceanis',sky.key,0,0,look==='night'?0:1,true)
      day.follow(boat,sky.key,4.2,1.2,look!=='night')
      align=()=>sky.bg.position.copy(camera.position)
    }
    let warm=false
    window.shoot=async([eye,to,lens],turn)=>{
      Object.assign(s,turn?{heading:90,speed:-1.2*knot}:{heading:285,speed:2.25})
      steer(turn?.31:0,.6,1,0,undefined,s)
      camera.fov=lens
      camera.updateProjectionMatrix()
      camera.position.fromArray(eye)
      camera.lookAt(...to)
      align()
      // WebGPU does not sample the shadow target on its allocation frame.
      // Draw that frame off the record, keeping every pose and light fixed.
      if(!warm){
        await renderer.renderAsync(scene,camera)
        await new Promise(requestAnimationFrame)
        warm=true
      }
      await renderer.renderAsync(scene,camera)
      return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
    }
    let meshes=0,triangles=0
    boat.traverse(o=>{
      if(!o.isMesh)return
      meshes++
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3
    })
    return {gpu:!!renderer.backend.isWebGPUBackend,meshes,triangles}
  },{gpu,width,height,look})
  console.log(info)
  assert.equal(info.gpu,gpu)
  for(const name of views.length?views:Object.keys(shots)){
    assert.ok(shots[name],name)
    const picture=await page.evaluate(({v,turn})=>window.shoot(v,turn),{v:shots[name],turn:name==='babor'})
    const file=[look,name,gpu?'gpu':'gl'].join('-')+'.jpg'
    const data=Buffer.from(picture,'base64')
    assert.ok(data.length>7500,'Imagen vacía en '+file)
    await writeFile(join(out,file),data)
    console.log(file,data.length)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
