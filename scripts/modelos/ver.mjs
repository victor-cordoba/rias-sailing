// Capturas de un modelo suelto. Con `npm run dev` en marcha:
//   node scripts/modelos/ver.mjs </modelos/lancha.glb> <carpeta> [tomas.json]
// Cada toma: [nombre, dirección de la cámara, zoom, desplazamiento, ocultar].
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [,,modelo,carpeta='/tmp/ver',archivo]=process.argv
const tomas=archivo?JSON.parse(await readFile(archivo,'utf8')):[
  ['babor',[1,.25,0]],['estribor',[-1,.25,0]],['proa',[.6,.35,1]],['popa',[-.6,.35,-1]],['arriba',[.01,1,.3]]]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.log('ERROR',e.message))
await page.goto('http://127.0.0.1:'+(process.env.PUERTO||5173)+'/scripts/modelos/ver.html?m='+encodeURIComponent(modelo))
await page.waitForFunction('window.ready',null,{timeout:180000})
console.log('tamaño',await page.evaluate('window.size'))
await mkdir(carpeta,{recursive:true})
for(const [nombre,dir,zoom=1,at=[0,0,0],ocultar] of tomas){
  await page.evaluate(re=>window.hide(re??'^$'),ocultar)
  const data=await page.evaluate(a=>window.shot(...a),[dir,zoom,at])
  await writeFile(carpeta+'/'+nombre+'.jpg',Buffer.from(data.split(',')[1],'base64'))
}
await browser.close()
