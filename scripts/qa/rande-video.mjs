// node scripts/qa/rande-video.mjs carpeta [paso|rueda]
// ABRIGO=1 INICIO=24 SEGUNDOS=20 reproduce el viento de relieve del enlace.
// El control histórico mantiene el viento fijo de 12 kn.
// Las MUESTRAS son fotos sueltas. Solo el rodaje continuo lleva audio.
import assert from 'node:assert/strict'
import {appendFile,mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {localServer} from './rande-video-server.mjs'
import {prepareSkipperCheck} from './rande-tripulante.mjs'

const [folder,plan='paso']=process.argv.slice(2),wheel=plan==='rueda'
assert.ok(folder&&(wheel||plan==='paso'),'Indica una carpeta nueva y el plano, paso o rueda')
const {SIZE='1280x720',CALIDAD='2',WEBGPU='0',CHROME_PATH='/usr/bin/chromium',FPS='30',
  INICIO=wheel?'80':'21',SEGUNDOS=wheel?'6':'18',MUESTRAS,LUZ=wheel?'afternoon':'sunset',
  GIRO='0',ELEVACION='-10',COMPAS='0',SUBIDA='5',ASENTAR='148',ABRIGO='0'}=process.env
const [width,height]=SIZE.split('x').map(Number),fps=+FPS,start=+INICIO,duration=+SEGUNDOS
const options={plan,start,duration,fps,width,height,quality:+CALIDAD,light:LUZ,yaw:+GIRO,pitch:+ELEVACION,
  compass:+COMPAS,rise:+SUBIDA,shelter:ABRIGO==='1'}
assert.ok([width,height].every(n=>Number.isInteger(n)&&n>=240&&n%2===0),'Usa dimensiones pares')
assert.ok([1.5,2,3].includes(options.quality)&&[24,30,60].includes(fps),'Revisa CALIDAD y FPS')
assert.ok(start>=0&&duration>0&&Number.isInteger(duration*fps)&&Number.isInteger(start*60))
assert.ok([options.yaw,options.pitch].every(Number.isFinite))
assert.ok(options.compass>=0&&options.rise>0)
assert.ok(Number.isInteger(+ASENTAR)&&+ASENTAR>=0&&+ASENTAR<=600,'ASENTAR entre 0 y 600')
const ticks=MUESTRAS?MUESTRAS.split(',').map(t=>Math.round(Number(t)*60)):
  Array.from({length:duration*fps},(_,i)=>start*60+Math.round(i*60/fps))
assert.ok(ticks.every((v,i)=>Number.isInteger(v)&&v>=0&&(!i||v>ticks[i-1])),'Se esperan instantes crecientes')
const out=resolve(folder),frames=join(out,'fotogramas')
await mkdir(out,{recursive:true})
await mkdir(frames) // Una repetición conserva todos los fotogramas del rodaje anterior.
const server=await localServer('video')
const before=performance.now()
let browser
try{
  browser=await chromium.launch({executablePath:CHROME_PATH,args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
    ...WEBGPU==='1'?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']
  ]})
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'})
  page.setDefaultTimeout(300000)
  const errors=[],requests=new Set()
  page.on('request',r=>requests.add(r))
  page.on('requestfinished',r=>requests.delete(r))
  page.on('requestfailed',r=>{requests.delete(r);errors.push(r.failure()?.errorText+' '+r.url())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error|objeto sin pintar/i.test(m.text()))errors.push(m.text())})
  await page.route('**/toma',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
  await page.goto(server.url+'toma')
  await page.evaluate(prepareSkipperCheck)
  const backend=await page.evaluate(async o=>{
    const [{makeScene},S,{randeStart,passageWind,beyondRande,randeGaze},
      {impactHistory,resolveContact},{resolveRig},{rimHand}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/bajo-rande.ts'),
      import('/src/contact-response.ts'),import('/src/rig-contact.ts'),import('/src/steer-hand.ts')])
    const env=await makeScene(),crew='capitan',inputs={...S.defaults(),...passageWind}
    const s=randeStart(env.tide.level),history=impactHistory()
    // A 12 kn el térmico de thermal.ts es nulo. Respetar el reloj de
    // breathe() del juego, incluso en los pasos sin fotograma intermedio.
    const lee=o.shelter?await import('/src/lee.ts'):undefined
    let air=lee?.openWater(),exposure=0
    env.quality(o.quality)
    env.change(o.light)
    env.helmView(true,n=>{inputs.tiller=n/100})
    let raising=o.plan==='paso'&&o.compass>0
    if(o.plan==='paso'&&!raising)env.lookUnderBridge()
    else env.orient(o.yaw,o.pitch)
    let frame,tick=0
    env.film(camera=>{frame={fov:camera.fov,rotation:camera.quaternion.toArray()}})
    const skipper=()=>window.skipperFrame(env.scene,crew,s.boat,true)
    window.readyCrew=tick=>window.waitForSkipper(env.renderer,()=>window.toma(tick,false),skipper)
    window.carga=()=>{
      const [revision,arrivals,,,,loaded]=env.viewState()
      let homes=0,facades=0
      for(const m of env.scene.children)if(m.name==='Casas · Xunta'){
        homes++
        if(m.visible)facades+=m.geometry.drawRange.count/3
      }
      return {revision,arrivals,loaded,homes,facades,...skipper()}
    }
    window.toma=(target,capture)=>{
      while(tick<target){
        tick++
        // Corrección y contramaniobra con el mando de la rueda. El patrón,
        // el aro y el barco reciben exactamente el mismo valor de timón.
        if(o.plan==='rueda'){
          const t=Math.max(0,Math.min(1,(tick/60-o.start)/o.duration))
          inputs.tiller=Math.round(36*Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t))/100
        }
        const previous={x:s.x,z:s.z,heading:s.heading}
        if(lee){
          exposure+=1/60
          if(exposure>=.25){
            const {wind,from}=passageWind
            air=lee.settle(air,lee.landWind(env.land,s.x,s.z,from,s.time),exposure)
            Object.assign(inputs,lee.felt(wind,from,air))
            exposure=0
          }
        }
        S.step(s,inputs,1/60,env.tide.level)
        env.ferry(s.time,false,s.chop,undefined,inputs)
        const near=env.nearby(s)
        const hit=resolveContact(s,previous,env.land,near,history,env.tide.level)??
          resolveRig(s,previous,env.land,near,env.tide.level,history)
        if(hit)throw Error('Contacto a '+s.time+' s')
      }
      // Con COMPAS el patrón mira primero el instrumento. Une ese gesto a
      // la mirada del juego sin modificar ni colocar de nuevo la embarcación.
      if(raising){
        const t=Math.max(0,(s.time-o.start-o.compass)/o.rise),f=t*t*(3-2*t)
        const gaze=randeGaze(s)
        if(!gaze)throw Error('El barco ya está fuera del recorrido de cámara')
        if(t>=1){env.lookUnderBridge();raising=false}
        else env.orient(o.yaw+(gaze.orbit/S.rad-o.yaw)*f,o.pitch+(gaze.pitch/S.rad-o.pitch)*f)
      }
      env.ferry(s.time,true,s.chop,undefined,inputs)
      const sight=env.draw(s,inputs.tiller,true,false,S.loadRatio(s,inputs),false,true,false,false,
        undefined,false,undefined,crew,false,inputs)
      if(!capture)return
      const [,,yaw,pitch]=env.viewState(),assets=window.carga()
      const meta={...frame,...env.listener,wave:env.waveContact(),tick,time:s.time,sight,speed:S.waterSpeed(s)/S.knot,wind:inputs.wind,
        engine:s.engine?.power,yaw,pitch,distance:beyondRande(s),grips:[-1,1].map(k=>rimHand(inputs.tiller*2.36,k)),
        s,inputs,assets,stats:env.stats()}
      return {meta,jpeg:env.canvas.toDataURL('image/jpeg',.97).split(',')[1]}
    }
    // Requests can finish before all the housing batches have entered the
    // scene. Let the real population code finish at the intended first
    // pose, without encoding the intermediate layouts or advancing time.
    window.poblar=async (tick,n)=>{
      const before=window.carga(),render=env.renderer.render
      try{
        env.renderer.render=()=>{}
        for(let i=0;i<n;i++){
          window.toma(tick,false)
          if(i%16===15)await new Promise(done=>requestAnimationFrame(done))
        }
      }finally{env.renderer.render=render}
      return {before,after:window.carga(),steps:n}
    }
    return env.backend
  },options)
  assert.equal(backend,WEBGPU==='1'?'WebGPU':'WebGL 2')
  // Un primer dibujo inicia las peticiones. Cuando terminan se colocan los
  // modelos, que a su vez pueden pedir texturas. No encolar dibujos vacíos.
  let population
  for(let pass=0;pass<2;pass++){
    await page.evaluate(t=>window.toma(t,false),ticks[0])
    if(!pass)console.log('Patrón',await page.evaluate(t=>window.readyCrew(t),ticks[0]))
    let stable=0,previous
    for(let i=0;i<180&&stable<2;i++){
      await page.waitForTimeout(350)
      const assets=await page.evaluate(()=>window.carga())
      const key=JSON.stringify(assets)
      stable=assets.ready&&assets.loaded>0&&!requests.size&&previous===key?stable+1:0
      previous=key
      if(i%15===0||stable===2)console.log('Precarga',assets,'pendientes',requests.size)
      assert.deepEqual(errors,[])
    }
    assert.equal(stable,2,'No se han estabilizado el tripulante, las texturas o la costa')
    if(!pass&&+ASENTAR){
      population=await page.evaluate(([t,n])=>window.poblar(t,n),[ticks[0],+ASENTAR])
      assert.ok(population.after.homes>0,'No ha cargado ninguna celda de casas en Rande')
      console.log('Caserío',population)
    }
  }
  const camera=[],ready=performance.now()
  const report={...options,source:process.env.RANDE_SHA,backend,chromium:browser.version(),samples:!!MUESTRAS,frames:ticks.length,
    population,warmup:(ready-before)/1000}
  console.log(report)
  let last=ready
  for(const [i,tick] of ticks.entries()){
    const {meta,jpeg}=await page.evaluate(t=>window.toma(t,true),tick)
    assert.ok(meta.assets.ready&&Math.abs(meta.time-tick/60)<1e-7,'Error de reloj o de carga')
    assert.deepEqual(errors,[])
    const bytes=Buffer.from(jpeg,'base64')
    assert.ok(bytes.length>width*height*.025,'Fotograma vacío')
    await writeFile(join(frames,String(i).padStart(5,'0')+'.jpg'),bytes)
    await appendFile(join(out,'registro.ndjson'),JSON.stringify(meta)+'\n')
    camera.push(meta)
    if(MUESTRAS||i%fps===0||i===ticks.length-1||performance.now()-last>60000){
      last=performance.now()
      const elapsed=(last-ready)/1000
      console.log((i+1)+'/'+ticks.length,meta.time.toFixed(2)+' s',meta.distance.toFixed(2)+' m',
        Math.round(bytes.length/1024)+' KiB',meta.stats,(elapsed/(i+1)).toFixed(2)+' s/foto')
    }
  }
  report.elapsed=(performance.now()-ready)/1000
  await writeFile(join(out,MUESTRAS?'muestras.json':'camara.json'),JSON.stringify(camera)+'\n')
  await writeFile(join(out,'rodaje.json'),JSON.stringify(report,null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
