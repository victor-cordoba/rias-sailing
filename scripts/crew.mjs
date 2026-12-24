// Selector de tripulantes sobre dist: abrir, saludar, elegir y volver al barco.
// Uso, con `npm run preview` en marcha: node scripts/crew.mjs [ancho alto]
// WEBGPU=1 lo repite con WebGPU por software, lo más parecido a Safari que hay aquí.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const [width=1194,height=834]=process.argv.slice(2).map(Number)
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  ignoreDefaultArgs:process.env.WEBGPU?['--headless']:[],
  args:process.env.WEBGPU?['--headless=new','--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']
})
const page=await browser.newPage({viewport:{width,height},hasTouch:true})
page.setDefaultTimeout(90000)
const errors=[],ui=id=>page.locator('#'+id)
// The list folds by itself after a few seconds, too soon for a slow renderer.
const camera=id=>ui(id).evaluate(n=>n.click())
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|destroyed|Invalid|validation/i.test(m.text()))errors.push(m.text())})
const snap=key=>page.screenshot({path:`mar-tripulacion-${width}-${key}.jpg`,type:'jpeg',quality:86,timeout:90000})
// Un gesto rápido sobre la persona pasa a la siguiente.
const flick=way=>page.evaluate(way=>{
  const gui=document.querySelector('#crew-select'),x=innerWidth*.25
  for(const [type,dx] of [['pointerdown',0],['pointermove',60*way],['pointerup',90*way]])
    gui.dispatchEvent(new PointerEvent(type,{pointerId:7,clientX:x+dx,clientY:innerHeight*.35,bubbles:true}))
},way)
const ready=()=>page.waitForFunction(()=>document.querySelector('#crew-wait').hidden)
await page.goto('http://127.0.0.1:4173/?barco=j80')
await page.waitForFunction(()=>document.querySelector('#splash').hidden)
await ui('pause').tap()
await ui('skipper').tap()
await snap('menu')
await ui('pick-crew').tap()
await ui('crew-select').waitFor()
await ready()
assert.equal(await page.locator('#crew-title h2').textContent(),'O Capitán do Carallo')
// Every control inside the screen, and none on top of another.
const boxes=await page.evaluate(()=>['#crew-back','#crew-hello','#crew-prev','#crew-next','#crew-go',...Array.from(document.querySelectorAll('#crew-cards button'),b=>`[data-id=${b.dataset.id}]`)].map(q=>{
  const {left,top,right,bottom}=document.querySelector(q).getBoundingClientRect()
  return {q,left,top,right,bottom}
}))
for(const a of boxes){
  assert(a.left>=0&&a.top>=0&&a.right<=width+.5&&a.bottom<=height+.5,a.q+' fuera de pantalla')
  assert(a.bottom-a.top>=44,a.q+' demasiado bajo para el dedo')
  for(const b of boxes)if(a!==b)assert(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5,a.q+' pisa '+b.q)
}
await page.locator('[data-id=gaspar]').tap()
assert.equal(await page.locator('#crew-title h2').textContent(),'Gaspar')
await page.waitForTimeout(2600);await snap('gaspar')
await ui('crew-next').tap()
assert.equal(await page.locator('#crew-title h2').textContent(),'O Capitán do Carallo')
for(const name of ['Gabi','Infiesta'])await (async()=>{
  await flick(-1)
  assert.equal(await page.locator('#crew-title h2').textContent(),name)
  await ready()
})()
await snap('infiesta')
await ui('crew-go').tap()
await page.waitForFunction(()=>!document.querySelector('#crew-select'))
assert.equal(await page.evaluate(()=>localStorage.getItem('ria-tripulante')),'infiesta')
assert.equal(await ui('crew').inputValue(),'infiesta')
assert.equal(await ui('pause').textContent(),'Seguir')
await page.waitForTimeout(1500)
await snap('a-bordo')
// A second visit, and back without choosing. The first sailor must still
// be whole after the pontoon has been cleared away twice.
await page.locator('#settings summary').tap()
await ui('meet-crew').scrollIntoViewIfNeeded()
await snap('ajustes')
await ui('meet-crew').tap()
await ui('crew-select').waitFor()
await ready()
await page.keyboard.press('ArrowLeft')
await page.keyboard.press('Escape')
await page.waitForFunction(()=>!document.querySelector('#crew-select'))
assert.equal(await ui('crew').inputValue(),'infiesta')
await page.locator('#settings summary').tap()
await ui('craft').tap()
await ui('crew').selectOption('nemo')
await ui('dismiss').tap()
await ui('view').tap()
await camera('person-view')
await page.waitForTimeout(1500)
await snap('nemo-despues')
assert.deepEqual(errors,[])
console.log('Selector de tripulantes · '+width+' × '+height+' OK')
await browser.close()
