// The «literal student» of tests/berth.test.mjs, in the browser: reads only
// the instruction on screen and moves wheel, lever and the line button, with
// the real pontoons and moored boats around. Needs the game on a local port.
//   node scripts/berth-ports.mjs [vigo:stern baiona:port ...]
// WEBGPU=1 uses Chromium's Dawn backend; SHOTS=dir keeps a picture of each stage.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const gpu=process.env.WEBGPU==='1',port=process.env.RIA_PORT||5173,shots=process.env.SHOTS
const berths=process.argv.slice(2)
if(!berths.length)berths.push('vigo:port','vigo:stern','baiona:port','baiona:starboard','baiona:stern')
if(shots)await mkdir(shots,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
  args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
    ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const [width,height]=(process.env.SIZE||'852x393').split('x').map(Number)
try{
  for(const berth of berths){
    const page=await browser.newPage({viewport:{width,height}})
    page.setDefaultTimeout(180000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/validation error|invalid shader/i.test(m.text()))errors.push(m.text().slice(0,300))})
    await page.goto(`http://127.0.0.1:${port}/?modo=atraque&amarre=${berth}&plazo=${process.env.PLAZO||500}`)
    await page.waitForFunction(()=>document.querySelector('#splash').hidden)
    await page.waitForFunction(()=>/^1 · /.test(document.querySelector('#goal').textContent))
    // One reading every 0.7 s, as in the Node test.
    const end=await page.evaluate(()=>new Promise(done=>{
      const get=id=>document.getElementById(id),set=(id,value)=>{
        const el=get(id)
        if(+el.value===value)return
        el.value=String(value)
        el.dispatchEvent(new Event('input',{bubbles:true}))
      }
      const seen=[],began=performance.now()
      let stage=''
      const timer=setInterval(()=>{
        const text=get('result').textContent,goal=get('goal').textContent
        if(goal.slice(0,1)!==stage){stage=goal.slice(0,1);seen.push(goal+' | '+text)}
        const finished=/completos/.test(goal),late=performance.now()-began>(+new URLSearchParams(location.search).get('plazo')||900)*1000
        if(finished||late||/Colisión|Encallado/.test(goal)){
          clearInterval(timer)
          set('gas',0)
          return done({finished,goal,text,seen,damage:get('damage')?.textContent??''})
        }
        const wheel=(/toda la rueda/.test(text)?2:1)*(/: (rueda a )?estribor|[Rr]ueda a estribor/.test(text)?-.5:/[Rr]ueda a babor|: babor/.test(text)?.5:0)
        const lever=/Atrás muy despacio/.test(text)?-.16:/Atrás despacio/.test(text)?-.3:/Atrás un toque/.test(text)?-.14:/Avante un toque/.test(text)?.25
          :/Avante para volver|Avante sin miedo/.test(text)?.4:/Da atrás/.test(text)?-.35:/Reduce|paralelo/.test(text)?.05:/muy despacio|toque avante/.test(text)?.12
          :/Punto muerto|Pulsa|Para salir|Motor en/.test(text)?0:/Avante despacio|la popa se abre/.test(text)?.25
          :/separ/.test(text)?-.45:/^1 · /.test(goal)?.18:0
        // The wheel turns the bow its own way; the lever has a notch of 12 %.
        set('tiller',Math.round(-wheel*100))
        set('gas',Math.round(lever?Math.sign(lever)*(12+88*Math.abs(lever)):0))
        if(/Pulsa Dar|ulsa Largar/.test(text))get('line-order').click()
      },700)
    }))
    if(shots)await page.screenshot({path:`${shots}/${berth.replace(':','-')}.png`})
    console.log(berth,end.finished?'OK':'FALLO',JSON.stringify(end.seen),end.text)
    assert.ok(end.finished,berth+' · '+end.goal+' · '+end.text)
    assert.match(end.text,/limpio/,berth)
    assert.deepEqual(errors,[],berth)
    await page.close()
  }
  console.log('Atraque en puerto · '+berths.join(', ')+' OK')
}finally{await browser.close()}
