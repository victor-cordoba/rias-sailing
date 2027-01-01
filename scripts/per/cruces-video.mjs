// Films one meeting of each PER crossing lesson on a phone-sized screen,
// frame by frame with the page clock stepped, so the clip runs at its real
// pace on any machine. Writes numbered JPEGs; join them with ffmpeg:
//   node scripts/per/cruces-video.mjs carpeta [fps]
//   ffmpeg -framerate 12 -i carpeta/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 21 salida.mp4
// LECCIONES=motor,canal films those instead of the three under sail, and
// also takes marcas, pitadas and niebla, with one question of each.
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const [out='cruces-fotogramas',rate=12]=process.argv.slice(2),fps=+rate,gpu=process.env.WEBGPU==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
page.setDefaultTimeout(240000)
// The game's own loop asks for each frame; once `stepped`, it only gets one
// when the recorder says so, with a clock that advances by a fixed step.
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
await mkdir(out,{recursive:true})
let n=0
const shot=()=>page.screenshot({path:`${out}/${String(n++).padStart(5,'0')}.jpg`,quality:88})
const film=async(seconds,until)=>{
  for(let i=0;i<seconds*fps;i++){
    await page.evaluate(ms=>window.tick(ms),1000/fps)
    await shot()
    if(until&&await page.$(until))break
  }
}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-per-cruces'))
  const duty=Object.fromEntries(await page.evaluate(async()=>{
    const {crossings,encounter}=await import('/src/per-cruces.ts')
    const {lessons}=await import('/src/per-marcas.ts')
    return [...crossings.flatMap(l=>l.cases.map(c=>[c.id,encounter(c).right])),...lessons.flatMap(l=>l.cases.map(c=>[c.id,c.right]))]
  }))
  await page.tap('#skipper')
  await page.tap('#open-per')
  await page.evaluate(()=>{window.stepped=true})
  await page.waitForTimeout(600)
  const lessons=(process.env.LECCIONES||'distinta,misma,alcance').split(','),signals=['marcas','pitadas','niebla']
  await page.$eval(signals.includes(lessons[0])?'#marcas-heading':'#cruce-heading',h=>h.scrollIntoView({block:'start'}))
  await film(2.5)
  for(const [i,lesson] of lessons.entries()){
    if(signals.includes(lesson)){
      await page.tap(`#marcas-list [data-signal=${lesson}]`)
      await film(i?2.5:5)
      await page.tap('#marcas-card .per-go')
      await film(lesson==='marcas'?4:8)
      const id=await page.$eval('#marcas-stage',s=>s.dataset.case)
      await page.tap(`#marcas-card [data-answer="${duty[id]}"]`)
      await film(5)
      console.log(lesson,id,'hasta el fotograma',n)
      await page.tap('#marcas-leave')
      await page.evaluate(()=>window.tick(100))
      continue
    }
    await page.tap(`#cruce-list [data-crossing=${lesson}]`)
    await film(i?2.5:5)
    await page.tap('#cruce-card .per-go')
    await film(5.5)
    const id=await page.$eval('#cruce-stage',s=>s.dataset.case)
    await page.tap(`#cruce-card [data-answer=${duty[id]}]`)
    await film(9,'#cruce-next')
    await film(4.5)
    console.log(lesson,id,'hasta el fotograma',n)
    await page.tap('#cruce-leave')
    await page.evaluate(()=>window.tick(100))
  }
}finally{await browser.close()}
