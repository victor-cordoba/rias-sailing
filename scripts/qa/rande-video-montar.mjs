// Conservar la velocidad de navegación. Solo se admite una toma continua.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const folder=resolve(process.argv[2]),file=name=>join(folder,name)
const json=name=>JSON.parse(readFileSync(file(name),'utf8'))
const {width,height,fps,frames,start,duration,plan,samples,source}=json('rodaje.json')
assert.ok(!samples&&frames>1&&frames===duration*fps,'Se necesita una toma continua')
if(source&&process.env.RANDE_SHA)assert.equal(source,process.env.RANDE_SHA,'Comprueba la versión de la mezcla')
const movie=file('rande-'+plan+'.mp4'),camera=json('camara.json')
assert.equal(camera.length,frames)
assert.ok(!existsSync(movie),'El vídeo ya existe')
const seconds=i=>+(i/fps).toFixed(4)
const deltas=camera.slice(1).map((f,i)=>{
  const a=camera[i],tick=start*60+Math.round((i+1)*60/fps)
  assert.ok(Math.abs(f.time-tick/60)<1e-6&&f.tick===tick&&f.s.time===f.time,'Salto a '+f.time+' s')
  const cos=Math.abs(f.rotation.reduce((sum,v,k)=>sum+v*a.rotation[k],0))
  return {i:i+1,seconds:seconds(i+1),metres:Math.hypot(f.x-a.x,f.y-a.y,f.z-a.z),
    degrees:360/Math.PI*Math.acos(Math.min(1,cos)),hand:Math.max(...f.grips.map((v,k)=>Math.abs(v-a.grips[k])))}
})
const highest=key=>deltas.slice().sort((a,b)=>b[key]-a[key]).slice(0,3)
assert.ok(Math.abs(camera[0].time-start)<1e-6&&highest('metres')[0].metres<1&&highest('degrees')[0].degrees<5,
  'La cámara ha saltado')
const sound=fileURLToPath(new URL('./rande-audio.mjs',import.meta.url))
execFileSync(process.execPath,[sound,folder,file('camara.json'),String(fps)],{stdio:'inherit'})
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-n','-threads','2','-filter_threads','2',...args],
  {maxBuffer:64*1024*1024})
ffmpeg('-framerate',String(fps),'-i',file('fotogramas/%05d.jpg'),'-i',file('rande-paso.wav'),
  '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-threads','2',
  '-crf','16','-preset','medium','-c:a','aac','-b:a','192k','-movflags','+faststart',movie)
const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',movie]))
const [v,a]=streams
assert.ok(v.width===width&&v.height===height&&+v.nb_read_frames===frames&&v.avg_frame_rate===fps+'/1')
assert.ok(a.channels===2&&+a.sample_rate===48000&&[a,v].every(t=>Math.abs(+t.duration-duration)<.001))

// Revisar también el MP4 decodificado. El mayor cambio de luminancia por
// fotograma sirve para volver al intervalo concreto, incluso entre muestras.
const stride=160*90
const luma=ffmpeg('-i',movie,'-vf','scale=160:90,format=gray','-f','rawvideo','-')
assert.equal(luma.length,frames*stride)
let contrast=Infinity
for(let i=0;i<frames;i++){
  let sum=0,squares=0
  for(let k=i*stride;k<(i+1)*stride;k++){sum+=luma[k];squares+=luma[k]**2}
  contrast=Math.min(contrast,Math.sqrt(squares/stride-(sum/stride)**2))
}
for(const d of deltas){
  let sum=0
  for(let k=d.i*stride;k<(d.i+1)*stride;k++)sum+=Math.abs(luma[k]-luma[k-stride])
  d.change=sum/stride
}
const pcm=ffmpeg('-i',movie,'-vn','-f','f32le','-')
const audio=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
let peak=0
const rms=Array.from({length:2},(_,c)=>{
  let sum=0
  for(let i=c;i<audio.length;i+=2){sum+=audio[i]**2;peak=Math.max(peak,Math.abs(audio[i]))}
  return Math.sqrt(2*sum/audio.length)
})
assert.ok(peak<1&&rms.every(n=>n>0),'Silencio o saturación en la mezcla')
// Aislar el aporte del tablero con los dos WAV sin pérdidas. Registrar el
// movimiento lateral por segundo de archivo, sin imponerle una dirección.
const [dry,wet]=['antes','paso'].map(p=>readFileSync(file('rande-'+p+'.wav')).subarray(44))
assert.equal(dry.length,wet.length)
const bridge=Array.from({length:Math.ceil(duration)},(_,second)=>{
  const from=second*48000*4,to=Math.min(wet.length,from+48000*4)
  let l=0,r=0
  for(let k=from;k<to;k+=4){
    l+=(wet.readInt16LE(k)-dry.readInt16LE(k))**2
    r+=(wet.readInt16LE(k+2)-dry.readInt16LE(k+2))**2
  }
  return {second,leftMinusRightDb:l&&r?10*Math.log10(l/r):null,rms:Math.sqrt(2*(l+r)/(to-from))/32767}
})
const report={frames,duration,fps,peak,rms,contrast,bridge,repeat:deltas.filter(d=>!d.change).map(d=>d.seconds),
  motion:highest('metres'),turn:highest('degrees'),gesture:highest('hand'),luma:highest('change')}
writeFileSync(file('continuidad.json'),JSON.stringify(report,null,2)+'\n')
const count=Math.min(frames,24),rows=Math.ceil(count/4),cols=Math.ceil(count/rows)
const pick=Array.from({length:count},(_,k)=>'eq(n\\,'+Math.round(k*(frames-1)/(count-1))+')').join('+')
ffmpeg('-i',movie,'-vf','select='+pick+',scale=384:-2,drawtext=text=%{pts\\\\:hms}:'+
  'fontcolor=white:fontsize=14:box=1:boxcolor=black@0.6:x=4:y=4,tile='+cols+'x'+rows+':margin=2:padding=2',
  '-frames:v','1','-q:v','2',file('contacto.jpg'))
console.log(movie,report)
assert.ok(contrast>5,'La imagen ha quedado plana')
assert.deepEqual(report.repeat,[],'Hay imágenes repetidas')
