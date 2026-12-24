import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grouped} from '../src/sea-groups.ts'
import {seaGroups,seaWaves} from '../src/sea-waves.ts'
import {windSea} from '../src/wind-sea.ts'
import {atlantic} from '../src/swell.ts'
import {rippleField,spread} from '../src/ripple-tile.ts'

// The same sum that the shader solves, with its sharpened wind crests.
function shaded(waves,slow,x,z,open){
  const g=grouped(...slow.map(([kx,kz,,phase])=>Math.sin(kx*x+kz*z+phase))),turn=2*Math.atan(g.bend)
  return waves.reduce((y,[kx,kz,height,phase],i)=>{
    const train=i>=3&&i<7,bent=i>0&&i<7,a=height*(bent?train?g.wind:g.cross:1)
    let t=kx*x+kz*z+phase+(bent?train?turn:-turn:0),mean=0
    if(train){const lift=.84*a*Math.hypot(kx,kz);t+=lift*Math.sin(t)*(1+lift*Math.cos(t));mean=a*lift*.5}
    return y+(i<7?1:open)*(a*Math.cos(t)+mean)
  },0)
}

test('El agua que se dibuja sigue la misma ola que mueve el barco',()=>{
  for(const [from,chop,time,cx,cz] of [[15,1,37.4,120,-60],[232,1.8,5210,-14080,2380],[310,.4,86399,-9000,1500],[90,0,12,0,0]]){
    const waves=seaWaves(from,chop,time,cx,cz),sea=windSea(from)
    for(const [,,,phase] of waves)assert.ok(phase>=0&&phase<2*Math.PI)
    let error=0,power=0,mean=0,n=0
    for(let x=-40;x<=40;x+=1.7)for(let z=-40;z<=40;z+=1.9){
      const hull=sea(cx+x,cz+z,time,chop)+.7*atlantic(cx+x,cz+z,time)
      const d=shaded(waves,seaGroups(time,cx,cz),x,z,.7)-hull
      error+=d*d;mean+=d;power+=hull*hull;n++
    }
    const spread=Math.sqrt(error/n-(mean/n)**2)
    assert.ok(spread<.004+.04*Math.sqrt(power/n),`${from} ${chop}: ${spread}`)
  }
})

test('El rizado se repite sin costura y conserva su varianza',()=>{
  const n=256,{x,y}=rippleField(n)
  let power=0,clipped=0,inner=0,seam=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i
    power+=x[k]**2+y[k]**2
    if(Math.max(Math.abs(x[k]),Math.abs(y[k]))>spread)clipped++
    const step=(x[j*n+(i+1)%n]-x[k])**2
    if(i===n-1)seam+=step;else inner+=step/(n-1)
  }
  assert.ok(Math.abs(power/n/n-1)<.06)
  assert.ok(clipped<8)
  assert.ok(seam<inner*1.5)
})

test('El fondo es un WebP sin pérdida de 2432 x 1920 y pesa menos de 600 kB',()=>{
  const file=readFileSync(new URL('../public/geodata/fondo.webp',import.meta.url))
  assert.equal(file.toString('latin1',12,16),'VP8L')
  const size=file.readUInt32LE(21)
  assert.equal((size&0x3fff)+1,2432)
  assert.equal((size>>>14&0x3fff)+1,1920)
  assert.ok(file.length<600e3)
})
