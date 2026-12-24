// Dry-dock stills of a bare hull on grey, orthographic, with the dev server
// on 5173. Usage: node scripts/dique-seco.mjs outdir j80|oceanis|ilca [views]
import {chromium} from 'playwright-core'
const [out,boat,only]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:1400,height:800}})
page.setDefaultTimeout(240000)
page.on('pageerror',e=>console.log('ERR',e.message))
await page.route('**/dique',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
await page.goto('http://127.0.0.1:5173/dique')
await page.evaluate(async boat=>{
  const T=await import('/node_modules/.vite/deps/three_webgpu.js').catch(()=>import('three/webgpu'))
  const scene=new T.Scene();scene.background=new T.Color(0x8fa3b0)
  const g=new T.Group(),tiller=new T.Group(),boom=new T.Group();g.add(tiller,boom);scene.add(g)
  if(boat==='j80'){const {fitHull}=await import('/src/hull.ts');fitHull(g)}
  if(boat==='oceanis'){const {buildCruiser}=await import('/src/cruiser.ts');buildCruiser(g,tiller,boom)}
  if(boat==='ilca'){const {buildDinghy}=await import('/src/dinghy.ts');buildDinghy(g,tiller,boom)}
  scene.add(new T.HemisphereLight(0xffffff,0x56606a,1.6))
  const sun=new T.DirectionalLight(0xffffff,2.2);sun.position.set(4,6,-3);scene.add(sun)
  const fill=new T.DirectionalLight(0xffffff,.9);fill.position.set(-5,-2,4);scene.add(fill)
  // waterline plane, translucent
  const sea=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:0x2b6f96,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}))
  sea.rotation.x=-Math.PI/2;scene.add(sea)
  const r=new T.WebGPURenderer({antialias:true,forceWebGL:true,preserveDrawingBuffer:true})
  await r.init();r.setSize(1400,800);document.body.append(r.domElement)
  const L={j80:8,oceanis:9.96,ilca:4.23}[boat]
  window.shot=async(o)=>{
    const half=(o.span??L*.62),a=1400/800
    const cam=new T.OrthographicCamera(-half,half,half/a,-half/a,-100,100)
    cam.position.set(...o.eye);cam.up.set(0,1,0);cam.lookAt(...(o.aim??[0,0,0]))
    sea.visible=o.sea!==false
    await r.renderAsync(scene,cam);await r.renderAsync(scene,cam)
  }
},boat)
const L={j80:8,oceanis:9.96,ilca:4.23}[boat]
const shots={
  costado:{eye:[10,0,0],aim:[0,.2*L/8,0],span:L*.6},
  proa:{eye:[0,.0,-10],aim:[0,.1,0],span:L*.26},
  popa:{eye:[0,0,10],aim:[0,.1,0],span:L*.26},
  planta:{eye:[0,10,0.001],aim:[0,0,0],span:L*.6,sea:false},
  amura:{eye:[6,1.5,-8],aim:[0,0,-L*.1],span:L*.5},
  aleta:{eye:[6,1.5,8],aim:[0,0,L*.1],span:L*.5},
  abajo:{eye:[5,-3,-7],aim:[0,0,0],span:L*.55,sea:false},
  abajopopa:{eye:[5,-3,7],aim:[0,0,0],span:L*.55,sea:false},
}
for(const [n,o] of Object.entries(shots)){if(only&&!only.split(',').includes(n))continue
  await page.evaluate(o=>window.shot(o),o);await page.screenshot({path:`${out}/${boat}-${n}.png`});}
await browser.close()
