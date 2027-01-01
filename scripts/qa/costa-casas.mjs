// npm run build && node scripts/qa/costa-casas.mjs /tmp/lonja
// La ruta de juego queda en pausa con los prismáticos abiertos. Cortar
// solo la primera petición a Cangas, no sustituir el binario ni el dibujo.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {inspectFrame} from './rande-imagen.mjs'

const [out]=process.argv.slice(2)
assert.ok(out,'Indica la carpeta de salida')
const version=JSON.parse(await readFile('dist/version.json','utf8'))
const source=await readFile('dist/geodata/casas-4-3.bin')
const before=process.env.ANTES==='1'
const hill=bytes=>execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i','pipe:0',
  '-vf','crop=384:90:192:120','-pix_fmt','rgb24','-f','rawvideo','-'],{input:bytes})
let control
await mkdir(out,{recursive:true})
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0},build:{outDir:resolve('dist')}})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-webgpu']})
  for(const name of ['normal','corte']){
    const page=await browser.newPage({viewport:{width:840,height:480},hasTouch:true,deviceScaleFactor:1})
    page.setDefaultTimeout(240000)
    const errors=[],notices=[],times=[],replies=[],attempts={}
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      const t=m.text()
      if(t.includes('Sin edificios'))notices.push(t)
      else if((m.type()==='error'||/validation error|invalid shader|GL_INVALID/i.test(t))&&
        !(name==='corte'&&t.includes('503')))errors.push(t.slice(0,220))
    })
    await page.route('**/geodata/casas-*.bin*',async route=>{
      const path=new URL(route.request().url()).pathname
      attempts[path]=(attempts[path]??0)+1
      if(!path.endsWith('/casas-4-3.bin'))return route.continue()
      times.push(Date.now())
      if(name==='corte'&&times.length===1){
        replies.push(503)
        return route.fulfill({status:503,body:'Interrupción de prueba'})
      }
      const response=await route.fetch()
      replies.push(response.status())
      if(!(await response.body()).equals(source))errors.push('El archivo difiere del paquete')
      return route.fulfill({response})
    })
    try{
      await page.addInitScript(()=>localStorage.setItem('ria-calidad','1'))
      await page.goto(server.resolvedUrls.local[0]+'?vista=lonja&mapa=rias&motor=webgl',{waitUntil:'commit'})
      await page.waitForFunction(()=>document.querySelector('#pause')?.textContent==='Seguir'&&
        document.querySelector('#bearing')?.dataset.target==='6'&&
        document.querySelector('#perf')?.dataset.maps?.includes('4-3.webp'))
      await page.waitForLoadState('networkidle')
      const watch=()=>page.evaluate(()=>({clock:document.querySelector('#clock')?.textContent,
        paused:document.querySelector('#pause')?.textContent,target:document.querySelector('#bearing')?.dataset.target}))
      const first=await watch()
      // Ni un gesto, ni un cambio de pausa, ni un cambio de tamaño.
      await page.evaluate(async()=>{
        const start=performance.now()
        for(let i=0;i<160||performance.now()-start<3500;i++)await new Promise(done=>requestAnimationFrame(done))
      })
      await page.waitForLoadState('networkidle')
      const last=await watch()
      const bytes=await page.screenshot({path:join(out,name+'.jpg'),quality:94})
      const frame=await inspectFrame(page,bytes)
      const rows=hill(bytes)
      assert.equal(rows.length,384*90*3)
      control??=rows
      const gap=rows.reduce((s,v,i)=>s+Math.abs(v-control[i]),0)/rows.length
      const report={version,name,first,last,frame,gap,replies,elapsed:times.map(t=>t-times[0]),attempts,notices,errors}
      await writeFile(join(out,name+'.json'),JSON.stringify(report,null,2)+'\n')
      console.log(version.build,name,first,replies,report.elapsed,frame,'avisos',notices,'errores',errors)
      assert.deepEqual(last,first)
      if(name==='corte'){
        console.log('Diferencia media por canal en la ladera',gap)
        assert.ok(before?gap>8:gap<2,'El perfil de la lonja no corresponde al resultado esperado')
      }
      assert.deepEqual(errors,[])
      assert.ok(frame.colours>40&&frame.contrast>8)
      assert.deepEqual(replies,name==='normal'?[200]:before?[503]:[503,200])
      for(const [path,n] of Object.entries(attempts))if(!path.endsWith('/casas-4-3.bin'))assert.equal(n,1,path)
      if(name==='normal'||!before)assert.deepEqual(notices,[])
    }finally{await page.close()}
  }
}finally{
  await browser?.close()
  await server.close()
}
