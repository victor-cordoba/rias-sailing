// Inspect four cockpits under the same studio panorama. Use the real
// boat and material builders, without terrain, sea, crew or a public route.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const out=process.argv[3]||'art/j80/build/marks'
const gpu=process.env.WEBGPU==='1'
await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'studio-three',resolveId(id){if(id==='/studio-three.js')return id},
    load(id){if(id==='/studio-three.js')return "export * from 'three/webgpu';export {HDRLoader} from 'three/addons/loaders/HDRLoader.js'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...gpu?['--enable-unsafe-webgpu',
      '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/validation error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.route('**/bands',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><title>Rotulación</title>'}))
  if(!process.argv[2])throw Error('Indica la ruta local a studio_small_09_1k.hdr')
  await page.route('**/studio.hdr',route=>route.fulfill({path:process.argv[2]}))
  await page.goto(server.resolvedUrls.local[0]+'bands')
  const result=await page.evaluate(async gpu=>{
    const [T,{boatLocker},{start,defaults},{rigLight},{lettering,prepareLettering},
      {prepareFinishes},{prepareSole},{prepareWeave}]=await Promise.all([
        import('/studio-three.js'),import('/src/player-boat.ts'),import('/src/sim.ts'),
        import('/src/rig-light.ts'),import('/src/hull-names.ts'),import('/src/j80-finish.ts'),
        import('/src/teak.ts'),import('/src/sailcloth.ts')])
    await Promise.all([prepareLettering(),prepareFinishes(),prepareSole(),prepareWeave()])
    const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:!gpu})
    await renderer.init()
    const scene=new T.Scene(),root=new T.Group()
    const sun=new T.DirectionalLight(0xffeed7,1.7)
    sun.position.set(-1,.95,-.46).normalize()
    scene.add(root,sun)
    const studio=await new T.HDRLoader().loadAsync('/studio.hdr')
    studio.mapping=T.EquirectangularReflectionMapping
    scene.environment=studio
    scene.environmentIntensity=.55
    scene.background=new T.Color(0xa4bac1)
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.setSize(1120,704)
    const pose=boatLocker(root),finish=rigLight(),frames=[]
    const cam=new T.PerspectiveCamera(44,1120/704,.01,55)
    for(const [id,from,focus] of [
      ['j80',[-.46,1.48,1.68],[-.38,.72,.54]],
      ['ilca',[.42,.96,1.43],[0,.145,.58]],
      ['cat16',[-.66,1.37,1.44],[-.24,.51,.42]],
      ['oceanis',[.17,2.32,4.73],[.55,1.49,2.52]]
    ]){
      const state={...start(id),boom:27}
      const {group}=pose(state,0,.45,0,'nemo',false,false,defaults())
      cam.position.set(...from)
      cam.lookAt(...focus)
      finish.attach(group,new T.Color(0xbad9ee),id,sun.position)
      renderer.render(scene,cam)
      if(renderer.backend.device)await renderer.backend.device.queue.onSubmittedWorkDone()
      await new Promise(resolve=>setTimeout(resolve,450))
      renderer.render(scene,cam)
      const data=renderer.domElement.toDataURL('image/png').split(',')[1]
      frames.push({id,data})
    }
    return {frames,gpu:!!renderer.backend.device}
  },gpu)
  assert.equal(result.gpu,gpu)
  for(const {id,data} of result.frames){
    assert.ok(data.length>32000)
    await writeFile(join(out,id+'.png'),Buffer.from(data,'base64'))
    console.log(gpu?'WebGPU':'WebGL 2',id)
  }
  assert.equal(result.frames.length,4)
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
