import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']
})
const page=await browser.newPage({viewport:{width:1194,height:834},hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',line=>{if(line.type()==='error')errors.push(line.text())})
const ui=id=>page.locator('#'+id)
const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const snap=async key=>{
  await settle()
  await page.screenshot({path:'mar-flota-'+key+'.png',timeout:60000})
}
const gear=()=>page.locator('summary').tap()
async function choose(id){
  await gear()
  await ui('boat').selectOption(id)
  await page.waitForFunction(()=>!document.querySelector('#settings').open)
  await settle()
  assert.equal(await ui('boat').inputValue(),id)
}
async function align(){
  const positions=await page.evaluate(()=>['#skipper','#view','#pause','#settings summary'].map(q=>{
    const r=document.querySelector(q).getBoundingClientRect()
    return {centre:r.y+r.height/2,w:r.width,h:r.height}
  }))
  for(const {centre,w,h} of positions){
    assert.ok(Math.abs(centre-positions[0].centre)<1)
    assert.equal(w,44)
    assert.equal(h,44)
  }
}
const turn=()=>ui('wind-indicator').locator('svg').evaluate(n=>parseFloat(n.style.transform.split('(')[1]))
try{
  await page.goto('http://127.0.0.1:4173/?barco=oceanis&vista=barco')
  await page.waitForFunction(()=>document.querySelector('#splash').hidden)
  assert.equal(await ui('boat').inputValue(),'oceanis')
  await snap('crucero')
  await ui('scenic').tap()
  await align()
  assert.equal(await ui('helm-name').textContent(),'Rueda')
  const before=await turn(),hud=await ui('hud').textContent()
  await page.mouse.move(550,400)
  await page.mouse.down()
  await page.mouse.move(775,400,{steps:4})
  await page.mouse.up()
  await snap('giro')
  assert.ok(Math.abs(before-await turn())>50)
  assert.equal(await ui('hud').textContent(),hud)
  await gear()
  assert.equal(await ui('passage').isVisible(),false)
  await snap('ajustes')
  await ui('tours').tap()
  assert.equal(await ui('passage').isVisible(),true)
  await ui('tours').tap()
  await ui('helm-view').tap()
  await snap('rueda')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:1,x,y}]:[]})
  // The wheel hub is on the optical axis. Clockwise movement turns to starboard.
  await touch('touchStart',597,270)
  await touch('touchMove',745,417)
  await page.waitForFunction(()=>Number(document.querySelector('#tiller').value)>15)
  await snap('rueda-giro')
  await touch('touchEnd')
  await page.waitForFunction(()=>document.querySelector('#tiller').value==='0')
  const arc=await ui('arc').boundingBox()
  await touch('touchStart',arc.x+arc.width/2,arc.y+.14*arc.height)
  await touch('touchMove',arc.x+arc.width/2+arc.height*.36,arc.y+.5*arc.height)
  await page.waitForFunction(()=>Number(document.querySelector('#tiller').value)>20)
  await touch('touchEnd')
  await page.waitForFunction(()=>document.querySelector('#tiller').value==='0')
  await choose('ilca')
  assert.equal(await ui('helm-name').textContent(),'Caña')
  await snap('orza')
  await ui('view').tap()
  await snap('ilca-abordo')
  await ui('view').tap()
  await snap('ilca-exterior')
  await gear()
  await ui('boat-view').tap()
  await ui('scenic').tap()
  await snap('ligera')
  await ui('scenic').tap()
  for(const [width,height,id] of [[390,844,'oceanis'],[874,402,'ilca'],[1440,900,'j80']]){
    await page.setViewportSize({width,height})
    await choose(id)
    await align()
    await snap(id+'-'+width)
    assert.equal(await ui('pause').textContent(),'Seguir')
  }
  await choose('ilca')
  await ui('skipper').click()
  await ui('buoy').click()
  assert.equal(await ui('boat').inputValue(),'j80')
  await ui('skipper').click()
  await ui('ria').click()
  assert.equal(await ui('boat').inputValue(),'ilca')
  await snap('ligera-vigo')
  await ui('pause').click()
  assert.deepEqual(errors,[])
  console.log('Flota de Vigo · tres barcos, rueda táctil en 2D y 3D, giro en pausa, paseos y escuela OK')
}catch(error){
  console.error(errors)
  await snap('fallo')
  throw error
}finally{await browser.close()}
