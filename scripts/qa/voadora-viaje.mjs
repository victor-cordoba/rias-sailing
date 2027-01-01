// Prueba de viaje. Arranca el juego completo y compara el puesto con los
// mandos táctiles. Complementa voadora-mandos.mjs y voadora-panel.mjs.
import assert from 'node:assert/strict'
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {createServer as socket} from 'node:net'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {sightlines} from './voadora-viaje-visor.mjs'

const [folder]=process.argv.slice(2)
assert.ok(folder,'Indica una carpeta de capturas')
const root=resolve(process.env.ROOT||'.'),out=resolve(folder),gpu=process.env.WEBGPU==='1'
const pilot=process.env.PATRON==='1'
const viewport={width:1194,height:834},host='127.0.0.1',cacheDir=resolve(out,'../vite-viaje')
await mkdir(out,{recursive:true})
const probe=socket()
await new Promise((ok,fail)=>probe.once('error',fail).listen(0,host,ok))
const {port}=probe.address()
await new Promise(ok=>probe.close(ok))
const server=await createServer({root,configFile:false,cacheDir,
  server:{host,port,strictPort:true,watch:null,fs:{allow:[root,await realpath(join(root,'node_modules')),cacheDir]}}})
const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
  '--disable-gpu-shader-disk-cache','--disk-cache-size=8388608','--media-cache-size=4194304']
args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])

// El evento de las herramientas de Three permite observar la escena
// original y su cámara. No se recrean el estado ni la luz del juego.
function observe(){
  const tools=window.__THREE_DEVTOOLS__=new EventTarget()
  tools.addEventListener('observe',({detail:scene})=>{
    if(!scene.isScene)return
    const after=scene.onAfterRender
    scene.onAfterRender=function(renderer,world,camera,...args){
      after.call(this,renderer,world,camera,...args)
      if(!camera.isPerspectiveCamera||camera.far<50000)return
      const craft=scene.getObjectByName('A Voadora')
      const panel=craft?.getObjectByName('Instrumentos · A Voadora')
      const wheel=craft?.getObjectByName('Volante · A Voadora')
      if(!panel||!wheel)return
      scene.onAfterRender=after
      window.bridge={craft,panel,wheel,camera,renderer}
    }
  })
}

function followTouches(){
  window.handLog=[]
  window.hit=(x,y,node=document.elementFromPoint(x,y))=>({
    x:+x.toFixed(2),y:+y.toFixed(2),element:node?.id||node?.localName,
    receiver:node?.closest('#launch-wheel,#launch-lever')?.id
  })
  window.orders=()=>({
    wheel:+document.getElementById('launch-wheel').ariaValueNow,
    lever:+document.getElementById('launch-gas').value,
    requested:document.getElementById('launch-gas').getAttribute('aria-valuetext')
  })
  window.addEventListener('pointerdown',e=>{
    const point=window.hit(e.clientX,e.clientY,e.target)
    if(point.receiver)window.handLog.push({...point,id:e.pointerId,device:e.pointerType})
  },true)
}

// Chromium sin pantalla puede perder justo la capa WebGPU al componer
// la página. Como en las pruebas de Rande, se lee su imagen antes de
// presentar la textura y se comprueba que la zona central tiene detalle.
function instrumentFrame(gpu){
  return new Promise((resolve,reject)=>requestAnimationFrame(()=>{
    try{
      const canvas=window.bridge.renderer.domElement
      const jpg=gpu?canvas.toDataURL('image/jpeg',.95).split(',')[1]:undefined
      resolve({data:window.gauges(),jpg})
    }catch(error){reject(error)}
  }))
}

async function contrastOf(encoded){
  const source=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))
  const frame=await createImageBitmap(new Blob([source],{type:'image/jpeg'}))
  const probe=document.createElement('canvas')
  probe.width=64
  probe.height=30
  const ctx=probe.getContext('2d')
  ctx.drawImage(frame,.27*frame.width,.315*frame.height,.45*frame.width,.32*frame.height,0,0,64,30)
  frame.close()
  const pixels=ctx.getImageData(0,0,64,30).data
  let sum=0,square=0
  const n=pixels.length/4
  for(let i=0;i<pixels.length;i+=4){
    const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]
    sum+=y
    square+=y*y
  }
  return +Math.sqrt(Math.max(0,square/n-(sum/n)**2)).toFixed(2)
}

