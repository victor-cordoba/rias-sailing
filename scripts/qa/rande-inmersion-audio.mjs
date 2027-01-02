// node scripts/qa/rande-inmersion-audio.mjs [directorio de fotos] [fps]
// Prueba de laboratorio con dos señales de control. No intervienen en la película.
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {localServer} from './rande-video-server.mjs'

const [dir,fpsArg='24']=process.argv.slice(2),fps=Number(fpsArg)
const server=await localServer('inmersion-audio')
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-software-rasterizer']})
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/sonda*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto(server.url+'sonda?mapa=rias')
  for(const rate of [44100,48000]){
    const result=await page.evaluate(async rate=>{
      const {waterHearing}=await import('/src/submarina-audio.ts')
      // Grave a la izquierda, agudo a la derecha. Evita confundir
      // atenuación espectral y pérdida de la posición en estéreo.
      const ctx=new OfflineAudioContext(2,rate*4,rate),master=ctx.createGain()
      const s=ctx.createBufferSource(),signal=ctx.createBuffer(2,rate,rate)
      for(const [i,hz] of [110,6000].entries()){
        const data=signal.getChannelData(i)
        for(let j=0;j<rate;j++)data[j]=.2*Math.sin(2*Math.PI*hz*j/rate)
      }
      s.buffer=signal
      s.loop=true
      s.connect(master)
      s.start(0)
      const hearing=waterHearing(ctx,master,ctx.destination)
      hearing.update()
      const steps=[[.5,1.25],[1.5,-1],[1.9,-1],[2.1,-1],[2.4,1.25],[2.9,null],[3.3,-1]]
      const jobs=steps.map(([t,z])=>ctx.suspend(t).then(()=>z===null?hearing.clear():hearing.update(z)).finally(()=>ctx.resume()))
      const audio=await ctx.startRendering()
      await Promise.all(jobs)
      return [0,1].map(i=>{
        const sample=audio.getChannelData(i)
        function rms(t,len=.2){
          const start=Math.round(rate*t),n=Math.round(rate*len)
          let sum=0
          for(let j=start;j<start+n;j++)sum+=sample[j]**2
          return Math.sqrt(sum/n)
        }
        const air=rms(.2)
        const db=t=>20*Math.log10(rms(t)/air)
        // En 10 ms caben 60 periodos de la sonda aguda.
        const trail=Array.from({length:12},(_,j)=>rms(.50+j*.01,.01)/air)
        return {air,trail,wetDb:db(1),bypassDb:db(2.15),againDb:db(2.65),pause:rms(3),returnedDb:db(3.5)}
      })
    },rate)
    assert.deepEqual(errors,[])
    const [bass,treble]=result
    assert.ok(bass.wetDb> -5&&bass.wetDb< -1)
    assert.ok(treble.wetDb<bass.wetDb-30)
    assert.ok(treble.trail[0]>.60&&treble.trail[0]<1)
    assert.ok(treble.trail.every((a,i,t)=>i===0||a<t[i-1]))
    for(const ch of result){
      assert.equal(ch.pause,0)
      assert.ok(Math.abs(ch.bypassDb)<.001&&Math.abs(ch.returnedDb)<.001)
      assert.ok(Math.abs(ch.againDb-ch.wetDb)<.15)
    }
    console.log(browser.version(),rate,'Hz · 110 y 6000 Hz bajo agua (dB)',bass.wetDb,treble.wetDb,
      '· 10 y 120 ms',treble.trail[0],treble.trail.at(-1),'· al volver',bass.returnedDb,treble.returnedDb)
  }
}finally{
  await browser?.close()
  await server.close()
}

// Solo para la toma de un barco sin arrancada. El oído usa el centro
// óptico real respecto de la ola local, no la cota media de la marea.
if(dir){
  assert.ok(fps>0&&fps<=120)
  const files=(await readdir(dir)).filter(f=>/^agua-\d+\.json$/.test(f)).sort()
  assert.ok(files.length>1)
  const ticks=[]
  for(const [i,file] of files.entries()){
    const f=JSON.parse(await readFile(join(dir,file),'utf8'))
    const [x,y,z]=f.eye
    const {azimuth:sight,sim:time,wind,level:waterLevel,depthBelowWave}=f
    assert.equal(f.name,'agua-'+String(i).padStart(3,'0'))
    assert.ok(Math.abs(time-27-i/fps)<1e-7,file+' · reloj')
    assert.ok(Math.abs(depthBelowWave+f.shot.sobreOla)<.00001,file+' · profundidad')
    assert.deepEqual(f.hull,f.shot.barco)
    assert.deepEqual(f.errors,[])
    ticks.push({x,y,z,sight,time,speed:0,wind,waterLevel,depthBelowWave})
  }
  assert.ok(ticks[0].depthBelowWave*ticks.at(-1).depthBelowWave<0,'Falta cruzar la línea del agua')
  await writeFile(join(dir,'oido.json'),JSON.stringify(ticks))
  console.log(ticks.length,'posiciones de escucha en',join(dir,'oido.json'))
}
