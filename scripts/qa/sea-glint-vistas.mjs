// El mismo recorte de San Simón, a la hora del EXIF (CEST supuesto) y a
// distintas horas del juego. No se reemplaza el material, el cielo ni el mar.
// OUT=tmp/agua node scripts/qa/sea-glint-vistas.mjs julio noon afternoon
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {localServer} from './rande-video-server.mjs'

const {OUT='tmp/agua',CHROME_PATH='/usr/bin/chromium',CALIDAD='2',WEBGPU='0',PINTADAS='3',TIMES='0'}=process.env
const gpu=WEBGPU==='1',lights=process.argv.slice(2)
if(!lights.length)lights.push('julio','noon','afternoon')
const path='docs/pruebas/bajo-rande/'
const frame=JSON.parse(await readFile(path+'contraluz/san-simon-dia.json','utf8'))['san-simon-dia']
const file=await readFile(path+'fotos/rande-san-simon.jpg')
const times=TIMES.split(',').map(Number)
assert.ok(times.length&&times.every(n=>Number.isFinite(n)&&n>=0))
await mkdir(OUT,{recursive:true})
const host=await localServer('agua-'+process.pid)
let browser
try{
  const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
  args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
  browser=await chromium.launch({executablePath:CHROME_PATH,args})
  const page=await browser.newPage({viewport:{width:960,height:640}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,260))})
  page.on('console',m=>{
    if(m.type()==='error'||/invalid shader|validation error|WebGPU is not available/i.test(m.text())&&gpu){
      errors.push(m.text());console.error(m.text().slice(0,260))
    }
  })
  await page.route('**/agua?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto(host.url+'agua?mapa=rias')
  const actual=await page.evaluate(async({frame,quality})=>{
    const [{makeScene},S,{presets}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/sky-studies.ts')])
    presets.julio={...presets.noon,utc:'2026-07-24T14:38:25Z'}
    const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer)
    const s=S.start(),w={...S.defaults(),wind:10},a=Math.atan2(frame.mira[0]-frame.ojo[0],frame.mira[2]-frame.ojo[2])
    s.x=frame.ojo[0]-60*Math.sin(a)
    s.z=frame.ojo[2]-60*Math.cos(a)
    s.speed=0
    let depth=0,light
    renderer.render=(scene,c)=>{
      if(!depth&&c.isPerspectiveCamera&&scene===env.scene){
        c.up.set(0,1,0);c.position.set(...frame.ojo);c.lookAt(...frame.mira)
        c.fov=frame.fov;c.zoom=1;c.near=.5;c.updateProjectionMatrix();c.updateMatrixWorld(true)
      }
      depth++
      try{return render(scene,c)}finally{depth--}
    }
    env.quality(quality)
    window.pinta=({luz,t,save})=>{
      if(!presets[luz])throw Error(luz)
      if(light!==luz)env.change(light=luz)
      // Mar estacionario. Transporte de la fase a la misma velocidad que evolveSea.
      s.time=t
      const drift=t*(.12+.34*Math.sqrt(s.chop)),bearing=s.chopFrom*Math.PI/180
      s.rippleX=-drift*Math.sin(bearing);s.rippleZ=drift*Math.cos(bearing)
      env.ferry(t,true,1,true,w)
      env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,w)
      if(save)return renderer.domElement.toDataURL('image/jpeg',.95)
    }
    return renderer.backend.isWebGPUBackend===true
  },{frame,quality:+CALIDAD})
  assert.equal(actual,gpu,'Motor distinto del solicitado')
  const stats={}
  async function measure(label,encoded){
    // El rectángulo inferior excluye tanto la costa como las zapatas.
    stats[label]=await page.evaluate(async encoded=>{
      const img=new Image()
      img.src='data:image/jpeg;base64,'+encoded
      await img.decode()
      if(img.naturalWidth!==960||img.naturalHeight!==640)throw Error('Dimensiones inesperadas')
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=240
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(img,0,-400)
      const data=ctx.getImageData(0,0,960,240).data,y=[]
      let horizontal=0,vertical=0,count=0
      for(let i=0;i<data.length;i+=4){
        const m=i/4,v=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
        if(m%960&&m>=960){
          horizontal+=Math.abs(v-y[m-1]);vertical+=Math.abs(v-y[m-960]);count++
        }
        y.push(v)
      }
      y.sort((a,b)=>a-b)
      const quantile=q=>y[Math.floor(q*y.length)]
      const values={p05:quantile(.05),median:quantile(.5),p95:quantile(.95),p99:quantile(.99),dx:horizontal/count,dy:vertical/count}
      return Object.fromEntries(Object.entries(values).map(([key,n])=>[key,+n.toFixed(2)]))
    },encoded)
    console.log(label,JSON.stringify(stats[label]))
  }
  await measure('foto',file.toString('base64'))
  for(const luz of lights){
    for(let i=0;i<+PINTADAS;i++){
      await page.evaluate(args=>window.pinta(args),{luz,t:0})
      await page.waitForLoadState('networkidle')
    }
    for(const t of times){
      const name=t?luz+'-'+t:luz,bytes=await page.evaluate(args=>window.pinta(args),{luz,t,save:true})
      const encoded=bytes.split(',')[1]
      await writeFile(OUT+'/'+name+'.jpg',Buffer.from(encoded,'base64'))
      await measure(name,encoded)
      assert.ok(stats[name].p95>stats[name].p05,'Lienzo vacío')
    }
  }
  assert.deepEqual(errors,[])
  await writeFile(OUT+'/medidas.json',JSON.stringify({engine:gpu?'WebGPU':'WebGL 2',quality:+CALIDAD,stats},null,2)+'\n')
}finally{
  await browser?.close()
  await host.close()
}
