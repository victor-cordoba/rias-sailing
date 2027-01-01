// Solo los cuatro encuadres de oclusión de voyage y dos controles adicionales
// de estabilidad A/A y B/B. El umbral de RGB es exactamente cero.
// RIA_DEV_PORT=5191 CHROME_PATH=/usr/bin/chromium node scripts/qa/oclusion-cies.mjs /tmp/oclu
// WEBGPU=1 usa la lectura directa del lienzo WebGPU antes de la presentación.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const out=process.argv[2]||'tmp/oclusion'
const gpu=process.env.WEBGPU==='1'
const errors=[]
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
 args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu']]})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{console.log(m.type(),m.text().slice(0,320));if(m.type()==='error'||/validation error/i.test(m.text()))errors.push(m.text().slice(0,360))})
 page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
 await page.addInitScript(()=>{
   window.ridgeShaders=[]
   if(window.WebGL2RenderingContext){
     const f=WebGL2RenderingContext.prototype.shaderSource
     WebGL2RenderingContext.prototype.shaderSource=function(s,code){
       if(code.includes('textureGrad('))window.ridgeShaders.push(code)
       return f.call(this,s,code)
     }
   }
   if(window.GPUDevice){
     const f=GPUDevice.prototype.createShaderModule
     GPUDevice.prototype.createShaderModule=function(options){
       if(options.code.includes('textureSampleGrad('))window.ridgeShaders.push(options.code)
       return f.call(this,options)
     }
   }
 })
 await page.route('**/travesia',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
 page.setDefaultTimeout(420000)
 await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/travesia')
 const begin=await page.evaluate(async gpu=>{
   const [{makeScene},{start},{starts},{landmarks}]=await Promise.all([import('/src/scene.ts'),import('/src/sim.ts'),import('/src/navigation.ts'),import('/src/landmarks.ts')])
   const env=await makeScene()
   const canvas=env.canvas,gl=gpu?undefined:canvas.getContext('webgl2')
   if(gpu&&!canvas.getContext('webgpu'))throw Error('Falta WebGPU')
   if(!gpu&&!gl)throw Error('Falta WebGL 2')
   const w=canvas.width,h=canvas.height
   const flat=document.createElement('canvas')
   flat.width=w;flat.height=h
   const ctx=flat.getContext('2d',{willReadFrequently:true})
   const read=()=>{
     if(gl){
       const bytes=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
       return bytes
     }
     // Con SwiftShader, drawImage(canvasWebGPU) puede copiar solo el fondo.
     // Guardar el dibujo en PNG antes de presentarlo, como en rande-terrain.
     const frame=new Image()
     frame.src=canvas.toDataURL('image/png')
     return frame.decode().then(()=>{
       ctx.clearRect(0,0,w,h)
       ctx.drawImage(frame,0,0)
       return ctx.getImageData(0,0,w,h).data
     })
   }
   function png(bytes){
     const img=ctx.createImageData(w,h)
     for(let j=0;j<h;j++){
       const y=gpu?j:h-1-j
       img.data.set(bytes.subarray(y*w*4,(y+1)*w*4),j*w*4)
     }
     ctx.putImageData(img,0,0)
     return flat.toDataURL().split(',')[1]
   }
   env.change('noon');env.quality(1.5)
   const t=9179.483333283903
   env.orient(29,34)
   env.draw({...start(),x:-14015,z:2373,time:t,heading:346},0,true,false,.19891212185,false)
   const sailBuffer=await read()
   const sails=png(sailBuffer)
   const contrast=bytes=>{
     let light=0,dark=255
     for(let k=0;k<bytes.length;k+=4){
       light=Math.max(light,bytes[k]);dark=Math.min(dark,bytes[k])
     }
     return light-dark
   }
   const first=contrast(sailBuffer)
   console.log('Contraste del primer PNG',first)
   if(first<=50){
     // Prueba puntual de costa con la lectura PNG de rande-terrain
     // en el mismo navegador. No aprobar si falla la toma de arranque.
     const pose={...start(),...starts.find(p=>p.name==='Cantil · Oeste do Lago')}
     env.aim(landmarks.find(p=>p.name==='Dique do Lago'))
     env.tide.set(0)
     await new Promise(done=>requestAnimationFrame(done))
     env.draw(pose,0,false,false,0,true,false)
     const shore=await read()
     console.log('Contraste del PNG de costa',contrast(shore))
     return {w,h,backend:env.backend,sails,shore:png(shore)}
   }
   env.ferry(t,true,1)
   const cape='Cantil · Oeste do Lago',lake='Lago dos Nenos · Oeste'
   const views=[[cape,'Cantil do Lago',0],[cape,'Cantil do Lago',1.2],[cape,'Dique do Lago',0],[lake,'Dique do Lago',0]]
   window.measure=async()=>{
     const comparisons=[],images={}
     for(const i of [0,1,2,3,2]){
       const [origin,name,level]=views[i],repeated=comparisons.length>=4
       const fix=starts.find(p=>p.name===origin)
       const target=landmarks.find(p=>p.name===name)
       if(!fix||!target)throw Error('Falta la vista de '+origin+' a '+name)
       const pose={...start(),...fix}
       env.aim(target)
       env.tide.set(level)
       // Enviar el par completo sin dejar entrar nuevas texturas entre tomas.
       const sequence=[]
       for(const mode of repeated?'AABBA':'AB'){
         env.draw(pose,0,false,false,0,true,mode==='B')
         sequence.push({mode,data:read(),stats:env.stats()})
       }
       let prior
       for(const {mode,data,stats} of sequence){
         const bytes=await data
         if(prior){
           let changed=0,max=0,light=0,dark=255
           const pixels=[]
           for(let k=0;k<bytes.length;k+=4){
             const d=Math.max(Math.abs(prior.bytes[k]-bytes[k]),Math.abs(prior.bytes[k+1]-bytes[k+1]),Math.abs(prior.bytes[k+2]-bytes[k+2]))
             if(d){
               changed++;max=Math.max(max,d)
               if(pixels.length<32)pixels.push([(k/4)%w,gpu?Math.floor(k/4/w):h-1-Math.floor(k/4/w),d])
             }
             light=Math.max(light,prior.bytes[k]);dark=Math.min(dark,prior.bytes[k])
           }
           const row={origin,name,level,pair:prior.mode+'/'+mode,changed,max,contrast:light-dark,before:prior.stats,after:stats,pixels}
           console.log(name,row.pair,level,changed,max,stats,row.contrast)
           comparisons.push(row)
           if(row.contrast<=50)throw Error('Lienzo vacío en '+row.name)
         }
         if(i===2&&!repeated)images[mode]=png(bytes)
         prior={mode,bytes,stats}
       }
     }
     env.aim()
     env.orient()
     env.tide.set(0)
     const pose={...start(),x:-14015,z:2373,time:t,heading:346}
     env.draw(pose,0,true,false,.19891212185,false,true,false,false,undefined,true)
     const amura=await read()
     if(contrast(amura)<=50)throw Error('Amura en negro')
     images.amura=png(amura)
     return {comparisons,images,shaders:window.ridgeShaders}
   }
   return {w,h,backend:env.backend,sails}
 },gpu)
 assert.equal(begin.backend,gpu?'WebGPU':'WebGL 2')
 assert.deepEqual([begin.w,begin.h],[960,540])
 console.log(begin.backend,begin.w,begin.h)
 await writeFile(join(out,'panos.png'),Buffer.from(begin.sails,'base64'))
 if(begin.shore){
   await writeFile(join(out,'costa.png'),Buffer.from(begin.shore,'base64'))
   assert.fail('Primer PNG vacío')
 }
 const {comparisons,images,shaders}=await page.evaluate(()=>window.measure())
 await writeFile(join(out,'medidas.json'),JSON.stringify({api:begin.backend,comparisons,errors},null,2))
 for(const [id,data] of Object.entries(images))await writeFile(join(out,id+'.png'),Buffer.from(data,'base64'))
 for(const [id,shader] of shaders.entries())await writeFile(join(out,id+(gpu?'.wgsl':'.glsl')),shader)
 assert.deepEqual(errors,[])
 assert.deepEqual(comparisons.map(c=>c.pair),['A/B','A/B','A/B','A/B','A/A','A/B','B/B','B/A'])
 assert.equal(images.A===images.B,true,'Los dos PNG de la misma toma deben coincidir')
 for(const row of comparisons){
   assert.ok(row.contrast>50,'Lienzo vacío')
   assert.equal(row.changed,0,'La oclusión o una repetición cambió píxeles visibles')
   if(row.name==='Cantil do Lago')assert.ok(parseInt(row.after)<parseInt(row.before))
 }
}finally{await browser.close()}
