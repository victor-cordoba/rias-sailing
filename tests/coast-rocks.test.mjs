import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {capes,cliffStones} from '../src/coast-rocks.ts'
import {coastField} from '../src/height-field.ts'
import {inRegion} from '../src/martino-field.ts'
import {monterrealSand,rampart} from '../src/monterreal.ts'
import {readRocks} from '../src/martino-stone.ts'

const read=n=>readFile(new URL('../src/'+n+'.b64',import.meta.url),'utf8')

test('los afloramientos de la costa nacen en laderas firmes y dentro del presupuesto',async()=>{
  const {height}=await coastField(await read('vigo'),await read('cies')+' '+await read('baiona'))
  const file=await readFile(new URL('../public/geodata/martino-rocas.bin',import.meta.url))
  const pieces=readRocks(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
  const stones=cliffStones(height,pieces)
  const headlands=cliffStones(height,pieces,capes)
  assert.ok(stones.length>600&&headlands.length>60,stones.length+' '+headlands.length)
  for(const s of [...stones,...headlands]){
    assert.ok(height(s.x,s.z)>.8&&!inRegion(s.x,s.z))
    assert.ok(Number.isFinite(s.y)&&Math.abs(s.y-height(s.x,s.z))<s.r*1.2)
  }
  // The foot of the Monterreal walls: scanned rock, off the two coves, the
  // sheltered club and the masonry itself.
  const fort=cliffStones(height,pieces,[capes[2]])
  assert.ok(fort.length>100,String(fort.length))
  for(const s of fort){
    assert.ok(monterrealSand(s.x,s.z,height(s.x,s.z))<=.05)
    assert.ok(s.x<=-9990||s.z<=13250,'club '+s.x+' '+s.z)
    const gap=Math.min(...rampart.map((p,i)=>{
      const q=rampart[(i+1)%rampart.length],dx=q.x-p.x,dz=q.z-p.z
      const t=Math.max(0,Math.min(1,((s.x-p.x)*dx+(s.z-p.z)*dz)/(dx*dx+dz*dz)))
      return Math.hypot(p.x+t*dx-s.x,p.z+t*dz-s.z)
    }))
    assert.ok(gap>s.r*.9,'muralla '+gap+' '+s.r)
  }
  const faces=stones.reduce((n,s)=>n+pieces[s.kind].index.count/3,0)
  assert.ok(faces<230000,String(faces))
  console.log(stones.length+' en Cíes, '+headlands.length+' en los cabos, '+Math.round(faces)+' caras')
})
