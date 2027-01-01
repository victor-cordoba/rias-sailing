// Desde la raíz del proyecto, Node 24 y CHROME_PATH apuntando a Chromium.
// node scripts/qa/rande-audio-ab.mjs carpeta-de-salida
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire,stripTypeScriptTypes} from 'node:module'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const out=resolve(process.argv[2]||'rande-ab'),fps=60,hz=48000,begin=38.5,seconds=4,wait=.4
const read=name=>readFileSync(resolve('src',name),'utf8')
const mod=name=>import(pathToFileURL(resolve('src',name+'.ts')).href)
const [{coastField},{randeStart,randeGaze,passageWind},{defaults,step,rad},{landWind,openWater,settle,felt},
  {thermal,waft,joined,still},{manualTide},{takeSea},{heelLift},{helmMount,steadyEye},
  {roadTraffic},{viewBearing},{randeField}]=await Promise.all(['height-field','bajo-rande','sim','lee',
  'thermal','tide','seaway','displacement','cameras','rande-traffic','wind-dial','rande-audio'].map(mod))

// La mirada de la rueda sigue la misma mar y el mismo abrigo en ambas tomas.
const {height}=await coastField(read('vigo.b64'),['harbours','cies','alcabre','toralla','baiona','cabos'].map(n=>read(n+'.b64')).join('\n'))
const tide=manualTide(height),boat=randeStart(tide.level),trim={...defaults(),...passageWind}
const ride={},gaze=steadyEye(),frames=[]
const {sin,cos}=Math
const mul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c]
const pose=(y,x,z)=>mul(mul([0,sin(y/2),0,cos(y/2)],[sin(x/2),0,0,cos(x/2)]),[0,0,sin(z/2),cos(z/2)])
const place=([x,y,z,w],p)=>mul(mul([x,y,z,w],[...p,0]),[-x,-y,-z,w])
let elapsed=0,lee=openWater(),warm=still()
for(let i=0;i<44*fps;i++){
  if(i){
    elapsed+=1/fps
    if(elapsed>=.25){
      const {wind,from}=passageWind
      warm=waft(warm,thermal(height,boat.x,boat.z,'sunset',wind,235),elapsed)
      const air=joined(wind,from,warm)
      lee=settle(lee,landWind(height,boat.x,boat.z,air.from,boat.time),elapsed)
      Object.assign(trim,felt(air.wind,air.from,lee))
      elapsed=0
    }
    step(boat,trim,1/fps,tide.level)
  }
  tide.setWind(boat.chopFrom)
  const sea=takeSea(ride,boat,(x,z)=>tide.surface(x,z,boat.time,boat.chop))
  const calm=gaze(sea,boat.time,boat.chop),mount=helmMount(boat.boat,boat.boom),look=randeGaze(boat)
  const yaw=sea.yaw-boat.heading*rad,pitch=sea.pitch+boat.pitchHit,roll=sea.roll-boat.heel*rad+boat.rollHit
  const [x,y,z]=place(pose(yaw,pitch,roll),mount.eye)
  const rotation=mul(pose(yaw+calm.yaw,pitch+calm.pitch,roll+calm.roll),pose(-look.orbit,Math.min(1.45,Math.max(-1.45,mount.pitch+look.pitch)),0))
  const [a,b,c,d]=rotation,sight=viewBearing({8:2*(a*c+d*b),10:1-2*(a*a+b*b)})
  frames.push({time:boat.time,x:boat.x+x,y:sea.y+heelLift(boat.boat,boat.heel)+y,z:boat.z+z,waterLevel:tide.level,sight,rotation})
}
const truck=roadTraffic[42],lane=[...new Set(roadTraffic.map(v=>v.z))].indexOf(truck.z)
assert.ok(truck.truck&&truck.z===6.55&&frames.every(f=>f.y>f.waterLevel))
const target=frames.map(f=>{
  const a=randeField(f.time,f.sight,{...f,rotation:undefined}),b=randeField(f.time,f.sight,f)
  const sample=[f.time,a.voices[lane].pan,b.voices[lane].pan]
  for(let i=0;i<a.voices.length;i++)b.voices[i].pan=a.voices[i].pan
  assert.deepEqual(a,b,'Han cambiado parámetros además de la panorámica')
  return sample
})

