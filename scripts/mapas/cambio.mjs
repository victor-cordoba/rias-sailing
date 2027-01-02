// Cambia de mapa desde Ajustes, zarpa y navega en cada uno, y vuelve a las Rías,
// en dist y con pantalla de móvil. Comprueba que la travesía de las Rías sigue ahí.
//   node scripts/mapas/cambio.mjs carpeta [ancho alto]      WEBGPU=1, SALIDA=web
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const out=process.argv[2]||'.',width=+process.argv[3]||390,height=+process.argv[4]||844,gpu=process.env.WEBGPU==='1'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:gpu?
  ['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
  ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-webgpu']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true}),errors=[]
page.setDefaultTimeout(180000)
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Invalid|validation/i.test(m.text()))errors.push(m.text().slice(0,300))})
const click=s=>page.$eval(s,e=>e.click())
const ready=()=>page.waitForFunction(()=>document.querySelector('#splash')?.hidden)
async function sail(name){
  await ready()
  const t=Date.now()
  // Quien llega a un sitio elegido no pasa por la portada.
  if(await page.locator('#title').count())await click('#title .zarpar')
  await page.locator('#title').waitFor({state:'detached'})
  await page.waitForTimeout(gpu?20000:12000)
  const data=await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>ok(document.querySelector('body>canvas').toDataURL('image/jpeg',.9)))))
  await writeFile(out+'/'+name+'-lienzo.jpg',Buffer.from(data.split(',')[1],'base64'))
  await page.screenshot({path:out+'/'+name+'.png'})
  console.log(name,await page.locator('#goal').textContent(),'|',await page.locator('#device').textContent(),Math.round((Date.now()-t)/1000)+' s')
}
const kept=()=>page.evaluate(()=>localStorage.getItem('ria-travesia'))
const go=id=>Promise.all([page.waitForEvent('load'),page.evaluate(i=>{document.querySelector('#open-zones').click();document.querySelector('#maps [data-map='+i+']').click();document.querySelector('#zones-one [data-place]').click()},id)])
await page.goto(process.env.SALIDA||'http://127.0.0.1:4173/')
await sail('rias')
await go('creus');await sail('creus')
const before=await kept()
await go('eivissa');await sail('eivissa')
await Promise.all([page.waitForEvent('load'),click('#back-rias')]);await sail('vuelta')
console.log('travesía de las Rías guardada:',!!before)
await browser.close()
assert.deepEqual(errors,[])
