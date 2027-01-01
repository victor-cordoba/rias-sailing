// Entra en la lonja con los prismáticos y entrega las casas una vez
// estabilizados los demás recursos. Comparar con la misma ruta de
// 43d7c2d0 mediante RANDE_ROOT. No se inyecta ningún cambio de estado
// en la simulación ni se sustituye la rutina de dibujo del juego.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const folder=process.argv[2]
assert.ok(folder,'Indica una carpeta de salida')
const port=+(process.env.RIA_DEV_PORT||5196)
const root=resolve(process.env.RANDE_ROOT||process.cwd())
const original=!(await readFile(resolve(root,'src/homes.ts'),'utf8')).includes('export function idleHomes(')
const server=await createServer({configFile:false,root,
  optimizeDeps:{entries:['index.html','src/scene.ts','src/sim.ts'],include:['three/webgpu','three/tsl']},
  cacheDir:'node_modules/.vite-rande-pausa-'+port,
  // Contadores de solo lectura en la copia que transforma Vite.
  // La compilación de producción no expone ni guarda estas referencias.
  plugins:[{name:'contar-celdas',enforce:'pre',transform(code,id){
    if(!id.endsWith('/src/homes.ts'))return
    const needle='return (x:number,z:number,magnified:boolean)=>{'
    const build='  function build(x:number,z:number,magnified:boolean){'
    assert.ok(code.includes(needle)&&(original||code.includes(build)),'Ha cambiado la entrada del caserío')
    if(!original)code=code.replace(build,build+'builds++')
    return code.replace(needle,`
      let calls=0,builds=0,point={x:0,z:0,magnified:false}
      globalThis.readHomesSnapshot=()=>{
        const active=cells.filter(c=>c.mesh&&c.mesh.visible)
        return {calls,builds,...point,rows:cells.length,visible:active.length,
          meshes:cells.filter(c=>c.mesh).length,triangles:active.reduce((sum,c)=>sum+c.mesh.geometry.drawRange.count/3,0)}
      }
      ${needle}
      calls++
      point={x,z,magnified}
    `)
  }}],server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await mkdir(folder,{recursive:true})
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-webgpu']})
  const page=await browser.newPage({viewport:{width:720,height:440}})
  page.setDefaultTimeout(1200000)
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{
    if(m.type()==='error'||/validation error|invalid shader|Sin edificios/i.test(m.text())){
      console.error(m.text().slice(0,240));errors.push(m.text())
    }
  })
  page.on('response',r=>{if(r.status()>=400){console.error(r.status(),r.url());errors.push(r.status()+' '+r.url())}})
  await page.addInitScript(()=>{
    localStorage.setItem('ria-calidad','1')
    const gate=new Promise(done=>window.releaseHomes=done)
    const native=window.fetch
    let asked=0,received=0,released=0
    window.fetch=async(...args)=>{
      const isTile=String(args[0]?.url??args[0]).includes('/casas-')
      if(isTile)asked++
      const result=await native(...args)
      if(isTile){
        const payload=await result.arrayBuffer()
        received++
        await gate
        released++
        return new Response(payload,{status:result.status})
      }
      return result
    }
    window.snapshot=()=>({asked,received,released,paused:document.querySelector('#pause')?.textContent,
      clock:document.querySelector('#clock')?.textContent,target:document.querySelector('#bearing')?.dataset.target,
      tiles:document.querySelector('#perf')?.dataset.maps,...globalThis.readHomesSnapshot?.()})
    window.still=async count=>{
      let quiet=0,started=0,prev=-1
      while(quiet<count&&started<600){
        await new Promise(done=>requestAnimationFrame(done))
        const read=window.snapshot()
        if(prev===read.calls)quiet++; else quiet=0
        prev=read.calls
        started++
      }
      return {...window.snapshot(),quiet,started}
    }
  })
  await page.goto(server.resolvedUrls.local[0]+'?vista=lonja&mapa=rias&motor=webgl',{waitUntil:'commit'})
  console.log(original?'Antes':'Ahora','WebGL 2')
  await page.waitForFunction(()=>globalThis.readHomesSnapshot?.().calls>0)
  await page.waitForFunction(()=>{
    const m=window.snapshot?.()
    return m?.asked&&m.received===m.asked&&m.calls&&m.paused==='Seguir'&&m.target==='6'&&m.tiles?.includes('4-3.webp')
  })
  await page.waitForLoadState('networkidle')
  const before=await page.evaluate(()=>window.still(30))
  console.log('Datos retenidos',before)
  await page.screenshot({path:folder+'/retenidos.jpg',quality:94})
  await page.evaluate(original=>{
    if(!original)document.getElementById('settings').open=true
    window.releaseHomes()
  },original)
  await page.waitForFunction(()=>window.snapshot().rows>0)
  // Se aísla cada condición de bloqueo del trabajo en pausa.
  const menus=original?{}:await page.evaluate(async()=>{
    const settings=document.getElementById('settings')
    const chart=document.getElementById('chart-panel')
    const school=document.getElementById('school')
    const dialog=document.getElementById('tours-screen')
    const checks={}
    checks.settings=await window.still(12)
    chart.hidden=false;settings.open=false
    checks.chart=await window.still(12)
    school.hidden=false;chart.hidden=true
    checks.school=await window.still(12)
    dialog.showModal();school.hidden=true
    checks.dialog=await window.still(12)
    dialog.close()
    return checks
  })
  console.log('Paneles',Object.entries(menus).map(([k,v])=>[k,v.calls,v.builds,v.meshes]))
  const quiet=original?144:240
  const after=await page.evaluate(n=>window.still(n),quiet)
  console.log('Tras liberar las casas',after)
  await page.screenshot({path:folder+'/en-pausa.jpg',quality:94})
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
  const moved=await page.evaluate(()=>window.still(12))
  console.log('Tras pedir dibujo',moved)
  await page.screenshot({path:folder+'/forzado.jpg',quality:94})
  const active=original?null:await page.evaluate(async()=>{
    const pulse=()=>new Promise(done=>requestAnimationFrame(done))
    const toggle=document.getElementById('pause')
    const start=window.snapshot()
    toggle.click()
    for(let i=0;i<15&&window.snapshot().calls<start.calls+3;i++)await pulse()
    const end=window.snapshot()
    toggle.click()
    return {start,end}
  })
  if(active)console.log('En marcha',active.end.calls-active.start.calls,active.end.builds-active.start.builds)
  await writeFile(folder+'/datos.json',JSON.stringify({before,menus,after,moved,active,errors},null,2)+'\n')
  assert.deepEqual(errors,[])
  assert.equal(after.quiet,quiet)
  assert.equal(after.asked,after.released)
  const state=m=>[m.x,m.z,m.target,m.paused,m.clock,m.magnified]
  assert.deepEqual(state(before),state(after))
  if(original){
    assert.equal(after.meshes,0)
    assert.equal(moved.meshes,1)
  }else{
    assert.equal(after.calls-before.calls,2)
    assert.equal(after.meshes,moved.meshes)
    assert.ok(after.visible>0)
    for(const m of Object.values(menus))assert.equal(m.meshes,0)
    assert.equal(active.end.paused,'Pausa')
    assert.ok(active.end.calls-active.start.calls>=3)
    assert.equal(active.end.calls-active.start.calls,active.end.builds-active.start.builds)
  }
}finally{await browser?.close();await server.close()}