// Cargar módulos locales en memoria. La única salida de audio es OfflineAudioContext.
const {chromium}=createRequire(resolve('package.json'))('playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--disable-gpu','--disable-software-rasterizer','--disable-webgl','--mute-audio']})
const takes=[]
try{
  const page=await browser.newPage()
  const origin='http://127.0.0.1:41789'
  await page.route('**/*',route=>{
    const {origin:host,pathname:path}=new URL(route.request().url())
    if(host!==origin)return route.abort()
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three/tsl":"/three.tsl.min.js","three/webgpu":"/three.webgpu.min.js"}}</script>'})
    if(/^\/three\.(core|tsl|webgpu)\.min\.js$/.test(path))
      return route.fulfill({contentType:'text/javascript',path:resolve('node_modules/three/build',path.slice(1))})
    if(/^\/src\/(?:[\w-]+\/)*[\w-]+\.ts$/.test(path))
      return route.fulfill({contentType:'text/javascript',body:stripTypeScriptTypes(read(path.slice(5)))})
    return route.abort()
  })
  await page.goto(origin+'/?experiencia=rande')
  for(const head of [false,true]){
    const take=await page.evaluate(async({frames,lane,head,hz,fps,begin,seconds})=>{
      const {randeAudio}=await import('/src/rande-audio.ts')
      const ctx=new OfflineAudioContext(2,44*hz,hz),master=ctx.createGain(),out=ctx.createGain()
      out.gain.value=.6
      master.gain.value=0
      master.connect(out).connect(ctx.destination)
      const voices=[],create=ctx.createStereoPanner.bind(ctx),pan=[]
      ctx.createStereoPanner=()=>{const node=create();voices.push(node);return node}
      const road=randeAudio(ctx,ctx.createGain(),master)
      let last=-1
      function tick(i){
        const f=frames[i],t=ctx.currentTime
        if(i&&t>begin&&t<begin+seconds)pan.push([t,voices[lane].pan.value])
        if(t-last<.05)return // SeascapeAudio.play
        last=t
        road.update(f.time,f.sight,head?f:{...f,rotation:undefined})
        master.gain.setTargetAtTime(1,t,.025)
      }
      tick(0)
      const ticks=frames.slice(1).map((_,i)=>ctx.suspend((i+1)/fps).then(()=>tick(i+1)).finally(()=>ctx.resume()))
      const sound=await ctx.startRendering()
      await Promise.all(ticks)
      const data=new Uint8Array(4*hz*seconds),pcm=new DataView(data.buffer)
      for(let c=0;c<2;c++){
        const channel=sound.getChannelData(c)
        for(let j=0;j<hz*seconds;j++){
          const v=channel[j+hz*begin]
          if(!(Math.abs(v)<1))throw Error('Pico fuera de rango')
          pcm.setInt16(j*4+c*2,Math.round(v*32767),true)
        }
      }
      let bytes=''
      for(let i=0;i<data.length;i+=16384)bytes+=String.fromCharCode(...data.subarray(i,i+16384))
      return {pan,raw:btoa(bytes)}
    },{frames,lane,head,hz,fps,begin,seconds})
    takes.push({pan:take.pan,raw:Buffer.from(take.raw,'base64')})
  }
}finally{await browser.close()}

