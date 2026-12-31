// A simulated student takes the star lessons on a phone-sized screen. It
// reads the order, works out where the star falls with its own pinhole
// projection, drags when it is out of view, taps, and steers with the two
// buttons. With FALLOS=1 it first gets one question wrong.
// Usage: node scripts/estrellas/alumno.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps a picture of each stage. DESDE=lesson starts there.
// HASTA=lesson stops after it, DPR=1 draws faster. The page clock is stepped by the student, so
// that a machine that draws slowly sails the same leg.
import {openPage} from './pagina.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {star,stars,starAt} from '../../src/firmament.ts'
import {lessons,lessonIds,unfit} from '../../src/estrellas.ts'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS
const [width=390,height=844]=process.argv.slice(2).map(Number)
const step=+(process.env.PASO??250)
const {browser,page,run,eye,project,box,find,phase,press,mind,forget,signed,hand}=await openPage({width,height,gpu,step,dpr:+(process.env.DPR??(shots?2:1))})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{
  if(!shots)return
  const blind=await page.evaluate(()=>{const was=window.blind;window.blind=false;if(was)window.tick(1);return was})
  const file=`${shots}/${String(++n).padStart(2,'0')}-${name}`
  await page.screenshot({path:file+'.jpg',quality:88})
  if(gpu&&await page.evaluate(()=>window.stepped)){
    // With software WebGPU the page's picture comes without the canvas.
    const url=await page.evaluate(()=>{window.tick(1);return document.querySelector('body>canvas').toDataURL('image/jpeg',.88)})
    await writeFile(file+'-lienzo.jpg',Buffer.from(url.split(',')[1],'base64'))
  }
  await page.evaluate(b=>{window.blind=b},blind)
}
const questions=Object.fromEntries(lessons.flatMap(l=>l.questions.map(q=>[q.id,q])))
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  const engine=await page.evaluate(async()=>document.querySelector('body>canvas').getContext('webgl2')?'WebGL 2':'WebGPU')
  assert.equal(engine,gpu?'WebGPU':'WebGL 2')
  await page.evaluate(()=>localStorage.removeItem('ria-estrellas'))
  await page.tap('#skipper')
  await snap('menu')
  await page.tap('#open-skies')
  await page.tap('#open-stars')
  await snap('lista')
  assert.deepEqual(await page.$$eval('#star-list button',l=>l.map(b=>b.dataset.lesson)),[...lessonIds])
  await page.evaluate(()=>{window.stepped=true})
  let slip=process.env.FALLOS==='1'
  const first=lessonIds.indexOf(process.env.DESDE??'carro'),last=lessonIds.indexOf(process.env.HASTA??'gobernar')
  const taken=lessonIds.slice(first,last+1)
  await page.tap(`#star-list [data-lesson=${taken[0]}]`)
  for(const id of taken){
    await run(2000)
    assert.equal(await phase(),'brief')
    const c=await box('#star-card')
    assert.ok(c.y>(await box('#star-stage>header')).b-24&&c.b<=height,id+': la explicación no cabe')
    await snap(id+'-antes')
    await page.tap('#star-card .star-go')
    if(id==='gobernar'){
      const started=Date.now()
      await page.evaluate(()=>{window.blind=true})
      await run(step)
      page.setDefaultTimeout(8000)
      let seen='',sim=0
      for(;;){
        const now=await phase()
        if(now==='fin')break
        assert.ok(sim<900,'No termina la travesía: '+now)
        if(now==='explica'){
          await press(undefined)
          await snap('travesia-hecha')
          await page.tap('#star-next')
          await run(step);sim+=step/1000;forget()
          continue
        }
        if(now==='estrella'){
          const e=await eye()
          await press(undefined)
          const low=stars.filter(s=>s.magnitude<2.7).map(s=>({s,v:starAt(s,e.utc)})).filter(({v})=>!unfit(v,e.heading))
            .sort((a,b)=>Math.abs(signed(a.v.azimuth-e.heading))-Math.abs(signed(b.v.azimuth-e.heading)))[0]
          assert.ok(low,'No hay estrella por la proa')
          await run(1500);sim+=1.5
          const p=await find(low.s.id)
          await snap('elige-'+low.s.id)
          await page.mouse.click(p.x,p.y)
          await run(step);sim+=step/1000;forget()
          assert.equal(await phase(),'sigue','No vale '+low.s.id+': '+await page.textContent('#star-card'))
        }
        if(now!==seen){seen=now;await run(1000);sim+=1;forget();await snap('gobernar-'+now)}
        await mind(step/1000)
        await run(step);sim+=step/1000
      }
      await press(undefined)
      await page.evaluate(()=>{window.blind=false})
      page.setDefaultTimeout(240000)
      console.log(id,'hecha en',Math.round(sim),'s de juego,',Math.round((Date.now()-started)/1000),'s de máquina')
    }else{
      let asked=0
      for(;;){
        for(let i=0;await phase()==='pasa';i++){assert.ok(i<200);await run(step);if(i===12)await snap(id+'-pasa')}
        const q=questions[await page.$eval('#star-stage',s=>s.dataset.question)]
        assert.ok(q&&++asked<20,'La lección no termina')
        assert.equal(await page.textContent('#star-card .star-ask'),q.ask)
        await run(1500)
        await snap(q.id+'-pregunta')
        const miss=slip
        slip=false
        if(q.kind==='toca'){
          const p=await find(miss?'mizar':q.target)
          await page.mouse.click(p.x,p.y)
        }else{
          for(const b of await page.$$('#star-card .star-options button'))assert.ok((await b.boundingBox()).height>=44)
          await page.tap(`#star-card [data-answer="${miss?q.options.find(o=>o!==q.answer):q.answer}"]`)
        }
        await run(2500)
        assert.equal(await phase(),'explica',q.id+': el toque no cuenta '+(await page.$eval('#star-stage',s=>s.dataset.eye)))
        assert.equal((await page.textContent('#star-card h3')).startsWith('✓'),!miss,q.id)
        const c=await box('#star-card')
        assert.ok(c.b<=height&&c.y>=0,q.id+': la explicación no cabe')
        if(q.kind==='toca'&&star(q.target)){
          const e=await eye(),p=project(e,starAt(q.target,e.utc))
          assert.ok(p.x>0&&p.x<width&&p.y>60&&p.y<c.y,q.id+': la estrella no se ve al explicarla')
        }
        await snap(q.id+(miss?'-fallo':'-bien'))
        const end=await page.textContent('#star-next')==='Terminar'
        await page.tap('#star-next')
        if(end)break
      }
      console.log(id,'hecha en',asked,'preguntas')
    }
    await run(step)
    assert.equal(await phase(),'fin')
    await snap(id+'-hecha')
    assert.ok(await page.evaluate(id=>JSON.parse(localStorage.getItem('ria-estrellas')).lessons[id],id),'No se guardó '+id)
    if(id!==taken.at(-1))await page.tap('#star-card .star-go')
  }
  await page.tap('#star-leave')
  await page.evaluate(()=>{window.stepped=false;window.tick(16)})
  assert.equal(await page.$$eval('#star-list .done',l=>l.length),taken.length)
  await page.tap('#star-close')
  assert.ok(await page.$eval('#star-stage',d=>d.hidden))
  await page.waitForTimeout(1500)
  await snap('vuelta-al-juego')
  assert.deepEqual(errors,[])
  console.log('Estrellas',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto ·',hand.drags,'arrastres')
}finally{await browser.close()}