// Los diez últimos cuadriláteros del atlas forman los campos variables.
// Se comprueban las UV que van a la GPU, sin calcular la velocidad a partir
// de la palanca o del texto de la interfaz.
function reading(){
  const {panel,wheel,craft,camera,renderer}=window.bridge
  const {uv,position}=panel.geometry.attributes
  const glyphs=Array.from({length:10},(_,i)=>{
    const j=uv.count-40+i*4,x=512*uv.getX(j),y=512*uv.getY(j)
    if(i===9)return ['30 kn','70 kn','∞'][x/168]
    return y===3?' ':String(x/50)
  })
  const value=i=>glyphs.slice(i,i+3).join('').trim()
  const box=renderer.domElement.getBoundingClientRect()
  const corners=Array.from({length:4},(_,i)=>{
    const p=panel.position.clone().fromBufferAttribute(position,position.count-44+i).applyMatrix4(panel.matrixWorld).project(camera)
    return [box.x+(1+p.x)*box.width*.5,box.y+(1-p.y)*box.height*.5]
  })
  const round=v=>+v.toFixed(2)
  const edge=(a,b)=>round(Math.hypot(corners[a][0]-corners[b][0],corners[a][1]-corners[b][1]))
  const el=key=>document.getElementById('launch-'+key),text=key=>el(key).textContent
  const course=document.querySelector('#course .digits-text').textContent
  const pad=el('wheel'),r=pad.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
  const hub=wheel.position.clone().setFromMatrixPosition(wheel.matrixWorld).project(camera)
  const hx=box.x+(1+hub.x)*box.width*.5,hy=box.y+(1-hub.y)*box.height*.5
  return {
    pose:document.getElementById('view').textContent,light:document.getElementById('light').value,
    helm:[value(0),value(3)+' km/h',value(6),glyphs[9]],hud:[text('speed'),text('kmh'),course,text('limit-value')],
    sight:window.sightlines(window.bridge),
    lever:+el('gas').value,asked:el('gas').getAttribute('aria-valuetext'),steer:+el('wheel').ariaValueNow,
    wheelDegrees:round(wheel.rotation.z*180/Math.PI),art:el('wheel').querySelector('svg').style.transform,
    target:{follows:pad.classList.contains('aro'),size:round(r.width),centre:[round(x),round(y)],
      hub:[round(hx),round(hy)],distance:round(Math.hypot(x-hx,y-hy))},
    width:edge(0,1),height:edge(0,2),corners:corners.map(p=>p.map(round)),fov:camera.fov,
    eye:craft.worldToLocal(camera.position.clone()).toArray().map(round),
    pixels:[renderer.domElement.width,renderer.domElement.height]
  }
}

