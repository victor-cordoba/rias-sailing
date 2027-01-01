// Comparar la pendiente local con y sin pared durante ocho segundos.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterGrid} from '../../src/water-grid.ts'
import {manualTide} from '../../src/tide.ts'
import {walls,randeResaca} from '../../src/rande-resaca.ts'
import {coastField} from '../../src/height-field.ts'
import {faces,point} from './rande-resaca.mjs'

const read=k=>readFileSync(new URL('../../src/'+k+'.b64',import.meta.url),'utf8')
const {height}=await coastField(read('vigo'),read('harbours'))
const grid=waterGrid(),tide=manualTide(height),fill=tide.grid(grid.lines),step=randeResaca(grid)
const normal=grid.water.attributes.normal,sequences=[]
tide.setWind(175)
function cost(fn){
  const cpu=process.cpuUsage()
  for(let i=0;i<300;i++)fn()
  const {user,system}=process.cpuUsage(cpu)
  return (user+system)/300
}
for(const [name,k] of faces){
  const face=walls[k],[cx,cz]=point(face,9).map(x=>Math.round(2*x)/2)
  const at=d=>{
    const [x,z]=point(face,d)
    return grid.surfaceY(x-cx,z-cz)
  }
  const slope=()=>(at(.45)-at(-.45))/.9
  let from=0,to=0,peak=0,bytes=0,error=0,raw
  for(let i=0;i<64;i++){
    const time=27+i/8
    fill(grid.pos.array,time,.16,cx,cz)
    if(i===63)raw=grid.pos.array.slice()
    const y=at(0)
    from+=slope()**2
    normal.clearUpdateRanges()
    const rise=step(cx,cz)
    to+=slope()**2
    peak=Math.max(peak,Math.abs(at(0)-y))
    error=Math.max(error,Math.abs((rise?.(...point(face))??0)-(at(0)-y)))
    bytes=Math.max(bytes,4*(normal.updateRanges[0]?.count??0))
  }
  const reset=()=>{normal.clearUpdateRanges();grid.pos.array.set(raw)}
  const apply=()=>{reset();step(cx,cz)}
  for(let i=0;i<60;i++)apply()
  const cpu=cost(apply)-cost(reset)
  assert.ok(to<from&&error<1e-6,name)
  sequences.push({name,rmsBefore:Math.sqrt(from/64),rmsAfter:Math.sqrt(to/64),peak,error,bytes,cpuMicroseconds:cpu})
}
assert.equal(step(0,0),undefined)
console.log(JSON.stringify(sequences,null,2))
