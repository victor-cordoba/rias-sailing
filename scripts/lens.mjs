// Binoculars on a phone: pinch, the two keys and one finger to look around.
// node scripts/lens.mjs with Vite on 5173.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const p=await ctx.newPage()
p.setDefaultTimeout(240000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,300)))
await p.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?barco=j80')
await p.waitForFunction(()=>document.querySelector('#perf')?.textContent.match(/[1-9]\d* teselas/))
const cdp=await ctx.newCDPSession(p)
const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
const label=()=>p.evaluate(()=>document.getElementById('bearing').textContent)
const power=async()=>parseFloat((await label()).replace(',','.'))
async function pinch(from,to){
  const y=330
  await touch('touchStart',[[195-from/2,y]])
  await touch('touchStart',[[195-from/2,y],[195+from/2,y]])
  for(let i=1;i<=8;i++){const d=from+(to-from)*i/8;await touch('touchMove',[[195-d/2,y],[195+d/2,y]])}
  await touch('touchEnd',[])
  await p.waitForTimeout(1500)
}
// Outside the binoculars two fingers change nothing.
await pinch(80,240)
await p.locator('#glass').tap()
await p.waitForFunction(()=>document.getElementById('bearing').textContent.includes('Demora'))
assert.equal(await power(),3)
const before=await label()
await pinch(80,240)
const wide=await power()
assert.ok(wide>8.5&&wide<=9.1,'Separar los dedos amplía: '+wide)
// A pinch must not swing the view: same bearing as before.
assert.equal((await label()).split('·')[1],before.split('·')[1])
await pinch(300,60)
assert.equal(await power(),2)
await p.locator('#zoom-in').tap()
await p.waitForTimeout(800)
assert.equal(await power(),3)
// One finger still looks around.
await touch('touchStart',[[120,330]])
for(let i=1;i<=6;i++)await touch('touchMove',[[120+20*i,330]])
await touch('touchEnd',[])
await p.waitForTimeout(1500)
assert.notEqual((await label()).split('·')[1],before.split('·')[1])
await p.locator('#glass').tap()
await p.locator('#glass').tap()
await p.waitForFunction(()=>document.getElementById('bearing').textContent.includes('Demora'))
assert.equal(await power(),3)
assert.deepEqual(errors,[])
console.log('pellizco bien',await label())
await b.close()
