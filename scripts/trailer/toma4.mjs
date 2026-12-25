// Graba tomas de vídeo con cámara libre sobre la escena del juego (tráiler).
// Parte de scripts/galeria/fotos.mjs: mismas claves de toma, más `dur` (segundos)
// y claves de cámara que admiten [inicio, fin]: az, dist, alto, mira, fov, lado, proa.
//   node toma.mjs tomas.json nombre [nombre…]     Variables: SIZE, FPS, CALIDAD, OUT, PASO (1 = todos los fotogramas)
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(process.cwd()+'/')('playwright-core')
const shots=JSON.parse(await readFile(process.argv[2],'utf8'))
const want=process.argv.slice(3)
const [width,height]=(process.env.SIZE||'1920x1080').split('x').map(Number)
const fps=+(process.env.FPS||30),paso=+(process.env.PASO||1)
const out=(process.env.OUT||'/tmp/tr/frames').replace(/\/?$/,'/')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(0)
page.on('pageerror',e=>console.log('ERROR DE PÁGINA',e.message.slice(0,200)))
await page.route('**/galeria',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw!important;height:100vh!important}</style><body></body>'}))
// DOBLE=nemo:sobrina sirve los archivos de una persona que no está en el selector en lugar de los de otra.
if(process.env.DOBLE){const [de,a]=process.env.DOBLE.split(':');await page.route('**/tripulacion/'+de+'*',r=>r.continue({url:r.request().url().replace('/'+de,'/'+a)}))}
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/galeria')
await page.evaluate(async()=>{
  let skip=false
  for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const P=WebGL2RenderingContext.prototype,o=P[n]
    P[n]=function(...a){if(!skip)return o.apply(this,a)}
  }
  const [{makeScene},S,{departureState,starts},{lockers},{bodyPending},R,K,SK,X,{expressView}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),
    import('/src/navigation.ts'),import('/src/dinghy-sail-art.ts'),import('/src/crew-body.ts'),import('/src/regatta.ts'),import('/src/kite-art.ts'),import('/src/skipper.ts'),import('/src/express.ts'),import('/src/express-view.ts')])
  const gusting=await import('/src/storm.ts').then(m=>m.gusting,()=>undefined)
  const env=await makeScene(),renderer=env.renderer,render=renderer.render.bind(renderer)
  const worn=Object.fromEntries(Object.entries(lockers).map(([k,v])=>[k,v.livery]))
  let depth=0,cam,at=0,fresh=false
  renderer.render=(scene,c)=>{
    if(depth===0&&cam&&c.isPerspectiveCamera&&(scene===env.scene||cam.libre)){
      c.up.set(0,1,0);c.position.set(...cam.p);c.lookAt(...cam.t)
      c.fov=cam.fov;c.zoom=1;c.near=cam.near;c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    depth++
    try{return render(scene,c)}finally{depth--}
  }
  const wait=ms=>new Promise(done=>setTimeout(done,ms))
  const rad=Math.PI/180
  // Cabezas de los tripulantes a la vista (posición del mundo), con los vértices que mueve el hueso de la cabeza.
  const picked=new WeakMap()
  // Cabezas a la vista: el hueso 1 es la cabeza. La paleta del esqueleto la escribe el juego, así que
  // centro = matrizMundo · paleta[1] · centro en reposo. Devuelve centro, frente y vértices.
  const heads=()=>{
    const out=[]
    env.scene.traverseVisible(m=>{
      if(!m.isSkinnedMesh||!m.geometry.attributes.skinIndex||!m.skeleton?.boneMatrices)return
      let c=picked.get(m.geometry)
      if(!c){
        const si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,p=m.geometry.attributes.position
        // El hueso de la cabeza: el de vértices más altos en reposo (con al menos 200).
        const B={}
        for(let i=0;i<si.count;i++)if(sw.getX(i)>.9){const q=B[si.getX(i)]??={n:0,x:0,y:0,z:0};q.n++;q.x+=p.getX(i);q.y+=p.getY(i);q.z+=p.getZ(i)}
        let best
        for(const k in B){const q=B[k];if(q.n>=200&&(!best||q.y/q.n>best.y))best={n:q.n,x:q.x/q.n,y:q.y/q.n,z:q.z/q.n,hueso:+k}}
        c=best??{n:0};picked.set(m.geometry,c)
      }
      if(c.n<20)return
      const V=m.position.constructor,M=m.matrixWorld.clone().multiply(new m.matrixWorld.constructor().fromArray(m.skeleton.boneMatrices,16*c.hueso))
      const v=new V(c.x,c.y,c.z).applyMatrix4(M),e=M.elements
      out.push({p:[v.x,v.y,v.z],ejes:[[e[0],e[1],e[2]],[e[4],e[5],e[6]],[e[8],e[9],e[10]]],n:c.n,hueso:c.hueso,padre:m.parent?.name||m.parent?.type})
    })
    return out.sort((a,b)=>Math.hypot(a.p[0]-cur.s.x,a.p[2]-cur.s.z)-Math.hypot(b.p[0]-cur.s.x,b.p[2]-cur.s.z))
  }
  window.cabezas=()=>heads().slice(0,4).map(h=>({p:[+(h.p[0]-cur.s.x).toFixed(2),+h.p[1].toFixed(2),+(h.p[2]-cur.s.z).toFixed(2)],ejes:h.ejes.map(a=>a.map(v=>+v.toFixed(2))),n:h.n,hueso:h.hueso,padre:h.padre}))
  // Valor de una clave de cámara en el instante u (0 a 1): fija, [inicio, fin] o `claves` con curva suave.
  const valores=f=>(k,d,u)=>{
    if(f.claves){
      const K=f.claves.filter(c=>c[k]!==undefined)
      if(!K.length)return f[k]??d
      if(K.length===1)return K[0][k]
      let i=0;while(i<K.length-2&&u>K[i+1].u)i++
      const p1=K[i],p2=K[i+1],p0=K[i-1]??p1,p3=K[i+2]??p2,t=Math.min(1,Math.max(0,(u-p1.u)/(p2.u-p1.u)))
      const m1=(p2[k]-p0[k])/(p2.u-p0.u||1)*(p2.u-p1.u),m2=(p3[k]-p1[k])/(p3.u-p1.u||1)*(p2.u-p1.u),t2=t*t,t3=t2*t
      return (2*t3-3*t2+1)*p1[k]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[k]+(t3-t2)*m2
    }
    const a=Array.isArray(f[k])?f[k]:[f[k],f[k]],e=f.suave?u*u*(3-2*u):u
    return (a[0]??d)+((a[1]??d)-(a[0]??d))*e
  }
  let cur
  window.prepara=async(f,quality,fps)=>{
    const boat=f.barco||'j80'
    const from=starts.find(x=>x.name===f.salida)
    if(!from)throw new Error('No existe la salida «'+f.salida+'»')
    const s=departureState(boat,from)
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
    for(let i=0;i<(f.segundos??30)*60;i++){S.step(s,w,1/60,env.tide.level);s.heading=f.rumbo;s.x=x0;s.z=z0}
    if(f.fondeado)s.speed=0
    if(f.reloj!==undefined)s.time=f.reloj-7
    const calma=w.wind
    Object.assign(s,f.estado||{})
    const crew=f.patron||'capitan'
    const regatta=f.regata?R.lineUp():undefined
    // `flota`: número de rivales solo para el tráiler (el juego trae tres): se copian los que hay, con otro color.
    const tintes=[0xda5137,0x167d85,0xf2b536,0x2f6fd0,0x3aa35b,0xd0408f,0xf07a1c,0x7a4fd0,0x20b8c8,0xc9d02a,0xb02a2a,0x1d3f7a]
    if(regatta&&f.flota)for(let i=regatta.rivals.length;i<f.flota;i++){const r=regatta.rivals[i%3];regatta.rivals.push({...r,name:'Tráiler '+i,color:tintes[i%tintes.length],s:{...r.s,kite:r.s.kite&&{...r.s.kite}},c:{...r.c},p:{...r.p}})}
    if(regatta)regatta.rivals.forEach((r,i)=>{
      const q=f.rivales?.[i]
      if(q){const h=f.rumbo*rad;Object.assign(r.s,{x:x0+q[0]*Math.cos(h)+q[1]*Math.sin(h),z:z0+q[0]*Math.sin(h)-q[1]*Math.cos(h),speed:s.speed,heel:s.heel});r.s.heading=f.rumbo}
      else Object.assign(r.s,{x:r.s.x-R.startLine.x+x0,z:r.s.z-R.startLine.z+z0})
    })
    // La visita de Gaspar: `salto` = segundos de visita al empezar la toma.
    const pre=7,T0=s.time+pre
    const visit=f.gaspar?{kind:'gaspar',start:T0-f.gaspar.salto,count:1,side:f.gaspar.lado??1,play:true}:undefined
    const n=Math.round(f.dur*fps)
    const g0=valores(f)
    SK.shipmate?.(f.segundo)
    const place=u=>{
      const g=(k,d)=>g0(k,d,u)
      const az=g('az',0)*rad,dist=g('dist',16),side=g('lado',0),proa=g('proa',0)
      cam={p:[s.x-dist*Math.sin(az),g('alto',3),s.z+dist*Math.cos(az)],
        t:[s.x+side*Math.cos(az)+proa*Math.sin(f.rumbo*rad),g('mira',3),s.z+side*Math.sin(az)-proa*Math.cos(f.rumbo*rad)],fov:g('fov',40),near:f.cerca??.2}
      // `avance`: desplaza cámara y mira a lo largo del barco (metros hacia proa), para recorrer la cubierta.
      const av=g('avance',0);if(av){const dx=av*Math.sin(f.rumbo*rad),dz=-av*Math.cos(f.rumbo*rad);cam.p[0]+=dx;cam.p[2]+=dz;cam.t[0]+=dx;cam.t[2]+=dz}
      // `cara`: peso (1 = cámara anclada a la cabeza de `quien`; 0 = órbita del barco). Con la cabeza:
      // `giro` grados alrededor de la cara (0 = de frente, 90 = perfil de estribor suyo), `dcara` metros,
      // `altura` de la cámara y `sobre` del punto de mira, respecto al centro de la cabeza.
      const k=g('cara',0)
      if(k>0){
        const hs=heads(),h=typeof f.quien==='string'?hs.find(x=>x.padre?.includes(f.quien)):hs[f.quien??0]
        if(h){
          const F=h.ejes[f.eje??2],sg=f.ejeSigno??-1
          // El frente de la cara se sigue en vivo, suavizado, para que la cámara no acabe en la nuca si gira la cabeza.
          const yw=Math.atan2(sg*F[0],sg*F[2])-f.rumbo*rad
          if(face.yaw===undefined||fresh){fresh=false;face.yaw=yw}else face.yaw+=Math.atan2(Math.sin(yw-face.yaw),Math.cos(yw-face.yaw))*(f.sigue??.12)
          // La posición va pegada a la cabeza: con retraso, el cabeceo del barco la saca del cuadro.
          face.p=h.p.slice()
          const y=face.yaw+f.rumbo*rad+g('giro',0)*rad,d=g('dcara',1.2),H=face.p
          const fp=[H[0]+d*Math.sin(y),H[1]+g('altura',0),H[2]+d*Math.cos(y)],ft=[H[0],H[1]+g('sobre',0),H[2]]
          const mix=(a,b)=>a+(b-a)*k
          cam.p=cam.p.map((v,i)=>mix(v,fp[i]));cam.t=cam.t.map((v,i)=>mix(v,ft[i]));cam.near=mix(cam.near,.05)
        }
      }
    }
    const face={}
    const move=dt=>{
      if(f.fondeado){s.time+=dt;return}
      const k=Math.max(1,Math.round(dt*60))
      for(let i=0;i<k;i++){
        if(f.luz==='storm'&&gusting)w.wind=gusting(calma,s.time)
        S.step(s,w,dt/k,env.tide.level)
        const V=f.virada
        if(V&&s.time-T0>=V.t){const left=((V.a-f.rumbo+540)%360)-180,turn=Math.sign(left)*Math.min(Math.abs(left),V.vel*dt/k);f.rumbo+=turn;helm=Math.abs(left)>1?Math.sign(left)*(V.cana??.6):0}
        s.heading=f.rumbo;if(f.estado)Object.assign(s,f.estado)
        if(regatta)for(const r of regatta.rivals){S.step(r.s,w,dt/k,env.tide.level);r.s.heading=r.rumbo??f.rumbo}
      }
    }
    let helm=f.cana??0
    const draw=()=>{env.ferry(s.time,true,1,true,w);env.draw(s,helm,false,false,S.loadRatio(s,w),false,true,true,false,visit,false,regatta,crew,false,w)}
    cur={n,place,move,draw,s,fps}
    // Recorre unos segundos sin pintar para que existan la estela y la espuma.
    place(0);skip=true
    for(let i=0;i<pre*10;i++){move(.1);place(0);draw()}
    skip=false
    // `tintes`: tiñe enteras las velas de los rivales pares con el color de su barco (los impares llevan solo las franjas).
    if(regatta&&f.tintes)env.scene.traverse(m=>{
      if(m.name!=='Mayores de regata'&&m.name!=='Foques de regata')return
      const c=m.geometry.attributes.color,per=c.count/regatta.rivals.length,k=new m.material.color.constructor()
      regatta.rivals.forEach((r,i)=>{if(i%2)return;k.set(r.color);for(let j=0;j<per;j++){const a=i*per+j,w=(j/13|0)%6<3?.05:.38;c.setXYZ(a,k.r+(1-k.r)*w,k.g+(1-k.g)*w,k.b+(1-k.b)*w)}})
      c.needsUpdate=true
    })
    await wait(f.espera??9000)
    for(let i=0;i<40;i++){draw();await wait(1500);if(i>0&&!bodyPending(crew))break}
    return {n,escora:Math.round(s.heel),nudos:+(s.speed*1.944).toFixed(1),spi:s.kite?.hoist}
  }
  // Fariña Express: la lancha corre sola por el canal; cámara libre alrededor.
  let view
  window.prepF=async(f,fps)=>{
    view??=expressView(renderer)
    const s=X.race(!!f.moto);Object.assign(s,{phase:'run',speed:f.vel??60,cargo:3,loaded:3,distance:f.desde,x:X.canal(f.desde).x},f.estado||{})
    const n=Math.round(f.dur*fps),g0=valores(f),log=[]
    let t=0,called=false
    const place=u=>{
      const g=(k,d)=>g0(k,d,u),az=g('az',0)*rad,d=g('dist',14)
      if(f.camara==='juego'){cam=undefined;return}
      cam={libre:true,p:[s.x+d*Math.sin(az),g('alto',5),-s.distance+d*Math.cos(az)],t:[s.x+g('lado',0),g('mira',1.5),-s.distance-g('proa',0)],fov:g('fov',50),near:.2}
    }
    const move=dt=>{
      const k=Math.max(1,Math.round(dt*60))
      for(let i=0;i<k;i++){
        const want=X.safeX?X.canal(s.distance+60).x:s.x
        X.advance(s,dt/k,Math.max(-1,Math.min(1,(want-s.x)*.08)),f.turbo!==false)
        if(f.casco)s.hull=100
        t+=dt/k
        if(f.gaspar!==undefined&&!called&&t>=f.gaspar){called=true;log.push('gaspar '+X.callGaspar(s)+' d='+Math.round(s.distance)+' patrol='+s.patrol)}
      }
    }
    const draw=()=>view.draw(s,undefined,f.patron||'sito')
    cur={n,place,move,draw,s,fps}
    place(0);skip=true
    for(let i=0;i<(f.previo??.5)*10;i++){move(.1);place(0);draw()}
    skip=false
    for(let i=0;i<30;i++){draw();await wait(1500);if(i>2&&view.ready())break}
    cur.log=log
    return {n,d:Math.round(s.distance),fase:s.phase,casco:s.hull,patrol:s.patrol,lock:s.lock}
  }
  window.estado=()=>({d:Math.round(cur.s.distance??0),log:cur.log,fase:cur.s.phase,spy:cur.s.spy,rescue:cur.s.rescue,hull:cur.s.hull,vel:Math.round(cur.s.speed)})
  // Avanza hasta el fotograma i (pinta solo ese) y lo devuelve como JPEG.
  window.cuadro=i=>{
    if(i===0){at=0;fresh=true}
    skip=true
    while(at<i){cur.move(1/cur.fps);at++;if(at<i){cur.place(at/Math.max(1,cur.n-1));cur.draw()}}
    skip=false
    cur.place(i/Math.max(1,cur.n-1));cur.draw()
    return renderer.domElement.toDataURL('image/jpeg',.93)
  }
})
for(const name of want){
  const f=shots[name],t=Date.now()
  if(!f){console.log(name,'no está');continue}
  try{
    await mkdir(out+name,{recursive:true})
    const data=await page.evaluate(([f,q,fps])=>f.farina?window.prepF(f,fps):window.prepara(f,q,fps),[f,+(process.env.CALIDAD||3),fps])
    console.log(name,JSON.stringify(data),'preparada en',Math.round((Date.now()-t)/1000)+' s')
    const list=process.env.SOLO?process.env.SOLO.split(',').map(v=>+v<0?data.n-1:+v):Array.from({length:Math.ceil(data.n/paso)},(_,k)=>k*paso)
    for(const i of list){
      const url=await page.evaluate(i=>window.cuadro(i),i)
      await writeFile(out+name+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(url.split(',')[1],'base64'))
    }
    console.log(name,JSON.stringify(await page.evaluate(()=>window.estado())),JSON.stringify(await page.evaluate(()=>window.cabezas())))
    console.log(name,'hecha en',Math.round((Date.now()-t)/1000)+' s,',list.length,'fotogramas')
  }catch(e){console.log(name,'FALLO',e.message.slice(0,300))}
}
await browser.close()
