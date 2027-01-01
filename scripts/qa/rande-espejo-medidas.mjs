// Agua plana de control. Compara la silueta de la malla real, reflejada
// sobre un plano horizontal, con las intersecciones del sombreador de mar.
// node scripts/qa/rande-espejo-medidas.mjs SALIDA [eje pila canal ...]
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {vistas} from './rande-espejo.mjs'

const {WEBGPU,CHROME_PATH='/usr/bin/chromium',RANDE_ROOT=process.cwd()}=process.env
const [out,...names]=process.argv.slice(2),gpu=WEBGPU==='1'
assert.ok(out,'Indica un directorio de salida')
if(!names.length)names.push('eje','pierna','pila','canal','rasante','espalda','cimbra')
assert.ok(names.every(k=>vistas[k]?.ojo))
await mkdir(out,{recursive:true})
const bridge='/prueba-puente.js'
const server=await createServer({root:RANDE_ROOT,configFile:false,cacheDir:'node_modules/.vite-rande-puente',
  server:{host:'127.0.0.1',port:0,hmr:false,ws:false,watch:null},
  plugins:[{name:'puente-tsl',resolveId(id){if(id===bridge)return id},load(id){
    if(id===bridge)return "export * as T from 'three/webgpu';export {Fn,vec3,vec4} from 'three/tsl'"
  }}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:CHROME_PATH,args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
    ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|validation error|invalid shader|uncaptured error/i.test(m.text()))errors.push(m.text().slice(0,650))
  })
  await page.route('**/silueta',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Agua plana</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'silueta')
  const result=await page.evaluate(async({gpu,views})=>{
    const [{T,Fn,vec3,vec4},{randeImage},{buildRande}]=await Promise.all([import('/prueba-puente.js'),
      import('/src/rande-espejo.ts'),import('/src/rande.ts')])
    const renderer=new T.WebGPURenderer({forceWebGL:!gpu})
    await renderer.init()
    if(!!renderer.backend.isWebGPUBackend!==gpu)throw Error('El motor gráfico ha cambiado')
    renderer.outputColorSpace=T.LinearSRGBColorSpace
    const w=480,h=320,camera=new T.PerspectiveCamera(50,w/h,.075,3600)
    renderer.setSize(w,h)
    const flat=new T.Scene(),actual=new T.Scene()
    const mirror=randeImage(),sea=new T.MeshStandardNodeMaterial()
    sea.outputNode=Fn(()=>vec4(vec3(mirror.sample().a),1))()
    const surface=new T.Mesh(new T.PlaneGeometry(5000,5000).rotateX(-Math.PI/2),sea)
    flat.add(surface)
    const paint=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
    paint.outputNode=vec4(1)
    buildRande(actual,[])(27)
    actual.overrideMaterial=paint
    const measure=document.createElement('canvas')
    measure.width=w;measure.height=h
    const ctx=measure.getContext('2d',{willReadFrequently:true})
    async function read(scene,flipped){
      renderer.info.reset()
      renderer.render(scene,camera)
      // Three resets the counters at the next animation tick.
      const calls=renderer.info.render.drawCalls
      const picture=new Image()
      picture.src=renderer.domElement.toDataURL('image/png')
      await picture.decode()
      ctx.setTransform(1,0,0,flipped?-1:1,0,flipped?h:0)
      ctx.drawImage(picture,0,0)
      return {image:measure.toDataURL('image/png'),rgba:ctx.getImageData(0,0,w,h).data,calls}
    }
    const frames=[]
    for(const [id,{ojo,mira,fov}] of Object.entries(views)){
      const [x,y,z]=ojo
      camera.fov=fov
      camera.updateProjectionMatrix()
      camera.position.set(x,y,z)
      camera.lookAt(...mira)
      surface.position.set(x,0,z)
      mirror.update(x,z,2,0,0)
      const test=await read(flat,false)
      camera.position.set(x,-y,z)
      camera.lookAt(mira[0],-mira[1],mira[2])
      const mesh=await read(actual,true)
      // Mask out pixels above the horizon. An inverted camera sees the
      // underwater footings there but no ray from the observer meets water.
      const tilt=Math.atan2(mira[1]-y,Math.hypot(mira[0]-x,mira[2]-z))
      const first=Math.max(0,Math.ceil(h*(.5+.5*Math.tan(tilt)/Math.tan(fov*Math.PI/360))))
      let joint=0,union=0,real=0,model=0
      for(let i=first*w;i<w*h;i++){
        const a=test.rgba[4*i]>121,b=mesh.rgba[4*i]>120
        if(a)model++
        if(b)real++
        if(a&&b)joint++
        if(a||b)union++
      }
      frames.push({id,first,real,model,joint,union,overlap:joint/Math.max(1,union),calls:test.calls,
        actual:mesh.image,estimate:test.image})
    }
    if(gpu)await renderer.backend.device.queue.onSubmittedWorkDone()
    return frames
  },{gpu,views:Object.fromEntries(names.map(n=>[n,vistas[n]]))})
  const series=[]
  for(const {actual,estimate,...data} of result){
    for(const [suffix,url] of [['malla',actual],['reflejo',estimate]]){
      await writeFile(join(out,data.id+'-'+suffix+'.png'),Buffer.from(url.split(',')[1],'base64'))
    }
    series.push(data)
    console.log(data.id,data.real,data.model,data.overlap.toFixed(3),data.calls)
  }
  await writeFile(join(out,'resultado.json'),JSON.stringify({gpu,series,errors},null,2)+'\n')
  assert.deepEqual(errors,[])
  for(const view of series){
    assert.ok(view.model>0&&view.real>0,'Falta silueta en '+view.id)
    assert.equal(view.calls,1,'Se esperaba un dibujo de agua en '+view.id)
    // La máscara omite tirantes delgados, accesos sobre tierra y coches.
    // Una banda sin los pilares o el pie anterior no alcanzan este mínimo.
    assert.ok(view.overlap>=(view.id==='cimbra'?.83:.78),'Silueta desplazada en '+view.id)
  }
}finally{
  await browser?.close()
  await server.close()
}
