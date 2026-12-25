// Fotogramas de amanecer, niebla y tormenta con cámara libre, para montar un vídeo.
//
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   node scripts/tiempo/video.mjs /tmp/tiempo               JPEG numerados por escena
//   WEBGPU=1 FRAMES=3 node scripts/tiempo/video.mjs /tmp/x  prueba corta con WebGPU
//
// Variables: RIA_DEV_PORT (5191), SIZE (960x540), CALIDAD (2), FRAMES (por escena),
// ESCENAS (nombres separados por comas), CLOCK (segundo del reloj en que empieza), CHROME_PATH.
// Dibuja por software: sirve para ver la imagen, no mide fluidez.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const scenes=[
  {name:'amanecer',light:'dawn',start:'Vigo · Náutico',heading:20,wind:11,az:80,dist:20,height:3,aim:6,frames:120},
  {name:'niebla',light:'fog',start:'Vigo · Náutico',heading:20,wind:8,az:100,dist:22,height:3.2,aim:7,frames:132},
  // Strikes of the game clock in these takes: 41.9 s (535 m, bearing 208),
  // 49.4 s (756 m, behind the camera), 61.3 s (616 m, bearing 74) and
  // 69.9 s (inside the cloud). The camera looks along `az`.
  {name:'tormenta',light:'storm',start:'Vigo · Náutico',heading:20,wind:20,az:196,dist:17,height:2.6,aim:6,clock:38,frames:432},
  {name:'tormenta-mar',light:'storm',start:'Boca de la ría',heading:262,wind:21,az:66,dist:12,height:2.2,aim:4,clock:57.5,frames:432}
]
const gpu=process.env.WEBGPU==='1'
const [width,height]=(process.env.SIZE||'960x540').split('x').map(Number)
const out=(process.argv[2]||'/tmp/tiempo').replace(/\/?$/,'/')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(600000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,300)))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
await page.route('**/tiempo',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/tiempo')
const backend=await page.evaluate(async()=>{
  const [{makeScene},S,{departureState,starts},{gusting}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/storm.ts')])
  const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer)
  let depth=0,cam,s,w,f
  renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&scene===env.scene){
      c.up.set(0,1,0);c.position.set(...cam.p);c.lookAt(...cam.t)
      c.fov=52;c.zoom=1;c.near=.2;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{depth--}
  }
  const rad=Math.PI/180
  function draw(){
    const az=(f.az+(s.time-f.t0)*1.2)*rad
    cam={p:[s.x-f.dist*Math.sin(az),f.height,s.z+f.dist*Math.cos(az)],t:[s.x,f.aim,s.z]}
    env.ferry(s.time,true,1,true,w)
    env.draw(s,0,false,false,S.loadRatio(s,w),false,true,true,false,undefined,false,undefined,'capitan',false,w)
  }
  window.open=(scene,quality)=>{
    f=scene
    const from=starts.find(x=>x.name===f.start)
    s=departureState('j80',from)
    w={...S.defaults(),wind:f.wind,from:(f.heading+65)%360,sheet:28}
    s.heading=f.heading
    env.quality(quality);env.change(f.light);env.mist(f.bank??0);env.aim(undefined);env.helmView(false,()=>{})
    const x=s.x,z=s.z
    // Let the boat take its heel and its speed before the first frame.
    for(let i=0;i<20*60;i++){S.step(s,w,1/60,env.tide.level);s.heading=f.heading;s.x=x;s.z=z}
    if(f.clock)s.time=f.clock
    f.calm=f.wind
    f.t0=s.time
    draw()
  }
  window.frame=dt=>{
    // The game makes the chosen wind gust under the storm.
    if(f.light==='storm')w.wind=gusting(f.calm,s.time)
    for(let i=0;i<4;i++){S.step(s,w,dt/4,env.tide.level);s.heading=f.heading}
    draw()
    return renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
  }
  return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL'
})
console.log('motor',backend)
const quality=+(process.env.CALIDAD||2)
const only=process.env.ESCENAS?.split(',')
const clock=+(process.env.CLOCK||0)
for(const scene of scenes){
  if(only&&!only.includes(scene.name))continue
  await mkdir(out+scene.name,{recursive:true})
  await page.evaluate(([f,q])=>window.open(f,q),[{...scene,...(clock?{clock}:{}),bank:+(process.env.BANCO||0)},quality])
  // Models, clothes and textures arrive late.
  await page.waitForTimeout(9000)
  const total=+(process.env.FRAMES||scene.frames),t=Date.now()
  for(let i=0;i<total;i++){
    await writeFile(out+scene.name+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(await page.evaluate(()=>window.frame(1/24)),'base64'))
  }
  console.log(scene.name,total,'fotogramas',Math.round((Date.now()-t)/1000)+' s')
}
console.log('errores',JSON.stringify(errors))
await browser.close()
