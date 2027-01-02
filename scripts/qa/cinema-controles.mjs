// Isolated DOM regression. cinema-juego.mjs covers the actual sea and renderer.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const {CHROME_PATH='/usr/bin/chromium',BASE='http://127.0.0.1:5173/'}=process.env
const browser=await chromium.launch({executablePath:CHROME_PATH})
try{
  const page=await browser.newPage({hasTouch:true})
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  await page.route('**/control-cine',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><button id="view">Cámara</button><div id="cameras"></div><select id="light"><option value="night">Noche</option><option value="noon">Mediodía</option></select><canvas></canvas>'}))
  await page.goto(BASE+'control-cine')
  await page.evaluate(async()=>{
    await Promise.all(['instruments','cockpit','settings','dashboard','title'].map(n=>import('/src/'+n+'.css')))
    const {cinemaEntry}=await import('/src/cinema-entry.ts')
    let paused=false
    const menu=document.getElementById('cameras')
    window.inspector=cinemaEntry({menu,canvas:document.querySelector('canvas'),boat:{x:0,z:0,time:2.4,heading:90,boat:'oceanis'},map:'rias',
      available:()=>true,release:()=>{},paused:()=>paused,pause:on=>{paused=on},invalidate:()=>{},
      sky:document.getElementById('light'),liveSky:()=>false,
      viewfinder:gate=>{window.gate=gate;gate?.viewport(innerWidth,innerHeight)}})
    await window.inspector.open()
    await document.fonts.ready
  })
  async function testBounds(name,width,height){
    const faults=await page.evaluate(()=>{
      const out=[]
      for(const el of document.querySelectorAll('#cine :is(input,button,select)')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const code=el.id+' '+[r.x,r.y,r.width,r.height].map(Math.round).join(',')
        if(r.left<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||r.top<0||r.width<43.9||r.height<43.9)out.push('límites '+code)
        if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))out.push('oculto '+code)
      }
      return out
    })
    failures.push(...faults.map(t=>width+'×'+height+' '+name+' '+t))
  }
  const sizes=[[320,568],[360,740],[375,667],[390,844],[568,320],[844,390],[1194,834],[834,1194],[1440,900]]
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    for(const name of ['lens','move','sky','route']){
      await page.locator('#cine-'+name).tap()
      await testBounds(name,width,height)
    }
  }
  await page.locator('#cine-move').tap()
  await page.locator('#cine-dive').tap()
  assert.equal(await page.locator('#cine-rig').inputValue(),'seguir')
  assert.match(await page.locator('#cine-height').textContent(),/Bajo la marea/)
  assert.equal(await page.evaluate(()=>gate.pose.y),-1.25)
  await page.locator('#cine-rig').selectOption('libre')
  assert.equal(await page.evaluate(()=>gate.pose.y),-1.25)
  await page.locator('#cine-rig').selectOption('vista')
  await page.locator('#cine-route').tap()
  await page.locator('#cine-rig').selectOption('seguir')
  await page.locator('#cine-add').tap()
  await page.locator('#cine-move').tap()
  await page.locator('#cine-aerial').tap()
  await page.locator('#cine-route').tap()
  await page.locator('#cine-add').tap()
  await page.locator('#cine-go').tap()
  const ys=await page.evaluate(()=>Array.from({length:80},()=>{inspector.advance(.1);return gate.pose.y}))
  assert.ok(ys[0]<8&&ys.at(-1)>43)
  for(let n=0;n<2;n++){
    await page.locator('#cine-photo').tap()
    await page.evaluate(()=>inspector.frame())
    await page.locator('#cine-save').waitFor({state:'visible'})
    const ready=page.waitForEvent('download',{timeout:6000})
    await page.locator('#cine-save').tap()
    assert.ok((await ready).suggestedFilename().endsWith('.png'))
    await page.locator('#cine-back').tap()
  }
  await page.locator('#cine-format').selectOption('9:16')
  const portrait=await page.locator('#cine-resolution').textContent()
  await page.locator('#cine-rig').selectOption('libre')
  await page.locator('#cine-format').selectOption('4:5')
  await page.locator('#cine-add').tap()
  await page.locator('#cine-clean').tap()
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#cine[open]').count())
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#cine').count(),0)
  await page.keyboard.press('c')
  await page.locator('#cine-rig').selectOption('seguir')
  assert.equal(await page.locator('#cine-marks option').count(),2)
  assert.equal(await page.locator('#cine-format').inputValue(),'9:16')
  assert.equal(await page.locator('#cine-resolution').textContent(),portrait)
  await page.locator('#cine-rig').selectOption('libre')
  assert.equal(await page.locator('#cine-format').inputValue(),'4:5')
  assert.equal(await page.locator('#cine-marks option').count(),1)
  assert.equal(await page.evaluate(()=>gate.format),'4:5')
  assert.deepEqual(failures,[])
  console.log(sizes.length+' pantallas · cuatro paneles de cine · blancos táctiles, marcas, recorrido y teclado')
}finally{await browser.close()}
