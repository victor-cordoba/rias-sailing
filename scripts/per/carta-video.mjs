// Films the chart lessons on a phone-sized screen, frame by frame with the
// page clock stepped, so the clip runs at its real pace on any machine. A
// round mark shows where the finger is. Writes numbered JPEGs:
//   PARTE=carta|aguja|abordo [AGUJA=1] node scripts/per/carta-video.mjs carpeta [fps]
//   ffmpeg -framerate 12 -i carpeta/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 21 salida.mp4
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const [out='carta-fotogramas',rate=12]=process.argv.slice(2),fps=+rate,part=process.env.PARTE??'carta'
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
const frame=async()=>{
  await page.evaluate(ms=>window.tick(ms),1000/fps)
  await page.screenshot({path:`${out}/${String(n++).padStart(5,'0')}.jpg`,quality:88})
}
const film=async seconds=>{for(let i=0;i<seconds*fps;i++)await frame()}
const finger=(x,y,on=true)=>page.evaluate(([x,y,on])=>{
  let f=document.getElementById('dedo')
  if(!f){
    f=document.createElement('i')
    f.id='dedo'
    f.style.cssText='position:fixed;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:#fff8;border:2px solid #0d263e88;z-index:99999;pointer-events:none;box-sizing:border-box'
    document.body.append(f)
  }
  f.style.setProperty('display',on?'block':'none','important')
  f.style.transform=`translate(${x}px,${y}px)`
},[x,y,on])
const glide=async(a,b,seconds)=>{
  await page.mouse.move(a.x,a.y)
  await page.mouse.down()
  const steps=Math.max(2,Math.round(seconds*fps))
  for(let i=1;i<=steps;i++){
    const k=i/steps,e=k*k*(3-2*k),x=a.x+(b.x-a.x)*e,y=a.y+(b.y-a.y)*e
    await page.mouse.move(x,y)
    await finger(x,y)
    await frame()
  }
  await page.mouse.up()
  await finger(0,0,false)
}
const click=sel=>page.$eval(sel,b=>b.click())
/** Shows the finger on a button for a moment, and presses it. */
const press=async sel=>{
  const r=await page.$eval(sel,b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
  await finger(r.x,r.y)
  await film(.25)
  await finger(0,0,false)
  await click(sel)
}
const view=()=>page.$eval('#carta-map',c=>{
  const r=c.getBoundingClientRect(),[x,z,m]=c.dataset.view.split(' ').map(Number)
  return {x,z,m,cx:r.left+c.clientWidth/2,cy:r.top+c.clientHeight/2,top:r.top,handles:JSON.parse(c.dataset.handles)}
})
const handle=(v,i=0)=>({x:v.handles[i][0],y:v.handles[i][1]+v.top})
const carry=async(i,p,seconds=1.6)=>{
  await frame()
  const v=await view()
  await glide(handle(v,i),{x:v.cx+(p.x-v.x)/v.m,y:v.cy+(p.z-v.z)/v.m},seconds)
}
const swing=async(mark,bearing,seconds=1.6)=>{
  await frame()
  const v=await view(),h=handle(v),c={x:v.cx+(mark.x-v.x)/v.m,y:v.cy+(mark.z-v.z)/v.m}
  const r=Math.hypot(h.x-c.x,h.y-c.y),a=(bearing+180)*Math.PI/180
  await glide(h,{x:c.x+Math.sin(a)*r,y:c.y-Math.cos(a)*r},seconds)
}
try{
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
  await page.waitForSelector('#splash',{state:'hidden'})
  await page.evaluate(()=>localStorage.removeItem('ria-per-carta'))
  const spots=await page.evaluate(async()=>{
    const c=await import('/src/carta.ts'),of=id=>c.lessons.flatMap(l=>l.cases).find(x=>x.id===id)
    return {goal:of('situa-1').target,b:of('mide-cies').b,home:c.place('Cabo Home'),cies:c.place('Faro de Cíes'),tower:c.place('Torre de Toralla')}
  })
  await page.evaluate(()=>{window.stepped=true})
  await click('#skipper')
  await click('#open-per')
  await page.$eval('#carta-heading',h=>h.scrollIntoView({block:'start'}))
  const open=async id=>{await click(`#carta-list [data-chart=${id}]`);await film(1.8);await press('#carta-card .per-go')}
  if(part==='carta'){
    await film(1.8)
    await open('coordenadas')
    await film(1.2)
    await carry(0,spots.goal,2.4)
    await film(.8)
    await press('#carta-check')
    await film(2)
    await click('#carta-leave')
    await open('distancias')
    await film(.8)
    await carry(0,spots.cies)
    await carry(1,spots.home)
    await film(.5)
    await press('#carta-check')
    await film(2.4)
    await press('#carta-card [data-option="0"]')
    await film(2)
    await click('#carta-leave')
    await open('rumbos')
    await film(.8)
    await carry(0,spots.b)
    await film(.4)
    await press('#carta-check')
    await film(2.2)
    await press('#carta-card [data-option="0"]')
    await film(2)
  }else if(part==='aguja'){
    // The survey of San Simón first, and then the compass work.
    await click('#carta-list [data-chart=simbolos]')
    await page.waitForTimeout(800)
    await film(.3)
    await press('#carta-card .per-go')
    await film(2.4)
    // On to the exercise of San Simón, unseen.
    for(;;){
      const id=await page.$eval('#carta-stage',s=>s.dataset.case)
      if(id==='seca')break
      const light=await page.evaluate(async id=>{const c=(await import('/src/carta.ts')).lessons[0].cases.find(c=>c.id===id);return c.light},id)
      if(light){
        const p=await page.evaluate(async n=>(await import('/src/carta.ts')).place(n),light),v=await view()
        await page.touchscreen.tap(v.cx+(p.x-v.x)/v.m,v.cy+(p.z-v.z)/v.m)
      }else await click('#carta-card [data-option="0"]')
      await click('#carta-next')
      await page.evaluate(()=>window.tick(16))
    }
    await film(2)
    await press('#carta-card [data-option="0"]')
    await film(3.5)
    await click('#carta-leave')
    await open('aguja')
    for(const id of ['declinacion','total','a-verdadero']){
      await film(3)
      await press('#carta-card [data-option="0"]')
      await film(2.4)
      if(id!=='a-verdadero')await click('#carta-next')
    }
  }else{
    const compass=process.env.AGUJA==='1'
    await click('#carta-list [data-chart=abordo]')
    await film(3)
    await press(compass?'#carta-aguja':'#carta-card .per-go')
    await film(.5)
    // The picture runs some three times faster than the finger at 3x.
    for(const [name,sweep] of [['Faro de Cíes',[-190,-150]],['Torre de Toralla',[190,190,190,190,190]]]){
      for(const by of sweep)await glide({x:195-by/2,y:520},{x:195+by/2,y:520},.6)
      for(let i=0;i<14;i++){
        const [off,ready]=await page.evaluate(name=>{
          const t=[...document.querySelectorAll('.carta-tag')].find(t=>t.textContent.includes(name)),r=t.getBoundingClientRect()
          return [t.classList.contains('edge')?t.textContent.startsWith('‹')?-250:250:r.x+r.width/2-195,document.querySelector('#carta-take').textContent.includes(name)]
        },name)
        if(ready&&Math.abs(off)<6)break
        await glide({x:195+off*.15,y:520},{x:195-off*.15,y:520},.35)
      }
      await film(.8)
      await press('#carta-take')
      await film(.8)
    }
    const notes=await page.$$eval('.carta-notebook strong',l=>l.map(e=>parseInt(e.textContent)))
    await press('#carta-card .per-go')
    if(compass){
      await film(3)
      await press('#carta-card [data-option="0"]')
      for(const i of [0,1]){
        await film(1.8)
        notes[i]=await page.$eval('#carta-card [data-option="0"]',b=>parseInt(b.textContent))
        await press('#carta-card [data-option="0"]')
      }
    }
    await film(1)
    await swing(spots.cies,notes[0],1.8)
    await film(.4)
    await press('#carta-check')
    await film(.6)
    await swing(spots.tower,notes[1],1.8)
    await film(.4)
    await press('#carta-check')
    await film(.6)
    const cross=await page.evaluate(async([a,b])=>{const c=await import('/src/carta.ts');return c.fix(c.place('Faro de Cíes'),a,c.place('Torre de Toralla'),b)},notes)
    await carry(0,cross,1.4)
    await film(.4)
    await press('#carta-check')
    await film(3.5)
  }
  console.log(part,n,'fotogramas')
}finally{await browser.close()}
