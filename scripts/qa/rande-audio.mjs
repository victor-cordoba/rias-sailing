// node scripts/qa/rande-audio.mjs carpeta [camara.json] [fps]
// Una entrada por fotograma con {x,y,z,sight,time,speed,wind,waterLevel?,engine?,stormy?}.
// Metros del mundo, grados de brújula, segundos de juego y nudos.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {localServer} from './rande-video-server.mjs'
import {rande} from '../../src/navigation.ts'

const [dir,file,fpsArg='24']=process.argv.slice(2),fps=+fpsArg,rate=48000
assert.ok(dir&&fps>=1&&fps<=120,'Indica la carpeta y, si hay vídeo, la toma y su frecuencia')
const sight=rande.bearing-90,a=sight*Math.PI/180
const frames=file?JSON.parse(await readFile(file,'utf8')):Array.from({length:Math.round(fps*20)},(_,i)=>{
  const time=17.2+i/fps,speed=6.5,d=(time-27.2)*speed*1852/3600
  return {time,sight,speed,wind:12,x:rande.x+d*Math.sin(a),y:2.05,z:rande.z-d*Math.cos(a)}
})
assert.ok(frames.length&&frames.every(f=>[f.x,f.y,f.z,f.sight,f.time,f.speed,f.wind].every(Number.isFinite)),
  'Faltan datos de la cámara o del barco')
