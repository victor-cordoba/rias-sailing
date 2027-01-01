// Controlled poses in the real scene at Boca de la ría. The sign of
// heel selects the wet rail. Keep the horizon level to see the overlap.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {rendered,photograph} from './rande-imagen.mjs'

const [out,...requested]=process.argv.slice(2)
assert.ok(out,'Indica el directorio para las capturas')
await mkdir(out,{recursive:true})
const gpu=process.env.WEBGPU==='1',quality=Number(process.env.QUALITY||2)
const [width,height]=(process.env.SIZE||'896x504').split('x').map(Number)
const shots={
  laser:['ilca',36,18.7],laserBabor:['ilca',-36,17.3],laserCostado:['ilca',36,18.7,'costado'],
  laserBajo:['ilca',12,20.4],laserPopa:['ilca',34,19.2,'popa'],
  j80:['j80',28,23.5],j80Babor:['j80',-28,25],j80Costado:['j80',28,23.5,'costado'],
  oceanis:['oceanis',23,16],oceanisBabor:['oceanis',-23,13.3],
  cat:['cat16',30,28],catBabor:['cat16',-30,25],
  vuelco:['ilca',95,9,'vuelco'],adrizado:['ilca',8,17,'popa']
}
const server=await createServer({root:process.env.BORDA_ROOT||process.cwd(),
  cacheDir:'node_modules/.vite-borda',configFile:false,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader',
        '--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/borda',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Escora</title><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'borda')
  const backend=await page.evaluate(async quality=>{
    const [{makeScene},sim,{fleet},{departureState,starts},{bodyFor,bodyPending},{mate}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/fleet.ts'),import('/src/navigation.ts'),
      import('/src/crew-body.ts'),import('/src/skipper.ts')])
    const env=await makeScene(),crew='capitan',site=starts.find(s=>s.name==='Boca de la ría')
    env.quality(quality)
    env.change('afternoon')
    const lap=env.scene.getObjectByName('Agua contra el casco')
    const green=env.scene.getObjectByName('Agua embarcada · regala'),boat=green.parent
    let lens,first=true
    env.film(camera=>{
      const {eye,to,fov}=lens
      camera.position.set(...eye)
      camera.lookAt(...to)
      camera.near=.025
      camera.fov=fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    })
    window.shoot=async([id,heel,time,view='cubierta'])=>{
      const {length:L,beam:B}=fleet[id],side=Math.sign(heel)
      const s=departureState(id,site),w={...sim.defaults(),wind:20,from:360-side*70,sheet:32}
      Object.assign(s,{heel,heading:0,time,boom:side*w.sheet,speed:3.55,chop:1.28,chopFrom:w.from%360})
      if(view==='vuelco'){
        s.capsize={phase:'swim',side,angle:36,progress:.12,held:false,stroke:0}
        s.speed=0
        s.boom=0
      }
      const offset=(x,y,z)=>[s.x+B*side*x,env.tide.level+y*B,s.z+z*L]
      lens=view==='costado'?{eye:offset(1.5,.49,.26),to:offset(.28,.025,.04),fov:44}
        :view==='popa'?{eye:offset(.17,.68,.72),to:offset(.09,.065,.14),fov:46}
        :view==='vuelco'?{eye:offset(-2.5,1.72,.7),to:offset(0,.12,.03),fov:55}
        :{eye:offset(.17,.70,.43),to:offset(.35,.03,.075),fov:52}
      env.ferry(time,true,s.chop,true,w)
      const draw=()=>env.draw(s,0,false,false,sim.loadRatio(s,w),false,true,false,false,undefined,false,undefined,crew,false,w)
      // Switching to the Cat starts a second download. Keep both sailors
      // visible even if the GPU finishes its first frame before the loader.
      const people=id==='cat16'?[crew,mate(crew)]:[crew]
      people.forEach(bodyFor)
      if(first){
        first=false
        draw()
        await new Promise(resolve=>setTimeout(resolve,2500))
      }
      for(let i=0;i<120&&people.some(bodyPending);i++)await new Promise(resolve=>setTimeout(resolve,250))
      if(!people.every(bodyFor))throw new Error('Falta cargar la tripulación del '+id)
      await new Promise(requestAnimationFrame)
      draw()
      const pixels=env.backend==='WebGPU'?env.canvas.toDataURL('image/jpeg',.94):undefined
      return {pixels,id,heel,time,view,...lens,level:env.tide.level,origin:boat.position.toArray(),
        roll:boat.rotation.z/sim.rad,lap:lap.visible,green:green.visible,stats:env.stats()}
    }
    return env.backend
  },quality)
  console.log({backend,width,height,quality})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const name of requested.length?requested:Object.keys(shots)){
    assert.ok(shots[name],name)
    const {pixels,...data}=await page.evaluate(s=>window.shoot(s),shots[name])
    const file=join(out,name+(gpu?'-gpu':'-gl'))
    if(gpu)await rendered(page,file+'.jpg',pixels)
    else await photograph(page,file+'.jpg')
    await writeFile(file+'.json',JSON.stringify({backend,width,height,quality,...data},null,2))
    console.log(name,data.roll,data.green,data.stats)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
