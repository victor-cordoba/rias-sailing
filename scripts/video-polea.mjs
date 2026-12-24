// Close film of the jib lead block while trimming, easing and tacking.
// A view may name its boat, as in `boat:'cat16'`. The default is the J/80.
import {chromium} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
const out=process.argv[2],views=(0,eval)('('+process.argv[3]+')'),frames=+process.argv[4]||120
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.setDefaultTimeout(600000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
await page.route('**/cerca',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
await page.goto('http://127.0.0.1:5173/cerca')
await page.evaluate(async()=>{
  const [{makeScene},{defaults,loadRatio,knot},{departureState,starts},R]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/regatta.ts')])
  const env=await makeScene()
  let s,wind,race,view,cam
  const draw=()=>env.draw(s,0,false,false,loadRatio(s,wind),false,true,true,false,undefined,false,race,'capitan',false,wind)
  window.setup=async o=>{
    view=o
    race=o.race?R.lineUp():undefined
    s=race?R.startBoat():departureState(o.boat??'j80',starts[0]);wind={...defaults(),...race&&R.raceWind(0)}
    env.quality(1.5);env.change('afternoon');env.helmView(false,()=>{})
    env.orient(40,0)
    s.boom=12;s.heel=8;s.time=2;s.speed=5*knot
    const first=env.renderer.render.bind(env.renderer);let big=0
    env.renderer.render=(sc,c)=>{if(c.isPerspectiveCamera&&c.far>big){big=c.far;cam=c}return first(sc,c)}
    draw()
    env.renderer.render=(scene,c)=>{
      if(c===cam){
        let hull;scene.traverse(n=>{if(!hull&&/Brazolas|Winches J|Inox J|Cat 16 · Patines/.test(n.name))hull=n.parent})
        if(hull){
          hull.updateWorldMatrix(true,false)
          c.position.set(...view.eye).applyMatrix4(hull.matrixWorld)
          const f=c.position.clone().set(...view.aim).applyMatrix4(hull.matrixWorld)
          c.up.set(0,1,0);c.lookAt(f);c.fov=view.fov;c.updateProjectionMatrix();c.updateMatrixWorld()
        }
      }
      return first(scene,c)
    }
    draw();await new Promise(r=>setTimeout(r,2500));draw()
  }
  window.frame=(boom,t)=>{
    s.boom=boom;s.heel=8*Math.tanh(boom/8);s.time=2+t
    draw();draw()
    return env.renderer.domElement.toDataURL('image/jpeg',.92)
  }
})
// Trim in, ease, trim in, tack, ease, trim in, tack back.
const keys=[[0,14],[.1,14],[.27,56],[.33,56],[.47,13],[.53,13],[.6,-13],[.64,-13],[.76,-56],[.8,-56],[.9,-13],[.93,-13],[1,14]]
const boomAt=u=>{let i=1;while(keys[i][0]<u)i++;const [a,x]=keys[i-1],[b,y]=keys[i];const k=(u-a)/(b-a||1);return x+(y-x)*(3*k*k-2*k*k*k)}
let n=0
for(const [name,o] of Object.entries(views)){
  await page.evaluate(o=>window.setup(o),o)
  const count=o.frames??frames
  for(let i=0;i<count;i++){
    const u=i/(count-1),d=await page.evaluate(([b,t])=>window.frame(b,t),[boomAt(u),i/12])
    await writeFile(`${out}/${name}-${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))
  }
  console.log(name,count)
}
console.log('errors',JSON.stringify(errors))
await browser.close()
