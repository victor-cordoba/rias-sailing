// Inspect the jib and both flanks in a neutral light. Use the real
// boat and material builders, without terrain, sea, crew or a public route.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const out=process.argv[2]||'art/j80/build/marks'
const gpu=process.env.WEBGPU==='1'
await mkdir(out,{recursive:true})
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'studio-three',resolveId(id){if(id==='/studio-three.js')return id},
    load(id){if(id==='/studio-three.js')return "export * from 'three/webgpu'"}}]})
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
    scene.background=new T.Color(0x89adc4)
    const sun=new T.DirectionalLight(0xfff1df,1.8)
    scene.add(root,sun,new T.HemisphereLight(0xdbeefe,0x9fb2c5,1.77))
    renderer.setSize(800,184)
    const pose=boatLocker(root),finish=rigLight(),frames=[]
    for(const [id,{name,z,y,w}] of Object.entries(lettering)){
      const state=start(id)
      const {group}=pose(state,0,.5,0,'nemo',false,false,defaults())
      const hw=w*.58,hh=hw*184/800
      const cam=new T.OrthographicCamera(-hw,hw,hh,-hh,.01,40)
      group.traverse(m=>{if(m.isMesh)m.visible=!!m.userData.topsides})
      for(const side of [-1,1]){
        cam.position.set(5*side,y,z)
        cam.lookAt(0,y,z)
        sun.position.set(side*.9,.51,-.23).normalize()
        finish.attach(group,new T.Color(0xbad9ee),id,sun.position)
        renderer.render(scene,cam)
        const data=renderer.domElement.toDataURL('image/png').split(',')[1]
        if(renderer.backend.device)await renderer.backend.device.queue.onSubmittedWorkDone()
        frames.push({id,name,side:side===1?'estribor':'babor',data})
      }
    }
    // Frame the ink on the curved J/80 jib from port. Aim through the
    // middle of the panel along its own local X axis, clear of the sheets.
    const state={...start('j80'),boom:18,time:1.2}
    const {group,foresail}=pose(state,0,.72,0,'nemo',false,false,defaults())
    group.traverse(m=>{if(m.isMesh)m.visible=m===foresail})
    group.updateMatrixWorld(true)
    const centre=foresail.localToWorld(new T.Vector3().fromBufferAttribute(
      foresail.geometry.attributes.position,23*25+12))
    const rotation=foresail.getWorldQuaternion(new T.Quaternion())
    const cam=new T.OrthographicCamera(-.755,.755,.31,-.31,.01,20)
    cam.position.copy(centre).add(new T.Vector3(-3,0,0).applyQuaternion(rotation))
    cam.up.applyQuaternion(rotation)
    cam.lookAt(centre)
    sun.position.set(-.68,.6,-.4).normalize()
    renderer.setSize(1208,496)
    renderer.render(scene,cam)
    const jib=renderer.domElement.toDataURL('image/png').split(',')[1]
    if(renderer.backend.device)await renderer.backend.device.queue.onSubmittedWorkDone()
    // Keep the beam, camera and sun still when the wind changes. These
    // inspection shots show the tab, the yarn and the lower corner together.
    const studies=[]
    renderer.setSize(1152,720)
    for(const id of ['j80','ilca','oceanis','cat16']){
      const s={...start(id),time:1.8,boom:-23,speed:0,heading:0}
      const wind={...defaults(),from:48,sheet:23}
      const {group,foresail,mainsail}=pose(s,0,.5,0,'nemo',false,false,wind)
      const panel=foresail??mainsail
      group.traverse(m=>{if(m.isMesh)m.visible=m===panel||m.parent===panel})
      group.updateMatrixWorld(true)
      const p=panel.geometry.attributes.position
      const anchor=panel.localToWorld(new T.Vector3().fromBufferAttribute(p,30*25+8))
      const q=panel.getWorldQuaternion(new T.Quaternion())
      const d=id==='ilca'?.98:id==='oceanis'?1.86:id==='cat16'?.96:1.37
      const lens=new T.OrthographicCamera(-d,d,d/1.6,-d/1.6,.01,30)
      lens.position.copy(anchor).add(new T.Vector3(-4,-.1,2.25).applyQuaternion(q))
      lens.lookAt(anchor)
      sun.position.set(.76,.43,.56).applyQuaternion(q).normalize()
      for(const from of id==='j80'?[48,77,17,0]:[48]){
        wind.from=from
        wind.wind=from?14:0
        pose(s,0,.5,0,'nemo',false,false,wind)
        renderer.render(scene,lens)
        const data=renderer.domElement.toDataURL('image/png').split(',')[1]
        if(renderer.backend.device)await renderer.backend.device.queue.onSubmittedWorkDone()
        studies.push({id,from,data})
      }
    }
    return {frames,jib,studies,ready:Object.values(lettering).every(({font})=>
      [...document.fonts].some(face=>face.family.replaceAll('"','')===font&&face.status==='loaded')),gpu:!!renderer.backend.device}
  },gpu)
  assert.equal(result.gpu,gpu)
  assert.ok(result.ready)
  for(const {id,name,side,data} of result.frames){
    assert.ok(data.length>3000)
    await writeFile(join(out,id+'-'+side+'.png'),Buffer.from(data,'base64'))
    console.log(gpu?'WebGPU':'WebGL 2',name,side)
  }
  assert.equal(result.frames.length,6)
  assert.ok(result.jib.length>30000)
  await writeFile(join(out,'foque.png'),Buffer.from(result.jib,'base64'))
  for(const {id,from,data} of result.studies){
    assert.ok(data.length>30000)
    await writeFile(join(out,id+'-vela-'+from+'.png'),Buffer.from(data,'base64'))
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
