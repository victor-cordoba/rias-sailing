// A simulated student takes the astrolabe tests on a phone-sized screen. It
// turns the alidade with the finger, reads the scale to the nearest ten
// minutes and follows the rule of the text to add or subtract.
// Usage: node scripts/per/astrolabio.mjs [ancho alto] · WEBGPU=1 for Dawn.
// CAPTURAS=dir keeps pictures. DESDE=lesson starts there. SOLO=1 does one lesson.
// FALLOS=1 misreads the first sight by two degrees and takes the wrong sum.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',shots=process.env.CAPTURAS
const [width=390,height=844]=process.argv.slice(2).map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--headless=new','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=vulkan']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1})
page.setDefaultTimeout(240000)
// The page clock is stepped by hand: a machine that draws slowly still sees the swing.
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
const run=async(ms,step=100)=>{for(let i=0;i<ms/step;i++)await page.evaluate(q=>window.tick(q),step)}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
if(shots)await mkdir(shots,{recursive:true})
let n=0
const snap=async name=>{if(shots)await page.screenshot({path:`${shots}/${String(++n).padStart(2,'0')}-${name}.jpg`,quality:85})}
const data=()=>page.$eval('#astro-stage',e=>({...e.dataset}))
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco='+(process.env.BARCO||'j80'))
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-astrolabio'))
  const course=await page.evaluate(async()=>{
    const {lessons,facts}=await import('/src/astrolabio.ts')
    return lessons.map(l=>({id:l.id,sights:Object.fromEntries(l.sights.map(s=>[s.id,facts(s)]))}))
  })
  await page.tap('#skipper')
  await page.tap('#open-per')
  await page.locator('#astro-heading').scrollIntoViewIfNeeded()
  await snap('lista')
  const first=Math.max(0,course.findIndex(l=>l.id===process.env.DESDE))
  await page.tap(`[data-astrolabe=${course[first].id}]`)
  await page.waitForSelector('#astro-card .per-go')
  console.log('Motor',await page.textContent('#perf').catch(()=>''))
  let slips=process.env.FALLOS==='1'?1:0
  for(const l of course.slice(first,process.env.SOLO==='1'?first+1:undefined)){
    await page.evaluate(()=>{window.stepped=true})
    await run(300)
    await snap(l.id+'-antes')
    await page.tap('#astro-card .per-go')
    for(let sight=1;;sight++){
      await run(300,150)
      let d=await data()
      const fact=l.sights[d.sight]
      await snap(d.sight+'-colgado')
      await run(6000,500)
      // Turns the alidade with the finger, in several strokes.
      for(let go=0;go<8;go++){
        d=await data()
        const miss=fact.height-+d.aim
        if(Math.abs(miss)<.06)break
        if(Math.abs(miss)<2){
          const b=await page.locator('.astro-fine button').nth(miss>0?1:0).boundingBox()
          for(let i=0;i<Math.round(Math.abs(miss)*10);i++)await page.touchscreen.tap(b.x+20,b.y+20)
        }else{
          const [x,y]=d.middle.split(' ').map(Number),q=d.body==='sol'?-1:1,at=a=>[x+q*110*Math.cos(a*Math.PI/180),y-110*Math.sin(a*Math.PI/180)]
          await page.mouse.move(...at(+d.aim))
          await page.mouse.down()
          for(let i=1;i<=6;i++)await page.mouse.move(...at(+d.aim+miss*i/6))
          await page.mouse.up()
        }
        await run(200,200)
      }
      d=await data()
      assert.ok(Math.abs(fact.height-+d.aim)<.12,'No apunta: '+d.aim+' de '+fact.height)
      await snap(d.sight+'-apuntado')
      await page.tap('#astro-read')
      await run(200,200)
      const want=Math.round((+d.aim+(slips?2:0))*6)/6
      let now=Math.floor(+d.aim/10)*10
      const press=async i=>{const b=await page.locator('.astro-steps button').nth(i).boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)}
      while(now+1<=want+1e-6){await press(3);now++}
      while(now+1/6<=want+1e-6){await press(2);now+=1/6}
      await snap(d.sight+'-lectura')
      await page.tap('#astro-note')
      await run(100)
      await snap(d.sight+'-cuenta')
      const adds=fact.shift>=0!==!!slips
      await page.tap(`[data-sum=${adds?'mas':'menos'}]`)
      await run(100)
      await snap(d.sight+'-resultado')
      const head=await page.textContent('#astro-card h3')
      console.log(d.sight,'altura',(+d.aim).toFixed(2),'·',head)
      assert.equal(/✓/.test(head),!slips,'Resultado inesperado')
      slips=0
      const last=(await page.textContent('#astro-next'))==='Terminar'
      await page.tap('#astro-next')
      if(last)break
      if(sight===+process.env.MEDIDAS)process.exit(0)
    }
    await run(100)
    console.log(l.id,'→',await page.textContent('#astro-card h3'))
    await snap(l.id+'-fin')
    if(l!==course.at(-1)&&process.env.SOLO!=='1')await page.tap('#astro-card .per-go')
    await page.evaluate(()=>{window.stepped=false;window.tick(16)})
    if(process.env.SOLO!=='1'&&l!==course.at(-1))await page.waitForSelector('#astro-card .per-go')
  }
  await page.tap('#astro-leave')
  await page.waitForSelector('#per-screen[open]')
  console.log(await page.textContent('#astro-progress'),await page.evaluate(()=>localStorage.getItem('ria-astrolabio')))
  await snap('vuelta')
  assert.deepEqual(errors,[])
  console.log('Bien, sin errores de consola')
}finally{await browser.close()}
