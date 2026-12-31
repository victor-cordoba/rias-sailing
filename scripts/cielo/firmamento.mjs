// Recorre la pantalla del firmamento en un móvil y comprueba que responde.
//   node scripts/cielo/firmamento.mjs carpeta     (con el juego en desarrollo)
// WEBGPU=1 dibuja con WebGPU por software. ANCHO y ALTO cambian la pantalla.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=process.argv[2]??'firmamento-capturas',gpu=process.env.WEBGPU==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:+(process.env.ANCHO??390),height:+(process.env.ALTO??844)},hasTouch:true,isMobile:true,
  deviceScaleFactor:+(process.env.ESCALA??1)})
page.setDefaultTimeout(45000)
const faults=[]
page.on('pageerror',e=>faults.push(String(e)))
page.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))faults.push(m.text().slice(0,400))})
await mkdir(out,{recursive:true})
const shot=async name=>{
  await page.waitForTimeout(1500)
  if(gpu){
    // Con WebGPU por software la captura de página no trae el lienzo.
    const url=await page.evaluate(()=>new Promise(r=>{
      dispatchEvent(new Event('resize'))
      requestAnimationFrame(()=>requestAnimationFrame(()=>r(document.querySelector('body>canvas').toDataURL('image/jpeg',.88))))
    }))
    await writeFile(out+'/'+name+'-lienzo.jpg',Buffer.from(url.split(',')[1],'base64'))
  }
  await page.screenshot({path:out+'/'+name+'.jpg',quality:88,type:'jpeg'})
}
const card=()=>page.$eval('#sky-card h3',e=>e.textContent)
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80'+(gpu?'':'&motor=webgl'))
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.tap('#skipper')
  await shot('menu')
  await page.tap('#open-skies')
  await page.tap('#open-sky')
  await page.waitForSelector('#sky-stage:not([hidden])')
  await page.fill('#sky-date','2026-12-31')
  await page.dispatchEvent('#sky-date','change')
  await shot('norte')
  // A las once de la noche ya ha salido Sirio.
  await page.$eval('#sky-time',e=>{e.value='240';e.dispatchEvent(new Event('input',{bubbles:true}))})
  await page.tap('[data-find=polar]')
  await shot('polar')
  assert.equal(await card(),'Polar')
  await page.tap('.sky-close')
  await page.tap('[data-find=ori]')
  await shot('orion')
  assert.equal(await card(),'Orión')
  await page.tap('.sky-close')
  await page.tap('[data-find=sirio]')
  await shot('sirio')
  await page.tap('.sky-close')
  // Un toque en el cielo, no en la lista: Sirio queda a media altura de lo libre.
  await page.touchscreen.tap(page.viewportSize().width/2,190)
  if(!process.env.ANCHO)assert.equal(await card(),'Sirio')
  await page.tap('#sky-leave')
  await page.waitForSelector('#sky-stage',{state:'hidden'})
  await shot('vuelta')
  console.log('motor:',await page.$eval('#perf',e=>e.textContent),'fallos:',faults.length)
  for(const f of new Set(faults))console.log(' ',f)
}catch(e){console.log(String(e).slice(0,600),faults);await page.screenshot({path:out+'/fallo.jpg',type:'jpeg'})}
finally{await browser.close()}
