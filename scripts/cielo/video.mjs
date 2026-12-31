// Graba la pantalla del firmamento en un móvil, fotograma a fotograma y con el
// reloj de la página a paso fijo. Dos partes, para grabarlas a la vez:
//   node scripts/cielo/video.mjs carpeta giro|fichas [fps]
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const [out='cielo-fotogramas',part='giro',rate=12]=process.argv.slice(2),fps=+rate
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'es-ES'})
page.setDefaultTimeout(60000)
await page.addInitScript(()=>{
  const real=window.requestAnimationFrame.bind(window)
  // El juego y el motor de dibujo piden cada uno su fotograma: van los dos.
  let held=[],clock=0
  window.requestAnimationFrame=cb=>{
    if(!window.stepped)return real(now=>{clock=now;cb(now)})
    held.push(cb)
    return 0
  }
  window.tick=ms=>{const all=held;held=[];clock+=ms;for(const cb of all)cb(clock)}
  // El dedo se enseña con un círculo.
  addEventListener('pointerdown',e=>{
    const d=document.createElement('i')
    d.style.cssText=`position:fixed;z-index:99;left:${e.clientX-20}px;top:${e.clientY-20}px;width:40px;height:40px;border-radius:50%;background:#fff6;border:2px solid #fffc;pointer-events:none`
    document.documentElement.append(d)
    d.left=5;(window.fingers??=[]).push(d)
  },true)
})
await mkdir(out,{recursive:true})
let n=0
const film=async(seconds,each)=>{
  const total=Math.round(seconds*fps)
  for(let i=0;i<total;i++){
    if(each)await page.evaluate(each,(i+1)/total)
    await page.evaluate(ms=>{window.tick(ms);window.fingers=(window.fingers??[]).filter(d=>d.left--||d.remove())},1000/fps)
    await page.screenshot({path:`${out}/${String(n++).padStart(5,'0')}.jpg`,type:'jpeg',quality:90})
  }
}
const date=day=>page.$eval('#sky-date',(e,d)=>{e.value=d;e.dispatchEvent(new Event('change'))},day)
const hour=v=>page.$eval('#sky-time',(e,x)=>{e.value=x;e.dispatchEvent(new Event('input'))},String(v))
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80&motor=webgl')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.tap('#skipper')
  await page.evaluate(()=>{window.stepped=true})
  await page.waitForTimeout(400)
  if(part==='giro')await film(1.5)
  await page.tap('#open-skies')
  await page.tap('#open-sky')
  await date('2026-12-31')
  if(part==='giro'){
    await film(1.5)
    await film(6.5,k=>{const e=document.querySelector('#sky-time'),s=k*k*(3-2*k);e.value=String(20+s*560);e.dispatchEvent(new Event('input'))})
    await film(.8)
  }else{
    await hour(240)
    await page.tap('[data-find=polar]');await film(4)
    await page.tap('.sky-close');await film(.4)
    await page.tap('[data-find=ori]');await film(3.6)
    await page.tap('.sky-close');await film(.5)
    // Sirio se toca en el cielo, donde esté.
    await page.tap('[data-find=sirio]');await film(1.6)
    await page.tap('.sky-close');await film(.5)
    await page.touchscreen.tap(195,190);await film(3)
    await page.tap('.sky-close')
    await date('2027-01-13');await hour(60);await film(.3)
    await page.tap('[data-find=luna]');await film(3)
  }
  console.log(part,n,'fotogramas')
}finally{await browser.close()}