await mkdir(dir,{recursive:true})
const server=await localServer('audio')
let browser
try{
  // Puede medirse un intervalo de escucha mientras el render sigue en curso.
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-software-rasterizer']})
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/sonido-rande*',route=>route.fulfill({contentType:'text/html',
    body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
  const url=server.url+'sonido-rande?mapa='
  for(const map of ['creus','eivissa']){
    await page.goto(url+map)
    const enabled=await page.evaluate(async()=>{
      const {randeField}=await import('/src/rande-audio.ts'),{rande}=await import('/src/navigation.ts')
      return !!randeField(27,95,rande)
    })
    assert.equal(enabled,false,map)
  }
  await page.goto(url+'rias')
  // Abrir la salida real con un gesto del navegador y sin la campanilla de prueba.
  const opened=await page.evaluate(async()=>{
    const {GameSound}=await import('/src/audio-output.ts'),{SeascapeAudio}=await import('/src/seascape-audio.ts')
    const {rande}=await import('/src/navigation.ts')
    const output=new GameSound(),audio=new SeascapeAudio(output)
    const step=paused=>audio.update(paused,6.5,12,27,undefined,false,false,undefined,false,rande.bearing-90,rande)
    step(false)
    const button=document.createElement('button')
    button.id='audio'
    button.textContent='Activar sonido'
    button.onclick=async()=>{if(await output.enable(false))step(false)}
    document.body.appendChild(button)
    window.listen={step,output}
    return !!output.graph
  })
  assert.equal(opened,false,'Se ha abierto el audio antes del gesto')
  await page.locator('#audio').click()
  await page.waitForFunction(()=>window.listen.output.peak()>.01,undefined,{timeout:5000})
  await page.evaluate(()=>window.listen.step(true))
  await page.waitForFunction(()=>window.listen.output.peak()===0,undefined,{timeout:5000})
  await page.evaluate(async()=>{
    window.listen.output.disable()
    await window.listen.output.graph.ctx.close()
  })
  const checks=await page.evaluate(async({rate,sight})=>{
    const {randeAudio,randeField}=await import('/src/rande-audio.ts')
    const {rande}=await import('/src/navigation.ts'),{SeascapeAudio}=await import('/src/seascape-audio.ts')
    const eye={...rande,y:2.05}
    // Tres escuchas idénticas salvo el giro de cabeza o un impulso en cubierta.
    async function probe(direction,pulse=false,listener=eye){
      const ctx=new OfflineAudioContext(2,rate,rate),hull=ctx.createGain()
      const bridge=randeAudio(ctx,hull,ctx.destination)
      bridge.update(24,direction,listener)
      if(pulse){
        const impulse=ctx.createBufferSource()
        impulse.buffer=ctx.createBuffer(1,128,rate)
        impulse.buffer.getChannelData(0)[0]=.8
        impulse.connect(hull)
        impulse.start(.125)
      }
      const exit=ctx.suspend(.75).then(()=>bridge.update(25,direction,{x:0,z:0})).finally(()=>ctx.resume())
      const s=await ctx.startRendering()
      await exit
      return [s.getChannelData(0),s.getChannelData(1)]
    }
    const [left,right]=await probe(sight),[backL,backR]=await probe(sight+180)
    const [pulse]=await probe(sight,true)
    let reverseError=0,direction=0
    for(let i=0;i<rate;i++){
      reverseError=Math.max(reverseError,Math.abs(left[i]-backR[i]),Math.abs(right[i]-backL[i]))
      direction+=left[i]**2-right[i]**2
    }
    const arrival=(after,signal=pulse,control=left)=>signal.findIndex((v,i)=>i>after*rate&&Math.abs(v-control[i])>.00005)/rate-.125
    // A 35 m del eje el intradós queda a un lado de la rueda. Medir el
    // sonido que ha recorrido el grafo, restando el tráfico sin impulso.
    const angle=rande.bearing*Math.PI/180
    const edge={x:rande.x+35*Math.cos(angle),z:rande.z+35*Math.sin(angle),y:2.7}
    const [quiet]=await probe(sight,false,edge),[hit]=await probe(sight,true,edge)
    const field=randeField(24,sight,edge)
    const wing={delay:field.delay,water:field.water,first:arrival(.125,hit,quiet),second:arrival(.55,hit,quiet)}
    // Se activa por primera vez y se reanuda tras pausa, volumen cero y apagado.
    const ctx=new OfflineAudioContext(2,2*rate,rate),output={running:false,level:.6,graph:{ctx,out:ctx.destination}}
    const audio=new SeascapeAudio(output)
    const tick=i=>{
      output.level=i===4?0:.6
      output.running=i!==0&&i!==6
      audio.update(i===2,6.5,12,27+i/4,undefined,false,false,undefined,false,sight,eye)
    }
    tick(0)
    const steps=[1,2,3,4,5,6,7].map(i=>ctx.suspend(i/4).then(()=>tick(i)).finally(()=>ctx.resume()))
    const s=await ctx.startRendering()
    await Promise.all(steps)
    const peaks=Array(8).fill(0)
    for(const channel of [s.getChannelData(0),s.getChannelData(1)]){
      for(let i=0;i<channel.length;i++){
        if(i%(rate/4)<512||i%(rate/4)>rate/4-512)continue
        const k=Math.floor(i*4/rate)
        peaks[k]=Math.max(peaks[k],Math.abs(channel[i]))
      }
    }
    const {delay,water}=randeField(24,sight,eye)
    const far=[left,right,pulse].every(channel=>channel.subarray(.8*rate).every(v=>v===0))
    return {reverseError,direction:direction/rate,delay,water,far,wing,
      first:arrival(.125),second:arrival(.55),peaks}
  },{rate,sight})
  assert.ok(checks.reverseError<.00003&&checks.direction>0,JSON.stringify(checks))
  assert.ok(checks.far,'Se sigue oyendo el tráfico lejos del puente')
  for(const p of [checks,checks.wing]){
    assert.ok(Math.abs(p.first-p.delay)<.001&&Math.abs(p.second-p.delay-p.water)<.001,JSON.stringify(p))
  }
  assert.deepEqual(checks.peaks.map(v=>v>0),[false,true,false,true,false,true,false,true])

  // Misma semilla para los sonidos ambientales en ambas tomas. Solo cambia
  // que la segunda proporciona el punto de escucha al mezclador del juego.
  const report={chromium:browser.version(),rate,fps,frames:frames.length,checks,levels:{}}
  let baseline
  for(const pass of ['antes','paso']){
    const {data,peak,rms}=await page.evaluate(async({frames,fps,rate,pass})=>{
      const {SeascapeAudio}=await import('/src/seascape-audio.ts')
      const length=Math.round(rate*frames.length/fps),ctx=new OfflineAudioContext(2,length,rate)
      const out=ctx.createGain(),random=Math.random
      out.gain.value=.6
      out.connect(ctx.destination)
      let seed=1234
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      try{
        const audio=new SeascapeAudio({running:true,level:.6,graph:{ctx,out}})
        const tick=f=>audio.update(false,f.speed,f.wind,f.time,undefined,false,false,
          f.engine,f.stormy,f.sight,pass==='paso'?f:undefined,f.wave)
        tick(frames[0])
        const steps=frames.slice(1).map((f,i)=>ctx.suspend((i+1)/fps).then(()=>tick(f)).finally(()=>ctx.resume()))
        const s=await ctx.startRendering()
        await Promise.all(steps)
        const left=s.getChannelData(0),right=s.getChannelData(1)
        let peak=0,squares=0,raw=''
        const pcm=new Uint8Array(length*4),samples=new DataView(pcm.buffer)
        for(let i=0;i<length;i++){
          peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
          squares+=left[i]**2+right[i]**2
          samples.setInt16(4*i,Math.round(32767*left[i]),true)
          samples.setInt16(4*i+2,Math.round(32767*right[i]),true)
        }
        for(let i=0;i<pcm.length;i+=32768)raw+=String.fromCharCode(...pcm.subarray(i,i+32768))
        return {data:btoa(raw),peak,rms:Math.sqrt(squares/(length*2))}
      }finally{Math.random=random}
    },{frames,fps,rate,pass})
    assert.ok(peak<1&&rms>0,pass+' · pico '+peak+' · RMS '+rms)
    report.levels[pass]={peak,rms}
    const pcm=Buffer.from(data,'base64'),header=Buffer.alloc(44)
    if(!file&&pass==='antes')baseline=pcm
    if(!file&&pass==='paso'){
      // Restar la mezcla de control aísla el tráfico y el eco. Ventanas de
      // un segundo antes y después del cruce de los dos camiones.
      report.leftMinusRightDb=[7,12].map(second=>{
        let l=0,r=0
        for(let i=second*rate*4;i<(second+1)*rate*4;i+=4){
          l+=(pcm.readInt16LE(i)-baseline.readInt16LE(i))**2
          r+=(pcm.readInt16LE(i+2)-baseline.readInt16LE(i+2))**2
        }
        return 10*Math.log10(l/r)
      })
      const [early,late]=report.leftMinusRightDb
      assert.ok(early>3&&late< -3,'No se distingue el paso de izquierda a derecha')
    }
    header.write('RIFF');header.writeUInt32LE(36+pcm.length,4);header.write('WAVEfmt ',8)
    header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
    header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28)
    header.writeUInt16LE(4,32);header.writeUInt16LE(16,34)
    header.write('data',36);header.writeUInt32LE(pcm.length,40)
    await writeFile(join(dir,'rande-'+pass+'.wav'),Buffer.concat([header,pcm]))
  }
  assert.deepEqual(errors,[])
  await writeFile(join(dir,'rande-audio.json'),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}finally{
  await browser?.close()
  await server.close()
}
