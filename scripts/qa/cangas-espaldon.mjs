// Prueba aislada del material y los encuentros. Las vistas desde cubierta
// las toma scripts/mapas/vistas.mjs con la escena del juego completa.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const [out]=process.argv.slice(2),gpu=process.env.WEBGPU==='1'
assert.ok(out,'Indica una carpeta para las pruebas')
await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-cangas-espaldon',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'cangas-three',resolveId(id){if(id==='/cangas-three.js')return id},
    load(id){if(id==='/cangas-three.js')return "export * from 'three/webgpu'"}}]})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...gpu?['--enable-unsafe-webgpu',
      '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/espaldon',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Cangas</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'espaldon')
  const info=await page.evaluate(async gpu=>{
    const [T,{espaldon},{stores,dikeQuay},{landTile}]=await Promise.all([import('/cangas-three.js'),
      import('/src/cangas-espaldon.ts'),import('/src/cangas-quay.ts'),import('/src/land-cover.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    renderer.setSize(896,420)
    // En Chromium la lectura directa del lienzo WebGPU puede devolver la
    // imagen anterior. Leer la textura al terminar cada orden de dibujo.
    const target=gpu?new T.RenderTarget(896,420,{samples:4,colorSpace:T.SRGBColorSpace}):null
    const image=target?document.createElement('canvas'):renderer.domElement
    if(target){
      renderer.setRenderTarget(target)
      image.width=896
      image.height=420
    }
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,896/420,.2,4000)
    const wall=espaldon(stores,dikeQuay.top+.08),mesh=wall.levels[0].object,paint=mesh.material
    const clay=new T.MeshStandardMaterial({color:0xc4c4c4,roughness:.86})
    const sun=new T.DirectionalLight(0xfff5e0,3.6)
    scene.background=new T.Color(0xb9c3c8)
    scene.add(sun,new T.HemisphereLight(0xe8f2ff,0x8e8675,1.48))
    // El renderizador puede resolver el color con un triángulo a pantalla completa.
    await renderer.renderAsync(scene,camera)
    const background=renderer.info.render.triangles
    scene.add(wall)
    const point=(x,y,z)=>wall.localToWorld(new T.Vector3(x,y,z))
    window.ready=()=>landTile('roca').image?.complete
    window.frame=async({x,arcilla})=>{
      mesh.material=arcilla?clay:paint
      sun.position.set(-12,6,5)
      camera.position.copy(point(x,.25,9))
      camera.lookAt(point(x+4.5,2.49,0))
      if(target)renderer.backend.device.pushErrorScope('validation')
      await renderer.renderAsync(scene,camera)
      const triangles=renderer.info.render.triangles-background
      if(target){
        const pixels=await renderer.readRenderTargetPixelsAsync(target,0,0,image.width,image.height)
        const error=await renderer.backend.device.popErrorScope()
        if(error)throw new Error(error.message)
        image.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels),image.width),0,0)
      }
      return {data:image.toDataURL('image/jpeg',.94).split(',')[1],triangles}
    }
    return {gpu:!!renderer.backend.isWebGPUBackend,triangles:mesh.geometry.index.count/3}
  },gpu)
  assert.equal(info.gpu,gpu)
  await page.waitForFunction(()=>window.ready())
  const frames=new Set()
  for(const [name,x] of [['arcilla',3.5],['junta-1',2.7],['junta-2',3.5],['junta-3',4.3]]){
    const {data,triangles}=await page.evaluate(settings=>window.frame(settings),{x,arcilla:name==='arcilla'})
    const bytes=Buffer.from(data,'base64')
    assert.equal(triangles,info.triangles)
    assert.ok(bytes.length>5000,'Imagen vacía en '+name)
    assert.ok(!frames.has(data),'Fotograma repetido en '+name)
    frames.add(data)
    await writeFile(join(out,name+(gpu?'-gpu.jpg':'-gl.jpg')),bytes)
  }
  assert.deepEqual(errors,[])
  console.log(info)
}finally{
  await browser?.close()
  await server.close()
}
