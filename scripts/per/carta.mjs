// A simulated student takes the chart lessons on a phone-sized screen. It
// drags the real handles and works each answer out from src/carta.ts. With
// FALLOS=1 it first misses one exercise of each lesson.
// Usage: node scripts/per/carta.mjs [ancho alto] · WEBGPU=1 for Dawn.
// AGUJA=1 takes the bearings on board by compass, with a slip in the total.
// CAPTURAS=dir keeps pictures. SOLO=lesson,lesson takes only those.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS,only=process.env.SOLO?.split(',')
const [width=390,height=844]=process.argv.slice(2).map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(gpu?'/usr/bin/google-chrome':'/opt/pw-browsers/chromium'),
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.ESCALA??1)})
page.setDefaultTimeout(120000)
// At sea every frame draws the whole scene. The student then steps the page
// clock, so that a machine without a graphics card is not left behind.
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
  window.tick=ms=>{const due=held;held=[];clock+=ms;for(const cb of due)cb(clock)}
})
const run=async(times,ms=200)=>{for(let i=0;i<times;i++)await page.evaluate(ms=>window.tick(ms),ms)}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{if(shots)await page.screenshot({path:`${shots}/${String(++n).padStart(2,'0')}-${name}.jpg`,quality:85})}
// A frame of the game draws the chart: wait for two.
const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
const px=p=>page.$eval('#carta-map',(c,p)=>{
  const [x,z,mpp]=c.dataset.view.split(' ').map(Number),r=c.getBoundingClientRect()
  return {x:r.left+c.clientWidth/2+(p.x-x)/mpp,y:r.top+c.clientHeight/2+(p.z-z)/mpp}
},p)
const phase=()=>page.$eval('#carta-stage',s=>s.dataset.phase)
/** Drags handle `i` to a place of the chart, as a finger would. */
const drag=async(i,to)=>{
  await settle()
  const from=await page.$eval('#carta-map',(c,i)=>{const r=c.getBoundingClientRect(),h=JSON.parse(c.dataset.handles)[i];return {x:h[0]+r.left,y:h[1]+r.top}},i)
  const end=await px(to),box=await page.$eval('#carta-map',c=>{const r=c.getBoundingClientRect();return {t:r.top,b:r.bottom}})
  assert.ok(from.x>30&&from.x<width-30&&from.y>box.t+15&&from.y<box.b-15,'Asa fuera de la carta')
  assert.ok(end.x>30&&end.x<width-30&&end.y>box.t+15&&end.y<box.b-15,'Destino fuera de la carta')
  await page.mouse.move(from.x,from.y)
  await page.mouse.down()
  await page.mouse.move((from.x+end.x)/2,(from.y+end.y)/2,{steps:3})
  await page.mouse.move(end.x,end.y,{steps:3})
  await settle()
  if(process.env.LUPA&&shots)await snap('lupa')
  await page.mouse.up()
  await settle()
}
// With the game sailing behind, a tap would wait for its slow frames.
const touch=sel=>page.$eval(sel,b=>b.click())
const press=sel=>page.tap('#carta-card '+sel)
const fits=async what=>{
  const r=await page.$eval('#carta-card',c=>{const b=c.getBoundingClientRect(),m=document.querySelector('#carta-desk').getBoundingClientRect();return {over:Math.max(0,...[...c.querySelectorAll('button')].map(e=>e.getBoundingClientRect().bottom-b.bottom)),b:b.bottom,l:b.left,r:b.right,map:m.height}})
  assert.ok(r.b<=height+1&&r.l>=0&&r.r<=width+1,what+': la tarjeta se sale')
  // Lying down, a tall card would hide a button under a scroll.
  assert.ok(r.over<=1,what+': la tarjeta esconde '+r.over+' px')
  assert.ok(r.map>Math.min(230,height*.36),what+': queda poca carta, '+r.map)
}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-per-carta'))
  const {lessons,places}=await page.evaluate(async()=>{
    const c=await import('/src/carta.ts'),names=[...c.lights,...c.sights].map(l=>l.name)
    return {lessons:c.lessons,places:Object.fromEntries(names.map(n=>[n,c.place(n)]))}
  })
  const go=(a,course,m)=>({x:a.x+Math.sin(course*Math.PI/180)*m,z:a.z-Math.cos(course*Math.PI/180)*m})
  // A ruler is turned by taking its handle round the mark at the same reach.
  const turn=async(mark,bearing)=>{
    const c=await page.$eval('#carta-map',c=>{const [x,z,m]=c.dataset.view.split(' ').map(Number),h=JSON.parse(c.dataset.handles)[0];return {x:x+(h[0]-c.clientWidth/2)*m,z:z+(h[1]-c.clientHeight/2)*m}})
    await drag(0,go(mark,bearing+180,Math.hypot(c.x-mark.x,c.z-mark.z)))
  }
  const plot=async(marks,target)=>{
    for(const [i,m] of marks.entries()){
      await turn(places[m.name],m.bearing)
      if(!i)await snap('regla')
      await press('#carta-check')
      assert.equal(await phase(),i+1<marks.length?'line-'+(i+1):'point')
    }
    await drag(0,target)
    await snap('cruce')
    await press('#carta-check')
  }
  await touch('#skipper')
  await touch('#open-per')
  await page.$eval('#carta-heading',h=>h.scrollIntoView())
  await snap('lista')
  const taken=lessons.filter(l=>!only||only.includes(l.id))
  for(const lesson of taken){
    await page.waitForSelector('#per-screen[open]')
    await touch(`#carta-list [data-chart=${lesson.id}]`)
    await settle()
    await fits(lesson.id)
    await snap(lesson.id+'-antes')
    await press('.per-go')
    let slip=process.env.FALLOS==='1',asked=0
    for(;;){
      assert.ok(++asked<20,'La lección no termina')
      await settle()
      const id=await page.$eval('#carta-stage',s=>s.dataset.case),c=lesson.cases.find(c=>c.id===id),miss=slip
      slip=false
      assert.ok(c,'Ejercicio desconocido: '+id)
      await fits(id)
      await snap(id)
      const pick=()=>press(`[data-option="${miss?1:0}"]`)
      if(c.kind==='tap'){
        const p=await px(places[miss?'Cabo Home':c.light])
        await page.touchscreen.tap(p.x,p.y)
      }else if(c.kind==='choice'||c.kind==='read')await pick()
      else if(c.kind==='place'){
        await drag(0,miss?go(c.target,90,900):c.target)
        await press('#carta-check')
      }else if(c.kind==='distance'){
        await press('#carta-check')
        assert.match(await page.textContent('#carta-card'),/Aún no/)
        await drag(0,places[c.from])
        await drag(1,places[c.to])
        await snap(id+'-puntas')
        await press('#carta-check')
        assert.equal(await phase(),'scale')
        await settle()
        await snap(id+'-escala')
        await pick()
      }else if(c.kind==='measure'){
        await drag(0,c.b)
        await press('#carta-check')
        assert.equal(await phase(),'rose')
        await settle()
        await snap(id+'-rosa')
        await pick()
      }else if(c.kind==='trace'){
        await turn(c.a,(miss?c.course+20:c.course)+180)
        await press('#carta-check')
      }else if(c.kind==='reckon'){
        await drag(0,miss?go(c.a,c.course+12,Math.hypot(c.target.x-c.a.x,c.target.z-c.a.z)):c.target)
        await snap(id+'-punta')
        await press('#carta-check')
      }else await plot(c.marks,miss?go(c.target,90,1500):c.target)
      await page.waitForSelector('#carta-next')
      await settle()
      const text=await page.textContent('#carta-card h3')
      assert.equal(text.startsWith('✓'),!miss,id+': '+text)
      await fits(id+' explicada')
      await snap(id+(miss?'-fallo':'-bien'))
      const last=await page.textContent('#carta-next')==='Terminar'
      await press('#carta-next')
      if(last)break
    }
    await page.waitForSelector('#carta-stage[data-phase=done]')
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ria-per-carta')))
    assert.equal(saved.lessons[lesson.id]?.best,process.env.FALLOS==='1'?1:0)
    console.log(lesson.id,'hecha en',asked,'ejercicios')
    await touch('#carta-leave')
  }
  if(!only||only.includes('abordo')){
    const click=sel=>page.$eval('#carta-card '+sel,b=>b.click())
    await page.evaluate(()=>{window.stepped=true})
    await touch('#carta-list [data-chart=abordo]')
    await page.waitForTimeout(200)
    await run(4)
    await snap('abordo-antes')
    const compass=process.env.AGUJA==='1'
    await click(compass?'#carta-aguja':'.per-go')
    for(const name of ['Faro de Cíes','Torre de Toralla']){
      // Turn the view with the finger until the button names the mark.
      let reached=false
      for(let i=0;i<40&&!reached;i++){
        await run(1)
        const off=await page.evaluate(name=>{
          const tag=[...document.querySelectorAll('.carta-tag')].find(t=>t.textContent.includes(name)),r=tag.getBoundingClientRect()
          return tag.classList.contains('edge')?tag.textContent.startsWith('‹')?-80:80:r.x+r.width/2-innerWidth/2
        },name)
        if(process.env.TRAZA)console.log(name,off,await page.textContent('#carta-reading'))
        if(Math.abs(off)<5&&(await page.textContent('#carta-take')).includes(name)){reached=true;break}
        const move=Math.max(-150,Math.min(150,-off*(Math.abs(off)===80?1:.3))),x=width/2-move/2
        await page.mouse.move(x,height*.62)
        await page.mouse.down()
        await page.mouse.move(x+move,height*.62,{steps:3})
        await page.mouse.up()
      }
      assert.ok(reached,'No se centra '+name)
      await snap('abordo-'+name.replaceAll(' ','-'))
      await click('#carta-take')
    }
    const notes=await page.$$eval('.carta-notebook li',l=>l.map(e=>({name:e.firstChild.textContent,bearing:parseInt(e.querySelector('strong').textContent)})))
    await snap('abordo-apuntes')
    await click('.per-go')
    if(compass){
      await snap('abordo-total')
      await click('[data-option="1"]')
      assert.match(await page.textContent('#carta-card'),/fila más cercana/)
      await click('[data-option="0"]')
      for(const [i,m] of notes.entries()){
        assert.equal(await phase(),'correct-'+(i+1))
        if(!i)await snap('abordo-corrige')
        m.bearing=parseInt(await page.textContent('#carta-card [data-option="0"]'))
        await click('[data-option="0"]')
      }
    }
    await page.evaluate(()=>{window.stepped=false;window.tick(16)})
    await settle()
    const cross=await page.evaluate(async notes=>{
      const c=await import('/src/carta.ts')
      return c.fix(c.place(notes[0].name),notes[0].bearing,c.place(notes[1].name),notes[1].bearing)
    },notes)
    await plot(notes,cross)
    await settle()
    await snap('abordo-hecho')
    assert.equal(await phase(),'done',await page.textContent('#carta-card'))
    console.log('abordo',JSON.stringify(notes),(await page.textContent('#carta-card')).match(/, (a \S+ M de|justo en) tu punto/)[1])
    await touch('#carta-leave')
  }
  await page.waitForSelector('#per-screen[open]')
  const done=await page.$$eval('#carta-list .done',l=>l.length)
  await touch('#per-close')
  assert.ok(await page.$eval('#carta-stage',s=>s.hidden))
  assert.ok(!await page.evaluate(()=>document.body.matches('.per,.glass')),'El juego no vuelve a su vista')
  await snap('de-vuelta')
  if(!only){
    assert.equal(done,lessons.length+1)
    await page.reload()
    await page.waitForSelector('#splash',{state:'hidden'})
    await touch('#skipper')
    await touch('#open-per')
    assert.equal(await page.$$eval('#carta-list .done',l=>l.length),done,'El progreso no sobrevive a recargar')
  }
  assert.deepEqual(errors,[])
  console.log('Cartas PER',width+'×'+height,gpu?'WebGPU':'WebGL 2','· correcto')
}finally{await browser.close()}
