// Viaja entre zonas desde los tres sitios que lo ofrecen (menú del logo, Salida
// y carta), en pantalla de móvil, y comprueba sitio, barco y travesías guardadas.
//   node scripts/qa/zonas.mjs carpeta [ancho alto]     WEBGPU=1, SALIDA=web
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const out=process.argv[2]||'.',width=+process.argv[3]||390,height=+process.argv[4]||844,gpu=process.env.WEBGPU==='1'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:gpu?
  ['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
  ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-webgpu']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:+process.env.NITIDEZ||1}),errors=[]
page.setDefaultTimeout(180000)
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Invalid|validation/i.test(m.text()))errors.push(m.text().slice(0,300))})
// El dibujo por programa ocupa el hilo: se pulsa donde tocaría el dedo, tras
// comprobar que nada lo tapa.
async function tap(selector){
  const problem=await page.evaluate(s=>{
    const e=document.querySelector(s)
    if(!e)return 'no existe'
    e.scrollIntoView({block:'center'})
    const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(r.width<40||r.height<40)return 'mide '+r.width+' × '+r.height
    if(r.left<0||r.right>innerWidth+1)return 'se sale de la pantalla'
    const top=document.elementFromPoint(x,y)
    if(!e.contains(top))return 'tapado por '+(top?.id||top?.className)
    for(const type of ['pointerdown','pointerup'])top.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:x,clientY:y}))
    top.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:x,clientY:y}))
  },selector)
  assert.equal(problem,undefined,selector+' '+problem)
}
const shot=async name=>{await page.waitForTimeout(700);await page.screenshot({path:out+'/'+name+'.png'})}
const ready=()=>page.waitForFunction(()=>document.querySelector('#splash')?.hidden)
const kept=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const travel=async selector=>{await Promise.all([page.waitForEvent('load'),tap(selector)]);await ready()}
const state=()=>page.evaluate(()=>({zone:document.querySelector('#zone-name').textContent,
  place:document.querySelector('#place').selectedOptions[0].text,title:!!document.querySelector('#title'),
  goal:document.querySelector('#lesson').innerText,boat:document.querySelector('#boat').value}))
const fits=async()=>assert.ok(await page.evaluate(()=>document.querySelector('.zones-body').scrollWidth<=document.querySelector('.zones-body').clientWidth),'La lista se desborda a lo ancho')

await page.goto(process.env.SALIDA||'http://127.0.0.1:4173/')
await ready()
await tap('#title')
await page.locator('#title').waitFor({state:'detached'})
await page.evaluate(()=>{const b=document.querySelector('#boat');b.value='oceanis';b.dispatchEvent(new Event('change'))})
await page.waitForTimeout(1500)

// 1. Menú del logo: Galicia a la Costa Brava, con el mismo barco.
await tap('#skipper');await shot('1-menu')
await tap('#open-zones');await fits();await shot('2-zonas')
await tap('#maps [data-map=brava]');await fits();await shot('3-costa-brava')
await travel('#zones-one [data-place=Llafranc]')
await page.waitForFunction(()=>/Has llegado/.test(document.querySelector('#lesson').innerText))
await shot('4-llafranc')
let s=await state()
console.log(s)
assert.equal(s.zone,'Costa Brava');assert.equal(s.place,'Llafranc');assert.equal(s.boat,'oceanis');assert.equal(s.title,false)
assert.ok(await kept('ria-travesia'),'Se perdió la travesía de Galicia')

// 2. Carta: el botón y la lista de destinos; y de ahí a las Cíes.
await tap('#location');await shot('5-carta')
await page.evaluate(()=>{const r=document.querySelector('#chart-route');r.value='zona:eivissa';r.dispatchEvent(new Event('change'))})
assert.equal(await page.locator('#zones-title').textContent(),'Ibiza y Formentera')
await tap('#zones-close')
await tap('#chart-zones')
await tap('#zones-map [data-group=rias]');await fits()
assert.ok(await page.locator('#zones-resume').isVisible(),'No ofrece seguir la travesía de Galicia')
await shot('6-galicia')
await travel('#zones-one [data-place="Cíes · Rodas"]')
s=await state();console.log(s)
assert.equal(s.zone,'Rías de Galicia');assert.equal(s.place,'Cíes · Rodas')
await shot('7-rodas')

// 3. Salida: otro sitio de la misma zona no vuelve a abrir la página.
await page.evaluate(()=>{window.same=true})
await tap('#settings summary');await tap('#departure');await shot('8-salida')
await tap('#change-zone');await tap('#maps [data-map=rias]');await tap('#zones-one [data-place=Cangas]')
assert.equal(await page.evaluate(()=>window.same&&!document.querySelector('dialog[open]')),true)
assert.equal((await state()).place,'Cangas')

// 4. Seguir en la Costa Brava donde se dejó.
await tap('#skipper');await tap('#open-zones');await tap('#maps [data-map=brava]')
const before=await kept('ria-travesia-brava')
await travel('#zones-resume')
s=await state();console.log(s)
assert.equal(s.zone,'Costa Brava');assert.equal(s.title,false)
assert.match(s.goal,/Sigues donde lo dejaste/)
assert.ok(before?.pose)
await page.reload();await ready()
assert.equal((await state()).title,true,'La llegada solo vale una vez')
await browser.close()
assert.deepEqual(errors,[])
console.log('Zonas: bien',gpu?'WebGPU':'WebGL',width+' × '+height)
