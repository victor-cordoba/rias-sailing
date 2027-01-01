// Estudio del gelcoat en la luz del juego, sin oclusiones de manos ni oleaje.
// BASE=f727909a node scripts/qa/voadora-finish.mjs /tmp/antes general canto
// WEBGPU=1 node scripts/qa/voadora-finish.mjs /tmp/despues
// BASE=adfe71ad en Mesa reproduce el fallo de los radios y se detiene al medirlos.
// BASE=fe7ed290 node scripts/qa/voadora-finish.mjs /tmp/liso aro aro-lluvia aro-giro
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const [folder,...shots]=process.argv.slice(2)
assert.ok(folder,'Indica una carpeta para las tomas')
const out=resolve(folder),root=process.cwd(),gpu=process.env.WEBGPU==='1',base=process.env.BASE
if(base)assert.match(base,/^[0-9a-f]{7,40}$/i)
await mkdir(out,{recursive:true})
const id3d=join(root,'src','qa-puesto.ts')
const server=await createServer({root,configFile:false,cacheDir:join(out,'vite'),
  plugins:[{name:'puesto',enforce:'pre',resolveId(id){if(id==='/puesto.ts')return id3d},
    load(id){
      if(id===id3d)return 'export * from "three/webgpu"'
      if(base&&/\/src\/launch-(view|panel|finish-fittings|finish-grip)\.ts$/.test(id))
        return execFileSync('git',['show',base+':'+id.slice(root.length+1)],{encoding:'utf8'})
    }}],
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null,
    fs:{allow:[root,await realpath(join(root,'node_modules')),out]}}})
