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
    import {drive,fend} from '/src/launch.ts'
    import {start} from '/src/sim.ts'
    const state={launch:launched(),speed:0}
    // Misma palanca que lleva el dedo, ante una orilla recta a 12 metros.
    window.shore=()=>{
      const s={...start(),x:0,z:0,heading:0,speed:10,launch:state.launch}
      for(let i=0;i<240;i++){
        const before={x:s.x,z:s.z,heading:s.heading}
        drive(s,s.launch,1/60)
        if(fend(s,s.launch,before,(x,z)=>z< -12?5:-20,[])!==undefined)return s.launch.against
      }
    }
    const pad=launchPad(state,()=>false,()=>{})
    window.draw=y=>{pad.show(y===null?undefined:{x:.5,y,diameter:.314});return [state.launch.wheel,state.launch.lever]}
    window.draw(.8)
    document.getElementById('splash').hidden=true
    document.body.classList.add('inspect')
    document.getElementById('status').textContent=''
  `}))
  await page.goto(BASE+'?barco=lancha',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#launch-wheel.aro')
  const cdp=await page.context().newCDPSession(page)
  const touch=async(type,...touchPoints)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    // El compositor puede responder al CDP antes de despachar el movimiento
    // o la cancelación al documento, sobre todo al alternar dos dedos.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  }
  const draw=y=>page.evaluate(y=>window.draw(y),y)
  const el=key=>page.locator('#launch-'+key)
  const at=({x,y})=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[id]')?.id,[x,y])
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    // Al cruzar el centro la dirección del radio se invierte de golpe.
    // Un dedo que pasa por el buje no ha girado media vuelta.
    for(const y of [.8,null]){
      await draw(y)
      const box=await el('wheel').boundingBox(),x=box.x+box.width*.5,cy=box.y+box.height*.5
      const r=box.width*.38
      await page.mouse.move(x-1,cy)
      await page.mouse.down()
      await page.mouse.move(x+1,cy)
      assert.equal((await draw(y))[0],0,'Dos píxeles en el buje mandan todo el timón')
      await page.mouse.move(x+r,cy)
      assert.equal((await draw(y))[0],0,'La vuelta al aro dio un tirón')
      await page.mouse.move(x+r,cy+r*.3)
      const [turned]=await draw(y)
      assert.ok(turned>.1&&turned<.85,'El volante no recuperó el agarre')
      // Los eventos táctiles se pueden agrupar de un lado al otro del aro.
      await page.mouse.move(x-r,cy-r*.3)
      assert.equal((await draw(y))[0],turned,'Cruzar el eje con un solo evento invirtió el giro')
      await page.mouse.up()
      assert.equal((await draw(y))[0],0)
    }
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
    const hub={...rim,y:w.y+w.height*.5}
    await touch('touchStart',{...hub,x:hub.x-w.width*.06})
    await touch('touchMove',{...hub,x:hub.x+w.width*.06})
    assert.equal((await draw(.8))[0],0,'Tocar el buje pidió virar')
    await touch('touchMove',{...hub,x:hub.x+w.width*.36})
    assert.equal((await draw(.8))[0],0)
    await touch('touchMove',rim)
    assert.ok((await draw(.8))[0]<-.9)
    await touch('touchCancel')
    assert.deepEqual(await draw(.8),[0,throttle])
    await touch('touchStart',rim)
    await touch('touchStart',rim,stick)
    await draw(.75)
    assert.deepEqual(await el('wheel').boundingBox(),w,'El viraje mantiene el pivote de partida')
    await touch('touchMove',{...rim,x:w.x+w.width*.89,y:w.y+w.height*.4},{...stick,y:l.y+l.height*.19})
    const held=await draw(.76)
    console.log(width+'×'+height,'giro y palanca',held)
    assert.ok(held[0]>.9&&held[1]>0)
    const gasUp={...stick,y:l.y+l.height*.19}
    await touch('touchMove',hub,gasUp)
    await touch('touchMove',{...rim,x:w.x+w.width*.12,y:hub.y},gasUp)
    assert.deepEqual(await draw(.76),held,'Atravesar el buje movió el timón o la palanca')
    await touch('touchEnd')
    assert.deepEqual(await draw(.75),[0,held[1]])
    assert.ok(Math.abs((await el('wheel').boundingBox()).y-w.y)>.03*height)
    await page.keyboard.press('n')
    assert.equal((await draw(.8))[1],0)

    // Un empujón involuntario después de entrar en punto muerto no puede
    // recuperar el gas anterior. También si el golpe llega antes de pintar.
    for(const reset of ['orilla','mismo fotograma','teclado','sin foco']){
      await touch('touchStart',stick)
      await touch('touchMove',gasUp)
      const ahead=Number(await el('gas').inputValue())
      assert.ok(ahead>12)
      if(reset!=='mismo fotograma')await draw(.8)
      if(reset==='teclado')await page.keyboard.press('n')
      else if(reset==='sin foco')await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      else assert.equal(await page.evaluate(()=>window.shore()),'tierra')
      const keep=reset==='sin foco'?ahead:0
      await draw(.8)
      assert.equal(Number(await el('gas').inputValue()),keep,reset+' al soltar la palanca')
      await touch('touchMove',{...gasUp,y:gasUp.y+1})
      await draw(.8)
      assert.equal(Number(await el('gas').inputValue()),keep,reset+' con el dedo apoyado')
      await touch('touchEnd')
      await page.keyboard.press('n')
      assert.equal((await draw(.8))[1],0)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
