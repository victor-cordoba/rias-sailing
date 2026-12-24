// Capturas del banco de pruebas. Con `npm run dev` en marcha:
//   node scripts/modelos/prueba.mjs <página> <carpeta> [puerto]
// La página es prueba-farina (los coches de la playa), prueba-lancha (las
// patrulleras) o prueba-puerto (pesqueros y barcas de O Berbés, grúas del astillero y de Guixar).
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
    ['aduanas-proa',[700,0,{from:[-13,4.5,-20],to:[0,2.2,0],fov:38}]],
    ['aduanas-popa',[700,0,{from:[12,5,19],to:[0,2.2,0],fov:38}]],
    ['las-dos',[1300,1,{from:[-9,3,12],to:[0,1.2,0],fov:50}]],
    ['guardia',[1300,1,{from:[-10,4,-12],to:[0,1.6,0],fov:38}]],
    ['guardia-cerca',[1300,1,{from:[-5.5,2.6,7.5],to:[0,.9,0],fov:38}]],
    ['guardia-proa',[1300,1,{from:[6,2.4,-7],to:[0,.9,0],fov:38}]],
    ['popa',[700,0,{from:[-7,3,12],to:[0,1.6,0],fov:38}]]
  ],
  'prueba-puerto':[
    ['pesquero',['berbes',[-58,-150],[-34,4.5,-92],[-58,2.5,-61],38]],
    ['pesqueros',['berbes',[105,-150],[60,9,-110],[105,3,-61],40]],
    ['lonja',['berbes',[0,-260],[-20,14,-250],[20,6,-40],42]],
    ['barcas',['berbes',[-146,-150],[-128,7.5,-64],[-146,5,-48],40]],
    ['barca',['berbes',[28,-150],[36,6.6,-56],[28,5,-48],40]],
    ['astillero',['astillero',[-60,-150],[-60,34,-190],[-10,22,12],45]],
    ['grua-muelle',['astillero',[-166,-120],[-215,16,-75],[-166,22,6],45]],
    ['grua',['guixar',[-45,-150],[-120,38,-30],[-45,14,66],40]],
    ['gruas',['guixar',[40,-260],[40,60,-230],[40,10,70],40]]
  ]
}[pagina]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',
  args:process.env.WEBGPU==='1'?['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.log('ERROR',e.message))
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
page.on('console',m=>{if(m.type()!=='log'&&m.type()!=='debug')console.log(m.type(),m.text().slice(0,300),m.location().url)})
const lancha=pagina==='prueba-lancha',toma=lancha?'chase':'shot'
await page.goto('http://127.0.0.1:'+puerto+'/scripts/modelos/'+(lancha?'prueba-farina':pagina)+'.html'+(process.env.WEBGPU==='1'?'?webgpu':''))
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
