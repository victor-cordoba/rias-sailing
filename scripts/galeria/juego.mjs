// Fotos de la galería que salen del juego entero, con sus pantallas:
// el inicio, el selector de tripulantes y Fariña Express.
//
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   node scripts/galeria/juego.mjs                          todo
//   node scripts/galeria/juego.mjs farina                   solo inicio, selector o farina
//
//   node scripts/galeria/juego.mjs farina-entrada          solo el plano sin el rótulo
//   node scripts/galeria/juego.mjs farina-carguero         solo la frase de Nico
// Variables: RIA_DEV_PORT (5191), SIZE (1600x900), OUT, CHROME_PATH.
// WebGL 2 por software: Fariña va a cámara lenta y sus esperas son largas.
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const here=new URL('../../docs/galeria/',import.meta.url)
const want=process.argv.slice(2).length?process.argv.slice(2):['inicio','selector','farina']
const [width,height]=(process.env.SIZE||'1600x900').split('x').map(Number)
const out=process.env.OUT?process.env.OUT.replace(/\/?$/,'/'):here.pathname
const base='http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']})
async function open(query=''){
  const page=await (await browser.newContext({viewport:{width,height},hasTouch:true})).newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror',e=>console.log('ERROR DE PÁGINA',e.message.slice(0,200)))
  await page.goto(base+query)
  await page.waitForFunction(()=>document.querySelector('#splash').hidden)
  const ui=id=>page.locator('#'+id)
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const snap=async(name,style)=>{
    await settle()
    await page.screenshot({path:out+name+'.jpg',type:'jpeg',quality:90,timeout:120000,style})
    console.log(name)
  }
  return {page,ui,snap}
}
const takes={
  async inicio(){
    const {page,snap}=await open()
    await page.locator('#title[data-act=nombre] .zarpar').waitFor()
    await page.waitForTimeout(6000)
    await snap('inicio')
    await page.context().close()
  },
  async selector(){
    const {page,ui,snap}=await open('?barco=j80')
    const ready=async()=>{await page.waitForFunction(()=>document.querySelector('#crew-wait').hidden);await page.waitForTimeout(5000)}
    await ui('pause').tap();await ui('skipper').tap();await ui('pick-crew').tap()
    await ui('crew-select').waitFor();await ready()
    for(const name of ['capitan','gabi','infiesta','patoso']){
      await snap('selector-'+name)
      await ui('crew-next').tap();await ready()
    }
    await page.context().close()
  },
  async 'farina-entrada'(){await takes.farina('entrada')},
  async 'farina-carguero'(){await takes.farina('carguero')},
  async farina(only){
    const cargoOnly=only==='carguero'
    const {page,ui,snap}=await open('?modo=farina')
    await ui('express-intro').waitFor({state:'visible'})
    if(!cargoOnly){
      // El juego abre el telón cuando la escena está lista. A los ocho
      // segundos aún podía estar azul. La toma conserva el plano 3D
      // completo sin las bandas ni los botones si ya entró el selector.
      await page.waitForFunction(()=>{
        const title=document.getElementById('express-intro')
        return title?title.classList.contains('go'):!!document.getElementById('express-start')
      })
      await snap('farina-entrada','#express>* { opacity:0!important }')
      if(only==='entrada')return page.context().close()
    }
    // La primera vez la entrada se reproduce entera y se quita sola.
    await ui('express-intro').tap({timeout:5000}).catch(()=>{})
    await ui('express-start').waitFor({state:'visible'})
    if(!cargoOnly){
      await page.waitForTimeout(6000)
      await snap('farina-patron')
    }
    await ui('express-start').tap()
    await ui('briefing').waitFor({state:'visible'})
    // El nombre se ve desde la primera letra. Esperar a que el bocadillo
    // se haya escrito entero, incluso con un renderizador por software.
    const line=page.locator('#briefing .speech.done[data-tone="nico"]:not([hidden])')
    await line.waitFor({state:'visible',timeout:300000})
    await snap('farina-carguero')
    if(!await line.isVisible())throw Error('La frase de Nico cambió durante la toma')
    if(cargoOnly)return page.context().close()
    if(await ui('skip-scene').isVisible())await ui('skip-scene').tap()
    await ui('turbo').waitFor({state:'visible'})
    await page.keyboard.down('Space')
    // Las marcas son kilómetros del marcador, para que cada versión repita el mismo sitio.
    for(const [name,km] of [['farina-salida',/· 1[234][0-9]{2} km/],['farina-carrera',/· 1[01][0-9]{2} km/]]){
      await page.waitForFunction(src=>new RegExp(src).test(document.getElementById('express-score').textContent),km.source,{timeout:600000})
      await snap(name)
    }
    await page.keyboard.up('Space')
    await page.context().close()
  }
}
for(const name of want){
  try{await takes[name]()}catch(e){process.exitCode=1;console.log(name,'FALLO',e.message.slice(0,300))}
}
await browser.close()
