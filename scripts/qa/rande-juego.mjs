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
// En SwiftShader es posible que cambie el estado de la pausa y que
// Playwright siga esperando que el compositor presente ese fotograma.
// Comprobar el destino del dedo y la respuesta de cada botón por separado.
async function touch(button){
  await button.waitFor({state:'visible'})
  const {x,y}=await button.evaluate(el=>{
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(el.disabled||!el.contains(document.elementFromPoint(x,y)))throw Error('Control tapado '+el.id)
    return {x,y}
  })
  await page.touchscreen.tap(x,y)
}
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
  await touch(ui('pause'))
  await page.waitForFunction(()=>document.getElementById('pause').textContent==='Seguir')
  await touch(ui('view'))
  await page.waitForFunction(()=>document.getElementById('view').textContent!=='Rueda')
  await snap('amura')
  await touch(ui('pause'))
  await page.waitForFunction(()=>document.getElementById('pause').textContent==='Pausa')
  // Run only in a combined worktree that actually contains the motor launch.
  if(process.env.LANCHA==='1'){
    assert.equal(await ui('launch-wheel').isVisible(),false)
    // A specific boat selection has priority over the default Oceanis.
    await page.goto(BASE+'?experiencia=rande&barco=lancha',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.getElementById('splash').hidden)
    await ui('launch-wheel').waitFor({state:'visible'})
    assert.equal(await ui('boat').inputValue(),'lancha')
    assert.notEqual(await ui('view').textContent(),'Rueda')
    assert.ok((await ui('device').textContent()).startsWith(WEBGPU==='1'?'WebGPU':'WebGL 2'))
    const fast=page.locator('#launch-pad button[data-gear="2"]')
    // Navegación 0.43 lleva los tres topes a la vista. La rama de mandos
    // también debe pasar el recorrido con su botón sobre la palanca.
    const limit=ui('launch-limit')
    if(await limit.count()){
      assert.equal(await fast.isVisible(),false)
      await touch(limit)
      await page.waitForFunction(()=>document.getElementById('launch-limit').getAttribute('aria-expanded')==='true')
    }
    await touch(fast)
    await page.waitForFunction(()=>document.querySelector('#launch-pad button[data-gear="2"]').getAttribute('aria-pressed')==='true')
    if(await limit.count())assert.equal(await limit.getAttribute('aria-expanded'),'false')
    assert.equal(await fast.getAttribute('aria-pressed'),'true')
    await page.keyboard.press('PageUp')
    assert.ok(+(await ui('launch-gas').inputValue())>0)
    await page.keyboard.down('ArrowRight')
    try{
      await page.waitForFunction(()=>Number(document.getElementById('launch-wheel').getAttribute('aria-valuenow'))>0)
    }finally{await page.keyboard.up('ArrowRight')}
    await page.keyboard.press('n')
    assert.equal(+(await ui('launch-gas').inputValue()),0)
    await snap('lancha')
    assert.ok(await page.locator('body.motor').count())
    console.log('Lancha · respeta barco, selector, volante, palanca y punto muerto')
  }
  assert.deepEqual(errors,[])
  console.log('Salida, pausa, cambio de cámara y continuación correctos.')
}catch(e){
  await page.screenshot({path:OUT+'/error.jpg',type:'jpeg'})
  throw e
}finally{await browser.close()}
