// La noche con «Tiempo real de la ría» y la ficha que la nombra en Ajustes, con
// un parte de mentira y el reloj de la página parado en el momento que se pida.
//   node scripts/cielo/tiempo-real.mjs carpeta 2026-12-31T22:30Z ["Noche sin luna"]
// Con el juego en desarrollo. WEBGPU=1 dibuja con WebGPU por software.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [out='cielo-real',when='2026-12-31T22:30Z',name]=process.argv.slice(2),gpu=process.env.WEBGPU==='1',at=Date.parse(when)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:+(process.env.ANCHO??390),height:+(process.env.ALTO??844)},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.ESCALA??1)})
page.setDefaultTimeout(180000)
const faults=[]
page.on('pageerror',e=>faults.push(String(e)))
page.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))faults.push(m.text().slice(0,400))})
const hour=Math.floor(at/3600000)*3600
const report={version:1,made:hour,source:'MeteoGalicia · MeteoSIX',hours:[-1,0,1,2].map(i=>[hour+i*3600,16,200,'SUNNY',12,0,.6,16,13]),
  tide:[-2,-1,0,1,2,3,4].map(i=>[hour+i*1800,2+i*.05])}
await page.route('**/tiempo-real.json*',r=>r.fulfill({json:report}))
await page.clock.setFixedTime(at)
await mkdir(out,{recursive:true})
const stem=out+'/'+when.replace(/\D/g,'').slice(0,12)
const shot=async tag=>{
  await page.waitForTimeout(gpu?6000:2500)
  if(gpu){
    const url=await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(document.querySelector('body>canvas').toDataURL('image/jpeg',.88))))))
    await writeFile(stem+tag+'-lienzo.jpg',Buffer.from(url.split(',')[1],'base64'))
  }
  // La captura de página no trae el lienzo de WebGPU y tarda minutos.
  if(!gpu)await page.screenshot({path:stem+tag+'.jpg',type:'jpeg',quality:88})
}
// Sin esperar a que la página esté quieta: con WebGPU por software un fotograma tarda segundos.
const press=what=>page.locator(what).evaluate(e=>e.click())
const mark=t=>console.log(new Date().toISOString().slice(11,19),t)
const chip=()=>page.$eval('.choice[data-for=light] [data-value=night]',b=>b.textContent.trim())
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80'+(gpu?'':'&motor=webgl'))
  await page.waitForSelector('#splash',{state:'hidden'})
  mark('dentro')
  await press('summary')
  await press('#weather')
  mark('Ajustes abiertos')
  assert.equal(await chip(),'Luna llena')
  await press('.toggle[data-for=real-weather]')
  await page.waitForFunction(()=>document.querySelector('#light').value==='night')
  await page.waitForTimeout(600)
  const said=await chip()
  console.log(when,'· la ficha dice',said)
  await page.locator('.choice[data-for=light]').evaluate(e=>e.scrollIntoView({block:'center'}))
  await shot('-ajustes')
  if(name)assert.equal(said,name)
  await press('summary')
  await shot('-noche')
  await press('summary')
  await press('.toggle[data-for=real-weather]')
  await page.waitForTimeout(600)
  if(name)assert.equal(await chip(),'Luna llena')
  assert.deepEqual(faults,[])
  console.log('Noche real: bien con',gpu?'WebGPU':'WebGL')
}finally{await browser.close()}
