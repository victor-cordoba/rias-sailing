// Cambiar de escenario desde los controles reales en una misma pestaña.
// BASE=http://127.0.0.1:4173/ WEBGPU=1 OUT=/tmp/travesia node scripts/qa/rande-mapas.mjs
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {photograph} from './rande-imagen.mjs'
import {worlds} from '../../src/world.ts'

const {CHROME_PATH='/usr/bin/chromium',WEBGPU='0',BASE='http://127.0.0.1:4173/',
  OUT='tmp/rande-mapas',SIZE='390x844'}=process.env
const [width,height]=SIZE.split('x').map(Number),gpu=WEBGPU==='1'
const engine=gpu?'WebGPU':'WebGL 2'
const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
if(gpu)args.push('--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface')
else args.push('--disable-webgpu')
await mkdir(OUT,{recursive:true})
const browser=await chromium.launch({executablePath:CHROME_PATH,args})
const errors=[],shots=[]
const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
page.setDefaultTimeout(300000)
const fail=error=>{errors.push(String(error).slice(0,360));console.error(errors.at(-1))}
page.on('pageerror',fail)
page.on('response',r=>{if(r.status()>=400)fail(r.status()+' '+new URL(r.url()).pathname)})
page.on('console',m=>{
  const text=m.text()
  // Three anuncia el respaldo cuando esta prueba desactiva WebGPU.
  // Comprobar además el motor efectivo al cargar cada puerto.
  if(!gpu&&text==='THREE.WebGPURenderer: WebGPU is not available, running under WebGL2 backend.')return
  if(m.type()==='error'||/invalid shader|validation error|GL_INVALID|Objeto sin pintar|WebGPU is not available/i.test(text))fail(text)
})
const tap=selector=>page.locator(selector).tap()
const stored=new Map()
const keyFor=world=>'ria-travesia'+(world==='rias'?'':'-'+world)
const maps=worlds.map(w=>w.id)
async function checkVoyages(){
  const snapshots=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),maps.map(keyFor))
  for(const [id,before] of stored)assert.equal(snapshots[maps.indexOf(id)],before,'Cambió la partida de '+id)
  const previous=shots.at(-1)?.world
  if(!previous)return
  const voyage=snapshots[maps.indexOf(previous)]
  assert.ok(JSON.parse(voyage)?.pose,'No se guardó la salida de '+previous)
  stored.set(previous,voyage)
}
async function play(world,name=world){
  await page.locator('#splash').waitFor({state:'hidden'})
  const chosen=await page.locator('#maps [aria-pressed=true]').getAttribute('data-map')
  assert.equal(chosen,world,'Se abrió otro mapa')
  // Tras el cambio ya se ha guardado la salida anterior y aún no
  // corre el reloj de la nueva. Comparar también las cartas intermedias.
  await checkVoyages()
  assert.deepEqual(await page.locator('#maps [data-map]').evaluateAll(cards=>cards.map(c=>c.dataset.map)),maps)
  // Quien llega a un sitio elegido no pasa por la portada.
  if(await page.locator('#title').count())await tap('#title')
  await page.locator('#title').waitFor({state:'detached'})
  const key=keyFor(world)
  await page.waitForFunction(k=>!!JSON.parse(localStorage.getItem(k))?.pose,key)
  const device=await page.locator('#device').textContent()
  assert.ok(device.startsWith(engine),'Motor inesperado '+device)
  await photograph(page,join(OUT,name+'.jpg'))
  const goal=await page.locator('#goal').textContent()
  const report={name,world,goal,device}
  shots.push(report)
  console.log(name,goal,device)
  assert.deepEqual(errors,[])
}
async function to(next){
  // openWorld navega a la misma URL. Esperar a la tarjeta del siguiente
  // mapa evita confundir un evento load de otra vista con la nueva partida.
  if(next==='rias'){
    await tap('#skipper')
    await tap('#back-rias')
  }
  else{
    await tap('#settings summary')
    await tap('#departure')
    await tap('#change-zone')
    await tap('#maps [data-map="'+next+'"]')
    await tap('#zones-one [data-place] >> nth=0')
  }
  await page.locator('#maps [data-map="'+next+'"][aria-pressed=true]').waitFor({state:'attached'})
}
try{
  await page.goto(BASE,{waitUntil:'domcontentloaded'})
  await play('rias')
  for(const world of [...maps.filter(id=>id!=='rias'),'rias']){
    await to(world)
    await play(world,world==='rias'?'vuelta':world)
  }
  assert.deepEqual(errors,[])
  assert.equal(stored.size,maps.length)
  console.log('Viajes independientes en los '+stored.size+' mapas. Vuelta a Galicia sin cambios en el guardado.')
}finally{
  await writeFile(join(OUT,'travesia.json'),JSON.stringify({width,height,engine,chromium:browser.version(),verified:[...stored.keys()],shots,errors},null,2)+'\n')
  await browser.close()
}
