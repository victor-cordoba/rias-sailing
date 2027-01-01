// PATRÓN · plano secuencia de nueve segundos, 24 fotogramas por segundo.
// CHROME_PATH=/usr/bin/chromium node scripts/qa/voadora-toma.mjs /tmp/motor
// Solo en este servidor de prueba, el reloj se detiene entre fotografías.
// No se cambia ninguna posición, velocidad, mando, postura ni material.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {listen} from './voadora-toma-audio.mjs'

const [folder]=process.argv.slice(2)
assert.ok(folder,'Indica la carpeta del rodaje')
const root=process.cwd(),out=resolve(folder),fps=24
const cacheDir=join(out,'vite'),size=(process.env.SIZE||'1194x834').split('x').map(Number)
const viewport={width:size[0],height:size[1]},frames=9*fps
const test=process.env.ENSAYO==='1'
await mkdir(out,{recursive:true})
const server=await createServer({root,cacheDir,configFile:false,plugins:[{
  name:'reloj-voadora',enforce:'pre',
  transform(source,id){
    if(!id.endsWith('/src/main.ts'))return
    const marker='requestAnimationFrame(frame)'
    assert.equal(source.split(marker).length,2)
    return source.replace(marker,`
      if(window.rodaje){
        window.avance=ms=>{
          frame(previous+ms)
          const panel=document.getElementById('launch-wheel')
          const r=panel.getBoundingClientRect()
          return {time:s.time,speed:s.speed,wind:c.wind,launch:{...s.launch},knots:waterSpeed(s)/knot,
            pivot:r.x+r.width/2,heading:s.heading,pressed:+panel.getAttribute('aria-valuenow'),
            open:!document.getElementById('launch-limits').hidden,
            limit:document.getElementById('launch-limit-value').textContent}
        }
      }else requestAnimationFrame(frame)`)
  }
}],server:{host:'127.0.0.1',port:0,watch:null,fs:{allow:[root,await realpath(join(root,'node_modules')),cacheDir]}}})
let browser
const errors=[],samples=[],touches=[]
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-webgpu','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport,hasTouch:true,deviceScaleFactor:1})
  page.setDefaultTimeout(600000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const client=await page.context().newCDPSession(page)
  await page.goto(server.resolvedUrls.local[0]+'?barco=lancha&tripulante=capitan&motor=webgl',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('splash').hidden)
  await page.locator('#launch-wheel').waitFor()
  const device=await page.locator('#device').textContent()
  assert.match(device,/^WebGL 2/)
  console.log(device,viewport)
  async function spot(selector){
    const p=await page.evaluate(sel=>{
      const e=document.querySelector(sel),b=e?.getBoundingClientRect()
      if(!b||!b.width||!b.height)return
      const x=b.x+b.width/2,y=b.y+b.height/2
      if(e.contains(document.elementFromPoint(x,y)))return {x,y,w:b.width,h:b.height}
    },selector)
    assert.ok(p,'Control tapado '+selector)
    return p
  }
  async function tap(selector){
    const {x,y}=await spot(selector)
    await page.touchscreen.tap(x,y)
    touches.push({frame:samples.length,selector,x,y})
  }
  const start=await spot('#launch-wheel')
  assert.ok(Math.abs(start.x-viewport.width/2)<.5)
  for(let i=0;i<7;i++){
    await tap('#view')
    if(await page.locator('#helm-view').getAttribute('aria-pressed')==='true')break
  }
  assert.equal(await page.locator('#helm-view').getAttribute('aria-pressed'),'true')
  await page.touchscreen.tap(Math.round(viewport.width*.46),Math.round(viewport.height*.43))
  await page.locator('#launch-wheel.aro').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForLoadState('networkidle')
  await page.evaluate(async()=>{
    for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
    window.rodaje=true
  })
  await page.waitForFunction(()=>!!window.avance)
  const wheel=await spot('#launch-wheel'),lever=await spot('#launch-lever')
  assert.ok(Math.abs(wheel.x-viewport.width/2)<.5)
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const grip=a=>({id:1,x:wheel.x+Math.sin(a)*wheel.w*.408,y:wheel.y-Math.cos(a)*wheel.h*.408})
  const throttle=v=>({id:2,x:lever.x,y:lever.y-v*lever.h*.294})
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
  const schedule=async i=>{
    if(i===fps)await tap('#launch-limit')
    if(i===3*fps)await tap('#launch-limits [data-gear="0"]')
    if(i===4*fps){
      await touch('touchStart',grip(0))
      await touch('touchStart',grip(0),throttle(0))
    }
    if(i>=4*fps&&i<8*fps){
      const sec=i/fps-4
      const angle=.353*(ease((sec-.45)/1.1)-ease((sec-2.64)/1.25))
      await touch('touchMove',grip(angle),throttle(ease(sec/1.45)))
    }
    if(i===8*fps)await touch('touchEnd')
  }
  const record=extra=>writeFile(join(out,'toma.json'),JSON.stringify({fps,viewport,device,test,start,wheel,lever,
    touches,samples,errors,...extra},null,2)+'\n')
  for(let i=0;i<frames;i++){
    await schedule(i)
    const s=await page.evaluate(async ms=>{
      const telemetry=window.avance(ms)
      await new Promise(requestAnimationFrame)
      return telemetry
    },1000/fps)
    samples.push(s)
    assert.ok(Math.abs(s.pivot-viewport.width/2)<.5)
    assert.equal(s.open,i>=fps&&i<3*fps)
    assert.equal(s.launch.gear,i<3*fps?1:0)
    if(i<4*fps)assert.equal(s.launch.lever,0)
    if(!test||i%fps===0||i===frames-1){
      const {data}=await client.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true})
      await writeFile(join(out,String(i).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'))
    }
    if(i%fps===0||i===frames-1){
      console.log(i,'limitador',s.limit,s.open?'abierto':'cerrado',s.pressed,s.heading.toFixed(1),s.speed.toFixed(2))
      await record({})
      assert.deepEqual(errors,[])
    }
  }
  assert.ok(Math.max(...samples.map(f=>f.launch.steer))>.55)
  assert.ok(Math.abs(samples.at(-1).launch.steer)<.06)
  assert.ok(samples.at(-1).speed>1)
  assert.ok(Math.abs(samples.at(-1).time-samples[0].time-(frames-1)/fps)<.02)
  const {data,...audio}=await page.evaluate(listen,{samples,fps})
  await writeFile(join(out,'mar.pcm'),Buffer.from(data,'base64'))
  await record({audio})
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
if(!test)execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i','%04d.jpg',
  '-f','s16le','-ar','48000','-ac','2','-i','mar.pcm','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',
  '-crf','16','-c:a','aac','-b:a','192k','-movflags','+faststart','voadora.mp4'],{cwd:out})
