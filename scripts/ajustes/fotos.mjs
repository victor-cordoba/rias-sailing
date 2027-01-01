// Fotos de Ajustes y Paseos, hechas en el propio juego: una por salida y una por barco.
// Uso, con `npm run preview` en marcha: node --experimental-strip-types scripts/ajustes/fotos.mjs carpeta [barcos | desde hasta]
// Otro mapa: MAPA=creus (o eivissa), y LUZ=noon para elegir la hora.
// ESPERA=25000 da tiempo a que carguen las casas de Cadaqués.
// Después, scripts/ajustes/fotos.py las recorta y las guarda en public/ajustes.
import {chromium} from 'playwright-core'
import {slug} from '../../src/places.ts'
const [dir,from='0',to='99']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:640,height:440}})
page.setDefaultTimeout(120000)
const press=id=>page.evaluate(id=>document.getElementById(id).click(),id)
async function open(query){
  await page.goto((process.env.WEB||'http://127.0.0.1:4173/')+'?'+query+(process.env.MAPA?'&mapa='+process.env.MAPA:''))
  await page.waitForFunction(()=>document.querySelector('#splash').hidden)
  await page.addStyleTag({content:'body>:not(canvas){visibility:hidden!important}body *{visibility:inherit}'})
}
const set=(id,value)=>page.evaluate(([id,value])=>{
  const list=document.getElementById(id)
  list.value=value
  list.dispatchEvent(new Event('change'))
},[id,value])
async function shoot(name){
  await page.waitForTimeout(1500)
  if(await page.evaluate(()=>document.querySelector('#pause').textContent)==='Pausa')await press('pause')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(+(process.env.ESPERA||3500))
  await page.screenshot({path:dir+'/'+name+'.png',timeout:120000})
  console.log(name)
}
if(from==='barcos'){
  for(const id of ['j80','oceanis','cat16','ilca']){
    await open('barco='+id)
    await set('place','5')
    await press('boat-view')
    await shoot(id)
  }
}else{
  await open('barco=j80')
  if(process.env.LUZ)await set('light',process.env.LUZ)
  const count=await page.evaluate(()=>document.querySelector('#place').options.length)
  for(let i=+from;i<=Math.min(+to,count-1);i++){
    await set('place',String(i))
    await shoot(slug(await page.evaluate(()=>document.querySelector('#place').selectedOptions[0].text)))
  }
}
await browser.close()
