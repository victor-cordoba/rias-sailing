// node scripts/qa/rande-monterreal-mato.mjs --tabla
// Extrae las zonas verdes junto al paseo de Monterreal. No modifica ficheros.
// © Instituto de Estudos do Territorio. Xunta de Galicia. PNOA 2023.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {canopy,curtain} from '../../src/monterreal-trace.ts'
import {noise} from '../../src/noise.ts'

const path=fileURLToPath(new URL('../../public/geodata/monterreal.webp',import.meta.url))
const pic=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',path,'-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:4*1024*1024})
const columns=896,rows=1152
if(pic.length!==columns*rows*3)throw Error('Ha cambiado la escala de Monterreal')
function colour(x,z,radius=2){
  // Misma malla de 0,75 m que scripts/costa/relieve/baiona.py.
  const col=Math.floor((x+10432)/.75),row=Math.floor((z-12736)/.75)
  let r=0,g=0,b=0
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
    const k=3*((row+i)*columns+col+j)
    r+=pic[k];g+=pic[k+1];b+=pic[k+2]
  }
  const area=(2*radius+1)**2
  return [r/area,g/area,b/area]
}
function byPath(x,z){
  // Comprobar también el borde de la copa. Excluir grava y roca clara.
  for(let step=0;step<24;step++){
    const a=Math.PI*step/12
    const [r,g,b]=colour(x+2.8*Math.cos(a),z+2.8*Math.sin(a),1)
    if(Math.min(r,g,b)>138&&Math.abs(r-g)<10)return true
  }
  return false
}
// Distancia límite, en metros hacia el mar desde cada paño, antes
// de la cinta clara del paseo. Sin la zona del club ni las playas.
const reach=[0,0,19,19,22,24,24,23,23,24,28,31,28,19,16,14,16]
const sites=[]
for(let i=2;i<reach.length;i++){
  const [x0,z0]=curtain[i],[x1,z1]=curtain[i+1],span=Math.hypot(x1-x0,z1-z0)
  const c=(x1-x0)/span,s=(z1-z0)/span
  for(let j=0;j*2.8+1.5<span;j++)for(let k=0;k*2.8+4.5<reach[i];k++){
    const u=1.5+2.8*j+(noise(i*20+j,k)-.5)*2
    const d=4.5+2.8*k+(noise(k,i*20+j)-.5)*1.5
    const x=Math.round(x0+c*u+s*d),z=Math.round(z0+s*u-c*d)
    const [r,g,b]=colour(x,z)
    // La sombra de la muralla tiñe de azul la vegetación más baja.
    // Exigir allí un exceso de verde frente a la media de rojo y azul.
    const sun=g-r>=4&&g-b>=1.2&&g<=125
    const shadow=d>5.75&&g<88&&g-r>=8&&2*g-r-b>=7
    if(!sun&&!shadow)continue
    if(byPath(x,z)||canopy.some(([a,b])=>(a-x)**2+(b-z)**2<6))continue
    if(sites.some(([a,b])=>(a-x)**2+(b-z)**2<5))continue
    sites.push([x,z,Math.round(g)])
  }
}
if(process.argv.includes('--tabla')){
  console.log('// scripts/qa/rande-monterreal-mato.mjs · PNOA 2023\n// © Instituto de Estudos do Territorio. Xunta de Galicia.\n// Coordenadas X, Z y media del canal verde en 5 × 5 píxeles.\nexport const matas:number[][]=[')
  for(let i=0;i<sites.length;i+=6)console.log('  '+sites.slice(i,i+6).map(s=>JSON.stringify(s)).join(',')+',')
  console.log(']')
}else console.log('Matas en el talud',sites.length,'zonas oscuras',sites.filter(s=>s[2]<90).length)
