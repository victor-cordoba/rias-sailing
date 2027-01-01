// Las dos fotos de la tarjeta de A Voadora: destapada y bajo la lona.
// La lona solo existe aquí: se tiende sobre el modelo del propio juego.
// Uso, con `npm run dev` en marcha: node scripts/ajustes/lancha.mjs carpeta
// Después: cwebp -q 82 -resize 640 216 carpeta/lancha.png -o public/ajustes/lancha.webp, y lo mismo con lancha-lona.
import {chromium} from 'playwright-core'
const [dir='/tmp']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',args:['--enable-unsafe-swiftshader','--disable-webgpu']})
const clip={x:0,y:182,width:960,height:324}
const page=await browser.newPage({viewport:{width:960,height:640}})
page.on('pageerror',e=>console.log(e.message))
await page.route('**/src/launch-view.ts*',async route=>{
  const answer=await route.fetch(),text=await answer.text()
  await route.fulfill({response:answer,body:text.replace('const hull = runabout(craft, false)','window.__craft=craft;window.__T=T;const hull = runabout(craft, false)')
    .replace('const hull=runabout(craft,false)','window.__craft=craft;window.__T=T;const hull=runabout(craft,false)')})
})
await page.goto((process.env.WEB||'http://127.0.0.1:5173/')+'?motor=webgl&barco=lancha')
await page.waitForFunction(()=>document.querySelector('#splash').hidden&&window.__craft?.getObjectByName('Nombre · A Voadora'),undefined,{timeout:60000})
await page.evaluate(()=>{
  const list=document.getElementById('place')
  list.value='5'
  list.dispatchEvent(new Event('change'))
  document.getElementById('boat-view').click()
})
await page.addStyleTag({content:'body>:not(canvas){visibility:hidden!important}body *{visibility:inherit}'})
await page.waitForTimeout(6000)
await page.screenshot({path:dir+'/lancha.png',clip})
await page.evaluate(()=>{
  const T=window.__T,craft=window.__craft,ray=new T.Raycaster(),down=new T.Vector3()
  craft.updateWorldMatrix(true,true)
  const solid=[]
  craft.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.visible&&!/^CylinderGeometry$/.test(o.geometry.type))solid.push(o)})
  const nx=36,nz=90,inverse=craft.matrixWorld.clone().invert(),top=[],wide=[]
  const hit=(x,z)=>{
    const from=new T.Vector3(x,6,z).applyMatrix4(craft.matrixWorld)
    down.set(0,-1,0).transformDirection(craft.matrixWorld)
    ray.set(from,down)
    const h=ray.intersectObjects(solid,false)[0]
    return h?h.point.applyMatrix4(inverse).y:-1
  }
  const z0=-4.75,z1=4.95
  for(let j=0;j<=nz;j++){
    const z=z0+(z1-z0)*j/nz
    let w=.12
    for(let x=.05;x<1.9;x+=.05)if(hit(x,z)>.3)w=x
    wide.push(w+.1)
  }
  for(let k=0;k<4;k++)for(let j=1;j<nz;j++)wide[j]=(wide[j-1]+2*wide[j]+wide[j+1])/4
  const at=(i,j)=>j*(nx+1)+i,base=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=(2*i/nx-1)*wide[j],z=z0+(z1-z0)*j/nz
    const y=Math.max(hit(x,z),hit(x+.08,z),hit(x-.08,z))
    base.push(Math.max(.5,y)+.04)
    top.push(base.at(-1))
  }
  // A cloth pulled tight over whatever is below.
  for(let k=0;k<420;k++)for(let j=1;j<nz;j++)for(let i=1;i<nx;i++){
    const n=at(i,j)
    top[n]=Math.max(base[n],(top[n-1]+top[n+1]+top[n-nx-1]+top[n+nx+1])/4-.0016)
  }
  const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=2*i/nx-1,edge=Math.abs(u)>.999||!j||j===nz,z=z0+(z1-z0)*j/nz
    const fold=.016*Math.sin(j*1.9+3*u)*Math.sin(j*.63)+.01*Math.sin(j*.9-i*1.3)
    p.setXYZ(at(i,j),u*(wide[j]+(edge?.07:0)),edge?.36+.05*Math.sin(j*1.1):top[at(i,j)]+fold,z)
  }
  g.computeVertexNormals()
  const cloth=new T.Mesh(g,new T.MeshStandardMaterial({color:0x2a6d9e,roughness:.62,side:T.DoubleSide}))
  cloth.castShadow=cloth.receiveShadow=true
  cloth.name='lona'
  craft.add(cloth)
  const rope=new T.MeshStandardMaterial({color:0xe8dfc8,roughness:.9})
  for(const j of [10,24,38,52,66,80]){
    const line=Array.from({length:nx+1},(_,i)=>new T.Vector3(p.getX(at(i,j)),p.getY(at(i,j))+.025,p.getZ(at(i,j))))
    const lash=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),90,.022,8),rope)
    lash.name='lona'
    craft.add(lash)
  }
  for(const o of craft.children)o.visible=o.name==='lona'
})
await page.waitForTimeout(3500)
await page.screenshot({path:dir+'/lancha-lona.png',clip})
await browser.close()