function crossing(trace,column=1){
  for(let i=1;i<trace.length;i++){
    const a=trace[i-1],b=trace[i]
    if(a[0]>40&&b[0]<41&&a[column]<0&&b[column]>=0)
      return a[0]+(b[0]-a[0])*a[column]/(a[column]-b[column])
  }
  throw Error('No se encuentra el cruce del carril')
}
const points=takes.map(t=>crossing(t.pan)),delta=1000*(points[0]-points[1])
assert.ok(delta>80&&delta<120,'Revisar la trayectoria o el soporte de orientación de la cámara')
const size=hz*seconds,pcm=Buffer.alloc(4*(2*size+Math.round(hz*wait)))
for(const [i,take] of takes.entries()){
  const gainAt=j=>Math.sin(Math.PI/2*Math.min(1,j/(hz*.012),(size-1-j)/(hz*.012)))**2
  let power=0
  for(let j=0;j<size*2;j++)power+=(gainAt(j>>1)*take.raw.readInt16LE(j*2))**2
  const gain=32768*10**(-21/20)/Math.sqrt(power/(size*2))
  let peak=0,energy=0
  for(let j=0;j<size*2;j++){
    const value=Math.round(gainAt(j>>1)*gain*take.raw.readInt16LE(j*2))
    peak=Math.max(peak,Math.abs(value)/32768)
    energy+=(value/32768)**2
    assert.ok(peak<.89,'Margen inferior a 1 dB')
    pcm.writeInt16LE(value,4*i*(size+Math.round(hz*wait))+j*2)
  }
  const rms=10*Math.log10(energy/(size*2))
  assert.ok(Math.abs(rms+21)<.001)
  console.log(i?'B':'A',{raw:createHash('sha256').update(take.raw).digest('hex'),objective:crossing(target,i+1),pan:points[i],rms,peak,gain})
}
const wav=Buffer.alloc(44)
wav.write('RIFF');wav.writeUInt32LE(36+pcm.length,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(hz,24);wav.writeUInt32LE(4*hz,28)
wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length,40)
mkdirSync(out,{recursive:true})
writeFileSync(join(out,'camion-42-ab.wav'),Buffer.concat([wav,pcm]))
console.log('Adelanto de B en milisegundos',delta)

// Gráfico de la variable de dirección del carril, medida en ambos renderizados.
const x=t=>150+(t-40)*790,y=p=>244-565*p
const fmt=(n,d=3)=>n.toFixed(d).replace('.',',')
const colors=['#b4552b','#00665c']
const lines=takes.map(({pan},i)=>'<polyline fill="none" stroke="'+colors[i]+'" stroke-width="4.5" points="'+
  pan.filter(([t])=>t>=39.98&&t<=41.02).map(([t,p])=>x(t).toFixed(2)+','+y(p).toFixed(2)).join(' ')+'"/>').join('\n')
const labels=points.map((t,i)=>{
  const u=x(t),v=i?u-15:u+15
  return '<path d="M'+u+' 244V407" stroke="'+colors[i]+'" stroke-dasharray="4 4" stroke-width="2"/>'+
    '<circle fill="'+colors[i]+'" stroke="#fff" stroke-width="3" cx="'+u+'" cy="244" r="7"/>'+
    '<text x="'+v+'" y="411" text-anchor="'+(i?'end':'start')+'" font-size="21" font-weight="700" fill="'+colors[i]+'">'+(i?'B':'A')+' · '+fmt(t)+' s</text>'
}).join('\n')
const grid=[40,40.25,40.5,40.75,41].map(t=>
  '<path d="M'+x(t)+' 125V370" stroke="#c8d3d4"/><text x="'+x(t)+'" y="114" text-anchor="middle" font-size="17">'+fmt(t,2)+' s</text>').join('\n')
const chart=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 495" width="1024" height="495" role="img" aria-labelledby="title desc">
<title id="title">Cruce de la panorámica del carril del camión 42</title>
<desc id="desc">La voz pasa de izquierda a derecha. Con la inclinación de la cabeza cruza el centro ${fmt(delta,1)} milisegundos antes.</desc>
<rect width="1024" height="495" rx="14" fill="#f6f9f8"/>
<g fill="#153544" font-family="DejaVu Sans,Arial,sans-serif">
<text x="34" y="39" font-size="25" font-weight="700">Rande · El carril del camión 42 desde la rueda</text>
<g font-size="18" font-weight="600">
<text x="34" y="74" fill="${colors[0]}">A · Solo rumbo de la mirada</text>
<text x="498" y="74" fill="${colors[1]}">B · Con la inclinación de la cabeza</text>
</g>
${grid}
<path d="M139 131H955M139 357H955" stroke="#c8d3d4"/>
<path d="M139 244H955" stroke="#8d9da2" stroke-width="1.5"/>
<g font-size="18" text-anchor="end">
<text x="126" y="137">Derecha</text>
<text x="126" y="250">Centro</text>
<text x="126" y="363">Izquierda</text>
</g>
${lines}
${labels}
<path d="M${x(points[1])} 395v12m0-6H${x(points[0])}m0-6v12" stroke="#153544" stroke-width="2" fill="none"/>
<text x="512" y="462" font-size="22" font-weight="700" text-anchor="middle">En B, el sonido cruza el centro ${fmt(delta,1)} ms antes.</text>
</g></svg>\n`
writeFileSync(join(out,'camion-42.svg'),chart)
