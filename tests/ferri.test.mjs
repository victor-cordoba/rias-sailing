import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {ferryLines} from '../src/catamaran.ts'
import {passengerFerry} from '../src/passenger-ferry.ts'
import {outline} from '../src/hull-contact.ts'

test('Ferri de pasaje · conserva su silueta hasta que llega el modelo',()=>{
  const boat=passengerFerry('Ferri',[.06,.22,.5])
  const size=new T.Box3().setFromObject(boat).getSize(new T.Vector3())
  assert.ok(Math.abs(size.z-26)<1.5&&Math.abs(size.x-8.4)<.4,size.toArray().join(' '))
  assert.equal(boat.children.length,1)
  // Un nombre repetido dentro del gemelo confundiría a quien busca el primero.
  assert.notEqual(boat.children[0].name,'Vigo–Cangas · tráfico simulado')
})

test('Ferri Vigo–Cangas · es el barco propio, con su pasaje, y su contorno de choque es convexo',()=>{
  const ferry=readFileSync(new URL('../src/ferry.ts',import.meta.url),'utf8')
  assert.match(ferry,/const ferry=catamaran\(\)/)
  assert.doesNotMatch(ferry,/passenger-ferry/)
  const p=outline({x:0,z:0,dx:0,dz:-1,sections:ferryLines}),n=p.length/2
  const turns=Array.from({length:n},(_,i)=>{
    const [a,b,c]=[i,(i+1)%n,(i+2)%n].map(k=>[p[2*k],p[2*k+1]])
    return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
  })
  assert.ok(turns.every(t=>t>-1e-6)||turns.every(t=>t<1e-6),turns.join(' '))
})