const errors=[],photos={},controls={}
let browser,page
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args})
  page=await browser.newPage({viewport,hasTouch:true})
  page.setDefaultTimeout(420000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await page.addInitScript(observe)
  await page.addInitScript(followTouches)
  await page.addInitScript({content:'window.sightlines=('+sightlines.toString()+');window.gauges=('+reading.toString()+')'})
  const url=server.resolvedUrls.local[0]+'?barco=lancha&tripulante=capitan'+(gpu?'':'&motor=webgl')
  console.log('Cargando',url)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('splash').hidden)
  const at=query=>page.locator(query)
  const backend=await at('#device').textContent()
  console.log(backend)
  assert.ok(backend.startsWith(gpu?'WebGPU':'WebGL 2'))
  const wheel=at('#launch-wheel'),gas=at('#launch-gas')
  await wheel.waitFor({state:'visible'})
  await page.waitForFunction(()=>!!window.bridge)
  await page.evaluate(()=>document.fonts.ready)
  // Esperar la estabilidad de cada botón durante varios fotogramas en
  // SwiftShader altera mucho la distancia recorrida entre dos pulsaciones.
  // Se toca su centro solo si el propio botón está recibiendo el gesto.
  async function tap(sel){
    const point=await page.evaluate(sel=>{
      const e=document.querySelector(sel)
      if(!e||e.disabled)return
      const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(e.contains(document.elementFromPoint(x,y)))return {x,y}
    },sel)
    if(point)await page.touchscreen.tap(point.x,point.y)
    else await at(sel).tap()
  }
  const record=()=>writeFile(join(out,'viaje.json'),JSON.stringify({url,backend,viewport,controls,photos},null,2)+'\n')
  async function save(key){
    const {data,jpg}=await page.evaluate(instrumentFrame,gpu)
    photos[key]=data
    console.log(key,JSON.stringify(data))
    // En WebGL 2 el compositor sí incluye los mandos táctiles y la escena.
    const encoded=jpg??(await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true})).data
    await writeFile(join(out,key+'.jpg'),Buffer.from(encoded,'base64'))
    data.contrast=await page.evaluate(contrastOf,encoded)
    await record()
    assert.ok(data.contrast>3,'Lienzo sin escena en '+key)
  }
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function gear(i,open=false){
    const previous=await gas.inputValue()
    await tap('#launch-limit')
    if(open)await save('menu')
    const option='#launch-limits [data-gear="'+i+'"]'
    const r=await at(option).boundingBox()
    assert.ok(r.width>=44&&r.height>=44)
    await tap(option)
    await page.waitForFunction(i=>document.querySelector('#launch-limits [aria-pressed=true]').dataset.gear===String(i),i)
    assert.equal(await gas.inputValue(),previous)
  }
  controls.exterior=await wheel.boundingBox()
  assert.ok(Math.abs(controls.exterior.x+controls.exterior.width*.5-viewport.width*.5)<.5)
  // La toma de Patrón es opcional. No se pulsa un botón oculto ni
  // se asume una lista idéntica en todas las versiones del barco.
  async function pose(id){
    for(let i=0;i<7;i++){
      await tap('#view')
      if(await at('#'+id+'-view').getAttribute('aria-pressed')==='true')return
    }
    throw Error('Cámara no disponible · '+id)
  }
  await pose('aboard')
  if(pilot)await pose('helm')
  await page.touchscreen.tap(550,360)
  await save('bordo')
  await gear(0,true)
  // El centro visible del mando de Exterior y el objetivo táctil que
  // sigue al eje físico desde Patrón pueden estar en sitios distintos.
  const l=controls.lever=await at('#launch-lever').boundingBox()
  const w=controls.beforeTurn=await wheel.boundingBox()
  const rim={id:1,x:w.x+w.width*.5,y:w.y+w.height*.1}
  const held={id:1,x:w.x+w.width*.89,y:w.y+w.height*.4}
  const stick={id:2,x:l.x+l.width*.5,y:l.y+l.height*.5}
  const hit=point=>page.evaluate(({x,y})=>window.hit(x,y),point)
  controls.rim=await hit(rim)
  await touch('touchStart',rim)
  controls.stick=await hit(stick)
  await touch('touchStart',rim,stick)
  await touch('touchMove',held,{...stick,y:l.y+l.height*.32})
  Object.assign(controls,await page.evaluate(()=>({touches:window.handLog,moving:window.orders()})))
  console.log('Dos dedos',JSON.stringify(controls))
  await record()
  assert.deepEqual([controls.rim.receiver,controls.stick.receiver],['launch-wheel','launch-lever'])
  assert.deepEqual(controls.touches.slice(-2).map(p=>p.receiver),['launch-wheel','launch-lever'])
  await page.waitForFunction(()=>+document.getElementById('launch-wheel').ariaValueNow>0&&
    +document.getElementById('launch-gas').value>0&&window.bridge.wheel.rotation.z<0)
  const taken=await gas.inputValue()
  controls.held=await page.evaluate(()=>window.orders())
  await save('virada')
  await touch('touchEnd')
  await page.waitForFunction(()=>+document.getElementById('launch-wheel').ariaValueNow===0)
  assert.equal(await gas.inputValue(),taken)
  await gear(1)
  await save('afondo')
  await tap('#settings summary')
  await tap('#weather')
  await tap('[data-for="light"] [data-value="night"]')
  await tap('#dismiss')
  await gear(2)
  await save('volando')
  await pose('person')
  await page.touchscreen.tap(550,360)
  await save('perfil')
  for(const p of Object.values(photos))assert.deepEqual(p.helm,p.hud)
  assert.equal(photos.bordo.target.follows,pilot)
  assert.ok(Math.abs(photos.perfil.target.centre[0]-viewport.width*.5)<.5)
  assert.equal(photos.bordo.wheelDegrees,0)
  assert.ok(photos.virada.wheelDegrees<0&&photos.virada.steer>0)
  assert.ok(Math.abs(photos.afondo.wheelDegrees)<Math.abs(photos.virada.wheelDegrees))
  assert.equal(photos.volando.light,'night')
  assert.deepEqual([photos.virada,photos.afondo,photos.volando].map(p=>p.helm[3]),['30 kn','70 kn','∞'])
  assert.notEqual(photos.volando.helm[0],photos.bordo.helm[0])
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors.slice(0,6))
  await browser?.close()
  await server.close()
}
