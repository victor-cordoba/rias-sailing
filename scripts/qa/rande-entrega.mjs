// WebGPU de la entrega. Chromium con Vulkan por software puede perder la capa
// del mar en la captura de pantalla. Guardar el lienzo en el mismo fotograma.
// OUT=/tmp/mar node scripts/qa/rande-entrega.mjs [rande dique noche gaspar …]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {openingView} from '../../src/chart-sight.ts'
import {rendered} from './rande-imagen.mjs'

const {SIZE='844x390',OUT='tmp/mar-entrega',BASE='http://127.0.0.1:4173/',
  CHROME_PATH='/usr/bin/chromium'}=process.env
const [width,height]=SIZE.split('x').map(Number)
const stops=process.argv.slice(2)
if(!stops.length)stops.push('regata','vuelco','gaspar','noche','rande','lonja','dique','paseo-cangas',
  'san-simon','san-anton','lazareto','vigo','rodas','monteferro','baiona')
await mkdir(OUT,{recursive:true})
const browser=await chromium.launch({executablePath:CHROME_PATH,args:[
  '--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
  '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface','--disable-dev-shm-usage']})
const errors=[],shots=[]
const fail=e=>{errors.push(String(e).slice(0,500));console.error(errors.at(-1))}
async function visit(name){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(360000)
  const ui=id=>page.locator('#'+id)
  const target=name==='noche'?'rande':name
  const mode={regata:'regata',vuelco:'vuelco',gaspar:'farina'}[name]
  const url=new URL(mode?'?modo='+mode:'?vista='+target,BASE)
  const destination=openingView(target)
  assert.ok(mode||destination,'Vista desconocida '+name)
  console.log(name,url.search)
  page.on('pageerror',fail)
  page.on('console',m=>{
    const v=m.text()
    if(m.type()==='error'||/invalid shader|validation error|GL_INVALID|WebGPU is not available|Objeto sin pintar|GPUDevice.*lost/i.test(v))fail(v)
  })
  page.on('response',r=>{if(r.status()>=400)fail(r.status()+' '+new URL(r.url()).pathname)})
  // En el selector la animación puede durar varios fotogramas. Verificar
  // el destino del dedo, también si la zona segura desplaza los botones.
  async function tap(selector){
    await page.locator(selector).waitFor()
    const point=await page.waitForFunction(sel=>{
      const el=document.querySelector(sel)
      if(!el||el.disabled)return
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(el.contains(document.elementFromPoint(x,y)))return {x,y}
    },selector)
    const {x,y}=await point.jsonValue()
    await page.touchscreen.tap(x,y)
  }
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('#splash')?.hidden)
    const device=await ui('device').textContent()
    assert.match(device,/^WebGPU/)
    if(destination){
      await page.waitForFunction(m=>document.querySelector('#bearing')?.dataset.target===m&&
        /[1-9]\d* teselas/.test(document.querySelector('#perf')?.textContent),String(destination.mark))
      assert.equal(await ui('place').inputValue(),String(destination.place))
      assert.equal(await ui('pause').textContent(),'Seguir')
      assert.equal(await ui('scenic').getAttribute('aria-label'),'Mostrar mandos')
      if(name==='noche')await ui('light').selectOption('night',{force:true})
    }else if(name==='regata'){
      await page.waitForFunction(()=>document.querySelector('#regatta')?.getAttribute('aria-pressed')==='true')
      assert.equal(await ui('boat').inputValue(),'j80')
      assert.equal(await ui('wind').isDisabled(),true)
    }else if(name==='vuelco'){
      await page.waitForFunction(()=>document.querySelector('#rescue-action')?.dataset.stage==='swim')
      assert.equal(await ui('boat').inputValue(),'ilca')
      assert.equal(await ui('rescue-action').isVisible(),true)
    }else{
      await ui('express-start').waitFor()
      await tap('#garage-crew [data-pilot="gaspar"]')
      await page.waitForFunction(()=>document.querySelector('#garage-pilot h2')?.textContent==='Gaspar')
      assert.equal(await page.locator('#garage-crew [data-pilot=gaspar]').getAttribute('aria-pressed'),'true')
    }
    const summary=await page.evaluate(async frames=>{
      const get=id=>document.getElementById(id)
      for(let i=0;i<frames;i++)await new Promise(requestAnimationFrame)
      window.dispatchEvent(new Event('resize'))
      await new Promise(requestAnimationFrame)
      const canvas=document.querySelector('body>canvas')
      return {place:get('place').selectedOptions[0]?.textContent,light:get('light').value,
        goal:get('goal').textContent,boat:get('boat').value,pixels:[canvas.width,canvas.height],
        target:get('bearing').dataset.target,pilot:get('garage-pilot')?.firstElementChild?.textContent,
        frame:canvas.toDataURL('image/jpeg',.94)}
    },name==='gaspar'?22:4)
    if(name==='noche')assert.equal(summary.light,'night')
    const {frame,...values}=summary
    await rendered(page,join(OUT,name+'.jpg'),frame,true)
    shots.push({name,device,...values})
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
try{
  for(const name of stops)await visit(name)
  assert.deepEqual(errors,[])
  console.log('WebGPU',shots.length,'tomas correctas')
}finally{
  await writeFile(join(OUT,'entrega.json'),JSON.stringify({width,height,chromium:browser.version(),shots,errors},null,2)+'\n')
  await browser.close()
}
