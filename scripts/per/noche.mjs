// A simulated student takes the night lessons on a phone-sized screen and
// then sails the passage doing only what its text says. FALLOS=1 answers one
// question of each lesson wrong first.
// Usage: node scripts/per/noche.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps pictures, TODAS=1 of every question. SOLO=lesson takes
// one lesson, or `travesia`.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS,every=process.env.TODAS==='1',only=process.env.SOLO
const [width=390,height=844]=process.argv.slice(2).map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1})
page.setDefaultTimeout(240000)
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  // While `blind`, the game runs but the card draws nothing: a whole passage
  // fits in about a minute on a machine without graphics.
  for(const [kind,names] of [[window.WebGL2RenderingContext,['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']],
    [window.GPURenderPassEncoder,['draw','drawIndexed']]])for(const name of kind?names:[]){
    const draw=kind.prototype[name]
    kind.prototype[name]=function(...a){if(!window.blind)return draw.apply(this,a)}
  }
  // Three keeps a loop of its own beside the game's: step both, or a change
  // of hour never reaches the light of the materials.
  window.tick=ms=>{const due=held;held=[];clock+=ms;for(const cb of due)cb(clock)}
})
// Only the last step is drawn, the one that is looked at.
const run=(ms,step=250)=>page.evaluate(([steps,m])=>{
  for(let i=1;i<=steps;i++){window.blind=i<steps;window.tick(m)}
},[Math.ceil(ms/step),step])
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{
  if(!shots)return
  const path=`${shots}/${String(++n).padStart(2,'0')}-${name}`
  await page.screenshot({path:path+'.jpg',quality:85})
  // Software WebGPU leaves its canvas out of the page's picture: keep it apart.
  if(gpu&&await page.evaluate(()=>!!window.stepped))await writeFile(path+'-mar.jpg',Buffer.from((await page.evaluate(()=>{
    window.tick(50)
    return document.querySelector('body>canvas').toDataURL('image/jpeg',.85)
  })).split(',')[1],'base64'))
}
const box=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom}})
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-noche'))
  const engine=await page.evaluate(()=>document.querySelector('#perf')?.textContent)
  const sky=await page.$eval('#light',e=>e.value)
  const right=Object.fromEntries(await page.evaluate(async()=>{
    const {lessons}=await import('/src/noche.ts')
    return lessons.flatMap(l=>l.cases.map(c=>[c.id,c.right]))
  }))
  await page.tap('#skipper')
  await snap('menu')
  await page.tap('#open-skies')
  await page.tap('#open-noche')
  await snap('lista')
  await page.evaluate(()=>{window.stepped=true})
  const all=await page.$$eval('#noche-list button',l=>l.map(b=>b.dataset.night))
  assert.equal(all.at(-1),'travesia')
  for(const lesson of all.filter(l=>l!=='travesia'&&(!only||l===only))){
    await page.tap(`#noche-list [data-night=${lesson}]`)
    await run(750)
    await snap(lesson+'-antes')
    await page.tap('#noche-card .noche-go')
    let asked=0,slip=process.env.FALLOS==='1'
    for(;;){
      await run(1000)
      assert.equal(await page.$eval('#noche-stage',s=>s.dataset.phase),'ask')
      const id=await page.$eval('#noche-stage',s=>s.dataset.case)
      assert.ok(++asked<20&&right[id],'La lección no termina: '+id)
      // The light that is asked about is in sight, clear of the card.
      const card=await box('#noche-card'),ring=await box('#noche-ring')
      assert.ok(ring.x>20&&ring.x<width-20&&ring.y>90&&(ring.y<card.y-30||ring.x<card.x-30),id+': la luz queda tapada '+JSON.stringify([ring,card]))
      assert.ok(card.b<=height&&card.y>=0,id+': la pregunta no cabe')
      for(const b of await page.$$('#noche-card button'))assert.ok((await b.boundingBox()).height>=44,'Botón pequeño')
      if(every||asked===1){
        // Wait for the light to be on.
        for(let i=0;i<60&&!await page.evaluate(()=>document.querySelector('#noche-stage').dataset.lit!=='no');i++)await run(125,125)
        await snap(lesson+'-'+id+'-pregunta')
      }
      const buttons=await page.$$('#noche-card [data-answer]')
      const texts=await Promise.all(buttons.map(b=>b.getAttribute('data-answer')))
      assert.ok(texts.includes(right[id]))
      const wrong=slip
      slip=false
      await buttons[wrong?texts.findIndex(t=>t!==right[id]):texts.indexOf(right[id])].tap()
      await run(3500)
      const text=await page.textContent('#noche-card h3')
      assert.ok(text.startsWith(wrong?'✗':'✓')&&text.includes(right[id]),id+': '+text)
      const shown=await box('#noche-card')
      assert.ok(shown.b<=height&&shown.y>=0,id+': la explicación no cabe')
      if(every||asked===1||wrong)await snap(lesson+'-'+id+(wrong?'-fallo':'-bien'))
      const last=await page.textContent('#noche-next')==='Terminar'
      await page.tap('#noche-next')
      if(last)break
    }
    await run(250)
    assert.equal(await page.textContent('#noche-card h3'),'Lección hecha')
    await page.tap('#noche-card .noche-quiet')
    await run(250)
    console.log('✓',lesson,asked,'preguntas')
  }
  assert.equal(await page.$eval('#light',e=>e.value),sky,'La hora del cielo no vuelve')
  if(!only||only==='travesia'){
    await page.tap('#noche-list [data-night=travesia]')
    await run(500)
    let before='',seconds=0,since=0
    for(;seconds<900;seconds+=1){
      await page.evaluate(()=>{
        const m=/(?:caña|rueda) a (babor|estribor)/.exec(document.querySelector('#result').textContent)
        const t=document.querySelector('#tiller')
        t.value=m?m[1]==='estribor'?'35':'-35':'0'
        t.dispatchEvent(new Event('input'))
        // Between pictures the clock runs without drawing every step.
        window.blind=true
        for(let i=0;i<7;i++)window.tick(143)
        window.blind=false
      })
      const [goal,task,phase]=await page.evaluate(()=>[document.querySelector('#goal').textContent,document.querySelector('#result').textContent,document.querySelector('#noche-stage').dataset.phase])
      if(goal!==before){console.log(seconds,goal,'·',task);before=goal;since=0}
      if([3,30].includes(since++)){await run(125,125);await snap('travesia-'+goal.slice(0,1))}
      if(await page.$eval('#noche-stage',s=>!s.hidden)&&phase==='done')break
    }
    await run(500)
    await snap('travesia-final')
    console.log(await page.textContent('#noche-card'))
    assert.match(await page.textContent('#noche-card h3'),/sin un fallo/)
    await page.tap('#noche-card .noche-quiet')
    await run(250)
    assert.equal(await page.$eval('#light',e=>e.value),sky,'La hora del cielo no vuelve')
  }
  assert.deepEqual(errors,[])
  console.log('Todo bien',engine)
}catch(e){await snap('error').catch(()=>{});console.error(errors.slice(0,4));throw e}
finally{await browser.close()}
