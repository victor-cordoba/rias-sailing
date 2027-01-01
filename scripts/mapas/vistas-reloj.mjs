// Vistas de un mapa de fuera de Galicia con cámara fija, para compararlas con una foto real.
//   npx vite --host 127.0.0.1 --port 5173      (en otra terminal)
//   node scripts/mapas/vistas-reloj.mjs eivissa vistas.json carpeta [nombre...]
// Cada vista: {"ojo":[x,y,z],"mira":[x,y,z],"fov":40,"luz":"noon","noche":false}, en metros del juego.
// Variables: SIZE (960x540), CALIDAD (1.5), ESPERA en segundos la primera vista (20), WEBGPU=1, CHROME_PATH.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [map,list,dir,...names]=process.argv.slice(2),gpu=process.env.WEBGPU==='1'
const views=JSON.parse(await readFile(list,'utf8')),[width,height]=(process.env.SIZE||'960x540').split('x').map(Number)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',args:gpu?
  ['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
  ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(300000)
page.on('pageerror',e=>console.log('ERROR DE PÁGINA',e.message.slice(0,300)))
page.on('console',m=>{if(m.type()==='error'||/WGSL|shader/i.test(m.text()))console.log('CONSOLA',m.text().slice(0,300))})
await page.route('**/vistas?*',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/vistas?mapa='+map)
await page.evaluate(async quality=>{
  const [{makeScene},S]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts')])
  const env=await makeScene(),render=env.renderer.render.bind(env.renderer)
  let depth=0,cam
  env.renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&scene===env.scene){
      c.up.set(0,1,0);c.position.set(...cam.ojo);c.lookAt(...cam.mira)
      c.fov=cam.fov||40;c.zoom=1;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{depth--}
  }
  window.env=env
  env.quality(quality)
  window.vista=async(v,seconds)=>{
    cam=v
    const s=S.start(),w={...S.defaults(),wind:v.viento??9,from:160}
    // El barco queda a la espalda de la cámara.
    const a=Math.atan2(v.mira[0]-v.ojo[0],v.mira[2]-v.ojo[2])
    Object.assign(s,{x:v.ojo[0]-40*Math.sin(a),z:v.ojo[2]-40*Math.cos(a),speed:0,time:v.reloj??40,heading:0})
    env.change(v.luz||'noon')
    const draw=()=>{env.ferry(s.time,true,1,true,w);env.draw(s,0,false,false,S.loadRatio(s,w),false,true,true,false,undefined,false,undefined,'capitan',false,w)}
    const end=Date.now()+seconds*1000
    do{draw();await new Promise(r=>setTimeout(r,250))}while(Date.now()<end)
    draw()
    return document.querySelector('canvas').toDataURL('image/jpeg',.92)
  }
},+(process.env.CALIDAD||1.5))
let first=true
for(const n of names.length?names:Object.keys(views)){
  const t=Date.now(),data=await page.evaluate(([v,s])=>window.vista(v,s),[views[n],first?+(process.env.ESPERA||20):views[n].espera??7])
  await writeFile(dir+'/'+n+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  console.log(n,Math.round((Date.now()-t)/1000)+' s')
  first=false
}
await browser.close()
