// node scripts/qa/cangas-talud-marea.mjs [saliente|norte]
// Distancia horizontal del muro al agua en el eje de cada caño. El
// antepecho de la boca y los últimos centímetros de escorrentía siguen
// el mismo plano del MDT. Solo se mide la porción expuesta de la orilla.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {vistas} from './cangas-rampa.mjs'
import {vistas as desagues} from './cangas-desagues.mjs'
import {spillways} from '../../src/cangas-desagues.ts'
import {coastField} from '../../src/height-field.ts'
import {start} from '../../src/sim.ts'
import {manualTide} from '../../src/tide.ts'
import {waterGrid} from '../../src/water-grid.ts'

const src=n=>readFile(new URL('../../src/'+n+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await src('vigo'),await src('harbours'))
const mouths=spillways(height),tide=manualTide(height),grid=waterGrid(),wave=tide.grid(grid.lines)
const camera=process.argv[2]??'saliente'
assert.ok(camera==='saliente'||camera==='norte','Elige saliente o norte')
const {ojo,mira,segundos}=camera==='saliente'?vistas.saliente:desagues.norte
const angle=Math.atan2(mira[0]-ojo[0],mira[2]-ojo[2])
const cx=Math.round((ojo[0]-60*Math.sin(angle))*2)/2,cz=Math.round((ojo[2]-60*Math.cos(angle))*2)/2
const boat=start('oceanis')
tide.setWind(boat.chopFrom)
const round=x=>+x.toFixed(3),rows=[]
for(const level of [0,.65,1.2]){
  tide.set(level)
  wave(grid.pos.array,segundos,boat.chop,cx,cz)
  for(const [i,q] of mouths.entries()){
    const sea=u=>grid.surfaceY(q.x+u*q.c-cx,q.z-u*q.s-cz)
    // La franja queda más allá de las estelas locales (±34 m).
    assert.ok(Math.max(Math.abs(q.x-cx),Math.abs(q.z-cz))>40)
    const distance=water=>{
      if(q.bank(0,0)<=water(0))return 0
      let lo=0,hi=2.35
      assert.ok(q.bank(hi,0)<water(hi))
      for(let j=0;j<16;j++){
        const u=(lo+hi)/2
        if(q.bank(u,0)>water(u))lo=u
        else hi=u
      }
      return round(hi)
    }
    rows.push({boca:i?'sur':'norte',nivel:level,pie:round(q.bank(0,0)),
      marEnElMuro:round(sea(0)),anchoMarPlano:distance(()=>level),anchoConOla:distance(sea)})
  }
}
console.log('Vista',camera,'· segundo',segundos,'· centro de la malla',cx,cz,'· metros del juego')
console.table(rows)
grid.water.dispose()
