// A simulated student takes the star lessons on a phone-sized screen. It
// reads the order, works out where the star falls with its own pinhole
// projection, drags when it is out of view, taps, and steers with the two
// buttons. With FALLOS=1 it first gets one question wrong.
// Usage: node scripts/estrellas/alumno.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps a picture of each stage. DESDE=lesson starts there.
// HASTA=lesson stops after it, DPR=1 draws faster. The page clock is stepped by the student, so
// that a machine that draws slowly sails the same leg.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {star,stars,starAt} from '../../src/firmament.ts'
import {lessons,lessonIds,unfit} from '../../src/estrellas.ts'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS,rad=Math.PI/180
const [width=390,height=844]=process.argv.slice(2).map(Number)
const step=+(process.env.PASO??250)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.DPR??(shots?2:1))})
page.setDefaultTimeout(240000)
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  // Three keeps a loop of its own beside the game's: both have to be stepped,
  // or the light of the night never reaches the materials.
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  // With `blind` the frame runs whole but nothing is rasterised: long
  // stretches at the helm need the physics, not the picture.
  for(const [type,calls] of [['WebGL2RenderingContext',['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']],
    ['GPURenderPassEncoder',['draw','drawIndexed']]])for(const call of calls){
    const proto=window[type]?.prototype,draw=proto?.[call]
    if(draw)proto[call]=function(...a){if(!window.blind)return draw.apply(this,a)}
  }
  window.tick=ms=>{
    const due=held
    held=[]
    clock+=ms
    for(const cb of due)cb(clock)
  }
})
const run=async ms=>{for(let i=0;i<ms/step;i++)await page.evaluate(ms=>window.tick(ms),step)}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{
  if(!shots)return
  const blind=await page.evaluate(()=>{const was=window.blind;window.blind=false;if(was)window.tick(1);return was})
  await page.screenshot({path:`${shots}/${String(++n).padStart(2,'0')}-${name}.jpg`,quality:88})
  await page.evaluate(b=>{window.blind=b},blind)
}
const eye=async()=>{
  const [az,alt,fov,utc,heading]=(await page.$eval('#star-stage',s=>s.dataset.eye)).split(' ').map(Number)
  return {az,alt,fov,utc,heading}
}
/** Its own projection: where a direction falls on the screen. */
const project=(e,v)=>{
  const a=e.az*rad,b=e.alt*rad
  const f=[Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)],r=[Math.cos(a),0,Math.sin(a)]
  const u=[-Math.sin(a)*Math.sin(b),Math.cos(b),Math.cos(a)*Math.sin(b)]
  const dot=w=>v.x*w[0]+v.y*w[1]+v.z*w[2],z=dot(f),k=height/2/Math.tan(e.fov*rad/2)
  return z>.05?{x:width/2+dot(r)/z*k,y:height/2-dot(u)/z*k}:{x:dot(r)>0?1e4:-1e4,y:height/2}
}
const box=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {y:r.y,b:r.bottom}})
let drags=0
/** Brings a star between the header and the card, as a finger would. */
async function find(id){
  for(let i=0;i<14;i++){
    const e=await eye(),p=project(e,starAt(id,e.utc)),low=(await box('#star-card')).y-24,high=(await box('#star-stage>header')).b+16
    if(p.x>24&&p.x<width-24&&p.y>high&&p.y<low)return p
    drags++
    const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
    const dx=clamp(width/2-p.x,120),dy=clamp((high+low)/2-p.y,110),cx=width/2,cy=(high+low)/2
    await page.mouse.move(cx-dx/2,cy-dy/2)
    await page.mouse.down()
    for(let k=1;k<=4;k++)await page.mouse.move(cx-dx/2+dx*k/4,cy-dy/2+dy*k/4)
    await page.mouse.up()
    // One frame to turn the eye and another to see it drawn.
    await run(step*2)
  }
  assert.fail('No se puede llevar '+id+' a la vista')
}
const phase=()=>page.$eval('#star-stage',s=>s.dataset.phase)
const questions=Object.fromEntries(lessons.flatMap(l=>l.questions.map(q=>[q.id,q])))
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-estrellas'))
  await page.tap('#skipper')
  await snap('menu')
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
      let seen='',down,sim=0
      const press=async way=>{
        if(way===down)return
        if(down)await page.dispatchEvent(`#star-helm [data-turn="${down}"]`,'pointerup',{pointerId:1})
        down=way
        if(way)await page.evaluate(w=>{
          const b=document.querySelector(`#star-helm [data-turn="${w}"]`)
          b.setPointerCapture=()=>{}
          b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,bubbles:true}))
        },way)
      }
      const signed=a=>((a+180)%360+360)%360-180
      let before
      for(;;){
        const now=await phase()
        if(now==='fin')break
        assert.ok(sim<900,'No termina la travesía: '+now)
        if(now==='explica'){
          await press(undefined)
          await snap('travesia-hecha')
          await page.tap('#star-next')
          await run(step);sim+=step/1000;before=undefined
          continue
        }
        const e=await eye(),ask=await page.textContent('#star-card .star-ask')
        const turning=before===undefined?0:signed(e.heading-before)/(step/1000)
        before=e.heading
        let want=0
        if(now==='rumbo'||now==='comprueba'){
          const side=['por la proa','por la amura de estribor','por el través de estribor','por la aleta de estribor','por la popa','por la aleta de babor','por el través de babor','por la amura de babor'].findIndex(x=>ask.includes(x))
          assert.ok(side>=0,ask)
          want=signed(starAt('polar',e.utc).azimuth-e.heading-side*45)
        }else if(now==='estrella'){
          await press(undefined)
          const low=stars.filter(s=>s.magnitude<2.7).map(s=>({s,v:starAt(s,e.utc)})).filter(({v})=>!unfit(v,e.heading))
            .sort((a,b)=>Math.abs(signed(a.v.azimuth-e.heading))-Math.abs(signed(b.v.azimuth-e.heading)))[0]
          assert.ok(low,'No hay estrella por la proa')
          await run(1500);sim+=1.5
          const p=await find(low.s.id)
          await snap('elige-'+low.s.id)
          await page.mouse.click(p.x,p.y)
          await run(step);sim+=step/1000;before=undefined
          assert.equal(await phase(),'sigue','No vale '+low.s.id+': '+await page.textContent('#star-card'))
        }else if(now==='sigue'){
          const id=await page.$eval('#star-stage',s=>s.dataset.star)
          want=signed(starAt(id,e.utc).azimuth-e.heading)
        }
        if(now!==seen){seen=now;await run(1000);sim+=1;before=undefined;await snap('gobernar-'+now)}
        const push=want-turning*.8
        await press(Math.abs(push)<2.5?undefined:Math.sign(push))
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
  console.log('Estrellas',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto ·',drags,'arrastres')
}finally{await browser.close()}
