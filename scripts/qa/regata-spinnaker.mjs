// A whole race in the real game, sailed by a pupil who only reads the
// screen: steers by the turn in the hint, hoists the spinnaker when told and
// takes it down past the line. Needs `npm run dev` on 5173.
//   node scripts/qa/regata-spinnaker.mjs out-dir
// WEBGPU=1 switches to Chromium's Dawn backend. SIZE=640x360 by default.
// By software it runs slower than the clock: allow some fifteen minutes.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',out=process.argv[2]||'/tmp/regata-spinnaker'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const [width,height]=(process.env.SIZE||'640x360').split('x').map(Number)
const page=await browser.newPage({viewport:{width,height}})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/?modo=regata'+(gpu?'':'&motor=webgl'))
await page.waitForFunction(()=>document.getElementById('goal').textContent.startsWith('Salida en'))
await page.evaluate(()=>{
  const assist=document.getElementById('assist')
  if(assist.value!=='auto'){assist.value='auto';assist.dispatchEvent(new Event('change',{bubbles:true}))}
})
const read=()=>page.evaluate(()=>{
  const text=id=>document.getElementById(id).textContent,pad=document.getElementById('kite-pad')
  return {goal:text('goal'),hint:text('result'),pad:!pad.hidden,up:pad.getAttribute('aria-pressed')==='true',order:text('kite-order'),state:text('kite-state')}
})
const steer=n=>page.evaluate(n=>{
  const tiller=document.getElementById('tiller')
  tiller.value=String(n)
  tiller.dispatchEvent(new Event('input',{bubbles:true}))
},n)
const seen=new Set(),shots=new Set(),began=Date.now()
const snap=async name=>{if(!shots.has(name)){shots.add(name);await page.screenshot({path:`${out}/${name}.jpg`,quality:88})}}
let last='',finished=0
while(Date.now()-began<(+process.env.MINUTES||30)*60000){
  const now=await read()
  assert.ok(now.pad,'El botón del spinnaker no está en la regata')
  const turn=/(\d+)° (Bab|Estr)\./.exec(now.hint)
  // The slider is the tiller: the stick to port turns the bow to starboard.
  await steer(turn?Math.max(-100,Math.min(100,Math.round((turn[2]==='Bab'?1:-1)*turn[1]/22*100))):0)
  if(now.hint.includes('Iza el spinnaker')&&!now.up){await snap('1-aviso');await page.locator('#kite-pad').click();seen.add('izado')}
  if(now.up&&now.state)seen.add(now.state)
  if(now.state==='Izando la driza')await snap('2-izando')
  if(now.state==='Portando')await snap(now.goal==='Boya B'?'3-portando-a-b':'5-portando-a-meta')
  if(now.state==='Pasa por delante de la proa')await snap('4-trasluchada')
  if(now.goal==='Regata terminada'){
    if(now.up){await snap('6-meta');await page.locator('#kite-pad').click();seen.add('arriado')}
    if(!now.up&&now.state==='Arriando')await snap('7-arriando')
    finished||=Date.now()
    if(Date.now()-finished>25000)break
  }
  const line=now.goal+' | '+now.hint+' | '+now.order+' · '+now.state
  if(line.replace(/\d+/g,'')!==last.replace(/\d+/g,'')||Date.now()%20<1)console.log(Math.round((Date.now()-began)/1000)+' s',line)
  last=line
  await page.waitForTimeout(120)
}
const end=await read()
await snap('8-final')
console.log('final',JSON.stringify(end),'visto',[...seen].join(', '))
console.log('errors',JSON.stringify(errors))
await browser.close()
assert.equal(end.goal,'Regata terminada')
for(const step of ['izado','Izando la driza','Portando','Pasa por delante de la proa','arriado'])assert.ok(seen.has(step),'Faltó: '+step)
assert.equal(end.up,false)
assert.equal(end.order,'Izar spinnaker')
assert.deepEqual(errors,[])
console.log('Regata con spinnaker · izada tras A, trasluchada en B, arriada en meta OK')
