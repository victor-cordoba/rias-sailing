// Vistas con cámara libre de un mapa, sin barco a la vista, para comparar con fotos reales.
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   MAPA=eivissa node scripts/mapas/vistas.mjs vistas.json carpeta [vista…]
// Cada vista: {ojo:[x,y,z], mira:[x,y,z], fov, luz}. SIZE=960x540, WEBGPU=1, ESPERA=ms, PINTADAS=n (un pueblo llega por cuadros: pide 20).
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [file,out,...names]=process.argv.slice(2)
const shots=JSON.parse(await readFile(file,'utf8')),want=names.length?names:Object.keys(shots)
const [width,height]=(process.env.SIZE||'960x540').split('x').map(Number),gpu=process.env.WEBGPU==='1'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:gpu?
  ['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
  ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(300000)
page.on('pageerror',e=>console.log('ERROR DE PÁGINA',e.message.slice(0,300)))
page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text()))console.log(m.type(),m.text().slice(0,300))})
await page.route('**/vistas?*',r=>r.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/vistas?mapa='+(process.env.MAPA||'eivissa'))
await page.evaluate(async quality=>{
  const [{makeScene},S]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts')])
  const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer),s=S.start(),w={...S.defaults(),wind:10}
  let depth=0,cam
  renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&scene===env.scene){
      c.up.set(0,1,0);c.position.set(...cam.ojo);c.lookAt(...cam.mira)
      c.fov=cam.fov??40;c.zoom=1;c.near=.5;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{
      depth--
      if(scene===env.scene&&c.isPerspectiveCamera){const i=renderer.info.render;window.peso=[i.triangles,i.drawCalls]}
    }
  }
  env.quality(quality)
  window.escena=env.scene
  window.cuenta=()=>{const [triangles,drawCalls]=window.peso;return Math.round(triangles/1000)+' mil triángulos, '+drawCalls+' dibujos'}
  let light
  window.pinta=f=>{
    if(light!==(f.luz||'noon'))env.change(light=f.luz||'noon')
    // El barco queda 60 m a la espalda del ojo: la costa carga alrededor de él.
    const a=Math.atan2(f.mira[0]-f.ojo[0],f.mira[2]-f.ojo[2]),b=f.barco??[f.ojo[0]-60*Math.sin(a),f.ojo[2]-60*Math.cos(a)]
    s.x=b[0];s.z=b[1];s.speed=0;cam=f
    env.ferry(s.time,true,1,true,w)
    env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,w)
  }
  window.dato=f=>{window.pinta(f);return document.querySelector('canvas').toDataURL('image/jpeg',.9)}
},+(process.env.CALIDAD||2))
const pause=+(process.env.ESPERA||0)
for(const name of want){
  const t=Date.now()
  // Tres pintadas espaciadas dejan llegar teselas, casas, árboles y rocas.
  for(let i=0;i<+(process.env.PINTADAS||4);i++){await page.evaluate(f=>window.pinta(f),shots[name]);await page.waitForLoadState('networkidle');await page.waitForTimeout(pause||900)}
  const data=await page.evaluate(f=>window.dato(f),shots[name])
  await writeFile(out+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  console.log(name,Math.round((Date.now()-t)/1000)+' s · '+await page.evaluate(()=>window.cuenta()))
}
await browser.close()
