// Comprueba los mandos sobre el simulador real. QA sin modificar la simulación ni el guardado.
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {CHROME_PATH='/usr/bin/chromium',WEBGPU='0',BASE='http://127.0.0.1:5173/',
  OUT='tmp/voadora',ANTES='0',VISTAS='1194x834 834x1194 390x844 844x390 320x568 568x320 1024x768 1440x900'}=process.env
const sizes=VISTAS.split(' ').map(s=>s.split('x').map(Number))
const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
args.push(...WEBGPU==='1'?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:['--disable-webgpu'])
await mkdir(OUT,{recursive:true})
const browser=await chromium.launch({executablePath:CHROME_PATH,args})
const page=await browser.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},hasTouch:true})
page.setDefaultTimeout(180000)
const errors=[],wheel=page.locator('#launch-wheel'),lever=page.locator('#launch-lever')
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/invalid shader|validation error/i.test(m.text()))errors.push(m.text())})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
const save=name=>page.screenshot({path:OUT+'/'+name+'.jpg',quality:94})
try{
  if(process.env.AISLAR==='1'){
    // Mismo HTML y estilos, sin cargar la costa en las pruebas rápidas de geometría.
    // Vite añade ?t=… al reemplazar módulos en caliente.
    await page.route(url=>url.pathname==='/src/main.ts',route=>route.fulfill({contentType:'text/javascript',body:`
      import '/src/instruments.css';import '/src/cockpit.css';import '/src/dashboard.css'
      import '/src/engine-lever.css';import '/src/chart.css';import '/src/settings.css'
      import {launchPad,launched} from '/src/launch-pad.ts'
      const state={launch:launched(),speed:189}
      const pad=launchPad(state,()=>false,()=>{})
      window.velocity=knots=>{state.speed=knots*1852/3600;pad.show()}
      function frame(){pad.show();requestAnimationFrame(frame)}
      frame()
      document.getElementById('splash').hidden=true
      document.getElementById('status').textContent=''
    `}))
  }
  await page.goto(BASE+'?barco=lancha',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('splash').hidden)
  await wheel.waitFor({state:'visible'})
  await page.evaluate(()=>document.fonts.ready)
  await frame()
  const api=await page.locator('#device').textContent()
  console.log(api)
  if(process.env.AISLAR!=='1')assert.ok(api.startsWith(WEBGPU==='1'?'WebGPU':'WebGL 2'))
  const limit=page.locator('#launch-limit'),popup=page.locator('#launch-limits'),buttons=popup.getByRole('button')
  const gas=page.locator('#launch-gas')
  const btn=i=>page.locator('#launch-limits [data-gear="'+i+'"]')
  const state=async open=>{
    assert.equal(await popup.isVisible(),open)
    assert.equal(await limit.getAttribute('aria-expanded'),String(open))
  }
  const center=({x,y,width,height})=>({x:x+width/2,y:y+height/2})
  const clear=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y
  const target=async el=>{
    const r=await el.boundingBox(),{width,height}=page.viewportSize()
    assert.ok(r&&r.x>=-0.5&&r.y>=-0.5&&r.x+r.width<=width+.5&&r.y+r.height<=height+.5,'Fuera del marco '+JSON.stringify(r))
    assert.ok(r.width>=44&&r.height>=44,'Menos de 44 px '+JSON.stringify(r))
    assert.ok(await el.evaluate((e,{x,y})=>e.contains(document.elementFromPoint(x,y)),center(r)),'Oculto '+JSON.stringify(r))
    return r
  }
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await frame()
    const w=await wheel.boundingBox(),l=await lever.boundingBox()
    console.log(width,height,'centro',w.x+w.width/2,'palanca',l.x,l.y,l.height)
    await save(width+'x'+height)
    if(ANTES==='1')continue
    assert.ok(Math.abs(w.x+w.width/2-width/2)<1)
    await state(false)
    const button=await target(limit)
    assert.ok(clear(w,l)&&clear(w,button)&&clear(w,await page.locator('#launch-pad .pace').boundingBox()),'La rueda queda tapada')
    assert.ok(button.y+button.height<=l.y&&Math.abs(center(button).x-center(l).x)<1,'El limitador debe quedar sobre la palanca')
    const map=await page.locator('#location').count()&&await page.locator('#location').boundingBox()
    if(map)assert.ok(clear(button,map)&&clear(map,l),'El mapa tapa la palanca')
    await target(wheel)
    await limit.tap()
    await state(true)
    assert.equal(await buttons.count(),3)
    await save(width+'x'+height+'-limite')
    for(let i=0;i<3;i++)await target(btn(i))
    const group=await popup.boundingBox()
    assert.ok(clear(group,w)&&clear(group,button)&&clear(group,l),'El desplegable tapa los mandos')
    const next=sizes.findIndex(s=>s[0]===width&&s[1]===height)%3
    await btn(next).tap()
    await state(false)
    assert.equal(await page.locator('#launch-pad [data-gear]').count(),3,'El indicador se confunde con una marcha')
    assert.equal(await btn(next).getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#launch-limit-value').textContent(),['30 kn','70 kn','∞'][next])
    assert.equal(Number(await gas.inputValue()),0,'El botón movió la palanca')
  }
  if(ANTES!=='1'){
    console.log('Selector y geometría correctos')
    if(process.env.AISLAR==='1'){
      await page.evaluate(()=>window.velocity(1.1))
      assert.equal(await page.locator('#launch-kmh').textContent(),'2 km/h')
      await page.evaluate(()=>window.velocity(1.45))
      assert.equal(await page.locator('#launch-speed').textContent(),'1')
      assert.equal(await page.locator('#launch-kmh').textContent(),'3 km/h')
    }
    const key=k=>page.keyboard.press(k)
    await limit.focus()
    await key('Enter')
    await state(true)
    const index=Number(await page.locator('#launch-limits [aria-pressed=true]').getAttribute('data-gear'))
    assert.ok(await btn(index).evaluate(el=>el===document.activeElement))
    await key('ArrowDown')
    assert.ok(await btn((index+1)%3).evaluate(el=>el===document.activeElement))
    await key('Escape')
    await state(false)
    assert.ok(await limit.evaluate(el=>el===document.activeElement))
    assert.equal(Number(await gas.inputValue()),0)
    await key('Enter')
    await key('ArrowUp')
    await key('Enter')
    await state(false)
    assert.equal(await btn((index+2)%3).getAttribute('aria-pressed'),'true')
    await limit.tap()
    await page.touchscreen.tap(5,Math.round(page.viewportSize().height/2))
    await state(false)
    console.log('Foco y cancelación correctos')
    await key('PageUp')
    const notch=Number(await gas.inputValue())
    assert.ok(notch>0)
    await limit.tap()
    await btn(0).tap()
    assert.equal(Number(await gas.inputValue()),notch)
    await key('n')
    await page.keyboard.down('ArrowRight')
    try{
      await page.waitForFunction(()=>+document.getElementById('launch-wheel').ariaValueNow>0)
    }finally{await page.keyboard.up('ArrowRight')}
    assert.equal(Number(await gas.inputValue()),0)
    // Dos dedos de Chromium por el mismo trayecto que el de los mandos de vela.
    console.log('Palanca y volante de teclado correctos')
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const w=await wheel.boundingBox(),l=await lever.boundingBox()
    const rim={id:1,x:w.x+w.width*.5,y:w.y+w.height*.1}
    const held={id:1,x:w.x+w.width*.89,y:w.y+w.height*.4}
    const stick={id:2,...center(l)}
    await touch('touchStart',rim)
    await touch('touchStart',rim,stick)
    await touch('touchMove',held,{...stick,y:l.y+l.height*.12})
    await page.waitForFunction(()=>+document.getElementById('launch-wheel').ariaValueNow>0&&+document.getElementById('launch-gas').value>0)
    const taken=Number(await gas.inputValue())
    console.log('Giro y aceleración simultáneos')
    await touch('touchEnd')
    await page.waitForFunction(()=>+document.getElementById('launch-wheel').ariaValueNow===0)
    assert.equal(Number(await gas.inputValue()),taken)
    await key('n')
    console.log('Teclado, cierre exterior, giro y aceleración simultáneos correctos')
    const badge={id:2,...center(await limit.boundingBox())}
    await touch('touchStart',rim)
    await touch('touchMove',held)
    await touch('touchStart',held,badge)
    await touch('touchEnd')
    await state(true)
    const choice={id:2,...center(await btn(2).boundingBox())}
    await touch('touchStart',choice)
    await touch('touchMove',{...choice,x:choice.x-200})
    await touch('touchEnd')
    assert.equal(await btn(0).getAttribute('aria-pressed'),'true','El gesto cancelado cambió el límite')
    await state(true)
    await btn(2).tap()
    await state(false)
    assert.equal(await btn(2).getAttribute('aria-pressed'),'true')
    assert.equal(Number(await gas.inputValue()),0)
    console.log('Giro con el selector y retirada del dedo correctos')
  }
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors.slice(0,5))
  await browser.close()
}
