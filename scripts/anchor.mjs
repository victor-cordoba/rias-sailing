// Anchoring in the browser, from making the first rode fast to lying between
// two anchors. A kept voyage leaves the boat in Rodas with the sails down and
// the «literal student» reads only the notice and the buttons. Then it weighs
// both anchors. Needs the development server.
//   node scripts/anchor.mjs [proa|popa|dos] ...
// WEBGPU=1, SIZE, BARCO=oceanis, SITIO=x,z, PLAZO (seconds) and SHOTS=dir.
// Without a graphics card a frame lasts longer than the game lets it count:
// RELOJ=1 lets up to a second through, always in steps of a sixtieth.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {start,defaults} from '../src/sim.ts'
import {pack} from '../src/saved.ts'
import {setTo} from '../src/reef.ts'
const gpu=process.env.WEBGPU==='1',shots=process.env.SHOTS,boat=process.env.BARCO||'j80',limit=+process.env.PLAZO||900
const runs=process.argv.slice(2).length?process.argv.slice(2):['popa','dos']
const [width,height]=(process.env.SIZE||'600x300').split('x').map(Number)
const [x,z]=(process.env.SITIO||'-14200,2200').split(',').map(Number)
if(shots)await mkdir(shots,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const voyage=JSON.stringify(pack({...start(boat),x,z,heading:330,speed:0,rig:setTo('down')},{...defaults(),wind:8,from:330},
  {place:0,tide:'0',light:'noon',assist:'auto'}))
try{
  for(const run of runs){
    const errors=[],context=await browser.newContext({viewport:{width,height}}),page=await context.newPage()
    page.setDefaultTimeout(400000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
    await page.addInitScript(v=>{if(!localStorage.getItem('ria-travesia'))localStorage.setItem('ria-travesia',v)},voyage)
    if(process.env.RELOJ)await page.route('**/src/main.ts*',async route=>{
      const answer=await route.fetch(),text=await answer.text(),body=text.replace(/(now\s*-\s*previous\)\s*\/\s*(?:1000|1e3),\s*)0?\.15\)/,'$11)')
      assert.notEqual(body,text,'el reloj del juego ha cambiado de sitio')
      await route.fulfill({response:answer,body})
    })
    await page.goto(`http://127.0.0.1:${process.env.RIA_PORT||5173}/`)
    await page.waitForFunction(()=>document.querySelector('#splash').hidden)
    await page.locator('#title .zarpar').waitFor()
    await page.evaluate(()=>document.querySelector('#title').click())
    await page.locator('#title').waitFor({state:'detached'})
    const obey=goal=>page.evaluate(([run,goal,limit])=>new Promise(done=>{
      const get=id=>document.getElementById(id),seen=[],began=performance.now()
      const gas=v=>{if(+get('gas').value!==v){get('gas').value=String(v);get('gas').dispatchEvent(new Event('input',{bubbles:true}))}}
      const on=id=>!get(id).closest('[hidden]')&&!get(id).classList.contains('off')
      const timer=setInterval(()=>{
        const title=get('goal').textContent,hint=get('result').textContent,line=title+' | '+hint
        if(seen.at(-1)?.replace(/\d+/g,'')!==line.replace(/\d+/g,''))seen.push(line)
        const met=new RegExp(goal).test(line)
        if(met||performance.now()-began>limit*1000){
          clearInterval(timer)
          return done({met,seen,backend:document.querySelector('body>canvas').dataset.backend})
        }
        if(goal==='^Suelta'){gas(0);if(get('chain').hidden){clearInterval(timer);return done({met:true,seen})}get('heave').click();return}
        if(get('chain').hidden){
          if(run==='popa'&&get('lead').textContent!=='Por popa')get('lead').click()
          else if(on('line-order')&&get('line-order').textContent==='Fondear')get('line-order').click()
          return
        }
        // With both ends wanted, the button speaks once the first is set.
        const aft=run==='dos'&&on('aft')===true&&get('aft').textContent==='Ancla de popa'
        if(aft){gas(0);get('aft').click();return}
        const words=run==='dos'&&!get('aft').closest('[hidden]')&&!/clava antes|largando/i.test(get('aft').textContent)?get('aft').textContent.replace('De popa: ',''):hint
        if(/^larga (cadena |cabo )?hasta/i.test(words))get('veer').click()
        else gas(/^da atr.s/i.test(words)?-45:/^da avante/i.test(words)?45:/punto muerto/i.test(words)?0:+get('gas').value)
      },900)
    }),[run,goal,limit])
    const title=run==='popa'?'^Fondeado por popa':run==='dos'?'^Fondeado por proa y popa \\| No borneas':'^Fondeado · '
    const laid=await obey(title)
    console.log(boat,run,laid.backend,laid.met,JSON.stringify(laid.seen))
    if(shots)await page.screenshot({path:`${shots}/ancla-${boat}-${run}${gpu?'-webgpu':''}.png`})
    assert.ok(laid.met,laid.seen.at(-1))
    const up=await obey('^Suelta')
    console.log(boat,run,'levada',up.met,JSON.stringify(up.seen))
    assert.ok(up.met)
    assert.deepEqual(errors,[],run)
    await context.close()
  }
  console.log('Fondeo · '+boat+' · '+runs.join(', ')+(gpu?' · WebGPU':' · WebGL 2')+' OK')
}finally{await browser.close()}
