// A simulated student takes the PER lessons on a phone-sized screen. It
// reads the question on screen and answers from the vocabulary in per.ts;
// with FALLOS=1 it first misses each kind of question once.
// Usage: node scripts/per/alumno.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps a picture of each stage, and with TODAS=1 of every
// question and answer. SOLO=lesson only pictures the names of that lesson,
// DESDE=lesson starts at that one and HASTA=lesson stops after that one.
// The test of the unit comes last: HASTA=test, or DESDE=test for it alone.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS
const [width=390,height=844]=process.argv.slice(2).map(Number)
const only=process.env.SOLO,from=process.env.DESDE,until=process.env.HASTA,every=process.env.TODAS==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1})
page.setDefaultTimeout(240000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{if(shots)await page.screenshot({path:`${shots}/${String(++n).padStart(2,'0')}-${name}.jpg`,quality:85})}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-per'))
  const names=await page.evaluate(async()=>{
    const {terms}=await import('/src/per.ts')
    return terms.map(t=>[t.id,t.name])
  })
  const idOf=text=>names.find(([,name])=>name.toLowerCase()===text.toLowerCase())?.[0]
  await page.tap('#skipper')
  await page.tap('#open-per')
  await snap('lecciones')
  const lessons=await page.$$eval('#per-list button',list=>list.map(b=>b.dataset.lesson))
  assert.deepEqual(lessons,[...await page.evaluate(async()=>(await import('/src/per.ts')).lessons.map(l=>l.id)),'test'])
  let slip=process.env.FALLOS==='1'?{find:true,name:true}:{}
  if(only){
    // Only the names of one lesson, from each place to look from.
    await page.tap(`#per-list [data-lesson=${only}]`)
    await page.waitForSelector('.per-spot.named:not([hidden]) i')
    await page.waitForTimeout(2500)
    await snap(only+'-nombres')
    await browser.close()
    process.exit(0)
  }
  const taken=lessons.slice(from?lessons.indexOf(from):0,until?lessons.indexOf(until)+1:undefined)
  // The test: one answer wrong with FALLOS=1, the rest from the bank.
  async function examine(){
    const bank=await page.evaluate(async()=>(await import('/src/per-test.ts')).questions)
    for(let k=1;;k++){
      await page.waitForSelector('#per-card[data-question] .per-options')
      const id=await page.$eval('#per-card',c=>c.dataset.question),now=bank.find(x=>x.id===id)
      assert.equal(await page.textContent('#per-card .per-question'),now.ask)
      const buttons=await page.$$eval('.per-options button',l=>l.map(b=>[b.dataset.option,b.getBoundingClientRect().top,b.getBoundingClientRect().bottom]))
      assert.equal(buttons.length,4)
      assert.ok(buttons.every(([,top,bottom])=>top>70&&bottom<=height),'No caben las respuestas de '+id)
      if(k===1||every)await snap('test-pregunta')
      const text=process.env.FALLOS==='1'&&k===1?now.wrong[0]:now.right
      await page.locator('.per-options button',{hasText:text}).and(page.locator(`[data-option="${text}"]`)).tap()
      await page.waitForSelector('#per-next')
      await page.waitForTimeout(700)
      if(k<4||every)await snap('test-respuesta')
      const last=await page.textContent('#per-next')==='Ver el resultado'
      await page.tap('#per-next')
      if(last){assert.equal(k,10);break}
    }
    const score=await page.textContent('#per-card h3')
    assert.equal(score,process.env.FALLOS==='1'?'9 de 10':'10 de 10')
    await snap('test-resultado')
    console.log('test',score)
    await page.locator('#per-card button',{hasText:'Volver a las lecciones'}).tap()
  }
  for(const [i,lesson] of taken.entries()){
    if(i===0)await page.tap(`#per-list [data-lesson=${lesson}]`)
    if(lesson==='test'){await examine();break}
    await page.waitForSelector('.per-spot.named:not([hidden]) i')
    await page.waitForTimeout(1500)
    // A tap on a name tells what it is.
    const named=await page.$eval('.per-spot.named:not([hidden])',b=>{b.click();return b.textContent})
    assert.ok((await page.textContent('#per-hint')).startsWith(named+'. '))
    await snap(lesson+'-nombres')
    await page.tap('#per-card .per-go')
    let asked=0
    for(;;){
      const prompt=await page.textContent('#per-card .per-ask')
      asked++
      assert.ok(asked<90,'La lección no termina')
      if(prompt.startsWith('Toca ')){
        const id=idOf(prompt.slice(5))
        assert.ok(id,'Pregunta sin término: '+prompt)
        // Every point offered can be reached by a finger, clear of the card.
        // Wait for the camera of this question: the points follow the hull.
        const read=()=>page.$$eval('.per-spot:not([hidden])',list=>list.map(b=>{const r=b.querySelector('i').getBoundingClientRect();return [b.dataset.term,r.x+r.width/2,r.y+r.height/2]}))
        let spots=await read()
        for(let k=0;k<40;k++){
          await page.waitForTimeout(250)
          const again=await read()
          const still=again.length===spots.length&&again.every(([,x,y],i)=>Math.hypot(x-spots[i][1],y-spots[i][2])<1.5)
          spots=again
          if(still)break
        }
        // On a wide screen the card lies beside the points, not under them.
        const {top:card,left}=await page.$eval('#per-card',c=>{const {top,left}=c.getBoundingClientRect();return {top,left}})
        const bare=(x,y)=>y<card-8||width>height&&x<left-8
        const mine=spots.find(([term])=>term===id)
        assert.ok(mine,'No se ve '+id+' en '+lesson)
        assert.ok(bare(mine[1],mine[2])&&mine[2]>70&&mine[1]>12&&mine[1]<width-12,`${id} queda tapado o fuera: ${mine}`)
        for(const [other,x,y] of spots)if(other!==id)assert.ok(Math.hypot(x-mine[1],y-mine[2])>=30,`${id} y ${other} se pisan (${Math.hypot(x-mine[1],y-mine[2]).toFixed(0)} px)`)
        if(asked===2||every)await snap(lesson+'-toca')
        let target=mine
        if(slip.find){target=spots.find(([term,x,y])=>term!==id&&bare(x,y));slip.find=false}
        await page.touchscreen.tap(target[1],target[2])
        if(target!==mine)await snap(lesson+'-fallo')
      }else{
        assert.match(prompt,/^¿(Cómo se llama lo señalado|Qué palabra es esta)\?$/)
        const id=await page.$eval('.per-spot.asked',b=>b.dataset.term)
        if(slip.name){await page.tap(`.per-options button:not([data-option=${id}])`);slip.name=false}
        else{
          if(!n||asked%7===0||every)await snap(lesson+'-nombre')
          await page.tap(`.per-options [data-option=${id}]`)
        }
      }
      await page.waitForSelector('#per-next')
      if(asked===2||every)await snap(lesson+'-acierto')
      const last=await page.textContent('#per-next')==='Terminar'
      await page.tap('#per-next')
      if(last)break
    }
    await page.waitForSelector('#per-card .per-ok')
    await snap(lesson+'-hecha')
    console.log(lesson,'hecha en',asked,'preguntas')
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ria-per')))
    assert.ok(saved.lessons[lesson],'No se guardó '+lesson)
    if(lesson===taken.at(-1)){await page.tap('#per-leave');break}
    await page.tap('#per-card .per-go')
  }
  // Back on the list: all done, and the game goes on with the boat it had.
  await page.waitForSelector('#per-list .done')
  assert.equal(await page.$$eval('#per-list .done',l=>l.length),taken.length)
  await snap('todo-hecho')
  await page.tap('#per-close')
  assert.equal(await page.$eval('#boat',b=>b.value),process.env.BARCO||'j80')
  assert.ok(await page.$eval('#per-drill',d=>d.hidden))
  await page.reload()
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.tap('#skipper')
  await page.tap('#open-per')
  assert.equal(await page.$$eval('#per-list .done',l=>l.length),taken.length,'El progreso no sobrevive a recargar')
  assert.deepEqual(errors,[])
  console.log('Alumno PER',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto')
}finally{await browser.close()}
