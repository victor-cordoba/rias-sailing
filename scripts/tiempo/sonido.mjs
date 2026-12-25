// Sonido del juego bajo la tormenta, calculado sin altavoces, para acompañar
// a los fotogramas de video.mjs: mar, lluvia, viento en la jarcia y truenos
// con su retardo. Usa el mismo código que suena al jugar.
//
//   npx vite --host 127.0.0.1 --port 5191 --strictPort      (en otra terminal)
//   node scripts/tiempo/sonido.mjs /tmp/tormenta.wav 38 18 20 196
//
// Argumentos: archivo WAV, segundo del reloj en que empieza, duración, viento
// elegido en nudos y rumbo hacia el que mira la cámara al empezar.
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const [file='/tmp/tormenta.wav',clock=38,seconds=18,wind=20,az=196]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium'})
const page=await browser.newPage()
page.on('pageerror',e=>console.log('error',e.message))
await page.route('**/sonido',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5191)+'/sonido')
const wav=await page.evaluate(async([clock,seconds,wind,az])=>{
  const [{SeascapeAudio},{gusting}]=await Promise.all([import('/src/seascape-audio.ts'),import('/src/storm.ts')])
  const rate=44100,ctx=new OfflineAudioContext(2,rate*seconds,rate)
  // The game's output bus at its default volume.
  const out=ctx.createGain()
  out.gain.value=.6
  out.connect(ctx.destination)
  const audio=new SeascapeAudio({running:true,level:.6,graph:{ctx,out}})
  const tick=at=>{
    const time=clock+at
    // The camera of video.mjs turns 1.2 degrees per second.
    audio.update(false,6.5,gusting(wind,time),time,undefined,false,false,undefined,true,az+at*1.2)
  }
  tick(0)
  for(let at=.1;at<seconds;at+=.1)ctx.suspend(at).then(()=>{tick(at);ctx.resume()})
  const sound=await ctx.startRendering()
  const left=sound.getChannelData(0),right=sound.getChannelData(1)
  let peak=0
  const bytes=new Uint8Array(44+left.length*4),view=new DataView(bytes.buffer)
  const text=(at,s)=>[...s].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)))
  text(0,'RIFF');view.setUint32(4,36+left.length*4,true);text(8,'WAVEfmt ')
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true)
  view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true)
  text(36,'data');view.setUint32(40,left.length*4,true)
  for(let i=0;i<left.length;i++)for(const [k,channel] of [[0,left],[1,right]]){
    peak=Math.max(peak,Math.abs(channel[i]))
    view.setInt16(44+i*4+k*2,Math.max(-1,Math.min(1,channel[i]))*32767,true)
  }
  let binary=''
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return {data:btoa(binary),peak}
},[+clock,+seconds,+wind,+az])
await writeFile(file,Buffer.from(wav.data,'base64'))
console.log(file,'pico',wav.peak.toFixed(2))
await browser.close()
