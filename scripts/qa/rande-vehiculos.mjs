// Escena real, una sola toma a la vez. BASE carga el puente anterior
// en Vite para comparar sin cambiar de rama ni reescribir las fuentes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {inspectFrame} from './rande-imagen.mjs'

const [out,...chosen]=process.argv.slice(2),gpu=process.env.WEBGPU==='1'
assert.ok(out,'Indica la carpeta de salida')
const [width,height]=(process.env.SIZE||'960x540').split('x').map(Number)
const base=process.env.BASE
if(base)assert.match(base,/^[a-f0-9]{7,40}$/i)
const previous=base&&['src/rande.ts','src/night-lights.ts'].map(path=>({
  path,code:execFileSync('git',['show',base+':'+path],{encoding:'utf8'})
}))
const t=28.21234
const shots={
  mar:['noon',t,[75,2.3,152],[13,49.9,18],4.3],
  galibo:['night',t,[75,2.3,152],[13,49.9,18],4.3],
  atardecer:['afternoon',t,[-85,2.35,188],[13,49.8,18],4.1],
  noche:['night',t,[-85,2.35,188],[13,49.8,18],4.1],
  camion:['noon',t,[24,55.6,33],[13,50.3,18],22],
  faros:['night',t,[24,55.6,33],[13,50.3,18],22],
  coche:['noon',17.25,[17,53.1,27],[10.4,49.25,18],18,45],
  piloto:['night',17.25,[4,53.1,27],[10.4,49.25,18],18,45],
  calzada:['noon',25.98,[345,50.1,-4.1],[-55,125,-11],36,1],
  caravana:['night',25.98,[345,50.1,-4.1],[-55,125,-11],36,1],
  // «Rande bridge (3)» de Joseolgon. EXIF indica 70 mm equivalentes.
  // Ajuste visual de los dos pórticos y del turismo blanco. La altura
  // estimada es de 3,29 m sobre la rasante de la aproximación sur.
  referencia:['afternoon',19.53,[474,48.2,-4.95],[0,102.4,20.5],2*Math.atan(12/70)*180/Math.PI,8]
}
for(let i=0;i<6;i++)shots['paso-'+i]=['afternoon',t+(i-2.5)/12,[13,53,45],[13,50.3,18],22]
if(process.env.CALZADA==='1')Object.assign(shots,(await import('./rande-calzada-vistas.mjs')).views)
await mkdir(out,{recursive:true})
const cacheDir=await mkdtemp(resolve(out,'.vite-'))
const server=await createServer({configFile:false,cacheDir,
  plugins:previous?[{name:'rande-base',enforce:'pre',load(id){
    return previous.find(p=>id.endsWith('/'+p.path))?.code
  }}]:[],
  optimizeDeps:{entries:['src/scene.ts','src/sim.ts'],include:['three/webgpu','three/tsl']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}}),errors=[]
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|THREE.TSL:|GL_INVALID/i.test(m.text())){
      console.error(m.text().slice(0,400))
      errors.push(m.text())
    }
  })
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/tablero?*',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}</style><title>Tráfico de Rande</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'tablero?mapa=rias'+(gpu?'':'&motor=webgl'))
  const backend=await page.evaluate(async()=>{
    const [{makeScene},S,{roadTraffic,trafficX},{geographicPoint},{presets}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/rande-traffic.ts'),
      import('/src/terrain.ts'),import('/src/sky-studies.ts')])
    const env=await makeScene(),bridge=env.scene.getObjectByName('Rande · recreación aproximada')
    const cars=bridge.children.find(m=>m.count===roadTraffic.length*2&&m.instanceMatrix)
    const world=p=>bridge.localToWorld(bridge.position.clone().set(...p))
    const s=S.start('oceanis'),w={...S.defaults(),wind:10}
    const boat=world([0,0,244])
    Object.assign(s,{x:boat.x,z:boat.z,speed:0})
    let previous,eye,aim,fov,lens
    env.quality(2)
    env.tide.set(0)
    env.film(camera=>{
      lens=camera
      camera.position.copy(world(eye))
      camera.up.set(0,1,0)
      camera.lookAt(world(aim))
      camera.fov=fov
      camera.zoom=1
      camera.near=.15
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
    })
    window.take=([light,time,origin,target,angle,id=44])=>{
      eye=origin
      aim=target
      fov=angle
      if(previous!==light)env.change(previous=light)
      s.time=time
      env.ferry(time,true,1,true,w)
      env.draw(s,0,false,false,.2,false,true,true,false,undefined,false,undefined,'capitan',false,w)
      const pixels=env.backend==='WebGPU'?env.canvas.toDataURL('image/jpeg',.96):undefined
      const car=roadTraffic[id],matrix=bridge.matrix.clone()
      cars.getMatrixAt(id*2,matrix)
      const [x,y,z]=bridge.position.clone().setFromMatrixPosition(matrix).toArray()
      // Centros de los dos faros y de los dos gálibos de la caja. La
      // matriz proyectada sirve para buscar su luz en los píxeles reales.
      const project=(slot,p)=>{
        cars.getMatrixAt(id*2+slot,matrix)
        const q=bridge.position.clone().set(...p).applyMatrix4(matrix).applyMatrix4(cars.matrixWorld).project(lens)
        return [Math.round((1+q.x)*innerWidth/2),Math.round((1-q.y)*innerHeight/2)]
      }
      const lights=[-1,1].map(side=>({
        front:project(0,[.497,-.094,.37*side]),back:project(1,[-.5,.456,.453*side])
      }))
      // Bajo el tirador, que divide el paño rojo en dos manchas.
      const door=project(0,[.396,.482,.454])
      const from=world(eye),look=world(aim).sub(from)
      const view={...geographicPoint(from.x,from.z),y:from.y,utc:presets[light].utc,fov,
        heading:(360+Math.atan2(look.x,-look.z)/S.rad)%360}
      return {pixels,x,y,z,lights,door,view,expected:trafficX(car.start,car.speed,time),lane:car.z,matrices:cars.instanceMatrix.version,
        night:env.scene.getObjectByName('Luces de la noche').visible,stats:env.stats()}
    }
    return env.backend
  })
  console.log(backend,width,height)
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  const frames={}
  let last,tracking
  for(const name of chosen.length?chosen:Object.keys(shots)){
    const shot=shots[name]
    assert.ok(shot,'Toma desconocida '+name)
    const h=name==='referencia'?Math.round(width*2/3):height
    if(page.viewportSize().height!==h){
      await page.setViewportSize({width,height:h})
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
    }
    if(!last){
      await page.evaluate(s=>window.take(s),shot)
      await page.waitForLoadState('networkidle')
    }
    const {pixels,...info}=await page.evaluate(s=>window.take(s),shot)
    assert.equal(info.night,shot[0]==='night')
    assert.ok(Math.abs(info.x-info.expected)<.0001&&Math.abs(info.z-info.lane)<.0001,'Desfase en '+name)
    if(last?.shot[1]===shot[1])assert.equal(last.info.matrices,info.matrices)
    const bytes=pixels?Buffer.from(pixels.split(',')[1],'base64'):await page.screenshot({type:'jpeg',quality:96})
    const measure=await inspectFrame(page,bytes,true)
    assert.ok(measure.colours>=12&&measure.contrast>3,'No se ve la escena en '+name)
    if(name.startsWith('paso-')&&!base){
      // A esta altura el tirante cruza el cristal y deja visible la
      // puerta roja. Medirla evita dar por bueno un fotograma retrasado.
      measure.door=await page.evaluate(async({data,y})=>{
        const image=new Image()
        image.src='data:image/jpeg;base64,'+data
        await image.decode()
        const ctx=new OffscreenCanvas(image.width,1).getContext('2d')
        ctx.drawImage(image,0,-y)
        const rgb=ctx.getImageData(0,0,image.width,1).data
        let middle=0,best=0,run=0
        for(let i=0;i<rgb.length;i+=4){
          const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
          run=r>140&&r-g>65&&r-b>75?run+1:0
          if(run>best){
            best=run
            middle=i/4-(run-1)/2
          }
        }
        return middle
      },{data:bytes.toString('base64'),y:info.door[1]})
      assert.ok(Math.abs(measure.door-info.door[0])<width*.008,'Falta la cabina en '+name+' '+measure.door+' frente a '+info.door)
      if(tracking)assert.ok(Math.abs((measure.door-tracking.x)-(info.door[0]-tracking.projected))<width*.006)
      tracking={x:measure.door,projected:info.door[0]}
    }
    if(name==='noche'||name==='faros'){
      const rear=name==='noche',points=info.lights.map(p=>rear?p.back:p.front)
      measure.lamps=await page.evaluate(async({data,points,rear})=>{
        const image=new Image()
        image.src='data:image/jpeg;base64,'+data
        await image.decode()
        const ctx=new OffscreenCanvas(13,13).getContext('2d',{willReadFrequently:true})
        return points.map(([x,y])=>{
          ctx.drawImage(image,6-x,6-y)
          const rgb=ctx.getImageData(0,0,13,13).data
          let n=0
          for(let i=0;i<rgb.length;i+=4){
            const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
            if(rear?r>150&&r-g>55&&r-b>55:Math.min(r,g,b)>180)n++
          }
          return n
        })
      },{points,rear,data:bytes.toString('base64')})
      if(!base)assert.ok(measure.lamps.every(n=>n>1),'Luz ausente en '+name+' '+JSON.stringify({points,measure}))
    }
    if(last)assert.ok(!bytes.equals(last.bytes),'Se ha repetido el fotograma '+name)
    last={bytes,shot,info}
    frames[name]={shot,info,measure,width,height:h}
    await writeFile(join(out,name+'.jpg'),bytes)
    console.log(name,'x =',info.x,measure)
  }
  await writeFile(join(out,'datos.json'),JSON.stringify({base,backend,width,height,frames,errors},null,2)+'\n')
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
  await rm(cacheDir,{recursive:true,force:true})
}
