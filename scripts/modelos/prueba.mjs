// Capturas del banco de pruebas. Con `npm run dev` en marcha:
//   node scripts/modelos/prueba.mjs <página> <carpeta> [puerto]
// La página es prueba-farina (los coches de la playa) o prueba-lancha (las patrulleras).
import {writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [,,pagina='prueba-farina',carpeta='/tmp/prueba',puerto='5173']=process.argv
const tomas={
  'prueba-farina':[
    ['coches',[4,{from:[0,2.4,11],to:[0,1.1,0],fov:38}]],
    ['verde',[4,{from:[-8.5,1.7,5.5],to:[-4,1,0],fov:38}]],
    ['arena',[4,{from:[8.2,2.2,-5.5],to:[4,1,0],fov:38}]],
    ['entrega',[4]]
  ],
  'prueba-lancha':[
    ['aduanas',[700,0,{from:[9,3.5,-13],to:[0,1.6,0],fov:38}]],
    ['guardia',[1300,1,{from:[-10,4,-12],to:[0,1.6,0],fov:38}]],
    ['popa',[700,0,{from:[-7,3,12],to:[0,1.6,0],fov:38}]]
  ]
}[pagina]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.log('ERROR',e.message))
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
page.on('console',m=>{if(m.type()!=='log'&&m.type()!=='debug')console.log(m.type(),m.text().slice(0,300),m.location().url)})
const lancha=pagina==='prueba-lancha',toma=lancha?'chase':'shot'
await page.goto('http://127.0.0.1:'+puerto+'/scripts/modelos/prueba-farina.html')
await page.waitForFunction('window.ready',null,{timeout:120000})
await mkdir(carpeta,{recursive:true})
// La ropa y los modelos llegan después del primer fotograma.
await page.evaluate(([f,a])=>window[f](...a),[toma,tomas[0][1]])
await page.waitForTimeout(Number(process.env.ESPERA||8000))
for(const [nombre,args] of tomas){
  const data=await page.evaluate(([f,a])=>window[f](...a),[toma,args])
  await writeFile(carpeta+'/'+nombre+'.jpg',Buffer.from(data.split(',')[1],'base64'))
}
await browser.close()
