// Altura del terreno del juego en Cadaqués y Portlligat, cada 2 m, para cadaques.py.
// node --experimental-strip-types scripts/mapas/suelo.mjs carpeta/suelo.f32
import {readFileSync,writeFileSync} from 'node:fs'
import {farField} from '../../src/far-field.ts'
const dir=new URL('../../public/geodata/creus/',import.meta.url)
const field=await farField(new Uint8Array(readFileSync(new URL('relieve.bin',dir))),readFileSync(new URL('finos.txt',dir),'utf8'))
const west=-1200,north=-1750,w=1200,h=1300,out=new Float32Array(w*h)
for(let j=0;j<h;j++)for(let i=0;i<w;i++)out[j*w+i]=field.height(west+i*2,north+j*2)
writeFileSync(process.argv[2],Buffer.from(out.buffer))
