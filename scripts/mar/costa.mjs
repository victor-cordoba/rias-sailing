// Vuelca el relieve del juego y sus playas en una rejilla de 8 m para fondo.py.
// Uso: node --experimental-strip-types scripts/mar/costa.mjs <carpeta de trabajo>
import {readFile,writeFile} from 'node:fs/promises'
import {coastField} from '../../src/height-field.ts'
import {coveLight} from '../../src/coruxo-light.ts'
import {samilWater} from '../../src/samil-surf.ts'
import {coruxoBeach,samilBeach,vaoBeach} from '../../src/beach-profile.ts'
import {sanMartino} from '../../src/san-martino.ts'
import {nosaSenora} from '../../src/nosa.ts'
import {onMole} from '../../src/canido-site.ts'
import {onPanxonMole} from '../../src/panxon.ts'
import {onAldanWorks} from '../../src/aldan.ts'

const out=process.argv[2]
const read=name=>readFile(new URL('../../src/'+name+'.b64',import.meta.url),'utf8')
const patches=(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n')
const {base,height}=await coastField(await read('vigo'),patches)
const beaches=[samilBeach,vaoBeach,coruxoBeach].map(b=>{const w=samilWater(height,b);w.setLevel(0);return w.tint})
beaches.push(sanMartino(height).tint,nosaSenora(height).tint,coveLight)
const w=(base.east-base.x0)/8,h=(base.south-base.z0)/8
const land=new Float32Array(w*h),sand=new Uint8Array(w*h)
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=base.x0+8*i+4,z=base.z0+8*j+4,k=j*w+i
  // Los diques de Canido, Panxón y Aldán son de obra, no del relieve: también son orilla.
  land[k]=onMole(x,z,3)||onPanxonMole(x,z,3)||onAldanWorks(x,z,2)?3:height(x,z)
  if(!land[k])sand[k]=255*Math.min(1,Math.max(...beaches.map(tint=>tint(x,z))))
}
await writeFile(out+'/relieve.f32',land)
await writeFile(out+'/arena.u8',sand)
console.log(w,h,base.x0,base.z0)
