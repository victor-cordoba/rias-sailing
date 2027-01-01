// Ensayo aislado del puente. La lámina a +1 m es una regla de escala,
// sin relieve, barco ni oleaje. Para el recorrido completo usa la prueba de juego.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const shots={
  // Ojo y punto de mira en metros de puente. X al SSO, Z hacia Vigo. Campo vertical.
  eje:[[69,2.8,0],[200,35,0],36],
  oblicua:[[5,2.8,49],[92,37,2],49],
  vano:[[1.7,2.8,0],[27,53,0],52],
  acceso:[[371,2.8,0],[344,44,0],48],
  pilar:[[165,2.8,-43],[200,10,2],32],
  portico:[[8,2.8,164],[185,58,0],35],
  canal:[[0,2.8,330],[0,55,0],45]
}
const [out,look='arcilla',...views]=process.argv.slice(2)
assert.ok(out&&['arcilla','afternoon','sunset','night'].includes(look),
  'Indica carpeta de destino y arcilla, afternoon, sunset o night')
const gpu=process.env.WEBGPU==='1',width=1152,height=648
await mkdir(out,{recursive:true})
const server=await createServer({root:process.env.RANDE_ROOT||process.cwd(),
  cacheDir:'node_modules/.vite-rande-estructura',configFile:false,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'rande-three',resolveId(id){if(id==='/rande-three.js')return id},
    load(id){if(id==='/rande-three.js')return "export * from 'three/webgpu'"}}]})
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
  await page.route('**/escala',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Rande</title><style>body{margin:0}</style>'}))
  await page.goto(server.resolvedUrls.local[0]+'escala')
  const info=await page.evaluate(async({gpu,width,height,look})=>{
    const [T,{buildRande}]=await Promise.all([import('/rande-three.js'),import('/src/rande.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,width/height,.3,50000)
    const obstacles=[],traffic=buildRande(scene,obstacles)
    traffic(17.25)
    const bridge=scene.getObjectByName('Rande · recreación aproximada')
    const water=new T.Mesh(new T.PlaneGeometry(25000,25000),new T.MeshStandardMaterial({color:0x305067,roughness:.72}))
    water.rotation.x=-Math.PI/2
    water.position.copy(bridge.position).y=1
    scene.add(water)
    let align
    if(look==='arcilla'){
      const clay=new T.MeshStandardMaterial({color:0xbcbcbc,roughness:.9})
      bridge.traverse(o=>{
        if(!o.isMesh)return
        o.material=clay
        if(o.isInstancedMesh)o.instanceColor=null
        o.castShadow=o.receiveShadow=true
      })
      water.material.color.set(0x828282)
      water.receiveShadow=true
      scene.background=new T.Color(0xe0e0e0)
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFSoftShadowMap
      const sun=new T.DirectionalLight(0xffffff,2.9)
      sun.castShadow=true
      sun.shadow.mapSize.set(2048,2048)
      sun.shadow.normalBias=.075
      scene.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x999999,1.8))
      align=(at,d)=>{
        sun.target.position.copy(at)
        sun.position.copy(at).add(new T.Vector3(-300,250,-180))
        const r=Math.max(54,d*.55),lens=sun.shadow.camera
        Object.assign(lens,{left:-r,right:r,top:r,bottom:-r,near:1,far:950})
        lens.updateProjectionMatrix()
      }
    }else{
      const [{atmosphere},{daylight,sunward}]=await Promise.all([import('/src/atmosphere.ts'),import('/src/daylight.ts')])
      const sky=atmosphere(scene)
      const day=daylight(renderer,scene,sky.light,sky.dome)
      sky.connect(day.relight,look)
      sunward.value.copy(sky.key)
      day.follow(bridge,sky.key,15,0,false)
      align=()=>sky.bg.position.copy(camera.position)
    }
    const point=xyz=>bridge.localToWorld(new T.Vector3(...xyz))
    window.shoot=async([eye,to,lens])=>{
      camera.fov=lens
      camera.updateProjectionMatrix()
      camera.position.copy(point(eye))
      const target=point(to)
      camera.lookAt(target)
      align(target,target.distanceTo(camera.position))
      await renderer.renderAsync(scene,camera)
      return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
    }
    let meshes=0,triangles=0
    bridge.traverse(o=>{
      if(!o.isMesh)return
      meshes++
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3
    })
    return {gpu:!!renderer.backend.isWebGPUBackend,obstacles:obstacles.length,meshes,triangles}
  },{gpu,width,height,look})
  console.log(info)
  assert.equal(info.gpu,gpu)
  assert.equal(info.obstacles,48)
  for(const name of views.length?views:Object.keys(shots)){
    assert.ok(shots[name],name)
    const picture=await page.evaluate(v=>window.shoot(v),shots[name])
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
