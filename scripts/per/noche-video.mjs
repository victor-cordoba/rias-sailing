// Films the night lessons on a phone-sized screen, frame by frame with the
// page clock stepped. Each part is a run of its own, so they go in parallel:
//   node scripts/per/noche-video.mjs carpeta faros|cardinales|barcos|cruces|travesia [fps]
//   ffmpeg -framerate 12 -i carpeta/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 21 salida.mp4
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const [out,part,rate=12]=process.argv.slice(2),fps=+rate
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
page.setDefaultTimeout(240000)
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const draw=WebGL2RenderingContext.prototype[name]
    WebGL2RenderingContext.prototype[name]=function(...a){if(!window.blind)return draw.apply(this,a)}
  }
  // Three keeps a loop of its own beside the game's: step both, or a change
  // of hour never reaches the light of the materials.
  window.tick=ms=>{const due=held;held=[];clock+=ms;for(const cb of due)cb(clock)}
  // The student of the passage: only what the text says.
  window.obey=()=>{
    const m=/(?:caña|rueda) a (babor|estribor)/.exec(document.querySelector('#result').textContent)
    const t=document.querySelector('#tiller')
    t.value=m?m[1]==='estribor'?'35':'-35':'0'
    t.dispatchEvent(new Event('input'))
  }
  // A second of sailing without drawing it.
  window.hurry=()=>{
    window.obey()
    window.blind=true
    for(let i=0;i<7;i++)window.tick(143)
    window.blind=false
    return document.querySelector('#goal').textContent
  }
})
await mkdir(out,{recursive:true})
let n=0
const film=async(seconds,sailing=false)=>{
  for(let i=0;i<seconds*fps;i++){
    await page.evaluate(([ms,sail])=>{if(sail)window.obey();window.tick(ms)},[1000/fps,sailing])
    await page.screenshot({path:`${out}/${String(n++).padStart(5,'0')}.jpg`,quality:88})
  }
}
const answer=async right=>{for(const b of await page.$$('#noche-card [data-answer]'))if(await b.getAttribute('data-answer')===right)return b.tap()}
/** Sails on until that step of the passage has lasted so many seconds. */
const skip=async(step,seconds)=>{
  for(let i=0,left=seconds;i<900;i++)if((await page.evaluate(()=>window.hurry())).startsWith(step+' ')&&--left<0)return
}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-noche'))
  const right=Object.fromEntries(await page.evaluate(async()=>{
    const {lessons}=await import('/src/noche.ts')
    return lessons.flatMap(l=>l.cases.map(c=>[c.id,c.right]))
  }))
  await page.tap('#skipper')
  await page.tap('#open-skies')
  await page.tap('#open-noche')
  await page.evaluate(()=>{window.stepped=true})
  if(part==='faros')await film(2)
  await page.tap(`#noche-list [data-night=${part}]`)
  if(part!=='travesia'){
    // The question worth filming, by lesson.
    const want={faros:'faro-monte-faro',cardinales:'boya-sur',barcos:'tipo-arrastre',cruces:'cruce-motor'}[part]
    await film(part==='faros'?3:1.5)
    await page.tap('#noche-card .noche-go')
    for(let i=0;i<20;i++){
      await page.evaluate(()=>window.tick(50))
      const id=await page.$eval('#noche-stage',s=>s.dataset.case)
      if(id===want)break
      await answer(right[id])
      await page.evaluate(()=>window.tick(50))
      await page.tap('#noche-next')
    }
    await film({faros:9,cardinales:15.5,barcos:4,cruces:4}[part])
    await answer(right[want])
    await film(part==='cardinales'?5:7)
  }else{
    await film(4,true)
    await skip(1,18);await film(3,true)
    await skip(2,55);await film(6,true)
    await skip(3,45);await film(6,true)
    await skip(4,30);await film(6,true)
    await skip(5,60);await film(5,true)
    for(let i=0;i<200&&await page.$eval('#noche-stage',s=>s.hidden);i++)await page.evaluate(()=>window.hurry())
    await film(3)
  }
  console.log(part,n,'fotogramas')
}finally{await browser.close()}
