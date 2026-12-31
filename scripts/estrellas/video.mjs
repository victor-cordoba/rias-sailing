// Records scenes of the star lessons picture by picture, with the clock of
// the page at a fixed step, to be joined with ffmpeg.
// Usage: node scripts/estrellas/video.mjs carpeta carro|giro|gobernar
// Pictures come out at CADENCIA (10) a second, in 390×844 at double size.
import {mkdir} from 'node:fs/promises'
import {openPage} from './pagina.mjs'
const [folder,scene]=process.argv.slice(2),rate=+(process.env.CADENCIA??10),step=1000/rate
const dir=folder+'/'+scene
await mkdir(dir,{recursive:true})
const {browser,page,run,find,phase,press,mind}=await openPage({width:390,height:844,step,dpr:2,gpu:process.env.WEBGPU==='1'})
let n=0
const shoot=()=>page.screenshot({path:`${dir}/${String(++n).padStart(4,'0')}.jpg`,quality:90})
/** Plays that many seconds on camera, steering if she is under way. */
const play=async(seconds,helm=false)=>{
  for(let i=0;i<seconds*rate;i++){
    if(helm)await mind(step/1000)
    await run(step)
    await shoot()
  }
}
/** The finger, seen for a moment where it touches. */
const touch=async p=>{
  await page.evaluate(({x,y})=>{
    const dot=document.createElement('i')
    dot.id='dedo'
    dot.style.cssText=`position:fixed;left:${x-22}px;top:${y-22}px;width:44px;height:44px;border-radius:50%;background:#ffffff59;z-index:99;pointer-events:none`
    document.querySelector('#star-stage').append(dot)
  },p)
  await play(.4)
  await page.evaluate(()=>document.querySelector('#dedo')?.remove())
  await page.mouse.click(p.x,p.y)
}
const centre=async sel=>{const r=await (await page.$(sel)).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(done=>localStorage.setItem('ria-estrellas',JSON.stringify({v:1,items:{},lessons:Object.fromEntries(done.map(id=>[id,{at:1,best:0}]))})),
    {carro:[],giro:['carro','casiopea','rumbos'],gobernar:['carro','casiopea','rumbos','giro']}[scene])
  await page.tap('#skipper')
  await page.tap('#open-skies')
  await page.tap('#open-stars')
  await page.evaluate(()=>{window.stepped=true})
  if(scene==='carro')for(let i=0;i<1.5*rate;i++)await shoot()
  await page.tap(`#star-list [data-lesson=${scene}]`)
  await run(1500)
  await play(scene==='carro'?3.5:2.5)
  await touch(await centre('#star-card .star-go'))
  if(scene==='carro'){
    await play(1.8)
    await touch(await find('dubhe'))
    await play(2.2)
    await touch(await centre('#star-next'))
    await play(1.4)
    await touch(await find('polar'))
    await play(3)
  }else if(scene==='giro'){
    while(await phase()==='pasa')await play(step/1000)
    await play(1.8)
    await touch(await find('polar'))
    await play(2.8)
  }else{
    while(await phase()!=='estrella')await play(step/1000,true)
    await press(undefined)
    await play(2)
    await touch(await find('aldebaran'))
    await play(3.5,true)
    // The rest of the hour goes by off camera.
    await page.evaluate(()=>{window.blind=true})
    while(await phase()==='sigue'){await mind(step/1000);await run(step)}
    await page.evaluate(()=>{window.blind=false})
    while(await phase()==='comprueba')await play(step/1000,true)
    await press(undefined)
    await play(2)
  }
  console.log(scene,n,'fotogramas')
}finally{await browser.close()}
