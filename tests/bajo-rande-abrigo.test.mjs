import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {felt,landWind,openWater,settle} from '../src/lee.ts'
import {joined,still,thermal,waft} from '../src/thermal.ts'
import {defaults,step} from '../src/sim.ts'
import {randeGaze,beyondRande,randeStart,passageWind} from '../src/bajo-rande.ts'
import {trafficX,roadTraffic} from '../src/rande-traffic.ts'

test('Bajo Rande con viento de relieve sigue alcanzando el puente sin perder la mirada de timón',async()=>{
 const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
 const parts=await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))
 const {height}=await coastField(await read('vigo'),parts.join('\n'))
 const s=randeStart(0),control=randeStart(0)
 const open={...defaults(),...passageWind},input={...open}
 let lee=openWater(),warm=still(),elapsed=0
 const trucks=[34,44,42].map(i=>roadTraffic[i])
 // El ensayo del enlace reproduce la cadencia de breathe() en main.ts.
 // El control es el mismo viento sobre agua abierta que usa el rodaje antiguo.
 for(let tick=1;tick<=42*60;tick++){
  elapsed+=1/60
  if(elapsed>=.25){
   warm=waft(warm,thermal(height,s.x,s.z,'sunset',open.wind,235),elapsed)
   const air=joined(open.wind,open.from,warm)
   lee=settle(lee,landWind(height,s.x,s.z,air.from,s.time),elapsed)
   Object.assign(input,felt(air.wind,air.from,lee))
   elapsed=0
  }
  step(s,input,1/60,0)
  step(control,open,1/60,0)
  if(tick===27*60){
   assert.ok(Math.abs(beyondRande(control))<.5)
   assert.ok(input.wind<open.wind&&beyondRande(s)<-10)
   assert.ok(beyondRande(s)>-22)
   assert.ok(trucks.slice(0,2).every(c=>c.truck&&Math.abs(trafficX(c.start,c.speed,s.time))<12))
  }
  if(tick===40*60+40){
   const last=trucks[2]
   assert.ok(last.truck&&Math.abs(trafficX(last.start,last.speed,s.time))<1)
   assert.ok(beyondRande(s)>0&&beyondRande(s)<12)
   assert.ok(randeGaze(s))
  }
 }
})
