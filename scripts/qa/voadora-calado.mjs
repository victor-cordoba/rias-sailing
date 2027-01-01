// Repite los 135 pasos desde Vigo y presenta solo los fotogramas de interés.
// La física, el agua, las matrices, el modelo y la cámara son los del juego.
import assert from 'node:assert/strict'
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const {WEBGPU,CHROME_PATH='/usr/bin/chromium'}=process.env
const gpu=WEBGPU==='1',root=resolve(process.env.ROOT||'.')
const [out,...steps]=process.argv.slice(2)
assert.ok(out,'Indica una carpeta para las capturas')
const times=steps.length?steps.map(Number):[135]
assert.ok(times.every((n,i)=>Number.isInteger(n)&&n>0&&n>(times[i-1]??0)))
await mkdir(out,{recursive:true})
const server=await createServer({root,configFile:false,cacheDir:resolve(out,'vite'),
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[root,await realpath(join(root,'node_modules')),resolve(out)]}}})
let browser
try{
  await server.listen()
  const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
  args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
  browser=await chromium.launch({executablePath:CHROME_PATH,args})
  const width=1194,height=834,errors=[]
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/calado',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Vigo · A Voadora</title><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'calado')
  const backend=await page.evaluate(async()=>{
    const [{makeScene},{departureState,starts},sim,{launched},{afloat},{bodyFor}]=await Promise.all([
      import('/src/scene.ts'),import('/src/navigation.ts'),import('/src/sim.ts'),
      import('/src/launch.ts'),import('/src/express-craft.ts'),import('/src/crew-body.ts')])
    const env=await makeScene(),s=departureState('j80',starts[0]),c=sim.defaults(),crew='capitan'
    s.launch=launched()
    env.quality(1.5)
    env.change('afternoon')
    env.orient(0)
    const draw=()=>{
      env.ferry(s.time,true,s.chop,true,c)
      env.draw(s,0,false,false,sim.loadRatio(s,c),false,true,false,false,undefined,false,undefined,crew,false,c)
    }
    bodyFor(crew)
    draw()
    for(let i=0;i<160&&(!afloat[0]||!bodyFor(crew));i++)await new Promise(done=>setTimeout(done,250))
    const craft=env.scene.getObjectByName('A Voadora')
    if(!afloat[0]||!craft||!bodyFor(crew))throw Error('Falta la lancha o el patrón')
    let frame=0
    window.present=async target=>{
      // Avanzar todos los pasos, incluida la respuesta inercial del casco,
      // sin pedir a la GPU que pinte cada paso intermedio en Cloud.
      const render=env.renderer.render
      env.renderer.render=()=>{}
      try{
        while(frame<target){
          sim.step(s,c,1/60)
          if(++frame<target)draw()
        }
      }finally{env.renderer.render=render}
      await new Promise(requestAnimationFrame)
      draw()
      const pixels=env.canvas.toDataURL('image/jpeg',.95)
      const {surfaceY}=env.seaGrid,cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
      const free=(x,y,z)=>{
        const p=craft.localToWorld(craft.position.clone().set(x,y,z))
        return p.y-surfaceY(p.x-cx,p.z-cz)
      }
      const shafts=[-.853,-.284,.297,.866].map(x=>free(x,-.248,4.494))
      return {pixels,shafts,frame,time:s.time,speed:s.speed/sim.knot,heading:s.heading,
        x:s.x,z:s.z,pitch:craft.parent.rotation.x/sim.rad,roll:craft.parent.rotation.z/sim.rad,stats:env.stats()}
    }
    return env.backend
  })
  console.log({backend,width,height})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const target of times){
    const {pixels,...data}=await page.evaluate(n=>window.present(n),target)
    if(target===135){
      assert.equal(data.speed.toFixed(1),'0.6')
      assert.equal(data.heading,285)
      assert.equal(data.shafts.filter(h=>h>0).length,process.env.ANTES==='1'?2:0)
    }
    const file=join(out,'vigo-'+target+(gpu?'-gpu':'-gl'))
    const jpg=Buffer.from(pixels.split(',')[1],'base64')
    assert.ok(jpg.length>30000,'Lienzo vacío')
    await writeFile(file+'.jpg',jpg)
    await writeFile(file+'.json',JSON.stringify({backend,width,height,...data},null,2))
    console.log(data)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
