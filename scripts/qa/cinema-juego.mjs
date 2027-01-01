// Prueba interactiva real. No inyecta una cámara ni sustituye el movimiento.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {inspectFrame} from './rande-imagen.mjs'

const {CHROME_PATH='/usr/bin/chromium',BASE='http://127.0.0.1:5173/',SIZE='1194x834',
  OUT='tmp/cine',WEBGPU='0',ROUTE='experiencia=rande',FAST='0'}=process.env
const gpu=WEBGPU==='1'
const [width,height]=SIZE.split('x').map(Number)
await mkdir(OUT,{recursive:true})
const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
const browser=await chromium.launch({executablePath:CHROME_PATH,args})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,acceptDownloads:true})
const errors=[]
page.setDefaultTimeout(240000)
page.on('console',m=>{
  if(m.type()==='error'||/invalid shader|validation error|WebGPU is not available/i.test(m.text())&&gpu){
    errors.push(m.text());console.error(m.text().slice(0,300))
  }
})
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const element=id=>page.locator('#cine-'+id),tap=async id=>element(id).tap()
const next=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
const snap=async name=>{
  await next()
  if(gpu)return
  const bytes=await page.screenshot({path:OUT+'/'+name+'.jpg',type:'jpeg',quality:93})
  console.log(name,await inspectFrame(page,bytes))
}
const print=async name=>{
  await tap('photo')
  await element('save').waitFor({state:'visible'})
  await page.waitForFunction(()=>document.querySelector('#cine-proof').naturalWidth>0)
  console.log('Foto preparada',name)
  const file=page.waitForEvent('download',{timeout:45000})
  await tap('save')
  const download=await file
  const path=OUT+'/'+name+'.png'
  await download.saveAs(path)
  await tap('back')
  const bytes=await readFile(path)
  const dim=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]
  const stats=await inspectFrame(page,bytes)
  console.log(name,dim,stats)
  assert.ok(stats.colours>=12&&stats.contrast>3)
  assert.ok(bytes.length>50000)
  return dim
}
try{
  await page.goto(BASE+'?'+ROUTE+'&cine=1',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('splash').hidden)
  console.log('Juego',await page.locator('#device').textContent())
  assert.ok((await page.locator('#device').textContent()).startsWith(gpu?'WebGPU':'WebGL 2'))
  await page.locator('#cine[open]').waitFor({timeout:90000})
  assert.equal(await page.locator('#pause').textContent(),'Seguir')
  await snap('entrada')
  await tap('lens')
  await tap('grid')
  await snap('optica')
  await tap('grid')
  await tap('move')
  await tap('dive')
  assert.equal(await element('rig').inputValue(),'seguir')
  assert.match(await element('height').textContent(),/^Bajo la marea · 1,3 m$/)
  await snap('inmersion')
  await element('rig').selectOption('libre')
  assert.match(await element('height').textContent(),/^Bajo la marea/)
  await tap('clean')
  await snap('inmersion-sin-mandos')
  await page.touchscreen.tap(width/2,height/2)
  if(process.env.INMERSION==='1'){
    const [x,y]=await print('sumergida')
    assert.equal(x/y,16/9)
  }
  if(await element('move').getAttribute('aria-expanded')!=='true')await tap('move')
  await tap('aerial')
  assert.equal(await element('rig').inputValue(),'seguir')
  assert.match(await element('height').textContent(),/^Sobre la marea/)
  await snap('aerea')
  await tap('route')
  await tap('add')
  await tap('move')
  await tap('port')
  await tap('route')
  await tap('add')
  await element('seconds').selectOption('2')
  await tap('go')
  await page.waitForFunction(()=>document.querySelector('#cine-go').getAttribute('aria-label').startsWith('Reproducir'))
  await snap('recorrido')
  await element('rig').selectOption('libre')
  await tap('move')
  await tap('rise')
  await tap('sky')
  await element('weather').selectOption('afternoon')
  await snap('tarde')
  await element('format').selectOption('9:16')
  await tap('clean')
  await snap('limpia')
  await page.touchscreen.tap(width/2,height/2)
  assert.equal(await element('close').isVisible(),true)
  if(FAST==='0'){
    const [w,h]=await print('vertical')
    assert.equal(w/h,9/16)
    await element('rig').selectOption('vista')
    await element('format').selectOption('16:9')
    const [a,b]=await print('horizontal')
    assert.equal(a/b,16/9)
    await next()
  }
  await tap('play')
  await page.waitForFunction(()=>document.getElementById('pause').textContent==='Pausa')
  await tap('play')
  await tap('close')
  assert.equal(await page.locator('#pause').textContent(),'Pausa')
  if(ROUTE==='experiencia=rande')assert.equal(await page.locator('#light').inputValue(),'sunset')
  await page.locator('#pause').tap()
  await page.locator('#view').tap()
  // En pausa la selección debe seguir disponible más allá de los 3,6 s de navegación.
  await page.waitForTimeout(3900)
  assert.equal(await page.locator('#view').getAttribute('aria-expanded'),'true')
  assert.equal(await page.locator('#cinema-open').isVisible(),true)
  await page.locator('#cinema-open').tap()
  await element('rig').selectOption('seguir')
  assert.equal(await element('marks').locator('option').count(),2)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#pause').textContent(),'Seguir')
  await snap('vuelta')
  assert.deepEqual(errors,[])
  console.log('Cine · controles, recorrido, salida y reentrada correctos')
}catch(e){
  console.error(e)
  await writeFile(OUT+'/estado.json',JSON.stringify(await page.evaluate(()=>({
    cameras:[document.getElementById('view').getAttribute('aria-expanded'),document.getElementById('cinema-open')?.hidden],
    classes:document.body.className,buttons:[...document.querySelectorAll('#cine button')].map(b=>[b.id,b.hidden,b.disabled]),
    presence:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),status:document.getElementById('status')?.textContent
  })),null,2))
  if(!gpu)await page.screenshot({path:OUT+'/error.jpg',type:'jpeg',timeout:60000})
  process.exitCode=1
}finally{await browser.close()}
