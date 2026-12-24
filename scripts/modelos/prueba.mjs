// Capturas del banco de pruebas. Con `npm run dev` en marcha:
//   node scripts/modelos/prueba.mjs <página> <carpeta> [puerto]
// La página es el nombre de un prueba-*.html de esta carpeta, sin extensión.
import {writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [,,pagina='prueba-farina',carpeta='/tmp/prueba',puerto='5173']=process.argv
const tomas={
  'prueba-farina':[
    ['coches',[4,{from:[0,2.4,11],to:[0,1.1,0],fov:38}]],
    ['verde',[4,{from:[-8.5,1.7,5.5],to:[-4,1,0],fov:38}]],
    ['arena',[4,{from:[8.2,2.2,-5.5],to:[4,1,0],fov:38}]],
    ['entrega',[4]]
  ]
}[pagina]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.log('ERROR',e.message))
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
page.on('console',m=>{if(m.type()!=='log'&&m.type()!=='debug')console.log(m.type(),m.text().slice(0,300),m.location().url)})
await page.goto('http://127.0.0.1:'+puerto+'/scripts/modelos/'+pagina+'.html')
await page.waitForFunction('window.ready',null,{timeout:120000})
await mkdir(carpeta,{recursive:true})
// La ropa y los modelos llegan después del primer fotograma.
await page.evaluate(a=>shot(...a),tomas[0][1])
await page.waitForTimeout(Number(process.env.ESPERA||8000))
for(const [nombre,args] of tomas){
  const data=await page.evaluate(a=>shot(...a),args)
  await writeFile(carpeta+'/'+nombre+'.jpg',Buffer.from(data.split(',')[1],'base64'))
}
await browser.close()
