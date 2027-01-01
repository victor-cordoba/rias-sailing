// Medición visual de la AP-9 sobre los JPEG de la revisión. Solo requiere
// FFmpeg y Node. Las coordenadas (x,y) son píxeles desde la esquina NO.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const folder=new URL('../../docs/revisiones/rande-vehiculos/calzada/',import.meta.url)
const sheets=[
  {name:'vano',width:512,metres:64,slope:.091,markings:[289,367],
    lamps:[[338,232],[305,588],[272,950]]},
  {name:'sur',width:576,metres:72,slope:.087,markings:[337,414],
    lamps:[[364,480],[326,900],[294,1277]]}
]
const height=1536,round=x=>Math.round(x*100)/100
function median(values){
  assert.ok(values.length,'No hay suficientes muestras')
  const a=values.toSorted((a,b)=>a-b),i=Math.floor(a.length/2)
  return a.length%2?a[i]:(a[i]+a[i-1])/2
}

function image({name,width}){
  const file=fileURLToPath(new URL('pnoa-'+name+'.jpg',folder))
  const data=execFileSync('ffmpeg',['-nostdin','-v','error','-threads','1','-i',file,
    '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:4*1024*1024})
  assert.equal(data.length,3*width*height)
  return (x,y)=>{
    const i=(y*width+x)*3
    return (data[i]+data[i+1]+data[i+2])/3
  }
}

// Seguir una línea próxima al eje del puente. Un trazo se distingue del
// asfalto a ambos lados. Admitir tres filas de sombra y descartar retales.
function stripes(pixel,start,slope,threshold,contrast){
  const runs=[]
  for(let y=0;y<height;y++){
    const x=Math.round(start-slope*y)
    let peak=x
    for(let i=x-3;i<=x+3;i++)if(pixel(i,y)>pixel(peak,y))peak=i
    const side=Math.max(pixel(peak-4,y),pixel(peak+4,y))
    if(pixel(peak,y)<=threshold||pixel(peak,y)-side<=contrast)continue
    const run=runs.at(-1)
    if(!run||y-run.last>4)runs.push({first:y,last:y})
    else run.last=y
  }
  return runs.filter(r=>r.last-r.first>=34)
}

// La sombra de la cabeza es una mancha oscura corta. Su centro permite
// medir el paso entre farolas del mismo lado, sin suponer dónde está el pie.
function shadow(pixel,[cx,cy]){
  let dx=0,dy=0,mass=0
  for(let y=cy-3;y<=cy+3;y++)for(let x=cx-5;x<=cx+5;x++){
    const weight=Math.max(0,120-pixel(x,y))
    dx+=x*weight
    dy+=y*weight
    mass+=weight
  }
  assert.ok(mass>250,'Revisar la sombra en '+[cx,cy])
  return [dx/mass,dy/mass]
}

const results=sheets.map(sheet=>{
  const pixel=image(sheet),scale=sheet.metres/sheet.width
  const step=scale*Math.hypot(1,sheet.slope)
  const poles=sheet.lamps.map(p=>shadow(pixel,p))
  const spacing=poles.slice(1).map(([x,y],i)=>round(scale*Math.hypot(x-poles[i][0],y-poles[i][1])))
  const paint=[[168,15],[172,18],[175,20]].map(([floor,contrast])=>{
    const strokes=[],periods=[]
    for(const x of sheet.markings){
      const runs=stripes(pixel,x,sheet.slope,floor,contrast)
      const centres=runs.map(r=>(r.first+r.last)/2)
      strokes.push(...runs.map(r=>step*(r.last-r.first+1)))
      for(let i=1;i<centres.length;i++)periods.push(step*(centres[i]-centres[i-1]))
    }
    assert.ok(strokes.length>=6,'Se han perdido las marcas en '+sheet.name)
    // Si una sombra o un vehículo tapa un trazo, quedan distancias dobles
    // o triples. Excluir esos saltos sin fijar a priori el módulo en metros.
    const middle=median(periods)
    const adjacent=periods.filter(v=>v>middle*.5&&v<middle*1.5)
    return {floor,contrast,n:strokes.length,periods:adjacent.length,
      strokeM:round(median(strokes)),periodM:round(median(adjacent))}
  })
  return {sheet:sheet.name,pixelM:scale,polesPx:poles.map(p=>p.map(round)),spacingM:spacing,paint}
})

// Estimación de escala, sin pretensión topográfica. Los pies quedan tras
// las barreras en las dos fotos. Se leen a la altura de la rasante local.
// El ancho de 18,6 m es el del juego entre pretiles centrales (z = ±9,3).
const photos=[
  {file:'../rande-trafico-joseolgon.jpg',left:[22,590,175],right:[750,595,170]},
  {file:'rande-2024.jpg',left:[250,575,309],right:[676,569,297]}
]
const brackets=photos.map(({file,left:[a,b,c],right:[d,e,f]})=>({
  file,heightM:round(18.6*((b-c)+(e-f))/(2*(d-a)))
}))
console.log(JSON.stringify({results,brackets},null,2))
