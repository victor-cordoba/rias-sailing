// Berthing during free sailing, in the browser. A kept voyage leaves the boat
// at the mouth of a visitors' berth with the sails down. The «literal student»
// reads only the text on screen, makes fast, reloads the page, finds the boat
// still moored and casts off. Needs the development server.
//   node scripts/berth-free.mjs [baiona:port:j80 ...]
// WEBGPU=1, SIZE, DPR, PLAZO (seconds) and SHOTS=dir as in berth-ports.mjs.
// SOLO=amarrado starts already made fast: only the picture, for the slow WebGPU.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {start,defaults} from '../src/sim.ts'
import {beside,harbourBerth,heads} from '../src/berth.ts'
import {pack} from '../src/saved.ts'
import {setTo} from '../src/reef.ts'
const gpu=process.env.WEBGPU==='1',port=process.env.RIA_PORT||5173,shots=process.env.SHOTS,still=process.env.SOLO==='amarrado'
const runs=process.argv.slice(2)
if(!runs.length)runs.push('baiona:port:j80','vigo:stern:oceanis')
if(shots)await mkdir(shots,{recursive:true})
const [width,height]=(process.env.SIZE||'600x300').split('x').map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
function voyage(place,way,boat){
  const b=harbourBerth(place,way,boat),h=b.heading*Math.PI/180,k=way==='starboard'?-1:1
  const [u,v]=still?[k*beside(boat),0]:way==='stern'?[1,-26]:[k*heads[place].off,heads[place].back]
  const s={...start(boat),x:b.x+u*Math.cos(h)-v*Math.sin(h),z:b.z+u*Math.sin(h)+v*Math.cos(h),heading:b.heading,speed:still||way==='stern'?0:1,rig:setTo('down')}
  return JSON.stringify(pack(s,{...defaults(),wind:7,from:330},{place:0,tide:'0',light:'noon',assist:'auto',berth:still?{place,way}:undefined}))
}
try{
  for(const run of runs){
    const [place,way,boat]=run.split(':'),errors=[]
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:+process.env.DPR||1}),page=await context.newPage()
    page.setDefaultTimeout(240000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
    await page.addInitScript(v=>{if(!localStorage.getItem('ria-travesia'))localStorage.setItem('ria-travesia',v)},voyage(place,way,boat))
    const open=async()=>{
      await page.waitForFunction(()=>document.querySelector('#splash').hidden)
      await page.locator('#title .zarpar').waitFor()
      await page.evaluate(()=>document.querySelector('#title').click())
      await page.locator('#title').waitFor({state:'detached'})
    }
    const picture=name=>shots&&page.screenshot({path:`${shots}/${run.replaceAll(':','-')}-${name}${gpu?'-webgpu':''}.png`})
    // Obeys the screen until the title of the notice matches.
    const obey=(until,cast)=>page.evaluate(([until,cast,limit])=>new Promise(done=>{
      const get=id=>document.getElementById(id),began=performance.now(),seen=[]
      const set=(id,value)=>{
        const el=get(id)
        if(+el.value===value)return
        el.value=String(value)
        el.dispatchEvent(new Event('input',{bubbles:true}))
      }
      const timer=setInterval(()=>{
        const goal=get('goal').textContent,text=get('result').textContent
        if(seen.at(-1)?.split(' | ')[0].slice(0,4)!==goal.slice(0,4))seen.push(goal+' | '+text)
        const met=new RegExp(until).test(goal)
        if(met||performance.now()-began>limit*1000){
          clearInterval(timer)
          return done({met,goal,text,seen,button:get('line-order').hidden?'':get('line-order').textContent,sails:get('wire-pad').hidden,hull:get('damage')?.textContent??''})
        }
        const turn=/(rueda|caña) a estribor|: estribor$/i.test(text)?1:/(rueda|caña) a babor|: babor$/i.test(text)?-1:0
        const amount=(/toda la/.test(text)?100:50)*turn
        // A wheel slider turns the bow its way; a tiller slider moves the stick.
        set('tiller',amount)
        const lever=/Atrás muy despacio/.test(text)?-.16:/Atrás despacio/.test(text)?-.3:/Atrás un toque/.test(text)?-.14:/Avante un toque/.test(text)?.25
          :/Avante para volver|Avante sin miedo/.test(text)?.4:/Da atrás/.test(text)?-.35:/Reduce|paralelo/.test(text)?.05:/muy despacio|toque avante/.test(text)?.12
          :/Punto muerto|Pulsa|Para salir|Motor en/.test(text)?0:/Avante despacio|la popa se abre/.test(text)?.25
          :/separ/.test(text)?-.45:/^1 · /.test(goal)?.18:0
        set('gas',Math.round(lever?Math.sign(lever)*(12+88*Math.abs(lever)):0))
        if(/Pulsa Dar/.test(text)||cast&&/ulsa Largar/.test(text))get('line-order').click()
      },700)
    }),[until,cast,+process.env.PLAZO||500])
    await page.goto(`http://127.0.0.1:${port}/`)
    await open()
    if(shots&&!still){
      await obey('^1 · ',false)
      await picture('entrada')
    }
    const fast=await obey('^Amarrado en ',false)
    console.log(run,'amarrado',fast.met,JSON.stringify(fast.seen),fast.text)
    await picture('amarrado')
    assert.ok(fast.met,fast.goal+' · '+fast.text)
    assert.equal(fast.button,'Largar cabos')
    assert.ok(fast.sails,'con los cabos dados no se izan velas')
    if(!still){
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ria-travesia')).berth)
      await page.reload()
      await open()
      const again=await obey('^Amarrado en ',false)
      assert.ok(again.met&&!again.seen.some(t=>/^1/.test(t)),'sigue amarrado al volver: '+again.seen)
      const out=await obey('^(?!Amarrado|[1-4] |Sigues)',true)
      console.log(run,'fuera',out.met,JSON.stringify(out.seen))
      await picture('fuera')
      assert.ok(out.met,out.goal+' · '+out.text)
    }
    assert.deepEqual(errors,[],run)
    await context.close()
  }
  console.log('Amarre en navegación libre · '+runs.join(', ')+' OK')
}finally{await browser.close()}
