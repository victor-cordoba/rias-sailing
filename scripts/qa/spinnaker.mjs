// Stills and frame runs of the J/80 spinnaker on the development scene,
// with a free camera in boat axes. Needs `npm run dev` on 5173.
//   node scripts/qa/spinnaker.mjs out-dir '{name:{eye:[..],aim:[..],twa:130,fill:1}}'
// A shot with `run:[t0,t1,fps]` writes numbered JPEG frames; `hoist` and
// `fill` may be functions of time given as strings, e.g. "t=>t/8".
// WEBGPU=1 switches to Chromium's Dawn backend.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1'
const [out='/tmp/kite',spec='{}']=process.argv.slice(2)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number)
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(600000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
await page.route('**/cerca',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/cerca')
const backend=await page.evaluate(async()=>{
  const [{makeScene},{defaults,loadRatio,knot},{departureState,starts},{locker}]=await Promise.all([
    import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/kite-art.ts')])
  const env=await makeScene()
  let cam,far=0
  const plain=env.renderer.render.bind(env.renderer)
  window.shot=async(o,time)=>{
    const value=v=>typeof v==='string'?(0,eval)(v)(time):v
    const s=departureState('j80',starts[0]),wind={...defaults(),wind:o.wind??12}
    const twa=value(o.twa??135),side=o.side??1
    s.heading=o.heading??285
    wind.from=(s.heading+side*twa+360)%360
    locker.design=o.design??'sol'
    env.quality(o.quality??1.5);env.change(o.light??'afternoon');env.helmView(false,()=>{})
    env.orient(o.orbit??40,o.pitch??0)
    s.boom=-side*(o.boom??62);s.heel=-side*(o.heel??6);s.time=time;s.speed=(o.knots??7)*knot
    const hoist=value(o.hoist??1)
    s.kite={up:o.up??true,hoist,fill:value(o.fill??1),side:-side*value(o.across??1)}
    const draw=()=>env.draw(s,0,false,false,loadRatio(s,wind),false,true,true,false,undefined,false,undefined,o.crew??'capitan',false,wind)
    env.renderer.render=(scene,c)=>{
      if(c.isPerspectiveCamera&&c.far>=far){far=c.far;cam=c}
      if(c===cam&&o.eye){
        let hull;scene.traverse(n=>{if(!hull&&/Brazolas|Winches J|Inox J/.test(n.name))hull=n.parent})
        if(hull){
          // Level with the sea and turned with the bow: a camera fixed
          // to the hull would roll with it and dip under the waves.
          hull.updateWorldMatrix(true,false)
          const m=hull.matrixWorld.elements,turn=Math.atan2(m[8],m[10])
          const place=([x,y,z])=>c.position.clone().set(m[12]+x*Math.cos(turn)+z*Math.sin(turn),y,m[14]-x*Math.sin(turn)+z*Math.cos(turn))
          c.position.copy(place(o.eye))
          c.up.set(0,1,0);c.lookAt(place(o.aim));c.fov=o.fov??45;c.updateProjectionMatrix();c.updateMatrixWorld()
        }
      }
      return plain(scene,c)
    }
    draw()
    for(let i=o.settle??0;i>0;i--){await new Promise(r=>setTimeout(r,250));draw()}
    env.renderer.render=plain
    const frame=env.renderer.domElement.toDataURL('image/jpeg',.92)
    return frame.split(',')[1]
  }
  return env.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL'
})
console.log('backend',backend)
const shots=(0,eval)('('+spec+')')
let warm=0
for(const [name,o] of Object.entries(shots)){
  // The first draws load crew and textures.
  if(!warm++)await page.evaluate(([o,t])=>window.shot({...o,settle:6},t),[o,o.run?.[0]??o.time??2])
  if(o.run){
    const [from,to,fps]=o.run
    await mkdir(out+'/'+name,{recursive:true})
    for(let n=0,t=from;t<to;t=from+ ++n/fps){
      await writeFile(`${out}/${name}/${String(n).padStart(4,'0')}.jpg`,Buffer.from(await page.evaluate(([o,t])=>window.shot(o,t),[o,t]),'base64'))
    }
  }else await writeFile(`${out}/${name}.jpg`,Buffer.from(await page.evaluate(([o,t])=>window.shot({...o,settle:2},t),[o,o.time??2]),'base64'))
  console.log(name)
}
console.log('errors',JSON.stringify(errors))
await browser.close()
