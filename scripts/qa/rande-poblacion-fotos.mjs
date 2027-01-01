// Una cámara por ejecución. El mismo mundo y la misma hora en los cinco
// cortes. Se cuenta desde que están disponibles las listas de edificios.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {rendered} from './rande-imagen.mjs'
import {marks,station,views} from './rande-poblacion-vistas.mjs'

const [out,name='cangas-vigo']=process.argv.slice(2)
assert.ok(out&&views[name],'Indica carpeta de salida y una cámara de la ría')
const gpu=process.env.WEBGPU==='1'
const port=+(process.env.RIA_DEV_PORT||5196)
// TSL y WebGPU han de compartir la instancia de Three desde el primer dibujo.
const server=await createServer({configFile:false,root:process.env.RANDE_ROOT||process.cwd(),
  optimizeDeps:{entries:['src/scene.ts','src/sim.ts'],include:['three/webgpu','three/tsl']},
  cacheDir:'node_modules/.vite-rande-poblacion-'+port,
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  await mkdir(out,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width:816,height:544}}),errors=[]
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|Sin edificios en/i.test(m.text()))errors.push(m.text().slice(0,240))
  })
  await page.route('**/poblacion?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><title>Orilla</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'poblacion?mapa=rias'+(gpu?'':'&motor=webgl'))
  const camera=views[name]
  const info=await page.evaluate(async({f,x,z})=>{
    performance.setResourceTimingBufferSize(5000)
    const [{makeScene},S,{sheets,awayFromTile}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/sheets.ts')])
    const env=await makeScene(),s=S.start('oceanis'),wind={...S.defaults(),wind:10}
    env.quality(2)
    env.change(f.luz)
    env.tide.set(0)
    env.film(camera=>{
      camera.position.set(...f.ojo)
      camera.up.set(0,1,0)
      camera.lookAt(...f.mira)
      camera.fov=f.fov
      camera.near=.4
      camera.zoom=1
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
    })
    Object.assign(s,{x,z,time:.25,speed:0})
    function draw(){
      env.ferry(s.time,true,1,true,wind)
      env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,wind)
    }
    async function advance(count){
      const render=env.renderer.render
      try{
        env.renderer.render=()=>{}
        for(let i=0;i<count;i++){
          draw()
          if(i%12===11)await new Promise(done=>requestAnimationFrame(done))
        }
      }finally{env.renderer.render=render}
    }
    function census(){
      const cells=env.scene.children.filter(o=>o.name==='Casas · Xunta'&&o.visible)
      return {visible:cells.length,triangles:cells.reduce((n,m)=>n+m.geometry.drawRange.count/3,0),tiles:env.loaded()}
    }
    let previous=0
    window.frame=async mark=>{
      await advance(mark-previous-1)
      previous=mark
      draw()
      return {mark,...census(),stats:env.stats(),image:env.canvas.toDataURL('image/jpeg',.94)}
    }
    // La primera actualización solo solicita las listas, sin construir aún casas.
    draw()
    const expected=sheets.flatMap(s=>s.homes).filter(key=>awayFromTile(x,z,key)<5600).length
    window.ready=()=>env.loaded()>0&&performance.getEntriesByType('resource').filter(e=>e.name.includes('/casas-')).length>=expected
    return {backend:env.backend,expected,...census()}
  },{f:camera,...station(camera)})
  assert.equal(info.backend,gpu?'WebGPU':'WebGL 2')
  assert.equal(info.visible,0)
  await page.waitForFunction(()=>window.ready())
  await page.waitForLoadState('networkidle')
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const frames=[]
  for(const mark of marks){
    const {image,...frame}=await page.evaluate(i=>window.frame(i),mark)
    await rendered(page,join(out,name+'-'+mark+'.jpg'),image)
    assert.deepEqual(errors,[])
    assert.ok(frame.visible>0&&frame.visible<=mark)
    frames.push(frame)
    console.log(info.backend,frame)
  }
  await writeFile(join(out,name+'.json'),JSON.stringify({name,camera,...info,frames},null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
