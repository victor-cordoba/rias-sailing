// Films one sight with the astrolabe on a phone-sized screen, frame by frame
// with the page clock stepped, so the clip runs at its real pace anywhere:
//   node scripts/per/astrolabio-video.mjs carpeta leccion [fps]
//   ffmpeg -framerate 12 -i carpeta/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 21 salida.mp4
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const [out='astrolabio-fotogramas',lesson='sol-calma',rate=12]=process.argv.slice(2),fps=+rate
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
  // Three keeps a loop of its own beside the game's: step both, or a change
  // of hour never reaches the light of the materials.
  window.tick=ms=>{const due=held;held=[];clock+=ms;for(const cb of due)cb(clock)}
})
await mkdir(out,{recursive:true})
let n=0
const film=async(seconds,each)=>{
  const all=Math.round(seconds*fps)
  for(let i=0;i<all;i++){
    await each?.((i+1)/all)
    await page.evaluate(ms=>window.tick(ms),1000/fps)
    await page.screenshot({path:`${out}/${String(n++).padStart(5,'0')}.jpg`,quality:88})
  }
}
const data=()=>page.$eval('#astro-stage',e=>({...e.dataset}))
const ease=t=>t*t*(3-2*t)
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  const truth=await page.evaluate(async id=>{
    const {lessons,facts}=await import('/src/astrolabio.ts'),s=lessons.find(l=>l.id===id).sights[0]
    return facts(s)
  },lesson)
  await page.tap('#skipper')
  await page.tap('#open-per')
  await page.tap(`[data-astrolabe=${lesson}]`)
  await page.waitForSelector('#astro-card .per-go')
  await page.evaluate(()=>{window.stepped=true})
  await page.evaluate(()=>window.tick(50))
  await film(3)
  await page.tap('#astro-card .per-go')
  await film(3)
  // One long stroke that goes a little past, then the arrows.
  const d=await data(),[x,y]=d.middle.split(' ').map(Number),q=d.body==='sol'?-1:1,from=+d.aim,to=truth.height+1.2
  const at=a=>[x+q*115*Math.cos(a*Math.PI/180),y-115*Math.sin(a*Math.PI/180)]
  await page.mouse.move(...at(from))
  await page.mouse.down()
  await film(4,t=>page.mouse.move(...at(from+(to-from)*ease(t))))
  await page.mouse.up()
  await film(1.5)
  const down=await page.locator('.astro-fine button').first().boundingBox()
  const taps=Math.round((+(await data()).aim-truth.height)*10)
  let done=0
  await film(1.6,async t=>{while(done<Math.round(taps*t)){await page.touchscreen.tap(down.x+20,down.y+20);done++}})
  await film(3)
  await page.tap('#astro-read')
  await film(2)
  const aim=+(await data()).aim,want=Math.round(aim*6)/6,ten=Math.floor(aim/10)*10
  const presses=[...Array(Math.floor(want-ten+1e-6)).fill(3),...Array(Math.round((want-ten)%1*6)).fill(2)]
  for(const i of presses){
    const b=await page.locator('.astro-steps button').nth(i).boundingBox()
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
    await film(.25)
  }
  await film(1.5)
  await page.tap('#astro-note')
  await film(4)
  await page.tap(`[data-sum=${truth.shift>=0?'mas':'menos'}]`)
  await film(4)
  console.log(lesson,n,'fotogramas')
}finally{await browser.close()}
