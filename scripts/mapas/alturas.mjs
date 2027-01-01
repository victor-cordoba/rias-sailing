// Terreno del juego para verde.py: todo el mapa cada 16 m y cada tesela cada 4 m.
// node --experimental-strip-types scripts/mapas/alturas.mjs mapa carpeta tesela [tesela...]
import {readFileSync,writeFileSync} from 'node:fs'
import {farField} from '../../src/far-field.ts'
import {creus} from '../../src/world-creus.ts'
import {eivissa} from '../../src/world-eivissa.ts'
import {brava} from '../../src/world-brava.ts'
import {bravasur} from '../../src/world-bravasur.ts'
import {maresme} from '../../src/world-maresme.ts'
import {barcelona} from '../../src/world-barcelona.ts'
import {garraf} from '../../src/world-garraf.ts'
import {daurada} from '../../src/world-daurada.ts'
import {dauradasur} from '../../src/world-dauradasur.ts'
import {delta} from '../../src/world-delta.ts'
const [id,out,...tiles]=process.argv.slice(2),far={creus,eivissa,brava,bravasur,maresme,barcelona,garraf,daurada,dauradasur,delta}[id],{bounds}=far
const at=name=>new URL('../../public/geodata/'+id+'/'+name,import.meta.url)
const field=await farField(new Uint8Array(readFileSync(at('relieve.bin'))),readFileSync(at('finos.txt'),'utf8'),(far.crags??[]).map(c=>new Uint8Array(readFileSync(at(c.name+'.bin')))),(far.strips??[]).map(name=>({name,bytes:new Uint8Array(readFileSync(at(name)))})))
function write(name,x0,z0,step,w,h){
  const grid=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)grid[j*w+i]=field.height(x0+(i+.5)*step,z0+(j+.5)*step)
  writeFileSync(out+'/'+name+'.f32',Buffer.from(grid.buffer))
}
write('mapa16',bounds.x,bounds.z,16,bounds.width/16,bounds.depth/16)
for(const t of tiles){const [c,f]=t.split('-').map(n=>Number(n.replace('n','-'))),net=far.net??bounds;write(t+'-juego',net.x+c*4096,net.z+f*4096,4,1024,1024)}
