// Sube a la tarjeta las mismas teselas que el terreno presta al cambiar de zona.
// Muestra la textura de cada destino sin luz, relieve ni retoques del sombreador.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const routes={rias:['2-6','6-2','1-4'],creus:['1-3','4-1','1-0'],eivissa:['6-6','5-10','2-4']}
const [out,...selected]=process.argv.slice(2)
const {RANDE_ROOT=process.cwd(),WEBGPU,CHROME_PATH='/usr/bin/chromium',PRUEBA='alternar'}=process.env
const gpu=WEBGPU==='1',maps=selected.length?selected:['rias']
assert.ok(out&&maps.every(name=>routes[name])&&['alternar','normal','enteras'].includes(PRUEBA))
await mkdir(out,{recursive:true})
const server=await createServer({root:RANDE_ROOT,configFile:false,cacheDir:'node_modules/.vite-rande-terrain',
  server:{host:'127.0.0.1',port:0,hmr:false,ws:false,watch:null},
  plugins:[{name:'terrain-three',resolveId(id){if(id==='/terrain-three.js')return id},
    load(id){if(id==='/terrain-three.js')return "export * from 'three/webgpu'"}}]})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:CHROME_PATH,args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
    ...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
  for(const map of maps){
    const page=await browser.newPage(),warnings=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/gl_invalid|validation error|invalid shader|uncaptured error/i.test(m.text()))warnings.push(m.text())
    })
    page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
    await page.route('**/teselas?*',route=>route.fulfill({contentType:'text/html',body:
      '<!doctype html><link rel="icon" href="data:,"><title>Control de texturas</title>'}))
    await page.goto(server.resolvedUrls.local[0]+'teselas?mapa='+map+(PRUEBA==='enteras'?'&texturas=enteras':''))
    const data=await page.evaluate(async({gpu,mode,route:[a,b,c],late})=>{
      const [T,{loadTerrain},{photosFor,sheetOf},{tileCorner,sheets}]=await Promise.all([
        import('/terrain-three.js'),import('/src/terrain.ts'),import('/src/photo-pack.ts'),import('/src/sheets.ts')])
      const renderer=new T.WebGPURenderer({forceWebGL:!gpu})
      await renderer.init()
      const native=!!renderer.backend.isWebGPUBackend,astc=renderer.hasFeature('texture-compression-astc')
      if(native!==gpu||(!astc&&mode!=='enteras'))throw Error('Falta el motor solicitado o la extensión ASTC')
      photosFor(renderer)
      const size=384,scene=new T.Scene(),bench=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4)
      const material=new T.MeshBasicMaterial({toneMapped:false})
      bench.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
      camera.position.z=1
      renderer.setSize(size,size)
      document.body.appendChild(renderer.domElement)
      const terrain=await loadTerrain(scene,new T.Color(0x98b3c2))
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
      canvas.width=canvas.height=size
      async function read(map){
        material.map=map
        renderer.render(bench,camera)
        // Copia síncrona del dibujo antes de presentarlo. En SwiftShader,
        // drawImage(canvasWebGPU) puede copiar el lienzo todavía vacío.
        const frame=new Image()
        frame.src=renderer.domElement.toDataURL('image/png')
        await frame.decode()
        ctx.drawImage(frame,0,0)
        return {rgb:ctx.getImageData(0,0,size,size).data,url:canvas.toDataURL('image/jpeg',.94)}
      }
      // Un fallo de copia al preparar el bitmap es una salida prevista en packed().
      // No se alteran la fotografía de partida, el resultado ni la API de subida.
      let fail=false,misses=0
      const bitmap=window.createImageBitmap.bind(window)
      window.createImageBitmap=(image,...rest)=>{
        if(fail&&image instanceof HTMLImageElement&&/\/n?\d+-n?\d+\.webp(\?|$)/.test(image.src)){
          misses++
          return Promise.reject(new DOMException('Bitmap no disponible','InvalidStateError'))
        }
        return bitmap(image,...rest)
      }
      const {gl,device}=renderer.backend,frames=[],sources=new Map(),slots=new Map(),calls=[],faults=[]
      let tile
      function record(level,w,h,bytes,error){
        const want=16*Math.ceil(w/4)*Math.ceil(h/4)
        const step={tile,level,w,h,bytes,want,error}
        calls.push(step)
        if(bytes!==want||error)faults.push(step)
      }
      if(gl){
        const upload=gl.compressedTexSubImage2D
        gl.compressedTexSubImage2D=function(...args){
          const value=upload.apply(this,args)
          const [,level,,,w,h,,data]=args
          record(level,w,h,data.byteLength,this.getError())
          return value
        }
      }else{
        const upload=device.queue.writeTexture
        device.queue.writeTexture=function(...args){
          const value=upload.apply(this,args)
          const [{texture,mipLevel:i=0},data,layout,extent]=args
          if(texture.format.startsWith('astc-4x4')){
            const w=Math.max(1,texture.width>>i),h=Math.max(1,texture.height>>i)
            const valid=layout.bytesPerRow===16*Math.ceil(w/4)&&extent.width===4*Math.ceil(w/4)&&extent.height===4*Math.ceil(h/4)
            record(i,w,h,data.byteLength,valid?0:'Bloques incompletos')
          }
          return value
        }
      }
      const names=new Set(sheets.flatMap(s=>s.photos)),path=[a,b,a,b,c,b,a,b],arrivals=[]
      const chart=({x,z})=>terrain.photos.find(p=>p.x===x&&p.z===z&&p.width===4096&&p.depth===4096)?.image
      function visit(key){
        const {x,z}=tileCorner(key)
        terrain.updateTerrain(x+2048,z+2048,0)
        return scene.children.filter(m=>m.visible&&m.name.startsWith('Terreno ')).flatMap(m=>{
          const name=m.name.split(' ')[1],p=tileCorner(name)
          return names.has(name)&&Math.hypot(p.x-x,p.z-z)<=4900?[{name,m}]:[]
        })
      }
      async function waitFor(key,ready){
        const limit=performance.now()+90000
        while(!ready()){
          if(performance.now()>limit)throw Error('No acabó la carga de '+key)
          await new Promise(done=>setTimeout(done,40))
        }
      }
      if(late){
        // Tres cambios seguidos antes de que pueda resolverse la primera
        // petición. Después, parada y cruce del umbral de actualización.
        const pending=new Map()
        for(const key of [a,c,b])for(const {name,m} of visit(key))pending.set(name,m)
        if(terrain.loaded()||!pending.size)throw Error('La prueba necesita fotos pendientes')
        // Una petición de terreno sin triángulos visibles también cuenta en
        // loaded(). Esperar a las hojas concretas y no a una cifra global.
        await waitFor(b,()=>[...pending.keys()].every(name=>chart(tileCorner(name))?.dataset.tile===name+'.webp'))
        const {x,z}=tileCorner(b)
        for(const movement of [0,63,64]){
          terrain.updateTerrain(x+2048+movement,z+2048,0)
          const old=[]
          let full=0
          for(const [name,first] of pending){
            // En el Mediterráneo se sueltan mallas finas durante el viaje.
            // Medir el nivel que está en escena, nunca un objeto retirado.
            const family=scene.children.filter(m=>m.name.startsWith('Terreno '+name+' · '))
            const mesh=family.find(m=>m.visible)??(first.parent===scene?first:family[0])
            if(!mesh)throw Error('No hay terreno para '+name)
            const p=tileCorner(name),t=mesh.material.map
            if(chart(p)?.dataset.tile!==name+'.webp')faults.push({name,error:'Falta la foto en la carta'})
            if(Math.hypot(p.x-x-movement,p.z-z)>=6800){
              if(!t.isCanvasTexture||t.image.width!==384||t.image.height!==384)old.push(name)
            }else if(sheetOf(t).picture!==chart(p))faults.push({name,error:'Falta la foto cercana'})
            if(!t.isCanvasTexture)full++
          }
          if(old.length)faults.push({movement,old,error:'Fotos lejanas todavía enteras'})
          arrivals.push({movement,total:pending.size,full,old})
        }
      }
      for(const [i,key] of path.entries()){
        const before=misses
        fail=mode==='alternar'&&[1,2,5,7].includes(i)
        const near=visit(key)
        await waitFor(key,()=>near.every(({m,name})=>sheetOf(m.material.map).picture?.dataset?.tile===name+'.webp'))
        const uploads=[]
        if(device)device.pushErrorScope('validation')
        for(const {name,m} of near){
          const t=m.material.map,{levels}=sheetOf(t)
          tile=name
          // Suma de niveles de cada reserva, sin contar alineación ni el
          // resto de la escena. El visor de referencia queda fuera.
          if(!slots.has(t.id)){
            let {width:w,height:h}=t.image,bytes=0
            for(;;){
              bytes+=t.isCompressedTexture?16*Math.ceil(w/4)*Math.ceil(h/4):4*w*h
              if(w===1&&h===1)break
              w=Math.max(1,w>>1);h=Math.max(1,h>>1)
            }
            slots.set(t.id,bytes)
          }
          uploads.push({tile,id:t.id,w:t.image.width,h:t.image.height,astc:!!t.isCompressedTexture,
            packed:!!levels,bytes:t.mipmaps.map(l=>l.data.byteLength)})
          try{renderer.initTexture(t)}catch(e){faults.push({key,tile,error:e.message})}
        }
        const target=near.find(n=>n.name===key)?.m.material.map
        const picture=chart(tileCorner(key))
        if(!target||!picture||!new URL(picture.src).pathname.endsWith('/'+key+'.webp'))throw Error('Falta la tesela '+key)
        if(picture!==sheetOf(target).picture)faults.push({key,error:'La carta y el terreno difieren'})
        // La fotografía que usa la carta, con el mismo muestreo en la GPU.
        if(!sources.has(key)){
          const ref=new T.Texture(picture)
          ref.colorSpace=T.SRGBColorSpace
          ref.anisotropy=4
          ref.needsUpdate=true
          sources.set(key,ref)
        }
        const source=await read(sources.get(key))
        let result
        try{result=await read(target)}catch(e){faults.push({key,error:e.message})}
        let delta=0
        if(result)for(let n=0;n<source.rgb.length;n++)if(n%4!==3)delta+=Math.abs(source.rgb[n]-result.rgb[n])
        for(const image of [source,result])if(image){
          let lo=255,hi=0
          for(let n=1;n<image.rgb.length;n+=4){lo=Math.min(lo,image.rgb[n]);hi=Math.max(hi,image.rgb[n])}
          if(hi-lo<20)faults.push({key,error:'Imagen sin detalle'})
        }
        if(device){
          await device.queue.onSubmittedWorkDone()
          const err=await device.popErrorScope()
          if(err)faults.push({key,error:err.message})
        }else{
          const error=gl.getError()
          if(error)faults.push({key,error})
        }
        frames.push({key,fail,misses:misses-before,slots:slots.size,bytes:[...slots.values()].reduce((n,b)=>n+b,0),
          uploads,mae:result?delta/(size*size*3):null,source:source.url,result:result?.url})
      }
      return {native,astc,frames,calls,faults,arrivals}
    },{gpu,mode:PRUEBA,route:routes[map],late:process.env.TARDIAS==='1'})
    await page.close()
    let expected=0
    for(const [i,f] of data.frames.entries()){
      const file=join(out,map+'-'+i+'-'+f.key)
      for(const k of ['source','result'])if(f[k]){
        await writeFile(file+'-'+k+'.jpg',Buffer.from(f[k].split(',')[1],'base64'),{flag:'wx'})
        delete f[k]
      }
      const want=PRUEBA!=='enteras'&&!f.fail
      if(f.mae===null||f.mae>(want?5:0)||f.fail!==!!f.misses)errors.push(file)
      for(const u of f.uploads){
        const count=want?1+Math.floor(Math.log2(Math.max(u.w,u.h))):0
        expected+=count
        if(u.astc!==want||u.packed!==want||u.bytes.length!==count||u.bytes.includes(0))errors.push(file+' '+u.tile)
      }
    }
    if(data.frames.at(-1).slots!==data.frames.at(-2).slots)errors.push(map+' sigue reservando texturas')
    if(data.calls.length!==expected)errors.push(map+' no coincide con la cadena de niveles prevista')
    if(warnings.length||data.faults.length)errors.push({map,problem:data.faults[0]??warnings[0]})
    await writeFile(join(out,map+'.json'),JSON.stringify({map,mode:PRUEBA,chromium:browser.version(),warnings,...data},null,2),{flag:'wx'})
    console.log(map,{faults:data.faults.length,warnings:warnings.length,uploads:data.calls.length,
      arrivals:data.arrivals,
      copies:data.frames.map(f=>f.misses),slots:data.frames.map(f=>f.slots),mae:data.frames.map(f=>f.mae===null?null:+f.mae.toFixed(2))})
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
