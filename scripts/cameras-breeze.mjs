// The views aboard in a breeze, filmed frame by frame with the real physics.
// node scripts/cameras-breeze.mjs [camera…] with BOATS, WIND=20, ANGLE=110, SECONDS=8, FPS=25,
// SIZE=360x640, OUT=. and WEBGPU=1. Leaves <boat>-<camera>/0001.jpg…: join them with ffmpeg.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const gpu=process.env.WEBGPU==='1'
const [width,height]=(process.env.SIZE||'360x640').split('x').map(Number)
const boats=(process.env.BOATS||'j80,ilca,cat16,oceanis').split(',')
const wind=+(process.env.WIND||20),angle=+(process.env.ANGLE||110),seconds=+(process.env.SECONDS||8),fps=+(process.env.FPS||25)
const out=process.env.OUT||'.'
const views=process.argv.length>2?process.argv.slice(2):['helm']
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(600000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text())})
try{
  await page.route('**/camaras',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/camaras')
  const backend=await page.evaluate(async()=>{
    const [{makeScene},{defaults,knot,loadRatio,signed,step},{departureState,starts},{bodyPending}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/crew-body.ts')])
    const env=await makeScene()
    env.quality(1)
    env.change('afternoon')
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    let s,c,view,course
    const sail=dt=>{
      for(let left=Math.round(dt*60);left>0;left--){
        c.tiller=Math.max(-1,Math.min(1,signed(course-s.heading)*.06))
        step(s,c,1/60)
      }
    }
    const draw=()=>env.draw(s,c.tiller,view==='aboard'||view==='helm'||view==='bow',false,loadRatio(s,c),false,true,
      view==='boat'||view==='crew'||view==='rig',view==='rig',undefined,view==='bow',undefined,'capitan',view==='crew',c)
    // Open water at the mouth of the ría, on a reach or as asked, already up to speed.
    window.cast=async(shot,boat,wind,angle,turn)=>{
      view=shot
      s=departureState(boat,starts.find(site=>site.name==='Boca de la ría'))
      c=defaults()
      course=c.from-angle
      Object.assign(c,{wind,sheet:angle<70?12:angle<130?45:80})
      Object.assign(s,{heading:course,boom:c.sheet,chop:wind/12})
      sail(15)
      env.helmView(view==='helm',()=>{})
      env.orient(turn,0)
      for(let i=0;i<90;i++){
        draw()
        if(!bodyPending('capitan')&&i>2)break
        await wait(400)
      }
      // Let her settle on the sea she is drawn on before the first frame.
      for(let i=0;i<20;i++){sail(.2);draw()}
      return {knots:s.speed/knot,heel:s.heel}
    }
    window.frame=dt=>{
      sail(dt)
      draw()
      return env.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1]
    }
    return env.backend
  })
  assert.equal(backend,gpu?'WebGPU':'WebGL 2')
  for(const boat of boats)for(const view of views){
    const base=view==='crew'?-15:view==='rig'?-27:view==='boat'?53:0
    const state=await page.evaluate(a=>window.cast(...a),[view,boat,wind,angle,base])
    const dir=`${out}/${boat}-${view}`
    await mkdir(dir,{recursive:true})
    for(let i=1;i<=seconds*fps;i++)
      await writeFile(`${dir}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(await page.evaluate(dt=>window.frame(dt),1/fps),'base64'))
    console.log(dir,state.knots.toFixed(1)+' nudos',state.heel.toFixed(0)+'° de escora')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
