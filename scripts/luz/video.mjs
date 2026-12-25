// Fotogramas de un barco con su tripulación bajo un cielo, de cerca y de lejos,
// para comparar la luz y las sombras antes y después de un cambio.
//
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   node scripts/luz/video.mjs /tmp/luz                     JPEG numerados por toma
//   WEBGPU=1 FRAMES=2 node scripts/luz/video.mjs /tmp/x     prueba corta con WebGPU
//
// Variables: RIA_DEV_PORT (5191), SIZE (1280x720), CALIDAD (2), FRAMES (por toma),
// TOMAS (nombres separados por comas), LUZ (sunset), BARCO (j80), RUMBO (200),
// AZ (acimut de la cámara), CHROME_PATH.
// Dibuja por software: sirve para ver la imagen, no mide fluidez.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const light=process.env.LUZ||'sunset'
// Heading south-west with the wind from the west: a low sun in the west
// lights the windward side, where the crew sits, and the sails fall away
// behind. For a sun in the east, RUMBO=20 and the wind turns with it.
const boat=process.env.BARCO||'j80',heading=+(process.env.RUMBO||200)
// Camera distances are those of the J/80, scaled to the length of each boat.
const size={j80:1,oceanis:1.35,ilca:.6,cat16:.7}[boat]||1
const turn=heading-200
const scenes=[
  {name:'cerca',az:112,dist:5.2,height:2.3,aim:1.3,turn:1.6},
  {name:'lejos',az:62,dist:21,height:3.2,aim:4.6,turn:1.2},
  {name:'banera',az:208,dist:4.6,height:3.1,aim:.9,turn:1.2}
].map(f=>({...f,light,boat,start:'Vigo · Náutico',heading,wind:9,frames:120,az:f.az+turn,
  dist:f.dist*size,height:f.height*size,aim:f.aim*size}))
const gpu=process.env.WEBGPU==='1'
const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number)
const out=(process.argv[2]||'/tmp/luz').replace(/\/?$/,'/')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(600000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,300)))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
await page.route('**/luz',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/luz')
const backend=await page.evaluate(async()=>{
  const [{makeScene},S,{departureState,starts}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts')])
  const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer)
  let depth=0,cam,s,w,f
  renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&scene===env.scene){
      c.up.set(0,1,0);c.position.set(...cam.p);c.lookAt(...cam.t)
      c.fov=f.fov||46;c.zoom=1;c.near=.2;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{depth--}
  }
  const rad=Math.PI/180
  function draw(){
    const az=(f.az+(s.time-f.t0)*f.turn)*rad
    cam={p:[s.x-f.dist*Math.sin(az),f.height,s.z+f.dist*Math.cos(az)],t:[s.x,f.aim,s.z]}
    env.ferry(s.time,true,1,true,w)
    env.draw(s,0,false,false,S.loadRatio(s,w),false,true,true,false,undefined,false,undefined,'capitan',false,w)
  }
  window.open=(scene,quality)=>{
    f=scene
    const from=starts.find(x=>x.name===f.start)
    s=departureState(f.boat,from)
    w={...S.defaults(),wind:f.wind,from:(f.heading+65)%360,sheet:28}
    s.heading=f.heading
    env.quality(quality);env.change(f.light);env.aim(undefined);env.helmView(false,()=>{})
    const x=s.x,z=s.z
    // Let the boat take its heel and its speed before the first frame.
    for(let i=0;i<20*60;i++){S.step(s,w,1/60,env.tide.level);s.heading=f.heading;s.x=x;s.z=z}
    f.t0=s.time
    draw()
  }
  window.frame=dt=>{
    for(let i=0;i<4;i++){S.step(s,w,dt/4,env.tide.level);s.heading=f.heading}
    draw()
    return renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
  }
  window.cost=()=>({calls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles})
  return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL'
})
console.log('motor',backend)
const quality=+(process.env.CALIDAD||2)
const only=process.env.TOMAS?.split(',')
for(const base of scenes){
  if(only&&!only.includes(base.name))continue
  const scene=process.env.AZ?{...base,az:+process.env.AZ}:base
  await mkdir(out+scene.name,{recursive:true})
  await page.evaluate(([f,q])=>window.open(f,q),[scene,quality])
  // Models, clothes and textures arrive late.
  await page.waitForTimeout(9000)
  const total=+(process.env.FRAMES||scene.frames),t=Date.now()
  for(let i=0;i<total;i++){
    await writeFile(out+scene.name+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(await page.evaluate(()=>window.frame(1/24)),'base64'))
  }
  console.log(scene.name,total,'fotogramas',Math.round((Date.now()-t)/1000)+' s',JSON.stringify(await page.evaluate(()=>window.cost())))
}
console.log('errores',JSON.stringify(errors))
await browser.close()
