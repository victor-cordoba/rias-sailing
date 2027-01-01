// Inspect the J/80's tiller, handover and resting hand against the same deck.
// CANA_ROOT may point to an earlier version of the game.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {photograph,rendered} from './rande-imagen.mjs'

const [out,mode='arcilla',...views]=process.argv.slice(2)
assert.ok(out&&['arcilla','juego'].includes(mode),'Indica carpeta y arcilla o juego')
// Sailor, side, tiller setting, lens and vertical tilt in degrees.
const shots={
  cana:['capitan',1,0,'cana'],abajo:['capitan',1,0,'cana',-34],aboard:['capitan',1,0,'aboard'],
  eje:['capitan',1,0],babor:['capitan',-1,0],cerca:['capitan',1,1],lejos:['capitan',1,-1],
  descansa:['capitan',1,0,'rodilla'],libre:['capitan',-1,0,'rodilla'],
  ...Object.fromEntries(Array.from({length:97},(_,i)=>['paso'+i,['capitan',1-i/48,0,'popa']])),
  cinco:['capitan',17/48,-.1,'botavara'],menosCinco:['capitan',-17/48,.1,'botavara'],
  perfil:['capitan',17/48,-.1,'perfil'],
  medio:['capitan',0,0],nemo:['nemo',1,0],gabi:['gabi',1,0],
  infiesta:['infiesta',-1,0],pirata:['pirata',1,0],patoso:['patoso',-1,0],
  trailer:['capitan',1,0,'trailer'],vuelta:['capitan',1,0]
}
const gpu=process.env.WEBGPU==='1',clay=mode==='arcilla'
const names=views.length?views:['cana','abajo','eje','babor','descansa','libre','medio']
const [width,height]=(process.env.SIZE||'944x531').split('x').map(Number)
await mkdir(out,{recursive:true})
const server=await createServer({root:process.env.CANA_ROOT||process.cwd(),configFile:false,
  // Loading the hand first and the rest of the scene afterwards can make
  // Vite split the shader stack between two differently optimised copies.
  optimizeDeps:{include:['three/webgpu','three/tsl','three/addons/loaders/GLTFLoader.js',
    'three/addons/libs/meshopt_decoder.module.js','three/examples/jsm/utils/BufferGeometryUtils.js']},
  cacheDir:'node_modules/.vite-cana-'+mode+(gpu?'-gpu':'-gl'),server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'cana-three',resolveId(id){if(id==='/cana-three.js')return id},
    load(id){if(id==='/cana-three.js')return "export * from 'three/webgpu'"}}]})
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
  await page.route('**/cana',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'cana')
  const backend=await page.evaluate(async({gpu,clay})=>{
    const [T,S,{departureState,starts,rande},{bodyFor},{handsFor},{fingersFor},{skipperPose,buildSkipper}]=await Promise.all([
      import('/cana-three.js'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts'),
      import('/src/crew-stand.ts'),import('/src/crew-fingers.ts'),import('/src/skipper.ts')])
    const [{helmMount,wideField,shoulder},{peineta}]=await Promise.all([import('/src/cameras.ts'),import('/src/crew-gesture.ts')])
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    const heading=rande.bearing-90,a=heading*S.rad
    const setup=side=>{
      const s=departureState('j80',starts.find(p=>p.name==='Puente de Rande'))
      const w={...S.defaults(),wind:12,from:side>0?175:2*heading-175,sheet:39}
      for(let i=0;i<60*45;i++){s.heading=heading;S.step(s,w,1/60)}
      Object.assign(s,{post:side,heading,time:27,x:rande.x-97*Math.sin(a),z:rande.z+97*Math.cos(a)})
      return {s,w}
    }
    let shoot,backend,lens,collar
    if(clay){
      const [{boatLocker},{photosFor}]=await Promise.all([import('/src/player-boat.ts'),import('/src/photo-pack.ts')])
      const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
      await renderer.init()
      photosFor(renderer)
      renderer.setSize(innerWidth,innerHeight)
      document.body.appendChild(renderer.domElement)
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.02,30)
      const boat=new T.Group(),set=boatLocker(boat),skipper=buildSkipper(boat)
      const grey=new T.MeshStandardMaterial({color:0xb8b8b8,roughness:.85,side:T.DoubleSide})
      const lamp=new T.DirectionalLight(0xfffbf5,2.3)
      lamp.position.set(3,5,-4)
      scene.add(boat,lamp,new T.HemisphereLight(0xf7faff,0x8999ac,1.5))
      scene.background=new T.Color(0x223f51)
      backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
      shoot=async(s,helm,id,w)=>{
        const {tiller}=set(s,helm,S.loadRatio(s,w),0,id,true,true,w)
        collar=skipper.update(s,helm,tiller,true,id)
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
      shoot=async(s,helm,id,w,view,tilt)=>{
        env.helmView(view!=='aboard',()=>{})
        env.orient(0,tilt)
        env.film(c=>lens(c,env.scene))
        env.ferry(s.time,true,1,true,w)
        const draw=()=>env.draw(s,helm,true,false,S.loadRatio(s,w),false,true,false,false,undefined,false,undefined,id,false,w)
        if(fresh){fresh=false;draw();await wait(1800)}
        await new Promise(requestAnimationFrame)
        draw()
        return {pixels:gpu?env.canvas.toDataURL('image/jpeg',.95):undefined,stats:env.stats()}
      }
    }
    window.grip=async([id,post,helm,view='mano',tilt=0])=>{
      for(let i=0;i<360;i++){
        const body=bodyFor(id),hands=handsFor(id),fingers=fingersFor(id)
        if(body&&hands&&fingers)break
        await wait(200)
      }
      if(!bodyFor(id)||!handsFor(id)||!fingersFor(id))throw new Error('Recursos de '+id+' '+[!!bodyFor(id),!!handsFor(id),!!fingersFor(id)])
      const {s,w}=setup(post)
      const spar=view==='botavara'||view==='perfil',side=Math.sign(post)
      if(view==='popa'||spar)Object.assign(s,{heel:-8.7*post,boom:spar?5*side:-39*post,time:27+(1-post)*48/60})
      const pose=skipperPose(s,helm)
      const centre=view==='rodilla'?pose.frames[post>0?10:4].p:pose.grip
      peineta(id,view==='trailer'?{t:.87,hand:1,bearing:72,heel:s.heel}:undefined)
      lens=(camera,scene)=>{
        const actor=scene.getObjectByName(({capitan:'O Capitán do Carallo',nemo:'Capitán Nemo',gabi:'Gabi',
          infiesta:'Infiesta',pirata:'Pirata Fracasado',patoso:'Grumete Patoso'})[id])
        if(!actor||!actor.children.some(o=>o.isSkinnedMesh&&o.visible))throw new Error('Falta la malla de '+id)
        if(view==='cana'||view==='aboard'){
          if(!clay)return
          const mount=helmMount('j80',s.boom)
          const aboard=view==='aboard'
          camera.position.set(...(aboard?shoulder(collar.p):mount.eye))
          camera.up.set(0,1,0)
          camera.rotation.set((aboard?-Math.atan(.11):mount.pitch)+tilt*S.rad,0,0)
          camera.near=.16
          camera.fov=aboard?51:wideField(camera.aspect)
          camera.updateProjectionMatrix()
          return
        }
        const stern=view==='popa'
        const offset=view==='trailer'?[.7,.51,-1.1]:stern?[.23,.97,1.05]:post===0?[.26,.23,.41]:[-.18*post,.19,-.23]
        const target=stern?new T.Vector3(0,1.23,2.79):new T.Vector3(...centre)
        if(spar)target.set(.185*side,1.62,2.71)
        const vantage=view==='perfil'?[-.85,.13,.75]:spar?[-.15*side,.16,1.13]:offset
        const eye=target.clone().add(new T.Vector3(...vantage))
        if(view==='trailer')target.y+=.21
        camera.position.copy(actor.localToWorld(eye))
        camera.up.set(0,1,0).applyQuaternion(actor.getWorldQuaternion(new T.Quaternion()))
        camera.lookAt(actor.localToWorld(target))
        camera.near=.018
        camera.fov=view==='trailer'?60:stern?54:spar?46:38
        camera.updateProjectionMatrix()
      }
      return {...await shoot(s,helm,id,w,view,tilt),centre,heel:s.heel}
    }
    return backend
  },{gpu,clay})
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const name of names){
    assert.ok(shots[name],name)
    const {pixels,...info}=await page.evaluate(shot=>window.grip(shot),shots[name])
    const path=join(out,name+(gpu?'-gpu':'-gl'))
    if(clay)await writeFile(path+'.jpg',Buffer.from(pixels.split(',')[1],'base64'))
    else if(gpu)await rendered(page,path+'.jpg',pixels)
    else await photograph(page,path+'.jpg')
    await writeFile(path+'.json',JSON.stringify({backend,width,height,mode,shot:shots[name],...info},null,2))
    console.log(name,info.stats||mode)
  }
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors)
  await browser?.close()
  await server.close()
}
