import {writeFile} from 'node:fs/promises'
// Repeatable near-field studies on the development scene. The public
// game has no debug API. Run with WEBGPU=1 for Chromium's Dawn backend.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const gpu=process.env.WEBGPU==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:735}})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text())){
  console.error(m.text().slice(0,300));errors.push(m.text())
}})
page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
try{
  await page.route('**/cerca',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/cerca')
  const device=await page.evaluate(async()=>{
    const [{makeScene},{start,defaults,knot,rad,loadRatio},{openingView},{departureState,starts},{landmarks},
      {lineUp,startBoat,raceWind}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),
      import('/src/chart-sight.ts'),import('/src/navigation.ts'),import('/src/landmarks.ts'),import('/src/regatta.ts')])
    const env=await makeScene()
    const gpu=env.renderer.backend.device
    window.picture=async([view,cap=1.5,boat='j80',heel=0])=>{
      const lens=openingView(view),race=view==='demora'?lineUp():undefined
      const s=race?startBoat():departureState(boat,starts[lens?.place??0])
      const wind={...defaults(),...race&&raceWind(0)}
      env.quality(cap)
      env.aim(lens?landmarks[lens.mark]:undefined)
      env.change('afternoon')
      const winch=view==='winche'||view==='carro',helm=view==='gobierno'||view==='barra'
      const cat=boat==='cat16',ride=view==='trapecio',aboard=view==='arnes'
      env.helmView(helm,()=>{})
      const flank=view==='babor'||view==='estribor'
      if(flank)env.orient(view==='babor'?74:-74,-9)
      else env.orient(winch?-27:view==='barco'?53:view==='costado'?102:0)
      if(helm||winch)s.boom=heel>0?-29:29
      if(cat){
        const side=heel>0?-1:1
        wind.from=(s.heading+side*90+360)%360
        wind.wind=20
        s.boom=-24*side
        s.speed=14*knot
        s.chop=wind.wind/12
        s.trapeze='both'
        s.crewSide=side
        s.wire=2
        if(ride)env.orient(-118*side,1)
      }
      if(race){
        s.heading=239
        s.speed=7.5*knot
        env.aim({name:'042°',x:s.x+7000*Math.sin(42*rad),z:s.z-7000*Math.cos(42*rad),y:22})
      }
      const sails=view==='traves'||view==='orza'
      if(sails){
        env.orient(view==='traves'?69:-62,-12)
        s.heading=205
        wind.from=267
        wind.wind=14
        wind.sheet=24
        s.boom=-24
        s.speed=(cat?10:boat==='ilca'?4.2:6.3)*knot
      }
      const stern=view==='popa'
      if(stern){s.heading=293;s.speed=6.3*knot}
      const close=sails||flank||ride||winch||view==='barco'||view==='costado'
      const draw=()=>env.draw(s,helm ? .34 : 0,helm||aboard,false,loadRatio(s,wind),!!lens||!!race,true,close,winch,
        undefined,false,race,'nemo',false,wind)
      s.heel=heel
      // Supply a genuine length of wake, using the requested speed and course.
      const frames=stern?18:0
      for(let i=frames;i>=0;i--){
        s.time=sails?2.4:stern?21.5-i*.35:0
        if(stern){
          s.x=150-i*.35*s.speed*Math.sin(s.heading*rad)
          s.z=-60+i*.35*s.speed*Math.cos(s.heading*rad)
        }
        env.ferry(race?-1:s.time,true,1,!race,wind)
        draw()
        if(gpu)await gpu.queue.onSubmittedWorkDone()
      }
      await new Promise(done=>setTimeout(done,300))
      const bearing=draw()
      // Copy before the WebGPU swap chain presents the current texture.
      // Some headless Linux compositors omit the canvas in page screenshots.
      if(gpu)window.frame=env.renderer.domElement.toDataURL('image/png')
      if(gpu)await gpu.queue.onSubmittedWorkDone()
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      return [Math.round(bearing),env.stats()]
    }
    return env.backend
  })
  assert.equal(device,gpu?'WebGPU':'WebGL 2')
  const studies=[['barco'],['costado',1.5,'ilca',-33],['costado',3,'ilca',33],['costado',1.5,'oceanis',23],
    ['vigo'],['avenidas'],['lonja'],['paseo-cangas'],['guixar'],['monteferro'],['pinta'],['baiona'],
    ['demora'],['demora',3],['popa',1.5,'j80',-18],['popa',3,'j80',-18]]
  // Explicit requests only. The default CI gallery retains its original size.
  if(process.argv.length>2)studies.push(['san-simon'],['lazareto'],['san-anton'],['bouzas'],['terminal'],['alcabre'],['espigon'],['samil'],['toralla'],['ponte-toralla'],['poniente'],['vao'],['coruxo'],['winche',1.5,'j80',19],['winche',3,'oceanis',-16],
    ['trapecio',1.5,'cat16',-16],['trapecio',1.5,'cat16',16],['cat16',1.5,'cat16',-16],
    ['carro',1.5,'cat16',-16],['barra',1.5,'cat16',-16],['arnes',1.5,'cat16',-16],
    ['gobierno',1.5,'j80',-19],['gobierno',1.5,'ilca',13],['gobierno',3,'oceanis',13])
  for(const view of ['babor','estribor']){
    if(process.argv.includes(view))for(const id of ['j80','ilca','oceanis','cat16'])studies.push([view,1.5,id])
  }
  for(const view of ['traves','orza']){
    if(process.argv.includes(view))for(const id of ['j80','ilca','oceanis','cat16'])studies.push([view,1.5,id,id==='cat16'?-9:-13])
  }
  for(const params of studies){
    if(process.argv.length>2&&!process.argv.slice(2).includes(params[0]))continue
    const result=await page.evaluate(params=>window.picture(params),params)
    const name='mar-cerca-'+(gpu?'gpu':'gl')+'-'+params.join('-')
    if(params[0]==='demora')assert.equal(result[0],42)
    console.log(name,result)
    if(gpu){
      const data=await page.evaluate(()=>window.frame.split(',')[1])
      const png=Buffer.from(data,'base64')
      assert.ok(png.length>30000,'Captura WebGPU vacía')
      await writeFile(name+'.png',png)
    }else await page.screenshot({path:name+'.png'})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
