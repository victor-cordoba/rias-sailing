// Dos parches de contrahuella en la cámara «escalera». Esta prueba
// detecta si el esmalte del pasamanos vuelve a cubrir la piedra.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const shots=process.argv.slice(2)
assert.ok(shots.length,'Indica una o varias capturas de la escalera a 816 × 544')
for(const shot of shots){
  const file=resolve(shot)
  const size=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height',
    '-of','csv=p=0',file],{encoding:'utf8'}).trim()
  assert.equal(size,'816,544')
  const rgb=execFileSync('ffmpeg',['-v','error','-threads','1','-i',file,'-frames:v','1',
    '-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:2*1024*1024})
  assert.equal(rgb.length,816*544*3)
  function luma(x,y,w,h){
    let sum=0,sq=0
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const k=3*(j*816+i),v=.2126*rgb[k]+.7152*rgb[k+1]+.0722*rgb[k+2]
      sum+=v
      sq+=v*v
    }
    const mean=sum/(w*h)
    return {mean:+mean.toFixed(1),contrast:+Math.sqrt(Math.max(0,sq/(w*h)-mean*mean)).toFixed(1)}
  }
  const dry=luma(323,197,66,6),wet=luma(474,419,59,9)
  console.log(shot,{dry,wet})
  assert.ok(dry.mean-wet.mean>12,'Se ha perdido la franja húmeda del pie de la escalera')
  assert.ok(dry.contrast>3,'Se ha perdido el grano en la piedra del primer tramo')
}
