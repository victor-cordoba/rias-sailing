// La palanca del motor con el dedo, con la rueda a la vez y con el teclado.
// Necesita el servidor de desarrollo:  node scripts/palanca/probar.mjs carpeta [barco]
// SIZE=ancho x alto, WEBGPU=1. Abre una travesía guardada con las velas abajo.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {start,defaults} from '../../src/sim.ts'
import {pack} from '../../src/saved.ts'
import {setTo} from '../../src/reef.ts'
const dir=process.argv[2],boat=process.argv[3]||'j80',gpu=process.env.WEBGPU==='1'
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:+process.env.DPR||1})
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  const s={...start(boat),x:-9200,z:3900,heading:330,speed:0,rig:setTo('down')}
  await page.addInitScript(v=>localStorage.setItem('ria-travesia',v),JSON.stringify(pack(s,{...defaults(),wind:7,from:330},{place:0,tide:'0',light:'noon',assist:'auto'})))
  await page.goto(`http://127.0.0.1:${process.env.RIA_PORT||5173}/`)
  await page.waitForFunction(()=>document.querySelector('#splash').hidden)
  await page.locator('#title .zarpar').waitFor()
  await page.evaluate(()=>document.querySelector('#title').click())
  await page.locator('#title').waitFor({state:'detached'})
  await page.locator('#engine-pad .engine-lever').waitFor()
  const touch=await context.newCDPSession(page)
  // Moves reach the page with its frames, and by software those are slow.
  const fingers=async(type,...points)=>{
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(done,30)))))
  }
  const read=()=>page.evaluate(()=>({gas:+document.querySelector('#gas').value,words:document.querySelector('#engine-state').textContent,tiller:+document.querySelector('#tiller').value}))
  const shot=async name=>{await page.waitForTimeout(700);await page.screenshot({path:`${dir}/${boat}-${width}x${height}-${name}.png`})}
  const middle=async q=>{const b=await page.locator(q).boundingBox();return [b.x+b.width/2,b.y+b.height/2,b]}
  const [x,y,box]=await middle('#engine-pad .engine-lever')
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,'la palanca cabe entera')
  await shot('punto-muerto')
  // Resting a finger on it changes nothing.
  await fingers('touchStart',[x,y,1]);await fingers('touchEnd')
  assert.equal((await read()).gas,0)
  // One pixel of finger in the harbour range.
  await fingers('touchStart',[x,y,1]);await fingers('touchMove',[x,y-18,1]);const a=await read()
  await fingers('touchMove',[x,y-19,1]);const b=await read()
  console.log('un píxel cerca del ralentí:',(b.gas-a.gas).toFixed(1),'%')
  assert.ok(a.gas>12&&b.gas>a.gas&&b.gas-a.gas<1.6)
  // A second finger on the helm while the first keeps the lever.
  const [tx,ty]=await middle('#tiller')
  await fingers('touchStart',[x,y-19,1],[tx,ty,2]);await fingers('touchMove',[x,y-40,1],[tx+30,ty,2])
  await page.waitForTimeout(300)
  const both=await read();console.log('dos dedos',both)
  assert.ok(both.gas>b.gas&&both.tiller!==0)
  await fingers('touchMove',[x,y-200,1],[tx+30,ty,2]);assert.equal((await read()).gas,100)
  await fingers('touchEnd');await shot('avante')
  await fingers('touchStart',[x,y-50,1]);await fingers('touchMove',[x,y+250,1]);assert.equal((await read()).gas,-100)
  await fingers('touchEnd');await shot('atras')
  // Keyboard, with nothing focused and with the slider focused.
  await page.keyboard.press('n');assert.equal((await read()).gas,0)
  await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');await page.waitForTimeout(700)
  const keys=await read();assert.match(keys.words,/^Avante (9|10) %/)
  await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');assert.equal((await read()).gas,0)
  await page.locator('#gas').focus();await page.keyboard.press('ArrowDown');await page.waitForTimeout(700)
  assert.match((await read()).words,/^Atrás 5 %/)
  await page.keyboard.press('0');assert.equal((await read()).gas,0)
  assert.deepEqual(errors,[])
  console.log(boat,width,height,gpu?'WebGPU':'WebGL 2','· dedo, dos dedos y teclado OK')
}finally{await browser.close()}
