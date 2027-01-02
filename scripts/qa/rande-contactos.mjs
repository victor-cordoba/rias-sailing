// node scripts/qa/rande-contactos.mjs <rodaje> <comparación> [mezcla sin contactos]
// Sin tercer argumento se mezcla de nuevo con la misma semilla y sin los
// impulsos de proa y popa. La pista sin puente también se conserva aparte.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'

const [dir,out,reference]=process.argv.slice(2)
assert.ok(dir&&out&&resolve(dir)!==resolve(out),'Se necesitan dos carpetas distintas')
const camera=JSON.parse(readFileSync(join(dir,'camara.json'),'utf8'))
const {rate,fps,frames}=JSON.parse(readFileSync(join(dir,'rande-audio.json'),'utf8'))
assert.ok(camera.length===frames&&rate===48000&&fps>0)
mkdirSync(out,{recursive:true})
const path=name=>join(out,name)
if(!reference){
  const clean=camera.map(({wave,...rest})=>rest)
  writeFileSync(path('sin-impulsos.json'),JSON.stringify(clean))
  execFileSync(process.execPath,[fileURLToPath(new URL('rande-audio.mjs',import.meta.url)),
    path('referencia'),path('sin-impulsos.json'),String(fps)],{stdio:'inherit'})
}
const a=readFileSync(reference??path('referencia/rande-paso.wav'))
const b=readFileSync(join(dir,'rande-paso.wav'))
const samples=Math.round(frames*rate/fps)
for(const data of [a,b]){
  assert.equal(data.toString('ascii',8,16),'WAVEfmt ')
  assert.equal(data.readUInt16LE(20),1)
  assert.equal(data.readUInt16LE(22),2)
  assert.equal(data.readUInt32LE(24),rate)
  assert.equal(data.readUInt16LE(34),16)
  assert.equal(data.toString('ascii',36,40),'data')
  assert.equal(data.length,44+samples*4)
}
function measure(i,j){
  assert.ok(i>=0&&j>i&&j<=samples)
  let old=0,now=0,diff=0,peak=0
  for(let k=44+i*4;k<44+j*4;k+=2){
    const x=a.readInt16LE(k),y=b.readInt16LE(k)
    old+=x*x;now+=y*y;diff+=(x-y)**2;peak=Math.max(peak,Math.abs(x-y))
  }
  function db(power){return 10*Math.log10(power/((j-i)*2*32768**2))}
  return {before:db(old),mix:db(now),difference:db(diff),change:db(now)-db(old),peak}
}
const events=[],csv=['fotograma,tiempo_video_s,tiempo_juego_s,zona,intensidad,antes_dbfs,ahora_dbfs,variacion_db']
for(const [i,f] of camera.entries()){
  if(!f.wave)continue
  const {time,bow,stern}=f.wave
  assert.ok(Math.abs(f.time-time)<1e-6&&Math.max(bow,stern)>0)
  const start=Math.round(i*rate/fps)
  const part=measure(start,Math.min(samples,start+.15*rate))
  events.push({i,start,bow,stern,...part})
  csv.push([i,(i/fps).toFixed(4),time.toFixed(4),bow&&stern?'ambos':bow?'proa':'popa',
    Math.max(bow,stern).toFixed(4),...['before','mix','change'].map(key=>part[key].toFixed(3))].join(','))
}
assert.ok(events.length,'La toma no incluye contactos')
assert.ok(events.every(e=>e.peak>1),'Hay un contacto sin respuesta')
const first=events[0].start
if(first)assert.ok(measure(0,first).peak<=1,'La mezcla cambia antes del primer golpe')
writeFileSync(path('contactos.csv'),csv.join('\n')+'\n')
const summary={frames,rate,fps,impulsos:events.length,proa:events.filter(e=>e.bow).length,
  popa:events.filter(e=>e.stern).length,conjunto:measure(0,samples)}
// Dos entradas de proa del paso bajo Rande. El mismo intervalo, sin
// normalizar, y 400 ms entre ambas versiones. No se añaden fundidos.
if(camera[0].time<=34.35&&camera.at(-1).time>=37.15){
  const offset=Math.round((34.35-camera[0].time)*rate)*4+44
  const end=offset+4*Math.round(2.8*rate)
  const wav=Buffer.concat([a.subarray(0,44),a.subarray(offset,end),
    Buffer.alloc(4*Math.round(.4*rate)),b.subarray(offset,end)])
  wav.writeUInt32LE(wav.length-8,4)
  wav.writeUInt32LE(wav.length-44,40)
  writeFileSync(path('dos-golpes-ab.wav'),wav)
}
writeFileSync(path('resumen.json'),JSON.stringify(summary,null,2)+'\n')
console.log(summary)
