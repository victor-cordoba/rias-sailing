// Prueba de «Tiempo real de la ría» en el juego, con un parte de mentira para
// no gastar peticiones: lo enciende en Ajustes, comprueba que viento y marea
// pasan a los mandos y que quedan fijos, y que sin parte la opción se apaga sola.
// Uso, con `npm run dev` en marcha: node scripts/tiempo/real.mjs [carpeta de capturas]. `WEBGPU=1` lo pasa con WebGPU.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const dir=process.argv[2]
const gpu=!!process.env.WEBGPU
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:gpu?['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']
    :['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const hour=Math.floor(Date.now()/3600000)*3600
const report={version:1,made:hour,source:'MeteoGalicia · MeteoSIX',
  hours:[-1,0,1,2].map(i=>[hour+i*3600,29.6,243,'PARTLY_CLOUDY',12,0,.9,16,13]),
  tide:[-2,-1,0,1,2,3,4].map(i=>[hour+i*1800,3.7+i*.05])}
async function visit(answer){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:dir?2:1})
  page.setDefaultTimeout(180000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text())})
  await page.route('**/tiempo-real.json*',route=>answer?route.fulfill({json:answer}):route.fulfill({status:404,body:''}))
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80'+(gpu?'':'&motor=webgl'))
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('Vigo'))
  await page.locator('summary').click()
  await page.locator('#weather').click()
  await page.locator('.toggle[data-for=real-weather]').click()
  return {page,errors}
}
const value=(page,id)=>page.evaluate(id=>document.getElementById(id).value,id)
const fixed=(page,id)=>page.evaluate(id=>document.getElementById(id).disabled,id)
{
  const {page,errors}=await visit(report)
  await page.waitForFunction(()=>/^Ahora en la ría/.test(document.querySelector('#real-now').textContent))
  assert.match(await page.locator('#real-now').textContent(),/Ahora en la ría: viento del oestesuroeste, 16 nudos · Poco nuboso · 12 °C · agua a 13 °C · olas de 0,9 m · marea subiendo/)
  assert.deepEqual([await value(page,'wind'),await value(page,'wind-from'),await value(page,'tide')],['16','245','1.2'])
  for(const id of ['wind','wind-from','light','tide'])assert.equal(await fixed(page,id),true,id)
  assert.equal(await page.locator('.toggle[data-for=real-weather]').getAttribute('aria-checked'),'true')
  await page.waitForTimeout(gpu?6000:3000)
  if(dir)await page.screenshot({path:dir+'/tiempo-real-'+(gpu?'webgpu':'webgl')+'.png'})
  // Al apagarlo, los mandos vuelven a ser del jugador y conservan lo último.
  await page.locator('.toggle[data-for=real-weather]').click()
  for(const id of ['wind','wind-from','light','tide'])assert.equal(await fixed(page,id),false,id)
  assert.equal(await value(page,'wind'),'16')
  assert.equal(await page.locator('#real-now').isHidden(),true)
  assert.deepEqual(errors,[])
  await page.close()
}
{
  const {page,errors}=await visit()
  await page.waitForFunction(()=>/no se puede leer/.test(document.querySelector('#real-now').textContent))
  assert.equal(await value(page,'real-weather'),'off')
  assert.equal(await value(page,'wind'),'12')
  assert.equal(await fixed(page,'wind'),false)
  assert.deepEqual(errors,[])
  await page.close()
}
await browser.close()
console.log('Tiempo real: bien con '+(gpu?'WebGPU':'WebGL'))
