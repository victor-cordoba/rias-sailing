// Misma salida y mismas miradas con dos servidores Vite. Ver docs/VISUAL_QA.md.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {photograph,rendered} from './rande-imagen.mjs'

const {SIZE='1120x630',CHROME_PATH='/usr/bin/chromium',RIA_DEV_PORT='5173',
  OUT='tmp/rande',CALIDAD='2',WEBGPU='0'}=process.env
const [width,height]=SIZE.split('x').map(Number)
await mkdir(OUT,{recursive:true})
const browser=await chromium.launch({executablePath:CHROME_PATH,args:[
  '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
  ...WEBGPU==='1'?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']
]})
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(300000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,300))}})
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
  await page.route('**/paso',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
  await page.goto('http://127.0.0.1:'+RIA_DEV_PORT+'/paso')
  const backend=await page.evaluate(async quality=>{
    const [{makeScene},S,{departureState,starts,rande},{bodyPending}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts')])
    const env=await makeScene()
    env.quality(quality)
    const place=starts.find(p=>p.name==='Puente de Rande')
    const w={...S.defaults(),wind:12,from:175,sheet:39}
    const heading=rande.bearing-90,a=heading*S.rad,crew='capitan'
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    let frame,light,first=true
    env.film(camera=>{
      frame={x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov}
    })
    window.toma=async([distance,yaw,pitch,setting='afternoon',time=27])=>{
      if(light!==setting){env.change(setting);light=setting}
      const s=departureState('oceanis',place)
      for(let i=0;i<60*45;i++){s.heading=heading;S.step(s,w,1/60,env.tide.level)}
      Object.assign(s,{heading,time,x:rande.x+distance*Math.sin(a),z:rande.z-distance*Math.cos(a)})
      env.helmView(true,()=>{})
      env.orient(yaw,pitch)
      env.ferry(time,true,1,true,w)
      const draw=()=>env.draw(s,0,true,false,S.loadRatio(s,w),false,true,false,false,undefined,false,undefined,crew,false,w)
      if(first){
        first=false
        draw()
        await wait(6000)
        for(let i=0;i<30;i++){
          draw()
          await wait(1000)
          if(i>0&&!bodyPending(crew))break
        }
      }
      const sight=draw()
      const pixels=env.backend==='WebGPU'?env.canvas.toDataURL('image/jpeg',.94):undefined
      return {...frame,pixels,sight,heading,heel:s.heel,time,level:env.tide.level,knots:s.speed*1.944,stats:env.stats(),pending:bodyPending(crew)}
    }
    return env.backend
  },+CALIDAD)
  console.log(backend,width,height)
  if(WEBGPU==='1'&&backend!=='WebGPU')throw Error('WebGPU no está disponible')
  const shots={rueda:[-97,0,0],abajo:[-97,0,-32],popa:[-21,175,15],paso:[-6,18,80],pila:[-15,72,38],sombra:[178,0,0],puente:[-97,8,30],ocaso:[-97,8,30,'sunset'],borde:[156,0,0],salida:[110,0,0],sol:[217,0,0],mediodia:[0,0,0,'noon'],sinpuente:[-74,0,0,'noon']}
  const want=process.argv.slice(2)
  for(const name of want.length?want:Object.keys(shots)){
    const {pixels,...meta}=await page.evaluate(shot=>window.toma(shot),shots[name])
    if(pixels)await rendered(page,OUT+'/'+name+'.jpg',pixels)
    else await photograph(page,OUT+'/'+name+'.jpg')
    await writeFile(OUT+'/'+name+'.json',JSON.stringify({backend,width,height,quality:+CALIDAD,shot:shots[name],...meta},null,2))
    console.log(name,meta,new Date().toISOString())
  }
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
