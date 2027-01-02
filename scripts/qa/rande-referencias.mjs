// Deterministic cameras in the real simulator. See docs/VISUAL_QA.md.
// node scripts/qa/rande-referencias.mjs /tmp/puntos [nombre ...]
// COTO=1 WEBGPU=1 node scripts/qa/rande-referencias.mjs /tmp/coto primera-pila
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {localServer} from './rande-video-server.mjs'
import {rendered} from './rande-imagen.mjs'
import {prepareSkipperCheck} from './rande-tripulante.mjs'

const {COTO,REVOCOS,INMERSION,WEBGPU,CHROME_PATH='/usr/bin/chromium',CALIDAD='2',PINTADAS='4',ASENTAR='148',SIZE}=process.env
const points=new URL(COTO==='1'?'rande-cargadero-vistas.json':'../../docs/pruebas/bajo-rande/puntos.json',import.meta.url)
const shots=JSON.parse(await readFile(points,'utf8'))
if(process.env.CABOHOME==='1')Object.assign(shots,(await import('./cabo-home-vistas.mjs')).vistas)
if(process.env.MONTERREAL==='1')Object.assign(shots,(await import('./rande-monterreal.mjs')).vistas)
if(process.env.SALGUEIRON==='1')Object.assign(shots,(await import('./cangas-salgueiron.mjs')).vistas)
if(process.env.DESAGUES==='1')Object.assign(shots,(await import('./cangas-desagues.mjs')).vistas)
if(process.env.ALEMAN==='1')Object.assign(shots,(await import('./rande-aleman-vistas.mjs')).vistas)
if(process.env.COPAS==='1')Object.assign(shots,(await import('./copas-vistas.mjs')).vistas)
if(process.env.CIMIENTOS==='1')Object.assign(shots,(await import('./rande-cimentacion.mjs')).vistas)
if(process.env.RESACA==='1')Object.assign(shots,(await import('./rande-resaca.mjs')).vistas)
if(process.env.ESPEJO==='1')Object.assign(shots,(await import('./rande-espejo.mjs')).vistas)
if(process.env.RAMPA==='1')Object.assign(shots,(await import('./cangas-rampa.mjs')).vistas)
if(INMERSION==='1'){
  assert.notEqual(COTO,'1')
  const {sumergida:under}=shots
  for(const id of Object.keys(shots))delete shots[id]
  const water=JSON.parse(await readFile(new URL('rande-inmersion-vistas.json',import.meta.url),'utf8'))
  if(process.env.LINEA==='1'){
    // Desplazamiento de la lente en milímetros sobre el triángulo de agua
    // que pasa bajo el ojo. Hora, casco y eje de visión no cambian.
    const fps=Number(process.env.TOMA_FPS??0)
    assert.ok(Number.isInteger(fps)&&fps>=0&&fps<=120)
    // Slow the lens down at the surface. Keep a single uninterrupted
    // take so the hull retains its response to earlier waves.
    const mm=process.env.ALTURAS?process.env.ALTURAS.trim().split(/\s+/).map(Number):
      fps?Array.from({length:4*fps},(_,i)=>{
        const dt=2-(i+.5)/fps
        return +(dt*26+dt**3*75).toFixed(2)
      }):[150,60,36,34,24,14,6,1,-1,-6,-14,-24,-34,-36,-60,-150]
    if(process.env.ASCENSO==='1')mm.reverse()
    assert.ok(mm.length>1&&mm.length<=480&&mm.every(n=>Number.isFinite(n)&&Math.abs(n)<=3000))
    mm.forEach((offset,i)=>{
      shots['agua-'+String(i).padStart(3,'0')]={...under,sobreOla:offset/1000,segundos:27+(fps?i/fps:0)}
    })
  }else for(const [id,overrides] of Object.entries(water))shots[id]={...under,...overrides}
}
const [out,...names]=process.argv.slice(2)
assert.ok(out,'Indica un directorio de salida')
for(const name of names)assert.ok(Object.hasOwn(shots,name),'Vista desconocida '+name)
const [width,height]=(SIZE||(COTO==='1'?'960x640':'960x540')).split('x').map(Number)
const renderer=WEBGPU==='1'?'WebGPU':'WebGL 2'
const server=await localServer('referencias-'+process.pid)
const root=process.env.RANDE_ROOT||process.cwd()
assert.ok(Number.isInteger(+ASENTAR)&&+ASENTAR>=0&&+ASENTAR<=600,'ASENTAR entre 0 y 600')
assert.ok(Number.isInteger(+PINTADAS)&&+PINTADAS>=2&&+PINTADAS<=24,'PINTADAS entre 2 y 24')
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
const revision=git('rev-parse','HEAD')
const pending=git('status','--porcelain','--','src/','public/').split('\n').filter(Boolean)
const errors=[],maps=[],warnings=[]
let browser
try{
  await mkdir(out,{recursive:true})
  browser=await chromium.launch({executablePath:CHROME_PATH,args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
    ...WEBGPU==='1'?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']
  ]})
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(240000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/invalid shader|validation error|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(0,520))
    else if(m.type()==='warning'&&!/GPU stall|swiftshader|No available adapters|running under WebGL2/i.test(m.text()))warnings.push(m.text().slice(0,240))
  })
  page.on('response',r=>{
    if(r.status()>=400)errors.push(r.status()+' '+r.url())
    if(r.url().includes(REVOCOS==='1'?'/geodata/salgueiron-':'/geodata/coto-'))maps.push(r.url().split('/').pop())
  })
  await page.route('**/puntos?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><title>Puntos de la ría</title><body></body>'}))
  await page.goto(server.url+'puntos?mapa=rias&mirada=libre')
  await page.evaluate(prepareSkipperCheck)
  const backend=await page.evaluate(async ({quality,inspectCoats})=>{
    const [{makeScene},S,{presets},{minutesOf},{groundAt}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/sky-studies.ts'),import('/src/carta.ts'),import('/src/seabed.ts')])
    const {sheets,awayFromTile}=await import('/src/sheets.ts')
    const env=await makeScene()
    env.quality(quality)
    let frame,shot,face,s,w,onboard,bow,previous,instant,cam
    const fog=env.scene.fogNode
    env.film(camera=>{
      cam=camera
      if(shot.ojo){
        camera.position.set(...shot.ojo)
        camera.up.set(0,1,0)
        camera.lookAt(...shot.mira)
        if(shot.sobreOla!==undefined){
          const x=camera.position.x-Math.round(s.x*2)*.5,z=camera.position.z-Math.round(s.z*2)*.5
          const h=env.seaGrid.surfaceY(x,z)
          if(!Number.isFinite(h))throw Error('La cámara no está sobre la malla de olas')
          camera.position.y=h+shot.sobreOla
        }
        camera.near=.15
        camera.zoom=1
      }
      if(shot.fov)camera.fov=shot.fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      const dir=camera.getWorldDirection(camera.position.clone())
      const pos=minutesOf(camera.position)
      frame={eye:camera.position.toArray(),latitude:pos.lat/60,longitude:-pos.lon/60,direction:dir.toArray(),azimuth:(Math.atan2(dir.x,-dir.z)*180/Math.PI+360)%360,
        altitude:Math.asin(dir.y)*180/Math.PI,verticalFov:camera.getEffectiveFOV()}
    })
    const terminal=env.scene.getObjectByName('Rande · cargadero de Coto Wagner')
    window.pose=f=>{
      shot=f
      const {luz='noon',vela='oceanis',puesto,rumbo=95.32,segundos=27}=f
      if(!presets[luz])throw Error('Luz no disponible '+luz)
      if(luz!==previous)env.change(previous=luz)
      if(f.marea!==undefined||env.tide.level)env.tide.set(f.marea??0)
      s=S.start(vela)
      w={...S.defaults(),wind:f.viento??10,from:f.desde??175,sheet:f.escota??39}
      onboard=puesto==='rueda'||puesto==='cubierta'
      bow=puesto==='proa'
      face=f.tripulante??'capitan'
      if(onboard||bow){
        for(let i=0;i<60*45;i++){s.heading=rumbo;S.step(s,w,1/60,env.tide.level)}
      }
      const [x,z]=f.barco??(()=>{
        const a=Math.atan2(f.mira[0]-f.ojo[0],f.mira[2]-f.ojo[2])
        return [f.ojo[0]-60*Math.sin(a),f.ojo[2]-60*Math.cos(a)]
      })()
      Object.assign(s,{heading:rumbo,time:segundos,x,z})
      if(!onboard&&!bow)s.speed=0
      if(f.mar!==undefined)Object.assign(s,{chop:f.mar,chopFrom:w.from})
      env.helmView(onboard,()=>{})
      env.orient(f.giro??0,f.inclinacion??0)
      instant=presets[luz].utc
    }
    // networkidle may still refer to the previous view. Match the actual
    // CAS1 files due around this boat, including a cold start on WebGPU.
    window.housingReady=()=>{
      const loaded=new Set(performance.getEntriesByType('resource')
        .filter(r=>r.name.includes('/casas-')).map(r=>new URL(r.name).pathname.split('/').pop()))
      return sheets.flatMap(sheet=>sheet.homes).every(key=>
        awayFromTile(s.x,s.z,key)>=5600||loaded.has('casas-'+key+'.bin'))
    }
    function census(){
      let cells=0,visible=0,triangles=0
      for(const mesh of env.scene.children)if(mesh.name==='Casas · Xunta'){
        cells++
        if(mesh.visible){visible++;triangles+=mesh.geometry.drawRange.count/3}
      }
      return {cells,visible,triangles}
    }
    function canopy(){
      let trees=0,rotated=0
      for(const m of env.scene.children){
        if(!m.visible||!m.name?.startsWith('Arbolado · ')||!m.isInstancedMesh)continue
        const data=m.instanceMatrix.array
        for(let i=0;i<16*m.count;i+=16){
          trees++
          if(Math.abs(data[i+1])+Math.abs(data[i+2])+Math.abs(data[i+4])+
             Math.abs(data[i+6])+Math.abs(data[i+8])+Math.abs(data[i+9])>1e-5)rotated++
        }
      }
      return {trees,rotated}
    }
    // homes() admits one new cell per update. Hold the simulation clock
    // and let the actual streaming code run, omitting only the GPU draws
    // of intermediate frames. Always verify the result with real frames.
    window.settle=async count=>{
      const render=env.renderer.render,first=census()
      try{
        env.renderer.render=()=>{}
        for(let i=0;i<count;i++){
          window.capture(false)
          if(i%16===15)await new Promise(done=>requestAnimationFrame(done))
        }
      }finally{env.renderer.render=render}
      return {first,after:census(),updates:count}
    }
    // Rays through the projected keel column. Report the first interface
    // within 4.5 m, independently of the underwater shader and fog.
    function tracePort(){
      const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
      const p=cam.position.clone(),v=p.clone(),samples=[]
      for(let row=35;row<=75;row++){
        v.set(-.20,1-row*.02,0).unproject(cam).sub(cam.position).normalize()
        let under
        for(let n=1;n<=450;n++){
          p.copy(cam.position).addScaledVector(v,.01*n)
          const wet=env.seaGrid.surfaceY(p.x-cx,p.z-cz)>p.y
          if(under!==undefined&&wet!==under){samples.push([row,n]);break}
          under=wet
        }
      }
      return samples
    }
    const skipper=()=>window.skipperFrame(env.scene,face,s.boat,onboard)
    window.readyCrew=()=>window.waitForSkipper(env.renderer,()=>window.capture(false),skipper)
    window.capture=save=>{
      env.ferry(s.time,true,1,true,w)
      env.draw(s,0,onboard,false,S.loadRatio(s,w),false,true,!onboard&&!bow,false,undefined,bow,undefined,face,false,w)
      // Read within the render tick. The WebGPU canvas may be cleared after presentation.
      const image=save?env.canvas.toDataURL('image/jpeg',.94):undefined
      if(cam.far!==58000||env.scene.fogNode!==fog||env.scene.getObjectByName('Inmersión')?.visible)throw Error('No se ha recuperado la cámara al salir del agua')
      const crew=onboard||bow?skipper():undefined
      const sheds=[]
      if(save&&inspectCoats)env.scene.traverseVisible(m=>{
        if(m.isInstancedMesh&&m.material.name.startsWith('Salgueirón · '))sheds.push([m.material.name,m.count])
      })
      return {image,...frame,interfaces:save&&shot.sobreOla!==undefined?tracePort():undefined,
        depthBelowWave:shot.sobreOla===undefined?undefined:env.listener.depthBelowWave,
        seabed:save?groundAt(cam.position.x,cam.position.z,env.tide.level):undefined,sim:s.time,utc:instant,boat:s.boat,hull:[s.x,s.z],heading:s.heading,heel:s.heel,
        wind:w.wind,from:w.from,sheet:w.sheet,chop:s.chop,chopFrom:s.chopFrom,level:env.tide.level,tiles:env.loaded(),homes:census(),canopy:save?canopy():undefined,stats:env.stats(),
        crew,sheds,waiting:!!crew&&!crew.ready,lod:terminal?.getCurrentLevel(),
        finish:terminal?.getObjectByName('Cajones')?.material?.type}
    }
    return env.backend
  },{quality:+CALIDAD,inspectCoats:REVOCOS==='1'})
  assert.equal(backend,renderer)
  console.log(revision,renderer,width,height)
  if(COTO==='1'||REVOCOS==='1'){
    assert.ok(COTO!=='1'||REVOCOS!=='1')
    // Pose a distant camera first, with the same game and no map cache.
    await page.evaluate(()=>{window.pose({ojo:[150,3,-60],mira:[-4544,3,-1450]});window.capture(false)})
    await page.waitForLoadState('networkidle')
    assert.deepEqual(maps,[],'Se han pedido mapas de detalle desde el Náutico')
  }
  let previousPort=false
  for(const name of names.length?names:Object.keys(shots)){
    const shot=shots[name]
    await page.evaluate(f=>window.pose(f),shot)
    let warmup
    // En una serie de la línea de agua no se mueve el barco ni se carga
    // otra celda. Asentar solo la primera vez y conservar un dibujo por foto.
    const continued=shot.sobreOla!==undefined&&previousPort
    if(shot.sobreOla!==undefined)previousPort=true
    for(let i=0;!continued&&i<24;i++){
      const meta=await page.evaluate(()=>window.capture(false))
      await page.waitForLoadState('networkidle')
      if(i===0&&meta.waiting)console.log('Patrón',await page.evaluate(()=>window.readyCrew()))
      if(i===1&&+ASENTAR){
        await page.waitForFunction(()=>window.housingReady())
        warmup=await page.evaluate(n=>window.settle(n),+ASENTAR)
        await page.waitForLoadState('networkidle')
      }
      if(i+1>=Math.max(+ASENTAR?2:1,+PINTADAS)&&!meta.waiting&&(COTO!=='1'||meta.finish==='MeshStandardNodeMaterial'))break
    }
    // Three calcula la sombra una vez por frameId. Una segunda pintura en el
    // mismo fotograma deja fuera de las estadísticas el pase de profundidad.
    const {image,...info}=await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame)
      return window.capture(true)
    })
    assert.ok(!info.waiting,'Falta la malla del navegante en '+name)
    if(shot.sobreOla!==undefined&&(info.depthBelowWave!==undefined||+process.env.TOMA_FPS>0))
      assert.ok(Math.abs(shot.sobreOla+info.depthBelowWave)<.00001,'El oído de la cámara no sigue la ola')
    if(COTO==='1'){
      assert.equal(new Set(maps).size,5)
      assert.equal(maps.length,5,'Un mapa se descargó dos veces')
      assert.equal(info.finish,'MeshStandardNodeMaterial')
    }
    if(REVOCOS==='1'){
      assert.equal(maps.length,4,'Deben llegar los cuatro mapas una sola vez')
      assert.equal(new Set(maps).size,4)
      assert.deepEqual(info.sheds.sort(),[['Salgueirón · placas acanaladas',10],['Salgueirón · revoco',4]])
    }
    await rendered(page,join(out,name+'.jpg'),image,shot.sobreOla!==undefined)
    await writeFile(join(out,name+'.json'),JSON.stringify({name,revision,pending,renderer,width,height,
      quality:+CALIDAD,shot,warmup,...info,maps,warnings,errors},null,2)+'\n')
    console.log(name,info.stats,info.homes,info.eye.map(n=>n.toFixed(2)).join(','),info.finish)
    assert.deepEqual(errors,[])
  }
}finally{
  await browser?.close()
  await server.close()
}
