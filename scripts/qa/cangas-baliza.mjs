// Óptica y destello 04840 desde la ría, en la escena completa del juego.
// CANGAS_ROOT permite repetir la toma sobre una copia del código anterior.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {inspectFrame} from './rande-imagen.mjs'

const [out,...chosen]=process.argv.slice(2),gpu=process.env.WEBGPU==='1'
assert.ok(out,'Indica la carpeta de salida')
const shots={dia:['noon',.25],destello:['night',.25],oscuro:['night',.75],
  milla:['night',.25,true],'milla-oscuro':['night',.75,true],dique:['noon',.25,false,true]}
const [width,height]=(process.env.SIZE||'816x459').split('x').map(Number)
const port=+(process.env.RIA_DEV_PORT||5197)
await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,root:process.env.CANGAS_ROOT||process.cwd(),
  // Resolver Three y TSL juntos incluso si la copia solo incluye src/.
  optimizeDeps:{entries:['src/scene.ts','src/sim.ts','src/beacons.ts'],include:['three/webgpu','three/tsl']},
  cacheDir:'node_modules/.vite-cangas-baliza-'+port,server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}})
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
    if(m.type()==='error'||/validation error|invalid shader/i.test(m.text())){
      console.error(m.text().slice(0,400))
      errors.push(m.text())
    }
  })
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/morro?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><title>Dique de Cangas</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'morro?mapa=rias'+(gpu?'':'&motor=webgl'))
  const backend=await page.evaluate(async()=>{
    const [{makeScene},S,{beacons,shining}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/beacons.ts')])
    const env=await makeScene(),b=beacons.find(b=>b.code==='04840')
    const near=[-4242,2.1,-1849],far=[b.x+1852*Math.sin(58*S.rad),2.1,b.z+1852*Math.cos(58*S.rad)]
    const s=S.start('oceanis'),w={...S.defaults(),wind:10}
    // La cámara libre queda por delante del barco, a la altura de los ojos.
    let current,pixel,distant=false,wall=false,eye=near
    env.quality(2)
    env.film(camera=>{
      camera.position.set(...eye)
      camera.up.set(0,1,0)
      if(wall)camera.lookAt(-4596,2.6,-1604)
      else camera.lookAt(b.x,distant?b.y:6.25,b.z)
      camera.fov=distant?40:10
      camera.zoom=1
      camera.near=.4
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      const p=camera.position.clone().set(b.x,b.y,b.z).project(camera)
      pixel=[Math.round((1+p.x)*innerWidth/2),Math.round((1-p.y)*innerHeight/2)]
    })
    window.take=([light,time,mile=false,quay=false])=>{
      distant=mile
      wall=quay
      eye=wall?[-4544,2.1,-1450]:distant?far:near
      Object.assign(s,{x:eye[0]+(wall?19:46),z:eye[2]+(wall?57:distant?29:-29),speed:0})
      if(current!==light)env.change(current=light)
      s.time=time
      env.ferry(time,true,1,true,w)
      env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,w)
      // Con Vulkan por software el compositor puede omitir el lienzo de
      // WebGPU. Leer la superficie antes de presentarla, igual que en Rande.
      const pixels=env.backend==='WebGPU'?env.canvas.toDataURL('image/jpeg',.94):undefined
      return {pixel,pixels,power:shining(b.rhythm,time),night:env.scene.getObjectByName('Luces de la noche').visible,stats:env.stats()}
    }
    return env.backend
  })
  console.log(backend,width,height)
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  const frames=new Map()
  for(const name of chosen.length?chosen:Object.keys(shots)){
    const shot=shots[name]
    assert.ok(shot,'Toma desconocida '+name)
    if(!frames.size){
      await page.evaluate(s=>window.take(s),shot)
      await page.waitForLoadState('networkidle')
    }
    const {pixels,...info}=await page.evaluate(s=>window.take(s),shot)
    assert.equal(info.night,shot[0]==='night')
    assert.equal(info.power,name.endsWith('oscuro')?0:1)
    const bytes=pixels?Buffer.from(pixels.split(',')[1],'base64'):await page.screenshot({type:'jpeg',quality:94})
    const {colours,contrast}=await inspectFrame(page,bytes)
    assert.ok(colours>=12&&contrast>3,'No se ve la escena en '+name)
    for(const f of frames.values())assert.ok(!f.bytes.equals(bytes),'Fotograma repetido en '+name)
    frames.set(name,{bytes,pixel:info.pixel})
    await writeFile(join(out,name+'.jpg'),bytes)
    console.log(name,info)
  }
  // Se mide lo que aparece en las capturas, incluidas las pérdidas del
  // JPEG. Un destello detrás de una malla pasaría la prueba de posición.
  for(const [on,off] of [['destello','oscuro'],['milla','milla-oscuro']]){
    if(!frames.has(on)||!frames.has(off))continue
    const data=[on,off].map(name=>frames.get(name).bytes.toString('base64'))
    const measured=await page.evaluate(async({data,pixel:[x,y]})=>{
      const [lit,dark]=await Promise.all(data.map(async bytes=>{
        const photo=new Image()
        photo.src='data:image/jpeg;base64,'+bytes
        await photo.decode()
        const strip=new OffscreenCanvas(photo.width,1).getContext('2d')
        strip.drawImage(photo,0,-y)
        return strip.getImageData(0,0,photo.width,1).data
      }))
      const red=i=>lit[i*4]-dark[i*4]
      let left=x,right=x
      while(red(left-1)>20)left--
      while(red(right+1)>20)right++
      return {gain:red(x),width:right-left+1}
    },{data,pixel:frames.get(on).pixel})
    console.log(on,measured)
    assert.ok(measured.gain>20,'La óptica no se distingue encendida en '+on)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
