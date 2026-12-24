// Dos a bordo: en el Cat 16 el selector deja elegir también al segundo.
// Uso, con `npm run preview` en marcha: node scripts/crew-pair.mjs [ancho alto escala]
// RIA_PORT=5191 para el servidor de desarrollo. WEBGPU=1, con WebGPU por software.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const [width=390,height=844,scale=2]=process.argv.slice(2).map(Number)
const gpu=process.env.WEBGPU
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',ignoreDefaultArgs:gpu?['--headless']:[],
  args:gpu?['--headless=new','--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:scale})
page.setDefaultTimeout(120000)
const errors=[],ui=id=>page.locator('#'+id)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|destroyed|Invalid|validation/i.test(m.text()))errors.push(m.text())})
const snap=key=>page.screenshot({path:`mar-pareja-${width}-${key}.jpg`,type:'jpeg',quality:88,timeout:120000})
const name=()=>page.locator('#crew-title h2').textContent()
const ready=()=>page.waitForFunction(()=>document.querySelector('#crew-wait').hidden)
const line=()=>page.locator('#crew-title p').textContent()
// The sailor is drawn: the middle of the window is a picture, not one flat colour.
const drawn=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{
  const from=Array.from(document.querySelectorAll('canvas')).find(c=>c.clientWidth>=innerWidth-1&&c.clientHeight>=innerHeight-1)
  const copy=document.createElement('canvas'),pen=copy.getContext('2d')
  copy.width=copy.height=24
  pen.drawImage(from,0,0,24,24)
  const seen=new Set(),dots=pen.getImageData(0,0,24,14).data
  for(let i=0;i<dots.length;i+=4)seen.add(dots[i]>>4<<8|dots[i+1]>>4<<4|dots[i+2]>>4)
  done(seen.size)
})))
const open=async()=>{await ui('pause').tap();await ui('skipper').tap();await ui('pick-crew').tap();await ui('crew-select').waitFor();await ready()}
// J/80: one aboard, no switch.
await page.goto('http://127.0.0.1:'+(process.env.RIA_PORT||4173)+'/?barco=j80')
await page.waitForFunction(()=>document.querySelector('#splash').hidden)
await open()
assert(await ui('crew-role').isHidden(),'el J/80 no ofrece segundo')
await ui('crew-back').tap()
// Cat 16
await page.goto('http://127.0.0.1:'+(process.env.RIA_PORT||4173)+'/?barco=cat16')
await page.waitForFunction(()=>document.querySelector('#splash').hidden)
await open()
assert(await ui('crew-role').isVisible())
assert.equal(await name(),'O Capitán do Carallo')
const boxes=await page.evaluate(()=>['#crew-back','#crew-hello','#crew-prev','#crew-next','#crew-go','#crew-role button:first-child','#crew-role button:last-child',...Array.from(document.querySelectorAll('#crew-cards button'),b=>`[data-id=${b.dataset.id}]`)].map(q=>{
  const {left,top,right,bottom}=document.querySelector(q).getBoundingClientRect();return {q,left,top,right,bottom}}))
for(const a of boxes){
  assert(a.left>=0&&a.top>=0&&a.right<=width+.5&&a.bottom<=height+.5,a.q+' fuera de pantalla')
  assert(a.bottom-a.top>=44,a.q+' demasiado bajo para el dedo '+(a.bottom-a.top))
  for(const b of boxes)if(a!==b)assert(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5,a.q+' pisa '+b.q)
}
await page.locator('[data-id=gabi]').tap()
await page.waitForTimeout(2500);await snap('timon')
assert(await drawn()>12,'la figura no se dibuja al timón')
const said=await line()
await page.locator('#crew-role button').last().tap()
assert.equal(await name(),'O Capitán do Carallo','sin elegir, el segundo de siempre')
assert(await page.locator('[data-id=gabi]').isDisabled())
await ui('crew-next').tap();assert.equal(await name(),'Infiesta','salta a quien lleva el timón')
await ui('crew-prev').tap();assert.equal(await name(),'O Capitán do Carallo')
await page.locator('[data-id=patoso]').tap();await ready()
await page.waitForTimeout(2500);await snap('segundo')
assert(await drawn()>12,'la figura no se dibuja de segundo')
assert.equal(await name(),'Grumete Patoso')
assert.notEqual(await line(),said,'la frase cambia con el puesto')
assert(await ui('crew-still').isHidden(),'con la figura no hace falta el retrato')
await ui('crew-go').tap()
await page.waitForFunction(()=>!document.querySelector('#crew-select'))
assert.equal(await ui('crew').inputValue(),'gabi')
assert.equal(await page.evaluate(()=>localStorage.getItem('ria-segundo')),'patoso')
// Remembered after a reload; choosing the second for the helm swaps them.
await page.reload()
await page.waitForFunction(()=>document.querySelector('#splash').hidden)
await open()
await page.locator('#crew-role button').last().tap()
assert.equal(await name(),'Grumete Patoso','se recuerda')
await page.locator('#crew-role button').first().tap()
await page.locator('[data-id=patoso]').tap()
await page.locator('#crew-role button').last().tap()
assert.equal(await name(),'Gabi','cambian de puesto')
await ui('crew-back').tap()
await page.waitForFunction(()=>!document.querySelector('#crew-select'))
assert.equal(await page.evaluate(()=>localStorage.getItem('ria-segundo')),'patoso','volver no cambia nada')
assert.deepEqual(errors,[])
// Without graphics the window is never empty: portrait and name stand in.
if(!gpu){
  await open()
  await page.evaluate(()=>{
    for(const c of document.querySelectorAll('canvas')){
      let gl
      try{gl=c.getContext('webgl2')}catch{}
      if(gl)return gl.getExtension('WEBGL_lose_context').loseContext()
    }
  })
  await ui('crew-still').waitFor()
  await page.locator('#crew-role button').last().tap()
  await page.locator('[data-id=infiesta]').tap()
  assert.equal(await page.locator('#crew-still strong').textContent(),'Infiesta')
  assert(await page.locator('#crew-still strong').isVisible())
  assert((await page.locator('#crew-still img').getAttribute('src')).includes('infiesta-cara'))
  await snap('sin-graficos')
}
console.log('bien',width,height,gpu?'webgpu':'webgl')
await browser.close()
