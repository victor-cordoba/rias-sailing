import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {wallGeometry} from '../src/monterreal-walls.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const plan=JSON.parse(await readFile(new URL('../src/club-plan.json',import.meta.url),'utf8'))
const {height}=await coastField(await read('vigo'),await read('harbours')+' '+await read('cies')+' '+await read('alcabre')+' '+await read('baiona'))
buildPort(new Scene(),height)

const inside=(line,x,z)=>line.reduce((odd,[ax,az],i)=>{
  const [bx,bz]=line[(i+1)%line.length]
  return (az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax?!odd:odd
},false)
// Points every two metres of a wall, each with the unit vector to its outside.
function* along({line}){
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],span=Math.hypot(bx-ax,bz-az)
    for(let d=1;d<span;d+=2)yield {x:ax+(bx-ax)*d/span,z:az+(bz-az)*d/span,ox:-(bz-az)/span,oz:(bx-ax)/span}
  }
}

test('Club de yates · la sillería cierra la explanada por la playa, la batería y el muelle',()=>{
  for(const wall of plan.walls)for(const {x,z,ox,oz} of along(wall)){
    assert.equal(inside(plan.upper,x+ox*1.5,z+oz*1.5),false,wall.name)
    const level=wall.level==='wharf'?plan.wharf:plan.floor
    // No ramp of sand climbs the face: the ground outside stays well below.
    if(wall.wet&&wall.level==='floor')assert.ok(height(x+ox*5,z+oz*5)<level-2,`${wall.name} ${x.toFixed(0)} ${z.toFixed(0)} ${height(x+ox*5,z+oz*5).toFixed(1)}`)
  }
})

test('Club de yates · ningún casco entra por una cara que da al agua',()=>{
  for(const wall of plan.walls)if(wall.wet)for(const {x,z} of along(wall)){
    const held=portObstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.radius+1.5)
    assert.ok(held||height(x,z)>.6,`${wall.name} ${x.toFixed(0)} ${z.toFixed(0)}`)
  }
})

test('Club de yates · edificio, céspedes y garita quedan dentro de sus muros',()=>{
  for(const {x,z,angle,w,d} of plan.wings)for(const a of [-1,1])for(const b of [-1,1]){
    const u=a*(w/2+1.7),v=b*(d/2+1.7)
    assert.ok(inside(plan.upper,x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)))
  }
  for(const lawn of plan.lawns)for(const [x,z] of lawn)assert.ok(inside(plan.upper,x,z))
  assert.ok(inside(plan.upper,...plan.garita))
  const box=wallGeometry(height).boundingBox??(()=>{const g=wallGeometry(height);g.computeBoundingBox();return g.boundingBox})()
  assert.ok(box.max.x> -9860&&box.max.z>13578)
})
