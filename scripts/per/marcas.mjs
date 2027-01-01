// A simulated student takes the day shapes and the sound signals of the PER
// training on a phone-sized screen, and checks that each ship, its shape and
// its signal are on show. With FALLOS=1 it answers the first question wrong.
// Usage: node scripts/per/marcas.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps a picture of each stage, and with TODAS=1 of every
// question. SOLO=lesson takes only that one. SONIDO=1 also turns the sound on.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS,every=process.env.TODAS==='1',only=process.env.SOLO
const [width=390,height=844]=process.argv.slice(2).map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.ESCALA||1)})
page.setDefaultTimeout(120000)
// The page clock is stepped by the student, so that a slow machine still
// sees the glasses come up and the signal run to its end.
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  window.tick=ms=>{
    const due=held
    held=[]
    clock+=ms
    for(const cb of due)cb(clock)
  }
})
const run=async ms=>{for(let i=0;i<ms/250;i++)await page.evaluate(()=>window.tick(250))}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{
  if(!shots)return
  const path=`${shots}/${String(++n).padStart(2,'0')}-${name}.jpg`
  await page.screenshot({path,quality:85})
  if(!gpu)return
  // With software WebGPU the page's picture comes without the canvas.
  const url=await page.evaluate(()=>{if(window.stepped)window.tick(1);return document.querySelector('body>canvas').toDataURL('image/jpeg',.85)})
  await writeFile(path.replace('.jpg','-lienzo.jpg'),Buffer.from(url.split(',')[1],'base64'))
}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  const all=await page.evaluate(async()=>{
    localStorage.removeItem('ria-per-marcas')
    const {lessons}=await import('/src/per-marcas.ts')
    return lessons.map(l=>({id:l.id,cases:Object.fromEntries(l.cases.map(c=>[c.id,{right:c.right,cite:c.cite,scene:c.scene,hoist:!!c.hoist}]))}))
  })
  const sky=await page.$eval('#light',e=>e.value)
  await page.tap('#skipper')
  await page.tap('#open-per')
  await page.$eval('#marcas-heading',h=>h.scrollIntoView())
  await snap('lista')
  await page.evaluate(()=>{window.stepped=true})
  let wrong=process.env.FALLOS==='1',first=true
  const taken=only?all.filter(l=>l.id===only):all
  for(const lesson of taken){
    if(first)await page.tap(`#marcas-list [data-signal=${lesson.id}]`)
    first=false
    await page.waitForSelector('#marcas-stage[data-phase=brief]')
    // The models come over the network the first time.
    await run(1500)
    await page.waitForTimeout(600)
    await run(500)
    if(process.env.SONIDO==='1'&&await page.$('#marcas-sound')){
      await page.tap('#marcas-sound')
      await page.waitForFunction(()=>document.querySelector('#marcas-sound').textContent.startsWith('✓'),undefined,{polling:200})
    }
    await snap(lesson.id+'-antes')
    await page.tap('#marcas-card .per-go')
    let asked=0
    for(;;){
      assert.ok(++asked<30,'La lección no termina')
      const id=await page.$eval('#marcas-stage',s=>s.dataset.case),q=lesson.cases[id]
      assert.ok(q,'Pregunta desconocida: '+id)
      await run(every?3000:1000)
      if(every){
        await page.waitForTimeout(500)
        await run(250)
      }
      const box=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {y:r.y,b:r.bottom,h:r.height}})
      const card=await box('#marcas-card')
      assert.ok(card.b<=height&&card.y>60,id+': la tarjeta no cabe')
      for(const b of await page.$$('#marcas-card .per-options button')){
        const r=await b.boundingBox()
        assert.ok(r.height>=44,'Botón pequeño')
        assert.ok(await b.evaluate(e=>e.scrollWidth<=e.clientWidth),id+': respuesta cortada')
      }
      assert.equal(!!await page.$('.marcas-band'),q.scene!=='marca',id+': señal dibujada')
      if(every||asked===1)await snap(id+'-pregunta')
      const right=!wrong
      const options=await page.$$eval('#marcas-card [data-answer]',l=>l.map(b=>b.dataset.answer))
      assert.ok(options.includes(q.right)&&options.length===3)
      wrong=false
      await page.click(`#marcas-card [data-answer="${right?q.right:options.find(o=>o!==q.right)}"]`)
      await page.waitForSelector('#marcas-next')
      const text=await page.textContent('#marcas-card')
      assert.equal(text.startsWith('✓'),right,id+': '+text.slice(0,40))
      assert.ok(text.includes('RIPA, '+q.cite+':'),id+' sin su regla')
      assert.equal(await page.$eval('#marcas-figure',f=>!f.hidden),q.hoist,id+': dibujo de la marca')
      await run(every?3500:500)
      const solved=await box('#marcas-card'),next=await box('#marcas-next')
      assert.ok(solved.y>60,id+': la explicación tapa el título')
      assert.ok(next.b<=height||height<521,id+': el botón queda fuera')
      if(every||asked===1||!right)await snap(id+(right?'-bien':'-fallo'))
      const end=await page.textContent('#marcas-next')==='Terminar'
      await page.click('#marcas-next')
      if(end)break
    }
    await page.waitForSelector('#marcas-stage[data-phase=done]')
    await snap(lesson.id+'-hecha')
    console.log(lesson.id,'hecha en',asked,'preguntas')
    assert.ok(await page.evaluate(id=>JSON.parse(localStorage.getItem('ria-per-marcas')).lessons[id],lesson.id),'No se guardó '+lesson.id)
    await page.tap(only?'#marcas-leave':'#marcas-card .per-go')
  }
  await page.evaluate(()=>{window.stepped=false;window.tick(16)})
  await page.waitForSelector('#marcas-list .done')
  assert.equal(await page.$eval('#light',e=>e.value),sky,'No vuelve la hora que había')
  assert.ok(await page.$eval('#marcas-stage',d=>d.hidden))
  await page.reload()
  await page.waitForSelector('#splash',{state:'hidden'})
  assert.equal(await page.$$eval('#marcas-list .done',l=>l.length),taken.length,'El progreso no sobrevive a recargar')
  assert.deepEqual(errors,[])
  console.log('Marcas y señales',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto')
}finally{await browser.close()}
