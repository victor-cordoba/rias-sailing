// Isolate a grip in grey or take the same lens to the sailing game.
// MANOS_ROOT can point at a checkout with the earlier wrists.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {photograph,rendered} from './rande-imagen.mjs'

const [out,mode='arcilla',...views]=process.argv.slice(2)
assert.ok(out&&['arcilla','juego'].includes(mode),'Indica carpeta y arcilla o juego')
// Sailor, station, wheel radians, hand, lens. Both holds bracket a return
// through the same point on the rim, so the finger differences can be seen.
const shots={
  apoyo:['capitan',1,0,1],giro:['capitan',1,.12,1],recoge:['capitan',1,.32,1],cierra:['capitan',1,.55,1],
  palma:['capitan',1,0,1,'debajo'],cambio:['capitan',1,.32,1,'debajo'],
  babor:['capitan',-1,0,-1],zurda:['capitan',-1,-.32,-1],gabi:['gabi',1,0,1],gabiAbre:['gabi',1,.32,1],
  patoso:['patoso',-1,0,-1],nemo:['nemo',1,0,1],pirata:['pirata',-1,-.32,-1],infiesta:['infiesta',1,.32,1],
  // Vista interior de las horquillas. 22 % de mando pone el dedo medio
  // de Patoso sobre la bifurcación que más penetraba en la piel.
  radioCapitan:['capitan',1,0,1,'radio'],radioBabor:['capitan',-1,0,-1,'radio'],
  radioPatoso:['patoso',1,2.36*.22,1,'radio'],radioIzquierda:['patoso',1,2.36*.22,-1,'radio'],
  ojos:['capitan',1,0,1,'ojos'],maniobra:['capitan',1,.32,1,'ojos'],
  // Un punto de timón a 12° de escora. Mismo instante y óptica que el
  // barrido CPU de tests/oceanis-puesto.test.mjs, sin mover la mirada.
  antesRelevo:['capitan',1,2.36*.65,1,'ojos',0,0,12],
  trasRelevo:['capitan',1,2.36*.66,1,'ojos',0,0,12],
  cuello:['capitan',1,-2.36,1,'ojos',90,-47.56,24],
  alCostado:['nemo',1,-2.36,1,'ojos',90,-47.56],gabiCostado:['gabi',1,-2.36,1,'ojos',90,-47.56],
  infiestaCostado:['infiesta',-1,2.36,-1,'ojos',-90,-47.56],
  trailer:['capitan',1,0,1,'trailer'],vuelta:['capitan',1,0,1],
  sale:['capitan',.68,0,1,'fuera'],entra:['capitan',-.68,0,-1,'fuera']
}
const gpu=process.env.WEBGPU==='1',clay=mode==='arcilla'
const names=views.length?views:['apoyo','giro','recoge','cierra','palma','cambio','babor','zurda','gabi','gabiAbre']
const [width,height]=(process.env.SIZE||'944x531').split('x').map(Number)
const heightMetres=Number(process.env.OJOS||1.61)
assert.ok(heightMetres>=1.51&&heightMetres<=1.76)
await mkdir(out,{recursive:true})
const server=await createServer({root:process.env.MANOS_ROOT||process.cwd(),configFile:false,
  // Loading the hand first and the rest of the scene afterwards can make
  // Vite split the shader stack between two differently optimised copies.
  optimizeDeps:{include:['three/webgpu','three/tsl','three/addons/loaders/GLTFLoader.js',
    'three/addons/libs/meshopt_decoder.module.js','three/examples/jsm/utils/BufferGeometryUtils.js']},
  cacheDir:'node_modules/.vite-manos-'+mode+(gpu?'-gpu':'-gl'),server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'manos-three',resolveId(id){if(id==='/manos-three.js')return id},
    load(id){if(id==='/manos-three.js')return "export * from 'three/webgpu'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/manos?ojos=*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'manos?ojos='+heightMetres)
  const backend=await page.evaluate(async({gpu,clay,heightMetres})=>{
    const [T,S,{departureState,starts,rande},{bodyFor},{handsFor},{fingersFor},{skipperPose,buildSkipper}]=await Promise.all([
      import('/manos-three.js'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts'),
      import('/src/crew-stand.ts'),import('/src/crew-fingers.ts'),import('/src/skipper.ts')])
    const [{wheelEyes},{peineta}]=await Promise.all([import('/src/cameras.ts'),import('/src/crew-gesture.ts')])
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    const heading=rande.bearing-90,a=heading*S.rad
    const setup=side=>{
      const s=departureState('oceanis',starts.find(p=>p.name==='Puente de Rande'))
      const w={...S.defaults(),wind:12,from:side>0?175:2*heading-175,sheet:39}
      for(let i=0;i<60*45;i++){s.heading=heading;S.step(s,w,1/60)}
      Object.assign(s,{post:side,heading,time:27,x:rande.x-97*Math.sin(a),z:rande.z+97*Math.cos(a)})
      return {s,w}
    }
    let shoot,backend,lens,collar,firstPerson=true
    if(clay){
      const [{buildCruiser},{photosFor}]=await Promise.all([import('/src/cruiser.ts'),import('/src/photo-pack.ts')])
      const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
      await renderer.init()
      photosFor(renderer)
      renderer.setSize(innerWidth,innerHeight)
      document.body.appendChild(renderer.domElement)
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.02,30)
      const boat=new T.Group(),wheel=new T.Group(),boom=new T.Group()
      boat.add(wheel,boom)
      boom.position.set(0,2.62,-1.1)
      const steer=buildCruiser(boat,wheel,boom),skipper=buildSkipper(boat)
      const grey=new T.MeshStandardMaterial({color:0xb8b8b8,roughness:.85,side:T.DoubleSide})
      const lamp=new T.DirectionalLight(0xfffbf5,2.3)
      lamp.position.set(3,5,-4)
      scene.add(boat,lamp,new T.HemisphereLight(0xf7faff,0x8999ac,1.5))
      scene.background=new T.Color(0x223f51)
      backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
      shoot=async(s,helm,id)=>{
        steer(helm,.6,1,0,undefined,s)
        collar=skipper.update(s,helm,wheel,true,id,undefined,firstPerson)
        boat.traverse(o=>{if(o.isMesh){o.material=grey;if(o.isInstancedMesh)o.instanceColor=null}})
        lens(camera,boat)
        await renderer.renderAsync(scene,camera)
        return {pixels:renderer.domElement.toDataURL('image/jpeg',.95)}
      }
    }else{
      const {makeScene}=await import('/src/scene.ts')
      const env=await makeScene()
      backend=env.backend
      env.quality(2)
      env.change('afternoon')
      let fresh=true
      shoot=async(s,helm,id,w,yaw,tilt)=>{
        env.helmView(firstPerson,()=>{})
        env.orient(yaw,tilt)
        env.film(c=>lens(c,env.scene))
        env.ferry(s.time,true,1,true,w)
        const draw=()=>env.draw(s,helm,true,false,S.loadRatio(s,w),false,true,false,false,undefined,false,undefined,id,false,w)
        if(fresh){fresh=false;draw();await wait(1800)}
        await new Promise(requestAnimationFrame)
        draw()
        return {pixels:gpu?env.canvas.toDataURL('image/jpeg',.95):undefined,stats:env.stats()}
      }
    }
    window.grip=async([id,post,angle,hand,view,yaw=0,tilt=-20,heel])=>{
      for(let i=0;i<360;i++){
        const body=bodyFor(id),hands=handsFor(id),fingers=fingersFor(id)
        if(body&&hands&&fingers)break
        await wait(200)
      }
      if(!bodyFor(id)||!handsFor(id)||!fingersFor(id))throw new Error('Recursos de '+id+' '+[!!bodyFor(id),!!handsFor(id),!!fingersFor(id)])
      firstPerson=view!=='trailer'&&view!=='debajo'
      const {s,w}=setup(post),helm=angle/2.36
      if(heel!==undefined)Object.assign(s,{heel:-post*heel,boom:-post*39,time:24})
      const pose=skipperPose(s,helm,false,firstPerson)
      const centre=pose.frames[hand<0?4:10].p
      peineta(id,view==='trailer'?{t:.87,hand:1,bearing:72,heel:s.heel}:undefined)
      lens=(camera,scene)=>{
        const actor=scene.getObjectByName('De pie · '+id)
        if(!actor||!!actor.parent.getObjectByName('A la rueda')?.visible!==firstPerson||actor.layers.isEnabled(0)===firstPerson)
          throw new Error('Postura incorrecta del tripulante en '+(view||'agarrar'))
        if(view==='ojos'){
          if(!clay)return
          const eye=wheelEyes(collar.p,camera.aspect,yaw*S.rad,tilt*S.rad,heightMetres)
          camera.position.set(...eye.eye)
          camera.near=eye.near
          camera.fov=eye.fov
          camera.rotation.set(0,0,s.heel*S.rad*.5,'ZXY')
          camera.rotateY(-yaw*S.rad)
          camera.rotateX(T.MathUtils.clamp(eye.pitch+tilt*S.rad,-1.45,1.45))
          camera.updateProjectionMatrix()
          return
        }
        const offset=view==='radio'?[-hand*.105,-.102,-.169]:view==='debajo'?[hand*.08,-.146,-.203]:view==='fuera'?[hand*.18,.23,-.31]:
          view==='trailer'?[.61,.25,-.87]:[hand*.15,.122,-.19]
        const eye=new T.Vector3(...centre).add(new T.Vector3(...offset))
        const target=new T.Vector3(...centre)
        if(view==='trailer')target.y+=.34
        camera.position.copy(actor.localToWorld(eye))
        camera.up.set(0,1,0).applyQuaternion(actor.getWorldQuaternion(new T.Quaternion()))
        camera.lookAt(actor.localToWorld(target))
        camera.near=.018
        camera.fov=view==='trailer'?61:view==='fuera'?46:34
        camera.updateProjectionMatrix()
      }
      return {...await shoot(s,helm,id,w,yaw,tilt),centre,heel:s.heel}
    }
    return backend
  },{gpu,clay,heightMetres})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const name of names){
    assert.ok(shots[name],name)
    const {pixels,...info}=await page.evaluate(shot=>window.grip(shot),shots[name])
    const path=join(out,name+(gpu?'-gpu':'-gl'))
    if(clay)await writeFile(path+'.jpg',Buffer.from(pixels.split(',')[1],'base64'))
    else if(gpu)await rendered(page,path+'.jpg',pixels)
    else await photograph(page,path+'.jpg')
    await writeFile(path+'.json',JSON.stringify({backend,width,height,heightMetres,mode,shot:shots[name],...info},null,2))
    console.log(name,info.stats||mode)
  }
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors)
  await browser?.close()
  await server.close()
}
