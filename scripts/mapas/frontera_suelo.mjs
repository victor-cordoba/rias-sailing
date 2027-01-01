// Altura del terreno del juego en los pueblos de la frontera, cada 2 m, para frontera_pueblos.py.
// Con «brava» o «bravasur», lo mismo en los de su archivo de cajas.
// node --experimental-strip-types scripts/mapas/frontera_suelo.mjs carpeta [brava|bravasur]
import {readFileSync,writeFileSync} from 'node:fs'
import {farField} from '../../src/far-field.ts'
import {creus} from '../../src/world-creus.ts'
import {brava} from '../../src/world-brava.ts'
import {bravasur} from '../../src/world-bravasur.ts'
import {maresme} from '../../src/world-maresme.ts'
import {barcelona} from '../../src/world-barcelona.ts'
import {garraf} from '../../src/world-garraf.ts'
import {daurada} from '../../src/world-daurada.ts'
import {dauradasur} from '../../src/world-dauradasur.ts'
import {delta} from '../../src/world-delta.ts'
const [out,which]=process.argv.slice(2),map={brava,bravasur,maresme,barcelona,garraf,daurada,dauradasur,delta}[which]??creus
const at=n=>new URL('../../public/geodata/'+map.id+'/'+n,import.meta.url)
const field=await farField(new Uint8Array(readFileSync(at('relieve.bin'))),readFileSync(at('finos.txt'),'utf8'),map.crags.map(c=>new Uint8Array(readFileSync(at(c.name+'.bin')))))
const index={},parts=[]
for(const [k,[x0,z0,x1,z1]] of Object.entries(JSON.parse(readFileSync(new URL(map===creus?'frontera-cajas.json':map.id+'-cajas.json',import.meta.url),'utf8')))){
  const w=(x1-x0)/2+200>>0,h=(z1-z0)/2+200>>0,x=x0-200,z=z0-200,g=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)g[j*w+i]=field.height(x+i*2,z+j*2)
  index[k]=[x,z,w,h];parts.push(Buffer.from(g.buffer))
}
writeFileSync(out+'/suelo-frontera.json',JSON.stringify(index));writeFileSync(out+'/suelo-frontera.f32',Buffer.concat(parts))
