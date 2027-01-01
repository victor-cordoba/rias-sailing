// Fotos de la galería (docs/galeria) con cámara libre sobre la escena del juego.
// Cada toma está descrita en docs/galeria/tomas.json y se guarda con su nombre.
//
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   node scripts/galeria/fotos.mjs                          todas las tomas
//   node scripts/galeria/fotos.mjs gabi-gaspar noche-luna   solo esas
//   OUT=/tmp/pruebas node scripts/galeria/fotos.mjs …       sin tocar docs/galeria
//
// Variables: RIA_DEV_PORT (5191), SIZE (1600x900), CALIDAD (3 = Cine), CHROME_PATH,
// TOMAS (otro archivo de tomas, para pruebas).
// Dibuja con WebGL 2 por software: sirve para ver la imagen, no mide fluidez.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const here=new URL('../../docs/galeria/',import.meta.url)
const shots=JSON.parse(await readFile(process.env.TOMAS||new URL('tomas.json',here),'utf8'))
const want=process.argv.slice(2).length?process.argv.slice(2):Object.keys(shots).filter(k=>!shots[k].pausa)
const [width,height]=(process.env.SIZE||'1600x900').split('x').map(Number)
const out=process.env.OUT?process.env.OUT.replace(/\/?$/,'/'):here.pathname
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(600000)
let error
page.on('pageerror',e=>{error??=e})
page.on('console',m=>{
  if(m.type()==='error'||/invalid shader|validation error|GL_INVALID/i.test(m.text()))error??=new Error(m.text())
})
await page.route('**/galeria',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/galeria')
await page.evaluate(async()=>{
  // Los pasos intermedios mueven el mar y la estela sin pintar nada.
  let skip=false
  for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const P=WebGL2RenderingContext.prototype,o=P[n]
    P[n]=function(...a){if(!skip)return o.apply(this,a)}
  }
  const [{makeScene},S,{departureState,starts,contact},{lockers},{bodyPending},R,K,B,C]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),
    import('/src/navigation.ts'),
    // El pañol de velas llega con la versión que trae las velas de color.
    import('/src/dinghy-sail-art.ts').catch(()=>({lockers:{}})),import('/src/crew-body.ts'),import('/src/regatta.ts'),import('/src/kite-art.ts'),import('/src/berth.ts'),import('/src/castaways.ts')])
  const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer)
  const worn=Object.fromEntries(Object.entries(lockers).map(([k,v])=>[k,v.livery]))
  let depth=0,cam
  renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&scene===env.scene){
      c.up.set(0,1,0);c.position.set(...cam.p);c.lookAt(...cam.t)
      c.fov=cam.fov;c.zoom=1;c.near=cam.near;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{depth--}
  }
  const wait=ms=>new Promise(done=>setTimeout(done,ms))
  window.foto=async(f,quality)=>{
    const boat=f.barco||'j80',rad=Math.PI/180
    const from=starts.find(x=>x.name===f.salida)
    if(!from&&!f.amarre)throw new Error('No existe la salida «'+f.salida+'»')
    const s=f.amarre?S.start():departureState(boat,from)
    if(f.amarre){
      // Amarrado en su sitio, con todos los cabos dados: «vigo:stern», «baiona:starboard»…
      const [place,way]=f.amarre.split(':')
      Object.assign(s,B.berthStart(15,way,place))
      const b=s.berth,h=b.heading*rad,[u,v]=way==='stern'?[0,-B.astern]:[(way==='starboard'?-1:1)*(B.abreast+.15),0]
      Object.assign(s,{x:b.x+u*Math.cos(h)-v*Math.sin(h),z:b.z+u*Math.sin(h)+v*Math.cos(h),heading:b.heading,speed:0,time:12})
      b.lines.forEach((line,i)=>B.throwLine(s,b,i))
      f={...f,rumbo:b.heading,fondeado:1,segundos:0,twa:f.twa??0}
    }
    if(f.x!==undefined){s.x=f.x;s.z=f.z}
    const w={...S.defaults(),wind:f.viento??12},twa=f.twa??70
    s.heading=f.rumbo;w.from=(f.rumbo+twa+360)%360
    for(const k in lockers)lockers[k].livery=worn[k]
    if(f.vela&&lockers[boat])lockers[boat].livery=f.vela
    env.quality(quality);env.change(f.luz||'noon');env.aim(undefined);env.helmView(false,()=>{})
    if(f.trapecio)s.trapeze=f.trapecio
    if(f.peso)s.weight=f.peso
    if(f.spi&&s.kite){s.kite.up=true;K.locker.design=K.isDesign(f.spi)?f.spi:'sol'}
    const x0=s.x,z0=s.z
    w.sheet=f.escota??Math.max(6,Math.min(80,(Math.abs(twa)-28)*.75))
    // Deja que el barco coja su escora y su velocidad sin moverse del sitio.
    for(let i=0;i<(f.segundos??30)*60;i++){S.step(s,w,1/60,env.tide.level);s.heading=f.rumbo;s.x=x0;s.z=z0}
    const v=f.fondeado?0:s.speed
    if(f.fondeado)s.speed=0
    if(f.escora!==undefined)s.heel=f.escora
    Object.assign(s,f.estado||{})
    const T=s.time,n=f.fondeado?1:22,crew=f.patron||'capitan'
    // Gaspar: «salto» son los segundos que lleva la visita en el momento de la foto.
    // Orcas: igual, y con `bravas` van a por el timón.
    const visit=f.gaspar?{kind:'gaspar',start:T-f.gaspar.salto,count:1,side:f.gaspar.lado??1,play:true}:
      f.orcas?{kind:'orcas',start:T-f.orcas.salto,count:3,side:f.orcas.lado??1,play:false,rough:!!f.orcas.bravas}:undefined
    // Hinchable a la deriva: `proa` y `lado` en metros desde el barco, `rumbo` de la barca y `salto`
    // segundos que lleva remando. La cámara gira alrededor de ella salvo con `camara:false`.
    let lost
    env.adrift()
    if(f.hinchable){
      const h=f.rumbo*rad,a=f.hinchable.proa??0,b=f.hinchable.lado??0
      lost={x:x0+a*Math.sin(h)+b*Math.cos(h),z:z0-a*Math.cos(h)+b*Math.sin(h),heading:f.hinchable.rumbo??f.rumbo+140,start:T-(f.hinchable.salto??0)}
      env.adrift(lost)
    }
    const regatta=f.regata?R.lineUp():undefined
    if(regatta)for(const r of regatta.rivals)Object.assign(r.s,{x:r.s.x-R.startLine.x+x0,z:r.s.z-R.startLine.z+z0})
    const draw=()=>env.draw(s,f.cana??0,false,false,S.loadRatio(s,w),false,true,true,false,visit,false,regatta,crew,false,w)
    // Recorre los últimos metros para que la estela y la espuma existan.
    for(let i=n;i>=0;i--){
      s.time=T-i*.3;s.x=x0-i*.3*v*Math.sin(f.rumbo*rad);s.z=z0+i*.3*v*Math.cos(f.rumbo*rad)
      const az=f.az*rad,side=f.lado||0
      const o=lost&&f.hinchable.camara!==false?C.drifted(lost,T):s
      cam={p:[o.x-f.dist*Math.sin(az),f.alto,o.z+f.dist*Math.cos(az)],
        t:[o.x+side*Math.cos(az),f.mira??3,o.z+side*Math.sin(az)],fov:f.fov||40,near:f.cerca??.2}
      if(f.proa!==undefined){cam.t[0]+=f.proa*Math.sin(f.rumbo*rad);cam.t[2]-=f.proa*Math.cos(f.rumbo*rad)}
      if(i===0){
        const stuck=contact(s,env.land,[],env.tide.level)
        if(stuck)throw Error(stuck+' en la posición de la toma '+[s.x,s.z])
        const [x,y,z]=cam.p,ground=env.land(x,z)
        if(!Number.isFinite(ground)||ground>0&&y<=ground)throw Error('Cámara bajo tierra o fuera del mapa en '+[x,y,z])
      }
      skip=i>0
      env.ferry(s.time,true,1,true,w);draw()
    }
    // Espera a los modelos, la ropa y las texturas que llegan tarde.
    await wait(f.espera??9000)
    for(let i=0;i<40;i++){draw();await wait(1500);if(i>0&&!bodyPending(crew)&&(!lost||env.adrift(lost)))break}
    draw()
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    return {escora:Math.round(s.heel),nudos:+(v*1.944).toFixed(1),spi:s.kite?.hoist,vuelco:!!s.capsize}
  }
})
// Tras un fallo de render el compositor puede seguir mostrando la última
// imagen válida. No guardarla con el nombre de otra toma ni dar éxito.
let previous
for(const name of want){
  const f=shots[name],t=Date.now()
  if(!f){console.error(name,'no está en tomas.json');process.exitCode=1;continue}
  if(f.juego){console.log(name,'se hace con juego.mjs');continue}
  try{
    const data=await page.evaluate(([f,q])=>window.foto(f,q),[f,+(process.env.CALIDAD||3)])
    const bytes=await page.screenshot({type:'jpeg',quality:90})
    if(error)throw error
    if(previous&&previous.name!==name&&previous.bytes.equals(bytes))throw Error('Se repite la toma '+previous.name)
    await writeFile(out+name+'.jpg',bytes)
    previous={name,bytes}
    console.log(name,JSON.stringify(data),Math.round((Date.now()-t)/1000)+' s')
  }catch(e){
    console.error(name,'FALLO',e.message.slice(0,1200))
    process.exitCode=1
    break
  }
}
await browser.close()