const errors=[],metrics=[]
let browser
try{
  await server.listen()
  const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args})
  const page=await browser.newPage({viewport:{width:1056,height:704}})
  page.setDefaultTimeout(180000)
  function fail(text){errors.push(text.slice(0,600));console.error(errors.at(-1))}
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader|GL_INVALID|not renderable/i.test(m.text()))fail(m.text())})
  page.on('response',r=>{if(r.status()>=400)fail(r.status()+' '+r.url())})
  page.on('pageerror',e=>fail(e.message))
  if(!base){
    // El primer dibujo de la consola ocurre sin el mapa. Comprobar que
    // a su llegada se vuelve a usar el mismo material en ambos motores.
    let painted
    const ready=new Promise(resolve=>{painted=resolve})
    await page.exposeFunction('firstConsoleFrame',()=>painted())
    await page.route(/voadora-contact\.webp(\?|$)/,async r=>{await ready;await r.continue()})
  }
  await page.route('**/taller',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>A Voadora · taller de materiales</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'taller')
  const motor=await page.evaluate(async ({gpu,old})=>{
    const [T,{launchView},{launched},{start},{afloat},{prepareFinishes},{photosFor},{atmosphere},day]=await Promise.all([
      import('/puesto.ts'),import('/src/launch-view.ts'),import('/src/launch.ts'),import('/src/sim.ts'),
      import('/src/express-craft.ts'),import('/src/j80-finish.ts'),import('/src/photo-pack.ts'),
      import('/src/atmosphere.ts'),import('/src/daylight.ts')])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    photosFor(renderer)
    renderer.setSize(innerWidth,innerHeight)
    const scene=new T.Scene(),boat=new T.Group(),camera=new T.PerspectiveCamera(46,innerWidth/innerHeight,.015,52000)
    scene.add(boat)
    const weather=atmosphere(scene)
    const light=day.daylight(renderer,scene,weather.light,weather.dome)
    weather.connect(light.relight,'afternoon')
    day.sunward.value.copy(weather.key)
    day.sunShare.value=1
    const s={...start(),heading:285,speed:0,time:0,chop:0,launch:launched()}
    const draw=launchView(boat,scene)
    const craft=boat.getObjectByName('A Voadora')
    await prepareFinishes()
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    for(let i=0;i<300&&!afloat[0];i++)await wait(100)
    if(!afloat[0])throw Error('Falta la planeadora')
    let baked=false
    const loaded=T.DefaultLoadingManager.onProgress
    T.DefaultLoadingManager.onProgress=(url,...a)=>{
      if(url.endsWith('voadora-contact.webp'))baked=true
      loaded?.(url,...a)
    }
    function advance(dt,rain){
      s.time+=dt
      draw(s,'capitan',false,0,()=>0,false,rain)
      // La luz incide de través en la cara del patrón.
      boat.position.set(0,0,0)
      boat.rotation.set(0,Math.atan2(weather.key.x,weather.key.z)-.8,0)
      craft.position.set(0,0,0)
      craft.rotation.set(0,0,0)
      craft.updateWorldMatrix(true,true)
      light.follow(boat,weather.key,4,1.5,true)
    }
    advance(0,0)
    if(!old){
      if(!craft.getObjectByName('Gelcoat · A Voadora'))throw Error('Falta la consola')
      camera.position.copy(craft.localToWorld(new T.Vector3(.135,1.895,2.047)))
      camera.lookAt(craft.localToWorld(new T.Vector3(0,1.56,1.09)))
      renderer.render(scene,camera)
      if(baked)throw Error('Se esperaba el primer fotograma sin el mapa')
      await window.firstConsoleFrame()
      for(let i=0;i<360&&!baked;i++)await wait(100)
      if(!baked)throw Error('No se leyó el mapa de oclusión')
    }
    window.shot=async key=>{
      // Todas las tomas parten en seco. Doce segundos de lluvia y el mismo
      // sol rasante para distinguir el efecto del agua del cambio de cielo.
      s.time=0
      s.launch.steer=key==='aro-giro'?1:0
      advance(0,0)
      if(key.includes('lluvia')||key==='seco'){
        for(let i=0;i<24;i++)advance(.5,1)
        if(key==='seco')for(let i=0;i<360;i++)advance(.5,0)
      }
      const close=key.startsWith('canto'),grip=key.startsWith('aro')
      const eye=grip?[-.071,1.653,1.548]:close?[.465,1.89,1.567]:[.135,1.895,2.047]
      const target=grip?[-.416,1.48,1.23]:close?[.135,1.675,.997]:[0,1.56,1.09]
      camera.position.copy(boat.localToWorld(new T.Vector3(...eye)))
      camera.lookAt(boat.localToWorld(new T.Vector3(...target)))
      camera.fov=grip?21:close?28:47
      camera.updateProjectionMatrix()
      renderer.info.reset()
      renderer.render(scene,camera)
      await new Promise(requestAnimationFrame)
      renderer.info.reset()
      renderer.render(scene,camera)
      const {triangles,drawCalls}=renderer.info.render
      return {key,triangles,drawCalls,eye,target,fov:camera.fov,url:renderer.domElement.toDataURL('image/png')}
    }
    return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
  },{gpu,old:!!base})
  assert.equal(motor,gpu?'WebGPU':'WebGL 2')
  for(const key of shots.length?shots:['general','lluvia','canto','canto-lluvia','seco']){
    assert.ok(['general','canto','lluvia','canto-lluvia','seco','aro','aro-lluvia','aro-giro'].includes(key))
    const {url,...row}=await page.evaluate(k=>window.shot(k),key)
    const frame=Buffer.from(url.split(',')[1],'base64')
    assert.ok(frame.length>32000,'Fotograma sin información')
    await writeFile(join(out,key+'.png'),frame)
    if(key==='aro'||key==='aro-lluvia'){
      // Incluye un trozo del radio superior y uno del inferior. Una
      // rueda con silueta y costura correctas puede perder todo el acero.
      row.steel=await page.evaluate(async data=>{
        const image=new Image()
        image.src=data
        await image.decode()
        const c=document.createElement('canvas')
        c.width=image.width;c.height=image.height
        const ctx=c.getContext('2d')
        ctx.drawImage(image,0,0)
        return [[593,379,94,57],[578,434,95,52]].map(rect=>{
          const p=ctx.getImageData(...rect).data
          let y=0,black=0
          for(let i=0;i<p.length;i+=4){
            y+=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]
            if(Math.max(p[i],p[i+1],p[i+2])<4)black++
          }
          return {mean:+(y*4/p.length).toFixed(2),black:black*4/p.length}
        })
      },url)
      assert.ok(row.steel.every(s=>s.mean>70&&s.black<.05),'Radio de acero sin luz '+JSON.stringify(row.steel))
    }
    console.log(motor,key,row.triangles,row.drawCalls,frame.length)
    metrics.push(row)
  }
  assert.deepEqual(errors,[])
}finally{
  await writeFile(join(out,'datos.json'),JSON.stringify({gpu,base,metrics,errors},null,2)+'\n')
  await browser?.close()
  await server.close()
}
