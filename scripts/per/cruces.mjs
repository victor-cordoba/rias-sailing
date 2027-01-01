// A simulated student takes the PER crossings on a phone-sized screen:
// under sail, with fishing boats, under power and in a channel. It works out each answer
// from the rules in per-cruces.ts; with FALLOS=1 it first answers one
// meeting wrong and lets another run out of time.
// Usage: node scripts/per/cruces.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps a picture of each stage, and with TODAS=1 of every
// meeting. DESDE=lesson starts at that one and SOLO=lesson takes no other. ESPERA=ms watches the manoeuvre.
// The page clock is stepped by the student, a quarter of a second a frame:
// a machine that draws slowly still gets the thirteen seconds to answer.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS
const [width=390,height=844]=process.argv.slice(2).map(Number)
const from=process.env.DESDE,every=process.env.TODAS==='1',wait=+(process.env.ESPERA??400)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1})
page.setDefaultTimeout(240000)
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  // Three keeps a loop of its own beside the game's: step both, or a change
  // of hour never reaches the light of the materials.
  window.tick=ms=>{
    const due=held
    held=[]
    clock+=ms
    for(const cb of due)cb(clock)
  }
})
const run=async ms=>{for(let i=0;i<ms/250;i++)await page.evaluate(()=>window.tick(250))}
/** Steps the clock until `selector` is there. */
const until=async(selector,most=60000)=>{
  for(let i=0;i<most/250;i++){
    if(await page.$(selector))return
    await page.evaluate(()=>window.tick(250))
  }
  assert.fail('No llega '+selector)
}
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
  await page.evaluate(()=>localStorage.removeItem('ria-per-cruces'))
  const duty=Object.fromEntries(await page.evaluate(async()=>{
    const {crossings,encounter,rules}=await import('/src/per-cruces.ts')
    return crossings.flatMap(l=>l.cases.map(c=>{const e=encounter(c);return [c.id,{right:e.right,options:e.options,cite:rules[e.rule].cite,ask:c.ask}]}))
  }))
  await page.tap('#skipper')
  await page.tap('#open-per')
  await snap('lista')
  await page.evaluate(()=>{window.stepped=true})
  const lessons=await page.$$eval('#cruce-list button',list=>list.map(b=>b.dataset.crossing))
  assert.deepEqual(lessons,['distinta','misma','alcance','categorias','motor','canal'])
  const slip=process.env.FALLOS==='1'?{wrong:true,late:true}:{}
  const only=process.env.SOLO
  const taken=only?[only]:from?lessons.slice(lessons.indexOf(from)):lessons
  for(const [i,lesson] of taken.entries()){
    if(i===0)await page.tap(`#cruce-list [data-crossing=${lesson}]`)
    await until('#cruce-stage[data-phase=brief]')
    // On a short screen the briefing may cover the boats: the question must not.
    await run(1000)
    await snap(lesson+'-antes')
    await page.tap('#cruce-card .per-go')
    let asked=0
    for(;;){
      await until('#cruce-stage[data-phase=approach]')
      if(process.env.TRAZA)console.log('cruce',await page.$eval('#cruce-stage',s=>s.dataset.case))
      assert.ok(++asked<30,'La lección no termina')
      const id=await page.$eval('#cruce-stage',s=>s.dataset.case)
      assert.ok(duty[id],'Cruce desconocido: '+id)
      assert.match(await page.textContent('#cruce-card .per-ask'),duty[id].ask?/¿Qué haces\?$/:/os vais a encontrar\. ¿Qué haces\?$/i)
      // The other boat is in sight, named, clear of the card and of the plan.
      await until('#cruce-mark:not([hidden])',3000)
      await run(wait)
      const box=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom}})
      const mark=await box('#cruce-mark'),card=await box('#cruce-card'),plan=await box('#cruce-plan')
      assert.ok(mark.b<card.y+4||mark.r<=card.x,id+': el otro velero queda bajo la tarjeta')
      assert.ok(mark.b>70&&mark.x>-40&&mark.r<width+40,id+': el otro velero queda fuera')
      assert.ok(plan.b<card.y||plan.r<=card.x,'El plano pisa la tarjeta')
      for(const b of await page.$$('#cruce-card .per-options button')){
        const r=await b.boundingBox()
        assert.ok(r.height>=44&&r.y+r.height<=height,'Botón pequeño o fuera de la pantalla')
      }
      if(asked===1||every)await snap(lesson+'-'+id+'-pregunta')
      let right=true
      if(slip.late){
        slip.late=right=false
        await until('#cruce-next')
        assert.match(await page.textContent('#cruce-card h3'),/^✗ Sin tiempo/)
      }else{
        const said=slip.wrong?duty[id].options.find(o=>o!==duty[id].right):duty[id].right
        if(slip.wrong)slip.wrong=right=false
        await page.tap(`#cruce-card [data-answer=${said}]`)
        // A short card first, with the manoeuvre in sight above it.
        await page.waitForSelector('#cruce-soon')
        if(asked===1||every){await run(wait*4);await snap(lesson+'-'+id+'-maniobra')}
        if(asked%2)await page.tap('#cruce-soon')
        await until('#cruce-next')
      }
      const text=await page.textContent('#cruce-card')
      const does={cedo:'cedes el paso',sigo:'sigues a rumbo',estribor:'caes a estribor'}[duty[id].right]
      assert.equal(text.startsWith('✓'),right,id+': '+text.slice(0,40))
      assert.ok(text.includes('aquí '+does)||text.includes('Bien, '+does),id)
      assert.ok(text.includes('RIPA, '+duty[id].cite+':'),id+' sin su regla')
      const next=await box('#cruce-next'),shown=await box('#cruce-card')
      assert.ok(next.b<=height&&shown.y>=0,id+': la explicación no cabe en la pantalla')
      await run(wait)
      if(asked===1||every||!right)await snap(lesson+'-'+id+(right?'-bien':'-fallo'))
      const last=await page.textContent('#cruce-next')==='Terminar'
      await page.tap('#cruce-next')
      if(last)break
    }
    await page.waitForSelector('#cruce-card .per-ok')
    await snap(lesson+'-hecha')
    console.log(lesson,'hecha en',asked,'cruces')
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ria-per-cruces')))
    assert.ok(saved.lessons[lesson],'No se guardó '+lesson)
    await page.tap(only?'#cruce-leave':'#cruce-card .per-go')
  }
  // Back on the list: all done, and the game is as it was.
  await page.evaluate(()=>{window.stepped=false;window.tick(16)})
  await page.waitForSelector('#cruce-list .done')
  assert.equal(await page.$$eval('#cruce-list .done',l=>l.length),taken.length)
  await snap('todo-hecho')
  await page.tap('#per-close')
  assert.ok(await page.$eval('#cruce-stage',d=>d.hidden))
  await page.reload()
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.tap('#skipper')
  await page.tap('#open-per')
  assert.equal(await page.$$eval('#cruce-list .done',l=>l.length),taken.length,'El progreso no sobrevive a recargar')
  assert.deepEqual(errors,[])
  console.log('Cruces PER',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto')
}finally{await browser.close()}
