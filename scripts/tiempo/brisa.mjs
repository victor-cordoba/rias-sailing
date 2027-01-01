// Prueba de las brisas según la hora y del abrigo en paseos y regatas, en el juego.
// Uso, con `npm run dev` en marcha: node scripts/tiempo/brisa.mjs [carpeta de capturas]. `WEBGPU=1` lo pasa con WebGPU.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const dir=process.argv[2],gpu=!!process.env.WEBGPU
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:gpu?['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']
    :['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
async function visit(query){
  const page=await browser.newPage({viewport:gpu?{width:330,height:330}:{width:390,height:700},hasTouch:true,deviceScaleFactor:1})
  page.setDefaultTimeout(150000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text())})
  await page.route('**/tiempo-real.json*',route=>{
    const hour=Math.floor(Date.now()/3600000)*3600
    route.fulfill({json:{version:1,made:hour,source:'prueba',hours:[-1,0,1,2].map(i=>[hour+i*3600,9.3,20,'SUNNY',12,0,.9,16,13]),tide:[]}})
  })
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?'+query+(gpu?'':'&motor=webgl'))
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent)
  return {page,errors}
}
const set=(page,id,value)=>page.evaluate(([id,value])=>{
  const e=document.getElementById(id)
  e.value=value
  e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}))
},[id,value])
const report=page=>page.evaluate(()=>document.getElementById('wind-report').textContent)
const shot=(page,name)=>dir&&page.screenshot({path:dir+'/'+name+(gpu?'-webgpu':'')+'.png'})
const faster=async(page,n)=>{for(let i=0;i<n;i++)await page.evaluate(()=>document.getElementById('rate').click())}
async function free(){
  const {page,errors}=await visit('barco=j80')
  await set(page,'wind','4')
  await faster(page,2)
  await page.waitForFunction(()=>/Brisa de mar/.test(document.body.innerText))
  await shot(page,'brisa-de-mar')
  await page.waitForFunction(()=>{
    document.getElementById('wind').dispatchEvent(new Event('input'))
    return /Brisa de mar de ([5-9]|1\d) nudos del suroeste/.test(document.getElementById('wind-report').textContent)
  })
  console.log(await report(page))
  // Real weather rules: nothing is added to the forecast.
  await set(page,'real-weather','on')
  await page.waitForFunction(()=>/^Ahora en la ría/.test(document.querySelector('#real-now').textContent))
  await page.waitForTimeout(1500)
  await set(page,'sheet','20')
  assert.doesNotMatch(await report(page),/Brisa|Terral/)
  await set(page,'real-weather','off')
  await set(page,'light','night')
  await set(page,'wind','4')
  await page.waitForFunction(()=>{
    document.getElementById('wind').dispatchEvent(new Event('input'))
    return /Terral de \d nudos del nordeste/.test(document.getElementById('wind-report').textContent)
  })
  await set(page,'thermal','off')
  assert.doesNotMatch(await report(page),/Brisa|Terral/)
  assert.deepEqual(errors,[])
  await page.close()
}
async function race(){
  const {page,errors}=await visit('modo=regata')
  await page.waitForFunction(()=>/Salida|Boya A/.test(document.body.innerText)&&/0:0[2-9]|Boya A/.test(document.body.innerText))
  await shot(page,'regata')
  console.log(await report(page))
  assert.match(await report(page),/^Viento del 01\d/)
  assert.doesNotMatch(await report(page),/Brisa/)
  assert.deepEqual(errors,[])
  await page.close()
}
async function tour(){
  const {page,errors}=await visit('barco=j80')
  await page.evaluate(()=>document.getElementById('passage').click())
  await page.waitForFunction(()=>/Rande · 1\/4|Rande.*1\/4/.test(document.body.innerText))
  // The land takes wind off San Simón: the pilot is slower than in open water.
  // By software WebGPU is too slow to get that far.
  if(!gpu)await page.waitForFunction(()=>/Salida de Rande|2\/4/.test(document.body.innerText))
  await shot(page,'paseo')
  assert.equal(await page.evaluate(()=>document.getElementById('wind').value),'12')
  assert.deepEqual(errors,[])
  await page.close()
}
const parts={free,race,tour},only=process.env.SOLO
for(const [name,run] of Object.entries(parts))if(!only||only===name){await run();console.log(name,'bien con',gpu?'WebGPU':'WebGL')}
await browser.close()
