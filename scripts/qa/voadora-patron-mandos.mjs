// El mando de la vista Patrón con su clase, tamaños y eventos de producción.
// La proyección se mide en voadora-patron.test.mjs. Aquí se mueve la rueda
// entre fotogramas para comprobar la captura durante un viraje con dos dedos.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const {BASE='http://127.0.0.1:5173/',CHROME_PATH='/usr/bin/chromium'}=process.env
const sizes=[[1194,834],[834,1194],[390,844],[844,390],[320,568],[568,320],[1024,768],[1440,900]]
const browser=await chromium.launch({executablePath:CHROME_PATH,args:['--disable-dev-shm-usage','--disable-webgpu']})
try{
  const page=await browser.newPage({hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // Vite añade ?t=… al reemplazar módulos en caliente.
  await page.route(url=>url.pathname==='/src/main.ts',route=>route.fulfill({contentType:'text/javascript',body:`
    import '/src/instruments.css';import '/src/cockpit.css';import '/src/dashboard.css'
    import '/src/engine-lever.css';import '/src/chart.css';import '/src/settings.css'
    import {launchPad,launched} from '/src/launch-pad.ts'
    const state={launch:launched(),speed:0}
    const pad=launchPad(state,()=>false,()=>{})
    window.draw=y=>{pad.show({x:.5,y,diameter:.314});return [state.launch.wheel,state.launch.lever]}
    window.draw(.8)
    document.getElementById('splash').hidden=true
    document.body.classList.add('inspect')
    document.getElementById('status').textContent=''
  `}))
  await page.goto(BASE+'?barco=lancha',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#launch-wheel.aro')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const draw=y=>page.evaluate(y=>window.draw(y),y)
  const el=key=>page.locator('#launch-'+key)
  const at=({x,y})=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[id]')?.id,[x,y])
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    const [steer,throttle]=await draw(.8)
    assert.equal(steer,0)
    const rimBefore=await el('wheel').boundingBox()
    const limit=await el('limit-value').textContent()==='30 kn'?1:0
    await el('limit').tap()
    await page.locator('[data-gear="'+limit+'"]').tap()
    // Todavía no ha habido otro fotograma. El primer toque tras elegir
    // marcha debe caer en el mismo aro, incluso con la partida en pausa.
    assert.deepEqual(await el('wheel').boundingBox(),rimBefore,'El limitador cambió el pivote sin pintar')
    assert.equal((await draw(.8))[1],throttle)
    const [w,l]=await Promise.all([el('wheel').boundingBox(),el('lever').boundingBox()])
    assert.ok(Math.abs(w.x+w.width/2-width/2)<.15)
    const rim={id:1,x:w.x+w.width*.5,y:w.y+w.height*.1}
    const stick={id:2,x:l.x+l.width*.5,y:l.y+l.height*.5}
    assert.equal(await at(rim),'launch-wheel')
    assert.equal(await at(stick),'launch-lever')
    await touch('touchStart',rim)
    await touch('touchStart',rim,stick)
    await draw(.75)
    assert.deepEqual(await el('wheel').boundingBox(),w,'El viraje mantiene el pivote de partida')
    await touch('touchMove',{...rim,x:w.x+w.width*.89,y:w.y+w.height*.4},{...stick,y:l.y+l.height*.19})
    const held=await draw(.76)
    console.log(width+'×'+height,'giro y palanca',held)
    assert.ok(held[0]>.9&&held[1]>0)
    await touch('touchEnd')
    assert.deepEqual(await draw(.75),[0,held[1]])
    assert.ok(Math.abs((await el('wheel').boundingBox()).y-w.y)>.03*height)
    await page.keyboard.press('n')
    assert.equal((await draw(.8))[1],0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
