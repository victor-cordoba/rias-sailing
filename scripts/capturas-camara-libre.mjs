// Free camera stills of the J/80 on the dev scene.
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1'
const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:735}})
page.setDefaultTimeout(240000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
await page.route('**/cerca',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
await page.goto('http://127.0.0.1:5173/cerca')
await page.evaluate(async()=>{
  const [{makeScene},{defaults,loadRatio,knot},{departureState,starts},R,T]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/regatta.ts'),import('/node_modules/.vite/deps/three_webgpu.js').catch(()=>import('three/webgpu'))])
  const env=await makeScene()
  window.shot=async(o)=>{
    const race=o.race?R.lineUp():undefined
    const s=race?R.startBoat():departureState('j80',starts[0]),wind={...defaults(),...race&&R.raceWind(0)}
    env.quality(1.5);env.change('afternoon');env.helmView(!!o.inspect,()=>{})
    env.orient(o.orbit??40,o.pitch??0)
    s.boom=o.boom??29;s.heel=o.heel??8;s.time=o.time??2;s.speed=5*knot
    if(o.deck)s.deck=o.deck
    const draw=()=>env.draw(s,o.helm??0,!!o.inspect,false,loadRatio(s,wind),false,true,true,false,undefined,false,race,o.crew??'capitan',false,wind)
    const first=env.renderer.render.bind(env.renderer);let big=0
    env.renderer.render=(sc,c)=>{if(c.isPerspectiveCamera&&c.far>big){big=c.far;window.mainCam=c}return first(sc,c)}
    draw()
    env.renderer.render=first
    if(o.eye){
      // Override the camera in boat coordinates and render again.
      const hook=env.renderer.render.bind(env.renderer)
      env.renderer.render=(scene,c)=>{
        if(c.isPerspectiveCamera&&c===window.mainCam){
          let hull;scene.traverse(n=>{if(!hull&&/Brazolas|Winches J|Inox J/.test(n.name))hull=n.parent})
          if(!hull)return hook(scene,c)
          hull.updateWorldMatrix(true,false)
          c.position.set(...o.eye).applyMatrix4(hull.matrixWorld)
          const f=c.position.clone().set(...o.aim).applyMatrix4(hull.matrixWorld)
          c.up.set(0,1,0);c.lookAt(f);if(o.fov){c.fov=o.fov;c.updateProjectionMatrix()}
          c.updateMatrixWorld()
        }
        return hook(scene,c)
      }
      draw();await new Promise(r=>setTimeout(r,300));draw()
      env.renderer.render=hook
    }else{await new Promise(r=>setTimeout(r,300));draw()}
    window.frame=env.renderer.domElement.toDataURL('image/png')
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return Object.keys(env)
  }
})
const shots=(0,eval)('('+process.argv[2]+')')
for(const [name,o] of Object.entries(shots)){
  const keys=await page.evaluate(o=>window.shot(o),o)
  if(process.env.KEYS)console.log(keys.join(' '))
  if(gpu){const d=await page.evaluate(()=>window.frame.split(',')[1]);await writeFile(name+'.png',Buffer.from(d,'base64'))}
  else await page.screenshot({path:name+'.png'})
  console.log(name)
}
console.log('errors',JSON.stringify(errors))
await browser.close()
