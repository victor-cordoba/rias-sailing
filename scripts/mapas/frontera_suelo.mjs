// Altura del terreno del juego en los pueblos de la frontera, cada 2 m, para frontera_pueblos.py.
// node --experimental-strip-types scripts/mapas/frontera_suelo.mjs carpeta
import {readFileSync,writeFileSync} from 'node:fs'
import {farField} from '../../src/far-field.ts'
import {creus} from '../../src/world-creus.ts'
const at=n=>new URL('../../public/geodata/creus/'+n,import.meta.url),out=process.argv[2]
const field=await farField(new Uint8Array(readFileSync(at('relieve.bin'))),readFileSync(at('finos.txt'),'utf8'),creus.crags.map(c=>new Uint8Array(readFileSync(at(c.name+'.bin')))))
const index={},parts=[]
for(const [k,[x0,z0,x1,z1]] of Object.entries(JSON.parse(readFileSync(new URL('frontera-cajas.json',import.meta.url),'utf8')))){
  const w=(x1-x0)/2+200>>0,h=(z1-z0)/2+200>>0,x=x0-200,z=z0-200,g=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)g[j*w+i]=field.height(x+i*2,z+j*2)
  index[k]=[x,z,w,h];parts.push(Buffer.from(g.buffer))
}
writeFileSync(out+'/suelo-frontera.json',JSON.stringify(index));writeFileSync(out+'/suelo-frontera.f32',Buffer.concat(parts))
