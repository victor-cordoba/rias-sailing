// Una persona modelada, sola, con el material del juego: `node scripts/tripulacion/ver.mjs <id> <carpeta> [cara|cuerpo]`
// con `npm run dev` en marcha. Saca frente, medio lado, perfil y nuca para ponerlos junto a las fotos.
import {chromium} from 'playwright-core'
const [id,out='.',what='cara']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:640,height:760},deviceScaleFactor:1})
page.setDefaultTimeout(120000)
page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await page.route('**/ver',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/ver')
await page.evaluate(async([id,what])=>{
  const T=await import('/node_modules/.vite/deps/three_webgpu.js').catch(()=>import('three/webgpu')),{bodyFor,dress}=await import('/src/crew-body.ts')
  const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:true});await renderer.init();renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement)
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene();scene.background=new T.Color(0x9fb4c8)
  scene.add(new T.HemisphereLight(0xdfeaff,0x8a8378,2.3));const sun=new T.DirectionalLight(0xfff1dc,1.7);sun.position.set(-1.2,2.2,-2.4);scene.add(sun)
  let body;while(!(body=bodyFor(id)))await new Promise(r=>setTimeout(r,100))
  const {mesh}=dress(body);scene.add(mesh)
  // nobody solves a posture here: the identity leaves the seated one it was modelled in
  const m=mesh.skeleton.boneMatrices;for(let o=0;o<m.length;o+=16)m[o]=m[o+5]=m[o+10]=m[o+15]=1
  const h=body.header.joints.head,face=what==='cara',camera=new T.PerspectiveCamera(face?17:30,innerWidth/innerHeight,.05,20)
  const aim=face?new T.Vector3(0,h[1]+.015,h[2]-.03):new T.Vector3(0,h[1]-.42,h[2]-.2),far=face?1.9:2.9
  window.view=async deg=>{const a=deg*Math.PI/180;camera.position.set(aim.x-far*Math.sin(a),aim.y+(face?.03:.25),aim.z-far*Math.cos(a));camera.lookAt(aim);await renderer.renderAsync(scene,camera);await renderer.renderAsync(scene,camera)}
},[id,what])
for(const [name,deg] of [['frente',0],['medio',38],['perfil',90],['nuca',180]]){
  await page.evaluate(d=>window.view(d),deg);await page.waitForTimeout(300)
  await page.screenshot({path:`${out}/juego-${id}-${what}-${name}.jpg`,type:'jpeg',quality:92})
}
await browser.close()
