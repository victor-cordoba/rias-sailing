// Every camera on every hull, on the development scene and at phone size.
// node scripts/cameras.mjs [camera…] with BOATS, SIZE=390x844, CREW, BOOM and WEBGPU=1.
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const gpu=process.env.WEBGPU==='1'
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const boats=(process.env.BOATS||'j80,ilca,cat16,oceanis').split(',')
const booms=(process.env.BOOM||'-24,24').split(',').map(Number)
const views=process.argv.length>2?process.argv.slice(2):['aboard','helm','bow','crew','boat','rig']
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(400000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
try{
  await page.route('**/camaras',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/camaras')
  const backend=await page.evaluate(async()=>{
    const [{makeScene},{defaults,knot,loadRatio},{departureState,starts},{bodyPending}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts')])
    const env=await makeScene()
    env.quality(1)
    env.change('afternoon')
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    window.shoot=async(view,boat,boom,crew,turn,tilt)=>{
      const s=departureState(boat,starts[0]),wind=defaults(),side=-Math.sign(boom)
      wind.wind=13
      wind.from=(s.heading+side*70+360)%360
      Object.assign(s,{boom,heel:-side*(boat==='cat16'?11:14),speed:5.5*knot,time:2.4})
      if(boat==='cat16')Object.assign(s,{crewSide:side,wire:2,trapeze:'both'})
      if(boat==='ilca')s.hiker={side,hold:side,goal:side,brace:0}
      env.helmView(view==='helm',()=>{})
      env.orient(turn,tilt)
      const draw=()=>env.draw(s,.12,view==='aboard'||view==='helm'||view==='bow',false,loadRatio(s,wind),false,true,
        view==='boat'||view==='crew'||view==='rig',view==='rig',undefined,view==='bow',undefined,crew,view==='crew',wind)
      for(let i=0;i<90;i++){
        draw()
        if(!bodyPending(crew)&&i>2)break
        await wait(400)
      }
      await wait(500)
      draw()
      return env.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]
    }
    return env.backend
  })
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  const [turn,tilt]=(process.env.LOOK||'').split(',').map(Number)
  for(const boat of boats)for(const boom of booms)for(const view of views){
    const base=view==='crew'?-15:view==='rig'?-27:view==='boat'?53:0
    const data=await page.evaluate(a=>window.shoot(...a),[view,boat,boom,process.env.CREW||'capitan',base+(turn||0),tilt||0])
    const name=['camara',gpu?'gpu':'gl',boat,view,boom].join('-')+(turn||tilt?'-gira':'')+'.jpg'
    await writeFile(name,Buffer.from(data,'base64'))
    console.log(name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
