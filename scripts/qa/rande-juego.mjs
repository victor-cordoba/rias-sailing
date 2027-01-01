// Recorrido táctil por la salida de Rande, tanto en desarrollo como en dist.
import {chromium} from 'playwright-core'
import {photograph} from './rande-imagen.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {CHROME_PATH='/usr/bin/chromium',WEBGPU='0',SIZE='1194x834',
  BASE='http://127.0.0.1:5173/',OUT='tmp/rande-juego'}=process.env
const [width,height]=SIZE.split('x').map(Number)
await mkdir(OUT,{recursive:true})
const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
args.push(...WEBGPU==='1'?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
const browser=await chromium.launch({executablePath:CHROME_PATH,args})
const page=await browser.newPage({viewport:{width,height},hasTouch:true})
const errors=[]
page.setDefaultTimeout(300000)
page.on('console',m=>{
  const value=m.text()
  if(m.type()==='error'||/invalid shader|validation error|WebGPU is not available/.test(value)&&WEBGPU==='1'){
    errors.push(value);console.error(value.slice(0,300))
  }
})
page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url())})
const ui=id=>page.locator('#'+id)
const snap=name=>photograph(page,OUT+'/'+name+'.jpg')
try{
  await page.goto(BASE+'?experiencia=rande',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('splash').hidden)
  await page.waitForFunction(()=>document.body.classList.contains('inspect'))
  const backend=await ui('device').textContent()
  console.log(backend)
  assert.ok(backend.startsWith(WEBGPU==='1'?'WebGPU':'WebGL 2'))
  await snap('salida')
  const status=await page.evaluate(()=>Object.fromEntries(['boat','wind','wind-from','sheet','light','view','place','pause'].map(k=>{
    const el=document.getElementById(k)
    return [k,el.value||el.textContent]
  })))
  console.log(status)
  assert.equal(status.boat,'oceanis')
  assert.equal(status.light,'sunset')
  assert.equal(status.view,'Rueda')
  assert.equal(status.pause,'Pausa')
  await ui('pause').tap()
  await page.waitForFunction(()=>document.getElementById('pause').textContent==='Seguir')
  await ui('view').tap()
  await snap('amura')
  await ui('pause').tap()
  assert.equal(await ui('pause').textContent(),'Pausa')
  assert.deepEqual(errors,[])
  console.log('Salida, pausa, cambio de cámara y continuación correctos.')
}catch(e){
  await page.screenshot({path:OUT+'/error.jpg',type:'jpeg'})
  throw e
}finally{await browser.close()}
