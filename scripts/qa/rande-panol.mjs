// El mismo pañol que la partida y la galería, con un único foco. Aísla el
// alta y la retirada de imágenes cuando otro paño usa el mismo sombreador.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'tmp/panol')
await mkdir(out,{recursive:true})
const root=process.cwd(),id=join(root,'src','panol-qa.ts')
const server=await createServer({root,configFile:false,cacheDir:join(out,'vite'),
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[root,out]}},
  plugins:[{name:'panol',enforce:'pre',resolveId(i){if(i==='/tres.ts')return id},
    load(i){if(i===id)return 'export * from "three/webgpu"'}}]})
const gpu=process.env.WEBGPU==='1'
const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
args.push(...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args})
  const page=await browser.newPage({viewport:{width:420,height:310}})
  const fail=text=>{errors.push(String(text).slice(0,460));console.error(errors.at(-1))}
  page.on('pageerror',fail)
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|GL_INVALID|not renderable/i.test(m.text()))fail(m.text())
  })
  await page.route('**/velas',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'velas')
  const engine=await page.evaluate(async gpu=>{
    const [T,{boatLocker},{start},{lockers},K]=await Promise.all([import('/tres.ts'),import('/src/player-boat.ts'),
      import('/src/sim.ts'),import('/src/dinghy-sail-art.ts'),import('/src/kite-art.ts')])
    const renderer=new T.WebGPURenderer({forceWebGL:!gpu})
    await renderer.init()
    renderer.setSize(innerWidth,innerHeight)
    const scene=new T.Scene(),sun=new T.DirectionalLight(0xffecd6,3)
    sun.position.set(2,3,-7)
    scene.add(sun,new T.HemisphereLight(0xe6f8ff,0x536675,2))
    scene.background=new T.Color(0x416e95)
    const camera=new T.OrthographicCamera(-2.1,2.1,1.55,-1.55,.1,50)
    camera.position.set(0,0,4)
    const root=new T.Group(),show=boatLocker(root),geometry=new T.PlaneGeometry(1.23,2.6)
    const stage=new T.Group()
    scene.add(stage)
    function mount(source,x){
      if(!source)return
      const mesh=new T.Mesh(geometry,source.material)
      mesh.position.x=x
      stage.add(mesh)
    }
    window.changeRig=async ({boat,dye,kite})=>{
      const s=start(boat)
      lockers[boat].livery=dye
      if(kite){K.locker.design=kite;s.kite.hoist=1;s.kite.up=true}
      const {mainsail,foresail,group}=show(s,0,.7,0,'capitan',false,false)
      stage.clear()
      mount(mainsail,-1.35)
      mount(foresail,0)
      if(kite)mount(group.getObjectByName('Spinnaker').children.find(m=>m.material?.emissiveMap),1.35)
      for(let i=0;i<2;i++){renderer.render(scene,camera);await new Promise(requestAnimationFrame)}
      renderer.render(scene,camera)
      const mats=stage.children.map(m=>[m.material.map.id,m.material.emissiveMap.id])
      return {mats,images:renderer.info.memory.textures,uri:renderer.domElement.toDataURL('image/png')}
    }
    return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
  },gpu)
  assert.equal(engine,gpu?'WebGPU':'WebGL 2')
  const frames=[],plan=[
    ['oceanis','clasica'],['j80','clasica'],['ilca','leon'],['ilca','galicia'],
    ['j80','regata'],['oceanis','regata'],['j80','clasica','sol'],['j80','clasica','polbo'],
    ['oceanis','clasica'],['j80','regata','santiago'],['j80','clasica','sol'],['oceanis','regata']]
  for(const [boat,dye,kite] of plan){
    console.log(engine,boat,dye,kite||'')
    const {uri,...stats}=await page.evaluate(next=>window.changeRig(next),{boat,dye,kite})
    assert.equal(stats.mats.length,boat==='ilca'?1:kite?3:2)
    const name=String(frames.length+1).padStart(2,'0')+'-'+boat+'-'+dye+(kite?'-'+kite:'')
    await writeFile(join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'))
    frames.push({name,...stats})
    assert.deepEqual(errors,[])
  }
  // Se monta un solo primer plano por barco. El nailon y el lino
  // del spinnaker tienen relieves distintos. Tras ver ambos no crece la
  // reserva. Cambiar la tinta se ha de notar y repetirla da la misma foto.
  for(const [i,j] of [[0,5],[1,4],[2,3],[6,7],[6,9]]){
    assert.deepEqual(frames[i].mats,frames[j].mats)
  }
  assert.equal(frames[9].images,frames[11].images)
  const image=i=>readFile(join(out,frames[i].name+'.png'))
  for(const [i,j,match=false] of [[0,5],[2,3],[6,7],[6,9],[0,8,true],[5,11,true],[6,10,true]]){
    const [a,b]=await Promise.all([image(i),image(j)])
    assert.equal(a.equals(b),match,frames[i].name+' y '+frames[j].name)
  }
  await writeFile(join(out,'serie.json'),JSON.stringify({engine,frames,errors},null,2)+'\n')
  console.log('Comprobadas',frames.length,'combinaciones')
}finally{await browser?.close();await server.close()}
