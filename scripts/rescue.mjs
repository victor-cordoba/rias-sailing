// Built game, real pointer input and unmodified 60 Hz clock.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',line=>{if(line.type()==='error')errors.push(line.text())})
page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
const ui=id=>page.locator('#'+id)
const shot=id=>page.screenshot({path:'mar-rescate-'+id+'.png'})
const wait=stage=>page.waitForFunction(stage=>{
  const el=document.getElementById('rescue-action')
  return el?.dataset.stage===stage&&!el.hidden&&!el.disabled
},stage)
try{
  await page.goto('http://127.0.0.1:4173/?modo=vuelco')
  await ui('splash').waitFor({state:'hidden'})
  assert.equal(await ui('boat').inputValue(),'ilca')
  await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('escora'))
  await shot('aviso')
  await wait('swim')
  await ui('pause').tap()
  assert.equal(await ui('rescue-action').isDisabled(),true)
  await shot('vuelco')
  await ui('pause').tap()
  const cdp=await page.context().newCDPSession(page)
  for(const [stage,next] of [['swim','right'],['right','board'],['board','']]){
    await wait(stage)
    const r=await ui('rescue-action').boundingBox()
    assert.ok(r.width>=44&&r.height>=44)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
      touchPoints:[{id:1,x:r.x+r.width/2,y:r.y+r.height/2}]})
    await page.waitForFunction(()=>!document.querySelector('#rescue-action').textContent.includes('· 0 %'))
    await shot(stage)
    if(next)await wait(next)
    else await ui('rescue').waitFor({state:'hidden'})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    console.log('ILCA',stage,'OK')
  }
  assert.equal(await ui('sheet').inputValue(),'88')
  assert.equal(await ui('board').inputValue(),'100')
  assert.equal(await ui('wind').inputValue(),'19')
  await ui('pause').tap()
  await shot('abordo')
  assert.deepEqual(errors,[])
  console.log('ILCA · aviso, vuelco, natación, orza, adrizado y reembarque OK')
}catch(e){
  console.log(errors)
  await shot('fallo')
  throw e
}finally{await browser.close()}
