// Inicio en dist: carga, rótulo, entrada con el dedo y con el teclado,
// partida guardada intacta y movimiento reducido. Uso: node scripts/title.mjs ancho alto
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const width=+process.argv[2]||390,height=+process.argv[3]||844,gpu=process.env.WEBGPU==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:gpu?
  ['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
  ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-webgpu']})
const errors=[]
async function open(options={},saved){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,...options}),page=await context.newPage()
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Invalid|validation/i.test(m.text()))errors.push(m.text())})
  if(saved)await page.addInitScript(v=>localStorage.setItem('ria-travesia',v),saved)
  await page.goto('http://127.0.0.1:4173/')
  await page.waitForFunction(()=>document.querySelector('#splash').hidden)
  await page.locator('#title[data-act=nombre] .zarpar').waitFor()
  return page
}
const stored=page=>page.evaluate(()=>localStorage.getItem('ria-travesia'))
const landed=page=>page.locator('#title').waitFor({state:'detached'})
try{
  const page=await open()
  if(gpu){
    assert.match(await page.locator('#device').textContent(),/WebGPU/)
    // La captura de página sale sin lienzo con estas opciones: mirar sus píxeles.
    const tones=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(async()=>{
      const shot=new Image(),small=document.createElement('canvas'),g=small.getContext('2d')
      shot.src=document.querySelector('body>canvas').toDataURL()
      await shot.decode()
      small.width=small.height=24
      g.drawImage(shot,0,0,24,24)
      const px=g.getImageData(0,0,24,24).data
      resolve(new Set(Array.from({length:576},(_,i)=>px[i*4]>>3)).size)
    })))
    assert.ok(tones>8,'Lienzo vacío: '+tones)
  }
  for(const id of ['instruments','location','arc','pause'])assert.equal(await page.locator('#'+id).isVisible(),false,id)
  for(const part of ['.alta .voz','.alta .nota','.baja .voz','.baja .nota','em','.zarpar']){
    const box=await page.locator('#title '+part).evaluate(async e=>{
      await Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime)).map(a=>a.finished))
      const {left,right,top,bottom}=e.getBoundingClientRect()
      return {left,right,top,bottom}
    })
    assert.ok(box.left>=-9&&box.right<=width+9&&box.top>=0&&box.bottom<=height,part+' '+JSON.stringify(box))
  }
  assert.equal(await stored(page),null,'El inicio no puede guardar partida')
  await page.screenshot({path:`mar-inicio-${width}x${height}${gpu?'-webgpu':''}.png`})
  await page.touchscreen.tap(width/2,height*.4)
  await landed(page)
  assert.match(await page.locator('#goal').textContent(),/Ante las Cíes/)
  assert.equal(await page.locator('#pause').textContent(),'Pausa')
  assert.equal(await page.locator('#light').inputValue(),'sunset')
  assert.equal(await page.locator('#instruments').isVisible(),true)
  await page.waitForFunction(()=>localStorage.getItem('ria-travesia'))
  if(!gpu){
    // Con partida guardada, vuelve al mismo sitio, barco y luz.
    const voyage=JSON.parse(await stored(page))
    Object.assign(voyage,{boat:'cat16',light:'noon',place:3})
    Object.assign(voyage.pose,{x:-14016,z:2368,time:50})
    await page.context().close()
    const back=await open({},JSON.stringify(voyage))
    assert.deepEqual(JSON.parse(await stored(back)).pose,voyage.pose,'El inicio ha tocado la partida')
    const tiller=await back.locator('#tiller').inputValue()
    await back.keyboard.press('ArrowLeft')
    await landed(back)
    assert.equal(await back.locator('#tiller').inputValue(),tiller,'La tecla que zarpa no mueve la caña')
    assert.equal(await back.locator('#boat').inputValue(),'cat16')
    assert.equal(await back.locator('#light').inputValue(),'noon')
    await back.context().close()
    const calm=await open({reducedMotion:'reduce'})
    await calm.locator('#title').tap()
    await landed(calm)
    assert.equal(await calm.locator('#instruments').isVisible(),true)
  }
  assert.deepEqual(errors,[])
  console.log('Inicio',width,height,gpu?'WebGPU':'WebGL','· rótulo, entrada y partida OK')
}finally{await browser.close()}
