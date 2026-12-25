// Sonido del juego para el tráiler: recorre el montaje y pide a SeascapeAudio (el código que suena al jugar)
// el mar y el viento de cada toma; en las de tormenta, lluvia y trueno. Sin altavoces, con OfflineAudioContext.
//   node sonido4.mjs montaje4.json salida.wav
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(process.cwd()+'/')('playwright-core')
const m=JSON.parse(await readFile(process.argv[2],'utf8')),FPS=30
// nudos de barco, nudos de viento, reloj de tormenta (el del rayo, adelantado 1,2 s para que el trueno caiga dentro de la toma), rumbo de la cámara, motor
const P={'tormenta-rayo':{v:7,w:21,storm:40.7+1.2,az:208},'gabi-tormenta':{v:7,w:20,storm:153+1.2,az:350},'farina-playa':{v:9,w:8,engine:1},
 'cat-virada':{v:10,w:13},'regata':{v:6.5,w:15},'infiesta-cara':{v:11,w:19},'gaspar-pirata':{v:9,w:13},'detalle-proa':{v:7.5,w:17},'amanecer-infiesta':{v:4,w:9},'rande-noche':{v:5,w:10},'noche-vigo':{v:5,w:10}}
P.apertura={v:3,w:7}
// PRE: el sonido arranca 1,6 s antes que la imagen, para que la primera gaviota del juego (a los 2,3 s) caiga a los 0,7 s.
const PRE=1.6,cuts=m.tomas.map(([name,a,n])=>({a:a/FPS+PRE,z:(a+n)/FPS+PRE,...(P[name]||{v:6,w:12})}))
const seconds=cuts.at(-1).z
const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'})
const page=await browser.newPage()
page.setDefaultTimeout(0)
page.on('pageerror',e=>console.log('error',e.message))
await page.route('**/sonido',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
await page.goto('http://127.0.0.1:5191/sonido')
const wav=await page.evaluate(async([cuts,seconds,SEMILLA,GAVIOTAS])=>{
  // Azar con semilla (el ruido del mar sale de Math.random): se elige una semilla que dé gaviota doble al empezar.
  let q=SEMILLA>>>0;Math.random=()=>{q=q+0x6D2B79F5|0;let t=Math.imul(q^q>>>15,1|q);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  const [{SeascapeAudio},{gusting}]=await Promise.all([import('/src/seascape-audio.ts'),import('/src/storm.ts')])
  const rate=44100,ctx=new OfflineAudioContext(2,Math.ceil(rate*seconds),rate)
  const out=ctx.createGain();out.gain.value=.6;out.connect(ctx.destination)
  // Las gaviotas del juego suenan muy por debajo del mar; para el tráiler se suben (GAVIOTAS veces) en su salida, que es la única panorámica del sonido.
  // Solo la de la gaviota: la que se crea justo después de un oscilador y su ganancia.
  let n=0,osc=-9
  const pan=ctx.createStereoPanner.bind(ctx),mk=ctx.createOscillator.bind(ctx),gn=ctx.createGain.bind(ctx)
  ctx.createOscillator=()=>{osc=n++;return mk()}
  ctx.createGain=()=>{n++;return gn()}
  ctx.createStereoPanner=()=>{const p=pan();if(n++-osc!==2)return p;const g=gn(),c=p.connect.bind(p);g.gain.value=GAVIOTAS;c(g);p.connect=to=>g.connect(to);return p}
  const audio=new SeascapeAudio({running:true,level:.6,graph:{ctx,out}})
  const tick=at=>{
    const c=cuts.find(c=>at<c.z)||cuts.at(-1),storm=c.storm!==undefined,time=storm?c.storm+at-c.a:300+at
    audio.update(false,c.v,storm?gusting(c.w,time):c.w,time,undefined,false,false,c.engine,storm,c.az||0)
  }
  tick(0)
  for(let at=.1;at<seconds-.05;at+=.1)ctx.suspend(at).then(()=>{tick(at);ctx.resume()})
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
},[cuts,seconds,+(process.env.SEMILLA||1),+(process.env.GAVIOTAS||7)])
await writeFile(process.argv[3],Buffer.from(wav.data,'base64'))
console.log(process.argv[3],seconds.toFixed(2),'s, pico',wav.peak.toFixed(2))
await browser.close()
