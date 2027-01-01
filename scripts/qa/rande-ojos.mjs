// The grey model uses the same pose, solver and index buffer as the game.
// Scenes below the bridge also exercise the actual camera and cinema switch.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {photograph,rendered} from './rande-imagen.mjs'

const [out,...requested]=process.argv.slice(2)
assert.ok(out,'Indica la carpeta de destino')
const gpu=process.env.WEBGPU==='1',clay=process.env.ARCILLA==='1',eye=Number(process.env.OJOS||1.61)
const [width,height]=(process.env.SIZE||'1120x630').split('x').map(Number)
assert.ok(eye>=1.51&&eye<=1.76)
const low=-.83*180/Math.PI
const people=['capitan','gabi','infiesta','patoso','pirata','nemo']
const shots={frente:['capitan',0,0],abajo:['capitan',0,-32],lateral:['capitan',66,low],
  escora:['capitan',-56,low,-1],popa:['capitan',175,15],arriba:['capitan',-175,1.46*180/Math.PI],
  cine:['capitan',0,-32,1,'vista'],vuelo:['capitan',0,-32,1,'seguir'],vuelta:['capitan',0,-32],
  frenteBabor:['capitan',0,0,-1]}
for(const id of people){
  shots[id]=[id,0,low]
  shots[id+'Babor']=[id,-28,low,-1]
  shots[id+'Costado']=[id,92,low]
}
const names=requested.length?requested:clay?people:Object.keys(shots).slice(0,9)
const root=process.env.OJOS_ROOT||process.cwd()
await mkdir(out,{recursive:true})
const server=await createServer({root,configFile:false,cacheDir:'node_modules/.vite-ojos-'+(clay?'arcilla':'juego'),
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'ojos-three',resolveId(id){if(id==='/ojos-three.js')return id},
    load(id){if(id==='/ojos-three.js')return "export * from 'three/webgpu'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
    ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader',
      '--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/mirada?*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'mirada?ojos='+eye)
  const backend=await page.evaluate(async({gpu,clay,eye})=>{
    const [S,{departureState,starts,rande},{bodyFor,parseBody},{handsFor,onFeet,parseHands}]=await Promise.all([
      import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts'),import('/src/crew-stand.ts')])
    const at=starts.find(p=>p.name==='Puente de Rande'),heading=rande.bearing-90,a=heading*S.rad
    function approach(side){
      const s=departureState('oceanis',at),w={...S.defaults(),wind:12,from:side>0?175:2*heading-175,sheet:39}
      for(let i=0;i<60*45;i++){s.heading=heading;S.step(s,w,1/60)}
      Object.assign(s,{heading,time:27,x:rande.x-97*Math.sin(a),z:rande.z+97*Math.cos(a)})
      if(s.post!==side)throw new Error('La rueda ocupada no coincide con el viento')
      return {s,w}
    }
    const meta=c=>({xyz:c.position.toArray(),near:c.near,fov:c.fov})
    const backend=r=>'isWebGPUBackend' in r.backend?'WebGPU':'WebGL 2'
    if(clay){
      const [T,{wheelEyes},{skipperPose}]=await Promise.all([import('/ojos-three.js'),import('/src/cameras.ts'),import('/src/skipper.ts')])
      const renderer=new T.WebGPURenderer({forceWebGL:!gpu,antialias:true})
      await renderer.init()
      renderer.setSize(innerWidth,innerHeight)
      document.body.append(renderer.domElement)
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(98,innerWidth/innerHeight,.07,30)
      const sun=new T.DirectionalLight(0xfff4eb,2.2)
      sun.position.set(-.3,.75,-1)
      scene.add(sun,new T.HemisphereLight(0xffffff,0x94a4ba,1))
      scene.background=new T.Color(0x264456)
      const cloth=new T.MeshStandardMaterial({color:0xaaaaaa,side:T.DoubleSide})
      const crew=new Map()
      window.shot=async([id,yaw,pitch,side=1])=>{
        const {s}=approach(side)
        if(!crew.has(id)){
          const blob=async suffix=>(await fetch('/tripulacion/'+id+suffix+'.bin')).arrayBuffer()
          const body=parseBody(await blob('')),hands=parseHands(await blob('-manos'))
          const actor=onFeet(id,{...body,material:()=>cloth},hands,true)
          actor.firstPerson(true)
          scene.add(actor.group)
          crew.set(id,actor)
        }
        for(const [name,actor] of crew)actor.group.visible=id===name
        const pose=skipperPose(s,0,false,true)
        crew.get(id).solve(pose.frames,pose.shafts)
        const lens=wheelEyes(pose.frames[1].p,camera.aspect,yaw*S.rad,pitch*S.rad,eye)
        camera.position.set(...lens.eye)
        camera.rotation.set(0,0,s.heel*S.rad*.5,'ZXY')
        camera.rotateY(-yaw*S.rad)
        camera.rotateX(T.MathUtils.clamp(lens.pitch+pitch*S.rad,-1.45,1.45))
        camera.near=lens.near
        camera.fov=lens.fov
        camera.updateProjectionMatrix()
        renderer.render(scene,camera)
        return {...meta(camera),heel:s.heel,pixels:renderer.domElement.toDataURL('image/jpeg',.94)}
      }
      return backend(renderer)
    }
    const [{makeScene},{CinemaLens}]=await Promise.all([import('/src/scene.ts'),import('/src/cinema-lens.ts')])
    const env=await makeScene(),lens=new CinemaLens()
    env.quality(2)
    env.change('afternoon')
    env.helmView(true,()=>{})
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    let camera,first=true
    env.film(c=>{camera=c})
    window.shot=async([id,yaw,pitch,side=1,rig])=>{
      const {s,w}=approach(side)
      for(let i=0;i<160;i++){
        if(bodyFor(id)&&handsFor(id))break
        await wait(200)
      }
      if(!bodyFor(id)||!handsFor(id))throw new Error('Falta un recurso de '+id)
      env.orient(yaw,pitch)
      env.ferry(s.time,true,1,true,w)
      const draw=()=>env.draw(s,0,true,false,S.loadRatio(s,w),false,true,false,false,undefined,false,undefined,id,false,w)
      if(first){
        first=false
        draw()
        await wait(1800)
      }
      if(rig)lens.switchRig(rig,s)
      env.viewfinder(rig?lens:undefined)
      await new Promise(requestAnimationFrame)
      draw()
      const pixels=gpu?env.canvas.toDataURL('image/jpeg',.94):undefined
      const actor=env.scene.getObjectByName('De pie · '+id),visor=actor.parent.getObjectByName('A la rueda')
      return {...meta(camera),heel:s.heel,pixels,stats:env.stats(),first:!!visor?.visible,full:actor.layers.isEnabled(0)}
    }
    return env.backend
  },{gpu,clay,eye})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const name of names){
    assert.ok(shots[name],name)
    const {pixels,...data}=await page.evaluate(shot=>window.shot(shot),shots[name])
    const path=join(out,name+(gpu?'-gpu':'-gl'))
    if(clay)await writeFile(path+'.jpg',Buffer.from(pixels.split(',')[1],'base64'))
    else{
      assert.equal(data.first,name!=='vuelo')
      assert.equal(data.full,!data.first)
      if(gpu)await rendered(page,path+'.jpg',pixels)
      else await photograph(page,path+'.jpg')
    }
    await writeFile(path+'.json',JSON.stringify({backend,eye,width,height,clay,shot:shots[name],...data},null,2))
    console.log(name,data.heel,data.stats||'arcilla')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
