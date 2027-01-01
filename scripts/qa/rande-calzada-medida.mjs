// Medir tanto la foto real como los píxeles de Chromium. Se registran
// puntos y no solo el número de colores de la escena.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {lowLight,mastLight} from '../../src/rande-calzada-luces.ts'
import {roadY} from '../../src/rande-traffic.ts'
import {views} from './rande-calzada-vistas.mjs'

const [before,after,out]=process.argv.slice(2)
assert.ok(before&&after,'Indica las carpetas de las dos series de capturas')
const folder=fileURLToPath(new URL('../../docs/revisiones/rande-vehiculos/',import.meta.url))
function rgb(path,height=540){
  const data=execFileSync('ffmpeg',['-v','error','-threads','1','-i',path,
    '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:2*1024*1024})
  assert.equal(data.length,3*960*height)
  return data
}
function image(path,height){
  const data=rgb(path,height)
  return (x,y)=>{
    const i=(y*960+x)*3
    return (data[i]+data[i+1]+data[i+2])/3
  }
}

// Punta interior de cada cabezal, sobre la fila de silueta horizontal
// más larga dentro de su ventana. La fotografía no tiene escala topográfica.
function tips(file){
  const sample=image(file,640)
  return [[10,173],[617,780]].map(([a,b],side)=>{
    let best=0,point=null
    for(let y=139;y<=220;y++){
      let n=0
      for(let x=a;x<b;x++){
        n=sample(x,y)<75?n+1:0
        if(n<=best||n<17)continue
        best=n
        point=[side?x-n+1:x,y]
      }
    }
    return point
  })
}

const series=[before,after].map(dir=>({dir,...JSON.parse(readFileSync(join(dir,'datos.json'),'utf8'))}))
for(const {frames,errors} of series){
  assert.deepEqual(errors,[])
  for(const shot of out?['pretil','cubierta','sol','escorzo']:['pretil','cubierta']){
    assert.deepEqual(frames[shot].shot,views[shot])
  }
}
function lights({dir,frames},name,points){
  const {shot}=frames[name]
  const [,,eye,target,angle]=shot,camera=new PerspectiveCamera(angle,960/540,.15,45000)
  camera.position.set(...eye)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const sample=image(join(dir,name+'.jpg'))
  return points.map(([x,y,z])=>{
    const p=new Vector3(x,y+roadY,z).project(camera)
    const col=Math.round((1+p.x)*480),row=Math.round((1-p.y)*270)
    let bright=0
    // El tirante blanco pasa junto a una de las ópticas. Los 225 niveles
    // separan los emisores de la luz reflejada en ese tirante.
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(sample(col+i,row+j)>225)bright++
    return {col,row,bright}
  })
}

// Zona de cables oscuros y blancos de noche, sin báculos ni halos.
// Comparar píxel a píxel solo dentro del mismo motor.
function stays(){
  if(series[0].backend!==series[1].backend)return null
  const [a,b]=series.map(({dir})=>rgb(join(dir,'pretil.jpg')))
  let changed=0,max=0
  for(let y=0;y<160;y++)for(let x=432;x<592;x++){
    const i=3*(960*y+x)
    const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
    if(d)changed++
    max=Math.max(max,d)
  }
  return {pixels:160*160,changed,max}
}

const real=tips(join(folder,'rande-trafico-joseolgon.jpg'))
const old=tips(join(folder,'calzada.jpg'))
const current=tips(join(after,'referencia.jpg'))
assert.ok(real.every(Boolean)&&current.every(Boolean),'Falta algún cabezal en la foto o en el juego')
const errors=current.map(([x,y],i)=>[x-real[i][0],y-real[i][1]])
const parapet=[35,45,55].map(x=>[x,lowLight.y,lowLight.z])
const heads=[-1,1].map(sign=>[mastLight.origin,mastLight.y,sign*mastLight.z])
const pair=(name,points)=>series.map(d=>lights(d,name,points))
const road=pair('pretil',parapet),deck=pair('cubierta',heads)
const outboard=pair('cubierta',[-18,-6,6,18,30,42].map(x=>[x,1.30,-21.6]))
const cables=stays()
console.log(JSON.stringify({real,old,current,errors,road,deck,outboard,cables},null,2))
if(cables)assert.ok(cables.changed<=cables.pixels*.01,'Revisar el color y el alcance de los proyectores')
assert.deepEqual(old,[null,null])
assert.ok(errors.flat().every(e=>Math.abs(e)<12),'Revisar escala o curvatura de los báculos')
for(const [previous,next] of [road,deck]){
  assert.ok(next.every((p,i)=>p.bright>previous[i].bright),'Comprobar lámparas y oclusiones')
}
assert.ok(outboard[0].every(p=>p.bright>0)&&outboard[1].every(p=>p.bright===0),'Brillo al borde del ala')

// Solo las imágenes del juego. Se conservan por separado las fotos reales
// y sus licencias. En cada fila hay dos tomas con cámara, hora y marea iguales.
if(out){
  mkdirSync(out,{recursive:true})
  function sheet(name,rows){
    const files=rows.flatMap(key=>[before,after].map(dir=>join(dir,key+'.jpg')))
    const scale=files.map((_,i)=>'['+i+':v]scale=768:432:flags=lanczos,setsar=1[v'+i+']')
    const rowsIn=rows.map((_,i)=>'[v'+i*2+'][v'+(i*2+1)+']hstack[r'+i+']')
    const final=rows.length>1?'[r0][r1]vstack[finish]':'[r0]null[finish]'
    execFileSync('ffmpeg',['-nostdin','-v','error','-filter_complex_threads','1',
      ...files.flatMap(path=>['-threads','1','-i',path]),'-filter_complex',[...scale,...rowsIn,final].join(';'),
      '-map','[finish]','-frames:v','1','-c:v','libwebp','-quality','94','-compression_level','5',join(out,name+'.webp')])
  }
  sheet('desde-cubierta',['sol','escorzo'])
  sheet('ala',['pretil'])
}
